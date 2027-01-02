// Calypso Arcade — Neon Snake Royale (60fps Canvas2D Engine)
(function () {
  const { SKINS, createSeededRandom, getTodaySeed } = window.NSRSkins;
  const AudioMgr = window.NSRAudio;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI Elements
  const hud = document.getElementById("hud");
  const hudMass = document.getElementById("hudMass");
  const hudKills = document.getElementById("hudKills");
  const hudModeLabel = document.getElementById("hudModeLabel");
  const hudModeValue = document.getElementById("hudModeValue");
  const hudTimer = document.getElementById("hudTimer");
  const powerupBars = document.getElementById("powerupBars");
  const leaderboardList = document.getElementById("leaderboardList");
  const playerRankRow = document.getElementById("playerRankRow");
  const boostBarFill = document.getElementById("boostBarFill");
  const killFeed = document.getElementById("killFeed");
  const bannerAlert = document.getElementById("bannerAlert");

  const menuOverlay = document.getElementById("menuOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const endOverlay = document.getElementById("endOverlay");
  const modeGrid = document.getElementById("modeGrid");
  const skinGrid = document.getElementById("skinGrid");
  const skinCount = document.getElementById("skinCount");
  const selectedSkinName = document.getElementById("selectedSkinName");
  const dailySeedLabel = document.getElementById("dailySeedLabel");

  const recBestMass = document.getElementById("recBestMass");
  const recWins = document.getElementById("recWins");
  const recKills = document.getElementById("recKills");
  const recDaily = document.getElementById("recDaily");

  const endBadge = document.getElementById("endBadge");
  const endTitle = document.getElementById("endTitle");
  const endReason = document.getElementById("endReason");
  const endMass = document.getElementById("endMass");
  const endKills = document.getElementById("endKills");
  const endRank = document.getElementById("endRank");
  const endTime = document.getElementById("endTime");
  const unlockToast = document.getElementById("unlockToast");

  const btnPlay = document.getElementById("btnPlay");
  const btnMenuMute = document.getElementById("btnMenuMute");
  const btnMute = document.getElementById("btnMute");
  const btnPause = document.getElementById("btnPause");
  const btnResume = document.getElementById("btnResume");
  const btnRestartPause = document.getElementById("btnRestartPause");
  const btnQuitPause = document.getElementById("btnQuitPause");
  const btnPlayAgain = document.getElementById("btnPlayAgain");
  const btnBackMenu = document.getElementById("btnBackMenu");
  const touchBoostBtn = document.getElementById("touchBoostBtn");

  // Persistent Stats
  const STORAGE_KEY = "calypso_neon_snake_royale_v1";
  let saveData = loadSave();

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          bestMass: parsed.bestMass || 0,
          wins: parsed.wins || 0,
          totalKills: parsed.totalKills || 0,
          selectedSkin: parsed.selectedSkin || "cyber-cyan",
          dailyDate: parsed.dailyDate || "",
          dailyBest: parsed.dailyBest || 0
        };
      }
    } catch (_) {}
    return {
      bestMass: 0,
      wins: 0,
      totalKills: 0,
      selectedSkin: "cyber-cyan",
      dailyDate: "",
      dailyBest: 0
    };
  }

  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch (_) {}
  }

  const AI_NAMES = [
    "Viper-01", "Krait-X", "Mamba-9", "Cobra-V",
    "Hydra-7", "Ouro-4", "Asp-Zero", "Basilisk",
    "Taipan-8", "Naga-3", "Sidewind", "Pyro-6"
  ];
  const PERSONALITIES = ["Hunter", "Scavenger", "Coiler", "Dasher"];

  const POWERUP_TYPES = {
    magnet: { label: "MAGNET", color: "#00f0ff", duration: 10, icon: "M" },
    shield: { label: "SHIELD", color: "#38ffa0", duration: 12, icon: "S" },
    double: { label: "2X OVERDRIVE", color: "#ffcf40", duration: 10, icon: "2X" },
    ghost:  { label: "GHOST PHASE", color: "#b86bff", duration: 8, icon: "G" }
  };

  const ORB_COLORS = ["#00f0ff", "#ff3ea5", "#2dff88", "#ffcf40", "#a855ff", "#ff6b3d", "#55b8ff"];

  // Arena & Game State
  const ARENA_RADIUS = 2200;
  const BASE_SPEED = 235;
  const BOOST_SPEED = 410;
  const MIN_BOOST_MASS = 45;
  const SEG_SPACING = 8;

  let selectedMode = "royale";
  let state = "menu"; // menu | playing | paused | ended
  let rng = Math.random;
  let width = window.innerWidth;
  let height = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let snakes = [];
  let player = null;
  let orbs = [];
  let powerups = [];
  let particles = [];
  let floatingTexts = [];
  let killEvents = [];

  let elapsed = 0;
  let blitzRemaining = 120;
  let stormRadius = ARENA_RADIUS;
  let stormTargetRadius = ARENA_RADIUS;
  let stormPhase = 0;
  let stormTimer = 18;
  let nextRespawnId = 100;
  let orbsCollected = 0;
  let boostUsedFrames = 0;

  let camera = { x: 0, y: 0, zoom: 1 };
  let screenShake = 0;
  let alertTimeout = null;
  let hudAccum = 0;

  // Input state
  const input = {
    pointerActive: false,
    pointerX: width / 2,
    pointerY: height / 2,
    mouseDown: false,
    touchBoost: false,
    keys: {}
  };

  // Resize handling
  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  // Helpers
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
  function angleDiff(target, current) {
    let d = target - current;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }
  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  function getSkinById(id) {
    return SKINS.find((s) => s.id === id) || SKINS[0];
  }

  // UI Setup
  function refreshMenuUI() {
    const today = getTodaySeed();
    dailySeedLabel.textContent = "Seed " + today + " · Fixed Arena";
    if (saveData.dailyDate !== today) {
      recDaily.textContent = "0";
    } else {
      recDaily.textContent = String(Math.floor(saveData.dailyBest));
    }
    recBestMass.textContent = String(Math.floor(saveData.bestMass));
    recWins.textContent = String(saveData.wins);
    recKills.textContent = String(saveData.totalKills);

    let unlockedCount = 0;
    skinGrid.innerHTML = "";
    for (const skin of SKINS) {
      const unlocked = skin.isUnlocked(saveData);
      if (unlocked) unlockedCount++;
      const btn = document.createElement("button");
      btn.className = "skin-btn" + (unlocked ? "" : " locked") + (saveData.selectedSkin === skin.id ? " selected" : "");
      const grad = "linear-gradient(90deg, " + skin.colors.join(", ") + ")";
      btn.innerHTML =
        '<div class="skin-swatch" style="background:' + grad + ';box-shadow:0 0 10px ' + skin.glow + '"></div>' +
        '<div class="skin-name">' + skin.name + "</div>" +
        '<div class="skin-req">' + (unlocked ? (saveData.selectedSkin === skin.id ? "Equipped" : "Unlocked") : "🔒 " + skin.reqText) + "</div>";
      btn.addEventListener("click", () => {
        AudioMgr.unlock();
        if (!unlocked) return;
        AudioMgr.playSfx("click", 30);
        saveData.selectedSkin = skin.id;
        persistSave();
        refreshMenuUI();
      });
      skinGrid.appendChild(btn);
    }
    skinCount.textContent = unlockedCount + "/" + SKINS.length;
    selectedSkinName.textContent = getSkinById(saveData.selectedSkin).name;

    const muteLabel = AudioMgr.muted ? "Sound: OFF" : "Sound: ON";
    btnMenuMute.textContent = muteLabel;
    btnMute.textContent = AudioMgr.muted ? "🔇" : "🔊";
  }

  modeGrid.querySelectorAll(".mode-card").forEach((card) => {
    card.addEventListener("click", () => {
      AudioMgr.unlock();
      AudioMgr.playSfx("click", 30);
      modeGrid.querySelectorAll(".mode-card").forEach((c) => c.classList.remove("active"));
      card.classList.add("active");
      selectedMode = card.dataset.mode;
    });
  });

  function toggleMuteAll() {
    AudioMgr.unlock();
    AudioMgr.toggleMute();
    refreshMenuUI();
  }

  btnMenuMute.addEventListener("click", toggleMuteAll);
  btnMute.addEventListener("click", toggleMuteAll);
  btnPlay.addEventListener("click", () => {
    AudioMgr.unlock();
    AudioMgr.playSfx("click", 30);
    startGame(selectedMode);
  });
  btnPause.addEventListener("click", () => togglePause());
  btnResume.addEventListener("click", () => togglePause(false));
  btnRestartPause.addEventListener("click", () => {
    AudioMgr.playSfx("click", 30);
    startGame(selectedMode);
  });
  btnQuitPause.addEventListener("click", () => {
    AudioMgr.playSfx("click", 30);
    returnToMenu();
  });
  btnPlayAgain.addEventListener("click", () => {
    AudioMgr.playSfx("click", 30);
    startGame(selectedMode);
  });
  btnBackMenu.addEventListener("click", () => {
    AudioMgr.playSfx("click", 30);
    returnToMenu();
  });

  // Pointer & Keyboard Input
  canvas.addEventListener("mousemove", (e) => {
    const rect = canvas.getBoundingClientRect();
    input.pointerX = (e.clientX - rect.left) * (width / Math.max(1, rect.width));
    input.pointerY = (e.clientY - rect.top) * (height / Math.max(1, rect.height));
    input.pointerActive = true;
  });
  canvas.addEventListener("mousedown", (e) => {
    AudioMgr.unlock();
    if (e.button === 0) input.mouseDown = true;
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) input.mouseDown = false;
  });

  canvas.addEventListener("touchstart", (e) => {
    AudioMgr.unlock();
    if (e.touches.length > 0) {
      const t = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      input.pointerX = (t.clientX - rect.left) * (width / Math.max(1, rect.width));
      input.pointerY = (t.clientY - rect.top) * (height / Math.max(1, rect.height));
      input.pointerActive = true;
    }
  }, { passive: true });
  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length > 0) {
      const t = e.touches[0];
      const rect = canvas.getBoundingClientRect();
      input.pointerX = (t.clientX - rect.left) * (width / Math.max(1, rect.width));
      input.pointerY = (t.clientY - rect.top) * (height / Math.max(1, rect.height));
      input.pointerActive = true;
    }
  }, { passive: true });

  touchBoostBtn.addEventListener("touchstart", (e) => {
    e.preventDefault();
    AudioMgr.unlock();
    input.touchBoost = true;
  }, { passive: false });
  touchBoostBtn.addEventListener("touchend", () => { input.touchBoost = false; });
  touchBoostBtn.addEventListener("touchcancel", () => { input.touchBoost = false; });

  window.addEventListener("keydown", (e) => {
    AudioMgr.unlock();
    const k = e.key.toLowerCase();
    input.keys[k] = true;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (k === "m") {
      toggleMuteAll();
    } else if (k === "p" || k === "escape") {
      if (state === "playing" || state === "paused") togglePause();
    } else if (k === " " && state === "playing") {
      e.preventDefault();
    }
  });
  window.addEventListener("keyup", (e) => {
    input.keys[e.key.toLowerCase()] = false;
  });
  window.addEventListener("blur", () => {
    input.keys = {};
    input.mouseDown = false;
    input.touchBoost = false;
    input.pointerActive = false;
  });

  function togglePause(force) {
    if (state !== "playing" && state !== "paused") return;
    const shouldPause = typeof force === "boolean" ? force : state === "playing";
    state = shouldPause ? "paused" : "playing";
    pauseOverlay.classList.toggle("hidden", !shouldPause);
  }

  function returnToMenu() {
    state = "menu";
    hud.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    endOverlay.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
    bannerAlert.classList.add("hidden");
    killFeed.innerHTML = "";
    refreshMenuUI();
    AudioMgr.playBgm("menu");
  }

  function showBanner(msg, durationMs = 2600) {
    bannerAlert.textContent = msg;
    bannerAlert.classList.remove("hidden");
    clearTimeout(alertTimeout);
    alertTimeout = setTimeout(() => bannerAlert.classList.add("hidden"), durationMs);
  }

  function addKillFeed(text) {
    killEvents.unshift({ text, ttl: 4.5 });
    if (killEvents.length > 4) killEvents.pop();
    renderKillFeed();
  }

  function renderKillFeed() {
    killFeed.innerHTML = killEvents.map((e) => '<div class="kill-item">' + e.text + "</div>").join("");
  }

  // Snake Factory
  function createSnake(opts) {
    const segs = [];
    const targetLen = getTargetSegments(opts.mass);
    for (let i = 0; i < targetLen; i++) {
      segs.push({
        x: opts.x - Math.cos(opts.angle) * i * SEG_SPACING,
        y: opts.y - Math.sin(opts.angle) * i * SEG_SPACING
      });
    }
    return {
      id: opts.id,
      name: opts.name,
      isPlayer: !!opts.isPlayer,
      personality: opts.personality || "Player",
      skin: opts.skin,
      x: opts.x,
      y: opts.y,
      angle: opts.angle,
      targetAngle: opts.angle,
      mass: opts.mass,
      kills: 0,
      alive: true,
      boosting: false,
      boostDropAccum: 0,
      segments: segs,
      radius: getSnakeRadius(opts.mass),
      invuln: opts.isPlayer ? 2.0 : 1.2,
      powerups: { magnet: 0, shield: 0, double: 0, ghost: 0 },
      aiTimer: 0,
      aiWanderAngle: opts.angle,
      aiBoostTimer: 0
    };
  }

  function getTargetSegments(mass) {
    return Math.min(260, Math.max(12, Math.floor(12 + Math.sqrt(Math.max(10, mass)) * 1.45)));
  }

  function getSnakeRadius(mass) {
    return 10 + Math.min(18, Math.sqrt(Math.max(10, mass)) * 0.42);
  }

  function spawnOrb(x, y, value, color, isLoot = false) {
    orbs.push({
      x,
      y,
      value,
      radius: isLoot ? clamp(6 + Math.sqrt(value) * 1.1, 6, 14) : clamp(4.5 + value * 0.55, 4.5, 9),
      color: color || ORB_COLORS[Math.floor(rng() * ORB_COLORS.length)],
      phase: rng() * Math.PI * 2,
      isLoot
    });
  }

  function spawnRandomOrb() {
    const r = Math.sqrt(rng()) * (stormRadius - 90);
    const a = rng() * Math.PI * 2;
    const val = rng() < 0.14 ? 8 : rng() < 0.45 ? 4 : 2;
    spawnOrb(Math.cos(a) * r, Math.sin(a) * r, val, null, false);
  }

  function spawnPowerup() {
    const keys = Object.keys(POWERUP_TYPES);
    const type = keys[Math.floor(rng() * keys.length)];
    const r = Math.sqrt(rng()) * Math.max(250, stormRadius - 220);
    const a = rng() * Math.PI * 2;
    powerups.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      type,
      radius: 17,
      phase: rng() * Math.PI * 2
    });
  }

  function spawnParticles(x, y, color, count, speed = 170) {
    for (let i = 0; i < count; i++) {
      if (particles.length > 260) break;
      const a = Math.random() * Math.PI * 2;
      const sp = (0.3 + Math.random() * 0.7) * speed;
      particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.4 + Math.random() * 0.45,
        maxLife: 0.85,
        color,
        size: 2.5 + Math.random() * 4
      });
    }
  }

  function addFloatingText(x, y, text, color) {
    floatingTexts.push({ x, y, text, color, life: 1.0, maxLife: 1.0 });
  }

  function startGame(mode) {
    selectedMode = mode;
    if (mode === "daily") {
      rng = createSeededRandom("NSR-DAILY-" + getTodaySeed());
    } else {
      rng = Math.random;
    }

    snakes = [];
    orbs = [];
    powerups = [];
    particles = [];
    floatingTexts = [];
    killEvents = [];
    killFeed.innerHTML = "";

    elapsed = 0;
    blitzRemaining = 120;
    stormRadius = ARENA_RADIUS;
    stormTargetRadius = ARENA_RADIUS;
    stormPhase = 0;
    stormTimer = 18;
    orbsCollected = 0;
    boostUsedFrames = 0;
    screenShake = 0;

    // Spawn player near center-ish safe spot
    const pSkin = getSkinById(saveData.selectedSkin);
    player = createSnake({
      id: 0,
      name: "YOU",
      isPlayer: true,
      skin: pSkin,
      x: 0,
      y: 0,
      angle: 0,
      mass: 100
    });
    snakes.push(player);

    // Spawn 12 smart AI rival snakes distributed around arena
    for (let i = 0; i < 12; i++) {
      const ringDist = 650 + rng() * (ARENA_RADIUS - 900);
      const a = (i / 12) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const personality = PERSONALITIES[i % PERSONALITIES.length];
      const aiSkin = SKINS[(i + 1) % SKINS.length];
      snakes.push(createSnake({
        id: i + 1,
        name: AI_NAMES[i],
        isPlayer: false,
        personality,
        skin: aiSkin,
        x: Math.cos(a) * ringDist,
        y: Math.sin(a) * ringDist,
        angle: rng() * Math.PI * 2,
        mass: 85 + Math.floor(rng() * 75)
      }));
    }

    // Populate rich initial orbs (including a cluster right ahead of player for crisp early action)
    for (let i = 0; i < 360; i++) spawnRandomOrb();
    for (let i = 0; i < 12; i++) {
      spawnOrb(130 + i * 26, (rng() - 0.5) * 44, 5, "#00f0ff", false);
    }
    for (let i = 0; i < 8; i++) spawnPowerup();

    camera.x = player.x;
    camera.y = player.y;
    camera.zoom = 1;

    state = "playing";
    menuOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    endOverlay.classList.add("hidden");
    hud.classList.remove("hidden");

    hudModeLabel.textContent = mode === "blitz" ? "MODE" : "ALIVE";
    AudioMgr.playBgm(mode === "blitz" ? "blitz" : "play");
    showBanner(
      mode === "blitz"
        ? "2-MINUTE BLITZ — MAXIMIZE YOUR MASS!"
        : mode === "daily"
          ? "DAILY SEED " + getTodaySeed() + " — LAST SNAKE STANDING!"
          : "ARENA ROYALE — OUTLAST ALL 12 RIVALS!",
      2400
    );
    updateHud();
  }

  function respawnAiSnake(oldSnake) {
    const r = 450 + rng() * (stormRadius - 750);
    const a = rng() * Math.PI * 2;
    const s = createSnake({
      id: nextRespawnId++,
      name: oldSnake.name,
      isPlayer: false,
      personality: oldSnake.personality,
      skin: oldSnake.skin,
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      angle: rng() * Math.PI * 2,
      mass: 85 + Math.floor(rng() * 55)
    });
    snakes.push(s);
  }

  // AI Brain with 4 Distinct Personalities
  function updateAI(s, dt) {
    s.aiTimer -= dt;
    s.aiBoostTimer = Math.max(0, s.aiBoostTimer - dt);

    // 1. Storm & boundary avoidance (highest priority)
    const distFromCenter = Math.hypot(s.x, s.y);
    const safeLimit = stormRadius - 170;
    if (distFromCenter > safeLimit) {
      s.targetAngle = Math.atan2(-s.y, -s.x);
      s.boosting = distFromCenter > stormRadius - 60 && s.mass > MIN_BOOST_MASS + 15;
      return;
    }

    // 2. Hazard probe against other snake bodies
    let avoidX = 0;
    let avoidY = 0;
    let dangerLevel = 0;
    const lookAhead = 130 + s.radius * 2.5;
    const probeX = s.x + Math.cos(s.angle) * lookAhead * 0.65;
    const probeY = s.y + Math.sin(s.angle) * lookAhead * 0.65;

    if (s.powerups.ghost <= 0) {
      for (const other of snakes) {
        if (!other.alive || other.id === s.id) continue;
        // Quick bounding check
        const step = other.segments.length > 60 ? 3 : 2;
        for (let i = 0; i < other.segments.length; i += step) {
          const seg = other.segments[i];
          const d2 = dist2(probeX, probeY, seg.x, seg.y);
          const safeD = other.radius + s.radius + 95;
          if (d2 < safeD * safeD) {
            const d = Math.sqrt(d2) || 1;
            const weight = (safeD - d) / safeD;
            avoidX += ((probeX - seg.x) / d) * weight * 2.2;
            avoidY += ((probeY - seg.y) / d) * weight * 2.2;
            dangerLevel += weight;
          }
        }
      }
    }

    if (dangerLevel > 0.45) {
      s.targetAngle = Math.atan2(avoidY, avoidX);
      s.boosting = dangerLevel > 1.2 && s.mass > MIN_BOOST_MASS + 25;
      return;
    }

    // 3. Personality-driven decisions
    if (s.aiTimer <= 0) {
      s.aiTimer = 0.22 + rng() * 0.25;
      let chosenAngle = null;
      let wantBoost = false;

      // Check nearby powerups
      let bestPu = null;
      let bestPuD2 = 420 * 420;
      for (const pu of powerups) {
        const d2 = dist2(s.x, s.y, pu.x, pu.y);
        if (d2 < bestPuD2) {
          bestPuD2 = d2;
          bestPu = pu;
        }
      }
      if (bestPu) {
        chosenAngle = Math.atan2(bestPu.y - s.y, bestPu.x - s.x);
        if (s.personality === "Dasher" && s.mass > 90) wantBoost = true;
      }

      // Personality-specific targeting
      if (chosenAngle === null && (s.personality === "Hunter" || s.personality === "Dasher")) {
        let prey = null;
        let bestPreyD2 = 520 * 520;
        for (const other of snakes) {
          if (!other.alive || other.id === s.id) continue;
          const d2 = dist2(s.x, s.y, other.x, other.y);
          if (d2 < bestPreyD2 && other.mass <= s.mass * 1.25) {
            bestPreyD2 = d2;
            prey = other;
          }
        }
        if (prey) {
          // Aim ahead of prey to cut them off!
          const leadX = prey.x + Math.cos(prey.angle) * 140;
          const leadY = prey.y + Math.sin(prey.angle) * 140;
          chosenAngle = Math.atan2(leadY - s.y, leadX - s.x);
          if (bestPreyD2 < 320 * 320 && s.mass > 95) {
            wantBoost = true;
            s.aiBoostTimer = 0.7;
          }
        }
      }

      if (chosenAngle === null && s.personality === "Coiler") {
        // Seek dense loot or circle gently
        let bestOrb = null;
        let bestScore = -1;
        for (let i = 0; i < orbs.length; i += 2) {
          const o = orbs[i];
          const d2 = dist2(s.x, s.y, o.x, o.y);
          if (d2 < 460 * 460) {
            const sc = (o.isLoot ? o.value * 3 : o.value) / (Math.sqrt(d2) + 40);
            if (sc > bestScore) { bestScore = sc; bestOrb = o; }
          }
        }
        if (bestOrb) {
          chosenAngle = Math.atan2(bestOrb.y - s.y, bestOrb.x - s.x) + Math.sin(elapsed * 2.2 + s.id) * 0.35;
        }
      }

      // Default / Scavenger: seek highest-value nearby orb
      if (chosenAngle === null) {
        let bestOrb = null;
        let bestScore = -1;
        for (let i = 0; i < orbs.length; i += 2) {
          const o = orbs[i];
          const d2 = dist2(s.x, s.y, o.x, o.y);
          if (d2 < 520 * 520) {
            const sc = (o.isLoot ? o.value * 3.5 : o.value) / (Math.sqrt(d2) + 30);
            if (sc > bestScore) { bestScore = sc; bestOrb = o; }
          }
        }
        if (bestOrb) {
          chosenAngle = Math.atan2(bestOrb.y - s.y, bestOrb.x - s.x);
          if (bestOrb.isLoot && s.personality === "Scavenger" && s.mass > 85) {
            wantBoost = true;
            s.aiBoostTimer = 0.5;
          }
        } else {
          s.aiWanderAngle += (rng() - 0.5) * 0.9;
          chosenAngle = s.aiWanderAngle;
        }
      }

      s.targetAngle = chosenAngle;
      s.boosting = (wantBoost || s.aiBoostTimer > 0) && s.mass > MIN_BOOST_MASS + 25;
    }
  }

  function eliminateSnake(victim, killer, reason) {
    if (!victim.alive) return;
    victim.alive = false;

    // Burst into glowing loot orbs along body
    const dropTotal = Math.max(30, victim.mass * 0.72);
    const step = Math.max(1, Math.floor(victim.segments.length / 26));
    const count = Math.max(6, Math.floor(victim.segments.length / step));
    const perOrb = Math.max(4, Math.round(dropTotal / count));
    for (let i = 0; i < victim.segments.length; i += step) {
      const seg = victim.segments[i];
      const col = victim.skin.colors[i % victim.skin.colors.length];
      spawnOrb(
        seg.x + (Math.random() - 0.5) * 18,
        seg.y + (Math.random() - 0.5) * 18,
        perOrb,
        col,
        true
      );
    }
    spawnParticles(victim.x, victim.y, victim.skin.glow, 24, 240);

    if (killer && killer.id !== victim.id) {
      killer.kills++;
      addKillFeed(killer.name + " eliminated " + victim.name);
      if (killer.isPlayer) {
        AudioMgr.playSfx("kill", 80);
        screenShake = 10;
        addFloatingText(victim.x, victim.y - 20, "ELIMINATED! +LOOT", "#ffcf40");
      }
    } else {
      addKillFeed(victim.name + " " + (reason || "was consumed by the storm"));
    }

    if (victim.isPlayer) {
      AudioMgr.playSfx("die", 100);
      screenShake = 14;
      endRun(false, killer ? "Cut off by " + killer.name : reason || "Consumed by the Neon Storm");
    } else if (selectedMode === "blitz") {
      respawnAiSnake(victim);
    }
  }

  function endRun(victory, reasonText) {
    if (state === "ended") return;
    state = "ended";

    const aliveSorted = getSortedSnakes();
    let finalRank = aliveSorted.findIndex((s) => s.isPlayer) + 1;
    if (victory) finalRank = 1;
    else if (finalRank <= 0) finalRank = snakes.filter((s) => s.alive).length + 1;

    const prevUnlocked = new Set(SKINS.filter((sk) => sk.isUnlocked(saveData)).map((sk) => sk.id));

    const finalMass = Math.floor(player.mass);
    if (finalMass > saveData.bestMass) saveData.bestMass = finalMass;
    saveData.totalKills += player.kills;
    if (victory) saveData.wins += 1;

    if (selectedMode === "daily") {
      const today = getTodaySeed();
      if (saveData.dailyDate !== today || finalMass > saveData.dailyBest) {
        saveData.dailyDate = today;
        saveData.dailyBest = finalMass;
      }
    }
    persistSave();

    const newlyUnlocked = SKINS.filter((sk) => sk.isUnlocked(saveData) && !prevUnlocked.has(sk.id));
    if (newlyUnlocked.length > 0) {
      unlockToast.textContent = "NEW SKIN UNLOCKED: " + newlyUnlocked.map((s) => s.name).join(", ") + "!";
      unlockToast.classList.remove("hidden");
      AudioMgr.playSfx("unlock", 50);
    } else {
      unlockToast.classList.add("hidden");
    }

    if (victory) {
      AudioMgr.playSfx("win", 50);
      endBadge.textContent = "VICTORY ROYALE";
      endBadge.classList.add("victory");
      endTitle.textContent = "ARENA CHAMPION!";
    } else {
      endBadge.textContent = "ELIMINATED";
      endBadge.classList.remove("victory");
      endTitle.textContent = "RUN COMPLETE";
    }

    endReason.textContent = reasonText;
    endMass.textContent = String(finalMass);
    endKills.textContent = String(player.kills);
    endRank.textContent = "#" + finalRank;
    endTime.textContent = formatTime(elapsed);

    endOverlay.classList.remove("hidden");
  }

  function getSortedSnakes() {
    return snakes.filter((s) => s.alive).sort((a, b) => b.mass - a.mass);
  }

  // Main Update
  function update(dt) {
    if (state !== "playing") return;

    elapsed += dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt * 28);

    // Mode timers & storm
    if (selectedMode === "blitz") {
      blitzRemaining -= dt;
      if (blitzRemaining <= 0) {
        blitzRemaining = 0;
        const ranked = getSortedSnakes();
        const isFirst = ranked.length > 0 && ranked[0].isPlayer;
        endRun(isFirst, isFirst ? "2-Minute Blitz Champion!" : "Time expired — finished #" + (ranked.findIndex((s) => s.isPlayer) + 1));
        return;
      }
    } else {
      // Shrinking storm ring in Royale & Daily modes
      stormTimer -= dt;
      if (stormTimer <= 0 && stormPhase < 5) {
        stormPhase++;
        stormTimer = 22;
        const radii = [2200, 1750, 1300, 900, 560, 320];
        stormTargetRadius = radii[stormPhase];
        AudioMgr.playSfx("storm", 200);
        showBanner("NEON STORM SHRINKING — PHASE " + stormPhase + "!", 2500);
      }
      if (stormRadius > stormTargetRadius) {
        stormRadius = Math.max(stormTargetRadius, stormRadius - dt * 36);
      }
    }

    // Player steering
    if (player && player.alive) {
      const leftKey = input.keys["a"] || input.keys["arrowleft"];
      const rightKey = input.keys["d"] || input.keys["arrowright"];
      if (leftKey || rightKey) {
        input.pointerActive = false;
        const turnRate = 4.4;
        if (leftKey) player.targetAngle = player.angle - turnRate * dt * 2.4;
        if (rightKey) player.targetAngle = player.angle + turnRate * dt * 2.4;
      } else if (input.pointerActive) {
        const dx = input.pointerX - width / 2;
        const dy = input.pointerY - height / 2;
        if (dx * dx + dy * dy > 16) {
          player.targetAngle = Math.atan2(dy, dx);
        }
      }
      const wantBoost = !!(input.mouseDown || input.keys[" "] || input.touchBoost);
      player.boosting = wantBoost && player.mass > MIN_BOOST_MASS;
      if (player.boosting) {
        boostUsedFrames++;
        AudioMgr.playSfx("boost", 380);
      }
    }

    // Update all snakes
    for (const s of snakes) {
      if (!s.alive) continue;
      if (!s.isPlayer) updateAI(s, dt);

      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
      for (const pk of Object.keys(s.powerups)) {
        if (s.powerups[pk] > 0) s.powerups[pk] = Math.max(0, s.powerups[pk] - dt);
      }

      // Smooth 360-degree turn
      const maxTurn = (s.boosting ? 4.1 : 5.0) * dt;
      const diff = angleDiff(s.targetAngle, s.angle);
      s.angle += clamp(diff, -maxTurn, maxTurn);

      // Boost mass cost & glowing trail orbs
      let speed = BASE_SPEED;
      if (s.boosting && s.mass > MIN_BOOST_MASS) {
        speed = BOOST_SPEED;
        const drain = 22 * dt;
        s.mass = Math.max(MIN_BOOST_MASS, s.mass - drain);
        s.boostDropAccum += drain;
        if (s.boostDropAccum >= 5) {
          s.boostDropAccum -= 5;
          const tail = s.segments[s.segments.length - 1] || { x: s.x, y: s.y };
          spawnOrb(tail.x, tail.y, 3, s.skin.glow, false);
          spawnParticles(tail.x, tail.y, s.skin.glow, 2, 70);
        }
      } else {
        s.boosting = false;
      }

      // Move head
      s.x += Math.cos(s.angle) * speed * dt;
      s.y += Math.sin(s.angle) * speed * dt;
      s.radius = getSnakeRadius(s.mass);

      // Update segments smoothly
      s.segments[0].x = s.x;
      s.segments[0].y = s.y;
      for (let i = 1; i < s.segments.length; i++) {
        const prev = s.segments[i - 1];
        const cur = s.segments[i];
        const dx = prev.x - cur.x;
        const dy = prev.y - cur.y;
        const d = Math.hypot(dx, dy) || 0.0001;
        if (d > SEG_SPACING) {
          const ratio = (d - SEG_SPACING) / d;
          cur.x += dx * ratio;
          cur.y += dy * ratio;
        }
      }

      const desiredLen = getTargetSegments(s.mass);
      while (s.segments.length < desiredLen) {
        const tail = s.segments[s.segments.length - 1];
        s.segments.push({ x: tail.x, y: tail.y });
      }
      while (s.segments.length > desiredLen && s.segments.length > 10) {
        s.segments.pop();
      }

      // Storm & hard boundary check
      const distCenter = Math.hypot(s.x, s.y);
      if (distCenter > ARENA_RADIUS + 40) {
        eliminateSnake(s, null, "hit the arena barrier");
        continue;
      }
      if (selectedMode !== "blitz" && distCenter > stormRadius) {
        s.mass -= 52 * dt;
        if (Math.random() < 0.25) spawnParticles(s.x, s.y, "#ff2a7a", 1, 90);
        if (s.mass < 25) {
          eliminateSnake(s, null, "was consumed by the Neon Storm");
          continue;
        }
      }
    }

    // Orb collection & Magnet Aura
    for (let i = orbs.length - 1; i >= 0; i--) {
      const o = orbs[i];
      let collected = false;
      for (const s of snakes) {
        if (!s.alive) continue;
        const magRange = s.powerups.magnet > 0 ? 240 : 52 + s.radius;
        const d2 = dist2(s.x, s.y, o.x, o.y);
        if (d2 < (s.radius + o.radius + 8) * (s.radius + o.radius + 8)) {
          const mult = s.powerups.double > 0 ? 2 : 1;
          s.mass += o.value * mult;
          if (s.isPlayer) {
            orbsCollected++;
            AudioMgr.playSfx(o.isLoot ? "big_orb" : "orb", 55);
          }
          spawnParticles(o.x, o.y, o.color, o.isLoot ? 6 : 3, 110);
          orbs.splice(i, 1);
          collected = true;
          break;
        } else if (d2 < magRange * magRange) {
          const d = Math.sqrt(d2) || 1;
          const pull = s.powerups.magnet > 0 ? 480 : 180;
          o.x += ((s.x - o.x) / d) * pull * dt;
          o.y += ((s.y - o.y) / d) * pull * dt;
        }
      }
      if (collected) continue;
    }

    // Power-up collection
    for (let i = powerups.length - 1; i >= 0; i--) {
      const pu = powerups[i];
      for (const s of snakes) {
        if (!s.alive) continue;
        const rSum = s.radius + pu.radius + 6;
        if (dist2(s.x, s.y, pu.x, pu.y) < rSum * rSum) {
          const meta = POWERUP_TYPES[pu.type];
          s.powerups[pu.type] = meta.duration;
          spawnParticles(pu.x, pu.y, meta.color, 18, 200);
          if (s.isPlayer) {
            AudioMgr.playSfx("powerup", 80);
            addFloatingText(pu.x, pu.y - 16, meta.label + "!", meta.color);
          }
          powerups.splice(i, 1);
          break;
        }
      }
    }

    // Snake-to-Snake Body Collisions
    for (const s of snakes) {
      if (!s.alive || s.invuln > 0 || s.powerups.ghost > 0) continue;
      for (const other of snakes) {
        if (!other.alive || other.id === s.id) continue;
        // Skip checking if other is in ghost phase
        if (other.powerups.ghost > 0) continue;

        let hit = false;
        const hitDist = s.radius * 0.72 + other.radius * 0.85;
        const hitDist2 = hitDist * hitDist;

        for (let k = 0; k < other.segments.length; k++) {
          const seg = other.segments[k];
          if (dist2(s.x, s.y, seg.x, seg.y) < hitDist2) {
            // Head-to-head tiebreaker: larger snake wins
            if (k === 0 && s.mass > other.mass * 1.15) {
              continue;
            }
            hit = true;
            break;
          }
        }

        if (hit) {
          if (s.powerups.shield > 0) {
            // Plasma Shield absorbs collision!
            s.powerups.shield = 0;
            s.invuln = 0.85;
            s.angle += Math.PI;
            s.targetAngle = s.angle;
            spawnParticles(s.x, s.y, "#38ffa0", 20, 220);
            if (s.isPlayer) {
              AudioMgr.playSfx("powerup", 60);
              screenShake = 8;
              addFloatingText(s.x, s.y - 18, "SHIELD SAVED!", "#38ffa0");
            }
          } else {
            eliminateSnake(s, other);
          }
          break;
        }
      }
    }

    // Replenish orbs & power-ups
    if (orbs.length < 320 && Math.random() < 0.7) spawnRandomOrb();
    if (powerups.length < 7 && Math.random() < 0.015) spawnPowerup();

    // Check Royale / Daily victory condition
    if (selectedMode !== "blitz" && player && player.alive) {
      const aliveCount = snakes.filter((s) => s.alive).length;
      if (aliveCount === 1) {
        endRun(true, "You outlasted every rival in the Neon Hex Arena!");
        return;
      }
    }

    // Update particles, floating texts, kill feed
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    for (let i = floatingTexts.length - 1; i >= 0; i--) {
      const ft = floatingTexts[i];
      ft.y -= 38 * dt;
      ft.life -= dt;
      if (ft.life <= 0) floatingTexts.splice(i, 1);
    }
    let feedChanged = false;
    for (let i = killEvents.length - 1; i >= 0; i--) {
      killEvents[i].ttl -= dt;
      if (killEvents[i].ttl <= 0) {
        killEvents.splice(i, 1);
        feedChanged = true;
      }
    }
    if (feedChanged) renderKillFeed();

    // Smooth camera follow
    if (player) {
      camera.x += (player.x - camera.x) * Math.min(1, dt * 8);
      camera.y += (player.y - camera.y) * Math.min(1, dt * 8);
      const targetZoom = clamp(1.04 - Math.sqrt(Math.max(0, player.mass - 100)) * 0.009, 0.68, 1.04);
      camera.zoom += (targetZoom - camera.zoom) * Math.min(1, dt * 3);
    }

    hudAccum += dt;
    if (hudAccum >= 0.12) {
      hudAccum = 0;
      updateHud();
    }
  }

  function updateHud() {
    if (!player) return;
    hudMass.textContent = String(Math.floor(player.mass));
    hudKills.textContent = String(player.kills);

    const aliveSorted = getSortedSnakes();
    if (selectedMode === "blitz") {
      hudModeValue.textContent = "BLITZ";
      hudTimer.textContent = formatTime(blitzRemaining);
    } else {
      hudModeValue.textContent = String(aliveSorted.length);
      hudTimer.textContent = formatTime(elapsed);
    }

    const boostPct = clamp(((player.mass - MIN_BOOST_MASS) / 200) * 100, 0, 100);
    boostBarFill.style.width = boostPct + "%";

    // Power-up bars
    let puHtml = "";
    for (const [k, meta] of Object.entries(POWERUP_TYPES)) {
      const rem = player.powerups[k];
      if (rem > 0) {
        const pct = clamp((rem / meta.duration) * 100, 0, 100);
        puHtml +=
          '<div class="pu-chip" style="border-color:' + meta.color + ';color:' + meta.color + '">' +
          "<span>" + meta.label + "</span>" +
          '<div class="pu-bar"><div class="pu-bar-fill" style="width:' + pct + '%;background:' + meta.color + '"></div></div>' +
          "</div>";
      }
    }
    powerupBars.innerHTML = puHtml;

    // Leaderboard Top 5 + Player Rank
    const top5 = aliveSorted.slice(0, 5);
    leaderboardList.innerHTML = top5.map((s, idx) =>
      '<li class="' + (s.isPlayer ? "is-player" : "") + '"><span>#' + (idx + 1) + " " + s.name + "</span><span>" + Math.floor(s.mass) + "</span></li>"
    ).join("");
    const pRank = aliveSorted.findIndex((s) => s.isPlayer) + 1;
    playerRankRow.innerHTML =
      "<span>YOUR RANK: " + (pRank > 0 ? "#" + pRank + " / " + aliveSorted.length : "OUT") + "</span>" +
      "<span>" + Math.floor(player.mass) + "</span>";
  }

  // Rendering
  function drawHexGrid(camX, camY, zoom) {
    const hexR = 64;
    const hexW = hexR * 1.5;
    const hexH = hexR * Math.sqrt(3);
    const halfW = (width / 2) / zoom + hexR * 2;
    const halfH = (height / 2) / zoom + hexR * 2;

    const minCol = Math.floor((camX - halfW) / hexW);
    const maxCol = Math.ceil((camX + halfW) / hexW);
    const minRow = Math.floor((camY - halfH) / hexH);
    const maxRow = Math.ceil((camY + halfH) / hexH);

    ctx.strokeStyle = "rgba(0, 210, 255, 0.085)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();

    for (let col = minCol; col <= maxCol; col++) {
      const cx = col * hexW;
      const yOffset = (col & 1) ? hexH * 0.5 : 0;
      for (let row = minRow; row <= maxRow; row++) {
        const cy = row * hexH + yOffset;
        if (cx * cx + cy * cy > (ARENA_RADIUS + 160) * (ARENA_RADIUS + 160)) continue;
        for (let side = 0; side < 6; side++) {
          const a = (Math.PI / 3) * side;
          const px = cx + Math.cos(a) * (hexR - 3);
          const py = cy + Math.sin(a) * (hexR - 3);
          if (side === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
    }
    ctx.stroke();
  }

  function drawSnake(s) {
    if (!s.alive) return;
    ctx.save();
    if (s.powerups.ghost > 0) ctx.globalAlpha = 0.45;
    else if (s.invuln > 0 && Math.floor(elapsed * 16) % 2 === 0) ctx.globalAlpha = 0.65;

    const segs = s.segments;
    const colors = s.skin.colors;

    // Boost aura
    if (s.boosting) {
      ctx.beginPath();
      for (let i = 0; i < segs.length; i += 2) {
        if (i === 0) ctx.moveTo(segs[i].x, segs[i].y);
        else ctx.lineTo(segs[i].x, segs[i].y);
      }
      ctx.strokeStyle = s.skin.glow;
      ctx.lineWidth = s.radius * 2.55;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalAlpha = (s.powerups.ghost > 0 ? 0.15 : 0.22);
      ctx.stroke();
      ctx.globalAlpha = s.powerups.ghost > 0 ? 0.45 : 1;
    }

    // Draw segments tail-to-head
    for (let i = segs.length - 1; i >= 0; i--) {
      const seg = segs[i];
      const t = i / Math.max(1, segs.length - 1);
      const r = s.radius * (1 - t * 0.45);
      const col = colors[Math.floor(i / 3) % colors.length];
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(seg.x, seg.y, r, 0, Math.PI * 2);
      ctx.fill();

      // Subtle inner neon ridge every few segments
      if (i % 3 === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.beginPath();
        ctx.arc(seg.x, seg.y, r * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Active Shield Ring
    if (s.powerups.shield > 0) {
      ctx.strokeStyle = "#38ffa0";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius + 9 + Math.sin(elapsed * 8) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active Magnet Ring
    if (s.powerups.magnet > 0) {
      ctx.strokeStyle = "rgba(0, 240, 255, 0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(s.x, s.y, 70 + Math.sin(elapsed * 6) * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Eyes on Head
    const eyeOff = s.radius * 0.48;
    const eyeFwd = s.radius * 0.38;
    const perp = s.angle + Math.PI / 2;
    const ex1 = s.x + Math.cos(s.angle) * eyeFwd + Math.cos(perp) * eyeOff;
    const ey1 = s.y + Math.sin(s.angle) * eyeFwd + Math.sin(perp) * eyeOff;
    const ex2 = s.x + Math.cos(s.angle) * eyeFwd - Math.cos(perp) * eyeOff;
    const ey2 = s.y + Math.sin(s.angle) * eyeFwd - Math.sin(perp) * eyeOff;
    const er = Math.max(3, s.radius * 0.27);

    ctx.fillStyle = s.skin.eye;
    ctx.beginPath();
    ctx.arc(ex1, ey1, er, 0, Math.PI * 2);
    ctx.arc(ex2, ey2, er, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#060913";
    const px = Math.cos(s.angle) * (er * 0.35);
    const py = Math.sin(s.angle) * (er * 0.35);
    ctx.beginPath();
    ctx.arc(ex1 + px, ey1 + py, er * 0.5, 0, Math.PI * 2);
    ctx.arc(ex2 + px, ey2 + py, er * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Nameplate
    ctx.globalAlpha = 0.9;
    ctx.font = "700 12px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = s.isPlayer ? "#00f0ff" : "#dbeeff";
    ctx.fillText(s.name + (s.isPlayer ? "" : " (" + s.personality[0] + ")"), s.x, s.y - s.radius - 10);

    ctx.restore();
  }

  function drawMinimap() {
    const size = 144;
    const r = size / 2;
    const cx = width - r - 16;
    const cy = height - r - 16;
    const scale = (r - 8) / ARENA_RADIUS;

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(6, 11, 24, 0.84)";
    ctx.fill();
    ctx.strokeStyle = "rgba(0, 240, 255, 0.45)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Storm ring on minimap
    if (selectedMode !== "blitz") {
      ctx.beginPath();
      ctx.arc(cx, cy, stormRadius * scale, 0, Math.PI * 2);
      ctx.strokeStyle = "#ff2a7a";
      ctx.lineWidth = 2;
      ctx.stroke();

      if (stormTargetRadius < stormRadius) {
        ctx.beginPath();
        ctx.arc(cx, cy, stormTargetRadius * scale, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Powerups
    for (const pu of powerups) {
      ctx.fillStyle = POWERUP_TYPES[pu.type].color;
      ctx.fillRect(cx + pu.x * scale - 1.5, cy + pu.y * scale - 1.5, 3, 3);
    }

    // AI snakes
    for (const s of snakes) {
      if (!s.alive || s.isPlayer) continue;
      ctx.fillStyle = s.skin.glow;
      ctx.beginPath();
      ctx.arc(cx + s.x * scale, cy + s.y * scale, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player dot
    if (player && player.alive) {
      const px = cx + player.x * scale;
      const py = cy + player.y * scale;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(px, py, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }

  function render() {
    // Deep cyber background
    const grad = ctx.createRadialGradient(width / 2, height / 2, 40, width / 2, height / 2, Math.max(width, height) * 0.75);
    grad.addColorStop(0, "#0b1428");
    grad.addColorStop(1, "#040711");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    const shakeX = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
    const shakeY = screenShake > 0 ? (Math.random() - 0.5) * screenShake : 0;
    ctx.translate(width / 2 + shakeX, height / 2 + shakeY);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-camera.x, -camera.y);

    // Hex-grid arena
    drawHexGrid(camera.x, camera.y, camera.zoom);

    // Outer arena boundary
    ctx.strokeStyle = "rgba(0, 240, 255, 0.55)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(0, 0, ARENA_RADIUS, 0, Math.PI * 2);
    ctx.stroke();

    // Storm ring
    if (selectedMode !== "blitz") {
      // Shaded danger band outside storm
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, ARENA_RADIUS + 400, 0, Math.PI * 2);
      ctx.arc(0, 0, stormRadius, 0, Math.PI * 2, true);
      ctx.fillStyle = "rgba(255, 28, 108, 0.14)";
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = "#ff2a7a";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(0, 0, stormRadius, 0, Math.PI * 2);
      ctx.stroke();

      if (stormTargetRadius < stormRadius) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
        ctx.lineWidth = 2;
        ctx.setLineDash([14, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, stormTargetRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // View frustum bounds for culling
    const viewW = (width / 2) / camera.zoom + 80;
    const viewH = (height / 2) / camera.zoom + 80;

    // Draw Orbs
    for (const o of orbs) {
      if (Math.abs(o.x - camera.x) > viewW || Math.abs(o.y - camera.y) > viewH) continue;
      const pulse = 1 + Math.sin(elapsed * 5 + o.phase) * 0.16;
      const r = o.radius * pulse;
      ctx.fillStyle = o.color;
      ctx.globalAlpha = 0.25;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(o.x, o.y, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw Power-Up Orbs
    for (const pu of powerups) {
      if (Math.abs(pu.x - camera.x) > viewW || Math.abs(pu.y - camera.y) > viewH) continue;
      const meta = POWERUP_TYPES[pu.type];
      const pulse = 1 + Math.sin(elapsed * 6 + pu.phase) * 0.14;
      const r = pu.radius * pulse;

      ctx.save();
      ctx.fillStyle = meta.color;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = "rgba(8, 14, 28, 0.9)";
      ctx.strokeStyle = meta.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = meta.color;
      ctx.font = "900 12px 'Segoe UI', system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(meta.icon, pu.x, pu.y + 1);
      ctx.restore();
    }

    // Draw Snakes
    for (const s of snakes) drawSnake(s);

    // Draw Particles
    for (const p of particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating Texts
    ctx.font = "900 15px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const ft of floatingTexts) {
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    ctx.restore();

    if (state === "playing" || state === "paused") {
      drawMinimap();
    }
  }

  // Menu Background Demo Animation
  function initMenuDemo() {
    snakes = [];
    orbs = [];
    powerups = [];
    for (let i = 0; i < 120; i++) spawnRandomOrb();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      snakes.push(createSnake({
        id: 900 + i,
        name: AI_NAMES[i],
        isPlayer: false,
        personality: PERSONALITIES[i % 4],
        skin: SKINS[i % SKINS.length],
        x: Math.cos(a) * 320,
        y: Math.sin(a) * 240,
        angle: a + 1.2,
        mass: 120
      }));
    }
  }

  // Main Loop
  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    if (state === "menu") {
      elapsed += dt;
      camera.x = Math.cos(elapsed * 0.18) * 180;
      camera.y = Math.sin(elapsed * 0.14) * 120;
      camera.zoom = 0.85;
      for (const s of snakes) {
        s.angle += Math.sin(elapsed * 0.8 + s.id) * dt * 0.9;
        s.x += Math.cos(s.angle) * 130 * dt;
        s.y += Math.sin(s.angle) * 130 * dt;
        if (Math.hypot(s.x, s.y) > 700) s.angle = Math.atan2(-s.y, -s.x);
        s.segments[0].x = s.x;
        s.segments[0].y = s.y;
        for (let i = 1; i < s.segments.length; i++) {
          const prev = s.segments[i - 1], cur = s.segments[i];
          const dx = prev.x - cur.x, dy = prev.y - cur.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d > SEG_SPACING) {
            cur.x += (dx * (d - SEG_SPACING)) / d;
            cur.y += (dy * (d - SEG_SPACING)) / d;
          }
        }
      }
    } else {
      update(dt);
    }

    render();
    requestAnimationFrame(loop);
  }

  // Read-only state inspection for QA
  window.__NSR_STATE__ = () => ({
    state,
    mode: selectedMode,
    elapsed: Number(elapsed.toFixed(2)),
    playerAlive: player ? player.alive : false,
    playerMass: player ? Math.floor(player.mass) : 0,
    playerKills: player ? player.kills : 0,
    playerX: player ? Math.round(player.x) : 0,
    playerY: player ? Math.round(player.y) : 0,
    playerBoosting: player ? player.boosting : false,
    orbsCollected,
    boostUsedFrames,
    aliveSnakes: snakes.filter((s) => s.alive).length,
    totalOrbs: orbs.length,
    totalPowerups: powerups.length,
    stormRadius: Math.round(stormRadius)
  });

  refreshMenuUI();
  initMenuDemo();
  requestAnimationFrame(loop);
})();
