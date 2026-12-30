"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startServer = startServer;
const ws_1 = require("ws");
const fixedStep_ts_1 = require("../src/shared/fixedStep.js");
const config_ts_1 = require("../src/shared/config.js");
const catalog_ts_1 = require("../src/shared/arenas/catalog.js");
const match_ts_1 = require("../src/shared/match.js");
const physics_ts_1 = require("../src/shared/physics.js");
const types_ts_1 = require("../src/shared/types.js");
const bot_ts_1 = require("../src/bots/bot.js");
const lobbyRules_ts_1 = require("../src/shared/lobbyRules.js");
const protocol_ts_1 = require("../src/net/protocol.js");
const ERROR_TEXT = {
    ROOM_NOT_FOUND: 'Raumcode wurde nicht gefunden.',
    ROOM_FULL: 'Der Raum ist bereits voll.',
    MATCH_RUNNING: 'Die Partie läuft bereits.',
    NOT_HOST: 'Nur der Raumersteller darf diese Aktion ausführen.',
    INVALID: 'Ungültige Anfrage oder Einstellung.',
    HOST_LEFT: 'Der Raumersteller hat den Raum verlassen.',
    RATE_LIMIT: 'Zu viele Nachrichten pro Sekunde.',
};
function parseAllowedOrigins(raw) {
    if (!raw)
        return null;
    const list = Array.isArray(raw) ? raw : raw.split(',');
    const cleaned = list.map(item => item.trim()).filter(Boolean);
    if (cleaned.length === 0 || cleaned.includes('*'))
        return null;
    return new Set(cleaned);
}
function getArenaById(arenaId) {
    return catalog_ts_1.COMBAT_ARENAS.find(a => a.id === arenaId && a.id !== 'fahrtest');
}
function pickBalancedTeam(slots) {
    const [teamA, teamB] = protocol_ts_1.DEFAULT_TEAMS;
    let countA = 0;
    let countB = 0;
    for (const slot of slots) {
        if (slot.team === teamA)
            countA++;
        else if (slot.team === teamB)
            countB++;
    }
    return countA <= countB ? teamA : teamB;
}
/**
 * Teams nachführen: ohne Teams werden alle Zuordnungen gelöscht. Mit Teams werden Menschen
 * standardmäßig nach Gerät gruppiert (zwei an einem Computer fahren zusammen); hat der Host
 * selbst eingeteilt, bleiben gültige Zuordnungen erhalten und nur Lücken werden ausgeglichen.
 * Bei 1 oder 3 Teilnehmern bekommt jeder vorläufig ein Team (Start wird dann abgelehnt).
 */
function applyModeTeams(room) {
    if (room.mode !== 'team') {
        for (const slot of room.slots) {
            slot.team = null;
        }
        return;
    }
    const assigned = room.autoTeams ? (0, lobbyRules_ts_1.teamsByDevice)(room.slots) : (0, lobbyRules_ts_1.balancedTeams)(room.slots);
    if (assigned) {
        for (const slot of room.slots)
            slot.team = assigned[slot.id] ?? slot.team;
        return;
    }
    for (const slot of room.slots) {
        if (!slot.team) {
            slot.team = pickBalancedTeam(room.slots);
        }
    }
}
/** Gemeinsame Regeln (lobbyRules.ts) – dieselbe Prüfung wie in Menü und Lobby. */
function isMatchConfigurationValid(room) {
    return (0, lobbyRules_ts_1.validateSetup)({
        mode: room.mode,
        participants: room.slots.map(slot => ({ bot: slot.isBot, team: slot.team, deviceId: slot.deviceId })),
    }, 'online');
}
function buildLobbyState(room) {
    const slots = room.slots.map(s => ({ ...s }));
    return {
        code: room.code,
        hostDeviceId: room.hostDeviceId,
        mode: room.mode,
        arenaId: room.arenaId,
        slots,
        max: protocol_ts_1.MAX_ROOM_SLOTS,
        freeSlots: Math.max(0, protocol_ts_1.MAX_ROOM_SLOTS - slots.length),
        running: room.running,
        rematchVotes: [...room.rematchVotes],
        autoTeams: room.autoTeams,
    };
}
function participantsForDisplay(room, participants) {
    return participants.map(participant => {
        const look = participant.bot ? undefined : room.slots.find(slot => slot.id === participant.id)?.look;
        return { ...participant, ...(look ? { look: { ...look } } : {}) };
    });
}
async function startServer(options = {}) {
    const port = options.port ?? Number(process.env.PORT ?? config_ts_1.CONFIG.network.port);
    const host = options.host ?? process.env.HOST ?? '0.0.0.0';
    const allowedOrigins = parseAllowedOrigins(options.allowedOrigins ?? process.env.ALLOWED_ORIGINS);
    const externalWss = options.wss;
    const simulationHz = options.simulationHz ?? config_ts_1.CONFIG.simulation.hz;
    const snapshotHz = options.snapshotHz ?? config_ts_1.CONFIG.network.snapshotHz;
    const ticksPerSnapshot = Math.max(1, Math.round(config_ts_1.CONFIG.simulation.hz / snapshotHz));
    const rateLimitPerSecond = options.rateLimitPerSecond ?? config_ts_1.CONFIG.network.maxMessagesPerSecond;
    const heartbeatIntervalMs = options.heartbeatIntervalMs ?? config_ts_1.CONFIG.network.heartbeatIntervalMs;
    const lobbyIdleMs = options.lobbyIdleMs ?? config_ts_1.CONFIG.network.lobbyIdleMs;
    const maxRooms = options.maxRooms ?? config_ts_1.CONFIG.network.maxRooms;
    const maxConnections = options.maxConnections ?? config_ts_1.CONFIG.network.maxConnections;
    for (const value of [simulationHz, snapshotHz, heartbeatIntervalMs, lobbyIdleMs, maxRooms, maxConnections, rateLimitPerSecond]) {
        if (!Number.isFinite(value) || value <= 0)
            throw new Error('Serverlimits müssen positiv und endlich sein.');
    }
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
        throw new Error('PORT muss zwischen 0 und 65535 liegen.');
    }
    const rooms = new Map();
    const connections = new Set();
    let deviceSeq = 0;
    let globalMatchSeq = 0;
    let closed = false;
    const wss = externalWss ?? new ws_1.WebSocketServer({
        port,
        host,
        maxPayload: config_ts_1.CONFIG.network.maxPayload,
        verifyClient: allowedOrigins
            ? (info) => {
                const origin = info.origin || info.req.headers.origin;
                if (!origin)
                    return true;
                return allowedOrigins.has(origin);
            }
            : undefined,
    });
    function send(conn, message) {
        if (conn.ws.readyState === ws_1.WebSocket.OPEN) {
            conn.ws.send(JSON.stringify(message));
        }
    }
    function sendError(conn, code, customMessage) {
        send(conn, {
            version: protocol_ts_1.PROTOCOL_VERSION,
            type: 'error',
            code,
            message: customMessage ?? ERROR_TEXT[code],
        });
    }
    function broadcastRoom(room, message, excludeDeviceId) {
        const payload = JSON.stringify(message);
        for (const [deviceId, conn] of room.connections) {
            if (deviceId === excludeDeviceId)
                continue;
            if (conn.ws.readyState === ws_1.WebSocket.OPEN) {
                conn.ws.send(payload);
            }
        }
    }
    function broadcastLobby(room) {
        broadcastRoom(room, {
            version: protocol_ts_1.PROTOCOL_VERSION,
            type: 'lobby',
            lobby: buildLobbyState(room),
        });
    }
    function generateUniqueRoomCode() {
        for (let attempt = 0; attempt < config_ts_1.CONFIG.network.roomCodeAttempts; attempt++) {
            const candidate = (options.roomCodeGenerator ?? protocol_ts_1.generateRoomCode)();
            if ((0, protocol_ts_1.isValidRoomCode)(candidate) && !rooms.has(candidate))
                return candidate;
        }
        return undefined;
    }
    function addBotSlot(room, customName, customTeam) {
        if (room.slots.length >= protocol_ts_1.MAX_ROOM_SLOTS)
            return null;
        const botIndex = ++room.nextBotNumber;
        const id = `bot-${botIndex}`;
        const name = (customName ? (0, protocol_ts_1.sanitizePlayerName)(customName) : null) ?? `Bot ${botIndex}`;
        const team = room.mode === 'team' ? (customTeam ?? pickBalancedTeam(room.slots)) : null;
        if (customTeam)
            room.autoTeams = false;
        const slot = {
            id,
            name,
            isBot: true,
            team,
            ready: true,
            deviceId: null,
        };
        room.slots.push(slot);
        return slot;
    }
    function startRoomMatch(room) {
        const valid = isMatchConfigurationValid(room);
        if (!valid.ok)
            return false;
        const arena = getArenaById(room.arenaId) ?? getArenaById(protocol_ts_1.DEFAULT_ARENA_ID);
        room.arena = arena;
        const participants = room.slots.map(slot => ({
            id: slot.id,
            name: slot.name,
            team: room.mode === 'team' ? slot.team : null,
            bot: slot.isBot,
        }));
        let seed = ((Date.now() & 0x7fffffff) ^ (++globalMatchSeq * 2654435761)) >>> 0;
        if (seed === 0 || seed === room.lastSeed) {
            seed = ((room.lastSeed + 104729) >>> 0) || 1;
        }
        room.lastSeed = seed;
        const matchId = `${room.code}-${++room.matchSequence}-${seed}`;
        const match = (0, match_ts_1.createMatch)(arena, participants, room.mode, seed, matchId);
        if (options.matchDuration !== undefined && options.matchDuration > 0) {
            match.remaining = options.matchDuration;
        }
        if (options.countdownDuration !== undefined && options.countdownDuration >= 0) {
            match.countdown = options.countdownDuration;
            if (options.countdownDuration === 0) {
                (0, match_ts_1.beginMatch)(match);
            }
        }
        options.onMatchCreated?.(match);
        room.match = match;
        room.running = true;
        room.postMatch = false;
        room.inputs.clear();
        room.rematchVotes.clear();
        room.lastSentEventId = 0;
        room.simTickCounter = 0;
        room.stepper.reset();
        room.lastSimTime = performance.now();
        room.bots = new Map(participants.filter(p => p.bot).map(p => [p.id, new bot_ts_1.BotController(p.id)]));
        const initialSnapshot = serverSnapshot(room, match, match.events);
        room.lastSentEventId = match.nextEventId - 1;
        broadcastRoom(room, {
            version: protocol_ts_1.PROTOCOL_VERSION,
            type: 'matchStarted',
            matchId,
            seed,
            mode: room.mode,
            arenaId: arena.id,
            participants: participantsForDisplay(room, participants),
            snapshot: initialSnapshot,
        });
        broadcastLobby(room);
        return true;
    }
    /** Nach einem Austritt: ohne Gegner, ohne Menschen oder mit unausgeglichenen Teams geht es nicht weiter. */
    function isRunningMatchUnplayable(room) {
        const match = room.match;
        if (!match)
            return true;
        if (match.participants.length < 2)
            return true;
        const humansLeft = match.participants.some(p => !p.bot);
        if (!humansLeft)
            return true;
        if (match.mode === 'team')
            return !(0, lobbyRules_ts_1.validateSetup)({ mode: 'team', participants: match.participants }, 'match').ok;
        return false;
    }
    function abortRunningMatch(room) {
        const match = room.match;
        if (!match)
            return;
        room.running = false;
        room.postMatch = true;
        match.phase = 'finished';
        match.winner = null;
        room.rematchVotes.clear();
        for (const slot of room.slots) {
            if (!slot.isBot)
                slot.ready = false;
        }
        const result = { ...(0, match_ts_1.matchResult)(match), participants: participantsForDisplay(room, match.participants), winner: null };
        broadcastRoom(room, {
            version: protocol_ts_1.PROTOCOL_VERSION,
            type: 'matchEnded',
            reason: 'aborted',
            result,
        });
    }
    function removeDeviceFromRoom(conn) {
        const code = conn.roomCode;
        if (!code)
            return;
        conn.roomCode = null;
        conn.roomlessSinceMs = Date.now();
        const room = rooms.get(code);
        if (!room)
            return;
        room.connections.delete(conn.deviceId);
        const removedIds = new Set(room.slots.filter(s => s.deviceId === conn.deviceId).map(s => s.id));
        room.slots = room.slots.filter(s => s.deviceId !== conn.deviceId);
        for (const id of removedIds) {
            room.inputs.delete(id);
            room.rematchVotes.delete(id);
        }
        if (!room.running)
            applyModeTeams(room);
        if (room.match) {
            room.match.projectiles = room.match.projectiles.filter(p => !removedIds.has(p.ownerId));
            room.match.mines = room.match.mines.filter(m => !removedIds.has(m.ownerId));
            for (const car of room.match.world.cars)
                if (car.lastEnemyHit && removedIds.has(car.lastEnemyHit.id))
                    car.lastEnemyHit = null;
        }
        // If the host disconnected, notify remaining clients with HOST_LEFT and close the room.
        if (conn.deviceId === room.hostDeviceId) {
            if (room.running && room.match) {
                room.match.participants = room.match.participants.filter(p => !removedIds.has(p.id));
                room.match.world.cars = room.match.world.cars.filter(c => !removedIds.has(c.id));
                if (room.match.mode !== 'team') {
                    for (const id of removedIds)
                        delete room.match.scores[id];
                }
                abortRunningMatch(room);
            }
            broadcastRoom(room, {
                version: protocol_ts_1.PROTOCOL_VERSION,
                type: 'error',
                code: 'HOST_LEFT',
                message: ERROR_TEXT.HOST_LEFT,
            });
            for (const other of room.connections.values()) {
                other.roomCode = null;
                other.roomlessSinceMs = Date.now();
            }
            room.connections.clear();
            rooms.delete(code);
            return;
        }
        // Non-host disconnected
        if (room.connections.size === 0 || !room.slots.some(s => !s.isBot)) {
            rooms.delete(code);
            return;
        }
        if (room.running && room.match) {
            room.match.participants = room.match.participants.filter(p => !removedIds.has(p.id));
            room.match.world.cars = room.match.world.cars.filter(c => !removedIds.has(c.id));
            if (room.match.mode !== 'team') {
                for (const id of removedIds)
                    delete room.match.scores[id];
            }
            if (isRunningMatchUnplayable(room)) {
                abortRunningMatch(room);
            }
        }
        else if (room.postMatch) {
            const remainingHumanIds = room.slots.filter(s => !s.isBot).map(s => s.id);
            broadcastRoom(room, {
                version: protocol_ts_1.PROTOCOL_VERSION,
                type: 'rematchState',
                votes: [...room.rematchVotes],
                required: remainingHumanIds,
            });
            if (remainingHumanIds.length > 0 &&
                remainingHumanIds.every(id => room.rematchVotes.has(id)) &&
                isMatchConfigurationValid(room).ok) {
                startRoomMatch(room);
                return;
            }
        }
        broadcastLobby(room);
    }
    function handleCreateRoom(conn, msg) {
        const arenaId = msg.arenaId ?? protocol_ts_1.DEFAULT_ARENA_ID;
        const arena = getArenaById(arenaId);
        if (!arena) {
            sendError(conn, 'INVALID', 'Unbekannte Arena.');
            return;
        }
        // Standard: Jeder gegen jeden (gilt für 2–4 Teilnehmer); „Duell“ bleibt als ausdrückliche Wahl möglich.
        const mode = msg.mode ?? 'ffa';
        if (rooms.size >= maxRooms) {
            sendError(conn, 'INVALID', 'Der Server hat keine freien Räume.');
            return;
        }
        const code = generateUniqueRoomCode();
        if (!code) {
            sendError(conn, 'INVALID', 'Kein freier Raumcode verfügbar.');
            return;
        }
        const room = {
            code,
            hostDeviceId: conn.deviceId,
            mode,
            autoTeams: true,
            arenaId,
            slots: [],
            connections: new Map([[conn.deviceId, conn]]),
            running: false,
            postMatch: false,
            match: null,
            arena,
            bots: new Map(),
            inputs: new Map(),
            rematchVotes: new Set(),
            lastSentEventId: 0,
            nextPlayerNumber: 0,
            nextBotNumber: 0,
            matchSequence: 0,
            lastSeed: 0,
            simTickCounter: 0,
            stepper: new fixedStep_ts_1.FixedStepper(),
            lastSimTime: performance.now(),
        };
        const participantIds = [];
        for (let i = 0; i < msg.localHumans; i++) {
            const name = (0, protocol_ts_1.sanitizePlayerName)(msg.names[i]);
            if (!name) {
                sendError(conn, 'INVALID', 'Ungültiger Spielername.');
                return;
            }
            const id = `spieler-${++room.nextPlayerNumber}`;
            participantIds.push(id);
            room.slots.push({
                id,
                name,
                isBot: false,
                team: mode === 'team' ? pickBalancedTeam(room.slots) : null,
                ready: false,
                deviceId: conn.deviceId,
                ...(msg.looks ? { look: { ...msg.looks[i] } } : {}),
            });
        }
        applyModeTeams(room);
        if (conn.roomCode)
            removeDeviceFromRoom(conn);
        conn.roomCode = code;
        rooms.set(code, room);
        const lobby = buildLobbyState(room);
        send(conn, {
            version: protocol_ts_1.PROTOCOL_VERSION,
            type: 'joinedRoom',
            code,
            deviceId: conn.deviceId,
            participantIds,
            isHost: true,
            lobby,
        });
        broadcastLobby(room);
    }
    function handleJoinRoom(conn, msg) {
        const code = (0, protocol_ts_1.normalizeRoomCode)(msg.code);
        if (!(0, protocol_ts_1.isValidRoomCode)(code)) {
            sendError(conn, 'ROOM_NOT_FOUND');
            return;
        }
        const room = rooms.get(code);
        if (!room) {
            sendError(conn, 'ROOM_NOT_FOUND');
            return;
        }
        if (room.running) {
            sendError(conn, 'MATCH_RUNNING');
            return;
        }
        const humanCount = room.slots.filter(s => !s.isBot).length;
        if (humanCount + msg.localHumans > protocol_ts_1.MAX_ROOM_SLOTS) {
            sendError(conn, 'ROOM_FULL');
            return;
        }
        const names = msg.names.map(protocol_ts_1.sanitizePlayerName);
        if (names.length !== msg.localHumans || names.some(name => !name)) {
            sendError(conn, 'INVALID', 'Ungültiger Spielername.');
            return;
        }
        if (conn.roomCode === code) {
            sendError(conn, 'INVALID', 'Gerät ist bereits in diesem Raum.');
            return;
        }
        if (conn.roomCode)
            removeDeviceFromRoom(conn);
        // Auto-remove bots from the end if the room would exceed 4 slots
        while (room.slots.length + msg.localHumans > protocol_ts_1.MAX_ROOM_SLOTS) {
            let lastBotIdx = -1;
            for (let i = room.slots.length - 1; i >= 0; i--) {
                if (room.slots[i].isBot) {
                    lastBotIdx = i;
                    break;
                }
            }
            if (lastBotIdx === -1) {
                sendError(conn, 'ROOM_FULL');
                return;
            }
            room.slots.splice(lastBotIdx, 1);
        }
        const participantIds = [];
        for (let i = 0; i < msg.localHumans; i++) {
            const name = names[i];
            const id = `spieler-${++room.nextPlayerNumber}`;
            participantIds.push(id);
            room.slots.push({
                id,
                name,
                isBot: false,
                team: room.mode === 'team' ? pickBalancedTeam(room.slots) : null,
                ready: false,
                deviceId: conn.deviceId,
                ...(msg.looks ? { look: { ...msg.looks[i] } } : {}),
            });
        }
        applyModeTeams(room);
        room.rematchVotes.clear();
        room.postMatch = false;
        for (const slot of room.slots)
            if (!slot.isBot)
                slot.ready = false;
        conn.roomCode = code;
        room.connections.set(conn.deviceId, conn);
        const lobby = buildLobbyState(room);
        send(conn, {
            version: protocol_ts_1.PROTOCOL_VERSION,
            type: 'joinedRoom',
            code,
            deviceId: conn.deviceId,
            participantIds,
            isHost: conn.deviceId === room.hostDeviceId,
            lobby,
        });
        broadcastLobby(room);
    }
    function handleSetReady(conn, msg) {
        const room = conn.roomCode ? rooms.get(conn.roomCode) : undefined;
        if (!room) {
            sendError(conn, 'INVALID', 'Kein aktiver Raum.');
            return;
        }
        if (room.running) {
            sendError(conn, 'MATCH_RUNNING');
            return;
        }
        if (msg.participantId !== undefined) {
            const slot = room.slots.find(s => s.id === msg.participantId && !s.isBot);
            if (!slot || slot.deviceId !== conn.deviceId) {
                sendError(conn, 'INVALID', 'Teilnehmer gehört nicht zu diesem Gerät.');
                return;
            }
            slot.ready = msg.ready;
        }
        else {
            for (const slot of room.slots) {
                if (!slot.isBot && slot.deviceId === conn.deviceId) {
                    slot.ready = msg.ready;
                }
            }
        }
        broadcastLobby(room);
    }
    function handleHostSettings(conn, msg) {
        const room = conn.roomCode ? rooms.get(conn.roomCode) : undefined;
        if (!room) {
            sendError(conn, 'INVALID', 'Kein aktiver Raum.');
            return;
        }
        if (conn.deviceId !== room.hostDeviceId) {
            sendError(conn, 'NOT_HOST');
            return;
        }
        if (room.running) {
            sendError(conn, 'MATCH_RUNNING');
            return;
        }
        const draft = { ...room, slots: room.slots.map(slot => ({ ...slot })) };
        if (msg.arenaId !== undefined) {
            const arena = getArenaById(msg.arenaId);
            if (!arena) {
                sendError(conn, 'INVALID', 'Unbekannte Arena.');
                return;
            }
            draft.arenaId = msg.arenaId;
            draft.arena = arena;
        }
        if (msg.mode !== undefined) {
            if (msg.mode === 'team' && draft.mode !== 'team')
                draft.autoTeams = true;
            draft.mode = msg.mode;
            applyModeTeams(draft);
        }
        if (msg.botCount !== undefined) {
            const humans = draft.slots.filter(s => !s.isBot).length;
            if (humans + msg.botCount > protocol_ts_1.MAX_ROOM_SLOTS) {
                sendError(conn, 'ROOM_FULL');
                return;
            }
            let currentBots = draft.slots.filter(s => s.isBot).length;
            while (currentBots > msg.botCount) {
                const idx = draft.slots.map(s => s.isBot).lastIndexOf(true);
                if (idx === -1)
                    break;
                draft.slots.splice(idx, 1);
                currentBots--;
            }
            while (currentBots < msg.botCount) {
                addBotSlot(draft);
                currentBots++;
            }
        }
        if (msg.addBot !== undefined && msg.addBot !== false) {
            if (draft.slots.length >= protocol_ts_1.MAX_ROOM_SLOTS) {
                sendError(conn, 'ROOM_FULL');
                return;
            }
            if (typeof msg.addBot === 'object') {
                addBotSlot(draft, msg.addBot.name, msg.addBot.team);
            }
            else {
                addBotSlot(draft);
            }
        }
        const removeTarget = msg.removeBotId ?? msg.removeBot;
        if (removeTarget !== undefined && removeTarget !== false) {
            if (typeof removeTarget === 'string') {
                const idx = draft.slots.findIndex(s => s.isBot && s.id === removeTarget);
                if (idx === -1) {
                    sendError(conn, 'INVALID', 'Bot wurde nicht gefunden.');
                    return;
                }
                draft.slots.splice(idx, 1);
            }
            else if (removeTarget === true) {
                let lastBotIdx = -1;
                for (let i = draft.slots.length - 1; i >= 0; i--) {
                    if (draft.slots[i].isBot) {
                        lastBotIdx = i;
                        break;
                    }
                }
                if (lastBotIdx === -1) {
                    sendError(conn, 'INVALID', 'Kein Bot zum Entfernen vorhanden.');
                    return;
                }
                draft.slots.splice(lastBotIdx, 1);
            }
        }
        // Bots hinzugefügt/entfernt: Teams nachführen (nach Gerät bzw. Lücken ausgleichen).
        if (msg.botCount !== undefined || msg.addBot || msg.removeBot || msg.removeBotId !== undefined)
            applyModeTeams(draft);
        if (msg.autoTeams !== undefined) {
            draft.autoTeams = msg.autoTeams;
            if (msg.autoTeams)
                applyModeTeams(draft);
        }
        if (msg.teams !== undefined) {
            for (const [participantId, team] of Object.entries(msg.teams)) {
                const slot = draft.slots.find(s => s.id === participantId);
                if (!slot) {
                    sendError(conn, 'INVALID', 'Unbekannter Teilnehmer bei Teamzuordnung.');
                    return;
                }
                if (team !== null && !protocol_ts_1.DEFAULT_TEAMS.includes(team)) {
                    sendError(conn, 'INVALID', 'Unbekanntes Team. Erlaubt sind Team Blau und Team Koralle.');
                    return;
                }
                slot.team = draft.mode === 'team' ? team : null;
            }
            draft.autoTeams = false;
        }
        const changed = draft.mode !== room.mode || draft.arenaId !== room.arenaId || draft.autoTeams !== room.autoTeams || JSON.stringify(draft.slots) !== JSON.stringify(room.slots);
        Object.assign(room, { arenaId: draft.arenaId, arena: draft.arena, mode: draft.mode, autoTeams: draft.autoTeams, slots: draft.slots, nextBotNumber: draft.nextBotNumber });
        room.rematchVotes.clear();
        room.postMatch = false;
        if (changed)
            for (const slot of room.slots)
                if (!slot.isBot)
                    slot.ready = false;
        broadcastLobby(room);
    }
    function handleStartMatch(conn) {
        const room = conn.roomCode ? rooms.get(conn.roomCode) : undefined;
        if (!room) {
            sendError(conn, 'INVALID', 'Kein aktiver Raum.');
            return;
        }
        if (conn.deviceId !== room.hostDeviceId) {
            sendError(conn, 'NOT_HOST');
            return;
        }
        if (room.running) {
            sendError(conn, 'MATCH_RUNNING');
            return;
        }
        const humans = room.slots.filter(s => !s.isBot);
        if (humans.length === 0 || !humans.every(s => s.ready)) {
            sendError(conn, 'INVALID', 'Alle menschlichen Spieler müssen bereit sein.');
            return;
        }
        const valid = isMatchConfigurationValid(room);
        if (!valid.ok) {
            sendError(conn, 'INVALID', valid.reason);
            return;
        }
        startRoomMatch(room);
    }
    function handleInput(conn, msg) {
        const room = conn.roomCode ? rooms.get(conn.roomCode) : undefined;
        if (!room || !room.running || !room.match)
            return;
        // Ignore inputs for participants not owned by this connection
        const slot = room.slots.find(s => !s.isBot && s.id === msg.participantId && s.deviceId === conn.deviceId);
        if (!slot)
            return;
        room.inputs.set(slot.id, (0, physics_ts_1.sanitizeInput)(msg.input));
    }
    function handleRematchVote(conn, msg) {
        const room = conn.roomCode ? rooms.get(conn.roomCode) : undefined;
        if (!room) {
            sendError(conn, 'INVALID', 'Kein aktiver Raum.');
            return;
        }
        if (room.running) {
            sendError(conn, 'MATCH_RUNNING');
            return;
        }
        if (!room.postMatch) {
            sendError(conn, 'INVALID', 'Keine abgeschlossene Partie für Revanche.');
            return;
        }
        const humanIds = room.slots.filter(s => !s.isBot).map(s => s.id);
        if (msg.action === 'backToLobby') {
            room.rematchVotes.clear();
            room.postMatch = false;
            for (const slot of room.slots) {
                if (!slot.isBot)
                    slot.ready = false;
            }
            broadcastRoom(room, {
                version: protocol_ts_1.PROTOCOL_VERSION,
                type: 'rematchState',
                votes: [],
                required: humanIds,
            });
            broadcastLobby(room);
            return;
        }
        if (msg.participantId !== undefined) {
            const slot = room.slots.find(s => !s.isBot && s.id === msg.participantId && s.deviceId === conn.deviceId);
            if (!slot) {
                sendError(conn, 'INVALID', 'Teilnehmer gehört nicht zu diesem Gerät.');
                return;
            }
            room.rematchVotes.add(slot.id);
        }
        else {
            for (const slot of room.slots) {
                if (!slot.isBot && slot.deviceId === conn.deviceId) {
                    room.rematchVotes.add(slot.id);
                }
            }
        }
        broadcastRoom(room, {
            version: protocol_ts_1.PROTOCOL_VERSION,
            type: 'rematchState',
            votes: [...room.rematchVotes],
            required: humanIds,
        });
        broadcastLobby(room);
        if (humanIds.length > 0 && humanIds.every(id => room.rematchVotes.has(id))) {
            const valid = isMatchConfigurationValid(room);
            if (!valid.ok) {
                sendError(conn, 'INVALID', valid.reason);
                return;
            }
            startRoomMatch(room);
        }
    }
    function serverSnapshot(room, match, events, now = Date.now()) {
        const snapshot = (0, protocol_ts_1.createMatchSnapshot)(match, events, now);
        return {
            ...snapshot,
            participants: participantsForDisplay(room, match.participants),
            cars: snapshot.cars.map((car, index) => ({
                ...car,
                frostImmuneRemaining: match.world.cars[index].frostImmuneRemaining,
            })),
        };
    }
    function stepAllMatches() {
        const now = Date.now();
        for (const room of rooms.values()) {
            if (!room.running || !room.match)
                continue;
            const match = room.match;
            const simNow = performance.now();
            const elapsed = (simNow - room.lastSimTime) / 1000;
            room.lastSimTime = simNow;
            room.stepper.advance(elapsed, () => {
                if (!room.running)
                    return;
                const stepInputs = {};
                for (const participant of match.participants) {
                    if (participant.bot) {
                        const bot = room.bots.get(participant.id);
                        stepInputs[participant.id] = bot ? bot.read(match, room.arena) : types_ts_1.NEUTRAL_INPUT;
                    }
                    else {
                        stepInputs[participant.id] = room.inputs.get(participant.id) ?? types_ts_1.NEUTRAL_INPUT;
                    }
                }
                (0, match_ts_1.stepMatch)(match, room.arena, stepInputs);
                // Portal-Wechsel (Tunnel/Tiefgarage/Himmelsschanze): ab jetzt in der neuen Arena simulieren.
                if (match.world.arenaId !== room.arena.id)
                    room.arena = getArenaById(match.world.arenaId) ?? room.arena;
                room.simTickCounter++;
                const finished = match.phase === 'finished';
                const shouldSnapshot = finished || room.simTickCounter % ticksPerSnapshot === 0;
                if (shouldSnapshot) {
                    const freshEvents = match.events.filter(e => e.id > room.lastSentEventId);
                    if (freshEvents.length > 0) {
                        room.lastSentEventId = freshEvents[freshEvents.length - 1].id;
                    }
                    const snapshot = serverSnapshot(room, match, freshEvents, now);
                    broadcastRoom(room, {
                        version: protocol_ts_1.PROTOCOL_VERSION,
                        type: 'snapshot',
                        snapshot,
                    });
                }
                if (finished) {
                    room.running = false;
                    room.postMatch = true;
                    room.rematchVotes.clear();
                    for (const slot of room.slots) {
                        if (!slot.isBot)
                            slot.ready = false;
                    }
                    broadcastRoom(room, {
                        version: protocol_ts_1.PROTOCOL_VERSION,
                        type: 'matchEnded',
                        reason: 'completed',
                        result: { ...(0, match_ts_1.matchResult)(match), participants: participantsForDisplay(room, match.participants) },
                    });
                    broadcastLobby(room);
                }
            });
        }
    }
    const simIntervalMs = 1000 / simulationHz;
    const simTimer = setInterval(stepAllMatches, simIntervalMs);
    simTimer.unref?.();
    const heartbeatTimer = setInterval(() => {
        for (const conn of connections) {
            if (!conn.isAlive || (!conn.roomCode && Date.now() - conn.roomlessSinceMs >= lobbyIdleMs)) {
                removeDeviceFromRoom(conn);
                connections.delete(conn);
                conn.ws.terminate();
                continue;
            }
            conn.isAlive = false;
            try {
                conn.ws.ping();
            }
            catch {
                // Ignore ping errors on closing sockets
            }
        }
        for (const [code, room] of rooms) {
            if (room.connections.size === 0 || !room.slots.some(s => !s.isBot)) {
                rooms.delete(code);
            }
        }
    }, heartbeatIntervalMs);
    heartbeatTimer.unref?.();
    wss.on('connection', (ws) => {
        if (connections.size >= maxConnections) {
            ws.close(1013, 'Server ausgelastet.');
            return;
        }
        const conn = {
            deviceId: `dev-${++deviceSeq}`,
            ws,
            roomCode: null,
            roomlessSinceMs: Date.now(),
            isAlive: true,
            windowStartMs: Date.now(),
            messageCountInWindow: 0,
            rateLimitNotifiedInWindow: false,
        };
        connections.add(conn);
        ws.on('pong', () => {
            conn.isAlive = true;
        });
        ws.on('message', (data) => {
            conn.isAlive = true;
            const now = Date.now();
            if (now - conn.windowStartMs >= 1000) {
                conn.windowStartMs = now;
                conn.messageCountInWindow = 0;
                conn.rateLimitNotifiedInWindow = false;
            }
            conn.messageCountInWindow++;
            if (conn.messageCountInWindow > rateLimitPerSecond) {
                if (!conn.rateLimitNotifiedInWindow) {
                    conn.rateLimitNotifiedInWindow = true;
                    sendError(conn, 'RATE_LIMIT');
                }
                return;
            }
            let raw;
            if (Array.isArray(data)) {
                raw = Buffer.concat(data);
            }
            else if (data instanceof ArrayBuffer) {
                raw = data;
            }
            else {
                raw = data;
            }
            const parsed = (0, protocol_ts_1.parseClientMessage)(raw);
            if (!parsed.ok) {
                sendError(conn, 'INVALID', parsed.error);
                return;
            }
            const msg = parsed.message;
            switch (msg.type) {
                case 'createRoom':
                    handleCreateRoom(conn, msg);
                    break;
                case 'joinRoom':
                    handleJoinRoom(conn, msg);
                    break;
                case 'setReady':
                    handleSetReady(conn, msg);
                    break;
                case 'hostSettings':
                    handleHostSettings(conn, msg);
                    break;
                case 'startMatch':
                    handleStartMatch(conn);
                    break;
                case 'input':
                    handleInput(conn, msg);
                    break;
                case 'rematchVote':
                    handleRematchVote(conn, msg);
                    break;
                case 'leaveRoom':
                    removeDeviceFromRoom(conn);
                    break;
                case 'ping':
                    send(conn, {
                        version: protocol_ts_1.PROTOCOL_VERSION,
                        type: 'pong',
                        clientTime: msg.clientTime,
                        serverTime: now,
                    });
                    break;
            }
        });
        ws.on('close', () => {
            removeDeviceFromRoom(conn);
            connections.delete(conn);
        });
        ws.on('error', () => {
            removeDeviceFromRoom(conn);
            connections.delete(conn);
        });
    });
    if (!externalWss) {
        await new Promise((resolve, reject) => {
            wss.once('listening', () => resolve());
            wss.once('error', err => reject(err));
        });
    }
    const address = externalWss ? null : wss.address();
    const boundPort = typeof address === 'object' && address !== null ? address.port : port;
    const close = async () => {
        if (closed)
            return;
        closed = true;
        clearInterval(simTimer);
        clearInterval(heartbeatTimer);
        rooms.clear();
        for (const conn of connections) {
            try {
                conn.ws.terminate();
            }
            catch {
                // ignore
            }
        }
        connections.clear();
        if (!externalWss) {
            await new Promise(resolve => {
                wss.close(() => resolve());
            });
        }
    };
    return {
        port: boundPort,
        host,
        close,
        getRoomCount: () => rooms.size,
    };
}
