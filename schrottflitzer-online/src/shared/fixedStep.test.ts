import { describe,it,expect } from 'vitest';
import { FixedStepper } from './fixedStep.ts';
import { CONFIG } from './config.ts';
import { createWorld,stepWorld } from './physics.ts';
import { TEST_ARENA } from './arenas/test.ts';

describe('Fester Zeitschritt und Nachhollimit',()=>{
  it('begrenzt lange Unterbrechungen auf fünf Schritte und verwirft den Rückstand',()=>{
    const clock=new FixedStepper(); let calls=0;
    const result=clock.advance(60,()=>calls++);
    expect(calls).toBe(CONFIG.simulation.maxCatchUpSteps); expect(result.steps).toBe(5);
    expect(result.alpha).toBeGreaterThanOrEqual(0); expect(result.alpha).toBeLessThan(1);
    expect(clock.advance(0,()=>calls++).steps).toBe(0); expect(calls).toBe(5);
  });
  it('simuliert bei 30, 60 und 144 Bildern pro Sekunde gleich',()=>{
    const states=[30,60,144].map(fps=>{
      const clock=new FixedStepper(),world=createWorld(TEST_ARENA);
      for(let i=0;i<fps*2;i++) clock.advance(1/fps,()=>stepWorld(world,TEST_ARENA,{'spieler-1':{throttle:1}}));
      return world;
    });
    expect(states[0].tick).toBe(120); expect(states[1]).toEqual(states[0]); expect(states[2]).toEqual(states[0]);
  });
  it('interpoliert Bruchteile, ignoriert ungültige Zeiten und leert beim Pausieren',()=>{
    const clock=new FixedStepper(); const noop=()=>{};
    expect(clock.advance(CONFIG.simulation.dt/2,noop).alpha).toBeCloseTo(0.5);
    expect(clock.advance(CONFIG.simulation.dt/2,noop).steps).toBe(1);
    expect(clock.advance(NaN,noop).steps).toBe(0); expect(clock.advance(-1,noop).steps).toBe(0);
    clock.advance(CONFIG.simulation.dt/2,noop); clock.reset(); expect(clock.advance(0,noop).alpha).toBe(0);
  });
});
