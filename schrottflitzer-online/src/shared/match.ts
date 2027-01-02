import { CONFIG } from './config.ts';
import { createWorld, resetCar, sanitizeInput, stepWorld, surfacesAt } from './physics.ts';
import { GADGET_RULES, isPortal } from './gadgets.ts';
import { getArenaById } from './arenas/catalog.ts';
import { SeededRng } from './rng.ts';
import { clamp, forward, vec3, wrapAngle } from './math.ts';
import { beforeImpact, distance3, geometryHit, hasLineOfSight, sphereHit } from './geometry.ts';
import type { Vec3 } from './math.ts';
import type { ArenaDefinition, CarInput, CarState } from './types.ts';
import type { GameEvent, ItemKind, MatchMode, MatchResult, MatchState, Participant, PortalKind, Projectile, ProjectileKind } from './combatTypes.ts';
import { isTraining, validateSetup } from './lobbyRules.ts';
import { WEAPONS, WEAPON_KINDS, WEAPON_LIMITS, explosionDamage, explosionRule, muzzleFor, type ExplosiveKind } from './weapons.ts';

const DT = CONFIG.simulation.dt;
const EPS = CONFIG.world.contactEpsilon;
/**
 * Neue Partie. Zulässige Zusammenstellungen regelt `lobbyRules.ts` (1–4 Teilnehmer,
 * Duell = 2, Teams = 1 gegen 1 oder 2 gegen 2). Ein einzelner Teilnehmer ist ein Training.
 */
export function createMatch(arena: ArenaDefinition, participants: Participant[], mode: MatchMode = 'duel', seed = 42, id = `${arena.id}-${seed}`): MatchState {
  if (participants.some(p=>!p.id || !p.name) || new Set(participants.map(p=>p.id)).size !== participants.length) throw new Error('Ungültige Teilnehmerliste.');
  const valid=validateSetup({mode,participants},'match');
  if (!valid.ok) throw new Error(valid.reason);
  const scores: Record<string,number> = Object.create(null) as Record<string,number>;
  participants.forEach(p=>{ scores[mode === 'team' ? p.team! : p.id] = 0; });
  const world = createWorld(arena,seed,participants.map(p=>p.id));
  world.cars.forEach(car=>{ car.spawnProtection=CONFIG.match.spawnProtection; clearItem(car); });
  return {
    id, world, mode, participants:participants.map(p=>({...p})), phase:'countdown', remaining:CONFIG.match.duration,
    countdown:CONFIG.match.countdown, scores, winner:null, projectiles:[], mines:[],
    crates:(arena.itemSpawns ?? arena.spawns.map(s=>s.position)).map((p,i)=>({id:`kiste-${i}`,position:{...p,y:p.y+CONFIG.car.rideHeight},remaining:0})),
    events:[],nextEventId:1,nextEntityId:1,
  };
}
/** Training/freie Fahrt: nur ein Teilnehmer – kein Zeitlimit, kein Sieger, keine Punkte. */
export function isTrainingMatch(match: Pick<MatchState,'participants'>): boolean { return isTraining(match.participants); }
export function areEnemies(match: MatchState, aId: string,bId: string): boolean {
  if(aId===bId) return false;
  const a=match.participants.find(p=>p.id===aId),b=match.participants.find(p=>p.id===bId);
  return !!a && !!b && (match.mode!=='team' || a.team!==b.team);
}
function canHit(match: MatchState,owner: string,target: string): boolean { return owner===target || areEnemies(match,owner,target); }
function emit(match: MatchState,event: Omit<GameEvent,'id'|'tick'>): void {
  match.events.push({...event,position:{...event.position},id:match.nextEventId++,tick:match.world.tick});
  if(match.events.length>CONFIG.combat.maxEvents) match.events.splice(0,match.events.length-CONFIG.combat.maxEvents);
}
function clearItem(car: CarState): void { car.item=null; car.ammo=0; car.weaponCooldown=0; car.burst=false; }
/** Legt einen Gegenstand mit voller Munition in den Platz (überschreibt). */
export function giveItem(car: CarState,kind: ItemKind): void {
  car.item=kind; car.ammo=WEAPONS[kind].ammo; car.weaponCooldown=0; car.burst=false;
}
export function rollItem(match: MatchState): ItemKind {
  const rng=new SeededRng(match.world.rngState);
  let value=rng.next()*WEAPON_KINDS.reduce((sum,kind)=>sum+WEAPONS[kind].weight,0);
  match.world.rngState=rng.state;
  for(const kind of WEAPON_KINDS) { value-=WEAPONS[kind].weight; if(value<0) return kind; }
  return 'rocket';
}
export function knockOut(match: MatchState,car: CarState,attackerId?: string): void {
  if(car.health<=0) return;
  car.health=0; car.respawnRemaining=CONFIG.match.respawnDelay; clearItem(car); car.velocity=vec3();
  car.shieldRemaining=0; car.spawnProtection=0; car.frostRemaining=0; car.gloveRemaining=0; car.resetRemaining=0;
  const credited=attackerId && areEnemies(match,attackerId,car.id) ? match.participants.find(p=>p.id===attackerId) : undefined;
  if(credited) match.scores[match.mode==='team' ? credited.team! : credited.id]+=CONFIG.match.pointsPerKill;
  emit(match,{type:'kill',position:car.position,actorId:credited?.id,targetId:car.id});
}
function fall(match: MatchState,car: CarState): void {
  const last=car.lastEnemyHit;
  knockOut(match,car,last && match.world.elapsed-last.time<=CONFIG.match.creditWindow ? last.id : undefined);
}
export function damageCar(match: MatchState,car: CarState,ownerId: string,amount: number,impulse: Vec3 = vec3(),frost = false): boolean {
  if(car.health<=0 || !canHit(match,ownerId,car.id) || car.shieldRemaining>0 || car.spawnProtection>0) return false;
  const lethal=amount>=car.health;
  if(!lethal) car.health=Math.max(0,car.health-amount);
  car.velocity.x+=impulse.x; car.velocity.y+=impulse.y; car.velocity.z+=impulse.z;
  if(impulse.y>0) car.grounded=false;
  if(ownerId===car.id) car.lastEnemyHit=null;
  if(frost && car.frostImmuneRemaining<=0) {
    car.frostRemaining=WEAPONS.frost.duration;
    car.frostImmuneRemaining=WEAPONS.frost.duration+WEAPONS.frost.immunity;
  }
  if(areEnemies(match,ownerId,car.id)) car.lastEnemyHit={id:ownerId,time:match.world.elapsed};
  emit(match,{type:'hit',position:car.position,actorId:ownerId,targetId:car.id,damage:amount});
  if(lethal) knockOut(match,car,ownerId);
  return true;
}
/**
 * Explosion mit drei Schadenszonen (direkt / nah / Rand, siehe weapons.ts).
 * 3D-Abstand zählt; massive Deckung (Boxen, Rampen, Boden) blockt Schaden und Rückstoß.
 * `directId`: unmittelbar getroffenes Fahrzeug (voller Direktschaden, ohne Deckungsprüfung –
 * der Aufschlag-Sweep hat die Sichtlinie bereits geprüft).
 */
export function explode(match: MatchState,arena: ArenaDefinition,position: Vec3,ownerId: string,item: ExplosiveKind,directId?: string): void {
  const rule=explosionRule(item);
  emit(match,{type:'explosion',position,actorId:ownerId,item,radius:rule.radius});
  for(const car of match.world.cars) {
    if(car.health<=0) continue;
    const direct=car.id===directId;
    const distance=distance3(position,car.position);
    if(!direct && (distance>=rule.radius || !hasLineOfSight(arena,position,car.position))) continue;
    const damage=explosionDamage(rule,distance,direct);
    if(damage<=0) continue;
    const factor=damage/rule.direct;
    const dx=car.position.x-position.x,dz=car.position.z-position.z,horizontal=Math.hypot(dx,dz);
    const fallback=forward(car.heading);
    const direction={x:horizontal>EPS ? dx/horizontal : -fallback.x,y:CONFIG.combat.verticalKnockback,z:horizontal>EPS ? dz/horizontal : -fallback.z};
    damageCar(match,car,ownerId,damage,{x:direction.x*rule.knockback*factor,y:direction.y*rule.knockback*factor,z:direction.z*rule.knockback*factor});
  }
}
/** Lokale Mündung (x rechts, y oben, z vorn) → Weltposition; Neigung des Untergrunds wird berücksichtigt. */
export function muzzleWorld(car: CarState,local: Vec3,slope = groundSlope(car)): Vec3 {
  const c=Math.cos(car.heading),s=Math.sin(car.heading);
  return {x:car.position.x+local.x*c+local.z*s,y:car.position.y+local.y+slope*local.z,z:car.position.z-local.x*s+local.z*c};
}
function groundSlope(car: CarState,heading = car.heading): number {
  if(!car.grounded) return 0;
  const direction=forward(heading);
  return -(car.groundNormal.x*direction.x+car.groundNormal.z*direction.z)/car.groundNormal.y;
}
/** Geschoss an der Mündung erzeugen; ist die Mündung hinter einer Wand, startet es knapp davor. */
function launch(match: MatchState,arena: ArenaDefinition,car: CarState,kind: ProjectileKind,muzzle: Vec3,speed: number,remaining: number,yawOffset = 0,pitchOffset = 0): void {
  const heading=wrapAngle(car.heading+yawOffset);
  const slope=groundSlope(car,heading);
  const pitch=Math.atan(slope)+pitchOffset;
  const direction=forward(heading);
  const velocity={x:direction.x*Math.cos(pitch)*speed,y:Math.sin(pitch)*speed,z:direction.z*Math.cos(pitch)*speed};
  const end=muzzleWorld(car,muzzle,groundSlope(car));
  const t=geometryHit(arena,car.position,end);
  const position=t===undefined ? end : beforeImpact(car.position,end,t);
  if(match.projectiles.length>=WEAPON_LIMITS.maxProjectiles) match.projectiles.shift();
  match.projectiles.push({id:match.nextEntityId++,kind,ownerId:car.id,position,velocity,heading,age:0,remaining,...(kind==='cannon' ? {bounces:0} : {})});
}
function placeMine(match: MatchState,arena: ArenaDefinition,car: CarState): void {
  const direction=forward(car.heading),slope=groundSlope(car),offset=WEAPONS.mine.offset;
  const position={x:car.position.x-direction.x*offset,y:car.position.y-slope*offset,z:car.position.z-direction.z*offset};
  const surface=surfacesAt(arena,position).filter(s=>s.height<=position.y).sort((a,b)=>b.height-a.height)[0];
  if(!surface) return; // Keine schwebenden Minen hinter einer Absturzkante.
  position.y=surface.height+CONFIG.car.rideHeight;
  // Erst auf die Fahrbahn projizieren, dann Deckung prüfen; bergab bleibt die Mine hinter dem Auto.
  if(!hasLineOfSight(arena,car.position,position)) Object.assign(position,car.position);
  const fallback=surfacesAt(arena,position).filter(s=>s.height<=position.y).sort((a,b)=>b.height-a.height)[0];
  if(!fallback) return;
  position.y=fallback.height+CONFIG.car.rideHeight;
  if(match.mines.length>=WEAPON_LIMITS.maxMines) match.mines.shift();
  match.mines.push({id:match.nextEntityId++,ownerId:car.id,position,age:0,armed:false});
}
/** Eine Nutzung des gehaltenen Gegenstands; senkt die Munition und leert den Platz bei 0. */
function useItem(match: MatchState,arena: ArenaDefinition,car: CarState): boolean {
  const kind=car.item;
  if(!kind || (car.weaponCooldown ?? 0)>EPS) return false;
  const rule=WEAPONS[kind];
  const ammo=car.ammo>0 ? car.ammo : rule.ammo; // Fallback für Zustände ohne Munitionsfeld.
  const shot=Math.max(0,rule.ammo-ammo);
  car.ammo=ammo-1; car.weaponCooldown=rule.fireInterval;
  if(car.ammo<=0) clearItem(car);
  if(kind!=='shield') car.spawnProtection=0;
  const muzzle=muzzleFor(kind,shot);
  emit(match,{type:'attack',position:muzzleWorld(car,muzzle,groundSlope(car)),actorId:car.id,item:kind});
  switch(kind) {
    case 'shield':
      car.shieldRemaining=WEAPONS.shield.duration; car.frostRemaining=0; break;
    case 'glove': {
      const g=WEAPONS.glove,direction=forward(car.heading);
      car.gloveRemaining=g.duration;
      for(const target of match.world.cars) {
        const distance=distance3(car.position,target.position);
        const angle=wrapAngle(Math.atan2(target.position.x-car.position.x,target.position.z-car.position.z)-car.heading);
        if(target.id!==car.id && distance<=g.range && Math.abs(angle)<=g.cone && hasLineOfSight(arena,car.position,target.position)) {
          damageCar(match,target,car.id,g.damage,{x:direction.x*g.knockback,y:g.lift,z:direction.z*g.knockback});
        }
      }
      break;
    }
    case 'mine': placeMine(match,arena,car); break;
    case 'mg': {
      const pattern=WEAPONS.mg.spreadPattern;
      launch(match,arena,car,'bullet',muzzle,WEAPONS.mg.speed,WEAPONS.mg.lifetime,pattern[shot%pattern.length]*WEAPONS.mg.spread);
      break;
    }
    case 'heavy': launch(match,arena,car,'heavy',muzzle,WEAPONS.heavy.speed,WEAPONS.heavy.lifetime); break;
    case 'cannon': launch(match,arena,car,'cannon',muzzle,WEAPONS.cannon.speed,WEAPONS.cannon.lifetime,0,WEAPONS.cannon.launchPitch); break;
    case 'rocket': launch(match,arena,car,'rocket',muzzle,WEAPONS.rocket.speed,WEAPONS.rocket.lifetime); break;
    case 'frost': launch(match,arena,car,'frost',muzzle,WEAPONS.frost.speed,WEAPONS.frost.lifetime); break;
    case 'megabomb': launch(match,arena,car,'megabomb',muzzle,WEAPONS.megabomb.speed,WEAPONS.megabomb.countdown,0,WEAPONS.megabomb.launchPitch); break;
  }
  return true;
}
/** Leichtes Nachlenken: nur Gegner im kleinen vorderen Kegel, in Reichweite und mit freier Sichtlinie. */
function homeRocket(match: MatchState,arena: ArenaDefinition,p: Projectile): void {
  const R=WEAPONS.rocket;
  let best: CarState | undefined; let bestDistance: number=R.homingRange;
  const pitch=Math.atan2(p.velocity.y,Math.hypot(p.velocity.x,p.velocity.z));
  for(const car of match.world.cars) {
    if(car.health<=0 || !areEnemies(match,p.ownerId,car.id)) continue;
    const distance=distance3(car.position,p.position);
    const angle=wrapAngle(Math.atan2(car.position.x-p.position.x,car.position.z-p.position.z)-p.heading);
    const elevation=Math.atan2(car.position.y-p.position.y,Math.hypot(car.position.x-p.position.x,car.position.z-p.position.z));
    if(distance<bestDistance && Math.abs(elevation-pitch)<R.homingCone && Math.abs(angle)<R.homingCone && hasLineOfSight(arena,p.position,car.position)) {best=car;bestDistance=distance;}
  }
  if(!best) return;
  const turn=wrapAngle(Math.atan2(best.position.x-p.position.x,best.position.z-p.position.z)-p.heading);
  p.heading=wrapAngle(p.heading+clamp(turn,-R.homingRate*DT,R.homingRate*DT));
  const elevation=Math.atan2(best.position.y-p.position.y,Math.hypot(best.position.x-p.position.x,best.position.z-p.position.z));
  const nextPitch=pitch+clamp(elevation-pitch,-R.homingRate*DT,R.homingRate*DT);
  const direction=forward(p.heading);
  p.velocity.x=direction.x*Math.cos(nextPitch)*R.speed;p.velocity.z=direction.z*Math.cos(nextPitch)*R.speed;p.velocity.y=Math.sin(nextPitch)*R.speed;
}
const PROBES=Array.from({length:16},(_,i)=>({x:Math.sin(i*Math.PI/8),z:Math.cos(i*Math.PI/8)}));
/**
 * Abprall der Kanonenkugel. Boden/Decke: vertikale Spiegelung. Wand: Normale aus kurzen
 * Sondenstrahlen rund um den Kontaktpunkt (funktioniert auch mit gedrehten Boxen).
 */
function bounce(arena: ArenaDefinition,p: Projectile,contact: Vec3): void {
  const C=WEAPONS.cannon,pad=C.ballRadius;
  const probeY=Math.sign(p.velocity.y)*Math.max(Math.abs(p.velocity.y*DT),0.15);
  const vertical=probeY!==0 && geometryHit(arena,contact,{...contact,y:contact.y+probeY},pad)!==undefined;
  if(vertical) {
    p.velocity.y=-p.velocity.y*C.restitution;p.velocity.x*=C.bounceFriction;p.velocity.z*=C.bounceFriction;
    return;
  }
  let nx=0,nz=0;
  for(const probe of PROBES) {
    if(geometryHit(arena,contact,{x:contact.x+probe.x*0.2,y:contact.y,z:contact.z+probe.z*0.2},pad)!==undefined) {nx-=probe.x;nz-=probe.z;}
  }
  let length=Math.hypot(nx,nz);
  if(length<EPS) {nx=-p.velocity.x;nz=-p.velocity.z;length=Math.hypot(nx,nz)||1;}
  nx/=length;nz/=length;
  const into=p.velocity.x*nx+p.velocity.z*nz;
  if(into<0) {p.velocity.x-=(1+C.restitution)*into*nx;p.velocity.z-=(1+C.restitution)*into*nz;}
  p.velocity.y*=C.bounceFriction;
  p.heading=Math.atan2(p.velocity.x,p.velocity.z);
}
const HIT_RADIUS: Record<Exclude<ProjectileKind,'megabomb'>,number> = {
  rocket:WEAPONS.rocket.hitRadius,bullet:WEAPONS.mg.hitRadius,heavy:WEAPONS.heavy.hitRadius,cannon:WEAPONS.cannon.hitRadius,frost:WEAPONS.frost.hitRadius,
};
/** Darf das Geschoss den eigenen Schützen treffen (nach kurzer Schonzeit)? Nur Explosivgeschosse. */
function ownerHittable(p: Projectile): boolean {
  if(p.kind==='rocket') return p.age>=WEAPONS.rocket.ownerGrace;
  if(p.kind==='cannon') return p.age>=WEAPONS.cannon.ownerGrace;
  return false;
}
/** Pro Tick: Segment-Sweep gegen Geometrie und Fahrzeuge – kein Durchtunneln dünner Boxen. */
function stepProjectiles(match: MatchState,arena: ArenaDefinition): void {
  match.projectiles=match.projectiles.filter(p=>{
    p.age+=DT; p.remaining=Math.max(0,p.remaining-DT);
    if(p.kind==='rocket') homeRocket(match,arena,p);
    if(p.kind==='megabomb') p.velocity.y-=CONFIG.world.gravity*DT;
    if(p.kind==='cannon') p.velocity.y-=WEAPONS.cannon.gravity*DT;
    const next={x:p.position.x+p.velocity.x*DT,y:p.position.y+p.velocity.y*DT,z:p.position.z+p.velocity.z*DT};
    if(p.kind==='megabomb' && p.velocity.y<=0) {
      const surface=surfacesAt(arena,next).filter(s=>s.height<p.position.y && next.y<=s.height+CONFIG.car.rideHeight).sort((a,b)=>b.height-a.height)[0];
      if(surface) {next.y=surface.height+CONFIG.car.rideHeight;p.velocity.y=0;}
    }
    // Kanonenkugel: Mittelpunkt läuft um den Kugelradius über dem Boden; Sweep gegen aufgeblähte Geometrie.
    const wall=geometryHit(arena,p.position,next,p.kind==='cannon' ? WEAPONS.cannon.ballRadius : 0);
    let hit: CarState | undefined,hitTime=wall ?? Infinity;
    if(p.kind!=='megabomb') for(const car of match.world.cars) {
      if(car.health<=0 || !canHit(match,p.ownerId,car.id) || (car.id===p.ownerId && !ownerHittable(p)) || !hasLineOfSight(arena,p.position,car.position)) continue;
      const t=sphereHit(p.position,next,car.position,CONFIG.car.radius+HIT_RADIUS[p.kind]);
      if(t!==undefined && t<hitTime) {hit=car;hitTime=t;}
    }
    if(hitTime!==Infinity) {
      const contact=beforeImpact(p.position,next,hitTime);
      if(p.kind==='megabomb') {p.position=contact;p.velocity=vec3();}
      else if(p.kind==='cannon' && !hit && (p.bounces ?? 0)<WEAPONS.cannon.maxBounces) {
        p.position=contact;p.bounces=(p.bounces ?? 0)+1;bounce(arena,p,contact);
      } else {
        p.position=contact;
        if(p.kind==='rocket' || p.kind==='cannon') explode(match,arena,contact,p.ownerId,p.kind,hit?.id);
        else if(hit) {
          const speed=Math.hypot(p.velocity.x,p.velocity.z)||1;
          if(p.kind==='frost') damageCar(match,hit,p.ownerId,WEAPONS.frost.damage,vec3(),true);
          else {
            const rule=p.kind==='heavy' ? WEAPONS.heavy : WEAPONS.mg;
            damageCar(match,hit,p.ownerId,rule.damage,{x:p.velocity.x/speed*rule.knockback,y:0,z:p.velocity.z/speed*rule.knockback});
          }
        }
        return false;
      }
    } else p.position=next;
    if(p.kind==='megabomb') {
      const damping=Math.exp(-WEAPONS.megabomb.drag*DT);
      p.velocity.x*=damping;p.velocity.z*=damping;
    }
    if(p.remaining<=EPS) {
      if(p.kind==='rocket' || p.kind==='cannon' || p.kind==='megabomb') explode(match,arena,p.position,p.ownerId,p.kind);
      return false;
    }
    return true;
  });
}
function respawn(match: MatchState,arena: ArenaDefinition,car: CarState): void {
  let best=car.spawnIndex,bestDistance=-1,bestClearance=-1;
  const living=match.world.cars.filter(other=>other!==car && other.health>0);
  const enemies=living.filter(other=>areEnemies(match,car.id,other.id));
  for(let offset=0;offset<arena.spawns.length;offset++) {
    const index=(car.spawnIndex+offset)%arena.spawns.length,spawn=arena.spawns[index];
    const center={...spawn.position,y:spawn.position.y+CONFIG.car.rideHeight};
    const clearance=Math.min(...living.map(other=>distance3(center,other.position)));
    const distance=Math.min(...(enemies.length ? enemies : living).map(other=>distance3(spawn.position,other.position)));
    const free=clearance>=CONFIG.car.radius*CONFIG.car.spawnClearance;
    const bestFree=bestClearance>=CONFIG.car.radius*CONFIG.car.spawnClearance;
    if((free && !bestFree) || (free===bestFree && (free ? distance>bestDistance : clearance>bestClearance))) {
      best=index;bestDistance=distance;bestClearance=clearance;
    }
  }
  const spawn=arena.spawns[best];
  const fresh=createWorld(arena,match.world.seed,[car.id]).cars[0];
  Object.assign(car,fresh,{spawnIndex:best,position:{...spawn.position,y:spawn.position.y+CONFIG.car.rideHeight},heading:spawn.heading,spawnProtection:CONFIG.match.spawnProtection});
  clearItem(car);
  emit(match,{type:'respawn',position:car.position,targetId:car.id});
}
function checkFinish(match: MatchState): void {
  if(isTrainingMatch(match)) return; // Training endet nur über das Menü.
  const sorted=Object.entries(match.scores).sort((a,b)=>b[1]-a[1]);
  const uniqueLead=sorted.length>1 && sorted[0][1]>sorted[1][1];
  if((match.phase==='playing' && match.remaining<=EPS) || match.phase==='overtime') {
    if(uniqueLead) {
      match.phase='finished';match.remaining=0;match.winner=sorted[0][0];
      emit(match,{type:'finish',position:vec3()});
    } else if(match.phase!=='overtime') {
      match.phase='overtime';match.remaining=0;emit(match,{type:'overtime',position:vec3()});
    }
  }
}
/** Shared start transition also used by server rooms with a zero countdown. */
export function beginMatch(match: MatchState): void {
  if(match.phase!=='countdown') return;
  match.countdown=0;match.phase='playing';emit(match,{type:'start',position:vec3()});
}
/** The only match advancement entry point, called at fixed CONFIG.simulation.dt on client/server. */
export function stepMatch(match: MatchState,arena: ArenaDefinition,inputs: Readonly<Record<string,Partial<CarInput>>> = {}): void {
  if(match.phase==='finished') return;
  if(match.phase==='countdown') {
    match.world.tick++;match.world.elapsed=match.world.tick*DT;
    match.countdown=Math.max(0,match.countdown-DT);
    if(match.countdown<=EPS) {beginMatch(match);}
    return;
  }
  for(const car of match.world.cars) {
    if(car.health<=0) {
      car.respawnRemaining=Math.max(0,car.respawnRemaining-DT);
      if(car.respawnRemaining<=EPS) respawn(match,arena,car);
      continue;
    }
    const shield=car.shieldRemaining;
    car.shieldRemaining=Math.max(0,shield-DT);car.spawnProtection=Math.max(0,car.spawnProtection-DT);
    car.frostRemaining=Math.max(0,car.frostRemaining-DT);car.frostImmuneRemaining=Math.max(0,car.frostImmuneRemaining-DT);
    car.gloveRemaining=Math.max(0,car.gloveRemaining-DT);car.weaponCooldown=Math.max(0,(car.weaponCooldown ?? 0)-DT);
    if(shield>0 && car.shieldRemaining===0) emit(match,{type:'shieldEnd',position:car.position,targetId:car.id});
  }
  for(const car of match.world.cars) {
    if(car.health<=0)continue;
    const input=sanitizeInput(inputs[car.id]);
    // Ein Druck = eine Nutzung. Dauerfeuer (MG) nur, solange die auslösende Taste gehalten wird;
    // ein später gefüllter Platz feuert bei gehaltener Taste nie automatisch.
    if(!input.item) car.burst=false;
    else if(!car.itemHeld) {
      const kind=car.item;
      if(useItem(match,arena,car) && kind && WEAPONS[kind].automatic && car.item===kind) car.burst=true;
    } else if(car.burst && car.item && WEAPONS[car.item].automatic) useItem(match,arena,car);
    else car.burst=false;
    car.itemHeld=input.item;
  }
  stepWorld(match.world,arena,inputs,{onFall:car=>fall(match,car),onImpact:(a,b,impulse,approachA,approachB)=>{
    if(impulse<CONFIG.car.ramCreditImpulse || !areEnemies(match,a.id,b.id)) return;
    if(approachA>=CONFIG.car.ramCreditImpulse) b.lastEnemyHit={id:a.id,time:match.world.elapsed};
    if(approachB>=CONFIG.car.ramCreditImpulse) a.lastEnemyHit={id:b.id,time:match.world.elapsed};
  }});
  if(handlePortals(match,arena)) return;
  stepProjectiles(match,arena);
  const M=WEAPONS.mine;
  match.mines=match.mines.filter(mine=>{
    mine.age+=DT;mine.armed=mine.age>=M.armDelay;
    if(mine.age>=M.lifetime) return false;
    if(!mine.armed) return true;
    const trigger=match.world.cars.filter(car=>car.health>0 && car.spawnProtection<=0 && car.shieldRemaining<=0 && canHit(match,mine.ownerId,car.id)
      && distance3(mine.position,car.position)<=M.triggerRadius && hasLineOfSight(arena,mine.position,car.position))
      .sort((a,b)=>distance3(mine.position,a.position)-distance3(mine.position,b.position))[0];
    if(trigger) {explode(match,arena,mine.position,mine.ownerId,'mine',trigger.id);return false;}
    return true;
  });
  for(const crate of match.crates) {
    crate.remaining=Math.max(0,crate.remaining-DT);
    if(crate.remaining>0) continue;
    const car=match.world.cars.find(car=>car.health>0 && !car.item && Math.abs(car.position.y-crate.position.y)<=WEAPON_LIMITS.pickupHeight
      && distance3(car.position,crate.position)<=WEAPON_LIMITS.pickupRadius && hasLineOfSight(arena,car.position,crate.position));
    if(car) {
      giveItem(car,rollItem(match));crate.remaining=WEAPON_LIMITS.crateRespawn;
      emit(match,{type:'pickup',position:crate.position,actorId:car.id,item:car.item!});
    }
  }
  if(match.phase==='playing' && !isTrainingMatch(match)) match.remaining=Math.max(0,match.remaining-DT);
  checkFinish(match);
}
/** Sind die Arena-Portale schon offen (nach portalOpenAfter Sekunden in dieser Arena)? */
export function portalsOpen(match: Pick<MatchState,'arenaTime'|'phase'>): boolean {
  return (match.phase==='playing' || match.phase==='overtime') && (match.arenaTime ?? 0)>=GADGET_RULES.portalOpenAfter;
}
/**
 * Fährt ein Kart in einen Tunnel/eine Tiefgarage/eine Himmelsschanze, wechseln ALLE Teilnehmer gemeinsam
 * in die Ziel-Arena (Punkte, Lebenspunkte und Gegenstände bleiben). So funktioniert es gleich für
 * Splitscreen, Teams, Bots und Online. Gibt true zurück, wenn gewechselt wurde.
 */
function handlePortals(match: MatchState,arena: ArenaDefinition): boolean {
  match.arenaTime=(match.arenaTime ?? 0)+DT;
  let target: string | undefined, actor: CarState | undefined;
  for(const car of match.world.cars) {
    // Nur Menschen lösen den gemeinsamen Wechsel aus: ein Bot, der ins Tor gedrängt wird, reißt niemanden aus dem Kampf.
    const bot=match.participants.find(p=>p.id===car.id)?.bot ?? false;
    if(car.portalRequest && !target && car.health>0 && !bot) {target=car.portalRequest;actor=car;}
    delete car.portalRequest;
  }
  if(!target || !actor || !portalsOpen(match) || target===arena.id) return false;
  const next=getArenaById(target);
  if(next.id!==target) return false;
  const kind=(arena.gadgets ?? []).find(g=>isPortal(g.kind) && g.link===target)?.kind;
  switchMatchArena(match,arena,next,actor.id,kind && isPortal(kind) ? kind : undefined);
  return true;
}
/**
 * Laufende Megabomben und liegende Minen verschwinden beim Wechsel. Fair: die verbrauchte Ladung
 * geht an den Besitzer zurück (gleicher Gegenstand → +1 Munition, leerer Platz → Gegenstand mit dieser Munition).
 */
function refundVanishingWeapons(match: MatchState): void {
  const refunds=new Map<string,Map<ItemKind,number>>();
  const add=(owner: string,kind: ItemKind)=>{ const m=refunds.get(owner) ?? new Map<ItemKind,number>(); m.set(kind,(m.get(kind) ?? 0)+1); refunds.set(owner,m); };
  for(const p of match.projectiles) if(p.kind==='megabomb') add(p.ownerId,'megabomb');
  for(const mine of match.mines) add(mine.ownerId,'mine');
  for(const car of match.world.cars) {
    const owed=refunds.get(car.id);
    if(!owed || car.health<=0) continue;
    for(const kind of ['megabomb','mine'] as const) {
      const count=owed.get(kind) ?? 0;
      if(count<=0) continue;
      if(car.item===kind) car.ammo=Math.min(WEAPONS[kind].ammo,car.ammo+count);
      else if(!car.item) { giveItem(car,kind); car.ammo=Math.min(WEAPONS[kind].ammo,count); }
    }
  }
}
/** Wechselt die laufende Partie in eine andere Arena; Karts erscheinen gestaffelt vor dem Rückweg-Portal. */
export function switchMatchArena(match: MatchState,from: ArenaDefinition,to: ArenaDefinition,actorId?: string,portalKind?: PortalKind): void {
  const world=match.world;
  world.arenaId=to.id;
  match.previousArenaId=from.id;
  match.arenaTime=0;
  refundVanishingWeapons(match);
  match.projectiles=[];match.mines=[];
  match.crates=(to.itemSpawns ?? to.spawns.map(s=>s.position)).map((p,i)=>({id:`kiste-${i}`,position:{...p,y:p.y+CONFIG.car.rideHeight},remaining:0}));
  const exit=(to.gadgets ?? []).find(g=>isPortal(g.kind) && g.link===from.id);
  world.cars.forEach((car,index)=>{
    resetCar(car,to,world.cars,'portal');
    if(exit) {
      const fx=Math.sin(exit.yaw),fz=Math.cos(exit.yaw),rx=Math.cos(exit.yaw),rz=-Math.sin(exit.yaw);
      const lane=(index%4)-1.5,row=Math.floor(index/4);
      car.position={x:exit.position.x+fx*(GADGET_RULES.teleportExit+4+row*4)+rx*lane*2.6,y:exit.position.y+CONFIG.car.rideHeight,z:exit.position.z+fz*(GADGET_RULES.teleportExit+4+row*4)+rz*lane*2.6};
      car.heading=exit.yaw;
      car.velocity={x:fx*6,y:0,z:fz*6};
      car.resetAnchor={...car.position};car.stuckAnchor={...car.position};
    }
    car.portalRequest=undefined;
    car.gadgetCooldown=1.5;
    car.gadgetBounceCooldown=0;car.gadgetRingCooldown=0;car.gadgetHopCooldown=0;
    if(car.health>0) car.spawnProtection=Math.max(car.spawnProtection,CONFIG.match.spawnProtection);
  });
  emit(match,{type:'arena',position:exit?.position ?? to.spawns[0].position,actorId,targetId:to.id,...(portalKind ? {portalKind} : {})});
}
export function matchResult(match: MatchState): MatchResult {
  return {id:match.id,mode:match.mode,arena:match.world.arenaId,winner:match.winner,participants:match.participants.map(p=>({...p})),results:Object.entries(match.scores).map(([id,score])=>({id,score}))};
}
