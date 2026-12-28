'use strict';

const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const path = require('node:path');
const { spawn } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const PATHS = [
  '/health',
  '/',
  '/impressum',
  '/datenschutz',
  '/online-config.json',
  '/rooms/public?game=rally&capacity=2',
];

function usage() {
  return [
    'Usage: node scripts/load-test-http.cjs [--concurrency <n>] [--requests <n>] [--url <baseUrl>]',
    '  --concurrency <n>  concurrent workers (default 15)',
    '  --requests <n>     total HTTP requests (default 150)',
    '  --url <baseUrl>    target an existing server; otherwise spawn server.cjs locally',
  ].join('\n');
}

function parseArgs(argv) {
  const options = { concurrency: 15, requests: 150, url: null };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      console.log(usage());
      process.exit(0);
    }
    if (arg === '--concurrency' || arg === '--requests' || arg === '--url') {
      const value = argv[++i];
      if (value === undefined) throw new Error(`Missing value for ${arg}`);
      if (arg === '--url') options.url = value;
      else options[arg.slice(2)] = Number(value);
      continue;
    }
    throw new Error(`Unknown argument: ${arg}\n${usage()}`);
  }
  if (!Number.isSafeInteger(options.concurrency) || options.concurrency < 1) {
    throw new Error('--concurrency must be a positive integer');
  }
  if (!Number.isSafeInteger(options.requests) || options.requests < 1) {
    throw new Error('--requests must be a positive integer');
  }
  if (options.url) {
    let parsed;
    try { parsed = new URL(options.url); } catch { throw new Error('--url must be an absolute http(s) URL'); }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('--url must be an absolute http(s) URL');
    }
    options.url = parsed.href.replace(/\/$/, '');
  }
  return options;
}

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[index];
}

function pad(value, width, align = 'left') {
  const text = String(value);
  return align === 'right' ? text.padStart(width) : text.padEnd(width);
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close((err) => err ? reject(err) : resolve(port));
    });
    server.on('error', reject);
  });
}

function requestOnce(baseUrl, pathname, agent) {
  return new Promise((resolve) => {
    const target = new URL(pathname, baseUrl.endsWith('/') ? baseUrl : baseUrl + '/');
    const lib = target.protocol === 'https:' ? https : http;
    const started = process.hrtime.bigint();
    const req = lib.request(target, { method: 'GET', agent, timeout: 15000 }, (res) => {
      res.resume();
      res.on('end', () => {
        const ms = Number(process.hrtime.bigint() - started) / 1e6;
        resolve({ status: res.statusCode, ms, socketError: false });
      });
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', () => {
      const ms = Number(process.hrtime.bigint() - started) / 1e6;
      resolve({ status: 0, ms, socketError: true });
    });
    req.end();
  });
}

async function waitForHealth(baseUrl, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  let lastError = 'server did not become ready';
  while (Date.now() < deadline) {
    try {
      const result = await requestOnce(baseUrl, '/health', false);
      if (!result.socketError && result.status === 200) return;
      lastError = result.socketError ? 'socket error' : `HTTP ${result.status}`;
    } catch (error) {
      lastError = error.message;
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  throw new Error(`Timed out waiting for ${baseUrl}/health (${lastError})`);
}

async function spawnLocalServer() {
  const port = await freePort();
  const child = spawn(process.execPath, [path.join(ROOT, 'server.cjs')], {
    cwd: ROOT,
    env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', NODE_ENV: 'development' },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });
  child.stdout.on('data', () => {});
  const exited = new Promise((resolve) => child.once('exit', (code, signal) => resolve({ code, signal })));
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await Promise.race([
      waitForHealth(baseUrl),
      exited.then(({ code, signal }) => {
        throw new Error(`server.cjs exited before becoming ready (code=${code}, signal=${signal})\n${stderr}`.trim());
      }),
    ]);
  } catch (error) {
    child.kill('SIGTERM');
    throw error;
  }
  return {
    baseUrl,
    async close() {
      if (child.exitCode !== null || child.signalCode) return;
      child.kill('SIGTERM');
      const timer = setTimeout(() => child.kill('SIGKILL'), 3000);
      await exited;
      clearTimeout(timer);
    },
  };
}

async function runLoad({ baseUrl, concurrency, requests }) {
  const agentLib = baseUrl.startsWith('https:') ? https : http;
  const agent = new agentLib.Agent({ keepAlive: true, maxSockets: concurrency });
  const latencies = [];
  const statuses = new Map();
  let socketErrors = 0;
  let next = 0;
  const started = process.hrtime.bigint();

  async function worker() {
    while (true) {
      const index = next++;
      if (index >= requests) return;
      const result = await requestOnce(baseUrl, PATHS[index % PATHS.length], agent);
      latencies.push(result.ms);
      if (result.socketError) socketErrors += 1;
      else statuses.set(result.status, (statuses.get(result.status) || 0) + 1);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, requests) }, () => worker()));
  agent.destroy();
  const durationMs = Number(process.hrtime.bigint() - started) / 1e6;
  latencies.sort((a, b) => a - b);
  const serverErrors = [...statuses.entries()].reduce((sum, [status, count]) => status >= 500 ? sum + count : sum, 0);
  return { latencies, statuses, socketErrors, serverErrors, durationMs };
}

function printSummary({ baseUrl, concurrency, requests, result }) {
  const { latencies, statuses, socketErrors, serverErrors, durationMs } = result;
  const throughput = durationMs > 0 ? (requests / (durationMs / 1000)) : 0;
  const rows = [...statuses.entries()].sort((a, b) => a[0] - b[0]);
  console.log('HTTP load test');
  console.log(`target        ${baseUrl}`);
  console.log(`concurrency   ${concurrency}`);
  console.log(`requests      ${requests}`);
  console.log(`duration      ${durationMs.toFixed(1)} ms`);
  console.log(`throughput    ${throughput.toFixed(1)} req/s`);
  console.log('');
  console.log(`${pad('status', 10)}${pad('count', 8, 'right')}`);
  console.log(`${'-'.repeat(10)}${'-'.repeat(8)}`.replace(/-/g, '-'));
  for (const [status, count] of rows) console.log(`${pad(status, 10)}${pad(count, 8, 'right')}`);
  console.log(`${pad('5xx', 10)}${pad(serverErrors, 8, 'right')}`);
  console.log(`${pad('socket', 10)}${pad(socketErrors, 8, 'right')}`);
  console.log('');
  console.log(`${pad('latency', 10)}${pad('ms', 10, 'right')}`);
  console.log(`${pad('p50', 10)}${pad(percentile(latencies, 50).toFixed(2), 10, 'right')}`);
  console.log(`${pad('p95', 10)}${pad(percentile(latencies, 95).toFixed(2), 10, 'right')}`);
  console.log(`${pad('p99', 10)}${pad(percentile(latencies, 99).toFixed(2), 10, 'right')}`);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  let local = null;
  const baseUrl = options.url || (local = await spawnLocalServer()).baseUrl;
  try {
    if (options.url) await waitForHealth(baseUrl);
    const result = await runLoad({ baseUrl, concurrency: options.concurrency, requests: options.requests });
    printSummary({ baseUrl, concurrency: options.concurrency, requests: options.requests, result });
    if (result.serverErrors > 0 || result.socketErrors > 0) process.exitCode = 1;
  } finally {
    if (local) await local.close();
  }
}

main().catch((error) => {
  console.error(error.message || error);
  process.exitCode = 1;
});
