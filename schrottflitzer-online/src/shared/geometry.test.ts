import {expect,it} from 'vitest';
import {beforeImpact,distance3} from './geometry.ts';
import {CONFIG} from './config.ts';
it.each([0,0.2,0.5,1])('#13: Kontaktabstand in Metern, auch bei t=0 (t=%s)',t=>{
  for(const speed of [0.1,0.45,2]) {
    const from={x:0,y:2,z:0},to={x:0,y:2,z:speed};
    const contact={x:0,y:2,z:t*speed};
    expect(distance3(beforeImpact(from,to,t),contact)).toBeCloseTo(CONFIG.combat.projectileClearance);
    expect(beforeImpact(from,to,t).z).toBeLessThan(contact.z);
  }
});
