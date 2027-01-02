(() => {
  const {
    GRID_W, GRID_H, TILE, MAPS, TOWERS, TOWER_ORDER, ENEMIES,
    buildPathTiles, makeRng, todayDateStr, getDailyConfig, getWaveDefinition
  } = window.TDData;
  const Audio = window.TDAudio;

  const SAVE_KEY = "calypso_neon_td_v1";
  const TARGET_MODES = ["first", "strongest", "closest"];

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { maps: {}, daily: {}, muted: false };
  }

  function writeSave(save) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  class NeonTowerDefense {
    constructor() {
      this.canvas = document.getElementById("game-canvas");
      this.ctx = this.canvas.getContext("2d");
      this.save = loadSave();
      Audio.setMuted(!!this.save.muted);

      // Menu selections
      this.selectedMode = "standard"; // standard | endless | daily
      this.selectedMapId = MAPS[0].id;
      this.dailyConfig = getDailyConfig(todayDateStr());

      // Runtime state
      this.state = "menu"; // menu | playing | paused | gameover | victory
      this.map = MAPS[0];
      this.pathTiles = new Set();
      this.pathPixelPolys = [];
      this.rng = Math.random;
      this.modifier = null;

      this.wave = 0;
      this.gold = 160;
      this.lives = 20;
      this.maxLives = 20;
      this.kills = 0;
      this.totalDamage = 0;
      this.speed = 1;
      this.empCooldown = 0;
      this.empMaxCooldown = 30;

      this.towers = [];
      this.enemies = [];
      this.projectiles = [];
      this.beams = [];
      this.rings = [];
      this.particles = [];
      this.floatTexts = [];
      this.spawnQueue = [];
      this.waveActive = false;
      this.waveCountdown = 0;
      this.shakeTime = 0;
      this.shakeMag = 0;
      this.clock = 0;
      this.nextId = 1;

      // Interaction
      this.placingType = "pulse";
      this.selectedTower = null;
      this.hoverTile = null;
      this.toastTimer = 0;

      this.bindDom();
      this.renderMenu();
      this.renderTowerDock();
      this.updateMuteBtn();

      this.lastFrame = performance.now();
      requestAnimationFrame((t) => this.loop(t));

      // Expose read-only QA/debug hook
      window.__NEON_TD__ = {
        getState: () => ({
          state: this.state,
          mode: this.selectedMode,
          mapId: this.map.id,
          wave: this.wave,
          waveActive: this.waveActive,
          gold: this.gold,
          lives: this.lives,
          kills: this.kills,
          speed: this.speed,
          towers: this.towers.length,
          enemies: this.enemies.length,
          empCooldown: Math.round(this.empCooldown * 10) / 10,
          placingType: this.placingType
        }),
        getBuildableTile: () => {
          for (let y = 1; y < GRID_H - 1; y++) {
            for (let x = 1; x < GRID_W - 1; x++) {
              if (!this.pathTiles.has(x + "," + y) && !this.getTowerAt(x, y)) {
                // Prefer tiles adjacent to path
                const adj = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => this.pathTiles.has((x+dx)+","+(y+dy)));
                if (adj) return { x, y };
              }
            }
          }
          return { x: 2, y: 4 };
        }
      };
    }

    bindDom() {
      this.el = {
        modePill: document.getElementById("mode-pill"),
        hudWave: document.getElementById("hud-wave"),
        hudGold: document.getElementById("hud-gold"),
        hudLives: document.getElementById("hud-lives"),
        hudKills: document.getElementById("hud-kills"),
        btnSpeed: document.getElementById("btn-speed"),
        btnEmp: document.getElementById("btn-emp"),
        btnWave: document.getElementById("btn-wave"),
        btnMute: document.getElementById("btn-mute"),
        btnPause: document.getElementById("btn-pause"),
        previewList: document.getElementById("wave-preview-list"),
        earlyHint: document.getElementById("early-bonus-hint"),
        towerDock: document.getElementById("tower-dock"),
        toast: document.getElementById("toast"),
        inspTitle: document.getElementById("insp-title"),
        inspTier: document.getElementById("insp-tier"),
        inspEmpty: document.getElementById("insp-empty"),
        inspBody: document.getElementById("insp-body"),
        inspDesc: document.getElementById("insp-desc"),
        inspStats: document.getElementById("insp-stats"),
        btnTarget: document.getElementById("btn-target"),
        btnUpgrade: document.getElementById("btn-upgrade"),
        btnSell: document.getElementById("btn-sell"),
        overlayMenu: document.getElementById("overlay-menu"),
        overlayPause: document.getElementById("overlay-pause"),
        overlayEnd: document.getElementById("overlay-end"),
        mapGrid: document.getElementById("map-grid"),
        dailyDateTag: document.getElementById("daily-date-tag"),
        dailyBanner: document.getElementById("daily-banner"),
        modeStandard: document.getElementById("mode-standard"),
        modeEndless: document.getElementById("mode-endless"),
        modeDaily: document.getElementById("mode-daily"),
        btnPlay: document.getElementById("btn-play"),
        btnResume: document.getElementById("btn-resume"),
        btnRestart: document.getElementById("btn-restart"),
        btnToMenu: document.getElementById("btn-to-menu"),
        endEyebrow: document.getElementById("end-eyebrow"),
        endTitle: document.getElementById("end-title"),
        endStars: document.getElementById("end-stars"),
        endStats: document.getElementById("end-stats"),
        btnEndlessContinue: document.getElementById("btn-endless-continue"),
        btnEndRetry: document.getElementById("btn-end-retry"),
        btnEndMenu: document.getElementById("btn-end-menu")
      };

      const unlock = () => Audio.unlock();
      window.addEventListener("pointerdown", unlock, { once: false });

      this.el.modeStandard.addEventListener("click", () => this.setMenuMode("standard"));
      this.el.modeEndless.addEventListener("click", () => this.setMenuMode("endless"));
      this.el.modeDaily.addEventListener("click", () => this.setMenuMode("daily"));
      this.el.btnPlay.addEventListener("click", () => {
        Audio.playSfx("click");
        this.startMatch();
      });

      this.el.btnSpeed.addEventListener("click", () => this.cycleSpeed());
      this.el.btnEmp.addEventListener("click", () => this.triggerEmp());
      this.el.btnWave.addEventListener("click", () => this.callNextWave());
      this.el.btnMute.addEventListener("click", () => this.toggleMute());
      this.el.btnPause.addEventListener("click", () => this.togglePause());

      this.el.btnResume.addEventListener("click", () => this.togglePause(false));
      this.el.btnRestart.addEventListener("click", () => {
        Audio.playSfx("click");
        this.startMatch();
      });
      this.el.btnToMenu.addEventListener("click", () => this.openMenu());

      this.el.btnEndlessContinue.addEventListener("click", () => {
        Audio.playSfx("click");
        this.selectedMode = "endless";
        this.el.modePill.textContent = "ENDLESS";
        this.el.overlayEnd.classList.add("hidden");
        this.state = "playing";
        this.updateWavePreview();
        this.updateHud();
      });
      this.el.btnEndRetry.addEventListener("click", () => {
        Audio.playSfx("click");
        this.startMatch();
      });
      this.el.btnEndMenu.addEventListener("click", () => this.openMenu());

      this.el.btnTarget.addEventListener("click", () => this.cycleSelectedTarget());
      this.el.btnUpgrade.addEventListener("click", () => this.upgradeSelected());
      this.el.btnSell.addEventListener("click", () => this.sellSelected());

      this.canvas.addEventListener("pointermove", (e) => this.onCanvasMove(e));
      this.canvas.addEventListener("pointerleave", () => { this.hoverTile = null; });
      this.canvas.addEventListener("pointerdown", (e) => this.onCanvasClick(e));
      this.canvas.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        this.placingType = null;
        this.selectedTower = null;
        this.renderTowerDock();
        this.updateInspector();
      });

      window.addEventListener("keydown", (e) => this.onKeyDown(e));
      window.addEventListener("blur", () => { if (this.state === "playing") this.togglePause(true); });
    }

    setMenuMode(mode) {
      Audio.playSfx("click");
      this.selectedMode = mode;
      this.el.modeStandard.classList.toggle("active", mode === "standard");
      this.el.modeEndless.classList.toggle("active", mode === "endless");
      this.el.modeDaily.classList.toggle("active", mode === "daily");
      if (mode === "daily") {
        this.selectedMapId = this.dailyConfig.mapId;
        this.el.dailyBanner.classList.remove("hidden");
        this.el.dailyBanner.textContent =
          "DAILY SEED " + this.dailyConfig.date + " | MAP: " +
          this.dailyConfig.mapName + " | " + this.dailyConfig.modifier.label;
      } else {
        this.el.dailyBanner.classList.add("hidden");
      }
      this.renderMenu();
    }

    renderMenu() {
      this.el.dailyDateTag.textContent = this.dailyConfig.date;
      this.el.mapGrid.innerHTML = "";
      for (const m of MAPS) {
        const rec = this.save.maps[m.id] || { bestWave: 0, stars: 0 };
        const card = document.createElement("button");
        card.className = "map-card" + (this.selectedMapId === m.id ? " selected" : "");
        const mini = document.createElement("canvas");
        mini.width = 160;
        mini.height = 100;
        this.drawMiniMap(mini.getContext("2d"), m);

        const starsStr = "★".repeat(rec.stars || 0) + "☆".repeat(3 - (rec.stars || 0));
        card.appendChild(mini);
        const nameEl = document.createElement("div");
        nameEl.className = "mc-name";
        nameEl.textContent = m.name;
        const diffEl = document.createElement("div");
        diffEl.className = "mc-diff";
        diffEl.textContent = m.difficulty;
        const starsEl = document.createElement("div");
        starsEl.className = "mc-stars";
        starsEl.textContent = starsStr;
        const bestEl = document.createElement("div");
        bestEl.className = "mc-best";
        bestEl.textContent = rec.bestWave > 0 ? "Best W" + rec.bestWave : "Unplayed";
        card.append(nameEl, diffEl, starsEl, bestEl);

        card.addEventListener("click", () => {
          Audio.playSfx("click");
          if (this.selectedMode === "daily") {
            this.selectedMode = "standard";
            this.el.modeStandard.classList.add("active");
            this.el.modeDaily.classList.remove("active");
            this.el.dailyBanner.classList.add("hidden");
          }
          this.selectedMapId = m.id;
          this.renderMenu();
        });
        this.el.mapGrid.appendChild(card);
      }
    }

    drawMiniMap(ctx, map) {
      ctx.fillStyle = "#050811";
      ctx.fillRect(0, 0, 160, 100);
      ctx.strokeStyle = "rgba(32, 48, 87, 0.35)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= 160; x += 20) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 100); ctx.stroke();
      }
      for (let y = 0; y <= 100; y += 20) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(160, y); ctx.stroke();
      }
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const poly of map.paths) {
        ctx.strokeStyle = map.accent;
        ctx.globalAlpha = 0.25;
        ctx.lineWidth = 10;
        ctx.beginPath();
        poly.forEach(([x, y], i) => {
          const px = (x + 0.5) * 10;
          const py = (y + 0.5) * 10;
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.globalAlpha = 0.95;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    openMenu() {
      Audio.playSfx("click");
      this.state = "menu";
      this.el.overlayPause.classList.add("hidden");
      this.el.overlayEnd.classList.add("hidden");
      this.el.overlayMenu.classList.remove("hidden");
      this.renderMenu();
    }

    startMatch() {
      const isDaily = this.selectedMode === "daily";
      const mapId = isDaily ? this.dailyConfig.mapId : this.selectedMapId;
      this.map = MAPS.find((m) => m.id === mapId) || MAPS[0];
      this.pathTiles = buildPathTiles(this.map);
      this.pathPixelPolys = this.map.paths.map((poly) =>
        poly.map(([x, y]) => ({ x: (x + 0.5) * TILE, y: (y + 0.5) * TILE }))
      );

      this.modifier = isDaily ? this.dailyConfig.modifier : null;
      this.rng = isDaily
        ? makeRng("calypso-td-run-" + this.dailyConfig.date)
        : Math.random;

      this.wave = 0;
      this.gold = this.modifier ? this.modifier.startGold : 160;
      this.lives = 20;
      this.maxLives = 20;
      this.kills = 0;
      this.totalDamage = 0;
      this.speed = 1;
      this.empMaxCooldown = this.modifier && this.modifier.empCdMult ? 30 * this.modifier.empCdMult : 30;
      this.empCooldown = 0;

      this.towers = [];
      this.enemies = [];
      this.projectiles = [];
      this.beams = [];
      this.rings = [];
      this.particles = [];
      this.floatTexts = [];
      this.spawnQueue = [];
      this.waveActive = false;
      this.waveCountdown = 0;
      this.selectedTower = null;
      this.placingType = "pulse";
      this.state = "playing";

      this.el.modePill.textContent =
        isDaily ? "DAILY " + this.dailyConfig.date : this.selectedMode.toUpperCase();
      this.el.overlayMenu.classList.add("hidden");
      this.el.overlayPause.classList.add("hidden");
      this.el.overlayEnd.classList.add("hidden");

      Audio.playMusic("normal");
      this.renderTowerDock();
      this.updateInspector();
      this.updateWavePreview();
      this.updateHud();
      this.showToast("DEFEND THE DATA CORE — PLACE TOWERS & START WAVE 1");
    }

    showToast(msg) {
      this.el.toast.textContent = msg;
      this.el.toast.classList.remove("hidden");
      this.toastTimer = 2.6;
    }

    toggleMute() {
      Audio.setMuted(!Audio.muted);
      this.save.muted = Audio.muted;
      writeSave(this.save);
      this.updateMuteBtn();
    }

    updateMuteBtn() {
      this.el.btnMute.textContent = Audio.muted ? "MUTED" : "SFX ON";
    }

    togglePause(force) {
      if (this.state !== "playing" && this.state !== "paused") return;
      const nextPause = typeof force === "boolean" ? force : this.state === "playing";
      this.state = nextPause ? "paused" : "playing";
      this.el.overlayPause.classList.toggle("hidden", !nextPause);
      Audio.playSfx("click");
    }

    cycleSpeed() {
      this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 3 : 1;
      this.el.btnSpeed.textContent = this.speed + "x";
      Audio.playSfx("click");
    }

    renderTowerDock() {
      this.el.towerDock.innerHTML = "";
      for (const id of TOWER_ORDER) {
        const def = TOWERS[id];
        const cost = def.tiers[0].cost;
        const btn = document.createElement("button");
        btn.className = "tower-card" +
          (this.placingType === id ? " selected" : "") +
          (this.gold < cost ? " too-expensive" : "");
        btn.dataset.tower = id;
        btn.innerHTML =
          '<div class="tc-top"><span class="tc-name" style="color:' + def.color + '">' + def.name + '</span><span class="tc-key">[' + def.key + ']</span></div>' +
          '<div class="tc-top"><span class="tc-role">' + def.role + '</span><span class="tc-cost">' + cost + 'c</span></div>';
        btn.addEventListener("click", () => {
          Audio.playSfx("click");
          this.placingType = this.placingType === id ? null : id;
          this.selectedTower = null;
          this.renderTowerDock();
          this.updateInspector();
        });
        this.el.towerDock.appendChild(btn);
      }
    }

    getTowerAt(gx, gy) {
      return this.towers.find((t) => t.gx === gx && t.gy === gy) || null;
    }

    getTowerBuffs(tower) {
      if (TOWERS[tower.type].isSupport) return { rateMult: 1, rangeMult: 1, links: [] };
      let rateBonus = 0;
      let rangeBonus = 0;
      const links = [];
      for (const b of this.towers) {
        if (b.type !== "beacon") continue;
        const st = TOWERS.beacon.tiers[b.tier];
        const dist = Math.hypot(b.x - tower.x, b.y - tower.y);
        if (dist <= st.range) {
          rateBonus = Math.max(rateBonus, st.buffRate);
          rangeBonus = Math.max(rangeBonus, st.buffRange);
          links.push(b);
        }
      }
      const modRate = this.modifier && this.modifier.towerRate ? this.modifier.towerRate : 1;
      return { rateMult: (1 + rateBonus) * modRate, rangeMult: 1 + rangeBonus, links };
    }

    updateInspector() {
      const t = this.selectedTower;
      if (!t && !this.placingType) {
        this.el.inspTitle.textContent = "TACTICAL INFO";
        this.el.inspTier.classList.add("hidden");
        this.el.inspEmpty.classList.remove("hidden");
        this.el.inspBody.classList.add("hidden");
        return;
      }

      this.el.inspEmpty.classList.add("hidden");
      this.el.inspBody.classList.remove("hidden");

      if (t) {
        const def = TOWERS[t.type];
        const st = def.tiers[t.tier];
        const buffs = this.getTowerBuffs(t);
        this.el.inspTitle.textContent = def.name.toUpperCase();
        this.el.inspTier.textContent = "TIER " + (t.tier + 1);
        this.el.inspTier.classList.remove("hidden");
        this.el.inspDesc.textContent = def.desc;

        const effRange = Math.round(st.range * buffs.rangeMult);
        const effRate = (st.rate * buffs.rateMult).toFixed(2);
        let statsHtml = "";
        if (def.isSupport) {
          statsHtml =
            '<div class="insp-stat"><span class="k">RATE BUFF</span><span class="v lime">+' + Math.round(st.buffRate * 100) + '%</span></div>' +
            '<div class="insp-stat"><span class="k">RANGE BUFF</span><span class="v cyan">+' + Math.round(st.buffRange * 100) + '%</span></div>' +
            '<div class="insp-stat"><span class="k">AURA RANGE</span><span class="v">' + st.range + 'px</span></div>' +
            '<div class="insp-stat"><span class="k">INVESTED</span><span class="v amber">' + t.invested + 'c</span></div>';
        } else {
          statsHtml =
            '<div class="insp-stat"><span class="k">DAMAGE</span><span class="v magenta">' + st.dmg + '</span></div>' +
            '<div class="insp-stat"><span class="k">FIRE RATE</span><span class="v cyan">' + effRate + '/s</span></div>' +
            '<div class="insp-stat"><span class="k">RANGE</span><span class="v">' + effRange + 'px</span></div>' +
            '<div class="insp-stat"><span class="k">KILLS</span><span class="v lime">' + t.kills + '</span></div>';
        }
        this.el.inspStats.innerHTML = statsHtml;

        this.el.btnTarget.classList.toggle("hidden", !!def.isSupport);
        this.el.btnTarget.textContent = "TARGET: " + t.targetMode.toUpperCase();

        const nextTier = def.tiers[t.tier + 1];
        if (nextTier) {
          this.el.btnUpgrade.disabled = this.gold < nextTier.cost;
          this.el.btnUpgrade.textContent = "UPGRADE T" + (t.tier + 2) + " (" + nextTier.cost + "c)";
        } else {
          this.el.btnUpgrade.disabled = true;
          this.el.btnUpgrade.textContent = "MAX TIER";
        }
        const refund = Math.round(t.invested * 0.75);
        this.el.btnSell.textContent = "SELL (+" + refund + "c)";
        this.el.btnUpgrade.classList.remove("hidden");
        this.el.btnSell.classList.remove("hidden");
      } else {
        const def = TOWERS[this.placingType];
        const st = def.tiers[0];
        this.el.inspTitle.textContent = "PLACE: " + def.name.toUpperCase();
        this.el.inspTier.textContent = st.cost + "c";
        this.el.inspTier.classList.remove("hidden");
        this.el.inspDesc.textContent = def.desc;
        this.el.inspStats.innerHTML = def.isSupport
          ? '<div class="insp-stat"><span class="k">RATE BUFF</span><span class="v lime">+' + Math.round(st.buffRate * 100) + '%</span></div>' +
            '<div class="insp-stat"><span class="k">RANGE BUFF</span><span class="v cyan">+' + Math.round(st.buffRange * 100) + '%</span></div>' +
            '<div class="insp-stat"><span class="k">AURA RANGE</span><span class="v">' + st.range + 'px</span></div>' +
            '<div class="insp-stat"><span class="k">COST</span><span class="v amber">' + st.cost + 'c</span></div>'
          : '<div class="insp-stat"><span class="k">DAMAGE</span><span class="v magenta">' + st.dmg + '</span></div>' +
            '<div class="insp-stat"><span class="k">FIRE RATE</span><span class="v cyan">' + st.rate.toFixed(2) + '/s</span></div>' +
            '<div class="insp-stat"><span class="k">RANGE</span><span class="v">' + st.range + 'px</span></div>' +
            '<div class="insp-stat"><span class="k">COST</span><span class="v amber">' + st.cost + 'c</span></div>';
        this.el.btnTarget.classList.add("hidden");
        this.el.btnUpgrade.classList.add("hidden");
        this.el.btnSell.classList.add("hidden");
      }
    }

    updateWavePreview() {
      const nextNum = this.wave + 1;
      if (this.selectedMode !== "endless" && nextNum > 30) {
        this.el.previewList.innerHTML = '<span class="preview-chip">FINAL WAVE COMPLETE</span>';
        this.el.earlyHint.textContent = "";
        return;
      }
      const groups = getWaveDefinition(nextNum, this.rng);
      const counts = {};
      for (const g of groups) {
        counts[g.type] = (counts[g.type] || 0) + g.count;
      }
      this.el.previewList.innerHTML = Object.entries(counts)
        .map(([type, count]) => {
          const e = ENEMIES[type];
          return '<span class="preview-chip"><span class="preview-dot" style="background:' + e.color + '"></span>' + count + 'x ' + e.name + '</span>';
        })
        .join("");

      if (this.waveActive && this.spawnQueue.length === 0) {
        const bonus = Math.min(35, 10 + this.enemies.length * 2);
        this.el.earlyHint.textContent = "EARLY CALL BONUS: +" + bonus + "c";
      } else {
        this.el.earlyHint.textContent = nextNum % 10 === 0 ? "WARNING: BOSS WAVE" : "";
      }
    }

    updateHud() {
      const cap = this.selectedMode === "endless" ? "∞" : "30";
      this.el.hudWave.textContent = this.wave + " / " + cap;
      this.el.hudGold.textContent = String(Math.floor(this.gold));
      this.el.hudLives.textContent = String(Math.max(0, this.lives));
      this.el.hudKills.textContent = String(this.kills);
      this.el.btnSpeed.textContent = this.speed + "x";

      if (this.empCooldown <= 0) {
        this.el.btnEmp.textContent = "EMP READY";
        this.el.btnEmp.disabled = false;
        this.el.btnEmp.classList.add("ready");
      } else {
        this.el.btnEmp.textContent = "EMP " + Math.ceil(this.empCooldown) + "s";
        this.el.btnEmp.disabled = true;
        this.el.btnEmp.classList.remove("ready");
      }

      const canCallEarly = this.waveActive && this.spawnQueue.length === 0 &&
        (this.selectedMode === "endless" || this.wave < 30);
      if (!this.waveActive) {
        this.el.btnWave.disabled = false;
        this.el.btnWave.textContent = "START WAVE " + (this.wave + 1);
      } else if (canCallEarly) {
        this.el.btnWave.disabled = false;
        this.el.btnWave.textContent = "CALL W" + (this.wave + 1) + " EARLY";
      } else {
        this.el.btnWave.disabled = true;
        this.el.btnWave.textContent = "WAVE " + this.wave + " ACTIVE";
      }

      // Refresh dock affordability
      for (const btn of this.el.towerDock.querySelectorAll(".tower-card")) {
        const def = TOWERS[btn.dataset.tower];
        btn.classList.toggle("too-expensive", this.gold < def.tiers[0].cost);
      }
      if (this.selectedTower) this.updateInspector();
    }

    callNextWave() {
      if (this.state !== "playing") return;
      if (this.selectedMode !== "endless" && this.wave >= 30) return;
      if (this.waveActive && this.spawnQueue.length > 0) return;

      // Early call bonus
      if (this.waveActive && this.enemies.length > 0) {
        const bonus = Math.min(35, 10 + this.enemies.length * 2);
        this.gold += bonus;
        Audio.playSfx("gold");
        this.floatTexts.push({
          x: 480, y: 60, text: "EARLY CALL +" + bonus + "c",
          color: "#ffb703", life: 1.4, maxLife: 1.4
        });
      }

      this.wave += 1;
      this.waveActive = true;
      const groups = getWaveDefinition(this.wave, this.rng);
      let t = 0.25;
      let pathCounter = 0;
      let hasBoss = false;
      for (const g of groups) {
        if (g.type === "boss") hasBoss = true;
        for (let i = 0; i < g.count; i++) {
          this.spawnQueue.push({
            type: g.type,
            delay: t,
            pathIdx: pathCounter % this.pathPixelPolys.length
          });
          pathCounter++;
          t += g.interval;
        }
        t += 0.55;
      }

      if (hasBoss) {
        Audio.playSfx("boss");
        Audio.playMusic("boss");
        this.showToast("WARNING: MEGA BOSS DETECTED — WAVE " + this.wave);
      } else {
        Audio.playSfx("click");
        Audio.playMusic("normal");
      }

      this.updateWavePreview();
      this.updateHud();
    }

    spawnEnemy(type, pathIdx, overridePos, overrideSeg, isMini) {
      const def = ENEMIES[type];
      const waveScale = 1 + (this.wave - 1) * 0.145 + Math.pow(Math.max(0, this.wave - 20), 1.35) * 0.04;
      const hpMult = (this.modifier && this.modifier.enemyHp ? this.modifier.enemyHp : 1) * (isMini ? 0.36 : 1);
      const shMult = (this.modifier && this.modifier.shieldMult ? this.modifier.shieldMult : 1) * (isMini ? 0 : 1);
      const spMult = (this.modifier && this.modifier.enemySpeed ? this.modifier.enemySpeed : 1) * (isMini ? 1.28 : 1);

      const poly = this.pathPixelPolys[pathIdx] || this.pathPixelPolys[0];
      const start = overridePos || poly[0];
      const maxHp = Math.round(def.hp * waveScale * hpMult);
      const maxShield = Math.round(def.shield * waveScale * shMult);

      this.enemies.push({
        id: this.nextId++,
        type,
        name: def.name,
        color: def.color,
        shape: def.shape,
        x: start.x,
        y: start.y,
        pathIdx,
        segIdx: overrideSeg != null ? overrideSeg : 0,
        progress: 0,
        hp: maxHp,
        maxHp,
        shield: maxShield,
        maxShield,
        speed: def.speed * spMult,
        reward: isMini ? Math.max(3, Math.round(def.reward * 0.35)) : def.reward,
        livesCost: isMini ? 1 : def.livesCost,
        radius: isMini ? Math.max(7, def.radius * 0.65) : def.radius,
        stealth: !!def.stealth,
        splits: !!def.splits && !isMini,
        isBoss: !!def.isBoss,
        slowTimer: 0,
        slowFactor: 0,
        stunTimer: 0,
        phaseTimer: Math.random() * 4,
        hitFlash: 0
      });
    }

    triggerEmp() {
      if (this.state !== "playing" || this.empCooldown > 0) return;
      this.empCooldown = this.empMaxCooldown;
      Audio.playSfx("emp");
      this.shake(0.35, 7);
      this.rings.push({ x: 480, y: 300, r: 20, maxR: 620, color: "#a855f7", life: 0.65, maxLife: 0.65, width: 6 });

      const empDmg = 45 + this.wave * 10;
      for (const e of this.enemies) {
        e.stunTimer = Math.max(e.stunTimer, e.isBoss ? 1.3 : 2.3);
        e.shield = Math.max(0, e.shield - empDmg * 1.8);
        this.damageEnemy(e, empDmg, null, true, 1.5);
      }
      this.showToast("EMP SHOCKWAVE DEPLOYED — SHIELDS STRIPPED & ENEMIES STUNNED");
      this.updateHud();
    }

    shake(dur, mag) {
      this.shakeTime = Math.max(this.shakeTime, dur);
      this.shakeMag = Math.max(this.shakeMag, mag);
    }

    screenToTile(e) {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;
      const gx = Math.floor(cx / TILE);
      const gy = Math.floor(cy / TILE);
      if (gx < 0 || gx >= GRID_W || gy < 0 || gy >= GRID_H) return null;
      return { gx, gy, cx, cy };
    }

    onCanvasMove(e) {
      this.hoverTile = this.screenToTile(e);
    }

    onCanvasClick(e) {
      if (this.state !== "playing") return;
      const pt = this.screenToTile(e);
      if (!pt) return;
      const existing = this.getTowerAt(pt.gx, pt.gy);
      if (existing) {
        Audio.playSfx("click");
        this.selectedTower = existing;
        this.placingType = null;
        this.renderTowerDock();
        this.updateInspector();
        return;
      }

      if (this.placingType) {
        this.tryPlaceTower(this.placingType, pt.gx, pt.gy);
      } else {
        this.selectedTower = null;
        this.updateInspector();
      }
    }

    tryPlaceTower(type, gx, gy) {
      if (this.pathTiles.has(gx + "," + gy) || this.getTowerAt(gx, gy)) {
        Audio.playSfx("error");
        this.showToast("CANNOT BUILD ON CIRCUIT PATH");
        return false;
      }
      const def = TOWERS[type];
      const cost = def.tiers[0].cost;
      if (this.gold < cost) {
        Audio.playSfx("error");
        this.showToast("INSUFFICIENT CREDITS (" + cost + "c REQUIRED)");
        return false;
      }

      this.gold -= cost;
      const tower = {
        id: this.nextId++,
        type,
        gx,
        gy,
        x: (gx + 0.5) * TILE,
        y: (gy + 0.5) * TILE,
        tier: 0,
        invested: cost,
        cooldown: 0,
        angle: 0,
        kills: 0,
        targetMode: "first",
        pulseAnim: 0
      };
      this.towers.push(tower);
      this.selectedTower = tower;
      Audio.playSfx("upgrade");
      this.spawnBurst(tower.x, tower.y, def.color, 12);
      this.updateInspector();
      this.updateHud();
      return true;
    }

    cycleSelectedTarget() {
      if (!this.selectedTower) return;
      const idx = TARGET_MODES.indexOf(this.selectedTower.targetMode);
      this.selectedTower.targetMode = TARGET_MODES[(idx + 1) % TARGET_MODES.length];
      Audio.playSfx("click");
      this.updateInspector();
    }

    upgradeSelected() {
      const t = this.selectedTower;
      if (!t) return;
      const def = TOWERS[t.type];
      const next = def.tiers[t.tier + 1];
      if (!next) return;
      if (this.gold < next.cost) {
        Audio.playSfx("error");
        return;
      }
      this.gold -= next.cost;
      t.invested += next.cost;
      t.tier += 1;
      Audio.playSfx("upgrade");
      this.spawnBurst(t.x, t.y, "#39ff14", 16);
      this.floatTexts.push({ x: t.x, y: t.y - 16, text: "TIER " + (t.tier + 1) + "!", color: "#39ff14", life: 1.0, maxLife: 1.0 });
      this.updateInspector();
      this.updateHud();
    }

    sellSelected() {
      const t = this.selectedTower;
      if (!t) return;
      const refund = Math.round(t.invested * 0.75);
      this.gold += refund;
      this.towers = this.towers.filter((x) => x.id !== t.id);
      this.selectedTower = null;
      Audio.playSfx("gold");
      this.spawnBurst(t.x, t.y, "#ffb703", 12);
      this.floatTexts.push({ x: t.x, y: t.y - 12, text: "+" + refund + "c", color: "#ffb703", life: 1.0, maxLife: 1.0 });
      this.updateInspector();
      this.updateHud();
    }

    onKeyDown(e) {
      if (e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === "m") { this.toggleMute(); return; }
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
      if (k === "p" || k === "escape") {
        if (this.state === "playing" && (this.placingType || this.selectedTower) && k === "escape") {
          this.placingType = null;
          this.selectedTower = null;
          this.renderTowerDock();
          this.updateInspector();
          return;
        }
        this.togglePause();
        return;
      }
      if (this.state !== "playing") return;
      if (k >= "1" && k <= "6") {
        const id = TOWER_ORDER[Number(k) - 1];
        this.placingType = id;
        this.selectedTower = null;
        this.renderTowerDock();
        this.updateInspector();
        Audio.playSfx("click");
      } else if (k === " ") {
        e.preventDefault();
        this.callNextWave();
      } else if (k === "e") {
        this.triggerEmp();
      } else if (k === "f") {
        this.cycleSpeed();
      } else if (k === "u") {
        this.upgradeSelected();
      } else if (k === "s") {
        this.sellSelected();
      } else if (k === "t") {
        this.cycleSelectedTarget();
      }
    }

    loop(now) {
      const rawDt = Math.min(0.05, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      if (this.state === "playing") {
        this.update(rawDt * this.speed, rawDt);
      }
      this.render();
      requestAnimationFrame((t) => this.loop(t));
    }

    update(dt, realDt) {
      this.clock += dt;
      if (this.toastTimer > 0) {
        this.toastTimer -= realDt;
        if (this.toastTimer <= 0) this.el.toast.classList.add("hidden");
      }
      if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - realDt);
      if (this.empCooldown > 0) {
        this.empCooldown = Math.max(0, this.empCooldown - dt);
      }

      // Spawning
      if (this.spawnQueue.length > 0) {
        for (const item of this.spawnQueue) item.delay -= dt;
        while (this.spawnQueue.length > 0 && this.spawnQueue[0].delay <= 0) {
          const next = this.spawnQueue.shift();
          this.spawnEnemy(next.type, next.pathIdx);
        }
        if (this.spawnQueue.length === 0) {
          this.updateWavePreview();
          this.updateHud();
        }
      }

      // Update enemies
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.hitFlash > 0) e.hitFlash -= dt;
        if (e.slowTimer > 0) {
          e.slowTimer -= dt;
          if (e.slowTimer <= 0) e.slowFactor = 0;
        }
        if (e.stealth) e.phaseTimer += dt;
        if (e.stunTimer > 0) {
          e.stunTimer -= dt;
          continue;
        }
        // Subtle shield regen for shielded mechs / bosses
        if (e.maxShield > 0 && e.shield > 0 && e.shield < e.maxShield) {
          e.shield = Math.min(e.maxShield, e.shield + e.maxShield * 0.025 * dt);
        }

        const poly = this.pathPixelPolys[e.pathIdx];
        const target = poly[e.segIdx + 1];
        if (!target) {
          this.lives -= e.livesCost;
          this.enemies.splice(i, 1);
          this.shake(0.25, 6);
          Audio.playSfx("error");
          if (this.lives <= 0) {
            this.finishMatch(false);
            return;
          }
          continue;
        }

        const effSpeed = e.speed * (1 - e.slowFactor);
        const dx = target.x - e.x;
        const dy = target.y - e.y;
        const dist = Math.hypot(dx, dy);
        const step = effSpeed * dt;
        if (step >= dist) {
          e.x = target.x;
          e.y = target.y;
          e.segIdx += 1;
          e.progress += dist;
        } else {
          e.x += (dx / dist) * step;
          e.y += (dy / dist) * step;
          e.progress += step;
        }
      }

      // Update towers
      for (const t of this.towers) {
        const def = TOWERS[t.type];
        if (t.pulseAnim > 0) t.pulseAnim = Math.max(0, t.pulseAnim - dt * 3);
        if (def.isSupport) continue;
        t.cooldown -= dt;
        if (t.cooldown > 0) continue;

        const st = def.tiers[t.tier];
        const buffs = this.getTowerBuffs(t);
        const range = st.range * buffs.rangeMult;
        const rate = st.rate * buffs.rateMult;

        if (t.type === "cryo") {
          const inRange = this.enemies.filter((e) => Math.hypot(e.x - t.x, e.y - t.y) <= range);
          if (inRange.length > 0) {
            t.cooldown = 1 / rate;
            t.pulseAnim = 1;
            Audio.playSfx("cryo");
            this.rings.push({ x: t.x, y: t.y, r: 14, maxR: range, color: "#60a5fa", life: 0.35, maxLife: 0.35, width: 3 });
            for (const e of inRange) {
              e.slowFactor = Math.max(e.slowFactor, st.slow);
              e.slowTimer = Math.max(e.slowTimer, st.slowDur);
              this.damageEnemy(e, st.dmg, t, true, 1.0);
            }
          }
          continue;
        }

        const target = this.pickTarget(t, range);
        if (!target) continue;

        t.angle = Math.atan2(target.y - t.y, target.x - t.x);
        t.cooldown = 1 / rate;
        t.pulseAnim = 1;
        Audio.playSfx(def.sfx);

        if (t.type === "pulse") {
          this.projectiles.push({
            kind: "pulse", x: t.x, y: t.y, target, dmg: st.dmg,
            speed: st.projSpeed, color: def.color, tower: t
          });
        } else if (t.type === "mortar") {
          this.projectiles.push({
            kind: "mortar", x: t.x, y: t.y, tx: target.x, ty: target.y,
            dmg: st.dmg, splash: st.splash, speed: st.projSpeed,
            color: def.color, tower: t
          });
        } else if (t.type === "rail") {
          const dx = Math.cos(t.angle), dy = Math.sin(t.angle);
          const endX = t.x + dx * range;
          const endY = t.y + dy * range;
          this.beams.push({ x1: t.x, y1: t.y, x2: endX, y2: endY, color: def.color, width: 4, life: 0.22, maxLife: 0.22 });
          const hits = [];
          for (const e of this.enemies) {
            const proj = (e.x - t.x) * dx + (e.y - t.y) * dy;
            if (proj < 0 || proj > range) continue;
            const perp = Math.abs((e.x - t.x) * -dy + (e.y - t.y) * dx);
            if (perp <= e.radius + 10) hits.push({ e, proj });
          }
          hits.sort((a, b) => a.proj - b.proj);
          for (const h of hits.slice(0, st.pierce)) {
            this.damageEnemy(h.e, st.dmg, t, false, 1.15);
          }
        } else if (t.type === "tesla") {
          const visited = new Set();
          let curr = target;
          let prevX = t.x, prevY = t.y;
          let dmg = st.dmg;
          for (let c = 0; c < st.chains && curr; c++) {
            visited.add(curr.id);
            this.beams.push({ x1: prevX, y1: prevY, x2: curr.x, y2: curr.y, color: def.color, width: 3, life: 0.18, maxLife: 0.18, jagged: true });
            this.damageEnemy(curr, dmg, t, true, st.shieldMult);
            prevX = curr.x; prevY = curr.y;
            dmg *= 0.82;
            let best = null, bestD = 125;
            for (const cand of this.enemies) {
              if (visited.has(cand.id) || cand.hp <= 0) continue;
              const d = Math.hypot(cand.x - prevX, cand.y - prevY);
              if (d < bestD) { bestD = d; best = cand; }
            }
            curr = best;
          }
        }
      }

      // Update projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const p = this.projectiles[i];
        if (p.kind === "pulse") {
          if (!p.target || p.target.hp <= 0) {
            this.projectiles.splice(i, 1);
            continue;
          }
          const dx = p.target.x - p.x;
          const dy = p.target.y - p.y;
          const dist = Math.hypot(dx, dy);
          const step = p.speed * dt;
          if (step >= dist) {
            this.damageEnemy(p.target, p.dmg, p.tower, false, 1.0);
            this.projectiles.splice(i, 1);
          } else {
            p.x += (dx / dist) * step;
            p.y += (dy / dist) * step;
          }
        } else if (p.kind === "mortar") {
          const dx = p.tx - p.x;
          const dy = p.ty - p.y;
          const dist = Math.hypot(dx, dy);
          const step = p.speed * dt;
          if (step >= dist) {
            this.rings.push({ x: p.tx, y: p.ty, r: 8, maxR: p.splash, color: "#ffb703", life: 0.28, maxLife: 0.28, width: 4 });
            this.spawnBurst(p.tx, p.ty, "#ffb703", 14);
            this.shake(0.12, 3);
            for (const e of [...this.enemies]) {
              const d = Math.hypot(e.x - p.tx, e.y - p.ty);
              if (d <= p.splash + e.radius) {
                const falloff = Math.max(0.55, 1 - d / (p.splash * 1.4));
                this.damageEnemy(e, p.dmg * falloff, p.tower, true, 1.0);
              }
            }
            this.projectiles.splice(i, 1);
          } else {
            p.x += (dx / dist) * step;
            p.y += (dy / dist) * step;
          }
        }
      }

      // VFX timers
      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }
      for (let i = this.rings.length - 1; i >= 0; i--) {
        const r = this.rings[i];
        r.life -= dt;
        const pct = 1 - Math.max(0, r.life / r.maxLife);
        r.r = r.maxR * pct;
        if (r.life <= 0) this.rings.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatTexts.length - 1; i >= 0; i--) {
        const ft = this.floatTexts[i];
        ft.y -= 28 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatTexts.splice(i, 1);
      }

      // Wave completion check
      if (this.waveActive && this.spawnQueue.length === 0 && this.enemies.length === 0) {
        this.waveActive = false;
        const waveClearBonus = 18 + this.wave * 3;
        this.gold += waveClearBonus;
        Audio.playSfx("gold");
        this.floatTexts.push({
          x: 480, y: 80, text: "WAVE " + this.wave + " CLEARED +" + waveClearBonus + "c",
          color: "#00f5ff", life: 1.6, maxLife: 1.6
        });
        this.recordProgress();
        if (this.selectedMode !== "endless" && this.wave >= 30) {
          this.finishMatch(true);
          return;
        }
        this.updateWavePreview();
      }

      this.updateHud();
    }

    pickTarget(tower, range) {
      let best = null;
      for (const e of this.enemies) {
        if (e.hp <= 0) continue;
        const d = Math.hypot(e.x - tower.x, e.y - tower.y);
        if (d > range) continue;
        if (!best) { best = e; continue; }
        if (tower.targetMode === "first" && e.progress > best.progress) best = e;
        else if (tower.targetMode === "strongest" && (e.hp + e.shield) > (best.hp + best.shield)) best = e;
        else if (tower.targetMode === "closest" && d < Math.hypot(best.x - tower.x, best.y - tower.y)) best = e;
      }
      return best;
    }

    damageEnemy(enemy, rawDmg, tower, isAoE, shieldMult) {
      if (!enemy || enemy.hp <= 0) return;
      // Stealth evasion when phased and not slowed/stunned
      const isPhased = enemy.stealth && Math.sin(enemy.phaseTimer * 3.1) > 0.35 && enemy.slowTimer <= 0 && enemy.stunTimer <= 0;
      if (isPhased && !isAoE && Math.random() < 0.35) {
        this.floatTexts.push({ x: enemy.x, y: enemy.y - 12, text: "PHASE", color: "#a855f7", life: 0.55, maxLife: 0.55 });
        return;
      }

      let dmg = Math.round(rawDmg);
      enemy.hitFlash = 0.1;
      this.totalDamage += dmg;

      if (enemy.shield > 0) {
        const shieldDmg = Math.round(dmg * (shieldMult || 1));
        if (enemy.shield >= shieldDmg) {
          enemy.shield -= shieldDmg;
          dmg = 0;
        } else {
          const leftoverRatio = 1 - enemy.shield / shieldDmg;
          enemy.shield = 0;
          dmg = Math.round(dmg * leftoverRatio);
        }
      }
      enemy.hp -= dmg;

      if (Math.random() < 0.45 || enemy.isBoss) {
        this.floatTexts.push({
          x: enemy.x + (Math.random() - 0.5) * 14,
          y: enemy.y - enemy.radius,
          text: String(Math.round(rawDmg)),
          color: enemy.shield > 0 ? "#60a5fa" : "#ffffff",
          life: 0.55,
          maxLife: 0.55
        });
      }
      this.spawnBurst(enemy.x, enemy.y, enemy.color, 4);

      if (enemy.hp <= 0) {
        const idx = this.enemies.indexOf(enemy);
        if (idx !== -1) this.enemies.splice(idx, 1);
        this.kills += 1;
        if (tower) tower.kills += 1;
        const mult = this.modifier && this.modifier.bountyMult ? this.modifier.bountyMult : 1;
        const reward = Math.round(enemy.reward * mult);
        this.gold += reward;
        Audio.playSfx("gold");
        this.spawnBurst(enemy.x, enemy.y, enemy.color, enemy.isBoss ? 28 : 11);
        this.floatTexts.push({ x: enemy.x, y: enemy.y - 10, text: "+" + reward + "c", color: "#ffb703", life: 0.75, maxLife: 0.75 });

        if (enemy.splits) {
          for (let s = 0; s < 2; s++) {
            const offset = { x: enemy.x + (s === 0 ? -10 : 10), y: enemy.y + (s === 0 ? -6 : 6) };
            this.spawnEnemy("sprinter", enemy.pathIdx, offset, enemy.segIdx, true);
          }
        }
      }
    }

    spawnBurst(x, y, color, count) {
      for (let i = 0; i < count; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 145;
        this.particles.push({
          x, y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          color,
          size: 2 + Math.random() * 2.5,
          life: 0.25 + Math.random() * 0.25,
          maxLife: 0.5
        });
      }
    }

    recordProgress(won) {
      const rec = this.save.maps[this.map.id] || { bestWave: 0, stars: 0 };
      rec.bestWave = Math.max(rec.bestWave, this.wave);
      if (won) {
        const stars = this.lives >= 18 ? 3 : this.lives >= 10 ? 2 : 1;
        rec.stars = Math.max(rec.stars, stars);
      }
      this.save.maps[this.map.id] = rec;
      if (this.selectedMode === "daily") {
        const d = this.dailyConfig.date;
        this.save.daily[d] = Math.max(this.save.daily[d] || 0, this.wave);
      }
      writeSave(this.save);
    }

    finishMatch(won) {
      this.state = won ? "victory" : "gameover";
      this.recordProgress(won);
      Audio.playSfx(won ? "victory" : "gameover");

      this.el.endEyebrow.textContent = won ? "CIRCUIT SECURED" : "CRITICAL FAILURE";
      this.el.endTitle.textContent = won ? "VICTORY — 30 WAVES CLEARED" : "DATA CORE BREACHED";
      const stars = won ? (this.lives >= 18 ? 3 : this.lives >= 10 ? 2 : 1) : 0;
      this.el.endStars.textContent = won ? ("★".repeat(stars) + "☆".repeat(3 - stars)) : "";
      this.el.endStats.innerHTML =
        '<div>MAP <b>' + this.map.name + '</b></div>' +
        '<div>WAVE REACHED <b>' + this.wave + '</b></div>' +
        '<div>ENEMIES CLEARED <b>' + this.kills + '</b></div>' +
        '<div>TOTAL DAMAGE <b>' + Math.round(this.totalDamage).toLocaleString() + '</b></div>';
      this.el.btnEndlessContinue.classList.toggle("hidden", !won);
      this.el.overlayEnd.classList.remove("hidden");
    }

    render() {
      const ctx = this.ctx;
      const W = this.canvas.width;
      const H = this.canvas.height;
      ctx.save();

      if (this.shakeTime > 0) {
        const ox = (Math.random() - 0.5) * this.shakeMag * 2;
        const oy = (Math.random() - 0.5) * this.shakeMag * 2;
        ctx.translate(ox, oy);
      }

      // Synthwave dark grid background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, "#080d1d");
      bgGrad.addColorStop(1, "#050711");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      // Grid tiles
      for (let y = 0; y < GRID_H; y++) {
        for (let x = 0; x < GRID_W; x++) {
          const isPath = this.pathTiles.has(x + "," + y);
          ctx.fillStyle = isPath ? "rgba(17, 29, 58, 0.7)" : "rgba(11, 17, 34, 0.55)";
          ctx.fillRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
          ctx.strokeStyle = isPath ? "rgba(0, 245, 255, 0.14)" : "rgba(32, 48, 87, 0.28)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x * TILE + 1, y * TILE + 1, TILE - 2, TILE - 2);
        }
      }

      // Glowing circuit paths
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const poly of this.pathPixelPolys) {
        // Outer glow
        ctx.strokeStyle = this.map.accent;
        ctx.globalAlpha = 0.18;
        ctx.lineWidth = 30;
        ctx.beginPath();
        poly.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
        ctx.stroke();

        // Inner lane
        ctx.strokeStyle = "#0b142a";
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = 22;
        ctx.stroke();

        // Animated neon flow dashes
        ctx.strokeStyle = this.map.accent;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([12, 16]);
        ctx.lineDashOffset = -this.clock * 46;
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        // Spawn portal & Data Core markers
        const start = poly[0];
        const end = poly[poly.length - 1];
        this.drawNodeMarker(ctx, start.x, start.y, "#ff2a85", "IN");
        this.drawNodeMarker(ctx, end.x, end.y, "#00f5ff", "CORE");
      }

      // Overclock beacon aura links
      for (const t of this.towers) {
        if (t.type !== "beacon") continue;
        const st = TOWERS.beacon.tiers[t.tier];
        ctx.save();
        ctx.strokeStyle = "rgba(57, 255, 20, 0.16)";
        ctx.fillStyle = "rgba(57, 255, 20, 0.04)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(t.x, t.y, st.range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (const other of this.towers) {
          if (other.type === "beacon") continue;
          if (Math.hypot(other.x - t.x, other.y - t.y) <= st.range) {
            ctx.strokeStyle = "rgba(57, 255, 20, 0.45)";
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(t.x, t.y);
            ctx.lineTo(other.x, other.y);
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Hover placement preview + range circle
      if (this.state === "playing" && this.hoverTile && this.placingType) {
        const { gx, gy } = this.hoverTile;
        const def = TOWERS[this.placingType];
        const st = def.tiers[0];
        const valid = !this.pathTiles.has(gx + "," + gy) && !this.getTowerAt(gx, gy) && this.gold >= st.cost;
        const cx = (gx + 0.5) * TILE;
        const cy = (gy + 0.5) * TILE;

        ctx.save();
        ctx.fillStyle = valid ? "rgba(0, 245, 255, 0.1)" : "rgba(255, 42, 133, 0.12)";
        ctx.strokeStyle = valid ? def.color : "#ff2a85";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, st.range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = valid ? "rgba(0, 245, 255, 0.25)" : "rgba(255, 42, 133, 0.3)";
        ctx.fillRect(gx * TILE + 3, gy * TILE + 3, TILE - 6, TILE - 6);
        ctx.restore();
      }

      // Selected tower range circle
      if (this.selectedTower) {
        const t = this.selectedTower;
        const def = TOWERS[t.type];
        const buffs = this.getTowerBuffs(t);
        const range = def.tiers[t.tier].range * buffs.rangeMult;
        ctx.save();
        ctx.fillStyle = "rgba(0, 245, 255, 0.08)";
        ctx.strokeStyle = def.color;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(t.x, t.y, range, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Draw towers
      for (const t of this.towers) this.drawTower(ctx, t);

      // Draw enemies
      for (const e of this.enemies) this.drawEnemy(ctx, e);

      // Draw projectiles
      for (const p of this.projectiles) {
        ctx.save();
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.kind === "mortar" ? 6 : 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Draw beams & lightning
      for (const b of this.beams) {
        const alpha = Math.max(0, b.life / b.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.strokeStyle = b.color;
        ctx.shadowColor = b.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = b.width;
        ctx.beginPath();
        if (b.jagged) {
          ctx.moveTo(b.x1, b.y1);
          const segs = 5;
          for (let s = 1; s < segs; s++) {
            const f = s / segs;
            const jx = b.x1 + (b.x2 - b.x1) * f + (Math.random() - 0.5) * 14;
            const jy = b.y1 + (b.y2 - b.y1) * f + (Math.random() - 0.5) * 14;
            ctx.lineTo(jx, jy);
          }
          ctx.lineTo(b.x2, b.y2);
        } else {
          ctx.moveTo(b.x1, b.y1);
          ctx.lineTo(b.x2, b.y2);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Draw rings
      for (const r of this.rings) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.life / r.maxLife);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = r.width;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const pt of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
        ctx.restore();
      }

      // Floating numbers
      ctx.font = "800 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const ft of this.floatTexts) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
    }

    drawNodeMarker(ctx, x, y, color, label) {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = "rgba(7, 10, 20, 0.88)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = "800 9px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x, y);
      ctx.restore();
    }

    drawTower(ctx, t) {
      const def = TOWERS[t.type];
      ctx.save();
      ctx.translate(t.x, t.y);

      // Base octagon
      ctx.fillStyle = "#0e1730";
      ctx.strokeStyle = def.color;
      ctx.lineWidth = this.selectedTower === t ? 3 : 2;
      ctx.shadowColor = def.color;
      ctx.shadowBlur = 10 + t.pulseAnim * 10;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const r = 20;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Turret head
      ctx.shadowBlur = 0;
      ctx.rotate(t.angle);
      ctx.fillStyle = def.color;
      if (t.type === "pulse") {
        ctx.fillRect(0, -4, 18, 8);
        ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      } else if (t.type === "rail") {
        ctx.fillRect(-4, -3, 25, 6);
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(6, -1.2, 16, 2.4);
      } else if (t.type === "cryo") {
        ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.stroke();
      } else if (t.type === "tesla") {
        ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#e9d5ff"; ctx.lineWidth = 2;
        ctx.strokeRect(-9, -9, 18, 18);
      } else if (t.type === "mortar") {
        ctx.fillRect(-6, -7, 20, 14);
        ctx.fillStyle = "#070a14";
        ctx.beginPath(); ctx.arc(8, 0, 4, 0, Math.PI * 2); ctx.fill();
      } else if (t.type === "beacon") {
        ctx.beginPath();
        ctx.moveTo(0, -11); ctx.lineTo(10, 0); ctx.lineTo(0, 11); ctx.lineTo(-10, 0);
        ctx.closePath(); ctx.fill();
      }
      ctx.rotate(-t.angle);

      // Tier pips
      for (let i = 0; i <= t.tier; i++) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(-10 + i * 7, 13, 5, 3);
      }
      ctx.restore();
    }

    drawEnemy(ctx, e) {
      ctx.save();
      const isPhased = e.stealth && Math.sin(e.phaseTimer * 3.1) > 0.35 && e.slowTimer <= 0 && e.stunTimer <= 0;
      ctx.globalAlpha = isPhased ? 0.38 : 1;
      ctx.translate(e.x, e.y);

      ctx.fillStyle = e.hitFlash > 0 ? "#ffffff" : e.color;
      ctx.shadowColor = e.color;
      ctx.shadowBlur = e.isBoss ? 18 : 10;

      const r = e.radius;
      ctx.beginPath();
      if (e.shape === "diamond") {
        ctx.moveTo(0, -r); ctx.lineTo(r, 0); ctx.lineTo(0, r); ctx.lineTo(-r, 0);
      } else if (e.shape === "hex" || e.shape === "boss") {
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
      } else if (e.shape === "chevron") {
        ctx.moveTo(r, 0); ctx.lineTo(-r, -r * 0.8); ctx.lineTo(-r * 0.4, 0); ctx.lineTo(-r, r * 0.8);
      } else if (e.shape === "triangle") {
        ctx.moveTo(0, -r); ctx.lineTo(r, r * 0.85); ctx.lineTo(-r, r * 0.85);
      } else {
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
      }
      ctx.closePath();
      ctx.fill();

      // Shield ring
      if (e.shield > 0) {
        ctx.strokeStyle = "#60a5fa";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Slow / stun ring
      if (e.stunTimer > 0) {
        ctx.strokeStyle = "#e9d5ff";
        ctx.lineWidth = 2;
        ctx.strokeRect(-r - 4, -r - 4, (r + 4) * 2, (r + 4) * 2);
      } else if (e.slowTimer > 0) {
        ctx.strokeStyle = "#93c5fd";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, r + 2, 0, Math.PI * 2);
        ctx.stroke();
      }

      // HP bar
      ctx.shadowBlur = 0;
      const bw = Math.max(24, r * 2.2);
      const bx = -bw / 2;
      const by = -r - 11;
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(bx, by, bw, 4);
      ctx.fillStyle = e.isBoss ? "#ff2a85" : "#39ff14";
      ctx.fillRect(bx, by, bw * Math.max(0, e.hp / e.maxHp), 4);
      if (e.maxShield > 0 && e.shield > 0) {
        ctx.fillStyle = "#60a5fa";
        ctx.fillRect(bx, by - 3, bw * Math.max(0, e.shield / e.maxShield), 2.5);
      }

      ctx.restore();
    }
  }

  window.addEventListener("DOMContentLoaded", () => {
    new NeonTowerDefense();
  });
})();
