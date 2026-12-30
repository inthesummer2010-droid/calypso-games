// CC0 Audio Manager for Neon Monster Truck Stunt
class AudioManager {
  constructor() {
    this.muted = localStorage.getItem("nmts_muted") === "1";
    this.unlocked = false;
    this.music = {
      main: this._makeAudio("audio/music_main.ogg", true, 0.34),
      menu: this._makeAudio("audio/music_menu.ogg", true, 0.30),
    };
    this.currentMusic = null;
    this.sfxFiles = {
      nitro: "audio/sfx_nitro.ogg",
      jump: "audio/sfx_jump.ogg",
      crush: "audio/sfx_crush.ogg",
      impact: "audio/sfx_impact.ogg",
      skid: "audio/sfx_skid.ogg",
      flip: "audio/sfx_flip.ogg",
      coin: "audio/sfx_coin.ogg",
      powerup: "audio/sfx_powerup.ogg",
      victory: "audio/sfx_victory.ogg",
      gameover: "audio/sfx_gameover.ogg",
      click: "audio/sfx_click.ogg",
      confirm: "audio/sfx_confirm.ogg",
      unlock: "audio/sfx_unlock.ogg",
      countdown: "audio/sfx_countdown.ogg",
    };
    this.pools = {};
    for (const [key, src] of Object.entries(this.sfxFiles)) {
      this.pools[key] = [
        this._makeAudio(src, false, 0.52),
        this._makeAudio(src, false, 0.52),
      ];
    }
    this.lastPlayed = {};
  }

  _makeAudio(src, loop, volume) {
    const a = new Audio(src);
    a.loop = loop;
    a.volume = volume;
    a.preload = "auto";
    return a;
  }

  unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    if (!this.muted && this.currentMusic) {
      this.currentMusic.play().catch(() => {});
    }
  }

  playMusic(name) {
    const next = this.music[name] || null;
    if (this.currentMusic === next) {
      if (!this.muted && this.unlocked && next && next.paused) {
        next.play().catch(() => {});
      }
      return;
    }
    if (this.currentMusic) {
      this.currentMusic.pause();
      this.currentMusic.currentTime = 0;
    }
    this.currentMusic = next;
    if (!this.muted && this.unlocked && next) {
      next.play().catch(() => {});
    }
  }

  play(name, volume = 0.52, rate = 1.0, minGapMs = 45) {
    if (this.muted || !this.pools[name]) return;
    const now = performance.now();
    if (this.lastPlayed[name] && now - this.lastPlayed[name] < minGapMs) return;
    this.lastPlayed[name] = now;
    const pool = this.pools[name];
    let inst = pool.find((a) => a.paused || a.ended) || pool[0];
    try {
      inst.currentTime = 0;
      inst.volume = Math.max(0, Math.min(1, volume));
      inst.playbackRate = Math.max(0.65, Math.min(1.65, rate));
      inst.play().catch(() => {});
    } catch (_) {}
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem("nmts_muted", this.muted ? "1" : "0");
    if (this.currentMusic) {
      if (this.muted) this.currentMusic.pause();
      else if (this.unlocked) this.currentMusic.play().catch(() => {});
    }
    return this.muted;
  }
}

window.AUDIO = new AudioManager();
