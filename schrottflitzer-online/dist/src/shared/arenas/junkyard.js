"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JUNKYARD_DECOR = exports.JUNKYARD_CRATES = exports.JUNKYARD_WAYPOINTS = exports.JUNKYARD_ARENA = void 0;
/**
 * Arena A: Bunter Schrottplatz – vergrößerte Kampfarena mit breiten Fahrwegen,
 * Containern als Deckung, Reifenstapeln, befahrbaren Hochwegen und weiten Sprungrampen.
 */
exports.JUNKYARD_ARENA = {
    id: 'schrottplatz',
    name: 'Bunter Schrottplatz',
    ground: {
        id: 'schrott-boden',
        position: { x: 0, y: -0.5, z: 0 },
        size: { x: 118, y: 1, z: 114 },
        yaw: 0,
        color: 0x879e82,
    },
    bounds: { minX: -58, maxX: 58, minZ: -56, maxZ: 56 },
    dropEdges: [{ edge: 'maxZ', min: -5, max: 5 }],
    ramps: [
        // Westlicher Hochweg (Höhe 3.0) – zwei Auffahrten (Süd & Nord)
        {
            id: 'rampe-west-sued',
            position: { x: -38, y: 0, z: -20 },
            width: 7,
            length: 12,
            rise: 3,
            thickness: 0.28,
            yaw: 0,
            color: 0xeab64d,
        },
        {
            id: 'rampe-west-nord',
            position: { x: -38, y: 0, z: 20 },
            width: 7,
            length: 12,
            rise: 3,
            thickness: 0.28,
            yaw: Math.PI,
            color: 0xeab64d,
        },
        // Östlicher Hochweg (Höhe 3.0) – zwei Auffahrten (Süd & Nord)
        {
            id: 'rampe-ost-sued',
            position: { x: 38, y: 0, z: -20 },
            width: 7,
            length: 12,
            rise: 3,
            thickness: 0.28,
            yaw: 0,
            color: 0xeab64d,
        },
        {
            id: 'rampe-ost-nord',
            position: { x: 38, y: 0, z: 20 },
            width: 7,
            length: 12,
            rise: 3,
            thickness: 0.28,
            yaw: Math.PI,
            color: 0xeab64d,
        },
        // Nördliche Containerbrücke (Höhe 3.0) – zwei Auffahrten (West & Ost)
        {
            id: 'rampe-nord-west',
            position: { x: -19, y: 0, z: 38 },
            width: 7,
            length: 12,
            rise: 3,
            thickness: 0.28,
            yaw: Math.PI / 2,
            color: 0x6ab099,
        },
        {
            id: 'rampe-nord-ost',
            position: { x: 19, y: 0, z: 38 },
            width: 7,
            length: 12,
            rise: 3,
            thickness: 0.28,
            yaw: -Math.PI / 2,
            color: 0x6ab099,
        },
        // Zentrale Metall-Sprungrampen mit freien Landezonen
        {
            id: 'sprung-mitte-nord',
            position: { x: -8, y: 0, z: 6 },
            width: 7,
            length: 11,
            rise: 3.2,
            thickness: 0.28,
            yaw: 0,
            color: 0xf4a261,
        },
        {
            id: 'sprung-mitte-sued',
            position: { x: 8, y: 0, z: -6 },
            width: 7,
            length: 11,
            rise: 3.2,
            thickness: 0.28,
            yaw: Math.PI,
            color: 0xf4a261,
        },
    ],
    boxes: [
        // Umlaufende Begrenzungsmauern (mindestens 2m dick gegen Tunneling)
        { id: 'wand-nord', position: { x: 0, y: 2, z: -56 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: 0x5c6b73 },
        { id: 'wand-sued-west', position: { x: -31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 0x5c6b73 },
        { id: 'wand-sued-ost', position: { x: 31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 0x5c6b73 },
        { id: 'absturz-warnkante', position: { x: 0, y: 0.025, z: 54.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 0xffd43b },
        { id: 'absturz-pfosten--5', position: { x: -5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xffd43b },
        { id: 'absturz-pfosten-5', position: { x: 5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xffd43b },
        { id: 'wand-west', position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 0x5c6b73 },
        { id: 'wand-ost', position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 0x5c6b73 },
        // Erhöhte Fahrwege (Oberkante y = 3.0, nahtlos an Rampen)
        { id: 'hochweg-west', position: { x: -38, y: 1.5, z: 0 }, size: { x: 7, y: 3, z: 28 }, yaw: 0, color: 0xd96b43 },
        { id: 'hochweg-ost', position: { x: 38, y: 1.5, z: 0 }, size: { x: 7, y: 3, z: 28 }, yaw: 0, color: 0x3b8ea5 },
        { id: 'hochweg-nord', position: { x: 0, y: 1.5, z: 38 }, size: { x: 26, y: 3, z: 7 }, yaw: 0, color: 0x6b9e78 },
        // Container (plausible Maße ~4.2x2.8x8.5 m) mit viel Freiraum rundherum
        { id: 'container-rot', position: { x: -18, y: 1.4, z: -28 }, size: { x: 4.2, y: 2.8, z: 8.5 }, yaw: 0.16, color: 0xe76f51 },
        { id: 'container-gelb', position: { x: 18, y: 1.4, z: -28 }, size: { x: 4.2, y: 2.8, z: 8.5 }, yaw: -0.16, color: 0xe9c46a },
        { id: 'container-tuerkis', position: { x: 0, y: 1.4, z: -42 }, size: { x: 9.5, y: 2.8, z: 4.2 }, yaw: 0, color: 0x2a9d8f },
        { id: 'container-blau', position: { x: -18, y: 1.4, z: 20 }, size: { x: 4.2, y: 2.8, z: 8.5 }, yaw: -0.2, color: 0x264653 },
        { id: 'container-orange', position: { x: 18, y: 1.4, z: 20 }, size: { x: 4.2, y: 2.8, z: 8.5 }, yaw: 0.2, color: 0xf4a261 },
        // Reifenstapel als Deckungsecken
        { id: 'reifen-stapel-sw', position: { x: -20, y: 0.9, z: -4 }, size: { x: 3.4, y: 1.8, z: 3.4 }, yaw: 0.35, color: 0x3d405b },
        { id: 'reifen-stapel-so', position: { x: 20, y: 0.9, z: -4 }, size: { x: 3.4, y: 1.8, z: 3.4 }, yaw: -0.3, color: 0x3d405b },
        { id: 'reifen-stapel-nw', position: { x: -44, y: 0.9, z: -38 }, size: { x: 3.2, y: 1.8, z: 3.2 }, yaw: 0.2, color: 0x4a4e69 },
        { id: 'reifen-stapel-no', position: { x: 44, y: 0.9, z: -38 }, size: { x: 3.2, y: 1.8, z: 3.2 }, yaw: -0.25, color: 0x4a4e69 },
        { id: 'reifen-stapel-mitte-w', position: { x: -44, y: 0.9, z: 38 }, size: { x: 3.2, y: 1.8, z: 3.2 }, yaw: 0.1, color: 0x4a4e69 },
        { id: 'reifen-stapel-mitte-o', position: { x: 44, y: 0.9, z: 38 }, size: { x: 3.2, y: 1.8, z: 3.2 }, yaw: -0.1, color: 0x4a4e69 },
    ],
    spawns: [
        { position: { x: -26, y: 0, z: -36 }, heading: 0.6 },
        { position: { x: 26, y: 0, z: -36 }, heading: -0.6 },
        { position: { x: -26, y: 0, z: 32 }, heading: 2.2 },
        { position: { x: 26, y: 0, z: 32 }, heading: -2.2 },
        { position: { x: 0, y: 0, z: -24 }, heading: 0 },
        { position: { x: 0, y: 0, z: 16 }, heading: Math.PI },
        { position: { x: -38, y: 0, z: -36 }, heading: 0.8 },
        { position: { x: 38, y: 0, z: -36 }, heading: -0.8 },
    ],
};
exports.JUNKYARD_WAYPOINTS = [
    // Zentrale Nord-Süd-Achse
    { id: 'wp-mitte', position: { x: 0, y: 0, z: 0 }, links: ['wp-mitte-sued', 'wp-mitte-nord'] },
    { id: 'wp-mitte-sued', position: { x: 0, y: 0, z: -16 }, links: ['wp-mitte', 'wp-sued-mitte', 'wp-west-sued', 'wp-ost-sued'] },
    { id: 'wp-mitte-nord', position: { x: 0, y: 0, z: 18 }, links: ['wp-mitte', 'wp-nord-mitte'] },
    // Querungen im Norden und Süden
    { id: 'wp-sued-mitte', position: { x: 0, y: 0, z: -32 }, links: ['wp-mitte-sued', 'wp-west-sued-aussen', 'wp-ost-sued-aussen'] },
    { id: 'wp-nord-mitte', position: { x: 0, y: 0, z: 26 }, links: ['wp-mitte-nord', 'wp-nord-flanke-w', 'wp-nord-flanke-o'] },
    { id: 'wp-nord-flanke-w', position: { x: -20, y: 0, z: 28 }, links: ['wp-nord-mitte', 'wp-nord-bruecke-unten-w', 'wp-west-nord'] },
    { id: 'wp-nord-flanke-o', position: { x: 20, y: 0, z: 28 }, links: ['wp-nord-mitte', 'wp-nord-bruecke-unten-o', 'wp-ost-nord'] },
    // Südwest und Südost Verteiler
    { id: 'wp-west-sued', position: { x: -26, y: 0, z: -16 }, links: ['wp-mitte-sued', 'wp-west-mitte', 'wp-west-sued-aussen'] },
    { id: 'wp-ost-sued', position: { x: 26, y: 0, z: -16 }, links: ['wp-mitte-sued', 'wp-ost-mitte', 'wp-ost-sued-aussen'] },
    { id: 'wp-west-sued-aussen', position: { x: -38, y: 0, z: -34 }, links: ['wp-sued-mitte', 'wp-west-sued', 'wp-rampe-ws-fuss'] },
    { id: 'wp-ost-sued-aussen', position: { x: 38, y: 0, z: -34 }, links: ['wp-sued-mitte', 'wp-ost-sued', 'wp-rampe-os-fuss'] },
    // West- und Ost-Flanken
    { id: 'wp-west-mitte', position: { x: -26, y: 0, z: 6 }, links: ['wp-west-sued', 'wp-west-nord'] },
    { id: 'wp-ost-mitte', position: { x: 26, y: 0, z: 6 }, links: ['wp-ost-sued', 'wp-ost-nord'] },
    { id: 'wp-west-nord', position: { x: -26, y: 0, z: 32 }, links: ['wp-west-mitte', 'wp-nord-flanke-w', 'wp-west-nord-aussen'] },
    { id: 'wp-ost-nord', position: { x: 26, y: 0, z: 32 }, links: ['wp-ost-mitte', 'wp-nord-flanke-o', 'wp-ost-nord-aussen'] },
    // Nordwest und Nordost Ecken
    { id: 'wp-west-nord-aussen', position: { x: -38, y: 0, z: 34 }, links: ['wp-west-nord', 'wp-rampe-wn-fuss'] },
    { id: 'wp-ost-nord-aussen', position: { x: 38, y: 0, z: 34 }, links: ['wp-ost-nord', 'wp-rampe-on-fuss'] },
    // Vor den Rampen am Boden
    { id: 'wp-rampe-ws-fuss', position: { x: -38, y: 0, z: -28 }, links: ['wp-west-sued-aussen', 'wp-rampe-ws-oben'] },
    { id: 'wp-rampe-wn-fuss', position: { x: -38, y: 0, z: 28 }, links: ['wp-west-nord-aussen', 'wp-rampe-wn-oben'] },
    { id: 'wp-rampe-os-fuss', position: { x: 38, y: 0, z: -28 }, links: ['wp-ost-sued-aussen', 'wp-rampe-os-oben'] },
    { id: 'wp-rampe-on-fuss', position: { x: 38, y: 0, z: 28 }, links: ['wp-ost-nord-aussen', 'wp-rampe-on-oben'] },
    { id: 'wp-nord-bruecke-unten-w', position: { x: -27, y: 0, z: 38 }, links: ['wp-nord-flanke-w', 'wp-rampe-nw-oben'] },
    { id: 'wp-nord-bruecke-unten-o', position: { x: 27, y: 0, z: 38 }, links: ['wp-nord-flanke-o', 'wp-rampe-no-oben'] },
    // Westlicher Hochweg (y = 3.0)
    { id: 'wp-rampe-ws-oben', position: { x: -38, y: 3, z: -14 }, links: ['wp-rampe-ws-fuss', 'wp-hochweg-west'] },
    { id: 'wp-hochweg-west', position: { x: -38, y: 3, z: 0 }, links: ['wp-rampe-ws-oben', 'wp-rampe-wn-oben'] },
    { id: 'wp-rampe-wn-oben', position: { x: -38, y: 3, z: 14 }, links: ['wp-hochweg-west', 'wp-rampe-wn-fuss'] },
    // Östlicher Hochweg (y = 3.0)
    { id: 'wp-rampe-os-oben', position: { x: 38, y: 3, z: -14 }, links: ['wp-rampe-os-fuss', 'wp-hochweg-ost'] },
    { id: 'wp-hochweg-ost', position: { x: 38, y: 3, z: 0 }, links: ['wp-rampe-os-oben', 'wp-rampe-on-oben'] },
    { id: 'wp-rampe-on-oben', position: { x: 38, y: 3, z: 14 }, links: ['wp-hochweg-ost', 'wp-rampe-on-fuss'] },
    // Nördliche Containerbrücke (y = 3.0)
    { id: 'wp-rampe-nw-oben', position: { x: -13, y: 3, z: 38 }, links: ['wp-nord-bruecke-unten-w', 'wp-hochweg-nord'] },
    { id: 'wp-hochweg-nord', position: { x: 0, y: 3, z: 38 }, links: ['wp-rampe-nw-oben', 'wp-rampe-no-oben'] },
    { id: 'wp-rampe-no-oben', position: { x: 13, y: 3, z: 38 }, links: ['wp-hochweg-nord', 'wp-nord-bruecke-unten-o'] },
];
exports.JUNKYARD_CRATES = [
    { x: 0, y: 0, z: 0 },
    { x: 0, y: 0, z: -16 },
    { x: 0, y: 0, z: 16 },
    { x: 0, y: 0, z: 30 },
    { x: 0, y: 3, z: 38 },
    { x: -14, y: 0, z: 0 },
    { x: -26, y: 0, z: 0 },
    { x: -38, y: 3, z: 0 },
    { x: 14, y: 0, z: 0 },
    { x: 26, y: 0, z: 0 },
    { x: 38, y: 3, z: 0 },
    { x: -18, y: 0, z: -16 },
    { x: 18, y: 0, z: -16 },
    { x: 0, y: 0, z: -32 },
];
exports.JUNKYARD_DECOR = [
    // Außerhalb der Fahrwege / hinter der Begrenzung
    { kind: 'crane', position: { x: -50, y: 0, z: -48 }, yaw: 0.6, scale: 1.5 },
    { kind: 'crane', position: { x: 50, y: 0, z: 48 }, yaw: -2.5, scale: 1.5 },
    { kind: 'container', position: { x: -50, y: 0, z: 0 }, yaw: Math.PI / 2, scale: 1.2 },
    { kind: 'container', position: { x: 50, y: 0, z: 0 }, yaw: -Math.PI / 2, scale: 1.2 },
    { kind: 'tireStack', position: { x: -52, y: 0, z: -26 }, yaw: 0.2, scale: 1.1 },
    { kind: 'tireStack', position: { x: 52, y: 0, z: -26 }, yaw: -0.4, scale: 1.1 },
    { kind: 'tireStack', position: { x: -52, y: 0, z: 26 }, yaw: 0.8, scale: 1.1 },
    { kind: 'tireStack', position: { x: 52, y: 0, z: 26 }, yaw: -0.7, scale: 1.1 },
    { kind: 'lamp', position: { x: -34, y: 0, z: -52 }, yaw: 0, scale: 1.1 },
    { kind: 'lamp', position: { x: 34, y: 0, z: -52 }, yaw: 0, scale: 1.1 },
    { kind: 'lamp', position: { x: -34, y: 0, z: 52 }, yaw: Math.PI, scale: 1.1 },
    { kind: 'lamp', position: { x: 34, y: 0, z: 52 }, yaw: Math.PI, scale: 1.1 },
];
