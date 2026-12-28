'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {spawnSync} = require('node:child_process');

const root = path.resolve(__dirname, '..');
const script = path.join(root, 'scripts', 'audit-portal-readiness.cjs');

const REQUIRED_GAME_FIELDS = [
  'id',
  'name',
  'bytes',
  'kb',
  'viewport',
  'canvas',
  'responsive',
  'externalCdn',
  'pii',
  'unlicensedAudio',
  'score'
];

function runAudit(args) {
  return spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    encoding: 'utf8'
  });
}

function walkFiles(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    if (name === '.git' || name === 'node_modules') continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walkFiles(full, out);
    else if (st.isFile()) out.push(full);
  }
}

function snapshotTree() {
  const files = [];
  walkFiles(root, files);
  files.sort();
  return files.map(file => {
    const st = fs.statSync(file);
    const hash = crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
    return path.relative(root, file) + ':' + st.size + ':' + st.mtimeMs + ':' + hash;
  }).join('\n');
}

test('audit --json exits 0 and emits valid JSON with required game fields', () => {
  const result = runAudit(['--json']);
  assert.equal(result.status, 0, result.stderr || 'audit script exited non-zero');
  assert.equal(result.stderr, '');
  const report = JSON.parse(result.stdout);
  assert.equal(typeof report, 'object');
  assert.ok(Array.isArray(report.games), 'games must be an array');
  assert.ok(report.games.length > 0, 'game entries must be non-empty');
  assert.equal(typeof report.summary, 'object');
  assert.equal(typeof report.summary.totalBytes, 'number');
  assert.equal(typeof report.summary.totalKB, 'number');
  assert.equal(typeof report.summary.gameBytes, 'number');
  assert.equal(typeof report.summary.sharedBytes, 'number');
  assert.ok(Number.isFinite(report.summary.totalBytes));
  assert.ok(report.summary.totalBytes > 0);
  assert.ok(Array.isArray(report.portals) && report.portals.length >= 5);
  assert.equal(typeof report.shared, 'object');
  assert.equal(typeof report.shared.bytes, 'number');
  assert.equal(typeof report.checks, 'object');
  for (const game of report.games) {
    for (const field of REQUIRED_GAME_FIELDS) {
      assert.ok(Object.hasOwn(game, field), game.id + ' missing field ' + field);
    }
    assert.equal(typeof game.bytes, 'number');
    assert.equal(typeof game.kb, 'number');
    assert.ok(Number.isFinite(game.bytes) && game.bytes >= 0);
    assert.ok(Array.isArray(game.externalCdn));
    assert.ok(Array.isArray(game.pii));
    assert.ok(Array.isArray(game.unlicensedAudio));
    assert.equal(typeof game.viewport, 'boolean');
    assert.equal(typeof game.canvas, 'boolean');
    assert.equal(typeof game.score, 'number');
  }
});

test('audit leaves the working tree untouched and flags zero PII in game bundles', () => {
  const beforeStatus = spawnSync('git', ['status', '--porcelain'], {cwd: root, encoding: 'utf8'});
  assert.equal(beforeStatus.status, 0, beforeStatus.stderr);
  const beforeTree = snapshotTree();

  const jsonRun = runAudit(['--json']);
  assert.equal(jsonRun.status, 0, jsonRun.stderr);
  const humanRun = runAudit([]);
  assert.equal(humanRun.status, 0, humanRun.stderr);

  const afterStatus = spawnSync('git', ['status', '--porcelain'], {cwd: root, encoding: 'utf8'});
  assert.equal(afterStatus.status, 0, afterStatus.stderr);
  assert.equal(afterStatus.stdout, beforeStatus.stdout);
  assert.equal(snapshotTree(), beforeTree);

  const report = JSON.parse(jsonRun.stdout);
  assert.equal(report.summary.piiFlags, 0);
  for (const game of report.games) {
    assert.equal(game.pii.length, 0, game.id + ' reported PII in a game bundle');
  }
});
