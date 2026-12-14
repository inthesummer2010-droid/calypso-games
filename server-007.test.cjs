'use strict';
// Auftrag 2026-007: Broadcast einmal serialisieren, Lobby nur bei Aenderung, WebSocket /play kurz pruefen
const test=require('node:test'),assert=require('node:assert/strict');
const WebSocket=require('ws');
const {Rooms,createServer}=require('./server.cjs');

test('broadcast serialisiert einmal und gibt allen denselben Text',()=>{
  const sent=[];const rooms=new Rooms({send:(ws,msg,payload)=>sent.push({ws,msg,payload})});
  const a={readyState:1},b={readyState:1};
  rooms.create(a,'rally',{});const code=[...rooms.rooms.keys()][0];rooms.join(b,code);
  sent.length=0;rooms.broadcast(rooms.rooms.get(code));
  assert.equal(sent.length,2);
  assert.equal(typeof sent[0].payload,'string');
  assert.equal(sent[0].payload,sent[1].payload);
  assert.deepEqual(JSON.parse(sent[0].payload),sent[0].msg);
});

test('Takt-Broadcast in der Lobby nur bei Aenderung',()=>{
  let t=1e6;const sent=[];const rooms=new Rooms({now:()=>t,send:(ws,msg,payload)=>sent.push(payload)});
  const a={readyState:1};rooms.create(a,'rally',{});const r=[...rooms.rooms.values()][0];
  sent.length=0;rooms.broadcastTick(r);rooms.broadcastTick(r);rooms.broadcastTick(r);
  assert.equal(sent.length,0,'unveraendert: nichts senden (create hat schon gesendet)');
  t+=1500;rooms.broadcastTick(r);
  assert.equal(sent.length,1,'Restzeit hat sich geaendert: einmal senden');
});

test('Hub-HTML sendet die Origin an eingebettete Frames',async()=>{
  const app=createServer();const addr=await app.listen(0,'127.0.0.1');
  try{
    const res=await fetch('http://127.0.0.1:'+addr.port+'/');
    assert.equal(res.headers.get('referrer-policy'),'strict-origin-when-cross-origin');
    assert.equal(res.headers.get('content-type'),'text/html; charset=utf-8');
  }finally{await app.close();}
});

test('WebSocket /play: hello, pong, Raum anlegen, wenige Lobby-Updates',async()=>{
  const app=createServer();const addr=await app.listen(0,'127.0.0.1');const origin='http://127.0.0.1:'+addr.port;
  try{
    const ws=new WebSocket('ws://127.0.0.1:'+addr.port+'/play',{headers:{Origin:origin}});
    const msgs=[];ws.on('message',d=>msgs.push(JSON.parse(d.toString())));
    await new Promise((res,rej)=>{ws.once('open',res);ws.once('error',rej);});
    await new Promise(r=>setTimeout(r,200));
    assert.equal(msgs[0]?.type,'hello');
    ws.send(JSON.stringify({v:1,type:'ping',at:42}));
    ws.send(JSON.stringify({v:1,type:'create',game:'rally'}));
    await new Promise(r=>setTimeout(r,300));
    assert.ok(msgs.some(m=>m.type==='pong'&&m.at===42),'pong');
    assert.ok(msgs.some(m=>m.type==='joined'),'joined');
    const before=msgs.filter(m=>m.type==='state').length;
    await new Promise(r=>setTimeout(r,2000));
    const lobbyStates=msgs.filter(m=>m.type==='state').length-before;
    console.log('Lobby-Zustaende in 2 s:',lobbyStates);
    assert.ok(lobbyStates<=4,'Lobby sendet nur bei Aenderung (war vorher ca. 40 in 2 s)');
    ws.close();
  }finally{await app.close();}
});
