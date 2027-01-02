"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WORKSHOP_DECOR = exports.WORKSHOP_CRATES = exports.WORKSHOP_WAYPOINTS = exports.WORKSHOP_ARENA = void 0;
/**
 * Arena C: Düstere Werkstatt – vergrößerte Industrie-Kampfarena mit Neon-Akzenten,
 * breiten Gassen, massiven Pressen und Generatoren, zwei Wartungsstegen und Emporen.
 */
exports.WORKSHOP_ARENA = {
    id: 'werkstatt',
    name: 'Düstere Werkstatt',
    ground: {
        id: 'werkstatt-boden',
        position: { x: 0, y: -0.5, z: 0 },
        size: { x: 118, y: 1, z: 114 },
        yaw: 0,
        color: 0x262b36,
    },
    bounds: { minX: -58, maxX: 58, minZ: -56, maxZ: 56 },
    dropEdges: [{ edge: 'maxZ', min: -5, max: 5 }],
    ramps: [
        // Westlicher Wartungssteg (Höhe 2.8) – zwei leuchtend cyanfarbene Auffahrten
        {
            id: 'rampe-werk-ws',
            position: { x: -38, y: 0, z: -19 },
            width: 7,
            length: 12,
            rise: 2.8,
            thickness: 0.26,
            yaw: 0,
            color: 0x00e5ff,
        },
        {
            id: 'rampe-werk-wn',
            position: { x: -38, y: 0, z: 19 },
            width: 7,
            length: 12,
            rise: 2.8,
            thickness: 0.26,
            yaw: Math.PI,
            color: 0x00e5ff,
        },
        // Östlicher Wartungssteg (Höhe 2.8) – zwei leuchtend cyanfarbene Auffahrten
        {
            id: 'rampe-werk-os',
            position: { x: 38, y: 0, z: -19 },
            width: 7,
            length: 12,
            rise: 2.8,
            thickness: 0.26,
            yaw: 0,
            color: 0x00e5ff,
        },
        {
            id: 'rampe-werk-on',
            position: { x: 38, y: 0, z: 19 },
            width: 7,
            length: 12,
            rise: 2.8,
            thickness: 0.26,
            yaw: Math.PI,
            color: 0x00e5ff,
        },
        // Nördliche Kran-Empore (Höhe 2.8) – zwei warnorangene Auffahrten
        {
            id: 'rampe-kran-west',
            position: { x: -18, y: 0, z: -38 },
            width: 7,
            length: 12,
            rise: 2.8,
            thickness: 0.26,
            yaw: Math.PI / 2,
            color: 0xffab00,
        },
        {
            id: 'rampe-kran-ost',
            position: { x: 18, y: 0, z: -38 },
            width: 7,
            length: 12,
            rise: 2.8,
            thickness: 0.26,
            yaw: -Math.PI / 2,
            color: 0xffab00,
        },
        // Südliche Flucht-Empore (Höhe 2.8) – zwei warnorangene Auffahrten
        {
            id: 'rampe-flucht-west',
            position: { x: -18, y: 0, z: 38 },
            width: 7,
            length: 12,
            rise: 2.8,
            thickness: 0.26,
            yaw: Math.PI / 2,
            color: 0xffab00,
        },
        {
            id: 'rampe-flucht-ost',
            position: { x: 18, y: 0, z: 38 },
            width: 7,
            length: 12,
            rise: 2.8,
            thickness: 0.26,
            yaw: -Math.PI / 2,
            color: 0xffab00,
        },
        // Zentraler Überhol- und Fluchtsprung
        {
            id: 'not-sprung-mitte',
            position: { x: 0, y: 0, z: 14 },
            width: 7,
            length: 11,
            rise: 2.8,
            thickness: 0.26,
            yaw: 0,
            color: 0xb2ff59,
        },
    ],
    boxes: [
        // Dunkle Stahlwände als Begrenzung
        { id: 'werk-wand-nord', position: { x: 0, y: 2, z: -56 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: 0x343b4a },
        { id: 'werk-wand-sued-west', position: { x: -31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 0x343b4a },
        { id: 'werk-wand-sued-ost', position: { x: 31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 0x343b4a },
        { id: 'absturz-warnkante', position: { x: 0, y: 0.025, z: 54.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 0xffd43b },
        { id: 'absturz-pfosten--5', position: { x: -5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xffd43b },
        { id: 'absturz-pfosten-5', position: { x: 5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xffd43b },
        { id: 'werk-wand-west', position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 0x343b4a },
        { id: 'werk-wand-ost', position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 0x343b4a },
        // Erhöhte Wartungsstege & Emporen (Oberkante y = 2.8)
        { id: 'wartungssteg-west', position: { x: -38, y: 1.4, z: 0 }, size: { x: 7, y: 2.8, z: 26 }, yaw: 0, color: 0x00b8d4 },
        { id: 'wartungssteg-ost', position: { x: 38, y: 1.4, z: 0 }, size: { x: 7, y: 2.8, z: 26 }, yaw: 0, color: 0x00b8d4 },
        { id: 'kran-empore-nord', position: { x: 0, y: 1.4, z: -38 }, size: { x: 24, y: 2.8, z: 7 }, yaw: 0, color: 0xff9100 },
        { id: 'flucht-empore-sued', position: { x: 0, y: 1.4, z: 38 }, size: { x: 24, y: 2.8, z: 7 }, yaw: 0, color: 0xff9100 },
        // Robuste Maschinenblöcke mit min. 12m Freiraum auf Hauptwegen
        { id: 'presse-west', position: { x: -11, y: 1.5, z: -2 }, size: { x: 4.6, y: 3, z: 9 }, yaw: 0, color: 0xff4081 },
        { id: 'presse-ost', position: { x: 11, y: 1.5, z: -2 }, size: { x: 4.6, y: 3, z: 9 }, yaw: 0, color: 0xff4081 },
        { id: 'generator-nw', position: { x: -22, y: 1.3, z: -20 }, size: { x: 4.6, y: 2.6, z: 4.6 }, yaw: 0.25, color: 0xffd740 },
        { id: 'generator-no', position: { x: 22, y: 1.3, z: -20 }, size: { x: 4.6, y: 2.6, z: 4.6 }, yaw: -0.25, color: 0xffd740 },
        { id: 'turbine-sw', position: { x: -22, y: 1.3, z: 20 }, size: { x: 4.6, y: 2.6, z: 4.6 }, yaw: -0.2, color: 0x7c4dff },
        { id: 'turbine-so', position: { x: 22, y: 1.3, z: 20 }, size: { x: 4.6, y: 2.6, z: 4.6 }, yaw: 0.2, color: 0x7c4dff },
    ],
    spawns: [
        { position: { x: 0, y: 0, z: -20 }, heading: 0 },
        { position: { x: 0, y: 0, z: 26 }, heading: Math.PI },
        { position: { x: -24, y: 0, z: 0 }, heading: Math.PI / 2 },
        { position: { x: 24, y: 0, z: 0 }, heading: -Math.PI / 2 },
        { position: { x: -38, y: 0, z: -36 }, heading: 0.7854 },
        { position: { x: 38, y: 0, z: -36 }, heading: -0.7854 },
        { position: { x: -38, y: 0, z: 36 }, heading: 2.3562 },
        { position: { x: 38, y: 0, z: 36 }, heading: -2.3562 },
    ],
};
exports.WORKSHOP_WAYPOINTS = [
    // Zentrale Gasse und Maschinen-Durchfahrten
    { id: 'wp-werk-mitte', position: { x: 0, y: 0, z: -2 }, links: ['wp-werk-nord', 'wp-werk-sued'] },
    { id: 'wp-werk-nord', position: { x: 0, y: 0, z: -24 }, links: ['wp-werk-mitte', 'wp-innen-nw', 'wp-innen-no'] },
    { id: 'wp-werk-sued', position: { x: 0, y: 0, z: 6 }, links: ['wp-werk-mitte', 'wp-gasse-west', 'wp-gasse-ost'] },
    { id: 'wp-gasse-west', position: { x: -24, y: 0, z: 6 }, links: ['wp-werk-sued', 'wp-innen-nw', 'wp-innen-sw'] },
    { id: 'wp-gasse-ost', position: { x: 24, y: 0, z: 6 }, links: ['wp-werk-sued', 'wp-innen-no', 'wp-innen-so'] },
    // Innere Verteilungsknoten
    { id: 'wp-innen-nw', position: { x: -26, y: 0, z: -28 }, links: ['wp-werk-nord', 'wp-gasse-west', 'wp-gasse-nw'] },
    { id: 'wp-innen-no', position: { x: 26, y: 0, z: -28 }, links: ['wp-werk-nord', 'wp-gasse-ost', 'wp-gasse-no'] },
    { id: 'wp-innen-sw', position: { x: -26, y: 0, z: 28 }, links: ['wp-gasse-west', 'wp-gasse-sw'] },
    { id: 'wp-innen-so', position: { x: 26, y: 0, z: 28 }, links: ['wp-gasse-ost', 'wp-gasse-so'] },
    // Eckbereiche und Rampenfüße
    { id: 'wp-gasse-nw', position: { x: -38, y: 0, z: -38 }, links: ['wp-innen-nw', 'wp-rampe-ws-fuss', 'wp-rampe-kran-w-fuss'] },
    { id: 'wp-gasse-no', position: { x: 38, y: 0, z: -38 }, links: ['wp-innen-no', 'wp-rampe-os-fuss', 'wp-rampe-kran-o-fuss'] },
    { id: 'wp-gasse-sw', position: { x: -38, y: 0, z: 38 }, links: ['wp-innen-sw', 'wp-rampe-wn-fuss', 'wp-rampe-flucht-w-fuss'] },
    { id: 'wp-gasse-so', position: { x: 38, y: 0, z: 38 }, links: ['wp-innen-so', 'wp-rampe-on-fuss', 'wp-rampe-flucht-o-fuss'] },
    // Rampen-Füße
    { id: 'wp-rampe-ws-fuss', position: { x: -38, y: 0, z: -27 }, links: ['wp-gasse-nw', 'wp-rampe-ws-oben'] },
    { id: 'wp-rampe-wn-fuss', position: { x: -38, y: 0, z: 27 }, links: ['wp-gasse-sw', 'wp-rampe-wn-oben'] },
    { id: 'wp-rampe-os-fuss', position: { x: 38, y: 0, z: -27 }, links: ['wp-gasse-no', 'wp-rampe-os-oben'] },
    { id: 'wp-rampe-on-fuss', position: { x: 38, y: 0, z: 27 }, links: ['wp-gasse-so', 'wp-rampe-on-oben'] },
    { id: 'wp-rampe-kran-w-fuss', position: { x: -26, y: 0, z: -38 }, links: ['wp-gasse-nw', 'wp-rampe-kran-w-oben'] },
    { id: 'wp-rampe-kran-o-fuss', position: { x: 26, y: 0, z: -38 }, links: ['wp-gasse-no', 'wp-rampe-kran-o-oben'] },
    { id: 'wp-rampe-flucht-w-fuss', position: { x: -26, y: 0, z: 38 }, links: ['wp-gasse-sw', 'wp-rampe-flucht-w-oben'] },
    { id: 'wp-rampe-flucht-o-fuss', position: { x: 26, y: 0, z: 38 }, links: ['wp-gasse-so', 'wp-rampe-flucht-o-oben'] },
    // Westlicher Wartungssteg (y = 2.8)
    { id: 'wp-rampe-ws-oben', position: { x: -38, y: 2.8, z: -13 }, links: ['wp-rampe-ws-fuss', 'wp-steg-west'] },
    { id: 'wp-steg-west', position: { x: -38, y: 2.8, z: 0 }, links: ['wp-rampe-ws-oben', 'wp-rampe-wn-oben'] },
    { id: 'wp-rampe-wn-oben', position: { x: -38, y: 2.8, z: 13 }, links: ['wp-steg-west', 'wp-rampe-wn-fuss'] },
    // Östlicher Wartungssteg (y = 2.8)
    { id: 'wp-rampe-os-oben', position: { x: 38, y: 2.8, z: -13 }, links: ['wp-rampe-os-fuss', 'wp-steg-ost'] },
    { id: 'wp-steg-ost', position: { x: 38, y: 2.8, z: 0 }, links: ['wp-rampe-os-oben', 'wp-rampe-on-oben'] },
    { id: 'wp-rampe-on-oben', position: { x: 38, y: 2.8, z: 13 }, links: ['wp-steg-ost', 'wp-rampe-on-fuss'] },
    // Nördliche Kran-Empore (y = 2.8)
    { id: 'wp-rampe-kran-w-oben', position: { x: -12, y: 2.8, z: -38 }, links: ['wp-rampe-kran-w-fuss', 'wp-empore-nord'] },
    { id: 'wp-empore-nord', position: { x: 0, y: 2.8, z: -38 }, links: ['wp-rampe-kran-w-oben', 'wp-rampe-kran-o-oben'] },
    { id: 'wp-rampe-kran-o-oben', position: { x: 12, y: 2.8, z: -38 }, links: ['wp-empore-nord', 'wp-rampe-kran-o-fuss'] },
    // Südliche Flucht-Empore (y = 2.8)
    { id: 'wp-rampe-flucht-w-oben', position: { x: -12, y: 2.8, z: 38 }, links: ['wp-rampe-flucht-w-fuss', 'wp-empore-sued'] },
    { id: 'wp-empore-sued', position: { x: 0, y: 2.8, z: 38 }, links: ['wp-rampe-flucht-w-oben', 'wp-rampe-flucht-o-oben'] },
    { id: 'wp-rampe-flucht-o-oben', position: { x: 12, y: 2.8, z: 38 }, links: ['wp-empore-sued', 'wp-rampe-flucht-o-fuss'] },
];
exports.WORKSHOP_CRATES = [
    { x: 0, y: 0, z: -2 },
    { x: -38, y: 2.8, z: 0 },
    { x: 38, y: 2.8, z: 0 },
    { x: 0, y: 2.8, z: -38 },
    { x: 0, y: 2.8, z: 38 },
    { x: -24, y: 0, z: 6 },
    { x: 24, y: 0, z: 6 },
    { x: 0, y: 0, z: -24 },
    { x: 0, y: 0, z: 26 },
    { x: -18, y: 0, z: -10 },
    { x: 18, y: 0, z: -10 },
    { x: 0, y: 0, z: 10 },
];
exports.WORKSHOP_DECOR = [
    // Rand-Dekoration
    { kind: 'machine', position: { x: -50, y: 0, z: -24 }, yaw: Math.PI / 2, scale: 1.4 },
    { kind: 'machine', position: { x: 50, y: 0, z: -24 }, yaw: -Math.PI / 2, scale: 1.4 },
    { kind: 'machine', position: { x: -50, y: 0, z: 24 }, yaw: Math.PI / 2, scale: 1.4 },
    { kind: 'machine', position: { x: 50, y: 0, z: 24 }, yaw: -Math.PI / 2, scale: 1.4 },
    { kind: 'glowStripe', position: { x: 0, y: 0.02, z: -2 }, yaw: 0, scale: 1.6 },
    { kind: 'glowStripe', position: { x: -20, y: 0.02, z: 6 }, yaw: 0, scale: 1.3 },
    { kind: 'glowStripe', position: { x: 20, y: 0.02, z: 6 }, yaw: 0, scale: 1.3 },
    { kind: 'glowStripe', position: { x: 0, y: 0.02, z: -20 }, yaw: Math.PI / 2, scale: 1.5 },
    { kind: 'glowStripe', position: { x: 0, y: 0.02, z: 24 }, yaw: Math.PI / 2, scale: 1.5 },
    { kind: 'lamp', position: { x: -34, y: 0, z: -50 }, yaw: 0, scale: 1.2 },
    { kind: 'lamp', position: { x: 34, y: 0, z: -50 }, yaw: 0, scale: 1.2 },
    { kind: 'lamp', position: { x: -34, y: 0, z: 50 }, yaw: Math.PI, scale: 1.2 },
    { kind: 'lamp', position: { x: 34, y: 0, z: 50 }, yaw: Math.PI, scale: 1.2 },
];
