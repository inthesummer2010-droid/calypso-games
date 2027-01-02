// CC0 Audio Manager for Neon Rhythm Drums (8 bundled CC0 tracks + SFX)
(function () {
  class RhythmAudio {
    constructor() {
      this.muted = false;
      this.music = null;
      this.sfxPaths = {
        perfect: "assets/audio/hit_perfect.ogg",
        great: "assets/audio/hit_great.ogg",
        good: "assets/audio/hit_good.ogg",
        miss: "assets/audio/hit_miss.ogg",
        fever: "assets/audio/fever_on.ogg",
        click: "assets/audio/ui_click.ogg",
        clear: "assets/audio/rank_clear.ogg"
      };
      this.sfxPool = {};
      this.unlocked = false;
    }

    unlock() {
      if (this.unlocked) return;
      this.unlocked = true;
      for (const [k, src] of Object.entries(this.sfxPaths)) {
        this.sfxPool[k] = [];
        for (let i = 0; i < 4; i++) {
          const a = new Audio(src);
          a.volume = 0.55;
          a.preload = "auto";
          this.sfxPool[k].push(a);
        }
      }
    }

    startTrack(src) {
      this.unlock();
      this.stopTrack();
      const a = new Audio(src);
      a.loop = false;
      a.volume = 0.65;
      a.muted = this.muted;
      a.preload = "auto";
      this.music = a;
      a.play().catch(() => {});
      return a;
    }

    pauseTrack() {
      if (this.music && !this.music.paused) this.music.pause();
    }

    resumeTrack() {
      if (this.music && this.music.paused) {
        this.music.muted = this.muted;
        this.music.play().catch(() => {});
      }
    }

    stopTrack() {
      if (this.music) {
        this.music.pause();
        this.music.currentTime = 0;
        this.music = null;
      }
    }

    playSfx(name, vol = 0.52) {
      if (this.muted) return;
      this.unlock();
      const pool = this.sfxPool[name];
      if (!pool || !pool.length) return;
      const a = pool.find((el) => el.paused || el.ended) || pool[0];
      a.currentTime = 0;
      a.volume = vol;
      a.play().catch(() => {});
    }

    toggleMute() {
      this.muted = !this.muted;
      if (this.music) this.music.muted = this.muted;
      return this.muted;
    }
  }

  window.RhythmAudio = new RhythmAudio();
})();
