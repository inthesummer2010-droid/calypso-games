"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VALID_ARENA_IDS = exports.VALID_MODES = exports.DEFAULT_TEAMS = exports.DEFAULT_ARENA_ID = exports.MAX_ROOM_SLOTS = exports.ROOM_CODE_LENGTH = exports.ROOM_CODE_ALPHABET = exports.MAX_ID_LENGTH = exports.MAX_NAME_LENGTH = exports.MAX_SERVER_MESSAGE_BYTES = exports.MAX_MESSAGE_BYTES = exports.PROTOCOL_VERSION = void 0;
exports.normalizeRoomCode = normalizeRoomCode;
exports.isValidRoomCode = isValidRoomCode;
exports.generateRoomCode = generateRoomCode;
exports.sanitizePlayerName = sanitizePlayerName;
exports.isValidClientMessage = isValidClientMessage;
exports.isValidServerMessage = isValidServerMessage;
exports.parseClientMessage = parseClientMessage;
exports.parseServerMessage = parseServerMessage;
exports.createMatchSnapshot = createMatchSnapshot;
const config_ts_1 = require("../shared/config.js");
const cosmetics_ts_1 = require("../progress/cosmetics.js");
const catalog_ts_1 = require("../shared/arenas/catalog.js");
const weapons_ts_1 = require("../shared/weapons.js");
const gadgets_ts_1 = require("../shared/gadgets.js");
exports.PROTOCOL_VERSION = 1;
exports.MAX_MESSAGE_BYTES = 4096;
/** Server->Client-Nachrichten (Snapshots mit Ereignissen) dürfen größer sein als Client-Eingaben. */
exports.MAX_SERVER_MESSAGE_BYTES = 512 * 1024;
exports.MAX_NAME_LENGTH = 24;
exports.MAX_ID_LENGTH = 48;
exports.ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
exports.ROOM_CODE_LENGTH = 5;
exports.MAX_ROOM_SLOTS = 4;
exports.DEFAULT_ARENA_ID = 'schrottplatz';
exports.DEFAULT_TEAMS = ['blau', 'koralle'];
exports.VALID_MODES = ['duel', 'ffa', 'team'];
/** Online nur die drei fertigen Arenen; die interne Fahrtest-Arena bleibt lokal. */
exports.VALID_ARENA_IDS = catalog_ts_1.COMBAT_ARENAS.filter(a => a.id !== 'fahrtest').map(a => a.id);
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
function normalizeRoomCode(code) {
    return code.trim().toUpperCase();
}
function isValidRoomCode(code) {
    if (typeof code !== 'string' || code.length !== exports.ROOM_CODE_LENGTH)
        return false;
    for (let i = 0; i < code.length; i++) {
        if (!exports.ROOM_CODE_ALPHABET.includes(code[i]))
            return false;
    }
    return true;
}
function generateRoomCode(random = Math.random) {
    let code = '';
    for (let i = 0; i < exports.ROOM_CODE_LENGTH; i++) {
        const index = Math.floor(random() * exports.ROOM_CODE_ALPHABET.length) % exports.ROOM_CODE_ALPHABET.length;
        code += exports.ROOM_CODE_ALPHABET[Math.max(0, index)];
    }
    return code;
}
function sanitizePlayerName(value) {
    if (typeof value !== 'string')
        return null;
    if (value.length > exports.MAX_NAME_LENGTH)
        return null;
    for (let i = 0; i < value.length; i++) {
        const code = value.charCodeAt(i);
        if (code < 32 || code === 127)
            return null;
    }
    const trimmed = value.trim();
    if (trimmed.length < 1 || trimmed.length > exports.MAX_NAME_LENGTH)
        return null;
    return trimmed;
}
function isPlainObject(value) {
    if (typeof value !== 'object' || value === null || Array.isArray(value))
        return false;
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
}
function hasOnlyKeys(obj, allowed) {
    return Object.keys(obj).every(key => allowed.includes(key));
}
function isValidId(value, maxLength = exports.MAX_ID_LENGTH) {
    if (typeof value !== 'string' || value.length < 1 || value.length > maxLength)
        return false;
    for (let i = 0; i < value.length; i++) {
        const code = value.charCodeAt(i);
        if (code < 32 || code === 127)
            return false;
    }
    return value.trim().length > 0;
}
function isValidMode(value) {
    return value === 'duel' || value === 'ffa' || value === 'team';
}
function isValidNamesTuple(names, localHumans) {
    if (!Array.isArray(names) || names.length !== localHumans)
        return false;
    return names.every(name => sanitizePlayerName(name) !== null);
}
function isValidKartLook(value) {
    if (!isPlainObject(value) || Object.keys(value).length !== 3)
        return false;
    return ['driver', 'body', 'paint'].every(kind => typeof value[kind] === 'string' && (0, cosmetics_ts_1.getCosmeticById)(value[kind])?.kind === kind);
}
function isValidLooksTuple(value, localHumans) {
    return Array.isArray(value) && value.length === localHumans && Array.from(value).every(isValidKartLook);
}
function hasValidParticipantLooks(value, botKey) {
    return Array.isArray(value) && value.every(participant => isPlainObject(participant) &&
        (!('look' in participant) || (participant[botKey] === false && isValidKartLook(participant.look))));
}
function hasValidLobbyLooks(value) {
    return isPlainObject(value) && hasValidParticipantLooks(value.slots, 'isBot');
}
function hasValidMatchLooks(value) {
    return isPlainObject(value) && hasValidParticipantLooks(value.participants, 'bot');
}
const PROJECTILE_KINDS = ['rocket', 'bullet', 'heavy', 'cannon', 'frost', 'megabomb'];
const MAX_AMMO = Math.max(...Object.values(weapons_ts_1.WEAPONS).map(w => w.ammo));
/** Waffenzustand im Snapshot: bekannte Gegenstände, plausible Munition, bekannte Geschossarten. */
function hasValidCombatSnapshot(value) {
    if (!isPlainObject(value))
        return false;
    if (value.cars !== undefined) {
        if (!Array.isArray(value.cars))
            return false;
        for (const car of value.cars) {
            if (!isPlainObject(car))
                return false;
            if (car.item !== undefined && car.item !== null && !(0, weapons_ts_1.isWeaponKind)(car.item))
                return false;
            if (car.ammo !== undefined && (typeof car.ammo !== 'number' || !Number.isInteger(car.ammo) || car.ammo < 0 || car.ammo > MAX_AMMO))
                return false;
        }
    }
    if (value.arenaTime !== undefined && (typeof value.arenaTime !== 'number' || !Number.isFinite(value.arenaTime) || value.arenaTime < 0))
        return false;
    if (value.events !== undefined) {
        if (!Array.isArray(value.events))
            return false;
        for (const e of value.events) {
            if (!isPlainObject(e))
                return false;
            if (e.portalKind !== undefined && (typeof e.portalKind !== 'string' || !gadgets_ts_1.PORTAL_KINDS.includes(e.portalKind)))
                return false;
        }
    }
    if (value.projectiles !== undefined) {
        if (!Array.isArray(value.projectiles))
            return false;
        for (const p of value.projectiles) {
            if (!isPlainObject(p) || typeof p.kind !== 'string' || !PROJECTILE_KINDS.includes(p.kind))
                return false;
            if (p.bounces !== undefined && (typeof p.bounces !== 'number' || !Number.isInteger(p.bounces) || p.bounces < 0 || p.bounces > 16))
                return false;
        }
    }
    return true;
}
function isValidCarInputShape(value) {
    if (!isPlainObject(value))
        return false;
    if (!hasOnlyKeys(value, ['throttle', 'steer', 'drift', 'item', 'reset']))
        return false;
    if (value.throttle !== undefined && (typeof value.throttle !== 'number' || !Number.isFinite(value.throttle)))
        return false;
    if (value.steer !== undefined && (typeof value.steer !== 'number' || !Number.isFinite(value.steer)))
        return false;
    if (value.drift !== undefined && typeof value.drift !== 'boolean')
        return false;
    if (value.item !== undefined && typeof value.item !== 'boolean')
        return false;
    if (value.reset !== undefined && typeof value.reset !== 'boolean')
        return false;
    return true;
}
function isValidClientMessage(value) {
    if (!isPlainObject(value))
        return false;
    if (value.version !== exports.PROTOCOL_VERSION)
        return false;
    if (typeof value.type !== 'string')
        return false;
    switch (value.type) {
        case 'createRoom': {
            if (!hasOnlyKeys(value, ['version', 'type', 'localHumans', 'names', 'looks', 'mode', 'arenaId']))
                return false;
            if (value.localHumans !== 1 && value.localHumans !== 2)
                return false;
            if (!isValidNamesTuple(value.names, value.localHumans))
                return false;
            if ('looks' in value && !isValidLooksTuple(value.looks, value.localHumans))
                return false;
            if (value.mode !== undefined && !isValidMode(value.mode))
                return false;
            if (value.arenaId !== undefined && !isValidId(value.arenaId))
                return false;
            return true;
        }
        case 'joinRoom': {
            if (!hasOnlyKeys(value, ['version', 'type', 'code', 'localHumans', 'names', 'looks']))
                return false;
            if (typeof value.code !== 'string' || value.code.trim().length < 1 || value.code.length > 16)
                return false;
            if (value.localHumans !== 1 && value.localHumans !== 2)
                return false;
            if (!isValidNamesTuple(value.names, value.localHumans))
                return false;
            if ('looks' in value && !isValidLooksTuple(value.looks, value.localHumans))
                return false;
            return true;
        }
        case 'setReady': {
            if (!hasOnlyKeys(value, ['version', 'type', 'ready', 'participantId']))
                return false;
            if (typeof value.ready !== 'boolean')
                return false;
            if (value.participantId !== undefined && !isValidId(value.participantId))
                return false;
            return true;
        }
        case 'hostSettings': {
            if (!hasOnlyKeys(value, ['version', 'type', 'mode', 'arenaId', 'addBot', 'removeBot', 'removeBotId', 'botCount', 'teams', 'autoTeams']))
                return false;
            if (value.autoTeams !== undefined && typeof value.autoTeams !== 'boolean')
                return false;
            if (value.mode !== undefined && !isValidMode(value.mode))
                return false;
            if (value.arenaId !== undefined && !isValidId(value.arenaId))
                return false;
            if (value.addBot !== undefined) {
                if (typeof value.addBot === 'boolean') {
                    // valid
                }
                else if (isPlainObject(value.addBot)) {
                    if (!hasOnlyKeys(value.addBot, ['name', 'team']))
                        return false;
                    if (value.addBot.name !== undefined && sanitizePlayerName(value.addBot.name) === null)
                        return false;
                    if (value.addBot.team !== undefined && value.addBot.team !== null && !isValidId(value.addBot.team, exports.MAX_NAME_LENGTH))
                        return false;
                }
                else {
                    return false;
                }
            }
            if (value.removeBot !== undefined && typeof value.removeBot !== 'boolean' && !isValidId(value.removeBot))
                return false;
            if (value.removeBotId !== undefined && !isValidId(value.removeBotId))
                return false;
            if (value.botCount !== undefined && value.botCount !== 0 && value.botCount !== 1 && value.botCount !== 2 && value.botCount !== 3)
                return false;
            if (value.teams !== undefined) {
                if (!isPlainObject(value.teams))
                    return false;
                const entries = Object.entries(value.teams);
                if (entries.length > exports.MAX_ROOM_SLOTS)
                    return false;
                for (const [id, team] of entries) {
                    if (!isValidId(id))
                        return false;
                    if (team !== null && !isValidId(team, exports.MAX_NAME_LENGTH))
                        return false;
                }
            }
            return true;
        }
        case 'startMatch': {
            return hasOnlyKeys(value, ['version', 'type']);
        }
        case 'input': {
            if (!hasOnlyKeys(value, ['version', 'type', 'participantId', 'seq', 'input']))
                return false;
            if (!isValidId(value.participantId))
                return false;
            if (value.seq !== undefined && (typeof value.seq !== 'number' || !Number.isInteger(value.seq) || value.seq < 0))
                return false;
            if (!isValidCarInputShape(value.input))
                return false;
            return true;
        }
        case 'rematchVote': {
            if (!hasOnlyKeys(value, ['version', 'type', 'action', 'participantId']))
                return false;
            if (value.action !== 'rematch' && value.action !== 'backToLobby')
                return false;
            if (value.participantId !== undefined && !isValidId(value.participantId))
                return false;
            return true;
        }
        case 'leaveRoom': {
            return hasOnlyKeys(value, ['version', 'type']);
        }
        case 'ping': {
            if (!hasOnlyKeys(value, ['version', 'type', 'clientTime']))
                return false;
            return typeof value.clientTime === 'number' && Number.isFinite(value.clientTime);
        }
        default:
            return false;
    }
}
function isValidServerMessage(value) {
    if (!isPlainObject(value))
        return false;
    if (value.version !== exports.PROTOCOL_VERSION)
        return false;
    if (typeof value.type !== 'string')
        return false;
    switch (value.type) {
        case 'joinedRoom':
            return (hasOnlyKeys(value, ['version', 'type', 'code', 'deviceId', 'participantIds', 'isHost', 'lobby']) &&
                isValidRoomCode(value.code) &&
                isValidId(value.deviceId) &&
                Array.isArray(value.participantIds) &&
                value.participantIds.every(id => isValidId(id)) &&
                typeof value.isHost === 'boolean' &&
                hasValidLobbyLooks(value.lobby));
        case 'lobby':
            return hasOnlyKeys(value, ['version', 'type', 'lobby']) && hasValidLobbyLooks(value.lobby);
        case 'matchStarted':
            return (hasOnlyKeys(value, ['version', 'type', 'matchId', 'seed', 'mode', 'arenaId', 'participants', 'snapshot']) &&
                isValidId(value.matchId, 96) &&
                typeof value.seed === 'number' &&
                isValidMode(value.mode) &&
                isValidId(value.arenaId) &&
                hasValidParticipantLooks(value.participants, 'bot') &&
                hasValidMatchLooks(value.snapshot) &&
                hasValidCombatSnapshot(value.snapshot));
        case 'snapshot':
            return hasOnlyKeys(value, ['version', 'type', 'snapshot']) && hasValidMatchLooks(value.snapshot) && hasValidCombatSnapshot(value.snapshot);
        case 'matchEnded':
            return (hasOnlyKeys(value, ['version', 'type', 'reason', 'result']) &&
                (value.reason === 'completed' || value.reason === 'aborted') &&
                hasValidMatchLooks(value.result));
        case 'rematchState':
            return (hasOnlyKeys(value, ['version', 'type', 'votes', 'required']) &&
                Array.isArray(value.votes) &&
                Array.isArray(value.required));
        case 'error':
            return (hasOnlyKeys(value, ['version', 'type', 'code', 'message']) &&
                typeof value.code === 'string' &&
                typeof value.message === 'string' &&
                value.message.length <= 256);
        case 'pong':
            return (hasOnlyKeys(value, ['version', 'type', 'clientTime', 'serverTime']) &&
                typeof value.clientTime === 'number' &&
                typeof value.serverTime === 'number');
        default:
            return false;
    }
}
function decodeRawMessage(raw, limit = exports.MAX_MESSAGE_BYTES) {
    if (typeof raw === 'string') {
        if (raw.length > limit || encoder.encode(raw).byteLength > limit) {
            return { ok: false, error: `Nachricht überschreitet das Limit von ${Math.round(limit / 1024)} KB.` };
        }
        return { ok: true, text: raw };
    }
    const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
    if (bytes.byteLength > limit) {
        return { ok: false, error: `Nachricht überschreitet das Limit von ${Math.round(limit / 1024)} KB.` };
    }
    try {
        return { ok: true, text: decoder.decode(bytes) };
    }
    catch {
        return { ok: false, error: 'Ungültige UTF-8-Kodierung.' };
    }
}
function parseClientMessage(raw) {
    const decoded = decodeRawMessage(raw);
    if (!decoded.ok)
        return decoded;
    let parsed;
    try {
        parsed = JSON.parse(decoded.text);
    }
    catch {
        return { ok: false, error: 'Ungültiges JSON-Format.' };
    }
    if (!isValidClientMessage(parsed)) {
        return { ok: false, error: 'Ungültiges Nachrichtenformat oder falsche Protokollversion.' };
    }
    return { ok: true, message: parsed };
}
function parseServerMessage(raw) {
    const decoded = decodeRawMessage(raw, exports.MAX_SERVER_MESSAGE_BYTES);
    if (!decoded.ok)
        return decoded;
    let parsed;
    try {
        parsed = JSON.parse(decoded.text);
    }
    catch {
        return { ok: false, error: 'Ungültiges JSON-Format.' };
    }
    if (!isValidServerMessage(parsed)) {
        return { ok: false, error: 'Ungültige Servernachricht.' };
    }
    return { ok: true, message: parsed };
}
function roundNumber(n) {
    return Math.round(n * 1000) / 1000;
}
function cloneVec3(v) {
    return { x: roundNumber(v.x), y: roundNumber(v.y), z: roundNumber(v.z) };
}
function createMatchSnapshot(match, events, serverTime = Date.now()) {
    return {
        matchId: match.id,
        arenaId: match.world.arenaId,
        mode: match.mode,
        tick: match.world.tick,
        serverTime,
        phase: match.phase,
        remaining: roundNumber(match.remaining),
        countdown: roundNumber(match.countdown),
        arenaTime: roundNumber(match.arenaTime ?? 0),
        scores: { ...match.scores },
        winner: match.winner,
        participants: match.participants.map(p => ({ ...p })),
        cars: match.world.cars.map(car => ({
            id: car.id,
            position: cloneVec3(car.position),
            velocity: cloneVec3(car.velocity),
            heading: roundNumber(car.heading),
            roll: roundNumber(car.roll),
            pitch: roundNumber(car.pitch),
            steering: roundNumber(car.steering),
            wheelAngle: roundNumber(car.wheelAngle),
            grounded: car.grounded,
            drifting: car.drifting,
            health: roundNumber(car.health),
            item: car.item,
            ammo: car.item ? Math.max(0, Math.round(car.ammo ?? 0)) : 0,
            shieldRemaining: roundNumber(car.shieldRemaining),
            spawnProtection: roundNumber(car.spawnProtection),
            frostRemaining: roundNumber(car.frostRemaining),
            frostImmuneRemaining: roundNumber(car.frostImmuneRemaining),
            gloveRemaining: roundNumber(car.gloveRemaining),
            respawnRemaining: roundNumber(car.respawnRemaining),
            resetRemaining: roundNumber(car.resetRemaining),
        })),
        projectiles: match.projectiles.map(p => ({
            id: p.id,
            kind: p.kind,
            ownerId: p.ownerId,
            position: cloneVec3(p.position),
            velocity: cloneVec3(p.velocity),
            heading: roundNumber(p.heading),
            age: roundNumber(p.age),
            remaining: roundNumber(p.remaining),
            ...(p.bounces !== undefined ? { bounces: p.bounces } : {}),
        })),
        mines: match.mines.map(m => ({
            id: m.id,
            ownerId: m.ownerId,
            position: cloneVec3(m.position),
            age: roundNumber(m.age),
            armed: m.armed,
        })),
        crates: match.crates.map(c => ({
            id: c.id,
            position: cloneVec3(c.position),
            remaining: roundNumber(c.remaining),
        })),
        events: events.slice(-config_ts_1.CONFIG.combat.maxEvents).map(e => ({
            ...e,
            position: cloneVec3(e.position),
        })),
    };
}
