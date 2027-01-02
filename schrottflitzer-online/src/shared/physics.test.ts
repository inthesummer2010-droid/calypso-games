import { describe,it,expect } from 'vitest';
import { CONFIG } from './config.ts';
import { createWorld,rampHeight,sanitizeInput,stepWorld } from './physics.ts';
import { dot2,forward,length2,wrapAngle } from './math.ts';
import { TEST_ARENA } from './arenas/test.ts';
import { SeededRng } from './rng.ts';
import type { ArenaDefinition,CarInput,WorldState } from './types.ts';

function arena(): ArenaDefinition {
  return { id:'test',name:'Test',ground:{id:'boden',position:{x:0,y:-0.5,z:0},size:{x:400,y:1,z:400},yaw:0,color:0},
    bounds:{minX:-200,maxX:200,minZ:-200,maxZ:200},boxes:[],ramps:[],
    spawns:[{position:{x:0,y:0,z:0},heading:0},{position:{x:20,y:0,z:20},heading:Math.PI}] };
}
function run(world: WorldState,a: ArenaDefinition,seconds: number,input: Partial<CarInput> = {}): void {
  for (let i=0;i<Math.round(seconds*CONFIG.simulation.hz);i++) stepWorld(world,a,{[world.cars[0].id]:input});
}
function speed(world: WorldState): number { return dot2(world.cars[0].velocity,forward(world.cars[0].heading)); }

describe('Deterministische Arcade-Simulation ohne Browser/Three.js',()=>{
  it('beschleunigt, begrenzt die Geschwindigkeit und bleibt am Boden',()=>{
    const a=arena(),w=createWorld(a); run(w,a,1,{throttle:1});
    expect(speed(w)).toBeGreaterThan(10); expect(speed(w)).toBeLessThan(12.5); expect(w.cars[0].position.z).toBeGreaterThan(6);
    run(w,a,3,{throttle:1}); expect(speed(w)).toBeCloseTo(CONFIG.car.maxForwardSpeed,1);
    expect(w.cars[0].grounded).toBe(true); expect(w.cars[0].position.y).toBeCloseTo(CONFIG.car.rideHeight);
  });
  it('bremst zuerst und fährt anschließend rückwärts',()=>{
    const a=arena(),w=createWorld(a); run(w,a,1,{throttle:1}); const before=speed(w);
    run(w,a,0.25,{throttle:-1}); expect(speed(w)).toBeGreaterThan(0); expect(speed(w)).toBeLessThan(before);
    run(w,a,2,{throttle:-1}); expect(speed(w)).toBeLessThan(-5); expect(speed(w)).toBeGreaterThanOrEqual(-CONFIG.car.maxReverseSpeed);
  });
  it('lenkt mit Geschwindigkeit, im Stand nicht und rückwärts umgekehrt',()=>{
    const a=arena(),w=createWorld(a); run(w,a,1,{steer:1}); expect(w.cars[0].heading).toBe(0);
    run(w,a,1,{throttle:1,steer:1}); expect(w.cars[0].heading).toBeGreaterThan(0.5); expect(w.cars[0].position.x).toBeGreaterThan(1);
    const reverse=createWorld(a); run(reverse,a,1,{throttle:-1,steer:1}); expect(reverse.cars[0].heading).toBeLessThan(-0.3);
  });
  it('Shift erhöht den Lenkwinkel und lässt mehr seitlichen Schlupf zu',()=>{
    const a=arena(),normal=createWorld(a); run(normal,a,1,{throttle:1}); const drift=structuredClone(normal);
    run(normal,a,0.6,{throttle:1,steer:1}); run(drift,a,0.6,{throttle:1,steer:1,drift:true});
    const slip=(w: WorldState)=>Math.abs(w.cars[0].velocity.x*Math.cos(w.cars[0].heading)-w.cars[0].velocity.z*Math.sin(w.cars[0].heading));
    expect(drift.cars[0].drifting).toBe(true); expect(drift.cars[0].heading).toBeGreaterThan(normal.cars[0].heading);
    expect(slip(drift)).toBeGreaterThan(slip(normal)*1.5);
  });
  it('begrenzt Antrieb und Lenken in der Luft',()=>{
    const a=arena(),ground=createWorld(a); ground.cars[0].velocity.z=10;
    const air=structuredClone(ground); air.cars[0].position.y=30; air.cars[0].grounded=false;
    run(ground,a,0.3,{throttle:1,steer:1}); run(air,a,0.3,{throttle:1,steer:1});
    expect(air.cars[0].heading).toBeLessThan(ground.cars[0].heading*0.3);
    expect(length2(air.cars[0].velocity)).toBeLessThan(length2(ground.cars[0].velocity));
  });
  it.each([0,0.35,Math.PI/2])('blockiert einen Kasten bei Drehung %s auch unter Vollgas',yaw=>{
    const a=arena(); a.boxes=[{id:'wand',position:{x:0,y:2,z:6},size:{x:12,y:4,z:1},yaw,color:0}];
    const w=createWorld(a); run(w,a,2,{throttle:1});
    // Bei 90° liegt die Vorderkante der länglichen Wand an z=0; auch Start im Kasten wird aufgelöst.
    const car=w.cars[0];
    const dx=car.position.x, dz=car.position.z-6;
    const lx=dx*Math.cos(yaw)-dz*Math.sin(yaw),lz=dx*Math.sin(yaw)+dz*Math.cos(yaw);
    expect(Math.hypot(lx-Math.max(-6,Math.min(6,lx)),lz-Math.max(-0.5,Math.min(0.5,lz)))).toBeGreaterThanOrEqual(CONFIG.car.radius-0.001);
    expect(car.position.z).toBeLessThan(7);
  });
  it('landet auf einem Kasten und kollidiert mit dessen hoher Seitenwand',()=>{
    const a=arena(); a.boxes=[{id:'plattform',position:{x:0,y:1.5,z:5},size:{x:6,y:3,z:6},yaw:0,color:0}];
    const w=createWorld(a); w.cars[0].position={x:0,y:7,z:5}; w.cars[0].grounded=false;
    run(w,a,1); expect(w.cars[0].grounded).toBe(true); expect(w.cars[0].position.y).toBeCloseTo(3+CONFIG.car.rideHeight);
    const side=createWorld(a); run(side,a,1,{throttle:1}); expect(side.cars[0].position.z).toBeLessThan(2-CONFIG.car.radius+0.001);
  });
  it('löst Kart-Kollisionen symmetrisch mit verständlichem Impuls auf',()=>{
    const a=arena(),w=createWorld(a,1,['a','b']);
    w.cars[0].position.x=-1; w.cars[1].position={x:1,y:CONFIG.car.rideHeight,z:0};
    w.cars[0].heading=Math.PI/2; w.cars[1].heading=-Math.PI/2;
    w.cars[0].velocity.x=10; w.cars[1].velocity.x=-10;
    stepWorld(w,a);
    expect(w.cars[1].position.x-w.cars[0].position.x).toBeGreaterThanOrEqual(CONFIG.car.radius*2-0.001);
    expect(w.cars[0].velocity.x).toBeLessThan(0); expect(w.cars[1].velocity.x).toBeGreaterThan(0);
    expect(w.cars[0].velocity.x+w.cars[1].velocity.x).toBeCloseTo(0);
  });
  it('lässt ein Kart an der Wand nicht durch ein anderes hindurchschieben',()=>{
    const a=arena(); a.bounds.maxX=2;
    const w=createWorld(a,1,['a','b']); w.cars[0].position.x=-0.5; w.cars[1].position={x:1.14,y:CONFIG.car.rideHeight,z:0};
    w.cars[0].heading=Math.PI/2; w.cars[0].velocity.x=20;
    for(let i=0;i<30;i++) stepWorld(w,a,{a:{throttle:1}});
    expect(w.cars[1].position.x).toBeLessThanOrEqual(2-CONFIG.car.radius+0.001);
    expect(w.cars[1].position.x-w.cars[0].position.x).toBeGreaterThan(CONFIG.car.radius*2-0.06);
  });
  it('springt über die Rampe, behält Vortrieb und landet zuverlässig',()=>{
    const w=createWorld(TEST_ARENA); let airborne=false,landed=false,maxY=0;
    for(let i=0;i<240;i++) {
      stepWorld(w,TEST_ARENA,{'spieler-1':{throttle:1}});
      const car=w.cars[0]; maxY=Math.max(maxY,car.position.y);
      if(car.position.z>8 && !car.grounded) airborne=true;
      if(airborne && car.grounded) { landed=true; break; }
    }
    expect(airborne).toBe(true); expect(maxY).toBeGreaterThan(4.3); expect(landed).toBe(true);
    expect(w.cars[0].position.y).toBeCloseTo(CONFIG.car.rideHeight); expect(w.cars[0].resetCount).toBe(0);
  });
  it('sperrt hohe Rampenseiten, erlaubt die flache Auffahrt',()=>{
    const a=arena(); a.ramps=structuredClone(TEST_ARENA.ramps.slice(0,1));
    const w=createWorld(a); w.cars[0].position={x:-5,y:CONFIG.car.rideHeight,z:6}; w.cars[0].heading=Math.PI/2;
    run(w,a,1,{throttle:1}); expect(w.cars[0].position.x).toBeLessThanOrEqual(-3-CONFIG.car.radius+0.01);
    expect(w.cars[0].position.y).toBeCloseTo(CONFIG.car.rideHeight);
    expect(rampHeight(a.ramps[0],{x:0,z:-2})).toBeCloseTo(0);
    expect(rampHeight(a.ramps[0],{x:4,z:3})).toBeUndefined();
  });
  it('fährt von der Auffahrt ohne Spalt auf den Hochweg',()=>{
    const w=createWorld(TEST_ARENA); w.cars[0].position={x:-17,y:CONFIG.car.rideHeight,z:-12};
    let reached=false;
    for(let i=0;i<140;i++) {
      stepWorld(w,TEST_ARENA,{'spieler-1':{throttle:1}});
      const car=w.cars[0]; if(car.position.z>4 && car.position.z<10 && car.grounded && car.position.y>3) reached=true;
    }
    expect(reached).toBe(true); expect(w.cars[0].resetCount).toBe(0);
  });
  it('setzt unter Killhöhe und weit außerhalb der Arena auf sichere Spawns zurück',()=>{
    const a=arena(),w=createWorld(a,2,['a','b']);
    w.cars[0].position.y=CONFIG.world.fallResetY-1; stepWorld(w,a);
    expect(w.cars[0].resetCount).toBe(1); expect(w.cars[0].lastResetReason).toBe('fall');
    expect(w.cars[0].position.x).toBe(0); expect(w.cars[0].position.y).toBeGreaterThan(0);
    w.cars[0].position.x=a.bounds.maxX+CONFIG.world.outOfBoundsMargin+1; stepWorld(w,a);
    expect(w.cars[0].resetCount).toBe(2); expect(w.cars[0].velocity.x).toBe(0);
  });
  it('fällt tatsächlich über die offene hintere Bodenkante und kommt wieder',()=>{
    const w=createWorld(TEST_ARENA); w.cars[0].position={x:15,y:CONFIG.car.rideHeight,z:34}; w.cars[0].velocity.z=15;
    let fallen=false;
    for(let i=0;i<220;i++) { stepWorld(w,TEST_ARENA); if(w.cars[0].position.y<0) fallen=true; }
    expect(fallen).toBe(true); expect(w.cars[0].lastResetReason).toBe('fall'); expect(w.cars[0].grounded).toBe(true);
  });
  it('richtet ein umgekipptes Kart nach der konfigurierten Zeit wieder auf',()=>{
    const a=arena(),w=createWorld(a); w.cars[0].roll=Math.PI;
    run(w,a,CONFIG.car.autoRightSeconds-0.1); expect(Math.abs(w.cars[0].roll)).toBeGreaterThan(CONFIG.car.flipAngle);
    run(w,a,0.2); expect(w.cars[0].roll).toBe(0); expect(w.cars[0].flipTime).toBe(0); expect(w.cars[0].resetCount).toBe(0);
  });
  it('wartet beim manuellen Reset 1,5 Sekunden und löst pro Tastendruck nur einmal aus',()=>{
    const a=arena(),w=createWorld(a); w.cars[0].position.x=4;
    run(w,a,CONFIG.car.resetDelay-0.1,{reset:true}); expect(w.cars[0].resetCount).toBe(0); expect(w.cars[0].resetRemaining).toBeGreaterThan(0);
    run(w,a,0.12,{reset:true}); expect(w.cars[0].resetCount).toBe(1); expect(w.cars[0].position.x).toBe(0);
    run(w,a,2,{reset:true}); expect(w.cars[0].resetCount).toBe(1);
  });
  it('bricht den Reset ab, sobald sich das Auto deutlich bewegt',()=>{
    const a=arena(),w=createWorld(a);
    run(w,a,2,{reset:true,throttle:1}); expect(w.cars[0].resetCount).toBe(0); expect(w.cars[0].resetRemaining).toBe(0);
    expect(w.cars[0].position.z).toBeGreaterThan(CONFIG.car.resetCancelDistance);
  });
  it('befreit ein unter Antrieb festgefahrenes Kart, aber kein parkendes Kart',()=>{
    const a=arena(); a.boxes=[{id:'wand',position:{x:0,y:1,z:2},size:{x:10,y:2,z:1},yaw:0,color:0}];
    const w=createWorld(a); run(w,a,CONFIG.car.stuckSeconds+1,{throttle:1});
    expect(w.cars[0].lastResetReason).toBe('stuck'); expect(w.cars[0].resetCount).toBe(1);
    const parked=createWorld(a); run(parked,a,CONFIG.car.stuckSeconds+1); expect(parked.cars[0].resetCount).toBe(0);
  });
  it('hält normale Fahrt innerhalb der sichtbaren Begrenzung',()=>{
    const a=arena(); a.bounds.maxZ=5; const w=createWorld(a); run(w,a,1,{throttle:1});
    expect(w.cars[0].position.z).toBeLessThanOrEqual(5-CONFIG.car.radius);
  });
  it('liefert identische Zustände für dieselben Eingaben und Seeds',()=>{
    const a=arena(),w=createWorld(a,7),copy=createWorld(a,7),rng=new SeededRng(25);
    for(let i=0;i<500;i++) {
      const input={throttle:rng.range(-1,1),steer:rng.range(-1,1),drift:rng.next()>0.5};
      stepWorld(w,a,{'spieler-1':input}); stepWorld(copy,a,{'spieler-1':input});
    }
    expect(w).toEqual(copy); expect(w.elapsed).toBe(w.tick/60);
  });
  it('erzeugt reproduzierbare Zufallszahlen und normalisiert unzulässige Eingaben',()=>{
    const a=new SeededRng(11),b=new SeededRng(11),c=new SeededRng(12);
    const values=Array.from({length:20},()=>a.next()); expect(values).toEqual(Array.from({length:20},()=>b.next()));
    expect(values).not.toEqual(Array.from({length:20},()=>c.next())); expect(values.every(v=>v>=0 && v<1)).toBe(true);
    expect(sanitizeInput({throttle:Infinity,steer:-100,reset:true})).toEqual({throttle:0,steer:-1,reset:true,item:false,drift:false});
    expect(wrapAngle(Math.PI*2+0.1)).toBeCloseTo(0.1);
  });
  it('startet alle Fahrzeuge an gültigen, freien Startpunkten',()=>{
    const world=createWorld(TEST_ARENA,1,['a','b','c','d']); run(world,TEST_ARENA,0.5);
    world.cars.forEach((car,index)=>{
      expect(car.grounded).toBe(true); expect(car.resetCount).toBe(0);
      expect(car.position.x).toBe(TEST_ARENA.spawns[index].position.x);
      expect(car.position.z).toBe(TEST_ARENA.spawns[index].position.z);
    });
    expect(()=>createWorld(TEST_ARENA,1,['a','a'])).toThrow();
  });
});

describe('Fahrabstimmung und Kollisionsgrenzen bei 60 Hz',()=>{
  it('misst unter Vollgas dauerhaft 12,5 bis 14 m/s ohne äußere Impulse',()=>{
    const a=arena(),w=createWorld(a);
    run(w,a,3,{throttle:1});
    for(let i=0;i<120;i++) {
      stepWorld(w,a,{'spieler-1':{throttle:1}});
      expect(length2(w.cars[0].velocity)).toBeGreaterThanOrEqual(12.5);
      expect(length2(w.cars[0].velocity)).toBeLessThanOrEqual(14);
    }
  });

  it('erreicht beim Bremsen erst Stillstand und fährt im nächsten Takt rückwärts',()=>{
    const a=arena(),w=createWorld(a); run(w,a,2,{throttle:1});
    let stopped=false;
    for(let i=0;i<120;i++) {
      stepWorld(w,a,{'spieler-1':{throttle:-1}});
      if(speed(w)===0) { stopped=true; break; }
      expect(speed(w)).toBeGreaterThan(0);
    }
    expect(stopped).toBe(true);
    stepWorld(w,a,{'spieler-1':{throttle:-1}});
    expect(speed(w)).toBeLessThan(0);
    expect(speed(w)).toBeGreaterThan(-0.2);
  });

  it.each([false,true])('glättet einen schnellen Lenkrichtungswechsel (Drift: %s)',drift=>{
    const a=arena(),w=createWorld(a); run(w,a,2,{throttle:1});
    run(w,a,0.35,{throttle:1,steer:1,drift});
    const before=w.cars[0].heading;
    stepWorld(w,a,{'spieler-1':{throttle:1,steer:-1,drift}});
    expect(w.cars[0].steering).toBeGreaterThan(0.5);
    expect(wrapAngle(w.cars[0].heading-before)).toBeGreaterThan(0);
    run(w,a,0.4,{throttle:1,steer:-1,drift});
    expect(w.cars[0].steering).toBeLessThan(-0.8);
  });

  it('fährt bei Vollgas einen Wendekreis von 10 bis 20 m, mit Drift enger',()=>{
    const diameter=(drift: boolean)=>{
      const a=arena(),w=createWorld(a); run(w,a,2,{throttle:1});
      run(w,a,3,{throttle:1,steer:1,drift});
      const points: {x:number;z:number}[]=[];
      for(let i=0;i<480;i++) {
        stepWorld(w,a,{'spieler-1':{throttle:1,steer:1,drift}});
        points.push({...w.cars[0].position});
      }
      return ((Math.max(...points.map(p=>p.x))-Math.min(...points.map(p=>p.x)))
        +(Math.max(...points.map(p=>p.z))-Math.min(...points.map(p=>p.z))))/2;
    };
    const normal=diameter(false),drift=diameter(true);
    expect(normal).toBeGreaterThanOrEqual(10); expect(normal).toBeLessThanOrEqual(20);
    expect(drift).toBeLessThan(normal*0.85); expect(drift).toBeGreaterThan(3);
  });

  it.each([0,0.37,Math.PI/2])('durchquert keine 0,3-m-Wand bei 35 m/s (Drehung %s)',yaw=>{
    const a=arena();
    a.boxes=[{id:'dünne-wand',position:{x:0,y:2,z:0},size:{x:20,y:4,z:0.3},yaw,color:0}];
    const direction=forward(yaw),w=createWorld(a),car=w.cars[0];
    car.heading=yaw;
    car.position={x:-direction.x*1.1,y:CONFIG.car.rideHeight,z:-direction.z*1.1};
    car.velocity={x:direction.x*35,y:0,z:direction.z*35};
    for(let i=0;i<30;i++) {
      stepWorld(w,a,{'spieler-1':{throttle:1}});
      expect(dot2(car.position,direction)).toBeLessThanOrEqual(-0.15-CONFIG.car.radius+0.001);
      expect(car.velocity.x**2+car.velocity.z**2).toBeLessThanOrEqual(35**2);
    }
    expect(car.rollVelocity).toBe(0); expect(car.heading).toBeCloseTo(yaw);
  });

  it('blockiert die hohe Rampenkante auch bei einem seitlichen Stoß mit 35 m/s',()=>{
    const a=arena(); a.ramps=[{id:'rampe',position:{x:0,y:0,z:0},width:6,length:10,rise:3.6,thickness:0.3,yaw:0,color:0}];
    const w=createWorld(a),car=w.cars[0];
    car.position={x:-4,y:CONFIG.car.rideHeight,z:4}; car.heading=Math.PI/2; car.velocity.x=35;
    run(w,a,0.5,{throttle:1});
    expect(car.position.x).toBeLessThanOrEqual(-3-CONFIG.car.radius+0.001);
    expect(car.position.y).toBeCloseTo(CONFIG.car.rideHeight);
  });

  it.each([3,3.6])('überfährt die bündige Rampen-Plattform-Kante in %s m Höhe',rise=>{
    const a=arena();
    a.ramps=[{id:'auffahrt',position:{x:0,y:0,z:5},width:6,length:10,rise,thickness:0.3,yaw:0,color:0}];
    a.boxes=[{id:'plattform',position:{x:0,y:rise/2,z:16},size:{x:6,y:rise,z:12},yaw:0,color:0}];
    const w=createWorld(a),car=w.cars[0]; car.position.z=-4;
    let reached=false;
    for(let i=0;i<180;i++) {
      stepWorld(w,a,{'spieler-1':{throttle:1}});
      if(car.position.z>11 && car.position.z<20) {
        expect(car.grounded).toBe(true); expect(car.position.y).toBeCloseTo(rise+CONFIG.car.rideHeight);
        expect(car.velocity.z).toBeGreaterThan(12); reached=true;
      }
    }
    expect(reached).toBe(true); expect(car.resetCount).toBe(0);
  });

  it('landet mit 35 m/s auf einer dünnen Box und kann oben weiterfahren',()=>{
    const a=arena();
    a.boxes=[{id:'deck',position:{x:0,y:3,z:0},size:{x:12,y:0.3,z:20},yaw:0,color:0}];
    const w=createWorld(a),car=w.cars[0];
    car.position={x:0,y:4.5,z:-5}; car.velocity={x:0,y:-35,z:8}; car.grounded=false;
    run(w,a,0.2,{throttle:1});
    expect(car.grounded).toBe(true); expect(car.position.y).toBeCloseTo(3.15+CONFIG.car.rideHeight);
    const start=car.position.z; run(w,a,0.5,{throttle:1});
    expect(car.position.z-start).toBeGreaterThan(4); expect(car.position.y).toBeCloseTo(3.15+CONFIG.car.rideHeight);
  });

  it('gleitet an einer Wand entlang ohne zusätzlichen Impuls oder Rotation',()=>{
    const a=arena();
    a.boxes=[{id:'wand',position:{x:0,y:2,z:0},size:{x:0.3,y:4,z:100},yaw:0,color:0}];
    const w=createWorld(a),car=w.cars[0];
    car.position={x:-1.04,y:CONFIG.car.rideHeight,z:0}; car.heading=0.04;
    car.velocity={x:0.5,y:0,z:13.4};
    run(w,a,1,{throttle:1});
    expect(car.position.z).toBeGreaterThan(12); expect(car.position.x).toBeLessThanOrEqual(-0.15-CONFIG.car.radius+0.001);
    expect(car.velocity.x).toBeCloseTo(0); expect(length2(car.velocity)).toBeLessThanOrEqual(14);
    expect(car.heading).toBe(0.04); expect(car.rollVelocity).toBe(0); expect(car.roll).toBe(0);
  });
});

 it('#2: Antrieb erhält keine überhöhte Stoßgeschwindigkeit dauerhaft',()=>{
   const a=arena(),w=createWorld(a);w.cars[0].velocity.z=40;
   stepWorld(w,a,{'spieler-1':{throttle:1}});
   expect(speed(w)).toBeGreaterThan(CONFIG.car.maxForwardSpeed);expect(speed(w)).toBeLessThan(40);
   run(w,a,3,{throttle:1});expect(speed(w)).toBeCloseTo(CONFIG.car.maxForwardSpeed,1);
 });
