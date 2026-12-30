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
function waitFor(messages,predicate,ms=4000){
  const start=Date.now();
  return new Promise((resolve,reject)=>{
    const tick=()=>{
      const hit=messages.find(predicate);
      if(hit)return resolve(hit);
      if(Date.now()-start>ms)return reject(new Error('timeout waiting for message, got '+messages.map(m=>m.type).join(',')));
      setTimeout(tick,20);
    };
    tick();
  });
}

test('original Schrottflitzer simulation syncs mines, crates, combat state, match end and rematch',async()=>{
  const app=createServer({schrottflitzer:{matchDuration:2.5,countdownDuration:0}});
  const addr=await app.listen(0,'127.0.0.1');
  const origin='http://127.0.0.1:'+addr.port;
  const url='ws://127.0.0.1:'+addr.port+'/schrottflitzer';
  const host=client(url,origin),guest=client(url,origin);
  try{
    await host.opened;await guest.opened;
    host.send({type:'createRoom',localHumans:1,names:['Host'],mode:'ffa',arenaId:'schrottplatz'});
    const created=await waitFor(host.messages,m=>m.type==='joinedRoom');
    assert.equal(created.isHost,true);
    guest.send({type:'joinRoom',code:created.code,localHumans:1,names:['Guest']});
    const joined=await waitFor(guest.messages,m=>m.type==='joinedRoom');
    assert.equal(joined.code,created.code);
    host.send({type:'hostSettings',botCount:2});
    await new Promise(r=>setTimeout(r,60));
    host.send({type:'setReady',ready:true});
    guest.send({type:'setReady',ready:true});
    await new Promise(r=>setTimeout(r,80));
    host.send({type:'startMatch'});
    const started=await waitFor(host.messages,m=>m.type==='matchStarted');
    await waitFor(guest.messages,m=>m.type==='matchStarted'&&m.matchId===started.matchId);
    assert.ok(Array.isArray(started.snapshot.mines));
    assert.ok(Array.isArray(started.snapshot.crates)&&started.snapshot.crates.length>0);
    assert.ok(started.snapshot.cars.length>=2);
    host.send({type:'input',participantId:created.participantIds[0],seq:1,input:{throttle:1,steer:0.2,drift:false,item:true,reset:false}});
    const snap=await waitFor(host.messages,m=>m.type==='snapshot'&&m.snapshot.tick>started.snapshot.tick,3000);
    const guestSnap=await waitFor(guest.messages,m=>m.type==='snapshot'&&m.snapshot.matchId===started.matchId,3000);
    assert.ok(Array.isArray(snap.snapshot.mines));
    assert.ok(Array.isArray(snap.snapshot.crates));
    assert.ok(guestSnap.snapshot.cars.length>=2);
    assert.ok(snap.snapshot.cars.every(car=>typeof car.health==='number'));
    const ended=await waitFor(host.messages,m=>m.type==='matchEnded',45000);
    await waitFor(guest.messages,m=>m.type==='matchEnded',5000);
    assert.equal(ended.reason,'completed');
    assert.ok(ended.result&&Array.isArray(ended.result.results));
    host.send({type:'rematchVote',action:'rematch'});
    guest.send({type:'rematchVote',action:'rematch'});
    const rematch=await waitFor(host.messages,m=>m.type==='matchStarted'&&m.matchId!==started.matchId,4000);
    assert.ok(Array.isArray(rematch.snapshot.crates));
  }finally{
    host.ws.close();guest.ws.close();
    await app.close();
  }
});
