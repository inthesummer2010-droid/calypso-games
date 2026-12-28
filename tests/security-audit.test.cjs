'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {WebSocket} = require('ws');
const {createServer} = require('../server.cjs');

const root = path.join(__dirname, '..');
const TEXT_EXT = new Set(['.cjs', '.js', '.html', '.json', '.css', '.svg', '.txt', '.md']);

function notice(message) {
  console.log('DIAGNOSTIC / RECOMMENDATION: ' + message);
}

function requestRaw(port, method, requestPath, {headers = {}, body} = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request({hostname: '127.0.0.1', port, method, path: requestPath, headers}, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(chunks).toString('utf8')
      }));
    });
    req.on('error', reject);
    if (body !== undefined) req.write(body);
    req.end();
  });
}

async function drain(response) {
  // Undici reuses the socket. Leaving a body unread can deliver the next
  // response with the previous payload still attached.
  if (response && response.body) await response.arrayBuffer().catch(() => {});
  return response;
}

async function readJson(response) {
  const text = await response.text();
  let body = null;
  try { body = JSON.parse(text); } catch { body = null; }
  return {status: response.status, headers: response.headers, text, body};
}

async function postJson(origin, pathname, payload, headers = {}) {
  const raw = typeof payload === 'string' ? payload : JSON.stringify(payload);
  const response = await fetch(origin + pathname, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Origin: origin, ...headers},
    body: raw
  });
  return readJson(response);
}

function openSocket(port, origin) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket('ws://127.0.0.1:' + port + '/play', origin ? {origin} : undefined);
    let settled = false;
    const finish = value => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(value);
    };
    const timer = setTimeout(() => {
      ws.terminate();
      reject(new Error('WebSocket probe timed out'));
    }, 5000);
    ws.once('unexpected-response', (_req, res) => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => finish({opened: false, status: res.statusCode, body: Buffer.concat(chunks).toString('utf8')}));
    });
    ws.once('message', data => {
      ws.close();
      finish({opened: true, status: 101, body: data.toString()});
    });
    ws.once('error', () => {});
  });
}

function walkTextFiles(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walkTextFiles(full, out);
    else if (TEXT_EXT.has(path.extname(name))) out.push(full);
  }
  return out;
}

// High-confidence patterns only. A match must stand alone, so a long
// base64 asset cannot accidentally look like an API key.
const SECRET_RULES = [
  {id: 'aws-access-key', re: /(?<![A-Za-z0-9+/=])AKIA[0-9A-Z]{16}(?![A-Za-z0-9+/=])/g},
  {id: 'aws-secret-assignment', re: /aws_secret_access_key\s*[:=]\s*['"][A-Za-z0-9/+=]{20,}['"]/gi},
  {id: 'stripe-secret', re: /(?<![A-Za-z0-9])[rs]k_(?:live|test)_[0-9a-zA-Z]{16,}(?![A-Za-z0-9])/g},
  {id: 'google-api-key', re: /(?<![A-Za-z0-9+/=])AIza[0-9A-Za-z\-_]{35}(?![A-Za-z0-9+/=_\-])/g},
  {id: 'google-oauth-secret', re: /GOCSPX-[A-Za-z0-9_-]{20,}/g},
  {id: 'google-client-id', re: /\b\d{8,}-[A-Za-z0-9_-]{10,}\.apps\.googleusercontent\.com\b/g},
  {id: 'private-key', re: /-----BEGIN (?:RSA |EC |OPENSSH |DSA |PGP )?PRIVATE KEY-----/g},
  {id: 'slack-token', re: /(?<![A-Za-z0-9])xox[baprs]-[0-9A-Za-z-]{10,}(?![A-Za-z0-9])/g},
  {id: 'github-token', re: /(?<![A-Za-z0-9])gh[pousr]_[A-Za-z0-9]{20,}(?![A-Za-z0-9])/g},
  {id: 'brevo-key', re: /xkeysib-[a-f0-9]{40,}/gi},
  {id: 'postgres-url-credentials', re: /postgres(?:ql)?:\/\/[^:\s'"]+:[^@\s'"]+@/gi}
];
const SQL_INJECTION = /(?:\.(?:query|exec)\s*\(\s*`[^`]*\$\{)|(?:\.(?:query|exec)\s*\(\s*['"][^'"]*(?:SELECT|INSERT|UPDATE|DELETE)[^'"]*['"]\s*\+)/gi;

function scanFile(file) {
  const text = fs.readFileSync(file, 'utf8');
  const findings = [];
  for (const rule of SECRET_RULES) {
    rule.re.lastIndex = 0;
    if (rule.re.test(text)) findings.push({rule: rule.id, file});
  }
  SQL_INJECTION.lastIndex = 0;
  if (SQL_INJECTION.test(text)) findings.push({rule: 'sql-concatenation', file});
  return findings;
}

const SOURCE_MARKERS = [
  /function createServer/,
  /module\.exports/,
  /DATABASE_URL/,
  /ADMIN_PASSWORD_HASH/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /"packageManager"/
];

test('live security controls on the local Calypso Arcade server', {concurrency: false, timeout: 120000}, async (t) => {
  const {PGlite} = require('@electric-sql/pglite');
  const db = new PGlite();
  const app = createServer({local: true, socialDb: db});
  let port = 0;
  t.after(async () => {
    await app.close();
    await db.close();
  });
  const address = await app.listen(0, '127.0.0.1');
  port = address.port;
  const origin = 'http://127.0.0.1:' + port;

  await t.test('path traversal and static file requests never return source or secrets', async () => {
    const paths = [
      '/../server.cjs',
      '/%2e%2e/package.json',
      '/.env',
      '/.git/config',
      '/server.cjs',
      '/package.json',
      '/web-assets/../server.cjs',
      '/spiele/schrottflitzer/../../server.cjs',
      '/spiele/schrottflitzer/%2e%2e/%2e%2e/server.cjs',
      '/royal-cards/../package.json',
      '/%252e%252e/server.cjs'
    ];
    for (const requestPath of paths) {
      const response = await requestRaw(port, 'GET', requestPath);
      assert.notEqual(response.status, 200, requestPath);
      assert.ok(response.status === 400 || response.status === 403 || response.status === 404, requestPath + ' -> ' + response.status);
      assert.match(String(response.headers['content-type'] || ''), /application\/json/);
      assert.ok(response.body.length < 400, requestPath + ' body is unexpectedly large');
      for (const marker of SOURCE_MARKERS) assert.equal(marker.test(response.body), false, requestPath + ' matched ' + marker);
    }
  });

  await t.test('legal pages stay public and registration rejects a missing 16+ confirmation', async () => {
    const guest = await fetch(origin + '/');
    assert.equal(guest.status, 200);
    assert.match(guest.headers.get('content-type') || '', /text\/html/);
    const guestBody = await guest.text();
    assert.equal(guestBody.includes('Calypso Arcade'), true);

    for (const route of ['/impressum', '/datenschutz', '/legal', '/privacy']) {
      const response = await fetch(origin + route);
      assert.equal(response.status, 200, route);
      assert.match(response.headers.get('content-type') || '', /text\/html/);
      const body = await response.text();
      assert.equal(body.includes('Calypso Arcade'), true, route);
    }

    const account = {name: 'Guest', username: 'guestkid', password: 'long-enough-password', avatar: 0, publicProfile: false};
    const missing = await postJson(origin, '/social/register', account);
    assert.equal(missing.status, 400);
    assert.equal(missing.body && missing.body.error, 'age_required');
    const declined = await postJson(origin, '/social/register', {...account, ageConfirmed: false});
    assert.equal(declined.status, 400);
    assert.equal(declined.body && declined.body.error, 'age_required');
    const coerced = await postJson(origin, '/social/register', {...account, ageConfirmed: 'true'});
    assert.equal(coerced.status, 400);
    assert.equal(coerced.body && coerced.body.error, 'age_required');
    const underAgeField = await postJson(origin, '/social/register', {...account, age: 15});
    assert.equal(underAgeField.status, 400);
    assert.equal(underAgeField.body && underAgeField.body.error, 'age_required');
    notice('The 16+ gate is the boolean ageConfirmed flag. A numeric age field is not read. Missing, false, and non-boolean confirmations return age_required. A birth date is not checked on the server.');

    const created = await postJson(origin, '/social/register', {
      name: 'Player', username: 'auditplayer', password: 'long-enough-password', avatar: 0, publicProfile: false, ageConfirmed: true
    });
    assert.equal(created.status, 201, created.body && created.body.error);
    assert.match(created.body.token, /^[a-f0-9]{64}$/);
    assert.equal(created.text.includes('password_hash'), false);
    assert.equal(created.text.includes('scrypt:'), false);
  });

  await t.test('response headers that are present on this server stay intact', async () => {
    const home = await fetch(origin + '/');
    assert.equal(home.status, 200);
    await drain(home);
    assert.equal(home.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(home.headers.get('x-frame-options'), 'SAMEORIGIN');
    assert.equal(home.headers.get('referrer-policy'), 'strict-origin-when-cross-origin');
    const csp = home.headers.get('content-security-policy') || '';
    for (const directive of ["base-uri 'self'", "object-src 'none'", "frame-ancestors 'self'", "form-action 'self'"]) {
      assert.equal(csp.includes(directive), true, directive);
    }
    const permissions = home.headers.get('permissions-policy') || '';
    for (const feature of ['camera=()', 'microphone=()', 'geolocation=()', 'payment=()', 'usb=()']) {
      assert.equal(permissions.includes(feature), true, feature);
    }
    const missingDirectives = ['default-src', 'script-src', 'style-src'].filter(name => !csp.includes(name));
    if (missingDirectives.length) {
      notice('Hub CSP does not set ' + missingDirectives.join(', ') + '. The page policy is base-uri, object-src, frame-ancestors, and form-action. Inline hub scripts will not be blocked until a nonce or hash script-src is added.');
    }
    if (!home.headers.get('strict-transport-security')) {
      notice('Strict-Transport-Security is absent on this local listener. The server adds max-age=31536000 only outside local mode, without includeSubDomains, and only on HTML page headers.');
    }
    if (!home.headers.get('cross-origin-opener-policy')) {
      notice('Cross-Origin-Opener-Policy is unset. Use same-origin-allow-popups if it is added, so the OAuth window can still return.');
    }
    if (!home.headers.get('cross-origin-resource-policy')) {
      notice('Cross-Origin-Resource-Policy is unset on HTML. same-origin would match the allowlisted static host.');
    }

    const health = await fetch(origin + '/health');
    assert.equal(health.status, 200);
    await drain(health);
    assert.equal(health.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(health.headers.get('cache-control'), 'no-store');
    assert.equal(health.headers.get('access-control-allow-origin'), null);
    if (!health.headers.get('referrer-policy') && !health.headers.get('x-frame-options')) {
      notice('JSON routes such as GET /health set nosniff and Cache-Control no-store. They do not set Referrer-Policy or X-Frame-Options. That is acceptable for a JSON body.');
    }

    const callback = await fetch(origin + '/social/oauth/microsoft/callback');
    assert.equal(callback.status, 200);
    assert.match(callback.headers.get('content-type') || '', /text\/html/);
    assert.equal(callback.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(callback.headers.get('referrer-policy'), 'no-referrer');
    assert.match(callback.headers.get('content-security-policy') || '', /default-src 'none'/);
    assert.match(callback.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
    const callbackBody = await callback.text();
    assert.equal(callbackBody.includes('Calypso Arcade'), true);
    assert.equal(callbackBody.includes('<script'), false);
    if (!callback.headers.get('x-frame-options')) {
      notice('The OAuth result page relies on CSP frame-ancestors \'none\' and does not also send X-Frame-Options. Old clients would need DENY or SAMEORIGIN beside that CSP.');
    }

    const cookies = [
      ...(home.headers.getSetCookie?.() || []),
      ...(health.headers.getSetCookie?.() || []),
      ...(callback.headers.getSetCookie?.() || [])
    ];
    if (cookies.length === 0) {
      notice('No Set-Cookie header was returned by the hub, health, or OAuth callback responses. Account sessions use an Authorization bearer token. Google and OAuth binding cookies are created only when a provider flow starts; those writers set HttpOnly and SameSite, and add Secure only for an https origin.');
    } else {
      for (const cookie of cookies) {
        assert.match(cookie, /HttpOnly/i, cookie);
        assert.match(cookie, /SameSite=/i, cookie);
        if (!/Secure/i.test(cookie)) notice('A Set-Cookie on this http listener has no Secure flag. The current writers add Secure only when the origin or redirect URI is https.');
      }
    }
  });

  await t.test('CORS reflects only an allowlisted origin', async () => {
    const evilSocial = await fetch(origin + '/social/register', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Origin: 'https://evil.example'},
      body: '{}'
    });
    assert.equal(evilSocial.status, 403);
    assert.equal(evilSocial.headers.get('access-control-allow-origin'), null);
    const evilBody = await evilSocial.text();
    assert.equal(evilBody.includes('password'), false);

    const noOrigin = await fetch(origin + '/social/login', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: '{}'
    });
    assert.equal(noOrigin.status, 403);
    assert.equal(noOrigin.headers.get('access-control-allow-origin'), null);
    await drain(noOrigin);

    const evilRooms = await fetch(origin + '/rooms/public?game=rally&capacity=2', {headers: {Origin: 'https://evil.example'}});
    assert.equal(evilRooms.status, 403);
    assert.equal(evilRooms.headers.get('access-control-allow-origin'), null);
    await drain(evilRooms);

    const rooms = await fetch(origin + '/rooms/public?game=rally&capacity=2', {headers: {Origin: origin}});
    assert.equal(rooms.status, 200);
    assert.equal(rooms.headers.get('access-control-allow-origin'), origin);
    assert.notEqual(rooms.headers.get('access-control-allow-origin'), '*');
    await drain(rooms);

    const preflight = await fetch(origin + '/social/config', {method: 'OPTIONS', headers: {Origin: origin}});
    assert.equal(preflight.status, 200);
    await drain(preflight);
    assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
    assert.match(preflight.headers.get('access-control-allow-methods') || '', /POST/);
    assert.equal(preflight.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(preflight.headers.get('access-control-allow-origin') === '*', false);

    const evilPreflight = await fetch(origin + '/social/config', {method: 'OPTIONS', headers: {Origin: 'https://evil.example'}});
    assert.equal(evilPreflight.status, 403);
    assert.equal(evilPreflight.headers.get('access-control-allow-origin'), null);
    await drain(evilPreflight);

    const denied = await openSocket(port, 'https://evil.example');
    assert.equal(denied.opened, false);
    assert.equal(denied.status, 403);
    const anonymous = await openSocket(port);
    assert.equal(anonymous.opened, false);
    assert.equal(anonymous.status, 403);
    const allowed = await openSocket(port, origin);
    assert.equal(allowed.opened, true);
    assert.match(allowed.body, /"type":"hello"/);
  });

  await t.test('malformed and oversized API bodies do not take the server down', async () => {
    const malformed = await postJson(origin, '/social/login', '{');
    assert.equal(malformed.status, 400);
    assert.equal(malformed.body && malformed.body.error, 'invalid_input');

    const arrayBody = await postJson(origin, '/social/me', '[]');
    assert.equal(arrayBody.status, 400);
    assert.equal(arrayBody.body && arrayBody.body.error, 'invalid_input');

    const wrongType = await fetch(origin + '/social/me', {
      method: 'POST',
      headers: {'Content-Type': 'text/plain', Origin: origin},
      body: 'hello'
    });
    assert.equal(wrongType.status, 400);
    const wrongBody = await wrongType.json();
    assert.equal(wrongBody.error, 'invalid_input');

    const oversized = await postJson(origin, '/social/me', {blob: 'A'.repeat(40 * 1024)});
    assert.equal(oversized.status, 400);
    assert.equal(oversized.body && oversized.body.error, 'invalid_input');

    const injected = await postJson(origin, '/social/login', {identifier: "' OR 1=1 --", password: 'long-enough-password'});
    assert.equal(injected.status, 401);
    assert.equal(injected.body && injected.body.error, 'wrong_password');

    const diagnostic = await fetch(origin + '/diagnostics', {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Origin: origin},
      body: '{"category":"' + 'x'.repeat(300) + '"}'
    });
    assert.equal(diagnostic.status, 413);
    await drain(diagnostic);
    const brokenDiagnostic = await postJson(origin, '/diagnostics', 'not-json');
    assert.equal(brokenDiagnostic.status, 400);
    assert.equal(brokenDiagnostic.body && brokenDiagnostic.body.error, 'invalid_input');

    const health = await fetch(origin + '/health');
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), {ok: true, protocol: 1});
    const legal = await fetch(origin + '/legal');
    assert.equal(legal.status, 200);
    const again = await requestRaw(port, 'GET', '/.env');
    assert.equal(again.status, 404);
  });
});

test('repository secret and dangerous-pattern scan of server.cjs and web-assets', () => {
  const files = [path.join(root, 'server.cjs'), ...walkTextFiles(path.join(root, 'web-assets'))];
  assert.ok(files.length > 10, 'scan scope was unexpectedly empty');
  const findings = files.flatMap(scanFile);
  assert.deepEqual(findings, [], JSON.stringify(findings.map(item => ({
    rule: item.rule,
    file: path.relative(root, item.file)
  }))));
});
