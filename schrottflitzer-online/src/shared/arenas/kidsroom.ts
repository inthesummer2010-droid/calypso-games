import type { ArenaDefinition } from '../types.ts';

/**
 * Arena B: Riesiges Kinderzimmer – vergrößerte Spielfläche mit Bauklötzen,
 * Büchern als Rampen, zwei erhöhten Spielzeugbahn-Ebenen und freier Durchfahrt unter der Kommode.
 */
export const KIDSROOM_ARENA: ArenaDefinition = {
  id: 'kinderzimmer',
  name: 'Riesiges Kinderzimmer',
  ground: {
    id: 'zimmer-boden',
    position: { x: 0, y: -0.5, z: 0 },
    size: { x: 118, y: 1, z: 110 },
    yaw: 0,
    color: 0xd8c3a5,
  },
  bounds: { minX: -58, maxX: 58, minZ: -54, maxZ: 54 },
  dropEdges: [{ edge: 'maxZ', min: -5, max: 5 }],
  ramps: [
    // Westliche Holz-Spielzeugbahn (Ebene 1: y = 2.4) – zwei Buch-Rampen (Süd & Nord)
    {
      id: 'buch-rampe-west-sued',
      position: { x: -38, y: 0, z: -20 },
      width: 7,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: 0,
      color: 0xe63946,
    },
    {
      id: 'buch-rampe-west-nord',
      position: { x: -38, y: 0, z: 20 },
      width: 7,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: Math.PI,
      color: 0x457b9d,
    },
    // Südliche Bauklotz-Brücke (Ebene 1: y = 2.4) – zwei Buch-Rampen (West & Ost)
    {
      id: 'buch-rampe-sued-west',
      position: { x: -22, y: 0, z: 36 },
      width: 7,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: Math.PI / 2,
      color: 0xf94144,
    },
    {
      id: 'buch-rampe-sued-ost',
      position: { x: 14, y: 0, z: 36 },
      width: 7,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: -Math.PI / 2,
      color: 0x43aa8b,
    },
    // Östliche Buch-Ebene 1 (y = 2.4) – zwei Auffahrten vom Boden (Süd & West)
    {
      id: 'buch-rampe-ost-sued',
      position: { x: 38, y: 0, z: -31 },
      width: 8,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: 0,
      color: 0xf3722c,
    },
    {
      id: 'buch-rampe-ost-west',
      position: { x: 28, y: 0, z: -16 },
      width: 8,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: Math.PI / 2,
      color: 0x577590,
    },
    // Östliche Spielzeugbahn-Ebene 2 (y = 4.8) – verbunden über Schienenrampe ab Ebene 1 UND lange Buchrampe vom Boden
    {
      id: 'schiene-rampe-hoch',
      position: { x: 38, y: 2.4, z: 1 },
      width: 8,
      length: 16,
      rise: 2.4,
      thickness: 0.28,
      yaw: 0,
      color: 0xfcbf49,
    },
    {
      id: 'buch-rampe-ost-ebene2',
      position: { x: 21, y: 0, z: 17 },
      width: 7,
      length: 26,
      rise: 4.8,
      thickness: 0.28,
      yaw: Math.PI / 2,
      color: 0x90be6d,
    },
    // Zentrales Bilderbuch als Sprungschanze
    {
      id: 'bilderbuch-sprung',
      position: { x: -6, y: 0, z: -4 },
      width: 7,
      length: 11,
      rise: 2.8,
      thickness: 0.26,
      yaw: 0,
      color: 0xf8961e,
    },
  ],
  boxes: [
    // Fußleisten als Begrenzung
    { id: 'leiste-nord', position: { x: 0, y: 2, z: -54 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: 0x8d99ae },
    { id: 'leiste-sued-west', position: { x: -31.5, y: 2, z: 54 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 0x8d99ae },
    { id: 'leiste-sued-ost', position: { x: 31.5, y: 2, z: 54 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 0x8d99ae },
    { id: 'absturz-warnkante', position: { x: 0, y: 0.025, z: 52.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 0xffd43b },
    { id: 'absturz-pfosten--5', position: { x: -5, y: 0.8, z: 53.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xffd43b },
    { id: 'absturz-pfosten-5', position: { x: 5, y: 0.8, z: 53.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 0xffd43b },
    { id: 'leiste-west', position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 108 }, yaw: 0, color: 0x8d99ae },
    { id: 'leiste-ost', position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 108 }, yaw: 0, color: 0x8d99ae },

    // Erhöhte Spielzeugbahnen & Bücherstapel – Ebene 1 (Oberkante y = 2.4)
    { id: 'holz-bahn-west', position: { x: -38, y: 1.2, z: 0 }, size: { x: 7, y: 2.4, z: 28 }, yaw: 0, color: 0xe09f3e },
    { id: 'bauklotz-bruecke-sued', position: { x: -4, y: 1.2, z: 36 }, size: { x: 24, y: 2.4, z: 7 }, yaw: 0, color: 0x7209b7 },
    { id: 'buch-ebene-ost1', position: { x: 38, y: 1.2, z: -16 }, size: { x: 8, y: 2.4, z: 18 }, yaw: 0, color: 0x4ea8de },

    // Erhöhte Spielzeugbahn-Station – Ebene 2 (Oberkante y = 4.8)
    { id: 'spielzeug-ebene-ost2', position: { x: 38, y: 2.4, z: 17 }, size: { x: 8, y: 4.8, z: 16 }, yaw: 0, color: 0xf77f00 },

    // Bauklötze und Möbel mit breiten Durchfahrten
    { id: 'bauklotz-rot', position: { x: -16, y: 1.1, z: -20 }, size: { x: 4, y: 2.2, z: 4 }, yaw: 0.2, color: 0xef476f },
    { id: 'bauklotz-gelb', position: { x: 10, y: 1.1, z: -24 }, size: { x: 4.5, y: 2.2, z: 3.8 }, yaw: -0.15, color: 0xffd166 },
    { id: 'bauklotz-gruen', position: { x: -16, y: 1.1, z: 16 }, size: { x: 4, y: 2.2, z: 4 }, yaw: 0.35, color: 0x06d6a0 },
    { id: 'kommode-fuss-west', position: { x: -14, y: 1.6, z: -38 }, size: { x: 4, y: 3.2, z: 4 }, yaw: 0, color: 0x118ab2 },
    { id: 'kommode-fuss-ost', position: { x: 14, y: 1.6, z: -38 }, size: { x: 4, y: 3.2, z: 4 }, yaw: 0, color: 0x118ab2 },
    { id: 'spielkiste-mitte', position: { x: 10, y: 1.1, z: 2 }, size: { x: 4.2, y: 2.2, z: 5.5 }, yaw: 0.1, color: 0x8338ec },
  ],
  spawns: [
    { position: { x: 0, y: 0, z: -16 }, heading: 0 },
    { position: { x: 0, y: 0, z: 18 }, heading: Math.PI },
    { position: { x: -24, y: 0, z: -4 }, heading: 1.4 },
    { position: { x: 22, y: 0, z: -2 }, heading: -1.4 },
    { position: { x: -38, y: 0, z: -36 }, heading: 0.75 },
    { position: { x: 38, y: 0, z: -42 }, heading: -0.75 },
    { position: { x: -38, y: 0, z: 34 }, heading: 2.3 },
    { position: { x: 28, y: 0, z: 36 }, heading: -2.4 },
  ],
};

export const KIDSROOM_WAYPOINTS: { id: string; position: { x: number; y: number; z: number }; links: string[] }[] = [
  // Zentrale Boden-Wegpunkte
  { id: 'wp-zimmer-mitte', position: { x: 0, y: 0, z: 12 }, links: ['wp-zimmer-sued', 'wp-west-nord', 'wp-rampe-ebene2-fuss', 'wp-zimmer-west'] },
  { id: 'wp-zimmer-sued', position: { x: 0, y: 0, z: -16 }, links: ['wp-zimmer-mitte', 'wp-zimmer-west', 'wp-zimmer-ost', 'wp-kommode-vorn'] },
  { id: 'wp-zimmer-west', position: { x: -24, y: 0, z: -4 }, links: ['wp-zimmer-sued', 'wp-zimmer-mitte', 'wp-west-sued', 'wp-west-nord'] },
  { id: 'wp-zimmer-ost', position: { x: 16, y: 0, z: -16 }, links: ['wp-zimmer-sued', 'wp-ost-sued', 'wp-rampe-ost1-west-fuss'] },

  // Kommoden-Durchfahrt (geradeaus von z=-28 durch die Kommode bei z=-38 nach z=-46)
  { id: 'wp-kommode-vorn', position: { x: 0, y: 0, z: -28 }, links: ['wp-zimmer-sued', 'wp-kommode-durchfahrt'] },
  { id: 'wp-kommode-durchfahrt', position: { x: 0, y: 0, z: -38 }, links: ['wp-kommode-vorn', 'wp-kommode-hinten'] },
  { id: 'wp-kommode-hinten', position: { x: 0, y: 0, z: -46 }, links: ['wp-kommode-durchfahrt', 'wp-west-sued-hinten', 'wp-ost-sued-hinten'] },
  { id: 'wp-west-sued-hinten', position: { x: -26, y: 0, z: -46 }, links: ['wp-kommode-hinten', 'wp-west-sued', 'wp-zimmer-sw'] },
  { id: 'wp-ost-sued-hinten', position: { x: 26, y: 0, z: -46 }, links: ['wp-kommode-hinten', 'wp-ost-sued', 'wp-zimmer-so'] },

  // Flanken im Süden und Norden
  { id: 'wp-west-sued', position: { x: -26, y: 0, z: -36 }, links: ['wp-zimmer-west', 'wp-west-sued-hinten'] },
  { id: 'wp-ost-sued', position: { x: 26, y: 0, z: -36 }, links: ['wp-zimmer-ost', 'wp-ost-sued-hinten'] },
  { id: 'wp-west-nord', position: { x: -24, y: 0, z: 24 }, links: ['wp-zimmer-mitte', 'wp-zimmer-west', 'wp-zimmer-nw'] },

  // Ecken und Rampenfüße
  { id: 'wp-zimmer-sw', position: { x: -38, y: 0, z: -28 }, links: ['wp-west-sued-hinten', 'wp-rampe-west-s-oben'] },
  { id: 'wp-zimmer-so', position: { x: 38, y: 0, z: -42 }, links: ['wp-ost-sued-hinten', 'wp-rampe-ost1-sued-oben', 'wp-ost-s-ecke'] },
  { id: 'wp-ost-s-ecke', position: { x: 48, y: 0, z: -42 }, links: ['wp-zimmer-so', 'wp-ost-aussen-sued'] },
  { id: 'wp-ost-aussen-sued', position: { x: 48, y: 0, z: -24 }, links: ['wp-ost-s-ecke', 'wp-ost-aussen-mitte'] },
  { id: 'wp-ost-aussen-mitte', position: { x: 48, y: 0, z: 0 }, links: ['wp-ost-aussen-sued', 'wp-ost-aussen-nord'] },
  { id: 'wp-ost-aussen-nord', position: { x: 48, y: 0, z: 24 }, links: ['wp-ost-aussen-mitte', 'wp-zimmer-no'] },
  { id: 'wp-zimmer-nw', position: { x: -38, y: 0, z: 28 }, links: ['wp-west-nord', 'wp-rampe-west-n-oben', 'wp-rampe-sued-w-fuss'] },
  { id: 'wp-rampe-sued-w-fuss', position: { x: -30, y: 0, z: 36 }, links: ['wp-zimmer-nw', 'wp-rampe-sued-w-oben'] },
  { id: 'wp-zimmer-no', position: { x: 24, y: 0, z: 36 }, links: ['wp-ost-aussen-nord', 'wp-rampe-sued-o-oben'] },
  { id: 'wp-rampe-ost1-west-fuss', position: { x: 20, y: 0, z: -16 }, links: ['wp-zimmer-ost', 'wp-rampe-ost1-west-oben'] },

  // Westliche Holzbahn (Ebene 1: y = 2.4)
  { id: 'wp-rampe-west-s-oben', position: { x: -38, y: 2.4, z: -14 }, links: ['wp-zimmer-sw', 'wp-holzbahn-west'] },
  { id: 'wp-holzbahn-west', position: { x: -38, y: 2.4, z: 0 }, links: ['wp-rampe-west-s-oben', 'wp-rampe-west-n-oben'] },
  { id: 'wp-rampe-west-n-oben', position: { x: -38, y: 2.4, z: 14 }, links: ['wp-holzbahn-west', 'wp-zimmer-nw'] },

  // Südliche Bauklotz-Brücke (Ebene 1: y = 2.4)
  { id: 'wp-rampe-sued-w-oben', position: { x: -16, y: 2.4, z: 36 }, links: ['wp-rampe-sued-w-fuss', 'wp-bruecke-sued'] },
  { id: 'wp-bruecke-sued', position: { x: -4, y: 2.4, z: 36 }, links: ['wp-rampe-sued-w-oben', 'wp-rampe-sued-o-oben'] },
  { id: 'wp-rampe-sued-o-oben', position: { x: 8, y: 2.4, z: 36 }, links: ['wp-bruecke-sued', 'wp-zimmer-no'] },

  // Östliche Ebenen 1 (y = 2.4) und 2 (y = 4.8)
  { id: 'wp-rampe-ost1-sued-oben', position: { x: 38, y: 2.4, z: -25 }, links: ['wp-zimmer-so', 'wp-ebene-ost1'] },
  { id: 'wp-rampe-ost1-west-oben', position: { x: 34, y: 2.4, z: -16 }, links: ['wp-rampe-ost1-west-fuss', 'wp-ebene-ost1'] },
  { id: 'wp-ebene-ost1', position: { x: 38, y: 2.4, z: -16 }, links: ['wp-rampe-ost1-sued-oben', 'wp-rampe-ost1-west-oben', 'wp-schiene-rampe'] },
  { id: 'wp-schiene-rampe', position: { x: 38, y: 4.8, z: 9 }, links: ['wp-ebene-ost1', 'wp-ebene-ost2'] },
  { id: 'wp-ebene-ost2', position: { x: 38, y: 4.8, z: 17 }, links: ['wp-schiene-rampe', 'wp-rampe-ebene2-oben'] },
  { id: 'wp-rampe-ebene2-oben', position: { x: 34, y: 4.8, z: 17 }, links: ['wp-ebene-ost2', 'wp-rampe-ebene2-fuss'] },
  { id: 'wp-rampe-ebene2-fuss', position: { x: 6, y: 0, z: 17 }, links: ['wp-rampe-ebene2-oben', 'wp-zimmer-mitte'] },
];

export const KIDSROOM_CRATES: { x: number; y: number; z: number }[] = [
  { x: 0, y: 0, z: 0 },
  { x: 0, y: 0, z: 14 },
  { x: 0, y: 0, z: 26 },
  { x: -4, y: 2.4, z: 36 },
  { x: 0, y: 0, z: -14 },
  { x: 0, y: 0, z: -26 },
  { x: 0, y: 0, z: -38 },
  { x: -14, y: 0, z: 0 },
  { x: -26, y: 0, z: 0 },
  { x: -38, y: 2.4, z: 0 },
  { x: 14, y: 0, z: 0 },
  { x: 28, y: 1.2, z: -16 },
  { x: 38, y: 2.4, z: -16 },
  { x: 38, y: 4.8, z: 17 },
  { x: 21, y: 2.4, z: 17 },
  { x: 5, y: 0, z: 17 },
];

export const KIDSROOM_DECOR: { kind: string; position: { x: number; y: number; z: number }; yaw: number; scale: number }[] = [
  // Rand-Dekoration
  { kind: 'teddy', position: { x: -50, y: 0, z: -46 }, yaw: 0.7, scale: 1.6 },
  { kind: 'teddy', position: { x: 50, y: 0, z: 46 }, yaw: -2.3, scale: 1.6 },
  { kind: 'block', position: { x: -50, y: 0, z: 16 }, yaw: 0.3, scale: 1.3 },
  { kind: 'block', position: { x: 53, y: 0, z: -28 }, yaw: -0.5, scale: 1.3 },
  { kind: 'book', position: { x: -50, y: 0, z: -16 }, yaw: 1.2, scale: 1.4 },
  { kind: 'book', position: { x: 16, y: 0, z: 48 }, yaw: 0.1, scale: 1.3 },
  { kind: 'lamp', position: { x: -36, y: 0, z: -50 }, yaw: 0, scale: 1.3 },
  { kind: 'lamp', position: { x: 36, y: 0, z: -50 }, yaw: 0, scale: 1.3 },
  { kind: 'lamp', position: { x: -36, y: 0, z: 50 }, yaw: Math.PI, scale: 1.3 },
  { kind: 'lamp', position: { x: 36, y: 0, z: 50 }, yaw: Math.PI, scale: 1.3 },
];
