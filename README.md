# Sentinel

[![CI](https://github.com/JOSIAHTHEPROGRAMMER/sentinel/actions/workflows/ci.yml/badge.svg)](https://github.com/JOSIAHTHEPROGRAMMER/sentinel/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Neon-336791?logo=postgresql&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38bdf8?logo=tailwindcss&logoColor=white)

Sentinel is an API and endpoint monitoring platform built with Next.js, TypeScript and PostgreSQL. Users register HTTP endpoints, and a separate background worker checks them on a schedule, records every result, tracks response times and uptime, and opens and resolves incidents automatically as services fail and recover.

Sentinel is a portfolio project. The company shown on the public pages is fictional.

Live demo: https://sentinel-red-nine.vercel.app

## Screenshot

![Sentinel landing page](public/images/home-screen.webp)

## Features

- **Authentication:** email and password sign-in with Better Auth.
- **Monitor management:** create, edit, enable, disable and delete monitors, with a configurable interval (60 to 86400 seconds), timeout (1 to 30 seconds), and failure and recovery thresholds (1 to 10 checks).
- **Automated checks:** a dedicated worker runs recurring HTTP checks. Each result is recorded as up, down or timeout. Connection errors, DNS failures and blocked targets are recorded as down, with the reason stored on the check.
- **Incidents:** an incident opens after the failure threshold is reached and resolves after the recovery threshold. Start and resolution times are back-dated to the first failing and first recovering check.
- **Metrics:** uptime, average response time and incident counts over several ranges, with trend charts.
- **Projects:** group monitors into projects.
- **Settings:** profile, monitoring defaults, password change and account deletion with a grace period.
- **Public site:** landing page, about, careers, contact, privacy, terms and a documentation site.
- **Data retention:** raw check results are kept for 90 days and rolled up hourly before deletion, so long-range views stay fast and accurate.

## Tech stack

| Category               | Technology                                            |
| ---------------------- | ----------------------------------------------------- |
| Framework              | Next.js 16 (Turbopack), React 19 with React Compiler  |
| Language               | TypeScript                                            |
| Styling                | Tailwind CSS 4 with design tokens, lucide-react icons |
| Authentication         | Better Auth                                           |
| Database               | PostgreSQL on Neon                                    |
| ORM and migrations     | Drizzle ORM, Drizzle Kit                              |
| Rate limiting          | Upstash Redis                                         |
| HTTP checks            | undici                                                |
| URL and IP validation  | Node.js DNS, ipaddr.js                                |
| Unit and integration   | Vitest                                                |
| End to end             | Playwright (Chromium)                                 |
| Formatting and linting | Biome                                                 |
| Background processing  | Dedicated Node.js worker, run with tsx                |
| CI                     | GitHub Actions                                        |

## Documentation

| Document                                                       | Contents                                                    |
| -------------------------------------------------------------- | ----------------------------------------------------------- |
| [Architecture](docs/architecture.md)                           | Processes, data model, database roles, Row-Level Security   |
| [Worker leases](docs/worker-leases.md)                         | How monitors are claimed, overlap prevention, failure cases |
| [Incident lifecycle](docs/incident-lifecycle.md)               | Thresholds, streaks, back-dating, gaps in checking          |
| [SSRF defense](docs/ssrf-defense.md)                           | How user-supplied URLs are validated and connected to       |
| [Retention and performance](docs/retention-and-performance.md) | Rollups, the watermark, retention job, measurements         |
| [Account API](docs/api.md)                                     | `/api/me` and `/api/account/deletion`                       |

## Architecture overview

Sentinel is two processes that share one database.

**Web application (Next.js).** Pages are server rendered. Server components call data functions and pass props to client components. The web app handles authentication, monitor management, API routes, dashboards and the public site. It never runs checks.

**Worker (Node.js).** A separate process in `src/worker`. Every 15 seconds it claims monitors that are due, runs the checks, records results and updates incident state. It also runs an account purger and an hourly retention job.

Key design points:

- **Overlap prevention.** The worker claims monitors with `FOR UPDATE SKIP LOCKED` and 90 second leases. A lease is released after each check, and an expired lease makes a monitor claimable again, so a crashed worker never blocks monitoring. One or several worker instances are both safe.
- **Overdue monitors.** After downtime, each overdue monitor is checked once. Missed checks are not backfilled.
- **Incident lifecycle.** Thresholds decide when an incident opens and resolves. The streak restarts after a gap longer than two check intervals plus 60 seconds, so downtime of the worker itself is not counted as a service failure. Only one open incident per monitor is allowed, enforced by a partial unique index.
- **Metric definitions.** Uptime is successful checks divided by total checks, floored to two decimals, and is empty when there are no checks. Average response time uses successful checks only. Soft-deleted monitors are excluded from analytics.

### Database security

Sentinel uses PostgreSQL Row-Level Security for user isolation, with three database roles:

| Role                | Used by         | Notes                                         |
| ------------------- | --------------- | --------------------------------------------- |
| `sentinel_app`      | Web application | Owner-scoped RLS keyed on `app.user_id`       |
| `sentinel_worker`   | Worker          | Least privilege, access to worker-only tables |
| `sentinel_migrator` | Migrations      | Owns tables and SECURITY DEFINER functions    |

All roles are created with SQL as `NOINHERIT`, with no superuser and no `BYPASSRLS`. Do not create them through the Neon console, because console-created roles become members of `neon_superuser`. Every web data function runs in a transaction that first sets `app.user_id` for that transaction only. Policies compare row ownership to that setting, so a request with no user context matches no rows. Every policy is scoped to a single role, so the worker's policies never widen what the web role can see. RLS is never bypassed.

### Retention and rollups

Raw check results are kept for 90 days. Before deletion, each complete UTC hour is rolled up (total checks, successful checks, latency sum and count) with a two hour lag and a watermark, and raw rows are only deleted after their hour has been rolled up. Rollups are kept for 400 days, and incidents are kept until the account is deleted. The dashboard summary and trend read rollups for complete hours before the watermark plus raw rows for the partial head and for anything after the watermark, so a stalled job never undercounts.

On a dataset of 1.3 million check rows (10 monitors at 60 second intervals), the 30 day dashboard queries dropped from roughly 140 ms and 330 ms to low single digit milliseconds with identical results. See [Retention and performance](docs/retention-and-performance.md).

### Security

- **Row-Level Security** on all user data, with separate roles for web, worker and migrations.
- **SSRF defense.** When a monitor is saved, its URL is checked without any network access: only http and https, no embedded credentials, no reserved names such as `localhost`, and no IP literal outside ordinary public unicast. Before every check, and for every redirect hop, the hostname is resolved and every returned address must be public, including IPv4-mapped IPv6 addresses. The connection then uses only those validated addresses, so DNS rebinding does not work. Redirects are followed manually (at most 3), and responses are read up to 64 KB. See [SSRF defense](docs/ssrf-defense.md).
- **Rate limiting** with Upstash Redis:

  | Scope                               | Limit              |
  | ----------------------------------- | ------------------ |
  | Sign-in                             | 10 per minute      |
  | Sign-up                             | 10 per hour per IP |
  | Change password                     | 5 per minute       |
  | Other authentication routes         | 100 per minute     |
  | Write routes (per user)             | 30 per minute      |
  | Account deletion request (per user) | 5 per 10 minutes   |

  The authentication limits are enforced in production only and never run under `npm run dev`. Limiting fails open: if Redis is unreachable the error is logged and requests are allowed, and if the Upstash variables are missing, limiting is off with a single warning. Production deployments must set them.

- **Client IP.** Authentication limits use the `x-forwarded-for` header. Vercel sets it itself, so it cannot be spoofed there. A host that does not overwrite it would let a client choose its own value and avoid the limits.
- **Monitor cap** of 50 per user.
- **Account deletion.** Better Auth's built-in delete-user endpoint is not enabled. Deletion goes through `/api/account/deletion`, which requires the password and the account email, applies a grace period and signs the user out everywhere. After the grace period the worker deletes the user, and foreign key cascades remove everything the user owns, including monitors, check results and incidents.

## Getting started

### Prerequisites

- Node.js 24 and npm
- A Neon account (the free plan is enough)
- An Upstash Redis database for rate limiting

### 1. Clone and install

```bash
git clone https://github.com/JOSIAHTHEPROGRAMMER/sentinel.git
cd sentinel
npm install
```

### 2. Set up the database

Use a development branch of your Neon project. Create the three roles with SQL (see Database security), create the `auth` and `app` schemas, and grant the roles the access they need. Then copy the example environment file and fill it in:

```powershell
Copy-Item .env.example .env.local
Copy-Item .env.worker.example .env.worker
```

### 3. Apply migrations

```bash
npx drizzle-kit migrate
```

This uses `MIGRATION_DATABASE_URL` and requires the `sentinel_migrator` role.

### 4. Run the app and the worker

```bash
npm run dev
```

In a second terminal:

```bash
npm run worker
```

Open http://localhost:3000, create an account and add a monitor. Both processes must be running for checks to happen.

## Environment variables

### Web application

| Variable                         | Description                                                                         |
| -------------------------------- | ----------------------------------------------------------------------------------- |
| `DATABASE_URL`                   | Pooled connection string for the `sentinel_app` role                                |
| `BETTER_AUTH_SECRET`             | Secret used by Better Auth. Generate a unique value per environment                 |
| `BETTER_AUTH_URL`                | Public base URL. Must match the deployed domain, and be updated for a custom domain |
| `UPSTASH_REDIS_REST_URL`         | Upstash REST URL. Use a separate database for production                            |
| `UPSTASH_REDIS_REST_TOKEN`       | Upstash REST token                                                                  |
| `ACCOUNT_DELETION_GRACE_MINUTES` | Optional. Default 43200 (30 days). Use a small value in development                 |

`DATABASE_URL` must be set at build time, because route modules read it when Next.js collects page data, and a build without it fails. Other web variables are validated when the server starts (`src/instrumentation.ts`), which does not run during `next build`. Set every variable before deploying.

### Worker

| Variable                      | Description                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------ |
| `MONITOR_WORKER_DATABASE_URL` | Connection string for the `sentinel_worker` role. The only variable the worker needs |

### Migrations, seeds and tests

| Variable                  | Description                                                                                                |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `MIGRATION_DATABASE_URL`  | Direct connection string for `sentinel_migrator`. Used by `drizzle.config.ts` and integration test helpers |
| `ALLOW_INTEGRATION_TESTS` | Set to `true` in local `.env.local` only. Never in production                                              |
| `SEED_USER_EMAIL`         | Existing user that `npm run seed` attaches demo data to                                                    |

### Environment files

- `.env.local` points at the development database and is used by dev, tests, seeds and Drizzle.
- `.env.worker` holds only `MONITOR_WORKER_DATABASE_URL` for a production worker run from a local machine. It is separate on purpose: the guarded integration tests write through the worker URL when enabled, so keeping production out of `.env.local` means they can never write to production. It must be gitignored.
- Never run seed or perf scripts against production.

## Scripts

| Command                    | Description                                                              |
| -------------------------- | ------------------------------------------------------------------------ |
| `npm run dev`              | Start the Next.js development server                                     |
| `npm run build`            | Build for production                                                     |
| `npm run start`            | Start the production server                                              |
| `npm run worker`           | Start the worker using `.env.local`                                      |
| `npm run worker:prod`      | Start the worker using `.env.worker`                                     |
| `npm run worker:start`     | Start the worker using variables from the host environment (no env file) |
| `npm run format`           | Format with Biome                                                        |
| `npm run verify`           | Biome checks plus unit tests                                             |
| `npm run test:integration` | Integration tests against the real development database                  |
| `npm run test:e2e`         | Playwright end to end tests                                              |
| `npm run seed`             | Add demo data for `SEED_USER_EMAIL` (development only)                   |
| `npm run perf:*`           | Performance seed, explain and compare tools (development only)           |

## Migrations workflow

1. Start from a clean git status.
2. Generate the migration: `npx drizzle-kit generate --name=<name>`.
3. Review the SQL. Drizzle does not emit grants, so append the required `GRANT` statements by hand.
4. Apply it: `npx drizzle-kit migrate`.
5. Verify policies (`pg_policies`), role grants, function owners and execute permissions, and the applied migration count.

Never edit a migration that has been applied.

## Testing

- **`npm run verify`** runs Biome and the Vitest unit tests with a mocked database. It covers validators, the scheduler, lease store, incident lifecycle, check recording, the HTTP check, the rate limiter, environment validation, analytics math, the retention runner and all API routes.
- **`npm run test:integration`** runs against the real Neon development branch. It requires `ALLOW_INTEGRATION_TESTS=true` and `MIGRATION_DATABASE_URL` in `.env.local`. Suites cover analytics, monitor checks, monitor health, projects, incidents, settings and account deletion, the incident workflow and retention.
- **`npm run test:e2e`** runs 33 Playwright tests. It builds and starts the app on port 3100 with a throwaway auth secret, so stop `npm run dev` first. If the build fails on a stale reference, delete `.next`.

### Continuous integration

GitHub Actions runs `npm run verify` and `npm run build` on every push to `main` and every pull request, using placeholder environment values and no secrets. The integration and end to end tests write to a real database, so they are run locally and are not part of CI.

## Deployment

### Web application: Vercel

1. Create a Neon `production` branch and bootstrap the three roles and schemas with SQL.
2. Apply migrations to it as `sentinel_migrator`, then compare policy, grant and migration counts against development.
3. Import the repository into Vercel and set these variables: `DATABASE_URL` (pooled, `sentinel_app`), `BETTER_AUTH_SECRET` (a new value), `BETTER_AUTH_URL` (the production domain), `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (a separate production Redis database). Do not set migration, worker, seed or test variables on Vercel.
4. If you add a custom domain, update `BETTER_AUTH_URL` to match.

### Worker

The worker is an ordinary Node process and runs on any host, as one or several instances.

**Demo deployment.** The live demo uses Vercel for the web app and Neon for the database. To avoid hosting cost, the worker was run on the author's own device with `npm run worker:prod` against the production database, so checks run only while that device is on and online.

**Production option: Render Background Worker.** Render has no free plan for background workers. The Starter instance (512 MB, 0.5 CPU) is listed at $7 per month at the time of writing, so check current pricing. To deploy:

1. Create a new Background Worker service from the repository.
2. Build command: `npm ci`
3. Start command: `npm run worker:start`
4. Environment: set only `MONITOR_WORKER_DATABASE_URL`, with the production `sentinel_worker` connection string. Services on Render do not share environment variables, and the worker needs none of the web variables.
5. After the first deploy, check the logs for `worker.started` and `check.completed` lines.

`tsx` is a runtime dependency so the worker can start from TypeScript source without a build step. `worker:start` takes no env file because hosts inject environment variables.

### Verifying a worker

- Logs are JSON, one event per line, with the worker instance ID. Look for `worker.started` and `check.completed`.
- Retention logs `retention.completed` only when a run actually rolled up hours or deleted rows, so a run with nothing to do logs nothing. After the worker has been running for a few hours, `rollup_state` should have advanced to within roughly two to three hours of the current time.
- The dashboard shows a stale banner when no worker is recording checks.

## Limitations

- **Monitoring depends on the worker.** If the worker is off, monitoring pauses. Uptime figures do not count missing checks, so a long worker outage inflates uptime instead of lowering it.
- **Check origin.** Checks come from the worker's network, so a self-hosted worker checks from that location.
- **Windows shutdown.** Node on Windows cannot receive SIGTERM from service managers, so graceful shutdown may not run when a Windows service is stopped. A forced kill is still safe: any lease held expires in 90 seconds and the monitor is claimed again. On Linux hosts and in containers, SIGTERM triggers a clean shutdown.
- **Per-check time limit.** A single deadline equal to the monitor's timeout (at most 30 seconds) covers DNS validation, redirects and the request. The scheduler also stops waiting after 60 seconds, but that does not cancel the underlying work. In the unlikely case of a hung database call, a second check could overlap, producing at most one duplicate result row.
- **Check classification.** A failure is recorded as a timeout only when the error text indicates one. All other failures are recorded as down.
- **Hostname checks happen at check time.** A hostname that resolves to a private address can be saved, and its checks then fail with a clear reason. No request is ever sent to the private address.
- **Retention throughput.** Each call of the retention function rolls up at most 168 hours and deletes at most 20,000 raw rows, and a run makes at most 24 calls. Normal volumes are far below this, but a very large backlog takes several runs to clear.
- **No password reset.** There is no email infrastructure, so there is no forgot-password flow.
- **Terms acceptance** at sign-up is checked in the browser and is not stored server-side.
- **Theme.** The interface follows the system light or dark preference. There is no theme toggle.

## Troubleshooting

- **Build fails with `DATABASE_URL is not configured`.** The variable must be set at build time. In CI and Vercel, set it before the build.
- **Worker exits immediately with a connection error.** Check `.env.worker` for a malformed connection string, such as an extra `=` or stray quotes. The worker logs the underlying cause of the error, which usually names the problem.
- **A supervisor keeps restarting a failing worker.** A startup failure exits with code 1 immediately, so configure a restart delay of 30 to 60 seconds.
- **Build fails after deleting routes.** Delete the `.next` folder and rebuild.
- **`npm run test:e2e` cannot start.** Stop `npm run dev` first, because the tests use their own server on port 3100.
- **Integration tests refuse to run.** Set `ALLOW_INTEGRATION_TESTS=true` and `MIGRATION_DATABASE_URL` in `.env.local`.
- **Dashboard shows a stale banner.** The worker is not running or cannot reach the database.
- **A monitor fails with `URL resolves to a non-public address`.** The hostname resolves to a private or reserved address, which Sentinel refuses to connect to. Use a publicly reachable URL.
- **Sign-in returns 403.** `BETTER_AUTH_URL` does not match the domain you are using.
- **Rate limits never trigger.** Authentication limits run in production only, and all limiting is off if the Upstash variables are missing.

## Project structure

```text
src/
├── app/
│   ├── (auth)/             sign-in and sign-up
│   ├── (dashboard)/        overview, monitors, projects, incidents, settings
│   ├── (marketing)/        landing page, about, careers, contact, privacy, terms, docs
│   └── api/                route handlers
├── components/
│   ├── ui/                 shared interface components
│   ├── charts/
│   ├── layout/
│   └── marketing/
├── features/
│   └── docs/               documentation site registry and pages
├── lib/
│   ├── auth/
│   ├── data/               server-side data functions
│   ├── db/
│   ├── monitoring/         scheduler, leases, HTTP check, incidents, retention
│   └── validation/
└── worker/
    └── index.ts            worker entry point
docs/                       architecture and design documents
scripts/                    seed and performance tools
```

## Development

Before committing, run:

```bash
npm run format
npm run verify
npm run build
```

## License

This project is developed as a personal software engineering project.
