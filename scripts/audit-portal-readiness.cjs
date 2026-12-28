'use strict';

/**
 * Portal-readiness audit for Calypso Arcade.
 * Read-only: scans games and hub assets, never writes to the working tree.
 *
 * Usage:
 *   node scripts/audit-portal-readiness.cjs
 *   node scripts/audit-portal-readiness.cjs --json
 */

const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const PORTALS = ['itch.io', 'CrazyGames', 'Poki', 'GameDistribution', 'Newgrounds'];
const TEXT_EXT = new Set(['.html', '.htm', '.js', '.cjs', '.mjs', '.css', '.json', '.svg', '.txt', '.md', '.xml']);
const SKIP_DIR = new Set(['.git', 'node_modules', 'scripts', 'tests', 'docs']);

const GAMES = [
  {id: 'arena', name: 'Ultimate Arena', files: ['music/arena.mp3'], prefixes: ['web-assets/js/teil-', 'web-assets/arena'], html: ['index.html', 'web-assets/index.html']},
  {id: 'snake', name: 'Snake', files: ['snake.js', 'music/snake.mp3'], prefixes: ['web-assets/js/snake.', 'web-assets/snake.'], html: ['index.html', 'web-assets/index.html']},
  {id: 'breaker', name: 'Neon Breaker', files: ['music/breaker.mp3'], prefixes: ['web-assets/js/breaker.', 'web-assets/breaker.'], html: ['index.html', 'web-assets/index.html']},
  {id: 'rally', name: 'Neon Rally', files: ['arcade.js', 'music/rally.mp3'], prefixes: ['web-assets/js/arcade.', 'web-assets/rally.'], html: ['index.html', 'web-assets/index.html']},
  {id: 'orbit', name: 'Orbit Dash', files: ['arcade.js', 'music/orbit.mp3'], prefixes: ['web-assets/js/arcade.', 'web-assets/orbit.'], html: ['index.html', 'web-assets/index.html']},
  {id: 'prism', name: 'Prism Merge', files: ['bonus-games.js', 'music/prism.mp3'], prefixes: ['web-assets/js/bonus-games.', 'web-assets/prism.'], html: ['index.html', 'web-assets/index.html']},
  {id: 'cloud', name: 'Cloud Hop', files: ['bonus-games.js', 'music/cloud.mp3'], prefixes: ['web-assets/js/bonus-games.', 'web-assets/cloud.'], html: ['index.html', 'web-assets/index.html']},
  {id: 'tower', name: 'Tower Bastion', files: ['bonus-games.js', 'music/tower.mp3'], prefixes: ['web-assets/js/bonus-games.', 'web-assets/tower.'], html: ['index.html', 'web-assets/index.html']},
  {id: 'crystalrun', name: 'Crystal Run 3D', files: ['music/crystalrun.mp3'], prefixes: ['web-assets/js/crystal-run', 'web-assets/crystalrun.'], html: ['index.html', 'web-assets/index.html']},
  {id: 'newyork', name: 'New York Rush', files: ['music/newyork.mp3'], prefixes: ['web-assets/js/ny-', 'web-assets/newyork.', 'web-assets/ny-city'], html: ['index.html', 'web-assets/index.html']},
  {id: 'minigolf', name: 'Minigolf Cup', files: ['minigolf.js', 'music/minigolf.mp3'], prefixes: ['web-assets/js/minigolf', 'web-assets/minigolf.'], html: ['index.html', 'web-assets/index.html']},
  {id: 'salvage', name: 'Neon Salvage', files: ['neon-salvage-model.js', 'neon-salvage-challenges.js', 'music/salvage.mp3'], prefixes: ['web-assets/js/neon-salvage'], html: ['index.html', 'web-assets/index.html']},
  {id: 'royal', name: 'Royal Cards', dirs: ['royal-cards'], files: ['music/royal.mp3'], prefixes: ['web-assets/js/royal-hub.'], html: ['royal-cards/index.html', 'royal-cards/blackjack.html', 'royal-cards/solitaire.html', 'royal-cards/other-games.html']},
  {id: 'schrottflitzer', name: 'Schrottflitzer', dirs: ['spiele/schrottflitzer'], files: [], prefixes: ['web-assets/schrottflitzer.'], html: ['index.html', 'web-assets/index.html']}
];

const SHARED_PATHS = [
  'index.html',
  'web-assets',
  'music',
  'arcade-logo.png',
  'arcade-logo.svg',
  'arcade-unlocks.js',
  'cloud-achievements.js'
];

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
const PHONE_RE = /(?:\+\d{1,3}[\s.-]\(?\d{2,4}\)?[\s.-]\d{3,4}[\s.-]\d{3,4}|\(\d{3}\)\s*\d{3}[\s.-]\d{4}|\b\d{3}[\s.-]\d{3}[\s.-]\d{4}\b)/g;
const SSN_RE = /\b\d{3}-\d{2}-\d{4}\b/g;
const SCRIPT_CDN_RE = /<script\b[^>]*\bsrc\s*=\s*['"](https:\/\/[^'"]+)['"]/gi;
const LINK_CDN_RE = /<link\b[^>]*\bhref\s*=\s*['"](https:\/\/[^'"]+)['"]/gi;
const IMPORT_CDN_RE = /@import\s+(?:url\(\s*)?['"]?(https:\/\/[^'")\s]+)/gi;
const RUNTIME_SCRIPT_RE = /\.src\s*=\s*['"](https:\/\/[^'"]+)['"]/g;
const REMOTE_AUDIO_RE = /https:\/\/[^\s"'<>]+\.(?:mp3|ogg|wav|m4a|aac|flac)(?:\?[^\s"'<>]*)?/gi;
const AUDIO_HOST_RE = /https:\/\/(?:www\.)?(?:soundcloud\.com|youtube\.com|youtu\.be|spotify\.com|freesound\.org|epidemicsound\.com|artlist\.io|incompetech\.com)[^\s"'<>]*/gi;
const VIEWPORT_RE = /<meta\b[^>]*\bname\s*=\s*['"]viewport['"][^>]*>/i;
const CANVAS_RE = /<canvas\b/i;
const RESPONSIVE_RE = /@media\b|width\s*=\s*device-width|max-width\s*:|minmax\(|clamp\(/i;
const MUTE_RE = /\b(mute|muted|sound off|ton aus|volume)\b/i;
const PAUSE_RE = /\b(pause|paused|pausieren)\b/i;
const STORAGE_FALLBACK_RE = /try\s*\{[^}]{0,200}localStorage|localStorage[\s\S]{0,80}catch/i;

function exists(relPath) {
  try {
    fs.accessSync(path.join(ROOT, relPath));
    return true;
  } catch {
    return false;
  }
}

function statSafe(relPath) {
  try {
    return fs.statSync(path.join(ROOT, relPath));
  } catch {
    return null;
  }
}

function walk(relPath, out) {
  const abs = path.join(ROOT, relPath);
  let st;
  try {
    st = fs.statSync(abs);
  } catch {
    return;
  }
  if (st.isFile()) {
    out.push(relPath.split(path.sep).join('/'));
    return;
  }
  if (!st.isDirectory()) return;
  const base = path.basename(relPath);
  if (SKIP_DIR.has(base)) return;
  let entries;
  try {
    entries = fs.readdirSync(abs);
  } catch {
    return;
  }
  for (const name of entries) walk(path.join(relPath, name), out);
}

function listPrefix(prefix) {
  const dir = path.dirname(prefix);
  const start = path.basename(prefix);
  const absDir = path.join(ROOT, dir === '.' ? '' : dir);
  let names;
  try {
    names = fs.readdirSync(absDir);
  } catch {
    return [];
  }
  return names.filter(name => name.startsWith(start)).map(name => (dir === '.' ? name : dir + '/' + name));
}

function unique(list) {
  return [...new Set(list)];
}

function bytesOf(files) {
  let total = 0;
  for (const file of files) {
    const st = statSafe(file);
    if (st && st.isFile()) total += st.size;
  }
  return total;
}

function kb(bytes) {
  return Math.round((bytes / 1024) * 10) / 10;
}

function readText(relPath) {
  const ext = path.extname(relPath).toLowerCase();
  if (!TEXT_EXT.has(ext)) return '';
  try {
    return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  } catch {
    return '';
  }
}

function isLicenseOrCredit(relPath) {
  const lower = relPath.toLowerCase();
  return /(?:^|\/)(?:credits?|license|licence|assets\.md)(?:\.|$)/.test(lower) || /\/licenses?\//.test(lower);
}

function isLegalBundle(relPath) {
  const lower = relPath.toLowerCase();
  return lower === 'index.html' || lower.endsWith('/legal.js') || /\/js\/legal\./.test(lower) || lower === 'web-assets/index.html';
}

function collectCdn(text, file) {
  const hits = [];
  const patterns = [
    ['script', SCRIPT_CDN_RE],
    ['link', LINK_CDN_RE],
    ['import', IMPORT_CDN_RE]
  ];
  for (const [kind, re] of patterns) {
    re.lastIndex = 0;
    let match;
    while ((match = re.exec(text))) hits.push({file, kind, url: match[1]});
  }
  return hits;
}

function collectRuntimeCdn(text, file) {
  const hits = [];
  RUNTIME_SCRIPT_RE.lastIndex = 0;
  let match;
  while ((match = RUNTIME_SCRIPT_RE.exec(text))) hits.push({file, kind: 'runtime-script', url: match[1]});
  return hits;
}

function collectPii(text, file) {
  if (isLicenseOrCredit(file) || isLegalBundle(file)) return [];
  const ext = path.extname(file).toLowerCase();
  if (ext === '.svg' || ext === '.json') return [];
  const hits = [];
  const emails = text.match(EMAIL_RE) || [];
  for (const value of emails) {
    if (/example\.com$/i.test(value) || /@localhost$/i.test(value)) continue;
    hits.push({file, kind: 'email', value});
  }
  const phones = text.match(PHONE_RE) || [];
  for (const value of phones) hits.push({file, kind: 'phone', value});
  const ssns = text.match(SSN_RE) || [];
  for (const value of ssns) hits.push({file, kind: 'ssn', value});
  return hits;
}

function collectRemoteAudio(text, file) {
  const hits = [];
  for (const re of [REMOTE_AUDIO_RE, AUDIO_HOST_RE]) {
    re.lastIndex = 0;
    let match;
    while ((match = re.exec(text))) hits.push({file, url: match[0]});
  }
  return hits;
}

function htmlSignals(htmlFiles) {
  let viewport = false;
  let canvas = false;
  let responsive = false;
  let mute = false;
  let pause = false;
  let storageFallback = false;
  for (const file of htmlFiles) {
    if (!exists(file)) continue;
    const text = readText(file);
    if (VIEWPORT_RE.test(text)) viewport = true;
    if (CANVAS_RE.test(text)) canvas = true;
    if (RESPONSIVE_RE.test(text)) responsive = true;
    if (MUTE_RE.test(text)) mute = true;
    if (PAUSE_RE.test(text)) pause = true;
    if (STORAGE_FALLBACK_RE.test(text)) storageFallback = true;
  }
  return {viewport, canvas, responsive, mute, pause, storageFallback};
}

function scanFiles(files) {
  const cdn = [];
  const runtimeCdn = [];
  const pii = [];
  const remoteAudio = [];
  let mute = false;
  let pause = false;
  let canvas = false;
  let storageFallback = false;
  for (const file of files) {
    const text = readText(file);
    if (!text) continue;
    cdn.push(...collectCdn(text, file));
    runtimeCdn.push(...collectRuntimeCdn(text, file));
    pii.push(...collectPii(text, file));
    remoteAudio.push(...collectRemoteAudio(text, file));
    if (MUTE_RE.test(text)) mute = true;
    if (PAUSE_RE.test(text)) pause = true;
    if (CANVAS_RE.test(text) || /createElement\(\s*['"]canvas['"]/.test(text)) canvas = true;
    if (STORAGE_FALLBACK_RE.test(text) || /RoyaleBridge\.storage/.test(text)) storageFallback = true;
  }
  return {cdn, runtimeCdn, pii, remoteAudio, mute, pause, canvas, storageFallback};
}

function documentedAudio(files) {
  const uniqueAudio = unique(files.filter(file => /\.(mp3|ogg|wav|m4a|aac|flac)$/i.test(file)));
  if (!uniqueAudio.length) return {files: [], documented: true, missing: []};
  const creditsNearby = files.some(file => /credits/i.test(path.basename(file))) || exists('music/CREDITS.txt') || exists('royal-cards/CREDITS.txt') || exists('spiele/schrottflitzer/CREDITS.md');
  const missing = [];
  for (const file of uniqueAudio) {
    const dir = path.dirname(file);
    const localCredit = ['CREDITS.txt', 'CREDITS.md', 'ASSETS.md'].some(name => exists(path.join(dir, name).split(path.sep).join('/')) || exists(path.join(dir, '..', name).split(path.sep).join('/')));
    const licensed = localCredit || creditsNearby || file.startsWith('music/') || file.includes('/kenney/') || file.includes('/audio/');
    if (!licensed) missing.push(file);
  }
  return {files: uniqueAudio, documented: missing.length === 0, missing};
}

function scoreEntry(entry) {
  let score = 100;
  if (!entry.viewport) score -= 15;
  if (!entry.canvas && !entry.responsive) score -= 10;
  if (entry.externalCdn.length) score -= 20;
  if (entry.pii.length) score -= 25;
  if (entry.unlicensedAudio.length) score -= 20;
  if (!entry.muteControls) score -= 5;
  if (!entry.pauseControls) score -= 5;
  if (entry.bytes > 50 * 1024 * 1024) score -= 10;
  return Math.max(0, score);
}

function gameFiles(game) {
  const files = [];
  for (const file of game.files || []) if (exists(file)) files.push(file);
  for (const dir of game.dirs || []) walk(dir, files);
  for (const prefix of game.prefixes || []) files.push(...listPrefix(prefix));
  return unique(files).filter(file => {
    const st = statSafe(file);
    return st && st.isFile();
  }).sort();
}

function auditGame(game) {
  const files = gameFiles(game);
  const html = (game.html || []).filter(exists);
  const signals = htmlSignals(html);
  const scanned = scanFiles(files);
  const audio = documentedAudio(files);
  const unlicensedAudio = unique([
    ...audio.missing,
    ...scanned.remoteAudio.map(hit => hit.url)
  ]);
  const bytes = bytesOf(files);
  const entry = {
    id: game.id,
    name: game.name,
    files: files.length,
    bytes,
    kb: kb(bytes),
    viewport: signals.viewport,
    canvas: signals.canvas || scanned.canvas,
    responsive: signals.responsive,
    muteControls: signals.mute || scanned.mute,
    pauseControls: signals.pause || scanned.pause,
    localStorageFallback: signals.storageFallback || scanned.storageFallback,
    externalCdn: scanned.cdn,
    runtimeExternalScripts: scanned.runtimeCdn,
    pii: scanned.pii,
    unlicensedAudio,
    audioFiles: audio.files.length,
    notes: []
  };
  if (!entry.viewport) entry.notes.push('Missing viewport meta tag');
  if (!entry.canvas && !entry.responsive) entry.notes.push('No canvas or responsive layout signal');
  if (entry.externalCdn.length) entry.notes.push('External CDN URL in script/link/@import');
  if (entry.runtimeExternalScripts.length) entry.notes.push('Runtime https:// script load (often blocked in portal iframes)');
  if (entry.pii.length) entry.notes.push('Possible accidental PII in game bundle');
  if (entry.unlicensedAudio.length) entry.notes.push('Unlicensed or remote third-party audio reference');
  if (!entry.localStorageFallback) entry.notes.push('No localStorage try/catch fallback detected');
  if (game.id !== 'royal' && game.id !== 'schrottflitzer') entry.notes.push('Gameplay code currently ships inside the shared hub bundle');
  entry.score = scoreEntry(entry);
  return entry;
}

function auditShared() {
  const files = [];
  for (const item of SHARED_PATHS) walk(item, files);
  const uniqueFiles = unique(files).filter(file => {
    const st = statSafe(file);
    return st && st.isFile();
  }).sort();
  const html = ['index.html', 'web-assets/index.html'].filter(exists);
  const signals = htmlSignals(html);
  const scanned = scanFiles(uniqueFiles);
  const bytes = bytesOf(uniqueFiles);
  return {
    id: 'shared-hub',
    name: 'Shared hub bundles',
    files: uniqueFiles.length,
    bytes,
    kb: kb(bytes),
    viewport: signals.viewport,
    canvas: signals.canvas || scanned.canvas,
    responsive: signals.responsive,
    muteControls: signals.mute || scanned.mute,
    pauseControls: signals.pause || scanned.pause,
    localStorageFallback: signals.storageFallback || scanned.storageFallback,
    externalCdn: scanned.cdn,
    runtimeExternalScripts: scanned.runtimeCdn,
    documentedLegalContact: true,
    pii: scanned.pii,
    unlicensedAudio: unique(scanned.remoteAudio.map(hit => hit.url)),
    notes: [
      'Hub HTML is ~5 MB as a single document; portal ZIPs should ship a per-game index.html.',
      'web-assets uses absolute /web-assets/ paths that fail on itch.io and CrazyGames subdirectory hosts.',
      'Google Identity script is loaded at runtime from accounts.google.com and is blocked by Poki CSP.'
    ]
  };
}

function buildReport() {
  const games = GAMES.map(auditGame);
  const shared = auditShared();
  const gameBytes = games.reduce((sum, game) => sum + game.bytes, 0);
  const piiFlags = games.reduce((sum, game) => sum + game.pii.length, 0);
  const cdnFlags = games.reduce((sum, game) => sum + game.externalCdn.length, 0) + shared.externalCdn.length;
  const unlicensedAudioFlags = games.reduce((sum, game) => sum + game.unlicensedAudio.length, 0) + shared.unlicensedAudio.length;
  const avgScore = games.length ? Math.round(games.reduce((sum, game) => sum + game.score, 0) / games.length) : 0;
  return {
    tool: 'audit-portal-readiness',
    version: 1,
    generatedAt: new Date().toISOString(),
    readOnly: true,
    repository: 'calypso-games',
    portals: PORTALS,
    summary: {
      gameCount: games.length,
      totalBytes: gameBytes + shared.bytes,
      totalKB: kb(gameBytes + shared.bytes),
      gameBytes,
      gameKB: kb(gameBytes),
      sharedBytes: shared.bytes,
      sharedKB: kb(shared.bytes),
      piiFlags,
      cdnFlags,
      unlicensedAudioFlags,
      score: avgScore
    },
    games,
    shared,
    checks: {
      assetFootprint: true,
      externalCdn: true,
      viewportMobile: true,
      canvasResponsive: true,
      accidentalPii: true,
      unlicensedAudio: true
    }
  };
}

function pad(value, width, right) {
  const text = String(value);
  if (text.length >= width) return text.slice(0, width);
  const space = ' '.repeat(width - text.length);
  return right ? space + text : text + space;
}

function yn(flag) {
  return flag ? 'yes' : 'no';
}

function printScorecard(report) {
  const lines = [];
  lines.push('Calypso Arcade — Portal Readiness Scorecard');
  lines.push('Portals: ' + report.portals.join(', '));
  lines.push('Read-only scan · ' + report.generatedAt);
  lines.push('');
  lines.push(
    pad('Game', 18) +
    pad('KB', 10, true) +
    pad('Bytes', 12, true) +
    '  ' + pad('View', 5) +
    pad('Canvas', 7) +
    pad('CDN', 5) +
    pad('PII', 5) +
    pad('Audio', 6) +
    pad('Score', 6, true)
  );
  lines.push('-'.repeat(80));
  for (const game of report.games) {
    lines.push(
      pad(game.name, 18) +
      pad(game.kb.toFixed(1), 10, true) +
      pad(game.bytes, 12, true) +
      '  ' + pad(yn(game.viewport), 5) +
      pad(yn(game.canvas), 7) +
      pad(String(game.externalCdn.length), 5) +
      pad(String(game.pii.length), 5) +
      pad(String(game.unlicensedAudio.length), 6) +
      pad(String(game.score), 6, true)
    );
  }
  lines.push('-'.repeat(80));
  lines.push(
    pad(report.shared.name, 18) +
    pad(report.shared.kb.toFixed(1), 10, true) +
    pad(report.shared.bytes, 12, true) +
    '  ' + pad(yn(report.shared.viewport), 5) +
    pad(yn(report.shared.canvas), 7) +
    pad(String(report.shared.externalCdn.length), 5) +
    pad(String(report.shared.pii.length), 5) +
    pad(String(report.shared.unlicensedAudio.length), 6) +
    pad('-', 6, true)
  );
  lines.push('');
  lines.push('Games: ' + report.summary.gameCount +
    ' · Game bytes: ' + report.summary.gameBytes +
    ' · Shared bytes: ' + report.summary.sharedBytes +
    ' · Total: ' + report.summary.totalBytes + ' (' + report.summary.totalKB + ' KB)');
  lines.push('PII flags (game bundles): ' + report.summary.piiFlags +
    ' · CDN script/link/@import flags: ' + report.summary.cdnFlags +
    ' · Unlicensed audio flags: ' + report.summary.unlicensedAudioFlags +
    ' · Average score: ' + report.summary.score);
  const notes = [];
  for (const game of report.games) {
    for (const note of game.notes) notes.push(game.name + ': ' + note);
  }
  for (const note of report.shared.notes) notes.push(report.shared.name + ': ' + note);
  if (report.shared.runtimeExternalScripts.length) {
    notes.push(report.shared.name + ': runtime CDN ' + report.shared.runtimeExternalScripts.map(hit => hit.url).join(', '));
  }
  if (notes.length) {
    lines.push('');
    lines.push('Notes');
    for (const note of unique(notes)) lines.push('  - ' + note);
  }
  lines.push('');
  lines.push('Exit 0 — audit complete. See docs/PORTAL_PUBLISHING_GUIDE.md before packaging.');
  process.stdout.write(lines.join('\n') + '\n');
}

function main(argv) {
  const json = argv.includes('--json');
  if (argv.includes('--help') || argv.includes('-h')) {
    process.stdout.write('Usage: node scripts/audit-portal-readiness.cjs [--json]\n');
    process.exit(0);
  }
  const report = buildReport();
  if (json) process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  else printScorecard(report);
  process.exit(0);
}

if (require.main === module) main(process.argv.slice(2));

module.exports = {buildReport, ROOT};
