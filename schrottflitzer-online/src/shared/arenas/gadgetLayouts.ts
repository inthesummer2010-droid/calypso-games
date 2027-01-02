import type { ArenaGadget, GadgetKind } from '../gadgets.ts';

/** Blickrichtung (yaw) von einem Punkt zur Arenamitte – Teleporter und Kanonen zeigen ins Geschehen. */
export const towardCenter = (x: number, z: number) => Math.atan2(-x, -z);
const g = (id: string, kind: GadgetKind, x: number, z: number, extra: Partial<ArenaGadget> = {}, y = 0): ArenaGadget =>
  ({ id, kind, position: { x, y, z }, yaw: 0, ...extra });

/** Gadgets der drei ursprünglichen Arenen (freie Flächen per Abstandsprüfung ermittelt, siehe gadgets.test.ts). */
export const GADGET_LAYOUTS: Record<string, ArenaGadget[]> = {
  schrottplatz: [
    g('sp-boost-w', 'boost', -28, -46, { size: { x: 3.2, z: 5 } }),
    g('sp-boost-o', 'boost', 28, -46, { size: { x: 3.2, z: 5 } }),
    g('sp-tele-w', 'teleporter', -16, -44, { radius: 1.8, link: 'sp-tele-o', yaw: towardCenter(-16, -44) }),
    g('sp-tele-o', 'teleporter', 16, -44, { radius: 1.8, link: 'sp-tele-w', yaw: towardCenter(16, -44) }),
    g('sp-magnet-w', 'magnet', -26, 10, { radius: 6 }),
    g('sp-magnet-o', 'magnet', 26, 10, { radius: 6 }),
    g('sp-drehbalken', 'drehbalken', -10, -10, { radius: 4.6 }),
    g('sp-oel', 'oel', 8, 8, { radius: 3.4 }),
    g('sp-feder-w', 'sprungfeder', -8, 24, { size: { x: 3, z: 3 } }),
    g('sp-feder-o', 'sprungfeder', 8, 24, { size: { x: 3, z: 3 } }),
    g('sp-schieber-w', 'schieber', -26, -20, { size: { x: 2.4, z: 2.4 } }),
    g('sp-schieber-o', 'schieber', 26, -20, { size: { x: 2.4, z: 2.4 }, phase: Math.PI }),
  ],
  kinderzimmer: [
    g('kz-flipper-w', 'flipper', -24, -30, { radius: 1.4 }),
    g('kz-flipper-o', 'flipper', 24, -30, { radius: 1.4 }),
    g('kz-drehscheibe', 'drehscheibe', 12, -12, { radius: 4.4 }),
    g('kz-konfetti-w', 'konfetti', -26, -42, { size: { x: 4, z: 7 }, yaw: towardCenter(-26, -42) }),
    g('kz-konfetti-o', 'konfetti', 26, -44, { size: { x: 4, z: 7 }, yaw: towardCenter(26, -44), phase: 3 }),
    g('kz-lade', 'ladestation', -26, 10, { size: { x: 4, z: 4 } }),
    g('kz-ring-w', 'turboring', -26, 22, { radius: 2.4 }, 1.4),
    g('kz-ring-m', 'turboring', -10, 24, { radius: 2.4, yaw: Math.PI / 2 }, 1.4),
    g('kz-pfuetze', 'pfuetze', -8, 10, { radius: 3.4 }),
    g('kz-feder', 'sprungfeder', 42, 36, { size: { x: 3, z: 3 } }),
    g('kz-antigrav', 'antigrav', -10, -28, { radius: 2.6 }),
    g('kz-holo', 'holoschild', -48, 42, { text: 'SPIELZEIT!', yaw: towardCenter(-48, 42) }),
  ],
  werkstatt: [
    g('ws-fan-w', 'ventilator', -12, -26, { size: { x: 4, z: 8 }, yaw: Math.PI / 2 }),
    g('ws-fan-o', 'ventilator', 10, -26, { size: { x: 4, z: 8 }, yaw: -Math.PI / 2 }),
    g('ws-tele-a1', 'teleporter', -48, -46, { radius: 1.8, link: 'ws-tele-a2', yaw: towardCenter(-48, -46) }),
    g('ws-tele-a2', 'teleporter', 46, 46, { radius: 1.8, link: 'ws-tele-a1', yaw: towardCenter(46, 46) }),
    g('ws-tele-b1', 'teleporter', -48, 44, { radius: 1.8, link: 'ws-tele-b2', yaw: towardCenter(-48, 44) }),
    g('ws-tele-b2', 'teleporter', 46, -46, { radius: 1.8, link: 'ws-tele-b1', yaw: towardCenter(46, -46) }),
    g('ws-boost-w', 'boost', -12, 12, { size: { x: 3.2, z: 5 } }),
    g('ws-boost-o', 'boost', 12, 12, { size: { x: 3.2, z: 5 } }),
    g('ws-schild-w', 'schildkuppel', -12, 26, { radius: 2.2 }),
    g('ws-schild-o', 'schildkuppel', 12, 26, { radius: 2.2 }),
    g('ws-teer', 'teer', -10, -14, { radius: 3 }),
    g('ws-geysir', 'frostgeysir', 10, -14, { radius: 2.6 }),
    g('ws-lade', 'ladestation', -28, -28, { size: { x: 4, z: 4 } }),
    g('ws-holo', 'holoschild', 48, 34, { text: 'NEON-ZONE', yaw: towardCenter(48, 34) }),
  ],
};

/**
 * Arenen-Verbund: Tunnel, Tiefgaragen-Einfahrten und Himmelsschanzen verbinden alle sechs Arenen im Kreis
 * (Schrottplatz → Neon-Stadt → Vulkan → Weltall → Kinderzimmer → Werkstatt → Schrottplatz). Jedes Portal
 * steht am Rand, zeigt mit yaw ins Arena-Innere (dort erscheinen ankommende Karts) und trägt ein Schild.
 */
const portal = (id: string, kind: 'tunnel' | 'tiefgarage' | 'himmelstor', x: number, z: number, yaw: number, target: string, text: string): ArenaGadget =>
  ({ id, kind, position: { x, y: 0, z }, yaw, size: { x: 6, z: 4 }, link: target, text });
export const PORTAL_LAYOUTS: Record<string, ArenaGadget[]> = {
  schrottplatz: [
    portal('sp-portal-neon', 'tunnel', -30, 50, Math.PI, 'neonstadt', 'TUNNEL → NEON-STADT'),
    portal('sp-portal-werk', 'tunnel', 30, 50, Math.PI, 'werkstatt', 'TUNNEL → WERKSTATT'),
  ],
  neonstadt: [
    portal('ns-portal-schrott', 'tunnel', -34, -50, 0, 'schrottplatz', 'TUNNEL → SCHROTTPLATZ'),
    portal('ns-portal-vulkan', 'tiefgarage', 34, -50, 0, 'vulkan', 'TIEFGARAGE ↓ VULKAN'),
  ],
  vulkan: [
    portal('vu-portal-neon', 'tiefgarage', -24, -50, 0, 'neonstadt', 'TIEFGARAGE ↓ NEON-STADT'),
    portal('vu-portal-weltall', 'himmelstor', 24, 50, Math.PI, 'weltall', 'HIMMELSSCHANZE ↑ WELTALL'),
  ],
  kinderzimmer: [
    // 16 m Abstand: Schilder überlappen nicht, ankommende Karts stehen nicht vor dem Nachbartor.
    // (x = ±14 ginge nicht: dort stehen die Kommodenfüße direkt vor der Ausfahrt.)
    portal('kz-portal-werk', 'tiefgarage', -4.5, -48, 0, 'werkstatt', 'TIEFGARAGE ↓ WERKSTATT'),
    portal('kz-portal-weltall', 'himmelstor', 4.5, -48, 0, 'weltall', 'HIMMELSSCHANZE ↑ WELTALL'),
  ],
  werkstatt: [
    portal('ws-portal-kinder', 'tiefgarage', -30, -48, 0, 'kinderzimmer', 'TIEFGARAGE ↓ KINDERZIMMER'),
    portal('ws-portal-schrott', 'tunnel', 30, 48, Math.PI, 'schrottplatz', 'TUNNEL → SCHROTTPLATZ'),
  ],
  weltall: [
    portal('wa-portal-kinder', 'tunnel', -24, 50, Math.PI, 'kinderzimmer', 'WURMLOCH → KINDERZIMMER'),
    portal('wa-portal-vulkan', 'himmelstor', 24, 50, Math.PI, 'vulkan', 'STERNENTOR ↓ VULKAN'),
  ],
};
