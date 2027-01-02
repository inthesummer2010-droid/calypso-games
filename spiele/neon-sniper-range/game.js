(() => {
  "use strict";

  const W = 1280;
  const H = 720;
  const STORAGE_KEY = "calypso_neon_sniper_v1";

  const RIFLES = [
    {
      id: "mk1",
      name: "MK-1 Pulse Carbine",
      tier: "STANDARD ISSUE",
      cost: 0,
      zoom: 1.65,
      mag: 6,
      reloadTime: 1.45,
      swayMult: 1.0,
      windMult: 1.0,
      dropMult: 1.0,
      breathDrain: 0.28,
      ballisticPip: false,
      color: "#00f5ff",
      desc: "Balanced holographic range carbine with 1.65x optic."
    },
    {
      id: "viper",
      name: "Viper-X Tactical",
      tier: "MARKSMAN",
      cost: 350,
      zoom: 1.95,
      mag: 6,
      reloadTime: 1.25,
      swayMult: 0.78,
      windMult: 0.82,
      dropMult: 0.82,
      breathDrain: 0.24,
      ballisticPip: false,
      color: "#39ff9e",
      desc: "Stabilized barrel with 1.95x optic and -22% sway."
    },
    {
      id: "specter",
      name: "Specter Rail-200",
      tier: "RAIL OPTIC",
      cost: 800,
      zoom: 2.25,
      mag: 7,
      reloadTime: 1.15,
      swayMult: 0.65,
      windMult: 0.6,
      dropMult: 0.62,
      breathDrain: 0.21,
      ballisticPip: false,
      color: "#ff4fd8",
      desc: "High-velocity rail round cuts wind drift and drop by 40%."
    },
    {
      id: "helios",
      name: "Helios Longshot",
      tier: "ELITE",
      cost: 1500,
      zoom: 2.55,
      mag: 8,
      reloadTime: 1.05,
      swayMult: 0.5,
      windMult: 0.45,
      dropMult: 0.45,
      breathDrain: 0.17,
      ballisticPip: true,
      color: "#ffd644",
      desc: "2.55x thermal optic with extended breath & ballistic pip."
    },
    {
      id: "omega",
      name: "Omega Zero-Point",
      tier: "LEGENDARY",
      cost: 2600,
      zoom: 2.85,
      mag: 8,
      reloadTime: 0.9,
      swayMult: 0.36,
      windMult: 0.3,
      dropMult: 0.3,
      breathDrain: 0.14,
      ballisticPip: true,
      color: "#a855ff",
      desc: "2.85x zero-point scope with live ballistic impact predictor."
    }
  ];

  // Build 20 progressive Precision Range Stages
  const STAGES = Array.from({ length: 20 }, (_, i) => {
    const n = i + 1;
    const dist = 75 + Math.floor(i / 2) * 25; // 75m to 300m
    const windMax = n === 1 ? 0 : Math.min(8.5, 0.8 + i * 0.42);
    const quota = 6 + Math.floor(i * 0.7);
    const timeLimit = Math.max(32, 52 - Math.floor(i * 0.6));
    const drones = n >= 3 ? Math.min(0.55, 0.18 + (n - 3) * 0.025) : 0;
    const speed = 1 + i * 0.085;
    const scoreGoal = quota * 180 + n * 90;
    const nameList = [
      "Zero Calibration", "Pier Sightlines", "First Crosswind", "Drone Patrol",
      "Twin Rails", "Neon Gallery", "Gust Corridor", "Cyber Swarm",
      "Longshot 175", "Golden Streak", "Vortex Wind", "Armored Wing",
      "Rapid Pop-Up", "Twilight Optics", "Storm Range", "Apex Drones",
      "Hyper Ballistics", "Ghost Silhouettes", "300m Gauntlet", "Grandmaster Final"
    ];
    return {
      num: n,
      name: nameList[i],
      dist,
      windMax,
      quota,
      timeLimit,
      droneChance: drones,
      speed,
      scoreGoal
    };
  });

  // Audio Manager (CC0 bundled OGG only)
  const SOUND_FILES = {
    bgm: "./assets/audio/bgm.ogg",
    shoot: "./assets/audio/shoot.ogg",
    bullseye: "./assets/audio/bullseye.ogg",
    hit: "./assets/audio/hit.ogg",
    drone: "./assets/audio/drone.ogg",
    reload: "./assets/audio/reload.ogg",
    breath: "./assets/audio/breath.ogg",
    miss: "./assets/audio/miss.ogg",
    confirm: "./assets/audio/confirm.ogg",
    unlock: "./assets/audio/unlock.ogg",
    win: "./assets/audio/win.ogg"
  };

  class SoundBank {
    constructor() {
      this.muted = false;
      this.bgm = new Audio(SOUND_FILES.bgm);
      this.bgm.loop = true;
      this.bgm.volume = 0.24;
      this.sfx = {};
      for (const [k, src] of Object.entries(SOUND_FILES)) {
        if (k === "bgm") continue;
        this.sfx[k] = src;
      }
      this.bgmStarted = false;
    }
    unlockBgm() {
      if (this.bgmStarted || this.muted) return;
      this.bgmStarted = true;
      this.bgm.play().catch(() => { this.bgmStarted = false; });
    }
    play(name, vol = 0.45) {
      if (this.muted || !this.sfx[name]) return;
      try {
        const a = new Audio(this.sfx[name]);
        a.volume = vol;
        a.play().catch(() => {});
      } catch (_) {}
    }
    toggleMute() {
      this.muted = !this.muted;
      this.bgm.muted = this.muted;
      if (!this.muted && this.bgmStarted) this.bgm.play().catch(() => {});
      return this.muted;
    }
  }

  const audio = new SoundBank();

  // Persistent Save
  function loadSave() {
    const def = {
      credits: 120,
      unlockedRifles: ["mk1"],
      equippedRifle: "mk1",
      stageStars: {},
      maxStageUnlocked: 1,
      rapidBest: 0
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return { ...def, ...parsed, stageStars: { ...(parsed.stageStars || {}) } };
    } catch (_) {
      return def;
    }
  }
  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch (_) {}
  }

  let save = loadSave();

  function getRifle() {
    return RIFLES.find(r => r.id === save.equippedRifle) || RIFLES[0];
  }

  // DOM Elements
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const hudEl = document.getElementById("hud");
  const touchEl = document.getElementById("touchControls");
  const menuOverlay = document.getElementById("menuOverlay");
  const stageOverlay = document.getElementById("stageOverlay");
  const armoryOverlay = document.getElementById("armoryOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const resultOverlay = document.getElementById("resultOverlay");

  const hudMode = document.getElementById("hudMode");
  const hudScore = document.getElementById("hudScore");
  const hudStreak = document.getElementById("hudStreak");
  const hudTargets = document.getElementById("hudTargets");
  const hudWind = document.getElementById("hudWind");
  const hudTime = document.getElementById("hudTime");
  const hudAmmo = document.getElementById("hudAmmo");
  const hudCredits = document.getElementById("hudCredits");
  const btnMute = document.getElementById("btnMute");

  // Game State
  let state = "menu"; // menu | playing | paused | result
  let mode = "stage"; // stage | rapid
  let currentStageIdx = 0;

  let score = 0;
  let streak = 0;
  let bestStreak = 0;
  let shotsFired = 0;
  let shotsHit = 0;
  let bullseyes = 0;
  let targetsCleared = 0;
  let targetQuota = 8;
  let timeLeft = 45;
  let wind = 0; // m/s, positive = right
  let windTarget = 0;
  let windShiftTimer = 8;
  let rangeDist = 100;

  let ammo = 6;
  let reloading = false;
  let reloadTimer = 0;

  let aimX = W * 0.5;
  let aimY = H * 0.48;
  let pointerX = W * 0.5;
  let pointerY = H * 0.48;
  let keys = {};
  let holdingBreath = false;
  let breath = 1.0; // 0..1
  let breathExhausted = false;
  let recoilY = 0;
  let recoilX = 0;
  let muzzleFlash = 0;
  let swayPhase = 0;

  let targets = [];
  let particles = [];
  let popups = [];
  let tracers = [];
  let spawnTimer = 0;
  let elapsed = 0;

  // Offscreen world canvas for crisp magnified optical scope rendering
  const worldCanvas = document.createElement("canvas");
  worldCanvas.width = W;
  worldCanvas.height = H;
  const wctx = worldCanvas.getContext("2d");

  function computeBallistics(distMeters, rifle) {
    // Wind drift in world pixels and gravity drop in world pixels
    const distFactor = distMeters / 100;
    const driftPx = wind * 9.5 * distFactor * rifle.windMult;
    const dropPx = 11.5 * distFactor * distFactor * rifle.dropMult;
    return { driftPx, dropPx };
  }

  function spawnTarget() {
    const st = mode === "stage" ? STAGES[currentStageIdx] : {
      dist: 120 + Math.floor(Math.random() * 140),
      droneChance: 0.38,
      speed: 1.25 + elapsed * 0.012
    };
    const isGolden = Math.random() < 0.13;
    const isDrone = !isGolden && Math.random() < st.droneChance;

    const lane = Math.floor(Math.random() * 3); // 0=near, 1=mid, 2=far
    const laneY = [465, 365, 275][lane];
    const laneScale = [1.08, 0.86, 0.68][lane];

    if (isDrone) {
      const fromLeft = Math.random() < 0.5;
      const x = fromLeft ? 130 : W - 130;
      const vx = (fromLeft ? 1 : -1) * (85 + Math.random() * 75) * st.speed;
      targets.push({
        type: "drone",
        x,
        y: 195 + Math.random() * 190,
        baseY: 195 + Math.random() * 190,
        vx,
        r: 36 * laneScale,
        phase: Math.random() * Math.PI * 2,
        life: 9.0,
        maxLife: 9.0,
        pop: 1,
        alive: true,
        hitFlash: 0
      });
    } else if (isGolden) {
      const fromLeft = Math.random() < 0.5;
      targets.push({
        type: "golden",
        x: fromLeft ? 150 : W - 150,
        y: 220 + Math.random() * 160,
        baseY: 220 + Math.random() * 160,
        vx: (fromLeft ? 1 : -1) * (125 + Math.random() * 55) * st.speed,
        r: 26 * laneScale,
        phase: Math.random() * Math.PI * 2,
        life: 6.5,
        maxLife: 6.5,
        pop: 1,
        alive: true,
        hitFlash: 0
      });
    } else {
      // Pop-up cyber-target on rail
      const x = 180 + Math.random() * (W - 360);
      const moving = mode === "rapid" || currentStageIdx >= 4 ? Math.random() < 0.45 : false;
      targets.push({
        type: "popup",
        x,
        y: laneY,
        baseY: laneY,
        vx: moving ? (Math.random() < 0.5 ? -1 : 1) * (42 + Math.random() * 48) * st.speed : 0,
        r: 42 * laneScale,
        phase: Math.random() * Math.PI * 2,
        life: Math.max(3.6, 6.4 - currentStageIdx * 0.1),
        maxLife: Math.max(3.6, 6.4 - currentStageIdx * 0.1),
        pop: 0,
        alive: true,
        hitFlash: 0
      });
    }
  }

  function startSession(sessionMode, stageIdx = 0) {
    audio.unlockBgm();
    audio.play("confirm", 0.4);
    mode = sessionMode;
    currentStageIdx = stageIdx;
    const rifle = getRifle();

    score = 0;
    streak = 0;
    bestStreak = 0;
    shotsFired = 0;
    shotsHit = 0;
    bullseyes = 0;
    targetsCleared = 0;
    elapsed = 0;

    if (mode === "stage") {
      const st = STAGES[currentStageIdx];
      targetQuota = st.quota;
      timeLeft = st.timeLimit;
      rangeDist = st.dist;
      wind = st.windMax > 0 ? ((Math.random() < 0.5 ? -1 : 1) * (st.windMax * (0.45 + Math.random() * 0.55))) : 0;
      windTarget = wind;
    } else {
      targetQuota = 999;
      timeLeft = 60.0;
      rangeDist = 150;
      wind = (Math.random() - 0.5) * 6.0;
      windTarget = wind;
    }
    windShiftTimer = 7.5;

    ammo = rifle.mag;
    reloading = false;
    reloadTimer = 0;
    breath = 1.0;
    breathExhausted = false;
    holdingBreath = false;
    recoilX = 0;
    recoilY = 0;
    muzzleFlash = 0;

    aimX = W * 0.5;
    aimY = H * 0.46;
    pointerX = aimX;
    pointerY = aimY;

    targets = [];
    particles = [];
    popups = [];
    tracers = [];
    spawnTimer = 0.25;

    // Seed initial targets right away so the range is immediately alive
    for (let i = 0; i < 4; i++) spawnTarget();

    state = "playing";
    hideAllOverlays();
    hudEl.classList.remove("hidden");
    touchEl.classList.remove("hidden");
    updateHud();
  }

  function hideAllOverlays() {
    menuOverlay.classList.add("hidden");
    stageOverlay.classList.add("hidden");
    armoryOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    resultOverlay.classList.add("hidden");
  }

  function showMenu() {
    state = "menu";
    hideAllOverlays();
    hudEl.classList.add("hidden");
    touchEl.classList.add("hidden");
    menuOverlay.classList.remove("hidden");

    const cleared = Object.keys(save.stageStars).length;
    document.getElementById("menuCredits").textContent = save.credits + " CR";
    document.getElementById("menuStages").textContent = cleared + " / 20";
    document.getElementById("menuRapidBest").textContent = save.rapidBest.toLocaleString();
    document.getElementById("menuRifle").textContent = getRifle().name;

    const nextStage = Math.min(20, save.maxStageUnlocked);
    document.getElementById("btnPlayStage").textContent = "PLAY STAGE " + nextStage;
  }

  function openStageSelect() {
    audio.play("confirm", 0.35);
    hideAllOverlays();
    stageOverlay.classList.remove("hidden");
    const grid = document.getElementById("stageGrid");
    grid.innerHTML = "";
    STAGES.forEach((st, idx) => {
      const unlocked = st.num <= save.maxStageUnlocked;
      const stars = save.stageStars[st.num] || 0;
      const card = document.createElement("button");
      card.className = "stage-card" + (unlocked ? "" : " locked");
      card.disabled = !unlocked;
      card.innerHTML =
        '<div class="num">' + st.num + '</div>' +
        '<div class="meta">' + st.dist + 'm • ' + st.quota + ' Tgt</div>' +
        '<div class="stars">' + "★".repeat(stars) + "☆".repeat(3 - stars) + "</div>";
      if (unlocked) {
        card.addEventListener("click", () => startSession("stage", idx));
      }
      grid.appendChild(card);
    });
  }

  function openArmory() {
    audio.play("confirm", 0.35);
    hideAllOverlays();
    armoryOverlay.classList.remove("hidden");
    document.getElementById("armoryCredits").textContent = save.credits + " CR";
    const grid = document.getElementById("armoryGrid");
    grid.innerHTML = "";
    RIFLES.forEach((r) => {
      const owned = save.unlockedRifles.includes(r.id);
      const eq = save.equippedRifle === r.id;
      const card = document.createElement("div");
      card.className = "rifle-card" + (eq ? " equipped" : "");
      card.innerHTML =
        '<div class="tag" style="color:' + r.color + '">' + r.tier + "</div>" +
        "<h3>" + r.name + "</h3>" +
        '<div class="specs">' +
          r.desc + "<br>" +
          "Zoom: <b>" + r.zoom.toFixed(2) + "x</b> • Mag: <b>" + r.mag + "</b><br>" +
          "Wind/Drop Resist: <b>" + Math.round((1 - r.windMult) * 100) + "%</b>" +
        "</div>";
      const btn = document.createElement("button");
      btn.className = "btn small " + (eq ? "ghost" : owned ? "primary" : "secondary");
      if (eq) {
        btn.textContent = "EQUIPPED";
        btn.disabled = true;
      } else if (owned) {
        btn.textContent = "EQUIP";
        btn.addEventListener("click", () => {
          save.equippedRifle = r.id;
          saveProgress();
          audio.play("confirm", 0.4);
          openArmory();
        });
      } else {
        btn.textContent = "UNLOCK (" + r.cost + " CR)";
        btn.disabled = save.credits < r.cost;
        btn.addEventListener("click", () => {
          if (save.credits < r.cost) return;
          save.credits -= r.cost;
          save.unlockedRifles.push(r.id);
          save.equippedRifle = r.id;
          saveProgress();
          audio.play("unlock", 0.55);
          openArmory();
        });
      }
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  function triggerReload() {
    if (state !== "playing" || reloading) return;
    const rifle = getRifle();
    if (ammo >= rifle.mag) return;
    reloading = true;
    reloadTimer = rifle.reloadTime;
    audio.play("reload", 0.45);
    addPopup(aimX, aimY - 40, "RELOADING...", "#ffd644");
  }

  function fireShot() {
    if (state !== "playing") return;
    audio.unlockBgm();
    if (reloading) return;
    if (ammo <= 0) {
      triggerReload();
      return;
    }

    const rifle = getRifle();
    ammo--;
    shotsFired++;
    muzzleFlash = 0.14;
    audio.play("shoot", 0.48);

    const { driftPx, dropPx } = computeBallistics(rangeDist, rifle);
    const impactX = aimX + driftPx;
    const impactY = aimY + dropPx;

    // Recoil kick
    recoilY -= 16 + Math.random() * 6;
    recoilX += (Math.random() - 0.5) * 9;

    // Tracer line from bottom right barrel to impact point
    tracers.push({
      x1: W * 0.56,
      y1: H + 10,
      x2: impactX,
      y2: impactY,
      life: 0.22,
      color: rifle.color
    });

    // Hit detection (top-most target first)
    let hitTarget = null;
    let hitDist = 9999;
    for (let i = targets.length - 1; i >= 0; i--) {
      const t = targets[i];
      if (!t.alive || t.pop < 0.4) continue;
      const d = Math.hypot(impactX - t.x, impactY - t.y);
      if (d <= t.r + 6) {
        hitTarget = t;
        hitDist = d;
        break;
      }
    }

    if (hitTarget) {
      shotsHit++;
      hitTarget.alive = false;
      targetsCleared++;
      const ratio = hitDist / hitTarget.r;
      const isBullseye = ratio <= 0.38 || hitTarget.type === "golden";

      if (isBullseye) {
        streak++;
        if (streak > bestStreak) bestStreak = streak;
        bullseyes++;
      } else {
        streak = Math.max(1, Math.floor(streak * 0.5));
      }

      const mult = Math.min(5, 1 + Math.floor(streak / 2));
      let basePts = 120;
      let label = "HIT";
      let col = "#00f5ff";

      if (hitTarget.type === "golden") {
        basePts = 450;
        label = "GOLDEN BONUS!";
        col = "#ffd644";
        if (mode === "rapid") timeLeft = Math.min(60, timeLeft + 3.0);
        audio.play("bullseye", 0.6);
      } else if (hitTarget.type === "drone") {
        basePts = isBullseye ? 420 : 240;
        label = isBullseye ? "DRONE CORE!" : "DRONE DOWN";
        col = isBullseye ? "#ffd644" : "#ff4fd8";
        audio.play("drone", 0.55);
      } else {
        if (isBullseye) {
          basePts = 320;
          label = streak >= 3 ? "GOLDEN STREAK x" + mult + "!" : "BULLSEYE!";
          col = "#ffd644";
          audio.play("bullseye", 0.55);
        } else if (ratio <= 0.7) {
          basePts = 200;
          label = "INNER RING";
          col = "#39ff9e";
          audio.play("hit", 0.45);
        } else {
          basePts = 110;
          label = "OUTER RING";
          col = "#00f5ff";
          audio.play("hit", 0.4);
        }
      }

      const gained = basePts * mult;
      score += gained;
      addPopup(impactX, impactY - 18, label + " +" + gained, col);
      spawnBurst(impactX, impactY, col, isBullseye ? 24 : 14);

      if (mode === "stage" && targetsCleared >= targetQuota) {
        finishSession(true);
        return;
      }
    } else {
      streak = 0;
      audio.play("miss", 0.3);
      addPopup(impactX, impactY - 12, "MISS", "#ff5c7c");
      spawnBurst(impactX, impactY, "#ff5c7c", 7);
    }

    if (ammo === 0) {
      triggerReload();
    }
    updateHud();
  }

  function finishSession(cleared) {
    state = "result";
    holdingBreath = false;
    hudEl.classList.add("hidden");
    touchEl.classList.add("hidden");
    resultOverlay.classList.remove("hidden");

    const acc = shotsFired > 0 ? Math.round((shotsHit / shotsFired) * 100) : 0;
    let stars = 0;
    let earnedCr = 0;

    if (mode === "stage") {
      const st = STAGES[currentStageIdx];
      if (cleared) {
        stars = 1;
        if (score >= st.scoreGoal) stars = 2;
        if (score >= st.scoreGoal * 1.3 && acc >= 65) stars = 3;
        const prev = save.stageStars[st.num] || 0;
        if (stars > prev) save.stageStars[st.num] = stars;
        if (st.num >= save.maxStageUnlocked && st.num < 20) {
          save.maxStageUnlocked = st.num + 1;
        }
        earnedCr = 90 + st.num * 22 + stars * 35 + bullseyes * 10;
        audio.play("win", 0.55);
      } else {
        earnedCr = Math.max(20, Math.floor(score / 40));
        audio.play("miss", 0.45);
      }
      document.getElementById("resultBadge").textContent = cleared ? "STAGE " + st.num + " CLEARED" : "TIME EXPIRED";
      document.getElementById("resultTitle").textContent = st.name.toUpperCase();
      document.getElementById("resultStars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
      const nextBtn = document.getElementById("btnResultNext");
      if (cleared && currentStageIdx < 19) {
        nextBtn.classList.remove("hidden");
        nextBtn.textContent = "NEXT STAGE (" + (st.num + 1) + ")";
      } else {
        nextBtn.classList.add("hidden");
      }
    } else {
      if (score > save.rapidBest) save.rapidBest = score;
      stars = score >= 4500 ? 3 : score >= 2400 ? 2 : score >= 1000 ? 1 : 0;
      earnedCr = Math.max(40, Math.floor(score / 18));
      audio.play("win", 0.5);
      document.getElementById("resultBadge").textContent = "60s RAPID-FIRE TRIAL";
      document.getElementById("resultTitle").textContent = score >= save.rapidBest ? "NEW HIGH SCORE!" : "TRIAL COMPLETE";
      document.getElementById("resultStars").textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
      document.getElementById("btnResultNext").classList.add("hidden");
    }

    save.credits += earnedCr;
    saveProgress();

    document.getElementById("resScore").textContent = score.toLocaleString();
    document.getElementById("resAcc").textContent = acc + "%";
    document.getElementById("resBullseyes").textContent = String(bullseyes);
    document.getElementById("resCredits").textContent = "+" + earnedCr + " CR";
  }

  function addPopup(x, y, text, color) {
    popups.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
  }

  function spawnBurst(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 190;
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8
      });
    }
  }

  function updateHud() {
    const rifle = getRifle();
    hudMode.textContent = mode === "stage" ? ("STAGE " + STAGES[currentStageIdx].num + " (" + rangeDist + "m)") : "60s RAPID";
    hudScore.textContent = score.toLocaleString();
    const mult = Math.min(5, 1 + Math.floor(streak / 2));
    hudStreak.textContent = "x" + mult + (streak > 0 ? " (" + streak + ")" : "");
    hudTargets.textContent = mode === "stage" ? (targetsCleared + "/" + targetQuota) : String(targetsCleared);
    const arrow = wind > 0.15 ? "→" : wind < -0.15 ? "←" : "•";
    hudWind.textContent = Math.abs(wind).toFixed(1) + " m/s " + arrow;
    hudTime.textContent = Math.max(0, timeLeft).toFixed(1) + "s";
    hudAmmo.textContent = reloading ? "RELOAD" : (ammo + " / " + rifle.mag);
    hudCredits.textContent = save.credits + " CR";
  }

  // Update loop
  function update(dt) {
    if (state !== "playing") return;
    const rifle = getRifle();
    elapsed += dt;

    // Timer
    timeLeft -= dt;
    if (timeLeft <= 0) {
      timeLeft = 0;
      finishSession(mode === "rapid" ? true : targetsCleared >= targetQuota);
      return;
    }

    // Wind shifts in rapid mode & higher stages
    if (mode === "rapid" || currentStageIdx >= 5) {
      windShiftTimer -= dt;
      if (windShiftTimer <= 0) {
        windShiftTimer = 7 + Math.random() * 5;
        const maxW = mode === "rapid" ? 6.5 : STAGES[currentStageIdx].windMax;
        windTarget = (Math.random() * 2 - 1) * maxW;
      }
      wind += (windTarget - wind) * dt * 0.9;
    }

    // Reload timer
    if (reloading) {
      reloadTimer -= dt;
      if (reloadTimer <= 0) {
        reloading = false;
        ammo = rifle.mag;
        audio.play("confirm", 0.3);
      }
    }

    // Keyboard aim fallback
    const kSpeed = 420 * dt;
    if (keys["ArrowLeft"] || keys["KeyA"]) pointerX -= kSpeed;
    if (keys["ArrowRight"] || keys["KeyD"]) pointerX += kSpeed;
    if (keys["ArrowUp"] || keys["KeyW"]) pointerY -= kSpeed;
    if (keys["ArrowDown"] || keys["KeyS"]) pointerY += kSpeed;
    pointerX = Math.max(80, Math.min(W - 80, pointerX));
    pointerY = Math.max(95, Math.min(H - 85, pointerY));

    // Hold breath logic
    const wantsBreath = holdingBreath && !breathExhausted;
    if (wantsBreath) {
      breath -= rifle.breathDrain * dt;
      if (breath <= 0) {
        breath = 0;
        breathExhausted = true;
      }
    } else {
      breath = Math.min(1, breath + 0.24 * dt);
      if (breath >= 0.32) breathExhausted = false;
    }

    // Natural scope sway
    swayPhase += dt * (wantsBreath ? 0.55 : 1.75);
    const swayAmp = (wantsBreath ? 3.2 : 17.5) * rifle.swayMult;
    const swayX = Math.sin(swayPhase * 1.15) * swayAmp;
    const swayY = Math.cos(swayPhase * 1.65) * swayAmp * 0.72;

    // Recoil recovery
    recoilX *= Math.pow(0.015, dt);
    recoilY *= Math.pow(0.015, dt);
    if (muzzleFlash > 0) muzzleFlash = Math.max(0, muzzleFlash - dt);

    const targetAimX = pointerX + swayX + recoilX;
    const targetAimY = pointerY + swayY + recoilY;
    aimX += (targetAimX - aimX) * Math.min(1, dt * 16);
    aimY += (targetAimY - aimY) * Math.min(1, dt * 16);

    // Spawn targets
    spawnTimer -= dt;
    const activeCount = targets.filter(t => t.alive).length;
    const desired = mode === "rapid" ? 5 : Math.min(5, 3 + Math.floor(currentStageIdx / 5));
    if (spawnTimer <= 0 && activeCount < desired) {
      spawnTarget();
      spawnTimer = mode === "rapid" ? 0.75 : Math.max(0.65, 1.35 - currentStageIdx * 0.03);
    }

    // Update targets
    for (const t of targets) {
      if (!t.alive) continue;
      t.life -= dt;
      t.pop = Math.min(1, t.pop + dt * 4.5);
      t.phase += dt * 3.1;
      t.x += t.vx * dt;

      if (t.type === "drone" || t.type === "golden") {
        t.y = t.baseY + Math.sin(t.phase) * 22;
        if (t.x < 100 || t.x > W - 100) t.vx *= -1;
      } else {
        if (t.x < 140 || t.x > W - 140) t.vx *= -1;
      }

      if (t.life <= 0) {
        t.alive = false;
      }
    }
    targets = targets.filter(t => t.alive);

    // Particles, tracers, popups
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      p.life -= dt;
    }
    particles = particles.filter(p => p.life > 0);

    for (const tr of tracers) tr.life -= dt;
    tracers = tracers.filter(tr => tr.life > 0);

    for (const pop of popups) {
      pop.y -= 38 * dt;
      pop.life -= dt;
    }
    popups = popups.filter(pop => pop.life > 0);

    updateHud();
  }

  // Render the 3D-perspective holographic range onto worldCanvas
  function renderWorld(c) {
    // Sky / backstop gradient
    const sky = c.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#050716");
    sky.addColorStop(0.45, "#0b1433");
    sky.addColorStop(0.72, "#131c44");
    sky.addColorStop(1, "#070b1c");
    c.fillStyle = sky;
    c.fillRect(0, 0, W, H);

    // Distant holographic range arches
    const horizonY = 230;
    for (let i = 0; i < 4; i++) {
      const inset = 60 + i * 110;
      const topY = 70 + i * 36;
      const botY = 560 - i * 52;
      c.strokeStyle = "rgba(0, 245, 255, " + (0.16 - i * 0.03) + ")";
      c.lineWidth = 2;
      c.strokeRect(inset, topY, W - inset * 2, botY - topY);
    }

    // Perspective neon floor grid
    c.save();
    c.strokeStyle = "rgba(0, 245, 255, 0.16)";
    c.lineWidth = 1.5;
    for (let i = -8; i <= 8; i++) {
      c.beginPath();
      c.moveTo(W * 0.5 + i * 55, horizonY);
      c.lineTo(W * 0.5 + i * 210, H);
      c.stroke();
    }
    const lanesY = [275, 365, 465, 580, 680];
    const laneLabels = ["300m", "200m", "100m", "50m", ""];
    lanesY.forEach((y, idx) => {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(W, y);
      c.strokeStyle = idx < 3 ? "rgba(255, 79, 216, 0.25)" : "rgba(0, 245, 255, 0.2)";
      c.stroke();
      if (laneLabels[idx]) {
        c.fillStyle = "rgba(130, 215, 255, 0.55)";
        c.font = "700 12px monospace";
        c.fillText(laneLabels[idx], 26, y - 6);
        c.fillText(laneLabels[idx], W - 64, y - 6);
      }
    });
    c.restore();

    // Holographic Wind Ribbon Flags on sides
    const flagSway = Math.sin(elapsed * (3 + Math.abs(wind))) * 6;
    [95, W - 95].forEach((fx) => {
      c.strokeStyle = "#4d7aa3";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(fx, 150);
      c.lineTo(fx, 250);
      c.stroke();
      c.fillStyle = "rgba(255, 214, 68, 0.8)";
      c.beginPath();
      c.moveTo(fx, 154);
      c.lineTo(fx + wind * 8 + flagSway, 166);
      c.lineTo(fx, 178);
      c.closePath();
      c.fill();
    });

    // Draw Targets (sorted back to front by Y)
    const sorted = [...targets].sort((a, b) => a.y - b.y);
    for (const t of sorted) {
      c.save();
      c.translate(t.x, t.y);

      if (t.type === "popup") {
        // Holographic stand + concentric cyber bullseye
        c.scale(1, Math.max(0.1, t.pop));
        c.strokeStyle = "rgba(0, 245, 255, 0.5)";
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(0, t.r);
        c.lineTo(0, t.r + 24);
        c.stroke();

        // Outer ring
        c.shadowColor = "#00f5ff";
        c.shadowBlur = 14;
        c.fillStyle = "rgba(5, 20, 48, 0.92)";
        c.beginPath();
        c.arc(0, 0, t.r, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = "#00f5ff";
        c.lineWidth = 3;
        c.stroke();

        // Inner ring
        c.shadowBlur = 0;
        c.strokeStyle = "#ff4fd8";
        c.lineWidth = 3;
        c.beginPath();
        c.arc(0, 0, t.r * 0.64, 0, Math.PI * 2);
        c.stroke();

        // Golden bullseye core
        c.fillStyle = "#ffd644";
        c.beginPath();
        c.arc(0, 0, t.r * 0.3, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(0, 0, t.r * 0.11, 0, Math.PI * 2);
        c.fill();
      } else if (t.type === "drone") {
        // Hovering neon quad-drone
        c.shadowColor = "#ff4fd8";
        c.shadowBlur = 18;
        c.strokeStyle = "#ff4fd8";
        c.lineWidth = 3;
        // Rotor arms
        c.beginPath();
        c.moveTo(-t.r * 1.15, -t.r * 0.4);
        c.lineTo(t.r * 1.15, -t.r * 0.4);
        c.stroke();
        // Rotor glow disks
        c.fillStyle = "rgba(0, 245, 255, 0.75)";
        c.fillRect(-t.r * 1.35, -t.r * 0.52, t.r * 0.5, 4);
        c.fillRect(t.r * 0.85, -t.r * 0.52, t.r * 0.5, 4);

        // Armored hexagonal chassis
        c.fillStyle = "rgba(22, 10, 42, 0.94)";
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3;
          const px = Math.cos(ang) * t.r * 0.92;
          const py = Math.sin(ang) * t.r * 0.72;
          if (k === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath();
        c.fill();
        c.stroke();

        // Glowing eye core
        c.fillStyle = "#ffd644";
        c.beginPath();
        c.arc(0, 0, t.r * 0.34, 0, Math.PI * 2);
        c.fill();
      } else {
        // Golden Bonus Diamond
        c.rotate(elapsed * 2.4);
        c.shadowColor = "#ffd644";
        c.shadowBlur = 22;
        c.fillStyle = "rgba(255, 214, 68, 0.25)";
        c.strokeStyle = "#ffd644";
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(0, -t.r);
        c.lineTo(t.r, 0);
        c.lineTo(0, t.r);
        c.lineTo(-t.r, 0);
        c.closePath();
        c.fill();
        c.stroke();
        c.fillStyle = "#ffffff";
        c.beginPath();
        c.arc(0, 0, t.r * 0.28, 0, Math.PI * 2);
        c.fill();
      }
      c.restore();
    }

    // Tracers
    for (const tr of tracers) {
      c.save();
      c.globalAlpha = Math.max(0, tr.life / 0.22);
      c.strokeStyle = tr.color;
      c.lineWidth = 3;
      c.shadowColor = tr.color;
      c.shadowBlur = 12;
      c.beginPath();
      c.moveTo(tr.x1, tr.y1);
      c.lineTo(tr.x2, tr.y2);
      c.stroke();
      c.restore();
    }

    // Particles
    for (const p of particles) {
      c.save();
      c.globalAlpha = Math.max(0, p.life / p.maxLife);
      c.fillStyle = p.color;
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  }

  function render() {
    renderWorld(wctx);

    // Draw base world dimmed outside optical scope
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(worldCanvas, 0, 0);

    if (state === "playing" || state === "paused") {
      const rifle = getRifle();
      const scopeR = 175;
      const zoom = rifle.zoom + (holdingBreath && !breathExhausted ? 0.22 : 0);

      // Dark vignette outside the scope
      ctx.save();
      ctx.fillStyle = "rgba(2, 5, 16, 0.56)";
      ctx.beginPath();
      ctx.rect(0, 0, W, H);
      ctx.arc(aimX, aimY, scopeR, 0, Math.PI * 2, true);
      ctx.fill();
      ctx.restore();

      // Magnified lens interior
      ctx.save();
      ctx.beginPath();
      ctx.arc(aimX, aimY, scopeR, 0, Math.PI * 2);
      ctx.clip();

      const srcW = (scopeR * 2) / zoom;
      const srcH = (scopeR * 2) / zoom;
      ctx.drawImage(
        worldCanvas,
        aimX - srcW / 2,
        aimY - srcH / 2,
        srcW,
        srcH,
        aimX - scopeR,
        aimY - scopeR,
        scopeR * 2,
        scopeR * 2
      );

      // Subtle optical cyan tint when holding breath
      if (holdingBreath && !breathExhausted) {
        ctx.fillStyle = "rgba(0, 245, 255, 0.08)";
        ctx.fillRect(aimX - scopeR, aimY - scopeR, scopeR * 2, scopeR * 2);
      }

      // Crosshairs & Mil-Dots
      ctx.strokeStyle = "rgba(0, 245, 255, 0.85)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(aimX - scopeR, aimY);
      ctx.lineTo(aimX - 16, aimY);
      ctx.moveTo(aimX + 16, aimY);
      ctx.lineTo(aimX + scopeR, aimY);
      ctx.moveTo(aimX, aimY - scopeR);
      ctx.lineTo(aimX, aimY - 16);
      ctx.moveTo(aimX, aimY + 16);
      ctx.lineTo(aimX, aimY + scopeR);
      ctx.stroke();

      // Mil-dot ticks
      for (let m = 1; m <= 4; m++) {
        const d = m * 30;
        ctx.beginPath();
        ctx.moveTo(aimX - d, aimY - 5); ctx.lineTo(aimX - d, aimY + 5);
        ctx.moveTo(aimX + d, aimY - 5); ctx.lineTo(aimX + d, aimY + 5);
        ctx.moveTo(aimX - 5, aimY + d); ctx.lineTo(aimX + 5, aimY + d);
        ctx.stroke();
      }

      // Center dot
      ctx.fillStyle = "#ff4fd8";
      ctx.beginPath();
      ctx.arc(aimX, aimY, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Ballistic impact pip for high-tier optics
      if (rifle.ballisticPip) {
        const { driftPx, dropPx } = computeBallistics(rangeDist, rifle);
        const pipX = aimX + driftPx * zoom;
        const pipY = aimY + dropPx * zoom;
        ctx.strokeStyle = "#ffd644";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pipX, pipY, 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Scope outer bezel & breath stamina arc
      ctx.save();
      ctx.strokeStyle = rifle.color;
      ctx.lineWidth = 4;
      ctx.shadowColor = rifle.color;
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(aimX, aimY, scopeR, 0, Math.PI * 2);
      ctx.stroke();

      // Breath arc on left side of scope
      ctx.shadowBlur = 0;
      ctx.strokeStyle = breathExhausted ? "#ff5c7c" : "#39ff9e";
      ctx.lineWidth = 5;
      ctx.beginPath();
      const startA = Math.PI * 0.72;
      const sweep = Math.PI * 0.56 * breath;
      ctx.arc(aimX, aimY, scopeR + 10, startA, startA + sweep);
      ctx.stroke();

      // Zoom & Range telemetry below scope
      ctx.fillStyle = "#bdf4ff";
      ctx.font = "700 12px monospace";
      ctx.textAlign = "center";
      ctx.fillText(zoom.toFixed(1) + "x  |  " + rangeDist + "m  |  " + (holdingBreath && !breathExhausted ? "STEADY" : "SHIFT: BREATH"), aimX, aimY + scopeR + 24);
      ctx.restore();

      // Muzzle flash
      if (muzzleFlash > 0) {
        ctx.save();
        ctx.globalAlpha = muzzleFlash * 3.5;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    }

    // Floating score popups (always crisp un-magnified)
    for (const pop of popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = "900 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = pop.color;
      ctx.shadowColor = pop.color;
      ctx.shadowBlur = 10;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  // Main Animation Loop
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Input Handling
  function canvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H
    };
  }

  canvas.addEventListener("mousemove", (e) => {
    const p = canvasCoords(e);
    pointerX = p.x;
    pointerY = p.y;
  });

  canvas.addEventListener("mousedown", (e) => {
    if (state !== "playing") return;
    const p = canvasCoords(e);
    pointerX = p.x;
    pointerY = p.y;
    if (e.button === 0) {
      fireShot();
    } else if (e.button === 2) {
      holdingBreath = true;
      audio.play("breath", 0.3);
    }
  });

  window.addEventListener("mouseup", (e) => {
    if (e.button === 2) holdingBreath = false;
  });

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());

  // Touch drag to aim
  let lastTouch = null;
  canvas.addEventListener("touchstart", (e) => {
    if (state !== "playing") return;
    const t = e.touches[0];
    lastTouch = canvasCoords(t);
  }, { passive: true });

  canvas.addEventListener("touchmove", (e) => {
    if (state !== "playing" || !lastTouch) return;
    const t = e.touches[0];
    const p = canvasCoords(t);
    pointerX = Math.max(80, Math.min(W - 80, pointerX + (p.x - lastTouch.x) * 1.15));
    pointerY = Math.max(95, Math.min(H - 85, pointerY + (p.y - lastTouch.y) * 1.15));
    lastTouch = p;
  }, { passive: true });

  canvas.addEventListener("touchend", () => { lastTouch = null; });

  // Touch Buttons
  document.getElementById("btnTouchFire").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    fireShot();
  });
  document.getElementById("btnTouchReload").addEventListener("pointerdown", (e) => {
    e.preventDefault();
    triggerReload();
  });
  const btnBreath = document.getElementById("btnTouchBreath");
  btnBreath.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    holdingBreath = true;
    audio.play("breath", 0.3);
  });
  btnBreath.addEventListener("pointerup", () => { holdingBreath = false; });
  btnBreath.addEventListener("pointerleave", () => { holdingBreath = false; });

  // Keyboard
  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.code === "KeyM") {
      const m = audio.toggleMute();
      btnMute.textContent = m ? "🔇" : "🔊";
    }
    if (e.code === "KeyP" || e.code === "Escape") {
      if (state === "playing") {
        state = "paused";
        holdingBreath = false;
        pauseOverlay.classList.remove("hidden");
      } else if (state === "paused") {
        state = "playing";
        pauseOverlay.classList.add("hidden");
      }
    }
    if (state !== "playing") return;
    if (e.code === "Space") {
      e.preventDefault();
      fireShot();
    }
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
      if (!holdingBreath) audio.play("breath", 0.3);
      holdingBreath = true;
    }
    if (e.code === "KeyR") {
      triggerReload();
    }
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") holdingBreath = false;
  });
  window.addEventListener("blur", () => { for (const key of Object.keys(keys)) keys[key] = false; holdingBreath = false; });

  // UI Buttons
  document.getElementById("btnPlayStage").addEventListener("click", () => {
    startSession("stage", Math.min(19, save.maxStageUnlocked - 1));
  });
  document.getElementById("btnRapidTrial").addEventListener("click", () => startSession("rapid", 0));
  document.getElementById("btnStageSelect").addEventListener("click", openStageSelect);
  document.getElementById("btnArmory").addEventListener("click", openArmory);
  document.getElementById("btnCloseStages").addEventListener("click", showMenu);
  document.getElementById("btnCloseArmory").addEventListener("click", showMenu);

  document.getElementById("btnPause").addEventListener("click", () => {
    if (state === "playing") {
      state = "paused";
      holdingBreath = false;
      pauseOverlay.classList.remove("hidden");
    }
  });
  btnMute.addEventListener("click", () => {
    const m = audio.toggleMute();
    btnMute.textContent = m ? "🔇" : "🔊";
  });

  document.getElementById("btnResume").addEventListener("click", () => {
    state = "playing";
    pauseOverlay.classList.add("hidden");
  });
  document.getElementById("btnRestart").addEventListener("click", () => startSession(mode, currentStageIdx));
  document.getElementById("btnQuitMenu").addEventListener("click", showMenu);

  document.getElementById("btnResultNext").addEventListener("click", () => {
    startSession("stage", Math.min(19, currentStageIdx + 1));
  });
  document.getElementById("btnResultRetry").addEventListener("click", () => startSession(mode, currentStageIdx));
  document.getElementById("btnResultMenu").addEventListener("click", showMenu);

  // Expose lightweight debug hook for automated QA verification (read-only state)
  window.__SNIPER_QA = () => ({
    state, mode, score, streak, targetsCleared, shotsFired, shotsHit, ammo,
    activeTargets: targets.map(t => ({ x: Math.round(t.x), y: Math.round(t.y), type: t.type })),
    ballistics: computeBallistics(rangeDist, getRifle())
  });

  showMenu();
})();
