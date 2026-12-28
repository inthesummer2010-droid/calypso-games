'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const WebSocket = require('ws');
const {createServer} = require('../server.cjs');

const ROOM_CODE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const ROOM_TOKEN = /^[a-f0-9]{48}$/;
const MAX_PAYLOAD = 128 * 1024;

function track(ws) {
  const queue = [];
  const waiters = [];
  ws.on('message', (data) => {
    let message;
    try {
      message = JSON.parse(data.toString());
    } catch {
      message = {type: '__invalid', raw: data.toString()};
    }
    const index = waiters.findIndex((waiter) => waiter.pred(message));
    if (index >= 0) {
      const [waiter] = waiters.splice(index, 1);
      waiter.resolve(message);
      return;
    }
    queue.push(message);
  });
  return {
    next(pred, timeoutMs = 4000) {
      const index = queue.findIndex(pred);
      if (index >= 0) return Promise.resolve(queue.splice(index, 1)[0]);
      return new Promise((resolve, reject) => {
        const waiter = {
          pred,
          resolve: (message) => {
            clearTimeout(timer);
            resolve(message);
          }
        };
        const timer = setTimeout(() => {
          const pending = waiters.indexOf(waiter);
          if (pending >= 0) waiters.splice(pending, 1);
          reject(new Error('timed out waiting for a WebSocket message; saw ' + JSON.stringify(queue)));
        }, timeoutMs);
        waiters.push(waiter);
      });
    },
    snapshot() {
      return queue.slice();
    }
  };
}

function connect(ctx, origin = ctx.origin) {
  const ws = new WebSocket(ctx.play, {origin, perMessageDeflate: false});
  const inbox = track(ws);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      ws.terminate();
      reject(new Error('timed out opening ' + ctx.play));
    }, 5000);
    ws.once('open', () => {
      clearTimeout(timer);
      resolve({ws, inbox});
    });
    ws.on('error', (error) => {
      if (ws.readyState !== WebSocket.OPEN) {
        clearTimeout(timer);
        reject(error);
      }
    });
  });
}

function onceClose(ws, timeoutMs = 4000) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({code: null, reason: 'timeout', open: ws.readyState === WebSocket.OPEN}), timeoutMs);
    ws.once('close', (code, reason) => {
      clearTimeout(timer);
      resolve({code, reason: reason.toString(), open: false});
    });
  });
}

function rejectedUpgrade(play, origin) {
  const options = {perMessageDeflate: false};
  if (origin !== undefined) options.origin = origin;
  const ws = new WebSocket(play, options);
  return new Promise((resolve, reject) => {
    let opened = false;
    let settled = false;
    const timer = setTimeout(() => {
      settled = true;
      ws.terminate();
      reject(new Error('timed out waiting for the upgrade to be rejected'));
    }, 4000);
    ws.on('error', () => {});
    ws.on('open', () => {
      opened = true;
    });
    ws.on('unexpected-response', (_request, response) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const status = response.statusCode;
      response.resume();
      ws.terminate();
      resolve({status, opened});
    });
  });
}

async function boot() {
  const app = createServer({local: true});
  const address = await app.listen(0, '127.0.0.1');
  const origin = `http://127.0.0.1:${address.port}`;
  return {app, origin, port: address.port, play: `ws://127.0.0.1:${address.port}/play`};
}

async function shutdown(ctx, sockets) {
  for (const ws of sockets) {
    try { ws.terminate(); } catch { /* already closed */ }
  }
  await ctx.app.close();
}

async function health(origin) {
  const response = await fetch(origin + '/health');
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(body, {ok: true, protocol: 1});
}

async function hello(client) {
  const message = await client.inbox.next((item) => item.type === 'hello');
  assert.deepEqual(message, {type: 'hello', v: 1});
}

test('same-origin WebSocket handshake returns hello and pong', async () => {
  const ctx = await boot();
  const sockets = [];
  try {
    const client = await connect(ctx);
    sockets.push(client.ws);
    await hello(client);
    const pong = client.inbox.next((item) => item.type === 'pong');
    client.ws.send(JSON.stringify({v: 1, type: 'ping', at: 1234}));
    assert.deepEqual(await pong, {type: 'pong', at: 1234});

    const localhost = await connect(ctx, `http://localhost:${ctx.port}`);
    sockets.push(localhost.ws);
    await hello(localhost);
    assert.equal(client.ws.readyState, WebSocket.OPEN);
    assert.equal(localhost.ws.readyState, WebSocket.OPEN);
    await health(ctx.origin);
  } finally {
    await shutdown(ctx, sockets);
  }
});

test('server heartbeat ping does not drop the client', {timeout: 20000}, async () => {
  const ctx = await boot();
  const sockets = [];
  try {
    const client = await connect(ctx);
    sockets.push(client.ws);
    await hello(client);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('heartbeat ping was not received within 14s')), 14000);
      client.ws.once('ping', () => {
        clearTimeout(timer);
        resolve();
      });
    });
    assert.equal(client.ws.readyState, WebSocket.OPEN);
    const pong = client.inbox.next((item) => item.type === 'pong');
    client.ws.send(JSON.stringify({v: 1, type: 'ping', at: 7}));
    assert.deepEqual(await pong, {type: 'pong', at: 7});
    await health(ctx.origin);
  } finally {
    await shutdown(ctx, sockets);
  }
});

test('untrusted Origin upgrades are rejected', async () => {
  const ctx = await boot();
  const sockets = [];
  try {
    const cases = [
      ['https://untrusted.example', 'https://untrusted.example'],
      [`http://127.0.0.1:${ctx.port + 1}`, 'wrong loopback port'],
      [undefined, 'missing Origin']
    ];
    for (const [origin] of cases) {
      const rejected = await rejectedUpgrade(ctx.play, origin);
      assert.equal(rejected.status, 403);
      assert.equal(rejected.opened, false);
    }
    const client = await connect(ctx);
    sockets.push(client.ws);
    await hello(client);
    await health(ctx.origin);
  } finally {
    await shutdown(ctx, sockets);
  }
});

test('malformed and oversized frames spare healthy clients', async () => {
  const ctx = await boot();
  const sockets = [];
  try {
    const healthy = await connect(ctx);
    sockets.push(healthy.ws);
    await hello(healthy);
    const joined = healthy.inbox.next((item) => item.type === 'joined');
    healthy.ws.send(JSON.stringify({v: 1, type: 'create', game: 'rally', capacity: 2, visibility: 'public'}));
    const created = await joined;
    assert.match(created.code, ROOM_CODE);

    const listBefore = await (await fetch(`${ctx.origin}/rooms/public?game=rally&capacity=2`)).json();
    assert.equal(listBefore.rooms.some((room) => room.code === created.code), true);

    async function expectClosed(payload, code, reason) {
      const bad = await connect(ctx);
      sockets.push(bad.ws);
      await hello(bad);
      bad.ws.on('error', () => {});
      const closed = onceClose(bad.ws);
      bad.ws.send(payload);
      const result = await closed;
      assert.equal(result.code, code);
      if (reason) assert.equal(result.reason, reason);
      assert.equal(healthy.ws.readyState, WebSocket.OPEN);
    }

    await expectClosed('{', 1008, 'Invalid JSON');
    await expectClosed(JSON.stringify({v: 9, type: 'ping'}), 1008, 'Unsupported protocol');
    await expectClosed(Buffer.alloc(8, 1), 1008, 'Invalid message rate or format');
    await expectClosed('[' + ' '.repeat(MAX_PAYLOAD) + ']', 1009);

    const pong = healthy.inbox.next((item) => item.type === 'pong');
    healthy.ws.send(JSON.stringify({v: 1, type: 'ping', at: 55}));
    assert.deepEqual(await pong, {type: 'pong', at: 55});

    const replacement = await connect(ctx);
    sockets.push(replacement.ws);
    await hello(replacement);

    const listAfter = await (await fetch(`${ctx.origin}/rooms/public?game=rally&capacity=2`)).json();
    assert.equal(listAfter.rooms.some((room) => room.code === created.code), true);
    await health(ctx.origin);
  } finally {
    await shutdown(ctx, sockets);
  }
});

test('room list, create, join, and leave leave health OK', async () => {
  const ctx = await boot();
  const sockets = [];
  try {
    const badList = await fetch(`${ctx.origin}/rooms/public?game=not-a-game&capacity=2`);
    assert.equal(badList.status, 400);
    const foreign = await fetch(`${ctx.origin}/rooms/public?game=rally&capacity=2`, {headers: {Origin: 'https://untrusted.example'}});
    assert.equal(foreign.status, 403);

    const host = await connect(ctx);
    sockets.push(host.ws);
    await hello(host);
    const hostJoined = host.inbox.next((item) => item.type === 'joined');
    host.ws.send(JSON.stringify({v: 1, type: 'create', game: 'rally', capacity: 2, visibility: 'public'}));
    const created = await hostJoined;
    assert.equal(created.v, 1);
    assert.equal(created.game, 'rally');
    assert.equal(created.slot, 0);
    assert.match(created.code, ROOM_CODE);
    assert.match(created.token, ROOM_TOKEN);
    assert.match(created.invite, new RegExp('/room/' + created.code + '$'));

    const lobby = await host.inbox.next((item) => item.type === 'state' && item.code === created.code);
    assert.equal(lobby.phase, 'lobby');
    assert.equal(lobby.visibility, 'public');
    assert.equal(lobby.capacity, 2);
    assert.equal(lobby.players[0].connected, true);
    assert.equal(lobby.players[1], null);

    const listed = await (await fetch(`${ctx.origin}/rooms/public?game=rally&capacity=2`)).json();
    const advertised = listed.rooms.find((room) => room.code === created.code);
    assert.ok(advertised);
    assert.equal(advertised.game, 'rally');
    assert.equal(advertised.capacity, 2);
    assert.equal(advertised.count, 1);

    const guest = await connect(ctx);
    sockets.push(guest.ws);
    await hello(guest);
    const guestJoined = guest.inbox.next((item) => item.type === 'joined');
    const hostSawGuest = host.inbox.next((item) => item.type === 'state' && item.players[1] && item.players[1].connected === true);
    guest.ws.send(JSON.stringify({v: 1, type: 'join', code: created.code}));
    const joined = await guestJoined;
    assert.equal(joined.slot, 1);
    assert.equal(joined.code, created.code);
    assert.match(joined.token, ROOM_TOKEN);
    await hostSawGuest;

    const full = await (await fetch(`${ctx.origin}/rooms/public?game=rally&capacity=2`)).json();
    assert.equal(full.rooms.some((room) => room.code === created.code), false);

    const guestClosed = guest.inbox.next((item) => item.type === 'closed');
    host.ws.send(JSON.stringify({v: 1, type: 'leave'}));
    assert.deepEqual(await guestClosed, {type: 'closed', reason: 'left'});
    assert.equal(host.ws.readyState, WebSocket.OPEN);
    assert.equal(host.inbox.snapshot().some((item) => item.type === 'closed'), false);

    const gone = await (await fetch(`${ctx.origin}/rooms/public?game=rally&capacity=2`)).json();
    assert.equal(gone.rooms.some((room) => room.code === created.code), false);

    const abrupt = await connect(ctx);
    sockets.push(abrupt.ws);
    await hello(abrupt);
    const privateRoom = abrupt.inbox.next((item) => item.type === 'joined');
    abrupt.ws.send(JSON.stringify({v: 1, type: 'create', game: 'snake', visibility: 'private'}));
    const privateJoined = await privateRoom;
    assert.equal(privateJoined.game, 'snake');
    abrupt.ws.terminate();
    sockets.splice(sockets.indexOf(abrupt.ws), 1);

    const survivor = await connect(ctx);
    sockets.push(survivor.ws);
    await hello(survivor);
    const hidden = await (await fetch(`${ctx.origin}/rooms/public?game=snake&capacity=2`)).json();
    assert.equal(hidden.rooms.some((room) => room.code === privateJoined.code), false);
    await health(ctx.origin);
  } finally {
    await shutdown(ctx, sockets);
  }
});
