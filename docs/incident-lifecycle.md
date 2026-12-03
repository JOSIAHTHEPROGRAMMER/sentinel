# Incident lifecycle

This document explains how Sentinel turns individual check results into incidents. The decision logic is a pure function, `decideLifecycle` in `src/lib/monitoring/incident-lifecycle.ts`. It takes the previous streak state, the new check outcome and the monitor's thresholds, and returns the new streak state plus any instruction to open or resolve an incident. It performs no database access, which is why it is covered by unit tests with no mocking. The storage side is `src/lib/monitoring/record-check.ts`. See also the [architecture overview](architecture.md).

## Goals

- A single failed check should not raise an incident. Thresholds absorb one-off blips.
- Incident start and end times should reflect when the problem actually began and ended, not when the threshold happened to be reached.
- Downtime of Sentinel itself must not be mistaken for downtime of a monitored service.

## Inputs

Each monitor has two thresholds, both between 1 and 10:

| Setting             | Meaning                                                     |
| ------------------- | ----------------------------------------------------------- |
| `failureThreshold`  | Consecutive failed checks needed to open an incident        |
| `recoveryThreshold` | Consecutive successful checks needed to resolve an incident |

A check counts as a failure when its status is anything other than up. The worker records a failed check as `timeout` when the error text indicates a timeout, and as `down` otherwise, including connection errors, DNS failures and blocked targets. Each outcome carries a success flag, the time it was recorded and a reason string. For a failure the reason is the error text, or `HTTP <status>` when the server answered with an error status.

The recorded time is taken when the check finishes, not when the request started. Incident start and resolve times, and the gap logic below, are all based on those completion times.

## Streak state

The worker keeps one streak record per monitor in the worker-only `monitor_state` table:

| Field                    | Meaning                                                  |
| ------------------------ | -------------------------------------------------------- |
| `consecutiveFailures`    | Current run of failed checks, zero after any success     |
| `consecutiveSuccesses`   | Current run of successful checks, zero after any failure |
| `failureStreakStartedAt` | Time of the first failure in the current failure run     |
| `successStreakStartedAt` | Time of the first success in the current success run     |
| `failureReason`          | Reason recorded on the first failure of the run          |
| `lastCheckedAt`          | Time of the previous check                               |

Only one of the two streaks is ever active. A success resets the failure streak completely, and a failure resets the success streak completely.

## Decision rules

For each new outcome:

1. **Gap check.** If the time since `lastCheckedAt` is greater than the stale threshold for the monitor's interval, the previous state is discarded and the outcome starts a fresh streak. See the next section.
2. **Success.** Increment the success streak, and record the time of its first success. If the streak has reached `recoveryThreshold`, return an instruction to resolve the incident with `resolvedAt` set to the time of the **first** success in the streak.
3. **Failure.** Increment the failure streak, recording the time and reason of its first failure. If the streak has reached `failureThreshold`, return an instruction to open an incident with `startedAt` set to the time of the **first** failure in the streak and the reason from that first failure.

Back-dating is the important detail. With a failure threshold of 3, an incident is opened by the third failure but starts at the first, so the recorded outage duration includes the time spent confirming it. The same applies to resolution: it is stamped at the first success of the recovering run, not the last.

## Storing the decision

`recordMonitorCheck` applies a decision inside a single database transaction. In order:

1. Insert the check result.
2. Read the monitor's streak row with `FOR UPDATE`, so two overlapping checks of the same monitor cannot read the same streak.
3. Run `decideLifecycle`.
4. Upsert the new streak state.
5. If the decision says to open an incident, insert it.
6. If the decision says to resolve, update the monitor's open incident.

All of this commits or rolls back together, so a crash cannot leave a recorded check without its streak update.

The decision function returns an open instruction on every failing check once the threshold is met, and a resolve instruction on every successful check once the recovery threshold is met. Turning that into at most one incident is the job of the storage layer:

- Opening uses an insert that does nothing if the monitor already has an open incident. The partial unique index (one row per monitor where `resolved_at IS NULL`) makes this safe even with concurrent writers.
- Resolving updates only the rows where `resolved_at IS NULL`. When no incident is open, it matches nothing.

So repeated instructions are harmless, and a long outage produces exactly one incident.

## Worked example

Failure threshold 3, recovery threshold 2, interval 60 seconds.

| Check time | Result  | Failure run | Success run | Outcome                                       |
| ---------- | ------- | ----------- | ----------- | --------------------------------------------- |
| 10:00      | Failure | 1           | 0           | Nothing                                       |
| 10:01      | Failure | 2           | 0           | Nothing                                       |
| 10:02      | Failure | 3           | 0           | Open incident, started at 10:00               |
| 10:03      | Failure | 4           | 0           | Open instruction again, ignored, one incident |
| 10:04      | Success | 0           | 1           | Nothing                                       |
| 10:05      | Success | 0           | 2           | Resolve incident, resolved at 10:04           |

A pattern of failure, success, failure, failure never opens an incident with a threshold of 3, because the success in the middle resets the failure run to zero.

## Gaps in checking

The streak must be made of checks that actually ran close together. If the worker was stopped, the monitor was disabled for a while, or the machine slept, two failures on either side of the gap are not consecutive failures of the service. When the time between checks exceeds the stale threshold, the previous state is dropped and counting restarts from the new check.

The stale threshold is two check intervals plus a fixed 60 second margin, so a monitor with a 60 second interval has a threshold of 180 seconds. The same function, `staleThresholdMs` in `src/lib/data/staleness.ts`, is also used to decide whether a monitor looks stale on the dashboard. There, an enabled monitor counts as stale when the time since its most recent activity exceeds the threshold. Most recent activity is the later of its last check and its last update, so a monitor that was just created, edited or re-enabled is not shown as stale before it has had time to run. Disabled monitors are never stale.

Consequences of the gap rule:

- Failures separated by a gap in checking do not add up to an incident.
- A failure run that began before a gap and continues after it is dated from the first failure after the gap.
- An incident that is already open stays open across a gap. It resolves only when a fresh success run reaches the recovery threshold after checking resumes.

## Thresholds of one

With a threshold of 1 the streak logic collapses to a simple rule. A failure threshold of 1 opens an incident on the first failed check, and a recovery threshold of 1 resolves it on the first successful check. Back-dating then has no effect, because the first and last check of the run are the same.

## Limitations

- **Reason recorded once.** The incident reason is the reason of the first failure in the run. If the failure changes character partway through, for example from a timeout to a 500 response, the incident keeps the original reason.
- **Timeouts are detected from text.** A failure is stored as a timeout when its error message contains the phrase "timed out". Any other failure is stored as down.
- **Thresholds are read at check time.** Changing a monitor's thresholds applies to the next check, and an incident is not re-evaluated retroactively.
- **Thresholds in force are not stored on the incident.** An old incident does not record which thresholds produced it.
- **Back-dated times depend on check spacing.** A resolved time is the time of a check, so the true recovery moment may be earlier by up to one interval.
- **Incidents of disabled monitors.** The worker's database policy only lets it write incidents for monitors that are enabled and not deleted. As a result, an incident cannot be resolved by the worker while its monitor is disabled, and it stays open until the monitor is enabled again and recovers. This follows from the policy text and has not been tested separately.
