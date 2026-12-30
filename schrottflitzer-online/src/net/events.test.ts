import { expect,it } from 'vitest';
import { EventCursor } from './events.ts';
import type { GameEvent } from '../shared/combatTypes.ts';
it('spielt Events bei wiederholten oder veralteten Snapshots genau einmal und trennt Revanchen',()=>{
  const event=(id: number): GameEvent=>({id,tick:id,type:'explosion',position:{x:0,y:0,z:0}}),cursor=new EventCursor();
  expect(cursor.take('runde-1',[event(1),event(2)])).toHaveLength(2);expect(cursor.take('runde-1',[event(1),event(2)])).toHaveLength(0);
  expect(cursor.take('runde-1',[event(1)])).toHaveLength(0);expect(cursor.take('runde-1',[event(2),event(3)])).toHaveLength(1);expect(cursor.take('runde-2',[event(1)])).toHaveLength(1);
});
