// THERMAL — 1934 Wood-and-Linen Sailplane Energy Exchange, Thermals & Ridge Lift Physics

import { AlpineWorld, todayDateStr, hashString } from './world.js';

const STORAGE_KEY = 'thermal_soaring_records_v1';

export class ThermalSim {
  constructor(audio, callbacks = {}) {
    this.audio = audio;
    this.cb = callbacks;
    this.mode = 'daily'; // 'daily' | 'free'
    this.state = 'title'; // 'title' | 'playing' | 'landed'
    this.records = this._loadRecords();

    this.input = { up: false, down: false, flaps: false };
    this.reset('daily', true);
  }

  _loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { bestKm: 0, bestScore: 0, maxAlt: 0, bestChain: 0 };
  }

  _saveRecords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records));
    } catch (_) {}
  }

  reset(mode = this.mode, keepTitle = false) {
    this.mode = mode;
    const today = todayDateStr();
    const seedNum = mode === 'daily'
      ? hashString(`THERMAL-WIND-${today}`)
      : hashString(`THERMAL-FREE-${Date.now()}-${Math.random()}`);

    this.seedLabel = mode === 'daily' ? `DAILY ${today}` : `WIND #${String(seedNum).slice(0, 5)}`;
    this.world = new AlpineWorld(seedNum);

    this.glider = {
      x: 120,
      alt: 840, // meters above sea level
      speed: 24.5, // m/s (~88 km/h)
      pitch: -0.04, // radians (+ up, - down)
      climbMs: 0, // variometer vertical speed (m/s)
      flaps: 0, // 0..1 smooth deployment
      stalling: false,
      inThermal: false,
      inRidgeLift: false,
    };

    this.trail = []; // wingtip vapor ribbon history [{ x, alt, alpha }]
    this.sparkles = []; // ring collection motes
    this.score = 0;
    this.ringChain = 0;
    this.bestChainThisFlight = 0;
    this.ringsCollected = 0;
    this.maxAltReached = 840;
    this.flightTime = 0;
    this.time = 0;
    this.lastBannerKind = '';
    this.bannerCooldown = 0;
    this.softLanding = true;

    this.state = keepTitle ? 'title' : 'playing';
    this.cb.onHUD && this.cb.onHUD();
  }

  launch() {
    if (this.state !== 'playing') {
      this.reset(this.mode, false);
    }
    this.audio.ensure();
    this.cb.onToast && this.cb.onToast('LAUNCHED FROM WASSERKUPPE · FOLLOW CUMULUS CLOUDS', 'lift');
  }

  getDistanceKm() {
    return Math.max(0, (this.glider.x - 120) / 1000);
  }

  getTimeOfDayInfo() {
    const km = this.getDistanceKm();
    if (km < 5) return { label: 'MORNING RIDGE', phase: km / 5, idx: 0 };
    if (km < 12) return { label: 'HIGH ALPINE NOON', phase: (km - 5) / 7, idx: 1 };
    if (km < 20) return { label: 'ALPENGLOW DUSK', phase: (km - 12) / 8, idx: 2 };
    return { label: 'TWILIGHT SOARING', phase: 1, idx: 3 };
  }

  step(dt) {
    const cdt = Math.min(0.05, dt);
    this.time += cdt;

    // Gentle living autopilot soar during Title Screen!
    if (this.state === 'title') {
      this.glider.x += 72 * cdt;
      this.glider.alt = 840 + Math.sin(this.time * 0.7) * 65;
      this.glider.pitch = Math.cos(this.time * 0.7) * 0.08;
      this.world.ensureGenerated(this.glider.x + 3600);
      this._pushTrail(0.45);
      this.audio.updateFlight(cdt, 86, 0, false);
      return;
    }

    if (this.state !== 'playing') {
      this._updateSparkles(cdt);
      this.audio.updateFlight(cdt, 0, 0, false);
      return;
    }

    this.flightTime += cdt;
    this.bannerCooldown = Math.max(0, this.bannerCooldown - cdt);

    const g = this.glider;

    // Smooth thermal flap deployment
    const flapTarget = this.input.flaps ? 1 : 0;
    g.flaps += (flapTarget - g.flaps) * Math.min(1, cdt * 9);

    // Pitch elevator control
    const pitchRate = 1.15;
    if (this.input.up) {
      g.pitch = Math.min(0.54, g.pitch + pitchRate * cdt);
    } else if (this.input.down) {
      g.pitch = Math.max(-0.56, g.pitch - pitchRate * cdt);
    } else {
      // Natural static longitudinal stability trims gently back toward best glide (-0.045 rad)
      g.pitch += (-0.045 - g.pitch) * Math.min(1, cdt * 1.8);
    }

    // --- Authentic Glider Energy & Polar Aerodynamics ---
    // Gravity along flight path converts altitude <-> airspeed smoothly!
    const gravityAlong = -9.81 * Math.sin(g.pitch);
    // Parasitic + induced drag + flap airbrake drag
    const flapDrag = g.flaps * 2.8;
    const aeroDrag = 0.0042 * g.speed * g.speed + (1.6 / Math.max(10, g.speed)) + flapDrag;
    g.speed += (gravityAlong * 1.35 - aeroDrag * 0.55) * cdt;
    g.speed = Math.max(9.5, Math.min(45, g.speed));

    // Gentle stall nose-drop if pulled steep below 13 m/s (~47 km/h)
    g.stalling = g.speed < 13.0 && g.pitch > 0.14;
    if (g.stalling) {
      g.pitch -= 0.95 * cdt;
      if (this.bannerCooldown <= 0) {
        this.cb.onToast && this.cb.onToast('STALL BUFFET — LOWER NOSE FOR AIRSPEED', 'warn');
        this.bannerCooldown = 2.0;
      }
    }

    // Sample atmospheric lift from Cumulus Thermals & Anabatic Mountain Ridges!
    const lift = this.world.sampleAirLift(g.x, g.alt);
    g.inThermal = lift.thermal > 1.2;
    g.inRidgeLift = lift.ridge > 0.9;

    // Base sink rate from sailplane polar (~0.9 m/s at best glide, higher when diving fast)
    const polarSink = 0.88 + Math.max(0, g.speed - 25) * 0.065;
    // Holding Flaps inside lift boosts climb capture by 45%!
    const liftEfficiency = 1 + g.flaps * 0.45;
    const zoomVy = g.speed * Math.sin(g.pitch) * 0.65;
    const netClimbMs = zoomVy - polarSink + lift.total * liftEfficiency;

    g.climbMs = g.climbMs * 0.8 + netClimbMs * 0.2;

    // Advance glider position (horizontal world speed scaled cleanly for exhilarating cross-country feel)
    const forwardScale = 3.8 * (1 - g.flaps * 0.34);
    const vxWorld = Math.max(22, g.speed * Math.cos(g.pitch) * forwardScale);
    g.x += vxWorld * cdt;
    g.alt += netClimbMs * 16.5 * cdt;

    // Soft upper stratosphere ceiling (~1850m)
    if (g.alt > 1850) {
      g.alt = 1850;
      if (g.pitch > 0) g.pitch *= 0.9;
    }

    if (g.alt > this.maxAltReached) {
      this.maxAltReached = g.alt;
    }

    // Subtle flight status banners
    if (g.inThermal && this.bannerCooldown <= 0 && this.lastBannerKind !== 'thermal') {
      this.lastBannerKind = 'thermal';
      this.bannerCooldown = 3.2;
      this.cb.onToast && this.cb.onToast('▲ CUMULUS THERMAL CORE — HOLD SPACE FOR MAX CLIMB', 'lift');
    } else if (g.inRidgeLift && !g.inThermal && this.bannerCooldown <= 0 && this.lastBannerKind !== 'ridge') {
      this.lastBannerKind = 'ridge';
      this.bannerCooldown = 3.2;
      this.cb.onToast && this.cb.onToast('▲ ANABATIC RIDGE LIFT!', 'lift');
    } else if (!g.inThermal && !g.inRidgeLift) {
      this.lastBannerKind = '';
    }

    // Ensure endless Alpine valley ahead is generated
    this.world.ensureGenerated(g.x + 3800);

    // Check Cloud-Street Wind Ring collection!
    for (const ring of this.world.rings) {
      if (ring.collected) continue;
      if (Math.abs(ring.x - g.x) < 55 && Math.abs(ring.alt - g.alt) < ring.r + 34) {
        ring.collected = true;
        this.ringsCollected += 1;
        this.ringChain += 1;
        if (this.ringChain > this.bestChainThisFlight) this.bestChainThisFlight = this.ringChain;
        const pts = 250 * Math.min(6, this.ringChain);
        this.score += pts;
        // Small invigorating gust boost through the ring!
        g.speed = Math.min(44, g.speed + 3.2);
        this.audio.playRingPass(this.ringChain);
        this.cb.onToast && this.cb.onToast(`✦ CLOUD GATE ${this.ringChain}× (+${pts})`, 'lift');
        this.bannerCooldown = 1.6;
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          this.sparkles.push({
            x: ring.x,
            alt: ring.alt,
            vx: Math.cos(a) * 110,
            vy: Math.sin(a) * 110,
            life: 0.65,
            maxLife: 0.65,
          });
        }
      } else if (ring.x < g.x - 120) {
        // Missed ring resets ring streak
        ring.collected = true;
        this.ringChain = 0;
      }
    }

    // Distance scoring
    this.score = Math.max(this.score, Math.round(this.getDistanceKm() * 140) + this.ringsCollected * 250);

    // Wingtip vapor trail
    const trailStrength = g.speed > 26 || g.inThermal ? 0.72 : 0.32;
    this._pushTrail(trailStrength);
    this._updateSparkles(cdt);

    // Update audio variometer & wind rush
    this.audio.updateFlight(cdt, g.speed * 3.6, g.climbMs, true);

    // Check valley touchdown!
    const groundAlt = this.world.groundAltAt(g.x);
    if (g.alt <= groundAlt + 12) {
      g.alt = groundAlt + 12;
      this.softLanding = g.climbMs > -4.8 && g.pitch > -0.28;
      this._finishFlight();
    }
  }

  _pushTrail(alpha) {
    this.trail.push({ x: this.glider.x, alt: this.glider.alt, alpha });
    if (this.trail.length > 52) this.trail.shift();
  }

  _updateSparkles(dt) {
    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      s.x += s.vx * dt;
      s.alt += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) this.sparkles.splice(i, 1);
    }
  }

  _finishFlight() {
    this.state = 'landed';
    const km = this.getDistanceKm();
    if (this.softLanding) this.score += 300;
    this.audio.playTouchdown(this.softLanding);

    if (km > this.records.bestKm) this.records.bestKm = Number(km.toFixed(2));
    if (this.score > this.records.bestScore) this.records.bestScore = this.score;
    if (Math.round(this.maxAltReached) > this.records.maxAlt) this.records.maxAlt = Math.round(this.maxAltReached);
    if (this.bestChainThisFlight > this.records.bestChain) this.records.bestChain = this.bestChainThisFlight;
    this._saveRecords();

    this.cb.onEnd && this.cb.onEnd();
  }
}
