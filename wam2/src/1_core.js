'use strict';
// ================= W.A.M. 2.0 — Core Engine, Font, Saves & Audio =================
const LW = 360, LH = 360;
const Q = location.search;
const TOUCH = /[?&]touch/.test(Q) || (window.matchMedia && matchMedia('(pointer:coarse)').matches);
const DEBUG = /[?&]debug/.test(Q);
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || /[?&]calm/.test(Q);

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');
let VW = LW, VH = LH, OX = 0, OY = 0, PXS = 1;

function resize() {
  const dpr = window.devicePixelRatio || 1;
  const s = Math.max(1, Math.floor(Math.min(innerWidth * dpr / LW, innerHeight * dpr / LH)));
  PXS = s;
  VW = Math.ceil(innerWidth * dpr / s);
  VH = Math.ceil(innerHeight * dpr / s);
  cv.width = VW;
  cv.height = VH;
  ctx.imageSmoothingEnabled = false;
  cv.style.width = (VW * s / dpr) + 'px';
  cv.style.height = (VH * s / dpr) + 'px';
  OX = Math.floor((VW - LW) / 2);
  OY = Math.floor((VH - LH) / 2);
}
addEventListener('resize', resize);
resize();

// ---------- minimalist palette ----------
const COL = {
  bg: '#000000',
  panel: '#08080a',
  white: '#f4f4f6',
  dim: '#888894',
  dark: '#42424e',
  line: '#262630',
  gold: '#ffd659',
  red: '#ff5260',
  green: '#5ee87a',
  blue: '#68a8ff',
  cyan: '#4ce8ff',
  purple: '#b878ff',
  orange: '#ff9642',
};

// ---------- math & color helpers ----------
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function parseHex(c) {
  if (!c || c[0] !== '#') return [255, 255, 255];
  if (c.length === 4) return [parseInt(c[1] + c[1], 16), parseInt(c[2] + c[2], 16), parseInt(c[3] + c[3], 16)];
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}
function hexMix(a, b, t) {
  const A = parseHex(a), Bc = parseHex(b);
  return '#' + A.map((v, i) => clamp(Math.round(v + (Bc[i] - v) * t), 0, 255).toString(16).padStart(2, '0')).join('');
}
const darken = (c, t) => hexMix(c, '#000000', t);
const lighten = (c, t) => hexMix(c, '#ffffff', t);

// ---------- custom fantasy-arcade bitmap font ----------
const GL = {};
for (const k in FONT_GLYPHS) {
  const a = FONT_GLYPHS[k];
  GL[k] = { w: a[0], rows: a.slice(1) };
}
const gCache = new Map();
function glyph(ch) { return GL[ch] || GL[ch.toUpperCase()] || GL['?']; }
function glyphCanvas(ch, col) {
  const key = ch + '|' + col;
  let c = gCache.get(key);
  if (c) return c;
  const g = glyph(ch);
  c = document.createElement('canvas');
  c.width = g.w;
  c.height = 9;
  const x = c.getContext('2d');
  x.fillStyle = col;
  for (let ry = 0; ry < g.rows.length; ry++) {
    const bits = g.rows[ry];
    for (let rx = 0; rx < g.w; rx++) if ((bits >> rx) & 1) x.fillRect(rx, ry, 1, 1);
  }
  if (gCache.size > 2000) gCache.clear();
  gCache.set(key, c);
  return c;
}
function textW(s, sc = 1) {
  let w = 0;
  for (const ch of String(s)) w += (ch === ' ' ? 4 : glyph(ch).w + 1);
  return Math.max(0, w - 1) * sc;
}
function T(s, x, y, col = COL.white, sc = 1, align = 'l', shadow = null) {
  s = String(s);
  if (align === 'c') x -= Math.floor(textW(s, sc) / 2);
  else if (align === 'r') x -= textW(s, sc);
  x = Math.round(x);
  y = Math.round(y);
  if (shadow) T(s, x + sc, y + sc, shadow, sc, 'l', null);
  for (const ch of s) {
    if (ch === ' ') { x += 4 * sc; continue; }
    const c = glyphCanvas(ch, col);
    ctx.drawImage(c, x, y, c.width * sc, 9 * sc);
    x += (c.width + 1) * sc;
  }
}
function wrap(s, maxW) {
  const out = [];
  for (const para of String(s).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const t = line ? line + ' ' + word : word;
      if (textW(t) > maxW && line) { out.push(line); line = word; }
      else line = t;
    }
    if (line || para === '') out.push(line);
  }
  return out;
}

// ---------- minimalist drawing primitives ----------
function rect(x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function frame(x, y, w, h, col) {
  rect(x, y, w, 1, col);
  rect(x, y + h - 1, w, 1, col);
  rect(x, y, 1, h, col);
  rect(x + w - 1, y, 1, h, col);
}
function corners(x, y, w, h, col, l = 4) {
  rect(x, y, l, 1, col); rect(x, y, 1, l, col);
  rect(x + w - l, y, l, 1, col); rect(x + w - 1, y, 1, l, col);
  rect(x, y + h - 1, l, 1, col); rect(x, y + h - l, 1, l, col);
  rect(x + w - l, y + h - 1, l, 1, col); rect(x + w - 1, y + h - l, 1, l, col);
}
function bar(x, y, w, h, f, col, bg = '#181820') {
  rect(x, y, w, h, bg);
  const fw = Math.max(0, Math.round(w * clamp(f, 0, 1)));
  if (fw > 0) rect(x, y, fw, h, col);
}
function panel(x, y, w, h, col = COL.line, fill = COL.panel) {
  rect(x, y, w, h, fill);
  frame(x, y, w, h, col);
  // minimalist 1px notched corners
  rect(x, y, 1, 1, '#000');
  rect(x + w - 1, y, 1, 1, '#000');
  rect(x, y + h - 1, 1, 1, '#000');
  rect(x + w - 1, y + h - 1, 1, 1, '#000');
  rect(x + 1, y + 1, 1, 1, col);
  rect(x + w - 2, y + 1, 1, 1, col);
  rect(x + 1, y + h - 2, 1, 1, col);
  rect(x + w - 2, y + h - 2, 1, 1, col);
}
function slotBox(x, y, w, h, col = COL.line, fill = '#060608') {
  rect(x, y, w, h, fill);
  frame(x, y, w, h, col);
}
let UI = [], mouse = { x: -1, y: -1 };
function hit(x, y, w, h, fn, extra) {
  UI.push(Object.assign({ x, y, w, h, fn }, extra || null));
}
function btn(x, y, w, h, label, fn, o = {}) {
  const hov = !o.dis && mouse.x >= x && mouse.x < x + w && mouse.y >= y && mouse.y < y + h;
  const bc = o.dis ? '#202028' : o.sel ? (o.border || COL.white) : hov ? COL.white : (o.border || COL.dark);
  const bg = o.fill || (o.sel ? '#161620' : hov ? '#14141c' : '#08080c');
  rect(x, y, w, h, bg);
  frame(x, y, w, h, bc);
  rect(x, y, 1, 1, '#000'); rect(x + w - 1, y, 1, 1, '#000');
  rect(x, y + h - 1, 1, 1, '#000'); rect(x + w - 1, y + h - 1, 1, 1, '#000');
  if (label) {
    const sc = o.sc || 1;
    const tc = o.dis ? COL.dark : (o.col || (o.sel ? COL.white : COL.white));
    T(label, x + Math.floor(w / 2), y + Math.floor((h - 8 * sc) / 2), tc, sc, 'c');
  }
  if (o.badge) {
    rect(x + w - 5, y + 2, 3, 3, typeof o.badge === 'string' ? o.badge : COL.gold);
  }
  if (!o.dis && fn) UI.push({ x, y, w, h, fn });
}

function fmtNum(n) {
  n = Math.round(n);
  if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e4) return (n / 1e3).toFixed(1) + 'K';
  return String(n);
}

// ---------- audio (crisp arcade synth) ----------
let AC = null, master = null, noiseBuf = null;
function audio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      master = AC.createGain();
      master.gain.value = 0.24;
      master.connect(AC.destination);
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.4, AC.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { AC = null; }
  }
  if (AC && AC.state === 'suspended') AC.resume();
}
function isMuted() { return !!(meta && meta.mute); }
function tone(f, d, type = 'square', vol = 0.22, slide = 0, delay = 0) {
  if (!AC || isMuted()) return;
  const t = AC.currentTime + delay, o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g); g.connect(master);
  o.start(t); o.stop(t + d + 0.03);
}
function noise(d, vol = 0.22, freq = 1400, delay = 0) {
  if (!AC || isMuted()) return;
  const t = AC.currentTime + delay, s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
  s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.9;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + d);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t); s.stop(t + d + 0.03);
}
const SFX = {
  click() { tone(700, .028, 'square', .09); },
  hit() { tone(440, .05, 'square', .14, -180); noise(.05, .16, 1800); },
  crit() { tone(880, .06, 'square', .18); tone(1320, .09, 'square', .15, 0, .04); noise(.07, .24, 3400); },
  arrow() { noise(.045, .16, 4600); tone(1200, .045, 'triangle', .08, -600); },
  cast() { tone(520, .09, 'sine', .16, 360); },
  hurt() { noise(.1, .28, 520); tone(130, .1, 'sawtooth', .12, -55); },
  block() { tone(1650, .09, 'square', .1, -400); noise(.04, .18, 5200); },
  kill() { tone(360, .07, 'square', .14, 420); noise(.12, .2, 950, .015); },
  drop() { [784, 1046, 1318].forEach((f, i) => tone(f, .07, 'square', .1, 0, i * .05)); },
  smelt() { tone(260, .06, 'sawtooth', .12, 180); noise(.06, .14, 2400, .02); },
  forge() { [440, 659, 880, 1175].forEach((f, i) => tone(f, .09, 'square', .13, 0, i * .06)); },
  lvl() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .09, 'square', .14, 0, i * .06)); },
  goblet() { [587, 880, 1175].forEach((f, i) => tone(f, .11, 'triangle', .18, 0, i * .05)); },
  ult() { tone(196, .35, 'sawtooth', .16, 220); tone(392, .3, 'square', .14, 320, .08); tone(784, .35, 'square', .14, 420, .18); noise(.35, .24, 1400, .04); },
  boss() { tone(98, .55, 'sawtooth', .18, -35); noise(.35, .25, 420); },
  win() { [523, 659, 784, 659, 1046].forEach((f, i) => tone(f, .11, 'square', .13, 0, i * .08)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, .16, 'triangle', .18, 0, i * .12)); },
};

// ---------- 3-Slot Save System (wam_save_v2) ----------
const SAVE_KEY = 'wam_save_v2';
let meta = { v: 2, mute: false, speed: 1, slots: [null, null, null] };
let activeSlot = 0;
let save = null;

function createSlotSave(cls) {
  const s = {
    v: 2,
    cls,
    lvl: 1,
    xp: 0,
    stats: { vig: 0, mig: 0, grd: 0, hst: 0, prc: 0 }, // 1 pt per level after 1, free respec
    spec: null,       // Tier-1 Evolution at Lv 8 (PERMANENT LOCK!)
    spec2: null,      // Tier-2 Ascension at Lv 14 (2 branches per Tier-1, PERMANENT LOCK!)
    skills: {},       // nodeId -> 1, free respec
    gear: { weapon: null, helm: null, armor: null, boots: null, ring: null, charm: null },
    inv: [],
    scrap: 0,
    smelt: 0,         // progress toward next escalating forge
    forgeTier: 0,     // 0=Blue, 1=Green, 2=Red, 3=Ancient, 4=Mythic (cycles)
    autoSmelt: -1,    // -1 off, 0 Plain, 1 Blue, 2 Green
    cleared: {},      // stageId -> true
    selStage: '1-1',
    gobletsOwned: [], // array of goblet ids
    gobletsEq: [null, null, null], // [75% slot, 50% slot, 25% slot]
    endlessBest: 0,
    endlessStart: 1,  // Saved Endless Abyss checkpoint floor (defaults to max(1, best - 2))
    kills: 0,
    runs: 0,
    nextId: 1,
    seenTips: {},
  };
  save = s;
  if (typeof makeStarterWeapon === 'function') {
    s.gear.weapon = makeStarterWeapon(cls);
  }
  return s;
}

function loadMeta() {
  try {
    const raw = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (raw && raw.v === 2 && Array.isArray(raw.slots) && raw.slots.length === 3) {
      meta = raw;
      if (meta.speed !== 1 && meta.speed !== 2) meta.speed = 1;
      return;
    }
  } catch (e) {}
  meta = { v: 2, mute: false, speed: 1, slots: [null, null, null] };
}
function persist() {
  try {
    if (save && activeSlot >= 0 && activeSlot < 3) meta.slots[activeSlot] = save;
    localStorage.setItem(SAVE_KEY, JSON.stringify(meta));
  } catch (e) {}
}
function selectSlot(i) {
  activeSlot = i;
  save = meta.slots[i];
  if (save) {
    if (save.spec2 === undefined) save.spec2 = null;
    if (!save.endlessStart || save.endlessStart < 1) {
      save.endlessStart = Math.max(1, (save.endlessBest || 0) - 2);
    }
  }
}
function startNewSlot(i, cls) {
  activeSlot = i;
  save = createSlotSave(cls);
  meta.slots[i] = save;
  persist();
}
function deleteSlot(i) {
  meta.slots[i] = null;
  if (activeSlot === i) save = null;
  persist();
}
