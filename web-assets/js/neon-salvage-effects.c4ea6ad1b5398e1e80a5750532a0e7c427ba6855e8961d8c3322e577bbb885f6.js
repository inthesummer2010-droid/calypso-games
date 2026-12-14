(function (root) {
  'use strict';
  // Short, local effects: a bright contact point, then rays, loose contours and mist.
  const TAU = Math.PI * 2;
  const LIMIT = 64;
  const TYPES = new Set(['rock-hit', 'burst-detonation', 'ufo-hit', 'ufo-fire', 'ufo-spawn', 'nova', 'hit', 'powerup', 'delivery', 'mine-blast', 'laser-shot', 'shield-reflect']);
  const finite = (value, fallback, low, high) => Number.isFinite(value) ? Math.max(low, Math.min(high, value)) : fallback;
  const ease = value => 1 - (1 - value) ** 3;
  const fade = (age, duration) => Math.max(0, 1 - age / duration);
  function random(seed) {
    let state = seed >>> 0;
    return () => { state = Math.imul(state, 1664525) + 1013904223 | 0; return (state >>> 0) / 4294967296; };
  }
  function stroke(ctx, points, close) {
    ctx.beginPath();
    points.forEach((point, index) => index ? ctx.lineTo(point[0], point[1]) : ctx.moveTo(point[0], point[1]));
    if (close) ctx.closePath();
    ctx.stroke();
  }
  function ring(ctx, radius, start = 0, end = TAU) {
    ctx.beginPath(); ctx.arc(0, 0, Math.max(.01, radius), start, end); ctx.stroke();
  }
  function glow(ctx, radius, color, strength) {
    if (strength <= 0) return;
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(1, radius));
    gradient.addColorStop(0, color + Math.round(Math.min(1, strength) * 100).toString(16).padStart(2, '0'));
    gradient.addColorStop(.35, color + Math.round(Math.min(1, strength) * 35).toString(16).padStart(2, '0'));
    gradient.addColorStop(1, color + '00');
    ctx.fillStyle = gradient; ctx.beginPath(); ctx.arc(0, 0, Math.max(1, radius), 0, TAU); ctx.fill();
  }
  function drawImpact(ctx, effect, quiet) {
    const { age, r, color, rays, shards, seed } = effect;
    const progress = Math.min(1, age / effect.life);
    if (quiet) {
      ctx.globalAlpha *= .75 * (1 - progress);
      ctx.strokeStyle = color; ctx.lineWidth = 1.6;
      ring(ctx, r * (.65 + progress * .45));
      return;
    }
    ctx.globalCompositeOperation = 'lighter';
    glow(ctx, r * (1.8 + progress * .7), color, .7 * fade(age, .35));
    // The white flash is deliberately a point, and is gone within 85 ms.
    if (age < .085) {
      ctx.fillStyle = '#f4fff9'; ctx.globalAlpha *= fade(age, .085);
      ctx.beginPath(); ctx.arc(0, 0, r * (.13 + fade(age, .085) * .15), 0, TAU); ctx.fill();
      ctx.globalAlpha = effect.alpha;
    }
    if (effect.type === 'burst-detonation' && age < .11) {
      ctx.globalAlpha = effect.alpha * fade(age, .11);
      ctx.fillStyle = '#ffffff';
      const core = r * (.28 + .5 * fade(age, .11));
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const a = i * TAU / 16, rr = core * (i % 2 ? .12 : i % 4 ? .55 : 1);
        if (i) ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
    }
    ctx.lineCap = 'round';
    rays.forEach(ray => {
      const p = Math.min(1, age / ray.life), length = r * ray.length;
      const from = r * .12 + length * ease(p), tail = Math.min(from, r * (.5 + ray.length * .4) * fade(age, ray.life));
      ctx.globalAlpha = effect.alpha * fade(age, ray.life);
      ctx.lineWidth = ray.width;
      ctx.strokeStyle = age < .12 ? '#edfff7' : color;
      stroke(ctx, [[Math.cos(ray.a) * (from - tail), Math.sin(ray.a) * (from - tail)], [Math.cos(ray.a) * from, Math.sin(ray.a) * from]]);
    });
    ctx.globalCompositeOperation = 'source-over';
    // Broken polygon outlines retain a little weight after the contact flash.
    shards.forEach(shard => {
      const travel = r * (.35 + age * shard.speed), a = shard.a;
      ctx.save();
      ctx.translate(Math.cos(a) * travel, Math.sin(a) * travel);
      ctx.rotate(shard.rotation + age * shard.spin);
      ctx.globalAlpha = effect.alpha * fade(age, effect.life) ** .85;
      ctx.strokeStyle = color; ctx.lineWidth = 1.05;
      ctx.fillStyle = color + '09';
      const s = r * shard.size;
      ctx.beginPath(); ctx.moveTo(-s * .7, -s * .4); ctx.lineTo(s * .25, -s * .7); ctx.lineTo(s * .8, s * .2); ctx.lineTo(-s * .35, s * .6);
      ctx.stroke(); ctx.fill(); ctx.restore();
    });
    ctx.globalAlpha = effect.alpha * .26 * fade(age, effect.life);
    ctx.strokeStyle = color; ctx.lineWidth = .8;
    const expansion = r * (.65 + ease(progress) * .8);
    for (let i = 0; i < 3; i++) ring(ctx, expansion * (1 + i * .11), seed + i * 2.1, seed + i * 2.1 + 1.35);
  }
  function drawNova(ctx, effect, quiet) {
    const progress = Math.min(1, effect.age / effect.life);
    const radius = Math.max(1, effect.r * ease(progress));
    ctx.globalAlpha *= (1 - progress) ** .7;
    ctx.strokeStyle = '#a4ffdf'; ctx.lineWidth = quiet ? 1.5 : 2.2;
    if (quiet) { ring(ctx, radius); return; }
    ctx.globalCompositeOperation = 'lighter';
    for (let band = 0; band < 3; band++) {
      const offset = band * .055, p = Math.max(0, progress - offset), rr = Math.max(1, effect.r * ease(p));
      ctx.strokeStyle = band === 1 ? '#f296f4' : '#a4ffdf';
      ctx.lineWidth = band ? 1 : 2.3;
      for (let i = 0; i < 13; i++) {
        const angle = i * TAU / 13 + (band % 2) * .13 + progress * .06;
        ring(ctx, rr, angle + .025, angle + TAU / 13 - .045);
      }
    }
    if (progress < .18) glow(ctx, 40 + radius * .2, '#a4ffdf', fade(progress, .18) * .8);
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#d5fff0'; ctx.lineWidth = 1;
    for (let i = 0; i < 18; i++) {
      const angle = i * TAU / 18 + effect.seed;
      const rr = radius * (.9 + (i % 3) * .017), length = (4 + i % 4 * 3) * (1 - progress);
      stroke(ctx, [[Math.cos(angle) * rr, Math.sin(angle) * rr], [Math.cos(angle) * (rr + length), Math.sin(angle) * (rr + length)]]);
    }
  }
  function drawSignal(ctx, effect, quiet) {
    const p = Math.min(1, effect.age / effect.life), out = ease(p), color = effect.color;
    ctx.globalAlpha *= fade(effect.age, effect.life);
    ctx.strokeStyle = color; ctx.lineWidth = 1.4;
    if (effect.type === 'ufo-fire') {
      const rr = effect.r * (.2 + out * .7);
      ring(ctx, rr);
      if (!quiet) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, rr * 2.5, color, fade(p, .7)); }
    } else if (effect.type === 'ufo-spawn') {
      ctx.save(); ctx.scale(1, .42); ring(ctx, effect.r * (.7 + out * 1.4)); ctx.restore();
      if (!quiet) {
        ctx.lineWidth = 1; ctx.globalAlpha *= .6;
        ring(ctx, effect.r * (1.6 - out * .5), effect.seed + out, effect.seed + out + Math.PI * 1.45);
      }
    } else if (effect.type === 'hit') {
      ring(ctx, effect.r * (.75 + out * .7));
      if (!quiet) {
        for (let i = 0; i < 4; i++) {
          const a = i * Math.PI / 2 + Math.PI / 4, rr = effect.r * (.4 + out);
          stroke(ctx, [[Math.cos(a) * rr, Math.sin(a) * rr], [Math.cos(a) * (rr + 8), Math.sin(a) * (rr + 8)]]);
        }
        glow(ctx, effect.r * 2, color, .6 * fade(p, .35));
      }
    } else {
      ring(ctx, effect.r * (.55 + out));
      if (!quiet) {
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, effect.r * (1.2 + p), color, fade(p, .6) * .5);
        const count = effect.type === 'powerup' ? 7 : 10;
        for (let i = 0; i < count; i++) {
          const a = i * TAU / count + effect.seed;
          const rr = effect.r * (effect.type === 'delivery' ? 1.65 - out : .5 + out * 1.25);
          stroke(ctx, [[Math.cos(a) * rr, Math.sin(a) * rr], [Math.cos(a) * (rr + 5 * (1 - p)), Math.sin(a) * (rr + 5 * (1 - p))]]);
        }
      }
    }
  }
  function drawArsenalSignal(ctx, effect, quiet) {
    const p = Math.min(1, effect.age / effect.life), out = ease(p);
    ctx.globalAlpha *= (1 - p) ** .8;
    ctx.lineCap = 'round';
    if (effect.type === 'mine-blast') {
      // A readable blast boundary instead of a white screen-sized flash.
      ctx.strokeStyle = effect.harmful ? '#ff8e9d' : '#ffd4a1';
      ctx.lineWidth = quiet ? 1.25 : 1.8;
      const rr = Math.max(1, effect.r * out);
      if (quiet) { ring(ctx, rr); return; }
      for (let i = 0; i < 12; i++) {
        const a = i * TAU / 12 + effect.seed;
        ring(ctx, rr, a + .025, a + TAU / 12 - .04);
      }
      ctx.globalAlpha *= .65; ctx.lineWidth = .85;
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8 + effect.seed, reach = effect.r * (.2 + out * .65);
        stroke(ctx, [[Math.cos(a) * reach, Math.sin(a) * reach], [Math.cos(a) * (reach + 7 * (1 - p)), Math.sin(a) * (reach + 7 * (1 - p))]]);
      }
    } else if (effect.type === 'shield-reflect') {
      ctx.rotate(effect.angle);
      ctx.strokeStyle = '#b9ffe8'; ctx.lineWidth = 1.5;
      ring(ctx, effect.r * (.3 + out * .8), -1.1, 1.1);
      ctx.lineWidth = 1;
      stroke(ctx, [[3 + out * 13, -5 * (1 - p)], [10 + out * 18, 0], [3 + out * 13, 5 * (1 - p)]]);
      if (!quiet) { ctx.globalAlpha *= .35; ring(ctx, effect.r * (.5 + out), -1.1, 1.1); }
    } else {
      ctx.rotate(effect.angle);
      ctx.strokeStyle = '#ffe4dc'; ctx.lineWidth = 1.1;
      // Directional muzzle arms contract as the much longer beam dissipates.
      const r = effect.r * (1 - p * .6), start = 14;
      stroke(ctx, [[start - 3, -r * .55], [start, 0], [start - 3, r * .55]]);
      if (!quiet) {
        ctx.strokeStyle = '#aaffec'; ctx.globalAlpha *= .7;
        ring(ctx, r * (.3 + out * .4), -1.3, 1.3);
        stroke(ctx, [[start + 1, 0], [start + r * (1 - p), 0]]);
      }
    }
  }
  function drawShield(ctx, options = {}) {
    const x = finite(options.x, 0, -1e6, 1e6), y = finite(options.y, 0, -1e6, 1e6);
    const r = finite(options.r, 27, 1, 300), time = finite(options.time, 0, 0, 1e8), quiet = !!options.quiet;
    ctx.save();
    try {
      ctx.translate(x, y);
      ctx.strokeStyle = '#9bfce5'; ctx.lineWidth = 1.2; ctx.globalAlpha *= .6;
      ring(ctx, r);
      if (quiet) return;
      ctx.beginPath(); ctx.arc(0, 0, r - .5, 0, TAU); ctx.clip();
      ctx.globalAlpha *= .27; ctx.lineWidth = .75;
      const cell = r * .34;
      for (let row = -4; row <= 4; row++) for (let col = -4; col <= 4; col++) {
        const cx = col * cell * 1.5, cy = (row * Math.sqrt(3) + (col & 1) * Math.sqrt(3) / 2) * cell;
        const points = Array.from({ length: 6 }, (_, i) => [cx + Math.cos(i * TAU / 6) * cell, cy + Math.sin(i * TAU / 6) * cell]);
        stroke(ctx, points, true);
      }
      ctx.globalAlpha = .8; ctx.lineWidth = 1.8;
      ring(ctx, r - .8, time * .8, time * .8 + .7);
    } finally { ctx.restore(); }
  }
  function drawUfo(ctx, enemy = {}, options = {}) {
    const scale = finite(options.scale, 1, .1, 8), r = finite(enemy.r, 22 * scale, 2, 120);
    const x = finite(enemy.x, 0, -1e6, 1e6), y = finite(enemy.y, 0, -1e6, 1e6), time = finite(options.time, 0, 0, 1e8);
    ctx.save();
    try {
      ctx.translate(x, y);
      const bob = options.quiet ? 0 : Math.sin(time * 3.5 + x * .01) * r * .035;
      ctx.translate(0, bob);
      ctx.strokeStyle = '#ffabc8'; ctx.lineWidth = 1.3; ctx.fillStyle = '#201024';
      ctx.beginPath(); ctx.moveTo(-r, 0); ctx.quadraticCurveTo(-r * .5, -r * .4, 0, -r * .32); ctx.quadraticCurveTo(r * .5, -r * .4, r, 0); ctx.quadraticCurveTo(r * .65, r * .3, 0, r * .25); ctx.quadraticCurveTo(-r * .65, r * .3, -r, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#6de5d91a'; ctx.strokeStyle = '#a7ffe2';
      const domeWidth = enemy.variant === 'small' ? .34 : .45;
      ctx.beginPath(); ctx.ellipse(0, -r * .26, r * domeWidth, r * .51, 0, Math.PI, TAU); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.lineWidth=.8;ctx.beginPath();ctx.ellipse(-r*.12,-r*.42,r*.16,r*.12,-.4,Math.PI,Math.PI*1.75);ctx.stroke();
      ctx.strokeStyle = '#ffbfd9'; stroke(ctx, [[-r * .89, 0], [r * .89, 0]]);
      ctx.fillStyle = '#ffd4e8';
      const bulbs = enemy.variant === 'large' ? 5 : 3;
      for (let i = 0; i < bulbs; i++) { ctx.beginPath(); ctx.arc((i - (bulbs - 1) / 2) * r * (bulbs === 5 ? .26 : .36), r * .075, r * .045, 0, TAU); ctx.fill(); }
      if (!options.quiet) {
        ctx.globalAlpha *= .35 + Math.sin(time * 9) * .12; ctx.strokeStyle = '#e879d4';
        stroke(ctx, [[-r * .2, r * .27], [0, r * .42], [r * .2, r * .27]]);
      }
    } finally { ctx.restore(); }
  }
  function create() {
    let effects = [], serial = 0;
    return {
      add(type, event = {}, scale = 1) {
        if (!TYPES.has(type)) return false;
        if (!event || typeof event !== 'object') event = {};
        scale = finite(scale, 1, .1, 4);
        const rand = random(++serial * 7919), impact = type === 'rock-hit' || type === 'ufo-hit' || type === 'burst-detonation';
        const r = type === 'laser-shot' ? 18 * scale : finite(event.r, (type === 'nova' ? 230 : impact ? 24 : 20) * scale, 1, type === 'nova' ? 1600 : 180);
        const effect = { type, x: finite(event.x, 0, -1e6, 1e6), y: finite(event.y, 0, -1e6, 1e6), r, age: 0, alpha: 1, seed: rand() * TAU, angle: finite(event.angle, 0, -TAU * 100, TAU * 100), harmful: !!event.harmful, life: type === 'laser-shot' ? .28 : type === 'shield-reflect' ? .32 : type === 'mine-blast' ? .6 : type === 'burst-detonation' ? .5 : impact ? .72 : type === 'ufo-fire' ? .25 : type === 'nova' ? .75 : .65 };
        effect.color = type === 'ufo-hit' || type === 'ufo-fire' || type === 'ufo-spawn' ? '#ff99cd' : type === 'hit' ? '#ff8a9c' : type === 'powerup' ? '#d0acff' : type === 'delivery' ? '#ffe3a0' : '#cbffe9';
        effect.rays = impact ? Array.from({ length: 16 }, (_, i) => ({ a: i * TAU / 16 + rand() * .2, length: .7 + rand() * 1.3, life: .16 + rand() * .24, width: .7 + rand() * .8 })) : [];
        effect.shards = impact ? Array.from({ length: 7 }, (_, i) => ({ a: i * TAU / 7 + rand() * .4, size: .13 + rand() * .17, speed: .75 + rand() * 1.7, rotation: rand() * TAU, spin: (rand() - .5) * 4 })) : [];
        if (effects.length >= LIMIT) effects.shift();
        effects.push(effect); return true;
      },
      update(dt, options = {}) {
        dt = finite(dt, 0, 0, 10);
        effects.forEach(effect => { effect.age += dt; });
        effects = effects.filter(effect => effect.age < effect.life);
      },
      draw(ctx, options = {}) {
        const quiet = !!options.quiet;
        effects.forEach(effect => {
          ctx.save();
          try {
            effect.alpha = ctx.globalAlpha;
            ctx.translate(effect.x, effect.y);
            if (effect.type === 'rock-hit' || effect.type === 'ufo-hit' || effect.type === 'burst-detonation') drawImpact(ctx, effect, quiet);
            else if (effect.type === 'nova') drawNova(ctx, effect, quiet);
            else if (['mine-blast', 'laser-shot', 'shield-reflect'].includes(effect.type)) drawArsenalSignal(ctx, effect, quiet);
            else drawSignal(ctx, effect, quiet);
          } finally { ctx.restore(); }
        });
      },
      clear() { effects.length = 0; },
      get size() { return effects.length; },
      drawShield, drawUfo
    };
  }
  const api = { create, drawShield, drawUfo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.NeonSalvageEffects = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
