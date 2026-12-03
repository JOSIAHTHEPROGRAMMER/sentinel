# Internal API: account endpoints

The public documentation site describes the monitor, project, incident and settings endpoints. This document covers the two account endpoints that it does not: `/api/me` and `/api/account/deletion`. See also the [architecture overview](architecture.md).

All endpoints authenticate with the session cookie set by sign-in. There are no API keys. A request without a valid session receives status `401` with this body:

```json
{ "error": "Unauthorized" }
```

## GET /api/me

Returns the signed-in user.

**Response 200**

```json
{
	"user": {
		"id": "user id",
		"name": "Display name",
		"email": "user@example.com"
	}
}
```

No other fields are returned. This endpoint is not rate limited.

## /api/account/deletion

Account deletion is a request followed by a grace period, not an immediate delete. The request is recorded with a purge time. The worker purges the account after that time, and until then the request can be cancelled. The grace period is set by `ACCOUNT_DELETION_GRACE_MINUTES` and defaults to 43200 minutes (30 days). A user can have at most one pending request.

### GET

Returns the pending deletion request for the signed-in user. This endpoint is not rate limited.

**Response 200 when a request is pending**

```json
{
	"pending": {
		"requestedAt": "2026-01-01T00:00:00.000Z",
		"purgeAfter": "2026-01-31T00:00:00.000Z"
	}
}
```

**Response 200 when nothing is pending**

```json
{ "pending": null }
```

Both dates are ISO 8601 timestamps in UTC.

### POST

Requests deletion of the signed-in account.

**Request body.** A JSON object of at most 1024 characters with exactly two fields:

```json
{ "password": "current password", "email": "account email" }
```

Any other field is rejected. The `email` must match the account email, compared after trimming and lowercasing, which acts as a typed confirmation.

**Order of checks.** The first check that fails determines the response.

| Order | Check                                          | Status | Error                                                   |
| ----- | ---------------------------------------------- | ------ | ------------------------------------------------------- |
| 1     | Valid session                                  | 401    | `Unauthorized`                                          |
| 2     | Rate limit: 5 requests per 10 minutes per user | 429    | `Too many requests. Please try again shortly.`          |
| 3     | Declared or actual body size over 1024         | 413    | `Request body too large`                                |
| 4     | Body is valid JSON                             | 400    | `Invalid JSON body`                                     |
| 5     | Body is an object                              | 400    | `Request body must be an object`                        |
| 6     | No fields other than `password` and `email`    | 400    | `Unsupported fields in request`                         |
| 7     | Password present and within the maximum length | 400    | `Your password is required`                             |
| 8     | Email matches the account email                | 400    | `The email you typed does not match your account email` |
| 9     | Password verified through Better Auth          | 403    | `The password you entered is incorrect`                 |

Two details matter for security:

- The rate limit check runs before any validation, so every attempt counts toward the limit, including attempts with the wrong password. This policy is separate from the shared write limit and is deliberately tighter, because the endpoint checks a password.
- Every password verification failure returns the same `403` answer, so the endpoint cannot be used to learn anything about the password.

**Response**

| Status | Meaning                                                                    |
| ------ | -------------------------------------------------------------------------- |
| 201    | A new deletion request was created                                         |
| 200    | A request was already pending, and the response describes the existing one |

```json
{ "pending": { "requestedAt": "...", "purgeAfter": "..." } }
```

Repeating the request is safe. When a request already exists, its original `requestedAt` and `purgeAfter` are returned unchanged, so repeating the call never extends the grace period.

**Side effect.** After the request is recorded, all of the user's sessions are revoked, so the user is signed out everywhere. If revoking sessions fails, the error is logged and the request still succeeds, because the deletion request is already stored and can be cancelled. Cancelling needs a session, so a user who wants to cancel signs in again during the grace period.

### DELETE

Cancels the pending deletion request.

**Response 200**

```json
{ "success": true }
```

**Response 404** when nothing is pending:

```json
{ "error": "There is no pending deletion to cancel" }
```

This endpoint uses the shared write rate limit of 30 requests per minute per user.

## Row-Level Security

The deletion table is protected like other user data. All reads and writes in this endpoint run in a transaction that first sets the user context, and the table's policy limits each user to their own row.

## Rate limit responses

Exceeding a limit returns status `429` with this body, plus a `Retry-After` header holding the number of seconds to wait, never less than 1:

```json
{ "error": "Too many requests. Please try again shortly." }
```

Limits are tracked in Upstash Redis per user and use a sliding window. Each policy keeps its own counter. If Redis is unreachable, the limiter fails open and logs the error. If the Upstash variables are not configured, rate limiting is off, with a single warning logged.

## What happens at purge time

The worker checks for due deletions on every poll, which is every 15 seconds. It calls the SQL function `app.purge_due_account_deletions()`, which deletes the user row of every request whose purge time has passed and returns how many it deleted. The function is SECURITY DEFINER and owned by the migrator role, so the worker does not need broad table access. The worker logs the count as `accounts.purged`, and a failure as `accounts.purge_failed`.

The function deletes only the user row. Everything else is removed by foreign key cascades:

| Deleting this | Also deletes                                                                      |
| ------------- | --------------------------------------------------------------------------------- |
| A user        | Their sessions, linked accounts, settings, deletion record, projects and monitors |
| A monitor     | Its check results, incidents, hourly rollups, streak state and lease              |

Purging an account therefore removes all of its monitoring data, including incidents. Soft-deleted monitors are removed too, because the cascade acts on rows and ignores the soft-delete flag. The purge is permanent and cannot be undone after the function runs.

## Disabled endpoint

Better Auth's own delete-user endpoint is not enabled. `/api/account/deletion` is the only deletion path, which means the grace period, the email confirmation and the password check cannot be bypassed.
