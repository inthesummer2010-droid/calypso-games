# Calypso Arcade architecture and deployment

This playbook describes the server that is in the repository today: `server.cjs`, `package.json`, and the modules those files load. It does not contain credentials, personal names, or postal addresses.

## System overview

Calypso Arcade is one Node.js process. `package.json` requires Node.js 22 or newer (`engines.node` is `>=22`). The production image in the `Dockerfile` is `node:24-alpine`, which satisfies that range. Dependencies are installed with pnpm `11.25.0`. Runtime packages are `ws` (WebSocket rooms), `pg` (PostgreSQL), and `qrcode` (room invite images).

The process is created by `createServer()` and, when `server.cjs` is the main module, listens and shuts down on `SIGINT` or `SIGTERM`.

```mermaid
flowchart TB
  subgraph browser [Browser]
    Hub[Calypso Arcade hub]
  end
  subgraph edge [Render]
    Proxy[HTTPS edge]
    Probe[Health check GET /health]
  end
  subgraph process [Node.js process]
    HTTP[HTTP server]
    Allow[Static allowlist]
    Play[WebSocket /play]
    Rooms[In-memory rooms]
    Social[Social, rankings, and OAuth API]
  end
  DB[(PostgreSQL)]
  IdP[Google, Microsoft, and Discord]

  Hub --> Proxy --> HTTP
  Probe --> HTTP
  HTTP --> Allow
  HTTP --> Play --> Rooms
  HTTP --> Social
  Social --> DB
  Social --> IdP
  Rooms -. ranked results when a database is configured .-> Social
```

### HTTP server and static allowlist

The HTTP server accepts `GET` and `HEAD` for published paths. Anything else on those paths returns 405, except the few POST routes below. Paths that are not on the allowlist return 404. Source files, lockfiles, and environment values are not served.

Published paths:

| Path | Response |
| --- | --- |
| `/`, `/index.html` | `web-assets/index.html` |
| `/impressum`, `/datenschutz`, `/legal`, `/privacy` | The same hub document. Optional trailing slash. |
| `/room/{code}` | The hub document. `code` is six characters from `A-Z` and `2-9`, without `I`, `O`, `0`, or `1`. |
| `/spiele/{id}` and `/online/...` | The hub document for the ids compiled into `server.cjs`. |
| `/health` | `{"ok":true,"protocol":1}` |
| `/online-config.json` | `{serverUrl, siteUrl}`. `serverUrl` is the public WebSocket URL ending in `/play`. |
| `/rooms/public?game=&capacity=` | Up to 30 joinable public rooms. A bad game or capacity is 400. A foreign `Origin` is 403. |
| `/social/*` | Account, rankings, OAuth, and admin API. |
| `/web-assets/...` | Content-hashed JavaScript, PNG, WebP, and city geometry. |
| `/arcade-logo.png`, `/arcade-logo.svg` | Logo files. |
| `/royal-cards/...` | Allowlisted Royal Cards files only. |
| `/spiele/schrottflitzer/...` | Allowlisted game assets. `..` and backslashes are rejected. |
| `/music/*` | `410` with `{"error":"music_license_required"}`. |
| `/diagnostics` | Same-origin `POST` for two browser error categories. Body limit 256 bytes. |

HTML, JSON, and other compressible types of at least 256 bytes are gzip or Brotli compressed when `Accept-Encoding` asks for them. Small JSON from `sendJson` (`/health`, `/online-config.json`, `/rooms/public`) is compressed even below that size. The social JSON writer does not compress its body. Page responses set `X-Frame-Options: SAMEORIGIN`, a `Content-Security-Policy` that blocks plugins and foreign framing, and `Referrer-Policy: strict-origin-when-cross-origin`. Production HTML also sets `Strict-Transport-Security`.

### PostgreSQL

`DATABASE_URL` is optional for guest play and rooms. Without it, `/social/config` still returns HTTP 200 with `enabled: false` and `reason: "database_required"`. Routes that need stored accounts return 503 in that mode.

When the variable is set, it must be a `postgres:` or `postgresql:` URL with a hostname and no fragment. The `pg` pool uses certificate verification (`rejectUnauthorized: true`), a 4-connection cap, and short statement timeouts. SSL mode flags in the URL are removed before that configuration is applied, so a query string cannot turn verification off.

On first use the social store creates tables inside one transaction guarded by an advisory lock. The statements live in:

- `social-store.cjs`: accounts, email, Google subjects, Microsoft and Discord subjects, recovery, sessions, play leases, friend requests, friends, follows, blocks, room invites, ad policy, notices, salvage runs, player access, and admin audit
- `rankings-store.cjs`: categories, runs, bests, trust-scoped bests, rally totals, challenges, and the public-profile column on accounts
- `cloud-achievements-store.cjs`: achievement saves, versions, and idempotent writes

Passwords are stored as scrypt hashes. Session tokens and OAuth subjects are stored as hashes, not as the raw token or subject. Account deletion is declared `ON DELETE CASCADE` from `social_accounts`.

### Google, Microsoft, and Discord sign-in

Google is enabled only when `GOOGLE_CLIENT_ID` matches a Google web client id (`digits-token.apps.googleusercontent.com`). The server checks the ID token signature against keys from `https://www.googleapis.com/oauth2/v3/certs`. It does not call a tokeninfo or userinfo URL. The account key is the numeric `sub`. Routes live under `/social/google/` and require the database.

Microsoft and Discord are enabled only when `PUBLIC_SITE_URL` (or Render's external URL) is a usable origin and both the client id and client secret are present. Microsoft uses a GUID client id. Discord uses a numeric client id. Both use authorization-code plus PKCE against the vendor's fixed token URL. Routes live under `/social/oauth/{microsoft|discord}/`.

Guest play does not require any of these variables.

### WebSocket rooms

Clients upgrade `GET /play`. The handshake is rejected before `handleUpgrade` when the path is not `/play` or the `Origin` is not allowed:

- Allowed origins are the public site origin, the public server origin (`PUBLIC_SERVER_URL` or `RENDER_EXTERNAL_URL`), and any comma-separated `ALLOWED_ORIGINS`.
- Outside production, `http://localhost`, `http://127.0.0.1`, and `http://[::1]` are also allowed, but only when the port is the port this process is listening on. A different port is rejected.
- A missing or foreign `Origin` ends the socket with `403`. The upgrade is refused with `429` when the process already has 200 sockets, when one address is at its cap (32 by default), or when one address has opened more than 120 sockets in 60 seconds.

The WebSocket server sets `maxPayload` to 128 KiB and disables permessage-deflate. A larger frame closes that socket with `1009` and does not stop the process. Each accepted socket receives `{"type":"hello","v":1}`.

Client frames must be text JSON objects with `v: 1` and a string `type`. Invalid JSON closes the socket with `1008` and reason `Invalid JSON`. A binary frame, or more than 80 messages in one second, closes it with `1008` and reason `Invalid message rate or format`. Any other shape closes it with `1008` and reason `Unsupported protocol`. A healthy socket on another connection stays open.

Every 10 seconds the server sends a WebSocket ping. The `ws` client answers with pong, which marks the socket alive. A socket that misses the pong, or that has more than 128 KiB buffered outbound, is terminated. Clients can also send `{"v":1,"type":"ping","at":<number>}` and receive `{"type":"pong","at":<number>}`.

Room commands:

| `type` | Effect |
| --- | --- |
| `create` | Opens a room. `game` is `rally`, `snake`, `tower`, `minigolf`, `salvage`, `arena-catch`, `arena-zombie`, or `arena-boss`. `visibility` is `private` (default) or `public`. Capacity is 2, except minigolf (2–4, default 4) and salvage (1–2). |
| `join` | Joins by the six-character `code`. |
| `resume` | Reclaims a seat with the 48-hex `token` during the 30-second reconnect window. |
| `matchmake` | Joins a public room of that game and capacity, or creates one. |
| `leave` | Destroys the room. Other members receive `{"type":"closed","reason":"left"}`. |
| `profile`, `vote`, `ready`, `input`, `action`, `snapshot`, `pause`, `ranking`, `salvage-options`, `account`, `qr` | In-room play, account binding, and the invite image. |

The creator receives `joined` (code, game, slot, token, invite URL) and a `state` snapshot. Room codes avoid ambiguous characters. A room lives for 30 minutes. At most 100 rooms exist, and at most 8 are charged to one address. A public room is listed by `GET /rooms/public` only while it is in the lobby or the result phase, not expired, not full, and matches the requested game and capacity. Closing the socket without `leave` keeps the seat for the reconnect window and pauses an active round. It does not take the process down.

`/health` stays `200` across these flows. The protocol tests in `tests/websocket-protocol.test.cjs` open a real socket against `listen(0)` and check that.

### Render

Render reaches the container on the interface the process binds. In production the default bind is `0.0.0.0`. Locally it is `127.0.0.1`. `PORT` defaults to 8080. `Number(process.env.PORT) || 8080` treats `PORT=0` as unset, so an ephemeral port has to be requested with `listen(0)` from `createServer()`, which is what the tests and the diagnostics CLI do.

`RENDER=true` together with `NODE_ENV=production` is the only mode that trusts `CF-Connecting-IP`, or otherwise the last hop of `X-Forwarded-For`, as the client address. Every other mode uses the socket address. Production also refuses to boot unless `PUBLIC_SERVER_URL` or `RENDER_EXTERNAL_URL` is a credential-free HTTPS URL with no query or fragment. `PUBLIC_SITE_URL` has the same shape and defaults to `https://calypso-games.onrender.com/`.

## Local development

From the repository root, with Node.js 22 or newer:

```bash
pnpm install --frozen-lockfile
node server.cjs
```

`pnpm start` is the same command. The process logs `Arcade room server listening on port 8080` and serves the hub at `http://127.0.0.1:8080/`. Override the bind with `HOST` and `PORT`. Leave `NODE_ENV` unset, or set it to something other than `production`, so loopback origins on that port can open `/play`.

Guest rooms do not need `DATABASE_URL`. To exercise accounts locally, set `DATABASE_URL` to a PostgreSQL URL and do not commit it. Optional sign-in and mail variables are listed in the checklist below. `web-assets/index.html` is already in the tree; `/` returns 503 with `Build index.html first.` only when that file is missing. `pnpm build:web` regenerates the split web assets.

### Tests and diagnostics

```bash
node --test tests/websocket-protocol.test.cjs
node scripts/health-diagnostics.cjs
node --test legal-compliance.test.cjs
```

`tests/websocket-protocol.test.cjs` uses `node:test`, `node:assert`, and the installed `ws` client. It checks a same-origin handshake, the 10-second server ping, rejection of an untrusted `Origin`, malformed and oversized frames, public room list, create, join, leave, and `GET /health`.

`scripts/health-diagnostics.cjs` probes `/health`, `/`, `/impressum`, `/datenschutz`, `/legal`, `/privacy`, `/online-config.json`, `/rooms/public?game=rally&capacity=2`, and `/social/config`. Each line reports HTTP status, latency, content type, and whether gzip was negotiated. Gzip is required for the routes the static and `sendJson` writers compress. `/social/config` is reported and is not required to be gzip, because the social writer sends plain JSON. The command exits 0 only when every check passes.

Point it at a deployed origin without printing response bodies:

```bash
node scripts/health-diagnostics.cjs --url=https://calypso-games.onrender.com
```

`package.json` also defines `pnpm test:online` (`online-server.test.cjs`), `pnpm test:007` (`server-007.test.cjs`), and `pnpm check:package` (`verify-package.cjs`).

## Render deployment checklist

1. Use the repository `Dockerfile`. It installs production dependencies with `pnpm install --frozen-lockfile --prod`, runs `node verify-package.cjs`, and starts `node server.cjs` as the `node` user.
2. The image sets `NODE_ENV=production`, `HOST=0.0.0.0`, and `PORT=8080`, and exposes port 8080. Render may replace `PORT`. The process binds all interfaces in production so the platform proxy can reach it.
3. Set the health check path to `/health`. A healthy process returns HTTP 200 and `{"ok":true,"protocol":1}`.
4. Let Render provide `RENDER_EXTERNAL_URL`. Set `PUBLIC_SERVER_URL` only when the public HTTPS origin is different. Production exits on startup if neither value is a credential-free HTTPS URL.
5. Set `PUBLIC_SITE_URL` to the HTTPS origin players open in the browser, with no userinfo, query, or fragment. That origin, plus the server origin, is allowed to upgrade `/play` and call account routes.
6. Set `DATABASE_URL` to the Render Postgres URL when accounts, rankings, or cloud saves are required. The application verifies the server certificate. Do not commit the URL.
7. Optional: `GOOGLE_CLIENT_ID`. Sign-in stays off until the value matches a Google web client id.
8. Optional: `MICROSOFT_CLIENT_ID` with `MICROSOFT_CLIENT_SECRET`, and `DISCORD_CLIENT_ID` with `DISCORD_CLIENT_SECRET`. Secrets stay in the platform environment.
9. Optional: `ADMIN_PASSWORD_HASH` as the scrypt string the server already accepts, plus `BREVO_API_KEY` and `MAIL_FROM_ADDRESS` for transactional mail. Mail is sent as Calypso Arcade and is disabled when either value is missing.
10. Optional: `ALLOWED_ORIGINS` as a comma-separated list of extra browser origins. `ONLINE_MAX_CLIENTS_PER_ADDRESS` (default 32) and `ONLINE_MAX_ROOMS_PER_ADDRESS` (default 8) must be positive integers when set.
11. Confirm the Render service sets `RENDER=true`. That is what allows the production process to read the edge client IP. Do not turn that trust on for a process exposed directly to the internet.
12. After the first deploy, run `node scripts/health-diagnostics.cjs --url=https://<public-origin>` from a workstation. Do not paste secrets into the command line, the repository, or the diagnostics output.
