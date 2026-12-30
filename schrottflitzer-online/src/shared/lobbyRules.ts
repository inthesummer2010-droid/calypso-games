/**
 * Gemeinsame Regeln für die Zusammenstellung einer Partie (Teilnehmer, Spielart, Teams).
 * Genutzt von Startmenü, lokalem Start, Online-Lobby UND Server-Validierung – damit die
 * Oberfläche nie etwas anbietet, das der Server grundsätzlich ablehnt.
 *
 * Grundsätze:
 * - 1 bis 4 Teilnehmer, jeder Platz ist Mensch oder Bot; mindestens ein Mensch.
 * - Bots sind optional und werden nie automatisch aufgefüllt.
 * - Höchstens zwei Menschen an einem Gerät (Splitscreen); weitere Menschen spielen online.
 * - 1 Teilnehmer = Training (freie Fahrt): kein Gegner, kein Sieger, keine Fortschrittspunkte.
 * - Teams nur bei 2 (1 gegen 1) oder 4 (2 gegen 2) Teilnehmern.
 * - „Duell“ (mode 'duel') ist nur eine Voreinstellung: genau 2 Teilnehmer, jeder gegen jeden.
 */
import type { MatchMode, Participant } from './combatTypes.ts';

export const MIN_PARTICIPANTS = 1;
export const MAX_PARTICIPANTS = 4;
export const MAX_HUMANS_PER_DEVICE = 2;
/** Online braucht mindestens einen Gegner; Training gibt es nur lokal. */
export const MIN_ONLINE_PARTICIPANTS = 2;
export const TEAM_IDS = ['blau', 'koralle'] as const;
export type TeamId = (typeof TEAM_IDS)[number];

/** Spielart, wie sie in den Menüs gewählt wird. 'duel' entsteht daraus automatisch bei 2 Teilnehmern. */
export type ModeChoice = 'ffa' | 'team';
export type SlotKind = 'human' | 'bot' | 'empty';
/**
 * Prüfkontext: 'local' = alle Menschen an diesem Gerät; 'online' = Lobby/Server
 * (Menschen je `deviceId`, mindestens zwei Teilnehmer); 'match' = nur Spielregeln (createMatch;
 * erlaubt auch reine Bot-Partien für Simulationen).
 */
export type SetupContext = 'local' | 'online' | 'match';

export interface SetupEntry {
  bot: boolean;
  team?: string | null;
  /** Gerät des Menschen (online). Fehlt die Angabe, zählt der Mensch zu „diesem Gerät“. */
  deviceId?: string | null;
}

export interface MatchSetup {
  mode: MatchMode;
  participants: readonly SetupEntry[];
}

export type RuleResult = { ok: true } | { ok: false; reason: string };

export const REASONS = {
  empty: 'Wähle mindestens einen Platz aus.',
  tooMany: 'Es können höchstens vier Teilnehmer mitfahren.',
  noHuman: 'Mindestens ein Platz muss ein Mensch sein.',
  localHumans:
    'An einem Gerät können höchstens zwei Menschen fahren (geteilter Bildschirm). Weitere Freunde spielen online mit.',
  deviceHumans: 'Pro Gerät können höchstens zwei Menschen mitspielen.',
  onlineAlone: 'Online braucht mindestens zwei Teilnehmer – lade jemanden ein oder füge einen Bot hinzu.',
  duel: 'Ein Duell braucht genau zwei Teilnehmer.',
  teamOne: 'Für Teams braucht es mindestens zwei Teilnehmer.',
  teamThree:
    'Teams gehen nur mit 2 (1 gegen 1) oder 4 Teilnehmern (2 gegen 2). Bei 3 wäre ein Team kleiner – wählt „Jeder gegen jeden“ oder nehmt einen Platz dazu.',
  teamAssign: 'Bitte jeden Teilnehmer einem von zwei Teams zuteilen.',
  teamBalance: 'Die Teams müssen gleich groß sein (1 gegen 1 oder 2 gegen 2).',
  unknownMode: 'Unbekannte Spielart.',
} as const;

export const MODE_LABELS: Readonly<Record<MatchMode, string>> = {
  duel: 'Duell (1 gegen 1)',
  ffa: 'Jeder gegen jeden',
  team: 'Teams',
};

const ok: RuleResult = { ok: true };
const fail = (reason: string): RuleResult => ({ ok: false, reason });

export function isValidModeValue(value: unknown): value is MatchMode {
  return value === 'duel' || value === 'ffa' || value === 'team';
}

/** Teams sind nur mit 2 oder 4 Teilnehmern möglich. */
export function teamsPossible(count: number): boolean {
  return count === 2 || count === 4;
}

/** Training = genau ein Teilnehmer (ohne Gegner). */
export function isTraining(participants: readonly unknown[]): boolean {
  return participants.length === 1;
}

/** Wählbare Spielarten für eine Teilnehmerzahl; deaktivierte mit kindgerechter Erklärung. */
export function availableModes(count: number): { mode: ModeChoice; label: string; enabled: boolean; reason?: string }[] {
  const team = teamsPossible(count)
    ? { mode: 'team' as const, label: count === 2 ? 'Teams · 1 gegen 1' : 'Teams · 2 gegen 2', enabled: true }
    : { mode: 'team' as const, label: 'Teams', enabled: false, reason: count === 3 ? REASONS.teamThree : REASONS.teamOne };
  const ffa = {
    mode: 'ffa' as const,
    label: count <= 1 ? 'Training · freie Fahrt' : count === 2 ? 'Jeder gegen jeden · Duell' : 'Jeder gegen jeden',
    enabled: count >= MIN_PARTICIPANTS && count <= MAX_PARTICIPANTS,
  };
  return [ffa, team];
}

/** Interne Spielart aus Menüwahl: Teams → 'team', 2 Teilnehmer FFA → 'duel', sonst 'ffa'. */
export function effectiveMode(count: number, choice: ModeChoice | MatchMode): MatchMode {
  if (choice === 'team') return 'team';
  return count === 2 ? 'duel' : 'ffa';
}

/** Menüwahl aus einer internen Spielart. */
export function modeChoiceOf(mode: MatchMode): ModeChoice {
  return mode === 'team' ? 'team' : 'ffa';
}

/** Zentrale Prüfung einer Zusammenstellung. Gibt eine deutsche, verständliche Begründung zurück. */
export function validateSetup(setup: MatchSetup, context: SetupContext = 'match'): RuleResult {
  const { mode, participants } = setup;
  const count = participants.length;
  if (!isValidModeValue(mode)) return fail(REASONS.unknownMode);
  if (count < MIN_PARTICIPANTS) return fail(REASONS.empty);
  if (count > MAX_PARTICIPANTS) return fail(REASONS.tooMany);
  const humans = participants.filter(p => !p.bot);
  // Reine Bot-Partien gibt es nur in Simulationen/Tests (Kontext 'match'), nie in Menü oder Lobby.
  if (humans.length === 0 && context !== 'match') return fail(REASONS.noHuman);
  if (context === 'local' && humans.length > MAX_HUMANS_PER_DEVICE) return fail(REASONS.localHumans);
  if (context === 'online') {
    const perDevice = new Map<string, number>();
    for (const human of humans) {
      const key = human.deviceId ?? '';
      perDevice.set(key, (perDevice.get(key) ?? 0) + 1);
    }
    if ([...perDevice.values()].some(n => n > MAX_HUMANS_PER_DEVICE)) return fail(REASONS.deviceHumans);
    if (count < MIN_ONLINE_PARTICIPANTS) return fail(REASONS.onlineAlone);
  }
  if (mode === 'duel' && count !== 2) return fail(REASONS.duel);
  if (mode === 'team') {
    if (count === 1) return fail(REASONS.teamOne);
    if (!teamsPossible(count)) return fail(REASONS.teamThree);
    const teams = new Map<string, number>();
    for (const p of participants) {
      if (!p.team) return fail(REASONS.teamAssign);
      teams.set(p.team, (teams.get(p.team) ?? 0) + 1);
    }
    if (teams.size !== 2) return fail(teams.size < 2 ? REASONS.teamBalance : REASONS.teamAssign);
    if ([...teams.values()].some(n => n !== count / 2)) return fail(REASONS.teamBalance);
  }
  return ok;
}

/**
 * Fortschrittspunkt nur, wenn mindestens ein Gegner (Mensch oder Bot) dabei war und die
 * Partie regulär zu Ende ging (nicht abgebrochen, kein Training).
 */
export function earnsProgress(result: { mode: MatchMode; participants: readonly Pick<Participant, 'id' | 'team'>[] }, completed: boolean): boolean {
  if (!completed || result.participants.length < 2) return false;
  if (result.mode !== 'team') return true;
  return new Set(result.participants.map(p => p.team)).size >= 2;
}

/** Standard-Teams nach Reihenfolge: 2 → Blau/Koralle, 4 → Blau, Blau, Koralle, Koralle. */
export function defaultTeams(count: number): (TeamId | null)[] {
  if (count === 2) return ['blau', 'koralle'];
  if (count === 4) return ['blau', 'blau', 'koralle', 'koralle'];
  return Array.from({ length: count }, () => null);
}

export interface TeamSlot {
  id: string;
  isBot: boolean;
  deviceId: string | null;
  team?: string | null;
}

/**
 * Automatische Teamzuteilung nach Gerät: Menschen am selben Gerät fahren zusammen
 * (z. B. zwei an einem Computer gegen zwei an anderen Geräten); Bots füllen das kleinere Team.
 * Liefert `null`, wenn keine Teams möglich sind (Teilnehmerzahl nicht 2 oder 4).
 */
export function teamsByDevice(slots: readonly TeamSlot[]): Record<string, TeamId> | null {
  const count = slots.length;
  if (!teamsPossible(count)) return null;
  const size = count / 2;
  const result: Record<string, TeamId> = {};
  const fill: Record<TeamId, number> = { blau: 0, koralle: 0 };
  const groups = new Map<string, TeamSlot[]>();
  for (const slot of slots) {
    if (slot.isBot) continue;
    const key = slot.deviceId ?? `ohne-${slot.id}`;
    groups.set(key, [...(groups.get(key) ?? []), slot]);
  }
  // Größte Gerätegruppe zuerst, damit Paare an einem Gerät zusammenbleiben.
  const ordered = [...groups.values()].sort((a, b) => b.length - a.length);
  for (const group of ordered) {
    let team: TeamId = fill.blau <= fill.koralle ? 'blau' : 'koralle';
    if (fill[team] + group.length > size) team = team === 'blau' ? 'koralle' : 'blau';
    for (const slot of group) {
      const target: TeamId = fill[team] < size ? team : team === 'blau' ? 'koralle' : 'blau';
      result[slot.id] = target;
      fill[target]++;
    }
  }
  for (const slot of slots) {
    if (!slot.isBot) continue;
    const target: TeamId = fill.blau <= fill.koralle ? 'blau' : 'koralle';
    result[slot.id] = target;
    fill[target]++;
  }
  return result;
}

/** Ausgeglichene Teams unter Beibehaltung gültiger vorhandener Zuordnungen. */
export function balancedTeams(slots: readonly TeamSlot[]): Record<string, TeamId> | null {
  const count = slots.length;
  if (!teamsPossible(count)) return null;
  const size = count / 2;
  const fill: Record<TeamId, number> = { blau: 0, koralle: 0 };
  const result: Record<string, TeamId> = {};
  const isTeam = (t: unknown): t is TeamId => t === 'blau' || t === 'koralle';
  for (const slot of slots) {
    if (isTeam(slot.team) && fill[slot.team] < size) {
      result[slot.id] = slot.team;
      fill[slot.team]++;
    }
  }
  for (const slot of slots) {
    if (slot.id in result) continue;
    const target: TeamId = fill.blau <= fill.koralle ? 'blau' : 'koralle';
    result[slot.id] = target;
    fill[target]++;
  }
  return result;
}

// ---------------------------------------------------------------------------
// Lokale Zusammenstellung (Startmenü): vier Plätze als Karten.
// ---------------------------------------------------------------------------

export interface LocalSlotsSetup {
  /** Genau vier Plätze; 'empty' = nicht belegt. */
  kinds: SlotKind[];
  choice: ModeChoice;
  /** Team je Platz (nur bei Teams relevant). */
  teams: (string | null)[];
}

export function filledSlots(setup: Pick<LocalSlotsSetup, 'kinds'>): number[] {
  return setup.kinds.map((kind, index) => (kind === 'empty' ? -1 : index)).filter(index => index >= 0);
}

/** Teams für belegte Plätze: vorhandene gültige Wahl behalten, sonst Standardaufteilung. */
export function normalizeLocalTeams(setup: LocalSlotsSetup): (string | null)[] {
  const filled = filledSlots(setup);
  const teams: (string | null)[] = setup.kinds.map(() => null);
  if (setup.choice !== 'team' || !teamsPossible(filled.length)) return teams;
  const balanced = balancedTeams(filled.map(index => ({ id: String(index), isBot: setup.kinds[index] === 'bot', deviceId: null, team: setup.teams[index] ?? null })));
  if (!balanced) return teams;
  // Ohne Vorgabe: Standardreihenfolge (Platz 1/2 Blau, 3/4 Koralle).
  const hasChoice = filled.some(index => setup.teams[index] === 'blau' || setup.teams[index] === 'koralle');
  const defaults = defaultTeams(filled.length);
  filled.forEach((index, i) => {
    // Bewusste Teamwahl bleibt erhalten (auch vorübergehend ungleich – die Prüfung erklärt das), nur Lücken werden aufgefüllt.
    teams[index] = hasChoice ? (setup.teams[index] ?? balanced[String(index)]) : defaults[i];
  });
  return teams;
}

export function localSetupToMatchSetup(setup: LocalSlotsSetup): MatchSetup {
  const filled = filledSlots(setup);
  const teams = normalizeLocalTeams(setup);
  return {
    mode: effectiveMode(filled.length, setup.choice),
    participants: filled.map(index => ({ bot: setup.kinds[index] === 'bot', team: setup.choice === 'team' ? (teams[index] ?? null) : null })),
  };
}

export function validateLocalSetup(setup: LocalSlotsSetup): RuleResult {
  return validateSetup(localSetupToMatchSetup(setup), 'local');
}

/**
 * Teilnehmerliste für eine lokale Partie. Menschen stehen vorne (Spieler 1, Spieler 2 = Splitscreen),
 * danach Bots in Platzreihenfolge. IDs: spieler-1/-2, bot-1…
 */
export function participantsFromLocalSetup(setup: LocalSlotsSetup, names: { player?: string; second?: string } = {}): Participant[] {
  const matchSetup = localSetupToMatchSetup(setup);
  const filled = filledSlots(setup);
  const teams = normalizeLocalTeams(setup);
  const team = (index: number) => (matchSetup.mode === 'team' ? (teams[index] ?? null) : null);
  const humans = filled.filter(index => setup.kinds[index] === 'human');
  const bots = filled.filter(index => setup.kinds[index] === 'bot');
  const humanNames = [names.player?.trim() || 'Hoppel', names.second?.trim() || 'Gast'];
  return [
    ...humans.map((index, i) => ({ id: `spieler-${i + 1}`, name: humanNames[i] ?? `Spieler ${i + 1}`, bot: false, team: team(index) })),
    ...bots.map((index, i) => ({ id: `bot-${i + 1}`, name: `Bot ${i + 1}`, bot: true, team: team(index) })),
  ];
}

/** Anzahl Menschen an diesem Gerät in einer lokalen Zusammenstellung. */
export function localHumanCount(setup: Pick<LocalSlotsSetup, 'kinds'>): number {
  return setup.kinds.filter(kind => kind === 'human').length;
}

/**
 * Übersetzt die alte Schnittstelle (localPlayers/botCount/mode, z. B. aus MountOptions oder
 * TestHook.startLocalMatch) in vier Plätze. Bisheriges Verhalten bleibt erhalten:
 * Duell = genau 2 Teilnehmer, Teams = 4 (bzw. 2) Teilnehmer, sonst Bots wie angegeben.
 * `botCount: 0` mit einem Menschen ergibt ausdrücklich ein Training.
 */
export function localSetupFromLegacy(options: { localPlayers?: number; botCount?: number; mode?: MatchMode }): LocalSlotsSetup {
  const humans = options.localPlayers === 2 ? 2 : 1;
  const requested = options.botCount;
  const mode: MatchMode = options.mode ?? (requested === undefined || humans + requested === 2 ? 'duel' : 'ffa');
  let bots = Math.max(0, Math.min(MAX_PARTICIPANTS - humans, Math.trunc(requested ?? (mode === 'team' ? MAX_PARTICIPANTS - humans : humans === 2 ? (mode === 'duel' ? 0 : 2) : 1))));
  if (mode === 'duel') bots = 2 - humans;
  if (mode === 'team' && !teamsPossible(humans + bots)) bots = MAX_PARTICIPANTS - humans;
  const kinds: SlotKind[] = Array.from({ length: MAX_PARTICIPANTS }, (_, i) => (i < humans ? 'human' : i < humans + bots ? 'bot' : 'empty'));
  const setup: LocalSlotsSetup = { kinds, choice: modeChoiceOf(mode), teams: kinds.map(() => null) };
  setup.teams = normalizeLocalTeams(setup);
  return setup;
}

/** Kurzbeschreibung für Menü/Statuszeile, z. B. „2 Menschen + 1 Bot · Jeder gegen jeden“. */
export function describeLocalSetup(setup: LocalSlotsSetup): string {
  const filled = filledSlots(setup);
  const humans = localHumanCount(setup);
  const bots = filled.length - humans;
  const who = [humans ? `${humans} ${humans === 1 ? 'Mensch' : 'Menschen'}` : '', bots ? `${bots} ${bots === 1 ? 'Bot' : 'Bots'}` : '']
    .filter(Boolean)
    .join(' + ');
  if (filled.length === 1) return `${who} · Training (freie Fahrt)`;
  const mode = effectiveMode(filled.length, setup.choice);
  return `${who} · ${mode === 'team' ? (filled.length === 2 ? 'Teams 1 gegen 1' : 'Teams 2 gegen 2') : mode === 'duel' ? 'Duell' : 'Jeder gegen jeden'}`;
}
