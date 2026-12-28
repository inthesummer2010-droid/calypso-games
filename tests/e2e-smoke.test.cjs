'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const test = require('node:test');
const WebSocket = require('ws');
const {openBrowser, waitFor} = require('./lib/browser.cjs');
const {ADDRESS, EMAIL, GAMES, LEGAL_ROUTES, LEAKS, root, withServer} = require('./lib/fixture.cjs');

const PAGE_HEADERS = {
  'x-frame-options': 'SAMEORIGIN',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-content-type-options': 'nosniff'
};

function assertNoLeaks(source, label) {
  for (const leak of LEAKS) {
    assert.equal(source.includes(leak), false, `${label} contains a disallowed marker: ${leak}`);
  }
}

function assertOfficialCopy(source, label) {
  for (const line of ADDRESS) assert.equal(source.includes(line), true, `${label} is missing the official address`);
  assert.equal(source.includes(EMAIL), true, `${label} is missing the official contact email`);
  assert.equal(source.includes(`mailto:${EMAIL}`), true, `${label} is missing the mailto link`);
}

async function read(origin, route) {
  const response = await fetch(origin + route);
  const body = Buffer.from(await response.arrayBuffer());
  return {response, body, text: body.toString('utf8')};
}

test('hub returns HTTP 200 and the shared document', async () => {
  await withServer(async ({origin}) => {
    const {response, text} = await read(origin, '/');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('content-type') || '', /text\/html/);
    assert.match(text, /Calypso Arcade/);
    assert.match(text, /id="hubStartup"/);
    assert.match(text, /id="gameCanvas"/);
    assert.equal((text.match(/class="game-tile"|\/spiele\//g) || []).length > 0, true);
    assertNoLeaks(text, 'hub HTML');
    assert.equal(text.includes('adsbygoogle'), false);
  });
});

test('legal routes return HTTP 200 with the official address, email, and no ad or draft leaks', async () => {
  await withServer(async ({origin}) => {
    for (const route of LEGAL_ROUTES) {
      const {response, text} = await read(origin, route);
      assert.equal(response.status, 200, route);
      assert.match(response.headers.get('content-type') || '', /text\/html/, route);
      assert.match(text, /Calypso Arcade/, route);
      const script = text.match(/src="(\/web-assets\/js\/legal\.[a-f0-9]{64}\.js)"/);
      assert.ok(script, `${route} does not load the legal copy`);
      const legal = await read(origin, script[1]);
      assert.equal(legal.response.status, 200, script[1]);
      const delivered = text + '\n' + legal.text;
      assertOfficialCopy(delivered, route);
      assertNoLeaks(delivered, route);
      assert.equal(delivered.includes('adsbygoogle'), false, route);
      assert.equal(delivered.includes('pagead2.googlesyndication.com'), false, route);
    }
  });
});

test('hub and legal responses send the page security headers', async () => {
  await withServer(async ({origin}) => {
    for (const route of ['/', ...LEGAL_ROUTES]) {
      const {response} = await read(origin, route);
      assert.equal(response.status, 200, route);
      for (const [name, value] of Object.entries(PAGE_HEADERS)) {
        assert.equal(response.headers.get(name), value, `${route} ${name}`);
      }
      const policy = response.headers.get('content-security-policy') || '';
      assert.match(policy, /base-uri 'self'/);
      assert.match(policy, /object-src 'none'/);
      assert.match(policy, /frame-ancestors 'self'/);
      assert.match(policy, /form-action 'self'/);
      assert.match(response.headers.get('permissions-policy') || '', /camera=\(\)/);
      assert.match(response.headers.get('permissions-policy') || '', /microphone=\(\)/);
      assert.match(response.headers.get('permissions-policy') || '', /geolocation=\(\)/);
    }
  });
});

test('health, online config, public rooms, and the play socket respond', async () => {
  await withServer(async ({origin, port}) => {
    const health = await read(origin, '/health');
    assert.equal(health.response.status, 200);
    assert.equal(health.response.headers.get('x-content-type-options'), 'nosniff');
    assert.deepEqual(JSON.parse(health.text), {ok: true, protocol: 1});

    const config = await read(origin, '/online-config.json');
    assert.equal(config.response.status, 200);
    const online = JSON.parse(config.text);
    assert.match(online.serverUrl, /^ws:\/\/127\.0\.0\.1:\d+\/play$/);
    assert.equal(online.siteUrl, 'https://calypso-games.onrender.com/');

    const social = await read(origin, '/social/config');
    assert.equal(social.response.status, 200);
    const socialBody = JSON.parse(social.text);
    assert.equal(typeof socialBody.enabled, 'boolean');

    const rooms = await read(origin, '/rooms/public?game=rally&capacity=2');
    assert.equal(rooms.response.status, 200);
    assert.ok(Array.isArray(JSON.parse(rooms.text).rooms));

    const missing = await read(origin, '/not-a-published-route');
    assert.equal(missing.response.status, 404);

    const withdrawn = await read(origin, '/music/hub.mp3');
    assert.equal(withdrawn.response.status, 410);
    assert.equal(JSON.parse(withdrawn.text).error, 'music_license_required');

    const escaped = await new Promise((resolve, reject) => {
      const request = http.request({hostname: '127.0.0.1', port, path: '/spiele/schrottflitzer/../package.json', method: 'GET'}, response => {
        response.resume();
        response.on('end', () => resolve(response.statusCode));
      });
      request.on('error', reject);
      request.end();
    });
    assert.equal(escaped, 404);

    await new Promise((resolve, reject) => {
      const socket = new WebSocket(online.serverUrl, {headers: {Origin: origin}});
      const timer = setTimeout(() => {
        socket.terminate();
        reject(new Error('play socket did not say hello'));
      }, 4000);
      socket.once('error', error => {
        clearTimeout(timer);
        reject(error);
      });
      socket.once('message', data => {
        clearTimeout(timer);
        const message = JSON.parse(data.toString());
        assert.equal(message.type, 'hello');
        assert.equal(message.v, 1);
        socket.close();
        resolve();
      });
    });
  });
});

test('hashed static assets and published game files match their bytes', async () => {
  await withServer(async ({origin}) => {
    const images = JSON.parse(fs.readFileSync(path.join(root, 'web-assets', 'manifest.json'), 'utf8'));
    const scripts = JSON.parse(fs.readFileSync(path.join(root, 'web-assets', 'scripts-manifest.json'), 'utf8'));
    const files = [
      ...Object.entries(images).map(([name, hash]) => [`/web-assets/${name}`, hash]),
      ...Object.entries(scripts).map(([name, hash]) => [`/web-assets/${name}`, hash])
    ];
    assert.equal(files.length > 14, true);
    for (const [route, hash] of files) {
      const {response, body} = await read(origin, route);
      assert.equal(response.status, 200, route);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff', route);
      assert.match(response.headers.get('cache-control') || '', /immutable/, route);
      assert.equal(crypto.createHash('sha256').update(body).digest('hex'), hash, route);
    }
    for (const route of ['/arcade-logo.svg', '/arcade-logo.png', '/spiele/schrottflitzer/schrottflitzer.js', '/spiele/schrottflitzer/schrottflitzer.css']) {
      const {response, body} = await read(origin, route);
      assert.equal(response.status, 200, route);
      assert.equal(body.length > 0, true, route);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff', route);
    }
    const royal = JSON.parse(fs.readFileSync(path.join(root, 'royal-cards', 'runtime-manifest.json'), 'utf8'));
    const sample = Object.entries(royal).find(([name]) => name.endsWith('.svg'));
    assert.ok(sample, 'royal card sample');
    const card = await read(origin, '/royal-cards/' + sample[0]);
    assert.equal(card.response.status, 200, sample[0]);
    assert.equal(crypto.createHash('sha256').update(card.body).digest('hex'), sample[1], sample[0]);
  });
});

test('browser hub, legal pages, and all 14 games stay free of script and network errors', {timeout: 180000}, async t => {
  const browser = await openBrowser();
  if (!browser) {
    if (process.env.CI) throw new Error('Chromium is required in CI');
    t.skip('Chromium or Playwright is not installed; HTTP checks still ran');
    return;
  }
  t.diagnostic(`browser: ${browser.label}`);
  try {
    await withServer(async ({origin}) => {
      await browser.goto(origin + '/');
      const hub = await waitFor(browser, `({
        ready: document.documentElement.getAttribute('data-hub-startup') == null && document.querySelectorAll('.game-tile').length === 14 && window.HubQA && window.HubQA.state === 'HUB',
        title: document.title,
        tiles: document.querySelectorAll('.game-tile').length,
        state: window.HubQA && window.HubQA.state,
        startup: document.documentElement.getAttribute('data-hub-startup'),
        ads: document.querySelectorAll('script[src*="adsbygoogle"], script[src*="googlesyndication"]').length
      })`, 20000);
      assert.equal(hub.tiles, 14);
      assert.equal(hub.state, 'HUB');
      assert.equal(hub.ads, 0);
      assert.match(hub.title, /Calypso Arcade/);
      const hubProblems = browser.problems.summary();
      assert.deepEqual(hubProblems.consoleErrors, [], 'hub console errors');
      assert.deepEqual(hubProblems.pageErrors, [], 'hub page errors');
      assert.deepEqual(hubProblems.failedRequests, [], 'hub failed requests');

      for (const route of LEGAL_ROUTES) {
        const visibleNotice = route === '/impressum' || route === '/legal';
        await browser.goto(origin + route);
        const page = await waitFor(browser, `({
          ready: window.HubQA && window.HubQA.state === 'LEGAL' && window.HubLegal && (${visibleNotice ? "document.body.innerText.includes('Hua Hin') && document.body.innerText.includes('inthesummer2010@gmail.com')" : "/Privacy|Datenschutz|Confidentialit|Privacidad/.test(document.body.innerText)"}),
          state: window.HubQA && window.HubQA.state,
          text: document.body ? document.body.innerText : '',
          legal: JSON.stringify(window.HubLegal || {}),
          ads: document.querySelectorAll('script[src*="adsbygoogle"], script[src*="googlesyndication"]').length
        })`, 20000);
        assert.equal(page.state, 'LEGAL', route);
        assert.equal(page.ads, 0, route);
        const delivered = page.text + '\n' + page.legal;
        assertOfficialCopy(delivered, route);
        assertNoLeaks(delivered, route);
        if (visibleNotice) {
          for (const line of ADDRESS) assert.equal(page.text.includes(line), true, `${route} visible text is missing ${line}`);
          assert.equal(page.text.includes(EMAIL), true, `${route} visible email`);
        }
        const problems = browser.problems.summary();
        assert.deepEqual(problems.consoleErrors, [], `${route} console errors`);
        assert.deepEqual(problems.pageErrors, [], `${route} page errors`);
        assert.deepEqual(problems.failedRequests, [], `${route} failed requests`);
      }

      for (const game of GAMES) {
        await browser.goto(`${origin}/spiele/${game.id}`);
        const launched = await waitFor(browser, `({
          ready: window.HubQA && window.HubQA.state === ${JSON.stringify(game.state)} && document.title.includes(${JSON.stringify(game.title)}),
          title: document.title,
          state: window.HubQA && window.HubQA.state,
          path: location.pathname
        })`, 25000);
        assert.equal(launched.state, game.state, game.id);
        assert.equal(launched.path, `/spiele/${game.id}`, game.id);
        assert.match(launched.title, new RegExp(game.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
        const problems = browser.problems.summary();
        assert.deepEqual(problems.consoleErrors, [], `${game.id} console errors`);
        assert.deepEqual(problems.pageErrors, [], `${game.id} page errors`);
        assert.deepEqual(problems.failedRequests, [], `${game.id} failed requests`);
      }
    });
  } finally {
    await browser.close();
  }
});
