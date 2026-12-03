# SSRF defense

Sentinel makes HTTP requests to URLs that users supply, from a server that can reach networks the user cannot. That is the textbook setup for server-side request forgery (SSRF): a user could point a monitor at an internal address, such as a cloud metadata endpoint or a service on a private network, and read the result back as a status code, a response time or an error message. This document describes how Sentinel prevents that. The code is in `src/lib/validation/monitor-url.ts`, `src/lib/validation/monitor-target.ts` and `src/lib/monitoring/http-check.ts`. See also the [architecture overview](architecture.md).

## Threats considered

| Threat                                | Example                                                                                      |
| ------------------------------------- | -------------------------------------------------------------------------------------------- |
| Direct internal target                | A monitor for `http://127.0.0.1:5432` or a private network address                           |
| Disguised IP address                  | An address written in decimal or hexadecimal form, or as an IPv4-mapped IPv6 address         |
| Hostname that resolves to internal IP | A public-looking name whose DNS record points at a private address                           |
| Mixed DNS answers                     | A name with one public record and one private record                                         |
| DNS rebinding                         | A name that resolves to a public address during validation and a private one when connecting |
| Redirect to an internal target        | A public URL that answers with a redirect to an internal address                             |
| Unexpected protocol                   | Redirects or URLs using schemes other than HTTP and HTTPS                                    |
| Resource exhaustion                   | A response that never ends, or a very large body                                             |

## Defense in layers

There are two validation stages. The first runs when a monitor is saved and gives quick feedback without any network access. The second runs before every connection and is the one that protects the server, because DNS answers can change after a monitor was saved.

### 1. Validation when a monitor is saved

`validateMonitorUrl` runs synchronously when a monitor is created. It does no DNS lookup. It:

1. Requires a non-empty string of at most 2048 characters.
2. Parses it with the standard URL parser, which rejects invalid URLs and normalizes unusual IPv4 spellings, such as a single large decimal number or hexadecimal parts, into dotted form.
3. Accepts only `http:` and `https:` and rejects embedded credentials.
4. Rejects `localhost` and any name ending in `.localhost`, `.local` or `.internal`, ignoring a trailing dot.
5. If the host is an IP literal, rejects it unless the address library classifies it as ordinary unicast. This covers loopback, private, link-local, multicast, unspecified and similar ranges, and IPv4-mapped IPv6 literals.

Failures return `A valid URL is required`, `URL is too long`, `Invalid URL` or `URL is not allowed`, and the stored URL is the parser's normalized form.

This stage does not resolve hostnames. A name that resolves to a private address is accepted at save time. It is stopped by the next stage, and every check of that monitor then fails.

### 2. Validation before every connection

Every check calls `validateMonitorTarget` immediately before connecting, again for every redirect hop. It repeats the scheme, credential and reserved name rules, then:

1. **Resolves the hostname.** It resolves every address the name has, not only the first. An IP literal resolves to itself, so literals go through the same address check. If resolution fails, the error is `Unable to resolve hostname`.
2. **Checks every address.** If any resolved address is not public, the whole target is rejected with `URL resolves to a non-public address`. A name with one public and one private record is therefore rejected, not treated as public.
3. **Returns the validated hostname and addresses.** The connection step uses exactly these.

### What counts as a public address

At connection time an address is accepted only if both of these hold:

- The address library classifies it as ordinary unicast. Loopback, private, link-local (which includes the common cloud metadata address), multicast, unspecified, broadcast, carrier-grade NAT and similar special ranges all fail this test.
- It is not in an extra blocklist of ranges the classification would otherwise allow:

| Family | Blocked ranges                                                                                                                                      |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| IPv4   | `0.0.0.0/8`, `100.64.0.0/10`, `192.0.0.0/24`, `192.0.2.0/24`, `192.88.99.0/24`, `198.18.0.0/15`, `198.51.100.0/24`, `203.0.113.0/24`, `240.0.0.0/4` |
| IPv6   | `2001::/23`, `2001:db8::/32`, `2002::/16`, `3fff::/20`                                                                                              |

IPv4-mapped IPv6 addresses are converted to their IPv4 form before this check, so `::ffff:127.0.0.1` is judged as `127.0.0.1`. Anything the library cannot parse is treated as not public. The extra blocklist applies only at this stage, not to IP literals at save time.

### 3. The connection can only use validated addresses

This is what defeats DNS rebinding. A normal HTTP client resolves the hostname itself when it connects, which is a second DNS lookup that could return a different answer from the one that was validated. Sentinel replaces that lookup. The HTTP client is created with a custom `lookup` function that never queries DNS:

- It accepts only the hostname that was validated, and fails the connection if the client asks for any other hostname.
- It returns only addresses from the validated list, filtered to the address family the client asked for.
- If no validated address is available, the connection fails.

The client still connects using the original hostname, so TLS server name checking and certificate verification work as normal, but the network address is always one that passed validation. No option in the code disables certificate verification.

### 4. Redirects are followed manually and re-validated

The HTTP client is not allowed to follow redirects on its own. The check handles them in a loop:

- A 3xx response with a `Location` header is resolved against the current URL.
- Only `http:` and `https:` targets are accepted. Anything else fails the check with `Redirect protocol is not allowed`.
- The new URL goes back to the top of the loop and goes through the full connection-time validation again, with a new client and a new pinned address list.
- At most 3 redirects are followed. A fourth fails the check with `Maximum redirects exceeded`.

A redirect to an internal address is therefore rejected by the same connection-time rules as any other target. A 3xx response without a `Location` header is treated as a final response.

### 5. Limits on time and data

- **One deadline for everything.** A single timeout, equal to the monitor's timeout setting (1 to 30 seconds), covers validation, all redirect hops and the request. DNS validation is raced against that deadline, so a slow DNS server cannot hold a check open.
- **Client timeouts.** Connect, headers and body timeouts are each set to the same value as a second line of defense.
- **Body cap.** The response body is read only until 64 KB has arrived, then reading stops. A large response is not treated as a failure, and the body is never stored.
- **Connection cleanup.** A client is created per hop and always destroyed afterwards, so no connection outlives its check.

### 6. Minimal request and minimal output

- Requests are `GET` only, with one header (`User-Agent: Sentinel-Monitor/1.0`). No cookies, authorization headers or other user data are sent, and nothing is forwarded across redirects.
- Response content is discarded. What is recorded is the status code, the response time and a short error string. A 2xx or 3xx status counts as success.

## What the flow looks like

```text
monitor saved: syntax, scheme, credentials, reserved names, IP literals

check starts, deadline = monitor timeout
  loop (up to 3 redirects):
    validate URL (scheme, credentials, names, every resolved address)
      invalid  -> check fails with the validation error
    create client pinned to the validated hostname and addresses
    GET the URL
      3xx with Location -> validate redirect protocol, loop with the new URL
      otherwise         -> read at most 64 KB, record status and timing, done
    destroy client
  more than 3 redirects -> check fails
```

## What a user can learn from a monitor

The result of a check is visible to the user who owns the monitor, so it is worth being explicit about what can leak.

- Internal targets are refused before any connection is attempted, so a user cannot learn whether a service is running at an internal address. They learn only that the target was refused.
- The refusal message `URL resolves to a non-public address` tells the user that a hostname they chose resolves to a private address. That reveals a DNS fact about a name the user chose, not anything about a service behind it.
- Error text for allowed targets comes from the HTTP client, such as a refused connection or a timeout, and describes only public hosts the user chose.

## Limitations

- **Hostname checks happen late.** A hostname that resolves to a private address is accepted when the monitor is saved and only fails when it is checked. The monitor then records failed checks, and the user sees the refusal message in its history. Resolving hostnames at save time would give earlier feedback but would not add protection, since the connection-time check is the one that counts.
- **No port restrictions.** Neither stage looks at ports, so a monitor can target any port on a public host. This is deliberate flexibility, since monitoring non-standard ports is a normal use, but it lets a monitor probe which ports on a public host are open. Restricting ports is a possible hardening step.
- **Specific refusal messages.** The connection-time messages (`Invalid URL`, `URL is not allowed`, `URL resolves to a non-public address` and `Unable to resolve hostname`) are specific. Replacing the third with a generic one would reveal less and is a possible hardening step.
- **Checks come from the worker's network.** The defenses stop requests to internal addresses, but the worker's own network position is outside the code's control. Running the worker on a network with no sensitive internal services is still good practice.
- **Only the final response is judged.** A redirect chain is followed to its end, and intermediate responses are not recorded.
- **Redirect failures are recorded as down.** A blocked redirect, a redirect to a disallowed protocol and an exceeded redirect limit are all stored as failed checks with status down and the reason text, the same as any other non-timeout failure.
