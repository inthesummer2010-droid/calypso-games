import type { GameEvent } from '../shared/combatTypes.ts';

/** Consume monotonic shared event IDs once, even when snapshots repeat or arrive late. */
export class EventCursor {
  private matchId = '';
  private latest = 0;
  take(matchId: string,events: readonly GameEvent[]): GameEvent[] {
    if(matchId!==this.matchId) {this.matchId=matchId;this.latest=0;}
    const fresh=events.filter(event=>event.id>this.latest).sort((a,b)=>a.id-b.id);
    if(fresh.length) this.latest=fresh[fresh.length-1].id;
    return fresh;
  }
}
