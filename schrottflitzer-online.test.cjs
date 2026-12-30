'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const WebSocket=require('ws');
const {createServer}=require('./server.cjs');

function client(url,origin){
  const ws=new WebSocket(url,{headers:{Origin:origin}});
  const messages=[];
  ws.on('message',data=>messages.push(JSON.parse(data.toString())));
  const opened=new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
  return {ws,messages,opened,send:msg=>ws.send(JSON.stringify({version:1,...msg}))};
}
function waitFor(messages,type,ms=2000){
  const start=Date.now();
  return new Promise((resolve,reject)=>{
    const tick=()=>{
      const hit=messages.find(m=>m.type===type);
      if(hit)return resolve(hit);
      if(Date.now()-start>ms)return reject(new Error('timeout waiting for '+type+' got '+messages.map(m=>m.type).join(',')));
      setTimeout(tick,20);
    };
    tick();
  });
}

test('two Schrottflitzer clients can create, join, ready, start and sync snapshots',async()=>{
  const app=createServer();
  const addr=await app.listen(0,'127.0.0.1');
  const origin='http://127.0.0.1:'+addr.port;
  const url='ws://127.0.0.1:'+addr.port+'/schrottflitzer';
  const host=client(url,origin),guest=client(url,origin);
  try{
    await host.opened;await guest.opened;
    host.send({type:'createRoom',localHumans:1,names:['Host'],mode:'ffa',arenaId:'schrottplatz'});
    const created=await waitFor(host.messages,'joinedRoom');
    assert.equal(created.isHost,true);
    assert.match(created.code,/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{5}$/);
    guest.send({type:'joinRoom',code:created.code,localHumans:1,names:['Guest']});
    const joined=await waitFor(guest.messages,'joinedRoom');
    assert.equal(joined.code,created.code);
    assert.equal(joined.isHost,false);
    await waitFor(host.messages,'lobby');
    host.send({type:'setReady',ready:true});
    guest.send({type:'setReady',ready:true});
    await new Promise(r=>setTimeout(r,80));
    host.send({type:'startMatch'});
    const hostStart=await waitFor(host.messages,'matchStarted');
    const guestStart=await waitFor(guest.messages,'matchStarted');
    assert.equal(hostStart.matchId,guestStart.matchId);
    host.send({type:'input',participantId:created.participantIds[0],seq:1,input:{throttle:1,steer:0,drift:false,item:false,reset:false}});
    const snap=await waitFor(host.messages,'snapshot',2500);
    const guestSnap=await waitFor(guest.messages,'snapshot',2500);
    assert.equal(snap.snapshot.matchId,hostStart.matchId);
    assert.equal(guestSnap.snapshot.matchId,hostStart.matchId);
    assert.ok(snap.snapshot.tick>=1);
    assert.equal(snap.snapshot.cars.length,2);
    host.send({type:'ping',clientTime:42});
    const pong=await waitFor(host.messages,'pong');
    assert.equal(pong.clientTime,42);
  }finally{
    host.ws.close();guest.ws.close();
    await app.close();
  }
});
