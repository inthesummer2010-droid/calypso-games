(() => {
  const SFX_MAP = {
    pulse: "assets/audio/sfx_pulse.ogg",
    rail: "assets/audio/sfx_rail.ogg",
    cryo: "assets/audio/sfx_cryo.ogg",
    tesla: "assets/audio/sfx_tesla.ogg",
    mortar: "assets/audio/sfx_mortar.ogg",
    emp: "assets/audio/sfx_emp.ogg",
    gold: "assets/audio/sfx_gold.ogg",
    upgrade: "assets/audio/sfx_upgrade.ogg",
    boss: "assets/audio/sfx_boss.ogg",
    click: "assets/audio/sfx_click.ogg",
    error: "assets/audio/sfx_error.ogg",
    victory: "assets/audio/sfx_victory.ogg",
    gameover: "assets/audio/sfx_gameover.ogg"
  };

  const MUSIC_MAP = {
    normal: "assets/audio/music_td.ogg",
    boss: "assets/audio/music_boss.ogg"
  };

  class AudioManager {
    constructor() {
      this.muted = false;
      this.unlocked = false;
      this.pools = {};
      this.lastPlay = {};
      this.music = {};
      this.currentTrack = null;

      for (const [key, src] of Object.entries(SFX_MAP)) {
        this.pools[key] = [];
        for (let i = 0; i < 4; i++) {
          const a = new Audio(src);
          a.preload = "auto";
          a.volume = key === "pulse" || key === "gold" ? 0.28 : 0.42;
          this.pools[key].push(a);
        }
      }
      for (const [key, src] of Object.entries(MUSIC_MAP)) {
        const a = new Audio(src);
        a.loop = true;
        a.preload = "auto";
        a.volume = 0.22;
        this.music[key] = a;
      }
    }

    unlock() {
      if (this.unlocked) return;
      this.unlocked = true;
      if (!this.muted && this.currentTrack) {
        const tr = this.music[this.currentTrack];
        if (tr) tr.play().catch(() => {});
      }
    }

    setMuted(m) {
      this.muted = !!m;
      for (const tr of Object.values(this.music)) {
        tr.muted = this.muted;
        if (this.muted) tr.pause();
      }
      if (!this.muted && this.unlocked && this.currentTrack) {
        const tr = this.music[this.currentTrack];
        if (tr) tr.play().catch(() => {});
      }
    }

    playMusic(track) {
      if (this.currentTrack === track) return;
      for (const [k, tr] of Object.entries(this.music)) {
        if (k !== track) {
          tr.pause();
          tr.currentTime = 0;
        }
      }
      this.currentTrack = track;
      if (!this.muted && this.unlocked && this.music[track]) {
        this.music[track].play().catch(() => {});
      }
    }

    playSfx(key) {
      if (this.muted || !this.pools[key]) return;
      const now = performance.now();
      const cooldown = key === "pulse" ? 65 : key === "gold" ? 80 : 45;
      if (this.lastPlay[key] && now - this.lastPlay[key] < cooldown) return;
      this.lastPlay[key] = now;
      const pool = this.pools[key];
      const audio = pool.find((a) => a.paused || a.ended) || pool[0];
      try {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      } catch (_) {}
    }
  }

  window.TDAudio = new AudioManager();
})();
