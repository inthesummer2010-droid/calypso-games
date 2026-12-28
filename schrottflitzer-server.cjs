"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// server/hub-entry.ts
var hub_entry_exports = {};
__export(hub_entry_exports, {
  attachRoomServer: () => attachRoomServer,
  startServer: () => startServer
});
module.exports = __toCommonJS(hub_entry_exports);

// server/roomServer.ts
var import_ws = require("ws");

// src/shared/config.ts
var CONFIG = {
  simulation: { hz: 60, dt: 1 / 60, maxFrameTime: 0.15, maxCatchUpSteps: 5 },
  car: {
    radius: 0.86,
    halfHeight: 0.54,
    rideHeight: 0.58,
    acceleration: 15,
    brakeDeceleration: 24,
    reverseAcceleration: 8,
    maxForwardSpeed: 13.5,
    maxReverseSpeed: 6,
    rollingDrag: 0.48,
    grip: 14,
    driftGrip: 4.2,
    steerRate: 2.05,
    driftSteerMultiplier: 1.5,
    steerFullSpeed: 4,
    highSpeedSteerMultiplier: 0.72,
    steeringResponse: 14,
    highSpeedSteeringResponse: 7,
    airSteer: 0.18,
    airAcceleration: 0.18,
    restitution: 0,
    carRestitution: 0.45,
    maxStepHeight: 0.28,
    surfaceDetachSpeed: 0.5,
    ramCreditImpulse: 1,
    spawnClearance: 3,
    resetDelay: 1.5,
    resetCancelDistance: 0.85,
    stuckSeconds: 4,
    stuckDistance: 0.65,
    stuckMinThrottle: 0.4,
    flipAngle: Math.PI * 0.6,
    autoRightSeconds: 1.2,
    rightingRate: 7,
    impactRollThreshold: 12,
    impactRoll: 0.14,
    orientationDamping: 2.5
  },
  world: { gravity: 23, fallResetY: -12, outOfBoundsMargin: 4, collisionPasses: 4, collisionTravel: 0.14, contactEpsilon: 1e-4 },
  match: { duration: 180, maxPlayers: 4, minPlayers: 2, countdown: 3, respawnDelay: 3, spawnProtection: 2.5, creditWindow: 6, maxHealth: 100, pointsPerKill: 1 },
  /** Waffenwerte liegen zentral in src/shared/weapons.ts; hier nur die Frost-Wirkung auf die Fahrphysik. */
  items: {
    frost: { speedMultiplier: 0.55, accelerationMultiplier: 0.7 }
  },
  combat: { maxEvents: 128, explosionMinimumScale: 0.08, verticalKnockback: 0.25, projectileClearance: 0.06 },
  bot: { visionRange: 36, dangerMargin: 3, waypointReach: 2.7, turnGain: 1.7, sharpTurn: 0.8, cruiseSpeed: 12, cornerSpeed: 5, approachMinSpeed: 3.5, approachGain: 1.8, throttleGain: 0.5, reverseAngle: 2.2, reverseRange: 5, reverseThrottle: 0.7, unstuckAfter: 1.4, unstuckDuration: 1, movementThreshold: 0.8, attackCone: 0.24, gloveRange: 3.5, mineRange: 8, mineRearAngle: Math.PI * 0.65, shieldThreatRange: 15, shieldHealth: 65, replanSeconds: 0.6, clearance: 1.15 },
  effects: { maxPuffs: 72, puffsPerExplosion: 12, puffLifetime: 0.75 },
  progress: { pointsPerMatch: 1, pointsPerUnlock: 3 },
  network: { port: 8787, maxPayload: 4096, maxMessagesPerSecond: 90, snapshotHz: 20, heartbeatIntervalMs: 1e4, lobbyIdleMs: 6e4, maxRooms: 256, maxConnections: 1024, roomCodeAttempts: 1e3 },
  render: {
    maxPixelRatio: 1.5,
    cameraDistance: 10,
    cameraHeight: 6.5,
    cameraLookAhead: 1.5,
    cameraLookHeight: 0.9,
    cameraSmoothing: 9,
    cameraReleaseSmoothing: 6,
    cameraYawSmoothing: 5,
    cameraTeleportDistance: 16,
    cameraNear: 0.08,
    cameraFar: 240,
    cameraFov: 58,
    cameraMaxDelta: 0.05,
    cameraClearance: 0.8,
    cameraRadius: 0.35,
    shadowExtent: 38,
    shadowFar: 180,
    bodyRoll: 0.09,
    bodyPitch: 0.045,
    wheelRadius: 0.32,
    velocityLookAhead: 0.22,
    animationSmoothing: 12
  }
};

// src/shared/fixedStep.ts
var FixedStepper = class {
  accumulator = 0;
  advance(frameSeconds, step) {
    const { dt, maxFrameTime, maxCatchUpSteps } = CONFIG.simulation;
    this.accumulator += Math.max(0, Math.min(Number.isFinite(frameSeconds) ? frameSeconds : 0, maxFrameTime));
    let steps = 0;
    while (this.accumulator + Number.EPSILON * 16 >= dt && steps < maxCatchUpSteps) {
      step();
      this.accumulator = Math.max(0, this.accumulator - dt);
      steps++;
    }
    if (this.accumulator >= dt) this.accumulator %= dt;
    return { alpha: this.accumulator / dt, steps };
  }
  reset() {
    this.accumulator = 0;
  }
};

// src/shared/arenas/test.ts
var TEST_ARENA = {
  id: "fahrtest",
  name: "Testarena",
  ground: { id: "boden", position: { x: 0, y: -0.5, z: 4 }, size: { x: 48, y: 1, z: 64 }, yaw: 0, color: 8366754 },
  // Der Boden endet vor der hinteren Begrenzung: hier sind echte Abstürze testbar.
  bounds: { minX: -24, maxX: 24, minZ: -28, maxZ: 41 },
  ramps: [
    { id: "sprungrampe", position: { x: 0, y: 0, z: 3 }, width: 6, length: 10, rise: 3.6, thickness: 0.24, yaw: 0, color: 16106590 },
    { id: "auffahrt", position: { x: -17, y: 0, z: -2 }, width: 5, length: 10, rise: 3, thickness: 0.24, yaw: 0, color: 7315114 }
  ],
  boxes: [
    { id: "container-rot", position: { x: -10, y: 1.3, z: 3 }, size: { x: 4, y: 2.6, z: 7 }, yaw: -0.15, color: 14579549 },
    { id: "container-blau", position: { x: 11, y: 1.1, z: 9 }, size: { x: 4, y: 2.2, z: 6 }, yaw: 0.3, color: 5471656 },
    { id: "kiste-links", position: { x: -7, y: 0.75, z: -10 }, size: { x: 2.5, y: 1.5, z: 2.5 }, yaw: 0.25, color: 16044933 },
    { id: "kiste-rechts", position: { x: 8, y: 0.9, z: -8 }, size: { x: 3, y: 1.8, z: 3 }, yaw: -0.2, color: 10596984 },
    { id: "kiste-hinten", position: { x: -6, y: 0.9, z: 19 }, size: { x: 3, y: 1.8, z: 3 }, yaw: 0, color: 16044933 },
    { id: "hochweg", position: { x: -17, y: 1.5, z: 7.5 }, size: { x: 5, y: 3, z: 9 }, yaw: 0, color: 7315114 }
  ],
  itemSpawns: [
    { x: 0, y: 0, z: -12 },
    { x: 16, y: 0, z: -4 },
    { x: -17, y: 0, z: -10 },
    { x: -17, y: 3, z: 9 },
    { x: 1, y: 0, z: 18 },
    { x: 17, y: 0, z: 25 },
    { x: -16, y: 0, z: 22 }
  ],
  waypoints: [
    { id: "start", position: { x: 0, y: 0, z: -18 }, neighbors: ["west-start", "east-start", "mitte-vorn"] },
    { id: "west-start", position: { x: -17, y: 0, z: -18 }, neighbors: ["start", "rampe-unten"] },
    { id: "east-start", position: { x: 15, y: 0, z: -16 }, neighbors: ["start", "ost-vorn"] },
    { id: "rampe-unten", position: { x: -17, y: 0, z: -8 }, neighbors: ["west-start", "rampe-oben", "mitte-vorn"] },
    { id: "rampe-oben", position: { x: -17, y: 3, z: 3 }, neighbors: ["rampe-unten", "hochweg"] },
    { id: "hochweg", position: { x: -17, y: 3, z: 12 }, neighbors: ["rampe-oben", "west-hinten"] },
    { id: "west-hinten", position: { x: -17, y: 0, z: 20 }, neighbors: ["hochweg", "hinten"] },
    { id: "mitte-vorn", position: { x: -3, y: 0, z: -6 }, neighbors: ["start", "rampe-unten", "mitte-links", "ost-vorn"] },
    { id: "mitte-links", position: { x: -4, y: 0, z: 8 }, neighbors: ["mitte-vorn", "mitte-hinten"] },
    { id: "ost-vorn", position: { x: 18, y: 0, z: -3 }, neighbors: ["east-start", "mitte-vorn", "ost-mitte"] },
    { id: "ost-mitte", position: { x: 18, y: 0, z: 15 }, neighbors: ["ost-vorn", "ost-hinten"] },
    { id: "ost-hinten", position: { x: 17, y: 0, z: 25 }, neighbors: ["ost-mitte", "hinten"] },
    { id: "mitte-hinten", position: { x: 2, y: 0, z: 15 }, neighbors: ["mitte-links", "hinten"] },
    { id: "hinten", position: { x: 1, y: 0, z: 25 }, neighbors: ["west-hinten", "ost-hinten", "mitte-hinten"] }
  ],
  spawns: [
    { position: { x: 0, y: 0, z: -18 }, heading: 0 },
    { position: { x: 13, y: 0, z: -16 }, heading: -Math.PI / 2 },
    { position: { x: -17, y: 0, z: 20 }, heading: Math.PI },
    { position: { x: 17, y: 0, z: 21 }, heading: Math.PI },
    { position: { x: -17, y: 0, z: -18 }, heading: 0 },
    { position: { x: 1, y: 0, z: 26 }, heading: Math.PI }
  ]
};

// src/shared/arenas/decorColliders.ts
var DECOR_COLLIDERS = {
  crane: { size: [2.4, 9, 2.4], offset: [0, 0] },
  container: { size: [3.52, 2.8, 7.1], offset: [0, 0] },
  tireStack: { size: [2.9, 1.9, 2.9], offset: [0, 0] },
  lamp: { size: [0.5, 6, 0.5], offset: [0, 0] },
  teddy: { size: [4.1, 4.8, 3.4], offset: [0, 0.2] },
  block: { size: [2.4, 2.75, 2.5], offset: [0, 0] },
  // Höhe folgt dem sichtbaren Buchregal (nicht mehr der flachen Buch-Kulisse).
  book: { size: [3.3, 4.2, 4], offset: [-0.02, 0] },
  machine: { size: [3.4, 4.7, 4.8], offset: [0.05, 0] },
  hochhaus: { size: [6.4, 10.8, 7.4], offset: [0, 0] },
  neonreklame: { size: [0.7, 6.4, 0.7], offset: [0, 0] },
  strassenlaterne: { size: [0.6, 6.2, 0.6], offset: [0, 0] },
  felsen: { size: [4.8, 3.8, 4.8], offset: [0, 0] },
  eiszapfen: { size: [5.6, 6.4, 4.4], offset: [0, 0] },
  vulkankegel: { size: [6.8, 5.4, 6.8], offset: [0, 0] },
  kristall: { size: [3.2, 5.2, 3.2], offset: [0, 0] }
};
function decorSpecFor(item) {
  if (item.kind === "teddy" && item.position.x > 0) return { size: [4.1, 2.4, 3.4], offset: [0, 0.2] };
  return DECOR_COLLIDERS[item.kind];
}
function decorColliderBoxes(decor) {
  const boxes = [];
  decor.forEach((item, index) => {
    const spec = decorSpecFor(item);
    if (!spec) return;
    const s = item.scale;
    const [ox, oz] = spec.offset;
    const c = Math.cos(item.yaw), sn = Math.sin(item.yaw);
    const wx = (ox * c + oz * sn) * s, wz = (-ox * sn + oz * c) * s;
    boxes.push({
      id: `dekor-${item.kind}-${index}`,
      position: { x: item.position.x + wx, y: item.position.y + spec.size[1] * s / 2, z: item.position.z + wz },
      size: { x: spec.size[0] * s, y: spec.size[1] * s, z: spec.size[2] * s },
      yaw: item.yaw,
      color: 16711935,
      collisionOnly: true
    });
  });
  return boxes;
}

// src/shared/arenas/gadgetLayouts.ts
var towardCenter = (x, z) => Math.atan2(-x, -z);
var g = (id, kind, x, z, extra = {}, y = 0) => ({ id, kind, position: { x, y, z }, yaw: 0, ...extra });
var GADGET_LAYOUTS = {
  schrottplatz: [
    g("sp-boost-w", "boost", -28, -46, { size: { x: 3.2, z: 5 } }),
    g("sp-boost-o", "boost", 28, -46, { size: { x: 3.2, z: 5 } }),
    g("sp-tele-w", "teleporter", -16, -44, { radius: 1.8, link: "sp-tele-o", yaw: towardCenter(-16, -44) }),
    g("sp-tele-o", "teleporter", 16, -44, { radius: 1.8, link: "sp-tele-w", yaw: towardCenter(16, -44) }),
    g("sp-magnet-w", "magnet", -26, 10, { radius: 6 }),
    g("sp-magnet-o", "magnet", 26, 10, { radius: 6 }),
    g("sp-drehbalken", "drehbalken", -10, -10, { radius: 4.6 }),
    g("sp-oel", "oel", 8, 8, { radius: 3.4 }),
    g("sp-feder-w", "sprungfeder", -8, 24, { size: { x: 3, z: 3 } }),
    g("sp-feder-o", "sprungfeder", 8, 24, { size: { x: 3, z: 3 } }),
    g("sp-schieber-w", "schieber", -26, -20, { size: { x: 2.4, z: 2.4 } }),
    g("sp-schieber-o", "schieber", 26, -20, { size: { x: 2.4, z: 2.4 }, phase: Math.PI })
  ],
  kinderzimmer: [
    g("kz-flipper-w", "flipper", -24, -30, { radius: 1.4 }),
    g("kz-flipper-o", "flipper", 24, -30, { radius: 1.4 }),
    g("kz-drehscheibe", "drehscheibe", 12, -12, { radius: 4.4 }),
    g("kz-konfetti-w", "konfetti", -26, -42, { size: { x: 4, z: 7 }, yaw: towardCenter(-26, -42) }),
    g("kz-konfetti-o", "konfetti", 26, -44, { size: { x: 4, z: 7 }, yaw: towardCenter(26, -44), phase: 3 }),
    g("kz-lade", "ladestation", -26, 10, { size: { x: 4, z: 4 } }),
    g("kz-ring-w", "turboring", -26, 22, { radius: 2.4 }, 1.4),
    g("kz-ring-m", "turboring", -10, 24, { radius: 2.4, yaw: Math.PI / 2 }, 1.4),
    g("kz-pfuetze", "pfuetze", -8, 10, { radius: 3.4 }),
    g("kz-feder", "sprungfeder", 42, 36, { size: { x: 3, z: 3 } }),
    g("kz-antigrav", "antigrav", -10, -28, { radius: 2.6 }),
    g("kz-holo", "holoschild", -48, 42, { text: "SPIELZEIT!", yaw: towardCenter(-48, 42) })
  ],
  werkstatt: [
    g("ws-fan-w", "ventilator", -12, -26, { size: { x: 4, z: 8 }, yaw: Math.PI / 2 }),
    g("ws-fan-o", "ventilator", 10, -26, { size: { x: 4, z: 8 }, yaw: -Math.PI / 2 }),
    g("ws-tele-a1", "teleporter", -48, -46, { radius: 1.8, link: "ws-tele-a2", yaw: towardCenter(-48, -46) }),
    g("ws-tele-a2", "teleporter", 46, 46, { radius: 1.8, link: "ws-tele-a1", yaw: towardCenter(46, 46) }),
    g("ws-tele-b1", "teleporter", -48, 44, { radius: 1.8, link: "ws-tele-b2", yaw: towardCenter(-48, 44) }),
    g("ws-tele-b2", "teleporter", 46, -46, { radius: 1.8, link: "ws-tele-b1", yaw: towardCenter(46, -46) }),
    g("ws-boost-w", "boost", -12, 12, { size: { x: 3.2, z: 5 } }),
    g("ws-boost-o", "boost", 12, 12, { size: { x: 3.2, z: 5 } }),
    g("ws-schild-w", "schildkuppel", -12, 26, { radius: 2.2 }),
    g("ws-schild-o", "schildkuppel", 12, 26, { radius: 2.2 }),
    g("ws-teer", "teer", -10, -14, { radius: 3 }),
    g("ws-geysir", "frostgeysir", 10, -14, { radius: 2.6 }),
    g("ws-lade", "ladestation", -28, -28, { size: { x: 4, z: 4 } }),
    g("ws-holo", "holoschild", 48, 34, { text: "NEON-ZONE", yaw: towardCenter(48, 34) })
  ]
};
var portal = (id, kind, x, z, yaw, target, text) => ({ id, kind, position: { x, y: 0, z }, yaw, size: { x: 6, z: 4 }, link: target, text });
var PORTAL_LAYOUTS = {
  schrottplatz: [
    portal("sp-portal-neon", "tunnel", -30, 50, Math.PI, "neonstadt", "TUNNEL \u2192 NEON-STADT"),
    portal("sp-portal-werk", "tunnel", 30, 50, Math.PI, "werkstatt", "TUNNEL \u2192 WERKSTATT")
  ],
  neonstadt: [
    portal("ns-portal-schrott", "tunnel", -34, -50, 0, "schrottplatz", "TUNNEL \u2192 SCHROTTPLATZ"),
    portal("ns-portal-vulkan", "tiefgarage", 34, -50, 0, "vulkan", "TIEFGARAGE \u2193 VULKAN")
  ],
  vulkan: [
    portal("vu-portal-neon", "tiefgarage", -24, -50, 0, "neonstadt", "TIEFGARAGE \u2193 NEON-STADT"),
    portal("vu-portal-weltall", "himmelstor", 24, 50, Math.PI, "weltall", "HIMMELSSCHANZE \u2191 WELTALL")
  ],
  kinderzimmer: [
    // 16 m Abstand: Schilder überlappen nicht, ankommende Karts stehen nicht vor dem Nachbartor.
    // (x = ±14 ginge nicht: dort stehen die Kommodenfüße direkt vor der Ausfahrt.)
    portal("kz-portal-werk", "tiefgarage", -4.5, -48, 0, "werkstatt", "TIEFGARAGE \u2193 WERKSTATT"),
    portal("kz-portal-weltall", "himmelstor", 4.5, -48, 0, "weltall", "HIMMELSSCHANZE \u2191 WELTALL")
  ],
  werkstatt: [
    portal("ws-portal-kinder", "tiefgarage", -30, -48, 0, "kinderzimmer", "TIEFGARAGE \u2193 KINDERZIMMER"),
    portal("ws-portal-schrott", "tunnel", 30, 48, Math.PI, "schrottplatz", "TUNNEL \u2192 SCHROTTPLATZ")
  ],
  weltall: [
    portal("wa-portal-kinder", "tunnel", -24, 50, Math.PI, "kinderzimmer", "WURMLOCH \u2192 KINDERZIMMER"),
    portal("wa-portal-vulkan", "himmelstor", 24, 50, Math.PI, "vulkan", "STERNENTOR \u2193 VULKAN")
  ]
};

// src/shared/arenas/junkyard.ts
var D = Math.PI / 4;
var JUNKYARD_TERRAIN = {
  waves: [
    { amplitude: 0.02, wavelength: 41, direction: 0.6 },
    { amplitude: 0.01, wavelength: 31, direction: 2.2, phase: 1 }
  ],
  hills: [
    // Dünenrücken vor den Containerbrücken
    { x: -34, z: 39, radius: 2.6, length: 4.2, yaw: D, height: 0.18 },
    { x: 34, z: 39, radius: 2.6, length: 4.2, yaw: 3 * D, height: 0.18 },
    // Mitte Süd: Rücken und Mulden zwischen den Containern
    { x: -9, z: -33, radius: 2.1, length: 4.2, yaw: 0.39, height: 0.15 },
    { x: 9, z: -33, radius: 2.1, length: 4.2, yaw: 2.75, height: -0.15 },
    { x: 9, z: -20, radius: 2.2, length: 3.8, yaw: 3 * D, height: -0.09 },
    { x: -27, z: -11, radius: 2.1, length: 3.7, yaw: 3 * D, height: -0.15 },
    { x: 27, z: -11, radius: 2.1, length: 3.7, yaw: D, height: 0.13 },
    // Außengassen West/Ost
    { x: -49, z: -17, radius: 2.1, length: 3.7, yaw: D, height: 0.13 },
    { x: 49, z: -17, radius: 2.1, length: 3.7, yaw: 0.39, height: 0.15 },
    { x: -49, z: -10, radius: 2.1, length: 3.7, yaw: D, height: 0.11 },
    { x: 49, z: -10, radius: 2.1, length: 3.7, yaw: D, height: -0.12 },
    { x: -49, z: 10, radius: 2.1, length: 3.7, yaw: D, height: 0.15 },
    { x: 49, z: 10, radius: 2.1, length: 3.7, yaw: D, height: 0.15 },
    { x: -49, z: 17, radius: 2.1, length: 3.7, yaw: D, height: -0.13 },
    { x: 49, z: 17, radius: 2.1, length: 3.7, yaw: 3 * D, height: 0.13 },
    { x: -49, z: 46, radius: 2.1, length: 3.7, yaw: D, height: 0.15 },
    { x: 44, z: -47, radius: 2.1, length: 3.7, yaw: 3 * D, height: 0.15 }
  ],
  rim: { height: 0.45, width: 10, blend: 16 }
};
var JUNKYARD_ARENA = {
  id: "schrottplatz",
  name: "Bunter Schrottplatz",
  ground: {
    id: "schrott-boden",
    position: { x: 0, y: -0.5, z: 0 },
    size: { x: 118, y: 1, z: 114 },
    yaw: 0,
    color: 8887938
  },
  bounds: { minX: -58, maxX: 58, minZ: -56, maxZ: 56 },
  dropEdges: [{ edge: "maxZ", min: -5, max: 5 }],
  ramps: [
    // Westlicher Hochweg (Höhe 3.0) – zwei Auffahrten (Süd & Nord)
    {
      id: "rampe-west-sued",
      position: { x: -38, y: 0, z: -20 },
      width: 7,
      length: 12,
      rise: 3,
      thickness: 0.28,
      yaw: 0,
      color: 15382093
    },
    {
      id: "rampe-west-nord",
      position: { x: -38, y: 0, z: 20 },
      width: 7,
      length: 12,
      rise: 3,
      thickness: 0.28,
      yaw: Math.PI,
      color: 15382093
    },
    // Östlicher Hochweg (Höhe 3.0) – zwei Auffahrten (Süd & Nord)
    {
      id: "rampe-ost-sued",
      position: { x: 38, y: 0, z: -20 },
      width: 7,
      length: 12,
      rise: 3,
      thickness: 0.28,
      yaw: 0,
      color: 15382093
    },
    {
      id: "rampe-ost-nord",
      position: { x: 38, y: 0, z: 20 },
      width: 7,
      length: 12,
      rise: 3,
      thickness: 0.28,
      yaw: Math.PI,
      color: 15382093
    },
    // Nördliche Containerbrücke (Höhe 3.0) – zwei Auffahrten (West & Ost)
    {
      id: "rampe-nord-west",
      position: { x: -19, y: 0, z: 38 },
      width: 7,
      length: 12,
      rise: 3,
      thickness: 0.28,
      yaw: Math.PI / 2,
      color: 6992025
    },
    {
      id: "rampe-nord-ost",
      position: { x: 19, y: 0, z: 38 },
      width: 7,
      length: 12,
      rise: 3,
      thickness: 0.28,
      yaw: -Math.PI / 2,
      color: 6992025
    },
    // Zentrale Metall-Sprungrampen mit freien Landezonen
    {
      id: "sprung-mitte-nord",
      position: { x: -8, y: 0, z: 6 },
      width: 7,
      length: 11,
      rise: 3.2,
      thickness: 0.28,
      yaw: 0,
      color: 16032353
    },
    {
      id: "sprung-mitte-sued",
      position: { x: 8, y: 0, z: -6 },
      width: 7,
      length: 11,
      rise: 3.2,
      thickness: 0.28,
      yaw: Math.PI,
      color: 16032353
    }
  ],
  boxes: [
    // Umlaufende Begrenzungsmauern (mindestens 2m dick gegen Tunneling)
    { id: "wand-nord", position: { x: 0, y: 2, z: -56 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: 6056819 },
    { id: "wand-sued-west", position: { x: -31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 6056819 },
    { id: "wand-sued-ost", position: { x: 31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 6056819 },
    { id: "absturz-warnkante", position: { x: 0, y: 0.025, z: 54.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 16766011 },
    { id: "absturz-pfosten--5", position: { x: -5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16766011 },
    { id: "absturz-pfosten-5", position: { x: 5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16766011 },
    { id: "wand-west", position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 6056819 },
    { id: "wand-ost", position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 6056819 },
    // Erhöhte Fahrwege (Oberkante y = 3.0, nahtlos an Rampen)
    { id: "hochweg-west", position: { x: -38, y: 1.5, z: 0 }, size: { x: 7, y: 3, z: 28 }, yaw: 0, color: 14248771 },
    { id: "hochweg-ost", position: { x: 38, y: 1.5, z: 0 }, size: { x: 7, y: 3, z: 28 }, yaw: 0, color: 3903141 },
    { id: "hochweg-nord", position: { x: 0, y: 1.5, z: 38 }, size: { x: 26, y: 3, z: 7 }, yaw: 0, color: 7052920 },
    // Container (plausible Maße ~4.2x2.8x8.5 m) mit viel Freiraum rundherum
    { id: "container-rot", position: { x: -18, y: 1.4, z: -28 }, size: { x: 4.2, y: 2.8, z: 8.5 }, yaw: 0.16, color: 15167313 },
    { id: "container-gelb", position: { x: 18, y: 1.4, z: -28 }, size: { x: 4.2, y: 2.8, z: 8.5 }, yaw: -0.16, color: 15320170 },
    { id: "container-tuerkis", position: { x: 0, y: 1.4, z: -42 }, size: { x: 9.5, y: 2.8, z: 4.2 }, yaw: 0, color: 2792847 },
    { id: "container-blau", position: { x: -18, y: 1.4, z: 20 }, size: { x: 4.2, y: 2.8, z: 8.5 }, yaw: -0.2, color: 2508371 },
    { id: "container-orange", position: { x: 18, y: 1.4, z: 20 }, size: { x: 4.2, y: 2.8, z: 8.5 }, yaw: 0.2, color: 16032353 },
    // Reifenstapel als Deckungsecken
    { id: "reifen-stapel-sw", position: { x: -20, y: 0.9, z: -4 }, size: { x: 3.4, y: 1.8, z: 3.4 }, yaw: 0.35, color: 4014171 },
    { id: "reifen-stapel-so", position: { x: 20, y: 0.9, z: -4 }, size: { x: 3.4, y: 1.8, z: 3.4 }, yaw: -0.3, color: 4014171 },
    { id: "reifen-stapel-nw", position: { x: -44, y: 0.9, z: -38 }, size: { x: 3.2, y: 1.8, z: 3.2 }, yaw: 0.2, color: 4869737 },
    { id: "reifen-stapel-no", position: { x: 44, y: 0.9, z: -38 }, size: { x: 3.2, y: 1.8, z: 3.2 }, yaw: -0.25, color: 4869737 },
    { id: "reifen-stapel-mitte-w", position: { x: -44, y: 0.9, z: 38 }, size: { x: 3.2, y: 1.8, z: 3.2 }, yaw: 0.1, color: 4869737 },
    { id: "reifen-stapel-mitte-o", position: { x: 44, y: 0.9, z: 38 }, size: { x: 3.2, y: 1.8, z: 3.2 }, yaw: -0.1, color: 4869737 },
    // Geparkte Quaternius-Autos in den Ecken. Die Box ist die Hitbox, das Modell wird darauf eingepasst.
    { id: "parked-car-sw", position: { x: -36, y: 0.75, z: -50 }, size: { x: 2.05, y: 1.44, z: 4.15 }, yaw: 0.15, color: 12887412 },
    { id: "parked-sports-se", position: { x: 36, y: 0.71, z: -50 }, size: { x: 1.95, y: 1.36, z: 4.05 }, yaw: -0.2, color: 13664368 },
    { id: "parked-pickup-nw", position: { x: -36, y: 0.85, z: 50 }, size: { x: 2.15, y: 1.64, z: 4.55 }, yaw: 3.05, color: 8361904 }
  ],
  spawns: [
    { position: { x: -26, y: 0, z: -36 }, heading: 0.6 },
    { position: { x: 26, y: 0, z: -36 }, heading: -0.6 },
    { position: { x: -26, y: 0, z: 32 }, heading: 2.2 },
    { position: { x: 26, y: 0, z: 32 }, heading: -2.2 },
    { position: { x: 0, y: 0, z: -24 }, heading: 0 },
    { position: { x: 0, y: 0, z: 16 }, heading: Math.PI },
    { position: { x: -38, y: 0, z: -36 }, heading: 0.8 },
    { position: { x: 38, y: 0, z: -36 }, heading: -0.8 }
  ],
  terrain: JUNKYARD_TERRAIN
};
var JUNKYARD_WAYPOINTS = [
  // Zentrale Nord-Süd-Achse
  { id: "wp-mitte", position: { x: 0, y: 0, z: 0 }, links: ["wp-mitte-sued", "wp-mitte-nord"] },
  { id: "wp-mitte-sued", position: { x: 0, y: 0, z: -16 }, links: ["wp-mitte", "wp-sued-mitte", "wp-west-sued", "wp-ost-sued"] },
  { id: "wp-mitte-nord", position: { x: 0, y: 0, z: 18 }, links: ["wp-mitte", "wp-nord-mitte"] },
  // Querungen im Norden und Süden
  { id: "wp-sued-mitte", position: { x: 0, y: 0, z: -32 }, links: ["wp-mitte-sued", "wp-west-sued-aussen", "wp-ost-sued-aussen"] },
  { id: "wp-nord-mitte", position: { x: 0, y: 0, z: 26 }, links: ["wp-mitte-nord", "wp-nord-flanke-w", "wp-nord-flanke-o"] },
  { id: "wp-nord-flanke-w", position: { x: -20, y: 0, z: 28 }, links: ["wp-nord-mitte", "wp-nord-bruecke-unten-w", "wp-west-nord"] },
  { id: "wp-nord-flanke-o", position: { x: 20, y: 0, z: 28 }, links: ["wp-nord-mitte", "wp-nord-bruecke-unten-o", "wp-ost-nord"] },
  // Südwest und Südost Verteiler
  { id: "wp-west-sued", position: { x: -26, y: 0, z: -16 }, links: ["wp-mitte-sued", "wp-west-mitte", "wp-west-sued-aussen"] },
  { id: "wp-ost-sued", position: { x: 26, y: 0, z: -16 }, links: ["wp-mitte-sued", "wp-ost-mitte", "wp-ost-sued-aussen"] },
  { id: "wp-west-sued-aussen", position: { x: -38, y: 0, z: -34 }, links: ["wp-sued-mitte", "wp-west-sued", "wp-rampe-ws-fuss"] },
  { id: "wp-ost-sued-aussen", position: { x: 38, y: 0, z: -34 }, links: ["wp-sued-mitte", "wp-ost-sued", "wp-rampe-os-fuss"] },
  // West- und Ost-Flanken
  { id: "wp-west-mitte", position: { x: -26, y: 0, z: 6 }, links: ["wp-west-sued", "wp-west-nord"] },
  { id: "wp-ost-mitte", position: { x: 26, y: 0, z: 6 }, links: ["wp-ost-sued", "wp-ost-nord"] },
  { id: "wp-west-nord", position: { x: -26, y: 0, z: 32 }, links: ["wp-west-mitte", "wp-nord-flanke-w", "wp-west-nord-aussen"] },
  { id: "wp-ost-nord", position: { x: 26, y: 0, z: 32 }, links: ["wp-ost-mitte", "wp-nord-flanke-o", "wp-ost-nord-aussen"] },
  // Nordwest und Nordost Ecken
  { id: "wp-west-nord-aussen", position: { x: -38, y: 0, z: 34 }, links: ["wp-west-nord", "wp-rampe-wn-fuss"] },
  { id: "wp-ost-nord-aussen", position: { x: 38, y: 0, z: 34 }, links: ["wp-ost-nord", "wp-rampe-on-fuss"] },
  // Vor den Rampen am Boden
  { id: "wp-rampe-ws-fuss", position: { x: -38, y: 0, z: -28 }, links: ["wp-west-sued-aussen", "wp-rampe-ws-oben"] },
  { id: "wp-rampe-wn-fuss", position: { x: -38, y: 0, z: 28 }, links: ["wp-west-nord-aussen", "wp-rampe-wn-oben"] },
  { id: "wp-rampe-os-fuss", position: { x: 38, y: 0, z: -28 }, links: ["wp-ost-sued-aussen", "wp-rampe-os-oben"] },
  { id: "wp-rampe-on-fuss", position: { x: 38, y: 0, z: 28 }, links: ["wp-ost-nord-aussen", "wp-rampe-on-oben"] },
  { id: "wp-nord-bruecke-unten-w", position: { x: -27, y: 0, z: 38 }, links: ["wp-nord-flanke-w", "wp-rampe-nw-oben"] },
  { id: "wp-nord-bruecke-unten-o", position: { x: 27, y: 0, z: 38 }, links: ["wp-nord-flanke-o", "wp-rampe-no-oben"] },
  // Westlicher Hochweg (y = 3.0)
  { id: "wp-rampe-ws-oben", position: { x: -38, y: 3, z: -14 }, links: ["wp-rampe-ws-fuss", "wp-hochweg-west"] },
  { id: "wp-hochweg-west", position: { x: -38, y: 3, z: 0 }, links: ["wp-rampe-ws-oben", "wp-rampe-wn-oben"] },
  { id: "wp-rampe-wn-oben", position: { x: -38, y: 3, z: 14 }, links: ["wp-hochweg-west", "wp-rampe-wn-fuss"] },
  // Östlicher Hochweg (y = 3.0)
  { id: "wp-rampe-os-oben", position: { x: 38, y: 3, z: -14 }, links: ["wp-rampe-os-fuss", "wp-hochweg-ost"] },
  { id: "wp-hochweg-ost", position: { x: 38, y: 3, z: 0 }, links: ["wp-rampe-os-oben", "wp-rampe-on-oben"] },
  { id: "wp-rampe-on-oben", position: { x: 38, y: 3, z: 14 }, links: ["wp-hochweg-ost", "wp-rampe-on-fuss"] },
  // Nördliche Containerbrücke (y = 3.0)
  { id: "wp-rampe-nw-oben", position: { x: -13, y: 3, z: 38 }, links: ["wp-nord-bruecke-unten-w", "wp-hochweg-nord"] },
  { id: "wp-hochweg-nord", position: { x: 0, y: 3, z: 38 }, links: ["wp-rampe-nw-oben", "wp-rampe-no-oben"] },
  { id: "wp-rampe-no-oben", position: { x: 13, y: 3, z: 38 }, links: ["wp-hochweg-nord", "wp-nord-bruecke-unten-o"] }
];
var JUNKYARD_CRATES = [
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
  { x: 0, y: 0, z: -32 }
];
var JUNKYARD_DECOR = [
  // Außerhalb der Fahrwege / hinter der Begrenzung
  { kind: "crane", position: { x: -50, y: 0, z: -48 }, yaw: 0.6, scale: 1.5 },
  { kind: "crane", position: { x: 50, y: 0, z: 48 }, yaw: -2.5, scale: 1.5 },
  { kind: "container", position: { x: -50, y: 0, z: 0 }, yaw: Math.PI / 2, scale: 1.2 },
  { kind: "container", position: { x: 50, y: 0, z: 0 }, yaw: -Math.PI / 2, scale: 1.2 },
  { kind: "tireStack", position: { x: -52, y: 0, z: -26 }, yaw: 0.2, scale: 1.1 },
  { kind: "tireStack", position: { x: 52, y: 0, z: -26 }, yaw: -0.4, scale: 1.1 },
  { kind: "tireStack", position: { x: -52, y: 0, z: 26 }, yaw: 0.8, scale: 1.1 },
  { kind: "tireStack", position: { x: 52, y: 0, z: 26 }, yaw: -0.7, scale: 1.1 },
  { kind: "lamp", position: { x: -34, y: 0, z: -52 }, yaw: 0, scale: 1.1 },
  { kind: "lamp", position: { x: 34, y: 0, z: -52 }, yaw: 0, scale: 1.1 },
  { kind: "lamp", position: { x: -34, y: 0, z: 52 }, yaw: Math.PI, scale: 1.1 },
  { kind: "lamp", position: { x: 34, y: 0, z: 52 }, yaw: Math.PI, scale: 1.1 }
];

// src/shared/arenas/kidsroom.ts
var KIDSROOM_ARENA = {
  id: "kinderzimmer",
  name: "Riesiges Kinderzimmer",
  ground: {
    id: "zimmer-boden",
    position: { x: 0, y: -0.5, z: 0 },
    size: { x: 118, y: 1, z: 110 },
    yaw: 0,
    color: 14205861
  },
  bounds: { minX: -58, maxX: 58, minZ: -54, maxZ: 54 },
  dropEdges: [{ edge: "maxZ", min: -5, max: 5 }],
  ramps: [
    // Westliche Holz-Spielzeugbahn (Ebene 1: y = 2.4) – zwei Buch-Rampen (Süd & Nord)
    {
      id: "buch-rampe-west-sued",
      position: { x: -38, y: 0, z: -20 },
      width: 7,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: 0,
      color: 15087942
    },
    {
      id: "buch-rampe-west-nord",
      position: { x: -38, y: 0, z: 20 },
      width: 7,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: Math.PI,
      color: 4553629
    },
    // Südliche Bauklotz-Brücke (Ebene 1: y = 2.4) – zwei Buch-Rampen (West & Ost)
    {
      id: "buch-rampe-sued-west",
      position: { x: -22, y: 0, z: 36 },
      width: 7,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: Math.PI / 2,
      color: 16335172
    },
    {
      id: "buch-rampe-sued-ost",
      position: { x: 14, y: 0, z: 36 },
      width: 7,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: -Math.PI / 2,
      color: 4434571
    },
    // Östliche Buch-Ebene 1 (y = 2.4) – zwei Auffahrten vom Boden (Süd & West)
    {
      id: "buch-rampe-ost-sued",
      position: { x: 38, y: 0, z: -31 },
      width: 8,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: 0,
      color: 15954476
    },
    {
      id: "buch-rampe-ost-west",
      position: { x: 28, y: 0, z: -16 },
      width: 8,
      length: 12,
      rise: 2.4,
      thickness: 0.26,
      yaw: Math.PI / 2,
      color: 5731728
    },
    // Östliche Spielzeugbahn-Ebene 2 (y = 4.8) – verbunden über Schienenrampe ab Ebene 1 UND lange Buchrampe vom Boden
    {
      id: "schiene-rampe-hoch",
      position: { x: 38, y: 2.4, z: 1 },
      width: 8,
      length: 16,
      rise: 2.4,
      thickness: 0.28,
      yaw: 0,
      color: 16564041
    },
    {
      id: "buch-rampe-ost-ebene2",
      position: { x: 21, y: 0, z: 17 },
      width: 7,
      length: 26,
      rise: 4.8,
      thickness: 0.28,
      yaw: Math.PI / 2,
      color: 9485933
    },
    // Zentrales Bilderbuch als Sprungschanze
    {
      id: "bilderbuch-sprung",
      position: { x: -6, y: 0, z: -4 },
      width: 7,
      length: 11,
      rise: 2.8,
      thickness: 0.26,
      yaw: 0,
      color: 16291358
    }
  ],
  boxes: [
    // Fußleisten als Begrenzung
    { id: "leiste-nord", position: { x: 0, y: 2, z: -54 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: 9279918 },
    { id: "leiste-sued-west", position: { x: -31.5, y: 2, z: 54 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 9279918 },
    { id: "leiste-sued-ost", position: { x: 31.5, y: 2, z: 54 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 9279918 },
    { id: "absturz-warnkante", position: { x: 0, y: 0.025, z: 52.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 16766011 },
    { id: "absturz-pfosten--5", position: { x: -5, y: 0.8, z: 53.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16766011 },
    { id: "absturz-pfosten-5", position: { x: 5, y: 0.8, z: 53.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16766011 },
    { id: "leiste-west", position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 108 }, yaw: 0, color: 9279918 },
    { id: "leiste-ost", position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 108 }, yaw: 0, color: 9279918 },
    // Erhöhte Spielzeugbahnen & Bücherstapel – Ebene 1 (Oberkante y = 2.4)
    { id: "holz-bahn-west", position: { x: -38, y: 1.2, z: 0 }, size: { x: 7, y: 2.4, z: 28 }, yaw: 0, color: 14720830 },
    { id: "bauklotz-bruecke-sued", position: { x: -4, y: 1.2, z: 36 }, size: { x: 24, y: 2.4, z: 7 }, yaw: 0, color: 7473591 },
    { id: "buch-ebene-ost1", position: { x: 38, y: 1.2, z: -16 }, size: { x: 8, y: 2.4, z: 18 }, yaw: 0, color: 5155038 },
    // Erhöhte Spielzeugbahn-Station – Ebene 2 (Oberkante y = 4.8)
    { id: "spielzeug-ebene-ost2", position: { x: 38, y: 2.4, z: 17 }, size: { x: 8, y: 4.8, z: 16 }, yaw: 0, color: 16219904 },
    // Bauklötze und Möbel mit breiten Durchfahrten
    { id: "bauklotz-rot", position: { x: -16, y: 1.1, z: -20 }, size: { x: 4, y: 2.2, z: 4 }, yaw: 0.2, color: 15681391 },
    { id: "bauklotz-gelb", position: { x: 10, y: 1.1, z: -24 }, size: { x: 4.5, y: 2.2, z: 3.8 }, yaw: -0.15, color: 16765286 },
    { id: "bauklotz-gruen", position: { x: -16, y: 1.1, z: 16 }, size: { x: 4, y: 2.2, z: 4 }, yaw: 0.35, color: 448160 },
    { id: "kommode-fuss-west", position: { x: -14, y: 1.6, z: -38 }, size: { x: 4, y: 3.2, z: 4 }, yaw: 0, color: 1149618 },
    { id: "kommode-fuss-ost", position: { x: 14, y: 1.6, z: -38 }, size: { x: 4, y: 3.2, z: 4 }, yaw: 0, color: 1149618 },
    { id: "spielkiste-mitte", position: { x: 10, y: 1.1, z: 2 }, size: { x: 4.2, y: 2.2, z: 5.5 }, yaw: 0.1, color: 8599788 }
  ],
  spawns: [
    { position: { x: 0, y: 0, z: -16 }, heading: 0 },
    { position: { x: 0, y: 0, z: 18 }, heading: Math.PI },
    { position: { x: -24, y: 0, z: -4 }, heading: 1.4 },
    { position: { x: 22, y: 0, z: -2 }, heading: -1.4 },
    { position: { x: -38, y: 0, z: -36 }, heading: 0.75 },
    { position: { x: 38, y: 0, z: -42 }, heading: -0.75 },
    { position: { x: -38, y: 0, z: 34 }, heading: 2.3 },
    { position: { x: 28, y: 0, z: 36 }, heading: -2.4 }
  ]
};
var KIDSROOM_WAYPOINTS = [
  // Zentrale Boden-Wegpunkte
  { id: "wp-zimmer-mitte", position: { x: 0, y: 0, z: 12 }, links: ["wp-zimmer-sued", "wp-west-nord", "wp-rampe-ebene2-fuss", "wp-zimmer-west"] },
  { id: "wp-zimmer-sued", position: { x: 0, y: 0, z: -16 }, links: ["wp-zimmer-mitte", "wp-zimmer-west", "wp-zimmer-ost", "wp-kommode-vorn"] },
  { id: "wp-zimmer-west", position: { x: -24, y: 0, z: -4 }, links: ["wp-zimmer-sued", "wp-zimmer-mitte", "wp-west-sued", "wp-west-nord"] },
  { id: "wp-zimmer-ost", position: { x: 16, y: 0, z: -16 }, links: ["wp-zimmer-sued", "wp-ost-sued", "wp-rampe-ost1-west-fuss"] },
  // Kommoden-Durchfahrt (geradeaus von z=-28 durch die Kommode bei z=-38 nach z=-46)
  { id: "wp-kommode-vorn", position: { x: 0, y: 0, z: -28 }, links: ["wp-zimmer-sued", "wp-kommode-durchfahrt"] },
  { id: "wp-kommode-durchfahrt", position: { x: 0, y: 0, z: -38 }, links: ["wp-kommode-vorn", "wp-kommode-hinten"] },
  { id: "wp-kommode-hinten", position: { x: 0, y: 0, z: -46 }, links: ["wp-kommode-durchfahrt", "wp-west-sued-hinten", "wp-ost-sued-hinten"] },
  { id: "wp-west-sued-hinten", position: { x: -26, y: 0, z: -46 }, links: ["wp-kommode-hinten", "wp-west-sued", "wp-zimmer-sw"] },
  { id: "wp-ost-sued-hinten", position: { x: 26, y: 0, z: -46 }, links: ["wp-kommode-hinten", "wp-ost-sued", "wp-zimmer-so"] },
  // Flanken im Süden und Norden
  { id: "wp-west-sued", position: { x: -26, y: 0, z: -36 }, links: ["wp-zimmer-west", "wp-west-sued-hinten"] },
  { id: "wp-ost-sued", position: { x: 26, y: 0, z: -36 }, links: ["wp-zimmer-ost", "wp-ost-sued-hinten"] },
  { id: "wp-west-nord", position: { x: -24, y: 0, z: 24 }, links: ["wp-zimmer-mitte", "wp-zimmer-west", "wp-zimmer-nw"] },
  // Ecken und Rampenfüße
  { id: "wp-zimmer-sw", position: { x: -38, y: 0, z: -28 }, links: ["wp-west-sued-hinten", "wp-rampe-west-s-oben"] },
  { id: "wp-zimmer-so", position: { x: 38, y: 0, z: -42 }, links: ["wp-ost-sued-hinten", "wp-rampe-ost1-sued-oben", "wp-ost-s-ecke"] },
  { id: "wp-ost-s-ecke", position: { x: 48, y: 0, z: -42 }, links: ["wp-zimmer-so", "wp-ost-aussen-sued"] },
  { id: "wp-ost-aussen-sued", position: { x: 48, y: 0, z: -24 }, links: ["wp-ost-s-ecke", "wp-ost-aussen-mitte"] },
  { id: "wp-ost-aussen-mitte", position: { x: 48, y: 0, z: 0 }, links: ["wp-ost-aussen-sued", "wp-ost-aussen-nord"] },
  { id: "wp-ost-aussen-nord", position: { x: 48, y: 0, z: 24 }, links: ["wp-ost-aussen-mitte", "wp-zimmer-no"] },
  { id: "wp-zimmer-nw", position: { x: -38, y: 0, z: 28 }, links: ["wp-west-nord", "wp-rampe-west-n-oben", "wp-rampe-sued-w-fuss"] },
  { id: "wp-rampe-sued-w-fuss", position: { x: -30, y: 0, z: 36 }, links: ["wp-zimmer-nw", "wp-rampe-sued-w-oben"] },
  { id: "wp-zimmer-no", position: { x: 24, y: 0, z: 36 }, links: ["wp-ost-aussen-nord", "wp-rampe-sued-o-oben"] },
  { id: "wp-rampe-ost1-west-fuss", position: { x: 20, y: 0, z: -16 }, links: ["wp-zimmer-ost", "wp-rampe-ost1-west-oben"] },
  // Westliche Holzbahn (Ebene 1: y = 2.4)
  { id: "wp-rampe-west-s-oben", position: { x: -38, y: 2.4, z: -14 }, links: ["wp-zimmer-sw", "wp-holzbahn-west"] },
  { id: "wp-holzbahn-west", position: { x: -38, y: 2.4, z: 0 }, links: ["wp-rampe-west-s-oben", "wp-rampe-west-n-oben"] },
  { id: "wp-rampe-west-n-oben", position: { x: -38, y: 2.4, z: 14 }, links: ["wp-holzbahn-west", "wp-zimmer-nw"] },
  // Südliche Bauklotz-Brücke (Ebene 1: y = 2.4)
  { id: "wp-rampe-sued-w-oben", position: { x: -16, y: 2.4, z: 36 }, links: ["wp-rampe-sued-w-fuss", "wp-bruecke-sued"] },
  { id: "wp-bruecke-sued", position: { x: -4, y: 2.4, z: 36 }, links: ["wp-rampe-sued-w-oben", "wp-rampe-sued-o-oben"] },
  { id: "wp-rampe-sued-o-oben", position: { x: 8, y: 2.4, z: 36 }, links: ["wp-bruecke-sued", "wp-zimmer-no"] },
  // Östliche Ebenen 1 (y = 2.4) und 2 (y = 4.8)
  { id: "wp-rampe-ost1-sued-oben", position: { x: 38, y: 2.4, z: -25 }, links: ["wp-zimmer-so", "wp-ebene-ost1"] },
  { id: "wp-rampe-ost1-west-oben", position: { x: 34, y: 2.4, z: -16 }, links: ["wp-rampe-ost1-west-fuss", "wp-ebene-ost1"] },
  { id: "wp-ebene-ost1", position: { x: 38, y: 2.4, z: -16 }, links: ["wp-rampe-ost1-sued-oben", "wp-rampe-ost1-west-oben", "wp-schiene-rampe"] },
  { id: "wp-schiene-rampe", position: { x: 38, y: 4.8, z: 9 }, links: ["wp-ebene-ost1", "wp-ebene-ost2"] },
  { id: "wp-ebene-ost2", position: { x: 38, y: 4.8, z: 17 }, links: ["wp-schiene-rampe", "wp-rampe-ebene2-oben"] },
  { id: "wp-rampe-ebene2-oben", position: { x: 34, y: 4.8, z: 17 }, links: ["wp-ebene-ost2", "wp-rampe-ebene2-fuss"] },
  { id: "wp-rampe-ebene2-fuss", position: { x: 6, y: 0, z: 17 }, links: ["wp-rampe-ebene2-oben", "wp-zimmer-mitte"] }
];
var KIDSROOM_CRATES = [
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
  { x: 5, y: 0, z: 17 }
];
var KIDSROOM_DECOR = [
  // Rand-Dekoration
  { kind: "teddy", position: { x: -50, y: 0, z: -46 }, yaw: 0.7, scale: 1.6 },
  { kind: "teddy", position: { x: 50, y: 0, z: 46 }, yaw: -2.3, scale: 1.6 },
  { kind: "block", position: { x: -50, y: 0, z: 16 }, yaw: 0.3, scale: 1.3 },
  { kind: "block", position: { x: 53, y: 0, z: -28 }, yaw: -0.5, scale: 1.3 },
  { kind: "book", position: { x: -50, y: 0, z: -16 }, yaw: 1.2, scale: 1.4 },
  { kind: "book", position: { x: 16, y: 0, z: 48 }, yaw: 0.1, scale: 1.3 },
  { kind: "lamp", position: { x: -36, y: 0, z: -50 }, yaw: 0, scale: 1.3 },
  { kind: "lamp", position: { x: 36, y: 0, z: -50 }, yaw: 0, scale: 1.3 },
  { kind: "lamp", position: { x: -36, y: 0, z: 50 }, yaw: Math.PI, scale: 1.3 },
  { kind: "lamp", position: { x: 36, y: 0, z: 50 }, yaw: Math.PI, scale: 1.3 }
];

// src/shared/arenas/workshop.ts
var WORKSHOP_ARENA = {
  id: "werkstatt",
  name: "D\xFCstere Werkstatt",
  ground: {
    id: "werkstatt-boden",
    position: { x: 0, y: -0.5, z: 0 },
    size: { x: 118, y: 1, z: 114 },
    yaw: 0,
    color: 2501430
  },
  bounds: { minX: -58, maxX: 58, minZ: -56, maxZ: 56 },
  dropEdges: [{ edge: "maxZ", min: -5, max: 5 }],
  ramps: [
    // Westlicher Wartungssteg (Höhe 2.8) – zwei leuchtend cyanfarbene Auffahrten
    {
      id: "rampe-werk-ws",
      position: { x: -38, y: 0, z: -19 },
      width: 7,
      length: 12,
      rise: 2.8,
      thickness: 0.26,
      yaw: 0,
      color: 58879
    },
    {
      id: "rampe-werk-wn",
      position: { x: -38, y: 0, z: 19 },
      width: 7,
      length: 12,
      rise: 2.8,
      thickness: 0.26,
      yaw: Math.PI,
      color: 58879
    },
    // Östlicher Wartungssteg (Höhe 2.8) – zwei leuchtend cyanfarbene Auffahrten
    {
      id: "rampe-werk-os",
      position: { x: 38, y: 0, z: -19 },
      width: 7,
      length: 12,
      rise: 2.8,
      thickness: 0.26,
      yaw: 0,
      color: 58879
    },
    {
      id: "rampe-werk-on",
      position: { x: 38, y: 0, z: 19 },
      width: 7,
      length: 12,
      rise: 2.8,
      thickness: 0.26,
      yaw: Math.PI,
      color: 58879
    },
    // Nördliche Kran-Empore (Höhe 2.8) – zwei warnorangene Auffahrten
    {
      id: "rampe-kran-west",
      position: { x: -18, y: 0, z: -38 },
      width: 7,
      length: 12,
      rise: 2.8,
      thickness: 0.26,
      yaw: Math.PI / 2,
      color: 16755456
    },
    {
      id: "rampe-kran-ost",
      position: { x: 18, y: 0, z: -38 },
      width: 7,
      length: 12,
      rise: 2.8,
      thickness: 0.26,
      yaw: -Math.PI / 2,
      color: 16755456
    },
    // Südliche Flucht-Empore (Höhe 2.8) – zwei warnorangene Auffahrten
    {
      id: "rampe-flucht-west",
      position: { x: -18, y: 0, z: 38 },
      width: 7,
      length: 12,
      rise: 2.8,
      thickness: 0.26,
      yaw: Math.PI / 2,
      color: 16755456
    },
    {
      id: "rampe-flucht-ost",
      position: { x: 18, y: 0, z: 38 },
      width: 7,
      length: 12,
      rise: 2.8,
      thickness: 0.26,
      yaw: -Math.PI / 2,
      color: 16755456
    },
    // Zentraler Überhol- und Fluchtsprung
    {
      id: "not-sprung-mitte",
      position: { x: 0, y: 0, z: 14 },
      width: 7,
      length: 11,
      rise: 2.8,
      thickness: 0.26,
      yaw: 0,
      color: 11730777
    }
  ],
  boxes: [
    // Dunkle Stahlwände als Begrenzung
    { id: "werk-wand-nord", position: { x: 0, y: 2, z: -56 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: 3423050 },
    { id: "werk-wand-sued-west", position: { x: -31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 3423050 },
    { id: "werk-wand-sued-ost", position: { x: 31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 3423050 },
    { id: "absturz-warnkante", position: { x: 0, y: 0.025, z: 54.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 16766011 },
    { id: "absturz-pfosten--5", position: { x: -5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16766011 },
    { id: "absturz-pfosten-5", position: { x: 5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16766011 },
    { id: "werk-wand-west", position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 3423050 },
    { id: "werk-wand-ost", position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 3423050 },
    // Erhöhte Wartungsstege & Emporen (Oberkante y = 2.8)
    { id: "wartungssteg-west", position: { x: -38, y: 1.4, z: 0 }, size: { x: 7, y: 2.8, z: 26 }, yaw: 0, color: 47316 },
    { id: "wartungssteg-ost", position: { x: 38, y: 1.4, z: 0 }, size: { x: 7, y: 2.8, z: 26 }, yaw: 0, color: 47316 },
    { id: "kran-empore-nord", position: { x: 0, y: 1.4, z: -38 }, size: { x: 24, y: 2.8, z: 7 }, yaw: 0, color: 16748800 },
    { id: "flucht-empore-sued", position: { x: 0, y: 1.4, z: 38 }, size: { x: 24, y: 2.8, z: 7 }, yaw: 0, color: 16748800 },
    // Robuste Maschinenblöcke mit min. 12m Freiraum auf Hauptwegen
    { id: "presse-west", position: { x: -11, y: 1.5, z: -2 }, size: { x: 4.6, y: 3, z: 9 }, yaw: 0, color: 16728193 },
    { id: "presse-ost", position: { x: 11, y: 1.5, z: -2 }, size: { x: 4.6, y: 3, z: 9 }, yaw: 0, color: 16728193 },
    { id: "generator-nw", position: { x: -22, y: 1.3, z: -20 }, size: { x: 4.6, y: 2.6, z: 4.6 }, yaw: 0.25, color: 16766784 },
    { id: "generator-no", position: { x: 22, y: 1.3, z: -20 }, size: { x: 4.6, y: 2.6, z: 4.6 }, yaw: -0.25, color: 16766784 },
    { id: "turbine-sw", position: { x: -22, y: 1.3, z: 20 }, size: { x: 4.6, y: 2.6, z: 4.6 }, yaw: -0.2, color: 8146431 },
    { id: "turbine-so", position: { x: 22, y: 1.3, z: 20 }, size: { x: 4.6, y: 2.6, z: 4.6 }, yaw: 0.2, color: 8146431 }
  ],
  spawns: [
    { position: { x: 0, y: 0, z: -20 }, heading: 0 },
    { position: { x: 0, y: 0, z: 26 }, heading: Math.PI },
    { position: { x: -24, y: 0, z: 0 }, heading: Math.PI / 2 },
    { position: { x: 24, y: 0, z: 0 }, heading: -Math.PI / 2 },
    { position: { x: -38, y: 0, z: -36 }, heading: 0.7854 },
    { position: { x: 38, y: 0, z: -36 }, heading: -0.7854 },
    { position: { x: -38, y: 0, z: 36 }, heading: 2.3562 },
    { position: { x: 38, y: 0, z: 36 }, heading: -2.3562 }
  ]
};
var WORKSHOP_WAYPOINTS = [
  // Zentrale Gasse und Maschinen-Durchfahrten
  { id: "wp-werk-mitte", position: { x: 0, y: 0, z: -2 }, links: ["wp-werk-nord", "wp-werk-sued"] },
  { id: "wp-werk-nord", position: { x: 0, y: 0, z: -24 }, links: ["wp-werk-mitte", "wp-innen-nw", "wp-innen-no"] },
  { id: "wp-werk-sued", position: { x: 0, y: 0, z: 6 }, links: ["wp-werk-mitte", "wp-gasse-west", "wp-gasse-ost"] },
  { id: "wp-gasse-west", position: { x: -24, y: 0, z: 6 }, links: ["wp-werk-sued", "wp-innen-nw", "wp-innen-sw"] },
  { id: "wp-gasse-ost", position: { x: 24, y: 0, z: 6 }, links: ["wp-werk-sued", "wp-innen-no", "wp-innen-so"] },
  // Innere Verteilungsknoten
  { id: "wp-innen-nw", position: { x: -26, y: 0, z: -28 }, links: ["wp-werk-nord", "wp-gasse-west", "wp-gasse-nw"] },
  { id: "wp-innen-no", position: { x: 26, y: 0, z: -28 }, links: ["wp-werk-nord", "wp-gasse-ost", "wp-gasse-no"] },
  { id: "wp-innen-sw", position: { x: -26, y: 0, z: 28 }, links: ["wp-gasse-west", "wp-gasse-sw"] },
  { id: "wp-innen-so", position: { x: 26, y: 0, z: 28 }, links: ["wp-gasse-ost", "wp-gasse-so"] },
  // Eckbereiche und Rampenfüße
  { id: "wp-gasse-nw", position: { x: -38, y: 0, z: -38 }, links: ["wp-innen-nw", "wp-rampe-ws-fuss", "wp-rampe-kran-w-fuss"] },
  { id: "wp-gasse-no", position: { x: 38, y: 0, z: -38 }, links: ["wp-innen-no", "wp-rampe-os-fuss", "wp-rampe-kran-o-fuss"] },
  { id: "wp-gasse-sw", position: { x: -38, y: 0, z: 38 }, links: ["wp-innen-sw", "wp-rampe-wn-fuss", "wp-rampe-flucht-w-fuss"] },
  { id: "wp-gasse-so", position: { x: 38, y: 0, z: 38 }, links: ["wp-innen-so", "wp-rampe-on-fuss", "wp-rampe-flucht-o-fuss"] },
  // Rampen-Füße
  { id: "wp-rampe-ws-fuss", position: { x: -38, y: 0, z: -27 }, links: ["wp-gasse-nw", "wp-rampe-ws-oben"] },
  { id: "wp-rampe-wn-fuss", position: { x: -38, y: 0, z: 27 }, links: ["wp-gasse-sw", "wp-rampe-wn-oben"] },
  { id: "wp-rampe-os-fuss", position: { x: 38, y: 0, z: -27 }, links: ["wp-gasse-no", "wp-rampe-os-oben"] },
  { id: "wp-rampe-on-fuss", position: { x: 38, y: 0, z: 27 }, links: ["wp-gasse-so", "wp-rampe-on-oben"] },
  { id: "wp-rampe-kran-w-fuss", position: { x: -26, y: 0, z: -38 }, links: ["wp-gasse-nw", "wp-rampe-kran-w-oben"] },
  { id: "wp-rampe-kran-o-fuss", position: { x: 26, y: 0, z: -38 }, links: ["wp-gasse-no", "wp-rampe-kran-o-oben"] },
  { id: "wp-rampe-flucht-w-fuss", position: { x: -26, y: 0, z: 38 }, links: ["wp-gasse-sw", "wp-rampe-flucht-w-oben"] },
  { id: "wp-rampe-flucht-o-fuss", position: { x: 26, y: 0, z: 38 }, links: ["wp-gasse-so", "wp-rampe-flucht-o-oben"] },
  // Westlicher Wartungssteg (y = 2.8)
  { id: "wp-rampe-ws-oben", position: { x: -38, y: 2.8, z: -13 }, links: ["wp-rampe-ws-fuss", "wp-steg-west"] },
  { id: "wp-steg-west", position: { x: -38, y: 2.8, z: 0 }, links: ["wp-rampe-ws-oben", "wp-rampe-wn-oben"] },
  { id: "wp-rampe-wn-oben", position: { x: -38, y: 2.8, z: 13 }, links: ["wp-steg-west", "wp-rampe-wn-fuss"] },
  // Östlicher Wartungssteg (y = 2.8)
  { id: "wp-rampe-os-oben", position: { x: 38, y: 2.8, z: -13 }, links: ["wp-rampe-os-fuss", "wp-steg-ost"] },
  { id: "wp-steg-ost", position: { x: 38, y: 2.8, z: 0 }, links: ["wp-rampe-os-oben", "wp-rampe-on-oben"] },
  { id: "wp-rampe-on-oben", position: { x: 38, y: 2.8, z: 13 }, links: ["wp-steg-ost", "wp-rampe-on-fuss"] },
  // Nördliche Kran-Empore (y = 2.8)
  { id: "wp-rampe-kran-w-oben", position: { x: -12, y: 2.8, z: -38 }, links: ["wp-rampe-kran-w-fuss", "wp-empore-nord"] },
  { id: "wp-empore-nord", position: { x: 0, y: 2.8, z: -38 }, links: ["wp-rampe-kran-w-oben", "wp-rampe-kran-o-oben"] },
  { id: "wp-rampe-kran-o-oben", position: { x: 12, y: 2.8, z: -38 }, links: ["wp-empore-nord", "wp-rampe-kran-o-fuss"] },
  // Südliche Flucht-Empore (y = 2.8)
  { id: "wp-rampe-flucht-w-oben", position: { x: -12, y: 2.8, z: 38 }, links: ["wp-rampe-flucht-w-fuss", "wp-empore-sued"] },
  { id: "wp-empore-sued", position: { x: 0, y: 2.8, z: 38 }, links: ["wp-rampe-flucht-w-oben", "wp-rampe-flucht-o-oben"] },
  { id: "wp-rampe-flucht-o-oben", position: { x: 12, y: 2.8, z: 38 }, links: ["wp-empore-sued", "wp-rampe-flucht-o-fuss"] }
];
var WORKSHOP_CRATES = [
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
  { x: 0, y: 0, z: 10 }
];
var WORKSHOP_DECOR = [
  // Rand-Dekoration
  { kind: "machine", position: { x: -50, y: 0, z: -24 }, yaw: Math.PI / 2, scale: 1.4 },
  { kind: "machine", position: { x: 50, y: 0, z: -24 }, yaw: -Math.PI / 2, scale: 1.4 },
  { kind: "machine", position: { x: -50, y: 0, z: 24 }, yaw: Math.PI / 2, scale: 1.4 },
  { kind: "machine", position: { x: 50, y: 0, z: 24 }, yaw: -Math.PI / 2, scale: 1.4 },
  { kind: "glowStripe", position: { x: 0, y: 0.02, z: -2 }, yaw: 0, scale: 1.6 },
  { kind: "glowStripe", position: { x: -20, y: 0.02, z: 6 }, yaw: 0, scale: 1.3 },
  { kind: "glowStripe", position: { x: 20, y: 0.02, z: 6 }, yaw: 0, scale: 1.3 },
  { kind: "glowStripe", position: { x: 0, y: 0.02, z: -20 }, yaw: Math.PI / 2, scale: 1.5 },
  { kind: "glowStripe", position: { x: 0, y: 0.02, z: 24 }, yaw: Math.PI / 2, scale: 1.5 },
  { kind: "lamp", position: { x: -34, y: 0, z: -50 }, yaw: 0, scale: 1.2 },
  { kind: "lamp", position: { x: 34, y: 0, z: -50 }, yaw: 0, scale: 1.2 },
  { kind: "lamp", position: { x: -34, y: 0, z: 50 }, yaw: Math.PI, scale: 1.2 },
  { kind: "lamp", position: { x: 34, y: 0, z: 50 }, yaw: Math.PI, scale: 1.2 }
];

// src/shared/arenas/neonstadt.ts
var D2 = Math.PI / 4;
var NEONSTADT_TERRAIN = {
  waves: [
    { amplitude: 0.015, wavelength: 41, direction: 0.6 },
    { amplitude: 7e-3, wavelength: 31, direction: 2.2, phase: 1 }
  ],
  hills: [
    // Südliche Hauptstraße
    { x: 0, z: -44, radius: 3.7, length: 5.3, yaw: D2, height: -0.2 },
    { x: -34, z: -38, radius: 3.2, length: 4.7, yaw: D2, height: 0.2 },
    { x: 34, z: -38, radius: 3.2, length: 4.7, yaw: D2, height: -0.2 },
    { x: 21, z: -44, radius: 2.2, length: 4.3, yaw: 0.39, height: 0.16 },
    { x: -20, z: -46, radius: 2.2, length: 3.8, yaw: 3 * D2, height: -0.16 },
    { x: -9, z: -30, radius: 2.2, length: 3.3, yaw: 0, height: 0.14 },
    { x: 9, z: -30, radius: 2.2, length: 3.3, yaw: 0, height: -0.14 },
    // Außengassen West/Ost
    { x: -49, z: -24, radius: 2.1, length: 3.7, yaw: D2, height: 0.12 },
    { x: 48, z: -24, radius: 2.1, length: 3.7, yaw: D2, height: -0.12 },
    { x: -49, z: -17, radius: 2.1, length: 5.3, yaw: 0, height: 0.15 },
    { x: 48, z: -17, radius: 2.1, length: 5.3, yaw: 0, height: -0.15 },
    { x: -49, z: 13, radius: 2.1, length: 3.7, yaw: D2, height: 0.12 },
    { x: 48, z: 13, radius: 2.1, length: 3.7, yaw: D2, height: -0.12 },
    { x: -49, z: 20, radius: 2.1, length: 5.3, yaw: 0, height: 0.15 },
    { x: 48, z: 20, radius: 2.1, length: 5.3, yaw: 0, height: -0.15 }
  ],
  rim: { height: 0.22, width: 8, blend: 10 }
};
var NEONSTADT_ARENA = {
  id: "neonstadt",
  name: "Neon-Stadt bei Nacht",
  ground: { id: "neon-boden", position: { x: 0, y: -0.5, z: 0 }, size: { x: 118, y: 1, z: 114 }, yaw: 0, color: 2367807 },
  bounds: { minX: -58, maxX: 58, minZ: -56, maxZ: 56 },
  dropEdges: [{ edge: "maxZ", min: -5, max: 5 }],
  boxes: [
    { id: "wand-nord", position: { x: 0, y: 2, z: -56 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: 3158098 },
    { id: "wand-sued-west", position: { x: -31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 3158098 },
    { id: "wand-sued-ost", position: { x: 31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 3158098 },
    { id: "wand-west", position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 3158098 },
    { id: "wand-ost", position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: 3158098 },
    { id: "absturz-warnkante", position: { x: 0, y: 0.025, z: 54.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 16766011 },
    { id: "absturz-pfosten--5", position: { x: -5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16766011 },
    { id: "absturz-pfosten-5", position: { x: 5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16766011 },
    { id: "hochweg-west", position: { x: -36, y: 1.5, z: 0 }, size: { x: 8, y: 3, z: 28 }, yaw: 0, color: 6640804 },
    { id: "hochweg-ost", position: { x: 36, y: 1.5, z: 0 }, size: { x: 8, y: 3, z: 28 }, yaw: 0, color: 4357276 },
    { id: "hochweg-nord-dach", position: { x: 0, y: 1.5, z: 38 }, size: { x: 24, y: 3, z: 8 }, yaw: 0, color: 8541093 }
  ],
  ramps: [
    { id: "neon-auffahrt-ws", position: { x: -36, y: 0, z: -20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 16728016 },
    { id: "neon-auffahrt-wn", position: { x: -36, y: 0, z: 20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 16728016 },
    { id: "neon-auffahrt-os", position: { x: 36, y: 0, z: -20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 3142655 },
    { id: "neon-auffahrt-on", position: { x: 36, y: 0, z: 20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 3142655 },
    { id: "neon-dach-w", position: { x: -18, y: 0, z: 38 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI / 2, color: 10116351 },
    { id: "neon-dach-o", position: { x: 18, y: 0, z: 38 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: -Math.PI / 2, color: 10116351 }
  ],
  spawns: [
    { position: { x: -24, y: 0, z: -32 }, heading: towardCenter(-24, -32) },
    { position: { x: 24, y: 0, z: -32 }, heading: towardCenter(24, -32) },
    { position: { x: -24, y: 0, z: 32 }, heading: towardCenter(-24, 32) },
    { position: { x: 24, y: 0, z: 32 }, heading: towardCenter(24, 32) },
    { position: { x: 0, y: 0, z: -22 }, heading: 0 },
    { position: { x: 0, y: 0, z: 22 }, heading: Math.PI },
    { position: { x: -26, y: 0, z: 0 }, heading: Math.PI / 2 },
    { position: { x: 26, y: 0, z: 0 }, heading: -Math.PI / 2 }
  ],
  gadgets: [
    { id: "neon-boost-w", kind: "boost", position: { x: -12, y: 0, z: -40 }, yaw: 0, size: { x: 3.2, z: 5 } },
    { id: "neon-boost-o", kind: "boost", position: { x: 12, y: 0, z: -40 }, yaw: 0, size: { x: 3.2, z: 5 } },
    // Ausfahrten zeigen diagonal in die freie Gasse, weit vor den Auffahrten.
    { id: "neon-tele-w", kind: "teleporter", position: { x: -44, y: 0, z: -42 }, yaw: towardCenter(-44, -42), radius: 1.8, link: "neon-tele-o" },
    { id: "neon-tele-o", kind: "teleporter", position: { x: 44, y: 0, z: -42 }, yaw: towardCenter(44, -42), radius: 1.8, link: "neon-tele-w" },
    { id: "neon-fan-w", kind: "ventilator", position: { x: -8, y: 0, z: -12 }, yaw: Math.PI / 2, size: { x: 3, z: 5 } },
    { id: "neon-fan-o", kind: "ventilator", position: { x: 8, y: 0, z: -12 }, yaw: -Math.PI / 2, size: { x: 3, z: 5 } },
    { id: "neon-ring-w", kind: "turboring", position: { x: -24, y: 1.4, z: 10 }, yaw: 0, radius: 2.4 },
    { id: "neon-ring-o", kind: "turboring", position: { x: 24, y: 1.4, z: 10 }, yaw: 0, radius: 2.4 },
    { id: "neon-balken-w", kind: "drehbalken", position: { x: -10, y: 0, z: 9 }, yaw: 0, radius: 3.2 },
    { id: "neon-balken-o", kind: "drehbalken", position: { x: 10, y: 0, z: 9 }, yaw: 0, radius: 3.2 },
    { id: "neon-holo-w", kind: "holoschild", position: { x: -44, y: 0, z: 38 }, yaw: towardCenter(-44, 38), text: "DACHRENNEN \u2191" },
    { id: "neon-holo-o", kind: "holoschild", position: { x: 44, y: 0, z: 38 }, yaw: towardCenter(44, 38), text: "DACHRENNEN \u2191" }
  ],
  terrain: NEONSTADT_TERRAIN
};
var NEONSTADT_CRATES = [
  { x: 0, y: 0, z: 0 },
  { x: -14, y: 0, z: 0 },
  { x: 14, y: 0, z: 0 },
  { x: -26, y: 0, z: 0 },
  { x: 26, y: 0, z: 0 },
  { x: -36, y: 3, z: 0 },
  { x: 36, y: 3, z: 0 },
  { x: 0, y: 0, z: -16 },
  { x: 0, y: 0, z: 16 },
  { x: 0, y: 0, z: -32 },
  { x: 0, y: 0, z: 30 },
  { x: 0, y: 3, z: 38 },
  { x: -24, y: 0, z: -14 },
  { x: 24, y: 0, z: -14 }
];
var NEONSTADT_WAYPOINTS = [
  { id: "mitte", position: { x: 0, y: 0, z: 0 }, links: ["sued", "nord", "gasse-w", "gasse-o"] },
  { id: "sued", position: { x: 0, y: 0, z: -8 }, links: ["mitte", "sued-aussen", "sued-w", "sued-o"] },
  { id: "nord", position: { x: 0, y: 0, z: 8 }, links: ["mitte", "nord-aussen", "nord-w", "nord-o"] },
  { id: "sued-aussen", position: { x: 0, y: 0, z: -34 }, links: ["sued", "ecke-sw", "ecke-so"] },
  { id: "nord-aussen", position: { x: 0, y: 0, z: 30 }, links: ["nord", "ecke-nw", "ecke-no"] },
  ...[-1, 1].flatMap((side) => {
    const s = side < 0 ? "w" : "o", x = side * 24, hx = side * 36;
    return [
      { id: `gasse-${s}`, position: { x, y: 0, z: 0 }, links: ["mitte", `sued-${s}`, `nord-${s}`] },
      { id: `sued-${s}`, position: { x, y: 0, z: -8 }, links: ["sued", `gasse-${s}`, `ecke-s${s}`] },
      { id: `nord-${s}`, position: { x, y: 0, z: 8 }, links: ["nord", `gasse-${s}`, `ecke-n${s}`] },
      { id: `ecke-s${s}`, position: { x, y: 0, z: -34 }, links: ["sued-aussen", `sued-${s}`, `auffahrt-s${s}`] },
      { id: `ecke-n${s}`, position: { x, y: 0, z: 30 }, links: ["nord-aussen", `nord-${s}`, `auffahrt-n${s}`, `dach-fuss-${s}`] },
      { id: `auffahrt-s${s}`, position: { x: hx, y: 0, z: -28 }, links: [`ecke-s${s}`, `dach-s${s}`] },
      { id: `auffahrt-n${s}`, position: { x: hx, y: 0, z: 28 }, links: [`ecke-n${s}`, `dach-n${s}`] },
      { id: `dach-s${s}`, position: { x: hx, y: 3, z: -14 }, links: [`auffahrt-s${s}`, `hochstrasse-${s}`] },
      { id: `hochstrasse-${s}`, position: { x: hx, y: 3, z: 0 }, links: [`dach-s${s}`, `dach-n${s}`] },
      { id: `dach-n${s}`, position: { x: hx, y: 3, z: 14 }, links: [`hochstrasse-${s}`, `auffahrt-n${s}`] },
      { id: `dach-fuss-${s}`, position: { x: side * 26, y: 0, z: 38 }, links: [`ecke-n${s}`, `dach-oben-${s}`] },
      { id: `dach-oben-${s}`, position: { x: side * 12, y: 3, z: 38 }, links: [`dach-fuss-${s}`, "dach-mitte"] }
    ];
  }),
  { id: "dach-mitte", position: { x: 0, y: 3, z: 38 }, links: ["dach-oben-w", "dach-oben-o"] }
];
var NEONSTADT_DECOR = [
  // Hochhaus-Collider decken den ganzen Sockel ab; Fenster und Reklamen hängen darüber.
  ...[-1, 1].flatMap((side) => [-20, 20].map((z) => ({ kind: "hochhaus", position: { x: side * 16, y: 0, z }, yaw: 0, scale: 1 }))),
  ...[-1, 1].flatMap((side) => [-40, 0, 40].map((z) => ({ kind: "hochhaus", position: { x: side * 52, y: 0, z }, yaw: 0, scale: z === 0 ? 1.4 : 1.1 }))),
  ...[-1, 1].flatMap((side) => [-48, 48].map((z) => ({ kind: "neonreklame", position: { x: side * 28, y: 0, z }, yaw: z < 0 ? 0 : Math.PI, scale: 1 }))),
  ...[-1, 1].flatMap((side) => [-32, 32].map((z) => ({ kind: "strassenlaterne", position: { x: side * 48, y: 0, z }, yaw: side * Math.PI / 2, scale: 1 })))
];

// src/shared/arenas/vulkan.ts
var D3 = Math.PI / 4;
var VULKAN_TERRAIN = {
  waves: [
    { amplitude: 0.024, wavelength: 41, direction: 0.6 },
    { amplitude: 0.012, wavelength: 31, direction: 2.2, phase: 1 }
  ],
  hills: [
    // Außenring Süd
    { x: -36, z: -45, radius: 3.2, length: 4.7, yaw: D3, height: 0.28 },
    { x: -13, z: -45, radius: 2.6, length: 4.2, yaw: 0, height: -0.2 },
    { x: 14, z: -45, radius: 3.2, length: 4.7, yaw: D3, height: -0.28 },
    { x: 23, z: -45, radius: 3.2, length: 8.9, yaw: 2 * D3, height: 0.25 },
    { x: 35, z: -44, radius: 3.4, length: 5, yaw: D3, height: 0.22 },
    // Außenring Nord
    { x: -35, z: 44, radius: 3.4, length: 5, yaw: D3, height: -0.16 },
    { x: -26, z: 44, radius: 3.2, length: 9.5, yaw: 2 * D3, height: -0.2 },
    { x: 13, z: 43, radius: 2.6, length: 4.2, yaw: D3, height: 0.23 },
    { x: 36, z: 45, radius: 3.2, length: 4.7, yaw: D3, height: 0.28 },
    // Seitengassen
    { x: -48, z: -27, radius: 2.2, length: 3.3, yaw: 0, height: -0.13 },
    { x: 48, z: -27, radius: 2.2, length: 3.3, yaw: 0, height: 0.14 }
  ],
  rim: { height: 0.35, width: 10, blend: 16 }
};
var VULKAN_ARENA = {
  id: "vulkan",
  name: "Feuer-und-Eis-Vulkan",
  ground: { id: "vulkan-boden", position: { x: 0, y: -0.5, z: 0 }, size: { x: 118, y: 1, z: 114 }, yaw: 0, color: 8735546 },
  bounds: { minX: -58, maxX: 58, minZ: -56, maxZ: 56 },
  dropEdges: [{ edge: "maxZ", min: -5, max: 5 }],
  boxes: [
    { id: "wand-nord", position: { x: 0, y: 2, z: -56 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: 5792124 },
    { id: "wand-sued-west", position: { x: -31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 7552822 },
    { id: "wand-sued-ost", position: { x: 31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: 10472930 },
    { id: "wand-west", position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 110 }, yaw: 0, color: 7552822 },
    { id: "wand-ost", position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 110 }, yaw: 0, color: 10472930 },
    { id: "absturz-warnkante", position: { x: 0, y: 0.025, z: 54.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 16766011 },
    { id: "absturz-pfosten--5", position: { x: -5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16766011 },
    { id: "absturz-pfosten-5", position: { x: 5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16766011 },
    // Stumpfe Anschlüsse ohne überlappende Deckflächen, überall acht Meter Fahrbahnbreite.
    { id: "hochweg-ring-west", position: { x: -30, y: 1.5, z: 0 }, size: { x: 8, y: 3, z: 44 }, yaw: 0, color: 12020297 },
    { id: "hochweg-ring-ost", position: { x: 30, y: 1.5, z: 0 }, size: { x: 8, y: 3, z: 44 }, yaw: 0, color: 9687013 },
    { id: "hochweg-nord-ring", position: { x: 0, y: 1.5, z: -30 }, size: { x: 68, y: 3, z: 8 }, yaw: 0, color: 9277866 },
    { id: "hochweg-nord-suedring", position: { x: 0, y: 1.5, z: 30 }, size: { x: 68, y: 3, z: 8 }, yaw: 0, color: 9277866 }
  ],
  ramps: [
    // Innen UND außen zugänglich: niemand bleibt im Kraterboden eingeschlossen.
    { id: "krater-aussen-s", position: { x: 0, y: 0, z: -40 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 16757575 },
    { id: "krater-innen-s", position: { x: 0, y: 0, z: -20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 16757575 },
    { id: "krater-aussen-n", position: { x: 0, y: 0, z: 40 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 10479871 },
    { id: "krater-innen-n", position: { x: 0, y: 0, z: 20 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 10479871 },
    { id: "krater-aussen-w", position: { x: -40, y: 0, z: 0 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI / 2, color: 16757575 },
    { id: "krater-innen-w", position: { x: -20, y: 0, z: 0 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: -Math.PI / 2, color: 16757575 },
    { id: "krater-aussen-o", position: { x: 40, y: 0, z: 0 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: -Math.PI / 2, color: 10479871 },
    { id: "krater-innen-o", position: { x: 20, y: 0, z: 0 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI / 2, color: 10479871 }
  ],
  spawns: [
    { position: { x: 0, y: 0, z: -9 }, heading: 0 },
    { position: { x: 0, y: 0, z: 9 }, heading: Math.PI },
    { position: { x: -9, y: 0, z: 0 }, heading: Math.PI / 2 },
    { position: { x: 9, y: 0, z: 0 }, heading: -Math.PI / 2 },
    { position: { x: -44, y: 0, z: -36 }, heading: towardCenter(-44, -36) },
    { position: { x: 44, y: 0, z: -36 }, heading: towardCenter(44, -36) },
    { position: { x: -44, y: 0, z: 36 }, heading: towardCenter(-44, 36) },
    { position: { x: 44, y: 0, z: 36 }, heading: towardCenter(44, 36) }
  ],
  gadgets: [
    // Spiegelung an z = 0; warme und kalte Hälfte haben je zwei gut umfahrbare Flächen.
    { id: "vulkan-lava-s", kind: "lava", position: { x: -14, y: 0, z: -8 }, yaw: 0, radius: 2 },
    { id: "vulkan-lava-n", kind: "lava", position: { x: -14, y: 0, z: 8 }, yaw: 0, radius: 2 },
    { id: "vulkan-eis-s", kind: "eis", position: { x: 14, y: 0, z: -8 }, yaw: 0, radius: 2.5 },
    { id: "vulkan-eis-n", kind: "eis", position: { x: 14, y: 0, z: 8 }, yaw: 0, radius: 2.5 },
    { id: "vulkan-geysir-s", kind: "frostgeysir", position: { x: 19, y: 0, z: -20 }, yaw: 0, radius: 2, phase: 0 },
    { id: "vulkan-geysir-n", kind: "frostgeysir", position: { x: 19, y: 0, z: 20 }, yaw: 0, radius: 2, phase: 0 },
    { id: "vulkan-feder-s", kind: "sprungfeder", position: { x: -19, y: 0, z: -20 }, yaw: 0, size: { x: 3, z: 3 } },
    { id: "vulkan-feder-n", kind: "sprungfeder", position: { x: -19, y: 0, z: 20 }, yaw: 0, size: { x: 3, z: 3 } },
    { id: "vulkan-boost-w", kind: "boost", position: { x: -43, y: 0, z: -18 }, yaw: 0, size: { x: 3.2, z: 5 } },
    { id: "vulkan-boost-o", kind: "boost", position: { x: 43, y: 0, z: -18 }, yaw: 0, size: { x: 3.2, z: 5 } },
    { id: "vulkan-holo-w", kind: "holoschild", position: { x: -43, y: 0, z: 18 }, yaw: towardCenter(-43, 18), text: "GLUT & GLETSCHER" },
    { id: "vulkan-holo-o", kind: "holoschild", position: { x: 43, y: 0, z: 18 }, yaw: towardCenter(43, 18), text: "GLUT & GLETSCHER" }
  ],
  terrain: VULKAN_TERRAIN
};
var VULKAN_CRATES = [
  { x: 0, y: 0, z: 0 },
  { x: -14, y: 0, z: 0 },
  { x: 14, y: 0, z: 0 },
  { x: 0, y: 0, z: -12 },
  { x: 0, y: 0, z: 12 },
  { x: -30, y: 3, z: 0 },
  { x: 30, y: 3, z: 0 },
  { x: 0, y: 3, z: -30 },
  { x: 0, y: 3, z: 30 },
  { x: -47.5, y: 0, z: 0 },
  { x: 47.5, y: 0, z: 0 },
  { x: 0, y: 0, z: -47.5 },
  { x: 0, y: 0, z: 47.5 }
];
var VULKAN_WAYPOINTS = [
  { id: "krater", position: { x: 0, y: 0, z: 0 }, links: ["innen-w", "innen-o", "innen-s", "innen-n"] },
  { id: "innen-w", position: { x: -12, y: 0, z: 0 }, links: ["krater", "ring-innen-w"] },
  { id: "innen-o", position: { x: 12, y: 0, z: 0 }, links: ["krater", "ring-innen-o"] },
  ...[-1, 1].flatMap((side) => {
    const s = side < 0 ? "s" : "n";
    return [
      { id: `innen-${s}`, position: { x: 0, y: 0, z: side * 12 }, links: ["krater", `ring-innen-${s}`] },
      { id: `ring-innen-${s}`, position: { x: 0, y: 3, z: side * 26 }, links: [`innen-${s}`, `ring-${s}`] },
      { id: `ring-${s}`, position: { x: 0, y: 3, z: side * 30 }, links: [`ring-innen-${s}`, `ring-aussen-${s}`, `ring-w${s}`, `ring-o${s}`] },
      { id: `ring-aussen-${s}`, position: { x: 0, y: 3, z: side * 34 }, links: [`ring-${s}`, `aussen-${s}`] },
      { id: `aussen-${s}`, position: { x: 0, y: 0, z: side * 48 }, links: [`ring-aussen-${s}`, `aussen-w${s}`, `aussen-o${s}`] },
      { id: `ring-w${s}`, position: { x: -30, y: 3, z: side * 30 }, links: [`ring-${s}`, "ring-w"] },
      { id: `ring-o${s}`, position: { x: 30, y: 3, z: side * 30 }, links: [`ring-${s}`, "ring-o"] },
      { id: `aussen-w${s}`, position: { x: -44, y: 0, z: side * 48 }, links: [`aussen-${s}`, "aussen-w"] },
      { id: `aussen-o${s}`, position: { x: 44, y: 0, z: side * 48 }, links: [`aussen-${s}`, "aussen-o"] }
    ];
  }),
  { id: "ring-innen-w", position: { x: -26, y: 3, z: 0 }, links: ["innen-w", "ring-w"] },
  { id: "ring-innen-o", position: { x: 26, y: 3, z: 0 }, links: ["innen-o", "ring-o"] },
  { id: "ring-w", position: { x: -30, y: 3, z: 0 }, links: ["ring-ws", "ring-wn", "ring-innen-w", "ring-aussen-w"] },
  { id: "ring-o", position: { x: 30, y: 3, z: 0 }, links: ["ring-os", "ring-on", "ring-innen-o", "ring-aussen-o"] },
  { id: "ring-aussen-w", position: { x: -34, y: 3, z: 0 }, links: ["ring-w", "aussen-w"] },
  { id: "ring-aussen-o", position: { x: 34, y: 3, z: 0 }, links: ["ring-o", "aussen-o"] },
  { id: "aussen-w", position: { x: -48, y: 0, z: 0 }, links: ["aussen-ws", "aussen-wn", "ring-aussen-w"] },
  { id: "aussen-o", position: { x: 48, y: 0, z: 0 }, links: ["aussen-os", "aussen-on", "ring-aussen-o"] }
];
var VULKAN_DECOR = [
  // Randverankerter, rein optischer Bodenbelag: zwei Hälften, Physikoberfläche bleibt y = 0.
  { kind: "vulkanboden", position: { x: 0, y: 0, z: 56 }, yaw: 0, scale: 1 },
  ...[-1, 1].flatMap((side) => [-15, 15].map((z) => ({ kind: "felsen", position: { x: side * 15, y: 0, z }, yaw: 0, scale: 1 }))),
  ...[-42, 0, 42].map((z) => ({ kind: "vulkankegel", position: { x: -52, y: 0, z }, yaw: 0, scale: 1.1 })),
  ...[-42, 0, 42].map((z) => ({ kind: "eiszapfen", position: { x: 52, y: 0, z }, yaw: 0, scale: 1.2 })),
  ...[-1, 1].map((side) => ({ kind: "lavastrom", position: { x: -51, y: 0, z: side * 22 }, yaw: 0, scale: 1 }))
];

// src/shared/arenas/weltall.ts
var WAND = 2761552;
var PLATTFORM_W = 7031760;
var PLATTFORM_O = 4161480;
var GIPFEL = 9067744;
var WELTALL_ARENA = {
  id: "weltall",
  name: "Sternen-Himmelsinseln",
  theme: "weltall",
  gravityScale: 0.72,
  ground: { id: "weltall-insel", position: { x: 0, y: -0.5, z: 0 }, size: { x: 118, y: 1, z: 114 }, yaw: 0, color: 2894435 },
  bounds: { minX: -58, maxX: 58, minZ: -56, maxZ: 56 },
  dropEdges: [{ edge: "maxZ", min: -5, max: 5 }],
  boxes: [
    { id: "wand-nord", position: { x: 0, y: 2, z: -56 }, size: { x: 118, y: 4, z: 2 }, yaw: 0, color: WAND },
    { id: "wand-sued-west", position: { x: -31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: WAND },
    { id: "wand-sued-ost", position: { x: 31.5, y: 2, z: 56 }, size: { x: 53, y: 4, z: 2 }, yaw: 0, color: WAND },
    { id: "wand-west", position: { x: -58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: WAND },
    { id: "wand-ost", position: { x: 58, y: 2, z: 0 }, size: { x: 2, y: 4, z: 112 }, yaw: 0, color: WAND },
    // Absturzkante in Warnfarben (Gelb/Rot) – nicht in den Cyan/Pink-Tönen der Portale und Rampen.
    { id: "absturz-warnkante", position: { x: 0, y: 0.025, z: 54.8 }, size: { x: 10, y: 0.05, z: 0.8 }, yaw: 0, color: 16758531 },
    { id: "absturz-pfosten--5", position: { x: -5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16726832 },
    { id: "absturz-pfosten-5", position: { x: 5, y: 0.8, z: 55.2 }, size: { x: 0.5, y: 1.6, z: 0.5 }, yaw: 0, color: 16726832 },
    // Nordkomplex reicht bis an die Bande: keine engen Taschen dahinter.
    { id: "gipfel", position: { x: 0, y: 2.75, z: -47 }, size: { x: 14, y: 5.5, z: 16 }, yaw: 0, color: GIPFEL },
    { id: "terrasse-west", position: { x: -18.5, y: 1.5, z: -47 }, size: { x: 23, y: 3, z: 16 }, yaw: 0, color: PLATTFORM_W },
    { id: "terrasse-ost", position: { x: 18.5, y: 1.5, z: -47 }, size: { x: 23, y: 3, z: 16 }, yaw: 0, color: PLATTFORM_O },
    // Himmelsplattformen: Innenkante x = ±30, Ziel der Sprungschanzen. Sie reichen bis an die Bande,
    // damit niemand nach einem Schanzensprung hinten herunterrollt oder in einem Gang dahinter festhängt.
    { id: "himmelsplattform-west", position: { x: -43.5, y: 1.5, z: 0 }, size: { x: 27, y: 3, z: 24 }, yaw: 0, color: PLATTFORM_W },
    { id: "himmelsplattform-ost", position: { x: 43.5, y: 1.5, z: 0 }, size: { x: 27, y: 3, z: 24 }, yaw: 0, color: PLATTFORM_O }
  ],
  ramps: [
    // Boden -> Terrassen (3 m), von Süden her.
    { id: "terrasse-auffahrt-w", position: { x: -25, y: 0, z: -33 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 16728016 },
    { id: "terrasse-auffahrt-o", position: { x: 25, y: 0, z: -33 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 3142655 },
    // Terrassen -> Gipfel (5,5 m).
    { id: "gipfel-auffahrt-w", position: { x: -11.97, y: 3, z: -47 }, width: 8, length: 10, rise: 2.5, thickness: 0.28, yaw: Math.PI / 2, color: 9333759 },
    { id: "gipfel-auffahrt-o", position: { x: 11.97, y: 3, z: -47 }, width: 8, length: 10, rise: 2.5, thickness: 0.28, yaw: -Math.PI / 2, color: 9333759 },
    // Boden -> Himmelsplattformen, je eine Auffahrt im Norden und Süden.
    { id: "plattform-w-nord", position: { x: -37, y: 0, z: -18 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 16728016 },
    { id: "plattform-w-sued", position: { x: -37, y: 0, z: 18 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 16728016 },
    { id: "plattform-o-nord", position: { x: 37, y: 0, z: -18 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: 0, color: 3142655 },
    { id: "plattform-o-sued", position: { x: 37, y: 0, z: 18 }, width: 8, length: 12, rise: 3, thickness: 0.28, yaw: Math.PI, color: 3142655 }
  ],
  spawns: [
    { position: { x: -26, y: 0, z: -16 }, heading: towardCenter(-26, -16) },
    { position: { x: 26, y: 0, z: -16 }, heading: towardCenter(26, -16) },
    { position: { x: -26, y: 0, z: 30 }, heading: towardCenter(-26, 30) },
    { position: { x: 26, y: 0, z: 30 }, heading: towardCenter(26, 30) },
    { position: { x: 0, y: 0, z: -11 }, heading: 0 },
    // Weiter weg von der Absturzkante (vorher z = 44, nur 12 m davor); z = 34 läge im Magnetfeld.
    { position: { x: -8, y: 0, z: 36 }, heading: Math.PI },
    { position: { x: -50, y: 0, z: 28 }, heading: towardCenter(-50, 28) },
    { position: { x: 50, y: 0, z: 28 }, heading: towardCenter(50, 28) }
  ],
  gadgets: [
    // Schanzen 12 m vor der Innenkante (x = ±30) der Himmelsplattformen, Blick nach außen.
    // Stärke 1,1: Mit Standardstärke streift der Sprung die 3-m-Kante (simuliert), so landet man sicher oben.
    { id: "weltall-katapult-w", kind: "katapult", position: { x: -18, y: 0, z: -6 }, yaw: -Math.PI / 2, size: { x: 3.5, z: 4 }, power: 1.1 },
    { id: "weltall-katapult-o", kind: "katapult", position: { x: 18, y: 0, z: -6 }, yaw: Math.PI / 2, size: { x: 3.5, z: 4 }, power: 1.1 },
    { id: "weltall-antigrav", kind: "antigrav", position: { x: 0, y: 0, z: -20 }, yaw: 0, radius: 2.6 },
    { id: "weltall-ring-w", kind: "turboring", position: { x: -12, y: 1.4, z: 22 }, yaw: 0, radius: 2.4 },
    { id: "weltall-ring-o", kind: "turboring", position: { x: 12, y: 1.4, z: 22 }, yaw: 0, radius: 2.4 },
    { id: "weltall-boost-w", kind: "boost", position: { x: -12, y: 0, z: -30 }, yaw: 0, size: { x: 3.2, z: 5 } },
    { id: "weltall-boost-o", kind: "boost", position: { x: 12, y: 0, z: -30 }, yaw: 0, size: { x: 3.2, z: 5 } },
    { id: "weltall-tele-w", kind: "teleporter", position: { x: -48, y: 0, z: -28 }, yaw: towardCenter(-48, -28), radius: 1.8, link: "weltall-tele-o" },
    { id: "weltall-tele-o", kind: "teleporter", position: { x: 48, y: 0, z: -28 }, yaw: towardCenter(48, -28), radius: 1.8, link: "weltall-tele-w" },
    { id: "weltall-schild-w", kind: "schildkuppel", position: { x: -36, y: 0, z: 38 }, yaw: 0, radius: 2.2 },
    { id: "weltall-schild-o", kind: "schildkuppel", position: { x: 36, y: 0, z: 38 }, yaw: 0, radius: 2.2 },
    { id: "weltall-magnet", kind: "magnet", position: { x: 0, y: 0, z: 27 }, yaw: 0, radius: 6 }
  ]
};
var WELTALL_CRATES = [
  { x: 0, y: 0, z: 0 },
  { x: -12, y: 0, z: 0 },
  { x: 12, y: 0, z: 0 },
  { x: -24, y: 0, z: 0 },
  { x: 24, y: 0, z: 0 },
  { x: -37, y: 3, z: 0 },
  { x: 37, y: 3, z: 0 },
  { x: 0, y: 0, z: -30 },
  { x: 0, y: 5.5, z: -47 },
  { x: 0, y: 0, z: 18 },
  { x: 0, y: 0, z: 36 }
];
var WELTALL_WAYPOINTS = [
  { id: "mitte", position: { x: 0, y: 0, z: 0 }, links: ["nord-1", "sued-1", "w1", "o1"] },
  { id: "nord-1", position: { x: 0, y: 0, z: -10 }, links: ["mitte", "nord-w", "nord-o"] },
  { id: "nord-2", position: { x: 0, y: 0, z: -30 }, links: ["nord-w", "nord-o"] },
  { id: "sued-1", position: { x: 0, y: 0, z: 16 }, links: ["mitte", "sued-2", "ring-w", "ring-o"] },
  { id: "sued-2", position: { x: 0, y: 0, z: 36 }, links: ["sued-1", "sw", "so"] },
  { id: "gipfel", position: { x: 0, y: 5.5, z: -47 }, links: ["gipfelrampe-w", "gipfelrampe-o"] },
  ...[-1, 1].flatMap((side) => {
    const s = side < 0 ? "w" : "o";
    return [
      { id: `${s}1`, position: { x: side * 12, y: 0, z: 0 }, links: ["mitte", `${s}2`] },
      { id: `${s}2`, position: { x: side * 24, y: 0, z: 0 }, links: [`${s}1`, `seite-nord-${s}`, `seite-sued-${s}`] },
      { id: `seite-nord-${s}`, position: { x: side * 24, y: 0, z: -12 }, links: [`${s}2`, `terrasse-fuss-${s}`] },
      { id: `seite-sued-${s}`, position: { x: side * 24, y: 0, z: 14 }, links: [`${s}2`, `ring-${s}`, `s${s}`] },
      { id: `ring-${s}`, position: { x: side * 12, y: 0, z: 22 }, links: ["sued-1", `seite-sued-${s}`] },
      { id: `s${s}`, position: { x: side * 26, y: 0, z: 28 }, links: [`seite-sued-${s}`, "sued-2", `p${s}-fuss-s`] },
      { id: `nord-${s}`, position: { x: side * 7, y: 0, z: -24 }, links: ["nord-1", "nord-2", `terrasse-fuss-${s}`] },
      { id: `terrasse-fuss-${s}`, position: { x: side * 25, y: 0, z: -26 }, links: [`nord-${s}`, `seite-nord-${s}`, `terrasse-${s}`, `p${s}-fuss-n`] },
      { id: `terrasse-${s}`, position: { x: side * 25, y: 3, z: -41 }, links: [`terrasse-fuss-${s}`, `terrasse-innen-${s}`] },
      { id: `terrasse-innen-${s}`, position: { x: side * 20, y: 3, z: -47 }, links: [`terrasse-${s}`, `gipfelrampe-${s}`] },
      { id: `gipfelrampe-${s}`, position: { x: side * 9, y: 5, z: -47 }, links: [`terrasse-innen-${s}`, "gipfel"] },
      { id: `p${s}-fuss-n`, position: { x: side * 37, y: 0, z: -25 }, links: [`terrasse-fuss-${s}`, `p${s}-n`] },
      { id: `p${s}-n`, position: { x: side * 37, y: 3, z: -10 }, links: [`p${s}-fuss-n`, `p${s}-mitte`] },
      { id: `p${s}-mitte`, position: { x: side * 37, y: 3, z: 0 }, links: [`p${s}-n`, `p${s}-s`] },
      { id: `p${s}-s`, position: { x: side * 37, y: 3, z: 10 }, links: [`p${s}-mitte`, `p${s}-fuss-s`] },
      { id: `p${s}-fuss-s`, position: { x: side * 37, y: 0, z: 25 }, links: [`p${s}-s`, `s${s}`] }
    ];
  })
];
var WELTALL_DECOR = [
  // Ferne Kulisse unterhalb und außerhalb der Insel (ohne Collider).
  { kind: "planet", position: { x: -120, y: -70, z: -150 }, yaw: 0.4, scale: 1 },
  { kind: "planet", position: { x: 140, y: -40, z: 120 }, yaw: -0.8, scale: 0.45 },
  // Deko-Sternentor hinter der geschlossenen Nordseite – nicht hinter der Absturzlücke im Süden (wirkte wie ein Ziel).
  { kind: "sternenportal", position: { x: 0, y: 14, z: -88 }, yaw: 0, scale: 1.2 },
  { kind: "asteroid", position: { x: -76, y: -6, z: -18 }, yaw: 0.3, scale: 1.3 },
  { kind: "asteroid", position: { x: 74, y: -10, z: 32 }, yaw: 1.7, scale: 1 },
  { kind: "asteroid", position: { x: -34, y: -18, z: 80 }, yaw: 2.4, scale: 1.6 },
  { kind: "asteroid", position: { x: 42, y: -14, z: -82 }, yaw: 0.9, scale: 1.2 },
  { kind: "asteroid", position: { x: 16, y: -26, z: 96 }, yaw: 4.1, scale: 0.8 },
  { kind: "satellit", position: { x: -72, y: 16, z: 34 }, yaw: 0.6, scale: 1 },
  { kind: "satellit", position: { x: 70, y: 20, z: -40 }, yaw: -2.2, scale: 1 },
  // Kristallsäulen im Fahrbereich, mit Collider (siehe decorColliders.ts).
  ...[-1, 1].flatMap((side) => [
    { kind: "kristall", position: { x: side * 14, y: 0, z: -18 }, yaw: side * 0.4, scale: 1 },
    { kind: "kristall", position: { x: side * 16, y: 0, z: 38 }, yaw: -side * 0.3, scale: 1 }
  ]),
  // Kristallklippen außerhalb der Insel.
  ...[-1, 1].flatMap((side) => [-40, 30].map((z) => ({ kind: "kristall", position: { x: side * 66, y: -4, z }, yaw: z * 0.05, scale: 1.6 })))
];

// src/shared/arenas/catalog.ts
function withCombat(arena, crates, nodes, decor) {
  const adapted = { ...arena, gadgets: [...arena.gadgets ?? GADGET_LAYOUTS[arena.id] ?? [], ...PORTAL_LAYOUTS[arena.id] ?? []], boxes: [...arena.boxes, ...decorColliderBoxes(decor)], itemSpawns: crates, waypoints: nodes.map((node) => ({ id: node.id, position: node.position, neighbors: node.links })), decor };
  arena.itemSpawns ??= adapted.itemSpawns;
  arena.waypoints ??= adapted.waypoints;
  arena.decor ??= adapted.decor;
  return adapted;
}
var COMBAT_ARENAS = [
  TEST_ARENA,
  withCombat(JUNKYARD_ARENA, JUNKYARD_CRATES, JUNKYARD_WAYPOINTS, JUNKYARD_DECOR),
  withCombat(KIDSROOM_ARENA, KIDSROOM_CRATES, KIDSROOM_WAYPOINTS, KIDSROOM_DECOR),
  withCombat(WORKSHOP_ARENA, WORKSHOP_CRATES, WORKSHOP_WAYPOINTS, WORKSHOP_DECOR),
  withCombat(NEONSTADT_ARENA, NEONSTADT_CRATES, NEONSTADT_WAYPOINTS, NEONSTADT_DECOR),
  withCombat(VULKAN_ARENA, VULKAN_CRATES, VULKAN_WAYPOINTS, VULKAN_DECOR),
  withCombat(WELTALL_ARENA, WELTALL_CRATES, WELTALL_WAYPOINTS, WELTALL_DECOR)
];
function getArenaById(id) {
  return COMBAT_ARENAS.find((arena) => arena.id === id) ?? COMBAT_ARENAS[1];
}

// src/shared/math.ts
var vec3 = (x = 0, y = 0, z = 0) => ({ x, y, z });
var clamp = (value, min, max) => Math.max(min, Math.min(max, value));
var length2 = (v) => Math.hypot(v.x, v.z);
var dot2 = (a, b) => a.x * b.x + a.z * b.z;
var forward = (heading) => ({ x: Math.sin(heading), z: Math.cos(heading) });
var wrapAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
var lerpAngle = (a, b, alpha) => a + wrapAngle(b - a) * alpha;
function toLocal(point, center, yaw) {
  const dx = point.x - center.x;
  const dz = point.z - center.z;
  return { x: dx * Math.cos(yaw) - dz * Math.sin(yaw), z: dx * Math.sin(yaw) + dz * Math.cos(yaw) };
}
function rotate2(v, yaw) {
  return { x: v.x * Math.cos(yaw) + v.z * Math.sin(yaw), z: -v.x * Math.sin(yaw) + v.z * Math.cos(yaw) };
}

// src/shared/gadgets.ts
var PORTAL_KINDS = ["tunnel", "tiefgarage", "himmelstor"];
var isPortal = (kind) => PORTAL_KINDS.includes(kind);
var GADGET_RULES = {
  boostSpeed: 21,
  springUp: 9.5,
  springCooldown: 0.8,
  teleportCooldown: 2.2,
  teleportExit: 3,
  magnetPull: 13,
  fanPush: 24,
  spinnerOmega: 1.1,
  spinnerPush: 9,
  spinnerWidth: 0.9,
  pusherAmplitude: 3,
  pusherOmega: 0.9,
  pusherSpeed: 8,
  chargerPeriod: 16,
  chargerActive: 10,
  chargerRate: 9,
  confettiPeriod: 6,
  confettiWindow: 0.35,
  confettiPush: 10,
  ringBoost: 7,
  ringMaxSpeed: 23,
  /** Kurz genug, dass zwei nahe Ringe hintereinander zählen (Durchfahrt wird zusätzlich geprüft). */
  ringCooldown: 0.6,
  bumperPush: 12,
  bumperCooldown: 0.25,
  spinnerCooldown: 0.35,
  pusherCooldown: 0.25,
  /** Magnet: fester Sockel in der Mitte (Kart bleibt außerhalb), Zug flacht davor ab. */
  magnetCore: 0.75,
  magnetSoftZone: 1.2,
  /** Glutgrube: kleiner Hüpfer mit langer Pause, damit man herauslenken kann. */
  lavaHop: 2.4,
  lavaCooldown: 1.1,
  geyserHop: 5,
  geyserHopCooldown: 0.8,
  /** Vorwarnung (nur Anzeige) vor Frost-Geysir und Konfetti-Kanone. */
  warnLead: 1,
  /** Himmelsschanze: echter Sprung über die Rampe. */
  skyJumpUp: 9.5,
  skyJumpForward: 9,
  shieldDuration: 2.5,
  shieldCooldown: 18,
  geyserPeriod: 7,
  geyserWindow: 1,
  geyserFrost: 1.2,
  turntableOmega: 0.8,
  antigravLift: 0.72,
  heightTolerance: 1.4,
  catapultForward: 15,
  catapultUp: 11,
  /** Portale öffnen erst, wenn alle so lange in der Arena waren (kein Hin-und-her). */
  portalOpenAfter: 20
};
var NONE = { grip: 1, acceleration: 1, maxSpeed: 1, spin: 0 };
function gadgetCycle(gadget, elapsed, period) {
  const t = (elapsed + (gadget.phase ?? 0)) % period;
  return t < 0 ? t + period : t;
}
function chargerActive(g2, elapsed) {
  return gadgetCycle(g2, elapsed, GADGET_RULES.chargerPeriod) < GADGET_RULES.chargerActive;
}
function confettiFiring(g2, elapsed) {
  return gadgetCycle(g2, elapsed, GADGET_RULES.confettiPeriod) < GADGET_RULES.confettiWindow;
}
function geyserErupting(g2, elapsed) {
  return gadgetCycle(g2, elapsed, GADGET_RULES.geyserPeriod) < GADGET_RULES.geyserWindow;
}
function spinnerAngle(g2, elapsed) {
  return g2.yaw + (elapsed + (g2.phase ?? 0)) * GADGET_RULES.spinnerOmega;
}
function pusherOffset(g2, elapsed) {
  return Math.sin((elapsed + (g2.phase ?? 0)) * GADGET_RULES.pusherOmega) * GADGET_RULES.pusherAmplitude;
}
function gadgetLocal(g2, p) {
  const dx = p.x - g2.position.x, dz = p.z - g2.position.z;
  const c = Math.cos(g2.yaw), s = Math.sin(g2.yaw);
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}
var dirOf = (yaw) => ({ x: Math.sin(yaw), z: Math.cos(yaw) });
function insideGadget(g2, p, pad = 0) {
  if (g2.radius !== void 0) return Math.hypot(p.x - g2.position.x, p.z - g2.position.z) <= g2.radius + pad;
  const size = g2.size ?? { x: 4, z: 4 };
  const l = gadgetLocal(g2, p);
  return Math.abs(l.x) <= size.x / 2 + pad && Math.abs(l.z) <= size.z / 2 + pad;
}
function atHeight(g2, car, tolerance = GADGET_RULES.heightTolerance) {
  return Math.abs(car.position.y - CONFIG.car.rideHeight - g2.position.y) <= tolerance;
}
function surfaceModifier(arena, car) {
  const gadgets = arena.gadgets;
  if (!gadgets || !car.grounded) return NONE;
  let m = null;
  for (const g2 of gadgets) {
    if (g2.kind !== "eis" && g2.kind !== "oel" && g2.kind !== "teer" && g2.kind !== "pfuetze" && g2.kind !== "lava") continue;
    if (!insideGadget(g2, car.position) || !atHeight(g2, car, 0.6)) continue;
    m ??= { ...NONE };
    if (g2.kind === "eis") {
      m.grip *= 0.16;
      m.acceleration *= 0.7;
    } else if (g2.kind === "oel") {
      m.grip *= 0.1;
      m.spin += 1.4;
    } else if (g2.kind === "teer") {
      m.maxSpeed *= 0.5;
      m.acceleration *= 0.6;
    } else if (g2.kind === "pfuetze") {
      m.maxSpeed *= 0.8;
    } else if (g2.kind === "lava") {
      m.maxSpeed *= 0.8;
    }
  }
  return m ?? NONE;
}
function applyGadgets(arena, car, elapsed, dt, from) {
  const gadgets = arena.gadgets;
  if (!gadgets || car.health <= 0) return;
  const R = GADGET_RULES;
  car.gadgetCooldown = Math.max(0, (car.gadgetCooldown ?? 0) - dt);
  car.gadgetPerkCooldown = Math.max(0, (car.gadgetPerkCooldown ?? 0) - dt);
  car.gadgetBounceCooldown = Math.max(0, (car.gadgetBounceCooldown ?? 0) - dt);
  car.gadgetRingCooldown = Math.max(0, (car.gadgetRingCooldown ?? 0) - dt);
  car.gadgetHopCooldown = Math.max(0, (car.gadgetHopCooldown ?? 0) - dt);
  const start = from ?? { x: car.position.x - car.velocity.x * dt, y: car.position.y - car.velocity.y * dt, z: car.position.z - car.velocity.z * dt };
  for (const g2 of gadgets) {
    switch (g2.kind) {
      case "boost": {
        if (!car.grounded || !insideGadget(g2, car.position) || !atHeight(g2, car, 0.6)) break;
        const d = dirOf(g2.yaw);
        const along = car.velocity.x * d.x + car.velocity.z * d.z;
        if (along < R.boostSpeed) {
          const add = Math.min(R.boostSpeed - along, 40 * dt);
          car.velocity.x += d.x * add;
          car.velocity.z += d.z * add;
        }
        break;
      }
      case "sprungfeder": {
        if (!car.grounded || (car.gadgetCooldown ?? 0) > 0 || !insideGadget(g2, car.position) || !atHeight(g2, car, 0.6)) break;
        car.velocity.y = R.springUp;
        car.grounded = false;
        car.gadgetCooldown = R.springCooldown;
        break;
      }
      case "teleporter": {
        if ((car.gadgetCooldown ?? 0) > 0 || !insideGadget(g2, car.position) || !atHeight(g2, car)) break;
        const target = gadgets.find((o) => o.id === g2.link && o.kind === "teleporter");
        if (!target) break;
        const speed = Math.max(6, Math.hypot(car.velocity.x, car.velocity.z));
        const d = dirOf(target.yaw);
        car.position.x = target.position.x + d.x * R.teleportExit;
        car.position.z = target.position.z + d.z * R.teleportExit;
        car.position.y = target.position.y + CONFIG.car.rideHeight + 0.05;
        car.velocity.x = d.x * speed;
        car.velocity.z = d.z * speed;
        car.velocity.y = 0;
        car.heading = target.yaw;
        car.stuckAnchor = { ...car.position };
        car.stuckTime = 0;
        car.resetAnchor = { ...car.position };
        car.resetRemaining = 0;
        car.gadgetCooldown = R.teleportCooldown;
        return;
      }
      case "magnet": {
        if (!insideGadget(g2, car.position) || !atHeight(g2, car, 2.5)) break;
        const dx = g2.position.x - car.position.x, dz = g2.position.z - car.position.z, dist = Math.hypot(dx, dz);
        const core = R.magnetCore + CONFIG.car.radius;
        const nx = dist > 0.01 ? dx / dist : 0, nz = dist > 0.01 ? dz / dist : 1;
        if (dist < core) {
          car.position.x = g2.position.x - nx * core;
          car.position.z = g2.position.z - nz * core;
          const inward = car.velocity.x * nx + car.velocity.z * nz;
          if (inward > 0) {
            car.velocity.x -= nx * inward;
            car.velocity.z -= nz * inward;
          }
          break;
        }
        const soft = Math.min(1, (dist - core) / R.magnetSoftZone);
        const strength = (R.magnetPull * (1 - dist / ((g2.radius ?? 6) + 0.01)) + 1.5) * soft;
        car.velocity.x += nx * strength * dt;
        car.velocity.z += nz * strength * dt;
        break;
      }
      case "ventilator": {
        if (!insideGadget(g2, car.position) || !atHeight(g2, car, 3)) break;
        const d = dirOf(g2.yaw);
        car.velocity.x += d.x * R.fanPush * dt;
        car.velocity.z += d.z * R.fanPush * dt;
        break;
      }
      case "drehbalken": {
        const len = g2.radius ?? 5;
        if (!atHeight(g2, car) || Math.hypot(car.position.x - g2.position.x, car.position.z - g2.position.z) > len + CONFIG.car.radius) break;
        const a = spinnerAngle(g2, elapsed);
        const ax = Math.sin(a), az = Math.cos(a);
        const px = car.position.x - g2.position.x, pz = car.position.z - g2.position.z;
        const t = Math.max(-len, Math.min(len, px * ax + pz * az));
        const nx = px - ax * t, nz = pz - az * t, dist = Math.hypot(nx, nz);
        const clearance = R.spinnerWidth + CONFIG.car.radius;
        if (dist > clearance) break;
        const normalX = dist > 0.01 ? nx / dist : az;
        const normalZ = dist > 0.01 ? nz / dist : -ax;
        car.position.x += normalX * (clearance - dist);
        car.position.z += normalZ * (clearance - dist);
        if ((car.gadgetBounceCooldown ?? 0) > 0) {
          const inward = car.velocity.x * normalX + car.velocity.z * normalZ;
          if (inward < 0) {
            car.velocity.x -= normalX * inward;
            car.velocity.z -= normalZ * inward;
          }
          break;
        }
        const side = Math.sign(t) || 1;
        const tx = az * side, tz = -ax * side;
        const push = R.spinnerPush * (0.5 + Math.abs(t) / len * 0.5);
        car.velocity.x = tx * push + car.velocity.x * 0.3;
        car.velocity.z = tz * push + car.velocity.z * 0.3;
        if (car.grounded) {
          car.velocity.y = 2.5;
          car.grounded = false;
        }
        car.gadgetBounceCooldown = R.spinnerCooldown;
        break;
      }
      case "schieber": {
        if (!atHeight(g2, car)) break;
        const off = pusherOffset(g2, elapsed);
        const shifted = { ...g2, position: { x: g2.position.x + Math.cos(g2.yaw) * off, y: g2.position.y, z: g2.position.z - Math.sin(g2.yaw) * off } };
        const pad = CONFIG.car.radius * 0.6;
        if (!insideGadget(shifted, car.position, pad)) break;
        const size = g2.size ?? { x: 4, z: 4 };
        const l = gadgetLocal(shifted, car.position);
        const halfX = size.x / 2 + pad, halfZ = size.z / 2 + pad;
        const ax = { x: Math.cos(g2.yaw), z: -Math.sin(g2.yaw) }, az = dirOf(g2.yaw);
        if (halfX - Math.abs(l.x) <= halfZ - Math.abs(l.z)) {
          const vel = Math.cos((elapsed + (g2.phase ?? 0)) * R.pusherOmega) >= 0 ? 1 : -1;
          const sx = Math.abs(l.x) > 0.2 ? Math.sign(l.x) : vel;
          const move = sx * halfX - l.x;
          car.position.x += ax.x * move;
          car.position.z += ax.z * move;
          const along = car.velocity.x * ax.x + car.velocity.z * ax.z;
          if ((car.gadgetBounceCooldown ?? 0) <= 0 && along * sx < R.pusherSpeed) {
            const add = sx * R.pusherSpeed - along;
            car.velocity.x += ax.x * add;
            car.velocity.z += ax.z * add;
            car.gadgetBounceCooldown = R.pusherCooldown;
          } else if (along * sx < 0) {
            car.velocity.x -= ax.x * along;
            car.velocity.z -= ax.z * along;
          }
        } else {
          const sz = Math.sign(l.z) || 1;
          const move = sz * halfZ - l.z;
          car.position.x += az.x * move;
          car.position.z += az.z * move;
          const along = car.velocity.x * az.x + car.velocity.z * az.z;
          if (along * sz < 0) {
            car.velocity.x -= az.x * along;
            car.velocity.z -= az.z * along;
          }
        }
        break;
      }
      case "ladestation": {
        if (!chargerActive(g2, elapsed) || !insideGadget(g2, car.position) || !atHeight(g2, car)) break;
        car.health = Math.min(CONFIG.match.maxHealth, car.health + R.chargerRate * dt);
        break;
      }
      case "konfetti": {
        if (!confettiFiring(g2, elapsed) || (car.gadgetCooldown ?? 0) > 0 || !insideGadget(g2, car.position) || !atHeight(g2, car, 2)) break;
        const d = dirOf(g2.yaw);
        car.velocity.x += d.x * R.confettiPush;
        car.velocity.z += d.z * R.confettiPush;
        car.velocity.y = Math.max(car.velocity.y, 4);
        car.grounded = false;
        car.gadgetCooldown = 1;
        break;
      }
      case "turboring": {
        if ((car.gadgetRingCooldown ?? 0) > 0) break;
        const crossing = ringCrossing(g2, start, car.position);
        if (crossing === 0) break;
        const n = dirOf(g2.yaw);
        car.velocity.x += n.x * crossing * R.ringBoost;
        car.velocity.z += n.z * crossing * R.ringBoost;
        const horizontal = Math.hypot(car.velocity.x, car.velocity.z);
        if (horizontal > R.ringMaxSpeed) {
          car.velocity.x *= R.ringMaxSpeed / horizontal;
          car.velocity.z *= R.ringMaxSpeed / horizontal;
        }
        car.gadgetRingCooldown = R.ringCooldown;
        break;
      }
      case "flipper": {
        const r = (g2.radius ?? 1.4) + CONFIG.car.radius;
        const dx = car.position.x - g2.position.x, dz = car.position.z - g2.position.z, dist = Math.hypot(dx, dz);
        if (dist > r || !atHeight(g2, car)) break;
        const nx = dist > 0.01 ? dx / dist : 1, nz = dist > 0.01 ? dz / dist : 0;
        car.position.x = g2.position.x + nx * r;
        car.position.z = g2.position.z + nz * r;
        if ((car.gadgetBounceCooldown ?? 0) > 0) {
          const inward = car.velocity.x * nx + car.velocity.z * nz;
          if (inward < 0) {
            car.velocity.x -= nx * inward;
            car.velocity.z -= nz * inward;
          }
          break;
        }
        car.velocity.x = nx * R.bumperPush;
        car.velocity.z = nz * R.bumperPush;
        car.gadgetBounceCooldown = R.bumperCooldown;
        break;
      }
      case "schildkuppel": {
        if ((car.gadgetPerkCooldown ?? 0) > 0 || !insideGadget(g2, car.position) || !atHeight(g2, car)) break;
        car.shieldRemaining = Math.max(car.shieldRemaining, R.shieldDuration);
        car.gadgetPerkCooldown = R.shieldCooldown;
        break;
      }
      case "frostgeysir": {
        if (!geyserErupting(g2, elapsed) || !insideGadget(g2, car.position) || !atHeight(g2, car)) break;
        if (car.frostImmuneRemaining <= 0 && car.shieldRemaining <= 0) {
          car.frostRemaining = Math.max(car.frostRemaining, R.geyserFrost);
          car.frostImmuneRemaining = R.geyserFrost + 2;
        }
        if (car.grounded && car.shieldRemaining <= 0 && (car.gadgetHopCooldown ?? 0) <= 0) {
          car.velocity.y = R.geyserHop;
          car.grounded = false;
          car.gadgetHopCooldown = R.geyserHopCooldown;
        }
        break;
      }
      case "drehscheibe": {
        if (!car.grounded || !insideGadget(g2, car.position) || !atHeight(g2, car, 0.6)) break;
        const w = R.turntableOmega * dt;
        const px = car.position.x - g2.position.x, pz = car.position.z - g2.position.z;
        const c = Math.cos(w), s = Math.sin(w);
        car.position.x = g2.position.x + px * c + pz * s;
        car.position.z = g2.position.z - px * s + pz * c;
        car.heading = Math.atan2(Math.sin(car.heading + w), Math.cos(car.heading + w));
        break;
      }
      case "antigrav": {
        if (!insideGadget(g2, car.position) || car.position.y - g2.position.y > 12) break;
        const height = car.position.y - CONFIG.car.rideHeight - g2.position.y;
        car.velocity.y += CONFIG.world.gravity * (arena.gravityScale ?? 1) * (height < 4 ? 1.15 : R.antigravLift) * dt;
        if (car.grounded && car.velocity.y < 3) {
          car.velocity.y = 3;
          car.grounded = false;
        }
        break;
      }
      case "katapult": {
        if (!car.grounded || (car.gadgetCooldown ?? 0) > 0 || !insideGadget(g2, car.position) || !atHeight(g2, car, 0.6)) break;
        const d = dirOf(g2.yaw), p = g2.power ?? 1;
        const signed = car.velocity.x * d.x + car.velocity.z * d.z;
        if (signed < -1) break;
        const along = Math.max(0, signed);
        const forwardSpeed = Math.max(along, R.catapultForward * p);
        car.velocity.x = d.x * forwardSpeed;
        car.velocity.z = d.z * forwardSpeed;
        car.velocity.y = R.catapultUp * p;
        car.heading = wrapAngle(lerpAngle(car.heading, g2.yaw, 0.5));
        car.grounded = false;
        car.gadgetCooldown = 1;
        break;
      }
      case "tunnel":
      case "tiefgarage":
      case "himmelstor": {
        if (!g2.link || !insideGadget(g2, car.position) || !atHeight(g2, car, g2.kind === "himmelstor" ? 4 : 1.4)) break;
        car.portalRequest = g2.link;
        if (g2.kind === "himmelstor" && car.grounded && (car.gadgetCooldown ?? 0) <= 0) {
          const inward = { x: -Math.sin(g2.yaw), z: -Math.cos(g2.yaw) };
          const speedIn = car.velocity.x * inward.x + car.velocity.z * inward.z;
          if (speedIn > 1 && gadgetLocal(g2, car.position).z < 0.4) {
            const add = Math.max(0, R.skyJumpForward - speedIn);
            car.velocity.x += inward.x * add;
            car.velocity.z += inward.z * add;
            car.velocity.y = R.skyJumpUp;
            car.grounded = false;
            car.gadgetCooldown = 1;
          }
        }
        break;
      }
      case "lava": {
        if (!car.grounded || !insideGadget(g2, car.position) || !atHeight(g2, car, 0.6) || (car.gadgetHopCooldown ?? 0) > 0) break;
        car.velocity.y = R.lavaHop;
        car.grounded = false;
        car.gadgetHopCooldown = R.lavaCooldown;
        break;
      }
      default:
        break;
    }
  }
}
function ringCrossing(g2, from, to) {
  const r = g2.radius ?? 2.4;
  if (Math.hypot(to.x - from.x, to.z - from.z) > 3) return 0;
  const a = gadgetLocal(g2, from), b = gadgetLocal(g2, to);
  if (Math.abs(b.z - a.z) < Math.abs(b.x - a.x)) return 0;
  if (a.z > 0 === b.z > 0 || a.z === b.z) return 0;
  const t = a.z / (a.z - b.z);
  const x = a.x + (b.x - a.x) * t;
  const y = from.y + (to.y - from.y) * t - g2.position.y;
  if (Math.hypot(x, y) > r) return 0;
  return b.z > a.z ? 1 : -1;
}

// src/shared/terrain.ts
var TERRAIN_MASK_DEFAULTS = Object.freeze({
  padding: 1,
  blend: 3,
  /** Flache Kreise um Fahrzeug-Spawns bzw. Item-Kisten (Radius in m, ohne padding). */
  spawnRadius: 2.5,
  itemRadius: 1.5,
  /** Gadgets ohne radius/size (z. B. Drehbalken 5 m, Magnet 6 m). */
  gadgetFallbackRadius: 6,
  /** Standard-Übergang der Rand-Maske um Objekte (m). */
  rimBlend: 10,
  /** Boxen ab dieser Höhe, deren Mitte auf/außerhalb von bounds liegt, gelten als Außenwand. */
  outerWallMinHeight: 1.5
});
var groundTop = (arena) => arena.ground.position.y + arena.ground.size.y / 2;
function terrainRaw(spec, x, z) {
  let sum = 0;
  for (const w of spec.waves ?? []) {
    if (!(w.wavelength > 0) || !Number.isFinite(w.amplitude) || !Number.isFinite(w.direction)) continue;
    const k = 2 * Math.PI / w.wavelength;
    sum += w.amplitude * Math.sin(k * (x * Math.sin(w.direction) + z * Math.cos(w.direction)) + (w.phase ?? 0));
  }
  for (const h of spec.hills ?? []) {
    if (!(h.radius > 0) || !Number.isFinite(h.height)) continue;
    const dx = x - h.x, dz = z - h.z;
    if (h.length === void 0 || h.length === h.radius) {
      sum += h.height * Math.exp(-0.5 * (dx * dx + dz * dz) / (h.radius * h.radius));
      continue;
    }
    if (!(h.length > 0) || !Number.isFinite(h.length)) continue;
    const yaw = h.yaw !== void 0 && Number.isFinite(h.yaw) ? h.yaw : 0;
    const along = dx * Math.sin(yaw) + dz * Math.cos(yaw), across = dx * Math.cos(yaw) - dz * Math.sin(yaw);
    sum += h.height * Math.exp(-0.5 * (along * along / (h.length * h.length) + across * across / (h.radius * h.radius)));
  }
  return Number.isFinite(sum) ? sum : 0;
}
var CELL = 4;
var maskCache = /* @__PURE__ */ new WeakMap();
var smoothstep = (edge0, edge1, value) => {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
};
function footprintDistance(f, x, z) {
  if (f.circle) return Math.max(0, Math.hypot(x - f.x, z - f.z) - f.hx);
  const local = toLocal({ x, z }, f, f.yaw);
  return Math.hypot(Math.max(0, Math.abs(local.x) - f.hx), Math.max(0, Math.abs(local.z) - f.hz));
}
function isOuterWall(arena, box) {
  const b = arena.bounds, p = box.position;
  return box.size.y >= TERRAIN_MASK_DEFAULTS.outerWallMinHeight && (p.x <= b.minX || p.x >= b.maxX || p.z <= b.minZ || p.z >= b.maxZ);
}
function buildMask(arena, spec) {
  const padding = Math.max(0, spec.maskPadding ?? TERRAIN_MASK_DEFAULTS.padding);
  const blend = Math.max(TERRAIN_MASK_DEFAULTS.blend, spec.maskBlend ?? TERRAIN_MASK_DEFAULTS.blend);
  const footprints = [];
  const rimFootprints = [];
  const rect = (list, x, z, yaw, sx, sz) => list.push({ circle: false, x, z, yaw, hx: sx / 2, hz: sz / 2 });
  const circle = (list, x, z, radius) => list.push({ circle: true, x, z, yaw: 0, hx: radius, hz: radius });
  const both = (add) => {
    add(footprints);
    add(rimFootprints);
  };
  for (const box of arena.boxes) {
    rect(footprints, box.position.x, box.position.z, box.yaw, box.size.x, box.size.z);
    if (!isOuterWall(arena, box)) rect(rimFootprints, box.position.x, box.position.z, box.yaw, box.size.x, box.size.z);
  }
  for (const ramp of arena.ramps) both((list) => rect(list, ramp.position.x, ramp.position.z, ramp.yaw, ramp.width, ramp.length));
  for (const g3 of arena.gadgets ?? []) {
    if (g3.radius !== void 0) both((list) => circle(list, g3.position.x, g3.position.z, g3.radius));
    else if (g3.size) both((list) => rect(list, g3.position.x, g3.position.z, g3.yaw, g3.size.x, g3.size.z));
    else both((list) => circle(list, g3.position.x, g3.position.z, TERRAIN_MASK_DEFAULTS.gadgetFallbackRadius));
  }
  for (const s of arena.spawns) both((list) => circle(list, s.position.x, s.position.z, TERRAIN_MASK_DEFAULTS.spawnRadius));
  for (const p of arena.itemSpawns ?? []) both((list) => circle(list, p.x, p.z, TERRAIN_MASK_DEFAULTS.itemRadius));
  const b = arena.bounds;
  for (const zone of arena.dropEdges ?? []) {
    const mid = (zone.min + zone.max) / 2, len = Math.abs(zone.max - zone.min);
    if (zone.edge === "minX" || zone.edge === "maxX") rect(rimFootprints, b[zone.edge], mid, 0, 0, len);
    else rect(rimFootprints, mid, b[zone.edge], 0, len, 0);
  }
  const g2 = arena.ground, gc = Math.abs(Math.cos(g2.yaw)), gs = Math.abs(Math.sin(g2.yaw));
  const gex = gc * g2.size.x / 2 + gs * g2.size.z / 2, gez = gs * g2.size.x / 2 + gc * g2.size.z / 2;
  const minX = Math.min(b.minX, g2.position.x - gex), maxX = Math.max(b.maxX, g2.position.x + gex);
  const minZ = Math.min(b.minZ, g2.position.z - gez), maxZ = Math.max(b.maxZ, g2.position.z + gez);
  const nx = Math.max(1, Math.ceil((maxX - minX) / CELL)), nz = Math.max(1, Math.ceil((maxZ - minZ) / CELL));
  const layer = (list, outer) => {
    const grid = Array.from({ length: nx * nz }, () => []);
    list.forEach((f, index) => {
      const c = Math.abs(Math.cos(f.yaw)), s = Math.abs(Math.sin(f.yaw));
      const ex = (f.circle ? f.hx : c * f.hx + s * f.hz) + outer + CUTOFF;
      const ez = (f.circle ? f.hz : s * f.hx + c * f.hz) + outer + CUTOFF;
      const x0 = Math.max(0, Math.floor((f.x - ex - minX) / CELL)), x1 = Math.min(nx - 1, Math.floor((f.x + ex - minX) / CELL));
      const z0 = Math.max(0, Math.floor((f.z - ez - minZ) / CELL)), z1 = Math.min(nz - 1, Math.floor((f.z + ez - minZ) / CELL));
      for (let iz = z0; iz <= z1; iz++) for (let ix = x0; ix <= x1; ix++) grid[iz * nx + ix].push(index);
    });
    return { outer, footprints: list, grid };
  };
  const rimBlend = Math.max(TERRAIN_MASK_DEFAULTS.blend, spec.rim?.blend ?? TERRAIN_MASK_DEFAULTS.rimBlend);
  return {
    padding,
    minX,
    minZ,
    cell: CELL,
    nx,
    nz,
    main: layer(footprints, padding + blend),
    ...spec.rim ? { rim: layer(rimFootprints, padding + rimBlend) } : {}
  };
}
function cacheFor(arena, spec) {
  let cache = maskCache.get(arena);
  if (!cache) {
    cache = buildMask(arena, spec);
    maskCache.set(arena, cache);
  }
  return cache;
}
var CUTOFF = 2;
var inverse8 = (d) => {
  const q = 1 / (d * d), q2 = q * q;
  return q2 * q2;
};
var cutoffWeight = (d, outer) => d <= outer ? 1 : 1 - smoothstep(outer, outer + CUTOFF, d);
function softDistance(arena, cache, layer, edges, x, z) {
  const padding = cache.padding, outer = layer.outer;
  let sum = 0;
  if (edges) {
    const b = arena.bounds, g2 = arena.ground;
    const local = toLocal({ x, z }, g2.position, g2.yaw);
    for (const e of [
      x - b.minX,
      b.maxX - x,
      z - b.minZ,
      b.maxZ - z,
      g2.size.x / 2 - local.x,
      g2.size.x / 2 + local.x,
      g2.size.z / 2 - local.z,
      g2.size.z / 2 + local.z
    ]) {
      if (!(e > padding)) return 0;
      if (e < outer + CUTOFF) sum += cutoffWeight(e, outer) * inverse8(e);
    }
  }
  const ix = Math.floor((x - cache.minX) / cache.cell), iz = Math.floor((z - cache.minZ) / cache.cell);
  if (!(ix >= 0 && iz >= 0 && ix < cache.nx && iz < cache.nz)) return 0;
  for (const index of layer.grid[iz * cache.nx + ix]) {
    const d = footprintDistance(layer.footprints[index], x, z);
    if (d <= padding) return 0;
    if (d < outer + CUTOFF) sum += cutoffWeight(d, outer) * inverse8(d);
  }
  return sum > 0 ? Math.pow(sum, -1 / 8) : Infinity;
}
function terrainMask(arena, x, z) {
  const spec = arena.terrain;
  if (!spec) return 0;
  const cache = cacheFor(arena, spec);
  return smoothstep(cache.padding, cache.main.outer, softDistance(arena, cache, cache.main, true, x, z));
}
function terrainRim(arena, x, z) {
  const rim = arena.terrain?.rim;
  if (!rim || !(rim.width > 0) || !Number.isFinite(rim.height) || rim.height === 0) return 0;
  const b = arena.bounds, w = rim.width;
  const p = (e) => e <= 0 ? 1 : e >= w ? 0 : 0.5 * (1 + Math.cos(Math.PI * e / w));
  const profile = 1 - (1 - p(x - b.minX)) * (1 - p(b.maxX - x)) * (1 - p(z - b.minZ)) * (1 - p(b.maxZ - z));
  if (!(profile > 0)) return 0;
  const g2 = arena.ground, local = toLocal({ x, z }, g2.position, g2.yaw);
  if (Math.abs(local.x) > g2.size.x / 2 || Math.abs(local.z) > g2.size.z / 2) return 0;
  const cache = cacheFor(arena, arena.terrain);
  return rim.height * profile * smoothstep(cache.padding, cache.rim.outer, softDistance(arena, cache, cache.rim, false, x, z));
}
function terrainHeight(arena, x, z) {
  const base = groundTop(arena);
  const spec = arena.terrain;
  const scale = spec?.scale ?? 1;
  if (!spec || !scale || !Number.isFinite(scale)) return base;
  const raw = terrainRaw(spec, x, z);
  const rim = spec.rim ? terrainRim(arena, x, z) : 0;
  if (raw === 0 && rim === 0) return base;
  const mask = raw === 0 ? 0 : terrainMask(arena, x, z);
  const lift = mask * raw + rim;
  return lift === 0 ? base : base + scale * lift;
}
var NORMAL_STEP = 0.05;
function terrainNormal(arena, x, z) {
  const scale = arena.terrain?.scale ?? 1;
  if (!arena.terrain || !scale || !Number.isFinite(scale)) return vec3(0, 1, 0);
  const dx = (terrainHeight(arena, x + NORMAL_STEP, z) - terrainHeight(arena, x - NORMAL_STEP, z)) / (2 * NORMAL_STEP);
  const dz = (terrainHeight(arena, x, z + NORMAL_STEP) - terrainHeight(arena, x, z - NORMAL_STEP)) / (2 * NORMAL_STEP);
  if (dx === 0 && dz === 0) return vec3(0, 1, 0);
  const inv = 1 / Math.hypot(dx, 1, dz);
  return vec3(-dx * inv, inv, -dz * inv);
}
function hasTerrain(arena) {
  const scale = arena.terrain?.scale ?? 1;
  return !!arena.terrain && !!scale && Number.isFinite(scale);
}
var terrainOffset = (arena, x, z) => hasTerrain(arena) ? terrainHeight(arena, x, z) - groundTop(arena) : 0;
var FIELD_STEP = 1;
var FIELD_MARGIN = 0.1;
var fieldCache = /* @__PURE__ */ new WeakMap();
function terrainField(arena) {
  if (!hasTerrain(arena)) return void 0;
  const cached = fieldCache.get(arena);
  if (cached) return cached;
  const g2 = arena.ground, gc = Math.abs(Math.cos(g2.yaw)), gs = Math.abs(Math.sin(g2.yaw));
  const gex = gc * g2.size.x / 2 + gs * g2.size.z / 2, gez = gs * g2.size.x / 2 + gc * g2.size.z / 2;
  const minX = g2.position.x - gex, minZ = g2.position.z - gez;
  const nx = Math.max(1, Math.ceil(2 * gex / FIELD_STEP)), nz = Math.max(1, Math.ceil(2 * gez / FIELD_STEP));
  const vertices = new Float64Array((nx + 1) * (nz + 1));
  let min = Infinity, max = -Infinity;
  for (let iz = 0; iz <= nz; iz++) for (let ix = 0; ix <= nx; ix++) {
    const h = terrainHeight(arena, minX + ix * FIELD_STEP, minZ + iz * FIELD_STEP);
    vertices[iz * (nx + 1) + ix] = h;
    min = Math.min(min, h);
    max = Math.max(max, h);
  }
  const cellMax = new Float64Array(nx * nz);
  for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < nx; ix++) {
    const i = iz * (nx + 1) + ix;
    cellMax[iz * nx + ix] = Math.max(vertices[i], vertices[i + 1], vertices[i + nx + 1], vertices[i + nx + 2]) + FIELD_MARGIN;
  }
  const field = { minX, minZ, step: FIELD_STEP, nx, nz, cellMax, min: min - FIELD_MARGIN, max: max + FIELD_MARGIN };
  fieldCache.set(arena, field);
  return field;
}
function terrainCellMax(field, x, z) {
  const ix = Math.floor((x - field.minX) / field.step), iz = Math.floor((z - field.minZ) / field.step);
  if (!(ix >= 0 && iz >= 0 && ix < field.nx && iz < field.nz)) return -Infinity;
  return field.cellMax[iz * field.nx + ix];
}

// src/shared/types.ts
var NEUTRAL_INPUT = Object.freeze({ throttle: 0, steer: 0, drift: false, item: false, reset: false });

// src/shared/physics.ts
var C = CONFIG.car;
var EPS = CONFIG.world.contactEpsilon;
function sanitizeInput(input) {
  const axis = (value) => typeof value === "number" && Number.isFinite(value) ? clamp(value, -1, 1) : 0;
  return {
    throttle: axis(input?.throttle),
    steer: axis(input?.steer),
    drift: input?.drift === true,
    item: input?.item === true,
    reset: input?.reset === true
  };
}
function createWorld(arena, seed = 1, ids = ["spieler-1"]) {
  if (ids.length < 1 || ids.length > CONFIG.match.maxPlayers || new Set(ids).size !== ids.length) {
    throw new Error("Ein bis vier eindeutige Fahrzeug-IDs erforderlich.");
  }
  return {
    arenaId: arena.id,
    tick: 0,
    elapsed: 0,
    seed: seed >>> 0,
    rngState: seed >>> 0,
    cars: ids.map((id, index) => {
      const spawnIndex = index % arena.spawns.length;
      const spawn = arena.spawns[spawnIndex];
      return {
        id,
        spawnIndex,
        health: CONFIG.match.maxHealth,
        item: null,
        ammo: 0,
        itemHeld: false,
        shieldRemaining: 0,
        spawnProtection: 0,
        frostRemaining: 0,
        frostImmuneRemaining: 0,
        respawnRemaining: 0,
        lastEnemyHit: null,
        gloveRemaining: 0,
        position: { ...spawn.position, y: spawn.position.y + C.rideHeight },
        velocity: vec3(),
        heading: spawn.heading,
        grounded: true,
        groundNormal: vec3(0, 1, 0),
        steering: 0,
        drifting: false,
        wheelAngle: 0,
        resetRemaining: 0,
        resetHeld: false,
        resetAnchor: { ...spawn.position },
        stuckAnchor: { ...spawn.position },
        stuckTime: 0,
        flipTime: 0,
        roll: 0,
        pitch: 0,
        rollVelocity: 0,
        resetCount: 0,
        lastResetReason: null
      };
    })
  };
}
function rampHeight(ramp, point) {
  const local = toLocal(point, ramp.position, ramp.yaw);
  if (Math.abs(local.x) > ramp.width / 2 || Math.abs(local.z) > ramp.length / 2) return void 0;
  return ramp.position.y + (local.z / ramp.length + 0.5) * ramp.rise;
}
function surfacesAt(arena, point) {
  const result = [];
  const groundLocal = toLocal(point, arena.ground.position, arena.ground.yaw);
  if (Math.abs(groundLocal.x) <= arena.ground.size.x / 2 && Math.abs(groundLocal.z) <= arena.ground.size.z / 2) {
    result.push({ height: terrainHeight(arena, point.x, point.z), normal: terrainNormal(arena, point.x, point.z) });
  }
  for (const box of arena.boxes) {
    const local = toLocal(point, box.position, box.yaw);
    if (Math.abs(local.x) <= box.size.x / 2 && Math.abs(local.z) <= box.size.z / 2) {
      result.push({ height: box.position.y + box.size.y / 2, normal: vec3(0, 1, 0) });
    }
  }
  for (const ramp of arena.ramps) {
    const height = rampHeight(ramp, point);
    if (height === void 0) continue;
    const slope = ramp.rise / ramp.length;
    const direction = forward(ramp.yaw);
    const inverseLength = 1 / Math.hypot(1, slope);
    result.push({ height, normal: vec3(-direction.x * slope * inverseLength, inverseLength, -direction.z * slope * inverseLength) });
  }
  return result;
}
function reflectVelocity(car, normal) {
  const approach = dot2(car.velocity, normal);
  if (approach < 0) {
    car.velocity.x -= (1 + C.restitution) * approach * normal.x;
    car.velocity.z -= (1 + C.restitution) * approach * normal.z;
    if (!car.grounded && -approach > C.impactRollThreshold) car.rollVelocity += -approach * C.impactRoll;
  }
}
function collideRectangle(car, center, width, depth, yaw) {
  const local = toLocal(car.position, center, yaw);
  const closest = { x: clamp(local.x, -width / 2, width / 2), z: clamp(local.z, -depth / 2, depth / 2) };
  const delta = { x: local.x - closest.x, z: local.z - closest.z };
  const distance = length2(delta);
  if (distance >= C.radius) return;
  let normal;
  let penetration;
  if (distance > EPS) {
    normal = { x: delta.x / distance, z: delta.z / distance };
    penetration = C.radius - distance;
  } else {
    const gapX = width / 2 - Math.abs(local.x);
    const gapZ = depth / 2 - Math.abs(local.z);
    normal = gapX < gapZ ? { x: local.x >= 0 ? 1 : -1, z: 0 } : { x: 0, z: local.z >= 0 ? 1 : -1 };
    penetration = C.radius + Math.min(gapX, gapZ);
  }
  normal = rotate2(normal, yaw);
  car.position.x += normal.x * (penetration + EPS);
  car.position.z += normal.z * (penetration + EPS);
  reflectVelocity(car, normal);
}
function collideStatic(car, arena, previousFoot) {
  const foot = car.position.y - C.rideHeight;
  const head = car.position.y + C.halfHeight;
  const stepHeight = C.maxStepHeight + (car.grounded ? C.radius * Math.hypot(car.groundNormal.x, car.groundNormal.z) / car.groundNormal.y : 0);
  for (const box of arena.boxes) {
    const top = box.position.y + box.size.y / 2;
    const bottom = box.position.y - box.size.y / 2;
    const local = toLocal(car.position, box.position, box.yaw);
    if (Math.abs(local.x) < box.size.x / 2 && Math.abs(local.z) < box.size.z / 2 && previousFoot + C.rideHeight + C.halfHeight <= bottom && head > bottom) {
      car.position.y = bottom - C.halfHeight - EPS;
      car.velocity.y = Math.min(0, car.velocity.y);
      continue;
    }
    if (head <= bottom || foot >= top - EPS || previousFoot >= top - EPS || car.grounded && previousFoot >= top - stepHeight) continue;
    collideRectangle(car, box.position, box.size.x, box.size.z, box.yaw);
  }
  for (const ramp of arena.ramps) {
    const local = toLocal(car.position, ramp.position, ramp.yaw);
    const top = ramp.position.y + (clamp(local.z / ramp.length, -0.5, 0.5) + 0.5) * ramp.rise;
    if (head <= ramp.position.y || previousFoot >= top - C.maxStepHeight || foot >= top - EPS) continue;
    collideRectangle(car, ramp.position, ramp.width, ramp.length, ramp.yaw);
  }
  const b = arena.bounds;
  const open = (edge, coordinate) => arena.dropEdges?.some((zone) => zone.edge === edge && coordinate > zone.min + C.radius && coordinate < zone.max - C.radius);
  if (!open("minX", car.position.z) && car.position.x < b.minX + C.radius) {
    car.position.x = b.minX + C.radius;
    reflectVelocity(car, { x: 1, z: 0 });
  }
  if (!open("maxX", car.position.z) && car.position.x > b.maxX - C.radius) {
    car.position.x = b.maxX - C.radius;
    reflectVelocity(car, { x: -1, z: 0 });
  }
  if (!open("minZ", car.position.x) && car.position.z < b.minZ + C.radius) {
    car.position.z = b.minZ + C.radius;
    reflectVelocity(car, { x: 0, z: 1 });
  }
  if (!open("maxZ", car.position.x) && car.position.z > b.maxZ - C.radius) {
    car.position.z = b.maxZ - C.radius;
    reflectVelocity(car, { x: 0, z: -1 });
  }
}
function collideCars(a, b, onImpact) {
  if (Math.abs(a.position.y - b.position.y) >= C.halfHeight * 2) return;
  const dx = b.position.x - a.position.x;
  const dz = b.position.z - a.position.z;
  const distance = Math.hypot(dx, dz);
  if (distance >= C.radius * 2) return;
  const normal = distance > EPS ? { x: dx / distance, z: dz / distance } : { x: 1, z: 0 };
  const push = (C.radius * 2 - distance + EPS) / 2;
  a.position.x -= normal.x * push;
  a.position.z -= normal.z * push;
  b.position.x += normal.x * push;
  b.position.z += normal.z * push;
  const relativeSpeed = (b.velocity.x - a.velocity.x) * normal.x + (b.velocity.z - a.velocity.z) * normal.z;
  if (relativeSpeed < 0) {
    const impulse = -(1 + C.carRestitution) * relativeSpeed / 2;
    onImpact?.(a, b, impulse, Math.max(0, dot2(a.velocity, normal)), Math.max(0, -dot2(b.velocity, normal)));
    a.velocity.x -= impulse * normal.x;
    a.velocity.z -= impulse * normal.z;
    b.velocity.x += impulse * normal.x;
    b.velocity.z += impulse * normal.z;
  }
}
function settleOnSurface(car, arena, previousFoot, wasGrounded) {
  const foot = car.position.y - C.rideHeight;
  let surface;
  for (const candidate of surfacesAt(arena, car.position)) {
    const separating = car.velocity.x * candidate.normal.x + car.velocity.y * candidate.normal.y + car.velocity.z * candidate.normal.z > C.surfaceDetachSpeed;
    if (separating && !wasGrounded) continue;
    const canStep = wasGrounded && Math.abs(previousFoot - candidate.height) <= C.maxStepHeight;
    const crossedFromAbove = previousFoot >= candidate.height - EPS && foot <= candidate.height + EPS;
    if ((canStep || crossedFromAbove) && foot <= candidate.height + C.maxStepHeight && (!surface || candidate.height > surface.height)) {
      surface = candidate;
    }
  }
  car.grounded = !!surface;
  car.groundNormal = surface?.normal ?? vec3(0, 1, 0);
  if (surface) {
    car.position.y = surface.height + C.rideHeight;
    car.velocity.y = -(surface.normal.x * car.velocity.x + surface.normal.z * car.velocity.z) / surface.normal.y;
  }
}
function resetCar(car, arena, cars, reason) {
  let spawnIndex = car.spawnIndex;
  let bestDistance = -1;
  for (let offset = 0; offset < arena.spawns.length; offset++) {
    const index = (car.spawnIndex + offset) % arena.spawns.length;
    const candidate = arena.spawns[index];
    const distance = Math.min(...cars.filter((other) => other !== car).map((other) => Math.hypot(other.position.x - candidate.position.x, other.position.z - candidate.position.z)));
    if (distance > bestDistance) {
      bestDistance = distance;
      spawnIndex = index;
    }
  }
  const spawn = arena.spawns[spawnIndex];
  car.position = { ...spawn.position, y: spawn.position.y + C.rideHeight };
  car.velocity = vec3();
  car.heading = spawn.heading;
  car.grounded = true;
  car.groundNormal = vec3(0, 1, 0);
  car.steering = 0;
  car.drifting = false;
  car.resetRemaining = 0;
  car.resetAnchor = { ...car.position };
  car.stuckAnchor = { ...car.position };
  car.stuckTime = 0;
  car.flipTime = 0;
  car.roll = 0;
  car.pitch = 0;
  car.rollVelocity = 0;
  car.resetCount++;
  car.lastResetReason = reason;
}
function stepWorld(world, arena, inputs = {}, hooks = {}) {
  const dt = CONFIG.simulation.dt;
  for (const car of world.cars) {
    if (car.health <= 0) continue;
    const input = sanitizeInput(inputs[car.id] ?? NEUTRAL_INPUT);
    const bounds = arena.bounds;
    const margin = CONFIG.world.outOfBoundsMargin;
    if (car.position.y < CONFIG.world.fallResetY || car.position.x < bounds.minX - margin || car.position.x > bounds.maxX + margin || car.position.z < bounds.minZ - margin || car.position.z > bounds.maxZ + margin) {
      if (hooks.onFall) {
        hooks.onFall(car);
        continue;
      }
      resetCar(car, arena, world.cars, "fall");
    }
    if (input.reset && !car.resetHeld && car.resetRemaining <= 0) {
      car.resetRemaining = C.resetDelay;
      car.resetAnchor = { ...car.position };
    }
    car.resetHeld = input.reset;
    if (car.resetRemaining > 0) {
      if (Math.hypot(car.position.x - car.resetAnchor.x, car.position.y - car.resetAnchor.y, car.position.z - car.resetAnchor.z) > C.resetCancelDistance) {
        car.resetRemaining = 0;
      } else {
        car.resetRemaining = Math.max(0, car.resetRemaining - dt);
        if (car.resetRemaining <= EPS) {
          resetCar(car, arena, world.cars, "manual");
          continue;
        }
      }
    }
    car.roll = wrapAngle(car.roll + car.rollVelocity * dt);
    car.rollVelocity *= Math.exp(-C.orientationDamping * dt);
    const flipped = Math.abs(car.roll) > C.flipAngle || Math.abs(car.pitch) > C.flipAngle;
    car.flipTime = flipped && car.grounded ? car.flipTime + dt : 0;
    if (car.flipTime >= C.autoRightSeconds) {
      car.roll = 0;
      car.pitch = 0;
      car.rollVelocity = 0;
      car.flipTime = 0;
    } else if (!flipped && car.grounded) {
      car.roll *= Math.exp(-C.rightingRate * dt);
      car.pitch *= Math.exp(-C.rightingRate * dt);
    }
    const surface = surfaceModifier(arena, car);
    const direction = forward(car.heading);
    const speed = dot2(car.velocity, direction);
    const steeringPower = clamp(Math.abs(speed) / C.steerFullSpeed, 0, 1);
    const speedRatio = clamp(Math.abs(speed) / C.maxForwardSpeed, 0, 1);
    const steeringResponse = C.steeringResponse + (C.highSpeedSteeringResponse - C.steeringResponse) * speedRatio;
    car.steering += (input.steer - car.steering) * (1 - Math.exp(-steeringResponse * dt));
    if (Math.abs(car.steering) < EPS) car.steering = 0;
    car.drifting = input.drift && car.grounded && Math.abs(speed) > C.steerFullSpeed;
    const turnRate = C.steerRate * (1 + (C.highSpeedSteerMultiplier - 1) * speedRatio);
    car.heading = wrapAngle(car.heading + car.steering * turnRate * steeringPower * Math.sign(speed) * dt * (car.drifting ? C.driftSteerMultiplier : 1) * (car.grounded ? 1 : C.airSteer));
    const heading = forward(car.heading);
    const right = { x: heading.z, z: -heading.x };
    let longitudinal = dot2(car.velocity, heading);
    let lateral = dot2(car.velocity, right);
    const braking = input.throttle * longitudinal < -EPS;
    const acceleration = (braking ? C.brakeDeceleration : input.throttle < 0 ? C.reverseAcceleration : C.acceleration) * surface.acceleration;
    const frozen = car.frostRemaining > 0;
    longitudinal *= Math.exp(-C.rollingDrag * dt * (car.grounded ? 1 : C.airAcceleration));
    const beforeDrive = longitudinal;
    longitudinal += input.throttle * acceleration * (frozen ? CONFIG.items.frost.accelerationMultiplier : 1) * dt * (car.grounded ? 1 : C.airAcceleration);
    if (braking && beforeDrive * longitudinal < 0) longitudinal = 0;
    longitudinal = clamp(longitudinal, Math.min(beforeDrive, -C.maxReverseSpeed * (frozen ? CONFIG.items.frost.speedMultiplier : 1)), Math.max(beforeDrive, C.maxForwardSpeed * surface.maxSpeed * (frozen ? CONFIG.items.frost.speedMultiplier : 1)));
    if (surface.maxSpeed < 1 && longitudinal > C.maxForwardSpeed * surface.maxSpeed) longitudinal = Math.max(C.maxForwardSpeed * surface.maxSpeed, longitudinal * Math.exp(-3 * dt));
    if (car.grounded) lateral *= Math.exp(-(car.drifting ? C.driftGrip : C.grip) * surface.grip * dt);
    if (surface.spin) car.heading = wrapAngle(car.heading + surface.spin * Math.sign(lateral || 1) * clamp(Math.abs(longitudinal) / C.maxForwardSpeed, 0, 1) * dt);
    car.velocity.x = heading.x * longitudinal + right.x * lateral;
    car.velocity.z = heading.z * longitudinal + right.z * lateral;
    car.wheelAngle = wrapAngle(car.wheelAngle + longitudinal * dt / CONFIG.render.wheelRadius);
  }
  const maxSpeed = Math.max(0, ...world.cars.filter((car) => car.health > 0).map((car) => Math.hypot(car.velocity.x, car.velocity.y, car.velocity.z)));
  const substeps = Math.max(1, Math.ceil((maxSpeed + CONFIG.world.gravity * dt) * dt / CONFIG.world.collisionTravel));
  const motionDt = dt / substeps;
  const starts = arena.gadgets?.length ? world.cars.map((car) => ({ ...car.position })) : [];
  for (let substep = 0; substep < substeps; substep++) {
    const previous = world.cars.map((car) => ({ foot: car.position.y - C.rideHeight, grounded: car.grounded }));
    for (const car of world.cars) {
      if (car.health <= 0) continue;
      car.velocity.y -= CONFIG.world.gravity * (arena.gravityScale ?? 1) * motionDt;
      car.position.x += car.velocity.x * motionDt;
      car.position.y += car.velocity.y * motionDt;
      car.position.z += car.velocity.z * motionDt;
    }
    for (let pass = 0; pass < CONFIG.world.collisionPasses; pass++) {
      for (let a = 0; a < world.cars.length; a++) {
        for (let b = a + 1; b < world.cars.length; b++) {
          if (world.cars[a].health > 0 && world.cars[b].health > 0) collideCars(world.cars[a], world.cars[b], hooks.onImpact);
        }
      }
      world.cars.forEach((car, index) => {
        if (car.health > 0) collideStatic(car, arena, previous[index].foot);
      });
    }
    world.cars.forEach((car, index) => {
      if (car.health > 0) settleOnSurface(car, arena, previous[index].foot, previous[index].grounded);
    });
  }
  if (arena.gadgets?.length) world.cars.forEach((car, index) => applyGadgets(arena, car, world.elapsed, dt, starts[index]));
  world.cars.forEach((car) => {
    if (car.health <= 0) return;
    if (car.position.y < CONFIG.world.fallResetY) {
      if (hooks.onFall) {
        hooks.onFall(car);
        return;
      }
      resetCar(car, arena, world.cars, "fall");
    }
    const input = sanitizeInput(inputs[car.id]);
    if (Math.hypot(car.position.x - car.stuckAnchor.x, car.position.z - car.stuckAnchor.z) > C.stuckDistance) {
      car.stuckAnchor = { ...car.position };
      car.stuckTime = 0;
    } else if (car.grounded && Math.abs(input.throttle) >= C.stuckMinThrottle) {
      car.stuckTime += dt;
      if (car.stuckTime >= C.stuckSeconds) resetCar(car, arena, world.cars, "stuck");
    } else car.stuckTime = 0;
  });
  world.tick++;
  world.elapsed = world.tick * dt;
}

// src/shared/rng.ts
var SeededRng = class {
  state;
  constructor(seed) {
    this.state = seed >>> 0;
  }
  next() {
    this.state = this.state + 1831565813 >>> 0;
    let value = this.state;
    value = Math.imul(value ^ value >>> 15, value | 1);
    value ^= value + Math.imul(value ^ value >>> 7, value | 61);
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
  }
  range(min, max) {
    return min + (max - min) * this.next();
  }
};

// src/shared/geometry.ts
function convex(from, to, planes) {
  let enter = 0, exit = 1;
  for (const [nx, ny, nz, d] of planes) {
    const start = nx * from.x + ny * from.y + nz * from.z - d;
    const delta = nx * (to.x - from.x) + ny * (to.y - from.y) + nz * (to.z - from.z);
    if (Math.abs(delta) < CONFIG.world.contactEpsilon) {
      if (start > 0) return;
      continue;
    }
    const t = -start / delta;
    if (delta < 0) enter = Math.max(enter, t);
    else exit = Math.min(exit, t);
    if (enter > exit) return;
  }
  return enter;
}
var TERRAIN_RAY_STEP = 0.5;
function terrainHit(arena, field, from, to, padding) {
  if (Math.min(from.y, to.y) - padding >= field.max) return;
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const g2 = arena.ground;
  const solid = (t) => {
    const x = from.x + dx * t, z = from.z + dz * t, y = from.y + dy * t - padding;
    if (y >= terrainCellMax(field, x, z)) return false;
    const local = toLocal({ x, z }, g2.position, g2.yaw);
    if (Math.abs(local.x) > g2.size.x / 2 || Math.abs(local.z) > g2.size.z / 2) return false;
    return y < terrainHeight(arena, x, z);
  };
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / TERRAIN_RAY_STEP));
  let previous = 0;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (solid(t)) {
      if (i === 0) return 0;
      let lo = previous, hi = t;
      for (let k = 0; k < 12; k++) {
        const mid = (lo + hi) / 2;
        if (solid(mid)) hi = mid;
        else lo = mid;
      }
      return hi;
    }
    previous = t;
  }
  return void 0;
}
function geometryHit(arena, from, to, padding = 0, withTerrain = true) {
  let nearest;
  const accept = (t) => {
    if (t !== void 0 && (nearest === void 0 || t < nearest)) nearest = t;
  };
  const field = withTerrain ? terrainField(arena) : void 0;
  let ground = arena.ground;
  if (field) {
    const bottom = ground.position.y - ground.size.y / 2, top = Math.min(groundTop(arena), field.min);
    ground = { ...ground, position: { ...ground.position, y: (bottom + top) / 2 }, size: { ...ground.size, y: Math.max(0, top - bottom) } };
    accept(terrainHit(arena, field, from, to, padding));
  }
  for (const box of [ground, ...arena.boxes]) {
    const a = { ...toLocal(from, box.position, box.yaw), y: from.y - box.position.y };
    const b = { ...toLocal(to, box.position, box.yaw), y: to.y - box.position.y };
    const x = box.size.x / 2 + padding, y = box.size.y / 2 + padding, z = box.size.z / 2 + padding;
    accept(convex(a, b, [[1, 0, 0, x], [-1, 0, 0, x], [0, 1, 0, y], [0, -1, 0, y], [0, 0, 1, z], [0, 0, -1, z]]));
  }
  for (const ramp of arena.ramps) {
    const a = { ...toLocal(from, ramp.position, ramp.yaw), y: from.y - ramp.position.y };
    const b = { ...toLocal(to, ramp.position, ramp.yaw), y: to.y - ramp.position.y };
    accept(convex(a, b, [
      [1, 0, 0, ramp.width / 2 + padding],
      [-1, 0, 0, ramp.width / 2 + padding],
      [0, 0, 1, ramp.length / 2 + padding],
      [0, 0, -1, ramp.length / 2 + padding],
      [0, -1, 0, padding],
      [0, 1, -ramp.rise / ramp.length, ramp.rise / 2 + padding]
    ]));
  }
  return nearest;
}
var hasLineOfSight = (arena, from, to) => geometryHit(arena, from, to) === void 0;
var distance3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
function sphereHit(from, to, center, radius) {
  const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
  const x = from.x - center.x, y = from.y - center.y, z = from.z - center.z;
  const a = dx * dx + dy * dy + dz * dz, c = x * x + y * y + z * z - radius * radius;
  if (c <= 0) return 0;
  if (a === 0) return;
  const b = x * dx + y * dy + z * dz, disc = b * b - a * c;
  if (disc < 0) return;
  const t = (-b - Math.sqrt(disc)) / a;
  return t >= 0 && t <= 1 ? t : void 0;
}
function beforeImpact(from, to, time) {
  const length = distance3(from, to);
  if (length <= CONFIG.world.contactEpsilon) return { ...from };
  const t = time - CONFIG.combat.projectileClearance / length;
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: from.z + (to.z - from.z) * t };
}

// src/shared/lobbyRules.ts
var MIN_PARTICIPANTS = 1;
var MAX_PARTICIPANTS = 4;
var MAX_HUMANS_PER_DEVICE = 2;
var MIN_ONLINE_PARTICIPANTS = 2;
var REASONS = {
  empty: "W\xE4hle mindestens einen Platz aus.",
  tooMany: "Es k\xF6nnen h\xF6chstens vier Teilnehmer mitfahren.",
  noHuman: "Mindestens ein Platz muss ein Mensch sein.",
  localHumans: "An einem Ger\xE4t k\xF6nnen h\xF6chstens zwei Menschen fahren (geteilter Bildschirm). Weitere Freunde spielen online mit.",
  deviceHumans: "Pro Ger\xE4t k\xF6nnen h\xF6chstens zwei Menschen mitspielen.",
  onlineAlone: "Online braucht mindestens zwei Teilnehmer \u2013 lade jemanden ein oder f\xFCge einen Bot hinzu.",
  duel: "Ein Duell braucht genau zwei Teilnehmer.",
  teamOne: "F\xFCr Teams braucht es mindestens zwei Teilnehmer.",
  teamThree: "Teams gehen nur mit 2 (1 gegen 1) oder 4 Teilnehmern (2 gegen 2). Bei 3 w\xE4re ein Team kleiner \u2013 w\xE4hlt \u201EJeder gegen jeden\u201C oder nehmt einen Platz dazu.",
  teamAssign: "Bitte jeden Teilnehmer einem von zwei Teams zuteilen.",
  teamBalance: "Die Teams m\xFCssen gleich gro\xDF sein (1 gegen 1 oder 2 gegen 2).",
  unknownMode: "Unbekannte Spielart."
};
var ok = { ok: true };
var fail = (reason) => ({ ok: false, reason });
function isValidModeValue(value) {
  return value === "duel" || value === "ffa" || value === "team";
}
function teamsPossible(count) {
  return count === 2 || count === 4;
}
function isTraining(participants) {
  return participants.length === 1;
}
function validateSetup(setup, context = "match") {
  const { mode, participants } = setup;
  const count = participants.length;
  if (!isValidModeValue(mode)) return fail(REASONS.unknownMode);
  if (count < MIN_PARTICIPANTS) return fail(REASONS.empty);
  if (count > MAX_PARTICIPANTS) return fail(REASONS.tooMany);
  const humans = participants.filter((p) => !p.bot);
  if (humans.length === 0 && context !== "match") return fail(REASONS.noHuman);
  if (context === "local" && humans.length > MAX_HUMANS_PER_DEVICE) return fail(REASONS.localHumans);
  if (context === "online") {
    const perDevice = /* @__PURE__ */ new Map();
    for (const human of humans) {
      const key = human.deviceId ?? "";
      perDevice.set(key, (perDevice.get(key) ?? 0) + 1);
    }
    if ([...perDevice.values()].some((n) => n > MAX_HUMANS_PER_DEVICE)) return fail(REASONS.deviceHumans);
    if (count < MIN_ONLINE_PARTICIPANTS) return fail(REASONS.onlineAlone);
  }
  if (mode === "duel" && count !== 2) return fail(REASONS.duel);
  if (mode === "team") {
    if (count === 1) return fail(REASONS.teamOne);
    if (!teamsPossible(count)) return fail(REASONS.teamThree);
    const teams = /* @__PURE__ */ new Map();
    for (const p of participants) {
      if (!p.team) return fail(REASONS.teamAssign);
      teams.set(p.team, (teams.get(p.team) ?? 0) + 1);
    }
    if (teams.size !== 2) return fail(teams.size < 2 ? REASONS.teamBalance : REASONS.teamAssign);
    if ([...teams.values()].some((n) => n !== count / 2)) return fail(REASONS.teamBalance);
  }
  return ok;
}
function teamsByDevice(slots) {
  const count = slots.length;
  if (!teamsPossible(count)) return null;
  const size = count / 2;
  const result = {};
  const fill = { blau: 0, koralle: 0 };
  const groups = /* @__PURE__ */ new Map();
  for (const slot of slots) {
    if (slot.isBot) continue;
    const key = slot.deviceId ?? `ohne-${slot.id}`;
    groups.set(key, [...groups.get(key) ?? [], slot]);
  }
  const ordered = [...groups.values()].sort((a, b) => b.length - a.length);
  for (const group of ordered) {
    let team = fill.blau <= fill.koralle ? "blau" : "koralle";
    if (fill[team] + group.length > size) team = team === "blau" ? "koralle" : "blau";
    for (const slot of group) {
      const target = fill[team] < size ? team : team === "blau" ? "koralle" : "blau";
      result[slot.id] = target;
      fill[target]++;
    }
  }
  for (const slot of slots) {
    if (!slot.isBot) continue;
    const target = fill.blau <= fill.koralle ? "blau" : "koralle";
    result[slot.id] = target;
    fill[target]++;
  }
  return result;
}
function balancedTeams(slots) {
  const count = slots.length;
  if (!teamsPossible(count)) return null;
  const size = count / 2;
  const fill = { blau: 0, koralle: 0 };
  const result = {};
  const isTeam = (t) => t === "blau" || t === "koralle";
  for (const slot of slots) {
    if (isTeam(slot.team) && fill[slot.team] < size) {
      result[slot.id] = slot.team;
      fill[slot.team]++;
    }
  }
  for (const slot of slots) {
    if (slot.id in result) continue;
    const target = fill.blau <= fill.koralle ? "blau" : "koralle";
    result[slot.id] = target;
    fill[target]++;
  }
  return result;
}

// src/shared/weapons.ts
var WEAPON_KINDS = ["rocket", "mg", "heavy", "cannon", "mine", "glove", "frost", "shield", "megabomb"];
var WEAPONS = {
  rocket: {
    ammo: 2,
    weight: 22,
    fireInterval: 0.45,
    automatic: false,
    recoil: 0.18,
    muzzles: [{ x: -0.66, y: 0.5, z: 1.05 }, { x: 0.66, y: 0.5, z: 1.05 }],
    /** ≈2,5× Kart-Höchstgeschwindigkeit; Reichweite ≈ speed × lifetime ≈ 55 m. */
    speed: 34,
    lifetime: 1.6,
    hitRadius: 0.32,
    ownerGrace: 0.25,
    /** Nur leichtes Nachlenken: kleiner Kegel, langsame Drehrate, nur bei freier Sichtlinie. */
    homingCone: Math.PI / 12,
    homingRate: 0.35,
    homingRange: 22,
    explosion: { direct: 55, directRadius: 0, near: 34, nearRadius: 2.2, outer: 16, outerEdgeScale: 0.4, radius: 4.5, knockback: 11 }
  },
  mg: {
    ammo: 12,
    weight: 18,
    fireInterval: 0.09,
    automatic: true,
    recoil: 0.06,
    muzzles: [{ x: -0.62, y: 0.52, z: 1.08 }, { x: 0.62, y: 0.52, z: 1.08 }],
    /** Viele kleine Treffer; ein volles Magazin ≈ 72 Schaden, wenn alles trifft. */
    speed: 62,
    lifetime: 0.5,
    hitRadius: 0.14,
    damage: 6,
    knockback: 0.7,
    ownerGrace: 0.1,
    /** Kleine, deterministische Streuung (Radiant) nach festem Muster pro Schuss. */
    spread: 0.035,
    spreadPattern: [0, 0.8, -0.6, 0.4, -1, 0.2, 1, -0.3]
  },
  heavy: {
    ammo: 2,
    weight: 12,
    fireInterval: 0.7,
    automatic: false,
    recoil: 0.32,
    muzzles: [{ x: 0.64, y: 0.56, z: 1.62 }],
    /** Präzise, kleine Trefferfläche, lange Reichweite (≈ 70 m), sehr schnell. Zwei Treffer = KO. */
    speed: 80,
    lifetime: 0.9,
    hitRadius: 0.1,
    damage: 50,
    knockback: 9,
    ownerGrace: 0.1
  },
  cannon: {
    ammo: 2,
    weight: 14,
    fireInterval: 0.6,
    automatic: false,
    recoil: 0.26,
    muzzles: [{ x: 0.64, y: 0.86, z: 0.78 }],
    /** Ballistisch: Abschuss leicht nach oben, eigene Schwerkraft, begrenztes Abprallen. */
    speed: 23,
    launchPitch: 0.3,
    gravity: 16,
    lifetime: 3,
    hitRadius: 0.32,
    ownerGrace: 0.3,
    /** Höchstens so viele Abpraller an Boden/Wänden; der nächste Aufschlag explodiert. */
    maxBounces: 2,
    restitution: 0.55,
    bounceFriction: 0.8,
    ballRadius: 0.3,
    explosion: { direct: 52, directRadius: 0, near: 32, nearRadius: 2, outer: 12, outerEdgeScale: 0.4, radius: 4.2, knockback: 12 }
  },
  mine: {
    ammo: 2,
    weight: 14,
    fireInterval: 0.5,
    automatic: false,
    recoil: 0.12,
    muzzles: [{ x: 0, y: -0.1, z: -1.25 }],
    /** Falle hinter dem Kart. */
    offset: 2.1,
    armDelay: 1,
    lifetime: 20,
    triggerRadius: 2,
    blinkHz: 4,
    explosion: { direct: 55, directRadius: 1.2, near: 40, nearRadius: 2.4, outer: 15, outerEdgeScale: 0.4, radius: 5, knockback: 13 }
  },
  glove: {
    ammo: 3,
    weight: 14,
    fireInterval: 0.45,
    automatic: false,
    recoil: 0,
    muzzles: [{ x: 0, y: 0.62, z: 1.3 }],
    /** Kurzer Nahkampf mit starkem Stoß. */
    range: 3.7,
    cone: Math.PI / 3,
    damage: 22,
    knockback: 24,
    lift: 5,
    duration: 0.24
  },
  frost: {
    ammo: 2,
    weight: 12,
    fireInterval: 0.5,
    automatic: false,
    recoil: 0.14,
    muzzles: [{ x: -0.64, y: 0.55, z: 1.2 }],
    /** Gerades Geschoss, kurze Verlangsamung. Verlangsamungsfaktoren selbst: CONFIG.items.frost (Physik). */
    speed: 40,
    lifetime: 1.2,
    hitRadius: 0.35,
    damage: 10,
    duration: 2,
    immunity: 1.5,
    ownerGrace: 0.1
  },
  shield: {
    ammo: 1,
    weight: 10,
    fireInterval: 0,
    automatic: false,
    recoil: 0,
    muzzles: [{ x: 0, y: 0.5, z: 0 }],
    duration: 5
  },
  megabomb: {
    ammo: 1,
    weight: 2,
    fireInterval: 0,
    automatic: false,
    recoil: 0.3,
    muzzles: [{ x: 0, y: 0.95, z: 1.25 }],
    /** Selten und stark: rollt vorwärts, deutlicher Countdown, Kernzone schaltet ungeschützte Karts aus. */
    speed: 13,
    launchPitch: 0.35,
    countdown: 3.5,
    drag: 1.1,
    explosion: { direct: 100, directRadius: 3, near: 60, nearRadius: 6, outer: 25, outerEdgeScale: 0.4, radius: 10, knockback: 22 }
  }
};
var WEAPON_LIMITS = {
  crateRespawn: 7,
  pickupRadius: 1.7,
  pickupHeight: 1.8,
  /** Obergrenzen aktiver Objekte (MG erzeugt viele kurzlebige Geschosse). */
  maxProjectiles: 64,
  maxMines: 20,
  /** Mindestanteil des Randschadens, bevor er auf 0 fällt (Sicherheitsnetz für Rundungen). */
  minimumDamage: 1
};
var explosionRule = (kind) => WEAPONS[kind].explosion;
function explosionDamage(rule, distance, direct) {
  if (direct || rule.directRadius > 0 && distance <= rule.directRadius) return rule.direct;
  if (distance <= rule.nearRadius) return rule.near;
  if (distance >= rule.radius) return 0;
  const t = (distance - rule.nearRadius) / Math.max(1e-6, rule.radius - rule.nearRadius);
  return Math.max(WEAPON_LIMITS.minimumDamage, rule.outer * (1 - t * (1 - rule.outerEdgeScale)));
}
var WEAPON_MODEL_SCALE = 1.4;
function muzzleFor(kind, shotIndex) {
  const list = WEAPONS[kind].muzzles;
  const m = list[(shotIndex % list.length + list.length) % list.length];
  return { x: m.x * WEAPON_MODEL_SCALE, y: m.y * WEAPON_MODEL_SCALE, z: m.z * WEAPON_MODEL_SCALE };
}

// src/shared/match.ts
var DT = CONFIG.simulation.dt;
var EPS2 = CONFIG.world.contactEpsilon;
function createMatch(arena, participants, mode = "duel", seed = 42, id = `${arena.id}-${seed}`) {
  if (participants.some((p) => !p.id || !p.name) || new Set(participants.map((p) => p.id)).size !== participants.length) throw new Error("Ung\xFCltige Teilnehmerliste.");
  const valid = validateSetup({ mode, participants }, "match");
  if (!valid.ok) throw new Error(valid.reason);
  const scores = /* @__PURE__ */ Object.create(null);
  participants.forEach((p) => {
    scores[mode === "team" ? p.team : p.id] = 0;
  });
  const world = createWorld(arena, seed, participants.map((p) => p.id));
  world.cars.forEach((car) => {
    car.spawnProtection = CONFIG.match.spawnProtection;
    clearItem(car);
  });
  return {
    id,
    world,
    mode,
    participants: participants.map((p) => ({ ...p })),
    phase: "countdown",
    remaining: CONFIG.match.duration,
    countdown: CONFIG.match.countdown,
    scores,
    winner: null,
    projectiles: [],
    mines: [],
    crates: (arena.itemSpawns ?? arena.spawns.map((s) => s.position)).map((p, i) => ({ id: `kiste-${i}`, position: { ...p, y: p.y + CONFIG.car.rideHeight }, remaining: 0 })),
    events: [],
    nextEventId: 1,
    nextEntityId: 1
  };
}
function isTrainingMatch(match) {
  return isTraining(match.participants);
}
function areEnemies(match, aId, bId) {
  if (aId === bId) return false;
  const a = match.participants.find((p) => p.id === aId), b = match.participants.find((p) => p.id === bId);
  return !!a && !!b && (match.mode !== "team" || a.team !== b.team);
}
function canHit(match, owner, target) {
  return owner === target || areEnemies(match, owner, target);
}
function emit(match, event) {
  match.events.push({ ...event, position: { ...event.position }, id: match.nextEventId++, tick: match.world.tick });
  if (match.events.length > CONFIG.combat.maxEvents) match.events.splice(0, match.events.length - CONFIG.combat.maxEvents);
}
function clearItem(car) {
  car.item = null;
  car.ammo = 0;
  car.weaponCooldown = 0;
  car.burst = false;
}
function giveItem(car, kind) {
  car.item = kind;
  car.ammo = WEAPONS[kind].ammo;
  car.weaponCooldown = 0;
  car.burst = false;
}
function rollItem(match) {
  const rng = new SeededRng(match.world.rngState);
  let value = rng.next() * WEAPON_KINDS.reduce((sum, kind) => sum + WEAPONS[kind].weight, 0);
  match.world.rngState = rng.state;
  for (const kind of WEAPON_KINDS) {
    value -= WEAPONS[kind].weight;
    if (value < 0) return kind;
  }
  return "rocket";
}
function knockOut(match, car, attackerId) {
  if (car.health <= 0) return;
  car.health = 0;
  car.respawnRemaining = CONFIG.match.respawnDelay;
  clearItem(car);
  car.velocity = vec3();
  car.shieldRemaining = 0;
  car.spawnProtection = 0;
  car.frostRemaining = 0;
  car.gloveRemaining = 0;
  car.resetRemaining = 0;
  const credited = attackerId && areEnemies(match, attackerId, car.id) ? match.participants.find((p) => p.id === attackerId) : void 0;
  if (credited) match.scores[match.mode === "team" ? credited.team : credited.id] += CONFIG.match.pointsPerKill;
  emit(match, { type: "kill", position: car.position, actorId: credited?.id, targetId: car.id });
}
function fall(match, car) {
  const last = car.lastEnemyHit;
  knockOut(match, car, last && match.world.elapsed - last.time <= CONFIG.match.creditWindow ? last.id : void 0);
}
function damageCar(match, car, ownerId, amount, impulse = vec3(), frost = false) {
  if (car.health <= 0 || !canHit(match, ownerId, car.id) || car.shieldRemaining > 0 || car.spawnProtection > 0) return false;
  const lethal = amount >= car.health;
  if (!lethal) car.health = Math.max(0, car.health - amount);
  car.velocity.x += impulse.x;
  car.velocity.y += impulse.y;
  car.velocity.z += impulse.z;
  if (impulse.y > 0) car.grounded = false;
  if (ownerId === car.id) car.lastEnemyHit = null;
  if (frost && car.frostImmuneRemaining <= 0) {
    car.frostRemaining = WEAPONS.frost.duration;
    car.frostImmuneRemaining = WEAPONS.frost.duration + WEAPONS.frost.immunity;
  }
  if (areEnemies(match, ownerId, car.id)) car.lastEnemyHit = { id: ownerId, time: match.world.elapsed };
  emit(match, { type: "hit", position: car.position, actorId: ownerId, targetId: car.id, damage: amount });
  if (lethal) knockOut(match, car, ownerId);
  return true;
}
function explode(match, arena, position, ownerId, item, directId) {
  const rule = explosionRule(item);
  emit(match, { type: "explosion", position, actorId: ownerId, item, radius: rule.radius });
  for (const car of match.world.cars) {
    if (car.health <= 0) continue;
    const direct = car.id === directId;
    const distance = distance3(position, car.position);
    if (!direct && (distance >= rule.radius || !hasLineOfSight(arena, position, car.position))) continue;
    const damage = explosionDamage(rule, distance, direct);
    if (damage <= 0) continue;
    const factor = damage / rule.direct;
    const dx = car.position.x - position.x, dz = car.position.z - position.z, horizontal = Math.hypot(dx, dz);
    const fallback = forward(car.heading);
    const direction = { x: horizontal > EPS2 ? dx / horizontal : -fallback.x, y: CONFIG.combat.verticalKnockback, z: horizontal > EPS2 ? dz / horizontal : -fallback.z };
    damageCar(match, car, ownerId, damage, { x: direction.x * rule.knockback * factor, y: direction.y * rule.knockback * factor, z: direction.z * rule.knockback * factor });
  }
}
function muzzleWorld(car, local, slope = groundSlope(car)) {
  const c = Math.cos(car.heading), s = Math.sin(car.heading);
  return { x: car.position.x + local.x * c + local.z * s, y: car.position.y + local.y + slope * local.z, z: car.position.z - local.x * s + local.z * c };
}
function groundSlope(car, heading = car.heading) {
  if (!car.grounded) return 0;
  const direction = forward(heading);
  return -(car.groundNormal.x * direction.x + car.groundNormal.z * direction.z) / car.groundNormal.y;
}
function launch(match, arena, car, kind, muzzle, speed, remaining, yawOffset = 0, pitchOffset = 0) {
  const heading = wrapAngle(car.heading + yawOffset);
  const slope = groundSlope(car, heading);
  const pitch = Math.atan(slope) + pitchOffset;
  const direction = forward(heading);
  const velocity = { x: direction.x * Math.cos(pitch) * speed, y: Math.sin(pitch) * speed, z: direction.z * Math.cos(pitch) * speed };
  const end = muzzleWorld(car, muzzle, groundSlope(car));
  const t = geometryHit(arena, car.position, end);
  const position = t === void 0 ? end : beforeImpact(car.position, end, t);
  if (match.projectiles.length >= WEAPON_LIMITS.maxProjectiles) match.projectiles.shift();
  match.projectiles.push({ id: match.nextEntityId++, kind, ownerId: car.id, position, velocity, heading, age: 0, remaining, ...kind === "cannon" ? { bounces: 0 } : {} });
}
function placeMine(match, arena, car) {
  const direction = forward(car.heading), slope = groundSlope(car), offset = WEAPONS.mine.offset;
  const position = { x: car.position.x - direction.x * offset, y: car.position.y - slope * offset, z: car.position.z - direction.z * offset };
  const surface = surfacesAt(arena, position).filter((s) => s.height <= position.y).sort((a, b) => b.height - a.height)[0];
  if (!surface) return;
  position.y = surface.height + CONFIG.car.rideHeight;
  if (!hasLineOfSight(arena, car.position, position)) Object.assign(position, car.position);
  const fallback = surfacesAt(arena, position).filter((s) => s.height <= position.y).sort((a, b) => b.height - a.height)[0];
  if (!fallback) return;
  position.y = fallback.height + CONFIG.car.rideHeight;
  if (match.mines.length >= WEAPON_LIMITS.maxMines) match.mines.shift();
  match.mines.push({ id: match.nextEntityId++, ownerId: car.id, position, age: 0, armed: false });
}
function useItem(match, arena, car) {
  const kind = car.item;
  if (!kind || (car.weaponCooldown ?? 0) > EPS2) return false;
  const rule = WEAPONS[kind];
  const ammo = car.ammo > 0 ? car.ammo : rule.ammo;
  const shot = Math.max(0, rule.ammo - ammo);
  car.ammo = ammo - 1;
  car.weaponCooldown = rule.fireInterval;
  if (car.ammo <= 0) clearItem(car);
  if (kind !== "shield") car.spawnProtection = 0;
  const muzzle = muzzleFor(kind, shot);
  emit(match, { type: "attack", position: muzzleWorld(car, muzzle, groundSlope(car)), actorId: car.id, item: kind });
  switch (kind) {
    case "shield":
      car.shieldRemaining = WEAPONS.shield.duration;
      car.frostRemaining = 0;
      break;
    case "glove": {
      const g2 = WEAPONS.glove, direction = forward(car.heading);
      car.gloveRemaining = g2.duration;
      for (const target of match.world.cars) {
        const distance = distance3(car.position, target.position);
        const angle = wrapAngle(Math.atan2(target.position.x - car.position.x, target.position.z - car.position.z) - car.heading);
        if (target.id !== car.id && distance <= g2.range && Math.abs(angle) <= g2.cone && hasLineOfSight(arena, car.position, target.position)) {
          damageCar(match, target, car.id, g2.damage, { x: direction.x * g2.knockback, y: g2.lift, z: direction.z * g2.knockback });
        }
      }
      break;
    }
    case "mine":
      placeMine(match, arena, car);
      break;
    case "mg": {
      const pattern = WEAPONS.mg.spreadPattern;
      launch(match, arena, car, "bullet", muzzle, WEAPONS.mg.speed, WEAPONS.mg.lifetime, pattern[shot % pattern.length] * WEAPONS.mg.spread);
      break;
    }
    case "heavy":
      launch(match, arena, car, "heavy", muzzle, WEAPONS.heavy.speed, WEAPONS.heavy.lifetime);
      break;
    case "cannon":
      launch(match, arena, car, "cannon", muzzle, WEAPONS.cannon.speed, WEAPONS.cannon.lifetime, 0, WEAPONS.cannon.launchPitch);
      break;
    case "rocket":
      launch(match, arena, car, "rocket", muzzle, WEAPONS.rocket.speed, WEAPONS.rocket.lifetime);
      break;
    case "frost":
      launch(match, arena, car, "frost", muzzle, WEAPONS.frost.speed, WEAPONS.frost.lifetime);
      break;
    case "megabomb":
      launch(match, arena, car, "megabomb", muzzle, WEAPONS.megabomb.speed, WEAPONS.megabomb.countdown, 0, WEAPONS.megabomb.launchPitch);
      break;
  }
  return true;
}
function homeRocket(match, arena, p) {
  const R = WEAPONS.rocket;
  let best;
  let bestDistance = R.homingRange;
  const pitch = Math.atan2(p.velocity.y, Math.hypot(p.velocity.x, p.velocity.z));
  for (const car of match.world.cars) {
    if (car.health <= 0 || !areEnemies(match, p.ownerId, car.id)) continue;
    const distance = distance3(car.position, p.position);
    const angle = wrapAngle(Math.atan2(car.position.x - p.position.x, car.position.z - p.position.z) - p.heading);
    const elevation2 = Math.atan2(car.position.y - p.position.y, Math.hypot(car.position.x - p.position.x, car.position.z - p.position.z));
    if (distance < bestDistance && Math.abs(elevation2 - pitch) < R.homingCone && Math.abs(angle) < R.homingCone && hasLineOfSight(arena, p.position, car.position)) {
      best = car;
      bestDistance = distance;
    }
  }
  if (!best) return;
  const turn = wrapAngle(Math.atan2(best.position.x - p.position.x, best.position.z - p.position.z) - p.heading);
  p.heading = wrapAngle(p.heading + clamp(turn, -R.homingRate * DT, R.homingRate * DT));
  const elevation = Math.atan2(best.position.y - p.position.y, Math.hypot(best.position.x - p.position.x, best.position.z - p.position.z));
  const nextPitch = pitch + clamp(elevation - pitch, -R.homingRate * DT, R.homingRate * DT);
  const direction = forward(p.heading);
  p.velocity.x = direction.x * Math.cos(nextPitch) * R.speed;
  p.velocity.z = direction.z * Math.cos(nextPitch) * R.speed;
  p.velocity.y = Math.sin(nextPitch) * R.speed;
}
var PROBES = Array.from({ length: 16 }, (_, i) => ({ x: Math.sin(i * Math.PI / 8), z: Math.cos(i * Math.PI / 8) }));
function bounce(arena, p, contact) {
  const C2 = WEAPONS.cannon, pad = C2.ballRadius;
  const probeY = Math.sign(p.velocity.y) * Math.max(Math.abs(p.velocity.y * DT), 0.15);
  const vertical = probeY !== 0 && geometryHit(arena, contact, { ...contact, y: contact.y + probeY }, pad) !== void 0;
  if (vertical) {
    p.velocity.y = -p.velocity.y * C2.restitution;
    p.velocity.x *= C2.bounceFriction;
    p.velocity.z *= C2.bounceFriction;
    return;
  }
  let nx = 0, nz = 0;
  for (const probe of PROBES) {
    if (geometryHit(arena, contact, { x: contact.x + probe.x * 0.2, y: contact.y, z: contact.z + probe.z * 0.2 }, pad) !== void 0) {
      nx -= probe.x;
      nz -= probe.z;
    }
  }
  let length = Math.hypot(nx, nz);
  if (length < EPS2) {
    nx = -p.velocity.x;
    nz = -p.velocity.z;
    length = Math.hypot(nx, nz) || 1;
  }
  nx /= length;
  nz /= length;
  const into = p.velocity.x * nx + p.velocity.z * nz;
  if (into < 0) {
    p.velocity.x -= (1 + C2.restitution) * into * nx;
    p.velocity.z -= (1 + C2.restitution) * into * nz;
  }
  p.velocity.y *= C2.bounceFriction;
  p.heading = Math.atan2(p.velocity.x, p.velocity.z);
}
var HIT_RADIUS = {
  rocket: WEAPONS.rocket.hitRadius,
  bullet: WEAPONS.mg.hitRadius,
  heavy: WEAPONS.heavy.hitRadius,
  cannon: WEAPONS.cannon.hitRadius,
  frost: WEAPONS.frost.hitRadius
};
function ownerHittable(p) {
  if (p.kind === "rocket") return p.age >= WEAPONS.rocket.ownerGrace;
  if (p.kind === "cannon") return p.age >= WEAPONS.cannon.ownerGrace;
  return false;
}
function stepProjectiles(match, arena) {
  match.projectiles = match.projectiles.filter((p) => {
    p.age += DT;
    p.remaining = Math.max(0, p.remaining - DT);
    if (p.kind === "rocket") homeRocket(match, arena, p);
    if (p.kind === "megabomb") p.velocity.y -= CONFIG.world.gravity * DT;
    if (p.kind === "cannon") p.velocity.y -= WEAPONS.cannon.gravity * DT;
    const next = { x: p.position.x + p.velocity.x * DT, y: p.position.y + p.velocity.y * DT, z: p.position.z + p.velocity.z * DT };
    if (p.kind === "megabomb" && p.velocity.y <= 0) {
      const surface = surfacesAt(arena, next).filter((s) => s.height < p.position.y && next.y <= s.height + CONFIG.car.rideHeight).sort((a, b) => b.height - a.height)[0];
      if (surface) {
        next.y = surface.height + CONFIG.car.rideHeight;
        p.velocity.y = 0;
      }
    }
    const wall = geometryHit(arena, p.position, next, p.kind === "cannon" ? WEAPONS.cannon.ballRadius : 0);
    let hit, hitTime = wall ?? Infinity;
    if (p.kind !== "megabomb") for (const car of match.world.cars) {
      if (car.health <= 0 || !canHit(match, p.ownerId, car.id) || car.id === p.ownerId && !ownerHittable(p) || !hasLineOfSight(arena, p.position, car.position)) continue;
      const t = sphereHit(p.position, next, car.position, CONFIG.car.radius + HIT_RADIUS[p.kind]);
      if (t !== void 0 && t < hitTime) {
        hit = car;
        hitTime = t;
      }
    }
    if (hitTime !== Infinity) {
      const contact = beforeImpact(p.position, next, hitTime);
      if (p.kind === "megabomb") {
        p.position = contact;
        p.velocity = vec3();
      } else if (p.kind === "cannon" && !hit && (p.bounces ?? 0) < WEAPONS.cannon.maxBounces) {
        p.position = contact;
        p.bounces = (p.bounces ?? 0) + 1;
        bounce(arena, p, contact);
      } else {
        p.position = contact;
        if (p.kind === "rocket" || p.kind === "cannon") explode(match, arena, contact, p.ownerId, p.kind, hit?.id);
        else if (hit) {
          const speed = Math.hypot(p.velocity.x, p.velocity.z) || 1;
          if (p.kind === "frost") damageCar(match, hit, p.ownerId, WEAPONS.frost.damage, vec3(), true);
          else {
            const rule = p.kind === "heavy" ? WEAPONS.heavy : WEAPONS.mg;
            damageCar(match, hit, p.ownerId, rule.damage, { x: p.velocity.x / speed * rule.knockback, y: 0, z: p.velocity.z / speed * rule.knockback });
          }
        }
        return false;
      }
    } else p.position = next;
    if (p.kind === "megabomb") {
      const damping = Math.exp(-WEAPONS.megabomb.drag * DT);
      p.velocity.x *= damping;
      p.velocity.z *= damping;
    }
    if (p.remaining <= EPS2) {
      if (p.kind === "rocket" || p.kind === "cannon" || p.kind === "megabomb") explode(match, arena, p.position, p.ownerId, p.kind);
      return false;
    }
    return true;
  });
}
function respawn(match, arena, car) {
  let best = car.spawnIndex, bestDistance = -1, bestClearance = -1;
  const living = match.world.cars.filter((other) => other !== car && other.health > 0);
  const enemies = living.filter((other) => areEnemies(match, car.id, other.id));
  for (let offset = 0; offset < arena.spawns.length; offset++) {
    const index = (car.spawnIndex + offset) % arena.spawns.length, spawn2 = arena.spawns[index];
    const center = { ...spawn2.position, y: spawn2.position.y + CONFIG.car.rideHeight };
    const clearance = Math.min(...living.map((other) => distance3(center, other.position)));
    const distance = Math.min(...(enemies.length ? enemies : living).map((other) => distance3(spawn2.position, other.position)));
    const free = clearance >= CONFIG.car.radius * CONFIG.car.spawnClearance;
    const bestFree = bestClearance >= CONFIG.car.radius * CONFIG.car.spawnClearance;
    if (free && !bestFree || free === bestFree && (free ? distance > bestDistance : clearance > bestClearance)) {
      best = index;
      bestDistance = distance;
      bestClearance = clearance;
    }
  }
  const spawn = arena.spawns[best];
  const fresh = createWorld(arena, match.world.seed, [car.id]).cars[0];
  Object.assign(car, fresh, { spawnIndex: best, position: { ...spawn.position, y: spawn.position.y + CONFIG.car.rideHeight }, heading: spawn.heading, spawnProtection: CONFIG.match.spawnProtection });
  clearItem(car);
  emit(match, { type: "respawn", position: car.position, targetId: car.id });
}
function syncRoundToWallClock(match, activeSeconds, roundLength) {
  if (match.phase !== "playing" || isTrainingMatch(match)) return;
  if (!Number.isFinite(activeSeconds) || !Number.isFinite(roundLength) || roundLength <= 0) return;
  const wallLeft = Math.max(0, roundLength - Math.max(0, activeSeconds));
  if (wallLeft + 1e-4 < match.remaining) {
    match.remaining = wallLeft;
    if (wallLeft <= EPS2) checkFinish(match);
  }
}
function checkFinish(match) {
  if (isTrainingMatch(match)) return;
  const sorted = Object.entries(match.scores).sort((a, b) => b[1] - a[1]);
  const uniqueLead = sorted.length > 1 && sorted[0][1] > sorted[1][1];
  if (match.phase === "playing" && match.remaining <= EPS2 || match.phase === "overtime") {
    if (uniqueLead) {
      match.phase = "finished";
      match.remaining = 0;
      match.winner = sorted[0][0];
      emit(match, { type: "finish", position: vec3() });
    } else if (match.phase !== "overtime") {
      match.phase = "overtime";
      match.remaining = 0;
      emit(match, { type: "overtime", position: vec3() });
    }
  }
}
function beginMatch(match) {
  if (match.phase !== "countdown") return;
  match.countdown = 0;
  match.phase = "playing";
  emit(match, { type: "start", position: vec3() });
}
function stepMatch(match, arena, inputs = {}) {
  if (match.phase === "finished") return;
  if (match.phase === "countdown") {
    match.world.tick++;
    match.world.elapsed = match.world.tick * DT;
    match.countdown = Math.max(0, match.countdown - DT);
    if (match.countdown <= EPS2) {
      beginMatch(match);
    }
    return;
  }
  for (const car of match.world.cars) {
    if (car.health <= 0) {
      car.respawnRemaining = Math.max(0, car.respawnRemaining - DT);
      if (car.respawnRemaining <= EPS2) respawn(match, arena, car);
      continue;
    }
    const shield = car.shieldRemaining;
    car.shieldRemaining = Math.max(0, shield - DT);
    car.spawnProtection = Math.max(0, car.spawnProtection - DT);
    car.frostRemaining = Math.max(0, car.frostRemaining - DT);
    car.frostImmuneRemaining = Math.max(0, car.frostImmuneRemaining - DT);
    car.gloveRemaining = Math.max(0, car.gloveRemaining - DT);
    car.weaponCooldown = Math.max(0, (car.weaponCooldown ?? 0) - DT);
    if (shield > 0 && car.shieldRemaining === 0) emit(match, { type: "shieldEnd", position: car.position, targetId: car.id });
  }
  for (const car of match.world.cars) {
    if (car.health <= 0) continue;
    const input = sanitizeInput(inputs[car.id]);
    if (!input.item) car.burst = false;
    else if (!car.itemHeld) {
      const kind = car.item;
      if (useItem(match, arena, car) && kind && WEAPONS[kind].automatic && car.item === kind) car.burst = true;
    } else if (car.burst && car.item && WEAPONS[car.item].automatic) useItem(match, arena, car);
    else car.burst = false;
    car.itemHeld = input.item;
  }
  stepWorld(match.world, arena, inputs, { onFall: (car) => fall(match, car), onImpact: (a, b, impulse, approachA, approachB) => {
    if (impulse < CONFIG.car.ramCreditImpulse || !areEnemies(match, a.id, b.id)) return;
    if (approachA >= CONFIG.car.ramCreditImpulse) b.lastEnemyHit = { id: a.id, time: match.world.elapsed };
    if (approachB >= CONFIG.car.ramCreditImpulse) a.lastEnemyHit = { id: b.id, time: match.world.elapsed };
  } });
  if (handlePortals(match, arena)) return;
  stepProjectiles(match, arena);
  const M = WEAPONS.mine;
  match.mines = match.mines.filter((mine) => {
    mine.age += DT;
    mine.armed = mine.age >= M.armDelay;
    if (mine.age >= M.lifetime) return false;
    if (!mine.armed) return true;
    const trigger = match.world.cars.filter((car) => car.health > 0 && car.spawnProtection <= 0 && car.shieldRemaining <= 0 && canHit(match, mine.ownerId, car.id) && distance3(mine.position, car.position) <= M.triggerRadius && hasLineOfSight(arena, mine.position, car.position)).sort((a, b) => distance3(mine.position, a.position) - distance3(mine.position, b.position))[0];
    if (trigger) {
      explode(match, arena, mine.position, mine.ownerId, "mine", trigger.id);
      return false;
    }
    return true;
  });
  for (const crate of match.crates) {
    crate.remaining = Math.max(0, crate.remaining - DT);
    if (crate.remaining > 0) continue;
    const car = match.world.cars.find((car2) => car2.health > 0 && !car2.item && Math.abs(car2.position.y - crate.position.y) <= WEAPON_LIMITS.pickupHeight && distance3(car2.position, crate.position) <= WEAPON_LIMITS.pickupRadius && hasLineOfSight(arena, car2.position, crate.position));
    if (car) {
      giveItem(car, rollItem(match));
      crate.remaining = WEAPON_LIMITS.crateRespawn;
      emit(match, { type: "pickup", position: crate.position, actorId: car.id, item: car.item });
    }
  }
  if (match.phase === "playing" && !isTrainingMatch(match)) match.remaining = Math.max(0, match.remaining - DT);
  checkFinish(match);
}
function portalsOpen(match) {
  return (match.phase === "playing" || match.phase === "overtime") && (match.arenaTime ?? 0) >= GADGET_RULES.portalOpenAfter;
}
function handlePortals(match, arena) {
  match.arenaTime = (match.arenaTime ?? 0) + DT;
  let target, actor;
  for (const car of match.world.cars) {
    const bot = match.participants.find((p) => p.id === car.id)?.bot ?? false;
    if (car.portalRequest && !target && car.health > 0 && !bot) {
      target = car.portalRequest;
      actor = car;
    }
    delete car.portalRequest;
  }
  if (!target || !actor || !portalsOpen(match) || target === arena.id) return false;
  const next = getArenaById(target);
  if (next.id !== target) return false;
  const kind = (arena.gadgets ?? []).find((g2) => isPortal(g2.kind) && g2.link === target)?.kind;
  switchMatchArena(match, arena, next, actor.id, kind && isPortal(kind) ? kind : void 0);
  return true;
}
function refundVanishingWeapons(match) {
  const refunds = /* @__PURE__ */ new Map();
  const add = (owner, kind) => {
    const m = refunds.get(owner) ?? /* @__PURE__ */ new Map();
    m.set(kind, (m.get(kind) ?? 0) + 1);
    refunds.set(owner, m);
  };
  for (const p of match.projectiles) if (p.kind === "megabomb") add(p.ownerId, "megabomb");
  for (const mine of match.mines) add(mine.ownerId, "mine");
  for (const car of match.world.cars) {
    const owed = refunds.get(car.id);
    if (!owed || car.health <= 0) continue;
    for (const kind of ["megabomb", "mine"]) {
      const count = owed.get(kind) ?? 0;
      if (count <= 0) continue;
      if (car.item === kind) car.ammo = Math.min(WEAPONS[kind].ammo, car.ammo + count);
      else if (!car.item) {
        giveItem(car, kind);
        car.ammo = Math.min(WEAPONS[kind].ammo, count);
      }
    }
  }
}
function switchMatchArena(match, from, to, actorId, portalKind) {
  const world = match.world;
  world.arenaId = to.id;
  match.previousArenaId = from.id;
  match.arenaTime = 0;
  refundVanishingWeapons(match);
  match.projectiles = [];
  match.mines = [];
  match.crates = (to.itemSpawns ?? to.spawns.map((s) => s.position)).map((p, i) => ({ id: `kiste-${i}`, position: { ...p, y: p.y + CONFIG.car.rideHeight }, remaining: 0 }));
  const exit = (to.gadgets ?? []).find((g2) => isPortal(g2.kind) && g2.link === from.id);
  world.cars.forEach((car, index) => {
    resetCar(car, to, world.cars, "portal");
    if (exit) {
      const fx = Math.sin(exit.yaw), fz = Math.cos(exit.yaw), rx = Math.cos(exit.yaw), rz = -Math.sin(exit.yaw);
      const lane = index % 4 - 1.5, row = Math.floor(index / 4);
      car.position = { x: exit.position.x + fx * (GADGET_RULES.teleportExit + 4 + row * 4) + rx * lane * 2.6, y: exit.position.y + CONFIG.car.rideHeight, z: exit.position.z + fz * (GADGET_RULES.teleportExit + 4 + row * 4) + rz * lane * 2.6 };
      car.heading = exit.yaw;
      car.velocity = { x: fx * 6, y: 0, z: fz * 6 };
      car.resetAnchor = { ...car.position };
      car.stuckAnchor = { ...car.position };
    }
    car.portalRequest = void 0;
    car.gadgetCooldown = 1.5;
    car.gadgetBounceCooldown = 0;
    car.gadgetRingCooldown = 0;
    car.gadgetHopCooldown = 0;
    if (car.health > 0) car.spawnProtection = Math.max(car.spawnProtection, CONFIG.match.spawnProtection);
  });
  emit(match, { type: "arena", position: exit?.position ?? to.spawns[0].position, actorId, targetId: to.id, ...portalKind ? { portalKind } : {} });
}
function matchResult(match) {
  return { id: match.id, mode: match.mode, arena: match.world.arenaId, winner: match.winner, participants: match.participants.map((p) => ({ ...p })), results: Object.entries(match.scores).map(([id, score]) => ({ id, score })) };
}

// src/bots/bot.ts
var BOT_WEAPON_USE = {
  /** Weitsicht für Fernwaffen (nur mit freier Sichtlinie). */
  longRange: 55,
  rocketRange: WEAPONS.rocket.speed * WEAPONS.rocket.lifetime * 0.85,
  mgRange: WEAPONS.mg.speed * WEAPONS.mg.lifetime * 0.8,
  mgCone: 0.2,
  heavyRange: WEAPONS.heavy.speed * WEAPONS.heavy.lifetime * 0.9,
  heavyMinRange: 6,
  /** Kanonenkugel: mittlere Distanz, grob im Bereich des ersten Aufschlags. */
  cannonMin: 10,
  cannonMax: 26,
  cannonCone: 0.18,
  frostRange: WEAPONS.frost.speed * WEAPONS.frost.lifetime * 0.9,
  /** Abstand nehmen (Mine: Verfolger nach hinten bringen; Kanone/schweres Geschoss: Mindestdistanz). */
  retreatDistance: 12,
  /** Nach so langer Haltezeit ohne Gelegenheit wird großzügiger eingesetzt (kein Patt). */
  impatientAfter: 10
};
function retreat(item, distance) {
  if (item === "mine") return distance < CONFIG.bot.mineRange * 1.6;
  if (item === "cannon") return distance < BOT_WEAPON_USE.cannonMin;
  if (item === "heavy") return distance < BOT_WEAPON_USE.heavyMinRange;
  return false;
}
function clearShot(arena, car, target) {
  const kind = car.item;
  if (!kind) return false;
  const rule = WEAPONS[kind];
  const shot = Math.max(0, rule.ammo - (car.ammo > 0 ? car.ammo : rule.ammo));
  return hasLineOfSight(arena, muzzleWorld(car, muzzleFor(kind, shot)), target) && hasLineOfSight(arena, car.position, target);
}
var GROUND_POINT_TOLERANCE = 0.01;
var eye = (arena, point) => ({ ...point, y: point.y + CONFIG.car.rideHeight + (point.y <= groundTop(arena) + GROUND_POINT_TOLERANCE ? terrainOffset(arena, point.x, point.z) : 0) });
var level = (arena, point) => point.y - terrainOffset(arena, point.x, point.z);
function clearDrive(arena, from, to) {
  const fromY = level(arena, from), toY = level(arena, to);
  if (Math.abs(toY - fromY) > CONFIG.car.maxStepHeight) return false;
  const dx = to.x - from.x, dz = to.z - from.z, length = Math.hypot(dx, dz) || 1;
  return [-CONFIG.bot.clearance, 0, CONFIG.bot.clearance].every((offset) => geometryHit(
    arena,
    { x: from.x + dz / length * offset, y: fromY, z: from.z - dx / length * offset },
    { x: to.x + dz / length * offset, y: toY, z: to.z - dx / length * offset },
    0,
    false
  ) === void 0);
}
function waypointRoute(arena, from, to) {
  const nodes = arena.waypoints ?? [];
  if (nodes.length === 0) return [to];
  const nearest = (point) => [...nodes].sort((a, b) => distance3(eye(arena, a.position), point) - distance3(eye(arena, b.position), point)).find((node) => clearDrive(arena, point, eye(arena, node.position))) ?? [...nodes].sort((a, b) => distance3(eye(arena, a.position), point) - distance3(eye(arena, b.position), point)).find((node) => hasLineOfSight(arena, point, eye(arena, node.position)));
  const start = nearest(from), end = nearest(to);
  if (!start || !end) return [to];
  const distances = /* @__PURE__ */ new Map([[start.id, 0]]), previous = /* @__PURE__ */ new Map();
  const todo = new Set(nodes.map((n) => n.id));
  while (todo.size) {
    const id = [...todo].sort((a, b) => (distances.get(a) ?? Infinity) - (distances.get(b) ?? Infinity))[0];
    todo.delete(id);
    if (id === end.id || !distances.has(id)) break;
    const node = nodes.find((n) => n.id === id);
    for (const neighborId of node.neighbors) {
      const neighbor = nodes.find((n) => n.id === neighborId);
      if (!neighbor || !todo.has(neighborId)) continue;
      const distance = distances.get(id) + distance3(node.position, neighbor.position);
      if (distance < (distances.get(neighborId) ?? Infinity)) {
        distances.set(neighborId, distance);
        previous.set(neighborId, id);
      }
    }
  }
  if (!distances.has(end.id)) return [eye(arena, start.position)];
  const route = [end];
  while (route[0].id !== start.id) {
    const node = nodes.find((n) => n.id === previous.get(route[0].id));
    if (!node) break;
    route.unshift(node);
  }
  return [...route.map((n) => eye(arena, n.position)), to];
}
var BotController = class {
  constructor(id) {
    this.id = id;
  }
  state = "seekItem";
  anchor;
  stationary = 0;
  reverseRemaining = 0;
  patrol = 0;
  route = [];
  goal;
  attackHeld = false;
  lastSeenEnemy;
  holdTime = 0;
  arenaId;
  read(match, arena) {
    if (this.arenaId !== arena.id) {
      this.arenaId = arena.id;
      this.route = [];
      this.goal = void 0;
      this.lastSeenEnemy = void 0;
      this.anchor = void 0;
    }
    const car = match.world.cars.find((c) => c.id === this.id);
    if (!car || car.health <= 0 || match.phase !== "playing" && match.phase !== "overtime") {
      this.anchor = void 0;
      this.stationary = 0;
      this.reverseRemaining = 0;
      this.route = [];
      this.goal = void 0;
      this.attackHeld = false;
      this.lastSeenEnemy = void 0;
      this.holdTime = 0;
      return { ...NEUTRAL_INPUT };
    }
    const dt = CONFIG.simulation.dt, B = CONFIG.bot;
    if (!this.anchor || distance3(this.anchor, car.position) > B.movementThreshold) {
      this.anchor = { ...car.position };
      this.stationary = 0;
    } else this.stationary += dt;
    if (this.stationary > B.unstuckAfter && this.reverseRemaining <= 0) {
      this.reverseRemaining = B.unstuckDuration;
      this.stationary = 0;
      this.route = [];
    }
    if (this.reverseRemaining > 0) {
      this.reverseRemaining -= dt;
      this.state = "unstuck";
      this.attackHeld = false;
      return { ...NEUTRAL_INPUT, throttle: -1, steer: this.patrol % 2 ? -1 : 1 };
    }
    const visible = (position, range = B.visionRange) => distance3(car.position, position) <= range && hasLineOfSight(arena, car.position, position);
    const longRange = car.item === "heavy" || car.item === "rocket";
    const enemies = match.world.cars.filter((c) => c.health > 0 && areEnemies(match, car.id, c.id) && visible(c.position, longRange ? Math.max(B.visionRange, BOT_WEAPON_USE.longRange) : B.visionRange)).sort((a, b) => distance3(car.position, a.position) - distance3(car.position, b.position));
    const enemy = enemies[0];
    if (enemy) this.lastSeenEnemy = { ...enemy.position };
    const dangers = [
      ...match.mines.filter((m) => (m.ownerId === car.id || areEnemies(match, car.id, m.ownerId)) && visible(m.position)).map((m) => ({ position: m.position, radius: WEAPONS.mine.explosion.radius })),
      ...match.projectiles.filter((p) => p.kind === "megabomb" && (p.ownerId === car.id || areEnemies(match, car.id, p.ownerId)) && visible(p.position)).map((p) => ({ position: p.position, radius: WEAPONS.megabomb.explosion.radius }))
    ].filter((d) => distance3(car.position, d.position) < d.radius + B.dangerMargin).sort((a, b) => distance3(car.position, a.position) - distance3(car.position, b.position));
    let target;
    if (dangers.length) {
      this.state = "fleeDanger";
      const d = dangers[0], dx = car.position.x - d.position.x, dz = car.position.z - d.position.z, length = Math.hypot(dx, dz) || 1;
      target = {
        x: clamp(car.position.x + (dx === 0 && dz === 0 ? 1 : dx) / length * (d.radius + B.dangerMargin), arena.bounds.minX + B.clearance, arena.bounds.maxX - B.clearance),
        y: car.position.y,
        z: clamp(car.position.z + dz / length * (d.radius + B.dangerMargin), arena.bounds.minZ + B.clearance, arena.bounds.maxZ - B.clearance)
      };
    } else if (!car.item) {
      this.state = "seekItem";
      const activeCrates = match.crates.filter((c) => c.remaining <= 0).sort((a, b) => distance3(car.position, a.position) - distance3(car.position, b.position));
      target = activeCrates.find((c) => visible(c.position))?.position;
    } else if (enemy && retreat(car.item, distance3(car.position, enemy.position))) {
      this.state = "chaseEnemy";
      const dx = car.position.x - enemy.position.x, dz = car.position.z - enemy.position.z, length = Math.hypot(dx, dz) || 1, R = BOT_WEAPON_USE.retreatDistance;
      target = {
        x: clamp(car.position.x + dx / length * R, arena.bounds.minX + B.clearance * 3, arena.bounds.maxX - B.clearance * 3),
        y: car.position.y,
        z: clamp(car.position.z + dz / length * R, arena.bounds.minZ + B.clearance * 3, arena.bounds.maxZ - B.clearance * 3)
      };
    } else if (enemy || this.lastSeenEnemy) {
      this.state = "chaseEnemy";
      target = enemy?.position ?? this.lastSeenEnemy;
      if (!enemy && target && distance3(car.position, target) < B.waypointReach) {
        this.lastSeenEnemy = void 0;
        target = void 0;
      }
    }
    if (!target) {
      this.state = "seekItem";
      const sites = arena.itemSpawns;
      const nodes = sites?.length ? sites.map((position, index) => ({ id: String(index), position, neighbors: [] })) : arena.waypoints;
      if (nodes?.length) {
        const index = (this.patrol + match.participants.findIndex((p) => p.id === car.id)) % nodes.length;
        target = eye(arena, nodes[index].position);
        if (distance3(car.position, target) < B.waypointReach) {
          this.patrol++;
          target = eye(arena, nodes[(index + 1) % nodes.length].position);
        }
      } else target = eye(arena, arena.spawns[this.patrol % arena.spawns.length].position);
    }
    if (!this.goal || distance3(this.goal, target) > B.waypointReach || !this.route.length) {
      this.goal = { ...target };
      const direct = clearDrive(arena, car.position, target);
      this.route = direct ? [{ ...target }] : waypointRoute(arena, car.position, target);
    }
    while (this.route.length > 1 && (distance3(car.position, this.route[0]) < B.waypointReach && Math.abs(level(arena, car.position) - level(arena, this.route[0])) <= CONFIG.car.maxStepHeight || distance3(car.position, this.route[1]) < distance3(this.route[0], this.route[1]) && clearDrive(arena, car.position, this.route[1]))) {
      this.route.shift();
    }
    for (let i = this.route.length - 1; i > 0; i--) {
      if (clearDrive(arena, car.position, this.route[i])) {
        this.route = this.route.slice(i);
        break;
      }
    }
    const aim = this.route[0] ?? target;
    const angle = wrapAngle(Math.atan2(aim.x - car.position.x, aim.z - car.position.z) - car.heading);
    const enemyAngle = enemy ? Math.abs(wrapAngle(Math.atan2(enemy.position.x - car.position.x, enemy.position.z - car.position.z) - car.heading)) : Infinity;
    const distance = enemy ? distance3(enemy.position, car.position) : Infinity;
    const aimDistance = distance3(car.position, aim), speed = dot2(car.velocity, forward(car.heading));
    const reversing = Math.abs(angle) > B.reverseAngle && aimDistance < B.reverseRange;
    const projectileThreat = match.projectiles.some((p) => areEnemies(match, car.id, p.ownerId) && visible(p.position) && distance3(car.position, p.position) < B.shieldThreatRange);
    let attack = false;
    const W = BOT_WEAPON_USE, ready = (car.weaponCooldown ?? 0) <= 0;
    this.holdTime = car.item ? this.holdTime + dt : 0;
    const impatient = this.holdTime > W.impatientAfter;
    const aimed = (cone) => !!enemy && enemyAngle < cone && clearShot(arena, car, enemy.position);
    switch (car.item) {
      case "shield":
        attack = car.spawnProtection <= 0 && car.shieldRemaining <= 0 && (dangers.length > 0 || projectileThreat || !!enemy && distance < B.shieldThreatRange);
        break;
      case "mine":
        attack = !!enemy && (distance < B.mineRange || impatient) && enemyAngle > (impatient ? Math.PI / 2 : B.mineRearAngle) && !reversing && speed >= 0;
        break;
      case "glove":
        attack = !!enemy && distance < Math.min(B.gloveRange, WEAPONS.glove.range) && enemyAngle < WEAPONS.glove.cone;
        break;
      case "mg":
        attack = distance < W.mgRange && aimed(W.mgCone);
        break;
      // Kleine Trefferfläche: Kegel schrumpft mit der Entfernung (≈ Fahrzeugbreite).
      case "heavy":
        attack = (distance > W.heavyMinRange || impatient) && distance < W.heavyRange && aimed(clamp(CONFIG.car.radius * 0.8 / Math.max(distance, 1), 0.025, B.attackCone));
        break;
      case "cannon":
        attack = (distance > W.cannonMin && distance < W.cannonMax || impatient && distance < W.cannonMax) && aimed(W.cannonCone);
        break;
      case "rocket":
        attack = distance < W.rocketRange && aimed(B.attackCone);
        break;
      case "frost":
        attack = distance < W.frostRange && aimed(B.attackCone);
        break;
      case "megabomb":
        attack = aimed(B.attackCone) && distance > WEAPONS.megabomb.explosion.radius + B.dangerMargin;
        break;
      default:
        break;
    }
    attack = attack && (ready || car.item === "mg" && !!car.burst);
    const item = car.item === "mg" && car.burst ? attack : attack && !this.attackHeld;
    this.attackHeld = item;
    const desiredSpeed = Math.min(Math.abs(angle) > B.sharpTurn ? B.cornerSpeed : B.cruiseSpeed, Math.max(B.approachMinSpeed, aimDistance * B.approachGain));
    const throttle = reversing ? -B.reverseThrottle : clamp((desiredSpeed - speed) * B.throttleGain, -1, 1);
    return { throttle, steer: clamp(angle * B.turnGain, -1, 1) * (reversing ? -1 : 1), drift: false, item, reset: false };
  }
};

// src/progress/cosmetics.ts
var STARTER_COSMETICS = [
  {
    id: "hase",
    kind: "driver",
    name: "Hoppel der Hase",
    colors: {
      primary: 15657180,
      secondary: 14327708,
      accent: 15770955,
      detail: 16774630
    },
    descriptor: {
      kind: "driver",
      animal: "hase",
      earShape: "long",
      furColor: 15657180,
      muzzleColor: 16774630,
      helmetColor: 15770955,
      plateTag: "HOPPEL"
    }
  },
  {
    id: "kart-classic",
    kind: "body",
    name: "Klassik-Kart",
    colors: {
      primary: 15906895,
      secondary: 2704457,
      accent: 16773586,
      detail: 3427664
    },
    descriptor: {
      kind: "body",
      silhouette: "classic",
      spoilerStyle: "wing",
      fenderStyle: "open"
    }
  },
  {
    id: "paint-sonnengelb",
    kind: "paint",
    name: "Sonnengelb",
    colors: {
      primary: 15906895,
      secondary: 16773586,
      accent: 16770212,
      detail: 2704457
    },
    descriptor: {
      kind: "paint",
      pattern: "stripe",
      primaryHex: "#f2b84f",
      secondaryHex: "#fff1d2",
      rimColor: 16770212
    }
  },
  {
    id: "paint-koralle",
    kind: "paint",
    name: "Korallenrot",
    colors: {
      primary: 13989986,
      secondary: 16771292,
      accent: 16040848,
      detail: 2704457
    },
    descriptor: {
      kind: "paint",
      pattern: "stripe",
      primaryHex: "#d57862",
      secondaryHex: "#ffe8dc",
      rimColor: 16040848
    }
  }
];
var GARAGE_BODY_COSMETICS = [
  {
    id: "kart-rakete",
    kind: "body",
    name: "Raketenflitzer",
    colors: { primary: 15232073, secondary: 16771256, accent: 6153727, detail: 2704457 },
    descriptor: { kind: "body", silhouette: "rakete", spoilerStyle: "fins", fenderStyle: "pods" }
  },
  {
    id: "kart-monster",
    kind: "body",
    name: "Mini-Monstertruck",
    colors: { primary: 9091160, secondary: 16772535, accent: 16765806, detail: 2704457 },
    descriptor: { kind: "body", silhouette: "monster", spoilerStyle: "rollbar", fenderStyle: "arched" }
  },
  {
    id: "kart-retro",
    kind: "body",
    name: "Retro-K\xE4fer",
    colors: { primary: 7715010, secondary: 16772559, accent: 14477548, detail: 2704457 },
    descriptor: { kind: "body", silhouette: "retro", spoilerStyle: "chrome", fenderStyle: "arched" }
  },
  {
    id: "kart-formel",
    kind: "body",
    name: "Formel-Flitzer",
    colors: { primary: 14641243, secondary: 16772559, accent: 8381669, detail: 2704457 },
    descriptor: { kind: "body", silhouette: "formel", spoilerStyle: "airbox", fenderStyle: "open" }
  },
  {
    id: "kart-schwebe",
    kind: "body",
    name: "Schwebegleiter",
    colors: { primary: 9933279, secondary: 15331071, accent: 5894369, detail: 2704457 },
    descriptor: { kind: "body", silhouette: "schwebe", spoilerStyle: "fins", fenderStyle: "pods" }
  },
  {
    id: "kart-pickup",
    kind: "body",
    name: "Schrott-Pickup",
    colors: { primary: 13534804, secondary: 16772036, accent: 16764018, detail: 2704457 },
    descriptor: { kind: "body", silhouette: "pickup", spoilerStyle: "rollbar", fenderStyle: "boxy" }
  },
  {
    id: "kart-neon",
    kind: "body",
    name: "Neon-Racer",
    colors: { primary: 6712262, secondary: 15788543, accent: 16741342, detail: 2704457 },
    descriptor: { kind: "body", silhouette: "neon", spoilerStyle: "wing", fenderStyle: "skirts" }
  }
];
var UNLOCKABLE_COSMETICS = [
  {
    id: "fuchs",
    kind: "driver",
    name: "Flinky der Fuchs",
    colors: {
      primary: 14248760,
      secondary: 16248804,
      accent: 4618626,
      detail: 2827811
    },
    descriptor: {
      kind: "driver",
      animal: "fuchs",
      earShape: "pointed",
      furColor: 14248760,
      muzzleColor: 16248804,
      helmetColor: 4618626,
      plateTag: "FLINKY"
    }
  },
  {
    id: "kart-buggy",
    kind: "body",
    name: "Sand-Buggy",
    colors: {
      primary: 14719048,
      secondary: 3032394,
      accent: 16771514,
      detail: 3889246
    },
    descriptor: {
      kind: "body",
      silhouette: "buggy",
      spoilerStyle: "rollbar",
      fenderStyle: "arched"
    }
  },
  {
    id: "paint-gletscherblau",
    kind: "paint",
    name: "Gletscherblau",
    colors: {
      primary: 8366047,
      secondary: 15660543,
      accent: 13164284,
      detail: 2374484
    },
    descriptor: {
      kind: "paint",
      pattern: "two-tone",
      primaryHex: "#7fa7df",
      secondaryHex: "#eef5ff",
      rimColor: 13164284
    }
  },
  {
    id: "frosch",
    kind: "driver",
    name: "Quak der Frosch",
    colors: {
      primary: 7780453,
      secondary: 14348472,
      accent: 15240015,
      detail: 2178343
    },
    descriptor: {
      kind: "driver",
      animal: "frosch",
      earShape: "frog-eyes",
      furColor: 7780453,
      muzzleColor: 14348472,
      helmetColor: 15240015,
      plateTag: "QUAK"
    }
  },
  {
    id: "kart-kiste",
    kind: "body",
    name: "Seifenkiste",
    colors: {
      primary: 13077842,
      secondary: 4864296,
      accent: 16773327,
      detail: 7033659
    },
    descriptor: {
      kind: "body",
      silhouette: "kiste",
      spoilerStyle: "crate",
      fenderStyle: "boxy"
    }
  },
  {
    id: "paint-apfelgruen",
    kind: "paint",
    name: "Apfelgr\xFCn",
    colors: {
      primary: 10733445,
      secondary: 16055528,
      accent: 14413496,
      detail: 2770216
    },
    descriptor: {
      kind: "paint",
      pattern: "checkered",
      primaryHex: "#a3c785",
      secondaryHex: "#f4fce8",
      rimColor: 14413496
    }
  },
  {
    id: "baer",
    kind: "driver",
    name: "Brumm der B\xE4r",
    colors: {
      primary: 9134659,
      secondary: 14005395,
      accent: 14178890,
      detail: 2825492
    },
    descriptor: {
      kind: "driver",
      animal: "baer",
      earShape: "round",
      furColor: 9134659,
      muzzleColor: 14005395,
      helmetColor: 14178890,
      plateTag: "BRUMM"
    }
  },
  {
    id: "katze",
    kind: "driver",
    name: "Minka die Katze",
    colors: {
      primary: 14198888,
      secondary: 16774111,
      accent: 7311049,
      detail: 3877920
    },
    descriptor: {
      kind: "driver",
      animal: "katze",
      earShape: "cat",
      furColor: 14198888,
      muzzleColor: 16774111,
      helmetColor: 7311049,
      plateTag: "MINKA"
    }
  },
  {
    id: "paint-werkstattkupfer",
    kind: "paint",
    name: "Werkstattkupfer",
    colors: {
      primary: 13204299,
      secondary: 16770244,
      accent: 15908224,
      detail: 3680288
    },
    descriptor: {
      kind: "paint",
      pattern: "dots",
      primaryHex: "#c97b4b",
      secondaryHex: "#ffe4c4",
      rimColor: 15908224
    }
  },
  {
    id: "ente",
    kind: "driver",
    name: "Schnatter die Ente",
    colors: {
      primary: 16110680,
      secondary: 15699e3,
      accent: 5412533,
      detail: 2504768
    },
    descriptor: {
      kind: "driver",
      animal: "ente",
      earShape: "feathered",
      furColor: 16110680,
      muzzleColor: 15699e3,
      helmetColor: 5412533,
      plateTag: "QUACK"
    }
  },
  {
    id: "waschbaer",
    kind: "driver",
    name: "Racker der Waschb\xE4r",
    colors: {
      primary: 9212568,
      secondary: 15133421,
      accent: 14261052,
      detail: 2764595
    },
    descriptor: {
      kind: "driver",
      animal: "waschbaer",
      earShape: "masked",
      furColor: 9212568,
      muzzleColor: 15133421,
      helmetColor: 14261052,
      plateTag: "RACKER"
    }
  }
];
var COSMETIC_CATALOG = [
  ...STARTER_COSMETICS,
  ...GARAGE_BODY_COSMETICS,
  ...UNLOCKABLE_COSMETICS
];
var STARTER_COSMETIC_IDS = [
  ...STARTER_COSMETICS,
  ...GARAGE_BODY_COSMETICS
].map((c) => c.id);
var UNLOCK_ORDER = UNLOCKABLE_COSMETICS.map((c) => c.id);
var DEFAULT_SELECTED_COSMETICS = Object.freeze({
  driver: "hase",
  body: "kart-classic",
  paint: "paint-sonnengelb"
});
function getCosmeticById(id) {
  return COSMETIC_CATALOG.find((entry) => entry.id === id);
}

// src/net/protocol.ts
var PROTOCOL_VERSION = 1;
var MAX_MESSAGE_BYTES = 4096;
var MAX_SERVER_MESSAGE_BYTES = 512 * 1024;
var MAX_NAME_LENGTH = 24;
var MAX_ID_LENGTH = 48;
var ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
var ROOM_CODE_LENGTH = 5;
var MAX_ROOM_SLOTS = 4;
var DEFAULT_ARENA_ID = "schrottplatz";
var DEFAULT_TEAMS = ["blau", "koralle"];
var VALID_ARENA_IDS = COMBAT_ARENAS.filter((a) => a.id !== "fahrtest").map((a) => a.id);
var encoder = new TextEncoder();
var decoder = new TextDecoder("utf-8", { fatal: true });
function normalizeRoomCode(code) {
  return code.trim().toUpperCase();
}
function isValidRoomCode(code) {
  if (typeof code !== "string" || code.length !== ROOM_CODE_LENGTH) return false;
  for (let i = 0; i < code.length; i++) {
    if (!ROOM_CODE_ALPHABET.includes(code[i])) return false;
  }
  return true;
}
function generateRoomCode(random = Math.random) {
  let code = "";
  for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
    const index = Math.floor(random() * ROOM_CODE_ALPHABET.length) % ROOM_CODE_ALPHABET.length;
    code += ROOM_CODE_ALPHABET[Math.max(0, index)];
  }
  return code;
}
function sanitizePlayerName(value) {
  if (typeof value !== "string") return null;
  if (value.length > MAX_NAME_LENGTH) return null;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return null;
  }
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > MAX_NAME_LENGTH) return null;
  return trimmed;
}
function isPlainObject(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}
function hasOnlyKeys(obj, allowed) {
  return Object.keys(obj).every((key) => allowed.includes(key));
}
function isValidId(value, maxLength = MAX_ID_LENGTH) {
  if (typeof value !== "string" || value.length < 1 || value.length > maxLength) return false;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code < 32 || code === 127) return false;
  }
  return value.trim().length > 0;
}
function isValidMode(value) {
  return value === "duel" || value === "ffa" || value === "team";
}
function isValidNamesTuple(names, localHumans) {
  if (!Array.isArray(names) || names.length !== localHumans) return false;
  return names.every((name) => sanitizePlayerName(name) !== null);
}
function isValidKartLook(value) {
  if (!isPlainObject(value) || Object.keys(value).length !== 3) return false;
  return ["driver", "body", "paint"].every(
    (kind) => typeof value[kind] === "string" && getCosmeticById(value[kind])?.kind === kind
  );
}
function isValidLooksTuple(value, localHumans) {
  return Array.isArray(value) && value.length === localHumans && Array.from(value).every(isValidKartLook);
}
var MAX_AMMO = Math.max(...Object.values(WEAPONS).map((w) => w.ammo));
function isValidCarInputShape(value) {
  if (!isPlainObject(value)) return false;
  if (!hasOnlyKeys(value, ["throttle", "steer", "drift", "item", "reset"])) return false;
  if (value.throttle !== void 0 && (typeof value.throttle !== "number" || !Number.isFinite(value.throttle))) return false;
  if (value.steer !== void 0 && (typeof value.steer !== "number" || !Number.isFinite(value.steer))) return false;
  if (value.drift !== void 0 && typeof value.drift !== "boolean") return false;
  if (value.item !== void 0 && typeof value.item !== "boolean") return false;
  if (value.reset !== void 0 && typeof value.reset !== "boolean") return false;
  return true;
}
function isValidClientMessage(value) {
  if (!isPlainObject(value)) return false;
  if (value.version !== PROTOCOL_VERSION) return false;
  if (typeof value.type !== "string") return false;
  switch (value.type) {
    case "createRoom": {
      if (!hasOnlyKeys(value, ["version", "type", "localHumans", "names", "looks", "mode", "arenaId"])) return false;
      if (value.localHumans !== 1 && value.localHumans !== 2) return false;
      if (!isValidNamesTuple(value.names, value.localHumans)) return false;
      if ("looks" in value && !isValidLooksTuple(value.looks, value.localHumans)) return false;
      if (value.mode !== void 0 && !isValidMode(value.mode)) return false;
      if (value.arenaId !== void 0 && !isValidId(value.arenaId)) return false;
      return true;
    }
    case "joinRoom": {
      if (!hasOnlyKeys(value, ["version", "type", "code", "localHumans", "names", "looks"])) return false;
      if (typeof value.code !== "string" || value.code.trim().length < 1 || value.code.length > 16) return false;
      if (value.localHumans !== 1 && value.localHumans !== 2) return false;
      if (!isValidNamesTuple(value.names, value.localHumans)) return false;
      if ("looks" in value && !isValidLooksTuple(value.looks, value.localHumans)) return false;
      return true;
    }
    case "setReady": {
      if (!hasOnlyKeys(value, ["version", "type", "ready", "participantId"])) return false;
      if (typeof value.ready !== "boolean") return false;
      if (value.participantId !== void 0 && !isValidId(value.participantId)) return false;
      return true;
    }
    case "hostSettings": {
      if (!hasOnlyKeys(value, ["version", "type", "mode", "arenaId", "addBot", "removeBot", "removeBotId", "botCount", "teams", "autoTeams"])) return false;
      if (value.autoTeams !== void 0 && typeof value.autoTeams !== "boolean") return false;
      if (value.mode !== void 0 && !isValidMode(value.mode)) return false;
      if (value.arenaId !== void 0 && !isValidId(value.arenaId)) return false;
      if (value.addBot !== void 0) {
        if (typeof value.addBot === "boolean") {
        } else if (isPlainObject(value.addBot)) {
          if (!hasOnlyKeys(value.addBot, ["name", "team"])) return false;
          if (value.addBot.name !== void 0 && sanitizePlayerName(value.addBot.name) === null) return false;
          if (value.addBot.team !== void 0 && value.addBot.team !== null && !isValidId(value.addBot.team, MAX_NAME_LENGTH)) return false;
        } else {
          return false;
        }
      }
      if (value.removeBot !== void 0 && typeof value.removeBot !== "boolean" && !isValidId(value.removeBot)) return false;
      if (value.removeBotId !== void 0 && !isValidId(value.removeBotId)) return false;
      if (value.botCount !== void 0 && value.botCount !== 0 && value.botCount !== 1 && value.botCount !== 2 && value.botCount !== 3) return false;
      if (value.teams !== void 0) {
        if (!isPlainObject(value.teams)) return false;
        const entries = Object.entries(value.teams);
        if (entries.length > MAX_ROOM_SLOTS) return false;
        for (const [id, team] of entries) {
          if (!isValidId(id)) return false;
          if (team !== null && !isValidId(team, MAX_NAME_LENGTH)) return false;
        }
      }
      return true;
    }
    case "startMatch": {
      return hasOnlyKeys(value, ["version", "type"]);
    }
    case "input": {
      if (!hasOnlyKeys(value, ["version", "type", "participantId", "seq", "input"])) return false;
      if (!isValidId(value.participantId)) return false;
      if (value.seq !== void 0 && (typeof value.seq !== "number" || !Number.isInteger(value.seq) || value.seq < 0)) return false;
      if (!isValidCarInputShape(value.input)) return false;
      return true;
    }
    case "rematchVote": {
      if (!hasOnlyKeys(value, ["version", "type", "action", "participantId"])) return false;
      if (value.action !== "rematch" && value.action !== "backToLobby") return false;
      if (value.participantId !== void 0 && !isValidId(value.participantId)) return false;
      return true;
    }
    case "leaveRoom": {
      return hasOnlyKeys(value, ["version", "type"]);
    }
    case "ping": {
      if (!hasOnlyKeys(value, ["version", "type", "clientTime"])) return false;
      return typeof value.clientTime === "number" && Number.isFinite(value.clientTime);
    }
    default:
      return false;
  }
}
function decodeRawMessage(raw, limit = MAX_MESSAGE_BYTES) {
  if (typeof raw === "string") {
    if (raw.length > limit || encoder.encode(raw).byteLength > limit) {
      return { ok: false, error: `Nachricht \xFCberschreitet das Limit von ${Math.round(limit / 1024)} KB.` };
    }
    return { ok: true, text: raw };
  }
  const bytes = raw instanceof Uint8Array ? raw : new Uint8Array(raw);
  if (bytes.byteLength > limit) {
    return { ok: false, error: `Nachricht \xFCberschreitet das Limit von ${Math.round(limit / 1024)} KB.` };
  }
  try {
    return { ok: true, text: decoder.decode(bytes) };
  } catch {
    return { ok: false, error: "Ung\xFCltige UTF-8-Kodierung." };
  }
}
function parseClientMessage(raw) {
  const decoded = decodeRawMessage(raw);
  if (!decoded.ok) return decoded;
  let parsed;
  try {
    parsed = JSON.parse(decoded.text);
  } catch {
    return { ok: false, error: "Ung\xFCltiges JSON-Format." };
  }
  if (!isValidClientMessage(parsed)) {
    return { ok: false, error: "Ung\xFCltiges Nachrichtenformat oder falsche Protokollversion." };
  }
  return { ok: true, message: parsed };
}
function roundNumber(n) {
  return Math.round(n * 1e3) / 1e3;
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
    participants: match.participants.map((p) => ({ ...p })),
    cars: match.world.cars.map((car) => ({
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
      resetRemaining: roundNumber(car.resetRemaining)
    })),
    projectiles: match.projectiles.map((p) => ({
      id: p.id,
      kind: p.kind,
      ownerId: p.ownerId,
      position: cloneVec3(p.position),
      velocity: cloneVec3(p.velocity),
      heading: roundNumber(p.heading),
      age: roundNumber(p.age),
      remaining: roundNumber(p.remaining),
      ...p.bounces !== void 0 ? { bounces: p.bounces } : {}
    })),
    mines: match.mines.map((m) => ({
      id: m.id,
      ownerId: m.ownerId,
      position: cloneVec3(m.position),
      age: roundNumber(m.age),
      armed: m.armed
    })),
    crates: match.crates.map((c) => ({
      id: c.id,
      position: cloneVec3(c.position),
      remaining: roundNumber(c.remaining)
    })),
    events: events.slice(-CONFIG.combat.maxEvents).map((e) => ({
      ...e,
      position: cloneVec3(e.position)
    }))
  };
}

// server/roomServer.ts
var ERROR_TEXT = {
  ROOM_NOT_FOUND: "Raumcode wurde nicht gefunden.",
  ROOM_FULL: "Der Raum ist bereits voll.",
  MATCH_RUNNING: "Die Partie l\xE4uft bereits.",
  NOT_HOST: "Nur der Raumersteller darf diese Aktion ausf\xFChren.",
  INVALID: "Ung\xFCltige Anfrage oder Einstellung.",
  HOST_LEFT: "Der Raumersteller hat den Raum verlassen.",
  RATE_LIMIT: "Zu viele Nachrichten pro Sekunde."
};
function parseAllowedOrigins(raw) {
  if (!raw) return null;
  const list = Array.isArray(raw) ? raw : raw.split(",");
  const cleaned = list.map((item) => item.trim()).filter(Boolean);
  if (cleaned.length === 0 || cleaned.includes("*")) return null;
  return new Set(cleaned);
}
function getArenaById2(arenaId) {
  return COMBAT_ARENAS.find((a) => a.id === arenaId && a.id !== "fahrtest");
}
function pickBalancedTeam(slots) {
  const [teamA, teamB] = DEFAULT_TEAMS;
  let countA = 0;
  let countB = 0;
  for (const slot of slots) {
    if (slot.team === teamA) countA++;
    else if (slot.team === teamB) countB++;
  }
  return countA <= countB ? teamA : teamB;
}
function applyModeTeams(room) {
  if (room.mode !== "team") {
    for (const slot of room.slots) {
      slot.team = null;
    }
    return;
  }
  const assigned = room.autoTeams ? teamsByDevice(room.slots) : balancedTeams(room.slots);
  if (assigned) {
    for (const slot of room.slots) slot.team = assigned[slot.id] ?? slot.team;
    return;
  }
  for (const slot of room.slots) {
    if (!slot.team) {
      slot.team = pickBalancedTeam(room.slots);
    }
  }
}
function isMatchConfigurationValid(room) {
  return validateSetup(
    {
      mode: room.mode,
      participants: room.slots.map((slot) => ({ bot: slot.isBot, team: slot.team, deviceId: slot.deviceId }))
    },
    "online"
  );
}
function buildLobbyState(room) {
  const slots = room.slots.map((s) => ({ ...s }));
  return {
    code: room.code,
    hostDeviceId: room.hostDeviceId,
    mode: room.mode,
    arenaId: room.arenaId,
    slots,
    max: MAX_ROOM_SLOTS,
    freeSlots: Math.max(0, MAX_ROOM_SLOTS - slots.length),
    running: room.running,
    rematchVotes: [...room.rematchVotes],
    autoTeams: room.autoTeams
  };
}
function participantsForDisplay(room, participants) {
  return participants.map((participant) => {
    const look = participant.bot ? void 0 : room.slots.find((slot) => slot.id === participant.id)?.look;
    return { ...participant, ...look ? { look: { ...look } } : {} };
  });
}
async function startServer(options = {}) {
  const port = options.port ?? Number(process.env.PORT ?? CONFIG.network.port);
  const host = options.host ?? process.env.HOST ?? "0.0.0.0";
  const allowedOrigins = parseAllowedOrigins(options.allowedOrigins ?? process.env.ALLOWED_ORIGINS);
  const simulationHz = options.simulationHz ?? CONFIG.simulation.hz;
  const snapshotHz = options.snapshotHz ?? CONFIG.network.snapshotHz;
  const ticksPerSnapshot = Math.max(1, Math.round(CONFIG.simulation.hz / snapshotHz));
  const rateLimitPerSecond = options.rateLimitPerSecond ?? CONFIG.network.maxMessagesPerSecond;
  const heartbeatIntervalMs = options.heartbeatIntervalMs ?? CONFIG.network.heartbeatIntervalMs;
  const lobbyIdleMs = options.lobbyIdleMs ?? CONFIG.network.lobbyIdleMs;
  const maxRooms = options.maxRooms ?? CONFIG.network.maxRooms;
  const maxConnections = options.maxConnections ?? CONFIG.network.maxConnections;
  for (const value of [simulationHz, snapshotHz, heartbeatIntervalMs, lobbyIdleMs, maxRooms, maxConnections, rateLimitPerSecond]) {
    if (!Number.isFinite(value) || value <= 0) throw new Error("Serverlimits m\xFCssen positiv und endlich sein.");
  }
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error("PORT muss zwischen 0 und 65535 liegen.");
  }
  const rooms = /* @__PURE__ */ new Map();
  const connections = /* @__PURE__ */ new Set();
  let deviceSeq = 0;
  let globalMatchSeq = 0;
  let closed = false;
  const verifyClient = allowedOrigins ? (info) => {
    const origin = info.origin || info.req.headers.origin;
    if (!origin) return true;
    return allowedOrigins.has(origin);
  } : void 0;
  const wss = options.attach ? new import_ws.WebSocketServer({
    noServer: true,
    maxPayload: CONFIG.network.maxPayload,
    verifyClient
  }) : new import_ws.WebSocketServer({
    port,
    host,
    maxPayload: CONFIG.network.maxPayload,
    verifyClient
  });
  function send(conn, message) {
    if (conn.ws.readyState === import_ws.WebSocket.OPEN) {
      conn.ws.send(JSON.stringify(message));
    }
  }
  function sendError(conn, code, customMessage) {
    send(conn, {
      version: PROTOCOL_VERSION,
      type: "error",
      code,
      message: customMessage ?? ERROR_TEXT[code]
    });
  }
  function broadcastRoom(room, message, excludeDeviceId) {
    const payload = JSON.stringify(message);
    for (const [deviceId, conn] of room.connections) {
      if (deviceId === excludeDeviceId) continue;
      if (conn.ws.readyState === import_ws.WebSocket.OPEN) {
        conn.ws.send(payload);
      }
    }
  }
  function broadcastLobby(room) {
    broadcastRoom(room, {
      version: PROTOCOL_VERSION,
      type: "lobby",
      lobby: buildLobbyState(room)
    });
  }
  function generateUniqueRoomCode() {
    for (let attempt = 0; attempt < CONFIG.network.roomCodeAttempts; attempt++) {
      const candidate = (options.roomCodeGenerator ?? generateRoomCode)();
      if (isValidRoomCode(candidate) && !rooms.has(candidate)) return candidate;
    }
    return void 0;
  }
  function addBotSlot(room, customName, customTeam) {
    if (room.slots.length >= MAX_ROOM_SLOTS) return null;
    const botIndex = ++room.nextBotNumber;
    const id = `bot-${botIndex}`;
    const name = (customName ? sanitizePlayerName(customName) : null) ?? `Bot ${botIndex}`;
    const team = room.mode === "team" ? customTeam ?? pickBalancedTeam(room.slots) : null;
    if (customTeam) room.autoTeams = false;
    const slot = {
      id,
      name,
      isBot: true,
      team,
      ready: true,
      deviceId: null
    };
    room.slots.push(slot);
    return slot;
  }
  function startRoomMatch(room) {
    const valid = isMatchConfigurationValid(room);
    if (!valid.ok) return false;
    const arena = getArenaById2(room.arenaId) ?? getArenaById2(DEFAULT_ARENA_ID);
    room.arena = arena;
    const participants = room.slots.map((slot) => ({
      id: slot.id,
      name: slot.name,
      team: room.mode === "team" ? slot.team : null,
      bot: slot.isBot
    }));
    let seed = (Date.now() & 2147483647 ^ ++globalMatchSeq * 2654435761) >>> 0;
    if (seed === 0 || seed === room.lastSeed) {
      seed = room.lastSeed + 104729 >>> 0 || 1;
    }
    room.lastSeed = seed;
    const matchId = `${room.code}-${++room.matchSequence}-${seed}`;
    const match = createMatch(arena, participants, room.mode, seed, matchId);
    if (options.matchDuration !== void 0 && options.matchDuration > 0) {
      match.remaining = options.matchDuration;
    }
    if (options.countdownDuration !== void 0 && options.countdownDuration >= 0) {
      match.countdown = options.countdownDuration;
      if (options.countdownDuration === 0) {
        beginMatch(match);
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
    room.activePlay = 0;
    room.roundBudget = match.remaining;
    room.bots = new Map(
      participants.filter((p) => p.bot).map((p) => [p.id, new BotController(p.id)])
    );
    const initialSnapshot = serverSnapshot(room, match, match.events);
    room.lastSentEventId = match.nextEventId - 1;
    broadcastRoom(room, {
      version: PROTOCOL_VERSION,
      type: "matchStarted",
      matchId,
      seed,
      mode: room.mode,
      arenaId: arena.id,
      participants: participantsForDisplay(room, participants),
      snapshot: initialSnapshot
    });
    broadcastLobby(room);
    return true;
  }
  function isRunningMatchUnplayable(room) {
    const match = room.match;
    if (!match) return true;
    if (match.participants.length < 2) return true;
    const humansLeft = match.participants.some((p) => !p.bot);
    if (!humansLeft) return true;
    if (match.mode === "team") return !validateSetup({ mode: "team", participants: match.participants }, "match").ok;
    return false;
  }
  function abortRunningMatch(room) {
    const match = room.match;
    if (!match) return;
    room.running = false;
    room.postMatch = true;
    match.phase = "finished";
    match.winner = null;
    room.rematchVotes.clear();
    for (const slot of room.slots) {
      if (!slot.isBot) slot.ready = false;
    }
    const result = { ...matchResult(match), participants: participantsForDisplay(room, match.participants), winner: null };
    broadcastRoom(room, {
      version: PROTOCOL_VERSION,
      type: "matchEnded",
      reason: "aborted",
      result
    });
  }
  function removeDeviceFromRoom(conn) {
    const code = conn.roomCode;
    if (!code) return;
    conn.roomCode = null;
    conn.roomlessSinceMs = Date.now();
    const room = rooms.get(code);
    if (!room) return;
    room.connections.delete(conn.deviceId);
    const removedIds = new Set(
      room.slots.filter((s) => s.deviceId === conn.deviceId).map((s) => s.id)
    );
    room.slots = room.slots.filter((s) => s.deviceId !== conn.deviceId);
    for (const id of removedIds) {
      room.inputs.delete(id);
      room.rematchVotes.delete(id);
    }
    if (!room.running) applyModeTeams(room);
    if (room.match) {
      room.match.projectiles = room.match.projectiles.filter((p) => !removedIds.has(p.ownerId));
      room.match.mines = room.match.mines.filter((m) => !removedIds.has(m.ownerId));
      for (const car of room.match.world.cars) if (car.lastEnemyHit && removedIds.has(car.lastEnemyHit.id)) car.lastEnemyHit = null;
    }
    if (conn.deviceId === room.hostDeviceId) {
      if (room.running && room.match) {
        room.match.participants = room.match.participants.filter((p) => !removedIds.has(p.id));
        room.match.world.cars = room.match.world.cars.filter((c) => !removedIds.has(c.id));
        if (room.match.mode !== "team") {
          for (const id of removedIds) delete room.match.scores[id];
        }
        abortRunningMatch(room);
      }
      broadcastRoom(room, {
        version: PROTOCOL_VERSION,
        type: "error",
        code: "HOST_LEFT",
        message: ERROR_TEXT.HOST_LEFT
      });
      for (const other of room.connections.values()) {
        other.roomCode = null;
        other.roomlessSinceMs = Date.now();
      }
      room.connections.clear();
      rooms.delete(code);
      return;
    }
    if (room.connections.size === 0 || !room.slots.some((s) => !s.isBot)) {
      rooms.delete(code);
      return;
    }
    if (room.running && room.match) {
      room.match.participants = room.match.participants.filter((p) => !removedIds.has(p.id));
      room.match.world.cars = room.match.world.cars.filter((c) => !removedIds.has(c.id));
      if (room.match.mode !== "team") {
        for (const id of removedIds) delete room.match.scores[id];
      }
      if (isRunningMatchUnplayable(room)) {
        abortRunningMatch(room);
      }
    } else if (room.postMatch) {
      const remainingHumanIds = room.slots.filter((s) => !s.isBot).map((s) => s.id);
      broadcastRoom(room, {
        version: PROTOCOL_VERSION,
        type: "rematchState",
        votes: [...room.rematchVotes],
        required: remainingHumanIds
      });
      if (remainingHumanIds.length > 0 && remainingHumanIds.every((id) => room.rematchVotes.has(id)) && isMatchConfigurationValid(room).ok) {
        startRoomMatch(room);
        return;
      }
    }
    broadcastLobby(room);
  }
  function handleCreateRoom(conn, msg) {
    const arenaId = msg.arenaId ?? DEFAULT_ARENA_ID;
    const arena = getArenaById2(arenaId);
    if (!arena) {
      sendError(conn, "INVALID", "Unbekannte Arena.");
      return;
    }
    const mode = msg.mode ?? "ffa";
    if (rooms.size >= maxRooms) {
      sendError(conn, "INVALID", "Der Server hat keine freien R\xE4ume.");
      return;
    }
    const code = generateUniqueRoomCode();
    if (!code) {
      sendError(conn, "INVALID", "Kein freier Raumcode verf\xFCgbar.");
      return;
    }
    const room = {
      code,
      hostDeviceId: conn.deviceId,
      mode,
      autoTeams: true,
      arenaId,
      slots: [],
      connections: /* @__PURE__ */ new Map([[conn.deviceId, conn]]),
      running: false,
      postMatch: false,
      match: null,
      arena,
      bots: /* @__PURE__ */ new Map(),
      inputs: /* @__PURE__ */ new Map(),
      rematchVotes: /* @__PURE__ */ new Set(),
      lastSentEventId: 0,
      nextPlayerNumber: 0,
      nextBotNumber: 0,
      matchSequence: 0,
      lastSeed: 0,
      simTickCounter: 0,
      stepper: new FixedStepper(),
      lastSimTime: performance.now(),
      activePlay: 0,
      roundBudget: CONFIG.match.duration
    };
    const participantIds = [];
    for (let i = 0; i < msg.localHumans; i++) {
      const name = sanitizePlayerName(msg.names[i]);
      if (!name) {
        sendError(conn, "INVALID", "Ung\xFCltiger Spielername.");
        return;
      }
      const id = `spieler-${++room.nextPlayerNumber}`;
      participantIds.push(id);
      room.slots.push({
        id,
        name,
        isBot: false,
        team: mode === "team" ? pickBalancedTeam(room.slots) : null,
        ready: false,
        deviceId: conn.deviceId,
        ...msg.looks ? { look: { ...msg.looks[i] } } : {}
      });
    }
    applyModeTeams(room);
    if (conn.roomCode) removeDeviceFromRoom(conn);
    conn.roomCode = code;
    rooms.set(code, room);
    const lobby = buildLobbyState(room);
    send(conn, {
      version: PROTOCOL_VERSION,
      type: "joinedRoom",
      code,
      deviceId: conn.deviceId,
      participantIds,
      isHost: true,
      lobby
    });
    broadcastLobby(room);
  }
  function handleJoinRoom(conn, msg) {
    const code = normalizeRoomCode(msg.code);
    if (!isValidRoomCode(code)) {
      sendError(conn, "ROOM_NOT_FOUND");
      return;
    }
    const room = rooms.get(code);
    if (!room) {
      sendError(conn, "ROOM_NOT_FOUND");
      return;
    }
    if (room.running) {
      sendError(conn, "MATCH_RUNNING");
      return;
    }
    const humanCount = room.slots.filter((s) => !s.isBot).length;
    if (humanCount + msg.localHumans > MAX_ROOM_SLOTS) {
      sendError(conn, "ROOM_FULL");
      return;
    }
    const names = msg.names.map(sanitizePlayerName);
    if (names.length !== msg.localHumans || names.some((name) => !name)) {
      sendError(conn, "INVALID", "Ung\xFCltiger Spielername.");
      return;
    }
    if (conn.roomCode === code) {
      sendError(conn, "INVALID", "Ger\xE4t ist bereits in diesem Raum.");
      return;
    }
    if (conn.roomCode) removeDeviceFromRoom(conn);
    while (room.slots.length + msg.localHumans > MAX_ROOM_SLOTS) {
      let lastBotIdx = -1;
      for (let i = room.slots.length - 1; i >= 0; i--) {
        if (room.slots[i].isBot) {
          lastBotIdx = i;
          break;
        }
      }
      if (lastBotIdx === -1) {
        sendError(conn, "ROOM_FULL");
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
        team: room.mode === "team" ? pickBalancedTeam(room.slots) : null,
        ready: false,
        deviceId: conn.deviceId,
        ...msg.looks ? { look: { ...msg.looks[i] } } : {}
      });
    }
    applyModeTeams(room);
    room.rematchVotes.clear();
    room.postMatch = false;
    for (const slot of room.slots) if (!slot.isBot) slot.ready = false;
    conn.roomCode = code;
    room.connections.set(conn.deviceId, conn);
    const lobby = buildLobbyState(room);
    send(conn, {
      version: PROTOCOL_VERSION,
      type: "joinedRoom",
      code,
      deviceId: conn.deviceId,
      participantIds,
      isHost: conn.deviceId === room.hostDeviceId,
      lobby
    });
    broadcastLobby(room);
  }
  function handleSetReady(conn, msg) {
    const room = conn.roomCode ? rooms.get(conn.roomCode) : void 0;
    if (!room) {
      sendError(conn, "INVALID", "Kein aktiver Raum.");
      return;
    }
    if (room.running) {
      sendError(conn, "MATCH_RUNNING");
      return;
    }
    if (msg.participantId !== void 0) {
      const slot = room.slots.find((s) => s.id === msg.participantId && !s.isBot);
      if (!slot || slot.deviceId !== conn.deviceId) {
        sendError(conn, "INVALID", "Teilnehmer geh\xF6rt nicht zu diesem Ger\xE4t.");
        return;
      }
      slot.ready = msg.ready;
    } else {
      for (const slot of room.slots) {
        if (!slot.isBot && slot.deviceId === conn.deviceId) {
          slot.ready = msg.ready;
        }
      }
    }
    broadcastLobby(room);
  }
  function handleHostSettings(conn, msg) {
    const room = conn.roomCode ? rooms.get(conn.roomCode) : void 0;
    if (!room) {
      sendError(conn, "INVALID", "Kein aktiver Raum.");
      return;
    }
    if (conn.deviceId !== room.hostDeviceId) {
      sendError(conn, "NOT_HOST");
      return;
    }
    if (room.running) {
      sendError(conn, "MATCH_RUNNING");
      return;
    }
    const draft = { ...room, slots: room.slots.map((slot) => ({ ...slot })) };
    if (msg.arenaId !== void 0) {
      const arena = getArenaById2(msg.arenaId);
      if (!arena) {
        sendError(conn, "INVALID", "Unbekannte Arena.");
        return;
      }
      draft.arenaId = msg.arenaId;
      draft.arena = arena;
    }
    if (msg.mode !== void 0) {
      if (msg.mode === "team" && draft.mode !== "team") draft.autoTeams = true;
      draft.mode = msg.mode;
      applyModeTeams(draft);
    }
    if (msg.botCount !== void 0) {
      const humans = draft.slots.filter((s) => !s.isBot).length;
      if (humans + msg.botCount > MAX_ROOM_SLOTS) {
        sendError(conn, "ROOM_FULL");
        return;
      }
      let currentBots = draft.slots.filter((s) => s.isBot).length;
      while (currentBots > msg.botCount) {
        const idx = draft.slots.map((s) => s.isBot).lastIndexOf(true);
        if (idx === -1) break;
        draft.slots.splice(idx, 1);
        currentBots--;
      }
      while (currentBots < msg.botCount) {
        addBotSlot(draft);
        currentBots++;
      }
    }
    if (msg.addBot !== void 0 && msg.addBot !== false) {
      if (draft.slots.length >= MAX_ROOM_SLOTS) {
        sendError(conn, "ROOM_FULL");
        return;
      }
      if (typeof msg.addBot === "object") {
        addBotSlot(draft, msg.addBot.name, msg.addBot.team);
      } else {
        addBotSlot(draft);
      }
    }
    const removeTarget = msg.removeBotId ?? msg.removeBot;
    if (removeTarget !== void 0 && removeTarget !== false) {
      if (typeof removeTarget === "string") {
        const idx = draft.slots.findIndex((s) => s.isBot && s.id === removeTarget);
        if (idx === -1) {
          sendError(conn, "INVALID", "Bot wurde nicht gefunden.");
          return;
        }
        draft.slots.splice(idx, 1);
      } else if (removeTarget === true) {
        let lastBotIdx = -1;
        for (let i = draft.slots.length - 1; i >= 0; i--) {
          if (draft.slots[i].isBot) {
            lastBotIdx = i;
            break;
          }
        }
        if (lastBotIdx === -1) {
          sendError(conn, "INVALID", "Kein Bot zum Entfernen vorhanden.");
          return;
        }
        draft.slots.splice(lastBotIdx, 1);
      }
    }
    if (msg.botCount !== void 0 || msg.addBot || msg.removeBot || msg.removeBotId !== void 0) applyModeTeams(draft);
    if (msg.autoTeams !== void 0) {
      draft.autoTeams = msg.autoTeams;
      if (msg.autoTeams) applyModeTeams(draft);
    }
    if (msg.teams !== void 0) {
      for (const [participantId, team] of Object.entries(msg.teams)) {
        const slot = draft.slots.find((s) => s.id === participantId);
        if (!slot) {
          sendError(conn, "INVALID", "Unbekannter Teilnehmer bei Teamzuordnung.");
          return;
        }
        if (team !== null && !DEFAULT_TEAMS.includes(team)) {
          sendError(conn, "INVALID", "Unbekanntes Team. Erlaubt sind Team Blau und Team Koralle.");
          return;
        }
        slot.team = draft.mode === "team" ? team : null;
      }
      draft.autoTeams = false;
    }
    const changed = draft.mode !== room.mode || draft.arenaId !== room.arenaId || draft.autoTeams !== room.autoTeams || JSON.stringify(draft.slots) !== JSON.stringify(room.slots);
    Object.assign(room, { arenaId: draft.arenaId, arena: draft.arena, mode: draft.mode, autoTeams: draft.autoTeams, slots: draft.slots, nextBotNumber: draft.nextBotNumber });
    room.rematchVotes.clear();
    room.postMatch = false;
    if (changed) {
      for (const slot of room.slots) if (!slot.isBot) slot.ready = false;
    }
    broadcastLobby(room);
  }
  function handleStartMatch(conn) {
    const room = conn.roomCode ? rooms.get(conn.roomCode) : void 0;
    if (!room) {
      sendError(conn, "INVALID", "Kein aktiver Raum.");
      return;
    }
    if (conn.deviceId !== room.hostDeviceId) {
      sendError(conn, "NOT_HOST");
      return;
    }
    if (room.running) {
      sendError(conn, "MATCH_RUNNING");
      return;
    }
    const humans = room.slots.filter((s) => !s.isBot);
    if (humans.length === 0 || !humans.every((s) => s.ready)) {
      sendError(conn, "INVALID", "Alle menschlichen Spieler m\xFCssen bereit sein.");
      return;
    }
    const valid = isMatchConfigurationValid(room);
    if (!valid.ok) {
      sendError(conn, "INVALID", valid.reason);
      return;
    }
    startRoomMatch(room);
  }
  function handleInput(conn, msg) {
    const room = conn.roomCode ? rooms.get(conn.roomCode) : void 0;
    if (!room || !room.running || !room.match) return;
    const slot = room.slots.find((s) => !s.isBot && s.id === msg.participantId && s.deviceId === conn.deviceId);
    if (!slot) return;
    room.inputs.set(slot.id, sanitizeInput(msg.input));
  }
  function handleRematchVote(conn, msg) {
    const room = conn.roomCode ? rooms.get(conn.roomCode) : void 0;
    if (!room) {
      sendError(conn, "INVALID", "Kein aktiver Raum.");
      return;
    }
    if (room.running) {
      sendError(conn, "MATCH_RUNNING");
      return;
    }
    if (!room.postMatch) {
      sendError(conn, "INVALID", "Keine abgeschlossene Partie f\xFCr Revanche.");
      return;
    }
    const humanIds = room.slots.filter((s) => !s.isBot).map((s) => s.id);
    if (msg.action === "backToLobby") {
      room.rematchVotes.clear();
      room.postMatch = false;
      for (const slot of room.slots) {
        if (!slot.isBot) slot.ready = false;
      }
      broadcastRoom(room, {
        version: PROTOCOL_VERSION,
        type: "rematchState",
        votes: [],
        required: humanIds
      });
      broadcastLobby(room);
      return;
    }
    if (msg.participantId !== void 0) {
      const slot = room.slots.find((s) => !s.isBot && s.id === msg.participantId && s.deviceId === conn.deviceId);
      if (!slot) {
        sendError(conn, "INVALID", "Teilnehmer geh\xF6rt nicht zu diesem Ger\xE4t.");
        return;
      }
      room.rematchVotes.add(slot.id);
    } else {
      for (const slot of room.slots) {
        if (!slot.isBot && slot.deviceId === conn.deviceId) {
          room.rematchVotes.add(slot.id);
        }
      }
    }
    broadcastRoom(room, {
      version: PROTOCOL_VERSION,
      type: "rematchState",
      votes: [...room.rematchVotes],
      required: humanIds
    });
    broadcastLobby(room);
    if (humanIds.length > 0 && humanIds.every((id) => room.rematchVotes.has(id))) {
      const valid = isMatchConfigurationValid(room);
      if (!valid.ok) {
        sendError(conn, "INVALID", valid.reason);
        return;
      }
      startRoomMatch(room);
    }
  }
  function serverSnapshot(room, match, events, now = Date.now()) {
    const snapshot = createMatchSnapshot(match, events, now);
    return {
      ...snapshot,
      participants: participantsForDisplay(room, match.participants),
      cars: snapshot.cars.map((car, index) => ({
        ...car,
        frostImmuneRemaining: match.world.cars[index].frostImmuneRemaining
      }))
    };
  }
  function stepAllMatches() {
    const now = Date.now();
    for (const room of rooms.values()) {
      if (!room.running || !room.match) continue;
      const match = room.match;
      const simNow = performance.now();
      const elapsed = (simNow - room.lastSimTime) / 1e3;
      room.lastSimTime = simNow;
      room.stepper.advance(elapsed, () => {
        if (!room.running) return;
        const stepInputs = {};
        for (const participant of match.participants) {
          if (participant.bot) {
            const bot = room.bots.get(participant.id);
            stepInputs[participant.id] = bot ? bot.read(match, room.arena) : NEUTRAL_INPUT;
          } else {
            stepInputs[participant.id] = room.inputs.get(participant.id) ?? NEUTRAL_INPUT;
          }
        }
        stepMatch(match, room.arena, stepInputs);
        if (match.world.arenaId !== room.arena.id) room.arena = getArenaById2(match.world.arenaId) ?? room.arena;
        room.simTickCounter++;
        const finished = match.phase === "finished";
        const shouldSnapshot = finished || room.simTickCounter % ticksPerSnapshot === 0;
        if (shouldSnapshot) {
          const freshEvents = match.events.filter((e) => e.id > room.lastSentEventId);
          if (freshEvents.length > 0) {
            room.lastSentEventId = freshEvents[freshEvents.length - 1].id;
          }
          const snapshot = serverSnapshot(room, match, freshEvents, now);
          broadcastRoom(room, {
            version: PROTOCOL_VERSION,
            type: "snapshot",
            snapshot
          });
        }
        if (finished) endRoomIfNeeded(room);
      });
      if (match.phase === "playing" && elapsed > 0 && elapsed < 1) {
        room.activePlay += elapsed;
        syncRoundToWallClock(match, room.activePlay, room.roundBudget);
      }
      endRoomIfNeeded(room);
    }
  }
  function endRoomIfNeeded(room) {
    const match = room.match;
    if (!match || !room.running || match.phase !== "finished") return;
    room.running = false;
    room.postMatch = true;
    room.rematchVotes.clear();
    for (const slot of room.slots) {
      if (!slot.isBot) slot.ready = false;
    }
    broadcastRoom(room, {
      version: PROTOCOL_VERSION,
      type: "matchEnded",
      reason: "completed",
      result: { ...matchResult(match), participants: participantsForDisplay(room, match.participants) }
    });
    broadcastLobby(room);
  }
  const simIntervalMs = 1e3 / simulationHz;
  const simTimer = setInterval(stepAllMatches, simIntervalMs);
  simTimer.unref?.();
  const heartbeatTimer = setInterval(() => {
    for (const conn of connections) {
      if (!conn.isAlive || !conn.roomCode && Date.now() - conn.roomlessSinceMs >= lobbyIdleMs) {
        removeDeviceFromRoom(conn);
        connections.delete(conn);
        conn.ws.terminate();
        continue;
      }
      conn.isAlive = false;
      try {
        conn.ws.ping();
      } catch {
      }
    }
    for (const [code, room] of rooms) {
      if (room.connections.size === 0 || !room.slots.some((s) => !s.isBot)) {
        rooms.delete(code);
      }
    }
  }, heartbeatIntervalMs);
  heartbeatTimer.unref?.();
  wss.on("connection", (ws) => {
    if (connections.size >= maxConnections) {
      ws.close(1013, "Server ausgelastet.");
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
      rateLimitNotifiedInWindow: false
    };
    connections.add(conn);
    ws.on("pong", () => {
      conn.isAlive = true;
    });
    ws.on("message", (data) => {
      conn.isAlive = true;
      const now = Date.now();
      if (now - conn.windowStartMs >= 1e3) {
        conn.windowStartMs = now;
        conn.messageCountInWindow = 0;
        conn.rateLimitNotifiedInWindow = false;
      }
      conn.messageCountInWindow++;
      if (conn.messageCountInWindow > rateLimitPerSecond) {
        if (!conn.rateLimitNotifiedInWindow) {
          conn.rateLimitNotifiedInWindow = true;
          sendError(conn, "RATE_LIMIT");
        }
        return;
      }
      let raw;
      if (Array.isArray(data)) {
        raw = Buffer.concat(data);
      } else if (data instanceof ArrayBuffer) {
        raw = data;
      } else {
        raw = data;
      }
      const parsed = parseClientMessage(raw);
      if (!parsed.ok) {
        sendError(conn, "INVALID", parsed.error);
        return;
      }
      const msg = parsed.message;
      switch (msg.type) {
        case "createRoom":
          handleCreateRoom(conn, msg);
          break;
        case "joinRoom":
          handleJoinRoom(conn, msg);
          break;
        case "setReady":
          handleSetReady(conn, msg);
          break;
        case "hostSettings":
          handleHostSettings(conn, msg);
          break;
        case "startMatch":
          handleStartMatch(conn);
          break;
        case "input":
          handleInput(conn, msg);
          break;
        case "rematchVote":
          handleRematchVote(conn, msg);
          break;
        case "leaveRoom":
          removeDeviceFromRoom(conn);
          break;
        case "ping":
          send(conn, {
            version: PROTOCOL_VERSION,
            type: "pong",
            clientTime: msg.clientTime,
            serverTime: now
          });
          break;
      }
    });
    ws.on("close", () => {
      removeDeviceFromRoom(conn);
      connections.delete(conn);
    });
    ws.on("error", () => {
      removeDeviceFromRoom(conn);
      connections.delete(conn);
    });
  });
  if (!options.attach) {
    await new Promise((resolve, reject) => {
      wss.once("listening", () => resolve());
      wss.once("error", (err) => reject(err));
    });
  }
  const address = options.attach ? null : wss.address();
  const boundPort = typeof address === "object" && address !== null ? address.port : options.attach ? 0 : port;
  const close = async () => {
    if (closed) return;
    closed = true;
    clearInterval(simTimer);
    clearInterval(heartbeatTimer);
    rooms.clear();
    for (const conn of connections) {
      try {
        conn.ws.terminate();
      } catch {
      }
    }
    connections.clear();
    await new Promise((resolve) => {
      wss.close(() => resolve());
    });
  };
  return {
    port: boundPort,
    host,
    close,
    getRoomCount: () => rooms.size,
    handleUpgrade: options.attach ? (req, socket, head) => {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
      });
    } : void 0,
    wss: options.attach ? wss : void 0
  };
}
async function attachRoomServer(options = {}) {
  return startServer({ ...options, attach: true });
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  attachRoomServer,
  startServer
});
