"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MODE_LABELS = exports.REASONS = exports.TEAM_IDS = exports.MIN_ONLINE_PARTICIPANTS = exports.MAX_HUMANS_PER_DEVICE = exports.MAX_PARTICIPANTS = exports.MIN_PARTICIPANTS = void 0;
exports.isValidModeValue = isValidModeValue;
exports.teamsPossible = teamsPossible;
exports.isTraining = isTraining;
exports.availableModes = availableModes;
exports.effectiveMode = effectiveMode;
exports.modeChoiceOf = modeChoiceOf;
exports.validateSetup = validateSetup;
exports.earnsProgress = earnsProgress;
exports.defaultTeams = defaultTeams;
exports.teamsByDevice = teamsByDevice;
exports.balancedTeams = balancedTeams;
exports.filledSlots = filledSlots;
exports.normalizeLocalTeams = normalizeLocalTeams;
exports.localSetupToMatchSetup = localSetupToMatchSetup;
exports.validateLocalSetup = validateLocalSetup;
exports.participantsFromLocalSetup = participantsFromLocalSetup;
exports.localHumanCount = localHumanCount;
exports.localSetupFromLegacy = localSetupFromLegacy;
exports.describeLocalSetup = describeLocalSetup;
exports.MIN_PARTICIPANTS = 1;
exports.MAX_PARTICIPANTS = 4;
exports.MAX_HUMANS_PER_DEVICE = 2;
/** Online braucht mindestens einen Gegner; Training gibt es nur lokal. */
exports.MIN_ONLINE_PARTICIPANTS = 2;
exports.TEAM_IDS = ['blau', 'koralle'];
exports.REASONS = {
    empty: 'Wähle mindestens einen Platz aus.',
    tooMany: 'Es können höchstens vier Teilnehmer mitfahren.',
    noHuman: 'Mindestens ein Platz muss ein Mensch sein.',
    localHumans: 'An einem Gerät können höchstens zwei Menschen fahren (geteilter Bildschirm). Weitere Freunde spielen online mit.',
    deviceHumans: 'Pro Gerät können höchstens zwei Menschen mitspielen.',
    onlineAlone: 'Online braucht mindestens zwei Teilnehmer – lade jemanden ein oder füge einen Bot hinzu.',
    duel: 'Ein Duell braucht genau zwei Teilnehmer.',
    teamOne: 'Für Teams braucht es mindestens zwei Teilnehmer.',
    teamThree: 'Teams gehen nur mit 2 (1 gegen 1) oder 4 Teilnehmern (2 gegen 2). Bei 3 wäre ein Team kleiner – wählt „Jeder gegen jeden“ oder nehmt einen Platz dazu.',
    teamAssign: 'Bitte jeden Teilnehmer einem von zwei Teams zuteilen.',
    teamBalance: 'Die Teams müssen gleich groß sein (1 gegen 1 oder 2 gegen 2).',
    unknownMode: 'Unbekannte Spielart.',
};
exports.MODE_LABELS = {
    duel: 'Duell (1 gegen 1)',
    ffa: 'Jeder gegen jeden',
    team: 'Teams',
};
const ok = { ok: true };
const fail = (reason) => ({ ok: false, reason });
function isValidModeValue(value) {
    return value === 'duel' || value === 'ffa' || value === 'team';
}
/** Teams sind nur mit 2 oder 4 Teilnehmern möglich. */
function teamsPossible(count) {
    return count === 2 || count === 4;
}
/** Training = genau ein Teilnehmer (ohne Gegner). */
function isTraining(participants) {
    return participants.length === 1;
}
/** Wählbare Spielarten für eine Teilnehmerzahl; deaktivierte mit kindgerechter Erklärung. */
function availableModes(count) {
    const team = teamsPossible(count)
        ? { mode: 'team', label: count === 2 ? 'Teams · 1 gegen 1' : 'Teams · 2 gegen 2', enabled: true }
        : { mode: 'team', label: 'Teams', enabled: false, reason: count === 3 ? exports.REASONS.teamThree : exports.REASONS.teamOne };
    const ffa = {
        mode: 'ffa',
        label: count <= 1 ? 'Training · freie Fahrt' : count === 2 ? 'Jeder gegen jeden · Duell' : 'Jeder gegen jeden',
        enabled: count >= exports.MIN_PARTICIPANTS && count <= exports.MAX_PARTICIPANTS,
    };
    return [ffa, team];
}
/** Interne Spielart aus Menüwahl: Teams → 'team', 2 Teilnehmer FFA → 'duel', sonst 'ffa'. */
function effectiveMode(count, choice) {
    if (choice === 'team')
        return 'team';
    return count === 2 ? 'duel' : 'ffa';
}
/** Menüwahl aus einer internen Spielart. */
function modeChoiceOf(mode) {
    return mode === 'team' ? 'team' : 'ffa';
}
/** Zentrale Prüfung einer Zusammenstellung. Gibt eine deutsche, verständliche Begründung zurück. */
function validateSetup(setup, context = 'match') {
    const { mode, participants } = setup;
    const count = participants.length;
    if (!isValidModeValue(mode))
        return fail(exports.REASONS.unknownMode);
    if (count < exports.MIN_PARTICIPANTS)
        return fail(exports.REASONS.empty);
    if (count > exports.MAX_PARTICIPANTS)
        return fail(exports.REASONS.tooMany);
    const humans = participants.filter(p => !p.bot);
    // Reine Bot-Partien gibt es nur in Simulationen/Tests (Kontext 'match'), nie in Menü oder Lobby.
    if (humans.length === 0 && context !== 'match')
        return fail(exports.REASONS.noHuman);
    if (context === 'local' && humans.length > exports.MAX_HUMANS_PER_DEVICE)
        return fail(exports.REASONS.localHumans);
    if (context === 'online') {
        const perDevice = new Map();
        for (const human of humans) {
            const key = human.deviceId ?? '';
            perDevice.set(key, (perDevice.get(key) ?? 0) + 1);
        }
        if ([...perDevice.values()].some(n => n > exports.MAX_HUMANS_PER_DEVICE))
            return fail(exports.REASONS.deviceHumans);
        if (count < exports.MIN_ONLINE_PARTICIPANTS)
            return fail(exports.REASONS.onlineAlone);
    }
    if (mode === 'duel' && count !== 2)
        return fail(exports.REASONS.duel);
    if (mode === 'team') {
        if (count === 1)
            return fail(exports.REASONS.teamOne);
        if (!teamsPossible(count))
            return fail(exports.REASONS.teamThree);
        const teams = new Map();
        for (const p of participants) {
            if (!p.team)
                return fail(exports.REASONS.teamAssign);
            teams.set(p.team, (teams.get(p.team) ?? 0) + 1);
        }
        if (teams.size !== 2)
            return fail(teams.size < 2 ? exports.REASONS.teamBalance : exports.REASONS.teamAssign);
        if ([...teams.values()].some(n => n !== count / 2))
            return fail(exports.REASONS.teamBalance);
    }
    return ok;
}
/**
 * Fortschrittspunkt nur, wenn mindestens ein Gegner (Mensch oder Bot) dabei war und die
 * Partie regulär zu Ende ging (nicht abgebrochen, kein Training).
 */
function earnsProgress(result, completed) {
    if (!completed || result.participants.length < 2)
        return false;
    if (result.mode !== 'team')
        return true;
    return new Set(result.participants.map(p => p.team)).size >= 2;
}
/** Standard-Teams nach Reihenfolge: 2 → Blau/Koralle, 4 → Blau, Blau, Koralle, Koralle. */
function defaultTeams(count) {
    if (count === 2)
        return ['blau', 'koralle'];
    if (count === 4)
        return ['blau', 'blau', 'koralle', 'koralle'];
    return Array.from({ length: count }, () => null);
}
/**
 * Automatische Teamzuteilung nach Gerät: Menschen am selben Gerät fahren zusammen
 * (z. B. zwei an einem Computer gegen zwei an anderen Geräten); Bots füllen das kleinere Team.
 * Liefert `null`, wenn keine Teams möglich sind (Teilnehmerzahl nicht 2 oder 4).
 */
function teamsByDevice(slots) {
    const count = slots.length;
    if (!teamsPossible(count))
        return null;
    const size = count / 2;
    const result = {};
    const fill = { blau: 0, koralle: 0 };
    const groups = new Map();
    for (const slot of slots) {
        if (slot.isBot)
            continue;
        const key = slot.deviceId ?? `ohne-${slot.id}`;
        groups.set(key, [...(groups.get(key) ?? []), slot]);
    }
    // Größte Gerätegruppe zuerst, damit Paare an einem Gerät zusammenbleiben.
    const ordered = [...groups.values()].sort((a, b) => b.length - a.length);
    for (const group of ordered) {
        let team = fill.blau <= fill.koralle ? 'blau' : 'koralle';
        if (fill[team] + group.length > size)
            team = team === 'blau' ? 'koralle' : 'blau';
        for (const slot of group) {
            const target = fill[team] < size ? team : team === 'blau' ? 'koralle' : 'blau';
            result[slot.id] = target;
            fill[target]++;
        }
    }
    for (const slot of slots) {
        if (!slot.isBot)
            continue;
        const target = fill.blau <= fill.koralle ? 'blau' : 'koralle';
        result[slot.id] = target;
        fill[target]++;
    }
    return result;
}
/** Ausgeglichene Teams unter Beibehaltung gültiger vorhandener Zuordnungen. */
function balancedTeams(slots) {
    const count = slots.length;
    if (!teamsPossible(count))
        return null;
    const size = count / 2;
    const fill = { blau: 0, koralle: 0 };
    const result = {};
    const isTeam = (t) => t === 'blau' || t === 'koralle';
    for (const slot of slots) {
        if (isTeam(slot.team) && fill[slot.team] < size) {
            result[slot.id] = slot.team;
            fill[slot.team]++;
        }
    }
    for (const slot of slots) {
        if (slot.id in result)
            continue;
        const target = fill.blau <= fill.koralle ? 'blau' : 'koralle';
        result[slot.id] = target;
        fill[target]++;
    }
    return result;
}
function filledSlots(setup) {
    return setup.kinds.map((kind, index) => (kind === 'empty' ? -1 : index)).filter(index => index >= 0);
}
/** Teams für belegte Plätze: vorhandene gültige Wahl behalten, sonst Standardaufteilung. */
function normalizeLocalTeams(setup) {
    const filled = filledSlots(setup);
    const teams = setup.kinds.map(() => null);
    if (setup.choice !== 'team' || !teamsPossible(filled.length))
        return teams;
    const balanced = balancedTeams(filled.map(index => ({ id: String(index), isBot: setup.kinds[index] === 'bot', deviceId: null, team: setup.teams[index] ?? null })));
    if (!balanced)
        return teams;
    // Ohne Vorgabe: Standardreihenfolge (Platz 1/2 Blau, 3/4 Koralle).
    const hasChoice = filled.some(index => setup.teams[index] === 'blau' || setup.teams[index] === 'koralle');
    const defaults = defaultTeams(filled.length);
    filled.forEach((index, i) => {
        // Bewusste Teamwahl bleibt erhalten (auch vorübergehend ungleich – die Prüfung erklärt das), nur Lücken werden aufgefüllt.
        teams[index] = hasChoice ? (setup.teams[index] ?? balanced[String(index)]) : defaults[i];
    });
    return teams;
}
function localSetupToMatchSetup(setup) {
    const filled = filledSlots(setup);
    const teams = normalizeLocalTeams(setup);
    return {
        mode: effectiveMode(filled.length, setup.choice),
        participants: filled.map(index => ({ bot: setup.kinds[index] === 'bot', team: setup.choice === 'team' ? (teams[index] ?? null) : null })),
    };
}
function validateLocalSetup(setup) {
    return validateSetup(localSetupToMatchSetup(setup), 'local');
}
/**
 * Teilnehmerliste für eine lokale Partie. Menschen stehen vorne (Spieler 1, Spieler 2 = Splitscreen),
 * danach Bots in Platzreihenfolge. IDs: spieler-1/-2, bot-1…
 */
function participantsFromLocalSetup(setup, names = {}) {
    const matchSetup = localSetupToMatchSetup(setup);
    const filled = filledSlots(setup);
    const teams = normalizeLocalTeams(setup);
    const team = (index) => (matchSetup.mode === 'team' ? (teams[index] ?? null) : null);
    const humans = filled.filter(index => setup.kinds[index] === 'human');
    const bots = filled.filter(index => setup.kinds[index] === 'bot');
    const humanNames = [names.player?.trim() || 'Hoppel', names.second?.trim() || 'Gast'];
    return [
        ...humans.map((index, i) => ({ id: `spieler-${i + 1}`, name: humanNames[i] ?? `Spieler ${i + 1}`, bot: false, team: team(index) })),
        ...bots.map((index, i) => ({ id: `bot-${i + 1}`, name: `Bot ${i + 1}`, bot: true, team: team(index) })),
    ];
}
/** Anzahl Menschen an diesem Gerät in einer lokalen Zusammenstellung. */
function localHumanCount(setup) {
    return setup.kinds.filter(kind => kind === 'human').length;
}
/**
 * Übersetzt die alte Schnittstelle (localPlayers/botCount/mode, z. B. aus MountOptions oder
 * TestHook.startLocalMatch) in vier Plätze. Bisheriges Verhalten bleibt erhalten:
 * Duell = genau 2 Teilnehmer, Teams = 4 (bzw. 2) Teilnehmer, sonst Bots wie angegeben.
 * `botCount: 0` mit einem Menschen ergibt ausdrücklich ein Training.
 */
function localSetupFromLegacy(options) {
    const humans = options.localPlayers === 2 ? 2 : 1;
    const requested = options.botCount;
    const mode = options.mode ?? (requested === undefined || humans + requested === 2 ? 'duel' : 'ffa');
    let bots = Math.max(0, Math.min(exports.MAX_PARTICIPANTS - humans, Math.trunc(requested ?? (mode === 'team' ? exports.MAX_PARTICIPANTS - humans : humans === 2 ? (mode === 'duel' ? 0 : 2) : 1))));
    if (mode === 'duel')
        bots = 2 - humans;
    if (mode === 'team' && !teamsPossible(humans + bots))
        bots = exports.MAX_PARTICIPANTS - humans;
    const kinds = Array.from({ length: exports.MAX_PARTICIPANTS }, (_, i) => (i < humans ? 'human' : i < humans + bots ? 'bot' : 'empty'));
    const setup = { kinds, choice: modeChoiceOf(mode), teams: kinds.map(() => null) };
    setup.teams = normalizeLocalTeams(setup);
    return setup;
}
/** Kurzbeschreibung für Menü/Statuszeile, z. B. „2 Menschen + 1 Bot · Jeder gegen jeden“. */
function describeLocalSetup(setup) {
    const filled = filledSlots(setup);
    const humans = localHumanCount(setup);
    const bots = filled.length - humans;
    const who = [humans ? `${humans} ${humans === 1 ? 'Mensch' : 'Menschen'}` : '', bots ? `${bots} ${bots === 1 ? 'Bot' : 'Bots'}` : '']
        .filter(Boolean)
        .join(' + ');
    if (filled.length === 1)
        return `${who} · Training (freie Fahrt)`;
    const mode = effectiveMode(filled.length, setup.choice);
    return `${who} · ${mode === 'team' ? (filled.length === 2 ? 'Teams 1 gegen 1' : 'Teams 2 gegen 2') : mode === 'duel' ? 'Duell' : 'Jeder gegen jeden'}`;
}
