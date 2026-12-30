"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.decorColliderBoxes = decorColliderBoxes;
/**
 * Einfache Kollisionsquader für massive Dekor-Objekte (Maße bei scale 1, lokales Koordinatensystem,
 * aus den sichtbaren Modellen in src/render/arena.ts abgeleitet). Hoch hängende Teile (Kranarm,
 * Lampenschirm) bleiben bewusst ohne Kollision; flache Markierungen (glowStripe) ebenso.
 * Gilt über arena.boxes identisch für lokales Spiel, Bots und Server.
 */
const DECOR_COLLIDERS = {
    crane: { size: [2.4, 9, 2.4], offset: [0, 0] },
    container: { size: [3.52, 2.8, 7.1], offset: [0, 0] },
    tireStack: { size: [2.9, 1.9, 2.9], offset: [0, 0] },
    lamp: { size: [0.5, 6, 0.5], offset: [0, 0] },
    teddy: { size: [4.1, 4.8, 3.4], offset: [0, 0.2] },
    block: { size: [2.4, 2.75, 2.5], offset: [0, 0] },
    book: { size: [3.3, 1.12, 4.0], offset: [-0.02, 0] },
    machine: { size: [3.4, 4.7, 4.8], offset: [0.05, 0] },
    hochhaus: { size: [6.4, 10.8, 7.4], offset: [0, 0] },
    neonreklame: { size: [0.7, 6.4, 0.7], offset: [0, 0] },
    strassenlaterne: { size: [0.6, 6.2, 0.6], offset: [0, 0] },
    felsen: { size: [4.8, 3.8, 4.8], offset: [0, 0] },
    eiszapfen: { size: [5.6, 6.4, 4.4], offset: [0, 0] },
    vulkankegel: { size: [6.8, 5.4, 6.8], offset: [0, 0] },
    kristall: { size: [3.2, 5.2, 3.2], offset: [0, 0] },
};
function decorColliderBoxes(decor) {
    const boxes = [];
    decor.forEach((item, index) => {
        const spec = DECOR_COLLIDERS[item.kind];
        if (!spec)
            return;
        const s = item.scale;
        const [ox, oz] = spec.offset;
        const c = Math.cos(item.yaw), sn = Math.sin(item.yaw);
        // three.js-Rotation um Y: x' = x·cos + z·sin, z' = −x·sin + z·cos
        const wx = (ox * c + oz * sn) * s, wz = (-ox * sn + oz * c) * s;
        boxes.push({
            id: `dekor-${item.kind}-${index}`,
            position: { x: item.position.x + wx, y: item.position.y + spec.size[1] * s / 2, z: item.position.z + wz },
            size: { x: spec.size[0] * s, y: spec.size[1] * s, z: spec.size[2] * s },
            yaw: item.yaw,
            color: 0xff00ff,
            collisionOnly: true,
        });
    });
    return boxes;
}
