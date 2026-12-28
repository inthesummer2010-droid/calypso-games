'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createServer } = require('../server.cjs');
const {
  ROOT,
  discoverCatalog,
  generate,
  collectPrivateTokens,
} = require('../scripts/generate-seo-assets.cjs');

const HUB_FILES = ['web-assets/index.html', 'index.html']
  .map((rel) => path.join(ROOT, rel))
  .filter((file) => fs.existsSync(file));

function runGenerator(args) {
  return spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'generate-seo-assets.cjs'), ...args], {
    cwd: ROOT,
    encoding: 'utf8',
  });
}

function collectInternalRefs(html) {
  const refs = new Set();
  for (const match of html.matchAll(/\b(?:src|href)=["'](\/[^"']+)["']/g)) refs.add(match[1]);
  for (const match of html.matchAll(/["'](\/(?:web-assets|spiele|royal-cards)\/[^"']+|\/arcade-logo\.(?:png|svg))["']/g)) {
    refs.add(match[1]);
  }
  return [...refs].map((ref) => ref.split('#')[0].split('?')[0]).filter(Boolean);
}

function diskPathFor(urlPath) {
  const clean = decodeURIComponent(urlPath).replace(/^\/+/, '');
  return path.join(ROOT, clean);
}

function looksLikeAsset(urlPath) {
  return /\.[a-z0-9]+$/i.test(urlPath);
}

test('generate-seo-assets --check succeeds and emits valid XML plus JSON-LD for every catalog game', () => {
  const ran = runGenerator(['--check']);
  assert.equal(ran.status, 0, ran.stderr || ran.stdout);
  assert.match(ran.stdout, /SEO assets valid/);

  const catalog = discoverCatalog(ROOT);
  assert.ok(catalog.games.length >= 1, 'catalog must discover at least one game');

  const result = generate(ROOT);
  const locs = [...result.sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((entry) => entry[1]);
  assert.ok(locs.includes(catalog.siteUrl));
  for (const route of catalog.legal) assert.ok(locs.includes(route.url), route.path);
  for (const game of catalog.games) assert.ok(locs.includes(game.url), game.id);

  const parsed = JSON.parse(result.jsonldText);
  assert.equal(parsed['@type'], 'CollectionPage');
  assert.equal(parsed.mainEntity['@type'], 'ItemList');
  const names = parsed.mainEntity.itemListElement.map((entry) => entry.item.name);
  const urls = parsed.mainEntity.itemListElement.map((entry) => entry.item.url);
  for (const game of catalog.games) {
    assert.ok(urls.includes(game.url), 'JSON-LD missing ' + game.id);
    assert.ok(names.includes(game.name), 'JSON-LD missing name for ' + game.id);
    assert.equal(parsed.mainEntity.itemListElement.find((entry) => entry.item.url === game.url).item['@type'], 'VideoGame');
  }
});

test('default generator run is a dry-run and leaves the working tree unchanged', () => {
  const before = spawnSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' });
  const ran = runGenerator([]);
  assert.equal(ran.status, 0, ran.stderr || ran.stdout);
  assert.match(ran.stdout, /SEO dry-run/);
  const after = spawnSync('git', ['status', '--porcelain'], { cwd: ROOT, encoding: 'utf8' });
  assert.equal(after.stdout, before.stdout);
});

test('hub game asset and page links exist on disk or resolve as hub routes', async () => {
  const refs = new Set();
  for (const file of HUB_FILES) {
    for (const ref of collectInternalRefs(fs.readFileSync(file, 'utf8'))) refs.add(ref);
  }
  assert.ok(refs.size > 0, 'hub should reference internal assets');

  const catalog = discoverCatalog(ROOT);
  for (const game of catalog.games) refs.add(game.path);
  refs.add('/royal-cards/');
  refs.add('/royal-cards/index.html');
  refs.add('/spiele/schrottflitzer/schrottflitzer.js');
  refs.add('/spiele/schrottflitzer/schrottflitzer.css');
  refs.add('/spiele/schrottflitzer/preview.webm');
  refs.add('/spiele/schrottflitzer/preview.mp4');

  const missingAssets = [];
  for (const ref of refs) {
    if (!looksLikeAsset(ref)) continue;
    const file = diskPathFor(ref);
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) missingAssets.push(ref);
  }
  assert.deepEqual(missingAssets, []);

  const app = createServer();
  const addr = await app.listen(0, '127.0.0.1');
  try {
    const origin = 'http://127.0.0.1:' + addr.port;
    for (const game of catalog.games) {
      const res = await fetch(origin + game.path);
      assert.equal(res.status, 200, game.path);
      assert.match(res.headers.get('content-type') || '', /text\/html/);
    }
    const sampleAssets = [...refs].filter(looksLikeAsset).slice(0, 12);
    for (const asset of sampleAssets) {
      const res = await fetch(origin + asset);
      assert.equal(res.status, 200, asset);
    }
    for (const asset of ['/arcade-logo.png', '/royal-cards/index.html', '/spiele/schrottflitzer/schrottflitzer.js']) {
      const res = await fetch(origin + asset);
      assert.equal(res.status, 200, asset);
    }
  } finally {
    await app.close();
  }
});

test('legal pages are reachable on an ephemeral local server', async () => {
  const catalog = discoverCatalog(ROOT);
  const routes = new Set(['/impressum', '/datenschutz', ...catalog.legal.map((entry) => entry.path)]);
  const app = createServer();
  const addr = await app.listen(0, '127.0.0.1');
  try {
    const origin = 'http://127.0.0.1:' + addr.port;
    for (const route of routes) {
      const res = await fetch(origin + route);
      assert.equal(res.status, 200, route);
      assert.match(res.headers.get('content-type') || '', /text\/html/);
      const body = await res.text();
      assert.match(body, /Calypso Arcade/);
    }
  } finally {
    await app.close();
  }
});

test('generated SEO metadata stays anonymous and English', () => {
  const result = generate(ROOT);
  const blob = result.sitemap + '\n' + result.jsonldText;
  const tokens = collectPrivateTokens(ROOT);
  assert.ok(tokens.length > 0, 'legal pages should expose private tokens for the anonymity check');
  for (const token of tokens) {
    assert.equal(blob.includes(token), false, 'SEO metadata leaked a private token');
  }
  assert.equal(/mailto:/i.test(blob), false);
  assert.equal(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(blob), false);
  assert.equal(result.jsonld.inLanguage, 'en');
  assert.equal(/[äöüÄÖÜß]/.test(result.jsonldText), false);
});
