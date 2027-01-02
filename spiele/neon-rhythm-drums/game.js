// Neon Rhythm Drums - Calypso Arcade Original HTML5 Game
(function () {
  "use strict";

  const STORAGE_KEY = "calypso_neon_rhythm_drums_v1";

  const TRACKS = [
    { id: "01_rooftop_breakbeat", title: "Rooftop Breakbeat", bpm: 132, duration: 36.36, style: "Breakbeat Synth", src: "assets/audio/01_rooftop_breakbeat.ogg" },
    { id: "02_abyssal_sonar_ambient", title: "Abyssal Sonar", bpm: 90, duration: 32.0, style: "Deep Pulse", src: "assets/audio/02_abyssal_sonar_ambient.ogg" },
    { id: "03_dojo_cyber_shamisen", title: "Dojo Cyber Shamisen", bpm: 124, duration: 38.71, style: "Cyber Shamisen", src: "assets/audio/03_dojo_cyber_shamisen.ogg" },
    { id: "04_derby_turbo_industrial", title: "Derby Turbo Industrial", bpm: 138, duration: 34.78, style: "Turbo Industrial", src: "assets/audio/04_derby_turbo_industrial.ogg" },
    { id: "05_open_horizon", title: "Open Horizon", bpm: 108, duration: 35.56, style: "Melodic Synthwave", src: "assets/audio/05_open_horizon.ogg" },
    { id: "06_galactic_boss_omega", title: "Galactic Boss Omega", bpm: 148, duration: 38.92, style: "Boss Rush", src: "assets/audio/06_galactic_boss_omega.ogg" },
    { id: "07_lounge_neon_boardroom", title: "Neon Lounge Groove", bpm: 100, duration: 38.4, style: "Electro Groove", src: "assets/audio/07_lounge_neon_boardroom.ogg" },
    { id: "08_victory_arcade_fanfare", title: "Victory Arcade Fanfare", bpm: 128, duration: 37.5, style: "Arcade Anthem", src: "assets/audio/08_victory_arcade_fanfare.ogg" }
  ];

  const LANE_COLORS = ["#00f0ff", "#ff3df5", "#ffd147", "#26ff9c"];
  const LANE_KEYS = ["KeyD", "KeyF", "KeyJ", "KeyK"];
  const RANK_ORDER = { S: 4, A: 3, B: 2, C: 1 };

  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { records: {} };
    } catch {
      return { records: {} };
    }
  }

  function persistSave(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const ui = {
    hud: document.getElementById("hud"),
    drumPads: document.getElementById("drumPads"),
    titleScreen: document.getElementById("titleScreen"),
    pauseScreen: document.getElementById("pauseScreen"),
    resultScreen: document.getElementById("resultScreen"),
    songGrid: document.getElementById("songGrid"),
    score: document.getElementById("hudScore"),
    combo: document.getElementById("hudCombo"),
    mult: document.getElementById("hudMult"),
    acc: document.getElementById("hudAcc"),
    trackTitle: document.getElementById("hudTrackTitle"),
    trackMeta: document.getElementById("hudTrackMeta"),
    progress: document.getElementById("hudProgress"),
    feverBadge: document.getElementById("feverBadge"),
    btnMute: document.getElementById("btnMute"),
    btnPause: document.getElementById("btnPause"),
    resTrackName: document.getElementById("resTrackName"),
    resRank: document.getElementById("resRank"),
    resScore: document.getElementById("resScore"),
    resAcc: document.getElementById("resAcc"),
    resCombo: document.getElementById("resCombo"),
    resPerf: document.getElementById("resPerf"),
    resGreat: document.getElementById("resGreat"),
    resGoodMiss: document.getElementById("resGoodMiss")
  };

  let save = loadSave();
  let selectedTrackIdx = 0;
  let difficulty = "normal"; // easy | normal | expert
  let state = "title"; // title | playing | paused | results

  let width = window.innerWidth;
  let height = window.innerHeight;
  let lastFrame = 0;

  // Active gameplay state
  let currentTrack = TRACKS[0];
  let notes = [];
  let songTime = 0;
  let score = 0;
  let combo = 0;
  let maxCombo = 0;
  let feverActive = false;
  let counts = { perfect: 0, great: 0, good: 0, miss: 0 };
  let laneFlash = [0, 0, 0, 0];
  let shockwaves = [];
  let particles = [];
  let judgePopup = { text: "", color: "#00f0ff", life: 0 };

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(320, Math.floor(width * dpr));
    canvas.height = Math.max(240, Math.floor(height * dpr));
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  // Deterministic PRNG for consistent musical beatmaps per track & difficulty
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

  function generateBeatmap(track, diff) {
    const beatDur = 60 / track.bpm;
    const seed = track.bpm * 97 + track.title.length * 31 + (diff === "easy" ? 1 : diff === "normal" ? 2 : 3) * 777;
    const rand = mulberry32(seed);
    const list = [];

    // Start notes at 1.2s so the first notes arrive quickly after pressing Play
    const startT = 1.2;
    const endT = track.duration - 1.0;

    // Musical 4-beat bar patterns per difficulty
    const stepDiv = diff === "easy" ? 1 : diff === "normal" ? 2 : 4;
    const stepDur = beatDur / stepDiv;

    let stepIdx = 0;
    let lastLane = 0;
    for (let t = startT; t < endT; t += stepDur, stepIdx++) {
      const beatInBar = (stepIdx / stepDiv) % 4;
      const isDownbeat = stepIdx % stepDiv === 0;
      const isHalf = stepDiv >= 2 && stepIdx % (stepDiv / 2) === 0;

      let spawn = false;
      if (diff === "easy") {
        spawn = isDownbeat && (beatInBar === 0 || beatInBar === 2 || rand() < 0.55);
      } else if (diff === "normal") {
        spawn = isDownbeat ? rand() < 0.88 : rand() < 0.42;
      } else {
        spawn = isDownbeat ? true : isHalf ? rand() < 0.72 : rand() < 0.38;
      }

      if (!spawn) continue;

      // Choose musical drum lane (Kick=0 on beat 1, Snare=1 on beat 3, Tom=2 & Crash=3 for fills)
      let lane;
      if (beatInBar === 0) lane = 0;
      else if (beatInBar === 2) lane = 1;
      else {
        lane = Math.floor(rand() * 4);
        if (lane === lastLane && rand() < 0.65) lane = (lane + 1) % 4;
      }
      lastLane = lane;
      list.push({ time: t, lane, hit: false, missed: false });

      // Accent double-hit on downbeats for Normal/Expert
      if ((diff === "expert" && isDownbeat && rand() < 0.32) || (diff === "normal" && beatInBar === 0 && rand() < 0.18)) {
        const chordLane = (lane + 2) % 4;
        list.push({ time: t, lane: chordLane, hit: false, missed: false });
      }
    }

    list.sort((a, b) => a.time - b.time);
    return list;
  }

  function getMultiplier() {
    if (combo >= 30) return 4;
    if (combo >= 20) return 3;
    if (combo >= 10) return 2;
    return 1;
  }

  function getAccuracy() {
    const total = counts.perfect + counts.great + counts.good + counts.miss;
    if (total === 0) return 100;
    const weighted = counts.perfect * 1.0 + counts.great * 0.75 + counts.good * 0.45;
    return (weighted / total) * 100;
  }

  function computeRank(acc) {
    if (acc >= 95) return "S";
    if (acc >= 85) return "A";
    if (acc >= 70) return "B";
    return "C";
  }

  function getRecordKey(trackId, diff) {
    return trackId + "::" + diff;
  }

  function renderSongGrid() {
    ui.songGrid.innerHTML = "";
    TRACKS.forEach((tr, idx) => {
      const rec = save.records[getRecordKey(tr.id, difficulty)];
      const rank = rec ? rec.rank : "-";
      const bestScore = rec ? rec.bestScore : 0;
      const btn = document.createElement("button");
      btn.className = "song-card" + (idx === selectedTrackIdx ? " selected" : "");
      btn.innerHTML =
        "<div><div class='song-title'>" + tr.title + "</div>" +
        "<div class='song-meta'>" + tr.bpm + " BPM &middot; " + tr.style + " &middot; Best: " + bestScore + "</div></div>" +
        "<div class='rank-pill " + (rank !== "-" ? "rank-" + rank : "") + "'>" + rank + "</div>";
      btn.addEventListener("click", () => {
        selectedTrackIdx = idx;
        window.RhythmAudio.playSfx("click", 0.45);
        renderSongGrid();
      });
      ui.songGrid.appendChild(btn);
    });
  }

  function startSelectedTrack() {
    currentTrack = TRACKS[selectedTrackIdx];
    notes = generateBeatmap(currentTrack, difficulty);
    songTime = 0;
    score = 0;
    combo = 0;
    maxCombo = 0;
    feverActive = false;
    counts = { perfect: 0, great: 0, good: 0, miss: 0 };
    shockwaves = [];
    particles = [];
    judgePopup = { text: "", color: "#00f0ff", life: 0 };

    state = "playing";
    ui.titleScreen.classList.add("hidden");
    ui.pauseScreen.classList.add("hidden");
    ui.resultScreen.classList.add("hidden");
    ui.hud.classList.remove("hidden");
    ui.drumPads.classList.remove("hidden");

    ui.trackTitle.textContent = currentTrack.title.toUpperCase();
    ui.trackMeta.textContent = currentTrack.bpm + " BPM · " + difficulty.toUpperCase();
    window.RhythmAudio.startTrack(currentTrack.src);
    updateHud();
  }

  function hitLane(lane) {
    if (state !== "playing") return;
    laneFlash[lane] = 1.0;

    // Visual press feedback on pad button
    const padBtn = ui.drumPads.querySelector(".pad-btn.lane-" + lane);
    if (padBtn) {
      padBtn.classList.add("pressed");
      setTimeout(() => padBtn.classList.remove("pressed"), 90);
    }

    // Find closest unhit note in this lane within 175ms window
    let bestNote = null;
    let bestDiff = 0.175;
    for (const n of notes) {
      if (n.hit || n.missed || n.lane !== lane) continue;
      const diff = Math.abs(n.time - songTime);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestNote = n;
      }
      if (n.time - songTime > 0.2) break;
    }

    const geom = getHighwayGeometry();
    const cx = geom.left + (lane + 0.5) * geom.laneW;
    const cy = geom.hitY;

    if (!bestNote) {
      // Small shockwave even on free drum tap
      shockwaves.push({ x: cx, y: cy, r: 16, maxR: 54, life: 0.22, maxLife: 0.22, color: LANE_COLORS[lane] });
      return;
    }

    bestNote.hit = true;
    const prevMult = getMultiplier();
    let label = "GOOD";
    let pts = 100;
    let color = "#ffd147";
    let sfx = "good";

    if (bestDiff <= 0.06) {
      label = "PERFECT!";
      pts = 300;
      color = "#00f0ff";
      sfx = "perfect";
      counts.perfect++;
    } else if (bestDiff <= 0.115) {
      label = "GREAT!";
      pts = 200;
      color = "#26ff9c";
      sfx = "great";
      counts.great++;
    } else {
      counts.good++;
    }

    combo++;
    if (combo > maxCombo) maxCombo = combo;
    const mult = getMultiplier();
    score += pts * mult;

    if (mult === 4 && prevMult < 4) {
      feverActive = true;
      window.RhythmAudio.playSfx("fever", 0.65);
    } else if (mult === 4) {
      feverActive = true;
    }

    window.RhythmAudio.playSfx(sfx, 0.45);
    judgePopup = { text: label + (mult === 4 ? " 4X" : ""), color, life: 0.55 };

    // Glowing drum-pad shockwaves & sparks
    shockwaves.push({ x: cx, y: cy, r: 18, maxR: feverActive ? 115 : 88, life: 0.36, maxLife: 0.36, color: LANE_COLORS[lane] });
    for (let i = 0; i < (feverActive ? 16 : 10); i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0.42,
        maxLife: 0.42,
        size: 3 + Math.random() * 3.5,
        color: LANE_COLORS[lane]
      });
    }

    updateHud();
  }

  function registerMiss() {
    counts.miss++;
    combo = 0;
    feverActive = false;
    judgePopup = { text: "MISS", color: "#ff4d79", life: 0.5 };
    window.RhythmAudio.playSfx("miss", 0.32);
    updateHud();
  }

  function finishTrack() {
    state = "results";
    window.RhythmAudio.stopTrack();
    window.RhythmAudio.playSfx("clear", 0.65);

    const acc = getAccuracy();
    const rank = computeRank(acc);
    const key = getRecordKey(currentTrack.id, difficulty);
    const prev = save.records[key];
    if (!prev || score > prev.bestScore || RANK_ORDER[rank] > RANK_ORDER[prev.rank]) {
      save.records[key] = {
        bestScore: Math.max(score, prev ? prev.bestScore : 0),
        rank: !prev || RANK_ORDER[rank] >= RANK_ORDER[prev.rank] ? rank : prev.rank,
        accuracy: Number(acc.toFixed(1))
      };
      persistSave(save);
    }

    ui.hud.classList.add("hidden");
    ui.drumPads.classList.add("hidden");
    ui.resTrackName.textContent = currentTrack.title.toUpperCase() + " (" + difficulty.toUpperCase() + ")";
    ui.resRank.textContent = rank;
    ui.resRank.className = "big-rank rank-" + rank;
    ui.resScore.textContent = String(score);
    ui.resAcc.textContent = acc.toFixed(1) + "%";
    ui.resCombo.textContent = String(maxCombo);
    ui.resPerf.textContent = String(counts.perfect);
    ui.resGreat.textContent = String(counts.great);
    ui.resGoodMiss.textContent = counts.good + " / " + counts.miss;
    ui.resultScreen.classList.remove("hidden");
  }

  function updateHud() {
    ui.score.textContent = String(score);
    ui.combo.textContent = String(combo);
    const mult = getMultiplier();
    ui.mult.textContent = mult + "x";
    ui.acc.textContent = getAccuracy().toFixed(1) + "%";
    const pct = Math.max(0, Math.min(100, (songTime / currentTrack.duration) * 100));
    ui.progress.style.width = pct + "%";
    ui.feverBadge.classList.toggle("active", feverActive);
  }

  function getHighwayGeometry() {
    const hw = Math.min(520, width * 0.94);
    const left = (width - hw) / 2;
    const laneW = hw / 4;
    const topY = 72;
    const hitY = height - 118;
    return { hw, left, laneW, topY, hitY };
  }

  function update(dt) {
    if (state !== "playing") return;

    // Sync with real audio clock if actively advancing, else smooth high-precision clock
    const audioEl = window.RhythmAudio.music;
    if (audioEl && !audioEl.paused && audioEl.currentTime > 0.05) {
      const drift = audioEl.currentTime - songTime;
      if (Math.abs(drift) > 0.12) songTime = audioEl.currentTime;
      else songTime += dt + drift * 0.25;
    } else {
      songTime += dt;
    }

    // Check missed notes
    for (const n of notes) {
      if (!n.hit && !n.missed && songTime - n.time > 0.175) {
        n.missed = true;
        registerMiss();
      }
    }

    // Decay lane flashes, shockwaves, particles, popup
    for (let i = 0; i < 4; i++) laneFlash[i] = Math.max(0, laneFlash[i] - dt * 4.5);
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const sw = shockwaves[i];
      sw.life -= dt;
      sw.r = sw.maxR * (1 - sw.life / sw.maxLife);
      if (sw.life <= 0) shockwaves.splice(i, 1);
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) particles.splice(i, 1);
    }
    if (judgePopup.life > 0) judgePopup.life = Math.max(0, judgePopup.life - dt);

    updateHud();

    if (songTime >= currentTrack.duration) {
      finishTrack();
    }
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    const beatDur = 60 / currentTrack.bpm;
    const beatPulse = state === "playing" ? Math.pow(1 - ((songTime % beatDur) / beatDur), 2) : 0.25;

    // Background glow
    const bg = ctx.createRadialGradient(width / 2, height * 0.45, 40, width / 2, height / 2, Math.max(width, height));
    bg.addColorStop(0, feverActive ? "#2a0845" : "#140b30");
    bg.addColorStop(1, "#050310");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const g = getHighwayGeometry();

    // Side EQ bars pulsing to BPM
    const barCount = 12;
    for (let i = 0; i < barCount; i++) {
      const bh = 18 + Math.abs(Math.sin(songTime * 4 + i * 0.7)) * (45 + beatPulse * 60);
      const y = g.topY + 30 + i * ((g.hitY - g.topY - 60) / barCount);
      ctx.fillStyle = feverActive ? "rgba(255, 209, 71, 0.28)" : "rgba(0, 240, 255, 0.18)";
      if (g.left > 40) {
        ctx.fillRect(g.left - 18 - bh, y, bh, 10);
        ctx.fillRect(g.left + g.hw + 18, y, bh, 10);
      }
    }

    // Highway panel
    ctx.fillStyle = "rgba(10, 6, 26, 0.88)";
    ctx.fillRect(g.left, g.topY, g.hw, g.hitY - g.topY + 26);

    // Fever border aura
    ctx.strokeStyle = feverActive ? "#ffd147" : "rgba(0, 240, 255, 0.45)";
    ctx.lineWidth = feverActive ? 4 : 2;
    ctx.strokeRect(g.left, g.topY, g.hw, g.hitY - g.topY + 26);

    // Lane dividers & hit flashes
    for (let i = 0; i < 4; i++) {
      const lx = g.left + i * g.laneW;
      if (laneFlash[i] > 0) {
        const lg = ctx.createLinearGradient(0, g.topY, 0, g.hitY);
        lg.addColorStop(0, "transparent");
        lg.addColorStop(1, LANE_COLORS[i] + "55");
        ctx.fillStyle = lg;
        ctx.globalAlpha = laneFlash[i];
        ctx.fillRect(lx, g.topY, g.laneW, g.hitY - g.topY);
        ctx.globalAlpha = 1;
      }
      if (i > 0) {
        ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(lx, g.topY);
        ctx.lineTo(lx, g.hitY + 24);
        ctx.stroke();
      }
    }

    // Scrolling BPM Beat Grid Lines
    const approachTime = difficulty === "easy" ? 1.55 : difficulty === "normal" ? 1.25 : 1.0;
    const travelDist = g.hitY - g.topY;
    const firstBeat = Math.floor(songTime / beatDur);
    for (let b = firstBeat; b < firstBeat + 8; b++) {
      const bt = b * beatDur;
      const dtToHit = bt - songTime;
      if (dtToHit < -0.05 || dtToHit > approachTime) continue;
      const y = g.hitY - (dtToHit / approachTime) * travelDist;
      ctx.strokeStyle = b % 4 === 0 ? "rgba(255, 61, 245, 0.35)" : "rgba(255, 255, 255, 0.10)";
      ctx.lineWidth = b % 4 === 0 ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(g.left, y);
      ctx.lineTo(g.left + g.hw, y);
      ctx.stroke();
    }

    // Hit Line & Drum Pad Receptors
    ctx.strokeStyle = "rgba(255, 255, 255, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(g.left, g.hitY);
    ctx.lineTo(g.left + g.hw, g.hitY);
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const cx = g.left + (i + 0.5) * g.laneW;
      const rad = 22 + beatPulse * 3 + laneFlash[i] * 6;
      ctx.beginPath();
      ctx.arc(cx, g.hitY, rad, 0, Math.PI * 2);
      ctx.strokeStyle = LANE_COLORS[i];
      ctx.lineWidth = 3;
      ctx.shadowColor = LANE_COLORS[i];
      ctx.shadowBlur = 12 + laneFlash[i] * 14;
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Falling Drum Notes
    for (const n of notes) {
      if (n.hit || n.missed) continue;
      const dtToHit = n.time - songTime;
      if (dtToHit > approachTime || dtToHit < -0.18) continue;
      const y = g.hitY - (dtToHit / approachTime) * travelDist;
      const cx = g.left + (n.lane + 0.5) * g.laneW;
      const nw = g.laneW * 0.72;
      const nh = 20;
      const col = LANE_COLORS[n.lane];

      ctx.save();
      ctx.fillStyle = col;
      ctx.shadowColor = col;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.roundRect(cx - nw / 2, y - nh / 2, nw, nh, 8);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(cx - nw * 0.32, y - 3, nw * 0.64, 6);
      ctx.restore();
    }

    // Shockwave Rings
    for (const sw of shockwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Judgment Popup
    if (judgePopup.life > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, judgePopup.life * 2.2);
      ctx.font = "900 32px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = judgePopup.color;
      ctx.shadowColor = judgePopup.color;
      ctx.shadowBlur = 16;
      ctx.fillText(judgePopup.text, width / 2, g.hitY - 64);
      ctx.restore();
    }
  }

  function togglePause() {
    if (state === "playing") {
      state = "paused";
      window.RhythmAudio.pauseTrack();
      ui.pauseScreen.classList.remove("hidden");
    } else if (state === "paused") {
      state = "playing";
      ui.pauseScreen.classList.add("hidden");
      window.RhythmAudio.resumeTrack();
    }
  }

  // Input listeners
  window.addEventListener("keydown", (e) => {
    if (e.repeat) return;
    const laneIdx = LANE_KEYS.indexOf(e.code);
    if (laneIdx !== -1) {
      hitLane(laneIdx);
      return;
    }
    if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
    if (e.code === "KeyP" || e.code === "Escape") {
      togglePause();
    } else if (e.code === "KeyM") {
      const m = window.RhythmAudio.toggleMute();
      ui.btnMute.textContent = m ? "MUTED" : "SFX ON";
    }
  });
  window.addEventListener("blur", () => { if (state === "playing") togglePause(); });

  // Pad click / touch listeners
  ui.drumPads.querySelectorAll(".pad-btn").forEach((btn) => {
    const lane = Number(btn.dataset.lane);
    btn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      hitLane(lane);
    });
  });

  // Canvas lane click/touch support too
  canvas.addEventListener("pointerdown", (e) => {
    if (state !== "playing") return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (width / Math.max(1, rect.width));
    const g = getHighwayGeometry();
    if (x >= g.left && x <= g.left + g.hw) {
      const lane = Math.min(3, Math.max(0, Math.floor((x - g.left) / g.laneW)));
      hitLane(lane);
    }
  });

  // Difficulty selector
  document.querySelectorAll(".diff-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      difficulty = btn.dataset.diff;
      document.querySelectorAll(".diff-btn").forEach((b) => b.classList.toggle("active", b === btn));
      window.RhythmAudio.playSfx("click", 0.45);
      renderSongGrid();
    });
  });

  document.getElementById("btnPlaySelected").addEventListener("click", startSelectedTrack);
  ui.btnPause.addEventListener("click", togglePause);
  document.getElementById("btnResume").addEventListener("click", togglePause);
  document.getElementById("btnRestart").addEventListener("click", startSelectedTrack);
  document.getElementById("btnPlayAgain").addEventListener("click", startSelectedTrack);

  function goToSongSelect() {
    window.RhythmAudio.stopTrack();
    state = "title";
    ui.hud.classList.add("hidden");
    ui.drumPads.classList.add("hidden");
    ui.pauseScreen.classList.add("hidden");
    ui.resultScreen.classList.add("hidden");
    ui.titleScreen.classList.remove("hidden");
    renderSongGrid();
  }
  document.getElementById("btnExitSongs").addEventListener("click", goToSongSelect);
  document.getElementById("btnBackSongs").addEventListener("click", goToSongSelect);

  ui.btnMute.addEventListener("click", () => {
    const m = window.RhythmAudio.toggleMute();
    ui.btnMute.textContent = m ? "MUTED" : "SFX ON";
  });

  // Expose debug helper for deterministic QA verification without affecting normal play
  window.__rhythmQA = {
    getNextNote: () => notes.find((n) => !n.hit && !n.missed) || null,
    getSongTime: () => songTime,
    hitLane
  };

  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastFrame) / 1000 || 0.016);
    lastFrame = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  renderSongGrid();
  requestAnimationFrame(loop);
})();
