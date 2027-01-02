// Neon Billiards 8-Ball — Calypso Arcade Original
(function () {
  const SAVE_KEY = "calypso_neon_billiards_v1";
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const spinCanvas = document.getElementById("spin-canvas");
  const sctx = spinCanvas.getContext("2d");

  const W = 1280, H = 720;
  // Table playfield geometry
  const TBL = { x: 140, y: 112, w: 940, h: 496 };
  const BALL_R = 14;
  const POCKET_R = 25;
  const POCKETS = [
    { x: TBL.x + 6, y: TBL.y + 6 },
    { x: TBL.x + TBL.w / 2, y: TBL.y - 2 },
    { x: TBL.x + TBL.w - 6, y: TBL.y + 6 },
    { x: TBL.x + 6, y: TBL.y + TBL.h - 6 },
    { x: TBL.x + TBL.w / 2, y: TBL.y + TBL.h + 2 },
    { x: TBL.x + TBL.w - 6, y: TBL.y + TBL.h - 6 }
  ];

  const BALL_COLORS = {
    0: "#ffffff",
    1: "#ffe600", 2: "#1e90ff", 3: "#ff2b4a", 4: "#a84dff",
    5: "#ff7b00", 6: "#00e676", 7: "#d6336c", 8: "#161a24",
    9: "#ffe600", 10: "#1e90ff", 11: "#ff2b4a", 12: "#a84dff",
    13: "#ff7b00", 14: "#00e676", 15: "#d6336c"
  };

  const CUES = [
    { id: "cyan", name: "Cyan Pulse", cost: 0, color1: "#00f0ff", color2: "#0a4c78", powerMul: 1.0, desc: "Balanced standard neon cue" },
    { id: "magenta", name: "Magenta Striker", cost: 120, color1: "#ff2bd6", color2: "#5a0f66", powerMul: 1.05, desc: "+5% break power & pink trail" },
    { id: "solar", name: "Solar Gold", cost: 240, color1: "#ffc800", color2: "#704200", powerMul: 1.08, desc: "+8% power & gold aim glow" },
    { id: "emerald", name: "Emerald Viper", cost: 360, color1: "#00ff9d", color2: "#06593a", powerMul: 1.1, desc: "+10% power & crisp spin feel" },
    { id: "plasma", name: "Plasma Rail", cost: 520, color1: "#7c5cff", color2: "#1f1266", powerMul: 1.13, desc: "+13% power & violet plasma" },
    { id: "void", name: "Void Monarch", cost: 750, color1: "#ffffff", color2: "#ff2b78", powerMul: 1.16, desc: "Master cue: +16% max power" }
  ];

  const TABLES = [
    { id: "emerald", name: "Cyber Emerald", cost: 0, felt1: "#08352e", felt2: "#041c1a", rail: "#00f0ff", trim: "#0a1c2e" },
    { id: "midnight", name: "Midnight Cyan", cost: 150, felt1: "#0a2545", felt2: "#051226", rail: "#00d9ff", trim: "#09142a" },
    { id: "synth", name: "Synthwave Violet", cost: 260, felt1: "#281147", felt2: "#130724", rail: "#ff2bd6", trim: "#1c0a33" },
    { id: "crimson", name: "Crimson Lounge", cost: 380, felt1: "#3d0e22", felt2: "#1f0611", rail: "#ff4769", trim: "#2a0917" },
    { id: "obsidian", name: "Obsidian Gold", cost: 540, felt1: "#1c1c24", felt2: "#0d0e14", rail: "#ffc800", trim: "#1a1710" },
    { id: "quantum", name: "Quantum Prism", cost: 780, felt1: "#0b2e3d", felt2: "#190c33", rail: "#00ff9d", trim: "#0c1d2e" }
  ];

  // 12 Handcrafted Neon Trick-Shot Challenges
  const TRICK_SHOTS = [
    { id: 1, name: "Corner Laser", maxShots: 1, desc: "Sink the 1-ball cleanly into the top-right corner.", cue: [0.28, 0.52], targets: [[1, 0.72, 0.30]], bumpers: [] },
    { id: 2, name: "Twin Split", maxShots: 2, desc: "Pocket both neon orbs in 2 shots.", cue: [0.24, 0.50], targets: [[2, 0.62, 0.35], [3, 0.62, 0.65]], bumpers: [] },
    { id: 3, name: "Side Rail Bank", maxShots: 2, desc: "Bank off the top rail or cut into the side pocket.", cue: [0.25, 0.75], targets: [[4, 0.50, 0.28]], bumpers: [[0.42, 0.58, 120, 18]] },
    { id: 4, name: "Combo Chain", maxShots: 1, desc: "Use the 5-ball to fire the 9-ball straight home.", cue: [0.22, 0.50], targets: [[5, 0.56, 0.50], [9, 0.80, 0.50]], bumpers: [] },
    { id: 5, name: "Neon Gate", maxShots: 2, desc: "Thread the gap between the plasma bumpers.", cue: [0.18, 0.50], targets: [[6, 0.78, 0.22], [11, 0.78, 0.78]], bumpers: [[0.48, 0.26, 20, 110], [0.48, 0.74, 20, 110]] },
    { id: 6, name: "Backspin Alley", maxShots: 2, desc: "Sink 7-ball, draw back, then clear 14-ball.", cue: [0.35, 0.50], targets: [[7, 0.74, 0.20], [14, 0.25, 0.22]], bumpers: [] },
    { id: 7, name: "Triangle Triad", maxShots: 3, desc: "Clear the mini 3-ball neon cluster.", cue: [0.20, 0.50], targets: [[1, 0.66, 0.50], [2, 0.71, 0.45], [3, 0.71, 0.55]], bumpers: [] },
    { id: 8, name: "Ricochet Vault", maxShots: 2, desc: "Shoot around the central vault wall.", cue: [0.20, 0.30], targets: [[10, 0.82, 0.24]], bumpers: [[0.50, 0.32, 22, 175]] },
    { id: 9, name: "Four Corners", maxShots: 4, desc: "Clear all four corner guardians.", cue: [0.50, 0.50], targets: [[1, 0.14, 0.18], [2, 0.86, 0.18], [3, 0.14, 0.82], [4, 0.86, 0.82]], bumpers: [] },
    { id: 10, name: "Double Wall Run", maxShots: 3, desc: "Navigate staggered neon barriers.", cue: [0.16, 0.76], targets: [[5, 0.52, 0.20], [12, 0.85, 0.78]], bumpers: [[0.36, 0.56, 20, 140], [0.66, 0.44, 20, 140]] },
    { id: 11, name: "8-Ball Gauntlet", maxShots: 3, desc: "Sink both guards and finish with the 8-ball.", cue: [0.20, 0.50], targets: [[6, 0.58, 0.32], [13, 0.58, 0.68], [8, 0.84, 0.50]], bumpers: [[0.42, 0.50, 22, 95]] },
    { id: 12, name: "Grand Cyber Finale", maxShots: 4, desc: "Master challenge: 4 targets & twin pillars.", cue: [0.18, 0.50], targets: [[1, 0.48, 0.18], [2, 0.48, 0.82], [9, 0.82, 0.22], [8, 0.84, 0.78]], bumpers: [[0.34, 0.50, 20, 120], [0.66, 0.50, 20, 120]] }
  ];

  // Persistent career profile
  let profile = {
    credits: 150,
    wins: 0,
    bestStreak: 0,
    streak: 0,
    unlockedCues: ["cyan"],
    unlockedTables: ["emerald"],
    cueId: "cyan",
    tableId: "emerald",
    clearedTricks: {}
  };

  function loadProfile() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        profile = Object.assign({}, profile, parsed);
      }
    } catch (_) {}
  }

  function saveProfile() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(profile)); } catch (_) {}
  }

  loadProfile();

  // Game state
  let mode = "menu"; // menu | playing | paused | result
  let matchType = "ai-rookie"; // ai-rookie | ai-hustler | ai-pro | 2p | trick
  let currentTrickIdx = 0;
  let balls = [];
  let bumpers = [];
  let particles = [];
  let floatingTexts = [];

  let turn = 1; // 1 = Player 1, 2 = Player 2 or AI
  let playerGroups = { 1: null, 2: null }; // "solids" | "stripes" | null
  let isBreakShot = true;
  let ballsMoving = false;
  let ballInHand = false;
  let shotCount = 0;
  let score = 0;
  let shotsLeft = 99;
  let turnPocketed = [];
  let firstHitNum = null;
  let aiTimer = 0;

  // Aiming & Spin
  let aimAngle = 0;
  let power = 0;
  let charging = false;
  let dragAiming = false;
  let dragStart = null;
  let spin = { x: 0, y: 0 }; // -1..1 each
  let keys = {};
  let touchState = { left: false, right: false, fine: false, shoot: false };
  let bannerText = "";
  let bannerTimer = 0;

  // DOM refs
  const elMode = document.getElementById("hud-mode");
  const elTurn = document.getElementById("hud-turn");
  const elScore = document.getElementById("hud-score");
  const elCredits = document.getElementById("hud-credits");
  const elShots = document.getElementById("hud-shots");
  const elGroup = document.getElementById("hud-group");
  const elPowerFill = document.getElementById("power-bar-fill");
  const elPowerPct = document.getElementById("power-pct");
  const elShotDock = document.getElementById("shot-dock");
  const elTouch = document.getElementById("touch-controls");
  const menuOverlay = document.getElementById("menu-overlay");
  const trickOverlay = document.getElementById("trick-overlay");
  const shopOverlay = document.getElementById("shop-overlay");
  const pauseOverlay = document.getElementById("pause-overlay");
  const resultOverlay = document.getElementById("result-overlay");

  function getCue() { return CUES.find(c => c.id === profile.cueId) || CUES[0]; }
  function getTable() { return TABLES.find(t => t.id === profile.tableId) || TABLES[0]; }
  function getCueBall() { return balls.find(b => b.num === 0); }

  function showBanner(msg, dur = 2.0) {
    bannerText = msg;
    bannerTimer = dur;
  }

  function addFloatText(x, y, text, color = "#00f0ff") {
    floatingTexts.push({ x, y, text, color, life: 1.2, maxLife: 1.2 });
  }

  function spawnParticles(x, y, color, count = 12, speed = 180) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        r: 2 + Math.random() * 3, color, life: 0.45 + Math.random() * 0.35, maxLife: 0.8
      });
    }
  }

  function makeBall(num, x, y) {
    return { num, x, y, vx: 0, vy: 0, pocketed: false, spinX: 0, spinY: 0 };
  }

  function setupClassicRack() {
    balls = [];
    bumpers = [];
    const cx = TBL.x + TBL.w * 0.26;
    const cy = TBL.y + TBL.h * 0.5;
    balls.push(makeBall(0, cx, cy));

    // Standard 8-ball triangle rack
    const apexX = TBL.x + TBL.w * 0.72;
    const apexY = TBL.y + TBL.h * 0.5;
    const order = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15];
    let idx = 0;
    const dx = BALL_R * 1.76;
    const dy = BALL_R * 2.04;
    for (let col = 0; col < 5; col++) {
      for (let row = 0; row <= col; row++) {
        const bx = apexX + col * dx;
        const by = apexY + (row - col / 2) * dy;
        balls.push(makeBall(order[idx++], bx, by));
      }
    }
    turn = 1;
    playerGroups = { 1: null, 2: null };
    isBreakShot = true;
    ballInHand = false;
    shotCount = 0;
    shotsLeft = 999;
    score = 0;
    aimAngle = 0;
    spin = { x: 0, y: 0 };
    drawSpinWidget();
    showBanner("BREAK SHOT! PLAYER 1", 2.0);
  }

  function setupTrickShot(idx) {
    currentTrickIdx = idx;
    const t = TRICK_SHOTS[idx];
    balls = [];
    bumpers = t.bumpers.map(([rx, ry, bw, bh]) => ({
      x: TBL.x + TBL.w * rx - bw / 2,
      y: TBL.y + TBL.h * ry - bh / 2,
      w: bw, h: bh
    }));
    balls.push(makeBall(0, TBL.x + TBL.w * t.cue[0], TBL.y + TBL.h * t.cue[1]));
    for (const [num, rx, ry] of t.targets) {
      balls.push(makeBall(num, TBL.x + TBL.w * rx, TBL.y + TBL.h * ry));
    }
    turn = 1;
    playerGroups = { 1: null, 2: null };
    isBreakShot = false;
    ballInHand = false;
    shotCount = 0;
    shotsLeft = t.maxShots;
    score = 0;
    const firstT = balls[1];
    aimAngle = firstT ? Math.atan2(firstT.y - balls[0].y, firstT.x - balls[0].x) : 0;
    spin = { x: 0, y: 0 };
    drawSpinWidget();
    showBanner("TRICK #" + t.id + ": " + t.name.toUpperCase(), 2.4);
  }

  function startMatch(type, trickIdx = 0) {
    window.BilliardsAudio.init();
    window.BilliardsAudio.play("ui_confirm", 0.7);
    matchType = type;
    mode = "playing";
    ballsMoving = false;
    charging = false;
    power = 0;
    aiTimer = 0;
    particles = [];
    floatingTexts = [];
    [menuOverlay, trickOverlay, shopOverlay, pauseOverlay, resultOverlay].forEach(o => o.classList.add("hidden"));
    elShotDock.classList.remove("hidden");
    elTouch.classList.remove("hidden");

    if (type === "trick") setupTrickShot(trickIdx);
    else setupClassicRack();
    updateHUD();
  }

  function updateHUD() {
    const labels = {
      "ai-rookie": "VS ROOKIE AI",
      "ai-hustler": "VS HUSTLER AI",
      "ai-pro": "VS CYBER PRO AI",
      "2p": "2P PASS & PLAY",
      "trick": "TRICK #" + (currentTrickIdx + 1) + " / 12"
    };
    elMode.textContent = labels[matchType] || "8-BALL";
    if (matchType === "trick") {
      elTurn.textContent = "SHOTS LEFT: " + shotsLeft;
    } else if (matchType === "2p") {
      elTurn.textContent = "PLAYER " + turn + (ballInHand ? " (BALL IN HAND)" : " TURN");
    } else {
      elTurn.textContent = (turn === 1 ? "YOUR TURN" : "AI THINKING...") + (ballInHand && turn === 1 ? " (BALL IN HAND)" : "");
    }
    elScore.textContent = String(score);
    elCredits.textContent = String(profile.credits);
    elShots.textContent = String(shotCount);
    const g = playerGroups[turn];
    elGroup.textContent = matchType === "trick" ? "TARGETS" : (g ? g.toUpperCase() : "OPEN");

    elPowerFill.style.height = Math.round(power * 100) + "%";
    elPowerPct.textContent = Math.round(power * 100) + "%";

    const clearedCount = Object.keys(profile.clearedTricks).length;
    const tp = document.getElementById("menu-trick-progress");
    if (tp) tp.textContent = clearedCount + " / 12 Cleared";
    const mc = document.getElementById("menu-career");
    if (mc) mc.textContent = "Wins: " + profile.wins + " • Credits: " + profile.credits + " • Best Streak: " + profile.bestStreak;
  }

  function isHumanTurn() {
    if (matchType === "trick" || matchType === "2p") return true;
    return turn === 1;
  }

  function executeShot(angle, pwr, spX, spY) {
    const cb = getCueBall();
    if (!cb || cb.pocketed || ballsMoving || ballInHand) return;
    const clampedPwr = Math.max(0.12, Math.min(1, pwr));
    const cue = getCue();
    const maxSpeed = 1280 * cue.powerMul;
    const speed = clampedPwr * maxSpeed;

    cb.vx = Math.cos(angle) * speed;
    cb.vy = Math.sin(angle) * speed;
    cb.spinX = spX;
    cb.spinY = spY;

    ballsMoving = true;
    turnPocketed = [];
    firstHitNum = null;
    shotCount++;
    if (matchType === "trick") shotsLeft = Math.max(0, shotsLeft - 1);
    power = 0;
    charging = false;

    if (isBreakShot) {
      window.BilliardsAudio.play("break", 0.9);
      spawnParticles(cb.x, cb.y, cue.color1, 16, 220);
    } else {
      window.BilliardsAudio.play("clack", 0.5 + clampedPwr * 0.45);
      spawnParticles(cb.x, cb.y, cue.color1, 8, 120);
    }
    updateHUD();
  }

  function stepPhysics(dt) {
    const SUB = 8;
    const sdt = dt / SUB;
    const friction = Math.pow(0.986, 60 * sdt);

    for (let s = 0; s < SUB; s++) {
      // Move & wall/bumper collisions
      for (const b of balls) {
        if (b.pocketed) continue;
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;
        b.vx *= friction;
        b.vy *= friction;
        b.spinX *= 0.992;
        b.spinY *= 0.992;

        // Check pockets first
        let dropped = false;
        for (const p of POCKETS) {
          const dx = b.x - p.x, dy = b.y - p.y;
          if (dx * dx + dy * dy < (POCKET_R - 2) * (POCKET_R - 2)) {
            b.pocketed = true;
            b.vx = 0; b.vy = 0;
            turnPocketed.push(b.num);
            window.BilliardsAudio.play(b.num === 0 ? "foul" : "pocket", 0.85);
            spawnParticles(p.x, p.y, b.num === 0 ? "#ff2b78" : BALL_COLORS[b.num], 18, 200);
            if (b.num !== 0) {
              score += (b.num === 8 ? 250 : 100);
              addFloatText(p.x, p.y - 12, b.num === 8 ? "+250 8-BALL!" : "+100 #" + b.num, BALL_COLORS[b.num]);
            } else {
              addFloatText(p.x, p.y - 12, "SCRATCH!", "#ff2b78");
            }
            dropped = true;
            break;
          }
        }
        if (dropped) continue;

        // Cushion rebounds with English spin deflection
        const nearPocketX = (Math.abs(b.x - TBL.x) < 28 || Math.abs(b.x - (TBL.x + TBL.w)) < 28 || Math.abs(b.x - (TBL.x + TBL.w / 2)) < 24);
        const nearPocketY = (Math.abs(b.y - TBL.y) < 28 || Math.abs(b.y - (TBL.y + TBL.h)) < 28);
        if (!nearPocketX || !nearPocketY) {
          if (b.x - BALL_R < TBL.x) {
            b.x = TBL.x + BALL_R;
            b.vx = Math.abs(b.vx) * 0.84;
            if (b.num === 0) b.vy += b.spinX * 140;
            window.BilliardsAudio.play("clack", Math.min(0.6, Math.hypot(b.vx, b.vy) / 900));
          } else if (b.x + BALL_R > TBL.x + TBL.w) {
            b.x = TBL.x + TBL.w - BALL_R;
            b.vx = -Math.abs(b.vx) * 0.84;
            if (b.num === 0) b.vy -= b.spinX * 140;
            window.BilliardsAudio.play("clack", Math.min(0.6, Math.hypot(b.vx, b.vy) / 900));
          }
          if (b.y - BALL_R < TBL.y) {
            b.y = TBL.y + BALL_R;
            b.vy = Math.abs(b.vy) * 0.84;
            if (b.num === 0) b.vx -= b.spinX * 140;
            window.BilliardsAudio.play("clack", Math.min(0.6, Math.hypot(b.vx, b.vy) / 900));
          } else if (b.y + BALL_R > TBL.y + TBL.h) {
            b.y = TBL.y + TBL.h - BALL_R;
            b.vy = -Math.abs(b.vy) * 0.84;
            if (b.num === 0) b.vx += b.spinX * 140;
            window.BilliardsAudio.play("clack", Math.min(0.6, Math.hypot(b.vx, b.vy) / 900));
          }
        }

        // Trick-shot obstacle bumpers
        for (const bmp of bumpers) {
          const cx = Math.max(bmp.x, Math.min(b.x, bmp.x + bmp.w));
          const cy = Math.max(bmp.y, Math.min(b.y, bmp.y + bmp.h));
          const dx = b.x - cx, dy = b.y - cy;
          const dist = Math.hypot(dx, dy);
          if (dist < BALL_R && dist > 0.0001) {
            const nx = dx / dist, ny = dy / dist;
            b.x += nx * (BALL_R - dist);
            b.y += ny * (BALL_R - dist);
            const dot = b.vx * nx + b.vy * ny;
            if (dot < 0) {
              b.vx -= 1.88 * dot * nx;
              b.vy -= 1.88 * dot * ny;
              window.BilliardsAudio.play("clack", 0.55);
              spawnParticles(cx, cy, "#ff2bd6", 5, 110);
            }
          }
        }
      }

      // Elastic ball-to-ball collisions
      for (let i = 0; i < balls.length; i++) {
        const a = balls[i];
        if (a.pocketed) continue;
        for (let j = i + 1; j < balls.length; j++) {
          const b = balls[j];
          if (b.pocketed) continue;
          const dx = b.x - a.x, dy = b.y - a.y;
          const distSq = dx * dx + dy * dy;
          const minD = BALL_R * 2;
          if (distSq < minD * minD && distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const nx = dx / dist, ny = dy / dist;
            const overlap = (minD - dist) * 0.51;
            a.x -= nx * overlap; a.y -= ny * overlap;
            b.x += nx * overlap; b.y += ny * overlap;

            const dvx = a.vx - b.vx, dvy = a.vy - b.vy;
            const impact = dvx * nx + dvy * ny;
            if (impact > 0) {
              const rest = 0.94;
              const imp = impact * rest;
              a.vx -= imp * nx; a.vy -= imp * ny;
              b.vx += imp * nx; b.vy += imp * ny;

              // Track first hit & apply follow/draw spin on cue ball
              if (a.num === 0 || b.num === 0) {
                const cb = a.num === 0 ? a : b;
                const ob = a.num === 0 ? b : a;
                if (firstHitNum === null) {
                  firstHitNum = ob.num;
                  // Topspin (spinY < 0) pushes cue ball forward; Backspin (spinY > 0) pulls back
                  const dirX = a.num === 0 ? nx : -nx;
                  const dirY = a.num === 0 ? ny : -ny;
                  cb.vx += dirX * (-cb.spinY) * imp * 0.42;
                  cb.vy += dirY * (-cb.spinY) * imp * 0.42;
                  cb.spinY *= 0.2;
                }
              }
              if (impact > 35) {
                window.BilliardsAudio.play("clack", Math.min(0.85, impact / 650));
                spawnParticles((a.x + b.x) / 2, (a.y + b.y) / 2, "#ffffff", 4, 90);
              }
            }
          }
        }
      }
    }

    // Check if all balls stopped
    let anyMoving = false;
    for (const b of balls) {
      if (b.pocketed) continue;
      if (Math.hypot(b.vx, b.vy) < 8) {
        b.vx = 0; b.vy = 0;
      } else {
        anyMoving = true;
      }
    }

    if (!anyMoving && ballsMoving) {
      ballsMoving = false;
      resolveTurn();
    }
  }

  function groupOf(num) {
    if (num >= 1 && num <= 7) return "solids";
    if (num >= 9 && num <= 15) return "stripes";
    return null;
  }

  function remainingInGroup(group) {
    return balls.filter(b => !b.pocketed && groupOf(b.num) === group).length;
  }

  function finishMatch(won, title, desc, creditReward) {
    mode = "result";
    if (won) {
      profile.credits += creditReward;
      if (matchType !== "2p") {
        profile.wins++;
        profile.streak++;
        if (profile.streak > profile.bestStreak) profile.bestStreak = profile.streak;
      }
      if (matchType === "trick") {
        const stars = shotsLeft >= 1 ? 3 : 2;
        profile.clearedTricks[currentTrickIdx + 1] = Math.max(profile.clearedTricks[currentTrickIdx + 1] || 0, stars);
      }
      saveProfile();
      window.BilliardsAudio.play("victory", 0.85);
    } else {
      if (matchType !== "2p") profile.streak = 0;
      saveProfile();
      window.BilliardsAudio.play("gameover", 0.8);
    }
    updateHUD();
    document.getElementById("res-badge").textContent = matchType === "trick" ? "TRICK SHOT #" + (currentTrickIdx + 1) : "MATCH COMPLETE";
    document.getElementById("res-title").textContent = title;
    document.getElementById("res-desc").textContent = desc;
    document.getElementById("res-stats").textContent =
      "Score: " + score + "  •  Shots: " + shotCount + (won ? "  •  +" + creditReward + " Credits" : "");
    document.getElementById("btn-res-next").textContent =
      (matchType === "trick" && won && currentTrickIdx < TRICK_SHOTS.length - 1) ? "NEXT TRICK SHOT" : "PLAY AGAIN";
    resultOverlay.classList.remove("hidden");
  }

  function resolveTurn() {
    const scratched = turnPocketed.includes(0);
    const eightPocketed = turnPocketed.includes(8);
    const nonCuePocketed = turnPocketed.filter(n => n !== 0 && n !== 8);

    // Trick shot mode resolution
    if (matchType === "trick") {
      const remainingTargets = balls.filter(b => b.num !== 0 && !b.pocketed).length;
      if (scratched) {
        finishMatch(false, "SCRATCH FOUL", "The cue ball dropped into a pocket!", 0);
        return;
      }
      if (remainingTargets === 0) {
        const bonus = 60 + currentTrickIdx * 15;
        finishMatch(true, "TRICK CLEARED!", "Precision neon execution!", bonus);
        return;
      }
      if (shotsLeft <= 0) {
        finishMatch(false, "OUT OF SHOTS", remainingTargets + " target(s) still on the table.", 0);
        return;
      }
      updateHUD();
      return;
    }

    // Classic 8-ball rules
    const other = turn === 1 ? 2 : 1;
    const myGroup = playerGroups[turn];
    const myRemBefore = myGroup ? remainingInGroup(myGroup) + nonCuePocketed.filter(n => groupOf(n) === myGroup).length : 7;

    if (eightPocketed) {
      const legalEight = myGroup && myRemBefore === 0 && !scratched;
      if (legalEight) {
        const winner = turn;
        const reward = matchType === "ai-pro" ? 180 : matchType === "ai-hustler" ? 120 : 80;
        const won = (matchType === "2p") ? true : (winner === 1);
        const title = matchType === "2p" ? ("PLAYER " + winner + " WINS!") : (winner === 1 ? "VICTORY!" : "AI WINS!");
        finishMatch(won, title, "Clean 8-Ball sink for the match!", won ? reward : 0);
      } else {
        const winner = other;
        const won = (matchType === "2p") ? true : (winner === 1);
        const title = matchType === "2p" ? ("PLAYER " + winner + " WINS!") : (winner === 1 ? "VICTORY! (AI FOUL)" : "DEFEAT! (8-BALL FOUL)");
        finishMatch(won, title, scratched ? "Scratched on the 8-Ball!" : "8-Ball pocketed too early!", won ? 60 : 0);
      }
      return;
    }

    // Group assignment on first legal pocket after break
    if (!isBreakShot && !playerGroups[1] && nonCuePocketed.length > 0 && !scratched) {
      const g = groupOf(nonCuePocketed[0]);
      if (g) {
        playerGroups[turn] = g;
        playerGroups[other] = g === "solids" ? "stripes" : "solids";
        showBanner((turn === 1 ? "PLAYER 1" : (matchType === "2p" ? "PLAYER 2" : "AI")) + " IS " + g.toUpperCase() + "!", 2.2);
      }
    }
    isBreakShot = false;

    // Foul check
    let foul = scratched || firstHitNum === null;
    if (!foul && playerGroups[turn]) {
      const need8 = remainingInGroup(playerGroups[turn]) === 0 && !nonCuePocketed.some(n => groupOf(n) === playerGroups[turn]);
      if (need8 && firstHitNum !== 8) foul = true;
      else if (!need8 && groupOf(firstHitNum) !== playerGroups[turn]) foul = true;
    }

    if (scratched) {
      const cb = getCueBall();
      cb.pocketed = false;
      cb.x = TBL.x + TBL.w * 0.25;
      cb.y = TBL.y + TBL.h * 0.5;
      cb.vx = 0; cb.vy = 0;
    }

    const scoredOwn = playerGroups[turn]
      ? nonCuePocketed.some(n => groupOf(n) === playerGroups[turn])
      : nonCuePocketed.length > 0;

    if (foul) {
      turn = other;
      ballInHand = true;
      showBanner("FOUL! BALL IN HAND", 2.0);
      window.BilliardsAudio.play("foul", 0.7);
    } else if (!scoredOwn) {
      turn = other;
      ballInHand = false;
      showBanner(matchType === "2p" ? ("PLAYER " + turn + " TURN") : (turn === 1 ? "YOUR TURN" : "AI TURN"), 1.5);
    } else {
      ballInHand = false;
      showBanner("NICE SHOT! SHOOT AGAIN", 1.5);
    }

    if (!isHumanTurn()) {
      aiTimer = 0.85;
    }
    updateHUD();
  }

  function runAI() {
    const cb = getCueBall();
    if (!cb || cb.pocketed) return;
    if (ballInHand) {
      // AI places cue ball safely
      cb.x = TBL.x + TBL.w * 0.26;
      cb.y = TBL.y + TBL.h * (0.3 + Math.random() * 0.4);
      ballInHand = false;
    }

    const myGroup = playerGroups[2];
    const need8 = myGroup && remainingInGroup(myGroup) === 0;
    const candidates = balls.filter(b => {
      if (b.pocketed || b.num === 0) return false;
      if (need8) return b.num === 8;
      if (myGroup) return groupOf(b.num) === myGroup;
      return b.num !== 8;
    });

    let bestShot = null;
    for (const target of candidates) {
      for (const p of POCKETS) {
        const toP = Math.atan2(p.y - target.y, p.x - target.x);
        const ghostX = target.x - Math.cos(toP) * (BALL_R * 2);
        const ghostY = target.y - Math.sin(toP) * (BALL_R * 2);
        const shotAngle = Math.atan2(ghostY - cb.y, ghostX - cb.x);
        const align = Math.cos(shotAngle - toP);
        if (align < 0.22) continue;
        const dist = Math.hypot(ghostX - cb.x, ghostY - cb.y) + Math.hypot(p.x - target.x, p.y - target.y);
        const quality = align * 1.4 - dist / 1400;
        if (!bestShot || quality > bestShot.quality) {
          bestShot = { angle: shotAngle, quality, power: Math.min(0.88, Math.max(0.35, dist / 900)) };
        }
      }
    }

    const spread = matchType === "ai-pro" ? 0.012 : matchType === "ai-hustler" ? 0.045 : 0.095;
    let angle, pwr;
    if (bestShot) {
      angle = bestShot.angle + (Math.random() - 0.5) * spread * 2;
      pwr = bestShot.power;
    } else if (candidates.length > 0) {
      const t = candidates[0];
      angle = Math.atan2(t.y - cb.y, t.x - cb.x) + (Math.random() - 0.5) * spread;
      pwr = 0.55;
    } else {
      angle = 0; pwr = 0.5;
    }
    aimAngle = angle;
    executeShot(angle, pwr, 0, 0);
  }

  // Raycast for ghost-ball aim guide
  function computeAimGuide(cb, angle) {
    const dx = Math.cos(angle), dy = Math.sin(angle);
    let bestT = 1400;
    let hitBall = null;

    // Wall intersection
    if (dx > 0.0001) bestT = Math.min(bestT, (TBL.x + TBL.w - BALL_R - cb.x) / dx);
    if (dx < -0.0001) bestT = Math.min(bestT, (TBL.x + BALL_R - cb.x) / dx);
    if (dy > 0.0001) bestT = Math.min(bestT, (TBL.y + TBL.h - BALL_R - cb.y) / dy);
    if (dy < -0.0001) bestT = Math.min(bestT, (TBL.y + BALL_R - cb.y) / dy);

    // Ball intersections
    const minD = BALL_R * 2;
    for (const b of balls) {
      if (b.pocketed || b.num === 0) continue;
      const fx = cb.x - b.x, fy = cb.y - b.y;
      const proj = fx * dx + fy * dy;
      if (proj > 0) continue;
      const c = fx * fx + fy * fy - minD * minD;
      const disc = proj * proj - c;
      if (disc >= 0) {
        const t = -proj - Math.sqrt(disc);
        if (t > 0 && t < bestT) {
          bestT = t;
          hitBall = b;
        }
      }
    }
    return {
      gx: cb.x + dx * bestT,
      gy: cb.y + dy * bestT,
      hitBall
    };
  }

  // Rendering
  function render() {
    const tbl = getTable();
    const cue = getCue();
    ctx.clearRect(0, 0, W, H);

    // Ambient neon floor grid
    ctx.fillStyle = "#050814";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(0, 240, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Outer table frame
    const pad = 34;
    ctx.save();
    ctx.shadowColor = tbl.rail;
    ctx.shadowBlur = 24;
    ctx.fillStyle = tbl.trim;
    ctx.strokeStyle = tbl.rail;
    ctx.lineWidth = 3;
    roundRect(ctx, TBL.x - pad, TBL.y - pad, TBL.w + pad * 2, TBL.h + pad * 2, 22);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Felt surface
    const grad = ctx.createRadialGradient(TBL.x + TBL.w / 2, TBL.y + TBL.h / 2, 40, TBL.x + TBL.w / 2, TBL.y + TBL.h / 2, TBL.w * 0.65);
    grad.addColorStop(0, tbl.felt1);
    grad.addColorStop(1, tbl.felt2);
    ctx.fillStyle = grad;
    ctx.fillRect(TBL.x, TBL.y, TBL.w, TBL.h);

    // Subtle table markings (head string & foot spot)
    ctx.strokeStyle = "rgba(255,255,255,0.09)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(TBL.x + TBL.w * 0.26, TBL.y + 8);
    ctx.lineTo(TBL.x + TBL.w * 0.26, TBL.y + TBL.h - 8);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath(); ctx.arc(TBL.x + TBL.w * 0.72, TBL.y + TBL.h * 0.5, 4, 0, Math.PI * 2); ctx.fill();

    // Inner neon rail glow
    ctx.strokeStyle = tbl.rail;
    ctx.lineWidth = 2;
    ctx.strokeRect(TBL.x, TBL.y, TBL.w, TBL.h);

    // Rail diamond sights
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    for (let i = 1; i <= 7; i++) {
      if (i === 4) continue;
      const sx = TBL.x + (TBL.w / 8) * i;
      ctx.beginPath(); ctx.arc(sx, TBL.y - pad / 2, 3, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(sx, TBL.y + TBL.h + pad / 2, 3, 0, Math.PI * 2); ctx.fill();
    }

    // Pockets
    for (const p of POCKETS) {
      ctx.save();
      ctx.fillStyle = "#02040a";
      ctx.strokeStyle = tbl.rail;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = tbl.rail;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(p.x, p.y, POCKET_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Trick-shot bumpers
    for (const bmp of bumpers) {
      ctx.save();
      ctx.fillStyle = "rgba(255, 43, 214, 0.24)";
      ctx.strokeStyle = "#ff2bd6";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "#ff2bd6";
      ctx.shadowBlur = 14;
      roundRect(ctx, bmp.x, bmp.y, bmp.w, bmp.h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Remaining balls tray on bottom left
    drawBallTray();

    // Aim guide & ghost ball when human can shoot
    const cb = getCueBall();
    if (mode === "playing" && cb && !cb.pocketed && !ballsMoving && !ballInHand && isHumanTurn()) {
      const guide = computeAimGuide(cb, aimAngle);
      ctx.save();
      ctx.strokeStyle = "rgba(0, 240, 255, 0.55)";
      ctx.setLineDash([7, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cb.x, cb.y);
      ctx.lineTo(guide.gx, guide.gy);
      ctx.stroke();
      ctx.setLineDash([]);

      // Ghost ball circle
      ctx.strokeStyle = cue.color1;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(guide.gx, guide.gy, BALL_R, 0, Math.PI * 2);
      ctx.stroke();

      // Target ball deflection vector
      if (guide.hitBall) {
        const tx = guide.hitBall.x - guide.gx;
        const ty = guide.hitBall.y - guide.gy;
        const td = Math.hypot(tx, ty) || 1;
        ctx.strokeStyle = "#ffe600";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(guide.hitBall.x, guide.hitBall.y);
        ctx.lineTo(guide.hitBall.x + (tx / td) * 115, guide.hitBall.y + (ty / td) * 115);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Balls
    for (const b of balls) {
      if (b.pocketed) continue;
      drawBall(b);
    }

    // Cue stick
    if (mode === "playing" && cb && !cb.pocketed && !ballsMoving && !ballInHand && isHumanTurn()) {
      drawCueStick(cb, cue);
    }

    // Ball-in-hand ring
    if (mode === "playing" && ballInHand && cb && isHumanTurn()) {
      ctx.save();
      ctx.strokeStyle = "#00ff9d";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.arc(cb.x, cb.y, BALL_R + 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating score texts
    for (const ft of floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    // Top banner
    if (bannerTimer > 0 && bannerText) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, bannerTimer * 1.4);
      ctx.font = "800 20px system-ui, sans-serif";
      ctx.textAlign = "center";
      const tw = ctx.measureText(bannerText).width + 44;
      ctx.fillStyle = "rgba(6, 12, 28, 0.88)";
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 2;
      roundRect(ctx, (W - tw) / 2, 18, tw, 40, 20);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.fillText(bannerText, W / 2, 44);
      ctx.restore();
    }
  }

  function drawBall(b) {
    ctx.save();
    // Soft shadow
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath(); ctx.arc(b.x + 3, b.y + 4, BALL_R, 0, Math.PI * 2); ctx.fill();

    const col = BALL_COLORS[b.num] || "#ffffff";
    const isStripe = b.num >= 9 && b.num <= 15;

    ctx.beginPath();
    ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2);
    ctx.fillStyle = isStripe ? "#f4f8ff" : col;
    ctx.shadowColor = b.num === 8 ? "#ff2bd6" : col;
    ctx.shadowBlur = b.num === 0 ? 12 : 10;
    ctx.fill();

    if (isStripe) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = col;
      ctx.fillRect(b.x - BALL_R, b.y - BALL_R * 0.48, BALL_R * 2, BALL_R * 0.96);
      ctx.restore();
    }

    if (b.num !== 0) {
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(b.x, b.y, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#090d18";
      ctx.font = "800 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(b.num), b.x, b.y + 0.5);
    }

    // Specular highlight
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    ctx.beginPath();
    ctx.arc(b.x - 4.5, b.y - 4.5, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawCueStick(cb, cue) {
    const pull = 22 + power * 95;
    const len = 250;
    ctx.save();
    ctx.translate(cb.x, cb.y);
    ctx.rotate(aimAngle + Math.PI);
    const g = ctx.createLinearGradient(pull, 0, pull + len, 0);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.06, cue.color1);
    g.addColorStop(0.65, cue.color2);
    g.addColorStop(1, "#0b0f1c");
    ctx.strokeStyle = g;
    ctx.lineCap = "round";
    ctx.lineWidth = 7;
    ctx.shadowColor = cue.color1;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(pull, 0);
    ctx.lineTo(pull + len, 0);
    ctx.stroke();
    ctx.restore();
  }

  function drawBallTray() {
    const y = TBL.y + TBL.h + 52;
    const pocketedBalls = balls.filter(b => b.pocketed && b.num !== 0);
    ctx.fillStyle = "rgba(10, 18, 36, 0.85)";
    ctx.strokeStyle = "rgba(0, 240, 255, 0.3)";
    ctx.lineWidth = 1.5;
    roundRect(ctx, TBL.x, y - 16, 420, 32, 16);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#7ea6c8";
    ctx.font = "700 10px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("POCKETED:", TBL.x + 14, y);
    pocketedBalls.forEach((b, idx) => {
      const bx = TBL.x + 92 + idx * 21;
      ctx.fillStyle = BALL_COLORS[b.num];
      ctx.beginPath(); ctx.arc(bx, y, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#080c16";
      ctx.font = "800 8px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(String(b.num), bx, y + 0.5);
    });
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  // Spin widget rendering & input
  function drawSpinWidget() {
    const sw = spinCanvas.width, sh = spinCanvas.height, r = sw / 2 - 4;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#eaf6ff";
    sctx.beginPath(); sctx.arc(sw / 2, sh / 2, r, 0, Math.PI * 2); sctx.fill();
    sctx.strokeStyle = "#00f0ff"; sctx.lineWidth = 2; sctx.stroke();
    sctx.strokeStyle = "rgba(0,0,0,0.18)"; sctx.lineWidth = 1;
    sctx.beginPath(); sctx.moveTo(sw / 2, 6); sctx.lineTo(sw / 2, sh - 6); sctx.stroke();
    sctx.beginPath(); sctx.moveTo(6, sh / 2); sctx.lineTo(sw - 6, sh / 2); sctx.stroke();

    const px = sw / 2 + spin.x * (r - 8);
    const py = sh / 2 + spin.y * (r - 8);
    sctx.fillStyle = "#ff2bd6";
    sctx.beginPath(); sctx.arc(px, py, 6, 0, Math.PI * 2); sctx.fill();
  }
  drawSpinWidget();

  function setSpinFromEvent(e) {
    const rect = spinCanvas.getBoundingClientRect();
    const cx = (e.clientX - rect.left) / rect.width * 2 - 1;
    const cy = (e.clientY - rect.top) / rect.height * 2 - 1;
    const d = Math.hypot(cx, cy);
    spin.x = d > 0.85 ? (cx / d) * 0.85 : cx;
    spin.y = d > 0.85 ? (cy / d) * 0.85 : cy;
    drawSpinWidget();
  }
  let spinDrag = false;
  spinCanvas.addEventListener("pointerdown", (e) => { spinDrag = true; setSpinFromEvent(e); });
  window.addEventListener("pointermove", (e) => { if (spinDrag) setSpinFromEvent(e); });
  window.addEventListener("pointerup", () => { spinDrag = false; });
  document.getElementById("btn-reset-spin").addEventListener("click", () => { spin = { x: 0, y: 0 }; drawSpinWidget(); });

  // Canvas pointer controls (Aim + Drag-back to shoot / Ball-in-hand)
  function canvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (W / rect.width),
      y: (e.clientY - rect.top) * (H / rect.height)
    };
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (mode !== "playing" || ballsMoving || !isHumanTurn()) return;
    window.BilliardsAudio.init();
    const pt = canvasCoords(e);
    const cb = getCueBall();
    if (!cb) return;
    if (ballInHand) {
      cb.x = Math.max(TBL.x + BALL_R + 4, Math.min(TBL.x + TBL.w - BALL_R - 4, pt.x));
      cb.y = Math.max(TBL.y + BALL_R + 4, Math.min(TBL.y + TBL.h - BALL_R - 4, pt.y));
      ballInHand = false;
      updateHUD();
      return;
    }
    dragAiming = true;
    dragStart = pt;
    aimAngle = Math.atan2(pt.y - cb.y, pt.x - cb.x);
    power = 0.15;
    updateHUD();
  });

  window.addEventListener("pointermove", (e) => {
    if (mode !== "playing" || ballsMoving || !isHumanTurn()) return;
    const pt = canvasCoords(e);
    const cb = getCueBall();
    if (!cb) return;
    if (ballInHand) {
      cb.x = Math.max(TBL.x + BALL_R + 4, Math.min(TBL.x + TBL.w - BALL_R - 4, pt.x));
      cb.y = Math.max(TBL.y + BALL_R + 4, Math.min(TBL.y + TBL.h - BALL_R - 4, pt.y));
      return;
    }
    if (dragAiming && dragStart) {
      // Pull away from aim direction to charge power
      const dx = pt.x - dragStart.x;
      const dy = pt.y - dragStart.y;
      const pull = Math.hypot(dx, dy);
      power = Math.max(0.15, Math.min(1, pull / 160));
      updateHUD();
    } else {
      aimAngle = Math.atan2(pt.y - cb.y, pt.x - cb.x);
    }
  });

  window.addEventListener("pointerup", () => {
    if (dragAiming) {
      dragAiming = false;
      if (mode === "playing" && !ballsMoving && !ballInHand && isHumanTurn() && power >= 0.12) {
        executeShot(aimAngle, power, spin.x, spin.y);
      }
      dragStart = null;
    }
  });

  // Keyboard controls
  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.code === "KeyM") {
      const m = window.BilliardsAudio.toggleMute();
      document.getElementById("btn-mute").textContent = m ? "SFX OFF" : "SFX ON";
    } else if (e.code === "KeyP" || e.code === "Escape") {
      if (mode === "playing") {
        mode = "paused";
        pauseOverlay.classList.remove("hidden");
      } else if (mode === "paused") {
        mode = "playing";
        pauseOverlay.classList.add("hidden");
      }
    } else if (e.code === "Space" && mode === "playing" && !ballsMoving && isHumanTurn()) {
      e.preventDefault();
      if (ballInHand) {
        ballInHand = false;
        updateHUD();
      } else if (!charging) {
        charging = true;
        power = 0.18;
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
    if (e.code === "Space" && charging && mode === "playing" && !ballsMoving && isHumanTurn()) {
      e.preventDefault();
      executeShot(aimAngle, power, spin.x, spin.y);
    }
  });
  window.addEventListener("blur", () => { for (const key of Object.keys(keys)) keys[key] = false; charging = false; });

  // Touch buttons
  function bindTouch(id, key) {
    const el = document.getElementById(id);
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      touchState[key] = true;
      el.classList.add("active");
      if (key === "shoot" && mode === "playing" && !ballsMoving && isHumanTurn()) {
        if (ballInHand) { ballInHand = false; updateHUD(); }
        else { charging = true; power = 0.18; }
      }
    });
    const end = () => {
      if (key === "shoot" && touchState.shoot && charging && mode === "playing" && !ballsMoving && isHumanTurn()) {
        executeShot(aimAngle, power, spin.x, spin.y);
      }
      touchState[key] = false;
      el.classList.remove("active");
    };
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
  }
  bindTouch("t-left", "left");
  bindTouch("t-right", "right");
  bindTouch("t-fine", "fine");
  bindTouch("t-shoot", "shoot");

  // Menus & Shop UI
  function openTricks() {
    window.BilliardsAudio.play("ui_click", 0.6);
    const grid = document.getElementById("trick-grid");
    grid.innerHTML = "";
    TRICK_SHOTS.forEach((t, i) => {
      const stars = profile.clearedTricks[t.id] || 0;
      const card = document.createElement("div");
      card.className = "trick-card" + (stars ? " cleared" : "");
      card.innerHTML = "<strong>#" + t.id + " " + t.name + "</strong><span>" + t.desc + "</span><div class='stars'>" +
        (stars ? "★".repeat(stars) + " CLEARED" : "Par: " + t.maxShots + " shot" + (t.maxShots > 1 ? "s" : "")) + "</div>";
      card.addEventListener("click", () => startMatch("trick", i));
      grid.appendChild(card);
    });
    trickOverlay.classList.remove("hidden");
  }

  function openShop() {
    window.BilliardsAudio.play("ui_click", 0.6);
    document.getElementById("shop-credits-lbl").textContent = "(" + profile.credits + " Credits)";
    const cuesEl = document.getElementById("shop-cues");
    const tablesEl = document.getElementById("shop-tables");
    cuesEl.innerHTML = "";
    tablesEl.innerHTML = "";

    CUES.forEach(c => {
      const owned = profile.unlockedCues.includes(c.id);
      const eq = profile.cueId === c.id;
      const card = document.createElement("div");
      card.className = "shop-card" + (eq ? " equipped" : "");
      card.innerHTML = "<div class='swatch' style='background:linear-gradient(90deg," + c.color1 + "," + c.color2 + ")'></div>" +
        "<strong>" + c.name + "</strong><span>" + c.desc + "</span>" +
        "<button class='mini-btn'>" + (eq ? "EQUIPPED" : owned ? "EQUIP" : "BUY (" + c.cost + ")") + "</button>";
      card.querySelector("button").addEventListener("click", () => {
        if (owned) { profile.cueId = c.id; window.BilliardsAudio.play("ui_confirm", 0.7); }
        else if (profile.credits >= c.cost) {
          profile.credits -= c.cost; profile.unlockedCues.push(c.id); profile.cueId = c.id;
          window.BilliardsAudio.play("unlock", 0.85);
        } else { window.BilliardsAudio.play("foul", 0.5); return; }
        saveProfile(); updateHUD(); openShop();
      });
      cuesEl.appendChild(card);
    });

    TABLES.forEach(t => {
      const owned = profile.unlockedTables.includes(t.id);
      const eq = profile.tableId === t.id;
      const card = document.createElement("div");
      card.className = "shop-card" + (eq ? " equipped" : "");
      card.innerHTML = "<div class='swatch' style='background:linear-gradient(90deg," + t.felt1 + "," + t.rail + ")'></div>" +
        "<strong>" + t.name + "</strong><span>Neon Rail Table</span>" +
        "<button class='mini-btn'>" + (eq ? "EQUIPPED" : owned ? "EQUIP" : "BUY (" + t.cost + ")") + "</button>";
      card.querySelector("button").addEventListener("click", () => {
        if (owned) { profile.tableId = t.id; window.BilliardsAudio.play("ui_confirm", 0.7); }
        else if (profile.credits >= t.cost) {
          profile.credits -= t.cost; profile.unlockedTables.push(t.id); profile.tableId = t.id;
          window.BilliardsAudio.play("unlock", 0.85);
        } else { window.BilliardsAudio.play("foul", 0.5); return; }
        saveProfile(); updateHUD(); openShop();
      });
      tablesEl.appendChild(card);
    });
    shopOverlay.classList.remove("hidden");
  }

  document.querySelectorAll("[data-action]").forEach(btn => {
    btn.addEventListener("click", () => {
      const act = btn.getAttribute("data-action");
      if (act === "tricks") openTricks();
      else if (act === "shop") openShop();
      else startMatch(act);
    });
  });

  document.getElementById("btn-shop").addEventListener("click", openShop);
  document.getElementById("btn-close-shop").addEventListener("click", () => shopOverlay.classList.add("hidden"));
  document.getElementById("btn-close-tricks").addEventListener("click", () => trickOverlay.classList.add("hidden"));
  document.getElementById("btn-mute").addEventListener("click", () => {
    const m = window.BilliardsAudio.toggleMute();
    document.getElementById("btn-mute").textContent = m ? "SFX OFF" : "SFX ON";
  });
  document.getElementById("btn-pause").addEventListener("click", () => {
    if (mode === "playing") { mode = "paused"; pauseOverlay.classList.remove("hidden"); }
    else if (mode === "paused") { mode = "playing"; pauseOverlay.classList.add("hidden"); }
  });
  document.getElementById("btn-resume").addEventListener("click", () => { mode = "playing"; pauseOverlay.classList.add("hidden"); });
  document.getElementById("btn-restart").addEventListener("click", () => startMatch(matchType, currentTrickIdx));
  document.getElementById("btn-to-menu").addEventListener("click", () => {
    mode = "menu";
    pauseOverlay.classList.add("hidden");
    elShotDock.classList.add("hidden");
    elTouch.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
    updateHUD();
  });
  document.getElementById("btn-res-menu").addEventListener("click", () => {
    mode = "menu";
    resultOverlay.classList.add("hidden");
    elShotDock.classList.add("hidden");
    elTouch.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
    updateHUD();
  });
  document.getElementById("btn-res-next").addEventListener("click", () => {
    if (matchType === "trick" && profile.clearedTricks[currentTrickIdx + 1] && currentTrickIdx < TRICK_SHOTS.length - 1) {
      startMatch("trick", currentTrickIdx + 1);
    } else {
      startMatch(matchType, currentTrickIdx);
    }
  });

  // Main loop
  let lastT = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;

    if (mode === "playing") {
      // Keyboard / Touch aiming
      if (!ballsMoving && isHumanTurn()) {
        const fine = keys.ShiftLeft || keys.ShiftRight || touchState.fine;
        const rotSpeed = fine ? 0.45 : 1.75;
        if (keys.KeyA || keys.ArrowLeft || touchState.left) aimAngle -= rotSpeed * dt;
        if (keys.KeyD || keys.ArrowRight || touchState.right) aimAngle += rotSpeed * dt;

        if (ballInHand) {
          const cb = getCueBall();
          if (cb) {
            const mv = 260 * dt;
            if (keys.KeyW || keys.ArrowUp) cb.y = Math.max(TBL.y + BALL_R + 4, cb.y - mv);
            if (keys.KeyS || keys.ArrowDown) cb.y = Math.min(TBL.y + TBL.h - BALL_R - 4, cb.y + mv);
            if (keys.KeyA || keys.ArrowLeft) cb.x = Math.max(TBL.x + BALL_R + 4, cb.x - mv);
            if (keys.KeyD || keys.ArrowRight) cb.x = Math.min(TBL.x + TBL.w - BALL_R - 4, cb.x + mv);
          }
        }

        if (charging) {
          power = Math.min(1, power + 0.85 * dt);
          updateHUD();
        }
      }

      if (ballsMoving) {
        stepPhysics(dt);
      } else if (!isHumanTurn() && aiTimer > 0) {
        aiTimer -= dt;
        if (aiTimer <= 0) runAI();
      }

      if (bannerTimer > 0) bannerTimer = Math.max(0, bannerTimer - dt);
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.vx *= 0.94; p.vy *= 0.94;
        p.life -= dt;
        if (p.life <= 0) particles.splice(i, 1);
      }
      for (let i = floatingTexts.length - 1; i >= 0; i--) {
        const ft = floatingTexts[i];
        ft.y -= 28 * dt; ft.life -= dt;
        if (ft.life <= 0) floatingTexts.splice(i, 1);
      }
    }

    render();
    requestAnimationFrame(loop);
  }

  // Render an attractive background rack on the menu screen
  setupClassicRack();
  mode = "menu";
  updateHUD();
  requestAnimationFrame(loop);
})();
