/* Standalone, deterministic hover illustrations. They never start a real game. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.RunnerDemos = api;
})(typeof window === 'object' ? window : globalThis, function () {
  'use strict';
  const TAU = Math.PI * 2;
  const FAR = 170, NEAR = 448;
  const bounded = (n, a, b) => Math.max(a, Math.min(b, n));
  const ease = n => { n = bounded(n, 0, 1); return n * n * (3 - 2 * n); };

  function polygon(c, points, fill, stroke, width = 1) {
    c.beginPath();
    points.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function ellipse(c, x, y, rx, ry, fill) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = fill; c.fill();
  }
  function frame(c) {
    c.save(); c.beginPath(); c.roundRect(24, 105, 592, 349, 18); c.clip();
  }
  function projection(lane, q) {
    const depth = bounded(q, 0, 1.16);
    return { x: 320 + lane * (10 + 115 * depth * depth), y: FAR + (NEAR - FAR) * depth * depth, s: .14 + .86 * depth };
  }
  function laneAt(t) {
    if (t < 1.1) return 0;
    if (t < 1.65) return ease((t - 1.1) / .55);
    if (t < 3.8) return 1;
    return 1 - ease((t - 3.8) / .6);
  }
  function pavedRoad(c, t, H, city) {
    polygon(c, [[282, FAR], [358, FAR], [569, 454], [71, 454]], city ? '#374654' : '#c9cbb1');
    polygon(c, [[277, FAR], [282, FAR], [71, 454], [44, 454]], city ? '#dfd1ac' : '#8eaa99');
    polygon(c, [[358, FAR], [363, FAR], [596, 454], [569, 454]], city ? '#dfd1ac' : '#8eaa99');
    if (city) {
      polygon(c, [[258, FAR], [277, FAR], [44, 454], [24, 454], [24, 274]], '#c3bca9');
      polygon(c, [[363, FAR], [382, FAR], [616, 274], [616, 454], [596, 454]], '#c3bca9');
      for (const lane of [-.5, .5]) {
        for (let i = 0; i < 8; i++) {
          const q = (i / 8 + t * .135) % 1, a = projection(lane, q), b = projection(lane, Math.min(1, q + .055));
          H.line(c, [[a.x, a.y], [b.x, b.y]], '#ede6be', 1 + q * 3.5);
        }
      }
    } else {
      for (const lane of [-.5, .5]) {
        const a = projection(lane, 0), b = projection(lane, 1.04);
        H.line(c, [[a.x, a.y], [b.x, b.y]], '#f2ead3', 2);
      }
      for (let i = 0; i < 10; i++) {
        const q = (i / 10 + t * .14) % 1, y = projection(0, q).y, half = 38 + 211 * q * q;
        H.line(c, [[320 - half, y], [320 + half, y]], '#aeb7a6', 1 + q);
      }
      polygon(c, [[263, FAR], [277, FAR], [44, 454], [24, 454], [24, 313]], '#54bfc0');
      polygon(c, [[363, FAR], [377, FAR], [616, 313], [616, 454], [596, 454]], '#54bfc0');
    }
  }
  function crystal(c, x, y, size, bright) {
    polygon(c, [[x, y - size], [x + size * .42, y - size * .45], [x + size * .35, y + size * .58], [x, y + size], [x - size * .37, y + size * .55], [x - size * .42, y - size * .43]], bright ? '#30dfcc' : '#9362b3');
    polygon(c, [[x, y - size], [x, y + size], [x - size * .37, y + size * .55], [x - size * .42, y - size * .43]], bright ? '#76f4e4' : '#b783d0');
    polygon(c, [[x, y - size], [x + size * .42, y - size * .45], [x + size * .35, y + size * .58], [x, y + size]], bright ? '#11aaad' : '#734594');
  }
  function canyon(c, t, H) {
    c.fillStyle = '#8bcbd0'; c.fillRect(24, 105, 592, 349);
    polygon(c, [[24, 260], [58, 155], [89, 212], [111, 130], [148, 185], [174, 146], [221, 217], [251, 183], [286, 244], [286, 454], [24, 454]], '#829c99');
    polygon(c, [[616, 260], [582, 155], [551, 212], [529, 130], [492, 185], [466, 146], [419, 217], [389, 183], [354, 244], [354, 454], [616, 454]], '#7d9795');
    polygon(c, [[24, 300], [65, 199], [119, 305], [96, 390], [24, 414]], '#a5b8ad');
    polygon(c, [[616, 300], [575, 199], [521, 305], [544, 390], [616, 414]], '#a5b8ad');
    pavedRoad(c, t, H, false);
    H.line(c, [[277, 174], [283, 143], [295, 130], [320, 124], [345, 130], [357, 143], [363, 174]], '#6b8782', 7);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 6; i++) {
        const q = (i / 6 + t * .11) % 1, p = projection(0, q);
        p.x = 320 + side * (38 + 229 * q * q + 11 * p.s);
        crystal(c, p.x, p.y - 16 * p.s, 16 + 25 * q, false);
      }
    }
  }
  function building(c, side, q, index, H) {
    const p = projection(0, q), width = 18 + 88 * q, height = 42 + 168 * q;
    p.x = 320 + side * (40 + 249 * q * q + 28 * p.s);
    const edge = p.x, outer = edge + side * width, top = p.y - height;
    const colors = ['#aa7053', '#bf9773', '#9c6955', '#7e9693'];
    polygon(c, [[edge, top], [outer, top - 13 * q], [outer, p.y + 12 * q], [edge, p.y]], colors[index % colors.length]);
    polygon(c, [[edge, top], [edge + side * 9 * q, top + 5 * q], [edge + side * 9 * q, p.y], [edge, p.y]], '#594c43');
    for (let row = 0; row < 4; row++) {
      const wy = top + height * (.17 + row * .17), wh = 4 + 14 * q;
      for (let col = 0; col < 2; col++) {
        const wx = edge + side * width * (.30 + col * .38), ww = 4 + 14 * q;
        H.roundRect(c, wx - ww / 2, wy, ww, wh, 1, '#294b56', '#c9bca0');
      }
    }
    const shopY = p.y - 28 * p.s;
    polygon(c, [[edge + side * width * .15, shopY], [edge + side * width * .85, shopY], [edge + side * width * .85, p.y], [edge + side * width * .15, p.y]], '#264750');
    polygon(c, [[edge + side * width * .10, shopY - 4], [edge + side * width * .9, shopY - 4], [edge + side * width, shopY + 4], [edge, shopY + 4]], index % 2 ? '#c7845c' : '#386e63');
    if (q > .28) {
      const fx = edge + side * width * .12, platform = width * .43;
      for (let row = 0; row < 3; row++) {
        const fy = top + height * (.27 + row * .20);
        H.line(c, [[fx, fy], [fx + side * platform, fy]], '#283e40', 2 + q);
        H.line(c, [[fx, fy - 9 * p.s], [fx + side * platform, fy - 9 * p.s]], '#283e40', 1 + q);
        for (let rail = 0; rail < 4; rail++) {
          const rx = fx + side * platform * rail / 3;
          H.line(c, [[rx, fy], [rx, fy - 9 * p.s]], '#283e40', 1 + q * .4);
        }
        if (row < 2) H.line(c, [[fx + side * platform, fy], [fx + side * platform * .18, fy + height * .20]], '#283e40', 2 + q);
      }
    }
  }
  function city(c, t, H) {
    c.fillStyle = '#85bdce'; c.fillRect(24, 105, 592, 349);
    polygon(c, [[301, 169], [301, 124], [307, 124], [307, 112], [312, 112], [312, 106], [317, 112], [317, 124], [325, 124], [325, 169]], '#acc1bf');
    polygon(c, [[336, 171], [336, 131], [344, 131], [344, 118], [351, 113], [358, 118], [358, 131], [363, 131], [363, 171]], '#9fb5b5');
    pavedRoad(c, t, H, true);
    // Draw far-to-near: sidewalks and facades never cross into the road.
    const blocks = [];
    for (let i = 0; i < 6; i++) blocks.push({ q: (i / 6 + t * .083) % 1, index: i });
    blocks.sort((a, b) => a.q - b.q);
    for (const b of blocks) for (const side of [-1, 1]) building(c, side, b.q, b.index + (side > 0 ? 1 : 0), H);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const q = (i / 4 + t * .10) % 1, p = projection(0, q), height = 18 + 52 * q;
        p.x = 320 + side * (38 + 211 * q * q + 13 * p.s);
        H.line(c, [[p.x, p.y], [p.x, p.y - height], [p.x - side * 9 * p.s, p.y - height - 3 * p.s]], '#274345', 2 + q * 2);
        H.roundRect(c, p.x - side * 9 * p.s - 4, p.y - height - 4 * p.s, 8 * p.s, 3 * p.s, 1, '#ffe3a7');
      }
    }
  }
  function runner(c, t, x, H, cityMode) {
    const phase = t * 10, stride = Math.sin(phase), feet = 430;
    const top = feet - 86 - Math.abs(stride) * 1.3;
    const pants = cityMode ? '#315568' : '#176273', boot = cityMode ? '#e8e7d1' : '#183e57';
    ellipse(c, x, feet + 5, 22, 6, '#17333355');
    for (const side of [-1, 1]) {
      const swing = side * stride, hip = [x + side * 8, feet - 35], knee = [x + side * (8 + swing * 2), feet - 19 + swing * 3], ankle = [x + side * (9 + swing * 2.5), feet - Math.max(0, swing) * 8];
      H.line(c, [hip, knee, ankle], pants, 9);
      H.roundRect(c, ankle[0] - 7, ankle[1] - 3, 14, 7, 3, boot);
    }
    const coat = cityMode ? '#f06d37' : '#26bfc5';
    for (const side of [-1, 1]) {
      const shoulder = [x + side * 15, top + 28], elbow = [x + side * 21, top + 39 - side * stride * 6], hand = [x + side * 18, top + 49 - side * stride * 8];
      H.line(c, [shoulder, elbow], coat, 10);
      H.line(c, [elbow, hand], cityMode ? '#dcad7f' : '#5ddcdb', 7);
      H.circle(c, hand[0], hand[1], 4, cityMode ? '#dcad7f' : '#a6e7dc');
    }
    H.roundRect(c, x - 15, top + 21, 30, 37, 8, coat);
    H.roundRect(c, x - 11, top + 29, 22, 27, 5, cityMode ? '#176d76' : '#165573', '#183e51');
    H.roundRect(c, x - 7, top + 37, 14, 10, 2, cityMode ? '#33969c' : '#39e5d6');
    if (!cityMode) H.roundRect(c, x - 3, top + 48, 6, 5, 1, '#ffd683');
    H.roundRect(c, x - 5, top + 16, 10, 8, 3, cityMode ? '#d3a576' : '#239da6');
    H.circle(c, x, top + 10, 15, cityMode ? '#d7ac7d' : '#c3eee9');
    if (cityMode) {
      polygon(c, [[x - 15, top + 7], [x - 13, top - 4], [x + 9, top - 6], [x + 16, top + 3], [x + 14, top + 10], [x - 13, top + 10]], '#493329');
    } else {
      H.roundRect(c, x - 15, top + 3, 30, 7, 3, '#2bcac9');
      H.circle(c, x - 15, top + 10, 4, '#148590'); H.circle(c, x + 15, top + 10, 4, '#148590');
      H.line(c, [[x - 5, top + 15], [x + 5, top + 15]], '#547b85', 2);
    }
  }
  function rock(c, t, H) {
    const q = (t - .55) / 2.9;
    if (q < 0 || q > 1.04) return;
    const p = projection(0, q), r = 7 + 24 * p.s;
    ellipse(c, p.x, p.y + 3, r * 1.25, r * .30, '#304c4850');
    polygon(c, [[p.x - r, p.y], [p.x - r * .82, p.y - r], [p.x - r * .12, p.y - r * 1.30], [p.x + r * .67, p.y - r], [p.x + r, p.y - r * .10], [p.x + r * .30, p.y + 3]], '#957f9c');
    polygon(c, [[p.x - r * .82, p.y - r], [p.x - r * .12, p.y - r * 1.30], [p.x + r * .67, p.y - r], [p.x, p.y - r * .64]], '#b49abc');
  }
  function taxi(c, t, H) {
    const q = .21 + t * .177;
    if (q > 1.08) return;
    const p = projection(-1, q), s = p.s;
    c.save(); c.translate(p.x, p.y); c.scale(s, s);
    ellipse(c, 0, 4, 31, 8, '#142d3866');
    H.roundRect(c, -31, -28, 62, 30, 8, '#f4b935', '#bb8430');
    H.roundRect(c, -24, -59, 48, 37, 9, '#ffd05a', '#bb8430');
    H.roundRect(c, -20, -53, 40, 23, 4, '#294d61');
    H.roundRect(c, -30, -15, 60, 16, 5, '#f6b52d');
    H.roundRect(c, -27, -4, 11, 13, 3, '#243848'); H.roundRect(c, 16, -4, 11, 13, 3, '#243848');
    H.roundRect(c, -25, -10, 12, 5, 1, '#e96d4c'); H.roundRect(c, 13, -10, 12, 5, 1, '#e96d4c');
    H.roundRect(c, -9, -64, 18, 6, 2, '#fff1c3');
    H.roundRect(c, -9, -5, 18, 6, 1, '#315166');
    c.restore();
  }
  function collectible(c, t, H, cityMode) {
    const at = 3.38, q = (t - .95) / 2.55;
    if (t < at && q > 0) {
      const p = projection(1, q), r = 9 + 12 * p.s;
      ellipse(c, p.x, p.y + 2, r * .7, r * .22, '#164b4050');
      if (cityMode) {
        const points = [];
        for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, rr = r * (i % 2 ? .48 : 1); points.push([p.x + Math.cos(a) * rr, p.y - 20 * p.s + Math.sin(a) * rr]); }
        polygon(c, points, '#ffe181', '#f7bd43', 2);
      } else crystal(c, p.x, p.y - 22 * p.s, r * 1.15, true);
    } else if (t >= at && t < at + .65) {
      const k = (t - at) / .65, x = projection(1, .93).x, y = 399;
      c.save(); c.globalAlpha = 1 - k;
      for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; H.circle(c, x + Math.cos(a) * (8 + k * 25), y + Math.sin(a) * (8 + k * 19) - k * 11, 2.5, cityMode ? '#ffe4a0' : '#68f4e3'); }
      c.restore();
    }
  }
  function draw(c, rawTime, H, cityMode) {
    const t = bounded(Number(rawTime) || 0, 0, 4.8);
    c.fillStyle = cityMode ? '#0d2941' : '#103343'; c.fillRect(0, 0, 640, 480);
    frame(c);
    if (cityMode) city(c, t, H); else canyon(c, t, H);
    if (cityMode) taxi(c, t, H); else rock(c, t, H);
    collectible(c, t, H, cityMode);
    runner(c, t, 320 + laneAt(t) * 120, H, cityMode);
    c.restore();
    H.roundRect(c, 24, 105, 592, 349, 18, null, cityMode ? '#397289' : '#397c87');
    H.title(c, cityMode ? 'NEW YORK' : 'CRYSTAL', cityMode ? 'RUSH' : 'RUN 3D', '#41dfdb');
  }
  return {
    crystalrun: (c, t, H) => draw(c, t, H, false),
    newyork: (c, t, H) => draw(c, t, H, true)
  };
});
