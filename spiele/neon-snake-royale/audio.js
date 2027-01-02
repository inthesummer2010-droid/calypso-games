// Calypso Arcade — Neon Snake Royale Audio Manager (100% local CC0 .ogg)
(function () {
  const TRACKS = {
    menu: "audio/bgm_menu.ogg",
    play: "audio/bgm_play.ogg",
    blitz: "audio/bgm_blitz.ogg"
  };

  const SFX_FILES = {
    orb: "audio/sfx_orb.ogg",
    big_orb: "audio/sfx_big_orb.ogg",
    powerup: "audio/sfx_powerup.ogg",
    boost: "audio/sfx_boost.ogg",
    kill: "audio/sfx_kill.ogg",
    die: "audio/sfx_die.ogg",
    win: "audio/sfx_win.ogg",
    click: "audio/sfx_click.ogg",
    unlock: "audio/sfx_unlock.ogg",
    storm: "audio/sfx_storm.ogg"
  };

  class SoundManager {
    constructor() {
      this.muted = localStorage.getItem("nsr_muted") === "1";
      this.unlocked = false;
      this.currentBgmKey = null;
      this.bgmElements = {};
      this.sfxPools = {};
      this.lastPlayTime = {};

      for (const [k, src] of Object.entries(TRACKS)) {
        const a = new Audio(src);
        a.loop = true;
        a.volume = 0.28;
        a.preload = "auto";
        this.bgmElements[k] = a;
      }

      for (const [k, src] of Object.entries(SFX_FILES)) {
        const pool = [];
        for (let i = 0; i < 3; i++) {
          const a = new Audio(src);
          a.preload = "auto";
          a.volume = k === "orb" ? 0.24 : 0.42;
          pool.push(a);
        }
        this.sfxPools[k] = { pool, idx: 0 };
      }
    }

    unlock() {
      if (this.unlocked) return;
      this.unlocked = true;
      if (!this.muted && this.currentBgmKey) {
        this.playBgm(this.currentBgmKey);
      }
    }

    setMuted(flag) {
      this.muted = !!flag;
      localStorage.setItem("nsr_muted", this.muted ? "1" : "0");
      for (const a of Object.values(this.bgmElements)) {
        if (this.muted) {
          a.pause();
        }
      }
      if (!this.muted && this.unlocked && this.currentBgmKey) {
        const cur = this.bgmElements[this.currentBgmKey];
        if (cur) cur.play().catch(() => {});
      }
    }

    toggleMute() {
      this.setMuted(!this.muted);
      return this.muted;
    }

    playBgm(key) {
      if (this.currentBgmKey === key) {
        const cur = this.bgmElements[key];
        if (cur && !this.muted && this.unlocked && cur.paused) {
          cur.play().catch(() => {});
        }
        return;
      }
      for (const [k, a] of Object.entries(this.bgmElements)) {
        if (k !== key) {
          a.pause();
          a.currentTime = 0;
        }
      }
      this.currentBgmKey = key;
      if (!this.muted && this.unlocked && this.bgmElements[key]) {
        this.bgmElements[key].play().catch(() => {});
      }
    }

    playSfx(key, cooldownMs = 50) {
      if (this.muted || !this.unlocked) return;
      const now = performance.now();
      if (this.lastPlayTime[key] && now - this.lastPlayTime[key] < cooldownMs) return;
      this.lastPlayTime[key] = now;
      const entry = this.sfxPools[key];
      if (!entry) return;
      const a = entry.pool[entry.idx];
      entry.idx = (entry.idx + 1) % entry.pool.length;
      try {
        a.currentTime = 0;
        a.play().catch(() => {});
      } catch (_) {}
    }
  }

  window.NSRAudio = new SoundManager();
})();
