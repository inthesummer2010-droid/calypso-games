import { CONFIG } from '../shared/config.ts';
import { areEnemies, muzzleWorld } from '../shared/match.ts';
import { WEAPONS, muzzleFor } from '../shared/weapons.ts';
import { distance3, hasLineOfSight } from '../shared/geometry.ts';
import { clamp, dot2, forward, wrapAngle } from '../shared/math.ts';
import { NEUTRAL_INPUT } from '../shared/types.ts';
import type { Vec3 } from '../shared/math.ts';
import type { ArenaDefinition, ArenaWaypoint, CarInput, CarState } from '../shared/types.ts';
import type { MatchState } from '../shared/combatTypes.ts';

export type BotState = 'seekItem' | 'chaseEnemy' | 'fleeDanger' | 'unstuck';
/**
 * Lokale Einsatzwerte der Bots für die Waffen (Reichweiten in m, Kegel in rad).
 * Abgeleitet aus WEAPONS; CONFIG.bot bleibt unverändert.
 */
export const BOT_WEAPON_USE = {
  /** Weitsicht für Fernwaffen (nur mit freier Sichtlinie). */
  longRange: 55,
  rocketRange: WEAPONS.rocket.speed*WEAPONS.rocket.lifetime*0.85,
  mgRange: WEAPONS.mg.speed*WEAPONS.mg.lifetime*0.8,
  mgCone: 0.2,
  heavyRange: WEAPONS.heavy.speed*WEAPONS.heavy.lifetime*0.9,
  heavyMinRange: 6,
  /** Kanonenkugel: mittlere Distanz, grob im Bereich des ersten Aufschlags. */
  cannonMin: 10,
  cannonMax: 26,
  cannonCone: 0.18,
  frostRange: WEAPONS.frost.speed*WEAPONS.frost.lifetime*0.9,
  /** Abstand nehmen (Mine: Verfolger nach hinten bringen; Kanone/schweres Geschoss: Mindestdistanz). */
  retreatDistance: 12,
  /** Nach so langer Haltezeit ohne Gelegenheit wird großzügiger eingesetzt (kein Patt). */
  impatientAfter: 10,
} as const;
/** Soll der Bot mit dieser Waffe zuerst Abstand gewinnen? */
function retreat(item: CarState['item'],distance: number): boolean {
  if(item==='mine') return distance<CONFIG.bot.mineRange*1.6;
  if(item==='cannon') return distance<BOT_WEAPON_USE.cannonMin;
  if(item==='heavy') return distance<BOT_WEAPON_USE.heavyMinRange;
  return false;
}
/** Zielt der gewählte Lauf auf den Gegner und ist die Schusslinie frei (keine Schüsse durch Wände)? */
function clearShot(arena: ArenaDefinition,car: CarState,target: Vec3): boolean {
  const kind=car.item;
  if(!kind) return false;
  const rule=WEAPONS[kind];
  const shot=Math.max(0,rule.ammo-(car.ammo>0 ? car.ammo : rule.ammo));
  return hasLineOfSight(arena,muzzleWorld(car,muzzleFor(kind,shot)),target) && hasLineOfSight(arena,car.position,target);
}
const eye = (point: Vec3): Vec3 => ({...point,y:point.y+CONFIG.car.rideHeight});
function clearDrive(arena: ArenaDefinition,from: Vec3,to: Vec3): boolean {
  if(Math.abs(to.y-from.y)>CONFIG.car.maxStepHeight)return false;
  const dx=to.x-from.x,dz=to.z-from.z,length=Math.hypot(dx,dz)||1;
  // Horizontal clearance only: expanding the ground vertically would block every road.
  return [-CONFIG.bot.clearance,0,CONFIG.bot.clearance].every(offset=>
    hasLineOfSight(arena,{x:from.x+dz/length*offset,y:from.y,z:from.z-dx/length*offset},
      {x:to.x+dz/length*offset,y:to.y,z:to.z-dx/length*offset}));
}
/** Shortest route over the arena's authored graph, including explicit ramp links. */
export function waypointRoute(arena: ArenaDefinition,from: Vec3,to: Vec3): Vec3[] {
  const nodes=arena.waypoints ?? [];
  if(nodes.length===0) return [to];
  const nearest=(point: Vec3): ArenaWaypoint | undefined => [...nodes].sort((a,b)=>distance3(eye(a.position),point)-distance3(eye(b.position),point))
    .find(node=>clearDrive(arena,point,eye(node.position))) ?? [...nodes].sort((a,b)=>distance3(eye(a.position),point)-distance3(eye(b.position),point)).find(node=>hasLineOfSight(arena,point,eye(node.position)));
  const start=nearest(from),end=nearest(to);
  if(!start || !end) return [to];
  const distances=new Map<string,number>([[start.id,0]]),previous=new Map<string,string>();
  const todo=new Set(nodes.map(n=>n.id));
  while(todo.size) {
    const id=[...todo].sort((a,b)=>(distances.get(a)??Infinity)-(distances.get(b)??Infinity))[0];
    todo.delete(id);
    if(id===end.id || !distances.has(id)) break;
    const node=nodes.find(n=>n.id===id)!;
    for(const neighborId of node.neighbors) {
      const neighbor=nodes.find(n=>n.id===neighborId);
      if(!neighbor || !todo.has(neighborId)) continue;
      const distance=distances.get(id)!+distance3(node.position,neighbor.position);
      if(distance<(distances.get(neighborId)??Infinity)) {distances.set(neighborId,distance);previous.set(neighborId,id);}
    }
  }
  if(!distances.has(end.id)) return [eye(start.position)];
  const route=[end];
  while(route[0].id!==start.id) {
    const node=nodes.find(n=>n.id===previous.get(route[0].id));
    if(!node) break;
    route.unshift(node);
  }
  return [...route.map(n=>eye(n.position)),to];
}

/** Produces inputs only. All movement, items, health and scoring remain in shared rules. */
export class BotController {
  state: BotState = 'seekItem';
  private anchor?: Vec3;
  private stationary = 0;
  private reverseRemaining = 0;
  private patrol = 0;
  private route: Vec3[] = [];
  private goal?: Vec3;
  private attackHeld = false;
  private lastSeenEnemy?: Vec3;
  private holdTime = 0;
  private arenaId?: string;
  constructor(readonly id: string) {}
  read(match: MatchState,arena: ArenaDefinition): CarInput {
    if(this.arenaId!==arena.id) {this.arenaId=arena.id;this.route=[];this.goal=undefined;this.lastSeenEnemy=undefined;this.anchor=undefined;}
    const car=match.world.cars.find(c=>c.id===this.id);
    if(!car || car.health<=0 || (match.phase!=='playing' && match.phase!=='overtime')) {
      this.anchor=undefined;this.stationary=0;this.reverseRemaining=0;this.route=[];this.goal=undefined;this.attackHeld=false;this.lastSeenEnemy=undefined;this.holdTime=0;
      return {...NEUTRAL_INPUT};
    }
    const dt=CONFIG.simulation.dt,B=CONFIG.bot;
    if(!this.anchor || distance3(this.anchor,car.position)>B.movementThreshold) {this.anchor={...car.position};this.stationary=0;}
    else this.stationary+=dt;
    if(this.stationary>B.unstuckAfter && this.reverseRemaining<=0) {this.reverseRemaining=B.unstuckDuration;this.stationary=0;this.route=[];}
    if(this.reverseRemaining>0) {
      this.reverseRemaining-=dt;this.state='unstuck';this.attackHeld=false;
      return {...NEUTRAL_INPUT,throttle:-1,steer:this.patrol%2 ? -1 : 1};
    }
    const visible=(position: Vec3,range: number = B.visionRange) => distance3(car.position,position)<=range && hasLineOfSight(arena,car.position,position);
    // Fernwaffen (schweres Geschoss, Rakete) sehen weiter – aber nur mit freier Sichtlinie.
    const longRange=car.item==='heavy' || car.item==='rocket';
    const enemies=match.world.cars.filter(c=>c.health>0 && areEnemies(match,car.id,c.id) && visible(c.position,longRange ? Math.max(B.visionRange,BOT_WEAPON_USE.longRange) : B.visionRange))
      .sort((a,b)=>distance3(car.position,a.position)-distance3(car.position,b.position));
    const enemy=enemies[0];
    if(enemy) this.lastSeenEnemy={...enemy.position};
    // Only react to visible hazards. Teammate mines cannot harm this car.
    const dangers=[...match.mines.filter(m=>(m.ownerId===car.id || areEnemies(match,car.id,m.ownerId)) && visible(m.position)).map(m=>({position:m.position,radius:WEAPONS.mine.explosion.radius})),
      ...match.projectiles.filter(p=>p.kind==='megabomb' && (p.ownerId===car.id || areEnemies(match,car.id,p.ownerId)) && visible(p.position)).map(p=>({position:p.position,radius:WEAPONS.megabomb.explosion.radius}))]
      .filter(d=>distance3(car.position,d.position)<d.radius+B.dangerMargin).sort((a,b)=>distance3(car.position,a.position)-distance3(car.position,b.position));
    let target: Vec3 | undefined;
    if(dangers.length) {
      this.state='fleeDanger';
      const d=dangers[0],dx=car.position.x-d.position.x,dz=car.position.z-d.position.z,length=Math.hypot(dx,dz)||1;
      target={x:clamp(car.position.x+(dx===0 && dz===0 ? 1 : dx)/length*(d.radius+B.dangerMargin),arena.bounds.minX+B.clearance,arena.bounds.maxX-B.clearance),y:car.position.y,
        z:clamp(car.position.z+dz/length*(d.radius+B.dangerMargin),arena.bounds.minZ+B.clearance,arena.bounds.maxZ-B.clearance)};
    } else if(!car.item) {
      this.state='seekItem';
      const activeCrates=match.crates.filter(c=>c.remaining<=0).sort((a,b)=>distance3(car.position,a.position)-distance3(car.position,b.position));
      target=activeCrates.find(c=>visible(c.position))?.position;
    } else if(enemy && retreat(car.item,distance3(car.position,enemy.position))) {
      // Abstand gewinnen: Verfolger gerät hinter das Auto (Mine) bzw. Mindestdistanz für Fernwaffen.
      this.state='chaseEnemy';
      const dx=car.position.x-enemy.position.x,dz=car.position.z-enemy.position.z,length=Math.hypot(dx,dz)||1,R=BOT_WEAPON_USE.retreatDistance;
      target={x:clamp(car.position.x+dx/length*R,arena.bounds.minX+B.clearance*3,arena.bounds.maxX-B.clearance*3),y:car.position.y,
        z:clamp(car.position.z+dz/length*R,arena.bounds.minZ+B.clearance*3,arena.bounds.maxZ-B.clearance*3)};
    } else if(enemy || this.lastSeenEnemy) {
      this.state='chaseEnemy';target=enemy?.position ?? this.lastSeenEnemy;
      if(!enemy && target && distance3(car.position,target)<B.waypointReach) {this.lastSeenEnemy=undefined;target=undefined;}
    }
    if(!target) {
      this.state='seekItem';
      // Explore authored pickup sites without reading their hidden availability.
      // These static map locations are equally available to human players.
      const sites=arena.itemSpawns;
      const nodes=sites?.length ? sites.map((position,index)=>({id:String(index),position,neighbors:[]})) : arena.waypoints;
      if(nodes?.length) {
        const index=(this.patrol+match.participants.findIndex(p=>p.id===car.id))%nodes.length;
        target=eye(nodes[index].position);
        if(distance3(car.position,target)<B.waypointReach) {this.patrol++;target=eye(nodes[(index+1)%nodes.length].position);}
      } else target=eye(arena.spawns[this.patrol%arena.spawns.length].position);
    }
    if(!this.goal || distance3(this.goal,target)>B.waypointReach || !this.route.length) {
      this.goal={...target};
      const direct=clearDrive(arena,car.position,target);
      this.route=direct ? [{...target}] : waypointRoute(arena,car.position,target);
    }
    while(this.route.length>1 && ((distance3(car.position,this.route[0])<B.waypointReach && Math.abs(car.position.y-this.route[0].y)<=CONFIG.car.maxStepHeight)
      || (distance3(car.position,this.route[1])<distance3(this.route[0],this.route[1]) && clearDrive(arena,car.position,this.route[1])))) {
      this.route.shift();
    }
    // Skip already unnecessary graph corners when the full car-width route is clear.
    for(let i=this.route.length-1;i>0;i--) {
      if(clearDrive(arena,car.position,this.route[i])) {this.route=this.route.slice(i);break;}
    }
    const aim=this.route[0]??target;
    const angle=wrapAngle(Math.atan2(aim.x-car.position.x,aim.z-car.position.z)-car.heading);
    const enemyAngle=enemy ? Math.abs(wrapAngle(Math.atan2(enemy.position.x-car.position.x,enemy.position.z-car.position.z)-car.heading)) : Infinity;
    const distance=enemy ? distance3(enemy.position,car.position) : Infinity;
    const aimDistance=distance3(car.position,aim),speed=dot2(car.velocity,forward(car.heading));
    const reversing=Math.abs(angle)>B.reverseAngle && aimDistance<B.reverseRange;
    const projectileThreat=match.projectiles.some(p=>areEnemies(match,car.id,p.ownerId) && visible(p.position) && distance3(car.position,p.position)<B.shieldThreatRange);
    let attack=false;
    const W=BOT_WEAPON_USE,ready=(car.weaponCooldown ?? 0)<=0;
    this.holdTime=car.item ? this.holdTime+dt : 0;
    const impatient=this.holdTime>W.impatientAfter;
    const aimed=(cone: number) => !!enemy && enemyAngle<cone && clearShot(arena,car,enemy.position);
    switch(car.item) {
      case 'shield': attack=car.spawnProtection<=0 && car.shieldRemaining<=0 && (dangers.length>0 || projectileThreat || (!!enemy && distance<B.shieldThreatRange)); break;
      case 'mine': attack=!!enemy && (distance<B.mineRange || impatient) && enemyAngle>(impatient ? Math.PI/2 : B.mineRearAngle) && !reversing && speed>=0; break;
      case 'glove': attack=!!enemy && distance<Math.min(B.gloveRange,WEAPONS.glove.range) && enemyAngle<WEAPONS.glove.cone; break;
      case 'mg': attack=distance<W.mgRange && aimed(W.mgCone); break;
      // Kleine Trefferfläche: Kegel schrumpft mit der Entfernung (≈ Fahrzeugbreite).
      case 'heavy': attack=(distance>W.heavyMinRange || impatient) && distance<W.heavyRange && aimed(clamp((CONFIG.car.radius*0.8)/Math.max(distance,1),0.025,B.attackCone)); break;
      case 'cannon': attack=((distance>W.cannonMin && distance<W.cannonMax) || (impatient && distance<W.cannonMax)) && aimed(W.cannonCone); break;
      case 'rocket': attack=distance<W.rocketRange && aimed(B.attackCone); break;
      case 'frost': attack=distance<W.frostRange && aimed(B.attackCone); break;
      case 'megabomb': attack=aimed(B.attackCone) && distance>WEAPONS.megabomb.explosion.radius+B.dangerMargin; break;
      default: break;
    }
    attack=attack && (ready || (car.item==='mg' && !!car.burst));
    // MG: Taste halten (Dauerfeuer). Sonst zwischen Drücken loslassen; ein gehaltener Knopf
    // feuert nie einen automatisch nachgefüllten Platz.
    const item=car.item==='mg' && car.burst ? attack : attack && !this.attackHeld;this.attackHeld=item;
    const desiredSpeed=Math.min(Math.abs(angle)>B.sharpTurn ? B.cornerSpeed : B.cruiseSpeed,Math.max(B.approachMinSpeed,aimDistance*B.approachGain));
    const throttle=reversing ? -B.reverseThrottle : clamp((desiredSpeed-speed)*B.throttleGain,-1,1);
    return {throttle,steer:clamp(angle*B.turnGain,-1,1)*(reversing ? -1 : 1),drift:false,item,reset:false};
  }
}
