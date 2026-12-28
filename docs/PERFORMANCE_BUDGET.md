# Calypso Arcade performance budget

Measured on `main` (`6e03956`) on 2026-12-28 with:

```bash
node tests/game-catalog-validator.cjs
node scripts/perf-benchmark.cjs
```

Both commands exited 0. `node --test legal-compliance.test.cjs` also exited 0 (5 passed, 0 failed). Byte sizes below are exact. Timings are two loopback samples from `scripts/perf-benchmark.cjs` on this machine. Use them as local regression guards.

The live server in `server.cjs` sends `web-assets/index.html` for `/`, the four legal routes, and every `/spiele/<id>/` route. The same document is the browser sample.

## Baseline

### Catalog validator

| Check | Result |
| --- | ---: |
| Live games registered in the hub and in `server.cjs` | 14 |
| Legal routes `/impressum`, `/datenschutz`, `/legal`, `/privacy` | wired to `web-assets/index.html` |
| Public files checked (`web-assets/`, `royal-cards/`, `spiele/schrottflitzer/`, logos) | 223 |
| Static references checked | 104 |
| Served files over the asset budget | 0 |
| Unexpected email, private-key, or credential-url findings | 0 |
| Broken HTML, CSS, and root-absolute links | 0 |

The legal script is the public contact surface. The scan leaves that file in place and flags the same patterns in game files.

Two warnings, neither of which fails the run:

- Offline `index.html` is 5,086,759 bytes (4.85 MiB). It is the single-file copy. The live route continues to send `web-assets/index.html`.
- `music/` is 14 files and 36.30 MiB. `server.cjs` answers `/music/` with HTTP 410, so those files are outside the served budget. Thirteen of them are above 2 MiB.

### HTTP sizes (stable)

| Payload | Files | Raw bytes | Gzip bytes |
| --- | ---: | ---: | ---: |
| Hub document (`/`, legal routes, `/spiele/<id>/`) | 1 | 171,021 (167.0 KiB) | 85,786 (83.8 KiB) |
| Inline CSS inside that document | — | 22,848 (22.3 KiB) | included in the HTML gzip |
| First-load scripts referenced by the hub | 54 | 2,787,807 (2.66 MiB) | 880,434 (859.8 KiB) |
| First load (HTML gzip + script gzip) | 55 | — | 966,220 (943.6 KiB) |

Largest first-load scripts:

| Script | Raw bytes | Gzip bytes |
| --- | ---: | ---: |
| `bonus-games.*.js` | 175,174 | 54,239 |
| `social.*.js` | 172,521 | 49,544 |
| `hub-tutorials.*.js` | 168,653 | 62,730 |
| `neon-salvage.*.js` | 163,094 | 48,550 |
| `enhancements.*.js` | 151,625 | 48,826 |
| `ny-rush-3d.*.js` | 135,795 | 44,040 |
| `online-client.*.js` | 119,457 | 37,469 |
| `teil-01.*.js` | 110,888 | 29,186 |

On-demand payloads (fetched when that game opens):

| Asset | Raw bytes | Gzip bytes |
| --- | ---: | ---: |
| `/spiele/schrottflitzer/schrottflitzer.js` | 1,340,391 (1.28 MiB) | 307,716 (300.5 KiB) |
| `/web-assets/ny-city-geometry.*.bin` | 705,414 (688.9 KiB) | 216,720 (211.6 KiB) |
| `/web-assets/ny-city.*.png` | 361,590 (353.1 KiB) | 361,590 (PNG, identity) |
| `/spiele/schrottflitzer/schrottflitzer.css` | 31,173 (30.4 KiB) | 7,395 (7.2 KiB) |
| `/royal-cards/index.html` | 27,441 (26.8 KiB) | 7,914 (7.7 KiB) |
| `/royal-cards/solitaire.css` | 16,032 (15.7 KiB) | 4,746 (4.6 KiB) |

Largest served non-script files under the 2 MiB cap include Royal Cards SVGs (`king_of_clubs.svg` 1.08 MiB, `queen_of_clubs.svg` 1.07 MiB).

### HTTP timing (two loopback samples)

| Sample | Cold `/` TTFB | Warm document TTFB |
| --- | ---: | ---: |
| First | 34.2 ms | 0.7–12.4 ms across the 19 document routes |
| Second | 82.5 ms | 0.8–19.1 ms, median 1.1 ms |

Warm responses are cached by the server's gzip table after the cold `/` request. Document routes all returned HTTP 200.

### Browser sample (headless Chromium, hub `/` only)

Legal and game routes serve the same document, so one hub load covers them.

| Sample | DOMContentLoaded | Load | JS heap | Console errors | Page errors | Failed requests |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| First | 3,643 ms | 3,651 ms | 6.91 MiB | 0 | 0 | 0 |
| Second | 2,761 ms | 2,876 ms | 7.51 MiB | 0 | 0 | 0 |

TTFB is a few milliseconds. The multi-second load is the chain of 54 classic blocking scripts (2.66 MiB raw) parsing and running before `load`.

## Budgets, in priority order

Stay inside these ceilings. The catalog validator enforces the file-size, link, route, and hygiene rows. The benchmark records the transfer and browser rows.

1. **Keep the split hub document.** Served HTML raw ≤ 200 KiB (204,800 bytes) and gzip ≤ 100 KiB (102,400 bytes). Current: 171,021 raw / 85,786 gzip. The offline `index.html` at 4.85 MiB stays off the live route. The inline icon is the main reason gzip only shrinks the document to 83.8 KiB; moving that icon out of the HTML is the largest remaining document-size win.
2. **Cap the first-load script chain.** ≤ 60 files, ≤ 3 MiB raw (3,145,728 bytes), ≤ 1 MiB gzip (1,048,576 bytes), and no single script over 250 KiB raw (256,000 bytes). Current: 54 files, 2,787,807 raw, 880,434 gzip, largest script 175,174. Combined HTML+JS gzip ≤ 1.10 MiB (1,152,000 bytes). Current: 966,220. New hub code should join an existing hashed script when it can, because each extra blocking script adds a round trip before `load`.
3. **Keep the hub load quiet.** On a local headless Chromium sample: DOMContentLoaded ≤ 6 s, load ≤ 6 s, JS heap ≤ 20 MiB, and 0 console errors, 0 page errors, 0 failed requests. Current samples are 2.8–3.6 s, 6.9–7.5 MiB, and zero errors.
4. **Keep loopback TTFB small.** Warm document TTFB ≤ 50 ms. Cold `/` TTFB ≤ 150 ms. Current warm median is about 1 ms; cold samples were 34 ms and 83 ms.
5. **Keep on-demand game files inside the asset caps.** Any served non-3D file ≤ 2 MiB (2,097,152 bytes). Geometry and other 3D binaries (`.bin`, `.glb`, `.gltf`) ≤ 8 MiB (8,388,608 bytes). Current largest non-3D file is `schrottflitzer.js` at 1,340,391 bytes. New York geometry is 705,414 bytes.
6. **Keep public assets honest.** Every live game id in the hub title table matches the `server.cjs` allowlist, every cover and manifest hash matches the file bytes, legal routes stay on the shared document, and public HTML/CSS/root-absolute links resolve to non-empty files. No private keys, cloud tokens, credential URLs, or unexpected email addresses in game files.

## How to run

From the repository root, with Node.js 22 or newer.

Catalog and asset budget (Node.js built-ins only; no install):

```bash
node tests/game-catalog-validator.cjs
```

Exit 0 prints a Markdown summary and means the catalog, legal wiring, links, and served-file budgets passed. Exit 1 lists failures. Warnings for the offline bundle and the unserved `music/` tree do not fail the run.

Performance benchmark (boots `server.cjs`, so install dependencies first):

```bash
pnpm install --frozen-lockfile
node scripts/perf-benchmark.cjs
node scripts/perf-benchmark.cjs --json
```

The plain command prints Markdown tables. `--json` prints the same run as JSON and nothing else. The process listens on `127.0.0.1` and an ephemeral port, requests each route with `Accept-Encoding: gzip` and again with `identity`, then closes the server. Exit 1 only when a measured URL is not HTTP 200.

When Playwright is installed, or when `google-chrome` / `chromium` is on `PATH` (or `CHROME_PATH`), the benchmark also opens `/` and records DOMContentLoaded, load time, JS heap, console errors, page errors, and failed requests. If neither is available, the HTTP section still runs and the report says the browser sample was skipped.

Suggested CI steps, once the workflow file is free to edit:

```yaml
- run: node tests/game-catalog-validator.cjs
- run: pnpm install --frozen-lockfile
- run: node scripts/perf-benchmark.cjs
```

The browser sample is optional in CI. Install Chrome on the runner when DOMContentLoaded and console-error gates should run there too.
