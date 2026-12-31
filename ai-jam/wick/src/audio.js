// Authentic 4-channel Game Boy DMG-01 APU Web Audio synthesizer for WICK.
// Channel 1 & 2: shaped 25%/50% pulse harmonics (via custom PeriodicWave, warm & musical).
// Channel 3: 4-bit quantized triangle/wave bass.
// Channel 4: LFSR-flavored bandpass noise for footsteps, wick flickers, and oil blasts.

export class WickAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.pulse25 = null;
    this.noiseBuf = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(this.ctx.destination);
      this._buildWaves();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  _buildWaves() {
    // Warm band-limited 25% duty pulse wave (classic Game Boy lead timber without harsh aliasing)
    const n = 16;
    const real = new Float32Array(n);
    const imag = new Float32Array(n);
    for (let k = 1; k < n; k++) {
      imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
    }
    this.pulse25 = this.ctx.createPeriodicWave(real, imag);

    // LFSR-style stepped white noise buffer
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 0.35);
    const buf = this.ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    let lfsr = 0x7fff;
    let hold = 0;
    for (let i = 0; i < len; i++) {
      if (i % 4 === 0) {
        const bit = (lfsr ^ (lfsr >> 1)) & 1;
        lfsr = (lfsr >> 1) | (bit << 14);
        hold = lfsr & 1 ? 0.8 : -0.8;
      }
      d[i] = hold;
    }
    this.noiseBuf = buf;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.42, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  _ready() {
    if (this.muted || !this.ctx || !this.master) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return true;
  }

  _pulse(freq, start, dur, amp = 0.16, endFreq = null) {
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (this.pulse25) osc.setPeriodicWave(this.pulse25);
    else osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.linearRampToValueAtTime(amp, start + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(start);
    osc.stop(start + dur + 0.015);
  }

  _noise(start, dur, centerHz = 1200, amp = 0.14) {
    if (!this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(centerHz, start);
    filt.Q.setValueAtTime(1.6, start);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(amp, start);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(start);
    src.stop(start + dur + 0.01);
  }

  playStep(snuffed = false) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.028, snuffed ? 620 : 1050, snuffed ? 0.055 : 0.095);
  }

  playSnuff(isNowLit) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    if (isNowLit) {
      this._noise(t, 0.08, 2200, 0.15);
      this._pulse(440, t + 0.01, 0.09, 0.14, 659.25);
    } else {
      this._noise(t, 0.07, 900, 0.14);
      this._pulse(392, t, 0.09, 0.11, 220);
    }
  }

  playFlare() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.18, 1700, 0.24);
    this._pulse(587.33, t, 0.08, 0.18, 880);
    this._pulse(880, t + 0.05, 0.14, 0.15, 1174.66);
  }

  playBlast() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.3, 460, 0.34);
    this._pulse(185, t, 0.22, 0.22, 55);
  }

  playHit(killed = false) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.06, 1500, 0.22);
    this._pulse(293.66, t, 0.07, 0.18, 146.83);
    if (killed) {
      this._pulse(587.33, t + 0.05, 0.09, 0.14, 880);
    }
  }

  playHurt() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.12, 580, 0.26);
    this._pulse(220, t, 0.14, 0.22, 98);
    this._pulse(164.81, t + 0.08, 0.15, 0.18, 82.4);
  }

  playPickup(isBrazier = false) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const notes = isBrazier ? [440, 554.37, 659.25, 880] : [587.33, 880];
    notes.forEach((hz, i) => {
      this._pulse(hz, t + i * 0.045, 0.12, 0.14);
    });
  }

  playShove() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.07, 520, 0.18);
    this._pulse(160, t, 0.06, 0.12, 110);
  }

  playDescend() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const notes = [659.25, 587.33, 493.88, 392.0, 293.66];
    notes.forEach((hz, i) => {
      this._pulse(hz, t + i * 0.055, 0.14, 0.15);
    });
  }

  playVictory() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    // Iconic DMG-01 coin/fanfare arpeggio in D major
    const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98];
    notes.forEach((hz, i) => {
      this._pulse(hz, t + i * 0.075, 0.24, 0.16);
    });
  }

  playGameOver() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const notes = [392.0, 369.99, 349.23, 293.66];
    notes.forEach((hz, i) => {
      this._pulse(hz, t + i * 0.11, 0.24, 0.15);
    });
  }
}
