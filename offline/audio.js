/* ==========================================================================
   offline/audio.js — Studio-Grade Procedural Foley, ASMR & Synth Engine
   Features master DynamicsCompressor, synthesized studio room reverb,
   stereo panning, strict voice throttling (zero spam!), velocity-modulated
   continuous ASMR beds (slime, sand, soap), polyphonic Rhodes/synth + 808
   drum machine for Rhythm Tiles, and bespoke foley palettes per game.
   ========================================================================== */

(() => {
  const MUTE_KEY = 'llc-offline-mute-v1';
  let ctx = null;
  let master = null;
  let dryBus = null;
  let wetBus = null;
  let whiteBuf = null;
  let pinkBuf = null;
  let brownBuf = null;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === '1'; } catch (_) {}

  const throttles = Object.create(null);
  function allow(tag, minMs) {
    const now = performance.now();
    if (now - (throttles[tag] || 0) < minMs) return false;
    throttles[tag] = now;
    return true;
  }

  function buildNoiseBuffers(c) {
    const len = c.sampleRate * 2;
    whiteBuf = c.createBuffer(1, len, c.sampleRate);
    pinkBuf = c.createBuffer(1, len, c.sampleRate);
    brownBuf = c.createBuffer(1, len, c.sampleRate);
    const w = whiteBuf.getChannelData(0);
    const p = pinkBuf.getChannelData(0);
    const b = brownBuf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    let lastB = 0;
    for (let i = 0; i < len; i++) {
      const rnd = Math.random() * 2 - 1;
      w[i] = rnd;
      // Paul Kellet pink noise filter
      b0 = 0.99886 * b0 + rnd * 0.0555179;
      b1 = 0.99332 * b1 + rnd * 0.0750759;
      b2 = 0.96900 * b2 + rnd * 0.1538520;
      b3 = 0.86650 * b3 + rnd * 0.3104856;
      b4 = 0.55000 * b4 + rnd * 0.5329522;
      b5 = -0.7616 * b5 - rnd * 0.0168980;
      p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + rnd * 0.5362) * 0.11;
      b6 = rnd * 0.115926;
      // Smooth brown noise
      lastB = (lastB + 0.02 * rnd) / 1.02;
      b[i] = lastB * 3.4;
    }
  }

  function buildReverbImpulse(c) {
    const dur = 0.42;
    const len = Math.floor(c.sampleRate * dur);
    const imp = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = imp.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, 2.8);
        d[i] = (Math.random() * 2 - 1) * env * 0.45;
      }
    }
    return imp;
  }

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.004;
      comp.release.value = 0.14;

      master = ctx.createGain();
      master.gain.value = 0.85;
      dryBus = ctx.createGain();
      dryBus.gain.value = 0.92;
      wetBus = ctx.createGain();
      wetBus.gain.value = 0.24;

      const conv = ctx.createConvolver();
      conv.buffer = buildReverbImpulse(ctx);

      dryBus.connect(comp);
      wetBus.connect(conv);
      conv.connect(comp);
      comp.connect(master);
      master.connect(ctx.destination);

      buildNoiseBuffers(ctx);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function panNode(c, pan) {
    if (typeof c.createStereoPanner === 'function') {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-0.85, Math.min(0.85, pan || 0));
      return p;
    }
    return c.createGain();
  }

  function route(c, node, wet = 0.15, pan = 0) {
    const p = panNode(c, pan);
    node.connect(p);
    p.connect(dryBus);
    if (wet > 0) {
      const wg = c.createGain();
      wg.gain.value = wet;
      p.connect(wg);
      wg.connect(wetBus);
    }
  }

  window.addEventListener('pointerdown', () => ensure(), { passive: true });
  window.addEventListener('touchstart', () => ensure(), { passive: true });

  function haptic(ms) {
    try { if (!muted && navigator.vibrate) navigator.vibrate(ms); } catch (_) {}
  }

  /* ========================================================================
     1. ASMR & TACTILE PHYSICAL FOLEY
     ======================================================================== */

  // Slime: wet resonant bubble pop (organic downward-then-upward FM water drop)
  function slimePop(size = 1, pan = 0) {
    if (!allow('slimePop', 45)) return;
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const base = (360 + Math.random() * 180) / Math.max(0.6, Math.min(1.8, size));
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * 0.72, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.4, now + 0.048);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);
    osc.connect(g);
    route(c, g, 0.28, pan);
    osc.start(now);
    osc.stop(now + 0.075);
    haptic(6);
  }

  // Slime: smooth glossy knead/squelch (velvety low-pass pink noise + subtle formant sweep)
  function slimeKnead(vel = 0.5, pan = 0, crunchy = false) {
    if (!allow('slimeKnead', 95)) return;
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = pinkBuf;
    const f1 = c.createBiquadFilter();
    f1.type = 'bandpass';
    f1.Q.value = crunchy ? 3.2 : 6.0;
    const startF = crunchy ? 1100 + Math.random() * 900 : 280 + Math.random() * 190;
    f1.frequency.setValueAtTime(startF, now);
    f1.frequency.exponentialRampToValueAtTime(startF * (1.35 + vel * 0.5), now + 0.11);

    const g = c.createGain();
    const peak = Math.min(0.16, 0.04 + vel * 0.1);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.032);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    src.connect(f1).connect(g);
    route(c, g, 0.22, pan);
    src.start(now, Math.random() * 1.4, 0.16);

    // Optional floam micro-crackle clicks
    if (crunchy && Math.random() < 0.7) {
      for (let i = 0; i < 3; i++) {
        const dt = i * 0.022 + Math.random() * 0.015;
        const cs = c.createBufferSource();
        cs.buffer = whiteBuf;
        const hp = c.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 3400 + Math.random() * 2600;
        hp.Q.value = 4.5;
        const cg = c.createGain();
        cg.gain.setValueAtTime(0.07, now + dt);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + dt + 0.012);
        cs.connect(hp).connect(cg);
        route(c, cg, 0.1, pan + (Math.random() - 0.5) * 0.4);
        cs.start(now + dt, Math.random() * 1.5, 0.016);
      }
    }
  }

  // Kinetic Sand: dry velvety granular slice (pink+white dual layer, zero robotic spam)
  function sandSlice(vel = 0.6, pan = 0) {
    if (!allow('sandSlice', 65)) return;
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const dur = 0.09 + Math.min(0.08, vel * 0.05);

    // Warm granular bed
    const s1 = c.createBufferSource();
    s1.buffer = pinkBuf;
    const bp1 = c.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.setValueAtTime(1600 + vel * 900, now);
    bp1.Q.value = 0.9;
    const g1 = c.createGain();
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(Math.min(0.14, 0.04 + vel * 0.09), now + 0.018);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    s1.connect(bp1).connect(g1);
    route(c, g1, 0.12, pan);
    s1.start(now, Math.random() * 1.5, dur + 0.02);

    // Crisp individual micro-grain sparkle
    const s2 = c.createBufferSource();
    s2.buffer = whiteBuf;
    const hp = c.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4200 + Math.random() * 1600;
    const g2 = c.createGain();
    g2.gain.setValueAtTime(0.0001, now);
    g2.gain.linearRampToValueAtTime(Math.min(0.075, 0.02 + vel * 0.05), now + 0.012);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + dur * 0.8);
    s2.connect(hp).connect(g2);
    route(c, g2, 0.08, pan);
    s2.start(now, Math.random() * 1.5, dur);
  }

  // Soft muted sand slab landing thud
  function sandThud(pan = 0) {
    if (!allow('sandThud', 110)) return;
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const s = c.createBufferSource();
    s.buffer = brownBuf;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280, now);
    lp.frequency.exponentialRampToValueAtTime(90, now + 0.14);
    const g = c.createGain();
    g.gain.setValueAtTime(0.22, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
    s.connect(lp).connect(g);
    route(c, g, 0.1, pan);
    s.start(now, Math.random(), 0.16);
  }

  // Soap Carving: crisp dry ceramic peel + micro-flake snaps
  function soapPeel(vel = 0.6, pan = 0, isCubePop = false) {
    if (!allow('soapPeel', isCubePop ? 36 : 68)) return;
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    if (isCubePop) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'triangle';
      const f = 920 + Math.random() * 520;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.42, now + 0.025);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      osc.connect(g);
      route(c, g, 0.18, pan);
      osc.start(now);
      osc.stop(now + 0.035);
      return;
    }
    const s = c.createBufferSource();
    s.buffer = whiteBuf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2800 + vel * 1200, now);
    bp.Q.value = 3.6;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(Math.min(0.1, 0.03 + vel * 0.06), now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    s.connect(bp).connect(g);
    route(c, g, 0.14, pan);
    s.start(now, Math.random() * 1.4, 0.095);
  }

  // Authentic Silicone Pop-It: dual-stage membrane flex + crisp hollow pop
  function siliconePop(pitch = 1, pan = 0, unpop = false) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    // Stage 1: hollow rubber flex thump
    const o1 = c.createOscillator();
    const g1 = c.createGain();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(unpop ? 190 * pitch : 130 * pitch, now);
    o1.frequency.exponentialRampToValueAtTime(unpop ? 95 * pitch : 320 * pitch, now + 0.042);
    g1.gain.setValueAtTime(0.0001, now);
    g1.gain.linearRampToValueAtTime(0.24, now + 0.006);
    g1.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    o1.connect(g1);
    route(c, g1, 0.14, pan);
    o1.start(now);
    o1.stop(now + 0.06);

    // Stage 2: crisp cavity snap
    const o2 = c.createOscillator();
    const g2 = c.createGain();
    o2.type = 'triangle';
    o2.frequency.setValueAtTime((unpop ? 460 : 620) * pitch, now + 0.012);
    o2.frequency.exponentialRampToValueAtTime((unpop ? 240 : 1280) * pitch, now + 0.044);
    g2.gain.setValueAtTime(0.0001, now + 0.012);
    g2.gain.linearRampToValueAtTime(0.16, now + 0.018);
    g2.gain.exponentialRampToValueAtTime(0.0001, now + 0.058);
    o2.connect(g2);
    route(c, g2, 0.18, pan);
    o2.start(now + 0.012);
    o2.stop(now + 0.065);
    haptic(8);
  }

  /* ========================================================================
     2. POLYPHONIC MUSIC INSTRUMENTS & 808 DRUM MACHINE
     ======================================================================== */

  function midiToHz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  // Warm Electric Rhodes Piano / Marimba / Synth Lead / Pluck / Celesta / Chiptune
  function playInstrument(midi, opts = {}) {
    const c = ensure();
    if (!c) return;
    const when = opts.when != null ? opts.when : c.currentTime;
    const dur = opts.dur || 0.42;
    const vol = opts.vol != null ? opts.vol : 0.18;
    const pan = opts.pan || 0;
    const patch = opts.patch || 'rhodes';
    const hz = midiToHz(midi);

    if (patch === 'rhodes') {
      // Warm FM electric piano: fundamental + bell tine harmonic
      const car = c.createOscillator();
      const mod = c.createOscillator();
      const modG = c.createGain();
      const env = c.createGain();
      car.type = 'sine';
      mod.type = 'sine';
      car.frequency.setValueAtTime(hz, when);
      mod.frequency.setValueAtTime(hz * 2, when);
      modG.gain.setValueAtTime(hz * 0.9, when);
      modG.gain.exponentialRampToValueAtTime(1, when + 0.14);
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(vol, when + 0.008);
      env.gain.exponentialRampToValueAtTime(vol * 0.35, when + 0.16);
      env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      mod.connect(modG).connect(car.frequency);
      car.connect(env);
      route(c, env, 0.34, pan);
      car.start(when); mod.start(when);
      car.stop(when + dur + 0.03); mod.stop(when + dur + 0.03);
    } else if (patch === 'synth') {
      // Lush detuned sawtooth through warm resonant low-pass envelope
      const o1 = c.createOscillator();
      const o2 = c.createOscillator();
      const flt = c.createBiquadFilter();
      const env = c.createGain();
      o1.type = 'sawtooth'; o2.type = 'sawtooth';
      o1.frequency.setValueAtTime(hz, when);
      o2.frequency.setValueAtTime(hz * 1.0055, when);
      flt.type = 'lowpass';
      flt.Q.value = 2.4;
      flt.frequency.setValueAtTime(hz * 6, when);
      flt.frequency.exponentialRampToValueAtTime(Math.max(260, hz * 1.4), when + dur * 0.75);
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(vol * 0.75, when + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o1.connect(flt); o2.connect(flt); flt.connect(env);
      route(c, env, 0.3, pan);
      o1.start(when); o2.start(when);
      o1.stop(when + dur + 0.03); o2.stop(when + dur + 0.03);
    } else if (patch === 'marimba') {
      // Concert rosewood marimba: warm resonant fundamental + 4th/10th bar overtones + yarn-mallet click
      const o1 = c.createOscillator();
      const o2 = c.createOscillator();
      const o3 = c.createOscillator();
      const g2 = c.createGain();
      const g3 = c.createGain();
      const env = c.createGain();
      o1.type = 'sine';
      o2.type = 'sine';
      o3.type = 'triangle';
      o1.frequency.setValueAtTime(hz, when);
      o2.frequency.setValueAtTime(hz * 3.98, when);
      o3.frequency.setValueAtTime(hz * 9.8, when);
      g2.gain.setValueAtTime(0.36, when);
      g2.gain.exponentialRampToValueAtTime(0.001, when + 0.065);
      g3.gain.setValueAtTime(0.09, when);
      g3.gain.exponentialRampToValueAtTime(0.001, when + 0.024);
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(vol * 1.15, when + 0.003);
      env.gain.exponentialRampToValueAtTime(vol * 0.42, when + Math.min(0.09, dur * 0.35));
      env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o1.connect(env);
      o2.connect(g2).connect(env);
      o3.connect(g3).connect(env);
      route(c, env, 0.32, pan);
      o1.start(when); o2.start(when); o3.start(when);
      o1.stop(when + dur + 0.02); o2.stop(when + dur + 0.02); o3.stop(when + dur + 0.02);

      // Soft wooden mallet transient (bandpass-filtered noise tap)
      if (pinkBuf) {
        const src = c.createBufferSource();
        src.buffer = pinkBuf;
        const bp = c.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(Math.min(4200, Math.max(700, hz * 2.6)), when);
        bp.Q.value = 3.2;
        const mg = c.createGain();
        mg.gain.setValueAtTime(vol * 0.42, when);
        mg.gain.exponentialRampToValueAtTime(0.0001, when + 0.018);
        src.connect(bp).connect(mg);
        route(c, mg, 0.14, pan);
        src.start(when);
        src.stop(when + 0.022);
      }
    } else if (patch === 'celesta') {
      // Shimmering crystalline bell
      const o1 = c.createOscillator();
      const o2 = c.createOscillator();
      const g2 = c.createGain();
      const env = c.createGain();
      o1.type = 'sine'; o2.type = 'triangle';
      o1.frequency.setValueAtTime(hz, when);
      o2.frequency.setValueAtTime(hz * 3.01, when);
      g2.gain.setValueAtTime(0.24, when);
      g2.gain.exponentialRampToValueAtTime(0.001, when + dur * 0.6);
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(vol, when + 0.005);
      env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o1.connect(env); o2.connect(g2).connect(env);
      route(c, env, 0.45, pan);
      o1.start(when); o2.start(when);
      o1.stop(when + dur + 0.02); o2.stop(when + dur + 0.02);
    } else if (patch === 'bass') {
      const o = c.createOscillator();
      const lp = c.createBiquadFilter();
      const env = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(hz, when);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, when);
      lp.frequency.exponentialRampToValueAtTime(140, when + dur);
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(vol, when + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o.connect(lp).connect(env);
      route(c, env, 0.05, 0);
      o.start(when); o.stop(when + dur + 0.02);
    } else {
      // Crisp chiptune pulse
      const o = c.createOscillator();
      const env = c.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(hz, when);
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(vol * 0.55, when + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
      o.connect(env);
      route(c, env, 0.14, pan);
      o.start(when); o.stop(when + dur + 0.02);
    }
  }

  function drum(kind, whenOpt, vol = 0.24) {
    const c = ensure();
    if (!c) return;
    const t = whenOpt != null ? whenOpt : c.currentTime;
    if (kind === 'kick') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t);
      o.frequency.exponentialRampToValueAtTime(42, t + 0.11);
      g.gain.setValueAtTime(vol * 1.25, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g);
      route(c, g, 0.04, 0);
      o.start(t); o.stop(t + 0.24);
    } else if (kind === 'snare') {
      const s = c.createBufferSource();
      s.buffer = whiteBuf;
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.8;
      const g = c.createGain();
      g.gain.setValueAtTime(vol * 0.7, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
      s.connect(bp).connect(g);
      route(c, g, 0.22, 0);
      s.start(t, Math.random(), 0.15);

      const body = c.createOscillator();
      const bg = c.createGain();
      body.type = 'triangle';
      body.frequency.setValueAtTime(210, t);
      body.frequency.exponentialRampToValueAtTime(110, t + 0.06);
      bg.gain.setValueAtTime(vol * 0.5, t);
      bg.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
      body.connect(bg);
      route(c, bg, 0.1, 0);
      body.start(t); body.stop(t + 0.09);
    } else if (kind === 'hat') {
      const s = c.createBufferSource();
      s.buffer = whiteBuf;
      const hp = c.createBiquadFilter();
      hp.type = 'highpass'; hp.frequency.value = 7200;
      const g = c.createGain();
      g.gain.setValueAtTime(vol * 0.36, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      s.connect(hp).connect(g);
      route(c, g, 0.08, (Math.random() - 0.5) * 0.25);
      s.start(t, Math.random(), 0.055);
    }
  }

  /* ========================================================================
     3. BESPOKE GAME FOLEY PALETTES (Katana, Wood Clack, Laser, Crystal, Card)
     ======================================================================== */

  function katanaSlash(combo = 1, pan = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const s = c.createBufferSource();
    s.buffer = whiteBuf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.Q.value = 3.2;
    bp.frequency.setValueAtTime(4200, t);
    bp.frequency.exponentialRampToValueAtTime(850, t + 0.12);
    const g = c.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
    s.connect(bp).connect(g);
    route(c, g, 0.22, pan);
    s.start(t, Math.random(), 0.14);
    // Juicy harmonic glint on combo
    if (combo > 0) {
      const scale = [64, 67, 69, 71, 74, 76, 79, 83];
      playInstrument(scale[(combo - 1) % scale.length], { patch: 'celesta', dur: 0.22, vol: 0.14, pan });
    }
    haptic(10);
  }

  function woodClack(pitch = 1, pan = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(480 * pitch, t);
    o.frequency.exponentialRampToValueAtTime(220 * pitch, t + 0.036);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.042);
    o.connect(g);
    route(c, g, 0.16, pan);
    o.start(t); o.stop(t + 0.05);
  }

  function cardFlick(pan = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const s = c.createBufferSource();
    s.buffer = pinkBuf;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.setValueAtTime(1800, t);
    bp.frequency.exponentialRampToValueAtTime(3400, t + 0.045);
    bp.Q.value = 1.6;
    const g = c.createGain();
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
    s.connect(bp).connect(g);
    route(c, g, 0.14, pan);
    s.start(t, Math.random(), 0.06);
  }

  function laserPew(pitch = 1, pan = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(980 * pitch, t);
    o.frequency.exponentialRampToValueAtTime(240 * pitch, t + 0.075);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2400;
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    o.connect(lp).connect(g);
    route(c, g, 0.2, pan);
    o.start(t); o.stop(t + 0.09);
  }

  function explosion(big = false) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const dur = big ? 0.45 : 0.24;
    const s = c.createBufferSource();
    s.buffer = brownBuf;
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(big ? 620 : 420, t);
    lp.frequency.exponentialRampToValueAtTime(55, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(big ? 0.34 : 0.22, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(lp).connect(g);
    route(c, g, 0.25, 0);
    s.start(t, Math.random(), dur + 0.02);
    drum('kick', t, big ? 0.32 : 0.2);
    haptic(big ? 28 : 14);
  }

  function fanfare(tier = 1) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    const chords = [
      [60, 64, 67, 72],
      [62, 66, 69, 74, 78],
      [60, 64, 67, 71, 74, 79, 84],
    ];
    const notes = chords[Math.min(2, tier)];
    notes.forEach((m, i) => {
      playInstrument(m, { patch: tier >= 2 ? 'celesta' : 'rhodes', when: t + i * 0.065, dur: 0.55, vol: 0.16, pan: (i / notes.length - 0.5) * 0.7 });
    });
  }

  function click() {
    woodClack(1.4, 0);
  }

  function fail() {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime;
    playInstrument(45, { patch: 'synth', when: t, dur: 0.22, vol: 0.16 });
    playInstrument(41, { patch: 'synth', when: t + 0.09, dur: 0.3, vol: 0.16 });
    haptic(22);
  }

  function score(step = 0, patch = 'marimba') {
    const scale = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
    playInstrument(scale[Math.abs(Math.floor(step)) % scale.length], { patch, dur: 0.26, vol: 0.17 });
  }

  window.ArcSFX = {
    // Raw audio clock access for rhythm games
    getContext: ensure,
    now: () => { const c = ensure(); return c ? c.currentTime : 0; },
    // ASMR & tactile foley
    slimePop,
    slimeKnead,
    sandSlice,
    sandThud,
    soapPeel,
    siliconePop,
    // Musical instruments & drums
    playInstrument,
    drum,
    // Game foley
    katanaSlash,
    woodClack,
    cardFlick,
    laserPew,
    explosion,
    fanfare,
    // Compat helpers
    pop: (p = 1) => siliconePop(p, 0, false),
    squish: (v = 0.6) => slimeKnead(v, 0, false),
    crunch: (v = 0.6) => sandSlice(v, 0),
    slice: () => katanaSlash(1, 0),
    note: (m, d = 0.3, type = 'rhodes', v = 0.18) => playInstrument(m, { dur: d, patch: type === 'triangle' ? 'rhodes' : type === 'square' ? 'chip' : type === 'sawtooth' ? 'synth' : 'marimba', vol: v }),
    click,
    score,
    fail,
    win: () => fanfare(1),
    haptic,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch (_) {}
      return muted;
    },
  };
})();
