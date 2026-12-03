# Worker lease design

This document explains how the worker decides which monitors to check and how it prevents two workers, or two polls, from checking the same monitor at once. The code is in `src/lib/monitoring/lease-store.ts` and `src/lib/monitoring/scheduler.ts`. See also the [architecture overview](architecture.md).

## The problem

Checks must run once per interval per monitor, even when several worker instances are running and even when a worker dies halfway through a check. A single in-memory timer would work for one process, but it cannot coordinate several, and it forgets everything on restart. Sentinel keeps the coordination state in the database instead.

## The lease table

`app.monitor_leases` has one row per monitor. It is worker-only: the web role has no policy on it, and the worker's policy limits it to monitors that are enabled and not deleted. The columns the code uses are:

| Column            | Meaning                                                          |
| ----------------- | ---------------------------------------------------------------- |
| `monitor_id`      | The monitor this row belongs to                                  |
| `lease_owner`     | Instance ID of the worker holding the lease, or null             |
| `lease_until`     | When the lease expires, or null when no lease is held            |
| `last_started_at` | When the most recent check was claimed, or null if never checked |

Each worker instance has an ID built from hostname, process ID and a random suffix. It is written into the lease and into every log line, so a lease can be traced to a process.

## Claiming

Each poll (every 15 seconds) does two things.

**1. Ensure lease rows exist.** One statement inserts a lease row for every enabled, non-deleted monitor and ignores monitors that already have one. This is how new monitors become schedulable, with no registration step. Lease rows of monitors that were later disabled or deleted are left in place and are ignored by the claim query.

**2. Claim due monitors.** One statement selects due monitors, locks them and writes the lease in the same step. A monitor is due when all of these hold:

- it is enabled and not deleted
- it holds no live lease (`lease_until` is null or already past)
- it has never been checked, or `last_started_at` plus its current interval is not in the future

Ordering puts never-checked monitors first, then the most overdue. The number claimed is capped by the scheduler's free capacity (at most 10 concurrent checks per instance), so a worker never claims more than it can run.

Two details make this safe with several workers:

- `FOR UPDATE ... SKIP LOCKED` means a worker polling at the same moment as another skips rows the other has locked, instead of waiting. Both finish quickly and claim different monitors.
- Selecting and writing the lease happen in one statement. Under PostgreSQL's default isolation, a row that another worker already claimed and committed is re-evaluated after locking and no longer matches, so it cannot be claimed twice.

The due time is computed from the monitor's current interval on every poll. Changing a monitor's interval therefore takes effect on the next poll, with nothing to reschedule.

## Running and releasing

The scheduler runs each claimed monitor, then releases its lease whether the check succeeded, failed or timed out. Release does three things:

- sets `last_started_at` to the time the check was **claimed** (the lease expiry minus the lease length), not the time it finished
- clears `lease_owner` and `lease_until`
- only runs if `lease_owner` still matches this instance

Counting the next due time from the claim, not the finish, keeps the cadence steady: a slow check does not push the next one later. The owner condition protects against one specific race. If a worker stalls, its lease expires and a second worker takes over, the first worker's late release matches no row and cannot erase the new owner's lease.

The scheduler also keeps an in-memory map of active checks and skips any monitor it is already running. A poll that is still in progress blocks the next one, so polls never overlap within one process.

## Timing

| Value               | Length     | Reason                                                                                       |
| ------------------- | ---------- | -------------------------------------------------------------------------------------------- |
| Poll interval       | 15 seconds | How often a worker looks for due monitors                                                    |
| Check deadline      | 1 to 30 s  | The monitor's timeout setting. One deadline covers DNS validation, redirects and the request |
| Scheduler check cap | 60 seconds | The scheduler stops waiting for a check and releases its lease                               |
| Lease length        | 90 seconds | Longer than the check cap, so a lease only expires when a worker died                        |

The lease is deliberately longer than the scheduler's cap. If it were shorter, a slow but healthy check could lose its lease and be claimed by another worker while still running. The HTTP part of a check always ends within the monitor's timeout, so the 60 second cap is a backstop for the rest of the work, such as writing the result to the database.

## Failure scenarios

| Situation                               | What happens                                                                                                               |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Check succeeds or fails normally        | Result recorded, lease released, `last_started_at` set                                                                     |
| Check work hangs past 60 seconds        | The scheduler logs an error, releases the lease and moves on                                                               |
| Release call fails                      | The lease is left in place and expires after at most 90 seconds, then the monitor is claimable again                       |
| Worker is killed mid check              | Release never runs, so `last_started_at` keeps its old value. After the lease expires the monitor is immediately due again |
| Worker offline for hours                | On restart, every monitor is overdue. Each is claimed once and gets one check. There is no backfill                        |
| Two workers poll at the same instant    | Each claims different monitors. A monitor is never claimed by both                                                         |
| Worker lease expired, another took over | The late release from the old worker matches nothing and is ignored                                                        |
| Monitor disabled after being claimed    | `run-monitor-check` re-reads the monitor, finds it disabled and skips the check. The lease is still released               |

## Known limitations

- **Checks start on poll boundaries.** Due checks are only noticed when a poll runs, so a check can start up to one poll interval (15 seconds) after it becomes due. The cadence is steady over time, because the next due time counts from the claim, but individual checks do not start at exact interval multiples. The incident lifecycle allows for this by treating a gap longer than two intervals plus 60 seconds as a break in the failure streak.
- **The ensure step runs on every poll.** It is one cheap statement while monitors are capped at 50 per user, and it is the first place to look if the number of users grows large.
- **The scheduler's cap does not cancel the work.** When the 60 second cap fires, the lease is released but the underlying check keeps running. If that were a hung database call, a second worker could claim the monitor and produce an overlapping result. The result would be at most one duplicate check row, and the streak state stays consistent, because each result is recorded in a transaction that locks the monitor's streak row.
- **No missed check accounting.** Downtime is not recorded as failed checks. Uptime is computed from checks that exist, so a long worker outage does not lower it.
