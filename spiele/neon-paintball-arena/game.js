(() => {
  "use strict";

  const STORAGE_KEY = "calypso_neon_paintball_v1";
  const WORLD_W = 1440;
  const WORLD_H = 860;
  const TURF_GRID_W = 72;
  const TURF_GRID_H = 43;

  const TEAM_COLORS = {
    cyan: { main: "#00f5ff", dark: "#006d80", glow: "rgba(0,245,255,0.55)", splat: ["#00f5ff", "#00d4ff", "#4df9ff"] },
    magenta: { main: "#ff2bd6", dark: "#7d0c68", glow: "rgba(255,43,214,0.55)", splat: ["#ff2bd6", "#ff5ee0", "#ff0099"] }
  };

  const UPGRADE_DEFS = [
    { id: "fireRate", name: "Turbo Bolt", desc: "Increases paint marker fire rate (BPS).", max: 5, baseCost: 120 },
    { id: "tankCap", name: "Hyper Hopper", desc: "Larger paint hopper and faster reload speed.", max: 5, baseCost: 110 },
    { id: "splatter", name: "Mega Splatter", desc: "Bigger glowing paint bursts and splash area.", max: 5, baseCost: 130 },
    { id: "dash", name: "Slide Thrusters", desc: "Faster dash slide recharge and burst speed.", max: 5, baseCost: 125 }
  ];

  const ARENAS = [
    {
      id: "hyperdome", name: "Hyperdome",
      bunkers: [
        { x: 670, y: 375, w: 100, h: 110, shape: "diamond" },
        { x: 350, y: 200, w: 120, h: 54, shape: "rect" },
        { x: 970, y: 200, w: 120, h: 54, shape: "rect" },
        { x: 350, y: 606, w: 120, h: 54, shape: "rect" },
        { x: 970, y: 606, w: 120, h: 54, shape: "rect" },
        { x: 520, y: 390, w: 56, h: 80, shape: "rect" },
        { x: 864, y: 390, w: 56, h: 80, shape: "rect" },
        { x: 200, y: 380, w: 48, h: 100, shape: "rect" },
        { x: 1192, y: 380, w: 48, h: 100, shape: "rect" }
      ]
    },
    {
      id: "snake_alley", name: "Snake Alley",
      bunkers: [
        { x: 410, y: 120, w: 220, h: 42, shape: "rect" },
        { x: 810, y: 120, w: 220, h: 42, shape: "rect" },
        { x: 410, y: 698, w: 220, h: 42, shape: "rect" },
        { x: 810, y: 698, w: 220, h: 42, shape: "rect" },
        { x: 650, y: 350, w: 140, h: 160, shape: "diamond" },
        { x: 260, y: 310, w: 66, h: 240, shape: "rect" },
        { x: 1114, y: 310, w: 66, h: 240, shape: "rect" }
      ]
    },
    {
      id: "prism_fortress", name: "Prism Fortress",
      bunkers: [
        { x: 660, y: 170, w: 120, h: 90, shape: "diamond" },
        { x: 660, y: 600, w: 120, h: 90, shape: "diamond" },
        { x: 430, y: 375, w: 110, h: 110, shape: "diamond" },
        { x: 900, y: 375, w: 110, h: 110, shape: "diamond" },
        { x: 210, y: 200, w: 80, h: 120, shape: "rect" },
        { x: 210, y: 540, w: 80, h: 120, shape: "rect" },
        { x: 1150, y: 200, w: 80, h: 120, shape: "rect" },
        { x: 1150, y: 540, w: 80, h: 120, shape: "rect" }
      ]
    },
    {
      id: "twin_towers", name: "Twin Towers",
      bunkers: [
        { x: 460, y: 260, w: 110, h: 340, shape: "rect" },
        { x: 870, y: 260, w: 110, h: 340, shape: "rect" },
        { x: 685, y: 120, w: 70, h: 90, shape: "rect" },
        { x: 685, y: 650, w: 70, h: 90, shape: "rect" },
        { x: 230, y: 370, w: 85, h: 120, shape: "diamond" },
        { x: 1125, y: 370, w: 85, h: 120, shape: "diamond" }
      ]
    },
    {
      id: "neon_labyrinth", name: "Neon Labyrinth",
      bunkers: [
        { x: 300, y: 160, w: 170, h: 48, shape: "rect" },
        { x: 970, y: 160, w: 170, h: 48, shape: "rect" },
        { x: 300, y: 652, w: 170, h: 48, shape: "rect" },
        { x: 970, y: 652, w: 170, h: 48, shape: "rect" },
        { x: 540, y: 250, w: 54, h: 160, shape: "rect" },
        { x: 846, y: 250, w: 54, h: 160, shape: "rect" },
        { x: 540, y: 450, w: 54, h: 160, shape: "rect" },
        { x: 846, y: 450, w: 54, h: 160, shape: "rect" },
        { x: 680, y: 390, w: 80, h: 80, shape: "diamond" }
      ]
    }
  ];

  const MODE_META = {
    elimination: { label: "TEAM ELIMINATION", duration: 120, winScore: 25 },
    ctf: { label: "CAPTURE THE FLAG", duration: 150, winScore: 3 },
    turf: { label: "TURF PAINT", duration: 90, winScore: 100 }
  };

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          credits: Number(parsed.credits) || 150,
          wins: Number(parsed.wins) || 0,
          bestElims: Number(parsed.bestElims) || 0,
          muted: Boolean(parsed.muted),
          mode: parsed.mode || "elimination",
          arenaIndex: Number.isInteger(parsed.arenaIndex) ? parsed.arenaIndex : 0,
          upgrades: Object.assign({ fireRate: 1, tankCap: 1, splatter: 1, dash: 1 }, parsed.upgrades || {})
        };
      }
    } catch (_) {}
    return {
      credits: 150, wins: 0, bestElims: 0, muted: false,
      mode: "elimination", arenaIndex: 0,
      upgrades: { fireRate: 1, tankCap: 1, splatter: 1, dash: 1 }
    };
  }

  let profile = loadProfile();
  function saveProfile() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch (_) {}
  }

  const audioFiles = {
    bgm: "./assets/audio/bgm.ogg",
    shoot: "./assets/audio/shoot.ogg",
    splat: "./assets/audio/splat.ogg",
    hit: "./assets/audio/hit.ogg",
    elim: "./assets/audio/elim.ogg",
    dash: "./assets/audio/dash.ogg",
    reload: "./assets/audio/reload.ogg",
    flag: "./assets/audio/flag.ogg",
    win: "./assets/audio/win.ogg",
    gameover: "./assets/audio/gameover.ogg",
    confirm: "./assets/audio/confirm.ogg"
  };

  const bgmAudio = new Audio(audioFiles.bgm);
  bgmAudio.loop = true;
  bgmAudio.volume = 0.28;

  const sfxPool = {};
  for (const [k, src] of Object.entries(audioFiles)) {
    if (k === "bgm") continue;
    sfxPool[k] = [new Audio(src), new Audio(src), new Audio(src)];
    sfxPool[k].forEach(a => { a.volume = k === "shoot" ? 0.24 : 0.42; });
  }
  const sfxIdx = {};

  function playSfx(name) {
    if (profile.muted || !sfxPool[name]) return;
    const list = sfxPool[name];
    const i = (sfxIdx[name] || 0) % list.length;
    sfxIdx[name] = i + 1;
    const a = list[i];
    try {
      a.currentTime = 0;
      const p = a.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  }

  function startBgm() {
    if (profile.muted) return;
    try {
      const p = bgmAudio.play();
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  }

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const paintCanvas = document.createElement("canvas");
  paintCanvas.width = WORLD_W;
  paintCanvas.height = WORLD_H;
  const paintCtx = paintCanvas.getContext("2d");

  const hud = document.getElementById("hud");
  const touchControls = document.getElementById("touchControls");
  const menuOverlay = document.getElementById("menuOverlay");
  const upgradesOverlay = document.getElementById("upgradesOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const endOverlay = document.getElementById("endOverlay");

  const scoreCyanEl = document.getElementById("scoreCyan");
  const scoreMagentaEl = document.getElementById("scoreMagenta");
  const modeBadgeEl = document.getElementById("modeBadge");
  const timerDisplayEl = document.getElementById("timerDisplay");
  const turfBarWrap = document.getElementById("turfBarWrap");
  const turfCyanFill = document.getElementById("turfCyanFill");
  const turfMagFill = document.getElementById("turfMagFill");
  const hpFill = document.getElementById("hpFill");
  const ammoFill = document.getElementById("ammoFill");
  const ammoText = document.getElementById("ammoText");
  const dashFill = document.getElementById("dashFill");
  const elimsVal = document.getElementById("elimsVal");
  const creditsHudVal = document.getElementById("creditsHudVal");
  const killFeed = document.getElementById("killFeed");

  const menuCredits = document.getElementById("menuCredits");
  const menuWins = document.getElementById("menuWins");
  const menuBestElims = document.getElementById("menuBestElims");
  const upgradeCredits = document.getElementById("upgradeCredits");
  const upgradeList = document.getElementById("upgradeList");
  const arenaButtons = document.getElementById("arenaButtons");
  const modeButtons = document.getElementById("modeButtons");
  const btnMute = document.getElementById("btnMute");
  const btnPause = document.getElementById("btnPause");

  let state = "menu";
  let viewScale = 1, viewOffX = 0, viewOffY = 0, lastTs = 0;
  let currentMode = profile.mode;
  let currentArenaIdx = profile.arenaIndex % ARENAS.length;
  let arena = ARENAS[currentArenaIdx];

  let matchTimer = 120;
  let scores = { cyan: 0, magenta: 0 };
  let playerElims = 0, playerDeaths = 0, matchCreditsEarned = 0;
  let turfGrid = new Uint8Array(TURF_GRID_W * TURF_GRID_H);
  let turfCyanPct = 50, turfMagPct = 50;
  let units = [], projectiles = [], particles = [], floatingTexts = [];
  let flags = null, shakeTimer = 0;

  const keys = {};
  const mouse = { x: WORLD_W / 2, y: WORLD_H / 2, down: false };
  const touchState = { leftId: null, leftX: 0, leftY: 0, rightId: null, rightX: 0, rightY: 0, rightActive: false };

  function syncMuteUI() {
    btnMute.textContent = profile.muted ? "SFX OFF" : "SFX ON";
    if (profile.muted) bgmAudio.pause();
    else if (state === "playing") startBgm();
  }

  function isTouchDevice() {
    return ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sx = window.innerWidth / WORLD_W;
    const sy = window.innerHeight / WORLD_H;
    viewScale = Math.min(sx, sy);
    viewOffX = (window.innerWidth - WORLD_W * viewScale) * 0.5;
    viewOffY = (window.innerHeight - WORLD_H * viewScale) * 0.5;
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function screenToWorld(cx, cy) {
    return { x: (cx - viewOffX) / viewScale, y: (cy - viewOffY) / viewScale };
  }
  function pointerToWorld(e) {
    const rect = canvas.getBoundingClientRect();
    const cx = (e.clientX - rect.left) * (window.innerWidth / Math.max(1, rect.width));
    const cy = (e.clientY - rect.top) * (window.innerHeight / Math.max(1, rect.height));
    return screenToWorld(cx, cy);
  }

  function renderArenaButtons() {
    arenaButtons.innerHTML = "";
    ARENAS.forEach((a, idx) => {
      const btn = document.createElement("button");
      btn.className = "pill-btn" + (idx === currentArenaIdx ? " active" : "");
      btn.textContent = a.name;
      btn.addEventListener("click", () => {
        currentArenaIdx = idx;
        profile.arenaIndex = idx;
        saveProfile();
        playSfx("confirm");
        renderArenaButtons();
      });
      arenaButtons.appendChild(btn);
    });
  }

  function syncModeButtons() {
    modeButtons.querySelectorAll(".pill-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.mode === currentMode);
    });
  }

  modeButtons.querySelectorAll(".pill-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      currentMode = btn.dataset.mode;
      profile.mode = currentMode;
      saveProfile();
      playSfx("confirm");
      syncModeButtons();
    });
  });

  function updateMenuProfile() {
    menuCredits.textContent = String(profile.credits);
    menuWins.textContent = String(profile.wins);
    menuBestElims.textContent = String(profile.bestElims);
    upgradeCredits.textContent = String(profile.credits);
  }

  function renderUpgrades() {
    updateMenuProfile();
    upgradeList.innerHTML = "";
    for (const def of UPGRADE_DEFS) {
      const lvl = profile.upgrades[def.id] || 1;
      const cost = def.baseCost * lvl;
      const maxed = lvl >= def.max;
      const card = document.createElement("div");
      card.className = "upgrade-card";
      card.innerHTML = "<h3>" + def.name + "</h3><p>" + def.desc + "</p><div class=\"upgrade-lvl\">LEVEL " + lvl + " / " + def.max + "</div>";
      const btn = document.createElement("button");
      btn.className = "buy-btn";
      btn.textContent = maxed ? "MAXED OUT" : "UPGRADE (" + cost + " CR)";
      btn.disabled = maxed || profile.credits < cost;
      btn.addEventListener("click", () => {
        if (lvl < def.max && profile.credits >= cost) {
          profile.credits -= cost;
          profile.upgrades[def.id] = lvl + 1;
          saveProfile();
          playSfx("confirm");
          renderUpgrades();
        }
      });
      card.appendChild(btn);
      upgradeList.appendChild(card);
    }
  }

  function getPlayerStats() {
    const u = profile.upgrades;
    return {
      fireCooldown: Math.max(0.085, 0.19 - (u.fireRate - 1) * 0.024),
      maxAmmo: 24 + (u.tankCap - 1) * 6,
      reloadTime: Math.max(0.65, 1.25 - (u.tankCap - 1) * 0.14),
      splatRadius: 20 + (u.splatter - 1) * 5,
      dashCooldown: Math.max(1.4, 3.0 - (u.dash - 1) * 0.36),
      dashSpeed: 540 + (u.dash - 1) * 45
    };
  }

  function addFeed(msg, team) {
    const el = document.createElement("div");
    el.className = "feed-item";
    el.style.borderLeftColor = team === "cyan" ? "#00f5ff" : "#ff2bd6";
    el.textContent = msg;
    killFeed.prepend(el);
    while (killFeed.children.length > 4) killFeed.lastChild.remove();
    setTimeout(() => { if (el.parentNode) el.remove(); }, 3500);
  }

  function paintSplatter(x, y, team, radius) {
    const palette = TEAM_COLORS[team].splat;
    const col = palette[Math.floor(Math.random() * palette.length)];
    paintCtx.save();
    paintCtx.fillStyle = col;
    paintCtx.globalAlpha = 0.85;
    paintCtx.beginPath();
    paintCtx.arc(x, y, radius * (0.65 + Math.random() * 0.35), 0, Math.PI * 2);
    paintCtx.fill();
    const drops = 5 + Math.floor(Math.random() * 5);
    for (let i = 0; i < drops; i++) {
      const ang = Math.random() * Math.PI * 2;
      const dist = radius * (0.55 + Math.random() * 1.15);
      const r = radius * (0.14 + Math.random() * 0.28);
      paintCtx.beginPath();
      paintCtx.arc(x + Math.cos(ang) * dist, y + Math.sin(ang) * dist, r, 0, Math.PI * 2);
      paintCtx.fill();
    }
    paintCtx.restore();
    const gx0 = Math.max(0, Math.floor((x - radius) / (WORLD_W / TURF_GRID_W)));
    const gx1 = Math.min(TURF_GRID_W - 1, Math.floor((x + radius) / (WORLD_W / TURF_GRID_W)));
    const gy0 = Math.max(0, Math.floor((y - radius) / (WORLD_H / TURF_GRID_H)));
    const gy1 = Math.min(TURF_GRID_H - 1, Math.floor((y + radius) / (WORLD_H / TURF_GRID_H)));
    const val = team === "cyan" ? 1 : 2;
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) turfGrid[gy * TURF_GRID_W + gx] = val;
    }
  }

  function recalcTurf() {
    let c = 0, m = 0;
    for (let i = 0; i < turfGrid.length; i++) {
      if (turfGrid[i] === 1) c++;
      else if (turfGrid[i] === 2) m++;
    }
    const total = turfGrid.length;
    turfCyanPct = Math.round((c / total) * 100);
    turfMagPct = Math.round((m / total) * 100);
    if (currentMode === "turf") {
      scores.cyan = turfCyanPct;
      scores.magenta = turfMagPct;
      const sum = Math.max(1, c + m);
      turfCyanFill.style.width = ((c / sum) * 100) + "%";
      turfMagFill.style.width = ((m / sum) * 100) + "%";
    }
  }

  function createUnit(id, team, isPlayer, slot) {
    const baseX = team === "cyan" ? 95 : WORLD_W - 95;
    const baseY = 175 + slot * 165;
    const pStats = isPlayer ? getPlayerStats() : {
      fireCooldown: 0.24, maxAmmo: 22, reloadTime: 1.35, splatRadius: 19, dashCooldown: 3.6, dashSpeed: 480
    };
    return {
      id, name: isPlayer ? "YOU" : (team === "cyan" ? "CYAN-" + (slot + 1) : "MAG-" + (slot + 1)),
      team, isPlayer, slot, x: baseX, y: baseY, vx: 0, vy: 0,
      angle: team === "cyan" ? 0 : Math.PI, radius: 17,
      hp: 100, maxHp: 100, ammo: pStats.maxAmmo, maxAmmo: pStats.maxAmmo,
      reloadTimer: 0, reloadTime: pStats.reloadTime,
      fireCooldown: pStats.fireCooldown, fireTimer: 0,
      splatRadius: pStats.splatRadius,
      dashCooldown: pStats.dashCooldown, dashCdTimer: 0, dashActiveTimer: 0,
      dashSpeed: pStats.dashSpeed, dashDx: 1, dashDy: 0,
      alive: true, respawnTimer: 0, shieldTimer: 1.5,
      aiStrafeDir: Math.random() < 0.5 ? 1 : -1, aiSwitchTimer: 1 + Math.random() * 2
    };
  }

  function spawnUnit(u) {
    u.x = u.team === "cyan" ? 95 : WORLD_W - 95;
    u.y = 175 + u.slot * 165;
    u.hp = u.maxHp; u.ammo = u.maxAmmo; u.reloadTimer = 0;
    u.alive = true; u.shieldTimer = 1.6; u.dashActiveTimer = 0;
  }

  function resetFlags() {
    flags = {
      cyan: { x: 85, y: WORLD_H / 2, homeX: 85, homeY: WORLD_H / 2, carrier: null },
      magenta: { x: WORLD_W - 85, y: WORLD_H / 2, homeX: WORLD_W - 85, homeY: WORLD_H / 2, carrier: null }
    };
  }

  function startMatch() {
    arena = ARENAS[currentArenaIdx];
    const meta = MODE_META[currentMode];
    matchTimer = meta.duration;
    scores = { cyan: 0, magenta: 0 };
    playerElims = 0; playerDeaths = 0; matchCreditsEarned = 0;
    turfGrid.fill(0);
    paintCtx.clearRect(0, 0, WORLD_W, WORLD_H);
    projectiles = []; particles = []; floatingTexts = [];
    killFeed.innerHTML = "";
    resetFlags();

    units = [createUnit("p1", "cyan", true, 0)];
    for (let i = 1; i < 4; i++) units.push(createUnit("c" + i, "cyan", false, i));
    for (let i = 0; i < 4; i++) units.push(createUnit("m" + i, "magenta", false, i));

    modeBadgeEl.textContent = meta.label + " | " + arena.name.toUpperCase();
    turfBarWrap.classList.toggle("hidden", currentMode !== "turf");
    menuOverlay.classList.add("hidden");
    upgradesOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    endOverlay.classList.add("hidden");
    hud.classList.remove("hidden");
    touchControls.classList.toggle("hidden", !isTouchDevice());

    state = "playing";
    playSfx("confirm");
    startBgm();
    updateHud();
  }

  function endMatch() {
    state = "ended";
    recalcTurf();
    const won = scores.cyan >= scores.magenta;
    const bonus = (won ? 100 : 40) + playerElims * 15;
    matchCreditsEarned += bonus;
    profile.credits += matchCreditsEarned;
    if (won) profile.wins += 1;
    if (playerElims > profile.bestElims) profile.bestElims = playerElims;
    saveProfile();

    const banner = document.getElementById("endBanner");
    banner.textContent = won ? "ARENA VICTORY" : "MATCH COMPLETE";
    banner.className = "end-banner " + (won ? "win" : "lose");
    document.getElementById("endSummary").textContent = MODE_META[currentMode].label + " on " + arena.name + " - Cyan " + scores.cyan + " : " + scores.magenta + " Magenta";
    document.getElementById("endStats").innerHTML =
      "<div>Eliminations: <strong>" + playerElims + "</strong></div>" +
      "<div>Times Tagged: <strong>" + playerDeaths + "</strong></div>" +
      "<div>Credits Earned: <strong class=\"gold\">+" + matchCreditsEarned + "</strong></div>" +
      "<div>Total Credits: <strong class=\"gold\">" + profile.credits + "</strong></div>";
    endOverlay.classList.remove("hidden");
    playSfx(won ? "win" : "gameover");
  }

  function rectCircleResolve(u, b) {
    const cx = Math.max(b.x, Math.min(u.x, b.x + b.w));
    const cy = Math.max(b.y, Math.min(u.y, b.y + b.h));
    const dx = u.x - cx, dy = u.y - cy;
    const distSq = dx * dx + dy * dy;
    if (distSq < u.radius * u.radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = u.radius - dist;
      u.x += (dx / dist) * overlap;
      u.y += (dy / dist) * overlap;
      return true;
    }
    return false;
  }

  function pointInBunker(x, y, b) {
    return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  }

  function fireMarker(u) {
    if (!u.alive || u.fireTimer > 0 || u.reloadTimer > 0) return;
    if (u.ammo <= 0) { startReload(u); return; }
    u.ammo--;
    u.fireTimer = u.fireCooldown;
    const ang = u.angle + (Math.random() - 0.5) * 0.09;
    const speed = 780;
    projectiles.push({
      x: u.x + Math.cos(ang) * (u.radius + 8),
      y: u.y + Math.sin(ang) * (u.radius + 8),
      vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed,
      team: u.team, owner: u, radius: 5.5, splatRadius: u.splatRadius, life: 0.95
    });
    if (u.isPlayer) playSfx("shoot");
    if (u.ammo <= 0) startReload(u);
  }

  function startReload(u) {
    if (!u.alive || u.reloadTimer > 0 || u.ammo >= u.maxAmmo) return;
    u.reloadTimer = u.reloadTime;
    if (u.isPlayer) playSfx("reload");
  }

  function triggerDash(u, dx, dy) {
    if (!u.alive || u.dashCdTimer > 0 || u.dashActiveTimer > 0) return;
    const len = Math.hypot(dx, dy);
    u.dashDx = len > 0.1 ? dx / len : Math.cos(u.angle);
    u.dashDy = len > 0.1 ? dy / len : Math.sin(u.angle);
    u.dashActiveTimer = 0.22;
    u.dashCdTimer = u.dashCooldown;
    if (u.isPlayer) playSfx("dash");
    paintSplatter(u.x, u.y, u.team, u.splatRadius * 0.8);
  }

  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 210;
      particles.push({
        x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        r: 2.5 + Math.random() * 3.5, color, life: 0.25 + Math.random() * 0.28, maxLife: 0.53
      });
    }
  }

  function addFloatText(x, y, text, color) {
    floatingTexts.push({ x, y, text, color, life: 0.9 });
  }

  function updateAI(u, dt) {
    u.aiSwitchTimer -= dt;
    if (u.aiSwitchTimer <= 0) { u.aiStrafeDir *= -1; u.aiSwitchTimer = 0.9 + Math.random() * 1.6; }
    let nearest = null, bestD = Infinity;
    for (const other of units) {
      if (!other.alive || other.team === u.team) continue;
      const d = Math.hypot(other.x - u.x, other.y - u.y);
      if (d < bestD) { bestD = d; nearest = other; }
    }
    let goalX = WORLD_W / 2, goalY = WORLD_H / 2;
    if (currentMode === "ctf" && flags) {
      const enemyTeam = u.team === "cyan" ? "magenta" : "cyan";
      const enemyFlag = flags[enemyTeam], ownFlag = flags[u.team];
      if (enemyFlag.carrier === u) { goalX = ownFlag.homeX; goalY = ownFlag.homeY; }
      else if (!enemyFlag.carrier && u.slot % 2 === 1) { goalX = enemyFlag.x; goalY = enemyFlag.y; }
      else if (nearest) { goalX = nearest.x; goalY = nearest.y; }
    } else if (currentMode === "turf") {
      goalX = 240 + ((u.slot * 290 + Math.floor(matchTimer * 17)) % (WORLD_W - 480));
      goalY = 160 + ((u.slot * 210 + Math.floor(matchTimer * 23)) % (WORLD_H - 320));
      if (nearest && bestD < 340) { goalX = nearest.x; goalY = nearest.y; }
    } else if (nearest) { goalX = nearest.x; goalY = nearest.y; }

    const dx = goalX - u.x, dy = goalY - u.y;
    const dist = Math.hypot(dx, dy) || 1;
    let moveX = dx / dist, moveY = dy / dist;
    if (nearest && bestD < 300) {
      const sx = -(nearest.y - u.y) / (bestD || 1) * u.aiStrafeDir;
      const sy = (nearest.x - u.x) / (bestD || 1) * u.aiStrafeDir;
      moveX = moveX * 0.35 + sx * 0.85;
      moveY = moveY * 0.35 + sy * 0.85;
    }
    const mLen = Math.hypot(moveX, moveY) || 1;
    u.vx = (moveX / mLen) * 205; u.vy = (moveY / mLen) * 205;
    if (nearest && bestD < 540) {
      u.angle = Math.atan2(nearest.y - u.y, nearest.x - u.x);
      if (Math.random() < 0.72) fireMarker(u);
    } else {
      u.angle = Math.atan2(u.vy, u.vx);
      if (currentMode === "turf" && Math.random() < 0.35) fireMarker(u);
    }
  }

  function update(dt) {
    if (state !== "playing") return;
    matchTimer -= dt;
    if (matchTimer <= 0) { matchTimer = 0; endMatch(); return; }
    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);

    for (const u of units) {
      if (!u.alive) {
        u.respawnTimer -= dt;
        if (u.respawnTimer <= 0) spawnUnit(u);
        continue;
      }
      if (u.shieldTimer > 0) u.shieldTimer = Math.max(0, u.shieldTimer - dt);
      if (u.fireTimer > 0) u.fireTimer = Math.max(0, u.fireTimer - dt);
      if (u.dashCdTimer > 0) u.dashCdTimer = Math.max(0, u.dashCdTimer - dt);
      if (u.reloadTimer > 0) {
        u.reloadTimer -= dt;
        if (u.reloadTimer <= 0) { u.reloadTimer = 0; u.ammo = u.maxAmmo; }
      }

      if (u.isPlayer) {
        let mx = 0, my = 0;
        if (keys["KeyW"] || keys["ArrowUp"]) my -= 1;
        if (keys["KeyS"] || keys["ArrowDown"]) my += 1;
        if (keys["KeyA"] || keys["ArrowLeft"]) mx -= 1;
        if (keys["KeyD"] || keys["ArrowRight"]) mx += 1;
        if (Math.hypot(touchState.leftX, touchState.leftY) > 0.12) { mx = touchState.leftX; my = touchState.leftY; }
        const len = Math.hypot(mx, my);
        const carrySlow = (currentMode === "ctf" && flags && flags.magenta.carrier === u) ? 0.85 : 1;
        const speed = 260 * carrySlow;
        if (u.dashActiveTimer > 0) {
          u.dashActiveTimer -= dt;
          u.vx = u.dashDx * u.dashSpeed; u.vy = u.dashDy * u.dashSpeed;
          paintSplatter(u.x, u.y, u.team, 10);
        } else if (len > 0.01) {
          u.vx = (mx / len) * speed; u.vy = (my / len) * speed;
        } else { u.vx *= 0.72; u.vy *= 0.72; }

        if (touchState.rightActive) {
          u.angle = Math.atan2(touchState.rightY, touchState.rightX);
          fireMarker(u);
        } else {
          u.angle = Math.atan2(mouse.y - u.y, mouse.x - u.x);
          if (mouse.down || keys["Space"]) fireMarker(u);
        }
      } else {
        updateAI(u, dt);
      }

      u.x = Math.max(u.radius + 14, Math.min(WORLD_W - u.radius - 14, u.x + u.vx * dt));
      u.y = Math.max(u.radius + 14, Math.min(WORLD_H - u.radius - 14, u.y + u.vy * dt));
      for (const b of arena.bunkers) rectCircleResolve(u, b);
    }

    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      let remove = p.life <= 0 || p.x < 12 || p.x > WORLD_W - 12 || p.y < 12 || p.y > WORLD_H - 12;
      if (!remove) {
        for (const b of arena.bunkers) {
          if (pointInBunker(p.x, p.y, b)) {
            paintSplatter(p.x, p.y, p.team, p.splatRadius * 0.9);
            spawnParticles(p.x, p.y, TEAM_COLORS[p.team].main, 6);
            remove = true; break;
          }
        }
      }
      if (!remove) {
        for (const u of units) {
          if (!u.alive || u.team === p.team) continue;
          if (Math.hypot(u.x - p.x, u.y - p.y) < u.radius + p.radius) {
            remove = true;
            paintSplatter(u.x, u.y, p.team, p.splatRadius * 1.1);
            spawnParticles(u.x, u.y, TEAM_COLORS[p.team].main, 10);
            if (u.shieldTimer <= 0 && u.dashActiveTimer <= 0) {
              u.hp -= 28;
              if (p.owner.isPlayer) playSfx("hit");
              if (u.hp <= 0) {
                u.alive = false; u.respawnTimer = 3.0;
                paintSplatter(u.x, u.y, p.team, p.splatRadius * 1.8);
                spawnParticles(u.x, u.y, TEAM_COLORS[p.team].main, 22);
                if (currentMode === "ctf" && flags) {
                  for (const fk of ["cyan", "magenta"]) {
                    if (flags[fk].carrier === u) { flags[fk].carrier = null; flags[fk].x = u.x; flags[fk].y = u.y; }
                  }
                }
                if (currentMode === "elimination") scores[p.team] += 1;
                if (p.owner.isPlayer) {
                  playerElims += 1; matchCreditsEarned += 10; shakeTimer = 0.14;
                  playSfx("elim"); addFloatText(u.x, u.y - 16, "+ELIM", "#00f5ff");
                }
                if (u.isPlayer) { playerDeaths += 1; shakeTimer = 0.22; }
                addFeed(p.owner.name + " tagged " + u.name, p.team);
              }
            }
            break;
          }
        }
      }
      if (remove) {
        if (p.life <= 0) paintSplatter(p.x, p.y, p.team, p.splatRadius * 0.75);
        projectiles.splice(i, 1);
      }
    }

    if (currentMode === "ctf" && flags) {
      for (const teamKey of ["cyan", "magenta"]) {
        const f = flags[teamKey];
        const enemyKey = teamKey === "cyan" ? "magenta" : "cyan";
        if (f.carrier) {
          if (!f.carrier.alive) { f.carrier = null; }
          else {
            f.x = f.carrier.x; f.y = f.carrier.y;
            const enemyHome = flags[enemyKey];
            if (Math.hypot(f.x - enemyHome.homeX, f.y - enemyHome.homeY) < 42) {
              scores[enemyKey] += 1; f.carrier = null; f.x = f.homeX; f.y = f.homeY;
              playSfx("flag");
              addFeed(enemyKey.toUpperCase() + " CAPTURED THE FLAG!", enemyKey);
              addFloatText(enemyHome.homeX, enemyHome.homeY - 24, "FLAG CAPTURED!", TEAM_COLORS[enemyKey].main);
            }
          }
        } else {
          for (const u of units) {
            if (!u.alive) continue;
            if (Math.hypot(u.x - f.x, u.y - f.y) < 30) {
              if (u.team !== teamKey) { f.carrier = u; playSfx("confirm"); addFeed(u.name + " grabbed " + teamKey.toUpperCase() + " flag", u.team); }
              else if (Math.hypot(f.x - f.homeX, f.y - f.homeY) > 10) { f.x = f.homeX; f.y = f.homeY; addFeed(u.name + " returned flag", u.team); }
            }
          }
        }
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vx *= 0.92; pt.vy *= 0.92; pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i]; ft.y -= 36 * dt; ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }

    recalcTurf();
    updateHud();
    const winTarget = MODE_META[currentMode].winScore;
    if (currentMode !== "turf" && (scores.cyan >= winTarget || scores.magenta >= winTarget)) endMatch();
  }

  function updateHud() {
    const p = units[0];
    scoreCyanEl.textContent = currentMode === "turf" ? scores.cyan + "%" : String(scores.cyan);
    scoreMagentaEl.textContent = currentMode === "turf" ? scores.magenta + "%" : String(scores.magenta);
    const m = Math.floor(matchTimer / 60), s = Math.floor(matchTimer % 60);
    timerDisplayEl.textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    if (p) {
      hpFill.style.width = Math.max(0, (p.hp / p.maxHp) * 100) + "%";
      ammoFill.style.width = (p.reloadTimer > 0 ? (1 - p.reloadTimer / p.reloadTime) * 100 : (p.ammo / p.maxAmmo) * 100) + "%";
      ammoText.textContent = p.reloadTimer > 0 ? "RELOADING" : p.ammo + " / " + p.maxAmmo;
      dashFill.style.width = Math.max(0, (1 - p.dashCdTimer / p.dashCooldown) * 100) + "%";
    }
    elimsVal.textContent = String(playerElims);
    creditsHudVal.textContent = String(profile.credits + matchCreditsEarned);
  }

  function render() {
    const w = window.innerWidth, h = window.innerHeight;
    ctx.fillStyle = "#050712"; ctx.fillRect(0, 0, w, h);
    ctx.save();
    let sx = viewOffX, sy = viewOffY;
    if (shakeTimer > 0) { sx += (Math.random() - 0.5) * 8; sy += (Math.random() - 0.5) * 8; }
    ctx.translate(sx, sy); ctx.scale(viewScale, viewScale);

    ctx.fillStyle = "#0a1024"; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.strokeStyle = "rgba(90, 140, 220, 0.12)"; ctx.lineWidth = 1;
    for (let x = 0; x <= WORLD_W; x += 60) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, WORLD_H); ctx.stroke(); }
    for (let y = 0; y <= WORLD_H; y += 60) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y); ctx.stroke(); }

    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)"; ctx.setLineDash([12, 10]);
    ctx.beginPath(); ctx.moveTo(WORLD_W / 2, 12); ctx.lineTo(WORLD_W / 2, WORLD_H - 12); ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "rgba(0, 245, 255, 0.08)"; ctx.fillRect(14, 14, 130, WORLD_H - 28);
    ctx.fillStyle = "rgba(255, 43, 214, 0.08)"; ctx.fillRect(WORLD_W - 144, 14, 130, WORLD_H - 28);

    ctx.drawImage(paintCanvas, 0, 0);
    ctx.strokeStyle = "#00f5ff"; ctx.lineWidth = 4; ctx.strokeRect(10, 10, WORLD_W - 20, WORLD_H - 20);

    for (const b of arena.bunkers) {
      ctx.save();
      ctx.fillStyle = "#16213e"; ctx.strokeStyle = "#48cae4"; ctx.lineWidth = 3;
      ctx.shadowColor = "rgba(0, 245, 255, 0.35)"; ctx.shadowBlur = 12;
      if (b.shape === "diamond") {
        ctx.beginPath();
        ctx.moveTo(b.x + b.w / 2, b.y); ctx.lineTo(b.x + b.w, b.y + b.h / 2);
        ctx.lineTo(b.x + b.w / 2, b.y + b.h); ctx.lineTo(b.x, b.y + b.h / 2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      } else {
        ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 12); ctx.fill(); ctx.stroke();
      }
      ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 1.5;
      ctx.strokeRect(b.x + 8, b.y + 8, Math.max(4, b.w - 16), Math.max(4, b.h - 16));
      ctx.restore();
    }

    if (currentMode === "ctf" && flags) {
      for (const tk of ["cyan", "magenta"]) {
        const f = flags[tk], col = TEAM_COLORS[tk].main;
        ctx.save();
        ctx.strokeStyle = col; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(f.homeX, f.homeY, 30, 0, Math.PI * 2); ctx.stroke();
        ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.fillStyle = col;
        ctx.fillRect(f.x - 2, f.y - 24, 4, 30);
        ctx.beginPath(); ctx.moveTo(f.x + 2, f.y - 24); ctx.lineTo(f.x + 26, f.y - 15); ctx.lineTo(f.x + 2, f.y - 6); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }

    for (const p of projectiles) {
      const col = TEAM_COLORS[p.team].main;
      ctx.save(); ctx.shadowColor = col; ctx.shadowBlur = 12;
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    }

    for (const u of units) {
      if (!u.alive) continue;
      const tc = TEAM_COLORS[u.team];
      ctx.save(); ctx.translate(u.x, u.y);
      if (u.shieldTimer > 0) { ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, u.radius + 7, 0, Math.PI * 2); ctx.stroke(); }
      if (u.isPlayer) { ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, u.radius + 5, 0, Math.PI * 2); ctx.stroke(); }
      ctx.save(); ctx.rotate(u.angle);
      ctx.fillStyle = "#d9e8ff"; ctx.fillRect(8, -4, 18, 8);
      ctx.fillStyle = tc.main; ctx.fillRect(20, -3, 8, 6);
      ctx.restore();
      ctx.shadowColor = tc.main; ctx.shadowBlur = 14;
      ctx.fillStyle = tc.dark; ctx.beginPath(); ctx.arc(0, 0, u.radius, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = tc.main; ctx.stroke();
      ctx.shadowBlur = 0; ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(Math.cos(u.angle) * 6, Math.sin(u.angle) * 6, 5, 0, Math.PI * 2); ctx.fill();
      if (u.hp < u.maxHp) {
        ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(-18, -u.radius - 12, 36, 5);
        ctx.fillStyle = tc.main; ctx.fillRect(-18, -u.radius - 12, 36 * Math.max(0, u.hp / u.maxHp), 5);
      }
      ctx.restore();
    }

    for (const pt of particles) {
      ctx.save(); ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife); ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    for (const ft of floatingTexts) {
      ctx.save(); ctx.globalAlpha = Math.min(1, ft.life * 1.4); ctx.fillStyle = ft.color;
      ctx.font = "900 16px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.fillText(ft.text, ft.x, ft.y); ctx.restore();
    }
    ctx.restore();
  }

  function loop(ts) {
    const dt = Math.min(0.05, (ts - (lastTs || ts)) / 1000);
    lastTs = ts; update(dt); render(); requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.code === "KeyM") { profile.muted = !profile.muted; saveProfile(); syncMuteUI(); }
    else if (e.code === "KeyP" || e.code === "Escape") {
      if (state === "playing") { state = "paused"; pauseOverlay.classList.remove("hidden"); }
      else if (state === "paused") { state = "playing"; pauseOverlay.classList.add("hidden"); }
    } else if (state === "playing") {
      const p = units[0]; if (!p) return;
      if (e.code === "KeyR") startReload(p);
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        let dx = 0, dy = 0;
        if (keys["KeyW"] || keys["ArrowUp"]) dy -= 1;
        if (keys["KeyS"] || keys["ArrowDown"]) dy += 1;
        if (keys["KeyA"] || keys["ArrowLeft"]) dx -= 1;
        if (keys["KeyD"] || keys["ArrowRight"]) dx += 1;
        triggerDash(p, dx, dy);
      }
    }
  });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });
  window.addEventListener("blur", () => { for (const key of Object.keys(keys)) keys[key] = false; mouse.down = false; });

  canvas.addEventListener("mousemove", (e) => { const pt = pointerToWorld(e); mouse.x = pt.x; mouse.y = pt.y; });
  canvas.addEventListener("mousedown", (e) => { if (e.button === 0) { mouse.down = true; const pt = pointerToWorld(e); mouse.x = pt.x; mouse.y = pt.y; } });
  window.addEventListener("mouseup", () => { mouse.down = false; });

  function bindStick(elId, knobId, side) {
    const el = document.getElementById(elId), knob = document.getElementById(knobId), maxR = 40;
    function handle(t) {
      const r = el.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = t.clientX - cx, dy = t.clientY - cy, d = Math.hypot(dx, dy);
      if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
      knob.style.transform = "translate(" + dx + "px, " + dy + "px)";
      if (side === "left") { touchState.leftX = dx / maxR; touchState.leftY = dy / maxR; }
      else { touchState.rightX = dx / maxR; touchState.rightY = dy / maxR; touchState.rightActive = d > 8; }
    }
    el.addEventListener("touchstart", (e) => { e.preventDefault(); const t = e.changedTouches[0]; if (side === "left") touchState.leftId = t.identifier; else touchState.rightId = t.identifier; handle(t); }, { passive: false });
    el.addEventListener("touchmove", (e) => { e.preventDefault(); for (const t of e.changedTouches) { if ((side === "left" && t.identifier === touchState.leftId) || (side === "right" && t.identifier === touchState.rightId)) handle(t); } }, { passive: false });
    el.addEventListener("touchend", (e) => {
      for (const t of e.changedTouches) {
        if (side === "left" && t.identifier === touchState.leftId) { touchState.leftId = null; touchState.leftX = 0; touchState.leftY = 0; knob.style.transform = "translate(0,0)"; }
        if (side === "right" && t.identifier === touchState.rightId) { touchState.rightId = null; touchState.rightX = 0; touchState.rightY = 0; touchState.rightActive = false; knob.style.transform = "translate(0,0)"; }
      }
    });
  }
  bindStick("stickLeft", "knobLeft", "left");
  bindStick("stickRight", "knobRight", "right");

  document.getElementById("touchDash").addEventListener("touchstart", (e) => { e.preventDefault(); if (state === "playing" && units[0]) triggerDash(units[0], touchState.leftX, touchState.leftY); }, { passive: false });
  document.getElementById("touchReload").addEventListener("touchstart", (e) => { e.preventDefault(); if (state === "playing" && units[0]) startReload(units[0]); }, { passive: false });

  document.getElementById("btnStartMatch").addEventListener("click", startMatch);
  document.getElementById("btnOpenUpgrades").addEventListener("click", () => { playSfx("confirm"); menuOverlay.classList.add("hidden"); upgradesOverlay.classList.remove("hidden"); renderUpgrades(); });
  document.getElementById("btnCloseUpgrades").addEventListener("click", () => { playSfx("confirm"); upgradesOverlay.classList.add("hidden"); menuOverlay.classList.remove("hidden"); updateMenuProfile(); });
  btnMute.addEventListener("click", () => { profile.muted = !profile.muted; saveProfile(); syncMuteUI(); });
  btnPause.addEventListener("click", () => { if (state === "playing") { state = "paused"; pauseOverlay.classList.remove("hidden"); } });
  document.getElementById("btnResume").addEventListener("click", () => { state = "playing"; pauseOverlay.classList.add("hidden"); });
  document.getElementById("btnRestart").addEventListener("click", startMatch);
  document.getElementById("btnQuitMenu").addEventListener("click", () => { state = "menu"; pauseOverlay.classList.add("hidden"); hud.classList.add("hidden"); touchControls.classList.add("hidden"); menuOverlay.classList.remove("hidden"); bgmAudio.pause(); updateMenuProfile(); });
  document.getElementById("btnPlayAgain").addEventListener("click", startMatch);
  document.getElementById("btnEndUpgrades").addEventListener("click", () => { endOverlay.classList.add("hidden"); hud.classList.add("hidden"); upgradesOverlay.classList.remove("hidden"); renderUpgrades(); });
  document.getElementById("btnEndLobby").addEventListener("click", () => { state = "menu"; endOverlay.classList.add("hidden"); hud.classList.add("hidden"); touchControls.classList.add("hidden"); menuOverlay.classList.remove("hidden"); bgmAudio.pause(); updateMenuProfile(); });

  renderArenaButtons();
  syncModeButtons();
  updateMenuProfile();
  syncMuteUI();
  requestAnimationFrame(loop);
})();
