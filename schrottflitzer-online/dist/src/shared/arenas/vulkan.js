"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VULKAN_DECOR = exports.VULKAN_WAYPOINTS = exports.VULKAN_CRATES = exports.VULKAN_ARENA = void 0;
const gadgetLayouts_ts_1 = require("./gadgetLayouts.js");
/** Westlich Glutgestein, östlich Gletscher: ein geschlossener Spielzeug-Kraterring auf y = 3. */
exports.VULKAN_ARENA = {
    id: 'vulkan',
    name: 'Feuer-und-Eis-Vulkan',
    ground: { id: 'vulkan-boden', position: { x: 0, y: -0.5, z: 0 }, size: { x: 118, y: 1, z: 114 }, yaw: 0, color: 0x854b3a },
    bounds: { minX: -58, maxX: 58, minZ: -56, maxZ: 56 },
    dropEdges: [{ edge: 'maxZ', min: -5, max: 5 }],
    boxes: [
        { id: 'wand-nord', position: { x: 0, y: 2, z: -56 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: 0x58617c },
        { id: 'wand-sued-west', position: { x: -31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 0x733f36 },
        { id: 'wand-sued-ost', position: { x: 31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 0x9fcde2 },
        { id: 'wand-west', position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 110 }, yaw: 0, color: 0x733f36 },
        { id: 'wand-ost', position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 110 }, yaw: 0, color: 0x9fcde2 },
        { id: 'absturz-warnkante', position: { x: 0, y: 0.025, z: 54.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 0xffd43b },
        { id: 'absturz-pfosten--5', position: { x: -5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xffd43b },
        { id: 'absturz-pfosten-5', position: { x: 5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xffd43b },
        // Stumpfe Anschlüsse ohne überlappende Deckflächen, überall acht Meter Fahrbahnbreite.
        { id: 'hochweg-ring-west', position: { x: -30, y: 1.5, z: 0 }, size: { x: 8, y: 3, z: 44 }, yaw: 0, color: 0xb76a49 },
        { id: 'hochweg-ring-ost', position: { x: 30, y: 1.5, z: 0 }, size: { x: 8, y: 3, z: 44 }, yaw: 0, color: 0x93cfe5 },
        { id: 'hochweg-nord-ring', position: { x: 0, y: 1.5, z: -30 }, size: { x: 68, y: 3, z: 8 }, yaw: 0, color: 0x8d91aa },
        { id: 'hochweg-nord-suedring', position: { x: 0, y: 1.5, z: 30 }, size: { x: 68, y: 3, z: 8 }, yaw: 0, color: 0x8d91aa },
    ],
    ramps: [
        // Innen UND außen zugänglich: niemand bleibt im Kraterboden eingeschlossen.
        { id: 'krater-aussen-s', position: { x: 0, y: 0, z: -40 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 0xffb347 },
        { id: 'krater-innen-s', position: { x: 0, y: 0, z: -20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 0xffb347 },
        { id: 'krater-aussen-n', position: { x: 0, y: 0, z: 40 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 0x9fe8ff },
        { id: 'krater-innen-n', position: { x: 0, y: 0, z: 20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 0x9fe8ff },
        { id: 'krater-aussen-w', position: { x: -40, y: 0, z: 0 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI / 2, color: 0xffb347 },
        { id: 'krater-innen-w', position: { x: -20, y: 0, z: 0 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: -Math.PI / 2, color: 0xffb347 },
        { id: 'krater-aussen-o', position: { x: 40, y: 0, z: 0 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: -Math.PI / 2, color: 0x9fe8ff },
        { id: 'krater-innen-o', position: { x: 20, y: 0, z: 0 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI / 2, color: 0x9fe8ff },
    ],
    spawns: [
        { position: { x: 0, y: 0, z: -9 }, heading: 0 },
        { position: { x: 0, y: 0, z: 9 }, heading: Math.PI },
        { position: { x: -9, y: 0, z: 0 }, heading: Math.PI / 2 },
        { position: { x: 9, y: 0, z: 0 }, heading: -Math.PI / 2 },
        { position: { x: -44, y: 0, z: -36 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(-44, -36) },
        { position: { x: 44, y: 0, z: -36 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(44, -36) },
        { position: { x: -44, y: 0, z: 36 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(-44, 36) },
        { position: { x: 44, y: 0, z: 36 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(44, 36) },
    ],
    gadgets: [
        // Spiegelung an z = 0; warme und kalte Hälfte haben je zwei gut umfahrbare Flächen.
        { id: 'vulkan-lava-s', kind: 'lava', position: { x: -14, y: 0, z: -8 }, yaw: 0, radius: 2 },
        { id: 'vulkan-lava-n', kind: 'lava', position: { x: -14, y: 0, z: 8 }, yaw: 0, radius: 2 },
        { id: 'vulkan-eis-s', kind: 'eis', position: { x: 14, y: 0, z: -8 }, yaw: 0, radius: 2.5 },
        { id: 'vulkan-eis-n', kind: 'eis', position: { x: 14, y: 0, z: 8 }, yaw: 0, radius: 2.5 },
        { id: 'vulkan-geysir-s', kind: 'frostgeysir', position: { x: 19, y: 0, z: -20 }, yaw: 0, radius: 2, phase: 0 },
        { id: 'vulkan-geysir-n', kind: 'frostgeysir', position: { x: 19, y: 0, z: 20 }, yaw: 0, radius: 2, phase: 0 },
        { id: 'vulkan-feder-s', kind: 'sprungfeder', position: { x: -19, y: 0, z: -20 }, yaw: 0, size: { x: 3, z: 3 } },
        { id: 'vulkan-feder-n', kind: 'sprungfeder', position: { x: -19, y: 0, z: 20 }, yaw: 0, size: { x: 3, z: 3 } },
        { id: 'vulkan-boost-w', kind: 'boost', position: { x: -43, y: 0, z: -18 }, yaw: 0, size: { x: 3.2, z: 5 } },
        { id: 'vulkan-boost-o', kind: 'boost', position: { x: 43, y: 0, z: -18 }, yaw: 0, size: { x: 3.2, z: 5 } },
        { id: 'vulkan-holo-w', kind: 'holoschild', position: { x: -43, y: 0, z: 18 }, yaw: (0, gadgetLayouts_ts_1.towardCenter)(-43, 18), text: 'GLUT & GLETSCHER' },
        { id: 'vulkan-holo-o', kind: 'holoschild', position: { x: 43, y: 0, z: 18 }, yaw: (0, gadgetLayouts_ts_1.towardCenter)(43, 18), text: 'GLUT & GLETSCHER' },
    ],
};
exports.VULKAN_CRATES = [
    { x: 0, y: 0, z: 0 },
    { x: -14, y: 0, z: 0 }, { x: 14, y: 0, z: 0 },
    { x: 0, y: 0, z: -12 }, { x: 0, y: 0, z: 12 },
    { x: -30, y: 3, z: 0 }, { x: 30, y: 3, z: 0 },
    { x: 0, y: 3, z: -30 }, { x: 0, y: 3, z: 30 },
    { x: -47.5, y: 0, z: 0 }, { x: 47.5, y: 0, z: 0 },
    { x: 0, y: 0, z: -47.5 }, { x: 0, y: 0, z: 47.5 },
];
exports.VULKAN_WAYPOINTS = [
    { id: 'krater', position: { x: 0, y: 0, z: 0 }, links: ['innen-w', 'innen-o', 'innen-s', 'innen-n'] },
    { id: 'innen-w', position: { x: -12, y: 0, z: 0 }, links: ['krater', 'ring-innen-w'] },
    { id: 'innen-o', position: { x: 12, y: 0, z: 0 }, links: ['krater', 'ring-innen-o'] },
    ...[-1, 1].flatMap(side => {
        const s = side < 0 ? 's' : 'n';
        return [
            { id: `innen-${s}`, position: { x: 0, y: 0, z: side * 12 }, links: ['krater', `ring-innen-${s}`] },
            { id: `ring-innen-${s}`, position: { x: 0, y: 3, z: side * 26 }, links: [`innen-${s}`, `ring-${s}`] },
            { id: `ring-${s}`, position: { x: 0, y: 3, z: side * 30 }, links: [`ring-innen-${s}`, `ring-aussen-${s}`, `ring-w${s}`, `ring-o${s}`] },
            { id: `ring-aussen-${s}`, position: { x: 0, y: 3, z: side * 34 }, links: [`ring-${s}`, `aussen-${s}`] },
            { id: `aussen-${s}`, position: { x: 0, y: 0, z: side * 48 }, links: [`ring-aussen-${s}`, `aussen-w${s}`, `aussen-o${s}`] },
            { id: `ring-w${s}`, position: { x: -30, y: 3, z: side * 30 }, links: [`ring-${s}`, 'ring-w'] },
            { id: `ring-o${s}`, position: { x: 30, y: 3, z: side * 30 }, links: [`ring-${s}`, 'ring-o'] },
            { id: `aussen-w${s}`, position: { x: -44, y: 0, z: side * 48 }, links: [`aussen-${s}`, 'aussen-w'] },
            { id: `aussen-o${s}`, position: { x: 44, y: 0, z: side * 48 }, links: [`aussen-${s}`, 'aussen-o'] },
        ];
    }),
    { id: 'ring-innen-w', position: { x: -26, y: 3, z: 0 }, links: ['innen-w', 'ring-w'] },
    { id: 'ring-innen-o', position: { x: 26, y: 3, z: 0 }, links: ['innen-o', 'ring-o'] },
    { id: 'ring-w', position: { x: -30, y: 3, z: 0 }, links: ['ring-ws', 'ring-wn', 'ring-innen-w', 'ring-aussen-w'] },
    { id: 'ring-o', position: { x: 30, y: 3, z: 0 }, links: ['ring-os', 'ring-on', 'ring-innen-o', 'ring-aussen-o'] },
    { id: 'ring-aussen-w', position: { x: -34, y: 3, z: 0 }, links: ['ring-w', 'aussen-w'] },
    { id: 'ring-aussen-o', position: { x: 34, y: 3, z: 0 }, links: ['ring-o', 'aussen-o'] },
    { id: 'aussen-w', position: { x: -48, y: 0, z: 0 }, links: ['aussen-ws', 'aussen-wn', 'ring-aussen-w'] },
    { id: 'aussen-o', position: { x: 48, y: 0, z: 0 }, links: ['aussen-os', 'aussen-on', 'ring-aussen-o'] },
];
exports.VULKAN_DECOR = [
    // Randverankerter, rein optischer Bodenbelag: zwei Hälften, Physikoberfläche bleibt y = 0.
    { kind: 'vulkanboden', position: { x: 0, y: 0, z: 56 }, yaw: 0, scale: 1 },
    ...[-1, 1].flatMap(side => [-15, 15].map(z => ({ kind: 'felsen', position: { x: side * 15, y: 0, z }, yaw: 0, scale: 1 }))),
    ...[-42, 0, 42].map(z => ({ kind: 'vulkankegel', position: { x: -52, y: 0, z }, yaw: 0, scale: 1.1 })),
    ...[-42, 0, 42].map(z => ({ kind: 'eiszapfen', position: { x: 52, y: 0, z }, yaw: 0, scale: 1.2 })),
    ...[-1, 1].map(side => ({ kind: 'lavastrom', position: { x: -51, y: 0, z: side * 22 }, yaw: 0, scale: 1 })),
];
