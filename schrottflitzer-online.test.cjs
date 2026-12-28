'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const WebSocket=require('ws');
const {createServer}=require('./server.cjs');

function wait(ms){return new Promise(resolve=>setTimeout(resolve,ms));}

class Peer{
  constructor(url,origin){
    this.messages=[];
    this.ws=new WebSocket(url,{headers:{Origin:origin}});
    this.ws.on('message',data=>this.messages.push(JSON.parse(data.toString())));
  }
  open(){return new Promise((resolve,reject)=>{this.ws.once('open',resolve);this.ws.once('error',reject);});}
  send(msg){this.ws.send(JSON.stringify({version:1,...msg}));}
  async waitFor(predicate,timeout=4000){
    const start=Date.now();
    while(Date.now()-start<timeout){
      const hit=this.messages.find(predicate);
      if(hit)return hit;
      await wait(25);
    }
    throw new Error('timeout waiting for message: '+JSON.stringify(this.messages.slice(-8)));
  }
  close(){try{this.ws.close();}catch{}}
}

test('Schrottflitzer-Online: Raum erstellen, beitreten, bereit, starten, Input/State, Disconnect',async()=>{
  const app=createServer();
  const addr=await app.listen(0,'127.0.0.1');
  const origin='http://127.0.0.1:'+addr.port;
  const url='ws://127.0.0.1:'+addr.port+'/schrottflitzer';
  const host=new Peer(url,origin),guest=new Peer(url,origin);
  try{
    await host.open();await guest.open();
    host.send({type:'createRoom',localHumans:1,names:['Host'],mode:'ffa'});
    const created=await host.waitFor(m=>m.type==='joinedRoom');
    assert.equal(created.isHost,true);
    assert.match(created.code,/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{5}$/);
    guest.send({type:'joinRoom',code:created.code,localHumans:1,names:['Gast']});
    const joined=await guest.waitFor(m=>m.type==='joinedRoom');
    assert.equal(joined.code,created.code);
    host.send({type:'setReady',ready:true});
    guest.send({type:'setReady',ready:true});
    await host.waitFor(m=>m.type==='lobby'&&m.lobby.slots.filter(s=>!s.isBot).every(s=>s.ready));
    host.send({type:'startMatch'});
    const started=await host.waitFor(m=>m.type==='matchStarted');
    await guest.waitFor(m=>m.type==='matchStarted');
    assert.ok(started.snapshot&&Array.isArray(started.snapshot.cars));
    const hostId=created.participantIds[0];
    host.send({type:'input',participantId:hostId,seq:1,input:{throttle:1,steer:0.2,drift:false,item:false,reset:false}});
    const snap=await host.waitFor(m=>m.type==='snapshot'&&m.snapshot&&m.snapshot.tick>started.snapshot.tick,5000);
    assert.equal(snap.snapshot.matchId,started.matchId);
    const guestSnap=await guest.waitFor(m=>m.type==='snapshot'&&m.snapshot.matchId===started.matchId,5000);
    assert.ok(guestSnap.snapshot.cars.length>=2);
    guest.send({type:'leaveRoom'});
    await wait(150);
    host.close();guest.close();
    await wait(150);
    assert.equal((await app.schrottflitzerReady).getRoomCount(),0,'getrennte Spieler hinterlassen keine Räume');
  }finally{
    host.close();guest.close();
    await app.close();
  }
});

test('/play bleibt neben Schrottflitzer erreichbar',async()=>{
  const app=createServer();
  const addr=await app.listen(0,'127.0.0.1');
  const origin='http://127.0.0.1:'+addr.port;
  try{
    const health=await fetch('http://127.0.0.1:'+addr.port+'/health');
    assert.equal(health.status,200);
    assert.deepEqual(await health.json(),{ok:true,protocol:1});
    const ws=new WebSocket('ws://127.0.0.1:'+addr.port+'/play',{headers:{Origin:origin}});
    const msgs=[];ws.on('message',d=>msgs.push(JSON.parse(d.toString())));
    await new Promise((resolve,reject)=>{ws.once('open',resolve);ws.once('error',reject);});
    await wait(150);
    assert.equal(msgs[0]?.type,'hello');
    ws.send(JSON.stringify({v:1,type:'create',game:'rally'}));
    await wait(250);
    assert.ok(msgs.some(m=>m.type==='joined'),'Arcade-/play-Raum kann weiter angelegt werden');
    ws.close();
  }finally{await app.close();}
});
