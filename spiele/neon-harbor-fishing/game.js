(() => {
  "use strict";

  const W = 1280;
  const H = 720;
  const WATER_Y = 230;
  const PX_PER_M = 18;
  const STORAGE_KEY = "calypso_neon_harbor_fishing_v1";

  const RARITY_COLORS = {
    Common: "#7ee8ff",
    Uncommon: "#39ff9e",
    Rare: "#c084fc",
    Epic: "#ff4fd8",
    Legendary: "#ffd644"
  };

  // 24 Unique Bioluminescent Cyber-Fish & Legendary Sea Creatures (8 per zone)
  const FISH_SPECIES = [
    // Shallow Pier (0m - 35m)
    { id: "sardine", name: "Neon Sardine", zone: "Shallow Pier", minD: 2, maxD: 22, rarity: "Common", value: 18, minW: 0.2, maxW: 0.6, fight: 0.6, speed: 62, size: 15, color: "#00f5ff", glow: "#7ee8ff", shape: "sleek" },
    { id: "minnow", name: "Cyan Minnow", zone: "Shallow Pier", minD: 3, maxD: 25, rarity: "Common", value: 22, minW: 0.3, maxW: 0.8, fight: 0.65, speed: 68, size: 16, color: "#38bdf8", glow: "#00f5ff", shape: "sleek" },
    { id: "lantern", name: "Pier Lanternfish", zone: "Shallow Pier", minD: 6, maxD: 30, rarity: "Common", value: 28, minW: 0.5, maxW: 1.4, fight: 0.72, speed: 56, size: 19, color: "#fde047", glow: "#ffd644", shape: "round" },
    { id: "perch", name: "Synth Perch", zone: "Shallow Pier", minD: 8, maxD: 32, rarity: "Uncommon", value: 40, minW: 0.9, maxW: 2.3, fight: 0.85, speed: 64, size: 21, color: "#39ff9e", glow: "#39ff9e", shape: "round" },
    { id: "mackerel", name: "Pulse Mackerel", zone: "Shallow Pier", minD: 10, maxD: 35, rarity: "Uncommon", value: 48, minW: 1.1, maxW: 2.9, fight: 0.92, speed: 82, size: 23, color: "#22d3ee", glow: "#39ff9e", shape: "sleek" },
    { id: "flounder", name: "Prism Flounder", zone: "Shallow Pier", minD: 14, maxD: 35, rarity: "Uncommon", value: 55, minW: 1.4, maxW: 3.5, fight: 0.9, speed: 46, size: 24, color: "#a78bfa", glow: "#c084fc", shape: "ray" },
    { id: "eel", name: "Harbor Volt Eel", zone: "Shallow Pier", minD: 16, maxD: 38, rarity: "Rare", value: 82, minW: 2.0, maxW: 5.2, fight: 1.12, speed: 74, size: 28, color: "#c084fc", glow: "#ff4fd8", shape: "eel" },
    { id: "barracuda", name: "Pier King Barracuda", zone: "Shallow Pier", minD: 20, maxD: 38, rarity: "Epic", value: 145, minW: 4.5, maxW: 9.8, fight: 1.32, speed: 102, size: 34, color: "#ff4fd8", glow: "#ffd644", shape: "sleek" },

    // Coral Reef (35m - 80m)
    { id: "clown", name: "Glow Clownfish", zone: "Coral Reef", minD: 35, maxD: 62, rarity: "Common", value: 52, minW: 0.6, maxW: 1.6, fight: 0.85, speed: 60, size: 18, color: "#fb923c", glow: "#fde047", shape: "round" },
    { id: "tang", name: "Violet Laser Tang", zone: "Coral Reef", minD: 36, maxD: 68, rarity: "Common", value: 64, minW: 1.0, maxW: 2.6, fight: 0.95, speed: 72, size: 21, color: "#818cf8", glow: "#c084fc", shape: "round" },
    { id: "lionfish", name: "Laser Lionfish", zone: "Coral Reef", minD: 40, maxD: 74, rarity: "Uncommon", value: 88, minW: 1.5, maxW: 3.8, fight: 1.08, speed: 58, size: 25, color: "#f43f5e", glow: "#ff4fd8", shape: "spiky" },
    { id: "seahorse", name: "Hologram Seahorse", zone: "Coral Reef", minD: 42, maxD: 72, rarity: "Uncommon", value: 96, minW: 0.4, maxW: 1.2, fight: 0.9, speed: 44, size: 20, color: "#39ff9e", glow: "#00f5ff", shape: "eel" },
    { id: "puffer", name: "Neon Puffer", zone: "Coral Reef", minD: 46, maxD: 78, rarity: "Rare", value: 125, minW: 2.2, maxW: 5.5, fight: 1.18, speed: 52, size: 26, color: "#fde047", glow: "#39ff9e", shape: "round" },
    { id: "prismray", name: "Prism Stingray", zone: "Coral Reef", minD: 50, maxD: 80, rarity: "Rare", value: 150, minW: 5.0, maxW: 12.0, fight: 1.26, speed: 68, size: 32, color: "#00f5ff", glow: "#ff4fd8", shape: "ray" },
    { id: "octopus", name: "Cyber Octopus", zone: "Coral Reef", minD: 56, maxD: 82, rarity: "Rare", value: 175, minW: 4.0, maxW: 10.5, fight: 1.32, speed: 64, size: 29, color: "#ff4fd8", glow: "#a855ff", shape: "jelly" },
    { id: "manta", name: "Reef Empress Manta", zone: "Coral Reef", minD: 62, maxD: 84, rarity: "Epic", value: 270, minW: 14.0, maxW: 29.0, fight: 1.48, speed: 78, size: 40, color: "#ff4fd8", glow: "#00f5ff", shape: "ray" },

    // Abyssal Trench (80m - 150m)
    { id: "angler", name: "Void Anglerfish", zone: "Abyssal Trench", minD: 82, maxD: 128, rarity: "Uncommon", value: 165, minW: 4.2, maxW: 10.8, fight: 1.28, speed: 54, size: 28, color: "#a855ff", glow: "#ffd644", shape: "spiky" },
    { id: "squid", name: "Plasma Squid", zone: "Abyssal Trench", minD: 84, maxD: 134, rarity: "Rare", value: 210, minW: 6.0, maxW: 15.0, fight: 1.36, speed: 84, size: 31, color: "#38bdf8", glow: "#ff4fd8", shape: "jelly" },
    { id: "nautilus", name: "Ghost Nautilus", zone: "Abyssal Trench", minD: 88, maxD: 136, rarity: "Rare", value: 235, minW: 3.5, maxW: 8.2, fight: 1.22, speed: 48, size: 26, color: "#67e8f9", glow: "#ffffff", shape: "round" },
    { id: "viper", name: "Crimson Viperfish", zone: "Abyssal Trench", minD: 94, maxD: 142, rarity: "Rare", value: 265, minW: 5.5, maxW: 13.0, fight: 1.44, speed: 92, size: 32, color: "#fb7185", glow: "#ff2e63", shape: "sleek" },
    { id: "starjelly", name: "Starlight Jelly", zone: "Abyssal Trench", minD: 98, maxD: 146, rarity: "Epic", value: 340, minW: 7.0, maxW: 18.0, fight: 1.4, speed: 45, size: 34, color: "#e879f9", glow: "#ffd644", shape: "jelly" },
    { id: "coelacanth", name: "Abyssal Coelacanth", zone: "Abyssal Trench", minD: 108, maxD: 150, rarity: "Epic", value: 420, minW: 18.0, maxW: 42.0, fight: 1.56, speed: 62, size: 38, color: "#39ff9e", glow: "#00f5ff", shape: "spiky" },
    { id: "oarfish", name: "Chrono Oarfish", zone: "Abyssal Trench", minD: 118, maxD: 152, rarity: "Legendary", value: 680, minW: 35.0, maxW: 78.0, fight: 1.68, speed: 80, size: 46, color: "#ffd644", glow: "#ff4fd8", shape: "eel" },
    { id: "leviathan", name: "Neon Leviathan", zone: "Abyssal Trench", minD: 128, maxD: 155, rarity: "Legendary", value: 980, minW: 65.0, maxW: 145.0, fight: 1.82, speed: 88, size: 52, color: "#ffd644", glow: "#00f5ff", shape: "spiky" }
  ];

  const UPGRADES = [
    { id: "rod", name: "Neon Rod", max: 5, costs: [0, 120, 300, 650, 1300], desc: "Increases reeling speed & widens the tension sweet zone." },
    { id: "line", name: "Cyber Line", max: 5, costs: [0, 140, 340, 720, 1450], desc: "Unlocks deeper zones (35m -> 65m -> 95m -> 128m -> 155m) & snap resistance." },
    { id: "lure", name: "Glow Lure", max: 5, costs: [0, 130, 320, 680, 1350], desc: "Wider attraction aura and higher Rare/Epic/Legendary bite odds." },
    { id: "sonar", name: "Pulse Sonar", max: 5, costs: [0, 110, 280, 600, 1200], desc: "Highlights species rarity rings & pings nearby high-value catches." }
  ];

  const DEPTH_CAPS = [35, 65, 95, 128, 155];

  const SOUND_FILES = {
    bgm: "./assets/audio/bgm.ogg",
    splash: "./assets/audio/splash.ogg",
    cast: "./assets/audio/cast.ogg",
    bite: "./assets/audio/bite.ogg",
    sonar: "./assets/audio/sonar.ogg",
    bubble: "./assets/audio/bubble.ogg",
    catch: "./assets/audio/catch.ogg",
    legendary: "./assets/audio/legendary.ogg",
    sell: "./assets/audio/sell.ogg",
    snap: "./assets/audio/snap.ogg",
    confirm: "./assets/audio/confirm.ogg"
  };

  class SoundBank {
    constructor() {
      this.muted = false;
      this.bgm = new Audio(SOUND_FILES.bgm);
      this.bgm.loop = true;
      this.bgm.volume = 0.25;
      this.bgmStarted = false;
    }
    unlockBgm() {
      if (this.bgmStarted || this.muted) return;
      this.bgmStarted = true;
      this.bgm.play().catch(() => { this.bgmStarted = false; });
    }
    play(name, vol = 0.45) {
      if (this.muted || !SOUND_FILES[name] || name === "bgm") return;
      try {
        const a = new Audio(SOUND_FILES[name]);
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

  function loadSave() {
    const def = {
      credits: 60,
      upgrades: { rod: 1, line: 1, lure: 1, sonar: 1 },
      codex: {},
      livewell: [],
      totalCaught: 0
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return def;
      const p = JSON.parse(raw);
      return {
        ...def,
        ...p,
        upgrades: { ...def.upgrades, ...(p.upgrades || {}) },
        codex: { ...(p.codex || {}) },
        livewell: Array.isArray(p.livewell) ? p.livewell : []
      };
    } catch (_) {
      return def;
    }
  }
  function saveProgress() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch (_) {}
  }

  let save = loadSave();

  function maxLineDepth() {
    return DEPTH_CAPS[Math.min(4, (save.upgrades.line || 1) - 1)];
  }

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const hudEl = document.getElementById("hud");
  const touchEl = document.getElementById("touchControls");
  const menuOverlay = document.getElementById("menuOverlay");
  const shopOverlay = document.getElementById("shopOverlay");
  const codexOverlay = document.getElementById("codexOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const catchBanner = document.getElementById("catchBanner");

  const hudZone = document.getElementById("hudZone");
  const hudDepth = document.getElementById("hudDepth");
  const hudBag = document.getElementById("hudBag");
  const hudCodex = document.getElementById("hudCodex");
  const hudCredits = document.getElementById("hudCredits");
  const btnMute = document.getElementById("btnMute");
  const btnAction = document.getElementById("btnAction");

  let appState = "menu";
  let phase = "idle";
  let power = 0;
  let powerDir = 1;

  let lureX = 640;
  let lureY = WATER_Y;
  let targetDepthM = 20;
  let camY = 0;

  let holdingAction = false;
  let steerLeft = false;
  let steerRight = false;
  let pointerSteerX = null;

  let hookedFish = null;
  let tension = 0.45;
  let catchProg = 0.18;
  let fishPullTimer = 0;
  let fishPullStrength = 0.35;

  let bannerTimer = 0;
  let sonarPulse = 0;
  let elapsed = 0;

  let fishPool = [];
  let bubbles = [];
  let ripples = [];
  let floatingTexts = [];

  const stars = Array.from({ length: 70 }, (_, i) => ({
    x: (i * 197) % W,
    y: 18 + ((i * 89) % (WATER_Y - 55)),
    r: 1 + (i % 2.4),
    tw: (i * 1.7) % (Math.PI * 2)
  }));
  const buildings = Array.from({ length: 16 }, (_, i) => ({
    x: 260 + i * 64,
    w: 44 + (i % 3) * 14,
    h: 55 + ((i * 37) % 95),
    hue: i % 2 === 0 ? "#00f5ff" : "#ff4fd8"
  }));

  function zoneForDepth(m) {
    if (m < 35) return "Shallow Pier";
    if (m < 80) return "Coral Reef";
    return "Abyssal Trench";
  }

  function populateOcean() {
    fishPool = [];
    const lureBonus = (save.upgrades.lure - 1) * 0.18;
    for (let i = 0; i < 42; i++) {
      spawnOneFish(lureBonus);
    }
  }

  function spawnOneFish(lureBonus = 0) {
    const cap = maxLineDepth();
    const eligible = FISH_SPECIES.filter(f => f.minD <= cap + 6);
    const weights = eligible.map(f => {
      if (f.rarity === "Common") return 10;
      if (f.rarity === "Uncommon") return 6 + lureBonus * 4;
      if (f.rarity === "Rare") return 3.2 + lureBonus * 5;
      if (f.rarity === "Epic") return 1.5 + lureBonus * 4;
      return 0.7 + lureBonus * 3.5;
    });
    const sum = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    let sp = eligible[0];
    for (let i = 0; i < eligible.length; i++) {
      r -= weights[i];
      if (r <= 0) { sp = eligible[i]; break; }
    }
    const depthM = sp.minD + Math.random() * (Math.min(sp.maxD, cap + 4) - sp.minD);
    const dir = Math.random() < 0.5 ? 1 : -1;
    fishPool.push({
      sp,
      x: 100 + Math.random() * (W - 200),
      y: WATER_Y + depthM * PX_PER_M,
      vx: dir * (sp.speed * (0.75 + Math.random() * 0.45)),
      phase: Math.random() * Math.PI * 2,
      attracted: false
    });
  }

  function startPlaying() {
    audio.unlockBgm();
    audio.play("confirm", 0.4);
    appState = "playing";
    phase = "idle";
    lureX = 520;
    lureY = WATER_Y - 12;
    camY = 0;
    hookedFish = null;
    populateOcean();
    hideAllOverlays();
    hudEl.classList.remove("hidden");
    touchEl.classList.remove("hidden");
    updateHud();
  }

  function hideAllOverlays() {
    menuOverlay.classList.add("hidden");
    shopOverlay.classList.add("hidden");
    codexOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
  }

  function showMenu() {
    appState = "menu";
    hideAllOverlays();
    hudEl.classList.add("hidden");
    touchEl.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
    document.getElementById("menuCredits").textContent = save.credits + " CR";
    document.getElementById("menuDiscovered").textContent = Object.keys(save.codex).length + " / 24";
    document.getElementById("menuTotalCaught").textContent = String(save.totalCaught);
    document.getElementById("menuMaxDepth").textContent = maxLineDepth() + " m";
  }

  function openShop() {
    audio.play("confirm", 0.35);
    hideAllOverlays();
    shopOverlay.classList.remove("hidden");
    document.getElementById("shopCredits").textContent = save.credits + " CR";
    const grid = document.getElementById("shopGrid");
    grid.innerHTML = "";
    UPGRADES.forEach(u => {
      const lvl = save.upgrades[u.id] || 1;
      const maxed = lvl >= u.max;
      const nextCost = maxed ? 0 : u.costs[lvl];
      const card = document.createElement("div");
      card.className = "upg-card";
      card.innerHTML =
        '<div class="lvl">LEVEL ' + lvl + " / " + u.max + "</div>" +
        "<h3>" + u.name + "</h3>" +
        '<div class="desc">' + u.desc + "</div>";
      const btn = document.createElement("button");
      btn.className = "btn small " + (maxed ? "ghost" : "primary");
      if (maxed) {
        btn.textContent = "MAX LEVEL";
        btn.disabled = true;
      } else {
        btn.textContent = "UPGRADE (" + nextCost + " CR)";
        btn.disabled = save.credits < nextCost;
        btn.addEventListener("click", () => {
          if (save.credits < nextCost) return;
          save.credits -= nextCost;
          save.upgrades[u.id] = lvl + 1;
          saveProgress();
          audio.play("legendary", 0.5);
          populateOcean();
          openShop();
          updateHud();
        });
      }
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  function openCodex() {
    audio.play("confirm", 0.35);
    hideAllOverlays();
    codexOverlay.classList.remove("hidden");
    const found = Object.keys(save.codex).length;
    document.getElementById("codexCount").textContent = found + " / 24";
    const grid = document.getElementById("codexGrid");
    grid.innerHTML = "";
    FISH_SPECIES.forEach(sp => {
      const rec = save.codex[sp.id];
      const card = document.createElement("div");
      card.className = "fish-card" + (rec ? "" : " unknown");
      const rCol = RARITY_COLORS[sp.rarity] || "#fff";
      card.style.borderColor = rec ? rCol : "rgba(0,245,255,0.18)";
      card.innerHTML =
        '<div class="rarity" style="color:' + rCol + '">' + sp.rarity.toUpperCase() + " • " + sp.zone.toUpperCase() + "</div>" +
        '<div class="fname">' + (rec ? sp.name : "??? Unknown Species") + "</div>" +
        '<div class="fmeta">' +
          "Depth: " + sp.minD + "-" + sp.maxD + "m<br>" +
          (rec ? ("Caught: " + rec.count + " • Best: " + rec.bestWeight.toFixed(1) + " kg • " + sp.value + " CR") : "Explore this depth zone to discover.") +
        "</div>";
      grid.appendChild(card);
    });
  }

  function sellAllFish() {
    if (save.livewell.length === 0) return;
    const total = save.livewell.reduce((s, f) => s + f.value, 0);
    const cnt = save.livewell.length;
    save.credits += total;
    save.livewell = [];
    saveProgress();
    audio.play("sell", 0.55);
    addFloatText(W * 0.5, 160, "SOLD " + cnt + " FISH FOR +" + total + " CR!", "#39ff9e");
    updateHud();
  }

  function addFloatText(x, y, text, color) {
    floatingTexts.push({ x, y, text, color, life: 1.5, maxLife: 1.5 });
  }

  function showCatchBanner(entry, isNew) {
    const rCol = RARITY_COLORS[entry.rarity] || "#39ff9e";
    catchBanner.style.borderColor = rCol;
    document.getElementById("catchRarity").textContent = entry.rarity.toUpperCase() + " CATCH";
    document.getElementById("catchRarity").style.color = rCol;
    document.getElementById("catchName").textContent = entry.name;
    document.getElementById("catchMeta").textContent = entry.weight.toFixed(1) + " kg  •  " + entry.value + " CR";
    const newEl = document.getElementById("catchNew");
    if (isNew) newEl.classList.remove("hidden"); else newEl.classList.add("hidden");
    catchBanner.classList.remove("hidden");
    bannerTimer = 3.0;
  }

  function beginCharge() {
    if (appState !== "playing") return;
    audio.unlockBgm();
    if (phase === "idle") {
      phase = "charging";
      power = 0.08;
      powerDir = 1;
      holdingAction = true;
    } else if (phase === "reeling") {
      holdingAction = true;
    } else if (phase === "sinking") {
      holdingAction = true;
    }
  }

  function releaseCharge() {
    holdingAction = false;
    if (appState !== "playing") return;
    if (phase === "charging") {
      const cap = maxLineDepth();
      targetDepthM = Math.max(8, cap * (0.25 + power * 0.75));
      lureX = 390 + power * 520;
      lureY = WATER_Y + 4;
      phase = "sinking";
      audio.play("cast", 0.45);
      audio.play("splash", 0.5);
      ripples.push({ x: lureX, y: WATER_Y, r: 8, life: 1.0 });
      if (save.upgrades.sonar >= 2) {
        sonarPulse = 1.0;
        audio.play("sonar", 0.3);
      }
      addFloatText(lureX, WATER_Y - 24, "CAST " + Math.round(targetDepthM) + "m!", "#00f5ff");
    }
  }

  function updateHud() {
    const depthM = Math.max(0, (lureY - WATER_Y) / PX_PER_M);
    hudZone.textContent = zoneForDepth(depthM).toUpperCase();
    hudDepth.textContent = depthM.toFixed(1) + " m";
    const bagVal = save.livewell.reduce((s, f) => s + f.value, 0);
    hudBag.textContent = save.livewell.length + " Fish (" + bagVal + " CR)";
    hudCodex.textContent = Object.keys(save.codex).length + " / 24";
    hudCredits.textContent = save.credits + " CR";

    if (phase === "idle") btnAction.textContent = "HOLD TO CAST";
    else if (phase === "charging") btnAction.textContent = "RELEASE TO CAST!";
    else if (phase === "sinking") btnAction.textContent = "GUIDING LURE...";
    else if (phase === "reeling") btnAction.textContent = "HOLD TO REEL!";
  }

  function update(dt) {
    elapsed += dt;
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) catchBanner.classList.add("hidden");
    }
    if (sonarPulse > 0) sonarPulse = Math.max(0, sonarPulse - dt * 0.8);

    if (Math.random() < dt * 7) {
      bubbles.push({
        x: 60 + Math.random() * (W - 120),
        y: camY + H + 10,
        r: 2 + Math.random() * 4,
        vy: 30 + Math.random() * 45,
        life: 6
      });
    }
    for (const b of bubbles) {
      b.y -= b.vy * dt;
      b.x += Math.sin(elapsed * 2 + b.r) * 12 * dt;
      b.life -= dt;
    }
    bubbles = bubbles.filter(b => b.life > 0 && b.y > WATER_Y);

    for (const rp of ripples) {
      rp.r += 55 * dt;
      rp.life -= dt * 1.1;
    }
    ripples = ripples.filter(rp => rp.life > 0);

    for (const ft of floatingTexts) {
      ft.y -= 34 * dt;
      ft.life -= dt;
    }
    floatingTexts = floatingTexts.filter(ft => ft.life > 0);

    if (appState !== "playing") return;

    const lureAttrR = 95 + save.upgrades.lure * 36;
    for (const f of fishPool) {
      f.phase += dt * 4.2;
      if (phase === "sinking" && !hookedFish) {
        const dist = Math.hypot(lureX - f.x, lureY - f.y);
        if (dist < lureAttrR) {
          f.attracted = true;
          const ang = Math.atan2(lureY - f.y, lureX - f.x);
          const chaseSpd = f.sp.speed * 1.75;
          f.x += Math.cos(ang) * chaseSpd * dt;
          f.y += Math.sin(ang) * chaseSpd * dt;
          f.vx = Math.cos(ang) >= 0 ? Math.abs(f.vx) : -Math.abs(f.vx);
          if (dist < f.sp.size + 18) {
            hookedFish = f;
            phase = "reeling";
            tension = 0.45;
            catchProg = 0.22;
            fishPullTimer = 0.8;
            fishPullStrength = 0.32 * f.sp.fight;
            audio.play("bite", 0.55);
            audio.play("bubble", 0.4);
            addFloatText(lureX, lureY - camY - 26, "BITE! HOLD TO REEL!", "#ffd644");
            break;
          }
          continue;
        }
      }
      f.attracted = false;
      f.x += f.vx * dt;
      f.y += Math.sin(f.phase) * 14 * dt;
      if (f.x < 60) { f.x = 60; f.vx = Math.abs(f.vx); }
      if (f.x > W - 60) { f.x = W - 60; f.vx = -Math.abs(f.vx); }
    }

    if (phase === "charging") {
      power += powerDir * dt * 1.35;
      if (power >= 1) { power = 1; powerDir = -1; }
      if (power <= 0.08) { power = 0.08; powerDir = 1; }
    } else if (phase === "sinking") {
      const steerSpd = 290;
      if (steerLeft) lureX -= steerSpd * dt;
      if (steerRight) lureX += steerSpd * dt;
      if (pointerSteerX !== null) {
        lureX += (pointerSteerX - lureX) * Math.min(1, dt * 6);
      }
      lureX = Math.max(90, Math.min(W - 90, lureX));

      const targetY = WATER_Y + targetDepthM * PX_PER_M;
      if (lureY < targetY) {
        lureY += (155 + save.upgrades.line * 18) * dt;
      } else {
        if (holdingAction) {
          lureY -= 210 * dt;
          if (lureY <= WATER_Y + 6) {
            phase = "idle";
            lureY = WATER_Y - 12;
          }
        } else {
          lureY = targetY + Math.sin(elapsed * 2.5) * 8;
        }
      }
    } else if (phase === "reeling" && hookedFish) {
      const rodBonus = (save.upgrades.rod - 1) * 0.06;
      const lineResist = 1 - (save.upgrades.line - 1) * 0.07;

      fishPullTimer -= dt;
      if (fishPullTimer <= 0) {
        fishPullTimer = 0.65 + Math.random() * 0.9;
        fishPullStrength = (0.24 + Math.random() * 0.34) * hookedFish.sp.fight;
      }

      if (holdingAction) {
        tension += (0.52 + fishPullStrength * 0.45) * lineResist * dt;
      } else {
        tension -= (0.48 - fishPullStrength * 0.12) * dt;
      }
      tension = Math.max(0, Math.min(1.05, tension));

      const sweetMin = Math.max(0.22, 0.34 - rodBonus * 0.7);
      const sweetMax = Math.min(0.84, 0.72 + rodBonus * 0.7);

      if (tension >= sweetMin && tension <= sweetMax) {
        catchProg += (0.36 + rodBonus * 0.65) * dt;
      } else if (tension < sweetMin) {
        catchProg -= 0.08 * dt;
      } else {
        catchProg += 0.1 * dt;
      }

      lureX += Math.sin(elapsed * 14) * 35 * dt;
      lureX = Math.max(120, Math.min(W - 120, lureX));
      lureY = Math.max(WATER_Y + 20, lureY - (catchProg * 140) * dt);
      hookedFish.x = lureX;
      hookedFish.y = lureY;

      if (tension >= 1.0) {
        audio.play("snap", 0.5);
        addFloatText(W * 0.5, H * 0.42, "LINE SNAPPED! FISH ESCAPED!", "#ff5c7c");
        hookedFish = null;
        phase = "idle";
        lureY = WATER_Y - 12;
      } else if (catchProg <= 0) {
        audio.play("snap", 0.35);
        addFloatText(W * 0.5, H * 0.42, "SLACK LINE! FISH SLIPPED AWAY!", "#ffd644");
        hookedFish = null;
        phase = "idle";
        lureY = WATER_Y - 12;
      } else if (catchProg >= 1.0) {
        const sp = hookedFish.sp;
        const weight = sp.minW + Math.random() * (sp.maxW - sp.minW);
        const weightMult = 0.85 + ((weight - sp.minW) / Math.max(0.1, sp.maxW - sp.minW)) * 0.4;
        const val = Math.round(sp.value * weightMult);
        const entry = { id: sp.id, name: sp.name, rarity: sp.rarity, weight, value: val };
        save.livewell.push(entry);
        save.totalCaught++;

        const isNew = !save.codex[sp.id];
        if (isNew) {
          save.codex[sp.id] = { count: 1, bestWeight: weight };
        } else {
          save.codex[sp.id].count++;
          if (weight > save.codex[sp.id].bestWeight) save.codex[sp.id].bestWeight = weight;
        }
        saveProgress();

        if (sp.rarity === "Legendary" || sp.rarity === "Epic") {
          audio.play("legendary", 0.6);
        } else {
          audio.play("catch", 0.55);
        }
        audio.play("splash", 0.45);
        showCatchBanner(entry, isNew);

        fishPool = fishPool.filter(f => f !== hookedFish);
        spawnOneFish((save.upgrades.lure - 1) * 0.18);

        hookedFish = null;
        phase = "idle";
        lureY = WATER_Y - 12;
      }
    }

    const desiredCam = phase === "idle" || phase === "charging"
      ? 0
      : Math.max(0, Math.min(155 * PX_PER_M - H + 320, lureY - H * 0.52));
    camY += (desiredCam - camY) * Math.min(1, dt * 5.5);

    updateHud();
  }

  function drawFish(f) {
    const sy = f.y - camY;
    if (sy < -70 || sy > H + 70) return;
    const sp = f.sp;
    const dir = f.vx >= 0 ? 1 : -1;
    const s = sp.size;
    const wag = Math.sin(f.phase * 2.2) * 5;

    ctx.save();
    ctx.translate(f.x, sy);
    ctx.scale(dir, 1);

    if (save.upgrades.sonar >= 2) {
      const rCol = RARITY_COLORS[sp.rarity] || "#00f5ff";
      ctx.strokeStyle = rCol;
      ctx.globalAlpha = 0.25 + sonarPulse * 0.5;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, s * 1.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    ctx.shadowColor = sp.glow;
    ctx.shadowBlur = sp.rarity === "Legendary" ? 24 : 14;
    ctx.fillStyle = sp.color;

    if (sp.shape === "ray") {
      ctx.beginPath();
      ctx.moveTo(s, 0);
      ctx.quadraticCurveTo(0, -s * 0.9, -s * 0.8, 0);
      ctx.quadraticCurveTo(0, s * 0.9, s, 0);
      ctx.fill();
      ctx.strokeStyle = sp.glow;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-s * 0.7, 0);
      ctx.lineTo(-s * 1.5, wag);
      ctx.stroke();
    } else if (sp.shape === "jelly") {
      ctx.beginPath();
      ctx.arc(0, -s * 0.15, s * 0.68, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = sp.glow;
      ctx.lineWidth = 2;
      for (let t = -2; t <= 2; t++) {
        ctx.beginPath();
        ctx.moveTo(t * s * 0.22, -s * 0.15);
        ctx.quadraticCurveTo(t * s * 0.25 + wag, s * 0.5, t * s * 0.18, s * 0.95);
        ctx.stroke();
      }
    } else if (sp.shape === "eel") {
      ctx.strokeStyle = sp.color;
      ctx.lineWidth = Math.max(6, s * 0.34);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(s * 0.9, 0);
      ctx.bezierCurveTo(s * 0.2, -s * 0.4 + wag, -s * 0.4, s * 0.4 - wag, -s * 1.2, wag * 0.6);
      ctx.stroke();
    } else {
      const hRatio = sp.shape === "round" ? 0.66 : sp.shape === "spiky" ? 0.54 : 0.42;
      ctx.beginPath();
      ctx.ellipse(0, 0, s, s * hRatio, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-s * 0.85, 0);
      ctx.lineTo(-s * 1.45, -s * 0.48 + wag * 0.5);
      ctx.lineTo(-s * 1.45, s * 0.48 + wag * 0.5);
      ctx.closePath();
      ctx.fill();
      if (sp.shape === "spiky") {
        ctx.strokeStyle = sp.glow;
        ctx.lineWidth = 2;
        for (let k = -2; k <= 2; k++) {
          ctx.beginPath();
          ctx.moveTo(k * s * 0.25, -s * hRatio);
          ctx.lineTo(k * s * 0.25 - 4, -s * hRatio - 9);
          ctx.stroke();
        }
      }
    }

    ctx.shadowBlur = 0;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(s * 0.48, -s * 0.12, Math.max(2.2, s * 0.12), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, W, H);
    const waterScreenY = WATER_Y - camY;

    if (waterScreenY > 0) {
      const sky = ctx.createLinearGradient(0, 0, 0, Math.max(10, waterScreenY));
      sky.addColorStop(0, "#05091c");
      sky.addColorStop(0.6, "#111a42");
      sky.addColorStop(1, "#24194a");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, waterScreenY);

      for (const st of stars) {
        if (st.y > waterScreenY) continue;
        const a = 0.35 + 0.5 * Math.sin(elapsed * 2.1 + st.tw);
        ctx.fillStyle = "rgba(215, 245, 255, " + a + ")";
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const b of buildings) {
        const by = waterScreenY - b.h;
        ctx.fillStyle = "#0b112c";
        ctx.fillRect(b.x, by, b.w, b.h);
        ctx.strokeStyle = b.hue;
        ctx.globalAlpha = 0.35;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(b.x, by, b.w, b.h);
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = "#16203d";
      ctx.fillRect(0, waterScreenY - 38, 285, 16);
      ctx.strokeStyle = "#00f5ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, waterScreenY - 38);
      ctx.lineTo(285, waterScreenY - 38);
      ctx.stroke();

      [48, 138, 238].forEach(px => {
        ctx.fillStyle = "#101830";
        ctx.fillRect(px, waterScreenY - 22, 16, 48);
      });
      ctx.save();
      ctx.shadowColor = "#ffd644";
      ctx.shadowBlur = 18;
      ctx.fillStyle = "#ffd644";
      ctx.fillRect(262, waterScreenY - 64, 8, 14);
      ctx.restore();

      const ax = 225, ay = waterScreenY - 38;
      ctx.fillStyle = "#0a122a";
      ctx.fillRect(ax - 10, ay - 36, 20, 36);
      ctx.beginPath();
      ctx.arc(ax, ay - 46, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#39ff9e";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ax + 8, ay - 26);
      ctx.lineTo(ax + 88, ay - 62);
      ctx.stroke();
    }

    const oceanTop = Math.max(0, waterScreenY);
    const depthAtMid = Math.max(0, (camY + H * 0.5 - WATER_Y) / PX_PER_M);
    const sea = ctx.createLinearGradient(0, oceanTop, 0, H);
    if (depthAtMid < 35) {
      sea.addColorStop(0, "#083052");
      sea.addColorStop(1, "#051936");
    } else if (depthAtMid < 80) {
      sea.addColorStop(0, "#091b44");
      sea.addColorStop(1, "#140f3b");
    } else {
      sea.addColorStop(0, "#0a0c26");
      sea.addColorStop(1, "#03040d");
    }
    ctx.fillStyle = sea;
    ctx.fillRect(0, oceanTop, W, H - oceanTop);

    [
      { m: 35, label: "CORAL REEF - 35m", col: "rgba(255, 79, 216, 0.45)" },
      { m: 80, label: "ABYSSAL TRENCH - 80m", col: "rgba(255, 214, 68, 0.45)" }
    ].forEach(z => {
      const zy = WATER_Y + z.m * PX_PER_M - camY;
      if (zy > -20 && zy < H + 20) {
        ctx.save();
        ctx.strokeStyle = z.col;
        ctx.setLineDash([12, 10]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, zy);
        ctx.lineTo(W, zy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = z.col;
        ctx.font = "800 12px monospace";
        ctx.fillText(z.label, 24, zy - 8);
        ctx.restore();
      }
    });

    if (waterScreenY >= -10 && waterScreenY <= H + 10) {
      ctx.save();
      ctx.strokeStyle = "#00f5ff";
      ctx.lineWidth = 3;
      ctx.shadowColor = "#00f5ff";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 24) {
        const wy = waterScreenY + Math.sin(elapsed * 2.6 + x * 0.025) * 4;
        if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (const rp of ripples) {
      const ry = rp.y - camY;
      ctx.save();
      ctx.globalAlpha = Math.max(0, rp.life);
      ctx.strokeStyle = "#00f5ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(rp.x, ry, rp.r, rp.r * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = "rgba(140, 240, 255, 0.35)";
    for (const b of bubbles) {
      const by = b.y - camY;
      if (by < oceanTop || by > H) continue;
      ctx.beginPath();
      ctx.arc(b.x, by, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const f of fishPool) drawFish(f);

    const rodTipX = 313;
    const rodTipY = waterScreenY - 100;
    const lureScreenY = lureY - camY;

    if (phase === "sinking" || phase === "reeling") {
      ctx.save();
      ctx.strokeStyle = "rgba(185, 250, 255, 0.72)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(rodTipX, rodTipY);
      ctx.quadraticCurveTo((rodTipX + lureX) * 0.5, (rodTipY + lureScreenY) * 0.5 + 24, lureX, lureScreenY);
      ctx.stroke();

      const auraR = 26 + save.upgrades.lure * 8 + Math.sin(elapsed * 5) * 4;
      ctx.strokeStyle = "rgba(57, 255, 158, 0.32)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(lureX, lureScreenY, auraR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowColor = "#39ff9e";
      ctx.shadowBlur = 20;
      ctx.fillStyle = "#39ff9e";
      ctx.beginPath();
      ctx.arc(lureX, lureScreenY, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    if (appState === "playing" && (phase === "idle" || phase === "charging")) {
      const mx = 340, my = 128, mw = 240, mh = 18;
      ctx.save();
      ctx.fillStyle = "rgba(5, 14, 34, 0.85)";
      ctx.strokeStyle = "#00f5ff";
      ctx.lineWidth = 2;
      ctx.fillRect(mx, my, mw, mh);
      ctx.strokeRect(mx, my, mw, mh);
      const pg = ctx.createLinearGradient(mx, 0, mx + mw, 0);
      pg.addColorStop(0, "#00f5ff");
      pg.addColorStop(0.7, "#39ff9e");
      pg.addColorStop(1, "#ffd644");
      ctx.fillStyle = pg;
      ctx.fillRect(mx + 2, my + 2, (mw - 4) * (phase === "charging" ? power : 0), mh - 4);
      ctx.fillStyle = "#e6fbff";
      ctx.font = "800 12px sans-serif";
      ctx.fillText(phase === "charging" ? "CAST POWER: " + Math.round(power * 100) + "%" : "HOLD SPACE OR CLICK TO CAST", mx, my - 8);
      ctx.restore();
    }

    if (appState === "playing" && phase === "reeling" && hookedFish) {
      const bx = W * 0.5 - 210, by = H - 122, bw = 420, bh = 26;
      const rodBonus = (save.upgrades.rod - 1) * 0.06;
      const sweetMin = Math.max(0.22, 0.34 - rodBonus * 0.7);
      const sweetMax = Math.min(0.84, 0.72 + rodBonus * 0.7);

      ctx.save();
      ctx.fillStyle = "rgba(5, 14, 36, 0.9)";
      ctx.fillRect(bx - 16, by - 46, bw + 32, 92);
      ctx.strokeStyle = "#00f5ff";
      ctx.lineWidth = 2;
      ctx.strokeRect(bx - 16, by - 46, bw + 32, 92);

      ctx.fillStyle = "#101c3a";
      ctx.fillRect(bx, by, bw, bh);

      ctx.fillStyle = "rgba(57, 255, 158, 0.38)";
      ctx.fillRect(bx + bw * sweetMin, by, bw * (sweetMax - sweetMin), bh);
      ctx.fillStyle = "rgba(255, 79, 120, 0.45)";
      ctx.fillRect(bx + bw * 0.88, by, bw * 0.12, bh);

      const tx = bx + Math.min(1, tension) * bw;
      ctx.fillStyle = tension > 0.85 ? "#ff4f78" : "#ffffff";
      ctx.shadowColor = "#00f5ff";
      ctx.shadowBlur = 12;
      ctx.fillRect(tx - 4, by - 5, 8, bh + 10);
      ctx.shadowBlur = 0;

      ctx.fillStyle = "#142244";
      ctx.fillRect(bx, by + 34, bw, 10);
      ctx.fillStyle = "#ffd644";
      ctx.fillRect(bx, by + 34, bw * Math.max(0, Math.min(1, catchProg)), 10);

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HOLD SPACE / CLICK TO REEL  •  KEEP MARKER IN GREEN ZONE (" + Math.round(catchProg * 100) + "%)", W * 0.5, by - 16);
      ctx.restore();
    }

    for (const ft of floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = "900 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = ft.color;
      ctx.shadowColor = ft.color;
      ctx.shadowBlur = 12;
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }

  let lastTs = performance.now();
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  function canvasX(e) {
    const r = canvas.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * W;
  }

  canvas.addEventListener("mousedown", (e) => {
    if (e.button !== 0 || appState !== "playing") return;
    pointerSteerX = canvasX(e);
    beginCharge();
  });
  canvas.addEventListener("mousemove", (e) => {
    if (appState === "playing" && phase === "sinking") {
      pointerSteerX = canvasX(e);
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (e.button === 0) releaseCharge();
  });

  canvas.addEventListener("touchstart", (e) => {
    if (appState !== "playing") return;
    pointerSteerX = canvasX(e.touches[0]);
    beginCharge();
  }, { passive: true });
  canvas.addEventListener("touchmove", (e) => {
    if (appState === "playing") pointerSteerX = canvasX(e.touches[0]);
  }, { passive: true });
  canvas.addEventListener("touchend", () => releaseCharge());

  btnAction.addEventListener("pointerdown", (e) => { e.preventDefault(); beginCharge(); });
  btnAction.addEventListener("pointerup", () => releaseCharge());
  btnAction.addEventListener("pointerleave", () => { if (phase !== "charging") holdingAction = false; });

  const bLeft = document.getElementById("btnLeft");
  const bRight = document.getElementById("btnRight");
  bLeft.addEventListener("pointerdown", (e) => { e.preventDefault(); pointerSteerX = null; steerLeft = true; });
  bLeft.addEventListener("pointerup", () => { steerLeft = false; });
  bLeft.addEventListener("pointerleave", () => { steerLeft = false; });
  bRight.addEventListener("pointerdown", (e) => { e.preventDefault(); pointerSteerX = null; steerRight = true; });
  bRight.addEventListener("pointerup", () => { steerRight = false; });
  bRight.addEventListener("pointerleave", () => { steerRight = false; });

  window.addEventListener("keydown", (e) => {
    if (e.code === "KeyM") {
      const m = audio.toggleMute();
      btnMute.textContent = m ? "🔇" : "🔊";
    }
    if (e.code === "KeyP" || e.code === "Escape") {
      if (appState === "playing") {
        appState = "paused";
        pauseOverlay.classList.remove("hidden");
      } else if (appState === "paused") {
        appState = "playing";
        pauseOverlay.classList.add("hidden");
      }
    }
    if (appState !== "playing") return;
    if (e.code === "Space" && !e.repeat) {
      e.preventDefault();
      beginCharge();
    }
    if (e.code === "ArrowLeft" || e.code === "KeyA") { e.preventDefault(); pointerSteerX = null; steerLeft = true; }
    if (e.code === "ArrowRight" || e.code === "KeyD") { e.preventDefault(); pointerSteerX = null; steerRight = true; }
    if (e.code === "KeyE") sellAllFish();
    if (e.code === "KeyU") { appState = "paused"; openShop(); }
    if (e.code === "KeyC") { appState = "paused"; openCodex(); }
  });
  window.addEventListener("blur", () => {
    steerLeft = false;
    steerRight = false;
    holdingAction = false;
    if (phase === "charging") { phase = "idle"; power = 0; }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "Space") releaseCharge();
    if (e.code === "ArrowLeft" || e.code === "KeyA") steerLeft = false;
    if (e.code === "ArrowRight" || e.code === "KeyD") steerRight = false;
  });

  document.getElementById("btnStartFishing").addEventListener("click", startPlaying);
  document.getElementById("btnMenuShop").addEventListener("click", openShop);
  document.getElementById("btnMenuCodex").addEventListener("click", openCodex);
  document.getElementById("btnSell").addEventListener("click", sellAllFish);
  document.getElementById("btnShop").addEventListener("click", () => { appState = "paused"; openShop(); });
  document.getElementById("btnCodex").addEventListener("click", () => { appState = "paused"; openCodex(); });
  document.getElementById("btnCloseShop").addEventListener("click", () => {
    shopOverlay.classList.add("hidden");
    if (hudEl.classList.contains("hidden")) showMenu(); else appState = "playing";
  });
  document.getElementById("btnCloseCodex").addEventListener("click", () => {
    codexOverlay.classList.add("hidden");
    if (hudEl.classList.contains("hidden")) showMenu(); else appState = "playing";
  });
  document.getElementById("btnPause").addEventListener("click", () => {
    if (appState === "playing") { appState = "paused"; pauseOverlay.classList.remove("hidden"); }
  });
  btnMute.addEventListener("click", () => {
    const m = audio.toggleMute();
    btnMute.textContent = m ? "🔇" : "🔊";
  });
  document.getElementById("btnResume").addEventListener("click", () => {
    appState = "playing";
    pauseOverlay.classList.add("hidden");
  });
  document.getElementById("btnQuitMenu").addEventListener("click", showMenu);

  window.__FISHING_QA = () => ({
    appState,
    phase,
    depthM: Number(Math.max(0, (lureY - WATER_Y) / PX_PER_M).toFixed(1)),
    credits: save.credits,
    livewellCount: save.livewell.length,
    discovered: Object.keys(save.codex).length,
    totalCaught: save.totalCaught,
    speciesCount: FISH_SPECIES.length,
    lure: { x: Math.round(lureX), y: Math.round(lureY) },
    nearestFish: fishPool.length ? (() => {
      let best = fishPool[0], bd = 1e9;
      for (const f of fishPool) {
        const d = Math.hypot(f.x - lureX, f.y - lureY);
        if (d < bd) { bd = d; best = f; }
      }
      return { x: Math.round(best.x), y: Math.round(best.y), name: best.sp.name, dist: Math.round(bd) };
    })() : null
  });

  showMenu();
})();
