(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PuzzleHoverDemos = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const W = 640, H = 480, TAU = Math.PI * 2;
  const clamp = x => Math.max(0, Math.min(1, x));
  const mix = (a, b, u) => a + (b - a) * u;
  const ease = x => { const u = clamp(x); return u * u * (3 - 2 * u); };

  // Normalise drawing colours once; unsupported CSS colours use a quiet fallback.
  const artColors=new Map();
  function artColor(value){
    if(typeof value!=='string')return '#d4e7efff';
    const cached=artColors.get(value);if(cached)return cached;
    const text=value.trim();let hex='#d4e7efff';
    if(/^#[\da-f]{3}$/i.test(text))hex='#'+text[1]+text[1]+text[2]+text[2]+text[3]+text[3]+'ff';
    else if(/^#[\da-f]{6}(?:[\da-f]{2})?$/i.test(text))hex=text.length===7?text+'ff':text;
    else if(/^rgba?\(/i.test(text)&&text.endsWith(')')){
      const parts=text.slice(text.indexOf('(')+1,-1).trim().split(/[\s,/]+/);
      if((parts.length===3||parts.length===4)&&parts.every(part=>/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)%?$/.test(part))){
        hex='#';for(let i=0;i<4;i++){const part=parts[i],percent=part?.endsWith('%'),number=part===undefined?1:parseFloat(part),limit=i===3?1:255;
          const channel=Math.max(0,Math.min(limit,percent?number*limit/100:number));hex+=Math.round(i===3?channel*255:channel).toString(16).padStart(2,'0');}
      }
    }
    if(artColors.size>=1024)artColors.clear();artColors.set(value,hex);return hex;
  }
  const cloudSkinCache=new WeakMap();
  function cloudSkin(c){
    const collection=globalThis.HubCollection,unlocks=globalThis.HubUnlocks;
    let cached=cloudSkinCache.get(c);
    if(!cached){cached={collection:null,unlocks:null,left:0,skin:null};cloudSkinCache.set(c,cached);}
    if(cached.collection!==collection||cached.unlocks!==unlocks||cached.left--<=0){
      cached.collection=collection;cached.unlocks=unlocks;cached.left=29;let id='classic';
      try{id=collection?.selected?.('cloud')||'classic';}catch{}
      cached.skin=null;try{cached.skin=unlocks?.skin?.('cloud',id)||unlocks?.skin?.('cloud','classic')||null;}catch{}
    }
    return cached.skin;
  }

  function polygon(c, points, color) {
    c.fillStyle = color; c.beginPath();
    points.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]));
    c.closePath(); c.fill();
  }
  function ellipse(c, x, y, rx, ry, color) {
    c.fillStyle = color; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
  }
  function star(c, x, y, r, color, rotation = -Math.PI / 2) {
    const points = Array.from({ length: 10 }, (_, i) => {
      const a = rotation + i * Math.PI / 5, radius = i % 2 ? r * .47 : r;
      return [x + Math.cos(a) * radius, y + Math.sin(a) * radius];
    });
    polygon(c, points, color);
  }
  function background(c, a, b) {
    const g = c.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }

  function orbit(c, t, helpers) {
    c.save(); background(c, '#081728', '#172541');
    helpers.title(c, 'ORBIT DASH', '', '#ffc772');
    c.save(); c.beginPath(); c.rect(20, 103, 600, 351); c.clip();
    for (let i = 0; i < 32; i++) {
      const x = 27 + (i * 157) % 588, y = 105 + ((i * 73 + t * (9 + i % 3 * 5)) % 341);
      c.globalAlpha = .23 + (i % 4) * .12; helpers.circle(c, x, y, i % 4 ? 1 : 1.8, '#dae8ff');
    }
    c.globalAlpha = 1;
    c.save(); c.translate(523, 179); c.rotate(-.28);
    helpers.circle(c, 0, 0, 42, '#35385b');
    ellipse(c, -10, -11, 22, 27, '#434669');
    c.strokeStyle = '#9b90bb'; c.lineWidth = 5; c.globalAlpha = .45;
    c.beginPath(); c.ellipse(0, 0, 66, 15, 0, 0, TAU); c.stroke(); c.restore();

    // One visible dodge, followed by one collectible. The ship never fires.
    const shipX = t < .8 ? 320 : t < 1.72 ? mix(320, 432, ease((t - .8) / .92)) :
      t < 3.15 ? 432 : mix(432, 343, ease((t - 3.15) / .95));
    const shipY = 373;
    const rockY = 127 + t * 92;
    c.save(); c.translate(320, rockY); c.rotate(.18 + t * .25);
    const rg = c.createLinearGradient(-26, -26, 26, 26); rg.addColorStop(0, '#be9db1'); rg.addColorStop(1, '#4c4264');
    polygon(c, [[-24, -14], [-5, -29], [18, -23], [29, -3], [18, 22], [-7, 27], [-28, 12]], rg);
    helpers.circle(c, -7, -7, 7, '#66536f'); helpers.circle(c, 11, 10, 5, '#69526d');
    c.strokeStyle = '#d5baca'; c.lineWidth = 1.4; c.beginPath(); c.arc(-7, -7, 7, .1, 2.6); c.stroke();
    c.restore();
    const collect = 2.85, starY = 128 + t * 86;
    if (t < collect) { star(c, 432, starY, 17, '#ffd477'); star(c, 432, starY - 1, 8, '#fff4ca'); }
    if (t >= collect && t < collect + .42) {
      const u = (t - collect) / .42; c.save(); c.globalAlpha = 1 - u;
      c.strokeStyle = '#ffd477'; c.lineWidth = 2; c.beginPath(); c.arc(432, 373, 26 + u * 24, 0, TAU); c.stroke(); c.restore();
    }
    c.save(); c.translate(shipX, shipY);
    polygon(c, [[-10, 23], [0, 38 + Math.sin(t * 22) * 2], [10, 23]], '#ffab68');
    polygon(c, [[-5, 23], [0, 33], [5, 23]], '#ffe4a8');
    polygon(c, [[0, -37], [27, 24], [11, 17], [0, 23], [-11, 17], [-27, 24]], '#639ecd');
    polygon(c, [[0, -37], [0, 23], [-11, 17], [-27, 24]], '#a9e4f2');
    polygon(c, [[0, -18], [8, 5], [0, 10], [-8, 5]], '#112b46');
    helpers.line(c, [[-20, 19], [-12, 5]], '#eefaff', 2); helpers.line(c, [[20, 19], [12, 5]], '#eefaff', 2);
    c.restore(); c.restore();
    helpers.roundRect(c, 27, 421, 65, 31, 12, '#132943', '#355373');
    star(c, 43, 436.5, 8, '#ffd477'); c.fillStyle = '#ffe9bd'; c.font = '700 18px system-ui';
    c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t >= collect ? '1' : '0', 61, 437);
    c.restore();
  }

  const PRISM_COLORS = { 2: '#9ff0d9', 4: '#67ddec', 8: '#78b5f4', 16: '#b9a0f5', 32: '#fba7c5', 64: '#ffdc92' };
  function prismTile(c, x, y, size, value, helpers, scale = 1) {
    c.save(); c.translate(x + size / 2, y + size / 2); c.scale(scale, scale); c.translate(-size / 2, -size / 2);
    helpers.roundRect(c, 0, 4, size, size, 12, '#071323');
    helpers.roundRect(c, 0, 0, size, size, 12, PRISM_COLORS[value], '#eefaff66');
    c.save(); c.beginPath(); c.roundRect(2, 2, size - 4, size - 4, 10); c.clip();
    polygon(c, [[0, 0], [size, 0], [size / 2, size * .46]], '#ffffff35');
    polygon(c, [[size, 0], [size, size], [size / 2, size * .46]], '#06294412');
    polygon(c, [[0, size], [size, size], [size / 2, size * .46]], '#07223919'); c.restore();
    c.fillStyle = '#0b2441'; c.font = `800 ${value < 10 ? 38 : 31}px system-ui`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(String(value), size / 2, size / 2 + 1); c.restore();
  }
  function prism(c, t, helpers) {
    c.save(); background(c, '#13263e', '#111c30'); helpers.title(c, 'PRISM MERGE', '', '#63e6dc');
    const x = 152, y = 106, cell = 70, pitch = 80, inset = 13;
    helpers.roundRect(c, x, y + 5, 336, 336, 22, '#061323');
    helpers.roundRect(c, x, y, 336, 336, 22, '#253a55', '#41637d');
    for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
      helpers.roundRect(c, x + inset + col * pitch, y + inset + row * pitch, cell, cell, 12, '#142b43', '#34516c');
    }
    const rows = [[8, 16, 32, 64], [4, 8, 16, 32], [2, 4, 8, 16]];
    rows.forEach((row, r) => row.forEach((value, col) => prismTile(c, x + inset + col * pitch, y + inset + (r + 1) * pitch, cell, value, helpers)));
    const mergeStart = .75, mergeEnd = 1.58;
    const startX = x + inset, startY = y + inset;
    if (t < mergeEnd) {
      prismTile(c, startX, startY, cell, 2, helpers);
      // The second 2 slides into the first occupied square and becomes one 4.
      const u = ease((t - mergeStart) / (mergeEnd - mergeStart));
      c.save(); c.globalAlpha = 1 - .45 * u;
      prismTile(c, startX + pitch * (1 - u), startY, cell, 2, helpers); c.restore();
    } else {
      const pop = t < mergeEnd + .34 ? Math.sin((t - mergeEnd) / .34 * Math.PI) * .045 : 0;
      prismTile(c, startX, startY, cell, 4, helpers, 1 + pop);
    }
    // A new 2 appears in a free square, as in the actual game, after the merge.
    if (t > 2.17) {
      const u = ease((t - 2.17) / .24); c.save(); c.globalAlpha = u;
      prismTile(c, startX + pitch * 3, startY, cell, 2, helpers, .86 + .14 * u); c.restore();
    }
    c.restore();
  }

  function fox(c, x, y, t, helpers, landing = 0) {
    const skin=cloudSkin(c);
    // The existing 4px offset already aligns these paw curves with the islands.
    c.save();c.translate(x,y+4*1.12+landing*22*1.12*.08);c.scale(1.12*(1+landing*.06),1.12*(1-landing*.08));
    const fur=skin?.color||'#ffc48d',edge=skin?.edge||'#e99470',scarf=skin?.scarf||'#75dfcc',tail=skin?.tail||'#d77664',cream='#fff2dd',ink='#293849';
    c.lineJoin='round';c.lineCap='round';
    const coat=c.createLinearGradient(0,-26,6,17);coat.addColorStop(0,artColor(fur));coat.addColorStop(1,artColor(edge));
    c.save();c.translate(-8,-3);c.rotate(-.18+Math.sin(t*4)*.045);c.scale(.84,.9);
    c.beginPath();c.moveTo(-6,4);c.bezierCurveTo(-19,9,-34,6,-37,-9);c.bezierCurveTo(-42,-2,-42,9,-34,14);c.bezierCurveTo(-25,21,-10,19,-3,11);c.closePath();c.fillStyle=tail;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-37,-9);c.bezierCurveTo(-40,-2,-41,3,-39,7);c.quadraticCurveTo(-35,9,-33,5);c.lineTo(-30,10);c.lineTo(-29,4);c.lineTo(-26,6);c.bezierCurveTo(-32,2,-35,-3,-37,-9);c.closePath();c.fillStyle=cream;c.fill();
    c.beginPath();c.moveTo(-33,11);c.bezierCurveTo(-25,16,-14,13,-8,10);c.bezierCurveTo(-16,17,-27,19,-33,11);c.closePath();c.fillStyle='#ffffff25';c.fill();
    c.restore();
    c.beginPath();c.moveTo(-10,-5);c.bezierCurveTo(-17,0,-16,9,-13,14);c.quadraticCurveTo(-8,18,0,16);c.quadraticCurveTo(9,18,13,13);c.bezierCurveTo(17,5,13,-3,9,-6);c.closePath();c.fillStyle=coat;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(0,-3);c.bezierCurveTo(-9,1,-10,10,-6,14);c.quadraticCurveTo(0,17,6,14);c.bezierCurveTo(10,8,8,1,0,-3);c.closePath();c.fillStyle=cream;c.fill();
    c.beginPath();c.moveTo(-14,-14);c.bezierCurveTo(-17,-19,-17,-26,-16,-31);c.quadraticCurveTo(-9,-28,-5,-20);c.closePath();c.moveTo(5,-20);c.quadraticCurveTo(10,-28,16,-31);c.bezierCurveTo(18,-25,17,-19,14,-14);c.closePath();c.fillStyle=coat;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-13,-20);c.quadraticCurveTo(-14,-24,-14,-27);c.quadraticCurveTo(-10,-25,-8,-21);c.closePath();c.moveTo(8,-21);c.quadraticCurveTo(11,-25,14,-27);c.quadraticCurveTo(15,-23,13,-20);c.closePath();c.fillStyle=tail;c.fill();
    c.beginPath();c.moveTo(0,-23);c.bezierCurveTo(-9,-24,-15,-19,-15,-12);c.quadraticCurveTo(-15,-8,-17,-6);c.bezierCurveTo(-13,2,-6,4,0,3);c.bezierCurveTo(7,4,14,0,17,-6);c.quadraticCurveTo(14,-8,15,-12);c.bezierCurveTo(15,-19,9,-24,0,-23);c.closePath();c.fillStyle=coat;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-12,-16);c.bezierCurveTo(-9,-22,-3,-23,2,-21);c.quadraticCurveTo(-5,-21,-9,-16);c.closePath();c.fillStyle='#ffffff24';c.fill();
    c.beginPath();c.moveTo(-15,-8);c.quadraticCurveTo(-11,-9,-7,-5);c.quadraticCurveTo(-3,-2,0,-4);c.quadraticCurveTo(4,-2,7,-5);c.quadraticCurveTo(12,-9,15,-8);c.bezierCurveTo(13,-1,6,3,0,2);c.bezierCurveTo(-6,3,-13,-1,-15,-8);c.closePath();c.fillStyle=cream;c.fill();
    c.beginPath();c.moveTo(-13,-7);c.quadraticCurveTo(-10,-8,-8,-6);c.quadraticCurveTo(-9,-3,-12,-4);c.closePath();c.moveTo(8,-6);c.quadraticCurveTo(11,-8,13,-7);c.quadraticCurveTo(13,-4,10,-4);c.closePath();c.fillStyle='#df9a923a';c.fill();
    c.fillStyle=ink;c.beginPath();c.ellipse(-6.7,-11.5,2.65,3.45,-.06,0,Math.PI*2);c.ellipse(6.7,-11.5,2.65,3.45,.06,0,Math.PI*2);c.fill();
    c.fillStyle='#fffdf6';c.beginPath();c.arc(-7.4,-12.7,1.05,0,Math.PI*2);c.arc(6,-12.7,1.05,0,Math.PI*2);c.fill();
    c.fillStyle='#aec5d0';c.beginPath();c.arc(-5.9,-10.1,.45,0,Math.PI*2);c.arc(7.5,-10.1,.45,0,Math.PI*2);c.fill();
    c.beginPath();c.moveTo(-3,-5);c.quadraticCurveTo(0,-7,3,-5);c.quadraticCurveTo(3,-3,0,-2);c.quadraticCurveTo(-3,-3,-3,-5);c.closePath();c.fillStyle=ink;c.fill();
    c.beginPath();c.moveTo(0,-2);c.lineTo(0,0);c.quadraticCurveTo(-3,2,-5,0);c.moveTo(0,0);c.quadraticCurveTo(3,2,5,0);c.strokeStyle=ink;c.lineWidth=.75;c.stroke();
    c.beginPath();c.moveTo(-12,4);c.quadraticCurveTo(-15,9,-15,14);c.quadraticCurveTo(-11,16,-8,13);c.lineTo(-7,5);c.closePath();c.fillStyle=scarf;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-12,6);c.lineTo(-11,12);c.lineTo(-13,13);c.quadraticCurveTo(-13,9,-12,6);c.closePath();c.fillStyle='#ffffff24';c.fill();
    c.beginPath();c.moveTo(-13,2);c.quadraticCurveTo(0,6,13,2);c.lineTo(14,6);c.quadraticCurveTo(0,11,-14,6);c.closePath();c.fillStyle=scarf;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-11,3);c.quadraticCurveTo(0,6,11,3);c.lineTo(11,4);c.quadraticCurveTo(0,8,-11,4);c.closePath();c.fillStyle='#ffffff38';c.fill();
    c.beginPath();c.moveTo(-12,13);c.quadraticCurveTo(-7,11,-3,14);c.lineTo(-3,17);c.quadraticCurveTo(-8,19,-13,17);c.closePath();c.moveTo(3,14);c.quadraticCurveTo(8,11,12,13);c.lineTo(13,17);c.quadraticCurveTo(8,19,3,17);c.closePath();c.fillStyle=edge;c.fill();c.strokeStyle=edge;c.lineWidth=1.15;c.stroke();c.strokeStyle='#29384922';c.lineWidth=.65;c.stroke();
    c.beginPath();c.moveTo(-11,15);c.quadraticCurveTo(-8,13,-5,15);c.lineTo(-5,16);c.lineTo(-11,16);c.closePath();c.moveTo(5,15);c.quadraticCurveTo(8,13,11,15);c.lineTo(11,16);c.lineTo(5,16);c.closePath();c.fillStyle=cream;c.fill();
    c.restore();
  }
  function island(c, x, y, w, helpers) {
    polygon(c, [[x + 6, y + 11], [x + w - 6, y + 11], [x + w * .78, y + 28], [x + w * .47, y + 43], [x + w * .21, y + 30]], '#52717e');
    polygon(c, [[x + w * .2, y + 14], [x + w * .57, y + 14], [x + w * .47, y + 40]], '#6e8f97');
    helpers.roundRect(c, x, y, w, 15, 8, '#a5ddc1'); helpers.roundRect(c, x + 8, y + 3, w - 16, 4, 2, '#edfff0');
    helpers.line(c, [[x + 23, y + 1], [x + 20, y - 5], [x + 23, y + 1], [x + 27, y - 5]], '#78af9d', 1.8);
  }
  function jump(from, to, start, duration, height, time) {
    const u = clamp((time - start) / duration);
    return { x: mix(from.x, to.x, u), y: mix(from.y, to.y, u) - height * 4 * u * (1 - u) };
  }
  function cloud(c, t, helpers) {
    c.save(); background(c, '#34405b', '#615f84'); helpers.title(c, 'CLOUD HOP', '', '#a5ddc1');
    helpers.circle(c, 540, 152, 32, '#f7e6bd'); helpers.circle(c, 550, 143, 7, '#e9d8bb');
    for (let i = 0; i < 15; i++) star(c, 40 + (i * 173) % 560, 107 + (i * 47) % 310, 1.4 + i % 2 * .4, '#ece4c388');
    c.save(); c.globalAlpha = .09;
    for (const [x, y] of [[105, 165], [428, 390], [568, 293]]) {
      ellipse(c, x, y, 55, 12, '#fff1ff'); ellipse(c, x - 18, y - 8, 24, 15, '#fff1ff'); ellipse(c, x + 16, y - 10, 29, 18, '#fff1ff');
    } c.restore();
    island(c, 61, 407, 145, helpers); island(c, 260, 323, 145, helpers); island(c, 448, 218, 137, helpers);
    const a = { x: 135, y: 382.36 }, b = { x: 332, y: 298.36 }, d = { x: 517, y: 193.36 };
    let p = a;
    if (t >= .58 && t < 2.13) p = jump(a, b, .58, 1.55, 103, t);
    else if (t >= 2.13 && t < 2.4) p = b;
    else if (t >= 2.4 && t < 3.95) p = jump(b, d, 2.4, 1.55, 82, t);
    else if (t >= 3.95) p = d;
    const collect = 3.14;
    if (t < collect) { star(c, 422, 174, 13, '#ffe4a0'); star(c, 422, 173, 6, '#fff6d7'); }
    const landing = Math.max(0, 1 - Math.abs(t - 2.18) / .1, 1 - Math.abs(t - 4) / .1);
    fox(c, p.x, p.y, t, helpers, landing);
    c.restore();
  }

  // Sample the same smooth road for drawing, enemy movement and projectile aim.
  const TOWER_CURVES = [
    [[-40, 419], [75, 440], [265, 451], [318, 387]],
    [[318, 387], [389, 303], [167, 303], [227, 231]],
    [[227, 231], [285, 163], [470, 280], [567, 218]]
  ];
  const ROUTE = [];
  for (const curve of TOWER_CURVES) for (let i = 0; i <= 36; i++) {
    if (ROUTE.length && i === 0) continue;
    const u = i / 36, v = 1 - u;
    ROUTE.push([0, 1].map(axis => v * v * v * curve[0][axis] + 3 * v * v * u * curve[1][axis] + 3 * v * u * u * curve[2][axis] + u * u * u * curve[3][axis]));
  }
  const SEGMENTS = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1]));
  function routePoint(distance) {
    let d = Math.max(0, distance);
    for (let i = 0; i < SEGMENTS.length; i++) {
      if (d <= SEGMENTS[i]) { const u = d / SEGMENTS[i]; return { x: mix(ROUTE[i][0], ROUTE[i + 1][0], u), y: mix(ROUTE[i][1], ROUTE[i + 1][1], u) }; }
      d -= SEGMENTS[i];
    }
    return { x: ROUTE[ROUTE.length - 1][0], y: ROUTE[ROUTE.length - 1][1] };
  }
  function enemyPosition(i, time) { return routePoint(169 - i * 105 + 77 * time); }
  const SHOTS = [
    { id: 0, kind: 'cannon', fire: .72, hit: 1.18, damage: .58 },
    { id: 0, kind: 'archer', fire: 1.71, hit: 2.10, damage: .42 },
    { id: 1, kind: 'cannon', fire: 2.64, hit: 3.10, damage: .58 },
    { id: 1, kind: 'archer', fire: 3.69, hit: 4.08, damage: .42 }
  ];
  const TURRETS = { cannon: { x: 140, y: 265 }, archer: { x: 435, y: 315 } };
  function monster(c, p, i, t, health, helpers) {
    const colors = [['#d86d63', '#a34745'], ['#9b83c8', '#6c5396'], ['#deae62', '#aa7943']];
    const [skin, dark] = colors[i], step = Math.sin(t * 11 + i * 2.2);
    c.save(); c.translate(p.x, p.y);
    ellipse(c, 0, 2, 24, 7, '#3f513d44');
    // Separate boots, torso and swinging arms make a walking enemy readable.
    helpers.roundRect(c, -13, -8 - step * 2, 10, 12, 4, '#443e3b');
    helpers.roundRect(c, 3, -8 + step * 2, 10, 12, 4, '#443e3b');
    helpers.roundRect(c, -14, -29, 28, 25, 8, dark);
    helpers.roundRect(c, -11, -27, 22, 20, 6, skin);
    helpers.roundRect(c, -22, -29 + step * 2, 9, 17, 4, skin);
    helpers.roundRect(c, 13, -29 - step * 2, 9, 17, 4, skin);
    helpers.roundRect(c, -14, -11, 28, 5, 2, '#685344');
    helpers.roundRect(c, -3, -12, 6, 7, 1.5, '#e8c486');
    ellipse(c, 0, -35, 19, 17, dark); ellipse(c, -1, -37, 18, 16, skin);
    polygon(c, [[-15, -46], [-17, -61], [-7, -50]], '#f5ddaa');
    polygon(c, [[15, -46], [17, -61], [7, -50]], '#f5ddaa');
    ellipse(c, -7, -39, 5, 4.2, '#fff3d9'); ellipse(c, 7, -39, 5, 4.2, '#fff3d9');
    ellipse(c, -5.8, -38.5, 2, 3, '#32333a'); ellipse(c, 8.2, -38.5, 2, 3, '#32333a');
    helpers.line(c, [[-13, -46], [-3, -43]], dark, 3);
    helpers.line(c, [[3, -43], [13, -46]], dark, 3);
    helpers.roundRect(c, -8, -30, 16, 5, 2, '#593b40');
    polygon(c, [[-6, -30], [-2, -30], [-4, -25]], '#fff0d1');
    polygon(c, [[2, -30], [6, -30], [4, -25]], '#fff0d1');
    helpers.roundRect(c, -21, -73, 42, 7, 3.5, '#35453b');
    helpers.roundRect(c, -19, -71, 38 * health, 3, 1.5, health > .5 ? '#a4e48b' : '#ffd179');
    c.restore();
  }
  function towerBase(c, x, y, radius, helpers) {
    ellipse(c, x + 5, y + 6, radius + 7, 13, '#25463255');
    ellipse(c, x, y, radius, 13, '#30494d');
    helpers.roundRect(c, x - radius, y - 13, radius * 2, 13, 2, '#405c5e');
    ellipse(c, x, y - 13, radius, 12, '#647b71');
    ellipse(c, x, y - 16, radius - 6, 9, '#93a18a');
    for (let i = -1; i <= 1; i++) helpers.roundRect(c, x + i * 19 - 4, y - 5, 8, 6, 2, '#d9b772');
  }
  function castle(c, helpers) {
    ellipse(c, 564, 225, 70, 15, '#28523b44');
    helpers.roundRect(c, 522, 152, 83, 68, 2, '#d6bc87');
    helpers.roundRect(c, 527, 155, 78, 10, 1, '#e7d1a0');
    helpers.roundRect(c, 548, 186, 29, 36, 14, '#66594a');
    helpers.roundRect(c, 552, 189, 24, 34, 12, '#2d3e37');
    helpers.line(c, [[554, 195], [554, 221]], '#8a7859', 2);
    for (const x of [516, 604]) {
      helpers.roundRect(c, x - 17, 145, 34, 75, 3, '#c6a978');
      helpers.roundRect(c, x - 15, 147, 22, 71, 2, '#e8cf99');
      helpers.roundRect(c, x - 20, 143, 40, 10, 2, '#ead2a1');
      polygon(c, [[x - 23, 143], [x, 112], [x + 23, 143]], '#b95756');
      polygon(c, [[x, 112], [x + 23, 143], [x, 143]], '#914448');
      helpers.roundRect(c, x - 4, 165, 8, 17, 4, '#655b4b');
      helpers.line(c, [[x, 113], [x, 100]], '#d9c499', 2);
      polygon(c, [[x + 1, 100], [x + 15, 105], [x + 1, 110]], '#f3c877');
    }
    for (const x of [539, 564, 588]) helpers.roundRect(c, x - 7, 144, 14, 13, 1.5, '#e7ce9d');
    helpers.line(c, [[534, 177], [546, 177]], '#b39a6e', 1.5);
    helpers.line(c, [[585, 200], [597, 200]], '#b39a6e', 1.5);
  }
  function towerTree(c, x, y, scale, helpers) {
    c.save(); c.translate(x, y); c.scale(scale, scale);
    ellipse(c, 7, 4, 24, 6, '#315c3c33');
    helpers.roundRect(c, -3, -19, 6, 22, 1, '#725b40');
    polygon(c, [[0, -65], [21, -29], [13, -29], [28, -9], [-28, -9], [-13, -29], [-21, -29]], '#315f42');
    polygon(c, [[0, -65], [0, -9], [-28, -9], [-13, -29], [-21, -29]], '#54864e');
    c.restore();
  }
  function tower(c, t, helpers) {
    c.save(); background(c, '#6d965f', '#88ad67');
    c.fillStyle = '#315d49'; c.fillRect(0, 0, 640, 94);
    helpers.title(c, 'TOWER BASTION', '', '#e7c782');
    c.save(); c.beginPath(); c.rect(0, 96, 640, 371); c.clip();
    ellipse(c, 165, 147, 220, 55, '#87a86c');
    ellipse(c, 416, 129, 209, 36, '#98b776');
    helpers.line(c, ROUTE, '#4d784b', 69);
    helpers.line(c, ROUTE, '#bd9865', 61);
    helpers.line(c, ROUTE, '#e2bf83', 51);
    helpers.line(c, ROUTE, '#edcd9244', 28);
    // Keep the scenery away from the road, so the route stays obvious.
    towerTree(c, 37, 237, .94, helpers); towerTree(c, 76, 167, .71, helpers);
    towerTree(c, 600, 392, 1.09, helpers); towerTree(c, 540, 445, .75, helpers);
    for (const [x, y] of [[76, 360], [235, 153], [363, 447], [492, 361], [368, 280]]) {
      ellipse(c, x, y + 3, 15, 4, '#55794d55');
      ellipse(c, x - 4, y - 1, 10, 8, '#668850');
      ellipse(c, x + 5, y - 3, 9, 10, '#799952');
    }
    castle(c, helpers);

    const cannon = TURRETS.cannon;
    towerBase(c, cannon.x, cannon.y + 42, 42, helpers);
    helpers.roundRect(c, cannon.x - 25, cannon.y - 5, 50, 39, 8, '#977144');
    ellipse(c, cannon.x, cannon.y - 5, 27, 10, '#d6ac66');
    helpers.roundRect(c, cannon.x - 29, cannon.y + 20, 58, 12, 3, '#654d38');
    const cannonShot = SHOTS.find(s => s.kind === 'cannon' && t < s.hit) || SHOTS[2];
    const cannonTarget = enemyPosition(cannonShot.id, Math.min(t + .46, cannonShot.hit));
    const cannonAngle = Math.atan2(cannonTarget.y - 27 - cannon.y, cannonTarget.x - cannon.x);
    c.save(); c.translate(cannon.x, cannon.y); c.rotate(cannonAngle);
    const recent = SHOTS.find(s => s.kind === 'cannon' && t >= s.fire && t < s.fire + .16);
    const recoil = recent ? 4 * (1 - (t - recent.fire) / .16) : 0;
    helpers.roundRect(c, 0 - recoil, -12, 50, 24, 7, '#bf8b45', '#875e36');
    helpers.roundRect(c, 5 - recoil, -9, 41, 7, 3, '#f4cb7d');
    helpers.roundRect(c, 41 - recoil, -14, 12, 28, 4, '#e1ae5a', '#875e36');
    helpers.roundRect(c, 47 - recoil, -8, 7, 16, 2, '#443e35');
    if (recent && t < recent.fire + .09) polygon(c, [[57, -5], [71, 0], [57, 5], [60, 0]], '#fff0b0');
    c.restore(); helpers.circle(c, cannon.x, cannon.y, 15, '#bd8b46');
    helpers.circle(c, cannon.x - 2, cannon.y - 2, 10, '#edc273');

    const archer = TURRETS.archer;
    towerBase(c, archer.x, archer.y + 41, 35, helpers);
    helpers.roundRect(c, archer.x - 21, archer.y - 5, 42, 37, 5, '#8d9a82');
    helpers.roundRect(c, archer.x - 18, archer.y - 5, 28, 32, 3, '#bbc0a3');
    helpers.roundRect(c, archer.x - 26, archer.y + 17, 52, 12, 3, '#566e62');
    // A hooded archer, bow and arrow are clearly distinct from the cannon.
    helpers.roundRect(c, archer.x - 12, archer.y - 24, 24, 28, 7, '#355c45');
    ellipse(c, archer.x - 1, archer.y - 33, 16, 19, '#3c6d4a');
    ellipse(c, archer.x - 5, archer.y - 31, 9, 12, '#ead2a0');
    polygon(c, [[archer.x - 16, archer.y - 33], [archer.x - 1, archer.y - 52], [archer.x + 14, archer.y - 33]], '#56864f');
    helpers.circle(c, archer.x - 10, archer.y - 33, 1.5, '#34413a');
    helpers.roundRect(c, archer.x - 20, archer.y - 22, 20, 7, 3, '#446f48');
    helpers.circle(c, archer.x - 19, archer.y - 19, 4, '#e8cf9b');
    c.strokeStyle = '#c79f63'; c.lineWidth = 4; c.beginPath();
    c.moveTo(archer.x - 30, archer.y - 45); c.quadraticCurveTo(archer.x - 50, archer.y - 20, archer.x - 30, archer.y + 7); c.stroke();
    helpers.line(c, [[archer.x - 30, archer.y - 45], [archer.x - 25, archer.y - 19], [archer.x - 30, archer.y + 7]], '#f6e4bb', 1.4);

    const living = [0, 1, 2].map(i => ({ i, p: enemyPosition(i, t), health: Math.max(0, 1 - SHOTS.filter(s => s.id === i && s.hit <= t).reduce((sum, s) => sum + s.damage, 0)) }));
    living.sort((a, b) => a.p.y - b.p.y).forEach(enemy => {
      if (enemy.health > .001 && enemy.p.x > -25) monster(c, enemy.p, enemy.i, t, enemy.health, helpers);
    });
    SHOTS.forEach(s => {
      const target = enemyPosition(s.id, s.hit), hit = { x: target.x, y: target.y - 27 };
      const turret = TURRETS[s.kind];
      if (t >= s.fire && t < s.hit) {
        const angle = Math.atan2(hit.y - turret.y, hit.x - turret.x);
        const muzzle = s.kind === 'cannon' ? { x: turret.x + Math.cos(angle) * 54, y: turret.y + Math.sin(angle) * 54 } : { x: turret.x - 36, y: turret.y - 19 };
        const u = clamp((t - s.fire) / (s.hit - s.fire));
        const px = mix(muzzle.x, hit.x, u), py = mix(muzzle.y, hit.y, u);
        if (s.kind === 'cannon') {
          helpers.circle(c, px + 1, py + 2, 6, '#303e3d');
          helpers.circle(c, px - 1, py - 1, 4.7, '#566564');
          helpers.circle(c, px - 2.5, py - 2.5, 1.3, '#c2cbba');
        } else {
          const a = Math.atan2(hit.y - muzzle.y, hit.x - muzzle.x);
          c.save(); c.translate(px, py); c.rotate(a);
          helpers.line(c, [[-16, 0], [9, 0]], '#e8d4a6', 2);
          polygon(c, [[14, 0], [6, -3.5], [6, 3.5]], '#e6eadf');
          helpers.line(c, [[-12, 0], [-18, -4]], '#f2ddb0', 2);
          helpers.line(c, [[-12, 0], [-18, 4]], '#f2ddb0', 2); c.restore();
        }
      }
      if (t >= s.hit && t < s.hit + .23) {
        const u = (t - s.hit) / .23; c.save(); c.globalAlpha = 1 - u;
        for (const a of [0, 2.1, 4.2]) helpers.line(c, [[hit.x + Math.cos(a) * 9, hit.y + Math.sin(a) * 9], [hit.x + Math.cos(a) * (16 + u * 9), hit.y + Math.sin(a) * (16 + u * 9)]], '#fff2c8', 2.5);
        c.restore();
      }
    });
    c.restore();
    // Quiet progress indicator: the castle is still defended after two takedowns.
    const defeated = SHOTS.filter(s => s.kind === 'archer' && t >= s.hit).length;
    helpers.roundRect(c, 23, 108, 69, 28, 9, '#315948', '#a4bb79');
    c.fillStyle = '#f3e6bd'; c.font = '700 15px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(defeated + ' / 3', 58, 123); c.restore();
  }

  return { orbit, prism, cloud, tower };
});
