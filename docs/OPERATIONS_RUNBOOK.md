# Calypso Arcade operations runbook

Production service: [https://calypso-games.onrender.com/](https://calypso-games.onrender.com/)  
Host: Render web service (Oregon), Docker image from `Dockerfile`, process `node server.cjs`  
Health: `GET /health` → `{"ok":true,"protocol":1}`

This runbook is for the live Render service. Local checks can use `node server.cjs` (defaults to `127.0.0.1:8080`).

## 1. Cold start and health-check monitoring

Render Hobby services sleep after idle time. The first request after sleep is a cold start: container boot, `node server.cjs`, then listen on `0.0.0.0:$PORT`.

**Monitor**

1. Probe `GET https://calypso-games.onrender.com/health` every 30–60s from an external checker.
2. Treat HTTP 200 with `ok: true` as healthy. Timeouts, 5xx, or connection errors during wake-up are expected for a few seconds; sustained failure is an incident.
3. After a deploy or wake-up, also check:
   - `GET /` → 200 `text/html`
   - `GET /online-config.json` → 200 JSON with `serverUrl` / `siteUrl`
   - `GET /rooms/public?game=rally&capacity=2` → 200 `{"rooms":[...]}`
4. Render dashboard: confirm the service is Live, the latest deploy succeeded, and logs show `Arcade room server listening on port …`.

**Cold-start checklist**

- If `/health` fails for more than ~60s after traffic arrives, inspect Render logs for boot errors (`PUBLIC_SERVER_URL`, missing files, listen failures).
- Production requires `NODE_ENV=production`, `HOST=0.0.0.0`, and a valid HTTPS `PUBLIC_SERVER_URL` (or `RENDER_EXTERNAL_URL`).
- Guest play and static pages work without PostgreSQL. Account, friends, and rankings need `DATABASE_URL`.

**Useful local reproductions**

```bash
node scripts/load-test-http.cjs --concurrency 10 --requests 100
node --test tests/resilience-and-headers.test.cjs
```

## 2. PostgreSQL pooling, backup, and restore

Optional accounts use Neon PostgreSQL (`DATABASE_URL`). The server pool in `social-server.cjs` is:

| Setting | Value |
| --- | --- |
| `max` | 4 connections |
| `connectionTimeoutMillis` | 3500 |
| `idleTimeoutMillis` | 30000 |
| `query_timeout` / `statement_timeout` | 5000 |
| TLS | `rejectUnauthorized: true`, channel binding enabled |

Keep Render instance count × 4 well below Neon’s connection limit. A pool `error` marks social features unavailable (`503`) without taking down `/health` or guest play.

**Backup** (from a trusted admin machine with `pg_dump` and the Neon connection string):

```bash
export DATABASE_URL='postgresql://…'   # Neon URI, never commit this
pg_dump "$DATABASE_URL" --format=custom --no-owner --file="calypso-$(date -u +%Y%m%dT%H%M%SZ).dump"
```

Store dumps encrypted, off the Render filesystem. Confirm the dump is non-empty (`pg_restore --list file.dump`).

**Restore** (maintenance window; this overwrites objects in the target database):

```bash
pg_restore --clean --if-exists --no-owner --dbname="$DATABASE_URL" calypso-YYYYMMDDTHHMMSSZ.dump
```

Then restart the Render service and verify login, friends, and rankings. Prefer restoring into a Neon branch first, then swapping `DATABASE_URL`.

**Pool troubleshooting**

- `503` on `/social/*` with healthy `/health`: check Neon status, `DATABASE_URL`, TLS, and connection saturation.
- Timeouts around 3.5–5s: pool exhaustion or Neon compute suspend. Wake Neon, then retry.
- After credential rotation, update Render env vars and redeploy so the pool reconnects.

## 3. WebSocket room capacity and troubleshooting

Online play uses `wss://…/play`. Rooms live in process memory only; a restart drops every match.

| Limit | Default | Override |
| --- | --- | --- |
| Concurrent WebSocket clients | 200 | `maxClients` (code) |
| Rooms | 100 | `maxRooms` (code) |
| Clients per address | 32 | `ONLINE_MAX_CLIENTS_PER_ADDRESS` |
| Rooms per address | 8 | `ONLINE_MAX_ROOMS_PER_ADDRESS` |
| Room lifetime | 30 minutes | — |
| Reconnect grace | 30 seconds | — |
| Message size | 128 KiB | — |
| Per-socket message rate | 80 / second | — |
| Heartbeat | ping every 10s | — |

`GET /rooms/public` is rate-limited to 60 requests / minute / address.

**Symptoms**

- Handshake `403`: missing/disallowed `Origin`. Browser clients must send the site origin.
- Handshake `429`: global client cap, per-address cap, or connect-rate limit (120 / minute / address).
- In-band `{type:'error', code:'busy'}`: 100 rooms already exist.
- `{type:'error', code:'address_busy'}`: this address already created 8 rooms.
- Clients drop after ~10–20s idle: missed pong or `bufferedAmount` over 128 KiB.

**Actions**

1. Confirm `/health` and `/online-config.json` (`serverUrl` must be the public `wss` URL).
2. Check Render logs for listen/boot errors; rooms themselves are not persisted.
3. If many `429`/`busy` errors, wait for rooms to expire (≤30 min) or restart the service (this disconnects live matches).
4. After a deploy, expect every WebSocket to reconnect; clients resume with a room token when the room still exists.

## 4. Zero-downtime deployment and rollback

Render builds the Dockerfile and starts a new instance. The Node process handles `SIGTERM`/`SIGINT` by closing HTTP, WebSockets, and the Postgres pool. In-memory rooms do not survive the swap.

**Deploy checklist**

1. Confirm `main` is the intended commit; `node verify-package.cjs` succeeds locally if packaging files changed.
2. Note the currently live Render deploy ID (rollback target).
3. Trigger the Render deploy (auto-deploy from `main`, or Manual Deploy).
4. Watch build logs, then runtime logs for `Arcade room server listening`.
5. Probe `/health`, `/`, `/online-config.json`, and `/rooms/public?game=rally&capacity=2`.
6. Open the hub, start a private room, and confirm WebSocket `hello`.
7. If accounts are enabled, confirm login against Neon.
8. Keep the previous deploy available until the new instance stays healthy.

**Rollback checklist**

1. In Render: open the service → Events / Deploys → Redeploy the last known-good deploy.
2. Wait for Live, then repeat the health probes above.
3. If the bad deploy included a database migration, restore the matching Neon dump/branch before or immediately after the app rollback.
4. Announce that in-flight online matches were dropped; players should create a new room.
5. Leave the failed deploy logs in place for diagnosis. Do not rotate `DATABASE_URL` during rollback unless the incident is credential-related.

**Do not**

- Bind production to `127.0.0.1` (`HOST` must be `0.0.0.0`).
- Point production `PUBLIC_SERVER_URL` at localhost or HTTP.
- Assume a restart preserves rooms, matchmaking queues, or WebSocket sessions.
