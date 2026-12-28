# Portal Publishing Guide

This guide is for packaging **Calypso Arcade** (`calypso-games`) HTML5 builds for itch.io, CrazyGames, Poki, GameDistribution, and Newgrounds. Run the read-only audit first:

```bash
node scripts/audit-portal-readiness.cjs
node scripts/audit-portal-readiness.cjs --json
```

The live hub (`index.html` plus `web-assets/`, `music/`, `royal-cards/`, and `spiele/schrottflitzer/`) is a multi-game site. Portals expect **one playable game per upload**, with `index.html` at the package root.

## 1. ZIP / folder root structure

Every portal loads a single entry document. Put `index.html` at the root of the ZIP or upload folder, not inside a nested directory.

```text
snake-portal/
  index.html          ← required at root
  game.js
  assets/
    cover.webp
    snake.mp3
```

Rules that apply on every portal:

- Use **relative paths** (`./assets/snake.mp3`, `game.js`). Absolute paths such as `/web-assets/js/snake.js` fail on itch.io and CrazyGames because the game is hosted in a subdirectory.
- File names are case-sensitive after upload.
- Do not ship the Node server (`server.cjs`), OAuth helpers, or Docker files in a portal ZIP.
- Strip hub-only account, ranking, and Google/Microsoft/Discord sign-in flows. Poki forbids external account systems.
- Keep `index.html` self-contained enough to boot offline from the portal CDN.

### Size budgets

| Portal | Package rule | Practical budget for Calypso titles |
| --- | --- | --- |
| itch.io | ZIP with root `index.html`; ≤ 1,000 files; ≤ 500 MB extracted; ≤ 200 MB per file | Prefer a single game under ~50 MB. The full hub + music (~90 MB) is too heavy for iframe play. |
| CrazyGames | Folder upload (ZIP is rejected). Total ≤ 250 MB, ≤ 1,500 files. Without the SDK, total size must be ≤ 50 MB (≤ 20 MB for mobile homepage). Initial download ≤ 50 MB with SDK. | Ship one game, not the 14-track music library. Each soundtrack MP3 is ~2–3 MB. |
| Poki | Folder with root `index.html`. No external requests. Keep loads short. | Aim for ≤ 8 MB total and ≤ 5 MB before first play. Drop unused music and preview videos. |
| GameDistribution | ZIP with root `index.html`. HTTPS-ready, responsive. | Keep the ZIP small; include only the selected game, local audio, and license texts. |
| Newgrounds | ZIP with root `index.html`. Daily submission cap applies. | Same single-game ZIP as itch.io. A 403 preview usually means `index.html` is nested. |

Suggested Calypso packaging split:

- **Royal Cards**: `royal-cards/` already has its own `index.html`. Rewrite asset URLs to relative paths and include `assets/`, JS, CSS, and `CREDITS.txt`.
- **Schrottflitzer**: package `spiele/schrottflitzer/` behind a new root `index.html` that loads `schrottflitzer.js` / CSS locally.
- **Hub canvas games** (Snake, Breaker, Rally, Orbit, Prism, Cloud, Tower, Crystal Run, New York Rush, Minigolf, Salvage, Arena): extract a standalone `index.html` that inlines or relatively loads only that game, its cover, and its optional `music/<id>.mp3`.

## 2. Sandbox iframe requirements

Portals embed the game in a sandboxed iframe. Treat the network as hostile.

- **No external CDNs.** Do not load scripts, styles, fonts, or audio from `https://` URLs in `<script>`, `<link>`, or `@import`. Poki blocks third-party requests by default. CrazyGames and itch.io also fail absolute or off-origin asset URLs.
- The hub currently injects `https://accounts.google.com/gsi/client` at runtime for optional sign-in. Remove that path from portal builds.
- **localStorage fallback.** Wrap every `localStorage` / `sessionStorage` call in `try/catch` and keep an in-memory fallback. Poki requires the game to stay playable in private mode. Royal Cards already does this through `RoyaleBridge.storage`.
- **Mute and pause.** Provide visible mute and pause controls. GameDistribution pauses and mutes on `SDK_GAME_PAUSE`. CrazyGames full launch syncs the portal mute setting. Start audio only after a user gesture.
- Do not open third-party login, ads, or outbound links from a portal build unless that portal’s SDK owns the flow.
- Scale to the iframe. CrazyGames commonly uses 16:9 frames down to 800×450. Poki expects 16:9 playfields that fit 640×360, 836×470, or 1031×580.

## 3. Cover and icon ratios

Prepare store art separately from the playable ZIP.

| Portal | Cover / icon | Notes |
| --- | --- | --- |
| itch.io | Cover **315×250** minimum, **630×500** recommended (315:250) | 3–5 screenshots, any size. |
| CrazyGames | Landscape **1920×1080** (16:9), portrait **800×1200** (2:3), square **800×800** (1:1) | No borders, no “Play now” text, no store logos. Preview videos 15–20 s, ≤ 50 MB. |
| Poki | Square thumbnail **≥ 628×628**, full-bleed | No title text, no borders. Avoid colors near `#83FFE7`. Animated thumb 1080×1080, 4–6 s, muted. |
| GameDistribution | Use the sizes requested in the developer checklist at upload time | Keep key art readable as a small tile. |
| Newgrounds | Project icon plus preview on the submission form | Confirm current pixel sizes in the upload UI. |

Hub covers in `web-assets/*.webp` are gameplay stills. Recrop them per portal instead of uploading the same file everywhere.

## 4. Pre-submission QA checklist

- [ ] `node scripts/audit-portal-readiness.cjs` reports the target game, numeric byte totals, viewport present, and **zero PII** in the game bundle.
- [ ] Package root contains `index.html`. Unzip into an empty folder and open that file; do not zip the parent directory.
- [ ] All script, style, image, and audio URLs are relative and match on-disk case.
- [ ] No `<script src="https://…">`, `<link href="https://…">`, or `@import` of remote CSS.
- [ ] Viewport meta tag is present: `width=device-width, initial-scale=1`.
- [ ] Canvas or DOM layout fills the iframe on desktop and a phone-sized viewport.
- [ ] Mute and pause work; audio does not start before a tap or click.
- [ ] Progress saving survives a thrown `localStorage` error.
- [ ] Third-party art and audio have license files (`music/CREDITS.txt`, `royal-cards/CREDITS.txt`, Schrottflitzer Kenney CC0 licenses).
- [ ] No operator emails, personal addresses, API keys, or OAuth secrets in the game bundle. Hub legal copy stays on the Calypso site, not inside a portal ZIP.
- [ ] File count and byte size sit inside the destination portal’s budget.
- [ ] Cover art matches that portal’s aspect ratio.
- [ ] Portal SDK hooks are added only for the destination that requires them (Poki SDK, GameDistribution `gdsdk`, CrazyGames SDK on full launch).
- [ ] Play the unpacked build in a fresh browser profile, including a private window, before upload.

Portal requirements change. Re-check the destination’s current developer docs immediately before submitting.
