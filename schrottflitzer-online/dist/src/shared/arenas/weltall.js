"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WELTALL_DECOR = exports.WELTALL_WAYPOINTS = exports.WELTALL_CRATES = exports.WELTALL_ARENA = void 0;
const gadgetLayouts_ts_1 = require("./gadgetLayouts.js");
const WAND = 0x2a2350;
const PLATTFORM_W = 0x6b4bd0;
const PLATTFORM_O = 0x3f7fc8;
const GIPFEL = 0x8a5ce0;
/**
 * Schwebende Sterneninsel bei geringer Schwerkraft: im Norden ein Gipfel (5,5 m) zwischen zwei
 * Terrassen (3 m), im Westen und Osten je eine Himmelsplattform (3 m), die über Rampen oder
 * Sprungschanzen erreichbar ist. Im Süden öffnet sich die Bande zum Weltraum.
 */
exports.WELTALL_ARENA = {
    id: 'weltall',
    name: 'Sternen-Himmelsinseln',
    theme: 'weltall',
    gravityScale: 0.72,
    ground: { id: 'weltall-insel', position: { x: 0, y: -0.5, z: 0 }, size: { x: 118, y: 1, z: 114 }, yaw: 0, color: 0x2c2a63 },
    bounds: { minX: -58, maxX: 58, minZ: -56, maxZ: 56 },
    dropEdges: [{ edge: 'maxZ', min: -5, max: 5 }],
    boxes: [
        { id: 'wand-nord', position: { x: 0, y: 2, z: -56 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: WAND },
        { id: 'wand-sued-west', position: { x: -31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: WAND },
        { id: 'wand-sued-ost', position: { x: 31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: WAND },
        { id: 'wand-west', position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: WAND },
        { id: 'wand-ost', position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: WAND },
        // Absturzkante in Warnfarben (Gelb/Rot) – nicht in den Cyan/Pink-Tönen der Portale und Rampen.
        { id: 'absturz-warnkante', position: { x: 0, y: 0.025, z: 54.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 0xffb703 },
        { id: 'absturz-pfosten--5', position: { x: -5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xff3b30 },
        { id: 'absturz-pfosten-5', position: { x: 5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xff3b30 },
        // Nordkomplex reicht bis an die Bande: keine engen Taschen dahinter.
        { id: 'gipfel', position: { x: 0, y: 2.75, z: -47 }, size: { x: 14, y: 5.5, z: 16 }, yaw: 0, color: GIPFEL },
        { id: 'terrasse-west', position: { x: -18.5, y: 1.5, z: -47 }, size: { x: 23, y: 3, z: 16 }, yaw: 0, color: PLATTFORM_W },
        { id: 'terrasse-ost', position: { x: 18.5, y: 1.5, z: -47 }, size: { x: 23, y: 3, z: 16 }, yaw: 0, color: PLATTFORM_O },
        // Himmelsplattformen: Innenkante x = ±30, Ziel der Sprungschanzen. Sie reichen bis an die Bande,
        // damit niemand nach einem Schanzensprung hinten herunterrollt oder in einem Gang dahinter festhängt.
        { id: 'himmelsplattform-west', position: { x: -43.5, y: 1.5, z: 0 }, size: { x: 27, y: 3, z: 24 }, yaw: 0, color: PLATTFORM_W },
        { id: 'himmelsplattform-ost', position: { x: 43.5, y: 1.5, z: 0 }, size: { x: 27, y: 3, z: 24 }, yaw: 0, color: PLATTFORM_O },
    ],
    ramps: [
        // Boden -> Terrassen (3 m), von Süden her.
        { id: 'terrasse-auffahrt-w', position: { x: -25, y: 0, z: -33 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 0xff3fd0 },
        { id: 'terrasse-auffahrt-o', position: { x: 25, y: 0, z: -33 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 0x2ff3ff },
        // Terrassen -> Gipfel (5,5 m).
        { id: 'gipfel-auffahrt-w', position: { x: -11.97, y: 3, z: -47 }, width: 8, length: 10, rise: 2.5, thickness: 0.28, yaw: Math.PI / 2, color: 0x8e6bff },
        { id: 'gipfel-auffahrt-o', position: { x: 11.97, y: 3, z: -47 }, width: 8, length: 10, rise: 2.5, thickness: 0.28, yaw: -Math.PI / 2, color: 0x8e6bff },
        // Boden -> Himmelsplattformen, je eine Auffahrt im Norden und Süden.
        { id: 'plattform-w-nord', position: { x: -37, y: 0, z: -18 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 0xff3fd0 },
        { id: 'plattform-w-sued', position: { x: -37, y: 0, z: 18 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 0xff3fd0 },
        { id: 'plattform-o-nord', position: { x: 37, y: 0, z: -18 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 0x2ff3ff },
        { id: 'plattform-o-sued', position: { x: 37, y: 0, z: 18 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 0x2ff3ff },
    ],
    spawns: [
        { position: { x: -26, y: 0, z: -16 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(-26, -16) },
        { position: { x: 26, y: 0, z: -16 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(26, -16) },
        { position: { x: -26, y: 0, z: 30 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(-26, 30) },
        { position: { x: 26, y: 0, z: 30 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(26, 30) },
        { position: { x: 0, y: 0, z: -11 }, heading: 0 },
        // Weiter weg von der Absturzkante (vorher z = 44, nur 12 m davor); z = 34 läge im Magnetfeld.
        { position: { x: -8, y: 0, z: 36 }, heading: Math.PI },
        { position: { x: -50, y: 0, z: 28 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(-50, 28) },
        { position: { x: 50, y: 0, z: 28 }, heading: (0, gadgetLayouts_ts_1.towardCenter)(50, 28) },
    ],
    gadgets: [
        // Schanzen 12 m vor der Innenkante (x = ±30) der Himmelsplattformen, Blick nach außen.
        // Stärke 1,1: Mit Standardstärke streift der Sprung die 3-m-Kante (simuliert), so landet man sicher oben.
        { id: 'weltall-katapult-w', kind: 'katapult', position: { x: -18, y: 0, z: -6 }, yaw: -Math.PI / 2, size: { x: 3.5, z: 4 }, power: 1.1 },
        { id: 'weltall-katapult-o', kind: 'katapult', position: { x: 18, y: 0, z: -6 }, yaw: Math.PI / 2, size: { x: 3.5, z: 4 }, power: 1.1 },
        { id: 'weltall-antigrav', kind: 'antigrav', position: { x: 0, y: 0, z: -20 }, yaw: 0, radius: 2.6 },
        { id: 'weltall-ring-w', kind: 'turboring', position: { x: -12, y: 1.4, z: 22 }, yaw: 0, radius: 2.4 },
        { id: 'weltall-ring-o', kind: 'turboring', position: { x: 12, y: 1.4, z: 22 }, yaw: 0, radius: 2.4 },
        { id: 'weltall-boost-w', kind: 'boost', position: { x: -12, y: 0, z: -30 }, yaw: 0, size: { x: 3.2, z: 5 } },
        { id: 'weltall-boost-o', kind: 'boost', position: { x: 12, y: 0, z: -30 }, yaw: 0, size: { x: 3.2, z: 5 } },
        { id: 'weltall-tele-w', kind: 'teleporter', position: { x: -48, y: 0, z: -28 }, yaw: (0, gadgetLayouts_ts_1.towardCenter)(-48, -28), radius: 1.8, link: 'weltall-tele-o' },
        { id: 'weltall-tele-o', kind: 'teleporter', position: { x: 48, y: 0, z: -28 }, yaw: (0, gadgetLayouts_ts_1.towardCenter)(48, -28), radius: 1.8, link: 'weltall-tele-w' },
        { id: 'weltall-schild-w', kind: 'schildkuppel', position: { x: -36, y: 0, z: 38 }, yaw: 0, radius: 2.2 },
        { id: 'weltall-schild-o', kind: 'schildkuppel', position: { x: 36, y: 0, z: 38 }, yaw: 0, radius: 2.2 },
        { id: 'weltall-magnet', kind: 'magnet', position: { x: 0, y: 0, z: 27 }, yaw: 0, radius: 6 },
    ],
};
exports.WELTALL_CRATES = [
    { x: 0, y: 0, z: 0 },
    { x: -12, y: 0, z: 0 }, { x: 12, y: 0, z: 0 },
    { x: -24, y: 0, z: 0 }, { x: 24, y: 0, z: 0 },
    { x: -37, y: 3, z: 0 }, { x: 37, y: 3, z: 0 },
    { x: 0, y: 0, z: -30 },
    { x: 0, y: 5.5, z: -47 },
    { x: 0, y: 0, z: 18 },
    { x: 0, y: 0, z: 36 },
];
exports.WELTALL_WAYPOINTS = [
    { id: 'mitte', position: { x: 0, y: 0, z: 0 }, links: ['nord-1', 'sued-1', 'w1', 'o1'] },
    { id: 'nord-1', position: { x: 0, y: 0, z: -10 }, links: ['mitte', 'nord-w', 'nord-o'] },
    { id: 'nord-2', position: { x: 0, y: 0, z: -30 }, links: ['nord-w', 'nord-o'] },
    { id: 'sued-1', position: { x: 0, y: 0, z: 16 }, links: ['mitte', 'sued-2', 'ring-w', 'ring-o'] },
    { id: 'sued-2', position: { x: 0, y: 0, z: 36 }, links: ['sued-1', 'sw', 'so'] },
    { id: 'gipfel', position: { x: 0, y: 5.5, z: -47 }, links: ['gipfelrampe-w', 'gipfelrampe-o'] },
    ...[-1, 1].flatMap(side => {
        const s = side < 0 ? 'w' : 'o';
        return [
            { id: `${s}1`, position: { x: side * 12, y: 0, z: 0 }, links: ['mitte', `${s}2`] },
            { id: `${s}2`, position: { x: side * 24, y: 0, z: 0 }, links: [`${s}1`, `seite-nord-${s}`, `seite-sued-${s}`] },
            { id: `seite-nord-${s}`, position: { x: side * 24, y: 0, z: -12 }, links: [`${s}2`, `terrasse-fuss-${s}`] },
            { id: `seite-sued-${s}`, position: { x: side * 24, y: 0, z: 14 }, links: [`${s}2`, `ring-${s}`, `s${s}`] },
            { id: `ring-${s}`, position: { x: side * 12, y: 0, z: 22 }, links: ['sued-1', `seite-sued-${s}`] },
            { id: `s${s}`, position: { x: side * 26, y: 0, z: 28 }, links: [`seite-sued-${s}`, 'sued-2', `p${s}-fuss-s`] },
            { id: `nord-${s}`, position: { x: side * 7, y: 0, z: -24 }, links: ['nord-1', 'nord-2', `terrasse-fuss-${s}`] },
            { id: `terrasse-fuss-${s}`, position: { x: side * 25, y: 0, z: -26 }, links: [`nord-${s}`, `seite-nord-${s}`, `terrasse-${s}`, `p${s}-fuss-n`] },
            { id: `terrasse-${s}`, position: { x: side * 25, y: 3, z: -41 }, links: [`terrasse-fuss-${s}`, `terrasse-innen-${s}`] },
            { id: `terrasse-innen-${s}`, position: { x: side * 20, y: 3, z: -47 }, links: [`terrasse-${s}`, `gipfelrampe-${s}`] },
            { id: `gipfelrampe-${s}`, position: { x: side * 9, y: 5, z: -47 }, links: [`terrasse-innen-${s}`, 'gipfel'] },
            { id: `p${s}-fuss-n`, position: { x: side * 37, y: 0, z: -25 }, links: [`terrasse-fuss-${s}`, `p${s}-n`] },
            { id: `p${s}-n`, position: { x: side * 37, y: 3, z: -10 }, links: [`p${s}-fuss-n`, `p${s}-mitte`] },
            { id: `p${s}-mitte`, position: { x: side * 37, y: 3, z: 0 }, links: [`p${s}-n`, `p${s}-s`] },
            { id: `p${s}-s`, position: { x: side * 37, y: 3, z: 10 }, links: [`p${s}-mitte`, `p${s}-fuss-s`] },
            { id: `p${s}-fuss-s`, position: { x: side * 37, y: 0, z: 25 }, links: [`p${s}-s`, `s${s}`] },
        ];
    }),
];
exports.WELTALL_DECOR = [
    // Ferne Kulisse unterhalb und außerhalb der Insel (ohne Collider).
    { kind: 'planet', position: { x: -120, y: -70, z: -150 }, yaw: 0.4, scale: 1 },
    { kind: 'planet', position: { x: 140, y: -40, z: 120 }, yaw: -0.8, scale: 0.45 },
    // Deko-Sternentor hinter der geschlossenen Nordseite – nicht hinter der Absturzlücke im Süden (wirkte wie ein Ziel).
    { kind: 'sternenportal', position: { x: 0, y: 14, z: -88 }, yaw: 0, scale: 1.2 },
    { kind: 'asteroid', position: { x: -76, y: -6, z: -18 }, yaw: 0.3, scale: 1.3 },
    { kind: 'asteroid', position: { x: 74, y: -10, z: 32 }, yaw: 1.7, scale: 1 },
    { kind: 'asteroid', position: { x: -34, y: -18, z: 80 }, yaw: 2.4, scale: 1.6 },
    { kind: 'asteroid', position: { x: 42, y: -14, z: -82 }, yaw: 0.9, scale: 1.2 },
    { kind: 'asteroid', position: { x: 16, y: -26, z: 96 }, yaw: 4.1, scale: 0.8 },
    { kind: 'satellit', position: { x: -72, y: 16, z: 34 }, yaw: 0.6, scale: 1 },
    { kind: 'satellit', position: { x: 70, y: 20, z: -40 }, yaw: -2.2, scale: 1 },
    // Kristallsäulen im Fahrbereich, mit Collider (siehe decorColliders.ts).
    ...[-1, 1].flatMap(side => [
        { kind: 'kristall', position: { x: side * 14, y: 0, z: -18 }, yaw: side * 0.4, scale: 1 },
        { kind: 'kristall', position: { x: side * 16, y: 0, z: 38 }, yaw: -side * 0.3, scale: 1 },
    ]),
    // Kristallklippen außerhalb der Insel.
    ...[-1, 1].flatMap(side => [-40, 30].map(z => ({ kind: 'kristall', position: { x: side * 66, y: -4, z }, yaw: z * 0.05, scale: 1.6 }))),
];
