import { describe,expect,it } from 'vitest';
import { CONFIG } from './config.ts';
import { createMatch,damageCar,explode,giveItem,isTrainingMatch,knockOut,matchResult,muzzleWorld,rollItem,stepMatch } from './match.ts';
import { earnsProgress } from './lobbyRules.ts';
import { WEAPONS,WEAPON_KINDS,WEAPON_LIMITS,explosionDamage,muzzleFor,weaponLabel } from './weapons.ts';
import { distance3,hasLineOfSight } from './geometry.ts';
import { createWorld,stepWorld } from './physics.ts';
import type { ArenaDefinition,CarInput } from './types.ts';
import type { ItemKind,MatchState,Participant } from './combatTypes.ts';

const players=(teams=false): Participant[] => (teams ? ['a','b','c','d'] : ['a','b']).map((id,i)=>({id,name:id,bot:i>0,team:teams ? (i<2 ? 'blau' : 'rot') : null}));
function arena(): ArenaDefinition {
  return {id:'rules',name:'Regelprüfung',ground:{id:'ground',position:{x:0,y:-0.5,z:0},size:{x:100,y:1,z:100},yaw:0,color:0},
    bounds:{minX:-50,maxX:50,minZ:-50,maxZ:50},boxes:[],ramps:[],itemSpawns:[],
    spawns:[{position:{x:0,y:0,z:0},heading:0},{position:{x:20,y:0,z:20},heading:0},{position:{x:-20,y:0,z:20},heading:0},{position:{x:20,y:0,z:-20},heading:0}]};
}
function setup(team=false): {m: MatchState;a: ArenaDefinition} {
  const a=arena(),m=createMatch(a,players(team),team ? 'team' : 'duel');
  m.phase='playing';m.world.cars.forEach(c=>{c.spawnProtection=0;});return {m,a};
}
function run(m: MatchState,a: ArenaDefinition,seconds: number,inputs: Record<string,Partial<CarInput>> = {}): void {
  for(let i=0;i<Math.round(seconds/CONFIG.simulation.dt);i++)stepMatch(m,a,inputs);
}
function fire(m: MatchState,a: ArenaDefinition,item: ItemKind): void {
  giveItem(m.world.cars[0],item);stepMatch(m,a,{a:{item:true}});
}
const health=CONFIG.match.maxHealth;

describe('Waffenkisten und deterministische Gegenstandsverteilung',()=>{
  it('nimmt genau einen Gegenstand auf, überschreibt volle Plätze nicht und respawnt die Kiste',()=>{
    const {m,a}=setup(),car=m.world.cars[0];m.crates=[{id:'crate',position:{...car.position},remaining:0}];
    stepMatch(m,a);const item=car.item;expect(item).not.toBeNull();expect(m.crates[0].remaining).toBe(WEAPON_LIMITS.crateRespawn);
    m.crates[0].remaining=0;stepMatch(m,a);expect(car.item).toBe(item);expect(m.crates[0].remaining).toBe(0);
    m.crates[0].remaining=WEAPON_LIMITS.crateRespawn;car.position.x=10;run(m,a,WEAPON_LIMITS.crateRespawn+0.02);expect(m.crates[0].remaining).toBe(0);
    car.position.x=0;car.item=null;stepMatch(m,a);expect(car.item).not.toBeNull();
  });
  it('verbraucht pro Tastendruck einmal und feuert volle, später gefüllte Plätze nicht automatisch',()=>{
    // Regeländerung (Munition): Frost hat 2 Nutzungen, danach ist der Platz leer.
    const {m,a}=setup(),car=m.world.cars[0];fire(m,a,'frost');expect(car.item).toBe('frost');expect(car.ammo).toBe(1);expect(m.projectiles).toHaveLength(1);
    run(m,a,1,{a:{item:true}});expect(m.projectiles.filter(p=>p.age<0.9)).toHaveLength(0);expect(car.ammo).toBe(1);
    stepMatch(m,a);stepMatch(m,a,{a:{item:true}});expect(car.item).toBeNull();expect(car.ammo).toBe(0);
    giveItem(car,'rocket');stepMatch(m,a,{a:{item:true}});stepMatch(m,a,{a:{item:true}});expect(car.ammo).toBe(WEAPONS.rocket.ammo);
  });
  it('gewichtet die Megabombe selten und liefert mit gleichem Seed die gleiche Folge',()=>{
    const {m}=setup(),copy=structuredClone(m);const counts: Record<string,number>={};
    for(let i=0;i<10000;i++) {const kind=rollItem(m);expect(kind).toBe(rollItem(copy));counts[kind]=(counts[kind]??0)+1;}
    expect(Object.keys(counts)).toHaveLength(WEAPON_KINDS.length);expect(counts.megabomb).toBeGreaterThan(100);expect(counts.megabomb).toBeLessThan(300);
    for(const [kind,count] of Object.entries(counts))if(kind!=='megabomb')expect(count).toBeGreaterThan(counts.megabomb*3);
  });
  it('sammelt nicht durch massive Deckung oder von einem anderen Stockwerk',()=>{
    const {m,a}=setup(),car=m.world.cars[0];m.crates=[{id:'oben',position:{...car.position,y:4},remaining:0}];stepMatch(m,a);expect(car.item).toBeNull();
    m.crates[0].position={...car.position,z:1.5};a.boxes=[{id:'wall',position:{x:0,y:1,z:0.8},size:{x:5,y:2,z:0.2},yaw:0,color:0}];stepMatch(m,a);expect(car.item).toBeNull();
  });
});

describe('Alle sechs Gegenstände',()=>{
  it('Rakete fliegt vorwärts, trifft per Sweep und ein einzelner Treffer tötet kein gesundes Auto',()=>{
    const {m,a}=setup();m.world.cars[1].position={x:0,y:CONFIG.car.rideHeight,z:9};fire(m,a,'rocket');
    expect(m.projectiles[0].velocity.z).toBeGreaterThan(0);run(m,a,0.5);
    expect(m.world.cars[1].health).toBeLessThan(health);expect(m.world.cars[1].health).toBeGreaterThan(0);
    expect(m.events.some(e=>e.type==='explosion')).toBe(true);
  });
  it('Rakete lenkt nur leicht im vorderen Sichtkegel; weder durch Wände noch auf Verbündete',()=>{
    const {m,a}=setup();m.world.cars[1].position={x:3,y:CONFIG.car.rideHeight,z:18};fire(m,a,'rocket');
    const initial=m.projectiles[0].heading;stepMatch(m,a);
    expect(m.projectiles[0].heading).toBeGreaterThan(initial);expect(m.projectiles[0].heading-initial).toBeLessThanOrEqual(WEAPONS.rocket.homingRate*CONFIG.simulation.dt+1e-9);
    const blocked=setup();blocked.m.world.cars[1].position={x:3,y:CONFIG.car.rideHeight,z:18};blocked.a.boxes=[{id:'wand',position:{x:0,y:2,z:8},size:{x:12,y:4,z:1},yaw:0,color:0}];fire(blocked.m,blocked.a,'rocket');expect(blocked.m.projectiles[0].heading).toBe(0);
    const outside=setup();outside.m.world.cars[1].position={x:12,y:CONFIG.car.rideHeight,z:10};fire(outside.m,outside.a,'rocket');expect(outside.m.projectiles[0].heading).toBe(0);
    const team=setup(true);team.m.world.cars[1].position={x:3,y:CONFIG.car.rideHeight,z:18};fire(team.m,team.a,'rocket');expect(team.m.projectiles[0].heading).toBe(0);
  });
  it('Mine liegt hinten, wird verzögert scharf, hat Warnstatus und begrenzte Lebensdauer',()=>{
    const {m,a}=setup();fire(m,a,'mine');expect(m.mines[0].position.z).toBeLessThan(m.world.cars[0].position.z);expect(m.mines[0].armed).toBe(false);
    const pos={...m.mines[0].position};m.world.cars[1].position={...pos};m.world.cars[0].position.x=20;
    run(m,a,WEAPONS.mine.armDelay-0.1);expect(m.world.cars[1].health).toBe(health);
    run(m,a,0.2);expect(m.mines).toHaveLength(0);expect(m.world.cars[1].health).toBeLessThan(health);
    const expiry=setup();fire(expiry.m,expiry.a,'mine');expiry.m.world.cars[0].position.x=15;run(expiry.m,expiry.a,WEAPONS.mine.lifetime+0.1);expect(expiry.m.mines).toHaveLength(0);
    expect(expiry.m.events.filter(e=>e.type==='explosion')).toHaveLength(0);
  });
  it('Boxhandschuh trifft nur kurz nach vorn, begrenzt Schaden und schubst stark',()=>{
    const {m,a}=setup();m.world.cars[1].position={x:0,y:CONFIG.car.rideHeight,z:3};fire(m,a,'glove');
    expect(m.world.cars[1].health).toBe(health-WEAPONS.glove.damage);expect(m.world.cars[1].velocity.z).toBeGreaterThan(15);
    expect(m.world.cars[0].gloveRemaining).toBeGreaterThan(0);run(m,a,0.3);expect(m.world.cars[0].gloveRemaining).toBe(0);
    const behind=setup();behind.m.world.cars[1].position={x:0,y:CONFIG.car.rideHeight,z:-3};fire(behind.m,behind.a,'glove');expect(behind.m.world.cars[1].health).toBe(health);
    const far=setup();far.m.world.cars[1].position={x:0,y:CONFIG.car.rideHeight,z:5};fire(far.m,far.a,'glove');expect(far.m.world.cars[1].health).toBe(health);
  });
  it('Schutzschild blockiert Schaden, Frost und Rückstoß, läuft aus und verstärkt Angriffe nicht',()=>{
    const {m,a}=setup(),car=m.world.cars[0];fire(m,a,'shield');
    const before={...car.velocity};expect(damageCar(m,car,'b',30,{x:15,y:3,z:5},true)).toBe(false);
    expect(car.health).toBe(health);expect(car.frostRemaining).toBe(0);expect(car.velocity).toEqual(before);
    run(m,a,WEAPONS.shield.duration+0.1);expect(car.shieldRemaining).toBe(0);expect(damageCar(m,car,'b',30)).toBe(true);
    const attack=setup();attack.m.world.cars[0].shieldRemaining=4;attack.m.world.cars[1].position={x:0,y:CONFIG.car.rideHeight,z:3};fire(attack.m,attack.a,'glove');expect(attack.m.world.cars[1].health).toBe(health-WEAPONS.glove.damage);
  });
  it('Frost fliegt gerade, verlangsamt vorübergehend und erneuert die Dauer bei Folgetreffern nicht',()=>{
    const {m,a}=setup(),victim=m.world.cars[1];victim.position={x:0,y:CONFIG.car.rideHeight,z:9};fire(m,a,'frost');expect(m.projectiles[0].heading).toBe(0);run(m,a,0.4);
    expect(victim.frostRemaining).toBeGreaterThan(0);const remaining=victim.frostRemaining;damageCar(m,victim,'a',0,undefined,true);expect(victim.frostRemaining).toBe(remaining);
    const normal=createWorld(a,1,['normal']),cold=createWorld(a,1,['cold']);cold.cars[0].frostRemaining=2;
    for(let i=0;i<100;i++){stepWorld(normal,a,{normal:{throttle:1,steer:0.2}});stepWorld(cold,a,{cold:{throttle:1,steer:0.2}});}
    expect(cold.cars[0].heading).toBeGreaterThan(0.1);expect(Math.hypot(cold.cars[0].velocity.x,cold.cars[0].velocity.z)).toBeLessThan(Math.hypot(normal.cars[0].velocity.x,normal.cars[0].velocity.z));
    run(m,a,WEAPONS.frost.duration+0.1);expect(victim.frostRemaining).toBe(0);damageCar(m,victim,'a',0,undefined,true);expect(victim.frostRemaining).toBe(0);
    run(m,a,WEAPONS.frost.immunity+0.1);damageCar(m,victim,'a',0,undefined,true);expect(victim.frostRemaining).toBe(WEAPONS.frost.duration);
  });
  it('Megabombe fliegt vorwärts mit Countdown und explodiert erst danach in begrenztem Radius',()=>{
    const {m,a}=setup();fire(m,a,'megabomb');expect(m.projectiles[0].position.z).toBeGreaterThan(0);expect(m.projectiles[0].remaining).toBeGreaterThan(3);
    run(m,a,WEAPONS.megabomb.countdown-0.2);expect(m.events.some(e=>e.type==='explosion')).toBe(false);expect(m.projectiles).toHaveLength(1);
    const position={...m.projectiles[0].position};m.world.cars[0].position={...position,x:position.x+WEAPONS.megabomb.explosion.radius+2};m.world.cars[1].position={...position,x:position.x+4.5};
    run(m,a,0.3);expect(m.projectiles).toHaveLength(0);expect(m.world.cars[0].health).toBe(health);expect(m.world.cars[1].health).toBe(health-WEAPONS.megabomb.explosion.near);
    expect(m.events.find(e=>e.type==='explosion')!.radius).toBe(WEAPONS.megabomb.explosion.radius);
  });
});

describe('Explosionsreichweite, Höhe und massive Deckung',()=>{
  it('Schaden fällt mit 3D-Abstand ab und endet am Radius',()=>{
    const damages: number[]=[];
    for(const position of [{x:0,y:0.58,z:1},{x:0,y:0.58,z:3},{x:0,y:5,z:0},{x:0,y:0.58,z:6}]) {
      const {m,a}=setup();m.world.cars[1].position=position;explode(m,a,{x:0,y:0.58,z:0},'a','rocket');damages.push(health-m.world.cars[1].health);
    }
    expect(damages[0]).toBeGreaterThan(damages[1]);expect(damages[1]).toBeGreaterThan(damages[2]);expect(damages[3]).toBe(0);
  });
  it.each([0,0.3,Math.PI/2])('gedrehte massive Kästen schützen vor Explosionen (%s)',yaw=>{
    const {m,a}=setup();a.boxes=[{id:'cover',position:{x:0,y:2,z:2},size:{x:6,y:4,z:1},yaw,color:0}];m.world.cars[1].position={x:0,y:0.58,z:3};
    expect(hasLineOfSight(a,{x:0,y:0.58,z:0},m.world.cars[1].position)).toBe(false);explode(m,a,{x:0,y:0.58,z:0},'a','rocket');expect(m.world.cars[1].health).toBe(health);
  });
  it('Deckung wirkt nicht oberhalb eines Kastens, Rampen blockieren Sicht ebenfalls',()=>{
    const {a}=setup();a.boxes=[{id:'cover',position:{x:0,y:1,z:2},size:{x:6,y:2,z:1},yaw:0,color:0}];
    expect(hasLineOfSight(a,{x:0,y:3,z:0},{x:0,y:3,z:4})).toBe(true);
    a.ramps=[{id:'ramp',position:{x:0,y:0,z:10},width:6,length:8,rise:4,thickness:0.2,yaw:0,color:0}];expect(hasLineOfSight(a,{x:-5,y:1,z:11},{x:5,y:1,z:11})).toBe(false);
  });
});

describe('Teams, Selbstschaden, Ausschaltungen und Wiedereinstieg',()=>{
  it('kein freundlicher Schaden/Frost/Waffenrückstoß, eigene Explosionen verursachen Schaden',()=>{
    const {m,a}=setup(true),ally=m.world.cars[1];const before={...ally.velocity};expect(damageCar(m,ally,'a',50,{x:10,y:5,z:10},true)).toBe(false);expect(ally.health).toBe(health);expect(ally.frostRemaining).toBe(0);expect(ally.velocity).toEqual(before);
    explode(m,a,{...m.world.cars[0].position},'a','rocket');expect(m.world.cars[0].health).toBe(health-WEAPONS.rocket.explosion.near);
  });
  it('gegnerische Ausschaltung gibt genau einen Punkt, Selbstzerstörung keinen',()=>{
    const {m}=setup();damageCar(m,m.world.cars[1],'a',health);damageCar(m,m.world.cars[1],'a',health);expect(m.scores.a).toBe(1);expect(m.events.filter(e=>e.type==='kill')).toHaveLength(1);
    damageCar(m,m.world.cars[0],'a',health);expect(m.scores.a).toBe(1);expect(m.scores.b).toBe(0);
    const team=setup(true);damageCar(team.m,team.m.world.cars[2],'b',health);expect(team.m.scores.blau).toBe(1);
  });
  it('Herausfallen nach kürzlichem Feindtreffer gibt Punkt; alte Treffer und Selbstexplosionen nicht',()=>{
    const {m,a}=setup();damageCar(m,m.world.cars[1],'a',1);m.world.cars[1].position.y=CONFIG.world.fallResetY-1;stepMatch(m,a);expect(m.scores.a).toBe(1);
    const old=setup();damageCar(old.m,old.m.world.cars[1],'a',1);run(old.m,old.a,CONFIG.match.creditWindow+0.1);old.m.world.cars[1].position.y=CONFIG.world.fallResetY-1;stepMatch(old.m,old.a);expect(old.m.scores.a).toBe(0);
    const self=setup();damageCar(self.m,self.m.world.cars[1],'a',1);self.m.world.cars[1].health=1;explode(self.m,self.a,{...self.m.world.cars[1].position},'b','rocket');expect(self.m.scores.a).toBe(0);
  });
  it('3 Sekunden Auszeit, volle Gesundheit, sicherster Spawn und sichtbarer Schutz bis zum eigenen Angriff',()=>{
    const {m,a}=setup(),car=m.world.cars[0];m.world.cars[1].position={x:20,y:CONFIG.car.rideHeight,z:20};knockOut(m,car,'b');expect(car.respawnRemaining).toBe(3);
    run(m,a,2.9,{a:{throttle:1,item:true}});expect(car.health).toBe(0);run(m,a,0.1);expect(car.health).toBe(health);
    const distances=a.spawns.map(s=>distance3(s.position,m.world.cars[1].position));expect(distances[car.spawnIndex]).toBe(Math.max(...distances));
    expect(car.spawnProtection).toBeGreaterThan(0);expect(damageCar(m,car,'b',50,{x:10,y:0,z:0},true)).toBe(false);expect(car.frostRemaining).toBe(0);
    fire(m,a,'rocket');expect(car.spawnProtection).toBe(0);expect(damageCar(m,car,'b',10)).toBe(true);
  });
  it('sicherster Teamspawn berücksichtigt Gegner und vermeidet belegte verbündete Startpunkte',()=>{
    const {m,a}=setup(true),car=m.world.cars[0];m.world.cars[2].position={x:20,y:0.58,z:20};m.world.cars[3].position={x:20,y:0.58,z:-20};m.world.cars[1].position={x:-20,y:0.58,z:20};
    knockOut(m,car,'c');run(m,a,3);expect(car.spawnIndex).toBe(0);
  });
  it('Startschutz endet auch ohne Angriff nach der konfigurierten Zeit',()=>{
    const {m,a}=setup();m.world.cars[0].spawnProtection=CONFIG.match.spawnProtection;run(m,a,CONFIG.match.spawnProtection+0.1);expect(m.world.cars[0].spawnProtection).toBe(0);
  });
});

describe('Rundenende, Verlängerung und strukturierte Ereignisse',()=>{
  it('validiert zwei bis vier Teilnehmer, Duell und ausgeglichene 2v2 Teams',()=>{
    expect(()=>createMatch(arena(),players().slice(0,1))).toThrow();expect(()=>createMatch(arena(),players(true),'duel')).toThrow();
    expect(()=>createMatch(arena(),players(true),'ffa')).not.toThrow();expect(()=>createMatch(arena(),players(true),'team')).not.toThrow();
    const bad=players(true);bad[0].team='rot';expect(()=>createMatch(arena(),bad,'team')).toThrow();expect(()=>createMatch(arena(),[...players(),...players()],'ffa')).toThrow();
  });
  it('Training: ein Teilnehmer ohne Gegner läuft ohne Zeitlimit, ohne Sieger und ohne Fortschrittspunkt',()=>{
    const a=arena(),solo=createMatch(a,players().slice(0,1),'ffa');
    expect(isTrainingMatch(solo)).toBe(true);expect(()=>createMatch(a,players().slice(0,1),'team')).toThrow(/mindestens zwei/);
    run(solo,a,CONFIG.match.countdown+CONFIG.match.duration+5,{a:{throttle:1}});
    expect(solo.phase).toBe('playing');expect(solo.winner).toBeNull();expect(solo.remaining).toBe(CONFIG.match.duration);
    expect(solo.events.some(e=>e.type==='finish' || e.type==='overtime')).toBe(false);
    // Selbstbeschuss zählt nicht als Punkt.
    knockOut(solo,solo.world.cars[0],'a');expect(solo.scores.a).toBe(0);
    expect(earnsProgress(matchResult(solo),true)).toBe(false);
  });
  it('Teams 1 gegen 1 sind erlaubt und punkten je Team; 3 Teilnehmer in Teams nicht',()=>{
    const a=arena(),duo=createMatch(a,[{id:'a',name:'a',bot:false,team:'blau'},{id:'b',name:'b',bot:true,team:'koralle'}],'team');
    expect(Object.keys(duo.scores).sort()).toEqual(['blau','koralle']);duo.phase='playing';duo.world.cars.forEach(c=>{c.spawnProtection=0;});
    damageCar(duo,duo.world.cars[1],'a',health);expect(duo.scores.blau).toBe(1);
    expect(()=>createMatch(a,players(true).slice(0,3),'team')).toThrow(/2 \(1 gegen 1\) oder 4/);
  });
  it('Countdown vor exakt dreiminütiger Runde; erst danach beginnt Verlängerung bei Gleichstand',()=>{
    const a=arena(),m=createMatch(a,players());run(m,a,CONFIG.match.countdown-0.1,{a:{throttle:1}});expect(m.phase).toBe('countdown');expect(m.world.cars[0].position.z).toBe(0);expect(m.remaining).toBe(180);
    run(m,a,0.1);expect(m.phase).toBe('playing');expect(m.remaining).toBe(180);run(m,a,180-0.1);expect(m.phase).toBe('playing');run(m,a,0.1);expect(m.phase).toBe('overtime');
    damageCar(m,m.world.cars[1],'a',health);stepMatch(m,a);expect(m.phase).toBe('finished');expect(m.winner).toBe('a');
  });
  it('endet mit alleiniger Führung und friert danach Simulation und Events ein',()=>{
    const {m,a}=setup();m.scores.b=2;m.remaining=CONFIG.simulation.dt;stepMatch(m,a);expect(m.phase).toBe('finished');expect(m.winner).toBe('b');const snapshot=structuredClone(m);run(m,a,3);expect(m).toEqual(snapshot);
  });
  it('Führung unter mehreren FFA-Spielern oder Teams muss eindeutig sein',()=>{
    const a=arena(),m=createMatch(a,players(true),'ffa');m.phase='playing';m.remaining=0;Object.assign(m.scores,{a:2,b:2,c:0,d:0});stepMatch(m,a);expect(m.phase).toBe('overtime');m.scores.c=2;stepMatch(m,a);expect(m.phase).toBe('overtime');m.scores.a=3;stepMatch(m,a);expect(m.winner).toBe('a');
    const team=setup(true);team.m.phase='overtime';team.m.scores.blau=1;stepMatch(team.m,team.a);expect(team.m.winner).toBe('blau');
  });
  it('ist deterministisch und emittiert begrenzte Events mit eindeutigen monotonen IDs',()=>{
    const {m,a}=setup(),copy=structuredClone(m);
    for(let i=0;i<200;i++){damageCar(m,m.world.cars[0],'b',0);damageCar(copy,copy.world.cars[0],'b',0);stepMatch(m,a);stepMatch(copy,a);}
    expect(m).toEqual(copy);expect(m.events).toHaveLength(CONFIG.combat.maxEvents);expect(new Set(m.events.map(e=>e.id)).size).toBe(m.events.length);expect(m.events.every((e,i)=>i===0 || e.id>m.events[i-1].id)).toBe(true);
  });
});

it('lässt eine verbündete Mine nicht durch Teamkameraden auslösen und Frost nicht an ihnen haften',()=>{
  const {m,a}=setup(true);fire(m,a,'mine');const mine=m.mines[0];m.world.cars[0].position.x=20;m.world.cars[1].position={...mine.position};run(m,a,1.2);
  expect(m.mines).toHaveLength(1);expect(m.mines[0].armed).toBe(true);expect(m.world.cars[1].health).toBe(health);
  m.world.cars[0].position={x:0,y:CONFIG.car.rideHeight,z:0};m.world.cars[1].position={x:0,y:CONFIG.car.rideHeight,z:6};
  stepMatch(m,a);fire(m,a,'frost');run(m,a,0.3);expect(m.world.cars[1].frostRemaining).toBe(0);expect(m.world.cars[1].health).toBe(health);
});
it('zählt in Verlängerung gleichzeitige gegenseitige Ausschaltungen vollständig vor der Siegerprüfung',()=>{
  const {m,a}=setup();m.phase='overtime';damageCar(m,m.world.cars[0],'b',health);damageCar(m,m.world.cars[1],'a',health);stepMatch(m,a);
  expect(m.scores.a).toBe(1);expect(m.scores.b).toBe(1);expect(m.phase).toBe('overtime');
});
it('gibt auch bei einem tödlichen Handschuh volle drei Sekunden Auszeit',()=>{
  const {m,a}=setup(),victim=m.world.cars[1];victim.position={x:0,y:CONFIG.car.rideHeight,z:3};victim.health=WEAPONS.glove.damage;
  fire(m,a,'glove');expect(victim.health).toBe(0);expect(victim.respawnRemaining).toBe(CONFIG.match.respawnDelay);
});
it('begrenzt aktive Waffenlisten auch bei vielen Angriffsereignissen',()=>{
  const {m,a}=setup();
  for(let i=0;i<WEAPON_LIMITS.maxProjectiles+20;i++){stepMatch(m,a);fire(m,a,'frost');}
  expect(m.projectiles.length).toBeLessThanOrEqual(WEAPON_LIMITS.maxProjectiles);
  for(let i=0;i<WEAPON_LIMITS.maxMines+10;i++){stepMatch(m,a);fire(m,a,'mine');m.world.cars[0].position.x+=1;}
  expect(m.mines.length).toBeLessThanOrEqual(WEAPON_LIMITS.maxMines);
});

describe('Review-Regressionen: Rückstoß, Höhen, Treffer und Wiedereinstieg',()=>{
  it.each([false,true])('#1/#2: frontaler Handschuh hebt auch gefrorene Gegner ab und erhält den Gegenimpuls (%s)',frozen=>{
    const {m,a}=setup(),victim=m.world.cars[1];victim.position={x:0,y:CONFIG.car.rideHeight,z:3};victim.heading=Math.PI;
    victim.frostRemaining=frozen ? 2 : 0;
    fire(m,a,'glove');
    expect(victim.grounded).toBe(false);expect(victim.position.y).toBeGreaterThan(CONFIG.car.rideHeight);
    expect(victim.velocity.y).toBeGreaterThan(4);expect(victim.velocity.z).toBeGreaterThan(22);
    run(m,a,1);expect(victim.grounded).toBe(true);
  });
  it('#4: alle Geschosse starten entlang der Rampenneigung ohne sofortigen Selbsttreffer',()=>{
    for(const kind of ['rocket','frost','megabomb'] as const) {
      const {m,a}=setup();a.ramps=[{id:'rampe',position:{x:0,y:0,z:0},width:6,length:10,rise:3.6,thickness:0.2,yaw:0,color:0}];
      const car=m.world.cars[0];car.position.y=1.8+CONFIG.car.rideHeight;
      stepWorld(m.world,a);fire(m,a,kind);
      expect(m.projectiles).toHaveLength(1);expect(m.projectiles[0].velocity.y).toBeGreaterThan(0);expect(car.health).toBe(health);
      expect(hasLineOfSight(a,car.position,m.projectiles[0].position)).toBe(true);
    }
  });
  it('#8: Minen liegen hinter abwärts fahrenden Autos auf der Rampe und unter springenden Autos auf dem Boden',()=>{
    const {m,a}=setup();a.ramps=[{id:'rampe',position:{x:0,y:0,z:0},width:6,length:10,rise:3.6,thickness:0.2,yaw:0,color:0}];
    const car=m.world.cars[0];car.position.y=1.8+CONFIG.car.rideHeight;car.heading=Math.PI;
    stepWorld(m.world,a);fire(m,a,'mine');
    expect(m.mines[0].position.z).toBeCloseTo(WEAPONS.mine.offset);
    expect(m.mines[0].position.y).toBeCloseTo(1.8+WEAPONS.mine.offset*0.36+CONFIG.car.rideHeight);
    stepMatch(m,a);car.position={x:10,y:8,z:0};car.grounded=false;fire(m,a,'mine');
    expect(m.mines[1].position.y).toBe(CONFIG.car.rideHeight);
  });
  it('#10: Raketen lenken vertikal mit begrenzter Rate und erfassen keine steilen Ziele',()=>{
    const {m,a}=setup();const target=m.world.cars[1];target.position={x:0,y:3.58,z:20};target.grounded=false;
    fire(m,a,'rocket');const rocket=m.projectiles[0];
    expect(rocket.velocity.y).toBeGreaterThan(0);
    expect(Math.atan2(rocket.velocity.y,Math.hypot(rocket.velocity.x,rocket.velocity.z))).toBeLessThanOrEqual(WEAPONS.rocket.homingRate*CONFIG.simulation.dt+1e-9);
    const steep=setup();steep.m.world.cars[1].position={x:0,y:15,z:6};steep.m.world.cars[1].grounded=false;fire(steep.m,steep.a,'rocket');
    expect(steep.m.projectiles[0].velocity.y).toBeCloseTo(0);
  });
  it('#11: Megabomben fallen von erhöhten Wegen und explodieren auf Bodenhöhe',()=>{
    const {m,a}=setup();m.world.cars[0].position={x:0,y:5,z:0};m.world.cars[0].grounded=false;
    fire(m,a,'megabomb');run(m,a,1);
    expect(m.projectiles[0].position.y).toBeCloseTo(CONFIG.car.rideHeight);
    run(m,a,3);const event=m.events.find(e=>e.type==='explosion' && e.item==='megabomb');
    expect(event?.position.y).toBeCloseTo(CONFIG.car.rideHeight);
  });
  it('#12: zentrierte Explosionen haben horizontalen Rückstoß; Höhenunterschiede dämpfen ihn nur über den Schadensabfall',()=>{
    const {m,a}=setup(),car=m.world.cars[0];explode(m,a,{...car.position},'a','mine');
    expect(Math.hypot(car.velocity.x,car.velocity.z)).toBeCloseTo(WEAPONS.mine.explosion.knockback);
    const next=setup();const victim=next.m.world.cars[1];victim.position={x:3,y:3.58,z:0};
    const center={x:0,y:0.58,z:0};explode(next.m,next.a,center,'a','mine');
    const rule=WEAPONS.mine.explosion;
    expect(Math.hypot(victim.velocity.x,victim.velocity.z)).toBeCloseTo(rule.knockback*explosionDamage(rule,distance3(center,victim.position),false)/rule.direct);
  });
  it.each([false,true])('#13: Einschläge an einer Wand bleiben außerhalb der Deckung und verursachen Schaden (Start auf Wand: %s)',contact=>{
    const {m,a}=setup();a.boxes=[{id:'wand',position:{x:0,y:2,z:2.4},size:{x:10,y:4,z:1},yaw:0,color:0}];
    if(contact) m.projectiles.push({id:1,kind:'rocket',ownerId:'a',position:{x:0,y:0.58,z:1.9},velocity:{x:0,y:0,z:27},heading:0,age:0,remaining:2});
    else fire(m,a,'rocket');
    run(m,a,0.1);
    const explosion=m.events.find(e=>e.type==='explosion')!;
    expect(explosion.position.z).toBeCloseTo(1.9-CONFIG.combat.projectileClearance);
    expect(m.world.cars[0].health).toBeLessThan(health);
  });
  it('#14: gegnerisches Rammen vergibt Absturzpunkte, bloße Berührung und Teamkontakt nicht',()=>{
    for(const [team,speed] of [[false,12],[false,0],[true,12]] as const) {
      const {m,a}=setup(team),[attacker,victim]=m.world.cars;
      attacker.position={x:0,y:0.58,z:0};victim.position={x:0,y:0.58,z:1.7};attacker.velocity.z=speed;
      stepMatch(m,a);expect(victim.lastEnemyHit?.id).toBe(!team && speed>0 ? 'a' : undefined);
      victim.position.y=CONFIG.world.fallResetY-1;stepMatch(m,a);
      expect(m.scores[team ? 'blau' : 'a']).toBe(!team && speed>0 ? 1 : 0);
    }
  });
  it('#15: eine überlebte eigene Explosion löscht fremde Absturz-Zuordnung',()=>{
    const {m,a}=setup(),car=m.world.cars[1];damageCar(m,car,'a',1);explode(m,a,{...car.position},'b','rocket');
    expect(car.health).toBeGreaterThan(0);expect(car.lastEnemyHit).toBeNull();
    car.position.y=CONFIG.world.fallResetY-1;stepMatch(m,a);expect(m.scores.a).toBe(0);
  });
  it('#16: gleichzeitige Respawns belegen unterschiedliche freie Startpunkte',()=>{
    const {m,a}=setup();m.world.cars.forEach(c=>knockOut(m,c));run(m,a,3);
    expect(distance3(m.world.cars[0].position,m.world.cars[1].position)).toBeGreaterThan(CONFIG.car.radius*CONFIG.car.spawnClearance);
  });
  it.each([0,1])('#23: beschädigte Scoretabellen mit %s Einträgen verursachen keinen Absturz oder erfundenen Sieg',count=>{
    const {m,a}=setup();m.scores=count ? {a:1} : {};m.remaining=0;
    expect(()=>stepMatch(m,a)).not.toThrow();expect(m.winner).toBeNull();
  });
  it.each(['spawnProtection','shieldRemaining'] as const)('#23: %s verbraucht keine Mine',protection=>{
    const {m,a}=setup(),victim=m.world.cars[1];victim[protection]=1;
    m.mines.push({id:1,ownerId:'a',position:{...victim.position},age:2,armed:true});stepMatch(m,a);
    expect(m.mines).toHaveLength(1);expect(victim.health).toBe(health);
    victim[protection]=0;stepMatch(m,a);expect(m.mines).toHaveLength(0);expect(victim.health).toBeLessThan(health);
  });
});

describe('Waffenüberarbeitung: Munition, Schadenszonen, Deckung, neue Waffen',()=>{
  const at=(z: number,x=0)=>({x,y:CONFIG.car.rideHeight,z});
  it('Munition sinkt pro Nutzung, Waffe verschwindet bei 0, neue Kiste erst mit leerem Platz',()=>{
    for(const kind of WEAPON_KINDS) {
      const {m,a}=setup(),car=m.world.cars[0];m.world.cars[1].position=at(-40,40);
      giveItem(car,kind);expect(car.ammo).toBe(WEAPONS[kind].ammo);
      for(let i=0;i<200 && car.item;i++)stepMatch(m,a,{a:{item:i%2===0}});
      expect(car.item).toBeNull();expect(car.ammo).toBe(0);
      expect(m.events.filter(e=>e.type==='attack' && e.item===kind)).toHaveLength(WEAPONS[kind].ammo);
    }
    const {m,a}=setup(),car=m.world.cars[0];giveItem(car,'heavy');m.crates=[{id:'k',position:{...car.position},remaining:0}];
    stepMatch(m,a);expect(car.item).toBe('heavy');stepMatch(m,a,{a:{item:true}});expect(car.ammo).toBe(1);stepMatch(m,a);expect(car.item).toBe('heavy');
  });
  it('Feuerrate: schnelles Tippen wird durch fireInterval begrenzt',()=>{
    const {m,a}=setup(),car=m.world.cars[0];giveItem(car,'rocket');
    stepMatch(m,a,{a:{item:true}});stepMatch(m,a);stepMatch(m,a,{a:{item:true}});expect(car.ammo).toBe(1);
    run(m,a,WEAPONS.rocket.fireInterval);stepMatch(m,a,{a:{item:true}});expect(car.item).toBeNull();
  });
  it('MG: Dauerfeuer beim Halten, begrenzte Schusszahl, kleine Streuung, viele kleine Treffer',()=>{
    const {m,a}=setup(),car=m.world.cars[0],target=m.world.cars[1];target.position=at(14,0.62);
    giveItem(car,'mg');
    let max=0;
    for(let i=0;i<120;i++){stepMatch(m,a,{a:{item:true}});target.position=at(14,0.62);target.velocity={x:0,y:0,z:0};max=Math.max(max,m.projectiles.length);}
    expect(car.item).toBeNull();
    const shots=m.events.filter(e=>e.type==='attack' && e.item==='mg');expect(shots).toHaveLength(WEAPONS.mg.ammo);
    const hits=m.events.filter(e=>e.type==='hit' && e.targetId==='b');
    expect(hits.length).toBeGreaterThanOrEqual(6);expect(hits.every(h=>h.damage===WEAPONS.mg.damage)).toBe(true);
    expect(target.health).toBe(health-hits.length*WEAPONS.mg.damage);expect(target.health).toBeGreaterThan(0);
    // Gehaltene Taste: nach Aufnahme eines neuen MG wird nicht automatisch weitergefeuert.
    giveItem(car,'mg');stepMatch(m,a,{a:{item:true}});expect(car.ammo).toBe(WEAPONS.mg.ammo);
    // Streuung bleibt klein.
    const spreads=WEAPONS.mg.spreadPattern.map(v=>Math.abs(v*WEAPONS.mg.spread));expect(Math.max(...spreads)).toBeLessThan(0.05);
  });
  it('Rakete ist deutlich schneller als ein fliehendes Kart und holt es ein',()=>{
    expect(WEAPONS.rocket.speed).toBeGreaterThanOrEqual(32);expect(WEAPONS.rocket.speed).toBeGreaterThan(CONFIG.car.maxForwardSpeed*1.35);
    const {m,a}=setup(),target=m.world.cars[1];target.position=at(12,-0.66);
    fire(m,a,'rocket');
    let hit=false;
    for(let i=0;i<90 && !hit;i++){target.velocity={x:0,y:0,z:14};stepMatch(m,a,{b:{throttle:1}});hit=m.events.some(e=>e.type==='hit' && e.targetId==='b');}
    expect(hit).toBe(true);expect(target.health).toBe(health-WEAPONS.rocket.explosion.direct);
  });
  it('1–2 starke Direkttreffer schalten ein ungeschütztes Kart aus',()=>{
    expect(WEAPONS.rocket.explosion.direct*2).toBeGreaterThanOrEqual(health);expect(WEAPONS.rocket.explosion.direct).toBeLessThan(health);
    expect(WEAPONS.heavy.damage*2).toBeGreaterThanOrEqual(health);expect(WEAPONS.megabomb.explosion.direct).toBeGreaterThanOrEqual(health);
    for(const kind of ['rocket','heavy'] as const) {
      const {m,a}=setup(),target=m.world.cars[1];target.position=at(10,muzzleFor(kind,0).x);
      fire(m,a,kind);run(m,a,0.8);expect(target.health).toBeGreaterThan(0);expect(target.health).toBeLessThan(health*0.6);
      target.position=at(10,muzzleFor(kind,1).x);target.velocity={x:0,y:0,z:0};m.world.cars[0].position=at(0);m.world.cars[0].velocity={x:0,y:0,z:0};
      stepMatch(m,a,{a:{item:true}});run(m,a,0.6);expect(target.health).toBe(0);expect(m.scores.a).toBe(1);
    }
  });
  it('Explosion: Direkttreffer > naher Bereich > äußerer Rand, außerhalb nichts',()=>{
    const rule=WEAPONS.rocket.explosion;
    expect(explosionDamage(rule,0,true)).toBe(rule.direct);
    expect(explosionDamage(rule,rule.nearRadius-0.1,false)).toBe(rule.near);
    const edge=explosionDamage(rule,rule.radius-0.05,false),outer=explosionDamage(rule,rule.nearRadius+0.1,false);
    expect(rule.direct).toBeGreaterThan(rule.near);expect(rule.near).toBeGreaterThan(outer);expect(outer).toBeGreaterThan(edge);
    expect(edge).toBeLessThan(rule.direct*0.25);expect(explosionDamage(rule,rule.radius+0.1,false)).toBe(0);
    const {m,a}=setup(true);
    m.world.cars[2].position=at(0);m.world.cars[3].position=at(rule.radius-0.3);m.world.cars[0].position=at(-30);m.world.cars[1].position=at(30);
    explode(m,a,at(0),'a','rocket','c');
    expect(m.world.cars[2].health).toBe(health-rule.direct);expect(health-m.world.cars[3].health).toBeLessThan(rule.outer);expect(m.world.cars[3].health).toBeLessThan(health);
  });
  it('Explosionen wirken nicht durch Wände (Rakete trifft Wand, Gegner dahinter bleibt heil)',()=>{
    const {m,a}=setup(),target=m.world.cars[1];a.boxes=[{id:'wand',position:{x:0,y:1.5,z:6},size:{x:8,y:3,z:0.3},yaw:0,color:0}];
    target.position=at(7);fire(m,a,'rocket');run(m,a,0.5);
    expect(m.events.some(e=>e.type==='explosion')).toBe(true);expect(target.health).toBe(health);
    const mega=setup();mega.a.boxes=[{id:'wand',position:{x:4,y:2,z:0},size:{x:0.4,y:4,z:10},yaw:0,color:0}];
    mega.m.world.cars[1].position=at(0,5);explode(mega.m,mega.a,at(0,2),'a','megabomb');expect(mega.m.world.cars[1].health).toBe(health);
  });
  it.each(['heavy','bullet','rocket','frost'] as const)('schnelles Geschoss (%s) tunnelt nicht durch eine 0,3 m dünne Box',kind=>{
    const {m,a}=setup(),target=m.world.cars[1];a.boxes=[{id:'brett',position:{x:0,y:1,z:5},size:{x:6,y:2,z:0.3},yaw:0.2,color:0}];target.position=at(7);
    m.projectiles.push({id:99,kind,ownerId:'a',position:at(2),velocity:{x:0,y:0,z:120},heading:0,age:1,remaining:2});
    run(m,a,0.3);expect(target.health).toBe(health);expect(target.frostRemaining).toBe(0);expect(m.projectiles).toHaveLength(0);
  });
  it('schweres Geschoss: kleine Trefferfläche, präzise auf Distanz',()=>{
    const {m,a}=setup(),target=m.world.cars[1];const mz=muzzleFor('heavy',0);
    target.position=at(45,mz.x);fire(m,a,'heavy');run(m,a,0.8);expect(target.health).toBe(health-WEAPONS.heavy.damage);
    const miss=setup();miss.m.world.cars[1].position=at(30,mz.x+CONFIG.car.radius+WEAPONS.heavy.hitRadius+0.1);fire(miss.m,miss.a,'heavy');run(miss.m,miss.a,0.8);
    expect(miss.m.world.cars[1].health).toBe(health);
  });
  it('Kanonenkugel fliegt ballistisch und prallt höchstens maxBounces-mal ab, dann Explosion',()=>{
    const {m,a}=setup();m.world.cars[1].position=at(-40,40);fire(m,a,'cannon');
    const ball=m.projectiles[0];expect(ball.kind).toBe('cannon');expect(ball.velocity.y).toBeGreaterThan(0);
    let peak=ball.position.y,maxBounces=0,exploded=false;
    for(let i=0;i<240 && !exploded;i++){stepMatch(m,a);const p=m.projectiles.find(q=>q.kind==='cannon');if(p){peak=Math.max(peak,p.position.y);maxBounces=Math.max(maxBounces,p.bounces??0);}exploded=m.events.some(e=>e.type==='explosion' && e.item==='cannon');}
    expect(peak).toBeGreaterThan(m.world.cars[0].position.y+1.5);expect(exploded).toBe(true);expect(maxBounces).toBe(WEAPONS.cannon.maxBounces);
    // Wand-Abpraller: Kugel kommt zurück statt durchzufliegen.
    const wall=setup();wall.a.boxes=[{id:'wand',position:{x:0,y:2,z:6},size:{x:10,y:4,z:0.3},yaw:0,color:0}];wall.m.world.cars[1].position=at(-40,40);
    wall.m.projectiles.push({id:5,kind:'cannon',ownerId:'a',position:{x:0,y:2,z:3},velocity:{x:0,y:0,z:20},heading:0,age:1,remaining:3,bounces:0});
    run(wall.m,wall.a,0.25);const back=wall.m.projectiles[0];expect(back.bounces).toBe(1);expect(back.velocity.z).toBeLessThan(0);expect(back.position.z).toBeLessThan(6);
  });
  it('Kanonenkugel trifft ein Kart direkt und explodiert',()=>{
    const {m,a}=setup(),target=m.world.cars[1];const mz=muzzleFor('cannon',0);target.position=at(19.5,mz.x);
    fire(m,a,'cannon');run(m,a,1.2);expect(m.events.some(e=>e.type==='explosion' && e.item==='cannon')).toBe(true);expect(target.health).toBeLessThan(health-WEAPONS.cannon.explosion.near+1);
  });
  it('Rakete lenkt nicht auf Ziele hinter Wänden nach',()=>{
    const {m,a}=setup(),target=m.world.cars[1];target.position=at(16,3);
    a.boxes=[{id:'wand',position:{x:2.2,y:2,z:9},size:{x:1.2,y:4,z:10},yaw:0,color:0}];
    fire(m,a,'rocket');const rocket=m.projectiles[0];const initial=rocket.heading;run(m,a,0.2);
    expect(m.projectiles[0]?.heading ?? initial).toBe(initial);
  });
  it('Geschosse starten an der gemeinsamen Mündung und wechseln bei Doppelrohr die Seite',()=>{
    const {m,a}=setup(),car=m.world.cars[0];car.heading=0.7;m.world.cars[1].position=at(-40,40);
    giveItem(car,'rocket');stepMatch(m,a,{a:{item:true}});
    const first=m.projectiles[0].position,expected=muzzleWorld(car,muzzleFor('rocket',0));
    expect(distance3(first,expected)).toBeLessThan(WEAPONS.rocket.speed*CONFIG.simulation.dt+0.05);
    run(m,a,WEAPONS.rocket.fireInterval);stepMatch(m,a,{a:{item:true}});
    const second=m.projectiles[1];expect(second).toBeDefined();
    const local=(p: {x:number;z:number})=>(p.x-car.position.x)*Math.cos(car.heading)-(p.z-car.position.z)*Math.sin(car.heading);
    expect(Math.sign(local(m.projectiles[0].position))).not.toBe(Math.sign(local(second.position)));
  });
  it('Megabombe: Kernzone schaltet aus, Rand nur wenig; Anzeigenamen vorhanden',()=>{
    const {m,a}=setup(true);const rule=WEAPONS.megabomb.explosion;
    m.world.cars[2].position=at(rule.directRadius-0.5);m.world.cars[3].position=at(-(rule.radius-0.5));m.world.cars[0].position=at(40);m.world.cars[1].position=at(-40);
    explode(m,a,at(0),'a','megabomb');expect(m.world.cars[2].health).toBe(0);expect(health-m.world.cars[3].health).toBeLessThan(rule.outer);
    for(const kind of WEAPON_KINDS) expect(weaponLabel(kind).length).toBeGreaterThan(2);
  });
});


describe('Angriffsereignisse an der gemeinsamen Waffenmündung',()=>{
  it.each(WEAPON_KINDS)('%s meldet die gedrehte Mündung statt des Fahrzeugmittelpunkts',kind=>{
    const {m,a}=setup(),car=m.world.cars[0];
    car.heading=0.73;
    giveItem(car,kind);
    // Bei mehreren Läufen auch die zweite Mündung prüfen.
    if(WEAPONS[kind].ammo>1) car.ammo--;
    const shot=WEAPONS[kind].ammo-car.ammo;
    const expected=muzzleWorld(car,muzzleFor(kind,shot));
    const ammo=car.ammo;
    stepMatch(m,a,{[car.id]:{item:true}});
    const event=m.events.find(e=>e.type==='attack');
    expect(event).toMatchObject({type:'attack',actorId:car.id,item:kind});
    expect(event!.position).toEqual(expected);
    expect(car.ammo).toBe(ammo-1);
  });
});
