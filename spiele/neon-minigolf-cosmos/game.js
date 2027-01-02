(() => {
  "use strict";

  const STORAGE_KEY = "calypso_minigolf_cosmos_v1";
  const W = 1120;
  const H = 620;
  const BALL_R = 11;
  const HOLE_R = 18;
  const MAX_SPEED = 940;
  const STOP_SPEED = 11;

  // 6 Unlockable Neon Balls
  const NEON_BALLS = [
    { id: "plasma", name: "Plasma Core", color: "#00f5ff", core: "#ffffff", trail: "#00f5ff", starsReq: 0, desc: "Starter" },
    { id: "solar", name: "Solar Flare", color: "#ffb700", core: "#fff7c2", trail: "#ff6a00", starsReq: 3, desc: "3 Stars" },
    { id: "nebula", name: "Nebula Pulse", color: "#ff2fd0", core: "#ffd6f6", trail: "#b62fff", starsReq: 6, desc: "6 Stars" },
    { id: "emerald", name: "Emerald Ion", color: "#38ff8c", core: "#dcffea", trail: "#00d9ff", starsReq: 10, desc: "10 Stars" },
    { id: "prism", name: "Void Prism", color: "#a855f7", core: "#ffffff", trail: "rainbow", starsReq: 15, desc: "15 Stars" },
    { id: "supernova", name: "Supernova Crown", color: "#fff07c", core: "#ffffff", trail: "goldstar", starsReq: 22, desc: "22 Stars" }
  ];

  // 18 Handcrafted Sci-Fi Holes
  // Coordinates inside playable bounds [60..1060, 50..570]
  const HOLES = [
    {
      id: 1, sector: "Nebula Greens", name: "NEBULA TEE-OFF", par: 2,
      tee: { x: 180, y: 310 }, cup: { x: 930, y: 310 },
      bounds: { x: 100, y: 170, w: 920, h: 280 },
      walls: [],
      bumpers: [{ x: 560, y: 245, r: 24 }, { x: 560, y: 375, r: 24 }],
      boosts: [{ x: 420, y: 285, w: 90, h: 50, dx: 1, dy: 0, power: 520 }],
      portals: [], gravity: [], lasers: [], ice: [], sand: []
    },
    {
      id: 2, sector: "Nebula Greens", name: "ASTEROID BANK", par: 2,
      tee: { x: 170, y: 450 }, cup: { x: 930, y: 170 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [
        { x: 440, y: 220, w: 36, h: 310 },
        { x: 670, y: 90, w: 36, h: 280 }
      ],
      bumpers: [{ x: 310, y: 170, r: 26 }, { x: 810, y: 440, r: 26 }],
      boosts: [],
      portals: [], gravity: [], lasers: [],
      ice: [{ x: 490, y: 110, w: 165, h: 120 }],
      sand: []
    },
    {
      id: 3, sector: "Nebula Greens", name: "CRYON ICE DRIFT", par: 3,
      tee: { x: 160, y: 310 }, cup: { x: 950, y: 310 },
      bounds: { x: 90, y: 120, w: 940, h: 380 },
      walls: [
        { x: 380, y: 120, w: 30, h: 160 },
        { x: 680, y: 340, w: 30, h: 160 }
      ],
      bumpers: [{ x: 545, y: 310, r: 28 }],
      boosts: [],
      portals: [], gravity: [], lasers: [],
      ice: [{ x: 260, y: 200, w: 580, h: 220 }],
      sand: [{ x: 760, y: 140, w: 110, h: 100 }, { x: 760, y: 380, w: 110, h: 100 }]
    },
    {
      id: 4, sector: "Nebula Greens", name: "DUST CRATER SLALOM", par: 3,
      tee: { x: 160, y: 160 }, cup: { x: 940, y: 460 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [
        { x: 350, y: 90, w: 32, h: 270 },
        { x: 660, y: 260, w: 32, h: 270 }
      ],
      bumpers: [{ x: 520, y: 210, r: 24 }, { x: 520, y: 410, r: 24 }],
      boosts: [{ x: 460, y: 285, w: 120, h: 50, dx: 1, dy: 0, power: 480 }],
      portals: [], gravity: [], lasers: [],
      ice: [],
      sand: [{ x: 190, y: 350, w: 140, h: 140 }, { x: 730, y: 120, w: 150, h: 130 }]
    },
    {
      id: 5, sector: "Nebula Greens", name: "WORMHOLE GATEWAY", par: 2,
      tee: { x: 180, y: 310 }, cup: { x: 930, y: 310 },
      bounds: { x: 90, y: 110, w: 940, h: 400 },
      walls: [
        { x: 540, y: 110, w: 40, h: 400 }
      ],
      bumpers: [{ x: 350, y: 190, r: 22 }, { x: 760, y: 430, r: 22 }],
      boosts: [],
      portals: [
        { ax: 430, ay: 310, bx: 680, by: 200, r: 22, colorA: "#00f5ff", colorB: "#ff2fd0" }
      ],
      gravity: [], lasers: [], ice: [], sand: []
    },
    {
      id: 6, sector: "Nebula Greens", name: "ORBITAL WELL", par: 3,
      tee: { x: 160, y: 310 }, cup: { x: 940, y: 310 },
      bounds: { x: 90, y: 100, w: 940, h: 420 },
      walls: [{ x: 545, y: 250, w: 30, h: 120 }],
      bumpers: [],
      boosts: [{ x: 250, y: 285, w: 80, h: 50, dx: 1, dy: 0, power: 460 }],
      portals: [],
      gravity: [
        { x: 560, y: 165, r: 125, strength: 340 },
        { x: 560, y: 455, r: 125, strength: 340 }
      ],
      lasers: [], ice: [], sand: []
    },
    {
      id: 7, sector: "Quantum Circuit", name: "LASER CORRIDOR", par: 3,
      tee: { x: 160, y: 310 }, cup: { x: 950, y: 310 },
      bounds: { x: 90, y: 140, w: 940, h: 340 },
      walls: [],
      bumpers: [{ x: 560, y: 220, r: 22 }, { x: 560, y: 400, r: 22 }],
      boosts: [{ x: 640, y: 285, w: 90, h: 50, dx: 1, dy: 0, power: 500 }],
      portals: [], gravity: [],
      lasers: [
        { x1: 390, y1: 145, x2: 390, y2: 475, period: 3.2, duty: 0.45, phase: 0 },
        { x1: 770, y1: 145, x2: 770, y2: 475, period: 3.2, duty: 0.45, phase: 1.6 }
      ],
      ice: [], sand: []
    },
    {
      id: 8, sector: "Quantum Circuit", name: "PINBALL REACTOR", par: 3,
      tee: { x: 160, y: 450 }, cup: { x: 940, y: 160 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [{ x: 540, y: 220, w: 34, h: 180 }],
      bumpers: [
        { x: 340, y: 200, r: 30 }, { x: 340, y: 380, r: 30 },
        { x: 750, y: 220, r: 30 }, { x: 750, y: 400, r: 30 },
        { x: 557, y: 140, r: 24 }, { x: 557, y: 480, r: 24 }
      ],
      boosts: [], portals: [], gravity: [], lasers: [], ice: [], sand: []
    },
    {
      id: 9, sector: "Quantum Circuit", name: "HYPER BOOST HIGHWAY", par: 2,
      tee: { x: 160, y: 460 }, cup: { x: 940, y: 160 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [
        { x: 260, y: 280, w: 580, h: 32 }
      ],
      bumpers: [{ x: 940, y: 440, r: 26 }, { x: 170, y: 160, r: 26 }],
      boosts: [
        { x: 340, y: 430, w: 180, h: 55, dx: 1, dy: 0, power: 620 },
        { x: 880, y: 260, w: 60, h: 120, dx: 0, dy: -1, power: 600 },
        { x: 560, y: 135, w: 150, h: 50, dx: 1, dy: 0, power: 520 }
      ],
      portals: [], gravity: [], lasers: [],
      ice: [],
      sand: [{ x: 650, y: 340, w: 150, h: 160 }]
    },
    {
      id: 10, sector: "Quantum Circuit", name: "TWIN SINGULARITY", par: 3,
      tee: { x: 160, y: 310 }, cup: { x: 940, y: 310 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [
        { x: 420, y: 90, w: 28, h: 150 },
        { x: 670, y: 380, w: 28, h: 150 }
      ],
      bumpers: [{ x: 560, y: 310, r: 22 }],
      boosts: [],
      portals: [],
      gravity: [
        { x: 360, y: 370, r: 130, strength: 380 },
        { x: 750, y: 250, r: 130, strength: 380 }
      ],
      lasers: [{ x1: 560, y1: 95, x2: 560, y2: 260, period: 2.8, duty: 0.45, phase: 0.5 }],
      ice: [], sand: []
    },
    {
      id: 11, sector: "Quantum Circuit", name: "QUANTUM JUMP", par: 3,
      tee: { x: 160, y: 160 }, cup: { x: 940, y: 460 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [
        { x: 400, y: 90, w: 32, h: 440 },
        { x: 710, y: 90, w: 32, h: 440 }
      ],
      bumpers: [{ x: 565, y: 310, r: 28 }],
      boosts: [],
      portals: [
        { ax: 310, ay: 440, bx: 500, by: 160, r: 22, colorA: "#00f5ff", colorB: "#ff2fd0" },
        { ax: 630, ay: 460, bx: 820, by: 170, r: 22, colorA: "#38ff8c", colorB: "#ffd447" }
      ],
      gravity: [], lasers: [],
      ice: [{ x: 450, y: 120, w: 230, h: 380 }],
      sand: []
    },
    {
      id: 12, sector: "Quantum Circuit", name: "PHOTON LABYRINTH", par: 4,
      tee: { x: 160, y: 460 }, cup: { x: 940, y: 460 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [
        { x: 300, y: 230, w: 30, h: 300 },
        { x: 545, y: 90, w: 30, h: 300 },
        { x: 790, y: 230, w: 30, h: 300 }
      ],
      bumpers: [{ x: 425, y: 160, r: 22 }, { x: 675, y: 455, r: 22 }],
      boosts: [{ x: 460, y: 430, w: 150, h: 46, dx: 1, dy: 0, power: 500 }],
      portals: [], gravity: [],
      lasers: [
        { x1: 315, y1: 95, x2: 315, y2: 225, period: 3.0, duty: 0.45, phase: 0 },
        { x1: 805, y1: 95, x2: 805, y2: 225, period: 3.0, duty: 0.45, phase: 1.5 }
      ],
      ice: [],
      sand: [{ x: 610, y: 140, w: 140, h: 110 }]
    },
    {
      id: 13, sector: "Singularity Masters", name: "GLACIER VORTEX", par: 3,
      tee: { x: 160, y: 310 }, cup: { x: 950, y: 310 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [
        { x: 545, y: 90, w: 30, h: 145 },
        { x: 545, y: 385, w: 30, h: 145 }
      ],
      bumpers: [{ x: 350, y: 310, r: 26 }, { x: 770, y: 310, r: 26 }],
      boosts: [],
      portals: [],
      gravity: [{ x: 560, y: 310, r: 150, strength: 370 }],
      lasers: [],
      ice: [{ x: 240, y: 120, w: 640, h: 380 }],
      sand: []
    },
    {
      id: 14, sector: "Singularity Masters", name: "LASER GAUNTLET", par: 4,
      tee: { x: 150, y: 310 }, cup: { x: 960, y: 310 },
      bounds: { x: 90, y: 120, w: 940, h: 380 },
      walls: [
        { x: 420, y: 240, w: 28, h: 140 },
        { x: 690, y: 240, w: 28, h: 140 }
      ],
      bumpers: [],
      boosts: [
        { x: 260, y: 150, w: 110, h: 46, dx: 1, dy: 0, power: 540 },
        { x: 760, y: 420, w: 110, h: 46, dx: 1, dy: 0, power: 540 }
      ],
      portals: [], gravity: [],
      lasers: [
        { x1: 330, y1: 125, x2: 330, y2: 495, period: 2.6, duty: 0.42, phase: 0 },
        { x1: 560, y1: 125, x2: 560, y2: 495, period: 2.6, duty: 0.42, phase: 0.9 },
        { x1: 810, y1: 125, x2: 810, y2: 495, period: 2.6, duty: 0.42, phase: 1.8 }
      ],
      ice: [],
      sand: [{ x: 480, y: 140, w: 160, h: 90 }, { x: 480, y: 390, w: 160, h: 90 }]
    },
    {
      id: 15, sector: "Singularity Masters", name: "EVENT HORIZON", par: 3,
      tee: { x: 160, y: 460 }, cup: { x: 940, y: 160 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [{ x: 490, y: 90, w: 32, h: 260 }],
      bumpers: [{ x: 300, y: 200, r: 26 }, { x: 760, y: 420, r: 26 }],
      boosts: [{ x: 220, y: 430, w: 140, h: 48, dx: 1, dy: 0, power: 560 }],
      portals: [
        { ax: 630, ay: 450, bx: 700, by: 160, r: 22, colorA: "#00f5ff", colorB: "#ff2fd0" }
      ],
      gravity: [{ x: 600, y: 300, r: 140, strength: 400 }],
      lasers: [], ice: [], sand: []
    },
    {
      id: 16, sector: "Singularity Masters", name: "NEBULA CITADEL", par: 4,
      tee: { x: 155, y: 165 }, cup: { x: 955, y: 165 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [
        { x: 330, y: 90, w: 30, h: 290 },
        { x: 750, y: 90, w: 30, h: 290 },
        { x: 470, y: 260, w: 170, h: 30 }
      ],
      bumpers: [{ x: 555, y: 445, r: 26 }, { x: 555, y: 165, r: 26 }],
      boosts: [{ x: 465, y: 350, w: 180, h: 48, dx: 1, dy: 0, power: 550 }],
      portals: [],
      gravity: [{ x: 555, y: 165, r: 110, strength: 300 }],
      lasers: [{ x1: 345, y1: 385, x2: 345, y2: 525, period: 3.0, duty: 0.42, phase: 0.3 }],
      ice: [],
      sand: [{ x: 140, y: 370, w: 140, h: 120 }, { x: 830, y: 370, w: 140, h: 120 }]
    },
    {
      id: 17, sector: "Singularity Masters", name: "WARP PINBALL", par: 3,
      tee: { x: 160, y: 310 }, cup: { x: 940, y: 310 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [
        { x: 550, y: 90, w: 34, h: 440 }
      ],
      bumpers: [
        { x: 320, y: 200, r: 28 }, { x: 320, y: 420, r: 28 },
        { x: 760, y: 200, r: 28 }, { x: 760, y: 420, r: 28 }
      ],
      boosts: [{ x: 640, y: 285, w: 90, h: 50, dx: 1, dy: 0, power: 540 }],
      portals: [
        { ax: 460, ay: 170, bx: 650, by: 450, r: 22, colorA: "#00f5ff", colorB: "#ff2fd0" },
        { ax: 460, ay: 450, bx: 650, by: 170, r: 22, colorA: "#38ff8c", colorB: "#ffd447" }
      ],
      gravity: [],
      lasers: [{ x1: 850, y1: 100, x2: 850, y2: 520, period: 2.9, duty: 0.42, phase: 1.0 }],
      ice: [], sand: []
    },
    {
      id: 18, sector: "Singularity Masters", name: "COSMIC GRAND FINALE", par: 5,
      tee: { x: 150, y: 465 }, cup: { x: 955, y: 155 },
      bounds: { x: 90, y: 90, w: 940, h: 440 },
      walls: [
        { x: 300, y: 240, w: 30, h: 290 },
        { x: 555, y: 90, w: 30, h: 270 },
        { x: 800, y: 240, w: 30, h: 290 }
      ],
      bumpers: [
        { x: 430, y: 180, r: 24 }, { x: 690, y: 440, r: 24 }, { x: 920, y: 310, r: 24 }
      ],
      boosts: [
        { x: 370, y: 430, w: 150, h: 48, dx: 1, dy: 0, power: 580 }
      ],
      portals: [
        { ax: 200, ay: 160, bx: 660, by: 160, r: 22, colorA: "#00f5ff", colorB: "#ff2fd0" }
      ],
      gravity: [
        { x: 690, y: 290, r: 120, strength: 340 }
      ],
      lasers: [
        { x1: 570, y1: 365, x2: 570, y2: 525, period: 2.7, duty: 0.42, phase: 0.4 },
        { x1: 815, y1: 95, x2: 815, y2: 235, period: 2.7, duty: 0.42, phase: 1.7 }
      ],
      ice: [{ x: 350, y: 110, w: 180, h: 140 }],
      sand: [{ x: 850, y: 380, w: 140, h: 120 }]
    }
  ];

  // Audio Manager (100% bundled CC0 .ogg)
  class AudioEngine {
    constructor() {
      this.muted = false;
      this.bgm = new Audio("./assets/audio/bgm.ogg");
      this.bgm.loop = true;
      this.bgm.volume = 0.32;
      this.sfx = {};
      const names = ["putt", "bounce", "portal", "boost", "hole", "hio", "hazard", "ui", "unlock"];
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
      if (!this.muted) {
        this.bgm.play().catch(() => {});
      }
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
        const clone = base.cloneNode();
        clone.volume = vol;
        clone.play().catch(() => {});
      } catch (_) {}
    }
  }

  // Persistence
  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          stars: parsed.stars || 0,
          hioCount: parsed.hioCount || 0,
          bestTour: typeof parsed.bestTour === "number" ? parsed.bestTour : null,
          selectedBall: parsed.selectedBall || "plasma",
          unlockedBalls: Array.isArray(parsed.unlockedBalls) ? parsed.unlockedBalls : ["plasma"],
          holeBest: parsed.holeBest || {},
          muted: !!parsed.muted
        };
      }
    } catch (_) {}
    return {
      stars: 0, hioCount: 0, bestTour: null,
      selectedBall: "plasma", unlockedBalls: ["plasma"],
      holeBest: {}, muted: false
    };
  }

  let save = loadSave();
  function persistSave() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(save)); } catch (_) {}
  }

  const audio = new AudioEngine();
  audio.setMuted(save.muted);

  // Canvas & DOM
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const elHole = document.getElementById("hud-hole");
  const elPar = document.getElementById("hud-par");
  const elStrokes = document.getElementById("hud-strokes");
  const elScore = document.getElementById("hud-score");
  const elHoleName = document.getElementById("hud-hole-name");
  const elTurnBadge = document.getElementById("hud-turn-badge");
  const elStars = document.getElementById("hud-stars");
  const elMuteBtn = document.getElementById("btn-mute");
  const elPowerFill = document.getElementById("power-fill");
  const elPowerPct = document.getElementById("power-pct");
  const elToast = document.getElementById("toast");

  const overlays = {
    menu: document.getElementById("menu-overlay"),
    balls: document.getElementById("balls-overlay"),
    holes: document.getElementById("holes-overlay"),
    holeComplete: document.getElementById("hole-complete-overlay"),
    tourComplete: document.getElementById("tour-complete-overlay"),
    scorecard: document.getElementById("scorecard-overlay"),
    pause: document.getElementById("pause-overlay")
  };

  function showOverlay(name) {
    for (const k of Object.keys(overlays)) {
      overlays[k].classList.toggle("hidden", k !== name);
    }
  }
  function hideAllOverlays() {
    for (const k of Object.keys(overlays)) overlays[k].classList.add("hidden");
  }

  let toastTimer = 0;
  function showToast(msg) {
    elToast.textContent = msg;
    elToast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => elToast.classList.add("hidden"), 2600);
  }

  // Starfield background
  const bgStars = Array.from({ length: 110 }, (_, i) => ({
    x: (i * 197.3) % W,
    y: (i * 311.7) % H,
    r: 0.8 + (i % 3) * 0.7,
    phase: i * 0.7,
    color: i % 5 === 0 ? "#00f5ff" : i % 7 === 0 ? "#ff2fd0" : "#ffffff"
  }));

  // Game State
  let mode = "solo"; // "solo" | "2p"
  let screen = "menu"; // "menu" | "playing" | "paused" | "holeComplete" | "tourComplete"
  let holeIndex = 0;
  let elapsed = 0;
  let particles = [];
  let ripples = [];
  let screenShake = 0;

  // Player state (1 player in solo, 2 in 2p)
  let players = [];
  let activePlayer = 0;

  // Aiming state
  let aimAngle = 0;
  let aimPower = 0.55;
  let isDragging = false;
  let dragStart = { x: 0, y: 0 };
  let dragCurrent = { x: 0, y: 0 };
  let spaceCharging = false;
  let spaceChargeDir = 1;
  let spaceHoldTime = 0;
  const keys = {};

  function getBallSkin(playerIdx) {
    if (mode === "2p" && playerIdx === 1) {
      return { id: "p2", name: "P2 Magenta", color: "#ff2fd0", core: "#ffffff", trail: "#ff2fd0" };
    }
    return NEON_BALLS.find(b => b.id === save.selectedBall) || NEON_BALLS[0];
  }

  function makePlayer(idx) {
    return {
      idx,
      name: idx === 0 ? "Player 1" : "Player 2",
      x: 0, y: 0, vx: 0, vy: 0,
      lastSafeX: 0, lastSafeY: 0,
      strokes: 0,
      sunk: false,
      portalCooldown: 0,
      trail: [],
      scores: new Array(18).fill(null)
    };
  }

  function startTour(selectedMode, startHole = 0) {
    audio.unlock();
    audio.play("ui");
    mode = selectedMode;
    players = mode === "2p" ? [makePlayer(0), makePlayer(1)] : [makePlayer(0)];
    activePlayer = 0;
    loadHole(startHole);
    screen = "playing";
    hideAllOverlays();
  }

  function loadHole(idx) {
    holeIndex = idx;
    const h = HOLES[holeIndex];
    for (const p of players) {
      p.x = h.tee.x;
      p.y = h.tee.y;
      p.lastSafeX = h.tee.x;
      p.lastSafeY = h.tee.y;
      p.vx = 0;
      p.vy = 0;
      p.strokes = 0;
      p.sunk = false;
      p.portalCooldown = 0;
      p.trail = [];
    }
    activePlayer = 0;
    aimAngle = Math.atan2(h.cup.y - h.tee.y, h.cup.x - h.tee.x);
    aimPower = 0.55;
    particles = [];
    ripples = [];
    updateHud();
  }

  function getTotalScore(p) {
    let strokes = 0;
    let par = 0;
    for (let i = 0; i < 18; i++) {
      if (p.scores[i] !== null) {
        strokes += p.scores[i];
        par += HOLES[i].par;
      }
    }
    return { strokes, par, diff: strokes - par };
  }

  function formatDiff(diff) {
    if (diff === 0) return "E";
    return diff > 0 ? "+" + diff : String(diff);
  }

  function updateHud() {
    const h = HOLES[holeIndex];
    const p = players[activePlayer] || { strokes: 0, scores: [] };
    elHole.textContent = (holeIndex + 1) + " / 18";
    elPar.textContent = String(h.par);
    elStrokes.textContent = String(p.strokes);
    const tot = getTotalScore(p);
    elScore.textContent = formatDiff(tot.diff) + " (" + tot.strokes + ")";
    elHoleName.textContent = h.sector.toUpperCase() + " • " + h.name;
    elStars.textContent = String(save.stars);
    elMuteBtn.textContent = audio.muted ? "SFX OFF" : "SFX ON";

    if (mode === "2p") {
      elTurnBadge.classList.remove("hidden");
      elTurnBadge.textContent = activePlayer === 0 ? "P1 TURN" : "P2 TURN";
      elTurnBadge.classList.toggle("p2", activePlayer === 1);
    } else {
      elTurnBadge.classList.add("hidden");
    }

    const pct = Math.round(aimPower * 100);
    elPowerFill.style.width = pct + "%";
    elPowerPct.textContent = pct + "%";
  }

  function checkBallUnlocks() {
    let newlyUnlocked = [];
    for (const b of NEON_BALLS) {
      if (!save.unlockedBalls.includes(b.id) && save.stars >= b.starsReq) {
        save.unlockedBalls.push(b.id);
        newlyUnlocked.push(b.name);
      }
    }
    if (newlyUnlocked.length > 0) {
      audio.play("unlock", 0.75);
      showToast("UNLOCKED NEON BALL: " + newlyUnlocked.join(", ") + "!");
      persistSave();
    }
  }

  function updateMenuStats() {
    document.getElementById("menu-balls-count").textContent = save.unlockedBalls.length + "/" + NEON_BALLS.length;
    document.getElementById("menu-hio-count").textContent = String(save.hioCount);
    document.getElementById("menu-stars-count").textContent = String(save.stars);
    document.getElementById("menu-best-tour").textContent = save.bestTour !== null ? formatDiff(save.bestTour) : "--";
  }

  function renderBallGarage() {
    document.getElementById("garage-stars").textContent = String(save.stars);
    const grid = document.getElementById("balls-grid");
    grid.innerHTML = "";
    for (const b of NEON_BALLS) {
      const unlocked = save.unlockedBalls.includes(b.id);
      const selected = save.selectedBall === b.id;
      const card = document.createElement("button");
      card.className = "ball-card " + (unlocked ? "unlocked" : "locked") + (selected ? " selected" : "");
      card.innerHTML =
        '<div class="ball-swatch" style="background: radial-gradient(circle at 35% 35%, ' + b.core + ', ' + b.color + '); color:' + b.color + '"></div>' +
        '<div class="ball-name">' + b.name + "</div>" +
        '<div class="ball-req">' + (selected ? "EQUIPPED" : unlocked ? "CLICK TO EQUIP" : "LOCKED • " + b.desc) + "</div>";
      card.addEventListener("click", () => {
        if (!unlocked) {
          showToast("Earn " + b.starsReq + " Cosmic Stars to unlock " + b.name + "!");
          return;
        }
        save.selectedBall = b.id;
        persistSave();
        audio.play("ui");
        renderBallGarage();
      });
      grid.appendChild(card);
    }
  }

  function renderHoleSelect() {
    const grid = document.getElementById("holes-grid");
    grid.innerHTML = "";
    for (let i = 0; i < HOLES.length; i++) {
      const h = HOLES[i];
      const best = save.holeBest[h.id];
      const btn = document.createElement("button");
      btn.className = "hole-btn";
      btn.innerHTML =
        '<span class="hn">' + h.id + "</span>" +
        '<span class="hp">PAR ' + h.par + "</span>" +
        '<span class="hb">' + (best ? "BEST " + best : "--") + "</span>";
      btn.addEventListener("click", () => startTour("solo", i));
      grid.appendChild(btn);
    }
  }

  function renderScorecard(containerId) {
    const el = document.getElementById(containerId);
    el.innerHTML = "";
    for (let i = 0; i < 18; i++) {
      const h = HOLES[i];
      const s1 = players[0] && players[0].scores[i] !== null ? players[0].scores[i] : "-";
      const s2 = mode === "2p" && players[1] && players[1].scores[i] !== null ? players[1].scores[i] : null;
      const cell = document.createElement("div");
      cell.className = "sc-cell";
      cell.innerHTML =
        '<div class="sc-h">H' + h.id + "</div>" +
        '<div class="sc-p">P' + h.par + "</div>" +
        '<div class="sc-s">' + (mode === "2p" ? s1 + " / " + (s2 ?? "-") : s1) + "</div>";
      el.appendChild(cell);
    }
  }

  function spawnBurst(x, y, color, count = 18, speed = 220) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.35 + Math.random() * 0.8);
      particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.45 + Math.random() * 0.45,
        maxLife: 0.9,
        r: 2 + Math.random() * 3,
        color
      });
    }
  }

  function spawnRipple(x, y, color, maxR = 52) {
    ripples.push({ x, y, r: 8, maxR, color, life: 0.45, maxLife: 0.45 });
  }

  function isBallMoving(p) {
    return Math.hypot(p.vx, p.vy) > STOP_SPEED;
  }

  function shootBall(angle, power) {
    if (screen !== "playing") return;
    const p = players[activePlayer];
    if (!p || p.sunk || isBallMoving(p)) return;
    audio.unlock();
    const clamped = Math.max(0.12, Math.min(1, power));
    p.lastSafeX = p.x;
    p.lastSafeY = p.y;
    p.vx = Math.cos(angle) * MAX_SPEED * clamped;
    p.vy = Math.sin(angle) * MAX_SPEED * clamped;
    p.strokes++;
    audio.play("putt", 0.7);
    spawnBurst(p.x, p.y, getBallSkin(p.idx).color, 10, 140);
    updateHud();
  }

  function getLaserActive(laser, t) {
    const cyc = ((t + laser.phase) % laser.period) / laser.period;
    return cyc < laser.duty;
  }

  function distPointToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function resolveRectCollision(p, rect) {
    const cx = Math.max(rect.x, Math.min(p.x, rect.x + rect.w));
    const cy = Math.max(rect.y, Math.min(p.y, rect.y + rect.h));
    const dx = p.x - cx;
    const dy = p.y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < BALL_R && dist > 0.0001) {
      const nx = dx / dist;
      const ny = dy / dist;
      p.x = cx + nx * BALL_R;
      p.y = cy + ny * BALL_R;
      const dot = p.vx * nx + p.vy * ny;
      if (dot < 0) {
        p.vx -= 1.85 * dot * nx;
        p.vy -= 1.85 * dot * ny;
        audio.play("bounce", 0.45);
        spawnBurst(cx, cy, "#00f5ff", 6, 90);
      }
    }
  }

  function getParLabel(strokes, par) {
    if (strokes === 1) return { label: "HOLE-IN-ONE!", stars: 5, hio: true };
    const diff = strokes - par;
    if (diff <= -3) return { label: "ALBATROSS!", stars: 4, hio: false };
    if (diff === -2) return { label: "EAGLE!", stars: 4, hio: false };
    if (diff === -1) return { label: "BIRDIE!", stars: 3, hio: false };
    if (diff === 0) return { label: "PAR", stars: 2, hio: false };
    if (diff === 1) return { label: "BOGEY", stars: 1, hio: false };
    return { label: "+" + diff + " OVER PAR", stars: 1, hio: false };
  }

  function onBallSunk(p) {
    const h = HOLES[holeIndex];
    p.sunk = true;
    p.vx = 0;
    p.vy = 0;
    p.x = h.cup.x;
    p.y = h.cup.y;
    p.scores[holeIndex] = p.strokes;

    const res = getParLabel(p.strokes, h.par);
    if (res.hio) {
      audio.play("hio", 0.85);
      save.hioCount++;
      spawnBurst(h.cup.x, h.cup.y, "#ffd447", 40, 340);
      spawnBurst(h.cup.x, h.cup.y, "#ff2fd0", 30, 260);
      spawnBurst(h.cup.x, h.cup.y, "#00f5ff", 30, 220);
      screenShake = 0.35;
    } else {
      audio.play("hole", 0.8);
      spawnBurst(h.cup.x, h.cup.y, "#38ff8c", 26, 240);
    }
    spawnRipple(h.cup.x, h.cup.y, "#ffd447", 80);

    if (p.idx === 0) {
      save.stars += res.stars;
      if (!save.holeBest[h.id] || p.strokes < save.holeBest[h.id]) {
        save.holeBest[h.id] = p.strokes;
      }
      persistSave();
      checkBallUnlocks();
    }

    // Check if all players sunk
    const allSunk = players.every(pl => pl.sunk);
    if (allSunk) {
      setTimeout(() => showHoleComplete(res), 650);
    } else {
      // Switch to other player
      activePlayer = players.findIndex(pl => !pl.sunk);
      const nextP = players[activePlayer];
      aimAngle = Math.atan2(h.cup.y - nextP.y, h.cup.x - nextP.x);
      updateHud();
    }
  }

  function showHoleComplete(primaryRes) {
    if (screen !== "playing") return;
    screen = "holeComplete";
    const h = HOLES[holeIndex];
    const p1 = players[0];
    const badge = document.getElementById("hc-badge");
    const r1 = getParLabel(p1.strokes, h.par);
    badge.textContent = mode === "2p" ? "HOLE " + h.id + " CLEARED" : r1.label;
    badge.classList.toggle("hio", r1.hio);
    document.getElementById("hc-title").textContent = "HOLE " + h.id + ": " + h.name;
    document.getElementById("hc-details").textContent =
      "Strokes: " + p1.strokes + "  |  Par: " + h.par + "  |  +" + r1.stars + " Cosmic Stars";

    const twoP = document.getElementById("hc-2p-summary");
    if (mode === "2p") {
      const p2 = players[1];
      twoP.classList.remove("hidden");
      twoP.innerHTML = "<strong>P1:</strong> " + p1.strokes + " strokes (" + formatDiff(getTotalScore(p1).diff) + ") &nbsp;&bull;&nbsp; <strong>P2:</strong> " + p2.strokes + " strokes (" + formatDiff(getTotalScore(p2).diff) + ")";
    } else {
      twoP.classList.add("hidden");
    }

    document.getElementById("btn-next-hole").textContent = holeIndex >= 17 ? "FINISH TOUR" : "NEXT HOLE";
    showOverlay("holeComplete");
    updateHud();
  }

  function showTourComplete() {
    screen = "tourComplete";
    const t1 = getTotalScore(players[0]);
    if (mode === "solo") {
      if (save.bestTour === null || t1.diff < save.bestTour) {
        save.bestTour = t1.diff;
        persistSave();
      }
      document.getElementById("tc-headline").textContent = t1.diff <= 0 ? "COSMIC GRANDMASTER!" : "18-HOLE TOUR COMPLETE";
      document.getElementById("tc-details").textContent =
        "Final Score: " + t1.strokes + " (" + formatDiff(t1.diff) + " vs Par " + t1.par + ") | Total Stars: " + save.stars;
    } else {
      const t2 = getTotalScore(players[1]);
      const winner = t1.strokes < t2.strokes ? "PLAYER 1 WINS!" : t2.strokes < t1.strokes ? "PLAYER 2 WINS!" : "COSMIC TIE!";
      document.getElementById("tc-headline").textContent = winner;
      document.getElementById("tc-details").textContent =
        "P1: " + t1.strokes + " (" + formatDiff(t1.diff) + ") vs P2: " + t2.strokes + " (" + formatDiff(t2.diff) + ")";
    }
    renderScorecard("tc-scorecard");
    showOverlay("tourComplete");
    updateMenuStats();
  }

  function updatePhysics(dt) {
    const h = HOLES[holeIndex];
    const p = players[activePlayer];
    if (!p || p.sunk) return;

    // Keyboard aim adjustments when stopped
    if (!isBallMoving(p)) {
      const fine = keys["ShiftLeft"] || keys["ShiftRight"] ? 0.45 : 1.0;
      if (keys["KeyA"] || keys["ArrowLeft"]) aimAngle -= 2.1 * fine * dt;
      if (keys["KeyD"] || keys["ArrowRight"]) aimAngle += 2.1 * fine * dt;
      if (keys["KeyW"] || keys["ArrowUp"]) {
        aimPower = Math.min(1, aimPower + 0.7 * dt);
        updateHud();
      }
      if (keys["KeyS"] || keys["ArrowDown"]) {
        aimPower = Math.max(0.15, aimPower - 0.7 * dt);
        updateHud();
      }
      if (spaceCharging) {
        spaceHoldTime += dt;
        aimPower += spaceChargeDir * 0.85 * dt;
        if (aimPower >= 1) { aimPower = 1; spaceChargeDir = -1; }
        if (aimPower <= 0.15) { aimPower = 0.15; spaceChargeDir = 1; }
        updateHud();
      }
      return;
    }

    // Sub-stepping for rock-solid collision physics
    const steps = 4;
    const subDt = dt / steps;
    let hazardHit = false;

    for (let s = 0; s < steps; s++) {
      if (p.portalCooldown > 0) p.portalCooldown -= subDt;

      // Gravity wells
      for (const g of h.gravity) {
        const dx = g.x - p.x;
        const dy = g.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist < g.r && dist > 12) {
          const pull = g.strength * (1 - dist / g.r);
          p.vx += (dx / dist) * pull * subDt;
          p.vy += (dy / dist) * pull * subDt;
        }
      }

      // Boost pads
      for (const b of h.boosts) {
        if (p.x > b.x && p.x < b.x + b.w && p.y > b.y && p.y < b.y + b.h) {
          p.vx += b.dx * b.power * subDt * 3.5;
          p.vy += b.dy * b.power * subDt * 3.5;
          if (Math.random() < 0.18) {
            spawnBurst(p.x, p.y, "#38ff8c", 3, 90);
          }
          if (!p._onBoost) {
            audio.play("boost", 0.55);
            p._onBoost = true;
          }
        } else {
          p._onBoost = false;
        }
      }

      // Move
      p.x += p.vx * subDt;
      p.y += p.vy * subDt;

      // Outer bounds
      const bnd = h.bounds;
      if (p.x - BALL_R < bnd.x) { p.x = bnd.x + BALL_R; p.vx = Math.abs(p.vx) * 0.86; audio.play("bounce", 0.4); }
      if (p.x + BALL_R > bnd.x + bnd.w) { p.x = bnd.x + bnd.w - BALL_R; p.vx = -Math.abs(p.vx) * 0.86; audio.play("bounce", 0.4); }
      if (p.y - BALL_R < bnd.y) { p.y = bnd.y + BALL_R; p.vy = Math.abs(p.vy) * 0.86; audio.play("bounce", 0.4); }
      if (p.y + BALL_R > bnd.y + bnd.h) { p.y = bnd.y + bnd.h - BALL_R; p.vy = -Math.abs(p.vy) * 0.86; audio.play("bounce", 0.4); }

      // Inner walls
      for (const w of h.walls) resolveRectCollision(p, w);

      // Bumpers
      for (const bmp of h.bumpers) {
        const dx = p.x - bmp.x;
        const dy = p.y - bmp.y;
        const dist = Math.hypot(dx, dy);
        const minDist = BALL_R + bmp.r;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const ny = dy / dist;
          p.x = bmp.x + nx * minDist;
          p.y = bmp.y + ny * minDist;
          const spd = Math.max(Math.hypot(p.vx, p.vy) * 1.12, 280);
          p.vx = nx * Math.min(spd, MAX_SPEED * 1.1);
          p.vy = ny * Math.min(spd, MAX_SPEED * 1.1);
          audio.play("bounce", 0.65);
          spawnRipple(bmp.x, bmp.y, "#ff2fd0", bmp.r + 28);
          spawnBurst(bmp.x + nx * bmp.r, bmp.y + ny * bmp.r, "#ff2fd0", 10, 170);
        }
      }

      // Wormhole Portals
      if (p.portalCooldown <= 0) {
        for (const pr of h.portals) {
          if (Math.hypot(p.x - pr.ax, p.y - pr.ay) < pr.r) {
            p.x = pr.bx; p.y = pr.by; p.portalCooldown = 0.45;
            audio.play("portal", 0.7);
            spawnRipple(pr.ax, pr.ay, pr.colorA, 46);
            spawnRipple(pr.bx, pr.by, pr.colorB, 46);
            spawnBurst(pr.bx, pr.by, pr.colorB, 14, 160);
            break;
          }
          if (Math.hypot(p.x - pr.bx, p.y - pr.by) < pr.r) {
            p.x = pr.ax; p.y = pr.ay; p.portalCooldown = 0.45;
            audio.play("portal", 0.7);
            spawnRipple(pr.bx, pr.by, pr.colorB, 46);
            spawnRipple(pr.ax, pr.ay, pr.colorA, 46);
            spawnBurst(pr.ax, pr.ay, pr.colorA, 14, 160);
            break;
          }
        }
      }

      // Moving/Toggling Laser Gates
      for (const lz of h.lasers) {
        if (getLaserActive(lz, elapsed)) {
          if (distPointToSeg(p.x, p.y, lz.x1, lz.y1, lz.x2, lz.y2) < BALL_R + 4) {
            hazardHit = true;
            break;
          }
        }
      }
      if (hazardHit) break;

      // Surface friction (ice vs sand vs normal cosmic turf)
      let friction = 1.45;
      for (const ic of h.ice) {
        if (p.x > ic.x && p.x < ic.x + ic.w && p.y > ic.y && p.y < ic.y + ic.h) {
          friction = 0.35;
        }
      }
      for (const sn of h.sand) {
        if (p.x > sn.x && p.x < sn.x + sn.w && p.y > sn.y && p.y < sn.y + sn.h) {
          friction = 4.6;
        }
      }
      const damp = Math.exp(-friction * subDt);
      p.vx *= damp;
      p.vy *= damp;

      // Cup capture check
      const cupDist = Math.hypot(p.x - h.cup.x, p.y - h.cup.y);
      const spd = Math.hypot(p.vx, p.vy);
      if (cupDist < HOLE_R + 2 && spd < 440) {
        onBallSunk(p);
        return;
      } else if (cupDist < HOLE_R + 8 && spd < 620) {
        // Lip pull
        const pull = 280 * subDt;
        p.vx += ((h.cup.x - p.x) / Math.max(1, cupDist)) * pull;
        p.vy += ((h.cup.y - p.y) / Math.max(1, cupDist)) * pull;
      }
    }

    if (hazardHit) {
      audio.play("hazard", 0.7);
      spawnBurst(p.x, p.y, "#ff3b5c", 22, 240);
      screenShake = 0.25;
      p.x = p.lastSafeX;
      p.y = p.lastSafeY;
      p.vx = 0;
      p.vy = 0;
      p.strokes++;
      showToast("LASER HAZARD! +1 PENALTY STROKE");
      updateHud();
      return;
    }

    // Record trail
    p.trail.push({ x: p.x, y: p.y, life: 0.35 });
    if (p.trail.length > 26) p.trail.shift();

    // Stop threshold
    if (!isBallMoving(p)) {
      p.vx = 0;
      p.vy = 0;
      if (mode === "2p") {
        const other = 1 - activePlayer;
        if (!players[other].sunk) {
          activePlayer = other;
          const np = players[activePlayer];
          aimAngle = Math.atan2(h.cup.y - np.y, h.cup.x - np.x);
          updateHud();
        }
      } else {
        aimAngle = Math.atan2(h.cup.y - p.y, h.cup.x - p.x);
      }
    }
  }

  function render() {
    ctx.save();
    if (screenShake > 0) {
      const mag = screenShake * 14;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    // Deep space background
    const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.45, 40, W * 0.5, H * 0.5, W * 0.75);
    bgGrad.addColorStop(0, "#0b1333");
    bgGrad.addColorStop(1, "#030510");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Twinkling stars
    for (const st of bgStars) {
      const alpha = 0.35 + 0.55 * Math.sin(elapsed * 2 + st.phase);
      ctx.fillStyle = st.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    const h = HOLES[holeIndex];
    const bnd = h.bounds;

    // Course turf surface
    ctx.save();
    ctx.fillStyle = "#08142b";
    ctx.strokeStyle = "#00f5ff";
    ctx.lineWidth = 4;
    ctx.shadowColor = "rgba(0, 245, 255, 0.55)";
    ctx.shadowBlur = 18;
    ctx.fillRect(bnd.x, bnd.y, bnd.w, bnd.h);
    ctx.strokeRect(bnd.x, bnd.y, bnd.w, bnd.h);
    ctx.restore();

    // Subtle neon grid inside course
    ctx.save();
    ctx.beginPath();
    ctx.rect(bnd.x, bnd.y, bnd.w, bnd.h);
    ctx.clip();
    ctx.strokeStyle = "rgba(0, 245, 255, 0.08)";
    ctx.lineWidth = 1;
    for (let gx = bnd.x; gx <= bnd.x + bnd.w; gx += 40) {
      ctx.beginPath(); ctx.moveTo(gx, bnd.y); ctx.lineTo(gx, bnd.y + bnd.h); ctx.stroke();
    }
    for (let gy = bnd.y; gy <= bnd.y + bnd.h; gy += 40) {
      ctx.beginPath(); ctx.moveTo(bnd.x, gy); ctx.lineTo(bnd.x + bnd.w, gy); ctx.stroke();
    }

    // Ice patches
    for (const ic of h.ice) {
      ctx.fillStyle = "rgba(120, 235, 255, 0.22)";
      ctx.strokeStyle = "rgba(160, 245, 255, 0.65)";
      ctx.lineWidth = 2;
      ctx.fillRect(ic.x, ic.y, ic.w, ic.h);
      ctx.strokeRect(ic.x, ic.y, ic.w, ic.h);
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.font = "700 11px system-ui";
      ctx.fillText("ICE", ic.x + 8, ic.y + 16);
    }

    // Sand traps (cosmic dust)
    for (const sn of h.sand) {
      ctx.fillStyle = "rgba(255, 175, 45, 0.22)";
      ctx.strokeStyle = "rgba(255, 190, 60, 0.65)";
      ctx.lineWidth = 2;
      ctx.fillRect(sn.x, sn.y, sn.w, sn.h);
      ctx.strokeRect(sn.x, sn.y, sn.w, sn.h);
      ctx.fillStyle = "rgba(255,212,71,0.5)";
      ctx.font = "700 11px system-ui";
      ctx.fillText("DUST", sn.x + 8, sn.y + 16);
    }

    // Gravity wells
    for (const g of h.gravity) {
      const grad = ctx.createRadialGradient(g.x, g.y, 6, g.x, g.y, g.r);
      grad.addColorStop(0, "rgba(170, 60, 255, 0.55)");
      grad.addColorStop(0.5, "rgba(90, 40, 220, 0.18)");
      grad.addColorStop(1, "rgba(90, 40, 220, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.fill();
      // Rotating rings
      ctx.strokeStyle = "rgba(195, 110, 255, 0.55)";
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 3; k++) {
        const rr = ((elapsed * 38 + k * (g.r / 3)) % g.r);
        ctx.globalAlpha = 1 - rr / g.r;
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.r - rr, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // Boost pads
    for (const b of h.boosts) {
      ctx.fillStyle = "rgba(56, 255, 140, 0.18)";
      ctx.strokeStyle = "#38ff8c";
      ctx.lineWidth = 2;
      ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.strokeRect(b.x, b.y, b.w, b.h);
      // Chevrons
      ctx.save();
      ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
      ctx.rotate(Math.atan2(b.dy, b.dx));
      ctx.strokeStyle = "#38ff8c";
      ctx.lineWidth = 3;
      const shift = (elapsed * 45) % 24;
      for (let cx = -24; cx <= 24; cx += 24) {
        const x = cx + shift - 12;
        ctx.beginPath();
        ctx.moveTo(x - 7, -10);
        ctx.lineTo(x + 5, 0);
        ctx.lineTo(x - 7, 10);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Wormhole Portals
    for (const pr of h.portals) {
      const drawPortal = (x, y, col) => {
        ctx.save();
        ctx.shadowColor = col;
        ctx.shadowBlur = 16;
        ctx.strokeStyle = col;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(x, y, pr.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.globalAlpha = 0.25 + 0.15 * Math.sin(elapsed * 6);
        ctx.beginPath();
        ctx.arc(x, y, pr.r - 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawPortal(pr.ax, pr.ay, pr.colorA);
      drawPortal(pr.bx, pr.by, pr.colorB);
    }

    // Tee marker
    ctx.strokeStyle = "rgba(0, 245, 255, 0.4)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(h.tee.x, h.tee.y, 16, 0, Math.PI * 2);
    ctx.stroke();

    // Cup / Hole
    ctx.save();
    ctx.fillStyle = "#010308";
    ctx.strokeStyle = "#ffd447";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#ffd447";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(h.cup.x, h.cup.y, HOLE_R, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Glowing flag beacon
    ctx.strokeStyle = "rgba(255, 212, 71, 0.65)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(h.cup.x, h.cup.y, HOLE_R + 6 + Math.sin(elapsed * 4) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inner walls
    for (const w of h.walls) {
      ctx.save();
      ctx.fillStyle = "#12224d";
      ctx.strokeStyle = "#00f5ff";
      ctx.lineWidth = 2.5;
      ctx.shadowColor = "rgba(0, 245, 255, 0.4)";
      ctx.shadowBlur = 10;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeRect(w.x, w.y, w.w, w.h);
      ctx.restore();
    }

    // Bouncy Bumpers
    for (const bmp of h.bumpers) {
      ctx.save();
      ctx.fillStyle = "#2b0c3b";
      ctx.strokeStyle = "#ff2fd0";
      ctx.lineWidth = 4;
      ctx.shadowColor = "#ff2fd0";
      ctx.shadowBlur = 16;
      ctx.beginPath();
      ctx.arc(bmp.x, bmp.y, bmp.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ff85e6";
      ctx.beginPath();
      ctx.arc(bmp.x, bmp.y, bmp.r * 0.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Laser Gates
    for (const lz of h.lasers) {
      const active = getLaserActive(lz, elapsed);
      // Emitters
      ctx.fillStyle = "#ff3b5c";
      ctx.beginPath(); ctx.arc(lz.x1, lz.y1, 7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(lz.x2, lz.y2, 7, 0, Math.PI * 2); ctx.fill();
      if (active) {
        ctx.save();
        ctx.strokeStyle = "#ff2a55";
        ctx.lineWidth = 6;
        ctx.shadowColor = "#ff2a55";
        ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.moveTo(lz.x1, lz.y1); ctx.lineTo(lz.x2, lz.y2); ctx.stroke();
        ctx.strokeStyle = "#ffd6de";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lz.x1, lz.y1); ctx.lineTo(lz.x2, lz.y2); ctx.stroke();
        ctx.restore();
      } else {
        ctx.strokeStyle = "rgba(255, 59, 92, 0.22)";
        ctx.setLineDash([6, 8]);
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lz.x1, lz.y1); ctx.lineTo(lz.x2, lz.y2); ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    ctx.restore(); // end course clip

    // Ripples
    for (const rp of ripples) {
      ctx.save();
      ctx.strokeStyle = rp.color;
      ctx.globalAlpha = Math.max(0, rp.life / rp.maxLife);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Balls & Aim Guide
    for (const p of players) {
      if (p.sunk) continue;
      const skin = getBallSkin(p.idx);

      // Trail
      for (let i = 0; i < p.trail.length; i++) {
        const tr = p.trail[i];
        const frac = (i + 1) / p.trail.length;
        ctx.save();
        ctx.globalAlpha = frac * 0.45;
        if (skin.trail === "rainbow") {
          ctx.fillStyle = "hsl(" + ((elapsed * 220 + i * 16) % 360) + ", 100%, 62%)";
        } else if (skin.trail === "goldstar") {
          ctx.fillStyle = i % 2 === 0 ? "#ffd447" : "#ffffff";
        } else {
          ctx.fillStyle = skin.trail;
        }
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, BALL_R * frac * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Aim trajectory preview for active stopped player
      if (screen === "playing" && p.idx === activePlayer && !isBallMoving(p)) {
        const previewLen = 40 + aimPower * 160;
        ctx.save();
        ctx.strokeStyle = aimPower > 0.8 ? "#ff2fd0" : aimPower > 0.5 ? "#ffd447" : "#38ff8c";
        ctx.lineWidth = 3;
        ctx.setLineDash([7, 7]);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x + Math.cos(aimAngle) * previewLen, p.y + Math.sin(aimAngle) * previewLen);
        ctx.stroke();
        ctx.setLineDash([]);

        // Arrowhead
        const ex = p.x + Math.cos(aimAngle) * previewLen;
        const ey = p.y + Math.sin(aimAngle) * previewLen;
        ctx.fillStyle = ctx.strokeStyle;
        ctx.beginPath();
        ctx.arc(ex, ey, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Ball body
      ctx.save();
      ctx.shadowColor = skin.color;
      ctx.shadowBlur = 16;
      const g = ctx.createRadialGradient(p.x - 3, p.y - 3, 2, p.x, p.y, BALL_R);
      g.addColorStop(0, skin.core);
      g.addColorStop(1, skin.color);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, BALL_R, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Particles
    for (const pt of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  // Main loop
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.04, (now - lastTime) / 1000);
    lastTime = now;
    if (screen === "playing") {
      elapsed += dt;
      updatePhysics(dt);
    }
    if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);

    for (let i = particles.length - 1; i >= 0; i--) {
      const pt = particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) particles.splice(i, 1);
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.life -= dt;
      rp.r = rp.maxR * (1 - rp.life / rp.maxLife);
      if (rp.life <= 0) ripples.splice(i, 1);
    }

    render();
    requestAnimationFrame(loop);
  }

  // Pointer Drag-to-Aim
  function canvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * W,
      y: ((clientY - rect.top) / rect.height) * H
    };
  }

  function onPointerDown(e) {
    if (screen !== "playing") return;
    const p = players[activePlayer];
    if (!p || p.sunk || isBallMoving(p)) return;
    audio.unlock();
    isDragging = true;
    const pos = canvasCoords(e);
    dragStart = pos;
    dragCurrent = pos;
  }

  function onPointerMove(e) {
    if (!isDragging || screen !== "playing") return;
    dragCurrent = canvasCoords(e);
    const dx = dragStart.x - dragCurrent.x;
    const dy = dragStart.y - dragCurrent.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 10) {
      aimAngle = Math.atan2(dy, dx);
      aimPower = Math.min(1, Math.max(0.15, dist / 180));
      updateHud();
    }
  }

  function onPointerUp() {
    if (!isDragging) return;
    isDragging = false;
    const dx = dragStart.x - dragCurrent.x;
    const dy = dragStart.y - dragCurrent.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 14) {
      shootBall(aimAngle, aimPower);
    }
  }

  canvas.addEventListener("mousedown", onPointerDown);
  window.addEventListener("mousemove", onPointerMove);
  window.addEventListener("mouseup", onPointerUp);
  canvas.addEventListener("touchstart", (e) => { e.preventDefault(); onPointerDown(e); }, { passive: false });
  window.addEventListener("touchmove", (e) => { if (isDragging) { e.preventDefault(); onPointerMove(e); } }, { passive: false });
  window.addEventListener("touchend", onPointerUp);

  // Keyboard controls
  window.addEventListener("keydown", (e) => {
    keys[e.code] = true;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.code === "KeyM") {
      audio.setMuted(!audio.muted);
      save.muted = audio.muted;
      persistSave();
      updateHud();
    } else if (e.code === "KeyP" || e.code === "Escape") {
      if (screen === "playing") {
        screen = "paused";
        showOverlay("pause");
      } else if (screen === "paused") {
        screen = "playing";
        hideAllOverlays();
      }
    } else if (e.code === "KeyR" && screen === "playing") {
      loadHole(holeIndex);
    } else if ((e.code === "Space" || e.code === "Enter") && screen === "playing") {
      e.preventDefault();
      if (!spaceCharging) {
        spaceCharging = true;
        spaceHoldTime = 0;
        spaceChargeDir = 1;
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
    if ((e.code === "Space" || e.code === "Enter") && spaceCharging) {
      spaceCharging = false;
      shootBall(aimAngle, aimPower);
    }
  });
  window.addEventListener("blur", () => { for (const key of Object.keys(keys)) keys[key] = false; spaceCharging = false; });

  // Touch Bar Buttons
  let touchHoldInterval = null;
  function bindHold(btnId, fn) {
    const el = document.getElementById(btnId);
    const start = (e) => { e.preventDefault(); fn(); clearInterval(touchHoldInterval); touchHoldInterval = setInterval(fn, 45); };
    const stop = () => clearInterval(touchHoldInterval);
    el.addEventListener("mousedown", start);
    el.addEventListener("touchstart", start, { passive: false });
    window.addEventListener("mouseup", stop);
    window.addEventListener("touchend", stop);
  }
  bindHold("touch-aim-left", () => { aimAngle -= 0.08; });
  bindHold("touch-aim-right", () => { aimAngle += 0.08; });
  bindHold("touch-power-down", () => { aimPower = Math.max(0.15, aimPower - 0.05); updateHud(); });
  bindHold("touch-power-up", () => { aimPower = Math.min(1, aimPower + 0.05); updateHud(); });
  document.getElementById("touch-shoot").addEventListener("click", () => shootBall(aimAngle, aimPower));

  // UI Buttons
  document.getElementById("btn-solo").addEventListener("click", () => startTour("solo", 0));
  document.getElementById("btn-2p").addEventListener("click", () => startTour("2p", 0));
  document.getElementById("btn-open-balls").addEventListener("click", () => { audio.play("ui"); renderBallGarage(); showOverlay("balls"); });
  document.getElementById("btn-close-balls").addEventListener("click", () => {
    audio.play("ui");
    if (screen === "paused") showOverlay("pause");
    else showOverlay("menu");
  });
  document.getElementById("btn-open-holes").addEventListener("click", () => { audio.play("ui"); renderHoleSelect(); showOverlay("holes"); });
  document.getElementById("btn-close-holes").addEventListener("click", () => { audio.play("ui"); showOverlay("menu"); });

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
  document.getElementById("btn-scorecard").addEventListener("click", () => {
    if (screen === "playing" || screen === "paused") {
      renderScorecard("scorecard-table");
      showOverlay("scorecard");
    }
  });
  document.getElementById("btn-close-scorecard").addEventListener("click", () => {
    if (screen === "paused") showOverlay("pause");
    else hideAllOverlays();
  });

  document.getElementById("btn-resume").addEventListener("click", () => { screen = "playing"; hideAllOverlays(); });
  document.getElementById("btn-reset-hole").addEventListener("click", () => { loadHole(holeIndex); screen = "playing"; hideAllOverlays(); });
  document.getElementById("btn-pause-balls").addEventListener("click", () => { renderBallGarage(); showOverlay("balls"); });
  document.getElementById("btn-quit-menu").addEventListener("click", () => { screen = "menu"; updateMenuStats(); showOverlay("menu"); });

  document.getElementById("btn-replay-hole").addEventListener("click", () => { loadHole(holeIndex); screen = "playing"; hideAllOverlays(); });
  document.getElementById("btn-next-hole").addEventListener("click", () => {
    audio.play("ui");
    if (holeIndex >= 17) showTourComplete();
    else { loadHole(holeIndex + 1); screen = "playing"; hideAllOverlays(); }
  });
  document.getElementById("btn-tc-menu").addEventListener("click", () => { screen = "menu"; updateMenuStats(); showOverlay("menu"); });
  document.getElementById("btn-tc-again").addEventListener("click", () => startTour(mode, 0));

  // Initial state
  players = [makePlayer(0)];
  loadHole(0);
  updateMenuStats();
  showOverlay("menu");
  requestAnimationFrame(loop);
})();
