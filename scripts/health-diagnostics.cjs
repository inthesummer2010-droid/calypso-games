#!/usr/bin/env node
'use strict';

const http = require('node:http');
const https = require('node:https');
const zlib = require('node:zlib');
const {spawn} = require('node:child_process');
const path = require('node:path');

const HELP = `Calypso Arcade health diagnostics

Usage:
  node scripts/health-diagnostics.cjs
  node scripts/health-diagnostics.cjs --url=https://example.com
  node scripts/health-diagnostics.cjs --url https://example.com

With no --url, an ephemeral local server is started on 127.0.0.1 and stopped
when the checks finish. Account and mail credentials are not passed to that
process. --url uses only the origin; a path, query, or fragment is ignored.

The command prints status, latency, content type, and gzip for each route.
It exits 0 when every check passes and 1 when any check fails.
`;

const CHECKS = [
  {
    name: 'Health',
    path: '/health',
    type: /^application\/json\b/,
    gzip: true,
    accept(body) {
      const value = JSON.parse(body);
      if (value.ok !== true || value.protocol !== 1) throw new Error('health JSON must be {"ok":true,"protocol":1}');
    }
  },
  {
    name: 'Hub',
    path: '/',
    type: /^text\/html\b/,
    gzip: true,
    accept(body) {
      if (!body.includes('Calypso Arcade')) throw new Error('hub document is missing the Calypso Arcade brand');
    }
  },
  {
    name: 'Impressum',
    path: '/impressum',
    type: /^text\/html\b/,
    gzip: true,
    accept(body) {
      if (!body.includes('Calypso Arcade')) throw new Error('impressum document is missing the Calypso Arcade brand');
    }
  },
  {
    name: 'Datenschutz',
    path: '/datenschutz',
    type: /^text\/html\b/,
    gzip: true,
    accept(body) {
      if (!body.includes('Calypso Arcade')) throw new Error('datenschutz document is missing the Calypso Arcade brand');
    }
  },
  {
    name: 'Legal',
    path: '/legal',
    type: /^text\/html\b/,
    gzip: true,
    accept(body) {
      if (!body.includes('Calypso Arcade')) throw new Error('legal document is missing the Calypso Arcade brand');
    }
  },
  {
    name: 'Privacy',
    path: '/privacy',
    type: /^text\/html\b/,
    gzip: true,
    accept(body) {
      if (!body.includes('Calypso Arcade')) throw new Error('privacy document is missing the Calypso Arcade brand');
    }
  },
  {
    name: 'Online config',
    path: '/online-config.json',
    type: /^application\/json\b/,
    gzip: true,
    accept(body) {
      const value = JSON.parse(body);
      if (typeof value.serverUrl !== 'string' || !value.serverUrl.includes('/play')) throw new Error('online config is missing a /play serverUrl');
      if (typeof value.siteUrl !== 'string' || !value.siteUrl) throw new Error('online config is missing siteUrl');
    }
  },
  {
    name: 'Public rooms',
    path: '/rooms/public?game=rally&capacity=2',
    type: /^application\/json\b/,
    gzip: true,
    accept(body) {
      const value = JSON.parse(body);
      if (!Array.isArray(value.rooms)) throw new Error('public room list is missing a rooms array');
    }
  },
  {
    name: 'Social config',
    path: '/social/config',
    type: /^application\/json\b/,
    gzip: false,
    accept(body) {
      const value = JSON.parse(body);
      if (typeof value.enabled !== 'boolean') throw new Error('social config is missing a boolean enabled field');
    }
  }
];

const SECRET_ENV = [
  'DATABASE_URL',
  'GOOGLE_CLIENT_ID',
  'ADMIN_PASSWORD_HASH',
  'BREVO_API_KEY',
  'MAIL_FROM_ADDRESS',
  'MICROSOFT_CLIENT_ID',
  'MICROSOFT_CLIENT_SECRET',
  'DISCORD_CLIENT_ID',
  'DISCORD_CLIENT_SECRET',
  'PUBLIC_SERVER_URL',
  'RENDER_EXTERNAL_URL',
  'ALLOWED_ORIGINS'
];

function usageError(message) {
  const error = new Error(message + '\n\n' + HELP);
  error.exitCode = 2;
  return error;
}

function parseArgs(argv) {
  let url = null;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') return {help: true};
    if (arg.startsWith('--url=')) url = arg.slice('--url='.length);
    else if (arg === '--url') {
      url = argv[index + 1];
      index += 1;
      if (!url) throw usageError('Missing value for --url');
    } else throw usageError('Unknown argument: ' + arg);
  }
  return {url};
}

function originOf(input) {
  let url;
  try {
    url = new URL(input);
  } catch {
    throw usageError('--url must be an http or https URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw usageError('--url must be an http or https URL');
  if (url.username || url.password) throw usageError('--url must not include credentials');
  return url.origin + '/';
}

function childEnvironment() {
  const env = {...process.env, NODE_ENV: 'development', HOST: '127.0.0.1'};
  delete env.PORT;
  for (const key of SECRET_ENV) delete env[key];
  if (env.PUBLIC_SITE_URL) {
    try {
      const site = new URL(env.PUBLIC_SITE_URL);
      if (site.protocol !== 'https:' || site.username || site.password || site.search || site.hash) delete env.PUBLIC_SITE_URL;
    } catch {
      delete env.PUBLIC_SITE_URL;
    }
  }
  return env;
}

function startLocal() {
  const root = path.join(__dirname, '..');
  const source = [
    "'use strict';",
    "const {createServer} = require('./server.cjs');",
    'const app = createServer({local: true});',
    'let closing = false;',
    'function shutdown() {',
    '  if (closing) return;',
    '  closing = true;',
    '  app.close().then(() => process.exit(0), () => process.exit(0));',
    '}',
    "process.on('SIGTERM', shutdown);",
    "process.on('SIGINT', shutdown);",
    "app.listen(0, '127.0.0.1').then((address) => {",
    "  process.stdout.write('READY ' + address.port + '\\n');",
    '}).catch((error) => {',
    "  process.stderr.write(String(error && error.stack || error) + '\\n');",
    '  process.exit(1);',
    '});'
  ].join('\n');
  const child = spawn(process.execPath, ['-e', source], {
    cwd: root,
    env: childEnvironment(),
    stdio: ['ignore', 'pipe', 'pipe']
  });
  return new Promise((resolve, reject) => {
    let stdout = '';
    let stderr = '';
    let ready = false;
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error('local server did not become ready\n' + stderr.slice(0, 2000)));
    }, 10000);
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
      const match = stdout.match(/READY (\d+)/);
      if (!match || ready) return;
      ready = true;
      clearTimeout(timer);
      resolve({port: Number(match[1]), child});
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.once('exit', (code) => {
      if (ready) return;
      clearTimeout(timer);
      reject(new Error('local server exited before ready (' + code + ')\n' + stderr.slice(0, 2000)));
    });
    child.once('error', (error) => {
      if (ready) return;
      clearTimeout(timer);
      reject(error);
    });
  });
}

function stop(child) {
  if (!child || child.exitCode !== null || child.signalCode) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      resolve();
    }, 2000);
    child.once('exit', () => {
      clearTimeout(timer);
      resolve();
    });
    child.kill('SIGTERM');
  });
}

function request(target, redirectsLeft = 4) {
  const url = new URL(target);
  const lib = url.protocol === 'https:' ? https : http;
  return new Promise((resolve, reject) => {
    const started = performance.now();
    const req = lib.request(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json, text/html;q=0.9, */*;q=0.1',
        'Accept-Encoding': 'gzip',
        'User-Agent': 'CalypsoArcadeHealthDiagnostics/1.0'
      }
    }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const latency = Math.max(0, Math.round(performance.now() - started));
        const status = res.statusCode || 0;
        const location = res.headers.location;
        if (status >= 300 && status < 400 && location && redirectsLeft > 0) {
          let next;
          try {
            next = new URL(location, url);
          } catch {
            reject(new Error('redirect location is not a URL'));
            return;
          }
          if (next.protocol !== 'http:' && next.protocol !== 'https:') {
            reject(new Error('redirect uses an unsupported protocol'));
            return;
          }
          request(next, redirectsLeft - 1).then((followed) => {
            followed.latency += latency;
            followed.redirects += 1;
            resolve(followed);
          }, reject);
          return;
        }
        const encoding = String(res.headers['content-encoding'] || '').toLowerCase();
        const raw = Buffer.concat(chunks);
        let body = raw;
        let gzipError = null;
        if (encoding === 'gzip') {
          try {
            body = zlib.gunzipSync(raw);
          } catch (error) {
            gzipError = error;
          }
        }
        resolve({
          status,
          latency,
          type: String(res.headers['content-type'] || ''),
          gzip: encoding === 'gzip',
          body: gzipError ? '' : body.toString('utf8'),
          gzipError,
          redirects: 0
        });
      });
    });
    req.setTimeout(8000, () => req.destroy(new Error('timed out')));
    req.on('error', reject);
    req.end();
  });
}

function pad(value, width) {
  const text = String(value);
  return text.length >= width ? text : text + ' '.repeat(width - text.length);
}

function evaluate(check, result) {
  const reasons = [];
  if (result.status !== 200) reasons.push('expected HTTP 200, got ' + result.status);
  if (!check.type.test(result.type)) reasons.push('unexpected content type');
  if (result.gzipError) reasons.push('gzip body could not be decoded');
  else if (check.gzip && !result.gzip) reasons.push('gzip was not negotiated');
  if (!reasons.length && !result.gzipError) {
    try {
      check.accept(result.body);
    } catch (error) {
      reasons.push(error.message);
    }
  }
  return reasons;
}

async function runChecks(base) {
  const rows = [];
  let failed = 0;
  for (const check of CHECKS) {
    let result;
    let reasons;
    try {
      result = await request(new URL(check.path, base));
      reasons = evaluate(check, result);
    } catch (error) {
      result = {status: 0, latency: 0, type: '', gzip: false};
      reasons = [error.message];
    }
    if (reasons.length) failed += 1;
    rows.push({check, result, reasons});
  }

  const header = [
    pad('PATH', 44),
    pad('STATUS', 8),
    pad('TIME', 10),
    pad('CONTENT-TYPE', 42),
    pad('GZIP', 6),
    'RESULT'
  ].join('  ');
  process.stdout.write(header + '\n');
  for (const row of rows) {
    const line = [
      pad(row.check.path, 44),
      pad(row.result.status || 'ERR', 8),
      pad(row.result.latency + ' ms', 10),
      pad(row.result.type || '-', 42),
      pad(row.result.gzip ? 'yes' : 'no', 6),
      row.reasons.length ? 'fail' : 'pass'
    ].join('  ');
    process.stdout.write(line + '\n');
    for (const reason of row.reasons) process.stdout.write('  ' + reason + '\n');
  }
  process.stdout.write('\n' + (CHECKS.length - failed) + ' passed, ' + failed + ' failed\n');
  return failed === 0 ? 0 : 1;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    process.stdout.write(HELP);
    return 0;
  }
  let child = null;
  let base;
  if (args.url) base = originOf(args.url);
  else {
    const started = await startLocal();
    child = started.child;
    base = 'http://127.0.0.1:' + started.port + '/';
  }
  process.stdout.write('Calypso Arcade health diagnostics\n');
  process.stdout.write('Target: ' + base + (child ? ' (ephemeral local server)\n' : '\n'));
  if (child) process.stdout.write('Local account and mail credentials were not passed to the server.\n');
  process.stdout.write('\n');
  try {
    return await runChecks(base);
  } finally {
    await stop(child);
  }
}

main().then((code) => {
  process.exit(code);
}, (error) => {
  process.stderr.write(String(error.message || error) + '\n');
  process.exit(error.exitCode || 1);
});
