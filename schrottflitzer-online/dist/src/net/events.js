"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EventCursor = void 0;
/** Consume monotonic shared event IDs once, even when snapshots repeat or arrive late. */
class EventCursor {
    matchId = '';
    latest = 0;
    take(matchId, events) {
        if (matchId !== this.matchId) {
            this.matchId = matchId;
            this.latest = 0;
        }
        const fresh = events.filter(event => event.id > this.latest).sort((a, b) => a.id - b.id);
        if (fresh.length)
            this.latest = fresh[fresh.length - 1].id;
        return fresh;
    }
}
exports.EventCursor = EventCursor;
