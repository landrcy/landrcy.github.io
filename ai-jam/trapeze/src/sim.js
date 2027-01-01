import { CEILING_Y, CirqueWorld, FLOOR_Y, WORLD_H, getTodayStr, hashStr } from './world.js';

const GRAVITY = 880;
const STORAGE_KEY = 'trapeze_montmartre_records_v1';

export class TrapezeSim {
  constructor(audio, callbacks = {}) {
    this.audio = audio;
    this.cb = callbacks;

    this.mode = 'title'; // 'title' | 'tour' | 'daily'
    this.phase = 'title'; // 'title' | 'playing' | 'paused' | 'gameover'
    this.dailyStr = getTodayStr();
    this.world = new CirqueWorld(1926);

    this.time = 0;
    this.runTime = 0;
    this.hitstop = 0;
    this.shake = 0;

    // Acrobat state
    this.player = {
      x: 100,
      y: 265,
      vx: 310,
      vy: -60,
      angle: 0,
      flipAccum: 0,
      tucking: false,
      flipsThisFlight: 0,
      scarf: [],
    };

    // Pendulum swing state
    this.holdingInput = false;
    this.anchor = null; // currently caught anchor
    this.ropeLen = 130;
    this.targetAnchor = null; // nearest catchable anchor ahead (highlighted on canvas!)

    // Scoring & progression
    this.score = 0;
    this.distMeters = 0;
    this.maxX = 160;
    this.mult = 1;
    this.goldenCount = 0;
    this.hoopsBurst = 0;
    this.flipsLanded = 0;
    this.trampolineSaves = 0;
    this.actInfo = { num: 1, name: 'ACT I · MATINÉE' };

    // Camera
    this.camX = 0;

    // VFX
    this.particles = [];
    this.popups = [];

    // Live Ghost Acrobat recording (sampled every 0.08s)
    this.ghostTrace = []; // best run trace: [{ t, x, y }]
    this.curTrace = [];
    this.traceTimer = 0;
    this.bestRunDist = 0;

    this.records = this._loadRecords();
    this._startDemo();
  }

  _loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        return {
          tourBest: Number(p.tourBest) || 0,
          dailyBest: Number(p.dailyBest) || 0,
          dailyDate: p.dailyDate || '',
        };
      }
    } catch (_) {
      // Ignore storage errors
    }
    return { tourBest: 0, dailyBest: 0, dailyDate: '' };
  }

  _saveRecords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records));
    } catch (_) {
      // Ignore storage errors
    }
  }

  _startDemo() {
    this.mode = 'title';
    this.phase = 'title';
    this.world = new CirqueWorld(1926);
    this._resetAcrobat();
    this._attachToAnchor(this.world.anchors[0]);
  }

  _resetAcrobat() {
    this.runTime = 0;
    this.hitstop = 0;
    this.shake = 0;
    this.player = {
      x: 92,
      y: 248,
      vx: 320,
      vy: 40,
      angle: 0,
      flipAccum: 0,
      tucking: false,
      flipsThisFlight: 0,
      scarf: [],
    };
    this.holdingInput = false;
    this.anchor = null;
    this.targetAnchor = null;
    this.score = 0;
    this.distMeters = 0;
    this.maxX = 160;
    this.mult = 1;
    this.goldenCount = 0;
    this.hoopsBurst = 0;
    this.flipsLanded = 0;
    this.trampolineSaves = 0;
    this.actInfo = { num: 1, name: 'ACT I · MATINÉE' };
    this.camX = 0;
    this.particles = [];
    this.popups = [];
    this.curTrace = [];
    this.traceTimer = 0;
  }

  startGame(mode = 'tour') {
    this.audio.unlock();
    this.mode = mode;
    this.phase = 'playing';
    this.dailyStr = getTodayStr();
    const seed = mode === 'daily' ? hashStr(`TRAPEZE-${this.dailyStr}`) : (Date.now() ^ 0x1926beef) >>> 0;
    this.world = new CirqueWorld(seed);
    this._resetAcrobat();
    // Begin smoothly swinging on the opening brass bar so player immediately feels pendulum rhythm!
    this._attachToAnchor(this.world.anchors[0]);
    this.holdingInput = true;
    this._notify();
  }

  restart() {
    if (this.mode === 'title') this.startGame('tour');
    else this.startGame(this.mode);
  }

  returnToTitle() {
    this._startDemo();
    this._notify();
  }

  togglePause() {
    if (this.phase === 'title' || this.phase === 'gameover') return;
    this.phase = this.phase === 'paused' ? 'playing' : 'paused';
    this._notify();
  }

  setHold(isHeld) {
    if (this.phase !== 'playing') return;
    this.audio.unlock();
    const wasHeld = this.holdingInput;
    this.holdingInput = !!isHeld;

    if (this.holdingInput && !wasHeld) {
      this._tryCatchAnchor();
    } else if (!this.holdingInput && wasHeld) {
      this._releaseAnchor();
    }
  }

  setTuck(isTucking) {
    if (this.phase !== 'playing') return;
    this.player.tucking = !!isTucking;
  }

  _findBestAnchor() {
    const p = this.player;
    let best = null;
    let bestScore = Infinity;

    for (const a of this.world.anchors) {
      if (a === this.anchor) continue;
      const dx = a.x - p.x;
      const dy = a.y - p.y;
      const dist = Math.hypot(dx, dy);
      // Generous forgiving forward & slightly overhead grab envelope
      if (dist > 315 || dist < 34) continue;
      if (dx < -75) continue;
      if (dy > 40) continue; // Anchor should generally be above acrobat

      // Prefer anchors ahead of player with comfortable pendulum rope length (~110..220)
      const score = Math.abs(dist - 155) + (dx < 0 ? 140 : 0) + (a.used ? 85 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = a;
      }
    }
    return best;
  }

  _tryCatchAnchor() {
    if (this.anchor) return false;
    const candidate = this._findBestAnchor();
    if (!candidate) return false;
    this._attachToAnchor(candidate);
    return true;
  }

  _attachToAnchor(a) {
    const p = this.player;
    this.anchor = a;
    a.used = true;
    a.flash = 1.0;

    const dx = p.x - a.x;
    const dy = p.y - a.y;
    this.ropeLen = Math.max(76, Math.min(235, Math.hypot(dx, dy)));

    // Project incoming velocity onto circle tangent with generous momentum preservation
    const len = Math.max(1, Math.hypot(dx, dy));
    const rx = dx / len;
    const ry = dy / len;
    const tx = -ry;
    const ty = rx;
    let vTan = p.vx * tx + p.vy * ty;
    // Ensure crisp forward counterclockwise swing feels responsive even on a low-speed save
    if (vTan > -210 && p.x <= a.x + 25) {
      vTan = Math.min(vTan, -240);
    }
    p.vx = tx * vTan;
    p.vy = ty * vTan;
    p.flipsThisFlight = 0;
    p.flipAccum = 0;
    p.tucking = false;

    if (this.mode !== 'title') {
      this.audio.playCatch(this.mult);
      this._spawnConfetti(a.x, a.y, 7, '#e5a328');
    }
  }

  _releaseAnchor() {
    if (!this.anchor) return;
    const p = this.player;
    const a = this.anchor;
    this.anchor = null;

    // Check Golden Apex Release: flying forward (vx > 210) and upward (vy < -140)
    const speed = Math.hypot(p.vx, p.vy);
    const launchDeg = (Math.atan2(-p.vy, p.vx) * 180) / Math.PI;
    const isGolden = p.vx > 205 && launchDeg >= 16 && launchDeg <= 68 && speed > 310;

    if (isGolden) {
      // Aerodynamic apex kiss!
      p.vx *= 1.11;
      p.vy *= 1.12;
      if (this.mode !== 'title') {
        this.mult = Math.min(8, this.mult + 1);
        this.goldenCount += 1;
        const pts = 75 * this.mult;
        this.score += pts;
        this.hitstop = 0.028;
        this.shake = 3.5;
        this.audio.playGoldenRelease(this.mult);
        this._spawnConfetti(p.x, p.y, 14, '#d4412b');
        this._addPopup(p.x, p.y - 22, `GOLDEN! +${pts}`, '#d4412b', 1.15);
        this._notify();
      }
    } else if (this.mode !== 'title') {
      if (p.vx < 110) this.mult = Math.max(1, this.mult - 1);
      this.audio.playNormalRelease();
      this._notify();
    }

    // Slight flash on released anchor
    a.flash = 0.65;
  }

  update(dt) {
    const cdt = Math.min(0.04, Math.max(0.001, dt));
    this.time += cdt;

    if (this.phase === 'paused' || this.phase === 'gameover') {
      this._updateParticles(cdt);
      return;
    }

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - cdt);
      this._updateParticles(cdt * 0.35);
      return;
    }

    this.runTime += cdt;
    this.shake *= Math.pow(0.001, cdt);

    // Title-screen graceful acrobat autopilot so the poster background feels alive!
    if (this.mode === 'title') {
      this._driveTitleAutopilot();
    }

    // Continuously generate big-top ahead & prune behind camera
    this.world.ensureAhead(this.player.x + 1900);
    this.world.update(cdt, this.time);
    this.world.pruneBehind(this.camX - 360);

    // Physics step (4 substeps for rock-solid radial rope stability)
    const subDt = cdt / 4;
    for (let s = 0; s < 4; s++) {
      this._stepPhysics(subDt);
    }

    // Find next catchable target anchor ahead for live diegetic indicator ring
    this.targetAnchor = this.anchor ? null : this._findBestAnchor();

    // If player is holding input while flying into range of a bar, catch automatically!
    if (this.holdingInput && !this.anchor && this.targetAnchor && this.mode !== 'title') {
      this._attachToAnchor(this.targetAnchor);
    }

    // Check Paper Hoops & Trampolines
    this._checkHoops();
    this._checkTrampolines();

    // Distance & Act progression
    if (this.mode !== 'title') {
      if (this.player.x > this.maxX) {
        this.maxX = this.player.x;
        const newDist = Math.floor((this.maxX - 160) / 14);
        if (newDist > this.distMeters) {
          this.score += (newDist - this.distMeters) * 4;
          this.distMeters = newDist;
          const nextAct = this.world.getActInfo(this.distMeters);
          if (nextAct.num !== this.actInfo.num) {
            this.actInfo = nextAct;
            this._addPopup(this.player.x + 40, 140, nextAct.name, '#1d3c6a', 1.25);
          }
        }
      }

      // Record live ghost trace
      this.traceTimer += cdt;
      if (this.traceTimer >= 0.08) {
        this.traceTimer = 0;
        this.curTrace.push({ t: this.runTime, x: this.player.x, y: this.player.y });
      }

      // Fall below tent floor => Curtain Call!
      if (this.player.y > WORLD_H + 55) {
        this._triggerGameOver();
      }
    } else if (this.player.y > FLOOR_Y - 25) {
      // Demo safety bounce
      this.player.y = FLOOR_Y - 26;
      this.player.vy = -660;
      this.player.vx = Math.max(260, this.player.vx);
    }

    // Smooth viewport-aware lookahead camera following acrobat (generous ahead view on both desktop & portrait mobile)
    const baseLead = Math.min(215, Math.max(88, (this.viewW || 800) * 0.26));
    const targetCam = Math.max(0, this.player.x - baseLead + Math.min(72, Math.max(0, this.player.vx * 0.12)));
    this.camX += (targetCam - this.camX) * Math.min(1, cdt * 7.5);

    // Update silk scarf ribbon & particles
    this.player.scarf.unshift({ x: this.player.x, y: this.player.y });
    const maxScarf = 14 + this.mult * 2;
    while (this.player.scarf.length > maxScarf) this.player.scarf.pop();

    this._updateParticles(cdt);
  }

  _driveTitleAutopilot() {
    const p = this.player;
    if (this.anchor) {
      const dx = p.x - this.anchor.x;
      if (dx > 52 && p.vy < -130) {
        this._releaseAnchor();
      }
    } else {
      const cand = this._findBestAnchor();
      if (cand && p.vy > -110 && cand.x > p.x + 15) {
        this._attachToAnchor(cand);
      }
    }
  }

  _stepPhysics(dt) {
    const p = this.player;
    p.vy += GRAVITY * dt;

    if (this.anchor) {
      const a = this.anchor;
      // Gently reel rope into comfortable swing arc (110..175px)
      if (this.ropeLen > 170) this.ropeLen = Math.max(170, this.ropeLen - 90 * dt);
      if (this.ropeLen < 96) this.ropeLen = Math.min(96, this.ropeLen + 70 * dt);

      // Acrobat bottom-arc pump torque adds joyful forward swing energy!
      const dx0 = p.x - a.x;
      const dy0 = p.y - a.y;
      if (dy0 > 20) {
        const pump = Math.max(0, 1 - Math.abs(dx0) / (this.ropeLen * 0.95));
        p.vx += 320 * pump * dt;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Exact radial constraint projection onto circle of radius ropeLen
      const dx = p.x - a.x;
      const dy = p.y - a.y;
      const dist = Math.max(0.001, Math.hypot(dx, dy));
      const nx = dx / dist;
      const ny = dy / dist;

      p.x = a.x + nx * this.ropeLen;
      p.y = a.y + ny * this.ropeLen;

      // Remove outward radial velocity component
      const vRad = p.vx * nx + p.vy * ny;
      if (vRad > 0) {
        p.vx -= vRad * nx;
        p.vy -= vRad * ny;
      }

      // Mild tangential damping cap so velocity stays exhilarating yet controllable
      const spd = Math.hypot(p.vx, p.vy);
      if (spd > 760) {
        p.vx *= 760 / spd;
        p.vy *= 760 / spd;
      }

      // Orient acrobat naturally along the swinging rope
      const ropeAngle = Math.atan2(dy, dx) - Math.PI * 0.5;
      p.angle += (ropeAngle - p.angle) * Math.min(1, dt * 14);
    } else {
      // Free ballistic flight
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Gentle air drag & soft ceiling bounce
      p.vx *= Math.pow(0.985, dt);
      if (p.y < CEILING_Y + 14) {
        p.y = CEILING_Y + 14;
        if (p.vy < 0) p.vy = -p.vy * 0.35;
      }

      // Mid-air Tuck Flip rotation
      if (p.tucking && this.mode !== 'title') {
        const spin = 10.6 * dt;
        p.angle += spin;
        p.flipAccum += spin;
        if (p.flipAccum >= Math.PI * 1.92) {
          p.flipAccum -= Math.PI * 2;
          p.flipsThisFlight += 1;
          this.flipsLanded += 1;
          const pts = 150 * this.mult;
          this.score += pts;
          this.audio.playFlipComplete();
          this._spawnConfetti(p.x, p.y, 10, '#1d3c6a');
          this._addPopup(p.x, p.y - 24, `TUCK FLIP! +${pts}`, '#1d3c6a', 1.1);
          this._notify();
        }
      } else {
        // Align gracefully with velocity arc
        const flightAngle = Math.atan2(p.vy, Math.max(120, p.vx)) * 0.55;
        p.angle += (flightAngle - p.angle) * Math.min(1, dt * 8);
      }
    }
  }

  _checkHoops() {
    const p = this.player;
    for (const h of this.world.hoops) {
      if (h.burst) continue;
      const d = Math.hypot(p.x - h.x, p.y - h.y);
      if (d < h.r + 16) {
        h.burst = true;
        if (this.mode !== 'title') {
          this.hoopsBurst += 1;
          this.mult = Math.min(8, this.mult + 1);
          const pts = 200 * this.mult;
          this.score += pts;
          this.hitstop = 0.032;
          this.shake = 4.2;
          this.audio.playHoopBurst(this.mult);
          this._spawnConfetti(h.x, h.y, 18, '#d4412b');
          this._spawnConfetti(h.x, h.y, 10, '#e5a328');
          this._addPopup(h.x, h.y - 26, `HOOP BURST! +${pts}`, '#d4412b', 1.28);
          this._notify();
        }
      }
    }
  }

  _checkTrampolines() {
    const p = this.player;
    if (this.anchor || p.vy <= 0) return;
    for (const tr of this.world.trampolines) {
      if (
        p.x >= tr.x - tr.w * 0.52 &&
        p.x <= tr.x + tr.w * 0.52 &&
        p.y >= tr.y - 18 &&
        p.y <= tr.y + 22
      ) {
        p.y = tr.y - 18;
        p.vy = -Math.max(700, Math.min(840, Math.abs(p.vy) * 1.15));
        p.vx = Math.max(255, p.vx * 1.06);
        tr.bounceAnim = 1.0;

        if (this.mode !== 'title') {
          this.trampolineSaves += 1;
          const pts = 80 * this.mult;
          this.score += pts;
          this.shake = 3.2;
          this.audio.playTrampoline();
          this._spawnConfetti(tr.x, tr.y, 10, '#e5a328');
          this._addPopup(tr.x, tr.y - 26, `NET SAVE! +${pts}`, '#1d3c6a', 1.1);
          this._notify();
        }
      }
    }
  }

  _triggerGameOver() {
    this.phase = 'gameover';
    this.holdingInput = false;
    this.anchor = null;
    this.audio.playFall();

    // Save ghost trace if this is our farthest run in session
    if (this.distMeters > this.bestRunDist && this.curTrace.length > 4) {
      this.bestRunDist = this.distMeters;
      this.ghostTrace = this.curTrace;
    }

    // Persist records
    let changed = false;
    if (this.mode === 'tour' && this.score > this.records.tourBest) {
      this.records.tourBest = this.score;
      changed = true;
    }
    if (this.mode === 'daily') {
      const prev = this.records.dailyDate === this.dailyStr ? this.records.dailyBest : 0;
      if (this.records.dailyDate !== this.dailyStr || this.score > prev) {
        this.records.dailyDate = this.dailyStr;
        this.records.dailyBest = Math.max(prev, this.score);
        changed = true;
      }
    }
    if (changed) this._saveRecords();

    this._notify();
    if (this.cb.onGameOver) {
      this.cb.onGameOver({
        mode: this.mode,
        dailyStr: this.dailyStr,
        score: this.score,
        distMeters: this.distMeters,
        actName: this.actInfo.name,
        hoopsBurst: this.hoopsBurst,
        goldenCount: this.goldenCount,
        flipsLanded: this.flipsLanded,
        trampolineSaves: this.trampolineSaves,
      });
    }
  }

  getGhostPosition() {
    if (this.mode === 'title' || this.ghostTrace.length < 2) return null;
    const t = this.runTime;
    const last = this.ghostTrace[this.ghostTrace.length - 1];
    if (t >= last.t) return null;
    for (let i = 1; i < this.ghostTrace.length; i++) {
      const a = this.ghostTrace[i - 1];
      const b = this.ghostTrace[i];
      if (t <= b.t) {
        const f = (t - a.t) / Math.max(0.001, b.t - a.t);
        return {
          x: a.x + (b.x - a.x) * f,
          y: a.y + (b.y - a.y) * f,
        };
      }
    }
    return null;
  }

  _spawnConfetti(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 12,
        w: 4 + Math.random() * 5,
        h: 3 + Math.random() * 3,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  _addPopup(x, y, text, color, scale = 1.0) {
    this.popups.push({
      x,
      y,
      text,
      color,
      scale,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  _updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 320 * dt;
      pt.rot += pt.vrot * dt;
      pt.life -= dt;
      if (pt.life <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 34 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }
  }

  _notify() {
    if (this.cb.onStateChange) this.cb.onStateChange(this.getHUDState());
  }

  getHUDState() {
    return {
      mode: this.mode,
      phase: this.phase,
      score: this.score,
      distMeters: this.distMeters,
      mult: this.mult,
      actName: this.actInfo.name,
      records: { ...this.records },
      dailyStr: this.dailyStr,
      hoopsBurst: this.hoopsBurst,
      goldenCount: this.goldenCount,
      flipsLanded: this.flipsLanded,
    };
  }
}

export { WORLD_H };
