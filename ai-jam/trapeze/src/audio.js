// 1926 Parisian Salon acoustic Web Audio synthesizer for TRAPEZE:
// Upright double-bass bar catches, muted brass cornet apex chords, tissue-paper hoop pops,
// canvas trampoline drum thumps, and snare-brush flip whooshes.

const BASS_NOTES = [130.81, 146.83, 164.81, 196.0, 220.0, 246.94, 261.63]; // C major pentatonic/jazz
const BRASS_CHORDS = [
  [261.63, 329.63, 392.0],    // C
  [293.66, 369.99, 440.0],    // D
  [329.63, 415.30, 493.88],   // E
  [392.0, 493.88, 587.33],    // G
  [440.0, 554.37, 659.25],    // A
];

export class TrapezeAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuf = null;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.65;
      this.master.connect(this.ctx.destination);

      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 0.3);
      const buf = this.ctx.createBuffer(1, len, sr);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.muted ? 0 : 0.65, this.ctx.currentTime, 0.02);
    }
    return this.muted;
  }

  _ready() {
    if (this.muted || !this.ctx || !this.master) return false;
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return true;
  }

  // Warm upright double-bass pluck + rope snap on catching a brass bar
  playCatch(combo = 0) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const hz = BASS_NOTES[combo % BASS_NOTES.length];
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(hz * 1.03, t);
    osc.frequency.exponentialRampToValueAtTime(hz, t + 0.04);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(720, t);
    filt.frequency.exponentialRampToValueAtTime(220, t + 0.24);
    g.gain.setValueAtTime(0.28, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.3);

    this._noise(t, 0.035, 1600, 2.5, 0.12);
  }

  // Muted jazz brass horn triad on Golden Apex Release!
  playGoldenRelease(mult = 1) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const chord = BRASS_CHORDS[(mult - 1) % BRASS_CHORDS.length];
    chord.forEach((hz, idx) => {
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(hz, t + idx * 0.02);
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(1150, t);
      filt.Q.setValueAtTime(2.2, t);
      g.gain.setValueAtTime(0.001, t + idx * 0.02);
      g.gain.linearRampToValueAtTime(0.11, t + idx * 0.02 + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.32);
      osc.connect(filt);
      filt.connect(g);
      g.connect(this.master);
      osc.start(t + idx * 0.02);
      osc.stop(t + 0.35);
    });
  }

  playNormalRelease() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.09, 1100, 1.4, 0.12);
  }

  // Tissue-paper hoop pop + sparkling chime
  playHoopBurst(mult = 1) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    this._noise(t, 0.12, 2400, 1.2, 0.24);
    const base = 523.25 * Math.pow(1.06, Math.min(8, mult));
    [1, 1.25, 1.5].forEach((r, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * r, t + i * 0.03);
      g.gain.setValueAtTime(0.13, t + i * 0.03);
      g.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t + i * 0.03);
      osc.stop(t + 0.36);
    });
  }

  playFlipComplete() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(659.25, t);
    osc.frequency.exponentialRampToValueAtTime(987.77, t + 0.11);
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  // Tensioned canvas trampoline drum bounce
  playTrampoline() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.22);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  playFall() {
    if (!this._ready()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(78, t + 0.28);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  _noise(start, dur, hz, q, amp) {
    if (!this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(hz, start);
    filt.Q.setValueAtTime(q, start);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(amp, start);
    g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(start);
    src.stop(start + dur + 0.01);
  }
}
