# Smoke tests

These checks boot the local arcade server on an ephemeral port. They do not need a database or a public URL.

## Run

From the repository root, with Node 22 and dependencies installed:

```bash
pnpm install --frozen-lockfile
node verify-package.cjs
node --test legal-compliance.test.cjs
node server-007.test.cjs
node --test tests/e2e-smoke.test.cjs
```

`tests/e2e-smoke.test.cjs` always checks HTTP responses: the hub, the four legal routes, security headers, `/health`, `/online-config.json`, `/social/config`, public rooms, hashed static files, and the `/play` hello message.

## Browser checks

When Playwright (`playwright` or `playwright-core`) or a Chromium binary is available, the same file also opens the hub and confirms:

- `/` renders the 14-game hub with no console errors, uncaught page errors, or failed network requests
- `/impressum`, `/datenschutz`, `/legal`, and `/privacy` return the official Hua Hin address and `inthesummer2010@gmail.com`, with no AdSense scripts, Meerane text, or draft markers
- all 14 live games launch from `/spiele/<id>` without JavaScript errors

The browser lookup uses Playwright first, then `CHROME_PATH`, then `google-chrome` / `chromium` on `PATH`, then a Playwright browser cache. Set `CHROME_PATH` to force a binary. In CI the workflow installs Playwright's Chromium and sets that variable. Without a browser, the HTTP checks still run and the browser test is skipped locally. CI fails if Chromium is missing.
