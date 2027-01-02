(() => {
  "use strict";

  const STORAGE_KEY = "calypso_neon_pinball_v1";
  const TW = 540;
  const TH = 860;
  const BALL_R = 11;
  const GRAVITY = 820;
  const SUBSTEPS = 8;

  const THEMES = [
    {
      id: "nebula", name: "Nebula Core",
      bg1: "#080720", bg2: "#030510", grid: "rgba(0,245,255,0.08)",
      wall: "#00f5ff", accent: "#ff2bd6", gold: "#ffd166", bumper: "#ff2bd6",
      flipper: "#00f5ff", hole: "#7c4dff", ramp: "#00f5a0"
    },
    {
      id: "saturn", name: "Cyber Saturn",
      bg1: "#140d26", bg2: "#070514", grid: "rgba(255,209,102,0.09)",
      wall: "#ffd166", accent: "#ff7b00", gold: "#00f5ff", bumper: "#ff9f1c",
      flipper: "#ffd166", hole: "#ff4fd8", ramp: "#38b6ff"
    },
    {
      id: "supernova", name: "Supernova Vault",
      bg1: "#061b18", bg2: "#030c0b", grid: "rgba(0,245,160,0.08)",
      wall: "#00f5a0", accent: "#ff5c00", gold: "#ffe66d", bumper: "#ff5c00",
      flipper: "#00f5a0", hole: "#00d4ff", ramp: "#ff2bd6"
    }
  ];

  function loadProfile() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          highScore: Number(p.highScore) || 0,
          bestCombo: Number(p.bestCombo) || 1,
          missionsCleared: Number(p.missionsCleared) || 0,
          themeIndex: Number.isInteger(p.themeIndex) ? (p.themeIndex % THEMES.length) : 0,
          muted: Boolean(p.muted)
        };
      }
    } catch (_) {}
    return { highScore: 0, bestCombo: 1, missionsCleared: 0, themeIndex: 0, muted: false };
  }

  let profile = loadProfile();
  function saveProfile() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(profile)); } catch (_) {}
  }

  // CC0 Bundled Audio
  const audioSrc = {
    bgm: "./assets/audio/bgm.ogg",
    flipper: "./assets/audio/flipper.ogg",
    bumper: "./assets/audio/bumper.ogg",
    sling: "./assets/audio/sling.ogg",
    spinner: "./assets/audio/spinner.ogg",
    warp: "./assets/audio/warp.ogg",
    blackhole: "./assets/audio/blackhole.ogg",
    jackpot: "./assets/audio/jackpot.ogg",
    plunger: "./assets/audio/plunger.ogg",
    tilt: "./assets/audio/tilt.ogg",
    drain: "./assets/audio/drain.ogg",
    confirm: "./assets/audio/confirm.ogg"
  };
  const bgm = new Audio(audioSrc.bgm); bgm.loop = true; bgm.volume = 0.25;
  const sfxPool = {}, sfxIdx = {};
  for (const [k, s] of Object.entries(audioSrc)) {
    if (k === "bgm") continue;
    sfxPool[k] = [new Audio(s), new Audio(s), new Audio(s)];
    sfxPool[k].forEach(a => { a.volume = 0.42; });
  }
  function playSfx(name) {
    if (profile.muted || !sfxPool[name]) return;
    const list = sfxPool[name];
    const i = (sfxIdx[name] || 0) % list.length;
    sfxIdx[name] = i + 1;
    try { list[i].currentTime = 0; const p = list[i].play(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
  }
  function startBgm() {
    if (profile.muted) return;
    try { const p = bgm.play(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
  }

  // DOM
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const scoreVal = document.getElementById("scoreVal");
  const bestVal = document.getElementById("bestVal");
  const ballVal = document.getElementById("ballVal");
  const multVal = document.getElementById("multVal");
  const comboVal = document.getElementById("comboVal");
  const liveBallsVal = document.getElementById("liveBallsVal");
  const tiltFill = document.getElementById("tiltFill");
  const themeNameVal = document.getElementById("themeNameVal");
  const missionList = document.getElementById("missionList");
  const eventBanner = document.getElementById("eventBanner");
  const btnMute = document.getElementById("btnMute");
  const btnPause = document.getElementById("btnPause");
  const btnTheme = document.getElementById("btnTheme");
  const touchBar = document.getElementById("touchBar");
  const menuOverlay = document.getElementById("menuOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const endOverlay = document.getElementById("endOverlay");
  const themeButtons = document.getElementById("themeButtons");

  let state = "menu";
  let score = 0, ballNum = 1, maxBalls = 3, bonusMult = 1;
  let combo = 1, comboTimer = 0, runBestCombo = 1, runMissions = 0;
  let tiltHeat = 0, tilted = false, shakeTimer = 0, shakeX = 0, shakeY = 0;
  let plungerCharge = 0, plungerHeld = false;
  let leftFlipHeld = false, rightFlipHeld = false;
  let jackpotTimer = 0, lastTs = 0;
  let stars = [];
  for (let i = 0; i < 65; i++) {
    stars.push({ x: Math.random() * TW, y: Math.random() * TH, r: 0.7 + Math.random() * 1.6, a: 0.25 + Math.random() * 0.65 });
  }

  // Table Geometry (540 x 860)
  const WALLS = [
    // Left outer wall
    { x1: 20, y1: 120, x2: 20, y2: 720 },
    // Top arch (approximated with smooth segments)
    { x1: 20, y1: 120, x2: 52, y2: 64 },
    { x1: 52, y1: 64, x2: 115, y2: 30 },
    { x1: 115, y1: 30, x2: 270, y2: 18 },
    { x1: 270, y1: 18, x2: 430, y2: 30 },
    { x1: 430, y1: 30, x2: 492, y2: 64 },
    { x1: 492, y1: 64, x2: 522, y2: 125 },
    // Right outer wall (plunger lane)
    { x1: 522, y1: 125, x2: 522, y2: 830 },
    // Plunger lane inner divider
    { x1: 472, y1: 155, x2: 472, y2: 830 },
    // Plunger floor
    { x1: 472, y1: 830, x2: 522, y2: 830 },
    // Left drain funnel guide to left flipper
    { x1: 20, y1: 720, x2: 148, y2: 762 },
    // Right drain funnel guide to right flipper
    { x1: 472, y1: 720, x2: 344, y2: 762 },
    // Upper left warp ramp guide
    { x1: 84, y1: 145, x2: 84, y2: 310 }
  ];

  const BUMPERS = [
    { x: 245, y: 205, r: 29, pts: 500, pulse: 0 },
    { x: 345, y: 245, r: 27, pts: 500, pulse: 0 },
    { x: 205, y: 315, r: 27, pts: 500, pulse: 0 }
  ];

  const SLINGSHOTS = [
    { x1: 76, y1: 585, x2: 138, y2: 685, nx: 0.85, ny: -0.52, pulse: 0 },
    { x1: 416, y1: 585, x2: 354, y2: 685, nx: -0.85, ny: -0.52, pulse: 0 }
  ];

  const SLING_WALLS = [
    { x1: 76, y1: 585, x2: 76, y2: 685 }, { x1: 76, y1: 685, x2: 138, y2: 685 },
    { x1: 416, y1: 585, x2: 416, y2: 685 }, { x1: 416, y1: 685, x2: 354, y2: 685 }
  ];

  const SPINNER = { x: 52, y: 260, r: 24, spinVel: 0, angle: 0, revAccum: 0 };
  const WARP_RAMP = { x: 52, y: 170, r: 26, cooldown: 0 };
  const BLACK_HOLE = { x: 405, y: 170, r: 24, pullR: 82, lockTimer: 0, lockedBall: null, cooldown: 0, pulse: 0 };

  let dropTargets = [
    { x: 34, y: 415, h: 36, active: true },
    { x: 34, y: 460, h: 36, active: true },
    { x: 34, y: 505, h: 36, active: true }
  ];

  const flippers = {
    left: { px: 148, py: 762, len: 86, rest: 0.44, active: -0.56, angle: 0.44, prevAngle: 0.44, angVel: 0, side: -1 },
    right: { px: 344, py: 762, len: 86, rest: Math.PI - 0.44, active: Math.PI + 0.56, angle: Math.PI - 0.44, prevAngle: Math.PI - 0.44, angVel: 0, side: 1 }
  };

  let balls = [];
  let particles = [];
  let floats = [];
  let missions = [];

  function resetMissions() {
    missions = [
      { id: "bumpers", name: "Bumper Storm", target: 10, prog: 0, reward: 15000, done: false },
      { id: "warp", name: "Warp Drive", target: 3, prog: 0, reward: 25000, done: false },
      { id: "multiball", name: "Singularity Lock", target: 1, prog: 0, reward: 40000, done: false },
      { id: "targets", name: "Target Sweep", target: 2, prog: 0, reward: 30000, done: false }
    ];
    renderMissions();
  }

  function advanceMission(id, amt) {
    const m = missions.find(x => x.id === id);
    if (!m || m.done) return;
    m.prog = Math.min(m.target, m.prog + amt);
    if (m.prog >= m.target) {
      m.done = true;
      runMissions += 1;
      profile.missionsCleared += 1;
      addScore(m.reward, TW / 2, 360, m.name.toUpperCase() + " +" + m.reward);
      setBanner("MISSION COMPLETE: " + m.name.toUpperCase() + "!");
      playSfx("jackpot");
      saveProfile();
    }
    renderMissions();
  }

  function renderMissions() {
    missionList.innerHTML = "";
    for (const m of missions) {
      const row = document.createElement("div");
      row.className = "mission-item" + (m.done ? " done" : "");
      row.innerHTML = "<span>" + m.name + "</span><strong>" + (m.done ? "CLEARED" : m.prog + "/" + m.target) + "</strong>";
      missionList.appendChild(row);
    }
  }

  function setBanner(txt) {
    eventBanner.textContent = txt;
  }

  function spawnParticles(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2, s = 50 + Math.random() * 190;
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 2 + Math.random() * 3, color, life: 0.35 + Math.random() * 0.25, maxLife: 0.6 });
    }
  }

  function addScore(basePts, x, y, label) {
    const jMult = jackpotTimer > 0 ? 2 : 1;
    const pts = Math.round(basePts * bonusMult * combo * jMult);
    score += pts;
    combo = Math.min(10, combo + 1);
    comboTimer = 3.2;
    if (combo > runBestCombo) runBestCombo = combo;
    if (combo > profile.bestCombo) { profile.bestCombo = combo; saveProfile(); }
    if (score > profile.highScore) { profile.highScore = score; saveProfile(); }
    if (x != null && y != null) {
      floats.push({ x, y, text: label || ("+" + pts), color: jMult > 1 ? "#ffd166" : "#00f5ff", life: 0.85 });
    }
    updateHud();
  }

  function spawnPlungerBall() {
    balls.push({ x: 497, y: 785, vx: 0, vy: 0, inLane: true, trail: [] });
    tilted = false;
    tiltHeat = 0;
    setBanner("HOLD SPACE / LAUNCH TO FIRE BALL " + ballNum);
  }

  function triggerMultiball(originX, originY) {
    jackpotTimer = 18;
    advanceMission("multiball", 1);
    playSfx("jackpot");
    setBanner("BLACK HOLE 3-BALL MULTIBALL! 2X COSMIC JACKPOT!");
    const needed = Math.max(0, 3 - balls.length);
    for (let i = 0; i < needed; i++) {
      const ang = 2.1 + i * 0.45;
      balls.push({ x: originX, y: originY, vx: Math.cos(ang) * 420, vy: Math.sin(ang) * 420, inLane: false, trail: [] });
    }
    spawnParticles(originX, originY, THEMES[profile.themeIndex].hole, 28);
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const maxH = window.innerHeight - (window.innerWidth <= 900 ? 220 : 28);
    const maxW = window.innerWidth <= 900 ? window.innerWidth - 20 : window.innerWidth - 390;
    const scale = Math.min(maxW / TW, maxH / TH);
    const cssW = Math.max(240, Math.floor(TW * scale));
    const cssH = Math.max(380, Math.floor(TH * scale));
    canvas.style.width = cssW + "px";
    canvas.style.height = cssH + "px";
    canvas.width = Math.floor(TW * dpr);
    canvas.height = Math.floor(TH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function renderThemeButtons() {
    themeButtons.innerHTML = "";
    THEMES.forEach((t, idx) => {
      const b = document.createElement("button");
      b.className = "pill-btn" + (idx === profile.themeIndex ? " active" : "");
      b.textContent = t.name;
      b.addEventListener("click", () => {
        profile.themeIndex = idx; saveProfile(); playSfx("confirm");
        renderThemeButtons(); updateHud();
      });
      themeButtons.appendChild(b);
    });
  }

  function syncMuteUI() {
    btnMute.textContent = profile.muted ? "SFX OFF" : "SFX ON";
    if (profile.muted) bgm.pause();
    else if (state === "playing") startBgm();
  }

  function updateMenuStats() {
    document.getElementById("menuBest").textContent = profile.highScore.toLocaleString();
    document.getElementById("menuBestCombo").textContent = profile.bestCombo + "x";
    document.getElementById("menuMissions").textContent = String(profile.missionsCleared);
  }

  function updateHud() {
    scoreVal.textContent = score.toLocaleString();
    bestVal.textContent = profile.highScore.toLocaleString();
    ballVal.textContent = ballNum + " / " + maxBalls;
    multVal.textContent = bonusMult + "x" + (jackpotTimer > 0 ? " (JP)" : "");
    comboVal.textContent = combo + "x";
    liveBallsVal.textContent = String(balls.length);
    tiltFill.style.width = Math.min(100, (tiltHeat / 3) * 100) + "%";
    themeNameVal.textContent = THEMES[profile.themeIndex].name;
  }

  function startGame() {
    score = 0; ballNum = 1; bonusMult = 1; combo = 1; comboTimer = 0;
    runBestCombo = 1; runMissions = 0; tiltHeat = 0; tilted = false; jackpotTimer = 0;
    balls = []; particles = []; floats = [];
    BLACK_HOLE.lockTimer = 0; BLACK_HOLE.lockedBall = null; BLACK_HOLE.cooldown = 0;
    dropTargets.forEach(t => { t.active = true; });
    resetMissions();
    spawnPlungerBall();
    menuOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    endOverlay.classList.add("hidden");
    const isTouch = ("ontouchstart" in window) || navigator.maxTouchPoints > 0;
    touchBar.classList.toggle("hidden", !isTouch);
    state = "playing";
    playSfx("confirm");
    startBgm();
    updateHud();
  }

  function endGame() {
    state = "ended";
    if (score > profile.highScore) profile.highScore = score;
    saveProfile();
    document.getElementById("endSummary").innerHTML =
      "<div>Final Score: <strong class=\"accent\">" + score.toLocaleString() + "</strong></div>" +
      "<div>High Score: <strong>" + profile.highScore.toLocaleString() + "</strong></div>" +
      "<div>Best Combo: <strong>" + runBestCombo + "x</strong></div>" +
      "<div>Missions Cleared: <strong>" + runMissions + "</strong></div>";
    endOverlay.classList.remove("hidden");
  }

  function triggerNudge() {
    if (state !== "playing" || tilted) return;
    tiltHeat += 1.05;
    shakeTimer = 0.18;
    shakeX = (Math.random() - 0.5) * 14;
    shakeY = -6;
    for (const b of balls) {
      if (!b.inLane) { b.vx += (Math.random() - 0.5) * 210; b.vy -= 140; }
    }
    if (tiltHeat >= 3.0) {
      tilted = true;
      leftFlipHeld = false; rightFlipHeld = false;
      setBanner("TILT! FLIPPERS LOCKED UNTIL BALL DRAINS!");
      playSfx("tilt");
    } else {
      setBanner("TABLE NUDGE! WARNING " + Math.ceil(tiltHeat) + "/3");
      playSfx("sling");
    }
    updateHud();
  }

  // Physics helpers
  function collideSegment(ball, x1, y1, x2, y2, restitution, extraKick) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    let t = ((ball.x - x1) * dx + (ball.y - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = x1 + t * dx, cy = y1 + t * dy;
    const nx = ball.x - cx, ny = ball.y - cy;
    const dSq = nx * nx + ny * ny;
    if (dSq < BALL_R * BALL_R && dSq > 1e-8) {
      const d = Math.sqrt(dSq);
      const ux = nx / d, uy = ny / d;
      ball.x += ux * (BALL_R - d);
      ball.y += uy * (BALL_R - d);
      const vn = ball.vx * ux + ball.vy * uy;
      if (vn < 0) {
        ball.vx -= (1 + restitution) * vn * ux;
        ball.vy -= (1 + restitution) * vn * uy;
      }
      if (extraKick) {
        ball.vx += ux * extraKick;
        ball.vy += uy * extraKick;
      }
      return true;
    }
    return false;
  }

  function collideFlipper(ball, f) {
    const x1 = f.px, y1 = f.py;
    const x2 = f.px + Math.cos(f.angle) * f.len;
    const y2 = f.py + Math.sin(f.angle) * f.len;
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy || 1;
    let t = ((ball.x - x1) * dx + (ball.y - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const cx = x1 + t * dx, cy = y1 + t * dy;
    const nx = ball.x - cx, ny = ball.y - cy;
    const dSq = nx * nx + ny * ny;
    const rad = BALL_R + 7;
    if (dSq < rad * rad && dSq > 1e-8) {
      const d = Math.sqrt(dSq);
      const ux = nx / d, uy = ny / d;
      ball.x += ux * (rad - d);
      ball.y += uy * (rad - d);
      const rArm = t * f.len;
      const surfVx = -Math.sin(f.angle) * f.angVel * rArm;
      const surfVy = Math.cos(f.angle) * f.angVel * rArm;
      const rvx = ball.vx - surfVx, rvy = ball.vy - surfVy;
      const vn = rvx * ux + rvy * uy;
      if (vn < 0) {
        const bounce = 0.62;
        ball.vx -= (1 + bounce) * vn * ux;
        ball.vy -= (1 + bounce) * vn * uy;
        if (Math.abs(f.angVel) > 1.5) {
          ball.vx += surfVx * 0.68;
          ball.vy += surfVy * 0.68;
        }
      }
      return true;
    }
    return false;
  }

  function update(dt) {
    if (state !== "playing") return;

    if (shakeTimer > 0) shakeTimer = Math.max(0, shakeTimer - dt);
    if (tiltHeat > 0 && !tilted) tiltHeat = Math.max(0, tiltHeat - dt * 0.38);
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) combo = 1;
    }
    if (jackpotTimer > 0) jackpotTimer = Math.max(0, jackpotTimer - dt);
    if (WARP_RAMP.cooldown > 0) WARP_RAMP.cooldown = Math.max(0, WARP_RAMP.cooldown - dt);
    if (BLACK_HOLE.cooldown > 0) BLACK_HOLE.cooldown = Math.max(0, BLACK_HOLE.cooldown - dt);
    if (BLACK_HOLE.pulse > 0) BLACK_HOLE.pulse = Math.max(0, BLACK_HOLE.pulse - dt * 3);

    // Plunger charge
    if (plungerHeld) {
      plungerCharge = Math.min(1, plungerCharge + dt * 1.35);
    }

    // Spinner rotation
    if (Math.abs(SPINNER.spinVel) > 0.1) {
      const delta = SPINNER.spinVel * dt;
      SPINNER.angle += delta;
      SPINNER.revAccum += Math.abs(delta);
      if (SPINNER.revAccum >= Math.PI) {
        SPINNER.revAccum -= Math.PI;
        addScore(150, SPINNER.x, SPINNER.y, "+SPIN");
        playSfx("spinner");
      }
      SPINNER.spinVel *= Math.pow(0.28, dt);
    }

    // Black hole lock countdown
    if (BLACK_HOLE.lockedBall) {
      BLACK_HOLE.lockTimer -= dt;
      BLACK_HOLE.lockedBall.x = BLACK_HOLE.x;
      BLACK_HOLE.lockedBall.y = BLACK_HOLE.y;
      BLACK_HOLE.lockedBall.vx = 0;
      BLACK_HOLE.lockedBall.vy = 0;
      if (BLACK_HOLE.lockTimer <= 0) {
        const b = BLACK_HOLE.lockedBall;
        BLACK_HOLE.lockedBall = null;
        BLACK_HOLE.cooldown = 3.5;
        b.vx = -360; b.vy = 260;
        triggerMultiball(BLACK_HOLE.x - 16, BLACK_HOLE.y + 16);
      }
    }

    // Bumper & slingshot pulses
    for (const bmp of BUMPERS) if (bmp.pulse > 0) bmp.pulse = Math.max(0, bmp.pulse - dt * 5);
    for (const sl of SLINGSHOTS) if (sl.pulse > 0) sl.pulse = Math.max(0, sl.pulse - dt * 5);

    // Sub-stepped physics
    const subDt = dt / SUBSTEPS;
    const flipSpeed = 19;

    for (let step = 0; step < SUBSTEPS; step++) {
      // Update flippers
      const lf = flippers.left, rf = flippers.right;
      lf.prevAngle = lf.angle; rf.prevAngle = rf.angle;
      const lTarget = (!tilted && leftFlipHeld) ? lf.active : lf.rest;
      const rTarget = (!tilted && rightFlipHeld) ? rf.active : rf.rest;
      const lDiff = lTarget - lf.angle;
      lf.angle += Math.sign(lDiff) * Math.min(Math.abs(lDiff), flipSpeed * subDt);
      const rDiff = rTarget - rf.angle;
      rf.angle += Math.sign(rDiff) * Math.min(Math.abs(rDiff), flipSpeed * subDt);
      lf.angVel = (lf.angle - lf.prevAngle) / subDt;
      rf.angVel = (rf.angle - rf.prevAngle) / subDt;

      for (const ball of balls) {
        if (ball === BLACK_HOLE.lockedBall) continue;
        ball.vy += GRAVITY * subDt;

        // Black hole subtle gravity pull
        if (BLACK_HOLE.cooldown <= 0 && !ball.inLane) {
          const bdx = BLACK_HOLE.x - ball.x, bdy = BLACK_HOLE.y - ball.y;
          const bd = Math.hypot(bdx, bdy);
          if (bd < BLACK_HOLE.pullR && bd > 4) {
            const pull = (1 - bd / BLACK_HOLE.pullR) * 520;
            ball.vx += (bdx / bd) * pull * subDt;
            ball.vy += (bdy / bd) * pull * subDt;
          }
          if (bd < BLACK_HOLE.r) {
            BLACK_HOLE.lockedBall = ball;
            BLACK_HOLE.lockTimer = 0.85;
            BLACK_HOLE.pulse = 1;
            playSfx("blackhole");
            addScore(2500, BLACK_HOLE.x, BLACK_HOLE.y, "SINGULARITY LOCK!");
            continue;
          }
        }

        // Speed cap
        const spd = Math.hypot(ball.vx, ball.vy);
        if (spd > 1350) { ball.vx = (ball.vx / spd) * 1350; ball.vy = (ball.vy / spd) * 1350; }
        ball.x += ball.vx * subDt;
        ball.y += ball.vy * subDt;

        if (ball.inLane && ball.x < 462) ball.inLane = false;

        // One-way gate at top of plunger lane
        if (!ball.inLane) {
          collideSegment(ball, 472, 60, 472, 160, 0.7, 0);
        }

        // Walls
        for (const w of WALLS) collideSegment(ball, w.x1, w.y1, w.x2, w.y2, 0.65, 0);
        for (const w of SLING_WALLS) collideSegment(ball, w.x1, w.y1, w.x2, w.y2, 0.6, 0);

        // Slingshots
        for (const sl of SLINGSHOTS) {
          if (collideSegment(ball, sl.x1, sl.y1, sl.x2, sl.y2, 0.9, 340)) {
            sl.pulse = 1;
            playSfx("sling");
            addScore(350, (sl.x1 + sl.x2) / 2, (sl.y1 + sl.y2) / 2);
            spawnParticles(ball.x, ball.y, THEMES[profile.themeIndex].accent, 7);
          }
        }

        // Bumpers
        for (const bmp of BUMPERS) {
          const dx = ball.x - bmp.x, dy = ball.y - bmp.y;
          const d = Math.hypot(dx, dy);
          const minD = BALL_R + bmp.r;
          if (d < minD && d > 0.001) {
            const ux = dx / d, uy = dy / d;
            ball.x = bmp.x + ux * minD;
            ball.y = bmp.y + uy * minD;
            const kick = Math.max(460, Math.hypot(ball.vx, ball.vy) * 1.05);
            ball.vx = ux * kick; ball.vy = uy * kick;
            bmp.pulse = 1;
            playSfx("bumper");
            addScore(bmp.pts, bmp.x, bmp.y);
            advanceMission("bumpers", 1);
            spawnParticles(ball.x, ball.y, THEMES[profile.themeIndex].bumper, 9);
          }
        }

        // Drop targets
        for (const tg of dropTargets) {
          if (!tg.active) continue;
          if (collideSegment(ball, tg.x, tg.y, tg.x, tg.y + tg.h, 0.8, 120)) {
            tg.active = false;
            playSfx("bumper");
            addScore(1000, tg.x + 16, tg.y + tg.h / 2, "TARGET!");
            spawnParticles(tg.x, tg.y + tg.h / 2, THEMES[profile.themeIndex].gold, 10);
            if (dropTargets.every(x => !x.active)) {
              bonusMult = Math.min(8, bonusMult + 1);
              dropTargets.forEach(x => { x.active = true; });
              addScore(3000, 120, 460, "BANK CLEAR! " + bonusMult + "X!");
              setBanner("DROP TARGET BANK CLEARED! MULTIPLIER " + bonusMult + "X");
              advanceMission("targets", 1);
              playSfx("jackpot");
            }
          }
        }

        // Spinner gate
        if (Math.hypot(ball.x - SPINNER.x, ball.y - SPINNER.y) < SPINNER.r) {
          const v = Math.hypot(ball.vx, ball.vy);
          if (v > 80) SPINNER.spinVel = Math.max(SPINNER.spinVel, v * 0.06);
        }

        // Warp Ramp
        if (WARP_RAMP.cooldown <= 0 && Math.hypot(ball.x - WARP_RAMP.x, ball.y - WARP_RAMP.y) < WARP_RAMP.r && ball.vy < -80) {
          WARP_RAMP.cooldown = 1.6;
          ball.vx = 430; ball.vy = -520;
          playSfx("warp");
          addScore(2000, WARP_RAMP.x + 40, WARP_RAMP.y, "WARP RAMP!");
          setBanner("WARP RAMP BOOST! HYPER ORBIT ENGAGED");
          advanceMission("warp", 1);
          spawnParticles(ball.x, ball.y, THEMES[profile.themeIndex].ramp, 14);
        }

        // Flippers
        collideFlipper(ball, lf);
        collideFlipper(ball, rf);
      }
    }

    // Trail & Drain check
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i];
      b.trail.push({ x: b.x, y: b.y });
      if (b.trail.length > 10) b.trail.shift();
      if (b.y > TH + 24) {
        balls.splice(i, 1);
        playSfx("drain");
      }
    }

    if (balls.length === 0) {
      if (ballNum < maxBalls) {
        ballNum += 1;
        combo = 1;
        spawnPlungerBall();
      } else {
        endGame();
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floats.length - 1; i >= 0; i--) {
      const f = floats[i]; f.y -= 42 * dt; f.life -= dt;
      if (f.life <= 0) floats.splice(i, 1);
    }

    updateHud();
  }

  function render() {
    const th = THEMES[profile.themeIndex];
    ctx.save();
    if (shakeTimer > 0) ctx.translate(shakeX * (shakeTimer / 0.18), shakeY * (shakeTimer / 0.18));

    // Cosmic gradient backdrop
    const grad = ctx.createLinearGradient(0, 0, 0, TH);
    grad.addColorStop(0, th.bg1);
    grad.addColorStop(1, th.bg2);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, TW, TH);

    // Stars
    for (const s of stars) {
      ctx.fillStyle = "rgba(255,255,255," + s.a + ")";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
    }

    // Subtle neon grid
    ctx.strokeStyle = th.grid; ctx.lineWidth = 1;
    for (let x = 20; x < 472; x += 36) { ctx.beginPath(); ctx.moveTo(x, 20); ctx.lineTo(x, TH); ctx.stroke(); }
    for (let y = 20; y < TH; y += 36) { ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(472, y); ctx.stroke(); }

    // Center galaxy emblem
    ctx.save();
    ctx.strokeStyle = th.accent; ctx.globalAlpha = 0.22; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(246, 470, 92, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(246, 470, 128, 38, -0.35, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();

    // Warp Ramp lane glow
    ctx.save();
    ctx.strokeStyle = th.ramp; ctx.lineWidth = 6; ctx.globalAlpha = 0.45;
    ctx.beginPath(); ctx.moveTo(52, 310); ctx.lineTo(52, 130); ctx.quadraticCurveTo(52, 50, 165, 36); ctx.stroke();
    ctx.fillStyle = th.ramp; ctx.globalAlpha = 0.9; ctx.font = "900 10px system-ui"; ctx.textAlign = "center";
    ctx.fillText("WARP", 52, 168);
    ctx.restore();

    // Spinner gate
    ctx.save();
    ctx.translate(SPINNER.x, SPINNER.y);
    ctx.strokeStyle = th.gold; ctx.lineWidth = 3;
    const sw = Math.max(4, Math.abs(Math.cos(SPINNER.angle)) * 22);
    ctx.strokeRect(-sw / 2, -6, sw, 12);
    ctx.restore();

    // Black Hole Vortex
    ctx.save();
    ctx.translate(BLACK_HOLE.x, BLACK_HOLE.y);
    const bhR = BLACK_HOLE.r + BLACK_HOLE.pulse * 12;
    const bhGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, bhR + 18);
    bhGrad.addColorStop(0, "#000000");
    bhGrad.addColorStop(0.55, th.hole);
    bhGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bhGrad;
    ctx.beginPath(); ctx.arc(0, 0, bhR + 18, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, BLACK_HOLE.r * 0.72, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.font = "900 9px system-ui"; ctx.textAlign = "center";
    ctx.fillText("LOCK", 0, 4);
    ctx.restore();

    // Walls
    ctx.save();
    ctx.strokeStyle = th.wall; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.shadowColor = th.wall; ctx.shadowBlur = 10;
    for (const w of WALLS) { ctx.beginPath(); ctx.moveTo(w.x1, w.y1); ctx.lineTo(w.x2, w.y2); ctx.stroke(); }
    ctx.restore();

    // Slingshots
    for (let i = 0; i < SLINGSHOTS.length; i++) {
      const sl = SLINGSHOTS[i];
      ctx.save();
      ctx.fillStyle = sl.pulse > 0 ? th.accent : "rgba(255,255,255,0.08)";
      ctx.strokeStyle = th.accent; ctx.lineWidth = 3;
      ctx.shadowColor = th.accent; ctx.shadowBlur = sl.pulse > 0 ? 18 : 8;
      ctx.beginPath();
      ctx.moveTo(sl.x1, sl.y1); ctx.lineTo(sl.x2, sl.y2); ctx.lineTo(sl.x1, sl.y2); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Drop targets
    for (const tg of dropTargets) {
      ctx.save();
      ctx.fillStyle = tg.active ? th.gold : "rgba(255,255,255,0.12)";
      ctx.shadowColor = th.gold; ctx.shadowBlur = tg.active ? 12 : 0;
      ctx.fillRect(tg.x - 5, tg.y, 10, tg.h);
      ctx.restore();
    }

    // Pop Bumpers
    for (const bmp of BUMPERS) {
      const r = bmp.r + bmp.pulse * 6;
      ctx.save();
      ctx.shadowColor = th.bumper; ctx.shadowBlur = 16 + bmp.pulse * 12;
      ctx.fillStyle = bmp.pulse > 0.2 ? "#ffffff" : "#1a1036";
      ctx.strokeStyle = th.bumper; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(bmp.x, bmp.y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0; ctx.fillStyle = th.gold; ctx.font = "900 11px system-ui"; ctx.textAlign = "center";
      ctx.fillText("500", bmp.x, bmp.y + 4);
      ctx.restore();
    }

    // Plunger spring
    const pTop = 796 + plungerCharge * 24;
    ctx.save();
    ctx.fillStyle = th.gold;
    ctx.fillRect(482, pTop, 30, 828 - pTop);
    ctx.restore();

    // Flippers
    for (const f of [flippers.left, flippers.right]) {
      const ex = f.px + Math.cos(f.angle) * f.len;
      const ey = f.py + Math.sin(f.angle) * f.len;
      ctx.save();
      ctx.strokeStyle = tilted ? "#666" : th.flipper;
      ctx.lineWidth = 14; ctx.lineCap = "round";
      ctx.shadowColor = th.flipper; ctx.shadowBlur = tilted ? 0 : 14;
      ctx.beginPath(); ctx.moveTo(f.px, f.py); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(f.px, f.py, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Balls
    for (const b of balls) {
      for (let i = 0; i < b.trail.length; i++) {
        const tr = b.trail[i];
        ctx.fillStyle = th.wall;
        ctx.globalAlpha = (i / b.trail.length) * 0.28;
        ctx.beginPath(); ctx.arc(tr.x, tr.y, BALL_R * (i / b.trail.length), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.shadowColor = "#ffffff"; ctx.shadowBlur = 12;
      const bg = ctx.createRadialGradient(b.x - 3, b.y - 3, 2, b.x, b.y, BALL_R);
      bg.addColorStop(0, "#ffffff"); bg.addColorStop(0.7, "#b8eaff"); bg.addColorStop(1, th.wall);
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Particles & floats
    for (const p of particles) {
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life / p.maxLife); ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
    for (const f of floats) {
      ctx.save(); ctx.globalAlpha = Math.min(1, f.life * 1.3); ctx.fillStyle = f.color;
      ctx.font = "900 14px system-ui"; ctx.textAlign = "center"; ctx.fillText(f.text, f.x, f.y); ctx.restore();
    }

    if (tilted) {
      ctx.fillStyle = "rgba(255,46,99,0.85)";
      ctx.font = "900 44px system-ui"; ctx.textAlign = "center";
      ctx.fillText("TILT!", TW / 2 - 20, TH / 2);
    }

    ctx.restore();
  }

  function releasePlunger() {
    if (!plungerHeld) return;
    plungerHeld = false;
    const power = 920 + plungerCharge * 480;
    plungerCharge = 0;
    for (const b of balls) {
      if (b.inLane && b.y > 700) {
        b.vy = -power;
        b.vx = -22;
        playSfx("plunger");
        setBanner("BALL LAUNCHED! HIT WARP RAMP & BLACK HOLE!");
      }
    }
  }

  function loop(ts) {
    const dt = Math.min(0.033, (ts - (lastTs || ts)) / 1000);
    lastTs = ts; update(dt); render(); requestAnimationFrame(loop);
  }

  // Input
  window.addEventListener("keydown", (e) => {
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
    if (e.code === "KeyM") { profile.muted = !profile.muted; saveProfile(); syncMuteUI(); }
    else if (e.code === "KeyP" || e.code === "Escape") {
      if (state === "playing") { state = "paused"; pauseOverlay.classList.remove("hidden"); }
      else if (state === "paused") { state = "playing"; pauseOverlay.classList.add("hidden"); }
    }
    if (state !== "playing") return;
    if ((e.code === "KeyA" || e.code === "ArrowLeft") && !leftFlipHeld) { leftFlipHeld = true; if (!tilted) playSfx("flipper"); }
    if ((e.code === "KeyD" || e.code === "ArrowRight") && !rightFlipHeld) { rightFlipHeld = true; if (!tilted) playSfx("flipper"); }
    if (e.code === "Space" || e.code === "ArrowDown") plungerHeld = true;
    if ((e.code === "ShiftLeft" || e.code === "ShiftRight") && !e.repeat) triggerNudge();
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "KeyA" || e.code === "ArrowLeft") leftFlipHeld = false;
    if (e.code === "KeyD" || e.code === "ArrowRight") rightFlipHeld = false;
    if (e.code === "Space" || e.code === "ArrowDown") releasePlunger();
  });
  window.addEventListener("blur", () => { leftFlipHeld = false; rightFlipHeld = false; plungerHeld = false; });

  // Touch controls
  function bindHold(id, onDown, onUp) {
    const el = document.getElementById(id);
    el.addEventListener("touchstart", (e) => { e.preventDefault(); onDown(); }, { passive: false });
    el.addEventListener("touchend", (e) => { e.preventDefault(); onUp(); }, { passive: false });
    el.addEventListener("mousedown", onDown);
    el.addEventListener("mouseup", onUp);
  }
  bindHold("tLeft", () => { leftFlipHeld = true; if (!tilted) playSfx("flipper"); }, () => { leftFlipHeld = false; });
  bindHold("tRight", () => { rightFlipHeld = true; if (!tilted) playSfx("flipper"); }, () => { rightFlipHeld = false; });
  bindHold("tLaunch", () => { plungerHeld = true; }, () => { releasePlunger(); });
  document.getElementById("tNudge").addEventListener("click", triggerNudge);

  // Buttons
  document.getElementById("btnStart").addEventListener("click", startGame);
  btnTheme.addEventListener("click", () => {
    profile.themeIndex = (profile.themeIndex + 1) % THEMES.length;
    saveProfile(); playSfx("confirm"); renderThemeButtons(); updateHud();
  });
  btnMute.addEventListener("click", () => { profile.muted = !profile.muted; saveProfile(); syncMuteUI(); });
  btnPause.addEventListener("click", () => { if (state === "playing") { state = "paused"; pauseOverlay.classList.remove("hidden"); } });
  document.getElementById("btnResume").addEventListener("click", () => { state = "playing"; pauseOverlay.classList.add("hidden"); });
  document.getElementById("btnRestart").addEventListener("click", startGame);
  document.getElementById("btnToMenu").addEventListener("click", () => { state = "menu"; pauseOverlay.classList.add("hidden"); menuOverlay.classList.remove("hidden"); bgm.pause(); updateMenuStats(); });
  document.getElementById("btnPlayAgain").addEventListener("click", startGame);
  document.getElementById("btnEndMenu").addEventListener("click", () => { state = "menu"; endOverlay.classList.add("hidden"); menuOverlay.classList.remove("hidden"); bgm.pause(); updateMenuStats(); });

  // Init
  renderThemeButtons();
  updateMenuStats();
  resetMissions();
  syncMuteUI();
  updateHud();
  requestAnimationFrame(loop);
})();
