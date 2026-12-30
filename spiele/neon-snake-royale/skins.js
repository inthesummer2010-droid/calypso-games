// Calypso Arcade — Neon Snake Royale Skins & Seeded PRNG
(function () {
  const SKINS = [
    {
      id: "cyber-cyan",
      name: "Cyber Cyan",
      colors: ["#00f0ff", "#008cff", "#6bfcff"],
      glow: "#00f0ff",
      eye: "#ffffff",
      reqText: "Starter",
      isUnlocked: () => true
    },
    {
      id: "plasma-rose",
      name: "Plasma Rose",
      colors: ["#ff3ea5", "#c81eff", "#ff8fd0"],
      glow: "#ff3ea5",
      eye: "#ffffff",
      reqText: "Starter",
      isUnlocked: () => true
    },
    {
      id: "matrix-pulse",
      name: "Matrix Pulse",
      colors: ["#2dff88", "#00b85c", "#9effc6"],
      glow: "#2dff88",
      eye: "#ffffff",
      reqText: "Starter",
      isUnlocked: () => true
    },
    {
      id: "solar-gold",
      name: "Solar Gold",
      colors: ["#ffcf40", "#ff7b00", "#fff09c"],
      glow: "#ffcf40",
      eye: "#1a0d00",
      reqText: "250 Mass",
      isUnlocked: (s) => s.bestMass >= 250
    },
    {
      id: "cobalt-volt",
      name: "Cobalt Volt",
      colors: ["#4b7bff", "#1d3eff", "#9cb8ff"],
      glow: "#4b7bff",
      eye: "#ffffff",
      reqText: "3 Kills",
      isUnlocked: (s) => s.totalKills >= 3
    },
    {
      id: "crimson-nova",
      name: "Crimson Nova",
      colors: ["#ff3355", "#b80028", "#ff8fa3"],
      glow: "#ff3355",
      eye: "#fff200",
      reqText: "500 Mass",
      isUnlocked: (s) => s.bestMass >= 500
    },
    {
      id: "arctic-frost",
      name: "Arctic Frost",
      colors: ["#d8f8ff", "#66d9ff", "#ffffff"],
      glow: "#9beeff",
      eye: "#003c5c",
      reqText: "8 Kills",
      isUnlocked: (s) => s.totalKills >= 8
    },
    {
      id: "hyper-emerald",
      name: "Hyper Emerald",
      colors: ["#00ffa6", "#00c8ff", "#94ffda"],
      glow: "#00ffa6",
      eye: "#052018",
      reqText: "1 Win",
      isUnlocked: (s) => s.wins >= 1
    },
    {
      id: "void-prism",
      name: "Void Prism",
      colors: ["#a855ff", "#3b0087", "#e0b3ff"],
      glow: "#b86bff",
      eye: "#00f0ff",
      reqText: "900 Mass",
      isUnlocked: (s) => s.bestMass >= 900
    },
    {
      id: "synth-rainbow",
      name: "Synth Rainbow",
      colors: ["#ff3ea5", "#ffcf40", "#2dff88", "#00f0ff", "#a855ff"],
      glow: "#ffffff",
      eye: "#ffffff",
      reqText: "3 Wins",
      isUnlocked: (s) => s.wins >= 3
    }
  ];

  function createSeededRandom(seedStr) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return function () {
      h += 0x6d2b79f5;
      let t = Math.imul(h ^ (h >>> 15), 1 | h);
      t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getTodaySeed() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  window.NSRSkins = {
    SKINS,
    createSeededRandom,
    getTodaySeed
  };
})();
