// Neon Monster Truck Stunt - 60fps 2D Spring-Damper Physics Stunt Racer
(function () {
  const { TRUCKS, COURSE_DEFS, getTodaySeed, getCourseTrack, getEndlessTrack, getDailyTrack } = window.NMTS_DATA;
  const AUDIO = window.AUDIO;

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI elements
  const hud = document.getElementById("hud");
  const hudScore = document.getElementById("hudScore");
  const hudCombo = document.getElementById("hudCombo");
  const hudDist = document.getElementById("hudDist");
  const hudTime = document.getElementById("hudTime");
  const hudModeLabel = document.getElementById("hudModeLabel");
  const nitroFill = document.getElementById("nitroFill");
  const progressWrap = document.getElementById("progressWrap");
  const progressFill = document.getElementById("progressFill");
  const stuntBanner = document.getElementById("stuntBanner");

  const menuOverlay = document.getElementById("menuOverlay");
  const coursesOverlay = document.getElementById("coursesOverlay");
  const garageOverlay = document.getElementById("garageOverlay");
  const pauseOverlay = document.getElementById("pauseOverlay");
  const resultOverlay = document.getElementById("resultOverlay");

  const menuStars = document.getElementById("menuStars");
  const menuCredits = document.getElementById("menuCredits");
  const menuEndless = document.getElementById("menuEndless");
  const dailyDateTag = document.getElementById("dailyDateTag");
  const courseGrid = document.getElementById("courseGrid");
  const truckGrid = document.getElementById("truckGrid");
  const garageCredits = document.getElementById("garageCredits");

  const btnMute = document.getElementById("btnMute");

  // Save data
  const SAVE_KEY = "nmts_save_v1";
  let save = loadSave();

  function loadSave() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          credits: parsed.credits || 0,
          selectedTruck: parsed.selectedTruck || "titan6",
          unlockedTrucks: Array.isArray(parsed.unlockedTrucks) ? parsed.unlockedTrucks : ["titan6"],
          courseStars: parsed.courseStars || {},
          courseBestScore: parsed.courseBestScore || {},
          endlessBestDist: parsed.endlessBestDist || 0,
          dailyBest: parsed.dailyBest || {},
        };
      }
    } catch (_) {}
    return {
      credits: 0,
      selectedTruck: "titan6",
      unlockedTrucks: ["titan6"],
      courseStars: {},
      courseBestScore: {},
      endlessBestDist: 0,
      dailyBest: {},
    };
  }

  function persistSave() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (_) {}
  }

  function getSelectedTruck() {
    return TRUCKS.find((t) => t.id === save.selectedTruck) || TRUCKS[0];
  }

  function totalStars() {
    return Object.values(save.courseStars).reduce((a, b) => a + (b || 0), 0);
  }

  // Input state
  const keys = { left: false, right: false, nitro: false };

  // Game state
  let state = "menu"; // menu | playing | paused | finished
  let track = null;
  let truckSpec = getSelectedTruck();
  let truck = null;
  let particles = [];
  let floatTexts = [];
  let cam = { x: 0, y: 0, shake: 0 };
  let run = {
    score: 0,
    combo: 1,
    comboTimer: 0,
    time: 0,
    dist: 0,
    flips: 0,
    crushed: 0,
    loopsCleared: 0,
    bannerTimer: 0,
  };
  let bgTime = 0;
  let lastTs = performance.now();

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resize);
  resize();

  function createTruckPhysics(spec, trk) {
    const startX = 160;
    const startY = trk.sampleY(startX) - spec.wheelRadius - 42;
    return {
      x: startX,
      y: startY,
      vx: 0,
      vy: 0,
      angle: 0,
      omega: 0,
      wheelSpin: 0,
      nitro: spec.nitroCapacity,
      nitroActive: false,
      rearComp: 0,
      frontComp: 0,
      rearGrounded: true,
      frontGrounded: true,
      airTime: 0,
      airRotAccum: 0,
      flipsThisJump: 0,
      wheelieTime: 0,
      upsideDownTime: 0,
      inLoop: null,
      loopTheta: 0,
      loopSpeed: 0,
      boostTimer: 0,
    };
  }

  function showBanner(text, color = "#ffee55") {
    stuntBanner.textContent = text;
    stuntBanner.style.color = color;
    stuntBanner.classList.add("show");
    run.bannerTimer = 1.45;
  }

  function addFloatText(x, y, text, color) {
    floatTexts.push({ x, y, text, color, life: 1.1, maxLife: 1.1 });
  }

  function spawnParticles(x, y, count, color, speedMin, speedMax, sizeMin, sizeMax, lifeMin, lifeMax) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        size: sizeMin + Math.random() * (sizeMax - sizeMin),
        color,
        life: lifeMin + Math.random() * (lifeMax - lifeMin),
        maxLife: lifeMax,
      });
    }
  }

  function awardStunt(label, basePoints, nitroRefill, color = "#ffee55") {
    run.combo = Math.min(12, run.combo + 1);
    run.comboTimer = 4.2;
    const pts = Math.round(basePoints * run.combo);
    run.score += pts;
    truck.nitro = Math.min(truckSpec.nitroCapacity, truck.nitro + nitroRefill);
    showBanner(label + " +" + pts, color);
    addFloatText(truck.x, truck.y - 68, label + " +" + pts, color);
    AUDIO.play("flip", 0.55, 0.95 + Math.min(0.5, run.combo * 0.06), 60);
  }

  function startRun(newTrack) {
    AUDIO.unlock();
    track = newTrack;
    truckSpec = getSelectedTruck();
    truck = createTruckPhysics(truckSpec, track);
    particles = [];
    floatTexts = [];
    run = {
      score: 0,
      combo: 1,
      comboTimer: 0,
      time: 0,
      dist: 0,
      flips: 0,
      crushed: 0,
      loopsCleared: 0,
      bannerTimer: 0,
    };
    cam.x = truck.x - window.innerWidth * 0.28;
    cam.y = truck.y - window.innerHeight * 0.58;
    cam.shake = 0;
    state = "playing";

    menuOverlay.classList.add("hidden");
    coursesOverlay.classList.add("hidden");
    garageOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    resultOverlay.classList.add("hidden");
    hud.classList.remove("hidden");

    hudModeLabel.textContent = track.label;
    progressWrap.style.display = track.endless ? "none" : "flex";
    stuntBanner.classList.remove("show");
    AUDIO.playMusic("main");
    AUDIO.play("countdown", 0.55, 1.0);
  }

  function restartRun() {
    if (!track) return;
    if (track.mode === "course") startRun(getCourseTrack(track.courseIndex));
    else if (track.mode === "daily") startRun(getDailyTrack());
    else startRun(getEndlessTrack());
  }

  function finishRun(completed, reason) {
    if (state === "finished") return;
    state = "finished";

    let stars = 0;
    if (completed && !track.endless) {
      stars = 1;
      if (run.score >= track.parScore * 0.7 || run.time <= track.parTime * 1.25) stars = 2;
      if (run.score >= track.parScore && run.time <= track.parTime * 1.1) stars = 3;
    }

    const distanceBonus = Math.floor(run.dist * 2);
    run.score += distanceBonus;
    const creditsEarned = Math.max(25, Math.floor(run.score / 22) + stars * 80);
    save.credits += creditsEarned;

    if (track.mode === "course") {
      const prevStars = save.courseStars[track.courseIndex] || 0;
      if (stars > prevStars) save.courseStars[track.courseIndex] = stars;
      const prevScore = save.courseBestScore[track.courseIndex] || 0;
      if (run.score > prevScore) save.courseBestScore[track.courseIndex] = run.score;
    } else if (track.mode === "endless") {
      if (run.dist > save.endlessBestDist) save.endlessBestDist = run.dist;
    } else if (track.mode === "daily") {
      const prev = save.dailyBest[track.dailyDate] || 0;
      if (run.score > prev) save.dailyBest[track.dailyDate] = run.score;
    }
    persistSave();

    AUDIO.play(completed ? "victory" : "gameover", 0.65, 1.0);

    document.getElementById("resultTag").textContent = completed ? "COURSE COMPLETE" : reason || "RUN ENDED";
    document.getElementById("resultTitle").textContent = completed ? "STUNT VICTORY!" : "TRUCK WRECKED!";
    document.getElementById("resultStars").textContent = track.endless
      ? "ENDLESS RUN"
      : "★".repeat(stars) + "☆".repeat(3 - stars);
    document.getElementById("resScore").textContent = run.score.toLocaleString();
    document.getElementById("resTime").textContent = run.time.toFixed(1) + "s";
    document.getElementById("resDist").textContent = run.dist + "m";
    document.getElementById("resFlips").textContent = String(run.flips);
    document.getElementById("resCrushed").textContent = String(run.crushed);
    document.getElementById("resCredits").textContent = "+" + creditsEarned + " CR";

    const nextBtn = document.getElementById("btnNextCourse");
    if (track.mode === "course" && track.courseIndex < COURSE_DEFS.length - 1 && completed) {
      nextBtn.classList.remove("hidden");
    } else {
      nextBtn.classList.add("hidden");
    }

    resultOverlay.classList.remove("hidden");
    updateMenuStats();
  }

  function updatePhysics(dt) {
    const t = truck;
    const spec = truckSpec;
    run.time += dt;

    if (run.comboTimer > 0) {
      run.comboTimer -= dt;
      if (run.comboTimer <= 0) run.combo = 1;
    }
    if (run.bannerTimer > 0) {
      run.bannerTimer -= dt;
      if (run.bannerTimer <= 0) stuntBanner.classList.remove("show");
    }

    // Loop-the-loop track following
    if (t.inLoop) {
      const lp = t.inLoop;
      t.loopSpeed = Math.max(580, t.loopSpeed + (keys.right ? 260 : 90) * dt + (keys.nitro && t.nitro > 0 ? 340 * dt : 0));
      if (keys.nitro && t.nitro > 0) {
        t.nitro = Math.max(0, t.nitro - 26 * dt);
        t.nitroActive = true;
      } else {
        t.nitroActive = false;
      }
      const dTheta = (t.loopSpeed / (lp.radius - spec.wheelRadius)) * dt;
      t.loopTheta -= dTheta; // counter-clockwise from bottom (+PI/2) through 0, -PI/2, -PI, -3PI/2
      const r = lp.radius - spec.wheelRadius - 14;
      t.x = lp.cx + Math.cos(t.loopTheta) * r;
      t.y = lp.cy + Math.sin(t.loopTheta) * r;
      t.angle = t.loopTheta - Math.PI / 2;
      t.vx = -Math.sin(t.loopTheta) * t.loopSpeed;
      t.vy = Math.cos(t.loopTheta) * t.loopSpeed;
      t.wheelSpin += (t.loopSpeed / spec.wheelRadius) * dt;
      t.rearGrounded = true;
      t.frontGrounded = true;

      spawnParticles(t.x, t.y + 10, 2, spec.wheelGlow, 30, 110, 2, 5, 0.18, 0.35);

      if (t.loopTheta <= -Math.PI * 1.5) {
        lp.cleared = true;
        t.inLoop = null;
        t.angle = 0;
        t.omega = 0;
        t.vx = Math.max(620, t.loopSpeed);
        t.vy = -40;
        run.loopsCleared++;
        awardStunt("LOOP-THE-LOOP!", 650, 35, "#00f5ff");
        cam.shake = Math.max(cam.shake, 10);
      }
    } else {
      // Standard 2D Spring-Damper Physics
      const grav = 1080;
      t.vy += grav * dt;

      // Wheel mount offsets in local chassis space
      const wheelBaseHalf = 46;
      const mountY = 22;
      const cosA = Math.cos(t.angle);
      const sinA = Math.sin(t.angle);

      const wheels = [
        { side: "rear", lx: -wheelBaseHalf, ly: mountY },
        { side: "front", lx: wheelBaseHalf, ly: mountY },
      ];

      let groundedCount = 0;
      t.rearGrounded = false;
      t.frontGrounded = false;
      let avgSlope = 0;

      for (const w of wheels) {
        const wx = t.x + w.lx * cosA - w.ly * sinA;
        const wy = t.y + w.lx * sinA + w.ly * cosA;
        const groundY = track.sampleY(wx);
        const slope = track.sampleSlope(wx);
        const wheelBottom = wy + spec.wheelRadius;
        const pen = wheelBottom - groundY;

        if (pen > 0) {
          groundedCount++;
          avgSlope += slope;
          if (w.side === "rear") {
            t.rearGrounded = true;
            t.rearComp = Math.min(20, pen * 0.75);
          } else {
            t.frontGrounded = true;
            t.frontComp = Math.min(20, pen * 0.75);
          }

          // Vertical velocity at wheel mount
          const rX = wx - t.x;
          const rY = wy - t.y;
          const vWheelY = t.vy + t.omega * rX;

          // Spring-damper force
          const springF = pen * spec.suspensionK - vWheelY * spec.damping;
          if (springF > 0) {
            const clampedF = Math.min(springF, 4800);
            t.vy -= (clampedF * dt) * 0.88;
            // Torque from wheel lever arm
            const torque = -(rX * clampedF) / 14500;
            t.omega += torque * dt;
          }

          // Position correction to prevent sinking
          if (pen > 26) {
            t.y -= (pen - 26) * 0.55;
          }

          // Ground drive acceleration
          const tx = Math.cos(slope);
          const ty = Math.sin(slope);
          const maxSpd = spec.maxSpeed + (t.nitroActive ? 290 : 0) + (t.boostTimer > 0 ? 250 : 0);

          if (keys.right) {
            if (t.vx < maxSpd) {
              t.vx += tx * spec.accel * 0.58 * dt;
              t.vy += ty * spec.accel * 0.58 * dt;
            }
          } else if (keys.left) {
            t.vx -= tx * spec.accel * 0.52 * dt;
            if (t.vx < -280) t.vx = -280;
          } else {
            // Rolling resistance
            t.vx *= 1 - 0.55 * dt;
          }

          // Sparks/dust when landing hard
          if (vWheelY > 260) {
            spawnParticles(wx, groundY, 7, spec.wheelGlow, 40, 170, 2, 4.5, 0.2, 0.45);
            AUDIO.play("impact", Math.min(0.6, vWheelY / 700), 0.9 + Math.random() * 0.2, 120);
            cam.shake = Math.max(cam.shake, Math.min(9, vWheelY / 75));
          }
        } else {
          if (w.side === "rear") t.rearComp *= 0.82;
          else t.frontComp *= 0.82;
        }
      }

      // Nitro Boost
      if (keys.nitro && t.nitro > 1) {
        t.nitroActive = true;
        t.nitro = Math.max(0, t.nitro - 30 * dt);
        const nx = Math.cos(t.angle);
        const ny = Math.sin(t.angle);
        t.vx += nx * spec.nitroPower * dt;
        t.vy += ny * spec.nitroPower * 0.42 * dt;
        AUDIO.play("nitro", 0.36, 1.05, 160);
        // Flame particles from exhaust
        const ex = t.x - Math.cos(t.angle) * 58;
        const ey = t.y - Math.sin(t.angle) * 58 + 6;
        spawnParticles(ex, ey, 3, Math.random() < 0.5 ? "#ff6600" : "#ffee44", 70, 190, 3, 7, 0.14, 0.3);
      } else {
        t.nitroActive = false;
        t.nitro = Math.min(spec.nitroCapacity, t.nitro + 5.5 * dt);
      }

      if (t.boostTimer > 0) {
        t.boostTimer -= dt;
        t.vx = Math.max(t.vx, spec.maxSpeed + 180);
      }

      // Air vs Ground pitch & stunt detection
      if (groundedCount === 0) {
        t.airTime += dt;
        if (keys.left) t.omega -= spec.airTorque * dt;
        if (keys.right) t.omega += spec.airTorque * dt;
        t.omega *= 1 - 0.85 * dt;
        t.airRotAccum += t.omega * dt;

        // Detect full 360 flip in midair
        if (Math.abs(t.airRotAccum) >= Math.PI * 1.82) {
          const isBackflip = t.airRotAccum < 0;
          t.airRotAccum -= Math.sign(t.airRotAccum) * Math.PI * 2;
          t.flipsThisJump++;
          run.flips++;
          if (t.flipsThisJump >= 2) {
            awardStunt("DOUBLE " + (isBackflip ? "BACKFLIP!" : "FRONTFLIP!"), 900, 38, "#ff44cc");
          } else {
            awardStunt(isBackflip ? "BACKFLIP!" : "FRONTFLIP!", 450, 26, "#ffee55");
          }
        }
        t.wheelieTime = 0;
      } else {
        // Landing from big air
        if (t.airTime > 1.05) {
          awardStunt("BIG AIR!", 260, 18, "#38ff9c");
        }
        t.airTime = 0;
        t.airRotAccum = 0;
        t.flipsThisJump = 0;

        // Gentle terrain alignment damping when both wheels grounded
        if (groundedCount === 2) {
          const targetAngle = avgSlope / 2;
          const diff = Math.atan2(Math.sin(targetAngle - t.angle), Math.cos(targetAngle - t.angle));
          t.omega += diff * 14 * dt;
          t.omega *= 1 - 5.5 * dt;
          t.wheelieTime = 0;
        } else {
          // Single wheel pitch control (wheelie!)
          if (keys.left) t.omega -= spec.airTorque * 0.65 * dt;
          if (keys.right) t.omega += spec.airTorque * 0.45 * dt;
          t.omega *= 1 - 3.2 * dt;

          if (t.rearGrounded && !t.frontGrounded && t.vx > 180) {
            t.wheelieTime += dt;
            if (t.wheelieTime >= 0.9) {
              t.wheelieTime = 0;
              awardStunt("WHEELIE!", 220, 16, "#00f5ff");
            }
          }
        }
      }

      // Clamp angular speed & integrate
      t.omega = Math.max(-7.5, Math.min(7.5, t.omega));
      t.angle += t.omega * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.wheelSpin += (t.vx / spec.wheelRadius) * dt;

      // Prevent going behind start
      if (t.x < 70) {
        t.x = 70;
        t.vx = Math.max(0, t.vx);
      }

      // Check loop-the-loop entry
      for (const lp of track.loops) {
        if (!lp.cleared && Math.abs(t.x - lp.cx) < 42 && Math.abs(t.y - (lp.groundY - spec.wheelRadius - 20)) < 58 && t.vx > 270) {
          t.inLoop = lp;
          t.loopTheta = Math.PI / 2;
          t.loopSpeed = Math.max(620, t.vx * 1.15);
          AUDIO.play("powerup", 0.55, 1.1);
          break;
        }
      }

      // Roof / upside-down collision
      const roofX = t.x + Math.sin(t.angle) * 28;
      const roofY = t.y - Math.cos(t.angle) * 28;
      const roofGround = track.sampleY(roofX);
      if (Math.cos(t.angle) < -0.45 && roofY > roofGround - 14) {
        t.y = roofGround - 14 + Math.cos(t.angle) * 28;
        t.vy = Math.min(0, t.vy * -0.2);
        t.vx *= 0.92;
        t.upsideDownTime += dt;
        if (t.upsideDownTime > 1.05) {
          finishRun(false, "UPSIDE-DOWN CRASH");
          return;
        }
      } else {
        t.upsideDownTime = Math.max(0, t.upsideDownTime - dt * 2);
      }
    }

    // Boost pads
    for (const bp of track.boostPads) {
      if (Math.abs(t.x - bp.x) < bp.w * 0.6 && Math.abs(t.y - bp.y) < 90 && t.boostTimer <= 0.1) {
        t.boostTimer = 0.65;
        t.vx = Math.max(t.vx + 220, spec.maxSpeed + 180);
        AUDIO.play("powerup", 0.5, 1.25, 200);
        addFloatText(bp.x, bp.y - 55, "TURBO PAD!", "#00f5ff");
      }
    }

    // Crushable cyber-cars
    for (const car of track.cars) {
      if (car.crushed) {
        car.crushAnim = Math.min(1, car.crushAnim + dt * 6);
        continue;
      }
      if (Math.abs(t.x - car.x) < 62 && Math.abs(t.y - (car.y - 24)) < 68) {
        car.crushed = true;
        run.crushed++;
        cam.shake = Math.max(cam.shake, 11);
        spawnParticles(car.x, car.y - 16, 18, car.color, 90, 320, 3, 7, 0.3, 0.65);
        spawnParticles(car.x, car.y - 16, 10, "#ffee44", 120, 360, 2, 5, 0.2, 0.5);
        AUDIO.play("crush", 0.6, 0.95 + Math.random() * 0.2, 70);
        awardStunt("CAR CRUSH!", 250, 14, "#ff44cc");
      }
    }

    // Pickups (coins & nitro orbs)
    for (const p of track.pickups) {
      if (p.collected) continue;
      const dx = t.x - p.x;
      const dy = t.y - p.y;
      if (dx * dx + dy * dy < 54 * 54) {
        p.collected = true;
        if (p.type === "nitro") {
          t.nitro = Math.min(spec.nitroCapacity, t.nitro + 34);
          run.score += 120 * run.combo;
          spawnParticles(p.x, p.y, 12, "#ff8800", 60, 210, 2.5, 5, 0.25, 0.5);
          addFloatText(p.x, p.y - 24, "+NITRO", "#ffaa22");
          AUDIO.play("powerup", 0.48, 1.15, 50);
        } else {
          run.score += 50 * run.combo;
          spawnParticles(p.x, p.y, 7, "#00f5ff", 40, 150, 2, 4, 0.2, 0.4);
          AUDIO.play("coin", 0.42, 1.0 + Math.random() * 0.15, 40);
        }
      }
    }

    // Distance & score update
    const meters = Math.max(0, Math.floor((t.x - 160) / 14));
    if (meters > run.dist) {
      run.score += (meters - run.dist) * 3;
      run.dist = meters;
    }

    // Check finish line
    if (!track.endless && t.x >= track.totalLen - 140) {
      finishRun(true, "COURSE COMPLETE");
      return;
    }

    // Camera follow
    const targetCamX = t.x - window.innerWidth * 0.30 + Math.min(180, Math.max(-40, t.vx * 0.22));
    const targetCamY = t.y - window.innerHeight * 0.58;
    cam.x += (targetCamX - cam.x) * Math.min(1, dt * 7.5);
    cam.y += (targetCamY - cam.y) * Math.min(1, dt * 5.2);
    cam.shake = Math.max(0, cam.shake - dt * 26);

    // Update particles & floating texts
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
      } else {
        p.vy += 420 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
    for (let i = floatTexts.length - 1; i >= 0; i--) {
      const f = floatTexts[i];
      f.life -= dt;
      f.y -= 48 * dt;
      if (f.life <= 0) floatTexts.splice(i, 1);
    }

    // Update HUD
    hudScore.textContent = run.score.toLocaleString();
    hudCombo.textContent = "x" + run.combo;
    hudDist.textContent = run.dist + "m";
    hudTime.textContent = run.time.toFixed(1) + "s";
    nitroFill.style.width = Math.round((t.nitro / spec.nitroCapacity) * 100) + "%";
    if (!track.endless) {
      const pct = Math.max(0, Math.min(100, ((t.x - 160) / (track.totalLen - 300)) * 100));
      progressFill.style.width = pct.toFixed(1) + "%";
    }
  }

  // Rendering
  function drawBackground(w, h, pal) {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, pal.skyTop);
    grad.addColorStop(1, pal.skyBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Synthwave sun
    const sunX = w * 0.74;
    const sunY = h * 0.30;
    const sunR = Math.min(w, h) * 0.16;
    const sunGrad = ctx.createLinearGradient(sunX, sunY - sunR, sunX, sunY + sunR);
    sunGrad.addColorStop(0, "#ffee55");
    sunGrad.addColorStop(0.55, "#ff44aa");
    sunGrad.addColorStop(1, "#7b1fa2");
    ctx.save();
    ctx.beginPath();
    ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
    ctx.fillStyle = sunGrad;
    ctx.shadowColor = "#ff44cc";
    ctx.shadowBlur = 35;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Horizontal synth stripes on sun
    ctx.fillStyle = pal.skyBot;
    for (let i = 0; i < 6; i++) {
      const sy = sunY + sunR * 0.12 + i * (sunR * 0.15);
      ctx.fillRect(sunX - sunR - 2, sy, sunR * 2 + 4, 2 + i * 1.4);
    }
    ctx.restore();

    // Distant parallax skyline
    const scroll1 = (cam.x * 0.12) % 320;
    ctx.fillStyle = "rgba(12, 7, 34, 0.72)";
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = -320; x <= w + 320; x += 64) {
      const idx = Math.floor((x + cam.x * 0.12) / 64);
      const bh = 70 + Math.abs(Math.sin(idx * 1.7) * 95) + Math.abs(Math.cos(idx * 0.9) * 45);
      const sx = x - scroll1;
      ctx.lineTo(sx, h * 0.68 - bh);
      ctx.lineTo(sx + 52, h * 0.68 - bh);
      ctx.lineTo(sx + 52, h * 0.68);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Subtle neon stars
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let i = 0; i < 36; i++) {
      const sx = ((i * 197 + 41) % w);
      const sy = ((i * 89 + 23) % (h * 0.45));
      ctx.fillRect(sx, sy, 2, 2);
    }
  }

  function drawWorld(w, h) {
    const pal = track.palette;
    const shakeX = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake : 0;
    const shakeY = cam.shake > 0 ? (Math.random() - 0.5) * cam.shake : 0;

    ctx.save();
    ctx.translate(-cam.x + shakeX, -cam.y + shakeY);

    // Draw Loop-the-Loops behind/around terrain
    for (const lp of track.loops) {
      if (lp.cx + lp.radius < cam.x - 100 || lp.cx - lp.radius > cam.x + w + 100) continue;
      ctx.save();
      ctx.beginPath();
      ctx.arc(lp.cx, lp.cy, lp.radius, 0, Math.PI * 2);
      ctx.strokeStyle = lp.cleared ? "#38ff9c" : "#ff2aa8";
      ctx.lineWidth = 18;
      ctx.shadowColor = lp.cleared ? "#38ff9c" : "#ff2aa8";
      ctx.shadowBlur = 22;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(lp.cx, lp.cy, lp.radius - 10, 0, Math.PI * 2);
      ctx.strokeStyle = "#00f5ff";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    // Draw Terrain polygon
    const startI = Math.max(0, Math.floor((cam.x - 80) / track.step));
    const endI = Math.min(track.heights.length - 1, Math.ceil((cam.x + w + 120) / track.step));

    ctx.beginPath();
    ctx.moveTo(startI * track.step, cam.y + h + 200);
    for (let i = startI; i <= endI; i++) {
      ctx.lineTo(i * track.step, track.heights[i]);
    }
    ctx.lineTo(endI * track.step, cam.y + h + 200);
    ctx.closePath();

    const terrGrad = ctx.createLinearGradient(0, cam.y + 100, 0, cam.y + h + 100);
    terrGrad.addColorStop(0, pal.hill);
    terrGrad.addColorStop(1, "#060312");
    ctx.fillStyle = terrGrad;
    ctx.fill();

    // Vertical neon grid lines inside terrain
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(0, 245, 255, 0.14)";
    ctx.lineWidth = 1.5;
    const firstGridX = Math.floor(cam.x / 80) * 80;
    for (let gx = firstGridX; gx < cam.x + w + 80; gx += 80) {
      ctx.beginPath();
      ctx.moveTo(gx, cam.y);
      ctx.lineTo(gx, cam.y + h + 150);
      ctx.stroke();
    }
    ctx.restore();

    // Glowing top track edge
    ctx.save();
    ctx.beginPath();
    for (let i = startI; i <= endI; i++) {
      const x = i * track.step;
      const y = track.heights[i];
      if (i === startI) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 5;
    ctx.shadowColor = pal.line;
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.restore();

    // Boost pads
    for (const bp of track.boostPads) {
      if (bp.x < cam.x - 120 || bp.x > cam.x + w + 120) continue;
      const sl = track.sampleSlope(bp.x);
      ctx.save();
      ctx.translate(bp.x, bp.y - 3);
      ctx.rotate(sl);
      ctx.fillStyle = "#00f5ff";
      ctx.shadowColor = "#00f5ff";
      ctx.shadowBlur = 14;
      ctx.fillRect(-bp.w / 2, -5, bp.w, 6);
      ctx.fillStyle = "#ffee44";
      for (let k = -24; k <= 24; k += 16) {
        ctx.beginPath();
        ctx.moveTo(k, -12);
        ctx.lineTo(k + 10, -7);
        ctx.lineTo(k, -2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Crushable cyber-cars
    for (const car of track.cars) {
      if (car.x < cam.x - 120 || car.x > cam.x + w + 120) continue;
      const sl = track.sampleSlope(car.x);
      ctx.save();
      ctx.translate(car.x, car.y);
      ctx.rotate(sl);
      const scaleY = car.crushed ? 1 - car.crushAnim * 0.68 : 1;
      ctx.scale(1, scaleY);
      ctx.fillStyle = "#161133";
      ctx.strokeStyle = car.color;
      ctx.lineWidth = 2.5;
      ctx.shadowColor = car.color;
      ctx.shadowBlur = 10;
      // Car body
      ctx.beginPath();
      ctx.roundRect(-car.w / 2, -car.h, car.w, car.h - 6, 6);
      ctx.fill();
      ctx.stroke();
      // Cabin
      ctx.beginPath();
      ctx.roundRect(-car.w * 0.28, -car.h - 14, car.w * 0.56, 16, 4);
      ctx.fill();
      ctx.stroke();
      // Wheels
      ctx.fillStyle = "#080614";
      ctx.beginPath();
      ctx.arc(-22, -7, 9, 0, Math.PI * 2);
      ctx.arc(22, -7, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Pickups
    for (const p of track.pickups) {
      if (p.collected || p.x < cam.x - 60 || p.x > cam.x + w + 60) continue;
      const bob = Math.sin(bgTime * 4.5 + p.x * 0.02) * 5;
      ctx.save();
      ctx.translate(p.x, p.y + bob);
      if (p.type === "nitro") {
        ctx.fillStyle = "#ff8800";
        ctx.shadowColor = "#ff8800";
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.moveTo(0, -16);
        ctx.lineTo(13, 0);
        ctx.lineTo(0, 16);
        ctx.lineTo(-13, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffee55";
        ctx.fillRect(-3, -7, 6, 14);
      } else {
        ctx.fillStyle = "#00f5ff";
        ctx.shadowColor = "#00f5ff";
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Finish gate
    if (!track.endless) {
      const fx = track.totalLen - 140;
      const fy = track.sampleY(fx);
      ctx.save();
      ctx.strokeStyle = "#38ff9c";
      ctx.shadowColor = "#38ff9c";
      ctx.shadowBlur = 20;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(fx, fy);
      ctx.lineTo(fx, fy - 170);
      ctx.stroke();
      ctx.fillStyle = "#38ff9c";
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.fillText("FINISH", fx - 32, fy - 180);
      ctx.restore();
    }

    // Draw Monster Truck with Spring-Damper Suspension
    drawTruck(truck, truckSpec);

    // Particles
    for (const p of particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating stunt texts
    ctx.font = "900 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const f of floatTexts) {
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.fillStyle = f.color;
      ctx.shadowColor = f.color;
      ctx.shadowBlur = 10;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;

    ctx.restore();
  }

  function drawTruck(t, spec) {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(t.angle);

    // Nitro exhaust flame
    if (t.nitroActive) {
      const fLen = 36 + Math.random() * 28;
      const fGrad = ctx.createLinearGradient(-56, 0, -56 - fLen, 0);
      fGrad.addColorStop(0, "#ffffff");
      fGrad.addColorStop(0.3, "#ffee44");
      fGrad.addColorStop(1, "rgba(255, 42, 120, 0)");
      ctx.fillStyle = fGrad;
      ctx.beginPath();
      ctx.moveTo(-56, -4);
      ctx.lineTo(-56 - fLen, 6);
      ctx.lineTo(-56, 16);
      ctx.closePath();
      ctx.fill();
    }

    // Suspension struts & coils
    const rearY = 24 - t.rearComp;
    const frontY = 24 - t.frontComp;
    drawSpring(-46, 2, -46, rearY, spec.accent);
    drawSpring(46, 2, 46, frontY, spec.accent);

    // Chassis body
    ctx.save();
    ctx.shadowColor = spec.primary;
    ctx.shadowBlur = 16;
    ctx.fillStyle = "#120c2c";
    ctx.strokeStyle = spec.primary;
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.moveTo(-58, 6);
    ctx.lineTo(-54, -18);
    ctx.lineTo(-22, -20);
    ctx.lineTo(-8, -40);
    ctx.lineTo(26, -40);
    ctx.lineTo(42, -18);
    ctx.lineTo(60, -12);
    ctx.lineTo(60, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Accent racing stripe & windshield
    ctx.fillStyle = spec.accent;
    ctx.fillRect(-52, -12, 108, 6);
    ctx.fillStyle = "rgba(0, 245, 255, 0.35)";
    ctx.beginPath();
    ctx.moveTo(-4, -36);
    ctx.lineTo(23, -36);
    ctx.lineTo(35, -19);
    ctx.lineTo(-14, -19);
    ctx.closePath();
    ctx.fill();

    // Headlight beam
    ctx.fillStyle = "rgba(255, 255, 190, 0.14)";
    ctx.beginPath();
    ctx.moveTo(60, -8);
    ctx.lineTo(155, -28);
    ctx.lineTo(155, 16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Oversized Neon Monster Wheels
    drawWheel(-46, rearY, spec.wheelRadius, t.wheelSpin, spec.wheelGlow);
    drawWheel(46, frontY, spec.wheelRadius, t.wheelSpin, spec.wheelGlow);

    ctx.restore();
  }

  function drawSpring(x1, y1, x2, y2, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    const segs = 5;
    for (let i = 1; i < segs; i++) {
      const u = i / segs;
      const sx = x1 + (i % 2 === 0 ? -6 : 6);
      const sy = y1 + (y2 - y1) * u;
      ctx.lineTo(sx, sy);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawWheel(x, y, r, spin, glow) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(spin);

    // Tire outer
    ctx.fillStyle = "#0a0818";
    ctx.strokeStyle = glow;
    ctx.lineWidth = 4;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Treads
    ctx.shadowBlur = 0;
    ctx.strokeStyle = glow;
    ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - 8), Math.sin(a) * (r - 8));
      ctx.lineTo(Math.cos(a) * (r + 1), Math.sin(a) * (r + 1));
      ctx.stroke();
    }

    // Inner neon rim
    ctx.fillStyle = "#1c1342";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function loop(ts) {
    const dt = Math.min(0.033, Math.max(0.001, (ts - lastTs) / 1000));
    lastTs = ts;
    bgTime += dt;

    const w = window.innerWidth;
    const h = window.innerHeight;

    if (state === "playing") {
      updatePhysics(dt);
      drawBackground(w, h, track.palette);
      drawWorld(w, h);
    } else if (state === "paused" || state === "finished") {
      drawBackground(w, h, track.palette);
      drawWorld(w, h);
    } else {
      // Live animated menu background
      if (!track) track = getCourseTrack(0);
      cam.x = (bgTime * 90) % 1400;
      cam.y = 80;
      drawBackground(w, h, track.palette);
      drawWorld(w, h);
    }

    requestAnimationFrame(loop);
  }

  // UI population
  function updateMenuStats() {
    menuStars.textContent = totalStars() + " / " + COURSE_DEFS.length * 3;
    menuCredits.textContent = save.credits.toLocaleString() + " CR";
    menuEndless.textContent = save.endlessBestDist + "m";
    dailyDateTag.textContent = getTodaySeed();
    garageCredits.textContent = save.credits.toLocaleString() + " CR";
    btnMute.textContent = AUDIO.muted ? "MUTE" : "SFX";
    btnMute.classList.toggle("muted", AUDIO.muted);
  }

  function renderCourseGrid() {
    courseGrid.innerHTML = "";
    COURSE_DEFS.forEach((def, idx) => {
      const stars = save.courseStars[idx] || 0;
      const card = document.createElement("button");
      card.className = "course-card";
      card.innerHTML =
        '<div class="c-num">COURSE ' + (idx + 1) + "</div>" +
        '<div class="c-name">' + def.name + "</div>" +
        '<div class="c-meta"><span>' + def.loops + " Loops</span><span>" + def.cars + " Cars</span></div>" +
        '<div class="c-stars">' + "★".repeat(stars) + "☆".repeat(3 - stars) + "</div>";
      card.addEventListener("click", () => {
        AUDIO.play("confirm");
        startRun(getCourseTrack(idx));
      });
      courseGrid.appendChild(card);
    });
  }

  function renderGarage() {
    truckGrid.innerHTML = "";
    garageCredits.textContent = save.credits.toLocaleString() + " CR";
    TRUCKS.forEach((tr) => {
      const unlocked = save.unlockedTrucks.includes(tr.id);
      const selected = save.selectedTruck === tr.id;
      const card = document.createElement("div");
      card.className = "truck-card" + (selected ? " selected" : "");
      card.innerHTML =
        '<div class="truck-top"><span class="truck-name">' + tr.name + '</span>' +
        '<span class="truck-swatch" style="background:linear-gradient(90deg,' + tr.primary + "," + tr.accent + ')"></span></div>' +
        '<div class="stat-row"><span>SPEED</span><div class="stat-bar"><i style="width:' + tr.stats.speed + '%"></i></div></div>' +
        '<div class="stat-row"><span>SUSPENSION</span><div class="stat-bar"><i style="width:' + tr.stats.suspension + '%"></i></div></div>' +
        '<div class="stat-row"><span>NITRO</span><div class="stat-bar"><i style="width:' + tr.stats.nitro + '%"></i></div></div>';

      const btn = document.createElement("button");
      btn.className = "btn sm " + (selected ? "primary" : unlocked ? "secondary" : "accent");
      if (selected) btn.textContent = "EQUIPPED";
      else if (unlocked) btn.textContent = "SELECT TRUCK";
      else btn.textContent = "UNLOCK (" + tr.cost + " CR)";

      btn.addEventListener("click", () => {
        AUDIO.unlock();
        if (unlocked) {
          save.selectedTruck = tr.id;
          persistSave();
          AUDIO.play("confirm");
          renderGarage();
        } else if (save.credits >= tr.cost) {
          save.credits -= tr.cost;
          save.unlockedTrucks.push(tr.id);
          save.selectedTruck = tr.id;
          persistSave();
          AUDIO.play("unlock");
          updateMenuStats();
          renderGarage();
        } else {
          AUDIO.play("impact", 0.4, 0.7);
        }
      });
      card.appendChild(btn);
      truckGrid.appendChild(card);
    });
  }

  function showMenu() {
    state = "menu";
    hud.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    resultOverlay.classList.add("hidden");
    coursesOverlay.classList.add("hidden");
    garageOverlay.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
    updateMenuStats();
    AUDIO.playMusic("menu");
  }

  // Event listeners
  window.addEventListener("keydown", (e) => {
    AUDIO.unlock();
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
    if (e.code === "ArrowRight" || e.code === "KeyD") { keys.right = true; }
    if (e.code === "ArrowLeft" || e.code === "KeyA") { keys.left = true; }
    if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") {
      if (state === "playing") e.preventDefault();
      keys.nitro = true;
    }
    if (e.code === "KeyM") {
      AUDIO.toggleMute();
      updateMenuStats();
    }
    if (e.code === "KeyR" && (state === "playing" || state === "paused" || state === "finished")) {
      restartRun();
    }
    if (e.code === "KeyP" || e.code === "Escape") {
      if (state === "playing") {
        state = "paused";
        pauseOverlay.classList.remove("hidden");
      } else if (state === "paused") {
        state = "playing";
        pauseOverlay.classList.add("hidden");
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowRight" || e.code === "KeyD") keys.right = false;
    if (e.code === "ArrowLeft" || e.code === "KeyA") keys.left = false;
    if (e.code === "Space" || e.code === "ShiftLeft" || e.code === "ShiftRight") keys.nitro = false;
  });
  window.addEventListener("blur", () => { keys.left = false; keys.right = false; keys.nitro = false; });

  // Touch buttons
  function bindTouch(id, keyName) {
    const el = document.getElementById(id);
    const down = (e) => { e.preventDefault(); AUDIO.unlock(); keys[keyName] = true; el.classList.add("active"); };
    const up = (e) => { e.preventDefault(); keys[keyName] = false; el.classList.remove("active"); };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", up);
  }
  bindTouch("touchLeft", "left");
  bindTouch("touchRight", "right");
  bindTouch("touchNitro", "nitro");

  document.getElementById("btnPlayQuick").addEventListener("click", () => {
    AUDIO.play("confirm");
    startRun(getCourseTrack(0));
  });
  document.getElementById("btnCourses").addEventListener("click", () => {
    AUDIO.play("click");
    renderCourseGrid();
    menuOverlay.classList.add("hidden");
    coursesOverlay.classList.remove("hidden");
  });
  document.getElementById("btnCloseCourses").addEventListener("click", () => {
    AUDIO.play("click");
    coursesOverlay.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
  });
  document.getElementById("btnEndless").addEventListener("click", () => {
    AUDIO.play("confirm");
    startRun(getEndlessTrack());
  });
  document.getElementById("btnDaily").addEventListener("click", () => {
    AUDIO.play("confirm");
    startRun(getDailyTrack());
  });
  document.getElementById("btnGarage").addEventListener("click", () => {
    AUDIO.play("click");
    renderGarage();
    menuOverlay.classList.add("hidden");
    garageOverlay.classList.remove("hidden");
  });
  document.getElementById("btnCloseGarage").addEventListener("click", () => {
    AUDIO.play("click");
    garageOverlay.classList.add("hidden");
    menuOverlay.classList.remove("hidden");
  });

  btnMute.addEventListener("click", () => {
    AUDIO.toggleMute();
    updateMenuStats();
  });
  document.getElementById("btnRestartHud").addEventListener("click", restartRun);
  document.getElementById("btnPause").addEventListener("click", () => {
    if (state === "playing") {
      state = "paused";
      pauseOverlay.classList.remove("hidden");
    }
  });
  document.getElementById("btnResume").addEventListener("click", () => {
    state = "playing";
    pauseOverlay.classList.add("hidden");
  });
  document.getElementById("btnPauseRestart").addEventListener("click", restartRun);
  document.getElementById("btnPauseMenu").addEventListener("click", showMenu);
  document.getElementById("btnNextCourse").addEventListener("click", () => {
    if (track && track.mode === "course" && track.courseIndex < COURSE_DEFS.length - 1) {
      startRun(getCourseTrack(track.courseIndex + 1));
    }
  });
  document.getElementById("btnResultRestart").addEventListener("click", restartRun);
  document.getElementById("btnResultMenu").addEventListener("click", showMenu);

  // Expose read-only state hook
  window.__GAME__ = {
    getState: () => ({
      state,
      score: run.score,
      dist: run.dist,
      flips: run.flips,
      crushed: run.crushed,
      nitro: truck ? Math.round(truck.nitro) : 0,
      x: truck ? Math.round(truck.x) : 0,
    }),
  };

  track = getCourseTrack(0);
  truck = createTruckPhysics(truckSpec, track);
  updateMenuStats();
  requestAnimationFrame(loop);
})();
