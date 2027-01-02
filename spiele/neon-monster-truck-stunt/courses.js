// 20 Handcrafted Neon Stunt Courses, 6 Unlockable Monster Trucks, and Seeded Generator
(function () {
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hashString(str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function getTodaySeed() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  const TRUCKS = [
    {
      id: "titan6",
      name: "Titan-6",
      cost: 0,
      primary: "#00f5ff",
      accent: "#ff2aa8",
      wheelGlow: "#00f5ff",
      maxSpeed: 760,
      accel: 680,
      airTorque: 6.4,
      suspensionK: 155,
      damping: 16,
      nitroPower: 460,
      nitroCapacity: 100,
      wheelRadius: 31,
      stats: { speed: 72, suspension: 75, nitro: 70 },
    },
    {
      id: "plasma_crusher",
      name: "Plasma Crusher",
      cost: 450,
      primary: "#ff33aa",
      accent: "#ffee33",
      wheelGlow: "#ff55cc",
      maxSpeed: 810,
      accel: 730,
      airTorque: 6.8,
      suspensionK: 170,
      damping: 17,
      nitroPower: 510,
      nitroCapacity: 112,
      wheelRadius: 34,
      stats: { speed: 80, suspension: 82, nitro: 78 },
    },
    {
      id: "volt_buggy",
      name: "Volt Buggy",
      cost: 900,
      primary: "#38ff9c",
      accent: "#00d4ff",
      wheelGlow: "#38ff9c",
      maxSpeed: 860,
      accel: 790,
      airTorque: 7.7,
      suspensionK: 160,
      damping: 15.5,
      nitroPower: 540,
      nitroCapacity: 118,
      wheelRadius: 29,
      stats: { speed: 88, suspension: 78, nitro: 84 },
    },
    {
      id: "cyber_tank",
      name: "Cyber Tank",
      cost: 1400,
      primary: "#ff8800",
      accent: "#00f5ff",
      wheelGlow: "#ffaa22",
      maxSpeed: 820,
      accel: 760,
      airTorque: 6.7,
      suspensionK: 205,
      damping: 20,
      nitroPower: 560,
      nitroCapacity: 126,
      wheelRadius: 36,
      stats: { speed: 83, suspension: 96, nitro: 88 },
    },
    {
      id: "apex_crawler",
      name: "Apex Crawler",
      cost: 2100,
      primary: "#a855ff",
      accent: "#38ff9c",
      wheelGlow: "#c084fc",
      maxSpeed: 895,
      accel: 830,
      airTorque: 8.1,
      suspensionK: 192,
      damping: 18.5,
      nitroPower: 600,
      nitroCapacity: 134,
      wheelRadius: 34,
      stats: { speed: 93, suspension: 92, nitro: 92 },
    },
    {
      id: "hyper_v",
      name: "Hyper-V",
      cost: 3000,
      primary: "#ffee44",
      accent: "#ff2266",
      wheelGlow: "#ffee44",
      maxSpeed: 960,
      accel: 900,
      airTorque: 8.6,
      suspensionK: 200,
      damping: 19,
      nitroPower: 660,
      nitroCapacity: 148,
      wheelRadius: 35,
      stats: { speed: 100, suspension: 95, nitro: 100 },
    },
  ];

  const PALETTES = [
    { skyTop: "#09041c", skyBot: "#240b44", grid: "#00f5ff", hill: "#180d3a", line: "#00f5ff" },
    { skyTop: "#0b0419", skyBot: "#3a0a3b", grid: "#ff2aa8", hill: "#250a38", line: "#ff44cc" },
    { skyTop: "#04141d", skyBot: "#0b3545", grid: "#38ff9c", hill: "#092536", line: "#38ff9c" },
    { skyTop: "#140804", skyBot: "#40160a", grid: "#ff8822", hill: "#2c1109", line: "#ffaa33" },
    { skyTop: "#0c0524", skyBot: "#2d125c", grid: "#b566ff", hill: "#1c0e45", line: "#c47dff" },
  ];

  const COURSE_DEFS = [
    { name: "Neon Proving Grounds", len: 2400, amp: 52, ramps: 2, loops: 0, cars: 4, parTime: 22, parScore: 1400 },
    { name: "Cyber Crush Strip", len: 2700, amp: 60, ramps: 3, loops: 0, cars: 7, parTime: 24, parScore: 2000 },
    { name: "Synthwave Mega Jump", len: 3000, amp: 70, ramps: 4, loops: 0, cars: 6, parTime: 26, parScore: 2500 },
    { name: "First Plasma Loop", len: 3200, amp: 62, ramps: 3, loops: 1, cars: 6, parTime: 28, parScore: 2900 },
    { name: "Overdrive Ridge", len: 3400, amp: 82, ramps: 4, loops: 1, cars: 8, parTime: 30, parScore: 3400 },
    { name: "Scrapyard Slam", len: 3500, amp: 72, ramps: 4, loops: 1, cars: 11, parTime: 31, parScore: 3900 },
    { name: "Laser Canyon", len: 3700, amp: 90, ramps: 5, loops: 1, cars: 8, parTime: 33, parScore: 4300 },
    { name: "Twin Loop Alley", len: 3900, amp: 76, ramps: 4, loops: 2, cars: 9, parTime: 35, parScore: 4800 },
    { name: "Volt Valley", len: 4100, amp: 95, ramps: 5, loops: 1, cars: 10, parTime: 36, parScore: 5200 },
    { name: "Hyper Ramp Arena", len: 4300, amp: 92, ramps: 6, loops: 2, cars: 11, parTime: 38, parScore: 5800 },
    { name: "Midnight Monster Mile", len: 4500, amp: 102, ramps: 5, loops: 2, cars: 12, parTime: 40, parScore: 6300 },
    { name: "Reactor Wreckage", len: 4700, amp: 98, ramps: 6, loops: 2, cars: 14, parTime: 42, parScore: 6800 },
    { name: "Chrome Skyway", len: 4900, amp: 108, ramps: 6, loops: 2, cars: 12, parTime: 43, parScore: 7300 },
    { name: "Triple Loop Circuit", len: 5100, amp: 92, ramps: 5, loops: 3, cars: 13, parTime: 45, parScore: 7900 },
    { name: "Nitro Gorge", len: 5300, amp: 114, ramps: 7, loops: 2, cars: 14, parTime: 47, parScore: 8400 },
    { name: "Cyber Demolition", len: 5500, amp: 106, ramps: 6, loops: 2, cars: 17, parTime: 49, parScore: 9000 },
    { name: "Apex Spine", len: 5800, amp: 120, ramps: 7, loops: 3, cars: 15, parTime: 51, parScore: 9600 },
    { name: "Solar Flare Gauntlet", len: 6100, amp: 118, ramps: 8, loops: 3, cars: 16, parTime: 54, parScore: 10400 },
    { name: "Omega Stunt Spire", len: 6400, amp: 126, ramps: 8, loops: 3, cars: 18, parTime: 57, parScore: 11200 },
    { name: "Calypso Grand Finale", len: 6800, amp: 128, ramps: 9, loops: 4, cars: 20, parTime: 60, parScore: 12500 },
  ];

  function buildTrack(config) {
    const rng = mulberry32(config.seed);
    const step = 40;
    const totalLen = config.endless ? 26000 : config.len;
    const count = Math.ceil(totalLen / step) + 20;
    const heights = new Float32Array(count);

    const f1 = 0.0022 + rng() * 0.0011;
    const f2 = 0.0054 + rng() * 0.0024;
    const p1 = rng() * Math.PI * 2;
    const p2 = rng() * Math.PI * 2;
    const amp = config.amp || 85;

    for (let i = 0; i < count; i++) {
      const x = i * step;
      if (x < 420) {
        heights[i] = 430;
      } else if (!config.endless && x > totalLen - 320) {
        const t = Math.min(1, (x - (totalLen - 320)) / 240);
        const raw = 430 + Math.sin(x * f1 + p1) * amp * 0.65 + Math.sin(x * f2 + p2) * amp * 0.35;
        heights[i] = raw * (1 - t) + 420 * t;
      } else {
        const rampIn = Math.min(1, (x - 420) / 360);
        const climb = config.endless ? Math.min(1.6, 1 + x / 16000) : 1;
        const h =
          430 +
          (Math.sin(x * f1 + p1) * amp * 0.68 +
            Math.sin(x * f2 + p2) * amp * 0.34 +
            Math.cos(x * 0.0012 + p1) * amp * 0.25) *
            rampIn *
            climb;
        heights[i] = Math.max(190, Math.min(590, h));
      }
    }

    // Add mega ramps cleanly into terrain
    const ramps = [];
    const rampCount = config.endless ? 26 : config.ramps;
    for (let r = 0; r < rampCount; r++) {
      const rx = 700 + ((r + 0.5) / rampCount) * (totalLen - 1200) + (rng() - 0.5) * 180;
      const rWidth = 210 + rng() * 90;
      const rHeight = 85 + rng() * 55;
      const startIdx = Math.max(12, Math.floor(rx / step));
      const endIdx = Math.min(count - 12, Math.floor((rx + rWidth) / step));
      const baseH = heights[startIdx];
      for (let i = startIdx; i <= endIdx; i++) {
        const u = (i - startIdx) / Math.max(1, endIdx - startIdx);
        heights[i] = baseH - Math.pow(u, 1.55) * rHeight;
      }
      // Smooth landing dip after ramp
      for (let i = endIdx + 1; i <= Math.min(count - 4, endIdx + 8); i++) {
        const u = (i - endIdx) / 8;
        heights[i] = heights[i] * u + (baseH + 22) * (1 - u);
      }
      ramps.push({ x: rx, width: rWidth, height: rHeight });
    }

    // Place glowing loop-the-loops on flattened stretches
    const loops = [];
    const loopCount = config.endless ? 7 : config.loops;
    for (let l = 0; l < loopCount; l++) {
      const lx = 1150 + ((l + 0.55) / Math.max(1, loopCount)) * (totalLen - 1700);
      const radius = 148;
      const cIdx = Math.floor(lx / step);
      const flatY = Math.min(470, Math.max(360, heights[Math.max(10, Math.min(count - 10, cIdx))]));
      for (let i = Math.max(10, cIdx - 9); i <= Math.min(count - 10, cIdx + 9); i++) {
        const d = Math.abs(i - cIdx) / 9;
        const blend = d < 0.55 ? 0 : (d - 0.55) / 0.45;
        heights[i] = flatY * (1 - blend) + heights[i] * blend;
      }
      loops.push({
        cx: cIdx * step,
        cy: flatY - radius,
        groundY: flatY,
        radius,
        cleared: false,
      });
    }

    function sampleY(x) {
      if (x <= 0) return heights[0];
      const fi = x / step;
      const i = Math.floor(fi);
      if (i >= count - 1) return heights[count - 1];
      const t = fi - i;
      return heights[i] * (1 - t) + heights[i + 1] * t;
    }

    function sampleSlope(x) {
      const y1 = sampleY(x - 10);
      const y2 = sampleY(x + 10);
      return Math.atan2(y2 - y1, 20);
    }

    // Crushable cyber-cars
    const cars = [];
    const carCount = config.endless ? 45 : config.cars;
    const carColors = ["#ff2aa8", "#00f5ff", "#ff8800", "#38ff9c", "#b566ff"];
    for (let c = 0; c < carCount; c++) {
      const cx = 620 + ((c + 0.4) / Math.max(1, carCount)) * (totalLen - 1050) + (rng() - 0.5) * 110;
      const tooCloseToLoop = loops.some((lp) => Math.abs(lp.cx - cx) < lp.radius + 130);
      if (tooCloseToLoop) continue;
      cars.push({
        x: cx,
        y: sampleY(cx),
        w: 76,
        h: 34,
        crushed: false,
        crushAnim: 0,
        color: carColors[c % carColors.length],
      });
    }

    // Floating neon coins & nitro orbs
    const pickups = [];
    const numClusters = Math.floor(totalLen / 340);
    for (let k = 1; k < numClusters; k++) {
      const baseX = k * 340 + rng() * 110;
      if (baseX > totalLen - 200) break;
      const isNitro = k % 3 === 0;
      const countInCluster = isNitro ? 1 : 3;
      for (let j = 0; j < countInCluster; j++) {
        const px = baseX + j * 44;
        const arc = isNitro ? 72 : 52 + Math.sin((j / 2) * Math.PI) * 34;
        pickups.push({
          x: px,
          y: sampleY(px) - arc,
          type: isNitro ? "nitro" : "coin",
          collected: false,
        });
      }
    }

    // Boost pads
    const boostPads = [];
    for (const lp of loops) {
      boostPads.push({ x: lp.cx - lp.radius - 110, y: sampleY(lp.cx - lp.radius - 110), w: 92 });
    }
    for (let b = 0; b < Math.max(2, Math.floor(totalLen / 1100)); b++) {
      const bx = 540 + b * 1050 + rng() * 180;
      if (bx < totalLen - 300) {
        boostPads.push({ x: bx, y: sampleY(bx), w: 86 });
      }
    }

    return {
      ...config,
      totalLen,
      step,
      heights,
      ramps,
      loops,
      cars,
      pickups,
      boostPads,
      palette: PALETTES[config.paletteIndex % PALETTES.length],
      sampleY,
      sampleSlope,
    };
  }

  function getCourseTrack(index) {
    const def = COURSE_DEFS[index] || COURSE_DEFS[0];
    return buildTrack({
      mode: "course",
      courseIndex: index,
      label: "COURSE " + (index + 1) + ": " + def.name.toUpperCase(),
      name: def.name,
      len: def.len,
      amp: def.amp,
      ramps: def.ramps,
      loops: def.loops,
      cars: def.cars,
      parTime: def.parTime,
      parScore: def.parScore,
      endless: false,
      seed: 10007 + index * 971,
      paletteIndex: index,
    });
  }

  function getEndlessTrack() {
    return buildTrack({
      mode: "endless",
      courseIndex: -1,
      label: "ENDLESS HILL CLIMB",
      name: "Endless Hill Climb",
      len: 26000,
      amp: 98,
      ramps: 24,
      loops: 6,
      cars: 40,
      parTime: 999,
      parScore: 5000,
      endless: true,
      seed: (Date.now() & 0xfffffff) ^ 0x51a7c3,
      paletteIndex: 2,
    });
  }

  function getDailyTrack() {
    const dateStr = getTodaySeed();
    const seed = hashString("CALYPSO-NMTS-" + dateStr);
    return buildTrack({
      mode: "daily",
      courseIndex: -1,
      dailyDate: dateStr,
      label: "DAILY " + dateStr,
      name: "Daily Seed " + dateStr,
      len: 4400,
      amp: 96,
      ramps: 6,
      loops: 2,
      cars: 12,
      parTime: 39,
      parScore: 5500,
      endless: false,
      seed,
      paletteIndex: seed % PALETTES.length,
    });
  }

  window.NMTS_DATA = {
    TRUCKS,
    COURSE_DEFS,
    getTodaySeed,
    getCourseTrack,
    getEndlessTrack,
    getDailyTrack,
  };
})();
