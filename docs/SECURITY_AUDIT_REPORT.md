# Calypso Arcade Security Audit Report

**Date:** 2026-12-28
**Scope:** `main` of Calypso Arcade. Reviewed `server.cjs`, the social and OAuth modules, PostgreSQL query construction, WebSocket rooms, static file serving, and the client scripts under `web-assets/`.
**Method:** Code review with file and line references, plus the live suite in `tests/security-audit.test.cjs`. That suite starts the local server on an ephemeral port and checks real responses. It does not change server behavior.
**Result:** No P0 issue was verified. One P1 defense-in-depth gap and several P2 hardening items are listed below. This pull request adds the suite and this report only. `server.cjs` is unchanged.

Run the suite with:

```bash
node --test tests/security-audit.test.cjs
```

## Executive summary

The local server does not serve application source, `package.json`, `.env`, or `.git/config`. Static files are chosen from allowlists, not from a directory root. Account passwords are stored with scrypt, session tokens are stored only as SHA-256 hashes, and social queries use bound parameters. Cross-origin state-changing requests are rejected. Oversized and malformed JSON does not crash the process.

The 16+ control that exists today is a strict boolean, `ageConfirmed === true`. Registration without that boolean returns `400 age_required`. The server does not read a birth date.

The main gap is the hub Content-Security-Policy. It sets `base-uri`, `object-src`, `frame-ancestors`, and `form-action`, and it does not set `script-src` or `default-src`. Session tokens are readable by page script. No HTML injection of account data was verified, so this is defense in depth rather than a confirmed breach.

## Verified strengths

### Static files and path safety (OWASP A01, A05)

`server.cjs` serves the hub, legal routes, room links, and game paths from one fixed file, `web-assets/index.html` (`server.cjs:466-470`). The comment on line 467 states that source, configuration secrets, and user paths are not served. Hashed assets must match a content-hash filename (`server.cjs:453-458`). Royal Cards paths must match a tight expression (`server.cjs:461`). `/music/` is withdrawn with `410` (`server.cjs:463`).

`/spiele/schrottflitzer/` rejects `.` and `..` segments before the filesystem is touched, then checks a filename expression and `realpath` confinement (`server.cjs:421-434`).

The live suite sends the path bytes literally, including `GET /../server.cjs`, `GET /%2e%2e/package.json`, `GET /.env`, and `GET /.git/config`. Each response is `404` JSON, shorter than 400 bytes, and does not contain `createServer`, `module.exports`, `DATABASE_URL`, or a private-key header.

### HTTP headers that already hold (OWASP A05)

Hub and legal HTML (`server.cjs:357` and `server.cjs:469`) send:

| Header | Observed value |
| --- | --- |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Content-Security-Policy` | `base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'` |
| `Permissions-Policy` | camera, microphone, geolocation, payment, and USB disabled |

JSON helpers set `nosniff` and `Cache-Control: no-store` (`server.cjs:358` and `server.cjs:385`). The OAuth result page is static HTML with `default-src 'none'`, `frame-ancestors 'none'`, `nosniff`, and `Referrer-Policy: no-referrer` (`oauth-flows.cjs:11`). The live callback response contains no `<script>`.

Outside local mode, HTML also gets `Strict-Transport-Security: max-age=31536000` (`server.cjs:357`). The suite runs with `local: true`, so it does not require that header.

### CORS, Origin, and WebSocket rooms (OWASP A01, A07)

Social requests with an `Origin` that is not allowlisted fail with `403` before any cookie or body is reflected (`social-server.cjs:249-253`). A non-GET social request with no `Origin` is also `403`. `Access-Control-Allow-Origin` is the request origin only when that origin is allowed. The suite saw no `*`.

`/rooms/public` uses the same rule (`server.cjs:442-450`). The WebSocket upgrade requires `Origin` and the path `/play` (`server.cjs:480-482`). An evil origin and a missing origin both get HTTP `403`. The matching local origin receives `{"type":"hello","v":1}`.

The socket server caps payloads at 128 KB, disables per-message deflate, rejects binary frames, and closes a client that sends more than 80 messages in a second (`server.cjs:350` and `server.cjs:492-494`). A client that stops reading is disconnected at 128 KB buffered (`server.cjs:28` and `server.cjs:352`).

Room codes are six characters from a 32-character alphabet. Resume tokens are 48 hex characters and must match `TOKEN` (`server.cjs:22-25` and `server.cjs:276`). Display names are stripped of control characters and capped at 18 code points before broadcast (`server.cjs:301`).

Forwarded client addresses are trusted only when `RENDER=true` and `NODE_ENV=production`. Otherwise the socket address is used (`server.cjs:16-20`). The last `X-Forwarded-For` hop is taken, so a client-supplied prefix is not the rate-limit key.

### Authentication, passwords, and OAuth (OWASP A02, A07)

Passwords are scrypt with `N=32768`, `r=8`, `p=1`, a random 16-byte salt, and `timingSafeEqual`. An invalid stored hash still runs scrypt against a dummy salt (`social-server.cjs:33-38`). The password length is 10 to 128 code points (`social-server.cjs:24`). Concurrent scrypt work is capped at 4 (`social-server.cjs:229`).

A new session is 32 random bytes. Only its SHA-256 hash is stored (`social-server.cjs:12` and `social-server.cjs:230`). The API reads it from `Authorization: Bearer`, matched by a 64-hex pattern (`social-server.cjs:47`). The live registration response did not contain `password_hash` or a `scrypt:` string.

Registration, login, admin login, forgot-password, and OAuth start are rate limited. Register is 5 attempts per hour per address (`social-server.cjs:279`). Admin login is 5 per 15 minutes per address and 30 per minute globally (`social-server.cjs:198`). Admin routes stay `503 admin_unconfigured` unless `ADMIN_PASSWORD_HASH` is a valid scrypt string (`social-server.cjs:141` and `social-server.cjs:196`).

Provider secrets come from the environment (`oauth-providers.cjs:24-25`, `google-auth.cjs:7`, `account-mail.cjs:16`). The OAuth comment states that secrets and tokens do not enter browser responses or logs (`oauth-providers.cjs:7`). Microsoft and Discord use PKCE S256, a hashed state, and a cookie binding (`oauth-flows.cjs:28-30`). Microsoft ID tokens are pinned to RS256, with issuer, audience, nonce, and time checks (`oauth-providers.cjs:13-21`). Google verification uses the fixed JWKS URL, pins RS256, and does not call a tokeninfo endpoint (`google-auth.cjs:15` and `google-auth.cjs:32-34`). Vendor fetches use `redirect: 'error'`.

Google's binding cookie is `HttpOnly; SameSite=Strict; Path=/social/google`, plus `Secure` when the origin is https (`social-server.cjs:63`). The OAuth cookie is `HttpOnly; SameSite=Lax; Path=/social/oauth`, plus `Secure` when the redirect URI is https (`oauth-flows.cjs:30`). Lax is required so the identity-provider redirect can send the cookie. No `Set-Cookie` was observed on hub, health, or the unauthenticated OAuth callback, which matches a server with no provider flow in progress.

Public URLs must be https (http only in local mode) and must not carry credentials, a query, or a fragment (`server.cjs:202`). Production refuses to boot without `PUBLIC_SERVER_URL` (`server.cjs:344`).

### PostgreSQL (OWASP A03, A02)

`postgresConfig` deletes SSL mode overrides from the connection string and sets `rejectUnauthorized: true`, channel binding, a pool of 4, and a 5-second statement timeout (`social-server.cjs:48-54`). Insecure SSL is possible only for an explicit local non-production opt-in.

Application queries pass values as `$1` parameters. The two `ORDER BY` fragments in the salvage board are chosen from two literal strings after `mode` is allowlisted (`social-store.cjs:138-145`). They are not request text. A login body of `' OR 1=1 --` returns `401 wrong_password` and does not authenticate.

Ranked salvage rows are accepted only from the room simulation. There is no HTTP score import (`social-store.cjs:127-128`). Rally public credit requires two distinct authenticated opponents (`rankings-store.cjs:83-85`). Arena relay snapshots are stored as `online-host-checked`, not `online-server` (`rankings-store.cjs:95`). The trust trigger maps only `online-server` to the verified tier (`rankings-store.cjs:145-149`).

Account export selects an explicit column list and requires the current password hash (`social-store.cjs:150-153`). Mail HTML escapes the username, the one-time code, and the site URL (`account-mail.cjs:1` and `account-mail.cjs:12`).

### Input size and error shape (OWASP A04, A05, A09)

Social JSON is capped at 32 KB (`social-server.cjs:5` and `social-server.cjs:232-242`). OAuth bodies are capped at 4 KB and Google bodies at 12 KB (`social-server.cjs:273-274`). `/diagnostics` accepts one category, at most 256 bytes, an allowlisted origin, and five reports a minute (`server.cjs:436-439`, `service-monitor.cjs:11`). The monitor stores counts, not the report body, and keys the rate limit with an HMAC (`service-monitor.cjs:9-11`).

`SocialError` responses are a code and a status. Other failures become `503` with `error: "unavailable"` and do not include a stack (`social-server.cjs:356-358`). The suite sent a truncated object, a JSON array, a text body, a 40 KB object, and a 300-byte diagnostic. The process then still answered `GET /health` with `{"ok":true,"protocol":1}` and `GET /.env` with `404`.

### Client script (OWASP A03, A05)

The online client sets player-visible strings with `textContent` (`web-assets/js/online-client.cea77b9601e8b4fc24b35d3b059d03687ff2a9f56ee5dea06698b9bacfbf22a6.js:317`). The social client file has no `innerHTML` assignment. Sampled `innerHTML` uses are static markup or catalog SVG (rankings art, Neon Salvage help keys, collection previews). Collection preview colors come from the skin catalog (`web-assets/js/arcade-collection.850ab55659c3576f1f16054508a13ecab91c136f17eaf245a5aec28a565ad594.js:16-22`), and the display name is assigned with `textContent` (line 41).

The secret scan of `server.cjs` and every text file under `web-assets/` found no AWS key, Stripe secret, Google API key, Google OAuth secret, Google client id, private key, Slack token, GitHub token, Brevo key, credentialed Postgres URL, or concatenated SQL call.

## Findings

No P0 issue was verified. The checks that would have been P0 — unauthenticated source or secret disclosure, a hardcoded credential, a live SQL authentication bypass, and a crash on malformed input — did not occur.

### P1 — Hub CSP does not restrict scripts, and session tokens are readable by script

**OWASP:** A05 Security Misconfiguration, A07 Identification and Authentication Failures.

**Evidence:** `server.cjs:356-357` documents that scripts stay inline and then omits `script-src`. The delivered policy is only `base-uri`, `object-src`, `frame-ancestors`, and `form-action`. `web-assets/index.html:852` begins an inline script, and later lines load hashed `/web-assets/js/` files. The social client persists the bearer token in `localStorage` or `sessionStorage` (`web-assets/js/social.580b94b29661ed1bf908d8ede545d22487955c7669317921f9708ae9909a90f8.js:109-110`).

**What was not found:** No sink was verified that places an account name or room payload into HTML. This is not a demonstrated cross-site scripting bug.

**Impact:** If a markup injection is introduced later, the current CSP will not stop the script. The script can read the saved bearer token.

**Recommendation, without editing `server.cjs` in this change:**

1. Inventory every inline script in `web-assets/index.html` and serve it with a per-response nonce, or move it into the hashed bundles.
2. Set `script-src` to `'self'` plus that nonce, and set `default-src 'self'`. Keep the existing `object-src`, `base-uri`, `frame-ancestors`, and `form-action`.
3. Leave the OAuth result page on `default-src 'none'` (`oauth-flows.cjs:11`).
4. Keep bearer tokens out of `localStorage` once the cookie model can carry them. The Origin allowlist already rejects cross-site writes, which is the control an `HttpOnly` session cookie would need.

### P2 — The 16+ gate is an attestation, not a date of birth

**OWASP:** A04 Insecure Design.

**Evidence:** `requireAgeConfirmed` accepts only `ageConfirmed === true` (`social-server.cjs:26`). Password registration calls it at `social-server.cjs:283`. Google registration calls it at lines 100 and 122. OAuth account creation calls the same check at `oauth-flows.cjs:49`.

The live suite confirmed `400 age_required` for a missing flag, `false`, the string `"true"`, and a body that sends `age: 15` without the flag. A numeric age is not a field the handler reads. `POST /social/register` also does not reject unexpected keys, unlike OAuth finish (`oauth-flows.cjs:38`).

**Impact:** Any client that sends `ageConfirmed: true` passes the gate. That matches a checkbox, and it does not prove the person is 16.

**Recommendation:** Keep rejecting every value other than boolean `true`, and reject unexpected register keys the way neighboring routes do. If the product needs more than a checkbox, validate a date of birth on the server and store only a derived over-16 flag.

### P2 — HSTS, COOP, and CORP are only partly set

**OWASP:** A05 Security Misconfiguration.

**Evidence:** HSTS is added only when the process is not local, only on `pageHeaders`, and only as `max-age=31536000` (`server.cjs:357`). JSON responses do not send it. The local suite correctly sees no HSTS on `http://127.0.0.1`. `Cross-Origin-Opener-Policy` and `Cross-Origin-Resource-Policy` are unset. The OAuth result page does not also send `X-Frame-Options`; `frame-ancestors 'none'` covers current browsers (`oauth-flows.cjs:11`).

**Recommendation:** Keep HSTS off local HTTP. In production, consider `includeSubDomains` only if every name is HTTPS, and send HSTS on API responses as well. Add `Cross-Origin-Resource-Policy: same-origin` on HTML. If COOP is added, use `same-origin-allow-popups` so the OAuth window can close itself. Add `X-Frame-Options: DENY` beside the OAuth page CSP for older clients.

### P2 — Arena relay snapshots are host-authored inside the match

**OWASP:** A08 Software and Data Integrity Failures.

**Evidence:** Ultimate Arena keeps the browser state machine as authority and the server relays snapshots (`server.cjs:168-197`). Only slot 0 may submit one, and the object is walked with a depth and node cap before it is cloned (`server.cjs:182-193` and `server.cjs:323`). Public ranking storage labels that source `online-host-checked` and does not mark the run verified (`rankings-store.cjs:94-95` and `rankings-store.cjs:145-149`).

**Impact:** The other player in that room trusts the host's snapshot. The public verified board does not.

**Recommendation:** Keep the reported tier. Do not promote `online-host-checked` rows to `online-server`.

### P2 — Salvage `ORDER BY` is a safe literal, and it should stay that way

**OWASP:** A03 Injection.

**Evidence:** After `mode` is constrained to `arcade` or `challenge`, the sort text is one of two constants (`social-store.cjs:138` and `social-store.cjs:144`). The values that come from the caller are bound parameters.

**Recommendation:** Keep those two strings in a constant map. Do not interpolate a request field into `ORDER BY`. The automated scan covers `server.cjs` and `web-assets/`; this file is covered by review.

### P2 — Catalog SVG is built as HTML

**OWASP:** A03 Injection.

**Evidence:** `preview()` inserts catalog color fields into an HTML string assigned to `innerHTML` (`web-assets/js/arcade-collection.850ab55659c3576f1f16054508a13ecab91c136f17eaf245a5aec28a565ad594.js:16-22` and line 41). Those fields are skin-catalog values today.

**Recommendation:** Keep account names, chat, and any remote string on `textContent`. If a skin color is ever taken from the network, build the SVG with DOM nodes or an allowlisted color pattern.

## OWASP Top 10 (2021) map

| Category | Result on `main` |
| --- | --- |
| A01 Broken Access Control | Allowlisted static paths, Origin checks on social writes and WebSockets, bearer sessions, private profiles, admin disabled without a hash. |
| A02 Cryptographic Failures | scrypt, hashed session storage, TLS expected in production, Postgres certificate verification. Residual: HSTS scope, and tokens readable by script (P1). |
| A03 Injection | Bound SQL parameters. Login injection string does not authenticate. Mail HTML is escaped. Residual: literal `ORDER BY` (P2) and catalog SVG HTML (P2). |
| A04 Insecure Design | 16+ control is a checkbox (P2). Salvage scores are not accepted over HTTP. Diagnostics store a category, not a free-text body. |
| A05 Security Misconfiguration | `nosniff`, framing, referrer, and permissions policies are present on HTML. Hub CSP has no `script-src` (P1). Secrets are environment variables. |
| A06 Vulnerable and Outdated Components | `pg`, `ws`, and `qrcode` are pinned in `package.json`. This pass did not run a vulnerability database. |
| A07 Identification and Authentication Failures | Rate limits, dummy scrypt, PKCE, state and nonce checks, algorithm pinning. Residual: JS-readable bearer tokens (P1) and the age checkbox (P2). |
| A08 Software and Data Integrity Failures | Arena host snapshots stay in the reported tier (P2). Hashed assets use immutable cache names. `/music/` returns `410`. |
| A09 Security Logging and Monitoring Failures | The monitor counts categories in process memory and does not persist report bodies (`service-monitor.cjs:10`). Mail delivery is documented as not logging codes (`account-mail.cjs:2`). |
| A10 Server-Side Request Forgery | OAuth and Google fetch fixed vendor URLs only, with redirects treated as errors. No user-supplied URL is fetched. |

## What the suite locks in

`tests/security-audit.test.cjs` uses Node's built-in `node:test` and `node:assert/strict`. It passes only assertions that the current local server already satisfies, and it prints `DIAGNOSTIC / RECOMMENDATION` for headers that are not set. A later hardening change that adds `script-src` or HSTS will not fail those checks. A regression that returns `200` for `/.env`, reflects an evil `Origin`, accepts registration without `ageConfirmed: true`, or crashes on bad JSON will fail the suite.
