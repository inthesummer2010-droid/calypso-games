'use strict';

const {spawn} = require('node:child_process');
const fs = require('node:fs');
const net = require('node:net');
const os = require('node:os');
const path = require('node:path');

let WebSocket;
try {
  WebSocket = require('ws');
} catch {
  WebSocket = null;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const {port} = server.address();
      server.close(() => resolve(port));
    });
  });
}

function walkExecutables(dir, depth, found) {
  if (depth > 6 || !dir || !fs.existsSync(dir)) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, {withFileTypes: true});
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkExecutables(full, depth + 1, found);
    else if (entry.isFile() && (entry.name === 'chrome' || entry.name === 'chromium' || entry.name === 'chrome.exe')) found.push(full);
  }
}

function findChromium() {
  const fromEnv = [process.env.CHROME_PATH, process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE].filter(Boolean);
  const named = ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser'];
  const fixed = [
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/local/bin/google-chrome'
  ];
  const caches = [];
  const roots = [
    process.env.PLAYWRIGHT_BROWSERS_PATH,
    path.join(os.homedir(), '.cache', 'ms-playwright'),
    '/ms-playwright'
  ].filter(Boolean);
  for (const root of roots) walkExecutables(root, 0, caches);
  const candidates = [...fromEnv, ...fixed, ...named, ...caches];
  for (const candidate of candidates) {
    if (candidate.includes(path.sep) && fs.existsSync(candidate)) return candidate;
    if (!candidate.includes(path.sep)) {
      const resolved = which(candidate);
      if (resolved) return resolved;
    }
  }
  return null;
}

function which(command) {
  const paths = (process.env.PATH || '').split(path.delimiter);
  for (const dir of paths) {
    const full = path.join(dir, command);
    if (fs.existsSync(full)) return full;
  }
  return null;
}

function loadPlaywright() {
  try {
    return require('playwright');
  } catch {
    try {
      return require('playwright-core');
    } catch {
      return null;
    }
  }
}

class ProblemLog {
  constructor() {
    this.consoleErrors = [];
    this.pageErrors = [];
    this.failedRequests = [];
  }
  reset() {
    this.consoleErrors.length = 0;
    this.pageErrors.length = 0;
    this.failedRequests.length = 0;
  }
  noteConsole(type, text) {
    if (type === 'error') this.consoleErrors.push(text);
  }
  notePage(text) {
    this.pageErrors.push(text);
  }
  noteRequest(status, url, detail) {
    if (!url || url.startsWith('data:') || url.startsWith('blob:') || url.startsWith('chrome-error:')) return;
    if (detail && /ERR_ABORTED|ERR_BLOCKED_BY_CLIENT|NS_BINDING_ABORTED/.test(detail)) return;
    if (typeof status === 'number' && status > 0 && status < 400) return;
    this.failedRequests.push(`${status || 'failed'} ${url}${detail ? ' ' + detail : ''}`);
  }
  summary() {
    return {
      consoleErrors: this.consoleErrors.slice(),
      pageErrors: this.pageErrors.slice(),
      failedRequests: this.failedRequests.slice()
    };
  }
}

class PlaywrightSession {
  constructor(browser, page, problems, label) {
    this.browser = browser;
    this.page = page;
    this.problems = problems;
    this.label = label;
  }
  async goto(url) {
    this.problems.reset();
    await this.page.goto(url, {waitUntil: 'domcontentloaded', timeout: 30000});
  }
  async evaluate(expression) {
    return this.page.evaluate(new Function(`return (${expression});`));
  }
  async close() {
    await this.browser.close();
  }
}

class CdpSession {
  constructor(chrome, ws, cdp, sessionId, problems, label) {
    this.chrome = chrome;
    this.ws = ws;
    this.cdp = cdp;
    this.sessionId = sessionId;
    this.problems = problems;
    this.label = label;
    this.childSessions = new Set();
  }
  async goto(url) {
    this.problems.reset();
    await this.cdp.send('Page.navigate', {url}, this.sessionId);
  }
  async evaluate(expression) {
    const result = await this.cdp.send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true
    }, this.sessionId);
    if (result.exceptionDetails) {
      const text = result.exceptionDetails.text || result.exceptionDetails.exception?.description || 'evaluation failed';
      throw new Error(text);
    }
    return result.result?.value;
  }
  async close() {
    try { this.ws.close(); } catch { /* already closed */ }
    this.chrome.kill('SIGKILL');
    await new Promise(resolve => this.chrome.once('exit', resolve));
  }
}

class CdpClient {
  constructor(ws) {
    this.ws = ws;
    this.next = 1;
    this.pending = new Map();
    this.listeners = [];
    ws.on('message', data => {
      const message = JSON.parse(data.toString());
      if (message.id && this.pending.has(message.id)) {
        const {resolve, reject, timer} = this.pending.get(message.id);
        clearTimeout(timer);
        this.pending.delete(message.id);
        if (message.error) reject(new Error(message.error.message || JSON.stringify(message.error)));
        else resolve(message.result || {});
      } else if (message.method) {
        for (const listener of this.listeners) listener(message);
      }
    });
  }
  send(method, params = {}, sessionId) {
    const id = this.next++;
    const payload = {id, method, params};
    if (sessionId) payload.sessionId = sessionId;
    this.ws.send(JSON.stringify(payload));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, 30000);
      this.pending.set(id, {resolve, reject, timer});
    });
  }
  on(listener) {
    this.listeners.push(listener);
  }
}

async function openPlaywright() {
  const playwright = loadPlaywright();
  if (!playwright?.chromium) return null;
  const browser = await playwright.chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']
  });
  const page = await browser.newPage();
  const problems = new ProblemLog();
  page.on('console', message => problems.noteConsole(message.type(), message.text()));
  page.on('pageerror', error => problems.notePage(String(error)));
  page.on('requestfailed', request => {
    const failure = request.failure();
    problems.noteRequest(0, request.url(), failure?.errorText || '');
  });
  page.on('response', response => problems.noteRequest(response.status(), response.url()));
  await page.addInitScript(() => {
    window.addEventListener('error', event => {
      console.error(event.message || 'page error');
    });
    window.addEventListener('unhandledrejection', event => {
      console.error(String(event.reason));
    });
  });
  return new PlaywrightSession(browser, page, problems, 'playwright');
}

async function openCdp() {
  if (!WebSocket) return null;
  const executable = findChromium();
  if (!executable) return null;
  const port = await freePort();
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'calypso-smoke-'));
  const chrome = spawn(executable, [
    '--headless=new',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-background-networking',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-extensions',
    '--mute-audio',
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    'about:blank'
  ], {stdio: ['ignore', 'pipe', 'pipe']});
  let version;
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      version = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
      break;
    } catch {
      if (chrome.exitCode !== null) break;
      await sleep(100);
    }
  }
  if (!version?.webSocketDebuggerUrl) {
    chrome.kill('SIGKILL');
    throw new Error(`Chromium at ${executable} did not open a debugging port`);
  }
  chrome.on('error', () => {});
  const ws = new WebSocket(version.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.once('open', resolve);
    ws.once('error', reject);
  });
  const cdp = new CdpClient(ws);
  const problems = new ProblemLog();
  const requestUrls = new Map();
  const {targetId} = await cdp.send('Target.createTarget', {url: 'about:blank'});
  const {sessionId} = await cdp.send('Target.attachToTarget', {targetId, flatten: true});
  const enabled = new Set([sessionId]);
  async function enable(id) {
    if (enabled.has(id)) return;
    enabled.add(id);
    await cdp.send('Runtime.enable', {}, id);
    await cdp.send('Network.enable', {}, id);
    await cdp.send('Page.enable', {}, id);
  }
  await enable(sessionId);
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.addEventListener('error', event => console.error(event.message || 'page error'));
window.addEventListener('unhandledrejection', event => console.error(String(event.reason)));`
  }, sessionId);
  await cdp.send('Target.setAutoAttach', {autoAttach: true, waitForDebuggerOnStart: false, flatten: true}, sessionId);
  cdp.on(message => {
    const owner = message.sessionId;
    if (message.method === 'Target.attachedToTarget') {
      enable(message.params.sessionId).catch(() => {});
      return;
    }
    if (owner && owner !== sessionId && !enabled.has(owner)) return;
    if (message.method === 'Network.requestWillBeSent') {
      requestUrls.set(message.params.requestId, message.params.request?.url || '');
    } else if (message.method === 'Runtime.consoleAPICalled') {
      const text = (message.params.args || []).map(arg => arg.value ?? arg.description ?? '').join(' ');
      problems.noteConsole(message.params.type, text);
    } else if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails || {};
      problems.notePage(details.exception?.description || details.text || 'uncaught exception');
    } else if (message.method === 'Network.loadingFailed') {
      if (message.params.canceled) return;
      const url = requestUrls.get(message.params.requestId) || '';
      problems.noteRequest(0, url, message.params.errorText || message.params.type || '');
    } else if (message.method === 'Network.responseReceived') {
      problems.noteRequest(message.params.response.status, message.params.response.url);
    }
  });
  return new CdpSession(chrome, ws, cdp, sessionId, problems, executable);
}

async function openBrowser() {
  try {
    const playwright = await openPlaywright();
    if (playwright) return playwright;
  } catch (error) {
    process.stderr.write(`Playwright was present but did not launch (${error.message}). Falling back to a Chromium binary.\n`);
  }
  return openCdp();
}

async function waitFor(session, expression, timeoutMs) {
  const started = Date.now();
  let last;
  while (Date.now() - started < timeoutMs) {
    try {
      last = await session.evaluate(expression);
      if (last && last.ready) return last;
    } catch {
      /* The document may still be navigating. */
    }
    await sleep(200);
  }
  const problems = session.problems.summary();
  const error = new Error(`Timed out waiting for the page. Last snapshot: ${JSON.stringify(last || null)}`);
  error.snapshot = last;
  error.problems = problems;
  throw error;
}

module.exports = {openBrowser, waitFor, findChromium, loadPlaywright};
