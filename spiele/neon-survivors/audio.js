(() => {
  "use strict";

  class NeonAudio {
    constructor() {
      this.muted = false;
      this.unlocked = false;
      this.ctx = null;
      this.bgm = null;
      this.sfxBuffers = {};
      this.sfxLastPlay = {};
      this.sfxFiles = {
        laser: "assets/audio/laser.ogg",
        hit: "assets/audio/hit.ogg",
        xp: "assets/audio/xp.ogg",
        levelup: "assets/audio/levelup.ogg",
        boss_clear: "assets/audio/boss_clear.ogg",
        explosion: "assets/audio/explosion.ogg",
        gameover: "assets/audio/gameover.ogg",
        click: "assets/audio/click.ogg",
      };
      this._initBgm();
    }

    _initBgm() {
      try {
        const audio = new Audio("assets/audio/bgm.ogg");
        audio.loop = true;
        audio.volume = 0.34;
        audio.preload = "auto";
        this.bgm = audio;
      } catch (_) {
        this.bgm = null;
      }
    }

    unlock() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) {
          try { this.ctx = new AC(); } catch (_) { this.ctx = null; }
        }
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      if (!this.unlocked) {
        this.unlocked = true;
        this._preloadSfx();
      }
      if (!this.muted) this.startBgm();
    }

    _preloadSfx() {
      if (!this.ctx) return;
      for (const [key, url] of Object.entries(this.sfxFiles)) {
        fetch(url)
          .then((r) => (r.ok ? r.arrayBuffer() : null))
          .then((buf) => (buf && this.ctx ? this.ctx.decodeAudioData(buf) : null))
          .then((decoded) => { if (decoded) this.sfxBuffers[key] = decoded; })
          .catch(() => {});
      }
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.bgm) {
        if (this.muted) this.bgm.pause();
        else if (this.unlocked) this.bgm.play().catch(() => {});
      }
    }

    startBgm() {
      if (this.muted || !this.bgm) return;
      this.bgm.play().catch(() => {});
    }

    play(name, vol = 0.35, minGapMs = 45) {
      if (this.muted) return;
      const now = performance.now();
      if (now - (this.sfxLastPlay[name] || 0) < minGapMs) return;
      this.sfxLastPlay[name] = now;

      if (this.ctx && this.sfxBuffers[name]) {
        try {
          const src = this.ctx.createBufferSource();
          const gain = this.ctx.createGain();
          src.buffer = this.sfxBuffers[name];
          gain.gain.value = vol;
          src.connect(gain);
          gain.connect(this.ctx.destination);
          src.start(0);
          return;
        } catch (_) {}
      }
      this._playFallback(name, vol);
    }

    _playFallback(name, vol) {
      if (!this.ctx) return;
      try {
        const t = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        if (name === "laser") {
          osc.type = "sawtooth";
          osc.frequency.setValueAtTime(760, t);
          osc.frequency.exponentialRampToValueAtTime(220, t + 0.08);
          gain.gain.setValueAtTime(vol * 0.28, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
          osc.start(t); osc.stop(t + 0.09);
        } else if (name === "xp") {
          osc.type = "triangle";
          osc.frequency.setValueAtTime(640, t);
          osc.frequency.exponentialRampToValueAtTime(1180, t + 0.07);
          gain.gain.setValueAtTime(vol * 0.25, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
          osc.start(t); osc.stop(t + 0.08);
        } else if (name === "levelup" || name === "boss_clear") {
          osc.type = "square";
          osc.frequency.setValueAtTime(440, t);
          osc.frequency.setValueAtTime(554, t + 0.07);
          osc.frequency.setValueAtTime(659, t + 0.14);
          osc.frequency.setValueAtTime(880, t + 0.21);
          gain.gain.setValueAtTime(vol * 0.22, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
          osc.start(t); osc.stop(t + 0.35);
        } else {
          osc.type = "sine";
          osc.frequency.setValueAtTime(320, t);
          osc.frequency.exponentialRampToValueAtTime(110, t + 0.08);
          gain.gain.setValueAtTime(vol * 0.22, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
          osc.start(t); osc.stop(t + 0.09);
        }
      } catch (_) {}
    }
  }

  window.NeonAudio = NeonAudio;
})();
