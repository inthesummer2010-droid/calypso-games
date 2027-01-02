(() => {
  "use strict";

  const STORAGE_KEY = "calypso_helicopter_rescue_v1";
  const W = 1120;
  const H = 620;
  const WORLD_W = 2600;
  const GROUND_Y = 565;

  // 5 Helicopter Upgrades
  const UPGRADES = [
    { id: "rotors", name: "Turbo Rotors", desc: "+15% flight speed & agility per level", max: 5, baseCost: 60 },
    { id: "hull", name: "Reinforced Hull", desc: "+25 max hull integrity per level", max: 5, baseCost: 70 },
    { id: "winch", name: "Rapid Winch", desc: "Faster cable speed & wider rescue magnet", max: 5, baseCost: 65 },
    { id: "flares", name: "Pulse Flare Cannon", desc: "Faster fire rate & multi-flare spread", max: 5, baseCost: 80 },
    { id: "cabin", name: "Rescue Cabin", desc: "+1 survivor capacity per trip (up to 5)", max: 4, baseCost: 90 }
  ];

  // 12 Rescue Missions
  const MISSIONS = [
    { id: 1, name: "Neon Skyline Alpha", survivors: 3, drones: 1, lightningInterval: 6.5, fireCount: 2, reward: 80 },
    { id: 2, name: "Midtown Blackout", survivors: 4, drones: 2, lightningInterval: 5.8, fireCount: 3, reward: 100 },
    { id: 3, name: "Cyber Harbor Blaze", survivors: 4, drones: 2, lightningInterval: 5.2, fireCount: 3, reward: 120 },
    { id: 4, name: "Thunder Spire", survivors: 5, drones: 3, lightningInterval: 4.5, fireCount: 4, reward: 140 },
    { id: 5, name: "Drone Blockade", survivors: 5, drones: 4, lightningInterval: 4.6, fireCount: 4, reward: 160 },
    { id: 6, name: "Inferno Towers", survivors: 6, drones: 4, lightningInterval: 4.1, fireCount: 5, reward: 185 },
    { id: 7, name: "Plasma Monsoon", survivors: 6, drones: 5, lightningInterval: 3.6, fireCount: 5, reward: 210 },
    { id: 8, name: "Skyway Evacuation", survivors: 7, drones: 5, lightningInterval: 3.4, fireCount: 6, reward: 240 },
    { id: 9, name: "Rogue Swarm Sector", survivors: 7, drones: 6, lightningInterval: 3.2, fireCount: 6, reward: 270 },
    { id: 10, name: "High Voltage Core", survivors: 8, drones: 6, lightningInterval: 2.9, fireCount: 7, reward: 310 },
    { id: 11, name: "Cataclysm Ridge", survivors: 9, drones: 7, lightningInterval: 2.6, fireCount: 7, reward: 360 },
    { id: 12, name: "Omega Storm Rescue", survivors: 10, drones: 8, lightningInterval: 2.3, fireCount: 8, reward: 450 }
  ];

  // Audio Engine (bundled CC0 .ogg)
  class AudioEngine {
    constructor() {
      this.muted = false;
      this.bgm = new Audio("./assets/audio/bgm.ogg");
      this.bgm.loop = true;
      this.bgm.volume = 0.28;
      this.sfx = {};
      const names = ["flare", "winch", "pickup", "rescued", "hit", "explode", "upgrade", "mission", "ui"];
      for (const n of names) {
        const a = new Audio("./assets/audio/" + n + ".ogg");
        a.preload = "auto";
        this.sfx[n] = a;
      }
      this.started = false;
    }
    unlock() {
      if (this.started) return;
      this.started = true;
      if (!this.muted) this.bgm.play().catch(() => {});
    }
    setMuted(m) {
      this.muted = m;
      if (m) this.bgm.pause();
      else if (this.started) this.bgm.play().catch(() => {});
    }
    play(name, vol = 0.65) {
      if (this.muted) return;
      const base = this.sfx[name];
      if (!base) return;
      try {
        const c = base.cloneNode();
        c.volume = vol;
        c.play().catch(() => {});
      } catch (_) {}
    }
  }

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          credits: p.credits || 0,
          bestScore: p.bestScore || 0,
          clearedMissions: Array.isArray(p.clearedMissions) ? p.clearedMissions : [],
          upgrades: Object.assign({ rotors: 1, hull: 1, winch: 1, flares: 1, cabin: 1 }, p.upgrades || {}),
          muted: !!p.muted
        };
      }
    } catch (_) {}
    return {
      credits: 0,
      bestScore: 0,
      clearedMissions: [],
      upgrades: { rotors: 1, hull: 1, winch: 1, flares: 1, cabin: 1 },
      muted: false
    };
  }

  let save = loadSave();
  function persistSave() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch (_) {}
  }

  const audio = new AudioEngine();
  audio.setMuted(save.muted);

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const elMission = document.getElementById("hud-mission");
  const elRescued = document.getElementById("hud-rescued");
  const elOnboard = document.getElementById("hud-onboard");
  const elScore = document.getElementById("hud-score");
  const elCredits = document.getElementById("hud-credits");
  const elHull = document.getElementById("hud-hull");
  const elHullFill = document.getElementById("hull-fill");
  const elWinch = document.getElementById("hud-winch");
  const elRadar = document.getElementById("hud-radar");
  const elMuteBtn = document.getElementById("btn-mute");
  const elToast = document.getElementById("toast");

  const overlays = {
    menu: document.getElementById("menu-overlay"),
    upgrades: document.getElementById("upgrades-overlay"),
    missions: document.getElementById("missions-overlay"),
    result: document.getElementById("result-overlay"),
    pause: document.getElementById("pause-overlay")
  };

  function showOverlay(name) {
    for (const k of Object.keys(overlays)) overlays[k].classList.toggle("hidden", k !== name);
  }
  function hideAllOverlays() {
    for (const k of Object.keys(overlays)) overlays[k].classList.add("hidden");
  }

  let toastTimer = 0;
  function showToast(msg) {
    elToast.textContent = msg;
    elToast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToast.classList.add("hidden"), 2500);
  }

  // Background skyline & rain
  const farBuildings = Array.from({ length: 28 }, (_, i) => ({
    x: i * 115,
    w: 75 + (i * 29) % 45,
    h: 130 + (i * 67) % 210,
    color: i % 3 === 0 ? "#00f5ff" : i % 3 === 1 ? "#ff2fd0" : "#7c4dff"
  }));
  const rainDrops = Array.from({ length: 95 }, (_, i) => ({
    x: (i * 137.5) % W,
    y: (i * 89.3) % H,
    len: 12 + (i % 4) * 5,
    spd: 520 + (i % 5) * 70
  }));

  // Game State
  let mode = "mission"; // "mission" | "endless"
  let screen = "menu"; // "menu" | "playing" | "paused" | "result"
  let missionIdx = 0;
  let elapsed = 0;
  let cameraX = 0;
  let screenShake = 0;
  let score = 0;
  let rescuedCount = 0;
  let targetSurvivors = 3;
  let endlessWave = 1;

  // Entities
  const helipad = { x: 80, y: GROUND_Y - 26, w: 190, h: 26 };
  let heli = null;
  let buildings = [];
  let survivors = [];
  let drones = [];
  let flares = [];
  let enemyBolts = [];
  let lightnings = [];
  let particles = [];
  let lightningTimer = 4.0;
  let droneSpawnTimer = 5.0;
  let fireCooldown = 0;
  let mouseWorld = { x: 500, y: 250 };
  const keys = {};

  function getStats() {
    const u = save.upgrades;
    return {
      maxSpeed: 310 + (u.rotors - 1) * 48,
      accel: 780 + (u.rotors - 1) * 110,
      maxHull: 100 + (u.hull - 1) * 25,
      winchSpeed: 190 + (u.winch - 1) * 42,
      winchMaxLen: 175 + (u.winch - 1) * 15,
      winchMagnet: 34 + (u.winch - 1) * 8,
      flareCooldown: Math.max(0.14, 0.34 - (u.flares - 1) * 0.045),
      flareCount: u.flares >= 4 ? 3 : u.flares >= 2 ? 2 : 1,
      flareDamage: 1 + Math.floor((u.flares - 1) / 2),
      cabinCapacity: 1 + u.cabin
    };
  }

  function generateCity(missionCfg) {
    buildings = [];
    survivors = [];
    drones = [];
    flares = [];
    enemyBolts = [];
    lightnings = [];
    particles = [];

    // Create 8 neon skyscrapers across x=390..2480
    const count = 8;
    const spacing = (WORLD_W - 520) / count;
    const colors = ["#00f5ff", "#ff2fd0", "#38ff8c", "#ffd447", "#8f5bff"];
    for (let i = 0; i < count; i++) {
      const bx = Math.round(380 + i * spacing + (i % 2) * 18);
      const bw = 155 + ((i * 37) % 45);
      const bh = 160 + ((i * 73 + missionIdx * 41) % 200);
      const by = GROUND_Y - bh;
      const hasFire = i < missionCfg.fireCount;
      buildings.push({
        x: bx, y: by, w: bw, h: bh,
        accent: colors[(i + missionIdx) % colors.length],
        fireX: hasFire ? bx + 26 + ((i * 53) % Math.max(30, bw - 60)) : null,
        hasFire
      });
    }

    // Place stranded survivors on rooftops away from open fire
    for (let s = 0; s < missionCfg.survivors; s++) {
      const b = buildings[s % buildings.length];
      let sx = b.x + 28 + ((s * 43 + 35) % Math.max(30, b.w - 56));
      if (b.hasFire && Math.abs(sx - b.fireX) < 34) {
        sx = b.fireX > b.x + b.w / 2 ? b.x + 26 : b.x + b.w - 26;
      }
      survivors.push({
        id: s,
        x: sx,
        y: b.y - 14,
        state: "waiting", // "waiting" | "winched" | "onboard" | "rescued"
        wavePhase: s * 1.1
      });
    }

    // Spawn Rogue Drones
    for (let d = 0; d < missionCfg.drones; d++) {
      spawnDrone(680 + d * ((WORLD_W - 850) / Math.max(1, missionCfg.drones)));
    }
  }

  function spawnDrone(xPos) {
    drones.push({
      x: xPos,
      y: 120 + Math.random() * 190,
      vx: (Math.random() < 0.5 ? -1 : 1) * (85 + Math.random() * 45),
      vy: 0,
      hp: 2 + Math.floor(missionIdx / 4),
      maxHp: 2 + Math.floor(missionIdx / 4),
      fireTimer: 1.5 + Math.random() * 2.0,
      phase: Math.random() * Math.PI * 2
    });
  }

  function startMission(idx, selectedMode = "mission") {
    audio.unlock();
    audio.play("ui");
    mode = selectedMode;
    missionIdx = idx;
    endlessWave = 1;
    score = 0;
    rescuedCount = 0;
    elapsed = 0;
    cameraX = 0;

    const cfg = mode === "endless"
      ? { id: 0, name: "Endless Storm", survivors: 5, drones: 3, lightningInterval: 4.5, fireCount: 5, reward: 0 }
      : MISSIONS[missionIdx];
    targetSurvivors = cfg.survivors;
    lightningTimer = cfg.lightningInterval;
    droneSpawnTimer = 8.0;

    const st = getStats();
    heli = {
      x: helipad.x + helipad.w / 2,
      y: helipad.y - 34,
      vx: 0, vy: 0,
      facing: 1,
      tilt: 0,
      hull: st.maxHull,
      maxHull: st.maxHull,
      onboard: 0,
      winchActive: false,
      winchLen: 0,
      winchTarget: null,
      invuln: 0
    };

    generateCity(cfg);
    screen = "playing";
    hideAllOverlays();
    updateHud();
  }

  function updateHud() {
    const st = getStats();
    elMission.textContent = mode === "endless" ? "STORM W" + endlessWave : (missionIdx + 1) + " / 12";
    elRescued.textContent = mode === "endless" ? String(rescuedCount) : rescuedCount + " / " + targetSurvivors;
    elOnboard.textContent = (heli ? heli.onboard : 0) + " / " + st.cabinCapacity;
    elScore.textContent = String(score);
    elCredits.textContent = String(save.credits);
    const pct = heli ? Math.max(0, Math.round((heli.hull / heli.maxHull) * 100)) : 100;
    elHull.textContent = pct + "%";
    elHullFill.style.width = pct + "%";
    elWinch.textContent = heli && heli.winchActive ? "DEPLOYED" : "STOWED";
    elMuteBtn.textContent = audio.muted ? "SFX OFF" : "SFX ON";

    if (heli) {
      if (heli.onboard > 0) {
        elRadar.textContent = "RETURN TO HELIPAD!";
      } else {
        const waiting = survivors.filter(s => s.state === "waiting").length;
        elRadar.textContent = waiting > 0 ? waiting + " SOS SIGNALS" : "ALL CLEAR";
      }
    }
  }

  function updateMenuStats() {
    document.getElementById("menu-cleared").textContent = save.clearedMissions.length + " / 12";
    document.getElementById("menu-best-score").textContent = String(save.bestScore);
    document.getElementById("menu-credits").textContent = String(save.credits);
  }

  function renderUpgrades() {
    document.getElementById("hangar-credits").textContent = String(save.credits);
    const grid = document.getElementById("upgrades-grid");
    grid.innerHTML = "";
    for (const u of UPGRADES) {
      const lvl = save.upgrades[u.id] || 1;
      const isMax = lvl >= u.max;
      const cost = u.baseCost * lvl;
      const card = document.createElement("div");
      card.className = "upg-card";
      card.innerHTML =
        '<div class="upg-top"><span class="upg-name">' + u.name + '</span><span class="upg-lvl">LV ' + lvl + " / " + u.max + "</span></div>" +
        '<div class="upg-desc">' + u.desc + "</div>";
      const btn = document.createElement("button");
      btn.className = "upg-btn";
      btn.disabled = isMax || save.credits < cost;
      btn.textContent = isMax ? "MAXED OUT" : "UPGRADE (" + cost + " CR)";
      btn.addEventListener("click", () => {
        if (isMax || save.credits < cost) return;
        save.credits -= cost;
        save.upgrades[u.id] = lvl + 1;
        persistSave();
        audio.play("upgrade", 0.75);
        showToast(u.name + " upgraded to Level " + (lvl + 1) + "!");
        renderUpgrades();
        updateHud();
        updateMenuStats();
      });
      card.appendChild(btn);
      grid.appendChild(card);
    }
  }

  function renderMissionSelect() {
    const grid = document.getElementById("missions-grid");
    grid.innerHTML = "";
    for (let i = 0; i < MISSIONS.length; i++) {
      const m = MISSIONS[i];
      const cleared = save.clearedMissions.includes(m.id);
      const btn = document.createElement("button");
      btn.className = "mission-btn" + (cleared ? " cleared" : "");
      btn.innerHTML =
        '<span class="mn">M' + m.id + "</span>" +
        '<span class="mt">' + m.name + "</span>" +
        '<span class="ms">' + (cleared ? "CLEARED" : m.survivors + " SOS") + "</span>";
      btn.addEventListener("click", () => startMission(i, "mission"));
      grid.appendChild(btn);
    }
  }

  function spawnBurst(x, y, color, count = 16, speed = 220) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.8);
      particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: 0.35 + Math.random() * 0.45, maxLife: 0.8,
        r: 2 + Math.random() * 3.5, color
      });
    }
  }

  function firePulseFlare(targetX, targetY) {
    if (screen !== "playing" || !heli || fireCooldown > 0) return;
    audio.unlock();
    const st = getStats();
    fireCooldown = st.flareCooldown;
    const baseAngle = targetX !== undefined
      ? Math.atan2(targetY - heli.y, targetX - heli.x)
      : (heli.facing >= 0 ? 0 : Math.PI);

    const spread = st.flareCount === 1 ? [0] : st.flareCount === 2 ? [-0.1, 0.1] : [-0.16, 0, 0.16];
    for (const off of spread) {
      const ang = baseAngle + off;
      flares.push({
        x: heli.x + Math.cos(ang) * 26,
        y: heli.y + Math.sin(ang) * 14,
        vx: Math.cos(ang) * 690,
        vy: Math.sin(ang) * 690,
        damage: st.flareDamage,
        life: 1.25
      });
    }
    audio.play("flare", 0.55);
    spawnBurst(heli.x + heli.facing * 24, heli.y + 4, "#00f5ff", 5, 110);
  }

  function toggleWinch() {
    if (screen !== "playing" || !heli) return;
    audio.unlock();
    heli.winchActive = !heli.winchActive;
    audio.play("winch", 0.5);
    updateHud();
  }

  function damageHeli(amount, reason) {
    if (!heli || heli.invuln > 0) return;
    heli.hull = Math.max(0, heli.hull - amount);
    heli.invuln = 0.65;
    screenShake = 0.3;
    audio.play("hit", 0.7);
    spawnBurst(heli.x, heli.y, "#ff3b5c", 16, 220);
    if (reason) showToast(reason);
    updateHud();

    if (heli.hull <= 0) {
      audio.play("explode", 0.85);
      spawnBurst(heli.x, heli.y, "#ffd447", 36, 320);
      endGame(false);
    }
  }

  function endGame(victory) {
    screen = "result";
    if (score > save.bestScore) save.bestScore = score;
    const m = MISSIONS[missionIdx];
    let bonus = 0;
    if (victory && mode === "mission") {
      audio.play("mission", 0.85);
      bonus = m.reward;
      save.credits += bonus;
      if (!save.clearedMissions.includes(m.id)) save.clearedMissions.push(m.id);
    }
    persistSave();
    updateMenuStats();
    updateHud();

    const badge = document.getElementById("res-badge");
    badge.textContent = victory ? "MISSION COMPLETE!" : "CHOPPER DOWN!";
    badge.classList.toggle("fail", !victory);
    document.getElementById("res-title").textContent =
      mode === "endless" ? "ENDLESS STORM ENDED" : (victory ? m.name + " CLEARED" : m.name + " FAILED");
    document.getElementById("res-details").textContent =
      "Survivors Rescued: " + rescuedCount + "  |  Score: " + score + (bonus ? "  |  +" + bonus + " Bonus Credits" : "");
    document.getElementById("btn-res-next").classList.toggle("hidden", !victory || mode === "endless" || missionIdx >= 11);
    showOverlay("result");
  }

  function update(dt) {
    elapsed += dt;
    if (fireCooldown > 0) fireCooldown -= dt;
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);
    if (heli.invuln > 0) heli.invuln -= dt;

    const st = getStats();

    // Helicopter Flight Controls
    let ix = 0, iy = 0;
    if (keys["KeyA"] || keys["ArrowLeft"] || keys["TouchLeft"]) ix -= 1;
    if (keys["KeyD"] || keys["ArrowRight"] || keys["TouchRight"]) ix += 1;
    if (keys["KeyW"] || keys["ArrowUp"] || keys["TouchUp"]) iy -= 1;
    if (keys["KeyS"] || keys["ArrowDown"] || keys["TouchDown"]) iy += 1;

    if (ix !== 0) heli.facing = ix > 0 ? 1 : -1;
    heli.vx += ix * st.accel * dt;
    heli.vy += iy * st.accel * dt;

    // Air drag & slight gravity hover stabilization
    const drag = Math.exp(-3.2 * dt);
    heli.vx *= drag;
    heli.vy *= drag;
    const spd = Math.hypot(heli.vx, heli.vy);
    if (spd > st.maxSpeed) {
      heli.vx = (heli.vx / spd) * st.maxSpeed;
      heli.vy = (heli.vy / spd) * st.maxSpeed;
    }

    heli.x += heli.vx * dt;
    heli.y += heli.vy * dt;
    heli.tilt = Math.max(-0.28, Math.min(0.28, heli.vx / 900));

    // World bounds
    heli.x = Math.max(48, Math.min(WORLD_W - 48, heli.x));
    heli.y = Math.max(46, Math.min(GROUND_Y - 24, heli.y));

    // Building collision & rooftop fire check
    for (const b of buildings) {
      if (heli.x + 24 > b.x && heli.x - 24 < b.x + b.w && heli.y + 16 > b.y && heli.y - 14 < b.y + b.h) {
        if (heli.y < b.y + 20) {
          heli.y = b.y - 16;
          heli.vy = Math.min(0, heli.vy);
        } else if (heli.x < b.x + b.w / 2) {
          heli.x = b.x - 24;
          heli.vx = Math.min(0, heli.vx);
        } else {
          heli.x = b.x + b.w + 24;
          heli.vx = Math.max(0, heli.vx);
        }
      }
      if (b.hasFire) {
        if (Math.hypot(heli.x - b.fireX, heli.y - (b.y - 18)) < 38) {
          damageHeli(14, "ROOFTOP FIRE DAMAGE!");
        }
        if (Math.random() < 0.25) {
          particles.push({
            x: b.fireX + (Math.random() - 0.5) * 24,
            y: b.y - 4,
            vx: (Math.random() - 0.5) * 28,
            vy: -55 - Math.random() * 65,
            life: 0.45 + Math.random() * 0.35,
            maxLife: 0.8,
            r: 3 + Math.random() * 4,
            color: Math.random() < 0.5 ? "#ff6a00" : "#ffd447"
          });
        }
      }
    }

    // Rescue Winch Mechanics
    if (heli.winchActive) {
      if (heli.winchTarget) {
        heli.winchLen = Math.max(0, heli.winchLen - st.winchSpeed * 1.15 * dt);
        heli.winchTarget.x = heli.x;
        heli.winchTarget.y = heli.y + 18 + heli.winchLen;
        if (heli.winchLen <= 8) {
          heli.winchTarget.state = "onboard";
          heli.winchTarget = null;
          heli.onboard++;
          score += 100;
          save.credits += 15;
          persistSave();
          audio.play("pickup", 0.75);
          showToast("SURVIVOR AIRLIFTED! RETURN TO HELIPAD!");
          updateHud();
        }
      } else {
        heli.winchLen = Math.min(st.winchMaxLen, heli.winchLen + st.winchSpeed * dt);
        const hookX = heli.x;
        const hookY = heli.y + 18 + heli.winchLen;
        // Check latch onto waiting survivor
        if (heli.onboard < st.cabinCapacity) {
          for (const s of survivors) {
            if (s.state === "waiting" && Math.hypot(hookX - s.x, hookY - s.y) < st.winchMagnet) {
              s.state = "winched";
              heli.winchTarget = s;
              audio.play("pickup", 0.6);
              spawnBurst(s.x, s.y, "#38ff8c", 10, 130);
              break;
            }
          }
        }
      }
    } else {
      if (heli.winchTarget) {
        // Keep pulling up latched survivor even if toggled
        heli.winchLen = Math.max(0, heli.winchLen - st.winchSpeed * 1.15 * dt);
        heli.winchTarget.x = heli.x;
        heli.winchTarget.y = heli.y + 18 + heli.winchLen;
        if (heli.winchLen <= 8) {
          heli.winchTarget.state = "onboard";
          heli.winchTarget = null;
          heli.onboard++;
          score += 100;
          save.credits += 15;
          persistSave();
          audio.play("pickup", 0.75);
          updateHud();
        }
      } else {
        heli.winchLen = Math.max(0, heli.winchLen - st.winchSpeed * 1.3 * dt);
      }
    }

    // Helipad Dropoff & Repair
    if (heli.x > helipad.x && heli.x < helipad.x + helipad.w && heli.y > helipad.y - 68) {
      if (heli.onboard > 0) {
        const dropped = heli.onboard;
        heli.onboard = 0;
        rescuedCount += dropped;
        const pts = dropped * 250;
        const cr = dropped * 35;
        score += pts;
        save.credits += cr;
        heli.hull = Math.min(heli.maxHull, heli.hull + dropped * 12);
        persistSave();
        audio.play("rescued", 0.8);
        spawnBurst(helipad.x + helipad.w / 2, helipad.y - 10, "#38ff8c", 24, 210);
        showToast("+" + dropped + " SURVIVOR" + (dropped > 1 ? "S" : "") + " SAFE! +" + pts + " PTS  +" + cr + " CR");
        updateHud();

        if (mode === "mission" && rescuedCount >= targetSurvivors) {
          endGame(true);
          return;
        }
      }
    }

    // Endless mode wave replenishment
    if (mode === "endless") {
      const remaining = survivors.filter(s => s.state === "waiting" || s.state === "winched").length + heli.onboard;
      if (remaining === 0) {
        endlessWave++;
        const addCount = 4 + Math.min(5, endlessWave);
        for (let s = 0; s < addCount; s++) {
          const b = buildings[(s + endlessWave) % buildings.length];
          survivors.push({
            id: Math.random(),
            x: b.x + 30 + Math.random() * Math.max(20, b.w - 60),
            y: b.y - 14,
            state: "waiting",
            wavePhase: s
          });
        }
        spawnDrone(WORLD_W - 140);
        showToast("ENDLESS STORM WAVE " + endlessWave + "!");
        updateHud();
      }
    }

    // Storm Lightning
    const mCfg = mode === "endless"
      ? { lightningInterval: Math.max(2.0, 4.5 - endlessWave * 0.25) }
      : MISSIONS[missionIdx];
    lightningTimer -= dt;
    if (lightningTimer <= 0) {
      lightningTimer = mCfg.lightningInterval * (0.75 + Math.random() * 0.5);
      // Target near player's general region (fairly dodgeable)
      const lx = Math.max(300, Math.min(WORLD_W - 100, heli.x + (Math.random() - 0.5) * 460));
      lightnings.push({ x: lx, phase: "warn", timer: 0.95 });
    }

    for (let i = lightnings.length - 1; i >= 0; i--) {
      const lt = lightnings[i];
      lt.timer -= dt;
      if (lt.phase === "warn" && lt.timer <= 0) {
        lt.phase = "strike";
        lt.timer = 0.28;
        if (Math.abs(heli.x - lt.x) < 42) {
          damageHeli(22, "LIGHTNING STRIKE!");
        }
      } else if (lt.phase === "strike" && lt.timer <= 0) {
        lightnings.splice(i, 1);
      }
    }

    // Rogue Drones
    for (let i = drones.length - 1; i >= 0; i--) {
      const d = drones[i];
      d.phase += dt * 3;
      const distToHeli = Math.hypot(heli.x - d.x, heli.y - d.y);
      if (distToHeli < 520) {
        const dir = heli.x > d.x ? 1 : -1;
        d.vx += dir * 130 * dt;
        d.vy = Math.sin(d.phase) * 55 + (heli.y - d.y) * 0.45;
      } else {
        d.vy = Math.sin(d.phase) * 40;
      }
      d.vx = Math.max(-155, Math.min(155, d.vx));
      d.x += d.vx * dt;
      d.y = Math.max(60, Math.min(GROUND_Y - 130, d.y + d.vy * dt));
      if (d.x < 340) { d.x = 340; d.vx = Math.abs(d.vx); }
      if (d.x > WORLD_W - 60) { d.x = WORLD_W - 60; d.vx = -Math.abs(d.vx); }

      // Drone fires plasma bolt
      d.fireTimer -= dt;
      if (d.fireTimer <= 0 && distToHeli < 540) {
        d.fireTimer = 2.1 + Math.random() * 1.4;
        const ang = Math.atan2(heli.y - d.y, heli.x - d.x);
        enemyBolts.push({ x: d.x, y: d.y, vx: Math.cos(ang) * 320, vy: Math.sin(ang) * 320, life: 2.2 });
      }

      // Ram collision
      if (distToHeli < 34) {
        damageHeli(18, "ROGUE DRONE COLLISION!");
        d.vx = -d.vx;
      }
    }

    // Defensive Pulse Flares
    for (let i = flares.length - 1; i >= 0; i--) {
      const f = flares[i];
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.life -= dt;
      if (f.life <= 0 || f.x < 0 || f.x > WORLD_W || f.y < 0 || f.y > GROUND_Y) {
        flares.splice(i, 1);
        continue;
      }
      let hit = false;
      for (let j = drones.length - 1; j >= 0; j--) {
        const d = drones[j];
        if (Math.hypot(f.x - d.x, f.y - d.y) < 26) {
          d.hp -= f.damage;
          hit = true;
          spawnBurst(f.x, f.y, "#00f5ff", 10, 160);
          if (d.hp <= 0) {
            drones.splice(j, 1);
            score += 150;
            save.credits += 25;
            persistSave();
            audio.play("explode", 0.65);
            spawnBurst(d.x, d.y, "#ff2fd0", 24, 260);
            showToast("ROGUE DRONE DESTROYED! +150 PTS");
            updateHud();
          }
          break;
        }
      }
      if (hit) flares.splice(i, 1);
    }

    // Enemy Plasma Bolts
    for (let i = enemyBolts.length - 1; i >= 0; i--) {
      const b = enemyBolts[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0) { enemyBolts.splice(i, 1); continue; }
      if (Math.hypot(b.x - heli.x, b.y - heli.y) < 24) {
        enemyBolts.splice(i, 1);
        damageHeli(12, "DRONE PLASMA HIT!");
      }
    }

    // Camera smooth follow
    const targetCam = Math.max(0, Math.min(WORLD_W - W, heli.x - W * 0.42));
    cameraX += (targetCam - cameraX) * Math.min(1, dt * 6);
  }

  function render() {
    ctx.save();
    if (screenShake > 0) {
      const m = screenShake * 15;
      ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }

    // Stormy cyber sky
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#05081d");
    sky.addColorStop(0.6, "#0d1338");
    sky.addColorStop(1, "#180b2c");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Parallax far skyline
    ctx.save();
    for (const fb of farBuildings) {
      const sx = fb.x - cameraX * 0.35;
      if (sx + fb.w < -40 || sx > W + 40) continue;
      ctx.fillStyle = "#080e26";
      ctx.fillRect(sx, GROUND_Y - fb.h, fb.w, fb.h);
      ctx.strokeStyle = fb.color;
      ctx.globalAlpha = 0.28;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx, GROUND_Y - fb.h, fb.w, fb.h);
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // World space transform
    ctx.save();
    ctx.translate(-cameraX, 0);

    // Ground road
    ctx.fillStyle = "#090f24";
    ctx.fillRect(0, GROUND_Y, WORLD_W, H - GROUND_Y);
    ctx.strokeStyle = "#00f5ff";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(WORLD_W, GROUND_Y); ctx.stroke();

    // Helipad
    ctx.save();
    ctx.fillStyle = "#112242";
    ctx.strokeStyle = "#38ff8c";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#38ff8c";
    ctx.shadowBlur = 16;
    ctx.fillRect(helipad.x, helipad.y, helipad.w, helipad.h);
    ctx.strokeRect(helipad.x, helipad.y, helipad.w, helipad.h);
    ctx.fillStyle = "#38ff8c";
    ctx.font = "900 18px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("HELIPAD [H]", helipad.x + helipad.w / 2, helipad.y + 19);
    // Landing guide beam
    ctx.fillStyle = "rgba(56, 255, 140, 0.08)";
    ctx.fillRect(helipad.x + 12, helipad.y - 120, helipad.w - 24, 120);
    ctx.restore();

    // Foreground Neon Skyscrapers
    for (const b of buildings) {
      ctx.save();
      ctx.fillStyle = "#0c1430";
      ctx.strokeStyle = b.accent;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = b.accent;
      ctx.shadowBlur = 10;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      ctx.shadowBlur = 0;

      // Glowing windows
      ctx.fillStyle = b.accent;
      for (let wy = b.y + 18; wy < GROUND_Y - 18; wy += 24) {
        for (let wx = b.x + 16; wx < b.x + b.w - 18; wx += 26) {
          ctx.globalAlpha = ((wx + wy) % 3 === 0) ? 0.55 : 0.16;
          ctx.fillRect(wx, wy, 14, 10);
        }
      }
      ctx.globalAlpha = 1;

      // Rooftop fire
      if (b.hasFire) {
        const fx = b.fireX;
        const fy = b.y;
        const flick = Math.sin(elapsed * 18 + fx) * 6;
        ctx.fillStyle = "#ff5500";
        ctx.shadowColor = "#ff5500";
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(fx - 18, fy);
        ctx.lineTo(fx, fy - 34 + flick);
        ctx.lineTo(fx + 18, fy);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffd447";
        ctx.beginPath();
        ctx.moveTo(fx - 9, fy);
        ctx.lineTo(fx, fy - 20 - flick * 0.5);
        ctx.lineTo(fx + 9, fy);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Stranded Survivors
    for (const s of survivors) {
      if (s.state !== "waiting" && s.state !== "winched") continue;
      ctx.save();
      // SOS pulse ring
      if (s.state === "waiting") {
        const pulse = (elapsed * 32 + s.wavePhase * 10) % 32;
        ctx.strokeStyle = "#38ff8c";
        ctx.globalAlpha = 1 - pulse / 32;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.x, s.y - 6, 8 + pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#38ff8c";
        ctx.font = "900 11px system-ui";
        ctx.textAlign = "center";
        ctx.fillText("SOS", s.x, s.y - 22);
      }
      // Survivor neon silhouette
      ctx.fillStyle = "#38ff8c";
      ctx.shadowColor = "#38ff8c";
      ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(s.x, s.y - 8, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillRect(s.x - 4, s.y - 2, 8, 12);
      // Waving arms
      const wave = Math.sin(elapsed * 10 + s.wavePhase) * 5;
      ctx.strokeStyle = "#38ff8c";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s.x - 10, s.y - 4 + wave);
      ctx.lineTo(s.x + 10, s.y - 4 - wave);
      ctx.stroke();
      ctx.restore();
    }

    // Storm Lightning
    for (const lt of lightnings) {
      ctx.save();
      if (lt.phase === "warn") {
        ctx.fillStyle = "rgba(255, 212, 71, 0.14)";
        ctx.fillRect(lt.x - 24, 0, 48, GROUND_Y);
        ctx.strokeStyle = "#ffd447";
        ctx.setLineDash([8, 8]);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lt.x, 0); ctx.lineTo(lt.x, GROUND_Y); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#ffd447";
        ctx.font = "900 14px system-ui";
        ctx.textAlign = "center";
        ctx.fillText("! LIGHTNING !", lt.x, 34);
      } else {
        ctx.strokeStyle = "#00f5ff";
        ctx.lineWidth = 7;
        ctx.shadowColor = "#00f5ff";
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(lt.x, 0);
        for (let y = 40; y <= GROUND_Y; y += 45) {
          ctx.lineTo(lt.x + (Math.random() - 0.5) * 34, y);
        }
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Rogue Drones
    for (const d of drones) {
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.fillStyle = "#2b0d2f";
      ctx.strokeStyle = "#ff2fd0";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#ff2fd0";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(-18, 0); ctx.lineTo(-8, -11); ctx.lineTo(8, -11);
      ctx.lineTo(18, 0); ctx.lineTo(8, 11); ctx.lineTo(-8, 11);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ff3b5c";
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Enemy Bolts
    for (const b of enemyBolts) {
      ctx.save();
      ctx.fillStyle = "#ff3b5c";
      ctx.shadowColor = "#ff3b5c";
      ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(b.x, b.y, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Defensive Pulse Flares
    for (const f of flares) {
      ctx.save();
      ctx.fillStyle = "#ffd447";
      ctx.shadowColor = "#00f5ff";
      ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(f.x, f.y, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Rescue Winch Cable & Basket
    if (heli && heli.winchLen > 2) {
      ctx.save();
      ctx.strokeStyle = "#ffd447";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(heli.x, heli.y + 14);
      ctx.lineTo(heli.x, heli.y + 18 + heli.winchLen);
      ctx.stroke();
      ctx.fillStyle = "#00f5ff";
      ctx.strokeStyle = "#ffd447";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(heli.x, heli.y + 18 + heli.winchLen, 8, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Player Rescue Helicopter
    if (heli) {
      ctx.save();
      ctx.translate(heli.x, heli.y);
      ctx.rotate(heli.tilt);
      ctx.scale(heli.facing, 1);
      if (heli.invuln > 0 && Math.floor(elapsed * 20) % 2 === 0) ctx.globalAlpha = 0.45;

      // Tail boom
      ctx.strokeStyle = "#00f5ff";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-42, -5); ctx.stroke();
      // Tail rotor
      ctx.strokeStyle = "#ffd447";
      ctx.lineWidth = 2.5;
      const tr = Math.sin(elapsed * 45) * 9;
      ctx.beginPath(); ctx.moveTo(-42, -5 - tr); ctx.lineTo(-42, -5 + tr); ctx.stroke();

      // Main body
      ctx.fillStyle = "#0b2244";
      ctx.strokeStyle = "#00f5ff";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#00f5ff";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.ellipse(0, 2, 26, 13, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Glowing cockpit glass
      ctx.fillStyle = "#38ff8c";
      ctx.beginPath();
      ctx.ellipse(11, 0, 11, 7, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();

      // Landing skids
      ctx.strokeStyle = "#ffd447";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-16, 18); ctx.lineTo(18, 18);
      ctx.moveTo(-8, 13); ctx.lineTo(-8, 18);
      ctx.moveTo(8, 13); ctx.lineTo(8, 18);
      ctx.stroke();

      // Main top rotor blur
      ctx.strokeStyle = "#eaf6ff";
      ctx.lineWidth = 3;
      const rw = 30 + Math.sin(elapsed * 60) * 14;
      ctx.beginPath();
      ctx.moveTo(0, -11); ctx.lineTo(0, -18);
      ctx.moveTo(-rw, -18); ctx.lineTo(rw, -18);
      ctx.stroke();

      ctx.restore();
    }

    // Particles
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    ctx.restore(); // end world transform

    // Screen-space neon rain
    ctx.strokeStyle = "rgba(0, 245, 255, 0.16)";
    ctx.lineWidth = 1.2;
    for (const r of rainDrops) {
      ctx.beginPath();
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 4, r.y + r.len);
      ctx.stroke();
    }

    // Mini-radar bar at top-right of canvas
    if (screen === "playing" && heli) {
      const rw = 210, rh = 18, rx = W - rw - 16, ry = 14;
      ctx.fillStyle = "rgba(5, 10, 28, 0.78)";
      ctx.strokeStyle = "rgba(0, 245, 255, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
      // Helipad dot
      ctx.fillStyle = "#38ff8c";
      ctx.fillRect(rx + (helipad.x / WORLD_W) * rw, ry + 4, 10, 10);
      // Survivor dots
      for (const s of survivors) {
        if (s.state === "waiting") {
          ctx.fillStyle = "#ffd447";
          ctx.beginPath();
          ctx.arc(rx + (s.x / WORLD_W) * rw, ry + 9, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Drone dots
      for (const d of drones) {
        ctx.fillStyle = "#ff2fd0";
        ctx.beginPath();
        ctx.arc(rx + (d.x / WORLD_W) * rw, ry + 9, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      // Heli dot
      ctx.fillStyle = "#00f5ff";
      ctx.fillRect(rx + (heli.x / WORLD_W) * rw - 3, ry + 3, 6, 12);
    }

    ctx.restore();
  }

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.04, (now - lastTime) / 1000);
    lastTime = now;

    // Rain always animates
    for (const r of rainDrops) {
      r.y += r.spd * dt;
      r.x -= 95 * dt;
      if (r.y > H) { r.y = -20; r.x = Math.random() * (W + 120); }
    }

    if (screen === "playing" && heli) {
      update(dt);
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }

    render();
    requestAnimationFrame(loop);
  }

  // Input listeners
  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.code === "KeyM") {
      audio.setMuted(!audio.muted);
      save.muted = audio.muted;
      persistSave();
      updateHud();
    } else if (e.code === "KeyP" || e.code === "Escape") {
      if (screen === "playing") { screen = "paused"; showOverlay("pause"); }
      else if (screen === "paused") { screen = "playing"; hideAllOverlays(); }
    } else if ((e.code === "KeyE" || e.code === "Space") && screen === "playing") {
      e.preventDefault();
      if (!e.repeat) toggleWinch();
    } else if (e.code === "KeyJ" && screen === "playing") {
      firePulseFlare();
    }
  });
  window.addEventListener("keyup", (e) => { keys[e.code] = false; });
  window.addEventListener("blur", () => { for (const key of Object.keys(keys)) keys[key] = false; });

  canvas.addEventListener("mousedown", (e) => {
    if (screen !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * W + cameraX;
    const cy = ((e.clientY - rect.top) / rect.height) * H;
    mouseWorld = { x: cx, y: cy };
    firePulseFlare(cx, cy);
  });

  // Touch Controls
  function bindTouchKey(btnId, keyName) {
    const el = document.getElementById(btnId);
    const down = (e) => { e.preventDefault(); keys[keyName] = true; };
    const up = () => { keys[keyName] = false; };
    el.addEventListener("mousedown", down);
    el.addEventListener("touchstart", down, { passive: false });
    window.addEventListener("mouseup", up);
    window.addEventListener("touchend", up);
  }
  bindTouchKey("t-left", "TouchLeft");
  bindTouchKey("t-right", "TouchRight");
  bindTouchKey("t-up", "TouchUp");
  bindTouchKey("t-down", "TouchDown");
  document.getElementById("t-winch").addEventListener("click", toggleWinch);
  document.getElementById("t-flare").addEventListener("click", () => firePulseFlare());

  // UI Buttons
  document.getElementById("btn-play-mission").addEventListener("click", () => {
    const nextIdx = Math.min(11, save.clearedMissions.length);
    startMission(nextIdx, "mission");
  });
  document.getElementById("btn-play-endless").addEventListener("click", () => startMission(0, "endless"));
  document.getElementById("btn-open-upgrades").addEventListener("click", () => { audio.play("ui"); renderUpgrades(); showOverlay("upgrades"); });
  document.getElementById("btn-close-upgrades").addEventListener("click", () => {
    audio.play("ui");
    if (screen === "paused") showOverlay("pause");
    else if (screen === "result") showOverlay("result");
    else showOverlay("menu");
  });
  document.getElementById("btn-open-missions").addEventListener("click", () => { audio.play("ui"); renderMissionSelect(); showOverlay("missions"); });
  document.getElementById("btn-close-missions").addEventListener("click", () => { audio.play("ui"); showOverlay("menu"); });

  document.getElementById("btn-mute").addEventListener("click", () => {
    audio.setMuted(!audio.muted);
    save.muted = audio.muted;
    persistSave();
    updateHud();
  });
  document.getElementById("btn-pause").addEventListener("click", () => {
    if (screen === "playing") { screen = "paused"; showOverlay("pause"); }
    else if (screen === "paused") { screen = "playing"; hideAllOverlays(); }
  });
  document.getElementById("btn-resume").addEventListener("click", () => { screen = "playing"; hideAllOverlays(); });
  document.getElementById("btn-restart").addEventListener("click", () => startMission(missionIdx, mode));
  document.getElementById("btn-pause-hangar").addEventListener("click", () => { renderUpgrades(); showOverlay("upgrades"); });
  document.getElementById("btn-quit").addEventListener("click", () => { screen = "menu"; updateMenuStats(); showOverlay("menu"); });

  document.getElementById("btn-res-hangar").addEventListener("click", () => { renderUpgrades(); showOverlay("upgrades"); });
  document.getElementById("btn-res-retry").addEventListener("click", () => startMission(missionIdx, mode));
  document.getElementById("btn-res-next").addEventListener("click", () => startMission(Math.min(11, missionIdx + 1), "mission"));

  // Init preview background city
  generateCity(MISSIONS[0]);
  updateMenuStats();
  showOverlay("menu");
  requestAnimationFrame(loop);
})();
