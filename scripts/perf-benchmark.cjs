'use strict';

// Calypso Arcade local performance benchmark.
// Starts the repository server on an ephemeral port, measures raw and gzip
// responses for the hub, legal routes, game routes, and the main script/style
// payloads, then samples a headless browser when Chromium or Playwright is
// installed. Run from the repository root:
//   node scripts/perf-benchmark.cjs
//   node scripts/perf-benchmark.cjs --json

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { performance } = require('node:perf_hooks');
const { spawn } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const WEB = path.join(ROOT, 'web-assets');
const JSON_ONLY = process.argv.includes('--json');
const LEGAL_ROUTES = ['/impressum', '/datenschutz', '/legal', '/privacy'];

function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return 'n/a';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

function formatMs(value) {
  if (!Number.isFinite(value)) return 'n/a';
  return `${value.toFixed(1)} ms`;
}

function table(headers, rows) {
  const widths = headers.map((header, index) => Math.max(
    header.length,
    ...rows.map(row => String(row[index]).length),
    3,
  ));
  const paint = cols => `| ${cols.map((col, index) => String(col).padEnd(widths[index])).join(' | ')} |`;
  const rule = `| ${widths.map(width => '-'.repeat(width)).join(' | ')} |`;
  return [paint(headers), rule, ...rows.map(paint)].join('\n');
}

function round(value) {
  return Number.isFinite(value) ? Math.round(value * 10) / 10 : null;
}

function liveGameIds(serverSource) {
  const match = serverSource.match(/\/spiele\\\/\(\?:([a-z0-9|]+)\)/);
  return match ? match[1].split('|') : [];
}

function scriptPaths(html) {
  return [...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)]
    .map(match => match[1] || match[2])
    .filter(url => url.startsWith('/web-assets/'));
}

function inlineStyleBytes(html) {
  let total = 0;
  for (const match of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) {
    total += Buffer.byteLength(match[1]);
  }
  return total;
}

function onDemandPaths(html) {
  const paths = [
    '/spiele/schrottflitzer/schrottflitzer.js',
    '/spiele/schrottflitzer/schrottflitzer.css',
    '/royal-cards/index.html',
    '/royal-cards/solitaire.css',
  ];
  const geometry = html.match(/\/web-assets\/ny-city-geometry\.[a-f0-9]{64}\.bin/);
  const texture = html.match(/\/web-assets\/ny-city\.[a-f0-9]{64}\.png/);
  if (geometry) paths.push(geometry[0]);
  if (texture) paths.push(texture[0]);
  return [...new Set(paths)];
}

function requestOnce(url, headers) {
  return new Promise((resolve, reject) => {
    const started = performance.now();
    let ttfb = null;
    const req = http.get(url, { headers }, res => {
      const chunks = [];
      res.on('data', chunk => {
        if (ttfb === null) ttfb = performance.now() - started;
        chunks.push(chunk);
      });
      res.on('end', () => {
        if (ttfb === null) ttfb = performance.now() - started;
        resolve({
          status: res.statusCode,
          encoding: res.headers['content-encoding'] || 'identity',
          body: Buffer.concat(chunks),
          ttfbMs: ttfb,
          totalMs: performance.now() - started,
        });
      });
    });
    req.on('error', reject);
  });
}

async function measure(url) {
  const gzip = await requestOnce(url, { 'Accept-Encoding': 'gzip' });
  const raw = await requestOnce(url, { 'Accept-Encoding': 'identity' });
  return {
    url,
    status: gzip.status,
    identityStatus: raw.status,
    encoding: gzip.encoding,
    ttfbMs: round(gzip.ttfbMs),
    totalMs: round(gzip.totalMs),
    rawBytes: raw.body.length,
    gzipBytes: gzip.encoding === 'identity' ? raw.body.length : gzip.body.length,
  };
}

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/usr/bin/google-chrome-stable',
    '/usr/bin/google-chrome',
    '/usr/local/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch { /* try the next candidate */ }
  }
  return null;
}

function loadPlaywright() {
  try {
    return require('playwright');
  } catch {
    return null;
  }
}

async function measureWithPlaywright(playwright, pageUrl) {
  const browser = await playwright.chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const counts = { consoleErrors: 0, pageErrors: 0, failedRequests: 0 };
    page.on('console', message => { if (message.type() === 'error') counts.consoleErrors += 1; });
    page.on('pageerror', () => { counts.pageErrors += 1; });
    page.on('requestfailed', () => { counts.failedRequests += 1; });
    page.on('response', response => { if (response.status() >= 400) counts.failedRequests += 1; });
    await page.goto(pageUrl, { waitUntil: 'load', timeout: 45000 });
    const timing = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] || null;
      const memory = performance.memory || null;
      return {
        dclMs: nav ? nav.domContentLoadedEventEnd : null,
        loadMs: nav ? nav.loadEventEnd : null,
        heapBytes: memory ? memory.usedJSHeapSize : null,
      };
    });
    let heapBytes = timing.heapBytes;
    if (!Number.isFinite(heapBytes)) {
      const session = await page.context().newCDPSession(page);
      await session.send('Performance.enable');
      const metrics = await session.send('Performance.getMetrics');
      heapBytes = metrics.metrics.find(item => item.name === 'JSHeapUsedSize')?.value ?? null;
    }
    return {
      engine: 'playwright',
      available: true,
      pages: [{ url: '/', ...counts, dclMs: round(timing.dclMs), loadMs: round(timing.loadMs), heapBytes }],
    };
  } finally {
    await browser.close();
  }
}

function killProcessGroup(child) {
  if (!child || child.killed || child.exitCode !== null) return;
  try { process.kill(-child.pid, 'SIGKILL'); }
  catch { try { child.kill('SIGKILL'); } catch { /* already gone */ } }
}

async function measureWithChrome(chromePath, pageUrl) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'calypso-bench-'));
  const child = spawn(chromePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--disable-extensions',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    'about:blank',
  ], { detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  const opened = new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      reject(new Error('Chromium did not open a debugging port'));
    }, 20000);
    let stderr = '';
    child.stderr.on('data', chunk => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
      if (!match || settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(match[1]);
    });
    child.on('exit', code => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      reject(new Error(`Chromium exited before debugging was ready (${code})`));
    });
  });
  try {
    const versionUrl = await opened;
    const port = new URL(versionUrl).port;
    const browserSocket = await new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${port}/json/version`, res => {
        let raw = '';
        res.on('data', chunk => { raw += chunk; });
        res.on('end', () => {
          try { resolve(JSON.parse(raw).webSocketDebuggerUrl); }
          catch (error) { reject(error); }
        });
      }).on('error', reject);
    });
    return await samplePage(browserSocket, pageUrl);
  } finally {
    killProcessGroup(child);
    fs.rmSync(profile, { recursive: true, force: true });
  }
}

function samplePage(socketUrl, pageUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(socketUrl);
    const pending = new Map();
    const listeners = [];
    let nextId = 0;
    const counts = { consoleErrors: 0, pageErrors: 0, failedRequests: 0 };
    const timer = setTimeout(() => finish(new Error('browser sample timed out')), 50000);

    function finish(error, value) {
      clearTimeout(timer);
      try { ws.close(); } catch { /* already closed */ }
      if (error) reject(error);
      else resolve(value);
    }

    function send(method, params, sessionId) {
      const id = ++nextId;
      const payload = { id, method, params: params || {} };
      if (sessionId) payload.sessionId = sessionId;
      ws.send(JSON.stringify(payload));
      return new Promise((resolveSend, rejectSend) => {
        pending.set(id, { resolve: resolveSend, reject: rejectSend });
      });
    }

    function waitFor(method, timeoutMs) {
      return new Promise((resolveEvent, rejectEvent) => {
        const eventTimer = setTimeout(() => {
          remove();
          rejectEvent(new Error(`${method} timed out`));
        }, timeoutMs);
        const onMessage = message => {
          if (message.method !== method) return;
          clearTimeout(eventTimer);
          remove();
          resolveEvent(message);
        };
        function remove() {
          const index = listeners.indexOf(onMessage);
          if (index >= 0) listeners.splice(index, 1);
        }
        listeners.push(onMessage);
      });
    }

    ws.addEventListener('error', () => finish(new Error('browser socket failed')));
    ws.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        const waiter = pending.get(message.id);
        pending.delete(message.id);
        if (message.error) waiter.reject(new Error(message.error.message || 'browser command failed'));
        else waiter.resolve(message.result || {});
        return;
      }
      if (message.method === 'Runtime.consoleAPICalled' && message.params?.type === 'error') counts.consoleErrors += 1;
      if (message.method === 'Runtime.exceptionThrown') counts.pageErrors += 1;
      if (message.method === 'Network.loadingFailed') counts.failedRequests += 1;
      if (message.method === 'Network.responseReceived' && message.params?.response?.status >= 400) counts.failedRequests += 1;
      for (const listener of [...listeners]) listener(message);
    });

    ws.addEventListener('open', async () => {
      try {
        const created = await send('Target.createTarget', { url: 'about:blank' });
        const attached = await send('Target.attachToTarget', { targetId: created.targetId, flatten: true });
        const sessionId = attached.sessionId;
        await send('Page.enable', {}, sessionId);
        await send('Runtime.enable', {}, sessionId);
        await send('Network.enable', {}, sessionId);
        await send('Performance.enable', {}, sessionId);
        const loaded = waitFor('Page.loadEventFired', 45000);
        await send('Page.navigate', { url: pageUrl }, sessionId);
        await loaded;
        const evaluated = await send('Runtime.evaluate', {
          expression: `(() => {
            const nav = performance.getEntriesByType('navigation')[0] || null;
            const memory = performance.memory || null;
            return {
              dclMs: nav ? nav.domContentLoadedEventEnd : null,
              loadMs: nav ? nav.loadEventEnd : null,
              heapBytes: memory ? memory.usedJSHeapSize : null
            };
          })()`,
          returnByValue: true,
        }, sessionId);
        const timing = evaluated.result?.value || {};
        let heapBytes = timing.heapBytes;
        if (!Number.isFinite(heapBytes)) {
          const metrics = await send('Performance.getMetrics', {}, sessionId);
          heapBytes = (metrics.metrics || []).find(item => item.name === 'JSHeapUsedSize')?.value ?? null;
        }
        finish(null, {
          engine: 'chromium',
          available: true,
          pages: [{
            url: '/',
            dclMs: round(timing.dclMs),
            loadMs: round(timing.loadMs),
            heapBytes: Number.isFinite(heapBytes) ? Math.round(heapBytes) : null,
            ...counts,
          }],
        });
      } catch (error) {
        finish(error);
      }
    });
  });
}

async function sampleBrowser(pageUrl) {
  const playwright = loadPlaywright();
  if (playwright) return measureWithPlaywright(playwright, pageUrl);
  const chrome = findChrome();
  if (!chrome) {
    return {
      engine: null,
      available: false,
      reason: 'Playwright is not installed and no Chromium binary was found. HTTP timings were still collected.',
      pages: [],
    };
  }
  const sample = await measureWithChrome(chrome, pageUrl);
  sample.binary = path.basename(chrome);
  return sample;
}

function summarize(report) {
  const routeRows = report.routes.map(row => [
    row.url,
    row.status,
    formatMs(row.ttfbMs),
    formatMs(row.totalMs),
    formatBytes(row.rawBytes),
    row.encoding === 'identity' ? 'n/a' : formatBytes(row.gzipBytes),
  ]);
  const scriptRows = [...report.javascript.files]
    .sort((a, b) => b.rawBytes - a.rawBytes)
    .slice(0, 8)
    .map(row => [row.url.replace('/web-assets/js/', ''), row.status, formatBytes(row.rawBytes), formatBytes(row.gzipBytes), formatMs(row.ttfbMs)]);
  const demandRows = report.onDemand.map(row => [
    row.url,
    row.status,
    formatMs(row.ttfbMs),
    formatBytes(row.rawBytes),
    row.encoding === 'identity' ? 'n/a' : formatBytes(row.gzipBytes),
  ]);
  const browser = report.browser.pages[0];
  const lines = [
    'Calypso Arcade performance benchmark',
    `Result: ${report.ok ? 'PASS' : 'FAIL'}`,
    `Server: ${report.baseUrl}`,
    `Cold / : TTFB ${formatMs(report.cold.ttfbMs)}, total ${formatMs(report.cold.totalMs)}, raw ${formatBytes(report.cold.rawBytes)}, gzip ${formatBytes(report.cold.gzipBytes)}`,
    `Hub inline CSS: ${formatBytes(report.inlineCssBytes)} (already included in the HTML payload)`,
    `First-load JavaScript: ${report.javascript.files.length} files, raw ${formatBytes(report.javascript.rawBytes)}, gzip ${formatBytes(report.javascript.gzipBytes)}`,
    `First-load transfer (HTML gzip + JS gzip): ${formatBytes(report.firstLoadGzipBytes)}`,
    '',
    'Key routes (gzip request, after one warmup of /)',
    table(['Route', 'Status', 'TTFB', 'Total', 'Raw', 'Gzip'], routeRows),
    '',
    'Largest first-load scripts',
    table(['Script', 'Status', 'Raw', 'Gzip', 'TTFB'], scriptRows),
    '',
    'On-demand game payloads',
    table(['Asset', 'Status', 'TTFB', 'Raw', 'Gzip'], demandRows),
    '',
    'Browser sample',
  ];
  if (!report.browser.available) lines.push(report.browser.reason);
  else if (browser) {
    lines.push(table(
      ['Page', 'Engine', 'DCL', 'Load', 'JS heap', 'Console errors', 'Page errors', 'Failed requests'],
      [[
        browser.url,
        report.browser.engine,
        formatMs(browser.dclMs),
        formatMs(browser.loadMs),
        formatBytes(browser.heapBytes),
        browser.consoleErrors,
        browser.pageErrors,
        browser.failedRequests,
      ]],
    ));
    lines.push('Legal and game routes serve this same hub document, so the browser sample is the hub load.');
  }
  if (report.failures.length) {
    lines.push('', 'Failures');
    for (const failure of report.failures) lines.push(`- ${failure}`);
  }
  return lines.join('\n');
}

async function main() {
  const { createServer } = require(path.join(ROOT, 'server.cjs'));
  const serverSource = readText(path.join(ROOT, 'server.cjs'));
  const html = readText(path.join(WEB, 'index.html'));
  const games = liveGameIds(serverSource);
  const routeList = ['/', ...LEGAL_ROUTES, ...games.map(id => `/spiele/${id}/`)];
  const scripts = scriptPaths(html);
  const nyScript = scripts.find(url => url.includes('/ny-imported-city.'));
  const nySource = nyScript ? readText(path.join(ROOT, nyScript.slice(1))) : '';
  const demand = onDemandPaths(`${html}\n${nySource}`);
  const app = createServer();
  const address = await app.listen(0, '127.0.0.1');
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const failures = [];
  try {
    const cold = await measure(`${baseUrl}/`);
    const routes = [];
    for (const route of routeList) routes.push({ ...await measure(baseUrl + route), url: route });
    const files = [];
    for (const route of scripts) files.push({ ...await measure(baseUrl + route), url: route });
    const onDemand = [];
    for (const route of demand) onDemand.push({ ...await measure(baseUrl + route), url: route });
    for (const row of [...routes, ...files, ...onDemand]) {
      if (row.status !== 200 || row.identityStatus !== 200) failures.push(`${row.url} returned HTTP ${row.status} (identity ${row.identityStatus})`);
    }
    let browser;
    try {
      browser = await sampleBrowser(`${baseUrl}/`);
    } catch (error) {
      browser = {
        engine: findChrome() ? 'chromium' : null,
        available: false,
        reason: `Browser sample failed: ${error.message}. HTTP timings were still collected.`,
        pages: [],
      };
    }
    const javascript = {
      files,
      rawBytes: files.reduce((sum, row) => sum + row.rawBytes, 0),
      gzipBytes: files.reduce((sum, row) => sum + row.gzipBytes, 0),
    };
    const hub = routes.find(row => row.url === '/');
    const report = {
      name: 'Calypso Arcade performance benchmark',
      ok: failures.length === 0,
      baseUrl,
      cold: { ...cold, url: '/' },
      inlineCssBytes: inlineStyleBytes(html),
      routes,
      javascript,
      onDemand,
      firstLoadGzipBytes: (hub ? hub.gzipBytes : 0) + javascript.gzipBytes,
      browser,
      failures,
    };
    if (JSON_ONLY) console.log(JSON.stringify(report, null, 2));
    else console.log(summarize(report));
    process.exitCode = report.ok ? 0 : 1;
  } finally {
    await app.close();
  }
}

main().catch(error => {
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
