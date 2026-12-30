'use strict';
const crypto=require('node:crypto');

const VERSION=1;
const ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LEN=5;
const MAX_PLAYERS=4;
const ARENAS=new Set(['schrottplatz','kinderzimmer','werkstatt','neonstadt','vulkan','weltall']);

function randomCode(){return Array.from({length:CODE_LEN},()=>ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');}
function randomId(prefix){return prefix+'-'+crypto.randomBytes(6).toString('hex');}
function cleanName(value,fallback){
  const name=String(value||'').replace(/[\u0000-\u001f\u007f-\u009f]/g,'').trim().slice(0,16);
  return name||fallback;
}
function send(ws,msg){
  if(ws.readyState!==1)return;
  ws.send(JSON.stringify({version:VERSION,...msg}));
}
function error(ws,code,message){send(ws,{type:'error',code,message:String(message||code).slice(0,256)});}

function lobbyOf(room){
  const slots=room.slots.map(slot=>({
    id:slot.id,name:slot.name,isBot:!!slot.isBot,deviceId:slot.deviceId||null,ready:!!slot.isBot||!!slot.ready,team:slot.team||null,
    ...(slot.look&&!slot.isBot?{look:slot.look}:{})
  }));
  return {code:room.code,hostDeviceId:room.hostDeviceId,mode:room.mode,arenaId:room.arenaId,freeSlots:Math.max(0,MAX_PLAYERS-slots.length),slots};
}

function carState(id,index){
  const x=(index%2)*6-3,z=Math.floor(index/2)*6-3;
  return {
    id,spawnIndex:index,health:100,item:null,ammo:0,itemHeld:false,shieldRemaining:0,spawnProtection:0,
    frostRemaining:0,frostImmuneRemaining:0,respawnRemaining:0,lastEnemyHit:null,gloveRemaining:0,
    position:{x,y:0.58,z},velocity:{x:0,y:0,z:0},heading:0,grounded:true,groundNormal:{x:0,y:1,z:0},
    steering:0,drifting:false,wheelAngle:0,resetRemaining:0,resetHeld:false,resetAnchor:{x,y:0,z},
    stuckAnchor:{x,y:0,z},stuckTime:0,flipTime:0,roll:0,pitch:0,rollVelocity:0,resetCount:0,lastResetReason:null
  };
}

function snapshotOf(room){
  const match=room.match;
  return {
    matchId:match.id,arenaId:room.arenaId,tick:match.tick,elapsed:match.tick/60,seed:match.seed,rngState:match.seed,
    remaining:Math.max(0,180-match.tick/60),countdown:0,phase:'playing',
    cars:match.cars.map(car=>({...car,position:{...car.position},velocity:{...car.velocity}})),
    participants:room.slots.map(slot=>({id:slot.id,name:slot.name,bot:!!slot.isBot,team:slot.team||null})),
    projectiles:[],events:[],scores:Object.fromEntries(match.cars.map(car=>[car.id,0]))
  };
}

function createSchrottflitzerRooms(){
  const rooms=new Map();
  const members=new Map();

  function broadcast(room,msg){
    const payload=JSON.stringify({version:VERSION,...msg});
    for(const slot of room.slots)if(slot.ws&&slot.ws.readyState===1)slot.ws.send(payload);
  }
  function leave(ws,reason){
    const member=members.get(ws);if(!member)return;
    members.delete(ws);
    const room=rooms.get(member.code);if(!room)return;
    room.slots=room.slots.filter(slot=>slot.ws!==ws);
    if(!room.slots.length||room.hostDeviceId===member.deviceId){
      for(const slot of room.slots)if(slot.ws){error(slot.ws,'HOST_LEFT','The host left the room.');try{slot.ws.close();}catch{}}
      rooms.delete(room.code);return;
    }
    if(room.match){
      room.match=null;
      broadcast(room,{type:'matchEnded',reason:'aborted',result:{id:randomId('match'),mode:room.mode,arena:room.arenaId,winner:null,participants:[],results:[]}});
    }
    broadcast(room,{type:'lobby',lobby:lobbyOf(room)});
  }
  function create(ws,msg){
    if(members.has(ws))return error(ws,'INVALID','Already in a room.');
    const names=Array.isArray(msg.names)?msg.names:[msg.names||'Player 1'];
    const localHumans=Math.max(1,Math.min(2,Number(msg.localHumans)||names.length||1));
    let code=randomCode();while(rooms.has(code))code=randomCode();
    const deviceId=randomId('dev');
    const room={code,hostDeviceId:deviceId,mode:['duel','ffa','team'].includes(msg.mode)?msg.mode:'ffa',arenaId:ARENAS.has(msg.arenaId)?msg.arenaId:'schrottplatz',slots:[],match:null};
    for(let i=0;i<localHumans;i++){
      room.slots.push({id:randomId('p'),name:cleanName(names[i],'Player '+(i+1)),isBot:false,deviceId,ready:false,team:null,look:Array.isArray(msg.looks)?msg.looks[i]:null,ws});
    }
    rooms.set(code,room);members.set(ws,{code,deviceId,participantIds:room.slots.map(s=>s.id)});
    send(ws,{type:'joinedRoom',code,deviceId,participantIds:room.slots.map(s=>s.id),isHost:true,lobby:lobbyOf(room)});
  }
  function join(ws,msg){
    if(members.has(ws))return error(ws,'INVALID','Already in a room.');
    const code=String(msg.code||'').trim().toUpperCase();
    const room=rooms.get(code);if(!room)return error(ws,'ROOM_NOT_FOUND','Unknown room code.');
    if(room.match)return error(ws,'MATCH_RUNNING','The match is already running.');
    const names=Array.isArray(msg.names)?msg.names:[msg.names||'Player'];
    const localHumans=Math.max(1,Math.min(2,Number(msg.localHumans)||1));
    if(room.slots.length+localHumans>MAX_PLAYERS)return error(ws,'ROOM_FULL','The room is full.');
    const deviceId=randomId('dev');
    const added=[];
    for(let i=0;i<localHumans;i++){
      const slot={id:randomId('p'),name:cleanName(names[i],'Player '+(room.slots.length+1)),isBot:false,deviceId,ready:false,team:null,look:Array.isArray(msg.looks)?msg.looks[i]:null,ws};
      room.slots.push(slot);added.push(slot.id);
    }
    members.set(ws,{code,deviceId,participantIds:added});
    send(ws,{type:'joinedRoom',code,deviceId,participantIds:added,isHost:false,lobby:lobbyOf(room)});
    broadcast(room,{type:'lobby',lobby:lobbyOf(room)});
  }
  function setReady(ws,msg){
    const member=members.get(ws);if(!member)return error(ws,'INVALID','Join a room first.');
    const room=rooms.get(member.code);if(!room||room.match)return;
    for(const slot of room.slots)if(slot.ws===ws&&(!msg.participantId||slot.id===msg.participantId))slot.ready=msg.ready===true;
    broadcast(room,{type:'lobby',lobby:lobbyOf(room)});
  }
  function hostSettings(ws,msg){
    const member=members.get(ws);if(!member)return;
    const room=rooms.get(member.code);if(!room)return;
    if(room.hostDeviceId!==member.deviceId)return error(ws,'NOT_HOST','Only the host can change settings.');
    if(['duel','ffa','team'].includes(msg.mode))room.mode=msg.mode;
    if(ARENAS.has(msg.arenaId))room.arenaId=msg.arenaId;
    broadcast(room,{type:'lobby',lobby:lobbyOf(room)});
  }
  function startMatch(ws){
    const member=members.get(ws);if(!member)return;
    const room=rooms.get(member.code);if(!room)return;
    if(room.hostDeviceId!==member.deviceId)return error(ws,'NOT_HOST','Only the host can start.');
    if(room.slots.filter(s=>!s.isBot).length<2)return error(ws,'INVALID','Online play needs at least two participants.');
    if(room.slots.some(s=>!s.isBot&&!s.ready))return error(ws,'INVALID','All players must be ready.');
    const seed=crypto.randomInt(1,1e9);
    room.match={id:randomId('match'),seed,tick:0,cars:room.slots.map((slot,i)=>carState(slot.id,i)),inputs:new Map()};
    const snap=snapshotOf(room);
    broadcast(room,{type:'matchStarted',matchId:room.match.id,seed,mode:room.mode,arenaId:room.arenaId,participants:snap.participants,snapshot:snap});
  }
  function input(ws,msg){
    const member=members.get(ws);if(!member)return;
    const room=rooms.get(member.code);if(!room?.match)return;
    if(!member.participantIds.includes(msg.participantId))return;
    room.match.inputs.set(msg.participantId,msg.input||{});
  }
  function tick(){
    for(const room of rooms.values()){
      if(!room.match)continue;
      room.match.tick++;
      for(const car of room.match.cars){
        const input=room.match.inputs.get(car.id)||{};
        const throttle=Math.max(-1,Math.min(1,Number(input.throttle)||0));
        const steer=Math.max(-1,Math.min(1,Number(input.steer)||0));
        car.heading+=steer*0.04;
        car.velocity.x=Math.sin(car.heading)*throttle*8;
        car.velocity.z=Math.cos(car.heading)*throttle*8;
        car.position.x+=car.velocity.x/60;
        car.position.z+=car.velocity.z/60;
        car.steering=steer;
      }
      broadcast(room,{type:'snapshot',snapshot:snapshotOf(room)});
    }
  }
  function handle(ws,raw){
    let msg;try{msg=JSON.parse(String(raw));}catch{return error(ws,'INVALID','Invalid JSON.');}
    if(!msg||msg.version!==VERSION||typeof msg.type!=='string')return error(ws,'INVALID','Unsupported protocol.');
    if(msg.type==='createRoom')return create(ws,msg);
    if(msg.type==='joinRoom')return join(ws,msg);
    if(msg.type==='setReady')return setReady(ws,msg);
    if(msg.type==='hostSettings')return hostSettings(ws,msg);
    if(msg.type==='startMatch')return startMatch(ws);
    if(msg.type==='input')return input(ws,msg);
    if(msg.type==='ping')return send(ws,{type:'pong',clientTime:Number(msg.clientTime)||0,serverTime:Date.now()});
    if(msg.type==='leaveRoom')return leave(ws);
    if(msg.type==='rematchVote')return;
    error(ws,'INVALID','Unknown message.');
  }
  return {rooms,members,handle,leave,tick};
}

module.exports={createSchrottflitzerRooms,VERSION};
