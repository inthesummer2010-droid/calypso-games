(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.NeonSalvageArsenalArt = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const TAU = Math.PI * 2;
  const number = (value, fallback, lo = -1e7, hi = 1e7) => Number.isFinite(value) ? Math.max(lo, Math.min(hi, value)) : fallback;
  const line = (ctx, points, close = false) => {
    ctx.beginPath();
    points.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]));
    if (close) ctx.closePath();
    ctx.stroke();
  };
  const ring = (ctx, r, a = 0, b = TAU) => { ctx.beginPath(); ctx.arc(0, 0, Math.max(0.01, r), a, b); ctx.stroke(); };
  function wrapped(ctx, body, width, height, radius, draw) {
    const x = number(body.x, 0), y = number(body.y, 0);
    const w = number(width, 0, 0), h = number(height, 0, 0);
    for (const ox of w ? [-w, 0, w] : [0]) for (const oy of h ? [-h, 0, h] : [0]) {
      if (w && (x + ox + radius < 0 || x + ox - radius > w)) continue;
      if (h && (y + oy + radius < 0 || y + oy - radius > h)) continue;
      ctx.save();
      try { ctx.translate(x + ox, y + oy); draw(); } finally { ctx.restore(); }
    }
  }
  // Mine/beam/projectile functions receive world coordinates. Every helper
  // restores canvas state. Pickup glyphs use local coordinates at the origin.
  function drawMines(ctx, model = {}, options = {}) {
    const s = number(model.worldScale, 1, 0.1, 4), time = number(model.time, 0, 0);
    for (const mine of (model.mines || []).slice(0, 3)) {
      const r = number(mine.r, 13 * s, 1, 120), arm = number(mine.armTime, 0, 0, 10), armed = arm <= 0;
      wrapped(ctx, mine, model.width, model.height, r * 2.75, () => {
        const pulse = options.quiet ? 1 : 0.85 + Math.sin(time * (armed ? 7 : 4)) * 0.15;
        const color = armed ? '#ff8798' : '#ffd291';
        ctx.globalAlpha *= pulse;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.25 * s;
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        if (arm > 0) {
          ctx.globalAlpha *= 0.7;
          ctx.setLineDash([3 * s, 5 * s]); ring(ctx, r * 2.5);
          ctx.setLineDash([]);
          ctx.lineWidth = 2 * s; ring(ctx, r * 2.5, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.04, 1 - arm / 1.5));
          ctx.globalAlpha /= 0.7;
        } else {
          ctx.globalAlpha *= 0.3;
          ring(ctx, r * 1.85, 0.2, 1.7); ring(ctx, r * 1.85, 2.3, 3.8); ring(ctx, r * 1.85, 4.4, 5.9);
          ctx.globalAlpha /= 0.3;
        }
        ctx.rotate(number(mine.angle, 0));
        const contour = [];
        for (let i = 0; i < 24; i++) {
          const a = i * TAU / 24, rr = r * (i % 2 ? 0.65 : 1.22);
          contour.push([Math.cos(a) * rr, Math.sin(a) * rr]);
        }
        ctx.fillStyle = armed ? '#260f20' : '#231e23';
        line(ctx, contour, true); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = armed ? '#ffcbd0' : '#ffe4ae';
        ring(ctx, r * 0.42);
        ctx.lineWidth = 1.4 * s;
        for (let i = 0; i < 3; i++) {
          const a = i * TAU / 3;
          line(ctx, [[Math.cos(a) * r * 0.1, Math.sin(a) * r * 0.1], [Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65]]);
        }
        if (mine.variant === 'drifter') {
          ctx.strokeStyle = color; ctx.lineWidth = 0.9 * s;
          line(ctx, [[-r * 1.5, -r * 0.42], [-r * 1.9, 0], [-r * 1.5, r * 0.42]]);
        }
      });
    }
  }
  function drawBeams(ctx, model = {}, options = {}) {
    const s = number(model.worldScale, 1, 0.1, 4), w = number(model.width, 0, 0), h = number(model.height, 0, 0);
    for (const beam of (model.beams || []).slice(0, 6)) {
      const length = number(beam.length, 0, 0, Math.hypot(w, h) || 5000);
      const angle = number(beam.angle, 0), dx = Math.cos(angle) * length, dy = Math.sin(angle) * length;
      const fade = Math.max(0, Math.min(1, number(beam.life, 0, 0) / number(beam.duration, 0.16, 0.01, 2)));
      if (!length || !fade) continue;
      for (const ox of w ? [-w, 0, w] : [0]) for (const oy of h ? [-h, 0, h] : [0]) {
        const x = number(beam.x, 0) + ox, y = number(beam.y, 0) + oy;
        if (w && (Math.max(x, x + dx) < 0 || Math.min(x, x + dx) > w)) continue;
        if (h && (Math.max(y, y + dy) < 0 || Math.min(y, y + dy) > h)) continue;
        ctx.save();
        try {
          ctx.translate(x, y); ctx.rotate(angle); ctx.lineCap = 'round';
          ctx.globalAlpha *= Math.sqrt(fade);
          if (!options.quiet) {
            ctx.strokeStyle = '#ffaca936'; ctx.lineWidth = 13 * s;
            line(ctx, [[12 * s, 0], [length, 0]]);
            ctx.strokeStyle = '#9cf9ec52'; ctx.lineWidth = 6 * s;
            line(ctx, [[12 * s, 0], [length, 0]]);
          }
          ctx.strokeStyle = '#ffd8d1'; ctx.lineWidth = 2.7 * s;
          line(ctx, [[12 * s, 0], [length, 0]]);
          ctx.strokeStyle = '#f6fffa'; ctx.lineWidth = 1.05 * s;
          line(ctx, [[12 * s, 0], [length, 0]]);
        } finally { ctx.restore(); }
      }
    }
  }
  function drawPickup(ctx, type, time = 0, options = {}) {
    const known = ['railgun', 'laser', 'shield', 'spread', 'burst', 'rapid', 'singularity'];
    if (!known.includes(type)) return false;
    const s = number(options.r, 14, 3, 100) / 14;
    ctx.save();
    try {
      ctx.scale(s, s); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 1.8;
      ctx.strokeStyle = type === 'railgun' ? '#ffdb9f' : type === 'laser' ? '#ffd8d1' : type === 'shield' ? '#a6ffe9' : '#e6d1ff';
      if (type === 'railgun') {
        line(ctx, [[-9,-5],[3,-5]]);line(ctx,[[-9,5],[3,5]]);
        line(ctx,[[-5,0],[10,0],[6,-4]]);line(ctx,[[10,0],[6,4]]);
      } else if (type === 'laser') {
        line(ctx,[[-9,-6],[-5,-6],[-5,6],[-9,6]],true);
        ctx.lineWidth=2.2;line(ctx,[[-2,0],[11,0]]);
        ctx.lineWidth=1.5;line(ctx,[[2,-6],[2,-3]]);line(ctx,[[2,3],[2,6]]);
      } else if (type === 'shield') {
        const shape = [[0, -10], [8, -6], [7, 3], [0, 10], [-7, 3], [-8, -6]];
        line(ctx, shape, true);
        line(ctx, [[-4, 1], [0, -3], [4, 1]]); line(ctx, [[0, -3], [0, 6]]);
      } else if (type === 'spread') {
        for (const angle of [-0.5, 0, 0.5]) line(ctx, [[-7, 0], [Math.cos(angle) * 9, Math.sin(angle) * 15]]);
      } else if (type === 'burst') {
        const points = Array.from({ length: 16 }, (_, i) => { const a = i * TAU / 16; const r = i % 2 ? 4 : 10; return [Math.cos(a) * r, Math.sin(a) * r]; });
        line(ctx, points, true); ring(ctx, 1.5);
      } else if (type === 'rapid') {
        line(ctx, [[-2, -10], [-7, 1], [0, 1], [-2, 10], [7, -3], [0, -3]], true);
      } else {
        const a = options.quiet ? 0 : number(time, 0, 0) * 0.4;
        ctx.rotate(a); ring(ctx, 5.5); ring(ctx, 9.5, 0, 1.7); ring(ctx, 9.5, Math.PI, Math.PI + 1.7);
      }
    } finally { ctx.restore(); }
    return true;
  }
  function drawLaserCharge(ctx, model = {}, options = {}) {
    const s = number(model.worldScale, 1, 0.1, 4);
    for (const actor of (model.actors || []).slice(0, 2)) {
      const charge = number(actor.laserCharge, 0, 0, 1);
      if (!actor.alive || !actor.ship || charge <= 0) continue;
      wrapped(ctx, actor.ship, model.width, model.height, 50 * s, () => {
        ctx.rotate(number(actor.ship.angle, 0)); ctx.translate(25 * s, 0);
        ctx.globalAlpha *= .5 + charge * .5;
        const radius = (18 - charge * 13) * s;
        ctx.strokeStyle = '#ffcfca'; ctx.lineWidth = 1.1 * s;
        for (let i = 0; i < 3; i++) ring(ctx, radius, i * TAU / 3 + .1, i * TAU / 3 + 1.55);
        ctx.strokeStyle = '#b9fff0'; ctx.lineWidth = .8 * s;
        line(ctx, [[-radius - 3 * s, 0], [-radius + 3 * s, 0]]);
        line(ctx, [[radius - 3 * s, 0], [radius + 3 * s, 0]]);
        if (!options.quiet) {
          ctx.globalAlpha *= .22;
          ctx.strokeStyle = '#fff5ee'; ctx.lineWidth = 3 * s;
          ring(ctx, Math.max(1, 3 * charge * s));
        }
      });
    }
  }
  function drawProjectile(ctx, bullet = {}, options = {}) {
    if (!['railgun', 'reflected'].includes(bullet.kind)) return false;
    const s = number(options.scale, 1, 0.1, 4), rail = bullet.kind === 'railgun';
    wrapped(ctx, bullet, options.width, options.height, (rail ? 65 : 24) * s, () => {
      ctx.rotate(number(bullet.angle, Math.atan2(number(bullet.vy, 0), number(bullet.vx, 1))));
      ctx.lineCap = 'round';
      if (rail) {
        if (!options.quiet) {
          ctx.strokeStyle = '#ffd79538'; ctx.lineWidth = 7 * s;
          line(ctx, [[-58 * s, 0], [5 * s, 0]]);
        }
        ctx.strokeStyle = '#ffd49b'; ctx.lineWidth = 2.2 * s;
        line(ctx, [[-48 * s, 0], [5 * s, 0]]);
        ctx.strokeStyle = '#fff5de'; ctx.lineWidth = 0.85 * s;
        line(ctx, [[-23 * s, 0], [5 * s, 0]]);
        ctx.strokeStyle = '#ffe4ab'; ctx.lineWidth = 0.7 * s;
        line(ctx, [[-12 * s, -3 * s], [5 * s, 0], [-12 * s, 3 * s]]);
      } else {
        ctx.strokeStyle = '#a2ffe4'; ctx.lineWidth = 1.2 * s;
        line(ctx, [[-7 * s, 0], [0, -3.6 * s], [6 * s, 0], [0, 3.6 * s]], true);
        ctx.strokeStyle = '#e0fff3'; ctx.lineWidth = 1 * s;
        line(ctx, [[-18 * s, 0], [4 * s, 0]]);
      }
    });
    return true;
  }
  return { drawMines, drawBeams, drawPickup, drawProjectile, drawLaserCharge };
});
