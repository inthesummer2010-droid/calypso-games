(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const THEMES = Object.freeze({
    violet: { base: [7, 9, 22], cloud: [112, 65, 154], accent: [29, 123, 137], star: '#d7c5ff', grid: '#9684c520', rock: '#b9a4e9', rockLight: '#eee5ff' },
    teal: { base: [5, 13, 23], cloud: [27, 128, 128], accent: [100, 69, 153], star: '#b4fff1', grid: '#6fa8b221', rock: '#85c9ca', rockLight: '#d3fff1' },
    blue: { base: [6, 10, 27], cloud: [44, 85, 161], accent: [34, 135, 151], star: '#b6dcff', grid: '#729bce20', rock: '#8aaddf', rockLight: '#dceaff' },
    rose: { base: [15, 7, 24], cloud: [143, 49, 119], accent: [48, 104, 156], star: '#ffb9e7', grid: '#b784bb20', rock: '#d49cce', rockLight: '#ffe0f4' }
  });
  function seedNumber(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return value >>> 0;
    if (value == null) return 0x50ae19;
    const text = String(value); let valueSeed = 2166136261;
    for (let i = 0; i < text.length; i++) valueSeed = Math.imul(valueSeed ^ text.charCodeAt(i), 16777619);
    return valueSeed >>> 0;
  }
  function rng(initial) {
    let state = initial >>> 0;
    return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
  }
  const clamp = value => value < 0 ? 0 : value > 1 ? 1 : value;
  function polygon(ctx, points) {
    ctx.beginPath();
    points.forEach((point, index) => index ? ctx.lineTo(point[0], point[1]) : ctx.moveTo(point[0], point[1]));
    ctx.closePath();
  }
  // Build the complete noise field at the cache's actual device-pixel resolution.
  // Interpolation weights and grid-cell values are reused across each row; no
  // expensive trig, hashing, or noise-function calls run inside this pixel loop.
  function cloudField(width, height, sceneSeed) {
    const field = new Float32Array(width * height);
    const detail = new Float32Array(width * height);
    const random = rng(sceneSeed ^ 0x35db901);
    const amplitudes = [.36, .26, .16, .10, .07, .035, .015];
    for (let octave = 0; octave < amplitudes.length; octave++) {
      // Fixed normalized grids keep the composition stable across resize and DPR.
      const cellsX = 4 << octave, cellsY = 3 << octave;
      const columns = cellsX + 1, rows = cellsY + 1;
      const grid = new Float32Array(columns * rows);
      for (let i = 0; i < grid.length; i++) grid[i] = random();
      const weightX = new Float32Array(width), weightY = new Float32Array(height);
      const startX = new Uint32Array(cellsX+1), startY = new Uint32Array(cellsY+1);
      for (let x = 0; x <= cellsX; x++) startX[x] = Math.ceil(x*width/cellsX);
      for (let y = 0; y <= cellsY; y++) startY[y] = Math.ceil(y*height/cellsY);
      for (let gx = 0; gx < cellsX; gx++) for (let x = startX[gx]; x < startX[gx+1]; x++) {
        const t = x/width*cellsX-gx; weightX[x] = t*t*(3-2*t);
      }
      for (let gy = 0; gy < cellsY; gy++) for (let y = startY[gy]; y < startY[gy+1]; y++) {
        const t = y/height*cellsY-gy; weightY[y] = t*t*(3-2*t);
      }
      const amplitude = amplitudes[octave];
      for (let gy = 0; gy < cellsY; gy++) {
        const row = gy * columns;
        for (let y = startY[gy]; y < startY[gy+1]; y++) {
          const wy = weightY[y], pixelRow = y * width;
          for (let gx = 0; gx < cellsX; gx++) {
            const top = grid[row + gx], bottom = grid[row + columns + gx];
            const left = (top + (bottom - top) * wy) * amplitude;
            const rightTop = grid[row + gx + 1], rightBottom = grid[row + columns + gx + 1];
            const delta = (rightTop + (rightBottom - rightTop) * wy) * amplitude - left;
            for (let x = startX[gx]; x < startX[gx+1]; x++) {
              const value = left + delta * weightX[x];
              field[pixelRow + x] += value;
              if (octave >= 3) {
                const distance = value/amplitude*2-1;
                const ridge = 1 - (distance < 0 ? -distance : distance);
                detail[pixelRow + x] += ridge*ridge*amplitude;
              }
            }
          }
        }
      }
    }
    return { field, detail };
  }

  class NeonBackdrop {
    constructor(w, h, dpr, options = {}) {
      this.w = w; this.h = h; this.dpr = dpr;
      this.seed = seedNumber(options.seed);
      this.theme = Object.hasOwn(THEMES, options.theme) ? options.theme : 'violet';
      this.palette = THEMES[this.theme];
      const { palette } = this;
      const random = rng(this.seed ^ 0x2ab358);
      this.sky = document.createElement('canvas');
      this.sky.width = Math.round((w + 100) * dpr);
      this.sky.height = Math.round((h + 100) * dpr);
      const sky = this.sky.getContext('2d');
      const width = this.sky.width, height = this.sky.height, sw = w + 100, sh = h + 100;
      const { field, detail } = cloudField(width, height, this.seed);
      const pixels = sky.createImageData(width, height), data = pixels.data;
      const horizontal = new Float32Array(width), vertical = new Float32Array(height), flowEdge = new Float32Array(width);
      const dustLane = new Float32Array(width);
      const grain = new Float32Array(8192);
      const phase = random() * TAU;
      for (let x = 0; x < width; x++) {
        const u = x/width;
        horizontal[x] = Math.sin(u * 6.5 + phase) * .32;
        flowEdge[x] = 4*u*(1-u);
        dustLane[x] = .32+u*.25+Math.sin(u*4.4+phase*.2)*.10;
      }
      for (let y = 0; y < height; y++) vertical[y] = Math.cos(y / height * 5.2 - phase) * .24;
      for (let i = 0; i < grain.length; i++) grain[i] = random() - .5;
      const base = palette.base, cloud = palette.cloud, accent = palette.accent;
      for (let y = 0; y < height; y++) {
        const v = y/height, edgeY = Math.sin(v * Math.PI), flowY = 4*v*(1-v);
        for (let x = 0; x < width; x++) {
          const i = y * width + x;
          // Warp broad cloud masses gently; fine turbulence remains low-contrast
          // structure inside the gas, rather than a glowing contour network.
          const flow = (field[i]-.5)*flowEdge[x]*flowY;
          let sx = x+flow*width*.065, sy = y+flow*height*.035;
          sx = sx < 0 ? 0 : sx > width-2 ? width-2 : sx;
          sy = sy < 0 ? 0 : sy > height-2 ? height-2 : sy;
          const ix = sx|0, iy = sy|0, fx = sx-ix, fy = sy-iy, p = iy*width+ix;
          const top = field[p]+(field[p+1]-field[p])*fx;
          const bottom = field[p+width]+(field[p+width+1]-field[p+width])*fx;
          const value = top+(bottom-top)*fy;
          const turbulence = detail[i]/.22;
          const density = clamp((value - .28) * 1.7);
          const fine = grain[(i + (y & 63) * 119) & 8191];
          const mix = clamp(.5 + horizontal[x] + vertical[y] + (value - .5) * .8);
          // A wide, irregular dust lane leaves calm dark space. Only its
          // scattered gas edges catch a restrained wash of light.
          const shift = (value-.5)*.13;
          const da = (v-dustLane[x]+shift)/(.045+(horizontal[x]+.32)*.02);
          const aa = da*da;
          const dust = .36/(1+aa*aa);
          const rim = aa-2.3;
          const sheen = density*.035/(1+rim*rim*2.5);
          const energy = density*(.4+density*.65)*(.84+turbulence*.23)*(1-dust)+sheen;
          const light = energy > .56 ? .56 : energy;
          const edge = .82 + edgeY * .18;
          const n = i * 4;
          data[n] = base[0] + light * (cloud[0] + (accent[0] - cloud[0]) * mix) * edge + fine * 2.4;
          data[n+1] = base[1] + light * (cloud[1] + (accent[1] - cloud[1]) * mix) * edge + fine * 2.4;
          data[n+2] = base[2] + light * (cloud[2] + (accent[2] - cloud[2]) * mix) * edge + fine * 2.4;
          data[n+3] = 255;
        }
      }
      sky.putImageData(pixels, 0, 0);
      sky.setTransform(dpr, 0, 0, dpr, 0, 0);
      // The survey grid is crisp but faint, with a gently distorted perspective.
      const cell = w < 600 ? 31 : 47, bend = Math.min(w, h) * .006;
      sky.lineWidth = .55; sky.strokeStyle = palette.grid; sky.beginPath();
      for (let x = -cell; x < sw + cell; x += cell) {
        for (let y = -cell; y <= sh + cell; y += 32) {
          const dx = Math.sin(y / sh * 4 + x / sw * 2) * bend;
          if (y === -cell) sky.moveTo(x + dx, y); else sky.lineTo(x + dx, y);
        }
      }
      for (let y = -cell; y < sh + cell; y += cell) {
        for (let x = -cell; x <= sw + cell; x += 32) {
          const dy = Math.sin(x / sw * 4 + y / sh * 1.7) * bend * .7;
          if (x === -cell) sky.moveTo(x, y + dy); else sky.lineTo(x, y + dy);
        }
      }
      sky.stroke();
      const count = Math.min(2800, Math.max(360, Math.round(sw * sh / 470)));
      const starRandom = rng(this.seed ^ 0x84bc319);
      this.stars = Array.from({ length: count }, () => ({
        x: starRandom() * sw, y: starRandom() * sh,
        size: .28 + Math.pow(starRandom(), 3) * 1.65, depth: starRandom(), phase: starRandom() * TAU,
        brightness: .24 + starRandom() * .73, color: Math.floor(starRandom() * 7)
      }));
      this.glow = document.createElement('canvas'); this.glow.width = this.glow.height = 48;
      const glow = this.glow.getContext('2d'), light = glow.createRadialGradient(24, 24, 0, 24, 24, 24);
      light.addColorStop(0, '#e8fff3'); light.addColorStop(.08, '#b2f4e9aa');
      light.addColorStop(.25, '#75dacf40'); light.addColorStop(1, '#75dacf00');
      glow.fillStyle = light; glow.fillRect(0, 0, 48, 48);
      const colors = ['#ecf8f5', '#c6dee9', palette.star, '#7ee4db', '#ee7bcb', '#edcfa1', '#ecf8f5'];
      for (const star of this.stars) {
        const { x, y, size } = star;
        sky.globalAlpha = star.brightness; sky.fillStyle = colors[star.color];
        sky.fillRect(x, y, size, size);
        if (star.size > 1.3 && star.depth > .6) {
          const r = size * (star.color === 4 ? 2 : 1.5);
          polygon(sky, [[x, y-r], [x+.35, y-.35], [x+r*.7, y], [x+.35, y+.35], [x, y+r], [x-.35, y+.35], [x-r*.7, y], [x-.35, y-.35]]);
          sky.fill(); sky.globalAlpha *= .28;
          sky.drawImage(this.glow, x-r*2, y-r*2, r*4, r*4);
        }
      }
      sky.globalAlpha = 1;
      this.twinkles = this.stars.filter(star => star.size > 1.3 && star.depth > .7).slice(0, 28);
      // `field` and ImageData are intentionally local and released after caching.
    }

    draw(ctx, time, travelX, travelY, quiet) {
      const { w, h } = this, t = quiet ? 0 : time;
      const px = quiet ? 0 : Math.sin(travelX / 500) * 17 + Math.sin(t * .025) * 7;
      const py = quiet ? 0 : Math.sin(travelY / 500) * 13 + Math.cos(t * .021) * 5;
      ctx.globalAlpha = 1;
      ctx.drawImage(this.sky, -50 - px, -50 - py, w + 100, h + 100);
      for (const star of this.twinkles) {
        const sx = star.x - 50 - px, sy = star.y - 50 - py;
        ctx.globalAlpha = star.brightness * (.12 + Math.sin(t * .65 + star.phase) * .1);
        const size = star.size * 5;
        ctx.drawImage(this.glow, sx-size/2, sy-size/2, size, size);
      }
      ctx.globalAlpha = 1;
    }
  }
  NeonBackdrop.themes = Object.freeze(Object.keys(THEMES));
  window.NeonBackdrop = NeonBackdrop;
})();
