"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.TEST_ARENA = void 0;
/** Alle Maße sind Teil dieser zentralen Arenendefinition, auch für den Server. */
exports.TEST_ARENA = {
    id: 'fahrtest',
    name: 'Testarena',
    ground: { id: 'boden', position: { x: 0, y: -0.5, z: 4 }, size: { x: 48, y: 1, z: 64 }, yaw: 0, color: 0x7faaa2 },
    // Der Boden endet vor der hinteren Begrenzung: hier sind echte Abstürze testbar.
    bounds: { minX: -24, maxX: 24, minZ: -28, maxZ: 41 },
    ramps: [
        { id: 'sprungrampe', position: { x: 0, y: 0, z: 3 }, width: 6, length: 10, rise: 3.6, thickness: 0.24, yaw: 0, color: 0xf5c45e },
        { id: 'auffahrt', position: { x: -17, y: 0, z: -2 }, width: 5, length: 10, rise: 3, thickness: 0.24, yaw: 0, color: 0x6f9eaa },
    ],
    boxes: [
        { id: 'container-rot', position: { x: -10, y: 1.3, z: 3 }, size: { x: 4, y: 2.6, z: 7 }, yaw: -0.15, color: 0xde775d },
        { id: 'container-blau', position: { x: 11, y: 1.1, z: 9 }, size: { x: 4, y: 2.2, z: 6 }, yaw: 0.3, color: 0x537da8 },
        { id: 'kiste-links', position: { x: -7, y: 0.75, z: -10 }, size: { x: 2.5, y: 1.5, z: 2.5 }, yaw: 0.25, color: 0xf4d385 },
        { id: 'kiste-rechts', position: { x: 8, y: 0.9, z: -8 }, size: { x: 3, y: 1.8, z: 3 }, yaw: -0.2, color: 0xa1b278 },
        { id: 'kiste-hinten', position: { x: -6, y: 0.9, z: 19 }, size: { x: 3, y: 1.8, z: 3 }, yaw: 0, color: 0xf4d385 },
        { id: 'hochweg', position: { x: -17, y: 1.5, z: 7.5 }, size: { x: 5, y: 3, z: 9 }, yaw: 0, color: 0x6f9eaa },
    ],
    itemSpawns: [
        { x: 0, y: 0, z: -12 }, { x: 16, y: 0, z: -4 }, { x: -17, y: 0, z: -10 },
        { x: -17, y: 3, z: 9 }, { x: 1, y: 0, z: 18 }, { x: 17, y: 0, z: 25 }, { x: -16, y: 0, z: 22 },
    ],
    waypoints: [
        { id: 'start', position: { x: 0, y: 0, z: -18 }, neighbors: ['west-start', 'east-start', 'mitte-vorn'] },
        { id: 'west-start', position: { x: -17, y: 0, z: -18 }, neighbors: ['start', 'rampe-unten'] },
        { id: 'east-start', position: { x: 15, y: 0, z: -16 }, neighbors: ['start', 'ost-vorn'] },
        { id: 'rampe-unten', position: { x: -17, y: 0, z: -8 }, neighbors: ['west-start', 'rampe-oben', 'mitte-vorn'] },
        { id: 'rampe-oben', position: { x: -17, y: 3, z: 3 }, neighbors: ['rampe-unten', 'hochweg'] },
        { id: 'hochweg', position: { x: -17, y: 3, z: 12 }, neighbors: ['rampe-oben', 'west-hinten'] },
        { id: 'west-hinten', position: { x: -17, y: 0, z: 20 }, neighbors: ['hochweg', 'hinten'] },
        { id: 'mitte-vorn', position: { x: -3, y: 0, z: -6 }, neighbors: ['start', 'rampe-unten', 'mitte-links', 'ost-vorn'] },
        { id: 'mitte-links', position: { x: -4, y: 0, z: 8 }, neighbors: ['mitte-vorn', 'mitte-hinten'] },
        { id: 'ost-vorn', position: { x: 18, y: 0, z: -3 }, neighbors: ['east-start', 'mitte-vorn', 'ost-mitte'] },
        { id: 'ost-mitte', position: { x: 18, y: 0, z: 15 }, neighbors: ['ost-vorn', 'ost-hinten'] },
        { id: 'ost-hinten', position: { x: 17, y: 0, z: 25 }, neighbors: ['ost-mitte', 'hinten'] },
        { id: 'mitte-hinten', position: { x: 2, y: 0, z: 15 }, neighbors: ['mitte-links', 'hinten'] },
        { id: 'hinten', position: { x: 1, y: 0, z: 25 }, neighbors: ['west-hinten', 'ost-hinten', 'mitte-hinten'] },
    ],
    spawns: [
        { position: { x: 0, y: 0, z: -18 }, heading: 0 },
        { position: { x: 13, y: 0, z: -16 }, heading: -Math.PI / 2 },
        { position: { x: -17, y: 0, z: 20 }, heading: Math.PI },
        { position: { x: 17, y: 0, z: 21 }, heading: Math.PI },
        { position: { x: -17, y: 0, z: -18 }, heading: 0 },
        { position: { x: 1, y: 0, z: 26 }, heading: Math.PI },
    ],
};
