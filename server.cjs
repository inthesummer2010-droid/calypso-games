'use strict';
const Unlocks=require('./arcade-unlocks.js');
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib');
const {WebSocketServer}=require('ws'),QRCode=require('qrcode'),{Rally}=require('./arcade.js'),{Model:SnakeModel,DEFAULTS:SnakeDefaults}=require('./snake.js'),{TowerDefense}=require('./bonus-games.js'),{Model:MinigolfModel}=require('./minigolf.js');
const {createSocial}=require('./social-server.cjs');
const {createPortalStore}=require('./portal-store.cjs');
const {createPortalApi}=require('./portal-api.cjs');
const PortalCatalog=require('./portal-catalog.js');
const {attachSchrottflitzer}=require('./schrottflitzer-server.cjs');
const {createQaApi}=require('./qa-api.cjs');
const {Model:SalvageModel}=require('./neon-salvage-model.js');
const SalvageChallenges=require('./neon-salvage-challenges.js');
const {isIP}=require('node:net');
function addressKey(value){
  if(typeof value!=='string')return 'unknown';
  const address=value.trim();if(isIP(address)===4)return address;
  if(isIP(address)===6){const canonical=new URL('http://['+address.split('%')[0]+']/').hostname.slice(1,-1),mapped=canonical.match(/^::ffff:([0-9a-f]+):([0-9a-f]+)$/);if(mapped){const high=parseInt(mapped[1],16),low=parseInt(mapped[2],16);return [high>>8,high&255,low>>8,low&255].join('.');}return canonical;}
  return 'unknown';
}
function capacityLimit(value,fallback){if(value===undefined)return fallback;const limit=Number(value);if(!Number.isSafeInteger(limit)||limit<1)throw new RangeError('Online address capacity must be a positive integer');return limit;}
// Public Render services are reached through its Cloudflare/load-balancer edge.
// Trust forwarding data only there; direct/local servers always use the socket.
function clientAddress(req,trustRender=process.env.RENDER==='true'&&process.env.NODE_ENV==='production'){
  if(trustRender){const cf=req.headers['cf-connecting-ip'];if(typeof cf==='string'&&isIP(cf.trim()))return addressKey(cf);const forwarded=req.headers['x-forwarded-for'];if(typeof forwarded==='string'&&forwarded.length<=1024){const last=forwarded.split(',').at(-1).trim();if(isIP(last))return addressKey(last);}}
  return addressKey(req.socket.remoteAddress);
}
const CODE=/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/,TOKEN=/^[a-f0-9]{48}$/;
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const randomCode=()=>Array.from({length:6},()=>alphabet[crypto.randomInt(alphabet.length)]).join('');
const token=()=>crypto.randomBytes(24).toString('hex');
const GAME_TYPES=new Set(['rally','snake','tower','minigolf','salvage','arena-catch','arena-zombie','arena-boss']);
// Auftrag 2026-007 A: Wer mehr als 128 KB ungesendete Daten staut (z. B. Ping-Flut, liest nicht), wird getrennt.
const MAX_BUFFERED_BYTES=128*1024;
const COMPRESSIBLE_MIME=/^(?:text\/(?:html|css|javascript|plain)|application\/json|application\/octet-stream|image\/svg\+xml)(?:;|$)/;
const BROTLI_OPTS={params:{[zlib.constants.BROTLI_PARAM_QUALITY]:5,[zlib.constants.BROTLI_PARAM_MODE]:zlib.constants.BROTLI_MODE_TEXT}};
function pickEncoding(req){
  const raw=String(req.headers['accept-encoding']||'').toLowerCase();if(!raw)return null;
  const weights=new Map();
  for(const part of raw.split(',')){
    const [enc,...params]=part.trim().split(';');if(!enc)continue;
    let q=1;for(const p of params){const m=p.trim().match(/^q=([0-9.]+)$/);if(m)q=Number(m[1]);}
    if(Number.isFinite(q))weights.set(enc.trim(),q);
  }
  const br=weights.get('br')||0,gz=weights.get('gzip')||0;
  return br>0&&br>=gz?'br':gz>0?'gzip':null;
}
function weakEtag(stat){return `W/"${stat.size.toString(16)}-${Math.trunc(stat.mtimeMs).toString(16)}"`;}
function etagMatches(header,etag){
  if(typeof header!=='string'||!header.trim())return false;
  if(header.trim()==='*')return true;
  const norm=t=>t.trim().replace(/^W\//,''),target=norm(etag);
  return header.split(',').some(part=>norm(part)===target);
}
function compressBuffer(buf,enc){
  return new Promise((resolve,reject)=>{
    const cb=(err,out)=>err?reject(err):resolve(out);
    if(enc==='br')zlib.brotliCompress(buf,BROTLI_OPTS,cb);
    else zlib.gzip(buf,{level:6},cb);
  });
}

// Rally and Snake keep their original models on the server. Ultimate Arena
// keeps the original browser state machine authoritative; this server only
// relays its inputs and snapshots so the browser still renders the real game.
class SnakeDuel {
  constructor({random=Math.random,onSound=()=>{}}={}){this.random=random;this.w=1100;this.h=650;this.phase='menu';this.winner=null;this.result=null;this.model=new SnakeModel({...SnakeDefaults,multiplayer:1},{random,onSound:(name,player)=>onSound(({collect:'snake_eat',golden:'snake_bonus',combo:'snake_combo',gameover:'snake_end'})[name]||name,player),onRoundEnd:()=>{}});}
  start(){this.model.start();this.model.countdown=0;this.model.state='playing';this.phase='playing';this.winner=null;this.result=null;}
  pause(){if(this.phase==='playing'){this.phase='paused';this.model.state='paused';}}
  resume(){if(this.phase==='paused'){this.phase='playing';this.model.resume();}}
  update(dt,inputs=[]){if(this.phase!=='playing')return;inputs.forEach((v,i)=>{if(v?.dir)this.model.setDirection(i+1,v.dir);});this.model.frame(dt);if(this.model.state==='gameover'){this.phase='over';const scores=this.model.snakes.map(s=>s.score||0);this.winner=scores[0]===scores[1]?null:scores[0]>scores[1]?0:1;this.result=this.winner===null?'draw':'won';}}
  snapshot(){const m=this.model;return {w:this.w,h:this.h,cols:44,rows:26,theme:m.settings.theme,settings:{...m.settings},snakes:m.snakes.map(s=>({positions:s.positions.map(p=>[p[0],p[1]]),direction:s.direction,lastDirection:s.lastDirection,dead:s.dead,score:s.score||0,base:s.base,head:s.head,border:s.border,gulp:s.gulp||0,tongue:s.tongue||0})),food:m.food?{position:[...m.food.position],bonus:!!m.food.bonus,phase:m.food.phase||0,color:m.food.color}:null,bonusFood:m.bonusFood?{position:[...m.bonusFood.position],bonus:true,phase:m.bonusFood.phase||0,color:m.bonusFood.color}:null,obstacles:m.obstacles.map(p=>[p[0],p[1]]),particles:m.particles.map(p=>({...p})),texts:m.texts.map(p=>({...p})),leaves:m.leaves.map(p=>({...p})),scores:m.snakes.length?m.snakes.map(s=>s.score||0):[0,0],elapsed:m.duration||0,winner:this.winner,result:this.result,state:m.state};}
}

// Tower co-op runs the existing TowerDefense model. Both players send small,
// validated actions; the server owns gold, waves, enemy movement and damage.
class TowerCoop {
  constructor(options={}){this.phase='menu';this.w=900;this.h=600;this.winner=null;this.result=null;this.model=new TowerDefense({random:options.random||Math.random,stats:()=>({tower_games:30}),map:'meadow',challengeId:'balanced',onSound:options.onSound,onRoundEnd:r=>{this.phase='over';this.result=r.won?'won':'lost';}});}
  start(){this.model.start();this.phase='playing';this.winner=null;this.result=null;}
  pause(){if(this.phase==='playing'){this.phase='paused';this.model.pause();}}
  resume(){if(this.phase==='paused'){this.phase='playing';this.model.resume();}}
  action(msg){if(this.phase!=='playing'||!msg||typeof msg!=='object')return false;const m=this.model;
    if(msg.action==='select'&&typeof msg.tower==='string'&&m.loadout.includes(msg.tower)){m.selectType(msg.tower);return true;}
    if(msg.action==='place'&&Number.isFinite(msg.x)&&Number.isFinite(msg.y)&&msg.x>=0&&msg.x<=this.w&&msg.y>=0&&msg.y<=this.h)return m.placeAt(msg.x,msg.y);
    if(msg.action==='wave')return m.startWave();
    if(msg.action==='sell')return m.sell();
    return false;
  }
  update(dt){if(this.phase!=='playing')return;this.model.update(dt);if(this.model.phase==='won'||this.model.phase==='over'){this.phase='over';this.result=this.model.phase==='won'?'won':'lost';}}
  snapshot(){const m=this.model,cleanEnemy=e=>({type:e.type,x:e.x,y:e.y,hp:e.hp,maxHp:e.maxHp,progress:e.progress,slow:e.slow||0,markTime:e.markTime||0,hit:e.hit||0,healthReveal:e.healthReveal||0,dead:!!e.dead,poisonTime:e.poisonTime||0}),cleanTower=t=>({x:t.x,y:t.y,spot:m.spots.indexOf(t.spot),type:t.type,level:t.level,cooldown:t.cooldown,shots:t.shots,flash:t.flash,invested:t.invested,fusionTypes:t.fusionTypes||null});
    return {w:this.w,h:this.h,scores:[m.score,m.gold],elapsed:m.time||0,winner:null,result:this.result,state:m.phase,phase:m.phase,mapId:m.mapId,challengeId:m.challengeId,loadout:[...m.loadout],selectedType:m.selectedType,selectedTower:m.selectedTower?m.towers.indexOf(m.selectedTower):-1,wave:m.wave,maxWaves:m.maxWaves,waveActive:m.waveActive,gold:m.gold,lives:m.lives,score:m.score,kills:m.kills,built:m.built,upgrades:m.upgrades,sold:m.sold,bosses:m.bosses,morphs:m.morphs,maxGold:m.maxGold,maxTowerTypes:m.maxTowerTypes,specialHits:m.specialHits,message:m.message,endless:m.endless,path:m.path.map(p=>({...p})),spots:m.spots.map(p=>({...p})),towers:m.towers.map(cleanTower),enemies:m.enemies.filter(e=>!e.dead).map(cleanEnemy),projectiles:m.projectiles.slice(-100).map(p=>({x:p.x,y:p.y,originX:p.originX,originY:p.originY,type:p.type,color:p.color,age:p.age,targetX:p.target?.x,targetY:p.target?.y,fusionTypes:p.fusionTypes||null})),effects:m.effects.slice(-80).map(e=>({...e})),particles:m.particles.slice(-180).map(p=>({...p}))};
  }
}

// The online cup runs the very same model as the local cup. Only the active
// player may send one shot; balls, penalties, turn order and results stay here.
class MinigolfDuel {
  constructor(options={}){this.phase='menu';this.w=900;this.h=600;this.winner=null;this.result=null;this.options=options;this.model=new MinigolfModel({players:2,courseCount:9,onSound:options.onSound,onEnd:r=>{options.onSound?.('win',r.winner);this.phase='over';this.winner=r.winner;this.result=r.winners.length>1?'draw':'won';options.onRoundEnd?.(r);}});}
  configurePlayers(count){if(!Number.isInteger(count)||count<2||count>4)return false;this.model.players=count;return true;}
  start(){this.model.start();this.phase='playing';this.winner=null;this.result=null;}
  pause(){if(this.phase==='playing'){this.phase='paused';this.model.pause();}}
  resume(){if(this.phase==='paused'){this.phase='playing';this.model.resume();}}
  action(msg,slot){
    if(this.phase!=='playing'||this.model.phase!=='playing'||!msg||msg.action!=='putt'||slot!==this.model.player||!Number.isSafeInteger(msg.turnId)||msg.turnId!==this.model.turnId||!Array.isArray(msg.aim)||msg.aim.length!==2||!msg.aim.every(n=>Number.isFinite(n)&&Math.abs(n)<=1.00001)||!Number.isFinite(msg.power)||msg.power<0||msg.power>1)return false;
    const length=Math.hypot(...msg.aim);if(length<.99||length>1.01)return false;
    return this.model.putt(msg.aim,msg.power,msg.turnId);
  }
  update(dt){if(this.phase!=='playing')return;this.model.update(dt);if(this.model.phase==='over')this.phase='over';}
  snapshot(){const m=this.model,s=m.snapshot();return {...s,w:this.w,h:this.h,state:m.phase,scores:m.turns.map((row,i)=>row.reduce((sum,n)=>sum+n,0)+(m.balls[i]?.sunk?0:m.balls[i]?.strokes||0)),elapsed:m.time,winner:this.winner,result:this.result,roundResult:s.result};}
}

// Both pilots send controls only. The same local Duo model owns shared score,
// wave revives, pickups, hits and the final result on the room server.
class SalvageCoop {
  constructor(options={}){
    this.options=options;this.w=1280;this.h=640;this.phase='menu';this.winner=null;this.result=null;this.events=[];this.eventSeq=0;
    this.players=options.players===1?1:2;this.salvageMode=options.salvageMode==='challenge'?'challenge':'arcade';this.challengeId=this.salvageMode==='challenge'?options.challengeId:null;
    this.makeModel();
  }
  makeModel(){this.model=new SalvageModel({width:this.w,height:this.h,mode:this.salvageMode==='challenge'?'challenge':'survival',challengeId:this.challengeId,players:this.players,random:this.options.random||Math.random});}
  configurePlayers(count){if(![1,2].includes(count))return false;if(this.players!==count){this.players=count;this.makeModel();}return true;}
  start(){this.model.start();this.phase='playing';this.winner=null;this.result=null;this.events=[];this.eventSeq=0;}
  pause(){if(this.phase==='playing'){this.phase='paused';this.model.pause();}}
  resume(){if(this.phase==='paused'){this.phase='playing';this.model.resume();}}
  update(dt,inputs=[]){
    if(this.phase!=='playing')return;
    const controls=Array.from({length:this.players},(_,index)=>{
      const input=inputs[index];
      // A release/press pair may arrive entirely between simulation steps.
      // Apply that validated input edge without advancing world time twice.
      if(input?.novaReleased===true||input?.novaPulse===true)this.model.actors[index]._novaHeld=false;
      return {
        turn:Number.isFinite(input?.turn)?Math.max(-1,Math.min(1,input.turn)):0,
        thrust:Number.isFinite(input?.thrust)?Math.max(0,Math.min(1,input.thrust)):0,
        brake:input?.brake===true,fire:input?.fire===true||input?.firePulse===true,nova:input?.nova===true||input?.novaPulse===true
      };
    });
    this.model.update(dt,controls[0],controls[1]);
    for(const event of this.model.drainEvents()){
      this.events.push({...event,id:++this.eventSeq});
      this.options.onSound?.(event.type,event.playerIndex?event.playerIndex-1:undefined);
    }
    this.events=this.events.slice(-64);
    if(this.model.phase==='over'){
      this.phase='over';this.result=this.model.challenge?.status==='completed'?'won':'lost';
      this.options.onRoundEnd?.({score:this.model.score,kills:this.model.kills,wave:this.model.wave,survived:this.model.time,completed:this.model.challenge?.status==='completed'});
    }
  }
  snapshot(){
    const m=this.model;
    const pick=(body,keys)=>Object.fromEntries(keys.filter(key=>body[key]!==undefined).map(key=>[key,body[key]]));
    const bodyKeys=['id','x','y','vx','vy','r','angle'];
    const cleanShip=body=>pick(body,['x','y','vx','vy','r','angle']);
    return {
      w:this.w,h:this.h,mode:m.mode,players:this.players,phase:this.phase,state:this.phase,
      scores:Array(this.players).fill(m.score),elapsed:m.time,winner:null,result:this.result,
      worldScale:m.worldScale,score:m.score,kills:m.kills,ufokills:m.ufokills,wave:m.wave,time:m.time,
      challenge:m.challenge?SalvageChallenges.snapshot(m):null,
      actors:m.actors.map(actor=>({...pick(actor,['playerIndex','alive','lives','invulnerable','spreadTime','burstTime','shieldTime','rapidTime','railgunTime','laserTime','laserCharge','novaCharge']),ship:cleanShip(actor.ship)})),
      asteroids:m.asteroids.map(body=>pick(body,[...bodyKeys,'spin','tier','explosive'])),
      bullets:m.bullets.map(body=>pick(body,[...bodyKeys,'life','kind','playerIndex'])),
      powerups:m.powerups.map(body=>pick(body,['id','type','x','y','r'])),
      drones:m.drones.map(body=>pick(body,[...bodyKeys,'telegraph','aimAngle','shotCooldown','targetPlayerIndex','variant'])),
      enemyBullets:m.enemyBullets.map(body=>pick(body,[...bodyKeys,'life','targetPlayerIndex'])),
      beams:(m.beams||[]).map(body=>pick(body,['id','x','y','angle','length','r','life','duration','playerIndex','kind'])),
      mines:(m.mines||[]).map(body=>pick(body,[...bodyKeys,'armTime','life','variant'])),
      gravityWells:m.gravityWells.map(body=>pick(body,['id','x','y','r','coreR','life','duration','playerIndex'])),
      enemyWarning:m.enemyWarning?pick(m.enemyWarning,['x','y','r','duration','timeLeft']):null,
      base:pick(m.base,['x','y','r']),events:this.events.map(event=>({...event}))
    };
  }
}

// Online Arena uses the original browser game as the authority. The server
// only relays inputs and snapshots, so it cannot drift into a second clone.
class OriginalArenaRelay {
  constructor(mode,options={}){
    this.options=options;this.lastAudioId=0;this.mode=mode;this.w=1920;this.h=1080;this.phase='menu';this.latest=null;
    this.inputs=[{axis:0,target:null,dx:0,dy:0,dir:null,fire:false},{axis:0,target:null,dx:0,dy:0,dir:null,fire:false}];
    this.winner=null;this.result=null;
  }
  start(){this.lastAudioId=0;this.phase='playing';this.latest=null;this.winner=null;this.result=null;this.inputs=[{axis:0,target:null,dx:0,dy:0,dir:null,fire:false},{axis:0,target:null,dx:0,dy:0,dir:null,fire:false}];}
  pause(){if(this.phase==='playing')this.phase='paused';}
  resume(){if(this.phase==='paused')this.phase='playing';}
  update(_dt,inputs=[]){if(this.phase!=='playing')return;for(let i=0;i<2;i++)if(inputs[i])this.inputs[i]={...this.inputs[i],...inputs[i]};}
  setSnapshot(snapshot){
    if(!snapshot||typeof snapshot!=='object'||snapshot.w!==this.w||snapshot.h!==this.h||!Array.isArray(snapshot.players)||snapshot.players.length!==2||!Array.isArray(snapshot.scores)||snapshot.scores.length!==2)return false;
    // The wire-size cap does not bound nesting. Check every retained field
    // iteratively before cloning or later wrapping it in a room broadcast.
    let safe;try{
      const pending=[[snapshot,0]];let visited=0;
      while(pending.length){
        const [value,depth]=pending.pop();if(depth>32||++visited>65536)return false;
        if(value!==null&&typeof value==='object')for(const key of Object.keys(value)){
          if(pending.length+visited>=65536)return false;
          pending.push([value[key],depth+1]);
        }
      }
      safe=JSON.parse(JSON.stringify(snapshot));
    }catch{return false;}
    const allowed=new Set(['start','pause','resume','arena_power','arena_weapon','arena_point','arena_boss','arena_tag','damage','win','gameover','salvage_enemy']);safe.audioEvents=(Array.isArray(safe.audioEvents)?safe.audioEvents:[]).filter(e=>e&&Number.isSafeInteger(e.id)&&e.id>0&&e.id<=1e9&&allowed.has(e.name)).slice(-16);for(const e of safe.audioEvents)if(e.id>this.lastAudioId)this.options.onSound?.(e.name);this.lastAudioId=Math.max(this.lastAudioId,...safe.audioEvents.map(e=>e.id));safe.mode=this.mode;safe.modeIndex=Number.isInteger(safe.modeIndex)?safe.modeIndex:(this.mode==='arena-catch'?0:this.mode==='arena-boss'?4:2);safe.inputs=this.inputs.map(v=>({...v}));this.latest=safe;
    if(safe.state==='GAME_OVER'){this.phase='over';this.winner=[0,1].includes(safe.winner)?safe.winner:null;this.result=['won','lost','draw'].includes(safe.result)?safe.result:null;}return true;
  }
  snapshot(){if(this.latest)return {...this.latest,inputs:this.inputs.map(v=>({...v}))};return {w:this.w,h:this.h,mode:this.mode,modeIndex:this.mode==='arena-catch'?0:this.mode==='arena-boss'?4:2,mapIndex:0,players:[],scores:[0,0],elapsed:0,catcher:-1,orb:{x:this.w/2,y:this.h/2},powerups:[],weapons:[],projectiles:[],attacks:[],boss:null,zombies:[],winner:null,result:null,state:'PLAYING',inputs:this.inputs.map(v=>({...v}))};}
}

function createGame(type,options={}){if(type==='snake')return new SnakeDuel(options);if(type==='tower')return new TowerCoop(options);if(type==='minigolf')return new MinigolfDuel(options);if(type==='salvage')return new SalvageCoop(options);if(type.startsWith('arena-'))return new OriginalArenaRelay(type,options);return new Rally(options);}
function publicUrl(value,local=false){const u=new URL(value);if(u.username||u.password||u.search||u.hash||!['https:',...(local?['http:']:[])].includes(u.protocol))throw Error('Use an HTTPS public URL without credentials, query or fragment.');return u;}

class Rooms {
  constructor({now=()=>Date.now(),send=(ws,msg,payload)=>ws.send(typeof payload==='string'?payload:JSON.stringify(msg)),maxRooms=100,maxRoomsPerAddress=8,roomMs=30*60e3,reconnectMs=30e3,siteUrl='https://calypso-games.onrender.com/',rankingsAvailable=()=>false,saveSalvageRun=async()=>({ok:false}),saveOnlineResult=async()=>({ok:false})}={}){
    Object.assign(this,{now,send,maxRooms,roomMs,reconnectMs,siteUrl,rankingsAvailable,saveSalvageRun,saveOnlineResult});this.rooms=new Map();this.members=new Map();this.pendingRankings=new Set();
    this.maxRoomsPerAddress=capacityLimit(maxRoomsPerAddress,8);
  }
  error(ws,code){this.send(ws,{type:'error',code});}
  player(ws){const at=this.members.get(ws);return at&&{room:at.room,slot:at.slot,p:at.room.players[at.slot]};}
  visibleCosmetics(p){const g=p?.cosmeticGrant,ws=p?.ws;return g&&ws&&g.ws===ws&&g.code===ws.socialCode&&g.hash===ws.socialTokenHash&&g.generation===ws.socialAuthGeneration&&g.validUntil>this.now()&&ws.socialExpiresAt>this.now()?Unlocks.normalize(p.cosmetics):Unlocks.normalize(null);}
  applyCosmetics(p,allowed){p.cosmetics=Object.fromEntries(Object.entries(Unlocks.normalize(p.requestedCosmetics)).map(([game,id])=>[game,Array.isArray(allowed?.[game])&&allowed[game].includes(id)?id:'classic']));}
  async refreshCosmetics(ws,force=false){
    const at=this.player(ws);if(!at)return;const {room:r,p}=at;
    if(force){p.cosmeticRevision=(p.cosmeticRevision||0)+1;p.cosmeticGrant=null;p.cosmeticCheckedAt=0;}
    if(!ws.socialCode||!ws.socialTokenHash||!(ws.socialExpiresAt>this.now())){p.cosmeticGrant=null;p.cosmeticRetryAt=0;p.cosmetics=Unlocks.normalize(null);return;}
    if(p.cosmeticPending){if(force)p.cosmeticRetry=true;return;}
    if(!force&&p.cosmeticCheckedAt!==undefined&&this.now()-p.cosmeticCheckedAt<5000){if(p.cosmeticGrant)this.applyCosmetics(p,p.cosmeticAllowed);return;}
    const stamp=[ws.socialCode,ws.socialTokenHash,ws.socialAuthGeneration,p.cosmeticRevision||0],current=()=>{const a=this.player(ws);return ws.readyState===1&&a?.room===r&&a.p===p&&p.ws===ws&&stamp[0]===ws.socialCode&&stamp[1]===ws.socialTokenHash&&stamp[2]===ws.socialAuthGeneration&&stamp[3]===(p.cosmeticRevision||0)&&ws.socialExpiresAt>this.now();};
    p.cosmeticPending=true;p.cosmeticCheckedAt=this.now();p.cosmeticRetryAt=0;
    try{const allowed=await this.resolveCosmeticAccess?.(ws);if(!current())return;p.cosmeticAllowed=allowed;p.cosmeticGrant={ws,code:stamp[0],hash:stamp[1],generation:stamp[2],validUntil:this.now()+30000};p.cosmeticCheckedAt=this.now();this.applyCosmetics(p,allowed);this.broadcast(r);}
    catch{if(current()){p.cosmeticGrant=null;p.cosmeticRetryAt=this.now()+20000;p.cosmetics=Unlocks.normalize(null);this.broadcast(r);}}
    finally{p.cosmeticPending=false;if(p.cosmeticRetry){p.cosmeticRetry=false;const next=p.ws;if(next&&this.player(next)?.p===p)this.refreshCosmetics(next,true);}}
  }
  invalidateCosmetics(){for(const r of this.rooms.values()){for(const p of r.players)if(p){p.cosmeticRevision=(p.cosmeticRevision||0)+1;p.cosmeticGrant=null;p.cosmeticCheckedAt=0;if(p.ws)this.refreshCosmetics(p.ws,true);}this.broadcast(r);}}
  snapshot(r){const game=r.game.snapshot? r.game.snapshot() : {w:600,h:800,paddles:[...r.game.paddles],ball:{...r.game.ball},scores:[...r.game.scores],wait:r.game.wait||0,hits:r.game.hits||0,longest:r.game.longest||0,elapsed:r.game.elapsed||0,winner:r.phase==='over'?r.game.winner:null};return {type:'state',v:1,code:r.code,gameType:r.gameType,capacity:r.capacity,visibility:r.visibility,requiredPlayers:r.requiredPlayers,round:r.round,phase:r.phase,profileRanking:r.rankingStatus||'private',countdown:Math.max(0,Math.ceil((r.countdown-this.now())/1000)),remaining:Math.max(0,Math.ceil((r.expires-this.now())/1000)),players:r.players.map(p=>p?{connected:!!p.ws,ready:p.ready,away:p.away,reconnect:p.ws?0:Math.max(0,Math.ceil((this.reconnectMs-this.now()+p.disconnectedAt)/1000)),name:p.name,vote:p.vote,cosmetics:this.visibleCosmetics(p)}:null),game,events:r.events.slice(-16),...(r.gameType==='salvage'?{salvage:{...r.salvage,votes:r.players.map(p=>p?{...p.salvageVote}:null)},ranking:{available:this.rankingsAvailable()===true,sharing:r.players.map(p=>p?.shareResult===true),status:r.rankingStatus||'private'}}:{})};}
  broadcast(r){const s=this.snapshot(r),payload=JSON.stringify(s);r.lastBroadcast=payload;for(const p of r.players)if(p?.ws)this.send(p.ws,s,payload);}
  // Takt-Broadcast (30 Hz): im Spiel immer, in Lobby/Pause/Ergebnis nur, wenn sich der Zustand geaendert hat.
  broadcastTick(r){if(['playing','countdown'].includes(r.phase))return this.broadcast(r);const s=this.snapshot(r),payload=JSON.stringify(s);if(payload===r.lastBroadcast)return;r.lastBroadcast=payload;for(const p of r.players)if(p?.ws)this.send(p.ws,s,payload);}
  newPlayer(ws,slot=0,game='rally'){return {ws,token:token(),name:`Spieler ${slot+1}`,vote:game,cosmetics:Unlocks.normalize(null),shareResult:false,salvageVote:{mode:'arcade',challengeId:null},ready:false,away:false,disconnectedAt:0,input:{axis:0,target:null,dx:0,dy:0,dir:null,fire:false},seq:-1,inputAt:0};}
  createRoomGame(r){return createGame(r.gameType,{players:r.capacity,salvageMode:r.salvage?.mode,challengeId:r.salvage?.challengeId,onSound:(name,player)=>{r.events.push({id:++r.eventSeq,name,player});r.events=r.events.slice(-16);},onRoundEnd:result=>this.finishRound(r,result)});}
  finishRound(r,result={}){
    r.phase='over';r.players.forEach(p=>{if(p)p.ready=false;});
    const run=r.profileRun;if(!run||run.submitted)return;run.submitted=true;
    if(!run.members.length){r.rankingStatus='private';return;}
    const m=r.game.model||r.game,snapshot=r.game.snapshot?.()||{},game=r.gameType.startsWith('arena-')?'arena':r.gameType;
    let config={players:r.players.filter(Boolean).length,mode:'online'},results=[];
    if(game==='salvage'){config={players:m.players,mode:m.mode,challengeId:m.challenge?.id||null};results=[{score:m.score,challenge:m.challenge?SalvageChallenges.snapshot(m):null}];}
    else if(game==='minigolf'){config.holes=m.courseCount;results=r.players.map((p,i)=>({...m.result,playerIndex:i}));}
    else if(game==='rally'){config.difficulty=0;results=r.players.map((p,i)=>({score:r.game.scores[i],opponent:r.game.scores[1-i]}));}
    else if(game==='snake'){config.mode='online';config.speed=m.settings.speed;config.walls=m.settings.walls;config.obstacles=m.settings.obstacles;config.bonus=m.settings.bonus;results=m.snakes.map(p=>({score:p.score}));}
    else if(game==='tower'){config.map=m.mapId;config.challengeId=m.challengeId;config.endless=!!m.endless;results=[{score:m.score,won:m.phase==='won',waves:m.wave,elapsed:m.time}];}
    else {config.mode=r.gameType;config.map=snapshot.mapIndex||0;results=(snapshot.scores||[0,0]).map(score=>({score,seconds:snapshot.elapsed,won:r.game.result==='won'}));}
    const entry={id:run.id,game,config,members:run.members,elapsedMs:Math.max(100,Math.round((m.time||r.game.elapsed||snapshot.elapsed||(this.now()-run.started)/1000)*1000)),results};
    r.rankingStatus='pending';const pending=Promise.resolve().then(()=>this.saveOnlineResult?.(entry)).then(saved=>{
      if(r.profileRun!==run)return;for(const p of r.players)if(p?.ws)this.refreshCosmetics(p.ws,true);r.personalBests=new Map((saved?.results||[]).filter(x=>x.code).map(x=>[x.code,x]));for(const p of r.players)if(p?.ws)this.sendPersonalBest(p.ws);r.rankingStatus=saved?.ok?(saved.results?.length?'saved':'notranked'):'unavailable';if(this.rooms.get(r.code)===r)this.broadcast(r);
    }).catch(()=>{if(r.profileRun===run)r.rankingStatus='unavailable';}).finally(()=>this.pendingRankings.delete(pending));this.pendingRankings.add(pending);
  }
  sendPersonalBest(ws){const member=this.player(ws);if(!member||member.room.phase!=='over'||!ws.socialCode||!(ws.socialExpiresAt>this.now()))return;const b=member.room.personalBests?.get(ws.socialCode);if(b)this.send(ws,{type:'personal-best',round:member.room.round,category:b.category,value:b.value,previousValue:b.previousValue,improved:b.improved});}
  ranking(ws,shareResult){const a=this.player(ws);if(!a)return this.error(ws,'not_joined');const r=a.room;
    if(r.gameType!=='salvage'||typeof shareResult!=='boolean'||shareResult&&!['lobby','over'].includes(r.phase))return this.error(ws,'invalid_action');
    r.readyRevision=(r.readyRevision||0)+1;a.p.shareResult=shareResult;if(!shareResult&&r.rankingRun&&!r.rankingRun.submitted)r.rankingRun.sharing[a.slot]=false;
    if(['lobby','over'].includes(r.phase)){r.players.forEach(p=>{if(p)p.ready=false;});r.rankingStatus='private';}this.broadcast(r);
  }
  salvageOptions(ws,mode,challengeId){const a=this.player(ws);if(!a)return this.error(ws,'not_joined');const r=a.room;
    if(r.gameType!=='salvage'||!['lobby','over'].includes(r.phase)||!['arcade','challenge'].includes(mode)||(mode==='challenge'?!SalvageChallenges.get(challengeId):challengeId!==null&&challengeId!==undefined))return this.error(ws,'invalid_action');
    r.readyRevision=(r.readyRevision||0)+1;a.p.salvageVote={mode,challengeId:mode==='challenge'?challengeId:null};r.players.forEach(p=>{if(p)p.ready=false;});
    const occupied=r.players.filter(Boolean),v=a.p.salvageVote;
    if(occupied.every(p=>p.ws&&p.salvageVote.mode===v.mode&&p.salvageVote.challengeId===v.challengeId)){
      r.salvage={...v};r.game=this.createRoomGame(r);r.phase='lobby';r.rankingStatus='private';r.rankingRun=null;r.events=[];
    }this.broadcast(r);
  }
  joined(ws,r,slot){const p=r.players[slot];this.members.set(ws,{room:r,slot});const invite=new URL(this.siteUrl);invite.pathname='/room/'+encodeURIComponent(r.code);invite.search='';invite.hash='';this.send(ws,{type:'joined',v:1,code:r.code,game:r.gameType,slot,token:p.token,invite:invite.href,name:p.name});this.broadcast(r);}
  validCapacity(game,capacity){return Number.isInteger(capacity)&&capacity>=(game==='salvage'?1:2)&&capacity<=(game==='minigolf'?4:2);}
  create(ws,game='rally',options={}){if(this.player(ws))return this.error(ws,'already_joined');const creatorAddress=addressKey(ws.clientAddress);if(this.rooms.size>=this.maxRooms)return this.error(ws,'busy');if([...this.rooms.values()].filter(r=>r.creatorAddress===creatorAddress).length>=this.maxRoomsPerAddress)return this.error(ws,'address_busy');if(!GAME_TYPES.has(game))return this.error(ws,'invalid_game');const capacity=options.capacity??(game==='minigolf'?4:2);if(!this.validCapacity(game,capacity)||options.visibility!==undefined&&!['private','public'].includes(options.visibility))return this.error(ws,'invalid_game');let code;do{code=randomCode();}while(this.rooms.has(code));
    const r={code,gameType:game,capacity,visibility:options.visibility||'private',allowFriendJoin:options.allowFriendJoin===true,requiredPlayers:options.capacity!==undefined||options.visibility==='public'?capacity:null,players:[this.newPlayer(ws,0,game),...Array(game==='minigolf'?3:capacity-1).fill(null)],round:0,phase:'lobby',expires:this.now()+this.roomMs,countdown:0,events:[],eventSeq:0};
    if(game==='salvage'){const mode=options.salvageMode||'arcade',challengeId=options.challengeId??null;if(!['arcade','challenge'].includes(mode)||(mode==='challenge'?!SalvageChallenges.get(challengeId):challengeId!==null))return this.error(ws,'invalid_game');r.salvage={mode,challengeId};r.players[0].salvageVote={...r.salvage};r.players[0].shareResult=options.shareResult===true;r.rankingStatus='private';}r.game=this.createRoomGame(r);
    // Retained rooms stay charged to their creator through disconnect/resume.
    // Counting this bounded map also releases the allowance on every destroy path.
    r.creatorAddress=creatorAddress;this.rooms.set(code,r);this.joined(ws,r,0);
  }
  join(ws,code){if(this.player(ws))return this.error(ws,'already_joined');if(typeof code!=='string'||!CODE.test(code))return this.error(ws,'invalid_code');const r=this.rooms.get(code);if(!r||r.expires<=this.now())return this.error(ws,'not_found');const slot=r.players.findIndex((p,i)=>!p&&i<(r.capacity||r.players.length));if(slot<0)return this.error(ws,'full');if(r.gameType==='minigolf'&&!['lobby','over'].includes(r.phase))return this.error(ws,'already_started');r.players[slot]=this.newPlayer(ws,slot,r.gameType);if(r.gameType==='salvage')r.players[slot].salvageVote={...r.salvage};if(['minigolf','salvage'].includes(r.gameType))r.players.forEach(p=>{if(p)p.ready=false;});this.joined(ws,r,slot);}
  profilePrivacy(code,visible,name){for(const r of this.rooms.values())for(const p of r.players)if(p?.profileCode===code){p.hiddenProfile=!visible;if(name)p.name=name;if(p.ws){p.ws.socialPublic=visible;if(name)p.ws.socialName=name;}}}
  publicRooms(game,capacity){return [...this.rooms.values()].filter(r=>r.visibility==='public'&&['lobby','over'].includes(r.phase)&&r.expires>this.now()&&(!game||r.gameType===game)&&(!capacity||r.capacity===capacity)&&r.players.filter(Boolean).length<r.capacity).slice(0,30).map(r=>({code:r.code,game:r.gameType,capacity:r.capacity,count:r.players.filter(Boolean).length,names:r.players.filter(Boolean).map(p=>p.hiddenProfile===true?'Privater Spieler':p.name),remaining:Math.max(0,Math.ceil((r.expires-this.now())/1000))}));}
  matchmake(ws,game,capacity){if(this.player(ws))return this.error(ws,'already_joined');if(!GAME_TYPES.has(game)||!this.validCapacity(game,capacity))return this.error(ws,'invalid_game');const available=this.publicRooms(game,capacity)[0];if(available)this.join(ws,available.code);else this.create(ws,game,{capacity,visibility:'public'});}
  resume(ws,code,key){if(this.player(ws))return this.error(ws,'already_joined');const r=typeof code==='string'?this.rooms.get(code):null;if(!r||typeof key!=='string'||!TOKEN.test(key))return this.error(ws,'expired');
    const slot=r.players.findIndex(p=>p&&p.token===key);if(slot<0)return this.error(ws,'expired');const p=r.players[slot];if(!p.ws&&this.now()-p.disconnectedAt>this.reconnectMs)return this.error(ws,'expired');
    if(p.ws){const old=p.ws;this.members.delete(old);this.send(old,{type:'closed',reason:'replaced'});old.close?.(1000,'Session reconnected');if(['playing','countdown'].includes(r.phase)){r.phase='paused';r.game.pause();r.players.forEach(p=>{if(p)p.ready=false;});}}
    p.ws=ws;p.ready=false;p.away=false;p.input={axis:0,target:null,dx:0,dy:0,dir:null,fire:false};p.seq=-1;this.joined(ws,r,slot);
  }
  readyStamp(r){return [r.game,r.phase,r.round,r.capacity,r.requiredPlayers,r.readyRevision||0,r.salvage?.mode,r.salvage?.challengeId,...r.players.flatMap(p=>[p,p?.ws,p?.vote,p?.salvageVote?.mode,p?.salvageVote?.challengeId,p?.ws?.socialCode,p?.ws?.socialTokenHash,p?.ws?.socialAuthGeneration,p?.ws?.socialAuthPending])];}
  async requestReady(ws,authorize){
    const a=this.player(ws);if(!a||ws.readyCheckPending||a.p.ready||!['lobby','paused','over'].includes(a.room.phase))return;
    const r=a.room,stamp=this.readyStamp(r),current=()=>{const at=this.player(ws),next=this.readyStamp(r);return ws.readyState===1&&at?.room===r&&at.p===a.p&&next.length===stamp.length&&stamp.every((v,i)=>v===next[i]);};
    // Eligibility must read one immutable room/account snapshot, not a mixture
    // of identities and options that change while database work is pending.
    const snapshot={gameType:r.gameType,salvage:r.salvage?{...r.salvage}:null,players:r.players.map(p=>p?{ws:p.ws?{socialCode:p.ws.socialCode}:null}:null)};
    ws.readyCheckPending=true;
    try{const allowed=await authorize(ws,snapshot);if(!current())return;if(allowed)this.ready(ws);else this.error(ws,'challenge_locked');}
    catch{if(current())this.error(ws,'unavailable');}
    finally{ws.readyCheckPending=false;}
  }
  ready(ws){const a=this.player(ws);if(!a)return this.error(ws,'not_joined');const {room:r,p}=a;if(!['lobby','paused','over'].includes(r.phase))return;p.ready=true;p.away=false;
    const occupied=r.players.filter(Boolean),required=r.requiredPlayers||(r.gameType==='minigolf'?occupied.length:r.players.length);
    const agreed=r.gameType!=='salvage'||occupied.every(p=>p.salvageVote.mode===r.salvage.mode&&p.salvageVote.challengeId===r.salvage.challengeId);
    if(required>=(r.gameType==='salvage'?1:2)&&occupied.length===required&&agreed&&occupied.every(p=>p.ws&&p.ready&&!p.away&&p.vote===r.gameType)){
      if(r.phase!=='paused'||!r.round){r.game.configurePlayers?.(occupied.length);r.round++;r.personalBests=new Map();if(r.gameType==='salvage'){r.rankingRun={id:crypto.randomUUID(),mode:r.salvage.mode,challengeId:r.salvage.challengeId,players:occupied.length,names:occupied.map(p=>p.name),sharing:occupied.map(p=>p.shareResult===true),submitted:false};r.rankingStatus='private';}r.game.start(false);r.rankingStatus='private';r.profileRun={id:crypto.randomUUID(),started:this.now(),submitted:false,members:r.players.flatMap((p,slot)=>p?.ws?.socialCode&&p.ws.socialTokenHash&&p.ws.socialExpiresAt>this.now()?[{code:p.ws.socialCode,hash:p.ws.socialTokenHash,slot}]:[])};r.events=[];}else r.game.resume();
      r.phase='countdown';r.countdown=this.now()+3000;occupied.forEach(p=>{p.input={axis:0,target:null};p.inputAt=0;});
    }this.broadcast(r);
  }
  profile(ws,name,cosmetics){const a=this.player(ws);if(!a)return this.error(ws,'not_joined');if(typeof name!=='string')return this.error(ws,'invalid_name');const clean=Array.from(name.replace(/[\u0000-\u001f\u007f-\u009f]/g,'').trim()).slice(0,18).join('');if(!clean)return this.error(ws,'invalid_name');a.room.readyRevision=(a.room.readyRevision||0)+1;a.p.name=clean;if(cosmetics!==undefined)a.p.requestedCosmetics=Unlocks.normalize(cosmetics);this.refreshCosmetics(ws);a.p.ready=false;a.p.away=false;this.broadcast(a.room);}
  vote(ws,game){const a=this.player(ws);if(!a)return this.error(ws,'not_joined');const r=a.room;if(!['lobby','paused','over'].includes(r.phase)||!GAME_TYPES.has(game))return this.error(ws,'invalid_game');const occupied=r.players.filter(Boolean);if(r.gameType==='salvage'&&r.capacity===1)return this.error(ws,'invalid_game');if(game!=='minigolf'&&occupied.length>2)return this.error(ws,'too_many_players');r.readyRevision=(r.readyRevision||0)+1;a.p.vote=game;a.p.ready=false;a.p.away=false;
    const votes=occupied.filter(p=>p.ws).map(p=>p.vote||r.gameType);if(votes.length===occupied.length&&votes.length>=2&&votes.every(v=>v===votes[0])&&votes[0]!==r.gameType){r.gameType=votes[0];r.capacity=r.gameType==='minigolf'?(r.requiredPlayers?Math.max(2,occupied.length):4):2;if(r.requiredPlayers)r.requiredPlayers=r.capacity;r.players=r.gameType==='minigolf'?[...occupied,...Array(4-occupied.length).fill(null)]:[...occupied,...Array(2-occupied.length).fill(null)];r.salvage=r.gameType==='salvage'?{mode:'arcade',challengeId:null}:null;r.players.forEach(p=>{if(p){p.salvageVote={mode:'arcade',challengeId:null};p.shareResult=false;}});r.rankingRun=null;r.rankingStatus='private';r.game=this.createRoomGame(r);r.round=0;r.phase='lobby';r.countdown=0;r.events=[];r.players.forEach(p=>{if(p){p.vote=r.gameType;p.ready=false;}});}this.broadcast(r);}
  pause(ws){const a=this.player(ws);if(!a)return;const r=a.room;
    // Losing focus while the lobby is open must not cancel a player's ready state.
    // Only an active countdown or match can be paused.
    if(!['playing','countdown'].includes(r.phase))return;
    a.p.away=true;a.p.ready=false;a.p.input={axis:0,target:null};
    r.phase='paused';r.game.pause();r.players.forEach(p=>{if(p)p.ready=false;});this.broadcast(r);
  }
  input(ws,msg){const a=this.player(ws);if(!a||a.room.phase!=='playing'||!msg||typeof msg!=='object')return;const p=a.p;const validNumber=(v,max=1)=>Number.isFinite(v)&&Math.abs(v)<=max;if(!Number.isSafeInteger(msg.seq)||msg.seq<0||msg.seq<=p.seq||msg.seq>1e9)return;
    if(a.room.gameType==='salvage'){
      if(!validNumber(msg.turn)||!Number.isFinite(msg.thrust)||msg.thrust<0||msg.thrust>1)return;
      const previous=p.input,nova=msg.nova===true,fire=msg.fire===true;
      p.seq=msg.seq;p.input={axis:0,target:null,turn:msg.turn,thrust:msg.thrust,brake:msg.brake===true,fire,nova,
        novaPulse:previous.novaPulse===true||nova&&!previous.nova,novaReleased:previous.novaReleased===true||!nova,
        firePulse:previous.firePulse===true||fire&&!previous.fire};p.inputAt=this.now();return;
    }
    if(!validNumber(msg.axis)||!(msg.target===null||Number.isFinite(msg.target)&&msg.target>=0&&msg.target<=1)||!(msg.dx===undefined||validNumber(msg.dx))||!(msg.dy===undefined||validNumber(msg.dy))||!(msg.targetX===undefined||validNumber(msg.targetX))||!(msg.targetY===undefined||validNumber(msg.targetY))||!(msg.dir===undefined||['up','down','left','right'].includes(msg.dir)))return;
    p.seq=msg.seq;p.input={axis:msg.axis,target:msg.axis?null:msg.target===null?null:msg.target*600,dx:msg.dx||0,dy:msg.dy||0,targetX:msg.targetX,targetY:msg.targetY,dir:msg.dir||null,fire:msg.fire===true};p.inputAt=this.now();
  }
  gameAction(ws,msg){const a=this.player(ws);if(!a||!['tower','minigolf'].includes(a.room.gameType)||a.room.phase!=='playing')return;const p=a.p;if(!msg||typeof msg!=='object'||this.now()-(p.lastActionAt||0)<45)return;p.lastActionAt=this.now();if(!a.room.game.action(msg,a.slot))this.error(ws,'invalid_action');}
  setSnapshot(ws,snapshot){const a=this.player(ws);if(!a||a.slot!==0||a.room.phase!=='playing'||!a.room.game.setSnapshot)return;if(!a.room.game.setSnapshot(snapshot))this.error(ws,'invalid_snapshot');}
  leave(ws){const a=this.player(ws);if(!a)return;this.members.delete(ws);a.p.ws=null;this.destroy(a.room,'left');}
  disconnect(ws){const a=this.player(ws);if(!a)return;this.members.delete(ws);a.p.ws=null;a.p.disconnectedAt=this.now();a.p.ready=false;a.p.input={axis:0,target:null};
    if(['playing','countdown'].includes(a.room.phase)){a.room.phase='paused';a.room.game.pause();a.room.players.forEach(p=>{if(p)p.ready=false;});}this.broadcast(a.room);
  }
  destroy(r,reason){for(const p of r.players)if(p?.ws){this.send(p.ws,{type:'closed',reason});this.members.delete(p.ws);}this.rooms.delete(r.code);}
  tick(dt){for(const r of this.rooms.values()){
    for(const p of r.players)if(p?.ws&&(p.cosmeticRetryAt&&this.now()>=p.cosmeticRetryAt||p.cosmeticGrant&&Object.values(p.cosmetics||{}).some(id=>id!=='classic')&&this.now()-(p.cosmeticCheckedAt||0)>=20000))this.refreshCosmetics(p.ws);
    if(r.expires<=this.now()){this.destroy(r,'expired');continue;}
    if(r.players.some(p=>p&&!p.ws&&this.now()-p.disconnectedAt>=this.reconnectMs)){this.destroy(r,'disconnected');continue;}
    if(r.phase==='countdown'&&this.now()>=r.countdown)r.phase='playing';
    if(r.phase==='playing'){const inputs=r.players.map(p=>!p||this.now()-p.inputAt>600?{axis:0,target:null,dx:0,dy:0,dir:null,fire:false}:p.input);if(r.gameType==='rally')r.game.update(dt,{axes:inputs.map(p=>p.axis),targets:inputs.map(p=>p.target)});else r.game.update(dt,inputs);if(r.gameType==='salvage')for(const p of r.players)if(p){p.input.novaPulse=false;p.input.novaReleased=false;p.input.firePulse=false;}if(r.game.phase==='over')this.finishRound(r);}
  }}
}

function createServer(options={}){
  const local=options.local??process.env.NODE_ENV!=='production';
  const configuredSite=options.siteUrl||process.env.PUBLIC_SITE_URL||'https://calypso-games.onrender.com/';
  const site=publicUrl(configuredSite,local);site.hash='';
  const serverAddress=options.serverUrl||process.env.PUBLIC_SERVER_URL||process.env.RENDER_EXTERNAL_URL||'';
  const external=serverAddress?publicUrl(serverAddress,local):null;
  if(!local&&!external)throw Error('Set PUBLIC_SERVER_URL to your HTTPS server address.');
  const allowed=new Set([site.origin,...(external?[external.origin]:[]),...(options.origins||String(process.env.ALLOWED_ORIGINS||'').split(',').filter(Boolean))]);
  const addresses=new Map(),roomAttempts=new Map(),connections=new Set();
  const maxClients=options.maxClients||200,maxRooms=options.maxRooms||100;
  const maxClientsPerAddress=capacityLimit(options.maxClientsPerAddress??process.env.ONLINE_MAX_CLIENTS_PER_ADDRESS,32);
  const maxRoomsPerAddress=capacityLimit(options.maxRoomsPerAddress??process.env.ONLINE_MAX_ROOMS_PER_ADDRESS,8);
  const wss=new WebSocketServer({noServer:true,maxPayload:128*1024,perMessageDeflate:false});
  // payload: schon fertig serialisierter Text (Broadcast), sonst wird msg hier serialisiert.
  const safeSend=(ws,msg,payload)=>{if(ws.readyState!==1)return;if(ws.bufferedAmount>MAX_BUFFERED_BYTES){ws.terminate();return;}ws.send(typeof payload==='string'?payload:JSON.stringify(msg));};
  const rooms=new Rooms({siteUrl:site.href,maxRooms,maxRoomsPerAddress,...options.rooms,send:safeSend});
  const base=()=>external?.href||`http://127.0.0.1:${server.address().port}/`;
  const wsUrl=()=>{const u=new URL('/play',base());u.protocol=u.protocol==='https:'?'wss:':'ws:';return u.href;};
  // Framing only by this site; no plugins or foreign <base>. Scripts stay inline, so no script-src here.
  const pageHeaders={'X-Frame-Options':'SAMEORIGIN','Content-Security-Policy':"base-uri 'self'; object-src 'none'; frame-ancestors 'self'; form-action 'self'",'Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=(), usb=()',...(local?{}:{'Strict-Transport-Security':'max-age=31536000'})};
  const json=(res,status,value)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(value));};
  const compressedCache=new Map(),compressInFlight=new Map();let compressedBytes=0;
  const MAX_CACHE_ENTRIES=160,MAX_CACHE_BYTES=24*1024*1024;
  function cacheCompressed(key,buf){
    if(buf.length>MAX_CACHE_BYTES)return;
    if(compressedCache.has(key)){compressedBytes-=compressedCache.get(key).length;compressedCache.delete(key);}
    while(compressedCache.size>=MAX_CACHE_ENTRIES||compressedBytes+buf.length>MAX_CACHE_BYTES){
      const oldest=compressedCache.keys().next().value;if(oldest===undefined)break;
      compressedBytes-=compressedCache.get(oldest).length;compressedCache.delete(oldest);
    }
    compressedCache.set(key,buf);compressedBytes+=buf.length;
  }
  function getCompressed(file,stat,enc){
    const key=`${file}\0${stat.size}\0${Math.trunc(stat.mtimeMs)}\0${enc}`;
    const hit=compressedCache.get(key);if(hit)return Promise.resolve(hit);
    let pending=compressInFlight.get(key);
    if(!pending){
      pending=fs.promises.readFile(file).then(buf=>compressBuffer(buf,enc)).then(out=>{cacheCompressed(key,out);return out;}).finally(()=>compressInFlight.delete(key));
      compressInFlight.set(key,pending);
    }
    return pending;
  }
  // Compress public JSON responses when requested; social/account routes stay untouched.
  const sendJson=(req,res,status,value,extraHeaders={})=>{
    const raw=Buffer.from(JSON.stringify(value));
    const enc=(req.method==='GET'||req.method==='HEAD')&&raw.length<=65536?pickEncoding(req):null;
    const body=enc==='br'?zlib.brotliCompressSync(raw,BROTLI_OPTS):enc==='gzip'?zlib.gzipSync(raw,{level:6}):raw;
    const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Accept-Encoding','Content-Length':body.length,...(enc?{'Content-Encoding':enc}:{}),...extraHeaders};
    res.writeHead(status,headers);res.end(req.method==='HEAD'?undefined:body);
  };
  function sendFile(req,res,file,{stat,mime,cacheControl,extraHeaders,acceptRanges=false}){
    const info=stat||fs.statSync(file,{throwIfNoEntry:false});if(!info?.isFile())return false;
    const etag=weakEtag(info),isRange=acceptRanges&&Boolean(req.headers.range);
    const compressible=!isRange&&COMPRESSIBLE_MIME.test(mime)&&info.size>=256;
    const headers={'Content-Type':mime,'Cache-Control':cacheControl,'X-Content-Type-Options':'nosniff','ETag':etag,...(compressible?{'Vary':'Accept-Encoding'}:{}),...(extraHeaders||{})};
    if(!isRange&&etagMatches(req.headers['if-none-match'],etag)){res.writeHead(304,headers);res.end();return true;}
    if(acceptRanges){
      headers['Accept-Ranges']='bytes';
      if(req.headers.range){
        let start=0,end=info.size-1;
        const range=/^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        if(range&&(range[1]||range[2])){if(range[1]){start=Number(range[1]);end=range[2]?Math.min(Number(range[2]),end):end;}else start=Math.max(0,info.size-Number(range[2]));}
        if(!range||!(range[1]||range[2])||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||start>end||start>=info.size||(!range[1]&&Number(range[2])===0)){res.writeHead(416,{...headers,'Content-Length':0,'Content-Range':'bytes */'+info.size});res.end();return true;}
        res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${info.size}`,'Content-Length':end-start+1});
        if(req.method==='HEAD')res.end();else fs.createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res);return true;
      }
    }
    const enc=compressible?pickEncoding(req):null;
    if(!enc){
      res.writeHead(200,{...headers,'Content-Length':info.size});
      if(req.method==='HEAD')res.end();else fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res);return true;
    }
    getCompressed(file,info,enc).then(body=>{
      if(res.destroyed||res.writableEnded)return;
      res.writeHead(200,{...headers,'Content-Encoding':enc,'Content-Length':body.length});
      res.end(req.method==='HEAD'?undefined:body);
    }).catch(()=>{if(!res.headersSent)json(res,500,{error:'unavailable'});else res.destroy();});
    return true;
  }
  const monitor=require('./service-monitor.cjs').createMonitor();
  const server=http.createServer((req,res)=>{
    monitor.observe(req,res);
    let url;try{url=new URL(req.url,'http://internal');}catch{json(res,400,{error:'Invalid URL'});return;}
    // Check the raw path before URL normalization can hide traversal segments.
    if(req.url.startsWith('/spiele/schrottflitzer/')){
      let raw;try{raw=decodeURIComponent(req.url.split('?')[0]);}catch{json(res,400,{error:'invalid_path'});return;}
      if(raw.includes('\\')||raw.split('/').some(s=>s==='.'||s==='..')){json(res,404,{error:'not_found'});return;}
    }
    if(url.pathname.startsWith('/spiele/schrottflitzer/')&&url.pathname!=='/spiele/schrottflitzer/'){
      let name;try{name=decodeURIComponent(url.pathname.slice('/spiele/schrottflitzer/'.length));}catch{json(res,400,{error:'invalid_path'});return;}
      const mime={js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',mp3:'audio/mpeg',ogg:'audio/ogg',wav:'audio/wav',svg:'image/svg+xml',json:'application/json; charset=utf-8',webp:'image/webp',png:'image/png',webm:'video/webm',mp4:'video/mp4'};
      const ext=path.extname(name).slice(1),base=path.join(__dirname,'spiele','schrottflitzer');
      if(!/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(name)||!Object.hasOwn(mime,ext)){json(res,404,{error:'not_found'});return;}
      const file=path.join(base,name);let stat;
      try{if(!fs.realpathSync(file).startsWith(fs.realpathSync(base)+path.sep))throw Error();stat=fs.statSync(file);if(!stat.isFile())throw Error();}catch{json(res,404,{error:'not_found'});return;}
      if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
      sendFile(req,res,file,{stat,mime:mime[ext],cacheControl:/^(js|css|json)$/.test(ext)?'no-cache':'public, max-age=604800',acceptRanges:ext==='mp4'||ext==='webm'});return;
    }
    if(url.pathname==='/diagnostics'){
      const origin=req.headers.origin;if(req.method!=='POST'||!origin||!originAllowed(origin)){json(res,403,{error:'forbidden'});return;}
      if(!monitor.allowReport(clientAddress(req))){json(res,429,{error:'rate'});return;}if(!String(req.headers['content-type']||'').startsWith('application/json')){json(res,400,{error:'invalid_input'});return;}
      let raw='',size=0,done=false;req.on('data',chunk=>{size+=chunk.length;if(size>256){if(!done){done=true;json(res,413,{error:'invalid_input'});}return;}raw+=chunk;});req.on('error',()=>{done=true;});req.on('end',()=>{if(done)return;try{const body=JSON.parse(raw);if(!body||Object.keys(body).length!==1||!['browser_runtime','browser_rejection'].includes(body.category))throw Error();monitor.record(body.category);json(res,200,{ok:true});}catch{json(res,400,{error:'invalid_input'});}});return;
    }
    if(url.pathname.startsWith('/social/')){social.handle(req,res,url).catch(()=>{if(!res.headersSent)json(res,503,{error:'unavailable'});else res.end();});return;}
    if(url.pathname.startsWith('/api/portal/')){Promise.resolve(url.pathname==='/api/portal/rankings'?social.ready:null).then(()=>portalApi()).then(api=>api.handle(req,res,url)).catch(()=>{if(!res.headersSent)json(res,503,{error:'unavailable'});});return;}
    if(url.pathname==='/api/qa-bugs'){qaApi.handle(req,res,url).catch(()=>{if(!res.headersSent)json(res,503,{error:'unavailable'});});return;}
    if(url.pathname==='/rooms/public'){
      const origin=req.headers.origin;if(origin&&!originAllowed(origin)){json(res,403,{error:'forbidden'});return;}
      if(origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Vary','Origin');}
      if(req.method==='OPTIONS'){res.writeHead(204,{'Access-Control-Allow-Methods':'GET, OPTIONS'});res.end();return;}
      if(req.method!=='GET'){json(res,405,{error:'invalid_input'});return;}
      if(!rate(roomAttempts,'http:'+clientAddress(req),60,60000)){json(res,429,{error:'rate'});return;}
      const game=url.searchParams.get('game'),capacity=Number(url.searchParams.get('capacity'));
      if(!GAME_TYPES.has(game)||!rooms.validCapacity(game,capacity)){json(res,400,{error:'invalid_input'});return;}
      sendJson(req,res,200,{rooms:rooms.publicRooms(game,capacity)},origin?{'Vary':'Origin, Accept-Encoding'}:undefined);return;
    }
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
    if(/^\/web-assets\/(?:[a-z]+(?:-[a-z]+)?\.[a-f0-9]{64}\.webp|ny-city\.[a-f0-9]{64}\.png|ny-city-geometry\.[a-f0-9]{64}\.bin|js\/[a-z0-9]+(?:-[a-z0-9]+)*\.[a-f0-9]{64}\.js)$/.test(url.pathname)){
      // Dateiname enthaelt den Inhalts-Hash: darf ein Jahr im Browser-Cache bleiben (Auftrag 2026-007 B).
      const file=path.join(__dirname,url.pathname.slice(1)),ext=path.extname(file);
      const mime={'.png':'image/png','.webp':'image/webp','.js':'text/javascript; charset=utf-8','.bin':'application/octet-stream'}[ext];
      if(!sendFile(req,res,file,{mime,cacheControl:'public, max-age=31536000, immutable'}))json(res,404,{error:'Not found'});
      return;
    }
    if(['/arcade-logo.png','/arcade-logo.svg'].includes(url.pathname)){const file=path.join(__dirname,url.pathname.slice(1));if(!sendFile(req,res,file,{mime:url.pathname.endsWith('.png')?'image/png':'image/svg+xml',cacheControl:'public, max-age=604800'}))json(res,404,{error:'not_found'});return;}
    if(url.pathname.startsWith('/royal-cards/')){const name=url.pathname.slice(1);if(!/^royal-cards\/(?:CREDITS\.txt|[a-z][a-z0-9-]*\.(?:html|js|css|txt)|assets\/(?:cards|kenney)\/[a-zA-Z0-9_-]+\.(?:svg|png|ogg|txt)|assets\/royale-room\.webp)$/.test(name)){json(res,404,{error:'not_found'});return;}const file=path.join(__dirname,name);const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ogg':'audio/ogg','.txt':'text/plain; charset=utf-8'}[path.extname(file)];if(!sendFile(req,res,file,{mime,cacheControl:/\.(html|js|css)$/.test(file)?'no-cache':/\.txt$/.test(file)?'public, max-age=86400':'public, max-age=604800',extraHeaders:file.endsWith('.html')?pageHeaders:undefined}))json(res,404,{error:'not_found'});return;}
    // Unlicensed MP3s stay withdrawn. Compatible hub requests receive CC0 OGG loops.
    if(url.pathname.startsWith('/music/')){
      const mapped=MUSIC_MAP[url.pathname.slice('/music/'.length)];
      if(!mapped){res.writeHead(410,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:JSON.stringify({error:'music_license_required'}));return;}
      const file=path.join(__dirname,'audio','music',mapped);
      if(!sendFile(req,res,file,{mime:'audio/ogg',cacheControl:'public, max-age=604800'}))json(res,404,{error:'not_found'});
      return;
    }
    if(url.pathname==='/portal-catalog.js'||url.pathname==='/portal-recommend.js'){
      const file=path.join(__dirname,url.pathname.slice(1));
      if(!sendFile(req,res,file,{mime:'text/javascript; charset=utf-8',cacheControl:'no-cache'}))json(res,404,{error:'not_found'});
      return;
    }
    if(url.pathname.startsWith('/portal/')||url.pathname.startsWith('/audio/')){
      if(!servePublicAsset(req,res,url.pathname))json(res,404,{error:'not_found'});
      return;
    }
    if(serveHtml5Game(req,res,url))return;
    if(url.pathname==='/health'){sendJson(req,res,200,{ok:true,protocol:1});return;}
    if(url.pathname==='/online-config.json'){sendJson(req,res,200,{serverUrl:wsUrl(),schrottflitzerServerUrl:wsUrl().replace(/\/play$/,'/schrottflitzer'),siteUrl:site.href});return;}
    if(url.pathname==='/qa-review'||url.pathname==='/qa-review/'){
      const file=path.join(__dirname,'portal','qa-review.html');
      if(!sendFile(req,res,file,{mime:'text/html; charset=utf-8',cacheControl:'no-cache',extraHeaders:{'Referrer-Policy':'strict-origin-when-cross-origin','X-Robots-Tag':'noindex, nofollow',...pageHeaders}}))json(res,503,{error:'QA review is unavailable.'});
      return;
    }
    if(url.pathname==='/'||url.pathname==='/index.html'||url.pathname==='/rankings'||url.pathname==='/profile'||url.pathname==='/lobby'||url.pathname==='/achievements'||/^\/play\/[a-z0-9]+(?:-[a-z0-9]+)*\/?$/.test(url.pathname)){
      const file=path.join(__dirname,'portal','index.html');
      if(!sendFile(req,res,file,{mime:'text/html; charset=utf-8',cacheControl:'no-cache',extraHeaders:{'Referrer-Policy':'strict-origin-when-cross-origin',...pageHeaders}}))json(res,503,{error:'Portal is unavailable.'});
      return;
    }
    if(/^\/(?:impressum|datenschutz|legal|privacy|nutzungsbedingungen|kontakt|hub)\/?$/.test(url.pathname)||/^\/room\/[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}\/?$/i.test(url.pathname)||/^\/spiele\/(?:arena|snake|breaker|rally|orbit|salvage|prism|cloud|tower|crystalrun|newyork|minigolf|royal|schrottflitzer)\/?$/.test(url.pathname)||/^\/online(?:\/(?:rally|snake|tower|minigolf|salvage|arena-catch|arena-zombie|arena-boss))?\/?$/.test(url.pathname)){
      // Explicit allowlist: neither source, configuration secrets nor user paths are served.
      const file=path.join(__dirname,'web-assets','index.html');
      if(!sendFile(req,res,file,{mime:'text/html; charset=utf-8',cacheControl:'no-cache',extraHeaders:{'Referrer-Policy':'strict-origin-when-cross-origin',...pageHeaders}}))json(res,503,{error:'Build index.html first.'});
      return;
    }json(res,404,{error:'Not found'});
  });
  function originAllowed(origin){if(allowed.has(origin))return true;if(local){try{const u=new URL(origin);return u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname)&&u.port===String(server.address().port);}catch{}}return false;}
  const social=createSocial({connectionString:options.databaseUrl??process.env.DATABASE_URL,db:options.socialDb,mailer:options.socialMailer,rooms,originAllowed,clientAddress,monitor,now:options.socialNow||Date.now,...(options.oauthProviders?{oauthProviders:options.oauthProviders}:{})});
  let portalStorePromise=null,portalApiPromise=null;
  function portalStore(){
    if(!portalStorePromise)portalStorePromise=createPortalStore({connectionString:options.databaseUrl??process.env.DATABASE_URL,db:options.socialDb,file:options.portalStoreFile});
    return portalStorePromise;
  }
  portalStore().catch(()=>{});
  function portalApi(){
    if(!portalApiPromise)portalApiPromise=portalStore().then(store=>createPortalApi({store,originAllowed,clientAddress,secureCookies:!local}));
    return portalApiPromise;
  }
  const qaApi=createQaApi({clientAddress});
  const MUSIC_MAP={
    'hub.mp3':'01_calypso_hub_theme.ogg','arena.mp3':'04_derby_turbo_industrial.ogg','snake.mp3':'06_snake_retro_chip.ogg',
    'breaker.mp3':'01_rooftop_breakbeat.ogg','rally.mp3':'04_schrottflitzer_arena.ogg','orbit.mp3':'05_orbit_dash_deep_space.ogg',
    'salvage.mp3':'06_galactic_boss_omega.ogg','prism.mp3':'08_card_table_lounge.ogg','cloud.mp3':'07_minigolf_sunny_chill.ogg',
    'tower.mp3':'04_derby_turbo_industrial.ogg','crystalrun.mp3':'02_crystal_run_3d_rush.ogg','newyork.mp3':'03_new_york_rush_beats.ogg',
    'minigolf.mp3':'07_minigolf_sunny_chill.ogg','royal.mp3':'08_card_table_lounge.ogg'
  };
  const PUBLIC_MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ogg':'audio/ogg','.txt':'text/plain; charset=utf-8','.ico':'image/x-icon'};
  function safePublicFile(root,rel){
    if(!rel||rel.includes('\\')||rel.split('/').some(part=>!part||part==='.'||part==='..'))return null;
    if(!/^[A-Za-z0-9._\/-]+$/.test(rel))return null;
    const file=path.join(root,rel);
    try{if(!fs.realpathSync(file).startsWith(fs.realpathSync(root)+path.sep))return null;if(!fs.statSync(file).isFile())return null;return file;}catch{return null;}
  }
  function servePublicAsset(req,res,pathname){
    const prefix=pathname.startsWith('/portal/')?'/portal/':'/audio/';
    const rel=pathname.slice(prefix.length);
    const file=safePublicFile(path.join(__dirname,prefix.slice(1,-1)),rel);
    const mime=file?PUBLIC_MIME[path.extname(file)]:null;
    if(!file||!mime)return false;
    return sendFile(req,res,file,{mime,cacheControl:/\.(html|js|css)$/.test(file)?'no-cache':'public, max-age=604800'});
  }
  function serveHtml5Game(req,res,url){
    const match=url.pathname.match(/^\/spiele\/([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/(.*))?$/);
    if(!match||!PortalCatalog.html5Ids.includes(match[1]))return false;
    const slug=match[1],rest=match[2];
    if(rest===undefined||rest===''){
      if(!url.pathname.endsWith('/')){res.writeHead(302,{Location:'/spiele/'+slug+'/'});res.end();return true;}
      const file=path.join(__dirname,'spiele',slug,'index.html');
      if(!sendFile(req,res,file,{mime:'text/html; charset=utf-8',cacheControl:'no-cache',extraHeaders:pageHeaders}))json(res,404,{error:'not_found'});
      return true;
    }
    const file=safePublicFile(path.join(__dirname,'spiele',slug),rest);
    const mime=file?PUBLIC_MIME[path.extname(file)]||({'.wasm':'application/wasm'}[path.extname(file)]):null;
    if(!file||!mime){json(res,404,{error:'not_found'});return true;}
    sendFile(req,res,file,{mime,cacheControl:/\.(html|js|css|json)$/.test(file)?'no-cache':'public, max-age=604800'});
    return true;
  }
  rooms.resolveCosmeticAccess=ws=>social.cosmeticAccess(ws);rooms.rankingsAvailable=()=>social.rankingsAvailable;rooms.saveSalvageRun=run=>social.saveSalvageRun(run);rooms.saveOnlineResult=run=>social.saveOnlineResult(run);
  function rate(map,key,max,windowMs){const now=Date.now(),old=map.get(key);if(!old||now>=old.end){if(map.size>10000){for(const [k,v]of map)if(now>=v.end)map.delete(k);if(map.size>10000)return false;}map.set(key,{count:1,end:now+windowMs});return true;}return ++old.count<=max;}
  // Expired connection-address counters must not wait for another request or
  // for a large map. A 60-second window is retained for at most one more heartbeat.
  function clearExpiredRates(){const now=Date.now();for(const map of [addresses,roomAttempts])for(const [ip,entry]of map)if(now>=entry.end)map.delete(ip);}
  const schrottWss=new WebSocketServer({noServer:true,maxPayload:512*1024,perMessageDeflate:false});
  const schrottRuntime=attachSchrottflitzer(schrottWss,options.schrottflitzer||{});
  server.on('upgrade',(req,socket,head)=>{
    let url;try{url=new URL(req.url,'http://internal');}catch{socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');return;}
    const origin=req.headers.origin;
    const originOk=!origin||originAllowed(origin);
    if(!originOk||(url.pathname!=='/play'&&url.pathname!=='/schrottflitzer')){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;}
    const ip=clientAddress(req);
    // handleUpgrade is synchronous here (no asynchronous verifyClient). Only its
    // successful callback inserts a socket; failed handshakes retain no allowance.
    if(connections.size>=maxClients||[...connections].filter(ws=>ws.clientAddress===ip).length>=maxClientsPerAddress||!rate(addresses,ip,120,60000)){socket.end('HTTP/1.1 429 Too Many Requests\r\nConnection: close\r\n\r\n');return;}
    const target=url.pathname==='/schrottflitzer'?schrottWss:wss;
    target.handleUpgrade(req,socket,head,ws=>{ws.clientAddress=ip;target.emit('connection',ws,req);});
  });
  schrottWss.on('connection',ws=>{
    connections.add(ws);ws.alive=true;ws.on('pong',()=>ws.alive=true);
    ws.on('close',()=>connections.delete(ws));ws.on('error',()=>{});
  });
  wss.on('connection',ws=>{
    connections.add(ws);ws.alive=true;ws.messages={count:0,start:Date.now()};ws.on('pong',()=>ws.alive=true);safeSend(ws,{type:'hello',v:1});
    ws.on('message',(raw,binary)=>{
      const now=Date.now();if(now-ws.messages.start>1000)ws.messages={count:0,start:now};if(++ws.messages.count>80||binary){ws.close(1008,'Invalid message rate or format');return;}
      let m;try{m=JSON.parse(raw.toString());}catch{ws.close(1008,'Invalid JSON');return;}
      if(!m||typeof m!=='object'||Array.isArray(m)||m.v!==1||typeof m.type!=='string'){ws.close(1008,'Unsupported protocol');return;}
      if(['create','join','resume','matchmake'].includes(m.type)&&!rate(roomAttempts,ws.clientAddress,40,60000)){rooms.error(ws,'rate');return;}
      if(m.type==='account'){
        if(m.token===null){ws.socialCode=null;ws.socialTokenHash=null;ws.socialExpiresAt=0;ws.socialAuthGeneration=(ws.socialAuthGeneration||0)+1;safeSend(ws,{type:'account',ok:false});return;}
        if(!rooms.player(ws)||typeof m.token!=='string'||!/^[a-f0-9]{64}$/.test(m.token)||ws.socialAuthPending){safeSend(ws,{type:'account',ok:false});return;}
        if(!ws.socialAuthWindow||now>=ws.socialAuthWindow.end)ws.socialAuthWindow={count:0,end:now+10000};
        if(++ws.socialAuthWindow.count>2){safeSend(ws,{type:'account',ok:false});return;}
        ws.socialCode=null;ws.socialTokenHash=null;ws.socialExpiresAt=0;ws.socialAuthPending=true;ws.socialPendingTokenHash=crypto.createHash('sha256').update(m.token).digest('hex');const generation=ws.socialAuthGeneration=(ws.socialAuthGeneration||0)+1;
        social.authenticate(m.token).then(account=>{if(ws.socialAuthGeneration!==generation||ws.readyState!==1)return;if(account&&rooms.player(ws)){ws.socialCode=account.code;ws.socialTokenHash=ws.socialPendingTokenHash;ws.socialExpiresAt=account.expiresAt;ws.socialPublic=account.publicProfile===true;ws.socialName=account.name;const member=rooms.player(ws)?.p;if(member){member.profileCode=account.code;member.hiddenProfile=!account.publicProfile;member.name=account.name;}}safeSend(ws,{type:'account',ok:!!ws.socialCode});if(ws.socialCode){rooms.sendPersonalBest(ws);rooms.refreshCosmetics(ws,true);}}).catch(()=>safeSend(ws,{type:'account',ok:false})).finally(()=>{ws.socialAuthPending=false;ws.socialPendingTokenHash=null;});return;
      }
       if(m.type==='create')rooms.create(ws,m.game,m);else if(m.type==='matchmake')rooms.matchmake(ws,m.game,m.capacity);else if(m.type==='join')rooms.join(ws,m.code);else if(m.type==='resume')rooms.resume(ws,m.code,m.token);else if(m.type==='profile')rooms.profile(ws,m.name,m.cosmetics);else if(m.type==='vote')rooms.vote(ws,m.game);else if(m.type==='salvage-options')rooms.salvageOptions(ws,m.mode,m.challengeId);else if(m.type==='ranking')rooms.ranking(ws,m.shareResult);else if(m.type==='ready')rooms.requestReady(ws,(member,room)=>social.canStartRoom(member,room));else if(m.type==='input')rooms.input(ws,m);else if(m.type==='action')rooms.gameAction(ws,m);else if(m.type==='snapshot')rooms.setSnapshot(ws,m.snapshot);else if(m.type==='pause')rooms.pause(ws);else if(m.type==='leave')rooms.leave(ws);else if(m.type==='ping')safeSend(ws,{type:'pong',at:Number.isFinite(m.at)?m.at:0});else if(m.type==='qr'){
        const a=rooms.player(ws);if(!a||ws.qrPending||ws.qrRoom===a.room.code)return;ws.qrPending=true;const code=a.room.code;
        const invite=new URL(site.href);invite.pathname='/room/'+encodeURIComponent(code);invite.search='';invite.hash='';
        QRCode.toDataURL(invite.href,{errorCorrectionLevel:'M',margin:4,width:296}).then(image=>{if(rooms.player(ws)?.room.code===code){safeSend(ws,{type:'qr',code,image,invite:invite.href});ws.qrRoom=code;}}).catch(()=>rooms.error(ws,'qr')).finally(()=>ws.qrPending=false);
      }else rooms.error(ws,'invalid_message');
    });
    ws.on('close',()=>{connections.delete(ws);rooms.disconnect(ws);});ws.on('error',()=>{});
  });
  let last=performance.now(),acc=0,broadcastAcc=0;
  const loop=setInterval(()=>{const now=performance.now(),elapsed=Math.min(.1,(now-last)/1000);last=now;acc+=elapsed;broadcastAcc+=elapsed;while(acc>=1/60){rooms.tick(1/60);acc-=1/60;}if(broadcastAcc>=1/30){broadcastAcc=0;for(const r of rooms.rooms.values())rooms.broadcastTick(r);}},1000/60);loop.unref();
  const heartbeat=setInterval(()=>{clearExpiredRates();for(const ws of connections){if(!ws.alive||ws.bufferedAmount>MAX_BUFFERED_BYTES){ws.terminate();continue;}ws.alive=false;ws.ping();}},10000);heartbeat.unref();
  // Render routes traffic to the container network interface. Keep local tests
  // on loopback, but never let a production process bind only to localhost.
  const defaultHost=process.env.HOST||(process.env.NODE_ENV==='production'?'0.0.0.0':'127.0.0.1');
  return {server,rooms,wss,social,monitor,listen:(port=Number(process.env.PORT)||8080,host=defaultHost)=>new Promise(resolve=>server.listen(port,host,()=>resolve(server.address()))),close:async()=>{clearInterval(loop);clearInterval(heartbeat);addresses.clear();roomAttempts.clear();compressedCache.clear();compressInFlight.clear();compressedBytes=0;for(const ws of connections)ws.terminate();wss.close();await schrottRuntime.close();schrottWss.close();await new Promise(resolve=>server.close(resolve));await Promise.allSettled([...rooms.pendingRankings]);await social.close();if(portalStorePromise)await (await portalStorePromise).close();monitor.close();}};
}
if(require.main===module){const app=createServer();app.listen().then(a=>console.log(`Arcade room server listening on port ${a.port}`));for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>app.close().then(()=>process.exit(0)));}
module.exports={Rooms,createServer,SnakeDuel,TowerCoop,MinigolfDuel,SalvageCoop,OriginalArenaRelay,clientAddress};

