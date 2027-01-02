(() => {
  "use strict";

  const STORAGE_KEY = "calypso_neon_survivors_v1";

  const SHIPS = {
    vanguard: { id: "vanguard", name: "Vanguard Pulse", color: "#00f5ff", maxHp: 100, speed: 255, critChance: 0.10, pickupRadius: 95, startWeapon: "pulse" },
    nova:     { id: "nova",     name: "Nova Orbitals",  color: "#ff2fd0", maxHp: 125, speed: 230, critChance: 0.08, pickupRadius: 125, startWeapon: "orbitals" },
    volt:     { id: "volt",     name: "Volt Chain",     color: "#ffb800", maxHp: 85,  speed: 285, critChance: 0.18, pickupRadius: 100, startWeapon: "lightning" },
  };

  const UPGRADE_POOL = [
    { id: "w_pulse", type: "WEAPON", weaponKey: "pulse", name: "Pulse Laser", maxLevel: 5,
      desc: (lvl) => lvl === 0 ? "Auto-fires piercing neon plasma bolts toward the nearest enemy." : "Adds +1 bolt, +22% damage, and faster reload." },
    { id: "w_orbitals", type: "WEAPON", weaponKey: "orbitals", name: "Plasma Blades", maxLevel: 5,
      desc: (lvl) => lvl === 0 ? "Summons twin orbiting energy blades that slice nearby foes." : "Adds +1 blade, faster spin speed, and wider orbit." },
    { id: "w_lightning", type: "WEAPON", weaponKey: "lightning", name: "Chain Lightning", maxLevel: 5,
      desc: (lvl) => lvl === 0 ? "Zaps a target and arcs across multiple nearby enemies." : "Adds +1 chain jump, +25% voltage damage, and lower cooldown." },
    { id: "w_shockwave", type: "WEAPON", weaponKey: "shockwave", name: "Nova Shockwave", maxLevel: 5,
      desc: (lvl) => lvl === 0 ? "Emits an expanding neon blast ring that knocks back swarms." : "Expands blast radius +20% and increases shockwave damage." },
    { id: "w_missiles", type: "WEAPON", weaponKey: "missiles", name: "Homing Missiles", maxLevel: 5,
      desc: (lvl) => lvl === 0 ? "Launches curving micro-missiles that hunt enemy clusters." : "Fires +1 extra missile per salvo with stronger blast damage." },
    { id: "w_frost", type: "WEAPON", weaponKey: "frost", name: "Frost Aura", maxLevel: 5,
      desc: (lvl) => lvl === 0 ? "Projects a cryo field around your ship that chills and slows foes." : "Widens cryo aura and increases chill damage per pulse." },
    { id: "p_overclock", type: "PASSIVE", statKey: "overclock", name: "Overclock Core", maxLevel: 5,
      desc: () => "+16% attack speed across all equipped weapons." },
    { id: "p_thrusters", type: "PASSIVE", statKey: "thrusters", name: "Hyper Thrusters", maxLevel: 5,
      desc: () => "+14% ship movement speed for sharper kiting." },
    { id: "p_capacitor", type: "PASSIVE", statKey: "capacitor", name: "Plasma Capacitor", maxLevel: 5,
      desc: () => "+22% global weapon damage." },
    { id: "p_magnet", type: "PASSIVE", statKey: "magnet", name: "Magnet Array", maxLevel: 5,
      desc: () => "+45% XP gem pickup and magnet pull radius." },
    { id: "p_nanite", type: "PASSIVE", statKey: "nanite", name: "Nanite Hull", maxLevel: 5,
      desc: () => "+30 Max HP and immediately restores 35 HP." },
    { id: "p_crit", type: "PASSIVE", statKey: "crit", name: "Critical Matrix", maxLevel: 5,
      desc: () => "+10% Critical Chance and +25% Critical Damage." },
  ];

  const BOSS_NAMES = ["CORE WARDEN", "PRISM TITAN", "VOID OVERLORD", "HYPER SENTINEL"];

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const hud = document.getElementById("hud");
  const xpFill = document.getElementById("xpFill");
  const xpLabel = document.getElementById("xpLabel");
  const hpFill = document.getElementById("hpFill");
  const hpText = document.getElementById("hpText");
  const weaponBar = document.getElementById("weaponBar");
  const timerDisplay = document.getElementById("timerDisplay");
  const waveBadge = document.getElementById("waveBadge");
  const scoreDisplay = document.getElementById("scoreDisplay");
  const killsDisplay = document.getElementById("killsDisplay");
  const bossBarWrap = document.getElementById("bossBarWrap");
  const bossNameEl = document.getElementById("bossName");
  const bossHpText = document.getElementById("bossHpText");
  const bossFill = document.getElementById("bossFill");

  const titleOverlay = document.getElementById("titleOverlay");
  const levelUpOverlay = document.getElementById("levelUpOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const upgradeChoicesEl = document.getElementById("upgradeChoices");
  const levelUpTitle = document.getElementById("levelUpTitle");
  const joystickBase = document.getElementById("joystickBase");
  const joystickKnob = document.getElementById("joystickKnob");

  const btnStart = document.getElementById("btnStart");
  const btnMuteTitle = document.getElementById("btnMuteTitle");
  const btnMute = document.getElementById("btnMute");
  const btnShake = document.getElementById("btnShake");
  const btnPause = document.getElementById("btnPause");
  const btnResume = document.getElementById("btnResume");
  const btnRestartPause = document.getElementById("btnRestartPause");
  const btnMenuPause = document.getElementById("btnMenuPause");
  const btnPlayAgain = document.getElementById("btnPlayAgain");
  const btnMenuOver = document.getElementById("btnMenuOver");
  const chkShake = document.getElementById("chkShake");
  const chkAudio = document.getElementById("chkAudio");

  const audio = new window.NeonAudio();

  function loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          bestTime: Number(parsed.bestTime) || 0,
          bestKills: Number(parsed.bestKills) || 0,
          bestScore: Number(parsed.bestScore) || 0,
          muted: !!parsed.muted,
          shake: parsed.shake !== false,
        };
      }
    } catch (_) {}
    return { bestTime: 0, bestKills: 0, bestScore: 0, muted: false, shake: true };
  }

  let saved = loadSaved();
  function persistSaved() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch (_) {}
  }

  audio.setMuted(saved.muted);

  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(vw * dpr);
    canvas.height = Math.floor(vh * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  const keys = new Set();
  let selectedShipId = "vanguard";
  let state = "title";
  let currentUpgradeOptions = [];
  let touchId = null;
  let joyOrigin = { x: 0, y: 0 };
  let joyVec = { x: 0, y: 0 };
  let run = null;

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
  }

  function updateTitleBests() {
    document.getElementById("bestTimeTitle").textContent = formatTime(saved.bestTime);
    document.getElementById("bestKillsTitle").textContent = saved.bestKills.toLocaleString("en-US");
    document.getElementById("bestScoreTitle").textContent = saved.bestScore.toLocaleString("en-US");
  }

  function syncSettingsUI() {
    btnMute.textContent = saved.muted ? "🔇" : "🔊";
    btnMuteTitle.textContent = saved.muted ? "AUDIO: OFF" : "AUDIO: ON";
    btnShake.classList.toggle("active", saved.shake);
    chkShake.checked = saved.shake;
    chkAudio.checked = !saved.muted;
  }

  syncSettingsUI();
  updateTitleBests();

  function createRun(shipId) {
    const spec = SHIPS[shipId] || SHIPS.vanguard;
    const weapons = { pulse: 0, orbitals: 0, lightning: 0, shockwave: 0, missiles: 0, frost: 0 };
    weapons[spec.startWeapon] = 1;
    return {
      ship: spec,
      time: 0,
      score: 0,
      kills: 0,
      bossesDefeated: 0,
      nextBossTime: 60,
      bossIndex: 0,
      spawnTimer: 0.35,
      player: {
        x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2, radius: 15,
        hp: spec.maxHp, maxHp: spec.maxHp, speed: spec.speed,
        damageMult: 1, fireRateMult: 1, critChance: spec.critChance, critMult: 1.75,
        pickupRadius: spec.pickupRadius, invuln: 0, hurtFlash: 0,
        level: 1, xp: 0, xpNext: 15, trail: [],
      },
      weapons,
      passives: { overclock: 0, thrusters: 0, capacitor: 0, magnet: 0, nanite: 0, crit: 0 },
      cooldowns: { pulse: 0.15, lightning: 0.25, shockwave: 0.45, missiles: 0.55, frost: 0.4 },
      orbitalAngle: 0,
      enemies: [],
      projectiles: [],
      enemyBullets: [],
      gems: [],
      particles: [],
      floatTexts: [],
      lightningBolts: [],
      shockwaves: [],
      shake: 0,
      stars: Array.from({ length: 90 }, () => ({
        x: (Math.random() - 0.5) * 2400,
        y: (Math.random() - 0.5) * 2400,
        r: 0.8 + Math.random() * 1.8,
        a: 0.18 + Math.random() * 0.45,
      })),
    };
  }

  function updateWeaponBar() {
    if (!run) return;
    const labels = { pulse: "PULSE", orbitals: "BLADES", lightning: "VOLT", shockwave: "NOVA", missiles: "MISSILE", frost: "FROST" };
    weaponBar.innerHTML = "";
    for (const [k, lvl] of Object.entries(run.weapons)) {
      if (lvl > 0) {
        const el = document.createElement("span");
        el.className = "weapon-chip";
        el.textContent = labels[k] + " L" + lvl;
        weaponBar.appendChild(el);
      }
    }
  }

  function startRun() {
    audio.unlock();
    audio.play("click", 0.35);
    run = createRun(selectedShipId);
    state = "playing";
    titleOverlay.classList.add("hidden");
    levelUpOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
    hud.classList.remove("hidden");
    bossBarWrap.classList.add("hidden");
    updateWeaponBar();
    updateHud();

    for (let i = 0; i < 8; i++) {
      spawnEnemy("swarmer", (Math.PI * 2 * i) / 8, 260 + Math.random() * 80);
    }
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      pauseOverlay.classList.remove("hidden");
      audio.play("click", 0.3);
    } else if (state === "paused") {
      state = "playing";
      pauseOverlay.classList.add("hidden");
      audio.play("click", 0.3);
    }
  }

  function returnToMenu() {
    state = "title";
    hud.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
    levelUpOverlay.classList.add("hidden");
    titleOverlay.classList.remove("hidden");
    updateTitleBests();
  }

  function triggerGameOver() {
    state = "gameover";
    audio.play("gameover", 0.5, 0);
    let isRecord = false;
    if (run.score > saved.bestScore) { saved.bestScore = run.score; isRecord = true; }
    if (run.time > saved.bestTime) { saved.bestTime = Math.floor(run.time); isRecord = true; }
    if (run.kills > saved.bestKills) { saved.bestKills = run.kills; isRecord = true; }
    persistSaved();

    document.getElementById("goTime").textContent = formatTime(run.time);
    document.getElementById("goScore").textContent = run.score.toLocaleString("en-US");
    document.getElementById("goKills").textContent = run.kills.toLocaleString("en-US");
    document.getElementById("goLevel").textContent = String(run.player.level);
    document.getElementById("goBosses").textContent = String(run.bossesDefeated);
    document.getElementById("goBestScore").textContent = saved.bestScore.toLocaleString("en-US");
    document.getElementById("newRecordBadge").classList.toggle("hidden", !isRecord);
    gameOverOverlay.classList.remove("hidden");
  }

  function openLevelUp() {
    state = "levelup";
    audio.play("levelup", 0.45, 0);
    levelUpTitle.textContent = "LEVEL " + run.player.level + " — CHOOSE 1 OF 3";
    const eligible = UPGRADE_POOL.filter((u) => {
      const cur = u.weaponKey ? run.weapons[u.weaponKey] : run.passives[u.statKey];
      return cur < u.maxLevel;
    });
    currentUpgradeOptions = eligible.sort(() => Math.random() - 0.5).slice(0, 3);
    if (currentUpgradeOptions.length === 0) {
      run.player.hp = Math.min(run.player.maxHp, run.player.hp + 30);
      run.score += 500;
      state = "playing";
      return;
    }
    upgradeChoicesEl.innerHTML = "";
    currentUpgradeOptions.forEach((u, idx) => {
      const cur = u.weaponKey ? run.weapons[u.weaponKey] : run.passives[u.statKey];
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "upgrade-card";
      btn.innerHTML =
        '<span class="upgrade-key">' + (idx + 1) + '</span>' +
        '<div class="upgrade-type">' + u.type + '</div>' +
        '<div class="upgrade-name">' + u.name + '</div>' +
        '<div class="upgrade-lvl">' + (cur === 0 ? "NEW UNLOCK" : "LVL " + cur + " → " + (cur + 1)) + '</div>' +
        '<div class="upgrade-desc">' + u.desc(cur) + '</div>';
      btn.addEventListener("click", () => applyUpgrade(idx));
      upgradeChoicesEl.appendChild(btn);
    });
    levelUpOverlay.classList.remove("hidden");
  }

  function applyUpgrade(index) {
    const u = currentUpgradeOptions[index];
    if (!u || state !== "levelup") return;
    audio.play("click", 0.4, 0);
    if (u.weaponKey) {
      run.weapons[u.weaponKey] += 1;
    } else if (u.statKey) {
      run.passives[u.statKey] += 1;
      if (u.statKey === "overclock") run.player.fireRateMult *= 1.16;
      if (u.statKey === "thrusters") run.player.speed *= 1.14;
      if (u.statKey === "capacitor") run.player.damageMult *= 1.22;
      if (u.statKey === "magnet") run.player.pickupRadius *= 1.45;
      if (u.statKey === "nanite") { run.player.maxHp += 30; run.player.hp = Math.min(run.player.maxHp, run.player.hp + 35); }
      if (u.statKey === "crit") { run.player.critChance = Math.min(0.85, run.player.critChance + 0.10); run.player.critMult += 0.25; }
    }
    updateWeaponBar();
    levelUpOverlay.classList.add("hidden");
    state = "playing";
  }

  function spawnEnemy(type, forcedAngle = null, forcedDist = null) {
    const p = run.player;
    const angle = forcedAngle !== null ? forcedAngle : Math.random() * Math.PI * 2;
    const dist = forcedDist !== null ? forcedDist : Math.max(vw, vh) * 0.56 + 60;
    const x = p.x + Math.cos(angle) * dist;
    const y = p.y + Math.sin(angle) * dist;
    const scale = 1 + run.time / 75;

    if (type === "boss") {
      const name = BOSS_NAMES[run.bossIndex % BOSS_NAMES.length];
      run.bossIndex += 1;
      const maxHp = Math.round(520 * scale * (1 + run.bossesDefeated * 0.35));
      run.enemies.push({
        type: "boss", name, x, y, vx: 0, vy: 0, radius: 42, hp: maxHp, maxHp,
        speed: 86 + run.bossesDefeated * 8, damage: 22, xpValue: 35, scoreValue: 1200,
        color: "#ff2fd0", hitFlash: 0, slowTimer: 0, shootTimer: 1.6, orbCooldown: 0,
      });
      spawnFloatingText(p.x, p.y - 45, "BOSS: " + name, "#ff2fd0", true);
      return;
    }

    const presets = {
      swarmer: { r: 12, hp: 18, spd: 112, dmg: 9, xp: 4, score: 25, color: "#ff477e" },
      dasher:  { r: 14, hp: 32, spd: 145, dmg: 13, xp: 7, score: 45, color: "#ff9e00" },
      sniper:  { r: 15, hp: 30, spd: 88, dmg: 11, xp: 8, score: 55, color: "#c77dff" },
      brute:   { r: 22, hp: 82, spd: 70, dmg: 18, xp: 14, score: 90, color: "#00d4ff" },
    };
    const pr = presets[type] || presets.swarmer;
    const maxHp = Math.round(pr.hp * scale);
    run.enemies.push({
      type, x, y, vx: 0, vy: 0, radius: pr.r, hp: maxHp, maxHp,
      speed: pr.spd * (1 + Math.min(0.45, run.time / 300)), damage: pr.dmg,
      xpValue: pr.xp, scoreValue: pr.score, color: pr.color,
      hitFlash: 0, slowTimer: 0, shootTimer: 1.4 + Math.random() * 1.2,
      dashTimer: 1.5 + Math.random() * 1.2, dashBurst: 0, orbCooldown: 0,
    });
  }

  function spawnParticles(x, y, color, count = 10, speed = 150) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.85);
      run.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        r: 2 + Math.random() * 3, life: 0.28 + Math.random() * 0.3, maxLife: 0.58, color,
      });
    }
  }

  function spawnFloatingText(x, y, text, color = "#ffffff", big = false) {
    if (run.floatTexts.length > 60) run.floatTexts.shift();
    run.floatTexts.push({ x, y, vy: -42, text, color, big, life: big ? 0.95 : 0.58, maxLife: big ? 0.95 : 0.58 });
  }

  function damageEnemy(enemy, rawDmg, knockX = 0, knockY = 0) {
    const isCrit = Math.random() < run.player.critChance;
    const dmg = Math.max(1, Math.round(rawDmg * run.player.damageMult * (isCrit ? run.player.critMult : 1)));
    enemy.hp -= dmg;
    enemy.hitFlash = 0.1;
    if (enemy.type !== "boss") { enemy.x += knockX; enemy.y += knockY; }
    spawnFloatingText(enemy.x + (Math.random() - 0.5) * 14, enemy.y - enemy.radius, isCrit ? dmg + "!" : String(dmg), isCrit ? "#ffb800" : "#eef6ff", isCrit);
    audio.play("hit", 0.22, 55);
    if (enemy.hp <= 0) { killEnemy(enemy); return true; }
    return false;
  }

  function killEnemy(enemy) {
    run.kills += 1;
    run.score += enemy.scoreValue;
    spawnParticles(enemy.x, enemy.y, enemy.color, enemy.type === "boss" ? 36 : 12, enemy.type === "boss" ? 260 : 165);
    if (enemy.type === "boss") {
      run.bossesDefeated += 1;
      if (saved.shake) run.shake = Math.max(run.shake, 14);
      audio.play("boss_clear", 0.5, 0);
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        run.gems.push({ x: enemy.x + Math.cos(a) * 26, y: enemy.y + Math.sin(a) * 26, value: 10, tier: "mega", magnetized: false });
      }
    } else {
      if (saved.shake) run.shake = Math.max(run.shake, 3);
      run.gems.push({
        x: enemy.x, y: enemy.y, value: enemy.xpValue,
        tier: enemy.xpValue >= 12 ? "large" : enemy.xpValue >= 7 ? "med" : "small",
        magnetized: false,
      });
    }
  }

  function damagePlayer(amount) {
    const p = run.player;
    if (p.invuln > 0) return;
    p.hp = Math.max(0, p.hp - amount);
    p.invuln = 0.55;
    p.hurtFlash = 0.35;
    if (saved.shake) run.shake = Math.max(run.shake, 10);
    audio.play("explosion", 0.38, 120);
    spawnParticles(p.x, p.y, "#ff3b6b", 14, 180);
    if (p.hp <= 0) triggerGameOver();
  }

  function findNearestEnemy(x, y, maxDist = 720, exclude = null) {
    let best = null;
    let bestD2 = maxDist * maxDist;
    for (const e of run.enemies) {
      if (e.hp <= 0 || (exclude && exclude.has(e))) continue;
      const dx = e.x - x;
      const dy = e.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; best = e; }
    }
    return best;
  }

  function updateWeapons(dt) {
    const p = run.player;
    const w = run.weapons;
    const rate = p.fireRateMult;

    if (w.pulse > 0) {
      run.cooldowns.pulse -= dt * rate;
      if (run.cooldowns.pulse <= 0) {
        const target = findNearestEnemy(p.x, p.y, 680);
        if (target) {
          const baseAngle = Math.atan2(target.y - p.y, target.x - p.x);
          const count = Math.min(5, w.pulse);
          const spread = 0.14;
          const dmg = 16 + w.pulse * 5;
          for (let i = 0; i < count; i++) {
            const a = baseAngle + (i - (count - 1) / 2) * spread;
            run.projectiles.push({
              kind: "pulse", x: p.x + Math.cos(a) * 16, y: p.y + Math.sin(a) * 16,
              vx: Math.cos(a) * 620, vy: Math.sin(a) * 620, radius: 5, damage: dmg,
              pierce: w.pulse >= 3 ? 2 : 1, hitSet: new Set(), life: 1.35, color: "#00f5ff",
            });
          }
          audio.play("laser", 0.2, 70);
          run.cooldowns.pulse = Math.max(0.22, 0.52 - w.pulse * 0.05);
        } else {
          run.cooldowns.pulse = 0.12;
        }
      }
    }

    if (w.orbitals > 0) {
      const bladeCount = 1 + w.orbitals;
      const orbitR = 66 + w.orbitals * 9;
      run.orbitalAngle += dt * (2.6 + w.orbitals * 0.35);
      const bladeDmg = 14 + w.orbitals * 5;
      for (let i = 0; i < bladeCount; i++) {
        const a = run.orbitalAngle + (Math.PI * 2 * i) / bladeCount;
        const bx = p.x + Math.cos(a) * orbitR;
        const by = p.y + Math.sin(a) * orbitR;
        for (const e of run.enemies) {
          if (e.hp <= 0 || e.orbCooldown > 0) continue;
          const dx = e.x - bx;
          const dy = e.y - by;
          if (dx * dx + dy * dy <= (e.radius + 13) * (e.radius + 13)) {
            e.orbCooldown = 0.28;
            const d = Math.hypot(dx, dy) || 1;
            damageEnemy(e, bladeDmg, (dx / d) * 7, (dy / d) * 7);
          }
        }
      }
    }

    if (w.lightning > 0) {
      run.cooldowns.lightning -= dt * rate;
      if (run.cooldowns.lightning <= 0) {
        const first = findNearestEnemy(p.x, p.y, 440);
        if (first) {
          const jumps = 2 + w.lightning;
          const dmg = 20 + w.lightning * 7;
          const visited = new Set([first]);
          const pts = [{ x: p.x, y: p.y }, { x: first.x, y: first.y }];
          damageEnemy(first, dmg);
          let cur = first;
          for (let j = 1; j < jumps; j++) {
            const nxt = findNearestEnemy(cur.x, cur.y, 240, visited);
            if (!nxt) break;
            visited.add(nxt);
            pts.push({ x: nxt.x, y: nxt.y });
            damageEnemy(nxt, dmg * 0.88);
            cur = nxt;
          }
          run.lightningBolts.push({ pts, life: 0.22, maxLife: 0.22 });
          audio.play("laser", 0.22, 80);
          run.cooldowns.lightning = Math.max(0.45, 1.3 - w.lightning * 0.14);
        } else {
          run.cooldowns.lightning = 0.15;
        }
      }
    }

    if (w.shockwave > 0) {
      run.cooldowns.shockwave -= dt * rate;
      if (run.cooldowns.shockwave <= 0) {
        const maxR = 145 + w.shockwave * 32;
        const dmg = 22 + w.shockwave * 8;
        run.shockwaves.push({ x: p.x, y: p.y, r: 18, maxR, life: 0.36, maxLife: 0.36 });
        for (const e of run.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - p.x;
          const dy = e.y - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist <= maxR + e.radius) {
            damageEnemy(e, dmg, (dx / (dist || 1)) * 24, (dy / (dist || 1)) * 24);
          }
        }
        run.cooldowns.shockwave = Math.max(1.2, 2.8 - w.shockwave * 0.25);
      }
    }

    if (w.missiles > 0) {
      run.cooldowns.missiles -= dt * rate;
      if (run.cooldowns.missiles <= 0 && run.enemies.length > 0) {
        const count = 1 + w.missiles;
        const dmg = 24 + w.missiles * 7;
        for (let i = 0; i < count; i++) {
          const a = (Math.PI * 2 * i) / count + Math.random() * 0.5;
          run.projectiles.push({
            kind: "missile", x: p.x, y: p.y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260,
            radius: 6, damage: dmg, pierce: 1, hitSet: new Set(), life: 2.6, color: "#ffb800",
          });
        }
        audio.play("laser", 0.2, 90);
        run.cooldowns.missiles = Math.max(0.75, 1.85 - w.missiles * 0.16);
      }
    }

    if (w.frost > 0) {
      run.cooldowns.frost -= dt * rate;
      if (run.cooldowns.frost <= 0) {
        const auraR = 95 + w.frost * 22;
        const dmg = 8 + w.frost * 4;
        for (const e of run.enemies) {
          if (e.hp <= 0) continue;
          const dx = e.x - p.x;
          const dy = e.y - p.y;
          if (dx * dx + dy * dy <= (auraR + e.radius) * (auraR + e.radius)) {
            e.slowTimer = 1.1;
            damageEnemy(e, dmg);
          }
        }
        run.cooldowns.frost = 0.55;
      }
    }
  }

  function update(dt) {
    if (state !== "playing" || !run) return;
    const p = run.player;
    run.time += dt;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.hurtFlash > 0) p.hurtFlash = Math.max(0, p.hurtFlash - dt);
    if (run.shake > 0) run.shake = Math.max(0, run.shake - dt * 28);

    let ix = 0, iy = 0;
    if (keys.has("KeyW") || keys.has("ArrowUp")) iy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) iy += 1;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) ix -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) ix += 1;
    if (Math.hypot(joyVec.x, joyVec.y) > 0.08) { ix += joyVec.x; iy += joyVec.y; }

    if (navigator.getGamepads) {
      const pads = navigator.getGamepads();
      for (const gp of pads) {
        if (!gp) continue;
        if (Math.abs(gp.axes[0]) > 0.2) ix += gp.axes[0];
        if (Math.abs(gp.axes[1]) > 0.2) iy += gp.axes[1];
        if (gp.buttons[12] && gp.buttons[12].pressed) iy -= 1;
        if (gp.buttons[13] && gp.buttons[13].pressed) iy += 1;
        if (gp.buttons[14] && gp.buttons[14].pressed) ix -= 1;
        if (gp.buttons[15] && gp.buttons[15].pressed) ix += 1;
      }
    }

    const mag = Math.hypot(ix, iy);
    if (mag > 0.01) {
      const nx = ix / Math.max(1, mag);
      const ny = iy / Math.max(1, mag);
      p.vx = nx * p.speed;
      p.vy = ny * p.speed;
      p.angle = Math.atan2(ny, nx);
    } else {
      p.vx *= 0.8;
      p.vy *= 0.8;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;

    p.trail.push({ x: p.x, y: p.y, life: 0.24 });
    for (let i = p.trail.length - 1; i >= 0; i--) {
      p.trail[i].life -= dt;
      if (p.trail[i].life <= 0) p.trail.splice(i, 1);
    }

    run.spawnTimer -= dt;
    if (run.spawnTimer <= 0 && run.enemies.length < 95) {
      const wave = 1 + Math.floor(run.time / 25);
      const batch = Math.min(5, 1 + Math.floor(wave / 2));
      for (let i = 0; i < batch; i++) {
        const r = Math.random();
        let type = "swarmer";
        if (run.time > 45 && r < 0.14) type = "brute";
        else if (run.time > 25 && r < 0.34) type = "sniper";
        else if (run.time > 12 && r < 0.56) type = "dasher";
        spawnEnemy(type);
      }
      run.spawnTimer = Math.max(0.32, 1.0 - run.time * 0.0045);
    }

    if (run.time >= run.nextBossTime) {
      run.nextBossTime += 60;
      spawnEnemy("boss");
    }

    updateWeapons(dt);

    for (let i = run.projectiles.length - 1; i >= 0; i--) {
      const pr = run.projectiles[i];
      pr.life -= dt;
      if (pr.kind === "missile") {
        const target = findNearestEnemy(pr.x, pr.y, 640);
        if (target) {
          const desired = Math.atan2(target.y - pr.y, target.x - pr.x);
          const cur = Math.atan2(pr.vy, pr.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextA = cur + Math.max(-6.5 * dt, Math.min(6.5 * dt, diff));
          pr.vx = Math.cos(nextA) * 420;
          pr.vy = Math.sin(nextA) * 420;
        }
      }
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      let remove = pr.life <= 0;
      for (const e of run.enemies) {
        if (e.hp <= 0 || pr.hitSet.has(e)) continue;
        const dx = e.x - pr.x;
        const dy = e.y - pr.y;
        if (dx * dx + dy * dy <= (e.radius + pr.radius) * (e.radius + pr.radius)) {
          pr.hitSet.add(e);
          const len = Math.hypot(pr.vx, pr.vy) || 1;
          damageEnemy(e, pr.damage, (pr.vx / len) * 6, (pr.vy / len) * 6);
          pr.pierce -= 1;
          if (pr.pierce <= 0) { remove = true; break; }
        }
      }
      if (remove) run.projectiles.splice(i, 1);
    }

    for (let i = run.enemyBullets.length - 1; i >= 0; i--) {
      const b = run.enemyBullets[i];
      b.life -= dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const dx = p.x - b.x;
      const dy = p.y - b.y;
      if (dx * dx + dy * dy <= (p.radius + b.radius) * (p.radius + b.radius)) {
        damagePlayer(b.damage);
        run.enemyBullets.splice(i, 1);
        continue;
      }
      if (b.life <= 0) run.enemyBullets.splice(i, 1);
    }

    for (let i = run.enemies.length - 1; i >= 0; i--) {
      const e = run.enemies[i];
      if (e.hp <= 0) { run.enemies.splice(i, 1); continue; }
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.orbCooldown > 0) e.orbCooldown -= dt;
      if (e.slowTimer > 0) e.slowTimer -= dt;
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;
      const slowMult = e.slowTimer > 0 ? 0.52 : 1;

      if (e.type === "sniper") {
        const moveSign = dist > 260 ? 1 : dist < 170 ? -0.7 : 0;
        e.x += nx * e.speed * moveSign * slowMult * dt;
        e.y += ny * e.speed * moveSign * slowMult * dt;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0 && dist < 520) {
          run.enemyBullets.push({ x: e.x, y: e.y, vx: nx * 240, vy: ny * 240, radius: 5, damage: 10, life: 2.8, color: "#e066ff" });
          e.shootTimer = 2.2;
        }
      } else if (e.type === "dasher") {
        e.dashTimer -= dt;
        if (e.dashTimer <= 0) { e.dashBurst = 0.35; e.dashTimer = 2.4; }
        const boost = e.dashBurst > 0 ? 2.4 : 1;
        if (e.dashBurst > 0) e.dashBurst -= dt;
        e.x += nx * e.speed * boost * slowMult * dt;
        e.y += ny * e.speed * boost * slowMult * dt;
      } else if (e.type === "boss") {
        e.x += nx * e.speed * slowMult * dt;
        e.y += ny * e.speed * slowMult * dt;
        e.shootTimer -= dt;
        if (e.shootTimer <= 0) {
          const base = Math.atan2(dy, dx);
          for (let k = 0; k < 10; k++) {
            const a = base + (Math.PI * 2 * k) / 10;
            run.enemyBullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 210, vy: Math.sin(a) * 210, radius: 6, damage: 14, life: 3.5, color: "#ff2fd0" });
          }
          e.shootTimer = 2.3;
        }
      } else {
        e.x += nx * e.speed * slowMult * dt;
        e.y += ny * e.speed * slowMult * dt;
      }

      if (dist < p.radius + e.radius - 2) damagePlayer(e.damage);
    }

    for (let i = run.gems.length - 1; i >= 0; i--) {
      const g = run.gems[i];
      const dx = p.x - g.x;
      const dy = p.y - g.y;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < p.pickupRadius) g.magnetized = true;
      if (g.magnetized) {
        const pullSpeed = 480 + (1 - Math.min(1, dist / p.pickupRadius)) * 260;
        g.x += (dx / dist) * pullSpeed * dt;
        g.y += (dy / dist) * pullSpeed * dt;
      }
      if (dist < p.radius + 14) {
        p.xp += g.value;
        run.score += g.value * 5;
        audio.play("xp", 0.25, 40);
        run.gems.splice(i, 1);
        if (p.xp >= p.xpNext) {
          p.xp -= p.xpNext;
          p.level += 1;
          p.xpNext = Math.round(p.xpNext * 1.32 + 8);
          openLevelUp();
          break;
        }
      }
    }

    for (let i = run.particles.length - 1; i >= 0; i--) {
      const pt = run.particles[i];
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      if (pt.life <= 0) run.particles.splice(i, 1);
    }
    for (let i = run.floatTexts.length - 1; i >= 0; i--) {
      const ft = run.floatTexts[i];
      ft.life -= dt;
      ft.y += ft.vy * dt;
      if (ft.life <= 0) run.floatTexts.splice(i, 1);
    }
    for (let i = run.lightningBolts.length - 1; i >= 0; i--) {
      run.lightningBolts[i].life -= dt;
      if (run.lightningBolts[i].life <= 0) run.lightningBolts.splice(i, 1);
    }
    for (let i = run.shockwaves.length - 1; i >= 0; i--) {
      const sw = run.shockwaves[i];
      sw.life -= dt;
      sw.r = sw.maxR * (1 - sw.life / sw.maxLife);
      if (sw.life <= 0) run.shockwaves.splice(i, 1);
    }

    updateHud();
  }

  function updateHud() {
    if (!run) return;
    const p = run.player;
    xpFill.style.width = Math.min(100, (p.xp / p.xpNext) * 100) + "%";
    xpLabel.textContent = "LVL " + p.level + " • " + Math.floor(p.xp) + " / " + p.xpNext + " XP";
    hpFill.style.width = Math.max(0, (p.hp / p.maxHp) * 100) + "%";
    hpText.textContent = Math.ceil(p.hp) + "/" + p.maxHp;
    timerDisplay.textContent = formatTime(run.time);
    waveBadge.textContent = "SECTOR " + (1 + Math.floor(run.time / 30));
    scoreDisplay.textContent = run.score.toLocaleString("en-US");
    killsDisplay.textContent = run.kills.toLocaleString("en-US");

    const boss = run.enemies.find((e) => e.type === "boss");
    if (boss) {
      bossBarWrap.classList.remove("hidden");
      const pct = Math.max(0, Math.round((boss.hp / boss.maxHp) * 100));
      bossNameEl.textContent = boss.name;
      bossHpText.textContent = pct + "%";
      bossFill.style.width = pct + "%";
    } else {
      bossBarWrap.classList.add("hidden");
    }
  }

  function render() {
    ctx.fillStyle = "#050814";
    ctx.fillRect(0, 0, vw, vh);

    const camX = run ? run.player.x : performance.now() * 0.02;
    const camY = run ? run.player.y : performance.now() * 0.015;
    const shakeX = run && run.shake > 0 ? (Math.random() - 0.5) * run.shake : 0;
    const shakeY = run && run.shake > 0 ? (Math.random() - 0.5) * run.shake : 0;

    const gridSize = 64;
    const ox = -((camX % gridSize) + gridSize) % gridSize + shakeX;
    const oy = -((camY % gridSize) + gridSize) % gridSize + shakeY;

    ctx.strokeStyle = "rgba(0, 245, 255, 0.085)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = ox; x < vw + gridSize; x += gridSize) { ctx.moveTo(x, 0); ctx.lineTo(x, vh); }
    for (let y = oy; y < vh + gridSize; y += gridSize) { ctx.moveTo(0, y); ctx.lineTo(vw, y); }
    ctx.stroke();

    const bigGrid = gridSize * 4;
    const bx0 = -((camX % bigGrid) + bigGrid) % bigGrid + shakeX;
    const by0 = -((camY % bigGrid) + bigGrid) % bigGrid + shakeY;
    ctx.strokeStyle = "rgba(255, 47, 208, 0.09)";
    ctx.beginPath();
    for (let x = bx0; x < vw + bigGrid; x += bigGrid) { ctx.moveTo(x, 0); ctx.lineTo(x, vh); }
    for (let y = by0; y < vh + bigGrid; y += bigGrid) { ctx.moveTo(0, y); ctx.lineTo(vw, y); }
    ctx.stroke();

    if (!run) return;

    ctx.save();
    ctx.translate(vw / 2 - camX + shakeX, vh / 2 - camY + shakeY);

    for (const s of run.stars) {
      const sx = ((s.x - camX * 0.25 + 1200) % 2400) - 1200 + camX;
      const sy = ((s.y - camY * 0.25 + 1200) % 2400) - 1200 + camY;
      ctx.fillStyle = "rgba(190, 230, 255, " + s.a + ")";
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const p = run.player;

    if (run.weapons.frost > 0) {
      const auraR = 95 + run.weapons.frost * 22;
      ctx.strokeStyle = "rgba(110, 230, 255, 0.35)";
      ctx.fillStyle = "rgba(0, 210, 255, 0.06)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const sw of run.shockwaves) {
      const alpha = sw.life / sw.maxLife;
      ctx.strokeStyle = "rgba(255, 47, 208, " + alpha + ")";
      ctx.lineWidth = 4 * alpha + 1;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const g of run.gems) {
      const col = g.tier === "mega" ? "#ff2fd0" : g.tier === "large" ? "#ffb800" : g.tier === "med" ? "#26ff9c" : "#00f5ff";
      const sz = g.tier === "mega" ? 8 : g.tier === "large" ? 7 : 5;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y - sz);
      ctx.lineTo(g.x + sz * 0.78, g.y);
      ctx.lineTo(g.x, g.y + sz);
      ctx.lineTo(g.x - sz * 0.78, g.y);
      ctx.closePath();
      ctx.fill();
    }

    for (const e of run.enemies) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.fillStyle = e.hitFlash > 0 ? "#ffffff" : e.slowTimer > 0 ? "#7de8ff" : e.color;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = e.type === "boss" ? 3 : 1.5;
      ctx.beginPath();
      if (e.type === "swarmer") {
        ctx.rotate(Math.atan2(p.y - e.y, p.x - e.x));
        ctx.moveTo(e.radius, 0);
        ctx.lineTo(-e.radius * 0.85, -e.radius * 0.75);
        ctx.lineTo(-e.radius * 0.85, e.radius * 0.75);
        ctx.closePath();
      } else if (e.type === "dasher") {
        ctx.moveTo(0, -e.radius);
        ctx.lineTo(e.radius, 0);
        ctx.lineTo(0, e.radius);
        ctx.lineTo(-e.radius, 0);
        ctx.closePath();
      } else if (e.type === "sniper" || e.type === "boss") {
        const sides = e.type === "boss" ? 8 : 6;
        for (let k = 0; k < sides; k++) {
          const ang = (Math.PI * 2 * k) / sides + (e.type === "boss" ? run.time * 0.8 : 0);
          const px = Math.cos(ang) * e.radius;
          const py = Math.sin(ang) * e.radius;
          if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();

      if (e.type !== "boss" && e.hp < e.maxHp) {
        const bw = e.radius * 2;
        ctx.fillStyle = "rgba(0,0,0,0.6)";
        ctx.fillRect(-bw / 2, -e.radius - 9, bw, 4);
        ctx.fillStyle = "#26ff9c";
        ctx.fillRect(-bw / 2, -e.radius - 9, bw * Math.max(0, e.hp / e.maxHp), 4);
      }
      ctx.restore();
    }

    if (run.weapons.orbitals > 0) {
      const bladeCount = 1 + run.weapons.orbitals;
      const orbitR = 66 + run.weapons.orbitals * 9;
      for (let i = 0; i < bladeCount; i++) {
        const a = run.orbitalAngle + (Math.PI * 2 * i) / bladeCount;
        ctx.save();
        ctx.translate(p.x + Math.cos(a) * orbitR, p.y + Math.sin(a) * orbitR);
        ctx.rotate(a + Math.PI / 2);
        ctx.fillStyle = "#ff2fd0";
        ctx.shadowColor = "#ff2fd0";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    for (const pr of run.projectiles) {
      ctx.save();
      ctx.fillStyle = pr.color;
      ctx.shadowColor = pr.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const b of run.enemyBullets) {
      ctx.fillStyle = b.color;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const bolt of run.lightningBolts) {
      ctx.strokeStyle = "rgba(255, 224, 90, " + (bolt.life / bolt.maxLife) + ")";
      ctx.lineWidth = 3;
      ctx.beginPath();
      bolt.pts.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else {
          const prev = bolt.pts[idx - 1];
          ctx.lineTo((prev.x + pt.x) / 2 + (Math.random() - 0.5) * 16, (prev.y + pt.y) / 2 + (Math.random() - 0.5) * 16);
          ctx.lineTo(pt.x, pt.y);
        }
      });
      ctx.stroke();
    }

    for (const t of p.trail) {
      ctx.fillStyle = run.ship.color;
      ctx.globalAlpha = (t.life / 0.24) * 0.35;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 7 * (t.life / 0.24), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillStyle = p.invuln > 0 && Math.floor(run.time * 20) % 2 === 0 ? "#ffffff" : run.ship.color;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 2;
    ctx.shadowColor = run.ship.color;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.lineTo(-14, -13);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-14, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    for (const pt of run.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = "center";
    for (const ft of run.floatTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.font = ft.big ? "900 16px system-ui, sans-serif" : "700 12px system-ui, sans-serif";
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    if (p.hurtFlash > 0) {
      ctx.fillStyle = "rgba(255, 40, 80, " + (p.hurtFlash * 0.45) + ")";
      ctx.fillRect(0, 0, vw, vh);
    }
  }

  let lastTs = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  document.querySelectorAll(".ship-card").forEach((card) => {
    card.addEventListener("click", () => {
      audio.unlock();
      audio.play("click", 0.3);
      selectedShipId = card.dataset.ship;
      document.querySelectorAll(".ship-card").forEach((c) => c.classList.toggle("selected", c === card));
    });
  });

  btnStart.addEventListener("click", startRun);
  btnPlayAgain.addEventListener("click", startRun);
  btnRestartPause.addEventListener("click", startRun);
  btnResume.addEventListener("click", togglePause);
  btnPause.addEventListener("click", togglePause);
  btnMenuPause.addEventListener("click", returnToMenu);
  btnMenuOver.addEventListener("click", returnToMenu);

  function toggleMute() {
    audio.unlock();
    saved.muted = !saved.muted;
    audio.setMuted(saved.muted);
    persistSaved();
    syncSettingsUI();
  }
  function toggleShake() {
    saved.shake = !saved.shake;
    persistSaved();
    syncSettingsUI();
  }

  btnMute.addEventListener("click", toggleMute);
  btnMuteTitle.addEventListener("click", toggleMute);
  btnShake.addEventListener("click", toggleShake);
  chkShake.addEventListener("change", () => { saved.shake = chkShake.checked; persistSaved(); syncSettingsUI(); });
  chkAudio.addEventListener("change", () => { saved.muted = !chkAudio.checked; audio.setMuted(saved.muted); persistSaved(); syncSettingsUI(); });

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    keys.add(e.code);
    if (e.code === "Escape" || e.code === "KeyP") {
      if (state === "playing" || state === "paused") togglePause();
    } else if (e.code === "KeyM") {
      toggleMute();
    } else if (state === "levelup") {
      if (e.code === "Digit1") applyUpgrade(0);
      if (e.code === "Digit2") applyUpgrade(1);
      if (e.code === "Digit3") applyUpgrade(2);
    } else if (state === "title" && e.code === "Enter") {
      startRun();
    }
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => {
    keys.clear();
    touchId = null;
    joyVec = { x: 0, y: 0 };
    joystickBase.classList.add("hidden");
  });

  canvas.addEventListener("touchstart", (e) => {
    if (state !== "playing" || touchId !== null) return;
    const t = e.changedTouches[0];
    touchId = t.identifier;
    joyOrigin = { x: t.clientX, y: t.clientY };
    joyVec = { x: 0, y: 0 };
    joystickBase.style.left = t.clientX + "px";
    joystickBase.style.top = t.clientY + "px";
    joystickKnob.style.transform = "translate(0px, 0px)";
    joystickBase.classList.remove("hidden");
  }, { passive: true });

  canvas.addEventListener("touchmove", (e) => {
    if (touchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === touchId) {
        const dx = t.clientX - joyOrigin.x;
        const dy = t.clientY - joyOrigin.y;
        const maxR = 44;
        const d = Math.hypot(dx, dy);
        const clamped = Math.min(d, maxR);
        const nx = d > 0 ? dx / d : 0;
        const ny = d > 0 ? dy / d : 0;
        joyVec = { x: (nx * clamped) / maxR, y: (ny * clamped) / maxR };
        joystickKnob.style.transform = "translate(" + (nx * clamped) + "px, " + (ny * clamped) + "px)";
      }
    }
  }, { passive: true });

  function endTouch(e) {
    if (touchId === null) return;
    for (const t of e.changedTouches) {
      if (t.identifier === touchId) {
        touchId = null;
        joyVec = { x: 0, y: 0 };
        joystickBase.classList.add("hidden");
      }
    }
  }
  canvas.addEventListener("touchend", endTouch, { passive: true });
  canvas.addEventListener("touchcancel", endTouch, { passive: true });

  window.__NEON_SURVIVORS__ = {
    getState: () => ({
      state,
      time: run ? Number(run.time.toFixed(2)) : 0,
      score: run ? run.score : 0,
      kills: run ? run.kills : 0,
      level: run ? run.player.level : 0,
      xp: run ? run.player.xp : 0,
      enemies: run ? run.enemies.length : 0,
      gems: run ? run.gems.length : 0,
      playerX: run ? Math.round(run.player.x) : 0,
      playerY: run ? Math.round(run.player.y) : 0,
    }),
  };
})();
