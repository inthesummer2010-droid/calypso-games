import { describe,expect,it } from 'vitest';
import { BotController,waypointRoute } from './bot.ts';
import { createMatch,giveItem,stepMatch } from '../shared/match.ts';
import { WEAPONS } from '../shared/weapons.ts';
import { CONFIG } from '../shared/config.ts';
import { COMBAT_ARENAS } from '../shared/arenas/catalog.ts';
import { TEST_ARENA } from '../shared/arenas/test.ts';
import type { MatchMode,Participant } from '../shared/combatTypes.ts';

function make(mode: MatchMode='duel',count=2) {
  const participants: Participant[]=Array.from({length:count},(_,i)=>({id:`p${i}`,name:`Bot ${i}`,bot:true,team:mode==='team' ? (i<2 ? 'blau' : 'rot') : null}));
  const match=createMatch(TEST_ARENA,participants,mode),bots=participants.map(p=>new BotController(p.id));
  return {match,bots};
}
describe('Bots verwenden nur normale Eingaben und bekannte, sichtbare Ziele',()=>{
  it.each([['duel',2],['ffa',3],['ffa',4],['team',4]] as const)('fährt und sammelt Gegenstände in %s mit %s Teilnehmern', (mode,count)=>{
    const {match,bots}=make(mode,count);const start=structuredClone(match.world.cars.map(c=>c.position));
    let pickups=0,attacks=0,lastId=0,maxStationary=0;const collectors=new Set<string>();const stationary=Array(count).fill(0),anchors=structuredClone(start),maxDisplacements=Array(count).fill(0);
    for(let i=0;i<60*CONFIG.simulation.hz;i++) {
      const inputs=Object.fromEntries(bots.map(bot=>[bot.id,bot.read(match,TEST_ARENA)]));
      expect(Object.values(inputs).every(input=>Math.abs(input.steer)<=1 && Math.abs(input.throttle)<=1)).toBe(true);
      stepMatch(match,TEST_ARENA,inputs);
      for(const event of match.events.filter(e=>e.id>lastId)) {if(event.type==='pickup'){pickups++;collectors.add(event.actorId!);}if(event.type==='attack')attacks++;lastId=event.id;}
      match.world.cars.forEach((car,j)=>{
        maxDisplacements[j]=Math.max(maxDisplacements[j],Math.hypot(car.position.x-start[j].x,car.position.z-start[j].z));
        if(car.health<=0 || Math.hypot(car.position.x-anchors[j].x,car.position.z-anchors[j].z)>1){anchors[j]={...car.position};stationary[j]=0;}else stationary[j]++;
        if(match.phase!=='countdown')maxStationary=Math.max(maxStationary,stationary[j]/CONFIG.simulation.hz);
      });
    }
    expect(pickups).toBeGreaterThanOrEqual(count);expect(collectors.size).toBe(count);expect(attacks).toBeGreaterThan(0);
    expect(maxStationary).toBeLessThan(CONFIG.car.stuckSeconds+CONFIG.bot.unstuckDuration+1);
    match.world.cars.forEach((car,i)=>{expect(maxDisplacements[i]).toBeGreaterThan(2);expect(Number.isFinite(car.heading)).toBe(true);});
  });
  it('plant über explizite Rampen-/Hochwegknoten',()=>{
    const route=waypointRoute(TEST_ARENA,{x:-17,y:0.58,z:-8},{x:-17,y:3.58,z:9});expect(route.some(point=>point.y>3)).toBe(true);expect(route.some(point=>point.z===3)).toBe(true);
  });
  it('erkennt Teamkameraden nicht als Angriffsziel und sieht keine Gegner durch Wände',()=>{
    const {match,bots}=make('team',4);match.phase='playing';const car=match.world.cars[0];car.item='glove';
    match.world.cars[1].position={x:car.position.x,y:car.position.y,z:car.position.z+2};expect(bots[0].read(match,TEST_ARENA).item).toBe(false);
    car.item='rocket';car.position={x:-10,y:0.58,z:-3};car.heading=0;match.world.cars[2].position={x:-10,y:0.58,z:8};expect(bots[0].read(match,TEST_ARENA).item).toBe(false);
  });
  it('flieht vor sichtbarer Megabombe und befreit sich rückwärts aus Stillstand',()=>{
    const {match,bots}=make();match.phase='playing';const car=match.world.cars[0];
    match.projectiles.push({id:1,ownerId:'p1',kind:'megabomb',position:{...car.position,z:car.position.z+3},velocity:{x:0,y:0,z:0},heading:0,age:0,remaining:3});
    bots[0].read(match,TEST_ARENA);expect(bots[0].state).toBe('fleeDanger');
    let reversed=false;for(let i=0;i<CONFIG.simulation.hz*(CONFIG.bot.unstuckAfter+0.2);i++)if(bots[0].read(match,TEST_ARENA).throttle<0)reversed=true;
    expect(reversed).toBe(true);expect(bots[0].state).toBe('unstuck');
  });
});


describe('Bot-Smoke für parallel gelieferte Arenendaten',()=>{
  for(const arena of COMBAT_ARENAS.filter(a=>a.id!==TEST_ARENA.id)) {
    it.each([['duel',2],['ffa',3],['team',4]] as const)(`${arena.name}: %s / %s`,(mode,count)=>{
      const participants: Participant[]=Array.from({length:count},(_,i)=>({id:`p${i}`,name:`Bot ${i}`,bot:true,team:mode==='team' ? (i<2 ? 'blau' : 'rot') : null}));
      const match=createMatch(arena,participants,mode),bots=participants.map(p=>new BotController(p.id));
      let pickups=0,lastId=0;const moved=new Set<string>(),collectors=new Set<string>();
      for(let tick=0;tick<60*CONFIG.simulation.hz;tick++) {
        stepMatch(match,arena,Object.fromEntries(bots.map(bot=>[bot.id,bot.read(match,arena)])));
        for(const event of match.events.filter(e=>e.id>lastId)) {if(event.type==='pickup'){pickups++;collectors.add(event.actorId!);}lastId=event.id;}
        match.world.cars.forEach((car,i)=>{if(Math.hypot(car.position.x-arena.spawns[i].position.x,car.position.z-arena.spawns[i].position.z)>5)moved.add(car.id);});
      }
      expect(moved.size).toBe(count);expect(collectors.size).toBe(count);expect(pickups).toBeGreaterThanOrEqual(count);expect(match.world.cars.every(car=>Number.isFinite(car.position.y))).toBe(true);
    });
  }
});

it('spielt eine vollständige Standardpartie gegen einen ruhenden Menschen mit Treffern und Ergebnis',()=>{
  const match=createMatch(TEST_ARENA,[{id:'human',name:'Hoppel',team:null,bot:false},{id:'bot',name:'Bot',team:null,bot:true}]);
  const bot=new BotController('bot');let hits=0,lastId=0;
  for(let tick=0;tick<(CONFIG.match.countdown+CONFIG.match.duration+10)*CONFIG.simulation.hz && match.phase!=='finished';tick++) {
    stepMatch(match,TEST_ARENA,{bot:bot.read(match,TEST_ARENA)});
    for(const event of match.events.filter(e=>e.id>lastId)){if(event.type==='hit')hits++;lastId=event.id;}
  }
  expect(hits).toBeGreaterThan(0);expect(match.phase).toBe('finished');expect(match.winner).toBe('bot');
});

it('fährt tatsächlich über die Rampe zur Waffenkiste auf dem Hochweg',()=>{
  const arena=structuredClone(TEST_ARENA);arena.itemSpawns=[{x:-17,y:3,z:9}];
  const match=createMatch(arena,[{id:'human',name:'Mensch',bot:false,team:null},{id:'bot',name:'Bot',bot:true,team:null}]);
  const bot=new BotController('bot');match.world.cars[1].position={x:-17,y:CONFIG.car.rideHeight,z:-12};match.world.cars[1].heading=0;
  let reached=false,collected=false;
  for(let tick=0;tick<90*CONFIG.simulation.hz && !collected;tick++) {
    stepMatch(match,arena,{bot:bot.read(match,arena)});
    if(match.world.cars[1].position.y>3 && match.world.cars[1].grounded)reached=true;
    collected=match.events.some(e=>e.type==='pickup' && e.actorId==='bot');
  }
  expect(reached).toBe(true);expect(collected).toBe(true);
});

describe('Review #17/#18: faire Wahrnehmung und situationsabhängige Aktionen',()=>{
  function flat() {
    const arena=structuredClone(TEST_ARENA);arena.boxes=[];arena.ramps=[];arena.waypoints=[];
    const {match}=make();match.phase='playing';match.crates=[];
    match.world.cars[0].position={x:0,y:0.58,z:0};match.world.cars[0].heading=0;match.world.cars[0].spawnProtection=0;
    match.world.cars[1].position={x:0,y:0.58,z:20};match.world.cars[1].spawnProtection=0;
    return {match,arena};
  }
  it('#17: versteckte Gegnerpositionen und Kistenverfügbarkeit ändern keine Bot-Eingaben',()=>{
    const {match,arena}=flat();arena.boxes=[{id:'wand',position:{x:0,y:3,z:5},size:{x:100,y:6,z:1},yaw:0,color:0}];
    arena.itemSpawns=[{x:0,y:0,z:10}];match.crates=[{id:'hidden',position:{x:0,y:0.58,z:10},remaining:0}];
    for(const item of [null,'rocket'] as const) {
      match.world.cars[0].item=item;
      const copy=structuredClone(match);copy.world.cars[1].position.x=15;copy.crates[0].remaining=6;
      const a=new BotController('p0'),b=new BotController('p0');
      for(let tick=0;tick<20;tick++)expect(a.read(match,arena)).toEqual(b.read(copy,arena));
    }
  });
  it('#17: verfolgt nach Sichtverlust ausschließlich die gespeicherte letzte Position',()=>{
    const {match,arena}=flat();match.world.cars[0].item='rocket';
    const a=new BotController('p0'),b=new BotController('p0');a.read(match,arena);b.read(match,arena);
    arena.boxes=[{id:'wand',position:{x:0,y:3,z:5},size:{x:100,y:6,z:1},yaw:0,color:0}];
    const copy=structuredClone(match);copy.world.cars[1].position.x=15;
    expect(a.read(match,arena)).toEqual(b.read(copy,arena));
  });
  it('#18: flieht bei gleicher X-Koordinate gerade von der Gefahr weg',()=>{
    const {match,arena}=flat();match.world.cars[0].heading=Math.PI;
    match.projectiles=[{id:1,ownerId:'p1',kind:'megabomb',position:{x:0,y:0.58,z:3},velocity:{x:0,y:0,z:0},heading:0,age:0,remaining:3}];
    const bot=new BotController('p0'),input=bot.read(match,arena);
    expect(bot.state).toBe('fleeDanger');expect(input.steer).toBeCloseTo(0);expect(input.throttle).toBeGreaterThan(0);
  });
  it('#18: Minen nur hinter dem Auto und niemals während Rückwärtsfahrt',()=>{
    // Geändert (Waffenüberarbeitung): Mit Mine fährt der Bot vom Gegner weg statt rückwärts auf ihn zu,
    // daher ersetzt ein seitlicher Gegner den früheren Fall „3 m hinten“ (der nur über Rückwärtsfahrt false war).
    for(const [x,z,speed,expected] of [[0,6,0,false],[0,-6,0,true],[6,0,0,false],[0,-6,-2,false]] as const) {
      const {match,arena}=flat();match.world.cars[0].item='mine';match.world.cars[0].velocity.z=speed;match.world.cars[1].position.z=z;match.world.cars[1].position.x=x;
      expect(new BotController('p0').read(match,arena).item).toBe(expected);
    }
  });
  it('#18: Schilde warten auf nahe Gefahr und verschwenden keinen Wiedereinstiegsschutz',()=>{
    for(const [distance,protection,expected] of [[30,0,false],[10,0,true],[10,2,false]] as const) {
      const {match,arena}=flat();const car=match.world.cars[0];car.item='shield';car.spawnProtection=protection;match.world.cars[1].position.z=distance;
      expect(new BotController('p0').read(match,arena).item).toBe(expected);
    }
    const {match,arena}=flat();match.world.cars[0].item='shield';match.world.cars[1].position.z=40;
    match.projectiles=[{id:1,ownerId:'p1',kind:'rocket',position:{x:0,y:0.58,z:4},velocity:{x:0,y:0,z:-27},heading:Math.PI,age:0,remaining:2}];
    expect(new BotController('p0').read(match,arena).item).toBe(true);
  });
  it('#18: Tod leert Ausweich-, Rückwärts- und Routenzustand vor dem Wiedereinstieg',()=>{
    const {match,arena}=flat(),bot=new BotController('p0');
    for(let tick=0;tick<100;tick++)bot.read(match,arena);
    expect(bot.state).toBe('unstuck');match.world.cars[0].health=0;bot.read(match,arena);
    match.world.cars[0].health=100;expect(bot.read(match,arena).throttle).toBeGreaterThanOrEqual(0);expect(bot.state).not.toBe('unstuck');
  });
});

describe('Bots nutzen die neuen Waffen passend und nie durch Wände',()=>{
  function flat(distance: number,x=0) {
    const arena=structuredClone(TEST_ARENA);arena.boxes=[];arena.ramps=[];arena.waypoints=[];arena.itemSpawns=[];
    arena.ground={...arena.ground,position:{x:0,y:-0.5,z:0},size:{x:200,y:1,z:200}};arena.bounds={minX:-100,maxX:100,minZ:-100,maxZ:100};
    const {match}=make();match.phase='playing';match.crates=[];
    const [car,enemy]=match.world.cars;
    car.position={x:0,y:0.58,z:0};car.heading=0;car.spawnProtection=0;enemy.position={x,y:0.58,z:distance};enemy.spawnProtection=0;
    return {match,arena,car};
  }
  it('MG: Dauerfeuer in der Verfolgung (Taste bleibt gehalten), bis die Munition leer ist',()=>{
    const {match,arena,car}=flat(12,0.62);giveItem(car,'mg');
    const bot=new BotController('p0');let held=0;
    for(let tick=0;tick<90 && car.item;tick++){const input=bot.read(match,arena);if(input.item)held++;stepMatch(match,arena,{p0:input});match.world.cars[1].position={x:0.62,y:0.58,z:12};car.position={x:0,y:0.58,z:0};car.heading=0;car.velocity={x:0,y:0,z:0};}
    expect(car.item).toBeNull();expect(match.events.filter(e=>e.type==='attack' && e.item==='mg')).toHaveLength(WEAPONS.mg.ammo);expect(held).toBeGreaterThan(WEAPONS.mg.ammo);
  });
  it('schweres Geschoss auf Distanz mit Sichtlinie, nicht durch eine Wand',()=>{
    const open=flat(40,0.64);giveItem(open.car,'heavy');expect(new BotController('p0').read(open.match,open.arena).item).toBe(true);
    const wall=flat(40,0.64);giveItem(wall.car,'heavy');wall.arena.boxes=[{id:'wand',position:{x:0,y:2,z:20},size:{x:8,y:4,z:0.5},yaw:0,color:0}];
    expect(new BotController('p0').read(wall.match,wall.arena).item).toBe(false);
  });
  it('Kanone auf mittlere Distanz, nicht aus nächster Nähe',()=>{
    const mid=flat(18,0.64);giveItem(mid.car,'cannon');expect(new BotController('p0').read(mid.match,mid.arena).item).toBe(true);
    const near=flat(4,0.64);giveItem(near.car,'cannon');const bot=new BotController('p0');expect(bot.read(near.match,near.arena).item).toBe(false);
  });
  it('Rakete feuert nicht, wenn die Mündung hinter Deckung liegt',()=>{
    const {match,arena,car}=flat(25);giveItem(car,'rocket');
    arena.boxes=[{id:'pfosten-l',position:{x:-0.66,y:1,z:3},size:{x:0.5,y:2,z:0.5},yaw:0,color:0},{id:'pfosten-r',position:{x:0.66,y:1,z:3},size:{x:0.5,y:2,z:0.5},yaw:0,color:0}];
    expect(new BotController('p0').read(match,arena).item).toBe(false);
  });
});
