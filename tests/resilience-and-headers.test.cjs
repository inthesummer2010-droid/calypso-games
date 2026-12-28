'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createServer } = require('../server.cjs');

const HTML_PATHS = ['/', '/impressum', '/datenschutz'];
const JSON_PATHS = ['/health', '/online-config.json', '/rooms/public?game=rally&capacity=2'];
const LEAK = /(?:stack|at\s+\S+\s+\(|[A-Za-z]:\\|\/(?:home|Users|agent|usr|var|etc|tmp)\/|server\.cjs|node_modules)/i;

async function withServer(fn) {
  const app = createServer();
  const addr = await app.listen(0, '127.0.0.1');
  const origin = `http://127.0.0.1:${addr.port}`;
  try {
    await fn({ app, origin, port: addr.port });
  } finally {
    await app.close();
  }
}

function rawRequest(port, { path, method = 'GET' }) {
  return new Promise((resolve, reject) => {
    const req = http.request({ hostname: '127.0.0.1', port, path, method, timeout: 5000 }, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => resolve({
        status: res.statusCode,
        headers: res.headers,
        body: Buffer.concat(chunks).toString('utf8'),
      }));
    });
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.on('error', reject);
    req.end();
  });
}

function assertNoLeak(body, label) {
  assert.equal(LEAK.test(body), false, `${label} leaked internals: ${body.slice(0, 200)}`);
}

test('50 concurrent burst requests to /health, /, and /rooms/public succeed with 0 5xx errors', async () => {
  await withServer(async ({ origin }) => {
    const paths = ['/health', '/', '/rooms/public?game=rally&capacity=2'];
    const results = await Promise.all(Array.from({ length: 50 }, (_, i) => fetch(origin + paths[i % paths.length])));
    const statuses = results.map((res) => res.status);
    await Promise.all(results.map((res) => res.arrayBuffer()));
    assert.equal(statuses.filter((status) => status >= 500).length, 0);
    assert.deepEqual(statuses.filter((status) => status !== 200), []);
  });
});

test('unknown paths return a clean 404 without leaking stack traces or filesystem paths', async () => {
  await withServer(async ({ origin }) => {
    const res = await fetch(origin + '/does-not-exist-xyz');
    const body = await res.text();
    assert.equal(res.status, 404);
    assert.match(res.headers.get('content-type') || '', /application\/json/);
    assert.equal(JSON.parse(body).error, 'Not found');
    assertNoLeak(body, '/does-not-exist-xyz');
  });
});

test('unsupported methods and malformed URLs are rejected safely and /health stays 200', async () => {
  await withServer(async ({ origin, port }) => {
    const probes = [
      { method: 'POST', path: '/' },
      { method: 'PUT', path: '/health' },
      { method: 'DELETE', path: '/online-config.json' },
      { method: 'GET', path: '/%E0%A4%A' },
      { method: 'GET', path: '/../..' },
      { method: 'GET', path: '/../../etc/passwd' },
      { method: 'GET', path: '/spiele/schrottflitzer/../../server.cjs' },
    ];
    for (const probe of probes) {
      const res = await rawRequest(port, probe);
      assert.ok(res.status >= 200 && res.status < 500, `${probe.method} ${probe.path} returned ${res.status}`);
      assertNoLeak(res.body, `${probe.method} ${probe.path}`);
      assert.equal(res.body.includes('root:'), false);
    }
    const health = await fetch(origin + '/health');
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { ok: true, protocol: 1 });
  });
});

test('security and content-type headers are present and consistent across HTML and JSON endpoints', async () => {
  await withServer(async ({ origin }) => {
    const htmlHeaders = [];
    for (const path of HTML_PATHS) {
      const res = await fetch(origin + path);
      assert.equal(res.status, 200, path);
      assert.equal(res.headers.get('content-type'), 'text/html; charset=utf-8', path);
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff', path);
      assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN', path);
      assert.equal(res.headers.get('referrer-policy'), 'strict-origin-when-cross-origin', path);
      assert.match(res.headers.get('content-security-policy') || '', /frame-ancestors 'self'/, path);
      assert.match(res.headers.get('permissions-policy') || '', /camera=\(\)/, path);
      htmlHeaders.push({
        contentType: res.headers.get('content-type'),
        nosniff: res.headers.get('x-content-type-options'),
        frame: res.headers.get('x-frame-options'),
        referrer: res.headers.get('referrer-policy'),
        csp: res.headers.get('content-security-policy'),
        permissions: res.headers.get('permissions-policy'),
      });
      await res.arrayBuffer();
    }
    for (const headers of htmlHeaders) assert.deepEqual(headers, htmlHeaders[0]);

    const jsonHeaders = [];
    for (const path of JSON_PATHS) {
      const res = await fetch(origin + path);
      assert.equal(res.status, 200, path);
      assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8', path);
      assert.equal(res.headers.get('cache-control'), 'no-store', path);
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff', path);
      jsonHeaders.push({
        contentType: res.headers.get('content-type'),
        cache: res.headers.get('cache-control'),
        nosniff: res.headers.get('x-content-type-options'),
      });
      await res.arrayBuffer();
    }
    for (const headers of jsonHeaders) assert.deepEqual(headers, jsonHeaders[0]);
  });
});
