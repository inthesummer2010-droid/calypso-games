"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NEONSTADT_DECOR = exports.NEONSTADT_WAYPOINTS = exports.NEONSTADT_CRATES = exports.NEONSTADT_ARENA = void 0;
const gadgetLayouts_ts_1 = require("./gadgetLayouts.js");
/** Breite Straßenschluchten zwischen Spielzeughochhäusern, mit drei befahrbaren Dächern. */
exports.NEONSTADT_ARENA = {
    id: 'neonstadt',
    name: 'Neon-Stadt bei Nacht',
    ground: { id: 'neon-boden', position: { x: 0, y: -0.5, z: 0 }, size: { x: 118, y: 1, z: 114 }, yaw: 0, color: 0x24213f },
    bounds: { minX: -58, maxX: 58, minZ: -56, maxZ: 56 },
    dropEdges: [{ edge: 'maxZ', min: -5, max: 5 }],
    boxes: [
        { id: 'wand-nord', position: { x: 0, y: 2, z: -56 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: 0x303052 },
        { id: 'wand-sued-west', position: { x: -31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 0x303052 },
        { id: 'wand-sued-ost', position: { x: 31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 0x303052 },
        { id: 'wand-west', position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 0x303052 },
        { id: 'wand-ost', position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 0x303052 },
        { id: 'absturz-warnkante', position: { x: 0, y: 0.025, z: 54.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 0xffd43b },
        { id: 'absturz-pfosten--5', position: { x: -5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xffd43b },
        { id: 'absturz-pfosten-5', position: { x: 5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xffd43b },
        { id: 'hochweg-west', position: { x: -36, y: 1.5, z: 0 }, size: { x: 8, y: 3, z: 28 }, yaw: 0, color: 0x6554a4 },
        { id: 'hochweg-ost', position: { x: 36, y: 1.5, z: 0 }, size: { x: 8, y: 3, z: 28 }, yaw: 0, color: 0x427c9c },
        { id: 'hochweg-nord-dach', position: { x: 0, y: 1.5, z: 38 }, size: { x: 24, y: 3, z: 8 }, yaw: 0, color: 0x8253a5 },
    ],
    ramps: [
        { id: 'neon-auffahrt-ws', position: { x: -36, y: 0, z: -20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 0xff3fd0 },
        { id: 'neon-auffahrt-wn', position: { x: -36, y: 0, z: 20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 0xff3fd0 },
        { id: 'neon-auffahrt-os', position: { x: 36, y: 0, z: -20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 0x2ff3ff },
        { id: 'neon-auffahrt-on', position: { x: 36, y: 0, z: 20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 0x2ff3ff },
        { id: 'neon-dach-w', position: { x: -18, y: 0, z: 38 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI / 2, color: 0x9a5cff },
        { id: 'neon-dach-o', position: { x: 18, y: 0, z: 38 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: -Math.PI / 2, color: 0x9a5cff },
    ],
    spawns: [
        { position: { x: -24, y: 0, z: -32 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(-24, -32) },
        { position: { x: 24, y: 0, z: -32 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(24, -32) },
        { position: { x: -24, y: 0, z: 32 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(-24, 32) },
        { position: { x: 24, y: 0, z: 32 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(24, 32) },
        { position: { x: 0, y: 0, z: -22 }, heading: 0 },
        { position: { x: 0, y: 0, z: 22 }, heading: Math.PI },
        { position: { x: -26, y: 0, z: 0 }, heading: Math.PI / 2 },
        { position: { x: 26, y: 0, z: 0 }, heading: -Math.PI / 2 },
    ],
    gadgets: [
        { id: 'neon-boost-w', kind: 'boost', position: { x: -12, y: 0, z: -40 }, yaw: 0, size: { x: 3.2, z: 5 } },
        { id: 'neon-boost-o', kind: 'boost', position: { x: 12, y: 0, z: -40 }, yaw: 0, size: { x: 3.2, z: 5 } },
        // Ausfahrten zeigen diagonal in die freie Gasse, weit vor den Auffahrten.
        { id: 'neon-tele-w', kind: 'teleporter', position: { x: -44, y: 0, z: -42 }, yaw: (0, gadgetLayouts_ts_1.towardCenter)(-44, -42), radius: 1.8, link: 'neon-tele-o' },
        { id: 'neon-tele-o', kind: 'teleporter', position: { x: 44, y: 0, z: -42 }, yaw: (0, gadgetLayouts_ts_1.towardCenter)(44, -42), radius: 1.8, link: 'neon-tele-w' },
        { id: 'neon-fan-w', kind: 'ventilator', position: { x: -8, y: 0, z: -12 }, yaw: Math.PI / 2, size: { x: 3, z: 5 } },
        { id: 'neon-fan-o', kind: 'ventilator', position: { x: 8, y: 0, z: -12 }, yaw: -Math.PI / 2, size: { x: 3, z: 5 } },
        { id: 'neon-ring-w', kind: 'turboring', position: { x: -24, y: 1.4, z: 10 }, yaw: 0, radius: 2.4 },
        { id: 'neon-ring-o', kind: 'turboring', position: { x: 24, y: 1.4, z: 10 }, yaw: 0, radius: 2.4 },
        { id: 'neon-balken-w', kind: 'drehbalken', position: { x: -10, y: 0, z: 9 }, yaw: 0, radius: 3.2 },
        { id: 'neon-balken-o', kind: 'drehbalken', position: { x: 10, y: 0, z: 9 }, yaw: 0, radius: 3.2 },
        { id: 'neon-holo-w', kind: 'holoschild', position: { x: -44, y: 0, z: 38 }, yaw: (0, gadgetLayouts_ts_1.towardCenter)(-44, 38), text: 'DACHRENNEN ↑' },
        { id: 'neon-holo-o', kind: 'holoschild', position: { x: 44, y: 0, z: 38 }, yaw: (0, gadgetLayouts_ts_1.towardCenter)(44, 38), text: 'DACHRENNEN ↑' },
    ],
};
exports.NEONSTADT_CRATES = [
    { x: 0, y: 0, z: 0 },
    { x: -14, y: 0, z: 0 }, { x: 14, y: 0, z: 0 },
    { x: -26, y: 0, z: 0 }, { x: 26, y: 0, z: 0 },
    { x: -36, y: 3, z: 0 }, { x: 36, y: 3, z: 0 },
    { x: 0, y: 0, z: -16 }, { x: 0, y: 0, z: 16 },
    { x: 0, y: 0, z: -32 }, { x: 0, y: 0, z: 30 },
    { x: 0, y: 3, z: 38 },
    { x: -24, y: 0, z: -14 }, { x: 24, y: 0, z: -14 },
];
exports.NEONSTADT_WAYPOINTS = [
    { id: 'mitte', position: { x: 0, y: 0, z: 0 }, links: ['sued', 'nord', 'gasse-w', 'gasse-o'] },
    { id: 'sued', position: { x: 0, y: 0, z: -8 }, links: ['mitte', 'sued-aussen', 'sued-w', 'sued-o'] },
    { id: 'nord', position: { x: 0, y: 0, z: 8 }, links: ['mitte', 'nord-aussen', 'nord-w', 'nord-o'] },
    { id: 'sued-aussen', position: { x: 0, y: 0, z: -34 }, links: ['sued', 'ecke-sw', 'ecke-so'] },
    { id: 'nord-aussen', position: { x: 0, y: 0, z: 30 }, links: ['nord', 'ecke-nw', 'ecke-no'] },
    ...[-1, 1].flatMap(side => {
        const s = side < 0 ? 'w' : 'o', x = side * 24, hx = side * 36;
        return [
            { id: `gasse-${s}`, position: { x, y: 0, z: 0 }, links: ['mitte', `sued-${s}`, `nord-${s}`] },
            { id: `sued-${s}`, position: { x, y: 0, z: -8 }, links: ['sued', `gasse-${s}`, `ecke-s${s}`] },
            { id: `nord-${s}`, position: { x, y: 0, z: 8 }, links: ['nord', `gasse-${s}`, `ecke-n${s}`] },
            { id: `ecke-s${s}`, position: { x, y: 0, z: -34 }, links: ['sued-aussen', `sued-${s}`, `auffahrt-s${s}`] },
            { id: `ecke-n${s}`, position: { x, y: 0, z: 30 }, links: ['nord-aussen', `nord-${s}`, `auffahrt-n${s}`, `dach-fuss-${s}`] },
            { id: `auffahrt-s${s}`, position: { x: hx, y: 0, z: -28 }, links: [`ecke-s${s}`, `dach-s${s}`] },
            { id: `auffahrt-n${s}`, position: { x: hx, y: 0, z: 28 }, links: [`ecke-n${s}`, `dach-n${s}`] },
            { id: `dach-s${s}`, position: { x: hx, y: 3, z: -14 }, links: [`auffahrt-s${s}`, `hochstrasse-${s}`] },
            { id: `hochstrasse-${s}`, position: { x: hx, y: 3, z: 0 }, links: [`dach-s${s}`, `dach-n${s}`] },
            { id: `dach-n${s}`, position: { x: hx, y: 3, z: 14 }, links: [`hochstrasse-${s}`, `auffahrt-n${s}`] },
            { id: `dach-fuss-${s}`, position: { x: side * 26, y: 0, z: 38 }, links: [`ecke-n${s}`, `dach-oben-${s}`] },
            { id: `dach-oben-${s}`, position: { x: side * 12, y: 3, z: 38 }, links: [`dach-fuss-${s}`, 'dach-mitte'] },
        ];
    }),
    { id: 'dach-mitte', position: { x: 0, y: 3, z: 38 }, links: ['dach-oben-w', 'dach-oben-o'] },
];
exports.NEONSTADT_DECOR = [
    // Hochhaus-Collider decken den ganzen Sockel ab; Fenster und Reklamen hängen darüber.
    ...[-1, 1].flatMap(side => [-20, 20].map(z => ({ kind: 'hochhaus', position: { x: side * 16, y: 0, z }, yaw: 0, scale: 1 }))),
    ...[-1, 1].flatMap(side => [-40, 0, 40].map(z => ({ kind: 'hochhaus', position: { x: side * 52, y: 0, z }, yaw: 0, scale: z === 0 ? 1.4 : 1.1 }))),
    ...[-1, 1].flatMap(side => [-48, 48].map(z => ({ kind: 'neonreklame', position: { x: side * 28, y: 0, z }, yaw: z < 0 ? 0 : Math.PI, scale: 1 }))),
    ...[-1, 1].flatMap(side => [-32, 32].map(z => ({ kind: 'strassenlaterne', position: { x: side * 48, y: 0, z }, yaw: side * Math.PI / 2, scale: 1 }))),
];
