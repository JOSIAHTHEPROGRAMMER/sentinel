# Retention, rollups and performance

A monitor checked every 60 seconds produces 1,440 rows a day, so check results are the table that grows fastest. This document describes how Sentinel bounds that growth without making long-range charts wrong or slow, and what the measurements showed. The retention job is the SQL function `app.run_check_retention()` (added in migration 0010), driven by the worker through `src/lib/monitoring/retention.ts`. The dashboard side is in `src/lib/data/analytics.ts`. See also the [architecture overview](architecture.md).

## What is kept, and for how long

| Data              | Kept                         |
| ----------------- | ---------------------------- |
| Raw check results | 90 days                      |
| Hourly rollups    | 400 days                     |
| Incidents         | Until the account is deleted |

## Hourly rollups

Before raw rows are deleted, each complete UTC hour is summarized per monitor into `check_rollups_hourly`, one row per monitor and hour. A rollup stores four numbers:

| Column          | Meaning                                                   |
| --------------- | --------------------------------------------------------- |
| `total`         | Number of checks in the hour                              |
| `successful`    | Number of checks with status `up`                         |
| `latency_sum`   | Sum of response times of the `up` checks, in milliseconds |
| `latency_count` | Number of `up` checks that have a response time           |

These are sums and counts, not averages and percentages, so rollups can be added together across any number of hours and still give exact results. Uptime is successful divided by total, and average response time is the latency sum divided by the latency count, which matches the definitions used on raw rows: only successful checks contribute to response time.

Rollups are written with an upsert on `(monitor_id, hour_start)`, so recomputing an hour replaces its row instead of adding to it. Rollups cover every monitor, including soft-deleted ones. Deleted monitors are excluded when the dashboard reads the data, not when it is written.

## The watermark

`app.rollup_state` is a single-row table holding `rolled_through`: the point in time before which every complete hour has been rolled up. The retention function advances it as it works. The web role can read it, and everything that reads rollups uses it to decide where rollups end and raw rows begin.

If the row does not exist, the retention function does nothing and returns, and the dashboard reads raw rows only. A fresh database therefore works correctly before the first rollup.

## The retention function

Each call to `app.run_check_retention(max_hours, delete_batch)` is one transaction with a bounded amount of work. The defaults are 168 hours of rollup and 20,000 deleted raw rows per call. In order, it:

1. **Takes the lock.** It reads the watermark row with `FOR UPDATE SKIP LOCKED`. If another instance holds it, the call returns immediately with zero counts instead of waiting, so runs never overlap.
2. **Rolls up complete hours.** The rollup target is the start of the current hour minus 2 hours, so late writes to a recent hour are not missed, and never more than `max_hours` past the current watermark. Checks between the watermark and the target are aggregated and upserted, and the watermark moves to the target. The rollup writes and the watermark update commit together.
3. **Deletes old raw rows.** Raw rows are deleted only when they are older than 90 days and also older than the watermark, so a row is never deleted before its hour has been rolled up. Deletion goes monitor by monitor and stops once `delete_batch` rows have been removed in total.
4. **Deletes old rollups.** Rollups older than 400 days are removed. This step is not batched, because rollups are one row per monitor per hour.
5. **Returns** the number of hours rolled up and rows deleted.

The function is SECURITY DEFINER, owned by the migrator role, with its `search_path` pinned to `pg_catalog` and `pg_temp` and its time zone fixed to UTC, so the worker needs no direct access to the tables it maintains.

## The worker's retention runner

The worker runs the retention job once at startup and then every hour. One run of the runner calls the SQL function repeatedly, up to 24 times, until a call does nothing. A call that rolls up no hours and deletes no rows means the job has caught up, or another instance holds the lock. The runner also stops early if the worker is shutting down, and it never runs twice at once within one process.

Logging follows what actually happened:

- `retention.completed` is logged only when the run rolled up hours or deleted rows. Its fields are the hours rolled up, the rows deleted, the number of calls made and whether the run finished or stopped at the 24 call cap. A run with nothing to do logs nothing.
- `retention.failed` is logged with the error if a call throws, and the job is retried at the next hourly run.

Because each call and each run are bounded, a long backlog, such as after the worker was off for weeks, is cleared over several calls and, if needed, several hourly runs. Nothing is lost in the meantime, since the watermark only advances over hours that have been rolled up. Several worker instances are safe, because the lock makes at most one of them do the work at a time.

## How the dashboard reads data

The dashboard summary and trend functions (`getAnalyticsSummary` and `getDashboardTrend`) split the requested time range into three pieces and read each from the cheapest correct source. This applies to every range they are asked for.

| Piece  | Covers                                              | Read from      |
| ------ | --------------------------------------------------- | -------------- |
| Head   | From the start of the range to the first whole hour | Raw check rows |
| Middle | Whole hours up to the watermark                     | Hourly rollups |
| Tail   | From the watermark onward, up to now                | Raw check rows |

The three pieces are combined with `UNION ALL` and added up. They cannot overlap, because the middle starts at the first whole hour at or after the range start (capped at the watermark) and the tail starts exactly where the middle ends.

Edge cases follow from the same rule:

- If the watermark has not reached the range start, the middle is empty and the whole range is read from raw rows.
- If the watermark row does not exist, the whole range is read from raw rows.
- A stalled or failing retention job therefore never makes the dashboard undercount. Data the job has not summarized is read directly, so the cost of a stall is slower queries, not wrong numbers.

All of these reads run inside a transaction as the web role with the user context set, so Row-Level Security limits them to the signed-in user's monitors. Soft-deleted monitors are excluded in each of the three pieces.

Incident counts are not rolled up. Open now, started in the period and resolved in the period are counted separately, directly from the incidents table, again excluding soft-deleted monitors.

## Performance findings

Performance work was done on a synthetic heavy profile: 10 monitors checked every 60 seconds, about 1.3 million raw rows, on the development database branch.

| Finding                              | Result                                                                                 |
| ------------------------------------ | -------------------------------------------------------------------------------------- |
| 30 day dashboard queries on raw rows | About 140 ms and 330 ms for the two main aggregates                                    |
| The same queries reading rollups     | Low single digit milliseconds, with identical results                                  |
| Ownership check in RLS policies      | Planned as a hashed subplan, so it is not a per-row cost                               |
| Last check time per monitor          | One index lookup per monitor with a lateral query, instead of scanning every check row |

Identical results matter as much as speed. The comparison tool runs both approaches on the same data and checks that they agree before reporting timings.

### Measuring correctly

Query plans captured in the Neon SQL editor are misleading for this app. The editor connects as the project owner, which bypasses RLS, so its plans do not include the policy subplans that the web app's role pays for. Plans must be captured as the application role with a user context set. The `perf:explain` script does this.

### Tools

| Command                   | Purpose                                                   |
| ------------------------- | --------------------------------------------------------- |
| `npm run perf:seed`       | Create a moderate synthetic dataset                       |
| `npm run perf:seed:heavy` | Create the heavy profile described above                  |
| `npm run perf:explain`    | Capture query plans as the application role               |
| `npm run perf:compare`    | Compare raw and rollup reads for the same dashboard views |
| `npm run perf:cleanup`    | Remove the synthetic data                                 |

These scripts write synthetic data. They use `.env.local` and must never be run against production.

## Limitations

- **Uptime ignores missing checks.** Uptime is computed from checks that exist. If the worker is off for a day, that day contributes no checks and does not lower uptime.
- **Rollups are hourly.** Anything that needs finer resolution than one hour must read raw rows.
- **Data beyond 90 days is aggregate only.** Individual checks older than 90 days no longer exist. Only hourly totals remain, for 400 days.
- **One global watermark.** Retention state is a single row shared by all users, so a stalled job slows the queries that read rollups for everyone until it catches up, but does not change their results.
- **Backlogs clear gradually.** A call rolls up at most 168 hours and deletes at most 20,000 raw rows, and a run makes at most 24 calls. Normal volumes, even at the 50 monitor cap, are far below these limits.
- **Storage is shared.** Both Neon branches count against the same free storage cap, so synthetic perf data on the development branch should be cleaned up after measuring.
- **Measurements come from one profile.** The figures come from the synthetic profile above on a free Neon instance. Treat them as evidence that rollups remove the dependence on raw row count, not as guarantees of production latency.
