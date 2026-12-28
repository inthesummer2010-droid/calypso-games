'use strict';

// Calypso Arcade game catalog validator, asset budget checker, and hygiene scan.
// Node.js built-ins only. Run from the repository root:
//   node tests/game-catalog-validator.cjs
// Exit 0 when every live game, legal route, referenced public file, and
// served-asset budget check passes. Warnings are printed and do not fail the run.

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ROOT = path.resolve(__dirname, '..');
const WEB = path.join(ROOT, 'web-assets');
const SERVER_FILE = path.join(ROOT, 'server.cjs');
const NON_3D_LIMIT = 2 * 1024 * 1024;
const GEOMETRY_LIMIT = 8 * 1024 * 1024;
const GEOMETRY_EXT = new Set(['.bin', '.glb', '.gltf', '.obj', '.fbx']);
const TEXT_EXT = new Set(['.js', '.mjs', '.cjs', '.html', '.css', '.svg', '.json', '.md', '.txt', '.webmanifest']);
const FILE_EXT = /\.(?:js|mjs|css|html|svg|png|webp|jpe?g|gif|json|bin|ogg|mp3|wav|webm|mp4|txt|woff2?)$/i;
const LEGAL_ROUTES = ['/impressum', '/datenschutz', '/legal', '/privacy'];
const PUBLIC_ROOTS = [
  path.join(ROOT, 'web-assets'),
  path.join(ROOT, 'royal-cards'),
  path.join(ROOT, 'spiele', 'schrottflitzer'),
];

const errors = [];
const warnings = [];

function fail(message) { errors.push(message); }
function warn(message) { warnings.push(message); }

function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else if (entry.isFile()) acc.push(full);
  }
  return acc;
}

function rel(file) {
  return path.relative(ROOT, file).split(path.sep).join('/');
}

function fileSize(file) {
  try {
    const stat = fs.statSync(file);
    return stat.isFile() ? stat.size : -1;
  } catch {
    return -1;
  }
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KiB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MiB`;
}

function table(headers, rows) {
  const widths = headers.map((header, index) => Math.max(
    header.length,
    ...rows.map(row => String(row[index]).length),
  ));
  const paint = cols => `| ${cols.map((col, index) => String(col).padEnd(widths[index])).join(' | ')} |`;
  const rule = `| ${widths.map(width => '-'.repeat(width)).join(' | ')} |`;
  return [paint(headers), rule, ...rows.map(paint)].join('\n');
}

function parseServerRoutes(source) {
  const games = source.match(/\/spiele\\\/\(\?:([a-z0-9|]+)\)/);
  const online = source.match(/\/online\(\?:\\\/\(\?:([a-z0-9|-]+)\)\)\?/);
  const legal = source.match(/\/\(\?:(impressum\|datenschutz\|legal\|privacy)\)/);
  return {
    games: games ? games[1].split('|') : [],
    online: online ? online[1].split('|') : [],
    legalWired: Boolean(legal),
    servesWebIndex: source.includes("path.join(__dirname,'web-assets','index.html')")
      || source.includes('path.join(__dirname, \'web-assets\', \'index.html\')'),
  };
}

function parseHubTitles(files) {
  for (const file of files) {
    if (path.extname(file) !== '.js') continue;
    const source = readText(file);
    const match = source.match(/const titles=\{([^{}]+)\}/);
    if (!match || !match[1].includes('schrottflitzer') || !match[1].includes('royal')) continue;
    const titles = {};
    for (const pair of match[1].matchAll(/([a-z0-9]+):'([^']*)'/g)) titles[pair[1]] = pair[2];
    const online = source.match(/const onlineModes=Object\.freeze\(\[([^\]]+)\]\)/);
    const onlineModes = online
      ? [...online[1].matchAll(/'([a-z0-9-]+)'/g)].map(item => item[1])
      : [];
    return { file, titles, onlineModes };
  }
  return null;
}

function parseCovers(html) {
  const marker = html.indexOf('HubGameCovers=covers');
  if (marker < 0) return null;
  const start = html.indexOf('{', marker);
  const end = html.indexOf('});', start);
  if (start < 0 || end < 0) return null;
  try {
    return JSON.parse(html.slice(start, end + 1));
  } catch {
    return null;
  }
}

function isLegalSurface(file) {
  const name = rel(file);
  return name === 'web-assets/index.html' || /^web-assets\/js\/legal\.[a-f0-9]{64}\.js$/.test(name);
}

function isAttribution(file) {
  const base = path.basename(file);
  const parts = rel(file).split('/');
  return parts.includes('licenses')
    || /^(?:CREDITS|LICENSE|COPYING)(?:\.|$)/i.test(base);
}

function scanPii(files) {
  const patterns = [
    ['private-key', /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/],
    ['aws-access-key', /AKIA[0-9A-Z]{16}/],
    ['github-token', /ghp_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{20,}/],
    ['slack-token', /xox[baprs]-[A-Za-z0-9-]{10,}/],
    ['google-api-key', /AIza[0-9A-Za-z\-_]{35}/],
    ['stripe-secret', /sk_live_[0-9a-zA-Z]{16,}/],
    ['credential-url', /(?:postgres|mysql|mongodb(?:\+srv)?):\/\/[^:\s'"]+:[^@\s'"]+@/i],
  ];
  const email = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
  let publishedContacts = 0;
  for (const file of files) {
    if (!TEXT_EXT.has(path.extname(file).toLowerCase()) || isAttribution(file)) continue;
    const source = readText(file);
    for (const [name, pattern] of patterns) {
      const hits = source.match(pattern);
      if (hits) fail(`${name} pattern in ${rel(file)} (${hits.length} hit${hits.length === 1 ? '' : 's'}; value withheld)`);
    }
    const emails = source.match(email);
    if (!emails) continue;
    if (isLegalSurface(file)) publishedContacts += emails.length;
    else fail(`unexpected email-address pattern in ${rel(file)} (${emails.length} hit${emails.length === 1 ? '' : 's'}; value withheld)`);
  }
  return publishedContacts;
}

function referencedAssetPaths(source) {
  const found = new Set();
  const pattern = /\/(?:web-assets\/[A-Za-z0-9_./-]+|royal-cards\/[A-Za-z0-9_./-]+|spiele\/schrottflitzer\/[A-Za-z0-9_./-]+|arcade-logo\.(?:png|svg))/g;
  for (const match of source.matchAll(pattern)) {
    const asset = match[0].replace(/[),.;]+$/, '');
    if (FILE_EXT.test(asset)) found.add(asset);
  }
  return [...found];
}

function resolvePublicUrl(url, fromFile) {
  const clean = url.trim().replace(/[?#].*$/, '');
  if (!clean || /^(?:data:|blob:|javascript:|mailto:|about:|#)/i.test(clean) || /^https?:\/\//i.test(clean)) return null;
  if (clean.includes('${') || clean.includes('{{')) return null;
  let decoded = clean;
  try { decoded = decodeURIComponent(clean); } catch { return { error: 'undecodable URL' }; }
  if (decoded.includes('\\') || decoded.split('/').includes('..')) return { error: 'path escapes its tree' };
  const target = decoded.startsWith('/')
    ? path.join(ROOT, decoded.slice(1))
    : path.resolve(path.dirname(fromFile), decoded);
  const rootResolved = path.resolve(ROOT);
  if (target !== rootResolved && !target.startsWith(rootResolved + path.sep)) return { error: 'path escapes the repository' };
  return { target, display: decoded };
}

function checkResolved(fromFile, url, resolved) {
  if (!resolved) return;
  const where = `${rel(fromFile)} -> ${url}`;
  if (resolved.error) {
    fail(`broken link (${resolved.error}): ${where}`);
    return;
  }
  const size = fileSize(resolved.target);
  if (size < 0) fail(`broken link (missing file): ${where}`);
  else if (size === 0) fail(`broken link (empty file): ${where}`);
}

function scanLinks(files) {
  let checked = 0;
  const seen = new Set();
  function once(file, url, resolved) {
    const key = `${file}\0${url}`;
    if (seen.has(key)) return;
    seen.add(key);
    checked += 1;
    checkResolved(file, url, resolved);
  }
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!TEXT_EXT.has(ext) || isAttribution(file)) continue;
    const source = readText(file);
    if (ext === '.html') {
      for (const match of source.matchAll(/<script\b[^>]*\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) {
        const url = match[1] || match[2];
        once(file, url, resolvePublicUrl(url, file));
      }
      const withoutScripts = source.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
      for (const match of withoutScripts.matchAll(/\b(?:src|href|poster)\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) {
        const url = match[1] || match[2];
        if (!FILE_EXT.test(url.split(/[?#]/)[0])) continue;
        once(file, url, resolvePublicUrl(url, file));
      }
      for (const match of withoutScripts.matchAll(/url\(\s*(?:"([^"]+)"|'([^']+)'|([^'")\s]+))\s*\)/gi)) {
        const url = match[1] || match[2] || match[3];
        if (!FILE_EXT.test(url.split(/[?#]/)[0])) continue;
        once(file, url, resolvePublicUrl(url, file));
      }
    } else if (ext === '.css') {
      for (const match of source.matchAll(/url\(\s*(?:"([^"]+)"|'([^']+)'|([^'")\s]+))\s*\)/gi)) {
        const url = match[1] || match[2] || match[3];
        if (!FILE_EXT.test((url || '').split(/[?#]/)[0])) continue;
        once(file, url, resolvePublicUrl(url, file));
      }
    }
    for (const asset of referencedAssetPaths(source)) once(file, asset, resolvePublicUrl(asset, file));
  }
  return checked;
}

function budgetFor(file) {
  return GEOMETRY_EXT.has(path.extname(file).toLowerCase()) ? GEOMETRY_LIMIT : NON_3D_LIMIT;
}

function checkBudgets(files) {
  const rows = [];
  for (const file of files) {
    const size = fileSize(file);
    if (size < 0) continue;
    if (size === 0) fail(`empty public file: ${rel(file)}`);
    const limit = budgetFor(file);
    const over = size > limit;
    if (over) fail(`asset budget exceeded: ${rel(file)} is ${formatBytes(size)} (limit ${formatBytes(limit)})`);
    rows.push({ file: rel(file), size, limit, over });
  }
  rows.sort((a, b) => b.size - a.size);
  return rows;
}

function checkHashedNames(files) {
  for (const file of files) {
    const match = path.basename(file).match(/\.([a-f0-9]{64})\.[a-z0-9]+$/);
    if (!match) continue;
    const actual = sha256(file);
    if (actual !== match[1]) fail(`content hash mismatch: ${rel(file)}`);
  }
}

function sameSet(left, right) {
  const a = [...left].sort();
  const b = [...right].sort();
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

function main() {
  if (!fs.existsSync(SERVER_FILE) || fileSize(SERVER_FILE) <= 0) fail('server.cjs is missing or empty');
  if (!fs.existsSync(path.join(WEB, 'index.html')) || fileSize(path.join(WEB, 'index.html')) <= 0) {
    fail('web-assets/index.html is missing or empty');
  }
  const serverSource = fs.existsSync(SERVER_FILE) ? readText(SERVER_FILE) : '';
  const routes = parseServerRoutes(serverSource);
  if (!routes.games.length) fail('could not find the live game allowlist in server.cjs');
  if (!routes.legalWired) fail('legal routes are not wired to the shared route matcher in server.cjs');
  if (!routes.servesWebIndex) fail('legal and game routes do not serve web-assets/index.html');
  for (const route of LEGAL_ROUTES) {
    const name = route.slice(1);
    if (!serverSource.includes(name)) fail(`legal route ${route} is not named in server.cjs`);
  }

  const htmlPath = path.join(WEB, 'index.html');
  const html = fs.existsSync(htmlPath) ? readText(htmlPath) : '';
  const webFiles = walk(WEB);
  const hub = parseHubTitles(webFiles);
  if (!hub) fail('could not find the hub game title table in web-assets');
  const hubIds = hub ? Object.keys(hub.titles) : [];
  if (hub && !sameSet(hubIds, routes.games)) {
    fail(`hub titles and server game routes differ (hub: ${hubIds.join(', ')}; server: ${routes.games.join(', ')})`);
  }
  if (hub && !sameSet(hub.onlineModes, routes.online)) {
    fail(`hub online modes and server online routes differ (hub: ${hub.onlineModes.join(', ')}; server: ${routes.online.join(', ')})`);
  }

  const covers = parseCovers(html);
  if (!covers) fail('could not read HubGameCovers from web-assets/index.html');
  const gameRows = [];
  for (const id of routes.games) {
    const title = hub?.titles[id] || id;
    const coverUrl = covers?.[id] || '';
    let coverLabel = 'none';
    if (coverUrl) {
      const resolved = resolvePublicUrl(coverUrl, htmlPath);
      const size = resolved?.target ? fileSize(resolved.target) : -1;
      if (!resolved?.target || size <= 0) fail(`${id} cover is missing or empty: ${coverUrl}`);
      else {
        coverLabel = `${formatBytes(size)}`;
        const hashed = path.basename(coverUrl).match(/\.([a-f0-9]{64})\./);
        if (hashed && sha256(resolved.target) !== hashed[1]) fail(`${id} cover hash does not match its filename`);
      }
    }
    const payload = [];
    if (id === 'schrottflitzer') {
      for (const name of ['schrottflitzer.js', 'schrottflitzer.css', 'preview.webm', 'preview.mp4']) {
        const file = path.join(ROOT, 'spiele', 'schrottflitzer', name);
        if (fileSize(file) <= 0) fail(`schrottflitzer payload missing or empty: spiele/schrottflitzer/${name}`);
        else payload.push(name);
      }
    } else if (id === 'royal') {
      const file = path.join(ROOT, 'royal-cards', 'index.html');
      if (fileSize(file) <= 0) fail('royal-cards/index.html is missing or empty');
      else payload.push('royal-cards/index.html');
    } else if (id === 'newyork') {
      payload.push('ny geometry');
    } else if (coverUrl) payload.push('cover');
    else payload.push('hub scripts');
    const registered = Boolean(hub?.titles[id]) && routes.games.includes(id);
    gameRows.push([
      id,
      title,
      `/spiele/${id}/`,
      coverLabel,
      payload.join(', ') || 'hub bundle',
      registered && !errors.some(item => item.startsWith(`${id} `)) ? 'ok' : 'check',
    ]);
  }

  const imageManifestPath = path.join(WEB, 'manifest.json');
  const scriptManifestPath = path.join(WEB, 'scripts-manifest.json');
  let imageManifest = {};
  let scriptManifest = {};
  try { imageManifest = JSON.parse(readText(imageManifestPath)); }
  catch { fail('web-assets/manifest.json is missing or invalid'); }
  try { scriptManifest = JSON.parse(readText(scriptManifestPath)); }
  catch { fail('web-assets/scripts-manifest.json is missing or invalid'); }
  for (const [name, hash] of Object.entries(imageManifest)) {
    const file = path.join(WEB, name);
    if (fileSize(file) <= 0) fail(`image manifest entry missing or empty: web-assets/${name}`);
    else if (sha256(file) !== hash) fail(`image manifest hash mismatch: web-assets/${name}`);
  }
  for (const [name, hash] of Object.entries(scriptManifest)) {
    const file = path.join(WEB, name);
    if (fileSize(file) <= 0) fail(`script manifest entry missing or empty: web-assets/${name}`);
    else if (sha256(file) !== hash) fail(`script manifest hash mismatch: web-assets/${name}`);
    if (!html.includes(`/web-assets/${name}`) && !webFiles.some(item => item !== file && TEXT_EXT.has(path.extname(item)) && readText(item).includes(`/web-assets/${name}`))) {
      warn(`manifest entry is not referenced by the hub: web-assets/${name}`);
    }
  }
  for (const match of html.matchAll(/\/web-assets\/(js\/[a-z0-9-]+\.[a-f0-9]{64}\.js)/g)) {
    if (!Object.hasOwn(scriptManifest, match[1])) fail(`hub script is missing from scripts-manifest.json: ${match[1]}`);
  }

  const publicFiles = PUBLIC_ROOTS.flatMap(dir => walk(dir));
  for (const logo of ['arcade-logo.png', 'arcade-logo.svg']) {
    const file = path.join(ROOT, logo);
    if (fileSize(file) > 0) publicFiles.push(file);
    else fail(`${logo} is missing or empty`);
  }
  checkHashedNames(publicFiles.filter(file => file.startsWith(WEB + path.sep)));
  const budgetRows = checkBudgets(publicFiles);
  const linkCount = scanLinks(publicFiles);
  const publishedContacts = scanPii(publicFiles);

  if (html.includes('/spiele/schrottflitzer/preview.')) {
    for (const name of ['preview.webm', 'preview.mp4']) {
      if (fileSize(path.join(ROOT, 'spiele', 'schrottflitzer', name)) <= 0) {
        fail(`preview referenced by the hub is missing: spiele/schrottflitzer/${name}`);
      }
    }
  }

  const offline = path.join(ROOT, 'index.html');
  const offlineSize = fileSize(offline);
  if (offlineSize > NON_3D_LIMIT) {
    warn(`offline bundle index.html is ${formatBytes(offlineSize)}, above the ${formatBytes(NON_3D_LIMIT)} non-3D budget. The live server serves web-assets/index.html instead, so this is not a served-asset failure.`);
  }
  const musicDir = path.join(ROOT, 'music');
  const musicFiles = walk(musicDir).filter(file => path.extname(file).toLowerCase() === '.mp3');
  if (musicFiles.length && serverSource.includes("url.pathname.startsWith('/music/')")) {
    const musicBytes = musicFiles.reduce((sum, file) => sum + fileSize(file), 0);
    const oversized = musicFiles.filter(file => fileSize(file) > NON_3D_LIMIT).length;
    warn(`music/ is not a live asset: server.cjs answers /music/ with HTTP 410. ${musicFiles.length} files, ${formatBytes(musicBytes)} total, ${oversized} above ${formatBytes(NON_3D_LIMIT)}. Excluded from the served budget.`);
  }

  const largest = budgetRows.slice(0, 8).map(row => [
    row.file,
    formatBytes(row.size),
    formatBytes(row.limit),
    row.over ? 'over' : 'ok',
  ]);
  const passed = errors.length === 0;
  const lines = [
    'Calypso Arcade game catalog validator',
    `Result: ${passed ? 'PASS' : 'FAIL'}`,
    `Live games: ${routes.games.length}`,
    `Legal routes wired: ${LEGAL_ROUTES.join(', ')}`,
    `Public files checked: ${publicFiles.length}`,
    `Static references checked: ${linkCount}`,
    `Served files over budget: ${budgetRows.filter(row => row.over).length}`,
    `Unexpected PII findings: ${errors.filter(item => /pattern in /.test(item)).length}`,
    `Published legal-contact mentions left in place: ${publishedContacts}`,
    `Warnings: ${warnings.length}`,
    '',
    'Live games',
    table(['Id', 'Title', 'Route', 'Cover', 'Payload', 'Status'], gameRows),
    '',
    'Legal routes',
    table(['Route', 'Allowlist', 'Document'], LEGAL_ROUTES.map(route => [
      route,
      routes.legalWired ? 'wired' : 'missing',
      `web-assets/index.html (${formatBytes(fileSize(htmlPath))})`,
    ])),
    '',
    'Largest served public files',
    table(['File', 'Size', 'Limit', 'Status'], largest),
  ];
  if (warnings.length) {
    lines.push('', 'Warnings');
    for (const item of warnings) lines.push(`- ${item}`);
  }
  if (errors.length) {
    lines.push('', 'Failures');
    for (const item of errors) lines.push(`- ${item}`);
  } else {
    lines.push('', 'No missing game files, unwired legal routes, broken public links, leaked secrets, or served files over the asset budget.');
  }
  console.log(lines.join('\n'));
  process.exitCode = passed ? 0 : 1;
}

main();
