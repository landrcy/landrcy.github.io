// SWITCHYARD — Procedural Web Audio Signal Box Lever Clank, Steam Whistle & Depot Bell

export class SwitchyardAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = on;
  }

  // Heavy iron interlocking switch-lever KA-CLANK!
  playSwitchThrow(toBranchB = false) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;

    const clicks = [
      { t: 0, f0: toBranchB ? 320 : 260, f1: 95, dur: 0.06, gain: 0.16 },
      { t: 0.055, f0: toBranchB ? 480 : 390, f1: 140, dur: 0.08, gain: 0.14 },
    ];
    for (const c of clicks) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(c.f0, now + c.t);
      osc.frequency.exponentialRampToValueAtTime(c.f1, now + c.t + c.dur);
      g.gain.setValueAtTime(c.gain, now + c.t);
      g.gain.exponentialRampToValueAtTime(0.001, now + c.t + c.dur + 0.01);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now + c.t);
      osc.stop(now + c.t + c.dur + 0.02);
    }
  }

  // Locked lever mechanical rattle (interlocking prevented unsafe throw!)
  playLockedRattle() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const t = now + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 150;
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.045);
    }
  }

  // Trackside semaphore signal arm toggle
  playSignalToggle(isGreen) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isGreen ? 440 : 310, now);
    osc.frequency.exponentialRampToValueAtTime(isGreen ? 660 : 220, now + 0.09);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  // Classic Swiss / Alpine 3-chime steam whistle chord when a train departs!
  playTrainWhistle(isExpress = false) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chord = isExpress ? [523.25, 659.25, 783.99] : [349.23, 440.0, 523.25];
    chord.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f * 0.98, now);
      osc.frequency.linearRampToValueAtTime(f, now + 0.06);
      filter.type = 'bandpass';
      filter.frequency.value = f * 1.4;
      filter.Q.value = 3.5;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.055 : 0.038, now + 0.05);
      g.gain.setValueAtTime(idx === 0 ? 0.055 : 0.038, now + 0.28);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.56);
      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.58);
    });
  }

  // Brass chalet depot arrival bell (Ding-Ding!)
  playArrivalBell() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1174.66].forEach((f, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.55);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  // Low brass collision / misroute warning horn
  playAlertHorn() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [185, 220].forEach((f) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = f;
      filter.type = 'lowpass';
      filter.frequency.value = 520;
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
      osc.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.55);
    });
  }

  // Pass completion Alpine brass fanfare
  playPassVictory() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      const t = now + i * 0.1;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.85);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }
}
