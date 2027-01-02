(() => {
  const GRID_W = 16;
  const GRID_H = 10;
  const TILE = 60;

  // Deterministic PRNG (Mulberry32)
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seedStr) {
    let a = hashSeed(seedStr) || 1;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function todayDateStr() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  // 5 Handcrafted Neon Maps (waypoints in tile coords; multiple paths supported)
  const MAPS = [
    {
      id: "circuit-loop",
      name: "Circuit Loop",
      difficulty: "Standard",
      accent: "#00f5ff",
      paths: [
        [[0, 2], [4, 2], [4, 7], [9, 7], [9, 2], [13, 2], [13, 7], [15, 7]]
      ]
    },
    {
      id: "twin-conduit",
      name: "Twin Conduit",
      difficulty: "Tactical",
      accent: "#ff2a85",
      paths: [
        [[0, 1], [5, 1], [5, 4], [11, 4], [11, 2], [15, 2]],
        [[0, 8], [5, 8], [5, 5], [11, 5], [11, 7], [15, 7]]
      ]
    },
    {
      id: "spiral-core",
      name: "Spiral Core",
      difficulty: "Hard",
      accent: "#a855f7",
      paths: [
        [[0, 1], [14, 1], [14, 8], [2, 8], [2, 3], [11, 3], [11, 6], [6, 6], [6, 5], [8, 5]]
      ]
    },
    {
      id: "crossroads",
      name: "Crossroads",
      difficulty: "Hard",
      accent: "#ffb703",
      paths: [
        [[0, 2], [7, 2], [7, 7], [15, 7]],
        [[0, 7], [8, 7], [8, 2], [15, 2]]
      ]
    },
    {
      id: "citadel",
      name: "Citadel",
      difficulty: "Extreme",
      accent: "#39ff14",
      paths: [
        [[0, 4], [3, 4], [3, 1], [7, 1], [7, 8], [11, 8], [11, 1], [14, 1], [14, 5], [15, 5]]
      ]
    }
  ];

  // Expand orthogonal waypoint polylines into blocked tile sets
  function buildPathTiles(map) {
    const set = new Set();
    for (const poly of map.paths) {
      for (let i = 0; i < poly.length - 1; i++) {
        const [x0, y0] = poly[i];
        const [x1, y1] = poly[i + 1];
        const dx = Math.sign(x1 - x0);
        const dy = Math.sign(y1 - y0);
        let x = x0, y = y0;
        set.add(x + "," + y);
        while (x !== x1 || y !== y1) {
          x += dx;
          y += dy;
          set.add(x + "," + y);
        }
      }
    }
    return set;
  }

  // 6 Distinct Upgradeable Towers (3 tiers each)
  const TOWERS = {
    pulse: {
      id: "pulse",
      key: "1",
      name: "Pulse Turret",
      role: "Fast Single",
      color: "#00f5ff",
      desc: "Rapid-fire plasma repeater. High reliability against drones and sprinters.",
      sfx: "pulse",
      tiers: [
        { cost: 50, dmg: 16, range: 155, rate: 3.1, projSpeed: 540 },
        { cost: 65, dmg: 28, range: 175, rate: 3.9, projSpeed: 600 },
        { cost: 110, dmg: 48, range: 195, rate: 4.9, projSpeed: 660 }
      ]
    },
    rail: {
      id: "rail",
      key: "2",
      name: "Rail Sniper",
      role: "Pierce Beam",
      color: "#ff2a85",
      desc: "Extreme-range electromagnetic beam that pierces through multiple armored foes.",
      sfx: "rail",
      tiers: [
        { cost: 90, dmg: 62, range: 265, rate: 0.72, pierce: 2 },
        { cost: 105, dmg: 112, range: 300, rate: 0.88, pierce: 3 },
        { cost: 165, dmg: 195, range: 340, rate: 1.05, pierce: 5 }
      ]
    },
    cryo: {
      id: "cryo",
      key: "3",
      name: "Cryo Emitter",
      role: "AoE Slow",
      color: "#60a5fa",
      desc: "Emits freezing waves that slow all enemies in range and expose stealth units.",
      sfx: "cryo",
      tiers: [
        { cost: 75, dmg: 11, range: 135, rate: 1.15, slow: 0.36, slowDur: 2.2 },
        { cost: 85, dmg: 20, range: 155, rate: 1.35, slow: 0.48, slowDur: 2.6 },
        { cost: 130, dmg: 34, range: 178, rate: 1.6, slow: 0.58, slowDur: 3.0 }
      ]
    },
    tesla: {
      id: "tesla",
      key: "4",
      name: "Tesla Coil",
      role: "Chain Arc",
      color: "#a855f7",
      desc: "High-voltage lightning arcs that leap across clustered targets and shred shields.",
      sfx: "tesla",
      tiers: [
        { cost: 110, dmg: 30, range: 165, rate: 1.35, chains: 3, shieldMult: 1.6 },
        { cost: 125, dmg: 52, range: 185, rate: 1.65, chains: 4, shieldMult: 1.8 },
        { cost: 185, dmg: 88, range: 205, rate: 1.95, chains: 6, shieldMult: 2.1 }
      ]
    },
    mortar: {
      id: "mortar",
      key: "5",
      name: "Plasma Mortar",
      role: "Splash AoE",
      color: "#ffb703",
      desc: "Launches heavy plasma shells that detonate in wide shockwaves.",
      sfx: "mortar",
      tiers: [
        { cost: 125, dmg: 52, range: 215, rate: 0.68, splash: 78, projSpeed: 310 },
        { cost: 145, dmg: 94, range: 240, rate: 0.82, splash: 94, projSpeed: 340 },
        { cost: 210, dmg: 165, range: 270, rate: 0.98, splash: 114, projSpeed: 370 }
      ]
    },
    beacon: {
      id: "beacon",
      key: "6",
      name: "Overclock Beacon",
      role: "Aura Buff",
      color: "#39ff14",
      desc: "Boosts fire rate and range of all adjacent towers within its neon aura.",
      sfx: "upgrade",
      isSupport: true,
      tiers: [
        { cost: 100, dmg: 0, range: 135, rate: 0, buffRate: 0.22, buffRange: 0.10 },
        { cost: 120, dmg: 0, range: 155, rate: 0, buffRate: 0.36, buffRange: 0.16 },
        { cost: 175, dmg: 0, range: 180, rate: 0, buffRate: 0.52, buffRange: 0.22 }
      ]
    }
  };

  const TOWER_ORDER = ["pulse", "rail", "cryo", "tesla", "mortar", "beacon"];

  // 6 Enemy Archetypes
  const ENEMIES = {
    scout: {
      id: "scout", name: "Scout Drone", color: "#00f5ff", shape: "diamond",
      hp: 46, shield: 0, speed: 74, reward: 10, livesCost: 1, radius: 11
    },
    mech: {
      id: "mech", name: "Shielded Mech", color: "#ffb703", shape: "hex",
      hp: 135, shield: 75, speed: 46, reward: 22, livesCost: 2, radius: 15
    },
    sprinter: {
      id: "sprinter", name: "Swarm Sprinter", color: "#39ff14", shape: "chevron",
      hp: 28, shield: 0, speed: 114, reward: 7, livesCost: 1, radius: 9
    },
    stealth: {
      id: "stealth", name: "Stealth Phase", color: "#a855f7", shape: "triangle",
      hp: 84, shield: 20, speed: 78, reward: 18, livesCost: 1, radius: 12, stealth: true
    },
    splitter: {
      id: "splitter", name: "Splitter Core", color: "#ff7b00", shape: "octagon",
      hp: 145, shield: 0, speed: 56, reward: 20, livesCost: 2, radius: 15, splits: true
    },
    boss: {
      id: "boss", name: "Mega Boss", color: "#ff2a85", shape: "boss",
      hp: 1150, shield: 450, speed: 34, reward: 140, livesCost: 5, radius: 22, isBoss: true
    }
  };

  // 30 Handcrafted Waves (+ procedural scaling for Endless > 30)
  const HANDCRAFTED_WAVES = [
    [{ type: "scout", count: 7, interval: 0.9 }],
    [{ type: "scout", count: 10, interval: 0.78 }],
    [{ type: "scout", count: 6, interval: 0.7 }, { type: "sprinter", count: 7, interval: 0.45 }],
    [{ type: "mech", count: 4, interval: 1.45 }, { type: "scout", count: 6, interval: 0.7 }],
    [{ type: "sprinter", count: 14, interval: 0.36 }, { type: "mech", count: 3, interval: 1.2 }],
    [{ type: "stealth", count: 6, interval: 0.9 }, { type: "scout", count: 8, interval: 0.65 }],
    [{ type: "splitter", count: 5, interval: 1.3 }, { type: "sprinter", count: 10, interval: 0.38 }],
    [{ type: "mech", count: 7, interval: 1.15 }, { type: "stealth", count: 6, interval: 0.8 }],
    [{ type: "splitter", count: 7, interval: 1.05 }, { type: "sprinter", count: 14, interval: 0.34 }],
    [{ type: "boss", count: 1, interval: 2.0 }, { type: "scout", count: 10, interval: 0.65 }, { type: "mech", count: 3, interval: 1.2 }],
    [{ type: "sprinter", count: 20, interval: 0.3 }, { type: "stealth", count: 8, interval: 0.75 }],
    [{ type: "mech", count: 10, interval: 0.95 }, { type: "splitter", count: 6, interval: 1.0 }],
    [{ type: "stealth", count: 12, interval: 0.62 }, { type: "sprinter", count: 14, interval: 0.32 }],
    [{ type: "splitter", count: 10, interval: 0.88 }, { type: "mech", count: 6, interval: 1.0 }],
    [{ type: "scout", count: 16, interval: 0.42 }, { type: "mech", count: 8, interval: 0.85 }, { type: "stealth", count: 8, interval: 0.65 }],
    [{ type: "sprinter", count: 26, interval: 0.26 }, { type: "splitter", count: 8, interval: 0.85 }],
    [{ type: "mech", count: 14, interval: 0.78 }, { type: "stealth", count: 10, interval: 0.6 }],
    [{ type: "splitter", count: 14, interval: 0.76 }, { type: "sprinter", count: 18, interval: 0.28 }],
    [{ type: "mech", count: 12, interval: 0.72 }, { type: "stealth", count: 14, interval: 0.55 }, { type: "splitter", count: 8, interval: 0.8 }],
    [{ type: "boss", count: 2, interval: 3.4 }, { type: "mech", count: 8, interval: 0.85 }, { type: "stealth", count: 10, interval: 0.6 }],
    [{ type: "sprinter", count: 32, interval: 0.22 }, { type: "stealth", count: 12, interval: 0.55 }],
    [{ type: "splitter", count: 16, interval: 0.68 }, { type: "mech", count: 12, interval: 0.75 }],
    [{ type: "stealth", count: 18, interval: 0.48 }, { type: "splitter", count: 12, interval: 0.7 }],
    [{ type: "mech", count: 18, interval: 0.62 }, { type: "sprinter", count: 24, interval: 0.24 }],
    [{ type: "boss", count: 1, interval: 2.0 }, { type: "splitter", count: 14, interval: 0.65 }, { type: "stealth", count: 14, interval: 0.5 }],
    [{ type: "sprinter", count: 36, interval: 0.2 }, { type: "mech", count: 16, interval: 0.62 }],
    [{ type: "stealth", count: 22, interval: 0.44 }, { type: "splitter", count: 16, interval: 0.62 }],
    [{ type: "mech", count: 22, interval: 0.56 }, { type: "splitter", count: 16, interval: 0.6 }],
    [{ type: "sprinter", count: 30, interval: 0.2 }, { type: "stealth", count: 18, interval: 0.45 }, { type: "mech", count: 16, interval: 0.55 }],
    [{ type: "boss", count: 3, interval: 3.0 }, { type: "mech", count: 12, interval: 0.65 }, { type: "splitter", count: 12, interval: 0.65 }, { type: "stealth", count: 12, interval: 0.5 }]
  ];

  const DAILY_MODIFIERS = [
    { id: "overdrive", label: "OVERDRIVE (+15% Tower Fire Rate, +15% Enemy HP)", towerRate: 1.15, enemyHp: 1.15, startGold: 180 },
    { id: "rich-vein", label: "RICH VEIN (+25% Bounty Credits, +20% Enemy Speed)", bountyMult: 1.25, enemySpeed: 1.18, startGold: 170 },
    { id: "iron-wave", label: "IRON WAVE (+30% Shields, +40 Starting Credits)", shieldMult: 1.3, startGold: 200 },
    { id: "emp-surge", label: "EMP SURGE (-35% EMP Cooldown, Faster Swarms)", empCdMult: 0.65, enemySpeed: 1.12, startGold: 165 }
  ];

  function getDailyConfig(dateStr) {
    const rng = makeRng("calypso-td-daily-" + dateStr);
    const mapIdx = Math.floor(rng() * MAPS.length);
    const modIdx = Math.floor(rng() * DAILY_MODIFIERS.length);
    return {
      date: dateStr,
      mapId: MAPS[mapIdx].id,
      mapName: MAPS[mapIdx].name,
      modifier: DAILY_MODIFIERS[modIdx]
    };
  }

  function getWaveDefinition(waveNum, rng) {
    if (waveNum <= HANDCRAFTED_WAVES.length) {
      return HANDCRAFTED_WAVES[waveNum - 1].map((g) => ({ ...g }));
    }
    const extra = waveNum - 30;
    const groups = [];
    if (waveNum % 10 === 0) {
      groups.push({ type: "boss", count: 2 + Math.floor(extra / 10), interval: 2.6 });
    }
    const pool = ["scout", "mech", "sprinter", "stealth", "splitter"];
    const r = rng || Math.random;
    for (let i = 0; i < 3; i++) {
      const t = pool[Math.floor(r() * pool.length)];
      const baseCount = t === "sprinter" ? 26 : t === "mech" ? 14 : 16;
      groups.push({
        type: t,
        count: Math.round(baseCount + extra * 1.4),
        interval: Math.max(0.18, (t === "sprinter" ? 0.24 : 0.56) - extra * 0.006)
      });
    }
    return groups;
  }

  window.TDData = {
    GRID_W, GRID_H, TILE, MAPS, TOWERS, TOWER_ORDER, ENEMIES,
    buildPathTiles, makeRng, todayDateStr, getDailyConfig, getWaveDefinition
  };
})();
