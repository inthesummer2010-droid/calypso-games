import { describe, expect, it } from 'vitest';
import {
  REASONS,
  availableModes,
  balancedTeams,
  defaultTeams,
  describeLocalSetup,
  earnsProgress,
  effectiveMode,
  isTraining,
  localSetupFromLegacy,
  participantsFromLocalSetup,
  teamsByDevice,
  validateLocalSetup,
  validateSetup,
  type LocalSlotsSetup,
  type SetupEntry,
  type SlotKind,
} from './lobbyRules.ts';

/** Alle Belegungen von 1–4 Plätzen mit Mensch/Bot. */
function* compositions(): Generator<SlotKind[]> {
  for (let count = 1; count <= 4; count++) {
    for (let mask = 0; mask < 1 << count; mask++) {
      yield Array.from({ length: count }, (_, i) => ((mask >> i) & 1 ? 'bot' : 'human'));
    }
  }
}

const local = (kinds: SlotKind[], choice: 'ffa' | 'team' = 'ffa', teams: (string | null)[] = []): LocalSlotsSetup => {
  const full = [...kinds, ...Array.from({ length: 4 - kinds.length }, () => 'empty' as const)];
  return { kinds: full, choice, teams: full.map((_, i) => teams[i] ?? null) };
};

describe('lobbyRules: gemeinsame Regeln für Menü, lokalen Start, Lobby und Server', () => {
  it('prüft alle Kombinationen 1–4 × Mensch/Bot × Jeder-gegen-jeden/Teams (lokal, max. 2 Menschen)', () => {
    let checked = 0;
    for (const kinds of compositions()) {
      const humans = kinds.filter(k => k === 'human').length;
      const count = kinds.length;
      for (const choice of ['ffa', 'team'] as const) {
        const result = validateLocalSetup(local(kinds, choice));
        const expected = humans >= 1 && humans <= 2 && (choice === 'ffa' || count === 2 || count === 4);
        expect(result.ok, `${kinds.join('+')} / ${choice}`).toBe(expected);
        if (!result.ok) {
          if (humans === 0) expect(result.reason).toBe(REASONS.noHuman);
          else if (humans > 2) expect(result.reason).toBe(REASONS.localHumans);
          else if (count === 3) expect(result.reason).toBe(REASONS.teamThree);
          else if (count === 1) expect(result.reason).toBe(REASONS.teamOne);
        }
        if (result.ok) {
          const participants = participantsFromLocalSetup(local(kinds, choice));
          expect(participants).toHaveLength(count);
          // Menschen zuerst (Splitscreen-Plätze), danach Bots.
          expect(participants.slice(0, humans).every(p => !p.bot)).toBe(true);
          expect(participants.slice(humans).every(p => p.bot)).toBe(true);
          expect(validateSetup({ mode: effectiveMode(count, choice), participants }, 'match').ok).toBe(true);
        }
        checked++;
      }
    }
    expect(checked).toBe(2 * (2 + 4 + 8 + 16));
  });

  it('leere Auswahl, mehr als vier Teilnehmer und unbekannte Spielart werden abgelehnt', () => {
    expect(validateLocalSetup(local([]))).toEqual({ ok: false, reason: REASONS.empty });
    const five: SetupEntry[] = Array.from({ length: 5 }, (_, i) => ({ bot: i > 0 }));
    expect(validateSetup({ mode: 'ffa', participants: five })).toEqual({ ok: false, reason: REASONS.tooMany });
    expect(validateSetup({ mode: 'kart' as never, participants: [{ bot: false }] }).ok).toBe(false);
  });

  it('Training: ein Mensch ohne Bot, Duell nur mit genau zwei, Teams nur 1 gegen 1 oder 2 gegen 2', () => {
    expect(validateSetup({ mode: 'ffa', participants: [{ bot: false }] }, 'local').ok).toBe(true);
    expect(isTraining([{ bot: false }])).toBe(true);
    expect(isTraining([{ bot: false }, { bot: true }])).toBe(false);
    expect(validateSetup({ mode: 'duel', participants: [{ bot: false }] })).toEqual({ ok: false, reason: REASONS.duel });
    expect(validateSetup({ mode: 'duel', participants: [{ bot: false }, { bot: true }, { bot: true }] }).ok).toBe(false);
    expect(validateSetup({ mode: 'team', participants: [{ bot: false, team: 'blau' }, { bot: true, team: 'koralle' }] }).ok).toBe(true);
    expect(validateSetup({ mode: 'team', participants: [{ bot: false, team: 'blau' }, { bot: true, team: 'blau' }] })).toEqual({ ok: false, reason: REASONS.teamBalance });
    const three = [{ bot: false, team: 'blau' }, { bot: true, team: 'koralle' }, { bot: true, team: 'koralle' }];
    expect(validateSetup({ mode: 'team', participants: three })).toEqual({ ok: false, reason: REASONS.teamThree });
    const unbalanced = ['blau', 'blau', 'blau', 'koralle'].map((team, i) => ({ bot: i > 0, team }));
    expect(validateSetup({ mode: 'team', participants: unbalanced })).toEqual({ ok: false, reason: REASONS.teamBalance });
    expect(validateSetup({ mode: 'team', participants: [{ bot: false, team: null }, { bot: true, team: 'blau' }] })).toEqual({ ok: false, reason: REASONS.teamAssign });
    // Beliebige Team-IDs sind regelkonform, solange es genau zwei gleich große Teams sind.
    expect(validateSetup({ mode: 'team', participants: ['rot', 'gruen', 'rot', 'gruen'].map((team, i) => ({ bot: i > 0, team })) }).ok).toBe(true);
  });

  it('availableModes: Teams bei 1 und 3 deaktiviert mit Erklärung, bei 2 und 4 wählbar', () => {
    for (const count of [1, 2, 3, 4]) {
      const modes = availableModes(count);
      const team = modes.find(m => m.mode === 'team')!;
      expect(modes.find(m => m.mode === 'ffa')!.enabled).toBe(true);
      expect(team.enabled).toBe(count === 2 || count === 4);
      if (!team.enabled) expect(team.reason).toMatch(count === 3 ? /2 \(1 gegen 1\) oder 4/ : /mindestens zwei/);
    }
    expect(availableModes(1)[0].label).toMatch(/Training/);
    expect(effectiveMode(2, 'ffa')).toBe('duel');
    expect(effectiveMode(3, 'ffa')).toBe('ffa');
    expect(effectiveMode(1, 'ffa')).toBe('ffa');
    expect(effectiveMode(4, 'team')).toBe('team');
  });

  it('online: pro Gerät höchstens zwei Menschen, mindestens zwei Teilnehmer, 2 lokale + 2 entfernte als Teams', () => {
    const p = (deviceId: string | null, bot = false, team: string | null = null): SetupEntry => ({ bot, deviceId, team });
    expect(validateSetup({ mode: 'ffa', participants: [p('a'), p('a'), p('b'), p('b')] }, 'online').ok).toBe(true);
    expect(validateSetup({ mode: 'ffa', participants: [p('a'), p('a'), p('a'), p('b')] }, 'online')).toEqual({ ok: false, reason: REASONS.deviceHumans });
    expect(validateSetup({ mode: 'ffa', participants: [p('a')] }, 'online')).toEqual({ ok: false, reason: REASONS.onlineAlone });
    expect(validateSetup({ mode: 'ffa', participants: [p('a'), p(null, true)] }, 'online').ok).toBe(true);
    // Vier Menschen insgesamt: lokal nicht erlaubt, online schon.
    expect(validateSetup({ mode: 'ffa', participants: [p('a'), p('a'), p('b'), p('c')] }, 'local')).toEqual({ ok: false, reason: REASONS.localHumans });
    const slots = [
      { id: 'a1', isBot: false, deviceId: 'a' },
      { id: 'b1', isBot: false, deviceId: 'b' },
      { id: 'a2', isBot: false, deviceId: 'a' },
      { id: 'b2', isBot: false, deviceId: 'b' },
    ];
    const teams = teamsByDevice(slots)!;
    expect(teams.a1).toBe(teams.a2);
    expect(teams.b1).toBe(teams.b2);
    expect(teams.a1).not.toBe(teams.b1);
    expect(validateSetup({ mode: 'team', participants: slots.map(s => p(s.deviceId, false, teams[s.id])) }, 'online').ok).toBe(true);
    // Zwei an einem Gerät + Gast + Bot: Paar zusammen, Gast mit Bot.
    const mixed = teamsByDevice([
      { id: 'h1', isBot: false, deviceId: 'a' },
      { id: 'h2', isBot: false, deviceId: 'a' },
      { id: 'g', isBot: false, deviceId: 'b' },
      { id: 'bot', isBot: true, deviceId: null },
    ])!;
    expect(mixed.h1).toBe(mixed.h2);
    expect(mixed.g).toBe(mixed.bot);
    expect(mixed.g).not.toBe(mixed.h1);
    expect(teamsByDevice(slots.slice(0, 3))).toBeNull();
    // Ausgleich behält gültige Wahl und füllt Lücken.
    expect(balancedTeams([{ id: 'x', isBot: false, deviceId: 'a', team: 'koralle' }, { id: 'y', isBot: true, deviceId: null, team: 'koralle' }])).toEqual({ x: 'koralle', y: 'blau' });
  });

  it('Fortschrittspunkte nur mit Gegner und regulärem Ende', () => {
    const human = { id: 'spieler-1', team: null };
    const bot = { id: 'bot-1', team: null };
    expect(earnsProgress({ mode: 'ffa', participants: [human] }, true)).toBe(false);
    expect(earnsProgress({ mode: 'duel', participants: [human, bot] }, true)).toBe(true);
    expect(earnsProgress({ mode: 'duel', participants: [human, bot] }, false)).toBe(false);
    expect(earnsProgress({ mode: 'team', participants: [{ ...human, team: 'blau' }, { ...bot, team: 'blau' }] }, true)).toBe(false);
    expect(earnsProgress({ mode: 'team', participants: [{ ...human, team: 'blau' }, { ...bot, team: 'koralle' }] }, true)).toBe(true);
  });

  it('lokale Zusammenstellung: Standardteams, Menschen vorne, alte Schnittstelle bleibt gültig', () => {
    expect(defaultTeams(2)).toEqual(['blau', 'koralle']);
    expect(defaultTeams(4)).toEqual(['blau', 'blau', 'koralle', 'koralle']);
    const mixed = participantsFromLocalSetup(local(['bot', 'human', 'bot', 'human'], 'team'), { player: 'Hoppel', second: 'Gast' });
    expect(mixed.map(p => [p.id, p.name, p.team])).toEqual([
      // Standardteams folgen den Plätzen (1/2 Blau, 3/4 Koralle): Platz 2 und 4 sind Menschen.
      ['spieler-1', 'Hoppel', 'blau'],
      ['spieler-2', 'Gast', 'koralle'],
      ['bot-1', 'Bot 1', 'blau'],
      ['bot-2', 'Bot 2', 'koralle'],
    ]);
    // Eigene Teamwahl wird übernommen.
    const chosen = participantsFromLocalSetup(local(['human', 'human', 'bot', 'bot'], 'team', ['blau', 'koralle', 'blau', 'koralle']));
    expect(chosen.map(p => p.team)).toEqual(['blau', 'koralle', 'blau', 'koralle']);
    // Alte Aufrufe (capture-views, Tests): 1 Mensch + 1 Bot Duell; 2 Menschen Duell; Team mit 3 Bots.
    expect(localSetupFromLegacy({ localPlayers: 1, botCount: 1, mode: 'duel' }).kinds).toEqual(['human', 'bot', 'empty', 'empty']);
    expect(localSetupFromLegacy({ localPlayers: 2, botCount: 1, mode: 'duel' }).kinds).toEqual(['human', 'human', 'empty', 'empty']);
    expect(localSetupFromLegacy({ localPlayers: 1, mode: 'team' }).kinds).toEqual(['human', 'bot', 'bot', 'bot']);
    expect(localSetupFromLegacy({ localPlayers: 2, botCount: 2, mode: 'team' }).teams).toEqual(['blau', 'blau', 'koralle', 'koralle']);
    expect(localSetupFromLegacy({}).kinds).toEqual(['human', 'bot', 'empty', 'empty']);
    // Ausdrücklich ohne Bot = Training.
    const training = localSetupFromLegacy({ localPlayers: 1, botCount: 0 });
    expect(training.kinds).toEqual(['human', 'empty', 'empty', 'empty']);
    expect(describeLocalSetup(training)).toMatch(/Training/);
    expect(describeLocalSetup(local(['human', 'human', 'bot']))).toBe('2 Menschen + 1 Bot · Jeder gegen jeden');
  });
});
