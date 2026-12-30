// SPARKGAP — Procedural Web Audio 1912 Rotary Spark-Gap Receiver & Brass Key Synthesizer

export class SparkgapAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.noiseGain = null;
    this.noiseFilter = null;
    this.carrierOsc = null;
    this.carrierSub = null;
    this.carrierGain = null;
    this.keyOsc = null;
    this.keyGain = null;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this._buildRadioChain();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setEnabled(on) {
    this.enabled = on;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (!on) {
      if (this.noiseGain) this.noiseGain.gain.setTargetAtTime(0.0001, now, 0.04);
      if (this.carrierGain) this.carrierGain.gain.setTargetAtTime(0.0001, now, 0.03);
      if (this.keyGain) this.keyGain.gain.setTargetAtTime(0.0001, now, 0.02);
    }
  }

  _buildRadioChain() {
    const ctx = this.ctx;

    // 1. Atmospheric QRN Static (looped noise buffer through warm bandpass)
    const bufLen = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.65 + white * 0.35;
      // Occasional crisp atmospheric lightning crackle
      const crackle = Math.random() < 0.0009 ? (Math.random() - 0.5) * 2.2 : 0;
      data[i] = Math.max(-1, Math.min(1, last * 0.65 + crackle));
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buf;
    noiseSrc.loop = true;

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 920;
    noiseFilter.Q.value = 1.6;

    const noiseGain = ctx.createGain();
    noiseGain.gain.value = 0.0001;

    noiseSrc.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSrc.start();

    this.noiseFilter = noiseFilter;
    this.noiseGain = noiseGain;

    // 2. Rotary Spark-Gap Carrier (characteristic 1912 musical raspy sawtooth + triangle)
    const carrierOsc = ctx.createOscillator();
    const carrierSub = ctx.createOscillator();
    const carrierFilter = ctx.createBiquadFilter();
    const carrierGain = ctx.createGain();

    carrierOsc.type = 'sawtooth';
    carrierOsc.frequency.value = 640;
    carrierSub.type = 'triangle';
    carrierSub.frequency.value = 320;

    carrierFilter.type = 'bandpass';
    carrierFilter.frequency.value = 720;
    carrierFilter.Q.value = 3.8;

    carrierGain.gain.value = 0.0001;

    carrierOsc.connect(carrierFilter);
    carrierSub.connect(carrierFilter);
    carrierFilter.connect(carrierGain);
    carrierGain.connect(ctx.destination);

    carrierOsc.start();
    carrierSub.start();

    this.carrierOsc = carrierOsc;
    this.carrierSub = carrierSub;
    this.carrierGain = carrierGain;

    // 3. Operator's Brass Telegraph Key Sidetone
    const keyOsc = ctx.createOscillator();
    const keyFilter = ctx.createBiquadFilter();
    const keyGain = ctx.createGain();
    keyOsc.type = 'sawtooth';
    keyOsc.frequency.value = 540;
    keyFilter.type = 'bandpass';
    keyFilter.frequency.value = 640;
    keyFilter.Q.value = 4.5;
    keyGain.gain.value = 0.0001;

    keyOsc.connect(keyFilter);
    keyFilter.connect(keyGain);
    keyGain.connect(ctx.destination);
    keyOsc.start();

    this.keyOsc = keyOsc;
    this.keyGain = keyGain;
  }

  // Continuously update live radio audio from tuning proximity, Morse pulse, and Bellini-Tosi RDF null!
  updateRadio(freqKHz, carrierLevel, pitchHz, morseOn, qrnLevel) {
    if (!this.enabled || !this.ctx || !this.noiseGain || !this.carrierGain) return;
    const now = this.ctx.currentTime;

    // Shift static bandpass color subtly as operator turns brass capacitor dial
    const staticCenter = 680 + ((freqKHz - 460) / 100) * 620;
    this.noiseFilter.frequency.setTargetAtTime(staticCenter, now, 0.04);
    const staticVol = 0.022 + qrnLevel * 0.028;
    this.noiseGain.gain.setTargetAtTime(staticVol, now, 0.05);

    const targetGain = morseOn && carrierLevel > 0.02 ? Math.min(0.16, carrierLevel * 0.15) : 0.0001;
    this.carrierOsc.frequency.setTargetAtTime(pitchHz, now, 0.015);
    this.carrierSub.frequency.setTargetAtTime(pitchHz * 0.5, now, 0.015);
    this.carrierGain.gain.setTargetAtTime(targetGain, now, 0.012);
  }

  setKeyDown(down) {
    const ctx = this.ensure();
    if (!ctx || !this.keyGain) return;
    const now = ctx.currentTime;
    this.keyGain.gain.setTargetAtTime(down ? 0.14 : 0.0001, now, 0.008);
  }

  // Mechanical brass ink-stamp click when plotting an RDF bearing
  playInkPlot() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.065);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  // Brass ship's bell victory or error tone
  playDispatchResult(success) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = success ? [523.25, 659.25, 783.99, 1046.5] : [220, 196];
    notes.forEach((f, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = success ? 'sine' : 'sawtooth';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + (success ? 0.85 : 0.45));
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  }
}
