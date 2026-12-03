# Architecture

This document describes how Sentinel is split into processes, how data flows between them, and how the database enforces user isolation. Related documents cover the [worker lease design](worker-leases.md), the [incident lifecycle](incident-lifecycle.md), [SSRF defense](ssrf-defense.md) and [retention and performance](retention-and-performance.md).

## Overview

Sentinel runs as two processes that share one PostgreSQL database (Neon).

```text
Browser
   |
   v
Next.js web app (Vercel) ---- sentinel_app ----+
                                                |
                                                v
                                       PostgreSQL (Neon)
                                                ^
                                                |
Worker (Node.js, any host) -- sentinel_worker --+
   |
   v
Monitored HTTP endpoints
```

The web app never runs checks. The worker never serves pages. They communicate only through the database, which keeps each side simple and lets either be restarted, scaled or replaced without touching the other.

## Why a separate worker

Checks must run on a schedule, at fixed intervals, whether or not anyone has a page open. Serverless functions are built for short request and response work and are a poor fit for a long-running polling loop. A dedicated process also gives control over concurrency, graceful shutdown and the network the checks originate from. The cost is that the worker needs its own host, which is why the README describes both a self-run demo setup and a Render Background Worker.

## Web application

- Pages are server rendered. Server components call data functions in `src/lib/data` and pass the results to client components as props.
- Route handlers in `src/app/api` serve the JSON API.
- Better Auth manages accounts and sessions. Its delete-user endpoint is not enabled, and account deletion goes through a grace period handled by the worker.
- Write routes share a rate limit policy, authentication routes have their own rules, and account deletion has a tighter one. All use Upstash Redis, and all fail open if Redis is unreachable or not configured.
- Web environment variables are validated when the server starts, through `src/instrumentation.ts`. That does not run during `next build`. `DATABASE_URL` is also read when route modules load, so it must be present at build time.

## Worker

The entry point is `src/worker/index.ts`. It runs three loops:

| Loop            | Cadence                        | Purpose                                              |
| --------------- | ------------------------------ | ---------------------------------------------------- |
| Monitor polling | Every 15 seconds               | Claim due monitors and run their checks              |
| Account purger  | Every 15 seconds, with polling | Purge accounts whose deletion grace period has ended |
| Retention       | At startup, then hourly        | Roll up and delete old check results                 |

Supporting modules:

- `scheduler.ts` limits concurrency to 10 checks per instance, applies a 60 second cap per check and releases leases after each check.
- `lease-store.ts` claims due monitors and releases leases.
- `run-monitor-check.ts` re-reads the monitor, runs the HTTP check and records the result.
- `http-check.ts` performs the request with SSRF defenses.
- `record-check.ts` stores each result and the streak update in one transaction, and opens or resolves incidents through `incident-lifecycle.ts`.
- `purge-accounts.ts` and `retention.ts` wrap the two database functions the worker calls for maintenance.

The worker logs one JSON object per line with its instance ID, which makes several instances distinguishable in combined logs. On SIGINT or SIGTERM it stops polling, waits for in-flight work, closes its connection pool and exits. A 30 second timer forces an exit with code 1 if shutdown hangs, so a supervisor can restart it.

## Data model

Tables live in two schemas. The `auth` schema belongs to Better Auth. The `app` schema holds the product data.

| Table                  | Purpose                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| `monitors`             | Monitor configuration. Soft deleted. Interval 60 to 86400 s, timeout 1000 to 30000 ms, thresholds 1 to 10    |
| `check_results`        | One row per check. Status is `up`, `down` or `timeout` as written by the worker. Indexed on monitor and time |
| `incidents`            | Outages. A partial unique index allows only one open incident per monitor                                    |
| `projects`             | Groups of monitors                                                                                           |
| `user_settings`        | Per-user defaults                                                                                            |
| `account_deletions`    | Pending account deletions and their grace period                                                             |
| `monitor_state`        | Worker-only failure and recovery streaks                                                                     |
| `monitor_leases`       | Worker-only claims that prevent two workers checking the same monitor                                        |
| `check_rollups_hourly` | Hourly aggregates of check results                                                                           |
| `rollup_state`         | Singleton row holding the rollup watermark                                                                   |

The status enum also contains `error`, but the worker does not write it. Connection errors, DNS failures and blocked targets are recorded as `down` with the reason stored on the check, and a check is recorded as `timeout` when its error text indicates one.

## Database roles

There are three application roles, all created with SQL as `NOINHERIT`, with no superuser and no `BYPASSRLS`.

| Role                | Used by                   | Purpose                                                                       |
| ------------------- | ------------------------- | ----------------------------------------------------------------------------- |
| `sentinel_app`      | Web application           | Reads and writes the signed-in user's data, always constrained by RLS         |
| `sentinel_worker`   | Worker                    | Least privilege access to what monitoring needs, including worker-only tables |
| `sentinel_migrator` | Migrations and test setup | Owns every table and the SECURITY DEFINER functions                           |

Roles must be created with SQL. A role created through the Neon console becomes a member of `neon_superuser`, which would defeat the isolation described here.

The Neon project owner role (`neondb_owner`) bypasses RLS. It is used only for one-off bootstrap and for the Neon SQL editor. Query plans captured in the SQL editor therefore do not reflect what the web app experiences.

The connection strings map to roles as follows: `DATABASE_URL` is `sentinel_app` through the pooled endpoint, `MONITOR_WORKER_DATABASE_URL` is `sentinel_worker`, and `MIGRATION_DATABASE_URL` is `sentinel_migrator` through the direct endpoint. The migrator connection is used only by `drizzle.config.ts` and the integration test helpers, never by the running app or the worker.

## Row-Level Security

Every policy in the `app` schema is scoped to exactly one role, either `sentinel_app` or `sentinel_worker`. A policy written for one role has no effect on the other, so the worker's broader reach cannot leak into the web app.

### Web role policies

User-owned tables have a policy that compares the row's owner to a per-transaction setting:

```sql
owner_id = current_setting('app.user_id', true)
```

| Table                  | Access for `sentinel_app`                                     | Ownership column |
| ---------------------- | ------------------------------------------------------------- | ---------------- |
| `monitors`             | All commands, own rows only                                   | `owner_id`       |
| `projects`             | All commands, own rows only                                   | `owner_id`       |
| `user_settings`        | All commands, own rows only                                   | `user_id`        |
| `account_deletions`    | All commands, own rows only                                   | `user_id`        |
| `check_results`        | Read only, through the parent monitor's owner                 | via `monitors`   |
| `incidents`            | Read only, through the parent monitor's owner                 | via `monitors`   |
| `check_rollups_hourly` | Read only, through the parent monitor's owner                 | via `monitors`   |
| `rollup_state`         | Read only, no ownership condition (a single global watermark) | none             |

The web role has no policy at all on `monitor_leases` or `monitor_state`, so it cannot see them. The web role also cannot insert, update or delete check results, incidents or rollups. Those are written only by the worker or by SECURITY DEFINER functions.

Every web data function runs inside a transaction that begins by setting the user context for that transaction only:

```sql
SELECT set_config('app.user_id', <userId>, true);
```

The third argument makes the setting local to the transaction, so it cannot leak to another request that reuses the same pooled connection. This is what makes RLS safe together with connection pooling.

Consequences of this design:

- A bug in application code that forgets a `WHERE owner_id = ...` clause still cannot return another user's rows, because the database filters them.
- With no `app.user_id` set, `current_setting(..., true)` returns null, the comparison is not true, and the policies match no rows. A missing user context fails closed.
- The application never uses a role that bypasses RLS, and this must not be introduced as a shortcut.
- The ownership check on child tables is planned as a hashed subplan, not a per-row lookup, so it does not slow down large reads (see [retention and performance](retention-and-performance.md)).

### Worker role policies

The worker has no owner context. Its policies are limited by monitor state instead:

| Table            | Access for `sentinel_worker`                                             |
| ---------------- | ------------------------------------------------------------------------ |
| `monitors`       | Read, for monitors that are enabled and not deleted                      |
| `check_results`  | Insert only, for enabled and not deleted monitors                        |
| `incidents`      | Read, insert and update, for enabled and not deleted monitors. No delete |
| `monitor_leases` | All commands, for enabled and not deleted monitors                       |
| `monitor_state`  | All commands, for enabled and not deleted monitors                       |

Two things follow from these policies:

- The worker can only act on monitors that are enabled and not deleted. A disabled or deleted monitor cannot receive new results through the worker role, which is why a monitor is re-read and re-checked for those conditions on every run.
- The same condition applies to incident updates. As the policies are written, the worker cannot resolve an incident on a monitor that is currently disabled, so such an incident would stay open until the monitor is enabled again. This follows from the policy text and has not been tested separately.

The worker has no read policy on `check_results`, because it only inserts results. It writes rollups and deletes old rows only through the maintenance functions below.

## SECURITY DEFINER functions

Some work crosses user boundaries, such as purging accounts whose grace period has ended and rolling up and deleting old check results for every user. These are implemented as SECURITY DEFINER functions owned by `sentinel_migrator`, and the worker is granted execute on them:

- `app.purge_due_account_deletions()`
- `app.run_check_retention()`

The worker calls the function and does not receive broad table access for these jobs. `run_check_retention` is also written defensively: its `search_path` is pinned to `pg_catalog` and `pg_temp`, its time zone is fixed to UTC, and its work is bounded by parameters (168 hours of rollup and 20,000 deleted rows per run by default). Execute grants and function ownership are verified after each migration.

## Migrations

Migrations are managed with Drizzle Kit and applied as `sentinel_migrator`. Drizzle does not emit grants, so GRANT statements are appended by hand to each migration that needs them. Applied migrations are never edited. The README describes the full workflow and the checks to run afterwards.

## Failure behavior

| Situation                      | Result                                                                                          |
| ------------------------------ | ----------------------------------------------------------------------------------------------- |
| Worker stops                   | Monitoring pauses and the dashboard shows a stale banner. Leases expire within 90 seconds       |
| Worker crashes mid check       | The lease expires and the monitor is claimed again. The in-flight check is lost, not recorded   |
| Worker restarts after downtime | Each overdue monitor is checked once. Missed checks are not backfilled                          |
| Two workers run together       | Claims use `FOR UPDATE SKIP LOCKED`, so each monitor is claimed by at most one worker at a time |
| Redis unreachable              | Rate limiting fails open and logs the error                                                     |
| Upstash variables missing      | Rate limiting is off, with a single warning logged                                              |
| Database unavailable           | The worker logs the failure and tries again on the next poll                                    |
