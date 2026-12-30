// Neon Billiards 8-Ball — CC0 Audio Manager (Calypso Arcade)
(function () {
  const SFX_FILES = {
    break: "assets/audio/break.ogg",
    clack: "assets/audio/clack.ogg",
    pocket: "assets/audio/pocket.ogg",
    foul: "assets/audio/foul.ogg",
    ui_click: "assets/audio/ui_click.ogg",
    ui_confirm: "assets/audio/ui_confirm.ogg",
    victory: "assets/audio/victory.ogg",
    gameover: "assets/audio/gameover.ogg",
    unlock: "assets/audio/unlock.ogg"
  };

  let muted = false;
  let music = null;
  let started = false;
  const pools = {};

  function init() {
    if (started) return;
    started = true;
    music = new Audio("assets/audio/music.ogg");
    music.loop = true;
    music.volume = 0.34;
    for (const [k, src] of Object.entries(SFX_FILES)) {
      pools[k] = [new Audio(src), new Audio(src), new Audio(src)];
      pools[k].forEach((a) => { a.preload = "auto"; });
    }
    if (!muted) {
      music.play().catch(() => {});
    }
  }

  function play(name, vol = 0.75) {
    if (muted) return;
    if (!started) init();
    const list = pools[name];
    if (!list) return;
    const a = list.find((x) => x.paused || x.ended) || list[0];
    try {
      a.currentTime = 0;
      a.volume = Math.max(0.05, Math.min(1, vol));
      a.play().catch(() => {});
    } catch (_) {}
  }

  function setMuted(m) {
    muted = !!m;
    if (music) {
      if (muted) music.pause();
      else music.play().catch(() => {});
    }
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function isMuted() {
    return muted;
  }

  window.BilliardsAudio = { init, play, setMuted, toggleMute, isMuted };
})();
