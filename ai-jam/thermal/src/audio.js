// THERMAL — Authentic Sailplane Audio Variometer, Airspeed Wind & Ring Chimes

// Warm F-Major Pentatonic Wind-Chime Scale for Aerial Ring Chains
const CHIME_SCALE = [349.23, 392.00, 440.00, 523.25, 587.33, 698.46, 783.99, 880.00];

export class ThermalAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.windFilter = null;
    this.windGain = null;
    this.varioTimer = 0;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this._startWindBed();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on && this.windGain && this.ctx) {
      this.windGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.08);
    }
  }

  _startWindBed() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.82 + (Math.random() * 2 - 1) * 0.18;
      data[i] = last;
    }

    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    filter.Q.value = 2.4;

    const gain = ctx.createGain();
    gain.gain.value = 0.0001;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    this.windFilter = filter;
    this.windGain = gain;
  }

  // Update dynamic airspeed wind rush + authentic chopped sailplane audio variometer!
  updateFlight(dt, airspeedKmh, climbMs, isPlaying) {
    if (!this.enabled || !this.ctx || !this.windGain) return;
    const now = this.ctx.currentTime;

    if (!isPlaying) {
      this.windGain.gain.setTargetAtTime(0.0001, now, 0.12);
      return;
    }

    // Airspeed wind rush sweeps smoothly from gentle hush (45 km/h) to brisk silk whistle (145 km/h)
    const normSpd = Math.max(0, Math.min(1, (airspeedKmh - 35) / 115));
    this.windFilter.frequency.setTargetAtTime(240 + normSpd * 860, now, 0.08);
    this.windGain.gain.setTargetAtTime(0.015 + normSpd * 0.075, now, 0.08);

    // Authentic Sailplane Audio Variometer: quiet in normal glide, chopped rising pulse in thermal lift!
    if (climbMs > 0.65) {
      this.varioTimer -= dt;
      if (this.varioTimer <= 0) {
        const strength = Math.min(1, (climbMs - 0.65) / 6.5);
        this.varioTimer = 0.44 - strength * 0.28; // faster cadence in stronger thermal core!
        const freq = 660 + strength * 440;
        const dur = 0.075 + (1 - strength) * 0.04;
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.linearRampToValueAtTime(freq * 1.03, now + dur);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.045 + strength * 0.025, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }
    } else {
      this.varioTimer = Math.min(this.varioTimer, 0.06);
    }
  }

  // Ascending F-major pentatonic harmonic wind-chime on threading a Cloud-Street Ring!
  playRingPass(chainCount = 1) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const idx = Math.min(CHIME_SCALE.length - 1, Math.max(0, chainCount - 1));
    const f = CHIME_SCALE[idx];

    [f, f * 1.5].forEach((freq, i) => {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(i === 0 ? 0.1 : 0.055, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.7);
    });
  }

  // Gentle wooden landing skid touchdown thump
  playTouchdown(soft = true) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = soft ? 'triangle' : 'sawtooth';
    osc.frequency.setValueAtTime(soft ? 140 : 180, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.25);
    g.gain.setValueAtTime(soft ? 0.14 : 0.2, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }
}
