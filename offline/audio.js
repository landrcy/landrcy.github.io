/* ==========================================================================
   offline/audio.js — Procedural Web Audio Synthesizer & ASMR Sound Engine
   Generates squishy slime, crisp sand crunch, bubble pops, piano chords,
   katana slices, and arcade effects with zero external audio files.
   ========================================================================== */

(() => {
  const MUTE_KEY = 'llc-offline-mute-v1';
  let ctx = null;
  let noiseBuf = null;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (_) {}

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (!noiseBuf && ctx) {
      const len = ctx.sampleRate * 0.5;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function unlock() {
    ensureCtx();
  }
  window.addEventListener('pointerdown', unlock, { passive: true });
  window.addEventListener('touchstart', unlock, { passive: true });

  function vibrate(ms) {
    try { if (!muted && navigator.vibrate) navigator.vibrate(ms); } catch (_) {}
  }

  function pop(pitch = 1) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    const base = 240 * pitch;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.5, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(base * 0.75, now + 0.095);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.11);
    vibrate(8);
  }

  let lastSquish = 0;
  function squish(intensity = 0.7) {
    const nowMs = performance.now();
    if (nowMs - lastSquish < 55) return;
    lastSquish = nowMs;
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;

    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 5.5;
    const startF = 260 + Math.random() * 240;
    bp.frequency.setValueAtTime(startF, now);
    bp.frequency.exponentialRampToValueAtTime(startF * (1.7 + intensity * 0.7), now + 0.08);

    const g = c.createGain();
    const vol = Math.min(0.24, 0.08 + intensity * 0.14);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    src.connect(bp).connect(g).connect(c.destination);
    src.start(now, Math.random() * 0.25, 0.12);
  }

  let lastCrunch = 0;
  function crunch(intensity = 0.7) {
    const nowMs = performance.now();
    if (nowMs - lastCrunch < 38) return;
    lastCrunch = nowMs;
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;

    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const hp = c.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2200 + Math.random() * 2400, now);
    hp.Q.value = 1.4;

    const g = c.createGain();
    const vol = Math.min(0.22, 0.05 + intensity * 0.14);
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    src.connect(hp).connect(g).connect(c.destination);
    src.start(now, Math.random() * 0.35, 0.07);
  }

  function note(midi, dur = 0.26, type = 'triangle', vol = 0.2) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const freq = 440 * Math.pow(2, (midi - 69) / 12);
    const osc = c.createOscillator();
    const osc2 = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);
    const g2 = c.createGain();
    g2.gain.value = 0.16;

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(g);
    osc2.connect(g2).connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  function slice() {
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.4;
    bp.frequency.setValueAtTime(3400, now);
    bp.frequency.exponentialRampToValueAtTime(700, now + 0.11);
    const g = c.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(bp).connect(g).connect(c.destination);
    src.start(now, 0, 0.13);
    vibrate(10);
  }

  function click() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.03);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  }

  function score(step = 0) {
    const scale = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
    note(scale[step % scale.length], 0.2, 'triangle', 0.18);
  }

  function fail() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.28);
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.31);
    vibrate(25);
  }

  function win() {
    [60, 64, 67, 72].forEach((m, i) => {
      setTimeout(() => note(m, 0.32, 'triangle', 0.18), i * 80);
    });
  }

  window.ArcSFX = {
    pop,
    squish,
    crunch,
    note,
    slice,
    click,
    score,
    fail,
    win,
    vibrate,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (_) {}
      return muted;
    },
  };
})();
