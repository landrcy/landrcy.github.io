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
    spec: null,       // chosen at Lv 5+, freely swappable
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
// ================= W.A.M. 2.0 — Minimalist Pixel Art & Monochrome Backdrops =================
// Strict visual rule: Pure black outlines + crisp 1-color (or white + 1 accent) silhouettes.
// Characters: '#' = primary (white or enemy color), 'A' = accent, 'k' = black interior cut.

const SPR = {
  // ---- Heroes (12x12 base, drawn white + 1 class/weapon accent) ----
  warrior: [
    "....####....",
    "...######...",
    "...#k##k#...",
    "...######...",
    "....####....",
    "..A######A..",
    "..########..",
    "..##AAAA##..",
    "...######...",
    "...##..##...",
    "...##..##...",
    "..###..###..",
  ],
  archer: [
    "....AAAA....",
    "...A####A...",
    "..A#k##k#...",
    "...######...",
    "....####....",
    "..A######...",
    ".AA######...",
    "..########..",
    "...######...",
    "...##..##...",
    "...##..##...",
    "...##..##...",
  ],
  mage: [
    ".....AA.....",
    "....AAAA....",
    "...AAAAAA...",
    "..AAAAAAAA..",
    ".AAAAAAAAAA.",
    "...#k##k#...",
    "...######...",
    "..###AA###..",
    ".####AA####.",
    "..###AA###..",
    "..########..",
    ".##########.",
  ],
  grave: [
    "..####..",
    ".######.",
    ".##kk##.",
    ".#kkkk#.",
    ".##kk##.",
    ".######.",
    "########",
  ],

  // ---- Hero Weapon Overlays (drawn at hero's right hand & in gear slots) ----
  w_sword: [
    "......##",
    ".....###",
    "....###.",
    "...###..",
    ".A###...",
    "..AA....",
    ".A.A....",
    "A.......",
  ],
  w_axe: [
    ".....#...",
    "....###..",
    "...##AAA.",
    "...###AA.",
    "..##..AA.",
    "..##..A..",
    ".##......",
    "##.......",
    "A........",
  ],
  // Crisp crossed twin curved daggers with distinct guards & pommels
  w_twin: [
    "##....##",
    ".##..##.",
    "..####..",
    "...##...",
    ".A####A.",
    "..A..A..",
    ".A....A.",
    "........",
  ],
  w_shortbow: [
    "..AA....",
    ".#..A...",
    ".#...A..",
    ".#...A..",
    "######A#",
    ".#...A..",
    ".#...A..",
    ".#..A...",
    "..AA....",
  ],
  w_crossbow: [
    "....AA...",
    "...A..A..",
    "..A..#...",
    "######A##",
    "..A..#...",
    "...A..A..",
    "....AA...",
  ],
  w_chakram: [
    "...###...",
    "....###..",
    ".#.AAA.#.",
    "##A...A##",
    "##A...A##",
    "##A...A##",
    ".#.AAA.#.",
    "..###....",
    "...###...",
  ],
  w_wand: [
    ".....A..",
    "....A#A.",
    ".....A..",
    "....#...",
    "...#....",
    "..#.....",
    ".A......",
  ],
  w_staff: [
    ".....AAA.",
    "....A..#A",
    "....A.##A",
    ".....A##.",
    ".....##..",
    "....##...",
    "...##....",
    "..##.....",
    ".A#......",
  ],
  w_tome: [
    ".###.###.",
    "####k####",
    "##k#k#k##",
    "####k####",
    "##k#k#k##",
    "####k####",
    "AAAAkAAAA",
    ".AAAAAAA.",
  ],

  // ---- Spec Crown/Halo/Aura Marks (drawn above hero head) ----
  s_paladin: ["..A..", "AAAAA", "..A.."],
  s_berserker: ["A...A", "AA.AA"],
  s_blademaster: [".A.A.", "A###A"],
  s_ranger: ["A..A", "A##A"],
  s_deadeye: [".AAA.", "A.A.A", ".AAA."],
  s_tempest: ["..AA.", ".AA..", "..AA.", ".A..."],
  s_pyro: ["..A..", ".A#A.", "A###A"],
  s_cryo: ["A.A.A", ".AAA.", "A.A.A"],
  s_chrono: [".AAA.", "A.k.A", ".AAA."],

  // ================= 33 REGULAR ENEMIES (1 Bold Color + Crisp Black Cuts) =================
  // ---- Act I ----
  slime: [
    "....####....",
    "..########..",
    ".##########.",
    ".##k####k##.",
    "###k####k###",
    "############",
    ".##########.",
  ],
  minislime: [
    "..####..",
    ".######.",
    "##k##k##",
    "########",
    ".######.",
  ],
  bat: [
    "#..........#",
    "##..####..##",
    "############",
    ".###k##k###.",
    "..#.#kk#.#..",
    ".....##.....",
  ],
  goblin: [
    "....####....",
    "#..######..#",
    "###k####k###",
    "..########..",
    "....####....",
    "..########..",
    ".##########.",
    "..########..",
    "...##..##...",
    "..###..###..",
  ],
  beetle: [
    "..##.........",
    ".#..#..####..",
    "#....#######.",
    ".#..###k##k##",
    "..#####k##k##",
    "...#########.",
    "..#..#..#..#.",
    ".#..#....#..#",
    ".............",
  ],
  wasp: [
    ".....###..##..",
    "....#..###..#.",
    ".....###.###..",
    ".###..###.....",
    "##k########...",
    ".#####k#k###..",
    "..##..##k#k##.",
    "........#####.",
    "...........###",
    ".............#",
  ],
  hobgob: [
    "..#..#....#...",
    ".###.##..##...",
    ".###.######...",
    "..#.##k##k##..",
    "..#.########..",
    "..#.###kk###..",
    "..##########..",
    "..#.######.##.",
    "..#.######.##.",
    "....##..##....",
    "...###..###...",
  ],
  boar: [
    "....##........",
    "..######......",
    "#k########....",
    "###########.#.",
    "###k#########.",
    "##..#########.",
    "....##.##.##..",
    "...###.##.###.",
  ],
  shroom: [
    "...#######...",
    ".###k###k###.",
    "####k###k####",
    "##k#######k##",
    "#############",
    ".###########.",
    "...#######...",
    "...#k###k#...",
    "...#######...",
    "...##...##...",
  ],
  puffball: [
    ".#....#...#.",
    "....#....#..",
    "...######...",
    "..########..",
    ".###k##k###.",
    ".##########.",
    "..########..",
    "..#.#..#.#..",
    ".#..#..#..#.",
  ],

  // ---- Act II ----
  wolf: [
    ".#.#..........",
    ".####.........",
    "#k#####.....#.",
    "############.#",
    "####k#######..",
    "...#########..",
    "...##.##.##...",
    "..###.##.###..",
  ],
  totem: [
    "..######..",
    ".########.",
    ".#kk##kk#.",
    ".########.",
    ".##kkkk##.",
    ".########.",
    ".#k#kk#k#.",
    ".########.",
    "..######..",
    ".########.",
  ],
  thornling: [
    ".#..#.#..#.",
    "..#######..",
    ".###k#k###.",
    "###.###.###",
    "#..#####..#",
    "..###k###..",
    ".#.#####.#.",
    "#..##.##..#",
    "...##.##...",
    "..##...##..",
  ],
  imp: [
    ".#......#...",
    "..######....",
    "..#k##k#....",
    "...####...#.",
    ".########.#.",
    "..######.##.",
    "...####..#..",
    "..##..##....",
    ".##....##...",
  ],
  spider: [
    "#...####...#",
    ".#.#k##k#.#.",
    "..########..",
    "#.##k##k##.#",
    ".#.######.#.",
    "..#.#kk#.#..",
    ".#..####..#.",
    "#..........#",
  ],
  crow: [
    "....####......",
    "...######.....",
    "..##k#####....",
    "####.######...",
    "..##.#######..",
    "....#########.",
    ".....######.##",
    "......#..#..##",
    ".....##..##...",
  ],
  golem: [
    "...######...",
    "..###kk###..",
    ".####k#####.",
    "############",
    "###k####k###",
    "###.####.###",
    "###.####.###",
    "##..####..##",
    "...##..##...",
    "..###..###..",
  ],
  viper: [
    ".....####...",
    "....##k###..",
    "....###kk#..",
    ".....###....",
    "...######...",
    "..###..###..",
    ".###....###.",
    "..########..",
    "...######...",
  ],

  // ---- Act III ----
  skel: [
    "...####...",
    "..######..",
    "..#k##k#..",
    "..######..",
    "...#k#k...",
    "....##....",
    ".########.",
    "..##kk##..",
    "...####...",
    "...#..#...",
    "..##..##..",
  ],
  necro: [
    ".###...###...",
    "#k#k#.#####..",
    ".###.#######.",
    "..#..##kkk##.",
    "..#..#k#k#k#.",
    "..#..##kkk##.",
    "..#.#########",
    "..###.#####.#",
    "..#...#####..",
    "..#..#######.",
    "..#..#######.",
    "..#.#########",
  ],
  wraith: [
    "...####...",
    "..######..",
    ".##k##k##.",
    ".########.",
    ".###kk###.",
    ".########.",
    ".########.",
    "..##.##.#.",
    "...#..#...",
  ],
  knight: [
    "...####...",
    "..######..",
    "..#kkkk#..",
    "..######..",
    ".########.",
    "##########",
    "###A##A###",
    ".########.",
    "..##..##..",
    "..##..##..",
    ".###..###.",
  ],
  gargoyle: [
    "#...#.....#...#",
    "##..##...##..##",
    "###.###.###.###",
    "###.###.###.###",
    ".####k###k####.",
    "..###########..",
    ".##.#######.##.",
    ".#..#######..#.",
    "....###.###....",
    "...##.....##...",
    "..#.#.....#.#..",
  ],
  reaper: [
    ".######..###...",
    "###...#.#####..",
    "#.....#.#####..",
    "......###kkk##.",
    "......##k#k#k#.",
    "......###kkk##.",
    "......########.",
    ".....#########.",
    "......########.",
    "......#######..",
    "......##.##.##.",
    "......#..#...#.",
  ],
  mimic: [
    "..########..",
    ".##########.",
    "##k#k##k#k##",
    "############",
    "##kkkkkkkk##",
    "##k#k##k#k##",
    "############",
    ".##########.",
  ],
  vampire: [
    "#...####...#",
    "##.##k#k#.##",
    "###.####.###",
    "###.#kk#.###",
    "############",
    "####k##k####",
    "###.####.###",
    "##..####..##",
    "#...#..#...#",
  ],

  // ---- Act IV ----
  shade: [
    "....#..#....",
    "..#.####.#..",
    ".###.######.",
    ".###k###k##.",
    "..#########.",
    "..########..",
    "...######...",
    "..####..##..",
    ".###........",
    ".#..........",
  ],
  eye: [
    "...####...",
    ".########.",
    "###kkkk###",
    "##kkAAkk##",
    "##kkAAkk##",
    "###kkkk###",
    ".########.",
    "...####...",
  ],
  horror: [
    "....######....",
    "..##########..",
    ".###kkkkkk###.",
    ".##kk####kk##.",
    ".###kkkkkk###.",
    "..###k##k###..",
    ".#.########.#.",
    "#..#.#..#.#..#",
    "#.#..#..#..#.#",
    ".#..#....#..#.",
    "..............",
  ],
  stalker: [
    "......#..#....",
    ".....######...",
    "....##k##k##..",
    ".....######...",
    "..##..####.##.",
    ".####.#######.",
    "###...####..##",
    "##....####...#",
    "#.....###.....",
    ".....##.##....",
    "....##...##...",
    "...##.....##..",
  ],
  obelisk: [
    "....##....",
    "...####...",
    "..######..",
    "..##kk##..",
    "..#kAAk#..",
    "..##kk##..",
    "..######..",
    "...#kk#...",
    "....##....",
    "....#.....",
  ],
  seraph: [
    ".....######.....",
    "....#......#....",
    "###..######..###",
    "####..####..####",
    ".####.#kk#.####.",
    "..####k##k####..",
    "...###k##k###...",
    "..####.##.####..",
    ".####..##..####.",
    "###....##....###",
    ".......##.......",
  ],
  wyrm: [
    "..#.#......#....",
    ".#####....###...",
    "##k####..#####..",
    "####..#.###.###.",
    "###k#....##..##.",
    "..####..###..###",
    "....######...###",
    ".....#####..###.",
    "......########..",
    ".......######...",
    ".........###....",
  ],

  // ================= 5 ICONIC HAND-CRAFTED PIXEL BOSSES (24-28w, rendered 3x in arena!) =================
  // 1. Warchief Grak — Horned Goblin Warlord with jagged iron crown, fanged jaw & massive cleaver
  boss_grak: [
    ".....................A..............",
    ".................AA.AAA..A..........",
    ".................AAAAAAAAA..........",
    "....####...##....AAAAAAAAA.....##...",
    ".#######....###..#########...###....",
    ".A######.....###.#########.####..#..",
    ".A######.....####kkkkkkkk#####..#...",
    ".A##k###......####Ak##kA###.#..#....",
    ".A######........###########...#.....",
    ".A###k###........k#k#kk#k...###.....",
    ".A#######.....##################....",
    ".A#######.....k#k##########k#####...",
    "..#######....#k##kk########k####....",
    "..#####.#...##k###k########k###.....",
    "...##...#.####k####kk######k#####...",
    "........#####..#####kk#####k#####...",
    "........####....######k####.######..",
    "........###.....######kk###..#####..",
    "........##.....kkkkkAAkkkkk..#####..",
    ".........#.....############...###...",
    ".........#.....#############........",
    ".........#....#####.########........",
    ".........#....#####....######.......",
    ".........A...######....######.......",
    ".............kkkkk......kkkkk.......",
    "............######......######......",
    "....................................",
    "....................................",
  ],

  // 2. Silver Alpha — Ferocious Dire Fenrir Wolf with jagged mane, snarling fanged jaws & sweeping tail
  boss_alpha: [
    "....................................",
    ".........#...#......................",
    ".........##.###.....................",
    "........##k####....................#",
    "........########.##...............##",
    "...#####k#########...............##.",
    ".k####kAA########..###.........#kk#.",
    ".####################.........##k##.",
    "...#######################...#kk##..",
    ".k#k#k#kk####k###############kk####.",
    "..k#k#kk#####kk###################..",
    "....##########k########k#########...",
    "..........#####k#####.#kk#####......",
    ".........###.#####....##k#####......",
    "........####..##......##k#.###......",
    "........###...##.....####...###.....",
    ".......####...##....####....###.....",
    ".......###....##....###.....###.....",
    ".......##.....##....###.....###.....",
    ".......#......##....###....###......",
    "......##......##...###.....###......",
    "......#........#...###.....###......",
    "....A###.....####...................",
    "....................................",
  ],

  // 3. Elder Blightroot — Towering gnarled Spirit Tree with antler canopy, hollow screaming face & glowing heart
  boss_blight: [
    "..........#.............#.........",
    "...##....#....#.....#....#....##..",
    "....###.##....#######....##.###...",
    ".......##.......###.......##......",
    ".##......##.....###.....##......##",
    "..##......#......#......#......##.",
    "....#########....#....#########...",
    "............###########...........",
    ".............#########............",
    "............###########...........",
    "............###########...........",
    "............kkk#####kkk...........",
    "..........##kkAkk#kkAkk##.........",
    "........######kA###Akk#####.......",
    "......######.#########.######.....",
    ".....#####...#########...#####....",
    "....#####....#k#kk#kk#....#####...",
    "....###......##kkkkkk#......###...",
    "....#........##kkkkk##........#...",
    "...#.........k#######k.........#..",
    "..##........#k#######k#........##.",
    "..#.#.......k##kkkkk##k.........#.",
    "###.##......k###kAkk##k.......###.",
    "#..#.#....##k###AkA###k##.....#..#",
    "...#....#####.##...##.#####..##..#",
    "........####..#.....#..####.......",
    "......#####..#.......#..#####.....",
    ".....####...#.........#...####....",
    "..######...##.........##...######.",
    ".....##....#...........#....##....",
  ],

  // 4. The Dread Knight — Horned Plate Overlord with billowing tattered cape, visor glow & giant greatsword
  boss_dread: [
    "..............##.........##.........",
    ".A#..........##...........##........",
    ".#A#..........#...........#.........",
    "..#A#..........#.........#..........",
    "..###...........#########...........",
    "..##k#...........#######............",
    "...#kk#..........kAAkAAk#...........",
    "....#k#.........####k####...........",
    "....#kk#.......#####k#####..........",
    "....##k#....###k#########k###.......",
    ".....#k#...####k#########k####......",
    "......#k#...###k#kkkkkkk#k####......",
    "......#k#...###k#########k#####.....",
    "......###..###.k####A####k#####.....",
    ".......#####AA.####AAA##########....",
    "........##AAA..#####A###########....",
    "........A#A##...##########k#####....",
    "......AAA###....kkkkkkkkk#k######...",
    ".....AA...#........#######kkkk###...",
    "..........#....############k#k###...",
    "..........##...############kkkk##...",
    "...........#A..#############k#k###..",
    "...........A..#####.########kkk###..",
    "..............#kkkk..#kkkk###k#k##..",
    "..............#####..##########k###.",
    "..............#####...########...##.",
    ".............#####.....#######......",
    ".............#####.....######.......",
    "....................................",
    "....................................",
  ],

  // 5. Your Reflection — Shattered Ornate Mirror with crowned dark double reaching out through jagged shards
  boss_mirror: [
    "..............A......#..............",
    ".............AA..A.#.##.............",
    "....A........AA.AA.####........#....",
    "...AA........AAAAA.####.......##....",
    "...AA#.......AAAAAk####......###....",
    "..AA##.......AAAAAk#####.....##A....",
    "..A###......AAkkkk#kkkk#....###.....",
    "...###......AAk#kk#kkAk#....##......",
    "....##.......AAAAAk####.............",
    ".............AAkkk#kkk#.............",
    ".AA...........AAAAk####.........##..",
    "AA##....AAAAAAAAA#k########....####.",
    "AAA#...AAAAAAAAAA#k#########...###A.",
    ".AA#..AAAkAAAAAAAk#######k###..###..",
    "..##..AA..AAkkkkk#kkkkk##..##..##...",
    "......AA..AAAAAAAk#######..##.......",
    ".....AA...AAAAAA#k#######...##......",
    "....AAk...AAkkkkk#kkkkk##...k##.....",
    "...AAk#...AAAAAAAk#######...#k##....",
    "..AA##k....AAAAAA#k#####....k##A#...",
    ".AA###.....AAAAAAk######.....###A#..",
    "AA###.....AAAAAAA#k######.....###A#.",
    "A###......AAAAAAAk#######......###A#",
    "###......AAAA.AAA#k##.####......###A",
    ".........AAAA.AAAk###.####.......###",
    "........AAAA..AA#k.##..####.........",
    "........AAA...AAk..##...###.........",
    ".......AAA....AA....#....###........",
    "......AA..................##........",
    "....................................",
  ],

  // ---- Enemy Modifier Icons (7x7 single-color) ----
  mod_shield: [
    ".#####.",
    "#######",
    "###k###",
    "###k###",
    ".#####.",
    "..###..",
    "...#...",
  ],
  mod_heal: [
    "..###..",
    "..###..",
    "#######",
    "#######",
    "#######",
    "..###..",
    "..###..",
  ],
  mod_slow: [
    "..###..",
    "..###..",
    "..###..",
    "#######",
    ".#####.",
    "..###..",
    "...#...",
  ],
  mod_poison: [
    "...#...",
    "...#...",
    "..###..",
    ".##k##.",
    ".#k###.",
    ".#####.",
    "..###..",
  ],
  mod_power: [
    "...#...",
    "..###..",
    ".##.##.",
    "##.#.##",
    "..###..",
    ".##.##.",
    "##...##",
  ],
  mod_split: [
    ".##.##.",
    "###.###",
    "##...##",
    "...#...",
    "##...##",
    "###.###",
    ".##.##.",
  ],
  mod_twin: [
    ".#...#.",
    "###.###",
    ".#...#.",
    ".......",
    "###.###",
    "###.###",
    ".#...#.",
  ],
  mod_link: [
    "..###..",
    ".#...#.",
    ".#.#.#.",
    "..###..",
    ".#.#.#.",
    ".#...#.",
    "..###..",
  ],
  mod_thorns: [
    "#..#..#",
    ".#.#.#.",
    "..###..",
    "#######",
    "..###..",
    ".#.#.#.",
    "#..#..#",
  ],
  mod_drain: [
    "##...##",
    "###.###",
    "#######",
    ".##k##.",
    "..#k#..",
    "...#...",
    "...#...",
  ],
  mod_enrage: [
    "...#...",
    "..###..",
    ".##.##.",
    ".##k##.",
    "###k###",
    "#######",
    ".#####.",
  ],
  mod_summon: [
    "...#...",
    ".#.#.#.",
    "..###..",
    "###k###",
    "..###..",
    ".#.#.#.",
    "...#...",
  ],

  // ---- Goblet Chalice Icon (9x11) ----
  goblet: [
    ".#######.",
    "#########",
    "##k###k##",
    "#########",
    ".#######.",
    "..#####..",
    "...###...",
    "....#....",
    "...###...",
    "..#####..",
    ".#######.",
  ],

  // ---- Gear Slot Icons (8x8 / 9x9) ----
  ic_weapon: [
    "......##",
    ".....###",
    "....###.",
    "#..###..",
    "#####...",
    ".###....",
    "##.#....",
    "#.......",
  ],
  ic_helm: [
    "..####..",
    ".######.",
    "########",
    "##k##k##",
    "##....##",
    "##....##",
    "........",
    "........",
  ],
  ic_armor: [
    ".##..##.",
    "########",
    ".######.",
    ".##kk##.",
    ".######.",
    ".######.",
    ".##..##.",
    "........",
  ],
  ic_boots: [
    ".AAAA...",
    ".####...",
    "..###...",
    "..###...",
    "..####..",
    "..######",
    ".#######",
    ".#######",
  ],
  // Crisp faceted gem mounted atop a clean circular band with a true hollow center
  ic_ring: [
    "...AAA...",
    "..AA#AA..",
    "...###...",
    ".##...##.",
    "##.....##",
    "##.....##",
    ".##...##.",
    "..#####..",
  ],
  ic_charm: [
    "..#####..",
    ".#.....#.",
    ".#.....#.",
    "..#...#..",
    "...###...",
    "..#AAA#..",
    ".##A#A##.",
    "..#AAA#..",
    "...###...",
  ],
};

// Normalize all sprites to rectangular grids
for (const k in SPR) {
  const w = Math.max(...SPR[k].map(r => r.length));
  SPR[k] = SPR[k].map(r => r.padEnd(w, '.'));
}

const sprCache = new Map();
function buildSpr(key, mainCol, accCol, outlineCol = '#000000', flash = '') {
  const ck = key + '|' + mainCol + '|' + accCol + '|' + outlineCol + '|' + flash;
  let c = sprCache.get(ck);
  if (c) return c;
  const rows = SPR[key];
  if (!rows) return null;
  const h = rows.length, w = rows[0].length, pad = outlineCol ? 1 : 0;
  c = document.createElement('canvas');
  c.width = w + pad * 2;
  c.height = h + pad * 2;
  const g = c.getContext('2d');
  const on = (x, y) => y >= 0 && y < h && x >= 0 && x < w && rows[y][x] !== '.';
  if (outlineCol) {
    g.fillStyle = outlineCol;
    for (let y = -1; y <= h; y++) {
      for (let x = -1; x <= w; x++) {
        if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) {
          g.fillRect(x + pad, y + pad, 1, 1);
        }
      }
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      if (ch === '.') continue;
      let col = ch === 'k' ? '#000000' : ch === 'A' ? (accCol || mainCol) : mainCol;
      if (flash === 'white') col = '#ffffff';
      else if (flash === 'hurt') col = ch === 'k' ? '#000000' : '#ff5260';
      else if (flash === 'dim') col = '#32323e';
      g.fillStyle = col;
      g.fillRect(x + pad, y + pad, 1, 1);
    }
  }
  if (sprCache.size > 1200) sprCache.clear();
  sprCache.set(ck, c);
  return c;
}

function sprSize(key, sc = 1) {
  const rows = SPR[key];
  if (!rows) return [12 * sc, 12 * sc];
  return [rows[0].length * sc, rows.length * sc];
}

function drawSpr(key, x, y, sc, mainCol, accCol, outlineCol = '#000000', flash = '', alpha = 1) {
  const c = buildSpr(key, mainCol, accCol, outlineCol, flash);
  if (!c) return;
  const pad = outlineCol ? sc : 0;
  if (alpha < 1) ctx.globalAlpha = alpha;
  ctx.drawImage(c, Math.round(x - pad), Math.round(y - pad), c.width * sc, c.height * sc);
  if (alpha < 1) ctx.globalAlpha = 1;
}

function drawHero(cls, spec, weaponArch, x, y, sc, flash = '', outline = '#000000', alpha = 1) {
  const C = CLS[cls] || CLS.warrior;
  const acc = spec && SPECS[spec] ? SPECS[spec].col : C.col;
  drawSpr(cls, x, y, sc, '#f4f4f6', acc, outline, flash, alpha);
  const wKey = 'w_' + (weaponArch || C.defArch);
  if (SPR[wKey]) {
    const wy = y + 3 * sc;
    const wx = x + 10 * sc;
    drawSpr(wKey, wx, wy, sc, '#f4f4f6', acc, outline, flash, alpha);
  }
  if (spec && SPR['s_' + spec]) {
    const sw = SPR['s_' + spec][0].length * sc;
    const sh = SPR['s_' + spec].length * sc;
    drawSpr('s_' + spec, x + 6 * sc - Math.floor(sw / 2), y - sh - sc, sc, acc, '#ffffff', '#000000', flash, alpha);
  }
}

// ---------- Per-Level Monochrome Single-Color Pixel Backdrops ----------
const bgCache = new Map();
function makeBackdrop(motif, hue) {
  const key = motif + '|' + hue;
  let c = bgCache.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = LW;
  c.height = 248;
  const g = c.getContext('2d');
  // 4 ultra-clean dark monochrome steps of ONE color against pure black
  const d0 = '#000000';
  const d1 = darken(hue, 0.87);
  const d2 = darken(hue, 0.78);
  const d3 = darken(hue, 0.65);
  const d4 = darken(hue, 0.45);
  let sd = 17;
  for (let i = 0; i < key.length; i++) sd = (sd * 31 + key.charCodeAt(i)) % 2147483647;
  const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const px = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  px(0, 0, LW, 248, d0);
  const HY = 136;
  for (let y = 26; y < HY; y += 2) {
    if (y > HY - 26) {
      for (let x = (y % 4); x < LW; x += 4) px(x, y, 2, 1, d1);
    }
  }
  for (let i = 0; i < 28; i++) px(R() * LW, 28 + R() * (HY - 36), 1, 1, R() < 0.3 ? d3 : d2);

  if (motif === 'meadow') {
    for (let x = 0; x < LW; x += 2) {
      const h = Math.round(14 + Math.sin(x * 0.022) * 8 + Math.sin(x * 0.055) * 4);
      px(x, HY - h, 2, h, d1); px(x, HY - h, 2, 1, d2);
    }
    for (let i = 0; i < 18; i++) { const gx = R() * LW, gy = HY + 8 + R() * 88; px(gx, gy, 1, 3, d3); px(gx + 2, gy + 1, 1, 2, d2); }
  } else if (motif === 'bramble') {
    for (let x = 0; x < LW; x += 18) {
      px(x, HY - 26, 2, 26, d2); px(x - 3, HY - 18, 8, 1, d2);
      px(x + 6, HY - 12, 10, 1, d1); px(x + 9, HY - 14, 2, 4, d3);
    }
  } else if (motif === 'stockade') {
    for (let x = 0; x < LW; x += 8) {
      const h = 24 + ((x * 7) % 10);
      px(x, HY - h, 6, h, d1); px(x + 1, HY - h - 3, 4, 3, d2); px(x + 2, HY - h - 5, 2, 2, d3);
    }
    px(0, HY - 14, LW, 2, d2);
  } else if (motif === 'cavern') {
    for (let x = 0; x < LW; x += 10) {
      const h = 14 + Math.floor(R() * 28);
      for (let k = 0; k < h; k++) { const w = Math.max(1, Math.round((1 - k / h) * 8)); px(x + (8 - w) / 2, 26 + k, w, 1, k > h - 4 ? d3 : d1); }
    }
    for (let i = 0; i < 10; i++) { const sx = 20 + i * 34; px(sx, HY - 14, 8, 3, d3); px(sx + 3, HY - 11, 2, 11, d2); }
  } else if (motif === 'cinder') {
    for (let i = 0; i < 9; i++) {
      const tx = 18 + i * 40 + (R() * 10 - 5), th = 38 + R() * 28;
      px(tx, HY - th, 4, th, d1); px(tx, HY - th, 1, th, d2);
      px(tx - 8, HY - th + 12, 8, 2, d2); px(tx + 4, HY - th + 20, 9, 2, d2);
    }
  } else if (motif === 'totem') {
    for (let i = 0; i < 6; i++) {
      const tx = 26 + i * 58, th = 36 + (i % 2) * 14;
      px(tx, HY - th, 12, th, d1); px(tx, HY - th, 12, 1, d3);
      px(tx + 2, HY - th + 6, 3, 3, d3); px(tx + 7, HY - th + 6, 3, 3, d3);
      px(tx + 2, HY - th + 14, 8, 2, d2);
    }
  } else if (motif === 'canopy') {
    px(0, 26, LW, 14, d1);
    for (let x = 0; x < LW; x += 14) {
      const h = 10 + ((x * 13) % 24);
      px(x, 40, 2, h, d2);
    }
    for (let i = 0; i < 6; i++) px(i * 64 + 10, 40, 8, HY - 40, d1);
  } else if (motif === 'rot') {
    for (let x = 0; x < LW; x += 2) {
      const arch = Math.round(48 * Math.sin((x / LW) * Math.PI));
      px(x, 26, 2, Math.max(4, 54 - arch), d1);
    }
    for (let i = 0; i < 8; i++) { const rx = 20 + i * 46; px(rx, HY - 20, 4, 20, d2); px(rx - 4, HY - 2, 12, 2, d3); }
  } else if (motif === 'wolfden') {
    const mx = 278, my = 66, mr = 18;
    for (let y = -mr; y <= mr; y++) for (let x = -mr; x <= mr; x++) if (x * x + y * y <= mr * mr) px(mx + x, my + y, 1, 1, d2);
    for (let x = 0; x < LW; x += 4) { const h = Math.round(16 + Math.abs(Math.sin(x * 0.03)) * 18); px(x, HY - h, 4, h, d1); px(x, HY - h, 4, 1, d3); }
  } else if (motif === 'rampart') {
    for (let x = 0; x < LW; x += 16) {
      px(x, HY - 34, 16, 34, d1);
      px(x, HY - 40, 8, 6, d2);
      px(x, HY - 34, 16, 1, d3);
    }
  } else if (motif === 'belltower') {
    for (let i = 0; i < 4; i++) {
      const ax = 24 + i * 86;
      px(ax, 30, 8, HY - 30, d1); px(ax + 54, 30, 8, HY - 30, d1);
      px(ax, 30, 62, 8, d2);
      px(ax + 29, 38, 4, 24, d2); px(ax + 22, 62, 18, 12, d3);
    }
  } else if (motif === 'chains') {
    for (let x = 18; x < LW; x += 36) {
      for (let y = 26; y < HY; y += 6) { px(x, y, 2, 4, d2); px(x - 1, y + 3, 4, 1, d3); }
    }
  } else if (motif === 'throne') {
    for (let i = 0; i < 5; i++) {
      const px0 = 20 + i * 76;
      px(px0, 26, 10, HY - 26, d1); px(px0, 26, 2, HY - 26, d2);
    }
    px(154, HY - 58, 52, 58, d1); px(162, HY - 72, 36, 14, d2); px(176, HY - 84, 8, 12, d3);
  } else if (motif === 'vault') {
    for (let i = 0; i < 6; i++) {
      const vx = 16 + i * 60;
      px(vx, 28, 6, HY - 28, d1);
      px(vx - 8, 52, 22, 2, d2);
      px(vx + 22, HY - 14, 10, 14, d2); px(vx + 24, HY - 18, 6, 4, d3);
    }
  } else if (motif === 'fracture') {
    for (let i = 0; i < 16; i++) {
      const fx = R() * LW, fy = 36 + R() * 88, fw = 8 + R() * 18, fh = 6 + R() * 16;
      px(fx, fy, fw, fh, d1); px(fx, fy, fw, 1, d3);
    }
  } else if (motif === 'labyrinth') {
    for (let i = 0; i < 7; i++) {
      const lx = 14 + i * 50, lh = 56 + (i % 3) * 16;
      px(lx, HY - lh, 24, lh, d1);
      px(lx + 1, HY - lh + 1, 22, 1, d3);
      px(lx + 4, HY - lh + 6, 2, lh - 12, d2);
    }
  } else if (motif === 'mirror') {
    px(120, 32, 120, HY - 32, d1);
    px(124, 36, 112, HY - 36, d0);
    px(120, 32, 120, 2, d3); px(120, 32, 2, HY - 32, d3); px(238, 32, 2, HY - 32, d3);
    for (let k = 0; k < 28; k++) px(180 + k, 48 + k * 2, 1, 2, d3);
    for (let k = 0; k < 20; k++) px(180 - k, 72 + k, 1, 1, d2);
  } else { // abyss
    for (let r = 1; r <= 4; r++) {
      const rw = r * 54, rh = r * 24;
      px(180 - rw / 2, 86 - rh / 2, rw, 1, r === 1 ? d4 : d2);
      px(180 - rw / 2, 86 + rh / 2, rw, 1, d2);
      px(180 - rw / 2, 86 - rh / 2, 1, rh, d2);
      px(180 + rw / 2, 86 - rh / 2, 1, rh, d2);
    }
  }

  px(0, HY, LW, 1, d3);
  for (let y = HY + 8; y < 248; y += 12) {
    for (let x = ((y * 3) % 16); x < LW; x += 16) px(x, y, 2, 1, d1);
  }
  if (bgCache.size > 40) bgCache.clear();
  bgCache.set(key, c);
  return c;
}

function drawStageBackdrop(motif, hue, t) {
  const c = makeBackdrop(motif, hue);
  ctx.drawImage(c, 0, 0);
  if (!RM) {
    const mc = darken(hue, 0.35);
    for (let i = 0; i < 8; i++) {
      const mx = Math.floor((i * 47 + t * (6 + (i % 3) * 3)) % LW);
      const my = Math.floor(38 + ((i * 31) % 160) + Math.sin(t * 1.4 + i) * 4);
      rect(mx, my, 1, 1, mc);
    }
  }
}
// ================= W.A.M. 2.0 — Classes, Specs, Trade-Off Skill Webs, Gear, Goblets & Stages =================

const ORDER = ['warrior', 'archer', 'mage'];
const SPEC_LV = 5;
const INV_MAX = 24;

// ---------- Classes ----------
const CLS = {
  warrior: {
    id: 'warrior', n: 'Warrior', col: '#ff5260',
    hp: 105, dmg: 14, aps: 1.15, arm: 10, crit: 8,
    defArch: 'sword',
    archs: ['sword', 'axe', 'twin'],
    specs: ['paladin', 'berserker', 'blademaster'],
    desc: 'Sturdy melee fighter. Swords block, Axes cleave, Twin Blades shred.',
  },
  archer: {
    id: 'archer', n: 'Archer', col: '#5ee87a',
    hp: 84, dmg: 13, aps: 1.32, arm: 6, crit: 14,
    defArch: 'shortbow',
    archs: ['shortbow', 'crossbow', 'chakram'],
    specs: ['ranger', 'deadeye', 'tempest'],
    desc: 'Lethal precision ranged hero. Bows volley, Crossbows pierce, Chakrams bounce.',
  },
  mage: {
    id: 'mage', n: 'Mage', col: '#68a8ff',
    hp: 80, dmg: 16, aps: 1.05, arm: 5, crit: 9,
    defArch: 'wand',
    archs: ['wand', 'staff', 'tome'],
    specs: ['pyro', 'cryo', 'chrono'],
    desc: 'Arcane tactician. Wands charge Ult fast, Staves blast AoE, Tomes burn & chill.',
  },
};

// ---------- 3 Weapon Archetypes per Class ----------
const ARCHS = {
  // Warrior
  sword:    { n: 'Sword',       cls: 'warrior', dmgM: 1.00, spdM: 1.00, critB: 0,  block: 0.14, desc: 'Balanced. 14% chance to block 45% dmg.' },
  axe:      { n: 'Greataxe',    cls: 'warrior', dmgM: 1.38, spdM: 0.72, critB: 0,  cleave: 0.38, desc: 'Heavy & slow. Cleaves all foes for 38%.' },
  twin:     { n: 'Twin Blades', cls: 'warrior', dmgM: 0.68, spdM: 1.48, critB: 10, bleed: 0.30, desc: 'Rapid strikes. +10% crit & applies Bleed.' },
  // Archer
  shortbow: { n: 'Shortbow',    cls: 'archer',  dmgM: 0.82, spdM: 1.24, critB: 4,  volley: 0.28, desc: 'Fast draw. 28% chance for extra arrow.' },
  crossbow: { n: 'Crossbow',    cls: 'archer',  dmgM: 1.44, spdM: 0.70, critB: 12, pierce: 0.55, desc: 'Heavy bolts. +12% crit, ignores 55% Shield.' },
  chakram:  { n: 'Chakram',     cls: 'archer',  dmgM: 0.88, spdM: 1.12, critB: 4,  bounce: 0.55, desc: 'Curved blade. Bounces to 1 other foe (55%).' },
  // Mage
  wand:     { n: 'Wand',        cls: 'mage',    dmgM: 0.80, spdM: 1.28, critB: 8,  ultGain: 0.40, desc: 'Quick bolts. +8% crit & +40% Ult charge.' },
  staff:    { n: 'Staff',       cls: 'mage',    dmgM: 1.26, spdM: 0.78, critB: 0,  splash: 0.48, desc: 'Arcane orbs. Splashes all foes for 48%.' },
  tome:     { n: 'Grimoire',    cls: 'mage',    dmgM: 0.92, spdM: 1.02, critB: 2,  burn: 0.35, chill: 0.22, desc: 'Cursed pages. Burns (35%) & Chills (-22%).' },
};

// ---------- 9 Major Class Specializations (Unlock Lv 5, Free Swap!) ----------
const SPECS = {
  // Warrior
  paladin: {
    id: 'paladin', cls: 'warrior', n: 'Paladin', col: '#ffd659',
    passive: '+25% Armor, +20% HP, reflect 25% dmg taken.',
    ultName: 'SOLAR AEGIS', ultDesc: '4s barrier (-75% dmg), heal 25% HP & blast all foes.',
    hpM: 1.20, armM: 1.25, thorns: 0.25,
  },
  berserker: {
    id: 'berserker', cls: 'warrior', n: 'Berserker', col: '#ff5260',
    passive: 'Gain up to +60% DMG & +35% SPD as HP drops.',
    ultName: 'BLOOD FRENZY', ultDesc: '5s +75% SPD, +35% lifesteal & cleave all foes.',
    rage: 1,
  },
  blademaster: {
    id: 'blademaster', cls: 'warrior', n: 'Blademaster', col: '#e8e8ff',
    passive: '+14% Crit. Attacks have 30% chance to echo for 70%.',
    ultName: 'THOUSAND CUTS', ultDesc: 'Instant 8-hit crit barrage on target + heavy bleed.',
    critB: 14, echo: 0.30,
  },
  // Archer
  ranger: {
    id: 'ranger', cls: 'archer', n: 'Ranger', col: '#5ee87a',
    passive: 'Spirit Wolf strikes your target every 1.4s for 75% DMG.',
    ultName: 'PACK STAMPEDE', ultDesc: 'Spectral wolves slam all foes & stun them 2.2s.',
    wolf: 1,
  },
  deadeye: {
    id: 'deadeye', cls: 'archer', n: 'Deadeye', col: '#ff9642',
    passive: '+12% Crit, +55% Crit DMG. Crits ignore enemy Shields.',
    ultName: 'TRUE SHOT', ultDesc: 'Piercing shot: executes foes <35% HP, huge boss dmg.',
    critB: 12, critDmgB: 0.55, critPierce: 1,
  },
  tempest: {
    id: 'tempest', cls: 'archer', n: 'Tempest', col: '#4ce8ff',
    passive: 'Every 4th shot chains lightning to all foes for 85%.',
    ultName: 'STORMCALL', ultDesc: '5s hyper speed: every shot chains lightning & chills.',
    chain4: 0.85,
  },
  // Mage
  pyro: {
    id: 'pyro', cls: 'mage', n: 'Pyromancer', col: '#ff7040',
    passive: 'Hits ignite targets; burning foes explode on death (65%).',
    ultName: 'SUPERNOVA', ultDesc: 'Detonate all burns for 2.5x + massive AoE blast.',
    burnB: 0.30, ignitePop: 0.65,
  },
  cryo: {
    id: 'cryo', cls: 'mage', n: 'Cryomancer', col: '#78e6ff',
    passive: 'Hits chill foes (-28% spd); every 5th hit freezes 1.6s.',
    ultName: 'ABSOLUTE ZERO', ultDesc: 'Freeze ALL foes & bosses 3s + shatter for 2.4x dmg.',
    chillB: 0.28, freeze5: 1.6,
  },
  chrono: {
    id: 'chrono', cls: 'mage', n: 'Chronomancer', col: '#c898ff',
    passive: '+30% Ult charge & 22% chance to double-cast spells.',
    ultName: 'TIME WARP', ultDesc: '5s 2x Attack Speed, double-casts & foes slowed 60%.',
    ultGainB: 0.30, echo: 0.22,
  },
};

// ---------- Level-Up Stat Points (1/level after Lv1, Free Respec) ----------
const STAT_DEFS = [
  { k: 'vig', n: 'Vigor',     short: 'HP',   desc: '+12% Max HP per pt', col: '#5ee87a' },
  { k: 'mig', n: 'Might',     short: 'DMG',  desc: '+10% Damage per pt', col: '#ff5260' },
  { k: 'grd', n: 'Guard',     short: 'ARM',  desc: '+9 Armor per pt',    col: '#68a8ff' },
  { k: 'hst', n: 'Haste',     short: 'SPD',  desc: '+7% Atk Spd per pt', col: '#ffd659' },
  { k: 'prc', n: 'Precision', short: 'CRIT', desc: '+3.5% Crit, +10% CD', col: '#c898ff' },
];

// ---------- Three Goblets-Style Trade-Off Skill Web (21 Nodes per Class, Free Respec!) ----------
// Every node has a real upside AND a build-shaping downside!
// Coordinates are in web-space around origin (0, 0).
const CORE_NODES = [
  { id: 'root', x: 0, y: 0, root: true, n: 'Origin', up: 'Start of your build web.', down: 'Spend Skill Points on connected nodes.' },
  // Ring 1 (4 cardinal build starters)
  { id: 'heavy',  x: 0,   y: -52, req: ['root'], n: 'Heavy Blows',    up: '+60% Damage',                           down: '-26% Attack Speed',                 fx: { dmgM: 1.60, spdM: 0.74 } },
  { id: 'flurry', x: 56,  y: 0,   req: ['root'], n: 'Flurry',         up: '+52% Attack Speed',                     down: '-24% Damage per hit',               fx: { spdM: 1.52, dmgM: 0.76 } },
  { id: 'iron',   x: 0,   y: 52,  req: ['root'], n: 'Juggernaut',     up: '+50% Max HP & +25% Armor',              down: '-18% Attack Speed',                 fx: { hpM: 1.50, armM: 1.25, spdM: 0.82 } },
  { id: 'glass',  x: -56, y: 0,   req: ['root'], n: 'Glass Cannon',   up: '+42% Damage & +14% Crit',               down: '-28% Max HP',                       fx: { dmgM: 1.42, critB: 14, hpM: 0.72 } },

  // Ring 2 (Tactical counter & Goblet trade-offs)
  { id: 'duelist',  x: -44, y: -62, req: ['heavy', 'glass'],  n: 'Duelist',          up: '+40% DMG vs lone foe / Boss',        down: '-20% DMG when 3+ foes alive',       fx: { vsOne: 0.40, vsMany: -0.20 } },
  { id: 'crowd',    x: 44,  y: -62, req: ['heavy', 'flurry'], n: 'Crowd Breaker',    up: '+42% DMG when 3+ foes alive',        down: '-15% DMG vs lone foe',              fx: { vsMany: 0.42, vsOne: -0.15 } },
  { id: 'breaker',  x: -98, y: -38, req: ['glass'],           n: 'Shieldbreaker',    up: 'Ignore 65% of enemy Shields',        down: '-12% Crit Chance',                  fx: { pierce: 0.65, critB: -12 } },
  { id: 'exec',     x: -98, y: 38,  req: ['glass'],           n: 'Executioner',      up: 'Kill foes <22% HP (+25% boss <25%)', down: '-14% DMG vs foes >75% HP',          fx: { exec: 0.22, openPen: -0.14 } },
  { id: 'cleanse',  x: 44,  y: 62,  req: ['iron', 'flurry'],  n: 'Purge Below 50%',  up: '<50% HP cleanses Poison/Slow (2.5s)',down: '-12% Armor',                        fx: { purge50: 1, armM: 0.88 } },
  { id: 'martyr',   x: -44, y: 62,  req: ['iron', 'glass'],   n: 'Martyr Chalice',   up: 'Goblets trigger +15% early & +2s',   down: '-16% Max HP',                       fx: { gobEarly: 0.15, gobDur: 2, hpM: 0.84 } },
  { id: 'vamp',     x: 98,  y: 38,  req: ['flurry'],          n: 'Blood Pact',       up: '+13% Lifesteal on all attacks',      down: 'Goblet heals cut by 50%',           fx: { steal: 0.13, gobHealM: 0.50 } },
  { id: 'overchg',  x: 98,  y: -38, req: ['flurry'],          n: 'Overcharge',       up: '+50% Ult charge & +35% Ult power',   down: '-14% basic attack DMG',             fx: { ultGainB: 0.50, ultPow: 0.35, dmgM: 0.86 } },

  // Ring 3 (Capstone survival & counter rules)
  { id: 'second',   x: 0,   y: 108, req: ['iron', 'cleanse', 'martyr'], n: 'Second Wind', up: 'Revive once/stage (35% HP) + 2s freeze', down: '-18% Max HP',                fx: { revive: 1, hpM: 0.82 } },
  { id: 'plague',   x: 68,  y: 102, req: ['cleanse', 'vamp'], n: 'Plague Ward',      up: 'Immune to Poison & Drain mods',      down: '-14% Damage',                       fx: { antiPoison: 1, dmgM: 0.86 } },
  { id: 'antiheal', x: -68, y: -102,req: ['duelist', 'breaker'], n: 'Cursed Wounds', up: 'Hits cut enemy Healing by 75%',      down: 'Take +12% damage',                  fx: { antiHeal: 0.75, takenM: 1.12 } },
  { id: 'opener',   x: 0,   y: -108,req: ['heavy', 'duelist', 'crowd'], n: 'Ambush',   up: '+55% DMG for first 3.5s each wave',  down: '-15% DMG after 6s in a wave',       fx: { ambush: 0.55, fatigue: -0.15 } },
];

const CLASS_NODES = {
  warrior: [
    { id: 'c_cleave', x: 68,  y: -102, req: ['crowd', 'overchg'],   n: 'Reckless Cleave', up: 'All hits splash 32% to others',     down: 'Take +15% damage',                  fx: { splashB: 0.32, takenM: 1.15 } },
    { id: 'c_spikes', x: -68, y: 102,  req: ['martyr', 'exec'],     n: 'Spiked Plate',    up: 'Reflect 55% of damage taken',       down: '-15% Attack Speed',                 fx: { thornsB: 0.55, spdM: 0.85 } },
    { id: 'c_bleed',  x: 136, y: 0,    req: ['overchg', 'vamp'],    n: 'Hemorrhage',      up: 'Crits inflict 70% Bleed over 3s',   down: '-20% Crit Damage',                  fx: { critBleed: 0.70, critDmgB: -0.20 } },
    { id: 'c_fort',   x: -136,y: 0,    req: ['breaker', 'exec'],    n: 'Bulwark Stance',  up: '+22% Block chance (50% reduced)',   down: '-15% Damage',                       fx: { blockB: 0.22, dmgM: 0.85 } },
  ],
  archer: [
    { id: 'c_split',  x: 68,  y: -102, req: ['crowd', 'overchg'],   n: 'Split Volley',    up: '35% chance to shoot 2nd target',    down: '-15% Damage per arrow',             fx: { volleyB: 0.35, dmgM: 0.85 } },
    { id: 'c_evade',  x: -68, y: 102,  req: ['martyr', 'exec'],     n: 'Phantom Step',    up: '24% chance to Dodge hits',          down: '-25% Armor',                        fx: { dodgeB: 0.24, armM: 0.75 } },
    { id: 'c_mark',   x: 136, y: 0,    req: ['overchg', 'vamp'],    n: 'Relentless Mark', up: '+9% DMG per hit on same foe (max 72%)', down: 'Switching targets resets stack', fx: { focusStack: 0.09 } },
    { id: 'c_snipe',  x: -136,y: 0,    req: ['breaker', 'exec'],    n: 'Heartseeker',     up: '+80% Crit Damage',                  down: '-20% Attack Speed',                 fx: { critDmgB: 0.80, spdM: 0.80 } },
  ],
  mage: [
    { id: 'c_nova',   x: 68,  y: -102, req: ['crowd', 'overchg'],   n: 'Volatile Surge',  up: 'Every 6th cast triggers 1.8x AoE',  down: 'Lose 3% HP per surge',              fx: { surge6: 1.8, surgeCost: 0.03 } },
    { id: 'c_ward',   x: -68, y: 102,  req: ['martyr', 'exec'],     n: 'Arcane Ward',     up: 'Start each wave with 30% HP Shield',down: '-18% Base Max HP',                  fx: { waveShield: 0.30, hpM: 0.82 } },
    { id: 'c_shat',   x: 136, y: 0,    req: ['overchg', 'vamp'],    n: 'Thermal Shock',   up: '+45% DMG vs Chilled/Burning foes',  down: '-15% DMG vs clean foes',            fx: { statusDmg: 0.45, cleanPen: -0.15 } },
    { id: 'c_echo',   x: -136,y: 0,    req: ['breaker', 'exec'],    n: 'Twin Cast',       up: '32% chance spells cast twice',      down: '-18% Attack Speed',                 fx: { echoB: 0.32, spdM: 0.82 } },
  ],
};

function getSkillWeb(cls) {
  return [...CORE_NODES, ...(CLASS_NODES[cls] || [])];
}
function canTakeNode(s, node) {
  if (node.root) return false;
  if (s.skills[node.id]) return false;
  if (skillPointsLeft(s) <= 0) return false;
  return node.req.some(r => r === 'root' || s.skills[r]);
}
function canRefundNode(s, node) {
  if (node.root || !s.skills[node.id]) return false;
  // Ensure remaining taken nodes stay connected to root
  const web = getSkillWeb(s.cls);
  const by = {}; web.forEach(n => by[n.id] = n);
  const owned = new Set(Object.keys(s.skills).filter(k => s.skills[k] && k !== node.id));
  const seen = new Set(['root']);
  const q = ['root'];
  while (q.length) {
    const cur = q.shift();
    for (const n of web) {
      if (owned.has(n.id) && !seen.has(n.id) && n.req && n.req.includes(cur)) {
        seen.add(n.id); q.push(n.id);
      }
    }
  }
  for (const id of owned) if (!seen.has(id)) return false;
  return true;
}

// ---------- Gear, Rarities & 18 Named Uniques ----------
const SLOTS = ['weapon', 'helm', 'armor', 'boots', 'ring', 'charm'];
const SLOT_NAME = { weapon: 'Weapon', helm: 'Helm', armor: 'Armor', boots: 'Boots', ring: 'Ring', charm: 'Charm' };
const RAR = [
  { n: 'Plain',   c: '#a8a8b4', mult: 1.00, extra: 0, smeltVal: 1 },
  { n: 'Blue',    c: '#5ca8ff', mult: 1.18, extra: 1, smeltVal: 2 },
  { n: 'Green',   c: '#5ee87a', mult: 1.38, extra: 1, smeltVal: 4 },
  { n: 'Red',     c: '#ff5260', mult: 1.62, extra: 2, smeltVal: 7 },
  { n: 'Ancient', c: '#ffa840', mult: 1.90, extra: 2, smeltVal: 11 },
  { n: 'Mythic',  c: '#ffffff', mult: 2.25, extra: 3, smeltVal: 16 },
];
const MAT_NAMES = ['Iron', 'Ash', 'Steel', 'Obsidian', 'Void'];
const STAT_LABEL = { dmg: 'DMG', hp: 'HP', arm: 'ARM', crit: '% CRIT', spd: '% SPD', steal: '% STEAL' };

// 18 Build-Defining Named Uniques (6 per class across slots!)
const UNIQUES = {
  warrior: [
    { u: 'emberfang',   slot: 'weapon', arch: 'sword', n: 'Emberfang',     desc: 'Swings ignite all foes (35% Burn).',       fx: { burnB: 0.35 } },
    { u: 'worldcleaver',slot: 'weapon', arch: 'axe',   n: 'Worldcleaver',  desc: 'Cleave +30% wider & +20% Crit DMG.',       fx: { splashB: 0.30, critDmgB: 0.20 } },
    { u: 'bloodfangs',  slot: 'weapon', arch: 'twin',  n: 'Bloodfangs',    desc: '+10% Lifesteal & Bleed ticks 50% harder.', fx: { steal: 0.10, bleedM: 0.50 } },
    { u: 'aegisplate',  slot: 'armor',                 n: 'Aegis Plate',   desc: 'Block the first 2 hits every wave.',       fx: { waveBlock: 2 } },
    { u: 'thorncrown',  slot: 'helm',                  n: 'Crown of Thorns',desc: 'Reflect 40% dmg & +15% Max HP.',          fx: { thornsB: 0.40, hpM: 1.15 } },
    { u: 'warheart',    slot: 'charm',                 n: 'Warheart',      desc: '+35% Ult charge & heal 10% on Ult.',       fx: { ultGainB: 0.35, ultHeal: 0.10 } },
  ],
  archer: [
    { u: 'starbow',     slot: 'weapon', arch: 'shortbow', n: 'Starbow',    desc: 'Volley +30% & arrows chain 20% splash.',   fx: { volleyB: 0.30, splashB: 0.20 } },
    { u: 'godpiercer',  slot: 'weapon', arch: 'crossbow', n: 'Godpiercer', desc: 'Ignore 100% Shields & +35% Boss DMG.',     fx: { pierce: 1.0, bossDmg: 0.35 } },
    { u: 'voiddisc',    slot: 'weapon', arch: 'chakram',  n: 'Void Disc',  desc: 'Bounces hit 2 extra foes & apply Slow.',   fx: { extraBounce: 1, chillB: 0.20 } },
    { u: 'foxhood',     slot: 'helm',                     n: 'Fox Hood',   desc: '+15% Dodge & +15% Attack Speed.',          fx: { dodgeB: 0.15, spdM: 1.15 } },
    { u: 'hawkring',    slot: 'ring',                     n: 'Hawk Signet',desc: '+12% Crit & crits deal +40% DMG.',         fx: { critB: 12, critDmgB: 0.40 } },
    { u: 'packhorn',    slot: 'charm',                    n: 'Pack Horn',  desc: '+30% DMG while below 75% HP.',             fx: { low75Dmg: 0.30 } },
  ],
  mage: [
    { u: 'echowand',    slot: 'weapon', arch: 'wand',  n: 'Echo Wand',     desc: '25% double-cast & +25% Ult charge.',       fx: { echoB: 0.25, ultGainB: 0.25 } },
    { u: 'ruinstaff',   slot: 'weapon', arch: 'staff', n: 'Staff of Ruin', desc: 'Splash +35% & crits stun target 0.4s.',    fx: { splashB: 0.35, critStun: 0.4 } },
    { u: 'frosttome',   slot: 'weapon', arch: 'tome',  n: 'Frost Codex',   desc: 'Chill +20% stronger & +30% vs Chilled.',   fx: { chillB: 0.20, statusDmg: 0.30 } },
    { u: 'starhat',     slot: 'helm',                  n: 'Hat of Stars',  desc: '+20% Ult power & start waves at 25% Ult.', fx: { ultPow: 0.20, startUlt: 0.25 } },
    { u: 'voidmantle',  slot: 'armor',                 n: 'Void Mantle',   desc: 'Start each wave with 25% HP Shield.',      fx: { waveShield: 0.25 } },
    { u: 'emberorb',    slot: 'charm',                 n: 'Ember Heart',   desc: 'Burns & Bleeds deal +50% damage.',         fx: { dotM: 0.50 } },
  ],
};

function makeStarterWeapon(cls) {
  const C = CLS[cls];
  const arch = C.defArch;
  return {
    id: save ? save.nextId++ : 1,
    slot: 'weapon', cls, arch, rar: 0, ilvl: 1,
    name: 'Iron ' + ARCHS[arch].n,
    mods: { dmg: 4 },
  };
}

function statRoll(st, ilvl, rar) {
  const g = Math.pow(1.16, ilvl - 1) * RAR[rar].mult;
  switch (st) {
    case 'dmg':   return Math.max(2, Math.round(4.5 * g));
    case 'hp':    return Math.max(8, Math.round(18 * g));
    case 'arm':   return Math.max(2, Math.round(4.0 * g));
    case 'crit':  return Math.min(18, 2 + rar * 2 + Math.floor(ilvl / 4));
    case 'spd':   return Math.min(28, 4 + rar * 3 + Math.floor(ilvl / 3));
    case 'steal': return Math.min(10, 2 + rar + Math.floor(ilvl / 6));
  }
  return 1;
}

function rollRarity(minR = 0, bonus = 0) {
  const base = [48, 28, 14, 6, 3, 1];
  const w = base.map((v, i) => i < minR ? 0 : v * (1 + bonus * i));
  let tot = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * tot;
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; }
  return minR;
}

const SLOT_EXTRAS = {
  weapon: ['dmg', 'spd', 'crit', 'steal'],
  helm:   ['hp', 'arm', 'crit', 'spd'],
  armor:  ['hp', 'arm', 'steal'],
  boots:  ['spd', 'hp', 'arm'],
  ring:   ['dmg', 'crit', 'spd', 'steal'],
  charm:  ['dmg', 'hp', 'crit', 'arm'],
};

function makeItem(ilvl, cls, opts = {}) {
  cls = cls || (save && save.cls) || 'warrior';
  const slot = opts.slot || pick(SLOTS);
  const rar = opts.forceRar != null ? opts.forceRar : rollRarity(opts.minR || 0, opts.bonus || 0);
  const it = { id: save ? save.nextId++ : Math.floor(Math.random() * 1e6), slot, cls, rar, ilvl: Math.max(1, ilvl), mods: {} };

  // Chance for a Named Unique on Ancient/Mythic (or forced)
  const uPool = UNIQUES[cls].filter(u => u.slot === slot);
  if (opts.forceUnique || (rar >= 4 && uPool.length && Math.random() < (rar === 5 ? 0.55 : 0.35))) {
    const U = opts.forceUnique && uPool.length ? pick(uPool) : pick(uPool.length ? uPool : UNIQUES[cls]);
    it.slot = U.slot;
    it.u = U.u;
    it.uDesc = U.desc;
    it.fx = Object.assign({}, U.fx);
    it.rar = Math.max(4, rar);
    if (U.arch) it.arch = U.arch;
    it.name = U.n;
  } else {
    if (it.slot === 'weapon') it.arch = opts.arch || pick(CLS[cls].archs);
    const mat = MAT_NAMES[clamp(Math.floor((ilvl - 1) / 3), 0, MAT_NAMES.length - 1)];
    const baseN = it.slot === 'weapon' ? ARCHS[it.arch].n : SLOT_NAME[it.slot];
    it.name = mat + ' ' + baseN;
  }

  // Primary stat (cleanly scaled)
  const main = { weapon: 'dmg', helm: 'hp', armor: 'hp', boots: 'spd', ring: 'crit', charm: 'dmg' }[it.slot];
  it.mods[main] = it.slot === 'helm' ? Math.round(statRoll('hp', ilvl, it.rar) * 0.65)
                : it.slot === 'charm' ? Math.round(statRoll('dmg', ilvl, it.rar) * 0.65)
                : statRoll(main, ilvl, it.rar);
  if (it.slot === 'armor' || it.slot === 'helm' || it.slot === 'boots') {
    it.mods.arm = Math.max(1, Math.round(statRoll('arm', ilvl, it.rar) * (it.slot === 'armor' ? 1.15 : 0.55)));
  }
  const ex = RAR[it.rar].extra;
  for (let i = 0; i < ex; i++) {
    const st = pick(SLOT_EXTRAS[it.slot]);
    it.mods[st] = (it.mods[st] || 0) + Math.max(1, Math.round(statRoll(st, ilvl, Math.max(0, it.rar - 1)) * 0.7));
  }
  return it;
}

function itemPower(it) {
  if (!it) return 0;
  const m = it.mods || {};
  return Math.round(
    (m.dmg || 0) * 3.2 + (m.hp || 0) * 0.55 + (m.arm || 0) * 2.0 +
    (m.crit || 0) * 3.5 + (m.spd || 0) * 2.5 + (m.steal || 0) * 5.0 +
    (it.u ? 35 * Math.pow(1.12, it.ilvl - 1) : 0)
  );
}
function modStrings(it) {
  return Object.entries(it.mods || {}).map(([k, v]) => '+' + v + (STAT_LABEL[k][0] === '%' ? '' : ' ') + STAT_LABEL[k]);
}

// Infuse a locked Unique up to target level
function infuseCost(it) {
  return 10 + it.ilvl * 4;
}
function infuseItem(it, targetLvl) {
  const oldLvl = it.ilvl;
  if (targetLvl <= oldLvl) return false;
  const ratio = Math.pow(1.16, targetLvl - oldLvl);
  for (const k of ['dmg', 'hp', 'arm']) {
    if (it.mods[k]) it.mods[k] = Math.max(it.mods[k] + 1, Math.round(it.mods[k] * ratio));
  }
  it.ilvl = targetLvl;
  return true;
}

// Escalating Smelter Bar (Three Goblets style!)
function smeltNeed(tier) { return 8 + tier * 6; } // 8, 14, 20, 26, 32

// ---------- Customizable 3-Goblet Loadout (3 Core + 4 Secret) ----------
const GOBLETS = {
  blue:   { id: 'blue',   n: 'Blue Goblet',   col: '#5ca8ff', src: 'Clear Act I',  desc: '+35% DMG for 5s.' },
  green:  { id: 'green',  n: 'Green Goblet',  col: '#5ee87a', src: 'Clear Act II', desc: '+50% SPD & cleanse (4s).' },
  red:    { id: 'red',    n: 'Red Goblet',    col: '#ff5260', src: 'Clear Act III',desc: 'Heal 35% HP over 3s.' },
  venom:  { id: 'venom',  n: 'Venom Goblet',  col: '#9eff3b', src: 'Secret S-1',   desc: 'Poison all foes 18% HP.' },
  frenzy: { id: 'frenzy', n: 'Frenzy Goblet', col: '#ff9642', src: 'Secret S-2',   desc: '100% Crit 3.5s (+20% dmg).' },
  vamp:   { id: 'vamp',   n: 'Blood Goblet',  col: '#ff3870', src: 'Secret S-3',   desc: '+35% Lifesteal for 5s.' },
  aegis:  { id: 'aegis',  n: 'Aegis Goblet',  col: '#78f0ff', src: 'Secret S-4',   desc: 'Invuln 2.5s & +40% Ult.' },
};
const GOBLET_ORDER = ['blue', 'green', 'red', 'venom', 'frenzy', 'vamp', 'aegis'];
const GOBLET_TH = [0.75, 0.50, 0.25];

// ---------- 12 Readable Enemy Modifiers (Pause to Inspect!) ----------
const MODS = {
  shield: { n: 'Shielder', col: '#4ce8ff', ic: 'mod_shield', desc: 'Other foes take 65% less dmg. Kill FIRST!' },
  heal:   { n: 'Healer',   col: '#62f078', ic: 'mod_heal',   desc: 'Heals all allies 5% HP/sec. High priority!' },
  slow:   { n: 'Slowing',  col: '#f5b841', ic: 'mod_slow',   desc: 'Cuts your Atk Spd by 30% (max 1 stack).' },
  poison: { n: 'Venomous', col: '#9eff3b', ic: 'mod_poison', desc: 'Drains 3.2% of your HP/sec (ignores armor).' },
  power:  { n: 'Brutal',   col: '#ff4a5a', ic: 'mod_power',  desc: 'Deals 2.0x damage on every hit!' },
  split:  { n: 'Splitter', col: '#ff8a3b', ic: 'mod_split',  desc: 'Splits into 2 mini-foes on death. Kill LAST!' },
  twin:   { n: 'Twin',     col: '#ffe055', ic: 'mod_twin',   desc: 'Revives at 45% HP in 1.1s if Twin lives. Finish together!' },
  link:   { n: 'Linked',   col: '#c078ff', ic: 'mod_link',   desc: 'Invincible until all non-linked allies die.' },
  thorns: { n: 'Thorns',   col: '#ff6ea8', ic: 'mod_thorns', desc: 'Reflects 18% of hit damage back at you.' },
  drain:  { n: 'Drainer',  col: '#40ffd0', ic: 'mod_drain',  desc: 'Lifesteals on hit & drains 8% Ult charge.' },
  enrage: { n: 'Enraged',  col: '#ff3040', ic: 'mod_enrage', desc: 'Below 40% HP: +55% speed & +45% dmg!' },
  summon: { n: 'Summoner', col: '#a86cff', ic: 'mod_summon', desc: 'Summons an ally every 4.5s until killed!' },
};

// ---------- 33 Regular Enemies & 5 Crisp Hand-Crafted Pixel Bosses ----------
const FOES = {
  // Act I
  slime:     { n: 'Slime',       spr: 'slime',     col: '#5ee87a', hp: 1.00, dmg: 0.85, per: 2.0,  sc: 3 },
  minislime: { n: 'Ooze',        spr: 'minislime', col: '#8cff70', hp: 0.45, dmg: 0.55, per: 1.7,  sc: 3 },
  bat:       { n: 'Bat',         spr: 'bat',       col: '#b878ff', hp: 0.65, dmg: 0.65, per: 1.25, sc: 3, fly: 1 },
  beetle:    { n: 'Iron Beetle', spr: 'beetle',    col: '#78d6a8', hp: 1.30, dmg: 0.85, per: 2.2,  sc: 3 },
  wasp:      { n: 'Thorn Wasp',  spr: 'wasp',      col: '#e8e050', hp: 0.60, dmg: 0.90, per: 1.2,  sc: 3, fly: 1 },
  goblin:    { n: 'Goblin',      spr: 'goblin',    col: '#e8a840', hp: 1.05, dmg: 1.00, per: 1.75, sc: 3 },
  hobgob:    { n: 'Hobgoblin',   spr: 'hobgob',    col: '#f0823c', hp: 1.45, dmg: 1.15, per: 2.1,  sc: 3 },
  boar:      { n: 'Tusk Boar',   spr: 'boar',      col: '#d49a6a', hp: 1.20, dmg: 1.15, per: 1.8,  sc: 3 },
  shroom:    { n: 'Sporecap',    spr: 'shroom',    col: '#3cd6b8', hp: 1.15, dmg: 0.90, per: 2.1,  sc: 3 },
  puffball:  { n: 'Spore Puff',  spr: 'puffball',  col: '#9eff3b', hp: 0.75, dmg: 0.80, per: 1.5,  sc: 3, fly: 1 },
  // Act II
  wolf:      { n: 'Ash Wolf',    spr: 'wolf',      col: '#f07c3e', hp: 0.85, dmg: 1.10, per: 1.2,  sc: 3 },
  imp:       { n: 'Cinder Imp',  spr: 'imp',       col: '#ff6440', hp: 0.80, dmg: 1.05, per: 1.4,  sc: 3 },
  spider:    { n: 'Ash Weaver',  spr: 'spider',    col: '#d078ff', hp: 0.90, dmg: 1.00, per: 1.45, sc: 3 },
  crow:      { n: 'Carrion Crow',spr: 'crow',      col: '#98a8c8', hp: 0.70, dmg: 0.95, per: 1.15, sc: 3, fly: 1 },
  totem:     { n: 'Totem',       spr: 'totem',     col: '#e8cc46', hp: 1.35, dmg: 0.95, per: 2.2,  sc: 3 },
  thornling: { n: 'Thornling',   spr: 'thornling', col: '#e86252', hp: 1.15, dmg: 0.95, per: 1.85, sc: 3 },
  golem:     { n: 'Moss Golem',  spr: 'golem',     col: '#78c870', hp: 1.65, dmg: 1.25, per: 2.5,  sc: 3 },
  viper:     { n: 'Root Viper',  spr: 'viper',     col: '#8cf058', hp: 0.85, dmg: 1.15, per: 1.35, sc: 3 },
  // Act III
  skel:      { n: 'Skeleton',    spr: 'skel',      col: '#d8e4f0', hp: 0.95, dmg: 1.05, per: 1.65, sc: 3, revive: 1 },
  necro:     { n: 'Necromancer', spr: 'necro',     col: '#5ab8e8', hp: 1.10, dmg: 0.90, per: 2.3,  sc: 3 },
  wraith:    { n: 'Wraith',      spr: 'wraith',    col: '#78f0ff', hp: 0.85, dmg: 1.15, per: 1.6,  sc: 3, fly: 1 },
  knight:    { n: 'Dread Guard', spr: 'knight',    col: '#7c7ce8', hp: 1.45, dmg: 1.20, per: 2.0,  sc: 3 },
  gargoyle:  { n: 'Gargoyle',    spr: 'gargoyle',  col: '#9aa8b8', hp: 1.40, dmg: 1.10, per: 1.9,  sc: 3, fly: 1 },
  reaper:    { n: 'Chain Reaper',spr: 'reaper',    col: '#c870ff', hp: 1.10, dmg: 1.35, per: 1.75, sc: 3 },
  mimic:     { n: 'Iron Mimic',  spr: 'mimic',     col: '#ffd659', hp: 1.50, dmg: 1.30, per: 1.9,  sc: 3 },
  vampire:   { n: 'Blood Lord',  spr: 'vampire',   col: '#ff3858', hp: 1.25, dmg: 1.25, per: 1.55, sc: 3 },
  // Act IV
  shade:     { n: 'Void Shade',  spr: 'shade',     col: '#a86cff', hp: 0.90, dmg: 1.10, per: 1.3,  sc: 3, fly: 1 },
  eye:       { n: 'Void Eye',    spr: 'eye',       col: '#e068d8', hp: 1.05, dmg: 1.00, per: 1.9,  sc: 3, fly: 1 },
  horror:    { n: 'Mirror Husk', spr: 'horror',    col: '#ff6ea8', hp: 1.20, dmg: 1.15, per: 1.7,  sc: 3 },
  stalker:   { n: 'Phase Stalker',spr:'stalker',   col: '#78f0ff', hp: 0.95, dmg: 1.30, per: 1.25, sc: 3 },
  obelisk:   { n: 'Void Obelisk',spr: 'obelisk',   col: '#b898ff', hp: 1.60, dmg: 1.05, per: 2.3,  sc: 3, fly: 1 },
  seraph:    { n: 'Fallen Seraph',spr:'seraph',    col: '#f0e0ff', hp: 1.30, dmg: 1.30, per: 1.6,  sc: 3, fly: 1 },
  wyrm:      { n: 'Abyss Wyrm',  spr: 'wyrm',      col: '#ff52a8', hp: 1.55, dmg: 1.35, per: 1.8,  sc: 3 },

  // Bosses (36x30 iconic pixel silhouettes drawn crisp 2x inside the arena!)
  boss_grak: {
    n: 'Warchief Grak', spr: 'boss_grak', col: '#ffb040', acc: '#ff5260',
    hp: 4.8, dmg: 1.35, per: 2.0, sc: 2, boss: 1,
    bossDesc: 'At 55% HP: calls a Shield Guard & Enrages!',
  },
  boss_alpha: {
    n: 'Silver Alpha', spr: 'boss_alpha', col: '#d4e0f0', acc: '#ff5260',
    hp: 4.4, dmg: 1.30, per: 1.35, sc: 2, boss: 1,
    bossDesc: 'Summons Twin Wolves at 60% HP!',
  },
  boss_blight: {
    n: 'Elder Blightroot', spr: 'boss_blight', col: '#ff6e52', acc: '#9eff3b',
    hp: 5.8, dmg: 1.40, per: 2.2, sc: 2, boss: 1,
    bossDesc: 'Spawns Healing Saplings & cycles Thorns Bark.',
  },
  boss_dread: {
    n: 'The Dread Knight', spr: 'boss_dread', col: '#ff4a60', acc: '#ffd659',
    hp: 6.8, dmg: 1.50, per: 1.85, sc: 2, boss: 1,
    bossDesc: 'Raises Breakable Barrier + summons Twin Squires.',
  },
  boss_mirror: {
    n: 'Your Reflection', spr: 'boss_mirror', col: '#b474ff', acc: '#ffffff',
    hp: 8.0, dmg: 1.55, per: 1.65, sc: 2, boss: 1,
    bossDesc: '3-phase duel: Shield/Heal Echoes + Stance Shifts!',
  },
};

// ---------- 4 Acts (14 Main Stages) + 4 Branching Secret Dungeons + Endless Abyss ----------
// Wave entries: 'foe' or ['foe', 'mod1', 'mod2']
const ACTS = [
  { id: 0, roman: 'I',   n: 'Shattered Meadow', col: '#5ee87a' },
  { id: 1, roman: 'II',  n: 'Ash Woods',        col: '#f08a42' },
  { id: 2, roman: 'III', n: 'Black Keep',       col: '#68a8ff' },
  { id: 3, roman: 'IV',  n: 'The Glass Void',   col: '#c078ff' },
];

const STAGES = [
  // ---- ACT I ----
  { id: '1-1', act: 0, lvl: 1, n: 'Slime Hollow',   hue: '#52d669', motif: 'meadow', x: 36, y: 170, req: [],
    note: 'Intro waves. Click foes to switch targets.',
    waves: [
      ['slime', 'slime'],
      ['slime', 'bat', 'beetle'],
      ['beetle', ['slime', 'power'], 'wasp'],
    ] },
  { id: '1-2', act: 0, lvl: 2, n: 'Bramble Path',   hue: '#9ad94c', motif: 'bramble', x: 84, y: 122, req: ['1-1'],
    note: '5-wave swarm! Kill Splitters LAST.',
    waves: [
      ['wasp', 'bat', 'wasp'],
      ['boar', ['slime', 'split']],
      ['goblin', 'wasp', 'beetle'],
      [['slime', 'split'], 'boar'],
      ['wasp', ['hobgob', 'power'], ['slime', 'split']],
    ] },
  { id: '1-3', act: 0, lvl: 3, n: 'Goblin Stockade', hue: '#e8a840', motif: 'stockade', x: 132, y: 170, req: ['1-2'],
    boss: true, goblet: 'blue',
    note: 'Shield & Healer goblins + Warchief Grak!',
    waves: [
      ['goblin', ['beetle', 'shield']],
      ['hobgob', ['goblin', 'heal'], 'boar'],
      [['hobgob', 'shield'], ['boar', 'power'], 'goblin'],
      ['boss_grak'],
    ] },
  { id: 'S-1', act: 0, lvl: 4, n: 'Spore Caverns',  hue: '#3cd6b8', motif: 'cavern', x: 84, y: 66, req: ['1-3'],
    secret: true, goblet: 'venom',
    note: 'SECRET: 2 intense Summoner + Poison waves!',
    waves: [
      [['puffball', 'poison'], ['shroom', 'summon']],
      [['puffball', 'poison'], ['shroom', 'summon'], ['beetle', 'shield']],
    ] },

  // ---- ACT II ----
  { id: '2-1', act: 1, lvl: 4, n: 'Cinder Grove',   hue: '#f07c3e', motif: 'cinder', x: 174, y: 120, req: ['1-3'],
    note: 'Cinder Imps, Ash Weavers & Enraging Wolves.',
    waves: [
      ['imp', ['viper', 'poison'], 'wolf'],
      [['wolf', 'enrage'], 'imp', ['crow', 'enrage']],
      [['spider', 'poison'], ['imp', 'power'], 'crow'],
      [['golem', 'shield'], ['wolf', 'enrage'], ['viper', 'poison']],
    ] },
  { id: '2-2', act: 1, lvl: 5, n: 'Twin Totems',    hue: '#e8cc46', motif: 'totem', x: 214, y: 176, req: ['2-1'],
    note: 'Tactical Puzzle: Twin revivers & Linked idols!',
    waves: [
      [['totem', 'twin'], ['totem', 'twin']],
      ['spider', ['totem', 'link'], 'crow'],
      [['totem', 'twin'], ['totem', 'twin'], ['shroom', 'heal']],
    ] },
  { id: '2-3', act: 1, lvl: 6, n: 'Hollow Canopy',  hue: '#e86252', motif: 'canopy', x: 256, y: 120, req: ['2-2'],
    note: '6-wave endurance! Watch out for Thorns & Slow.',
    waves: [
      ['thornling', 'crow', 'spider'],
      [['thornling', 'thorns'], ['spider', 'slow']],
      ['viper', ['golem', 'thorns'], 'imp'],
      [['shroom', 'heal'], ['thornling', 'thorns'], 'viper'],
      [['wolf', 'enrage'], ['spider', 'slow'], ['golem', 'thorns']],
      [['totem', 'link'], ['thornling', 'thorns'], ['viper', 'poison']],
    ] },
  { id: '2-4', act: 1, lvl: 7, n: 'Heart of Rot',   hue: '#d9534f', motif: 'rot', x: 298, y: 172, req: ['2-3'],
    boss: true, goblet: 'green',
    note: 'Boss: Elder Blightroot spawns Healers & Thorns.',
    waves: [
      [['golem', 'thorns'], ['shroom', 'heal']],
      [['viper', 'enrage'], ['puffball', 'poison'], ['totem', 'shield']],
      ['boss_blight'],
    ] },
  { id: 'S-2', act: 1, lvl: 8, n: 'Silver Wolf Den', hue: '#c4d4e8', motif: 'wolfden', x: 214, y: 230, req: ['2-4'],
    secret: true, boss: true, goblet: 'frenzy',
    note: 'SECRET: 6 relentless pack waves + Silver Alpha!',
    waves: [
      ['wolf', 'crow'],
      ['wolf', 'wolf', 'crow'],
      [['wolf', 'enrage'], 'boar', ['wolf', 'enrage']],
      [['wolf', 'power'], ['spider', 'slow']],
      [['wolf', 'twin'], ['wolf', 'twin']],
      ['boss_alpha'],
    ] },

  // ---- ACT III ----
  { id: '3-1', act: 2, lvl: 8, n: 'Bone Ramparts',  hue: '#7a9ec9', motif: 'rampart', x: 64, y: 218, req: ['2-4'],
    note: '5 waves of Skeletons, Gargoyles & Wraiths.',
    waves: [
      ['skel', 'gargoyle', 'skel'],
      ['skel', ['gargoyle', 'shield'], 'skel'],
      [['skel', 'slow'], 'wraith', 'reaper'],
      [['gargoyle', 'shield'], ['reaper', 'power'], ['skel', 'heal']],
      ['mimic', ['wraith', 'drain'], ['gargoyle', 'shield']],
    ] },
  { id: '3-2', act: 2, lvl: 9, n: 'Bell Tower',     hue: '#5ab8e8', motif: 'belltower', x: 118, y: 256, req: ['3-1'],
    note: '2 intense Summoner waves! Rush the Necromancers!',
    waves: [
      [['necro', 'summon'], 'gargoyle', ['necro', 'summon']],
      [['necro', 'summon'], ['knight', 'shield'], ['necro', 'summon']],
    ] },
  { id: '3-3', act: 2, lvl: 10, n: 'Hall of Chains', hue: '#7c7ce8', motif: 'chains', x: 170, y: 218, req: ['3-2'],
    note: 'Linked Dread Guards, Reapers & Iron Mimics.',
    waves: [
      [['knight', 'link'], 'reaper', 'skel'],
      [['wraith', 'drain'], ['mimic', 'thorns'], ['reaper', 'drain']],
      [['gargoyle', 'shield'], ['reaper', 'power'], ['necro', 'heal']],
      [['knight', 'link'], ['vampire', 'drain'], ['skel', 'slow']],
    ] },
  { id: '3-4', act: 2, lvl: 11, n: 'Iron Throne',   hue: '#e84858', motif: 'throne', x: 258, y: 256, req: ['3-3'],
    boss: true, goblet: 'red',
    note: 'Boss: The Dread Knight - Barrier + Twin Squires!',
    waves: [
      [['knight', 'shield'], ['vampire', 'drain']],
      [['reaper', 'power'], ['necro', 'heal'], 'gargoyle'],
      ['boss_dread'],
    ] },
  { id: 'S-3', act: 2, lvl: 12, n: 'Blood Vault',   hue: '#ff3850', motif: 'vault', x: 118, y: 298, req: ['3-4'],
    secret: true, goblet: 'vamp',
    note: 'SECRET: 3 brutal elite waves! Drops Blood Goblet.',
    waves: [
      [['vampire', 'power'], ['wraith', 'drain'], ['mimic', 'thorns']],
      [['necro', 'summon'], ['knight', 'shield'], ['vampire', 'drain']],
      [['vampire', 'twin'], ['vampire', 'twin'], ['reaper', 'heal']],
    ] },

  // ---- ACT IV ----
  { id: '4-1', act: 3, lvl: 12, n: 'Fracture Edge', hue: '#a86cff', motif: 'fracture', x: 298, y: 222, req: ['3-4'],
    note: 'Phase Stalkers, Void Obelisks & Shades.',
    waves: [
      ['shade', 'eye', 'stalker'],
      [['eye', 'drain'], ['stalker', 'enrage'], 'obelisk'],
      [['eye', 'slow'], ['stalker', 'power'], ['obelisk', 'shield']],
      [['shade', 'split'], ['eye', 'drain'], 'stalker'],
      [['obelisk', 'shield'], ['seraph', 'heal'], ['stalker', 'enrage']],
    ] },
  { id: '4-2', act: 3, lvl: 13, n: 'Mirror Maze',   hue: '#e068d8', motif: 'labyrinth', x: 326, y: 126, req: ['4-1'],
    note: 'Twin Seraphs, Split Horrors & Abyss Wyrms.',
    waves: [
      [['seraph', 'twin'], ['seraph', 'twin'], ['eye', 'slow']],
      [['horror', 'split'], ['obelisk', 'shield'], ['wyrm', 'thorns']],
      [['wyrm', 'link'], ['stalker', 'power'], ['seraph', 'heal']],
      [['horror', 'twin'], ['horror', 'twin'], ['wyrm', 'drain']],
    ] },
  { id: '4-3', act: 3, lvl: 14, n: 'The Reflection', hue: '#d8c8ff', motif: 'mirror', x: 318, y: 66, req: ['4-2'],
    boss: true,
    note: 'FINAL BOSS: Your Reflection (3 tactical phases!).',
    waves: [
      [['obelisk', 'shield'], ['wyrm', 'drain'], ['seraph', 'enrage']],
      ['boss_mirror'],
    ] },
  { id: 'S-4', act: 3, lvl: 15, n: 'Abyssal Crucible', hue: '#78f0ff', motif: 'abyss', x: 248, y: 66, req: ['4-3'],
    secret: true, boss: true, goblet: 'aegis',
    note: 'SECRET BOSS RUSH: 3 Empowered Bosses! Drops Aegis Goblet.',
    waves: [
      ['boss_grak'],
      ['boss_blight'],
      ['boss_dread'],
    ] },
];

const STAGE_BY = {};
STAGES.forEach(s => STAGE_BY[s.id] = s);

function stageOpen(id) {
  if (id === 'endless') return !!save.cleared['4-3'];
  const st = STAGE_BY[id];
  if (!st) return false;
  return st.req.every(r => save.cleared[r]);
}

function bestStageLvl() {
  let m = 1;
  for (const st of STAGES) if (save.cleared[st.id]) m = Math.max(m, st.lvl + 1);
  return Math.max(m, save.lvl);
}

// ---------- XP, Stat Points & Skill Points ----------
const xpNeed = lvl => Math.round(28 * Math.pow(1.26, lvl - 1));
function statPointsTotal(s) { return Math.max(0, s.lvl - 1); }
function statPointsSpent(s) { return Object.values(s.stats).reduce((a, b) => a + b, 0); }
function statPointsLeft(s) { return Math.max(0, statPointsTotal(s) - statPointsSpent(s)); }

function bonusSkillPts(s) {
  let b = 0;
  for (const st of STAGES) if ((st.boss || st.secret) && s.cleared[st.id]) b++;
  return b;
}
function skillPointsTotal(s) { return 1 + Math.floor(s.lvl / 2) + bonusSkillPts(s); }
function skillPointsSpent(s) { return Object.keys(s.skills).filter(k => s.skills[k]).length; }
function skillPointsLeft(s) { return Math.max(0, skillPointsTotal(s) - skillPointsSpent(s)); }

// ---------- Unified Balanced Stat Calculation ----------
function armorDR(arm, refLvl = 1) {
  const denom = Math.max(1, arm + 45 + refLvl * 14);
  return clamp(arm / denom, 0, 0.75);
}

function calcStats(s, refLvl) {
  const C = CLS[s.cls];
  const sp = s.spec && SPECS[s.spec] ? SPECS[s.spec] : null;
  const w = s.gear.weapon;
  const arch = ARCHS[(w && w.arch) || C.defArch];
  const L = s.lvl;
  const grow = Math.pow(1.13, L - 1);

  let hp = C.hp * grow;
  let dmg = C.dmg * grow;
  let arm = C.arm + (L - 1) * 2.2;
  let aps = C.aps;
  let crit = C.crit;
  let critDmg = 1.65;
  let steal = 0;

  // Gear flat & % bonuses + unique effects
  const fx = {};
  const addFx = obj => {
    if (!obj) return;
    for (const [k, v] of Object.entries(obj)) {
      if (k.endsWith('M') && k !== 'dotM' && k !== 'bleedM') fx[k] = (fx[k] || 1) * v;
      else fx[k] = (fx[k] || 0) + v;
    }
  };
  let gearSpd = 0;
  for (const sl of SLOTS) {
    const it = s.gear[sl];
    if (!it) continue;
    const m = it.mods || {};
    hp += m.hp || 0;
    dmg += m.dmg || 0;
    arm += m.arm || 0;
    crit += m.crit || 0;
    gearSpd += m.spd || 0;
    steal += (m.steal || 0) / 100;
    if (it.fx) addFx(it.fx);
  }

  // Stat point investments (multiplicative for HP/DMG/SPD so they always matter!)
  const st = s.stats;
  hp *= 1 + st.vig * 0.12;
  dmg *= 1 + st.mig * 0.10;
  arm += st.grd * 9;
  const spdBonus = 1 + st.hst * 0.07 + gearSpd / 100;
  crit += st.prc * 3.5;
  critDmg += st.prc * 0.10;

  // Spec passives
  if (sp) addFx(sp);

  // Skill web trade-off nodes
  const web = getSkillWeb(s.cls);
  for (const n of web) if (s.skills[n.id] && n.fx) addFx(n.fx);

  // Apply archetype & combined multipliers
  hp *= (fx.hpM || 1);
  dmg *= arch.dmgM * (fx.dmgM || 1);
  arm *= (fx.armM || 1);
  aps = aps * arch.spdM * spdBonus * (fx.spdM || 1);
  crit = clamp(crit + (arch.critB || 0) + (fx.critB || 0), 0, 95);
  critDmg = Math.max(1.2, critDmg + (fx.critDmgB || 0));
  steal += fx.steal || 0;

  const out = {
    hp: Math.max(20, Math.round(hp)),
    dmg: Math.max(2, Math.round(dmg * 10) / 10),
    aps: clamp(aps, 0.35, 6.0),
    arm: Math.max(0, Math.round(arm)),
    dr: armorDR(Math.max(0, Math.round(arm)), refLvl || L),
    crit: Math.round(crit * 10) / 10,
    critDmg,
    steal,
    arch,
    spec: sp,
    // Combat keywords combined cleanly
    block: clamp((arch.block || 0) + (fx.blockB || 0), 0, 0.65),
    dodge: clamp(fx.dodgeB || 0, 0, 0.55),
    cleave: (arch.cleave || 0) + (arch.splash || 0) + (fx.splashB || 0),
    bounce: (arch.bounce || 0),
    extraBounce: fx.extraBounce || 0,
    volley: clamp((arch.volley || 0) + (fx.volleyB || 0), 0, 0.90),
    pierce: clamp((arch.pierce || 0) + (fx.pierce || 0), 0, 1.0),
    bleed: (arch.bleed || 0),
    burn: (arch.burn || 0) + (fx.burnB || 0),
    chill: clamp((arch.chill || 0) + (fx.chillB || 0), 0, 0.55),
    thorns: (fx.thorns || 0) + (fx.thornsB || 0),
    echo: clamp((fx.echo || 0) + (fx.echoB || 0), 0, 0.80),
    ultGain: 1 + (arch.ultGain || 0) + (fx.ultGainB || 0),
    ultPow: 1 + (fx.ultPow || 0),
    ultHeal: fx.ultHeal || 0,
    startUlt: fx.startUlt || 0,
    takenM: fx.takenM || 1,
    vsOne: fx.vsOne || 0,
    vsMany: fx.vsMany || 0,
    exec: fx.exec || 0,
    openPen: fx.openPen || 0,
    purge50: fx.purge50 || 0,
    gobEarly: fx.gobEarly || 0,
    gobDur: fx.gobDur || 0,
    gobHealM: fx.gobHealM || 1,
    revive: fx.revive || 0,
    antiPoison: fx.antiPoison || 0,
    antiHeal: fx.antiHeal || 0,
    ambush: fx.ambush || 0,
    fatigue: fx.fatigue || 0,
    critBleed: fx.critBleed || 0,
    focusStack: fx.focusStack || 0,
    surge6: fx.surge6 || 0,
    surgeCost: fx.surgeCost || 0,
    waveShield: fx.waveShield || 0,
    waveBlock: fx.waveBlock || 0,
    statusDmg: fx.statusDmg || 0,
    cleanPen: fx.cleanPen || 0,
    bossDmg: fx.bossDmg || 0,
    low75Dmg: fx.low75Dmg || 0,
    dotM: 1 + (fx.dotM || 0),
    bleedM: 1 + (fx.bleedM || 0),
    critStun: fx.critStun || 0,
    // Spec specials
    rage: fx.rage || 0,
    wolf: fx.wolf || 0,
    critPierce: fx.critPierce || 0,
    chain4: fx.chain4 || 0,
    ignitePop: fx.ignitePop || 0,
    freeze5: fx.freeze5 || 0,
  };
  out.dps = Math.round(out.dmg * out.aps * (1 + (out.crit / 100) * (out.critDmg - 1)));
  return out;
}

function giveXp(amount) {
  let ups = 0;
  save.xp += amount;
  while (save.xp >= xpNeed(save.lvl)) {
    save.xp -= xpNeed(save.lvl);
    save.lvl++;
    ups++;
  }
  return ups;
}

function grantGoblet(gid) {
  if (!GOBLETS[gid] || save.gobletsOwned.includes(gid)) return false;
  save.gobletsOwned.push(gid);
  // Auto-slot into first empty threshold slot!
  const idx = save.gobletsEq.indexOf(null);
  if (idx >= 0) save.gobletsEq[idx] = gid;
  return true;
}
// ================= W.A.M. 2.0 — Tactical Autobattler Combat Engine =================

let B = null; // active battle state

const FPOS = {
  1: [[258, 176]],
  2: [[246, 138], [268, 206]],
  3: [[236, 112], [274, 168], [236, 222]],
  4: [[224, 108], [278, 136], [224, 198], [278, 226]],
};

function endlessFloorData(floor) {
  const hues = ['#a86cff', '#4ce8ff', '#ff5260', '#5ee87a', '#ffd659', '#ff9642', '#e068d8'];
  const motifs = ['abyss', 'fracture', 'labyrinth', 'mirror', 'throne', 'vault', 'cavern'];
  const lvl = 14 + floor;
  const isBoss = floor % 5 === 0;
  const pool = Object.keys(FOES).filter(k => !FOES[k].boss && k !== 'minislime');
  const modPool = ['shield', 'heal', 'slow', 'poison', 'power', 'split', 'twin', 'link', 'thorns', 'drain', 'enrage', 'summon'];
  const waves = [];
  const wCount = isBoss ? 2 : 3;
  for (let w = 0; w < wCount; w++) {
    if (isBoss && w === wCount - 1) {
      const bosses = ['boss_grak', 'boss_blight', 'boss_alpha', 'boss_dread', 'boss_mirror'];
      waves.push([bosses[(Math.floor(floor / 5) - 1) % bosses.length]]);
    } else {
      const cnt = floor >= 3 && Math.random() < 0.4 ? 3 : 2;
      const arr = [];
      let usedSlow = false, usedShield = false;
      for (let i = 0; i < cnt; i++) {
        const k = pick(pool);
        const mods = [];
        if (Math.random() < 0.72) {
          let m = pick(modPool);
          if (m === 'slow' && usedSlow) m = 'enrage';
          if (m === 'shield' && usedShield) m = 'power';
          if (m === 'twin' && cnt >= 2 && i === 0) {
            arr.push([k, 'twin']);
            arr.push([k, 'twin']);
            i++;
            continue;
          }
          if (m === 'twin') m = 'enrage';
          if (m === 'slow') usedSlow = true;
          if (m === 'shield') usedShield = true;
          mods.push(m);
        }
        arr.push(mods.length ? [k, ...mods] : k);
      }
      waves.push(arr);
    }
  }
  return {
    id: 'endless',
    lvl,
    n: 'Abyss Floor ' + floor,
    hue: hues[(floor - 1) % hues.length],
    motif: motifs[(floor - 1) % motifs.length],
    waves,
    endless: true,
    floor,
  };
}

function startStage(stageId, endlessFloor = 1) {
  audio();
  const isEnd = stageId === 'endless';
  const st = isEnd ? endlessFloorData(endlessFloor) : STAGE_BY[stageId];
  if (!st) return;
  save.runs++;
  if (!isEnd) save.selStage = stageId;

  const hs = calcStats(save, st.lvl);
  B = {
    stageId,
    st,
    lvl: st.lvl,
    wave: 0,
    waveT: 0,
    state: 'intro', // intro | fight | clear | win | lose
    stT: 0.7,
    t: 0,
    paused: false,
    inspectFoe: null,
    foes: [],
    target: 0,
    hero: {
      x: 84, y: 176, ox: -48,
      hp: hs.hp, max: hs.hp,
      shield: 0, waveBlocks: 0,
      atkT: 0.35, wolfT: 1.0,
      hits: 0, focusId: null, focusStacks: 0,
      revUsed: 0, purgeUsed: false, immuneT: 0,
      lunge: 0, hurt: 0, hop: 0,
      s: hs,
    },
    ult: { m: hs.startUlt || 0, active: null, t: 0, dur: 0 },
    buff: { dmg: 0, spd: 0, heal: 0, crit100: 0, vamp: 0, invuln: 0, takenUp: 0, shieldDR: 0, timeWarp: 0, storm: 0, frenzy: 0 },
    gobUsed: [false, false, false],
    fx: [], parts: [], nums: [], proj: [], eproj: [],
    shake: 0, hitstop: 0,
    banner: null,
    xp: 0, lvlUps: 0, loot: [], smeltGain: 0, scrapGain: 0, newGoblet: null,
    endlessFloor: isEnd ? endlessFloor : 0,
  };

  spawnWave(0);
  scene = 'battle';
  showBanner(st.n, st.hue, 1.15);
}

function makeFoeObj(entry, idx, total, lvl, opts = {}) {
  const k = Array.isArray(entry) ? entry[0] : entry;
  const mods = Array.isArray(entry) ? entry.slice(1) : [];
  const T = FOES[k] || FOES.slime;
  const pos = (FPOS[clamp(total, 1, 4)] || FPOS[3])[idx % clamp(total, 1, 4)];
  const hpBase = 38 * Math.pow(1.27, lvl - 1);
  const dmgBase = 6.5 * Math.pow(1.21, lvl - 1);
  const max = Math.max(8, Math.round(hpBase * T.hp * (opts.hpM || 1)));
  const dmg = Math.max(1, dmgBase * T.dmg * (opts.dmgM || 1));
  return {
    uid: Math.floor(Math.random() * 1e9),
    k, T,
    mods: [...mods],
    hp: max, max,
    barrier: 0, maxBarrier: 0,
    dmg,
    per: T.per,
    timer: T.per * rnd(0.55, 1.05) + 0.5,
    wind: 0, windMax: 0.42,
    x: pos[0], y: pos[1], ox: opts.noSlide ? 0 : 70 + idx * 14, kx: 0,
    lunge: 0, flash: 0, dead: false,
    reviveT: 0, revived: false, twinT: 0,
    burnT: 0, burnDps: 0, burnAcc: 0,
    bleedT: 0, bleedDps: 0, bleedAcc: 0,
    poisonT: 0, poisonDps: 0, poisonAcc: 0,
    chillT: 0, chillAmt: 0, freezeT: 0,
    antiHealT: 0,
    summonT: 3.4,
    phase: 0, stance: '', stanceT: 0,
    seed: rnd(10),
  };
}

function repositionFoes() {
  const live = B.foes.filter(f => !f.dead || f.twinT > 0 || f.reviveT > 0);
  const slots = FPOS[clamp(live.length, 1, 4)] || FPOS[4];
  live.forEach((f, i) => {
    const p = slots[i % slots.length];
    f.x = p[0]; f.y = p[1];
  });
}

function spawnWave(w) {
  const entries = B.st.waves[w];
  B.wave = w;
  B.waveT = 0;
  B.gobUsed = [false, false, false];
  const h = B.hero;
  h.shield = Math.round(h.max * (h.s.waveShield || 0));
  h.waveBlocks = h.s.waveBlock || 0;
  h.purgeUsed = false;
  h.focusId = null;
  h.focusStacks = 0;

  B.foes = entries.map((e, i) => makeFoeObj(e, i, entries.length, B.lvl));
  if (B.foes.some(f => f.T.boss)) {
    SFX.boss();
    showBanner('BOSS: ' + B.foes.find(f => f.T.boss).T.n, B.st.hue, 1.4);
  }
  autoPickTarget();
}

function liveFoes() { return B ? B.foes.filter(f => !f.dead) : []; }
function isLinkedInvuln(f) {
  if (!f.mods.includes('link')) return false;
  return liveFoes().some(o => o !== f && !o.mods.includes('link'));
}
function hasShieldAura(f) {
  if (f.mods.includes('shield')) return false;
  return liveFoes().some(o => o !== f && o.mods.includes('shield'));
}

function autoPickTarget() {
  const live = liveFoes();
  if (!live.length) { B.target = 0; return; }
  const cur = B.foes[B.target];
  if (cur && !cur.dead && !isLinkedInvuln(cur)) return;
  // Prefer non-linked foes (and shielders/healers first if current died)
  const valid = live.filter(f => !isLinkedInvuln(f));
  const pickF = valid[0] || live[0];
  B.target = B.foes.indexOf(pickF);
}
function getTarget() {
  autoPickTarget();
  return B.foes[B.target] || null;
}

function foeCenter(f) {
  const [w, h] = sprSize(f.T.spr, f.T.sc);
  return [f.x + f.ox + f.kx, f.y - h / 2 - (f.T.fly ? 8 : 0)];
}
function heroCenter() { return [B.hero.x + B.hero.ox, B.hero.y - 18]; }
function showBanner(txt, col = COL.white, dur = 1.1) { B.banner = { txt, col, t: 0, dur }; }
function popNum(x, y, txt, col = COL.white, sc = 1) { B.nums.push({ x, y, txt, col, sc, t: 0 }); }
function addSpark(x, y, col, sp = 95) {
  const a = rnd(Math.PI * 2), v = rnd(0.3, 1) * sp;
  B.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 35, t: 0, life: rnd(0.22, 0.45), col, s: Math.random() < 0.35 ? 2 : 1, g: 220 });
}

// ---------- Spec Ultimates (9 Unique Manual Ultimates!) ----------
function canUlt() {
  return B && B.state === 'fight' && !B.paused && B.hero.s.spec && (B.ult.m >= 1 || ADM.ult) && !B.ult.active;
}

function triggerUlt() {
  if (!canUlt()) return;
  const h = B.hero, sp = h.s.spec;
  B.ult.m = 0;
  SFX.ult();
  B.shake = Math.max(B.shake, 5);
  B.hitstop = 0.06;
  showBanner(sp.ultName + '!', sp.col, 1.1);
  B.fx.push({ type: 'ring', x: h.x, y: h.y - 18, t: 0, dur: 0.45, col: sp.col });
  for (let i = 0; i < 18; i++) addSpark(h.x, h.y - 18, i % 2 ? sp.col : '#ffffff', 140);
  if (h.s.ultHeal) healHero(h.max * h.s.ultHeal, 'ULT HEAL');

  const pow = h.s.ultPow;
  const live = liveFoes();
  const f0 = getTarget();

  switch (sp.id) {
    case 'paladin':
      B.buff.shieldDR = Math.max(B.buff.shieldDR, 4.0);
      healHero(h.max * 0.25, 'AEGIS');
      live.forEach(o => {
        const [cx, cy] = foeCenter(o);
        B.fx.push({ type: 'pillar', x: cx, y: o.y, t: 0, dur: 0.4, col: sp.col });
        damageFoe(o, h.s.dmg * 2.1 * pow, { ult: true, col: sp.col });
      });
      break;
    case 'berserker':
      B.buff.frenzy = 5.0;
      B.ult.active = 'berserker'; B.ult.t = 5.0; B.ult.dur = 5.0;
      break;
    case 'blademaster':
      for (let k = 0; k < 8; k++) {
        setTimeout(() => {
          if (!B || B.state !== 'fight') return;
          const t = getTarget(); if (!t) return;
          const [cx, cy] = foeCenter(t);
          B.fx.push({ type: 'slash', x: cx + rnd(-8, 8), y: cy + rnd(-8, 8), t: 0, dur: 0.16, col: sp.col, big: true });
          const d = h.s.dmg * 0.65 * h.s.critDmg * pow;
          damageFoe(t, d, { crit: true, ult: true, col: sp.col });
          applyBleed(t, d * 0.4);
          SFX.crit();
        }, k * 55);
      }
      break;
    case 'ranger':
      live.forEach((o, idx) => {
        const [cx, cy] = foeCenter(o);
        B.fx.push({ type: 'slash', x: cx, y: cy, t: 0, dur: 0.25, col: sp.col, big: true });
        damageFoe(o, h.s.dmg * 2.4 * pow, { ult: true, col: sp.col });
        o.freezeT = Math.max(o.freezeT, 2.2);
      });
      break;
    case 'deadeye':
      if (f0) {
        const [cx, cy] = foeCenter(f0);
        B.fx.push({ type: 'beam', x1: h.x + 16, y1: h.y - 18, x2: cx, y2: cy, t: 0, dur: 0.35, col: sp.col });
        if (f0.barrier > 0) { f0.barrier = 0; popNum(cx, cy - 22, 'SHATTER!', sp.col); }
        if (!f0.T.boss && f0.hp / f0.max <= 0.35) {
          popNum(cx, cy - 18, 'EXECUTE!', sp.col, 2);
          damageFoe(f0, f0.hp + 99, { crit: true, pierce: 1, ult: true, col: sp.col });
        } else {
          damageFoe(f0, h.s.dmg * 4.2 * pow, { crit: true, pierce: 1, ult: true, col: sp.col });
        }
      }
      break;
    case 'tempest':
      B.buff.storm = 5.0;
      B.ult.active = 'tempest'; B.ult.t = 5.0; B.ult.dur = 5.0;
      break;
    case 'pyro':
      live.forEach(o => {
        const [cx, cy] = foeCenter(o);
        B.fx.push({ type: 'ring', x: cx, y: cy, t: 0, dur: 0.35, col: sp.col });
        const burnBonus = o.burnT > 0 ? o.burnDps * o.burnT * 2.5 : 0;
        o.burnT = 0;
        damageFoe(o, (h.s.dmg * 2.2 + burnBonus) * pow, { ult: true, col: sp.col });
        applyBurn(o, h.s.dmg * 1.1 * pow);
      });
      break;
    case 'cryo':
      live.forEach(o => {
        const [cx, cy] = foeCenter(o);
        B.fx.push({ type: 'ring', x: cx, y: cy, t: 0, dur: 0.4, col: sp.col });
        o.freezeT = Math.max(o.freezeT, 3.0);
        damageFoe(o, h.s.dmg * 2.4 * pow, { ult: true, col: sp.col });
      });
      break;
    case 'chrono':
      B.buff.timeWarp = 5.0;
      B.ult.active = 'chrono'; B.ult.t = 5.0; B.ult.dur = 5.0;
      break;
  }
}

// ---------- Hero Auto-Attack ----------
function heroAttack(isEcho = false) {
  const f = getTarget();
  if (!f || f.dead) return;
  const h = B.hero, s = h.s, arch = s.arch;

  if (!isEcho) {
    h.hits++;
    h.lunge = 0.14;
    if (h.focusId === f.uid) h.focusStacks = Math.min(8, h.focusStacks + 1);
    else { h.focusId = f.uid; h.focusStacks = 0; }
  }

  // Compute dynamic hit damage with all trade-off skill conditions
  let dmg = s.dmg;
  const nLive = liveFoes().length;
  if (nLive === 1 || f.T.boss) dmg *= (1 + s.vsOne);
  if (nLive >= 3) dmg *= (1 + s.vsMany);
  if (B.waveT <= 3.5 && s.ambush) dmg *= (1 + s.ambush);
  if (B.waveT >= 6.0 && s.fatigue) dmg *= (1 + s.fatigue);
  if (f.hp / f.max >= 0.75 && s.openPen) dmg *= (1 + s.openPen);
  if (s.bossDmg && f.T.boss) dmg *= (1 + s.bossDmg);
  if (s.low75Dmg && h.hp / h.max < 0.75) dmg *= (1 + s.low75Dmg);
  if (s.rage) dmg *= 1 + Math.min(0.60, (1 - h.hp / h.max) * 0.85);
  if (s.focusStack) dmg *= 1 + h.focusStacks * s.focusStack;
  if (s.statusDmg && (f.burnT > 0 || f.chillT > 0 || f.freezeT > 0)) dmg *= (1 + s.statusDmg);
  else if (s.cleanPen) dmg *= (1 + s.cleanPen);
  if (B.buff.dmg > 0) dmg *= 1.35;

  const critChance = B.buff.crit100 > 0 ? 100 : s.crit;
  const crit = Math.random() * 100 < critChance;
  if (crit) dmg *= s.critDmg;

  const pierce = Math.max(s.pierce, crit && s.critPierce ? 1 : 0);
  const hitInfo = { crit, pierce, primary: !isEcho };
  const col = crit ? COL.gold : CLS[save.cls].col;

  const onLand = (target, amount, info) => {
    if (!B || target.dead) return;
    damageFoe(target, amount, info);
    if (s.bleed) applyBleed(target, amount * s.bleed);
    if (crit && s.critBleed) applyBleed(target, amount * s.critBleed);
    if (s.burn) applyBurn(target, amount * s.burn);
    if (s.chill) applyChill(target, s.chill);
    if (s.antiHeal) target.antiHealT = 4.0;
    if (crit && s.critStun) target.freezeT = Math.max(target.freezeT, s.critStun);
    if (s.freeze5 && !isEcho && h.hits % 5 === 0) {
      target.freezeT = Math.max(target.freezeT, s.freeze5);
      popNum(...foeCenter(target), 'FREEZE', '#78e6ff');
    }
    // Cleave / Splash / Frenzy
    const splashFrac = Math.max(s.cleave, B.buff.frenzy > 0 ? 0.55 : 0);
    if (splashFrac > 0 && info.primary) {
      liveFoes().filter(o => o !== target).forEach(o => {
        damageFoe(o, amount * splashFrac, { splash: true, pierce });
        if (s.burn) applyBurn(o, amount * s.burn * 0.5);
        if (s.chill) applyChill(o, s.chill);
      });
    }
    // Chakram bounce
    if (s.bounce > 0 && info.primary) {
      const others = liveFoes().filter(o => o !== target);
      const bounces = 1 + (s.extraBounce || 0);
      others.slice(0, bounces).forEach(o => {
        const [tx, ty] = foeCenter(target);
        B.proj.push({ x: tx, y: ty, f: o, col, sp: 540, cb: () => damageFoe(o, amount * s.bounce, { splash: true, pierce }) });
      });
    }
    // Tempest chain lightning (every 4th shot or Stormcall Ult)
    if ((s.chain4 && h.hits % 4 === 0 && info.primary) || (B.buff.storm > 0 && info.primary)) {
      const [tx, ty] = foeCenter(target);
      liveFoes().filter(o => o !== target).forEach(o => {
        const [ox, oy] = foeCenter(o);
        B.fx.push({ type: 'zap', x1: tx, y1: ty, x2: ox, y2: oy, t: 0, dur: 0.2, col: '#4ce8ff' });
        damageFoe(o, amount * (B.buff.storm > 0 ? 0.75 : s.chain4), { splash: true, pierce });
        if (B.buff.storm > 0) applyChill(o, 0.30);
      });
    }
    // Mage Volatile Surge (every 6th cast)
    if (s.surge6 && !isEcho && h.hits % 6 === 0) {
      const cost = Math.max(1, Math.round(h.max * s.surgeCost));
      h.hp = Math.max(1, h.hp - cost);
      const [tx, ty] = foeCenter(target);
      B.fx.push({ type: 'ring', x: tx, y: ty, t: 0, dur: 0.3, col: '#68a8ff' });
      liveFoes().forEach(o => damageFoe(o, s.dmg * s.surge6, { splash: true, pierce }));
    }
  };

  // Visual delivery by class
  if (save.cls === 'warrior') {
    crit ? SFX.crit() : SFX.hit();
    const [cx, cy] = foeCenter(f);
    B.fx.push({ type: 'slash', x: cx, y: cy, t: 0, dur: 0.16, col, big: crit || arch.cleave > 0 });
    onLand(f, dmg, hitInfo);
  } else if (save.cls === 'archer') {
    SFX.arrow();
    const [hx, hy] = heroCenter();
    B.proj.push({ x: hx + 14, y: hy, f, col, sp: arch.pierce ? 720 : 540, kind: arch.pierce ? 'bolt' : 'arrow', cb: () => onLand(f, dmg, hitInfo) });
    if (s.volley > 0 && !isEcho && Math.random() < s.volley) {
      const o = pick(liveFoes()) || f;
      B.proj.push({ x: hx + 14, y: hy - 6, f: o, col: '#ffffff', sp: 520, kind: 'arrow', cb: () => damageFoe(o, dmg * 0.72, { splash: true, pierce }) });
    }
  } else {
    SFX.cast();
    const [hx, hy] = heroCenter();
    B.proj.push({ x: hx + 14, y: hy - 2, f, col, sp: 420, kind: 'orb', cb: () => {
      const [cx, cy] = foeCenter(f);
      if (s.cleave > 0) B.fx.push({ type: 'ring', x: cx, y: cy, t: 0, dur: 0.24, col });
      onLand(f, dmg, hitInfo);
    } });
  }

  // Echo / Double-cast (Blademaster, Chronomancer, Twin Cast, Time Warp)
  const echoChance = B.buff.timeWarp > 0 ? 1.0 : s.echo;
  if (!isEcho && echoChance > 0 && Math.random() < echoChance) {
    setTimeout(() => { if (B && B.state === 'fight' && !B.paused) heroAttack(true); }, 110);
  }
}

function applyBleed(f, total) {
  if (f.dead) return;
  const dps = (total / 3) * B.hero.s.dotM * B.hero.s.bleedM;
  f.bleedT = 3.0;
  f.bleedDps = Math.max(f.bleedDps, dps);
}
function applyBurn(f, total) {
  if (f.dead) return;
  const dps = (total / 3) * B.hero.s.dotM;
  f.burnT = 3.0;
  f.burnDps = Math.max(f.burnDps, dps);
}
function applyChill(f, amt) {
  if (f.dead) return;
  f.chillT = 3.0;
  f.chillAmt = Math.max(f.chillAmt, amt);
}

function healHero(amt, label) {
  const h = B.hero;
  const val = Math.round(amt);
  if (val <= 0) return;
  h.hp = Math.min(h.max, h.hp + val);
  popNum(h.x, h.y - 42, (label ? label + ' ' : '') + '+' + fmtNum(val), COL.green);
}

function damageFoe(f, rawDmg, info = {}) {
  if (!f || f.dead) return;
  const [cx, cy] = foeCenter(f);
  if (isLinkedInvuln(f)) {
    popNum(cx, cy - 12, 'LINKED', MODS.link.col);
    return;
  }

  let d = rawDmg;
  // Shielder aura reduces damage by 65%, mitigated by Pierce
  if (hasShieldAura(f)) {
    const red = 0.65 * (1 - (info.pierce || 0));
    d *= (1 - red);
  }
  // Executioner bonus vs low-HP bosses
  if (B.hero.s.exec && f.T.boss && f.hp / f.max < 0.25) d *= 1.25;

  d = Math.max(1, Math.round(d));
  if (ADM.ohk) d = Math.max(d, f.hp + f.barrier);

  // Breakable boss barrier absorbs first
  if (f.barrier > 0) {
    const abs = Math.min(f.barrier, d);
    f.barrier -= abs;
    d -= abs;
    if (f.barrier <= 0) popNum(cx, cy - 20, 'SHIELD BROKE!', COL.cyan);
    if (d <= 0) {
      f.flash = 0.08;
      popNum(cx, cy - 10, '-' + fmtNum(abs), COL.cyan);
      return;
    }
  }

  f.hp -= d;
  f.flash = 0.08;
  f.kx = Math.min(12, f.kx + (info.crit ? 6 : 3));

  // Ult charge
  if (B.hero.s.spec && !B.ult.active && !info.ult) {
    const gain = (info.splash ? 0.015 : 0.055) * B.hero.s.ultGain;
    const was = B.ult.m;
    B.ult.m = Math.min(1, B.ult.m + gain);
    if (was < 1 && B.ult.m >= 1) {
      popNum(B.hero.x, B.hero.y - 48, 'ULT READY!', B.hero.s.spec.col);
      SFX.goblet();
    }
  }

  // Lifesteal (base + Blood Goblet + Blood Frenzy)
  const steal = B.hero.s.steal + (B.buff.vamp > 0 ? 0.35 : 0) + (B.buff.frenzy > 0 ? 0.35 : 0);
  if (steal > 0 && !info.dot) {
    B.hero.hp = Math.min(B.hero.max, B.hero.hp + d * steal);
  }

  // Thorns modifier reflects back on direct hits
  if (f.mods.includes('thorns') && info.primary && !ADM.god) {
    const ref = Math.max(1, Math.min(Math.round(B.hero.max * 0.14), Math.round(d * 0.18 * (1 - B.hero.s.dr))));
    B.hero.hp = Math.max(1, B.hero.hp - ref);
    popNum(B.hero.x - 10, B.hero.y - 34, '-' + ref, MODS.thorns.col);
  }

  const col = info.col || (info.crit ? COL.gold : info.splash ? COL.dim : COL.white);
  if (!info.dot || d >= 3) {
    popNum(cx + rnd(-6, 6), cy - 8, fmtNum(d) + (info.crit ? '!' : ''), col, info.crit ? 2 : 1);
  }
  for (let i = 0; i < (info.crit ? 7 : 3); i++) addSpark(cx, cy, i % 2 ? '#ffffff' : f.T.col, info.crit ? 115 : 70);

  // Boss phase transitions!
  if (f.T.boss) checkBossPhases(f);

  // Executioner instant kill on non-bosses
  if (B.hero.s.exec && !f.T.boss && f.hp > 0 && f.hp / f.max < B.hero.s.exec) {
    popNum(cx, cy - 20, 'EXEC!', COL.red);
    f.hp = 0;
  }

  if (f.hp <= 0) killFoe(f);
}

// ---------- Hand-Crafted Tactical Boss Phases (Inside Arena!) ----------
function checkBossPhases(f) {
  const ratio = f.hp / f.max;
  if (f.k === 'boss_grak' && f.phase === 0 && ratio <= 0.55) {
    f.phase = 1;
    f.mods.push('enrage');
    SFX.boss(); B.shake = 5;
    showBanner('GRAK CALLS GUARD!', f.T.col, 1.2);
    if (liveFoes().length < 4) {
      B.foes.push(makeFoeObj(['goblin', 'shield'], liveFoes().length, liveFoes().length + 1, B.lvl, { hpM: 0.75 }));
      repositionFoes();
    }
  } else if (f.k === 'boss_alpha' && f.phase === 0 && ratio <= 0.60) {
    f.phase = 1;
    SFX.boss(); B.shake = 5;
    showBanner('TWIN WOLVES!', f.T.col, 1.2);
    for (let i = 0; i < 2; i++) {
      if (liveFoes().length < 4) B.foes.push(makeFoeObj(['wolf', 'twin'], liveFoes().length, liveFoes().length + 1, B.lvl, { hpM: 0.65 }));
    }
    repositionFoes();
  } else if (f.k === 'boss_blight') {
    if (f.phase === 0 && ratio <= 0.68) {
      f.phase = 1;
      f.mods.push('thorns');
      SFX.boss(); B.shake = 5;
      showBanner('THORNS & SAPLING!', f.T.col, 1.2);
      if (liveFoes().length < 4) { B.foes.push(makeFoeObj(['shroom', 'heal'], liveFoes().length, liveFoes().length + 1, B.lvl, { hpM: 0.7 })); repositionFoes(); }
    } else if (f.phase === 1 && ratio <= 0.35) {
      f.phase = 2;
      SFX.boss(); B.shake = 5;
      showBanner('BLIGHT SPORES!', f.T.acc, 1.2);
      if (liveFoes().length < 4) { B.foes.push(makeFoeObj(['shroom', 'poison'], liveFoes().length, liveFoes().length + 1, B.lvl, { hpM: 0.65 })); repositionFoes(); }
    }
  } else if (f.k === 'boss_dread') {
    if (f.phase === 0 && ratio <= 0.66) {
      f.phase = 1;
      f.maxBarrier = Math.round(f.max * 0.24); f.barrier = f.maxBarrier;
      SFX.boss(); B.shake = 6;
      showBanner('IRON BARRIER!', COL.cyan, 1.2);
      if (liveFoes().length < 4) { B.foes.push(makeFoeObj(['skel', 'heal'], liveFoes().length, liveFoes().length + 1, B.lvl, { hpM: 0.65 })); repositionFoes(); }
    } else if (f.phase === 1 && ratio <= 0.33) {
      f.phase = 2;
      f.mods.push('enrage');
      SFX.boss(); B.shake = 6;
      showBanner('DARK STANCE!', f.T.col, 1.2);
      for (let i = 0; i < 2; i++) {
        if (liveFoes().length < 4) B.foes.push(makeFoeObj(['skel', 'twin'], liveFoes().length, liveFoes().length + 1, B.lvl, { hpM: 0.55 }));
      }
      repositionFoes();
    }
  } else if (f.k === 'boss_mirror') {
    if (f.phase === 0 && ratio <= 0.68) {
      f.phase = 1;
      SFX.boss(); B.shake = 6;
      showBanner('MIRROR SHIELD!', f.T.col, 1.2);
      if (liveFoes().length < 4) { B.foes.push(makeFoeObj(['eye', 'shield'], liveFoes().length, liveFoes().length + 1, B.lvl, { hpM: 0.65 })); repositionFoes(); }
    } else if (f.phase === 1 && ratio <= 0.34) {
      f.phase = 2;
      f.maxBarrier = Math.round(f.max * 0.26); f.barrier = f.maxBarrier;
      f.mods.push('enrage');
      SFX.boss(); B.shake = 7;
      showBanner('SHATTERED ECHO!', '#ffffff', 1.3);
      if (liveFoes().length < 4) { B.foes.push(makeFoeObj(['shade', 'heal'], liveFoes().length, liveFoes().length + 1, B.lvl, { hpM: 0.65 })); repositionFoes(); }
    }
  }
}

function killFoe(f) {
  f.hp = 0; f.dead = true; f.wind = 0;
  SFX.kill();
  const [cx, cy] = foeCenter(f);
  for (let i = 0; i < (f.T.boss ? 24 : 12); i++) addSpark(cx, cy, i % 3 ? f.T.col : '#ffffff', f.T.boss ? 160 : 100);
  B.shake = Math.max(B.shake, f.T.boss ? 6 : 2);

  // Pyromancer burn explosion on death
  if (B.hero.s.ignitePop && f.burnT > 0) {
    B.fx.push({ type: 'ring', x: cx, y: cy, t: 0, dur: 0.3, col: '#ff7040' });
    liveFoes().forEach(o => damageFoe(o, B.hero.s.dmg * B.hero.s.ignitePop, { splash: true, col: '#ff7040' }));
  }

  // Twin revive check (revives in 1.1s if another twin is still alive!)
  if (f.mods.includes('twin') && liveFoes().some(o => o.mods.includes('twin'))) {
    f.twinT = 1.1;
    popNum(cx, cy - 16, 'TWIN...', MODS.twin.col);
    autoPickTarget();
    return;
  }

  // Skeleton 1-time revive
  if (f.T.revive && !f.revived) {
    f.reviveT = 1.1;
    popNum(cx, cy - 16, 'RISING...', '#d8e4f0');
    autoPickTarget();
    return;
  }

  // Splitter spawns 2 mini-foes on death
  if (f.mods.includes('split')) {
    const spawnKey = f.k === 'slime' ? 'minislime' : f.k;
    for (let i = 0; i < 2; i++) {
      if (B.foes.filter(x => !x.dead).length < 4) {
        const m = makeFoeObj(spawnKey, 0, 1, B.lvl, { hpM: 0.42, dmgM: 0.55, noSlide: true });
        m.x = f.x + (i ? 12 : -12); m.y = f.y + (i ? 14 : -14);
        B.foes.push(m);
      }
    }
    repositionFoes();
    popNum(cx, cy - 16, 'SPLIT!', MODS.split.col);
  }

  // XP & Loot
  const xp = Math.round(7 * Math.pow(1.22, B.lvl - 1) * (f.T.boss ? 5.5 : 1) * (f.mods.length ? 1.25 : 1));
  B.xp += xp;
  save.kills++;
  const ups = giveXp(xp);
  if (ups > 0) {
    B.lvlUps += ups;
    const oldMax = B.hero.max;
    B.hero.s = calcStats(save, B.lvl);
    B.hero.max = B.hero.s.hp;
    B.hero.hp = Math.min(B.hero.max, B.hero.hp + (B.hero.max - oldMax) + Math.round(B.hero.max * 0.15));
    popNum(B.hero.x, B.hero.y - 46, 'LEVEL UP!', COL.gold, 2);
    SFX.lvl();
  }

  const lastWave = B.wave === B.st.waves.length - 1;
  const waveDone = !liveFoes().length && !B.foes.some(o => o.reviveT > 0 || o.twinT > 0);
  if (f.T.boss || (lastWave && waveDone) || Math.random() < 0.34) {
    const ilvl = clamp(B.lvl + (Math.random() < 0.25 ? 1 : 0), 1, 99);
    const it = makeItem(ilvl, save.cls, {
      minR: f.T.boss ? 1 : 0,
      bonus: (f.T.boss ? 0.55 : 0.08 * Math.floor(B.lvl / 3)),
    });
    if (save.autoSmelt >= 0 && it.rar <= save.autoSmelt && !it.u) {
      const sv = RAR[it.rar].smeltVal;
      save.smelt += sv;
      save.scrap += sv;
      B.smeltGain += sv;
      B.scrapGain += sv;
      popNum(cx, cy - 22, 'smelt +' + sv, COL.dim);
    } else if (save.inv.length >= INV_MAX) {
      const sv = RAR[it.rar].smeltVal;
      save.smelt += sv;
      save.scrap += sv;
      B.smeltGain += sv;
      popNum(cx, cy - 22, 'full +' + sv, COL.dim);
    } else {
      save.inv.push(it);
      B.loot.push(it);
      B.fx.push({ type: 'drop', it, x: cx, y: cy, t: 0, dur: 0.9 });
      SFX.drop();
    }
  }
  autoPickTarget();
}

// ---------- Enemy Attack & Hero Damage + Goblet Triggers ----------
function foeStrike(f) {
  const h = B.hero, s = h.s;
  f.lunge = 0.16;
  if (ADM.god || B.buff.invuln > 0) {
    popNum(h.x, h.y - 36, 'IMMUNE', COL.cyan);
    return;
  }
  if (h.waveBlocks > 0) {
    h.waveBlocks--;
    SFX.block();
    popNum(h.x, h.y - 36, 'AEGIS!', COL.cyan);
    return;
  }
  if (s.dodge > 0 && Math.random() < s.dodge) {
    h.hop = 0.25;
    popNum(h.x, h.y - 36, 'DODGE', COL.green);
    return;
  }

  let d = f.dmg * rnd(0.92, 1.08);
  if (f.mods.includes('power')) d *= 2.0;
  if (f.mods.includes('enrage') && f.hp / f.max <= 0.40) d *= 1.45;
  d *= (1 - s.dr) * s.takenM;
  if (B.buff.shieldDR > 0) d *= 0.25;
  if (B.buff.takenUp > 0) d *= 1.20;

  let blocked = false;
  if (s.block > 0 && Math.random() < s.block) {
    d *= 0.55;
    blocked = true;
    SFX.block();
    popNum(h.x, h.y - 44, 'BLOCK', COL.blue);
  }
  d = Math.max(1, Math.round(d));

  // Absorb with wave shield first
  if (h.shield > 0) {
    const abs = Math.min(h.shield, d);
    h.shield -= abs;
    d -= abs;
    if (d <= 0) {
      popNum(h.x, h.y - 34, 'SHIELD', COL.cyan);
      return;
    }
  }

  h.hp -= d;
  h.hurt = 0.18;
  if (!blocked) SFX.hurt();
  B.shake = Math.max(B.shake, f.T.boss ? 4 : 2);
  popNum(h.x + rnd(-5, 5), h.y - 32, '-' + fmtNum(d), COL.red);

  // Drainer modifier
  if (f.mods.includes('drain') && !s.antiPoison) {
    f.hp = Math.min(f.max, f.hp + Math.round(d * 0.45));
    B.ult.m = Math.max(0, B.ult.m - 0.08);
  }

  // Hero thorns reflect
  if (s.thorns > 0 && !f.dead) {
    damageFoe(f, d * s.thorns * 1.6, { splash: true, col: '#ffd659' });
  }

  // Purge below 50% skill
  if (s.purge50 && !h.purgeUsed && h.hp > 0 && h.hp / h.max < 0.50) {
    h.purgeUsed = true;
    h.immuneT = 2.5;
    popNum(h.x, h.y - 48, 'PURGED!', COL.cyan);
    SFX.goblet();
  }

  // Check Customizable 3-Goblet Triggers!
  checkGoblets();

  // Death / Second Wind revive
  if (h.hp <= 0) {
    if (s.revive > h.revUsed) {
      h.revUsed++;
      h.hp = Math.round(h.max * 0.35);
      liveFoes().forEach(o => o.freezeT = Math.max(o.freezeT, 2.0));
      showBanner('SECOND WIND!', COL.gold, 1.0);
      SFX.lvl();
    } else {
      h.hp = 0;
      B.state = 'lose';
      B.stT = 0.5;
      SFX.lose();
      persist();
    }
  }
}

function checkGoblets() {
  const h = B.hero, ratio = h.hp / h.max;
  if (h.hp <= 0) return;
  for (let i = 0; i < 3; i++) {
    if (B.gobUsed[i]) continue;
    const gid = save.gobletsEq[i];
    if (!gid || !GOBLETS[gid]) continue;
    const th = Math.min(0.95, GOBLET_TH[i] + (h.s.gobEarly || 0));
    if (ratio < th) {
      B.gobUsed[i] = true;
      const G = GOBLETS[gid];
      const durAdd = h.s.gobDur || 0;
      SFX.goblet();
      showBanner(G.n + '!', G.col, 0.95);
      B.fx.push({ type: 'ring', x: h.x, y: h.y - 18, t: 0, dur: 0.4, col: G.col });
      if (gid === 'blue') B.buff.dmg = Math.max(B.buff.dmg, 5 + durAdd);
      else if (gid === 'green') { B.buff.spd = Math.max(B.buff.spd, 4 + durAdd); h.immuneT = Math.max(h.immuneT, 4 + durAdd); }
      else if (gid === 'red') B.buff.heal = Math.max(B.buff.heal, 3 + durAdd * 0.5);
      else if (gid === 'venom') {
        liveFoes().forEach(o => { o.poisonT = 4 + durAdd; o.poisonDps = (o.max * (o.T.boss ? 0.09 : 0.18)) / 4; });
      } else if (gid === 'frenzy') {
        B.buff.crit100 = Math.max(B.buff.crit100, 3.5 + durAdd);
        B.buff.takenUp = Math.max(B.buff.takenUp, 3.5 + durAdd);
      } else if (gid === 'vamp') B.buff.vamp = Math.max(B.buff.vamp, 5 + durAdd);
      else if (gid === 'aegis') {
        B.buff.invuln = Math.max(B.buff.invuln, 2.5 + durAdd * 0.5);
        B.ult.m = Math.min(1, B.ult.m + 0.40);
      }
    }
  }
}

function finishStage() {
  B.state = 'win';
  B.stT = 0.45;
  SFX.win();
  if (B.st.endless) {
    save.endlessBest = Math.max(save.endlessBest, B.endlessFloor);
  } else {
    const first = !save.cleared[B.stageId];
    save.cleared[B.stageId] = true;
    if (B.st.goblet && grantGoblet(B.st.goblet)) {
      B.newGoblet = GOBLETS[B.st.goblet];
    }
    // Auto-select next unlocked main stage if first clear
    if (first && !B.st.secret) {
      const next = STAGES.find(s => !s.secret && s.req.includes(B.stageId));
      if (next) save.selStage = next.id;
    }
  }
  persist();
}

// ---------- Battle Tick ----------
function updateBattle(dt) {
  if (!B || B.paused) return;
  const spd = meta.speed || 1;
  dt *= spd;
  B.t += dt;
  if (B.banner) { B.banner.t += dt; if (B.banner.t >= B.banner.dur) B.banner = null; }
  if (B.hitstop > 0) { B.hitstop -= dt; return; }
  B.shake = Math.max(0, B.shake - dt * 28);

  const h = B.hero;
  h.ox += (0 - h.ox) * Math.min(1, dt * 9);
  h.lunge = Math.max(0, h.lunge - dt);
  h.hurt = Math.max(0, h.hurt - dt);
  h.hop = Math.max(0, h.hop - dt);
  h.immuneT = Math.max(0, h.immuneT - dt);

  for (const f of B.foes) {
    f.ox += (0 - f.ox) * Math.min(1, dt * 8);
    f.kx += (0 - f.kx) * Math.min(1, dt * 14);
    f.lunge = Math.max(0, f.lunge - dt);
    f.flash = Math.max(0, f.flash - dt);
  }

  for (const p of B.parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
  B.parts = B.parts.filter(p => p.t < p.life);
  for (const n of B.nums) n.t += dt;
  B.nums = B.nums.filter(n => n.t < 0.78);
  for (const e of B.fx) e.t += dt;
  B.fx = B.fx.filter(e => e.t < e.dur);

  // Projectiles
  for (const p of B.proj) {
    if (!p.f || p.f.dead) { p.done = true; continue; }
    const [tx, ty] = foeCenter(p.f);
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
    if (d < 10) { p.done = true; p.cb(); }
    else { p.x += dx / d * p.sp * dt; p.y += dy / d * p.sp * dt; }
  }
  B.proj = B.proj.filter(p => !p.done);

  if (B.state === 'intro') {
    B.stT -= dt;
    if (B.stT <= 0) B.state = 'fight';
    return;
  }
  if (B.state === 'clear') {
    B.stT -= dt;
    if (B.stT <= 0) {
      if (B.wave + 1 < B.st.waves.length) {
        spawnWave(B.wave + 1);
        B.state = 'fight';
        if (!B.foes.some(f => f.T.boss)) showBanner('Wave ' + (B.wave + 1) + '/' + B.st.waves.length, B.st.hue, 0.75);
      } else {
        finishStage();
      }
    }
    return;
  }
  if (B.state === 'win' || B.state === 'lose') {
    if (B.stT > 0) B.stT -= dt;
    return;
  }

  // Active Fight
  B.waveT += dt;
  for (const k in B.buff) B.buff[k] = Math.max(0, B.buff[k] - dt);
  if (B.ult.active) { B.ult.t -= dt; if (B.ult.t <= 0) B.ult.active = null; }

  // Red Goblet healing over time
  if (B.buff.heal > 0) {
    const hps = (h.max * 0.35 / 3) * (h.s.gobHealM || 1);
    h.hp = Math.min(h.max, h.hp + hps * dt);
  }

  // Enemy Slow & Poison auras (fair: Slow caps at 1 stack, Poison checks immunity!)
  const live = liveFoes();
  const hasSlow = h.immuneT <= 0 && live.some(f => f.mods.includes('slow') && f.freezeT <= 0);
  const poisoners = (h.immuneT <= 0 && !h.s.antiPoison) ? live.filter(f => f.mods.includes('poison') && f.freezeT <= 0).length : 0;
  if (poisoners > 0 && !ADM.god && B.buff.invuln <= 0) {
    const pDps = h.max * 0.032 * Math.min(2, poisoners);
    h.hp -= pDps * dt;
    checkGoblets();
    if (h.hp <= 0) {
      if (h.s.revive > h.revUsed) {
        h.revUsed++; h.hp = Math.round(h.max * 0.35);
        live.forEach(o => o.freezeT = Math.max(o.freezeT, 2.0));
        showBanner('SECOND WIND!', COL.gold, 1.0); SFX.lvl();
      } else { h.hp = 0; B.state = 'lose'; B.stT = 0.5; SFX.lose(); persist(); return; }
    }
  }

  // Hero Auto-Attack Speed
  let effAps = h.s.aps;
  if (B.buff.spd > 0) effAps *= 1.50;
  if (B.buff.frenzy > 0) effAps *= 1.75;
  if (B.buff.storm > 0) effAps *= 1.70;
  if (B.buff.timeWarp > 0) effAps *= 2.0;
  if (h.s.rage) effAps *= 1 + Math.min(0.35, (1 - h.hp / h.max) * 0.50);
  if (hasSlow) effAps *= 0.70;
  effAps = clamp(effAps, 0.25, 8.0);

  h.atkT -= dt;
  if (h.atkT <= 0 && live.length) {
    h.atkT = 1 / effAps;
    heroAttack(false);
  }

  // Ranger Spirit Wolf companion
  if (h.s.wolf && live.length) {
    h.wolfT -= dt;
    if (h.wolfT <= 0) {
      h.wolfT = 1.4;
      const t = getTarget();
      if (t) {
        const [cx, cy] = foeCenter(t);
        B.fx.push({ type: 'slash', x: cx, y: cy + 4, t: 0, dur: 0.16, col: '#5ee87a' });
        popNum(cx - 12, cy + 8, 'WOLF', '#5ee87a');
        damageFoe(t, h.s.dmg * 0.75, { splash: true, col: '#5ee87a' });
      }
    }
  }

  // Enemy updates (revives, DoTs, healers, summoners, attacks)
  for (const f of B.foes) {
    if (f.dead) {
      if (f.twinT > 0) {
        if (!liveFoes().some(o => o.mods.includes('twin'))) { f.twinT = 0; continue; }
        f.twinT -= dt;
        if (f.twinT <= 0) {
          f.dead = false; f.hp = Math.round(f.max * 0.45);
          popNum(...foeCenter(f), 'TWIN REVIVE!', MODS.twin.col);
        }
      } else if (f.reviveT > 0) {
        f.reviveT -= dt;
        if (f.reviveT <= 0) {
          f.dead = false; f.revived = true; f.hp = Math.round(f.max * 0.35);
          popNum(...foeCenter(f), 'RISES!', '#d8e4f0');
        }
      }
      continue;
    }

    // DoTs (Burn, Bleed, Venom Goblet Poison)
    const tickDot = (tKey, dpsKey, accKey, col) => {
      if (f[tKey] > 0) {
        f[tKey] -= dt;
        f[accKey] += f[dpsKey] * dt;
        if (f[accKey] >= 1) {
          const d = Math.floor(f[accKey]); f[accKey] -= d;
          damageFoe(f, d, { dot: true, col });
        }
      }
    };
    tickDot('burnT', 'burnDps', 'burnAcc', '#ff7040'); if (f.dead) continue;
    tickDot('bleedT', 'bleedDps', 'bleedAcc', '#ff5260'); if (f.dead) continue;
    tickDot('poisonT', 'poisonDps', 'poisonAcc', '#9eff3b'); if (f.dead) continue;

    f.antiHealT = Math.max(0, f.antiHealT - dt);
    if (f.freezeT > 0) { f.freezeT -= dt; continue; }

    let rate = 1;
    if (f.chillT > 0) { f.chillT -= dt; rate *= (1 - f.chillAmt); }
    if (B.buff.timeWarp > 0) rate *= 0.40;
    if (f.mods.includes('enrage') && f.hp / f.max <= 0.40) rate *= 1.55;

    // Healer modifier
    if (f.mods.includes('heal')) {
      for (const o of liveFoes()) {
        const mult = o.antiHealT > 0 ? (1 - h.s.antiHeal) : 1;
        o.hp = Math.min(o.max, o.hp + o.max * 0.05 * mult * dt);
      }
    }

    // Summoner modifier
    if (f.mods.includes('summon')) {
      f.summonT -= dt * rate;
      if (f.summonT <= 0) {
        f.summonT = 4.6;
        if (liveFoes().length < 4) {
          const sk = f.k === 'shroom' ? 'minislime' : f.k === 'necro' ? 'skel' : 'bat';
          B.foes.push(makeFoeObj(sk, liveFoes().length, liveFoes().length + 1, B.lvl, { hpM: 0.55, dmgM: 0.65 }));
          repositionFoes();
          popNum(...foeCenter(f), 'SUMMON!', MODS.summon.col);
        }
      }
    }

    // Enemy attack timer + telegraph windup
    if (f.wind > 0) {
      f.wind -= dt * rate;
      if (f.wind <= 0) {
        f.wind = 0;
        foeStrike(f);
        f.timer = f.per * rnd(0.85, 1.15);
        if (B.state !== 'fight') return;
      }
    } else {
      f.timer -= dt * rate;
      if (f.timer <= 0) f.wind = f.windMax;
    }
  }

  // Wave Clear Check
  const anyPending = B.foes.some(f => !f.dead || f.reviveT > 0 || f.twinT > 0);
  if (!anyPending && !B.proj.length && B.state === 'fight') {
    B.state = 'clear';
    B.stT = 0.7;
    if (B.wave + 1 < B.st.waves.length) showBanner('WAVE CLEAR', COL.green, 0.65);
  }
}
// ================= W.A.M. 2.0 — Minimalist UI & Battle Renderer =================

let scene = 'title'; // title | select | map | hero | gear | skills | goblets | battle | admin
let gtime = 0;
let pendingSlot = 0;
let delConfirm = -1;
let selCls = 'warrior';
let selItem = null; // { it, eq }
let selGobSlot = 0;
let selNode = 'heavy';
let webCam = { x: 0, y: 0 };
let webDrag = null, webMoved = 0;
let sKeyDown = false, shiftDown = false;
let toast = null;

function showToast(txt, col = COL.gold) { toast = { txt, col, t: 1.6 }; }

function goto(s) {
  scene = s;
  selItem = null;
  delConfirm = -1;
  SFX.click();
  persist();
}

function drawShell(accent = COL.white) {
  rect(0, 0, LW, LH, '#000000');
  frame(0, 0, LW, LH, accent);
  rect(0, 0, 1, 1, '#000'); rect(LW - 1, 0, 1, 1, '#000');
  rect(0, LH - 1, 1, 1, '#000'); rect(LW - 1, LH - 1, 1, 1, '#000');
}

function drawTopBar(title, accent = COL.white) {
  rect(1, 1, LW - 2, 22, '#08080c');
  rect(1, 23, LW - 2, 1, COL.line);
  // Tappable W.A.M. badge (5 taps opens Admin Panel on mobile or desktop!)
  T('W.A.M.', 8, 7, accent);
  hit(2, 2, 48, 20, adminTap);
  if (title) T(title, 58, 7, COL.dim);
  if (save) {
    const C = CLS[save.cls];
    T(C.n + ' Lv' + save.lvl, 250, 7, C.col, 1, 'r');
  }
  btn(256, 4, 48, 16, meta.mute ? 'MUTE' : 'SFX', () => { meta.mute = !meta.mute; persist(); SFX.click(); }, { col: meta.mute ? COL.dim : COL.white });
  btn(308, 4, 46, 16, 'SLOTS', () => { B = null; goto('title'); }, { col: COL.dim });
}

function drawNavBar() {
  rect(1, 326, LW - 2, 33, '#08080c');
  rect(1, 326, LW - 2, 1, COL.line);
  const canSpec = save.lvl >= SPEC_LV && !save.spec;
  const heroBadge = statPointsLeft(save) > 0 || canSpec;
  const forgeBadge = save.smelt >= smeltNeed(save.forgeTier);
  const skBadge = skillPointsLeft(save) > 0;
  const gobBadge = save.gobletsOwned.length > save.gobletsEq.filter(Boolean).length && save.gobletsEq.includes(null);

  const items = [
    ['map',     'Map',     false],
    ['hero',    'Hero',    heroBadge],
    ['gear',    'Gear',    forgeBadge],
    ['skills',  'Skills',  skBadge],
    ['goblets', 'Goblets', gobBadge],
  ];
  const bw = 68, gap = 3, x0 = 4;
  items.forEach(([id, lbl, badge], i) => {
    const x = x0 + i * (bw + gap);
    const active = scene === id;
    btn(x, 330, bw, 24, lbl, () => goto(id), {
      sel: active,
      border: active ? CLS[save.cls].col : COL.dark,
      col: active ? CLS[save.cls].col : COL.white,
      badge: badge ? COL.gold : false,
    });
  });
}

// ================== 1. TITLE & 3 SAVE SLOTS ==================
function drawTitle() {
  drawShell(COL.white);
  // Crisp minimalist W.A.M. title (5-tap admin trigger)
  T('W.A.M.', 180, 18, COL.white, 4, 'c');
  hit(95, 14, 170, 40, adminTap);
  T('MINIMALIST AUTOBATTLER RPG', 180, 58, COL.dim, 1, 'c');
  rect(44, 72, 272, 1, COL.line);

  // 3 Save Slots
  for (let i = 0; i < 3; i++) {
    const s = meta.slots[i];
    const y = 84 + i * 76;
    if (s) {
      const C = CLS[s.cls] || CLS.warrior;
      const clears = Object.keys(s.cleared || {}).length;
      panel(16, y, 328, 68, C.col);
      const bob = RM ? 0 : Math.floor(gtime * 2 + i) % 2;
      drawHero(s.cls, s.spec, s.gear.weapon && s.gear.weapon.arch, 28, y + 14 - bob, 3);
      const specN = s.spec && SPECS[s.spec] ? ' - ' + SPECS[s.spec].n : '';
      T('SLOT ' + (i + 1) + ': ' + C.n + specN, 86, y + 10, C.col);
      T('Lv ' + s.lvl + '   Cleared ' + clears + '/' + STAGES.length, 86, y + 25, COL.white);
      const gobTxt = 'Goblets ' + s.gobletsOwned.length + '/7' + (s.endlessBest ? '   Abyss F' + s.endlessBest : '');
      T(gobTxt, 86, y + 40, COL.dim);

      btn(246, y + 10, 88, 24, 'CONTINUE', () => { selectSlot(i); goto('map'); }, { border: C.col, col: C.col });
      const arm = delConfirm === i;
      btn(246, y + 38, 88, 20, arm ? 'SURE? DEL' : 'DELETE', () => {
        if (!arm) { delConfirm = i; SFX.click(); }
        else { deleteSlot(i); delConfirm = -1; SFX.smelt(); }
      }, { col: arm ? COL.red : COL.dim, border: arm ? COL.red : COL.line });
    } else {
      panel(16, y, 328, 68, COL.line);
      T('SLOT ' + (i + 1) + '  -  EMPTY', 30, y + 26, COL.dark);
      btn(214, y + 18, 118, 30, '+ NEW HERO', () => { pendingSlot = i; selCls = ORDER[i]; goto('select'); }, { border: COL.white });
    }
  }

  T('Tap W.A.M. 5x (or press L) for Dev Panel', 180, 324, COL.dark, 1, 'c');
  btn(140, 336, 80, 18, meta.mute ? 'SOUND: OFF' : 'SOUND: ON', () => { meta.mute = !meta.mute; persist(); SFX.click(); }, { col: COL.dim });
}

// ================== 2. CLASS SELECT ==================
function drawSelect() {
  drawShell(CLS[selCls].col);
  T('CHOOSE YOUR HERO', 180, 14, COL.white, 2, 'c');
  T('SLOT ' + (pendingSlot + 1) + ' - 3 CLASSES, DEEP BUILD WEBS', 180, 36, COL.dim, 1, 'c');

  ORDER.forEach((id, i) => {
    const C = CLS[id];
    const x = 10 + i * 116, y = 54, w = 108, h = 232;
    const sel = selCls === id;
    panel(x, y, w, h, sel ? C.col : COL.line, sel ? '#0e0e14' : '#060608');
    const bob = RM ? 0 : Math.floor(gtime * 2 + i) % 2;
    drawHero(id, null, C.defArch, x + 36, y + 18 - bob, 3);
    T(C.n, x + w / 2, y + 66, C.col, 1, 'c');
    T('HP ' + C.hp + '  DMG ' + C.dmg, x + w / 2, y + 82, COL.white, 1, 'c');
    T('SPD ' + C.aps.toFixed(1) + ' ARM ' + C.arm, x + w / 2, y + 95, COL.dim, 1, 'c');
    rect(x + 8, y + 110, w - 16, 1, COL.line);
    T('WEAPONS:', x + w / 2, y + 116, COL.dim, 1, 'c');
    C.archs.forEach((a, k) => T(ARCHS[a].n, x + w / 2, y + 129 + k * 11, COL.white, 1, 'c'));
    rect(x + 8, y + 165, w - 16, 1, COL.line);
    T('SPECS (Lv5):', x + w / 2, y + 171, COL.dim, 1, 'c');
    C.specs.forEach((sp, k) => T(SPECS[sp].n, x + w / 2, y + 184 + k * 11, SPECS[sp].col, 1, 'c'));
    hit(x, y, w, h, () => {
      if (selCls === id) { startNewSlot(pendingSlot, id); SFX.lvl(); goto('map'); }
      else { selCls = id; SFX.click(); }
    });
  });

  btn(10, 298, 96, 30, 'BACK', () => goto('title'));
  btn(114, 298, 236, 30, 'BEGIN AS ' + CLS[selCls].n.toUpperCase(), () => {
    startNewSlot(pendingSlot, selCls);
    SFX.lvl();
    goto('map');
  }, { border: CLS[selCls].col, col: CLS[selCls].col });
}

// ================== 3. INTERACTIVE PIXEL WORLD MAP ==================
function drawLinePx(x1, y1, x2, y2, col, dotted = false) {
  const dist = Math.max(1, Math.hypot(x2 - x1, y2 - y1));
  const steps = Math.ceil(dist);
  for (let i = 0; i <= steps; i++) {
    if (dotted && (i % 5 >= 2)) continue;
    const t = i / steps;
    rect(Math.round(x1 + (x2 - x1) * t), Math.round(y1 + (y2 - y1) * t), 1, 1, col);
  }
}

function drawMap() {
  const selSt = save.selStage === 'endless' ? null : (STAGE_BY[save.selStage] || STAGES[0]);
  const accent = selSt ? selSt.hue : '#a86cff';
  drawShell(accent);
  drawTopBar('WORLD MAP', accent);

  // Map canvas area (y = 26..242)
  const MY = 26, MH = 212;
  rect(4, MY, LW - 8, MH, '#040406');
  frame(4, MY, LW - 8, MH, COL.line);

  // Subtle Act region labels in background
  T('ACT I', 12, 32, darken(ACTS[0].col, 0.55));
  T('ACT II', 198, 82, darken(ACTS[1].col, 0.55));
  T('ACT III', 12, 224, darken(ACTS[2].col, 0.55));
  T('ACT IV', 306, 224, darken(ACTS[3].col, 0.55));

  // Map coordinates are remapped neatly into y = 44..216
  const mpos = st => [st.x, Math.round(38 + (st.y - 50) * 0.68)];

  // Draw paths between stages
  for (const st of STAGES) {
    const [bx, by] = mpos(st);
    const open = stageOpen(st.id);
    for (const rId of st.req) {
      const p = STAGE_BY[rId];
      if (!p) continue;
      const [ax, ay] = mpos(p);
      const col = open ? (st.secret ? st.hue : darken(st.hue, 0.25)) : '#20202a';
      drawLinePx(ax, ay, bx, by, col, !!st.secret);
    }
  }
  // Path from 4-3 to Endless Abyss
  const endPos = [194, 54];
  const st43 = mpos(STAGE_BY['4-3']);
  drawLinePx(st43[0], st43[1], endPos[0], endPos[1], stageOpen('endless') ? '#a86cff' : '#20202a', true);

  // Draw Stage Nodes
  for (const st of STAGES) {
    const [nx, ny] = mpos(st);
    const open = stageOpen(st.id);
    const cleared = !!save.cleared[st.id];
    const sel = save.selStage === st.id;
    const r = st.boss ? 8 : st.secret ? 7 : 6;
    const col = open ? st.hue : '#282834';

    if (sel) {
      const p = RM ? 0 : Math.floor(gtime * 4) % 2;
      corners(nx - r - 3 - p, ny - r - 3 - p, (r + 3 + p) * 2, (r + 3 + p) * 2, '#ffffff', 3);
    }
    rect(nx - r, ny - r, r * 2, r * 2, cleared ? darken(col, 0.55) : '#08080c');
    frame(nx - r, ny - r, r * 2, r * 2, open ? col : '#262632');
    if (st.secret) {
      T('S', nx, ny - 4, open ? col : '#383846', 1, 'c');
    } else if (st.boss) {
      T('B', nx, ny - 4, open ? col : '#383846', 1, 'c');
    } else if (cleared) {
      rect(nx - 2, ny - 2, 4, 4, col);
    } else if (open) {
      rect(nx - 1, ny - 1, 2, 2, col);
    }
    // tiny label under node
    if (open) T(st.id, nx, ny + r + 2, sel ? COL.white : darken(col, 0.25), 1, 'c');
    if (open) hit(nx - r - 4, ny - r - 4, (r + 4) * 2, (r + 4) * 2, () => { save.selStage = st.id; SFX.click(); });
  }

  // Endless Abyss Portal Node
  {
    const [ex, ey] = endPos;
    const open = stageOpen('endless');
    const sel = save.selStage === 'endless';
    if (sel) corners(ex - 12, ey - 12, 24, 24, '#ffffff', 4);
    rect(ex - 9, ey - 9, 18, 18, open ? '#180c28' : '#08080c');
    frame(ex - 9, ey - 9, 18, 18, open ? '#c078ff' : '#262632');
    T('oo', ex, ey - 4, open ? '#ffffff' : '#30303c', 1, 'c');
    T('ABYSS', ex, ey + 11, open ? '#c078ff' : '#30303c', 1, 'c');
    if (open) hit(ex - 12, ey - 12, 24, 24, () => { save.selStage = 'endless'; SFX.click(); });
  }

  // Selected Stage Preview Card (y = 242..322)
  panel(4, 242, LW - 8, 80, accent);
  if (save.selStage === 'endless') {
    T('ENDLESS ABYSS', 12, 248, '#c078ff');
    T('Best Floor: ' + save.endlessBest, 250, 248, COL.gold, 1, 'r');
    T('Infinite escalating floors. Boss every 5th floor.', 12, 263, COL.white);
    T('Random fair enemy-mod puzzles & Mythic loot!', 12, 276, COL.dim);
    btn(262, 250, 86, 62, 'ENTER', () => startStage('endless', 1), { border: '#c078ff', col: '#c078ff', sc: 1 });
  } else if (selSt) {
    const cleared = !!save.cleared[selSt.id];
    T(selSt.id + '  ' + selSt.n, 12, 248, selSt.hue);
    T('Lv ' + selSt.lvl + ' | ' + selSt.waves.length + 'W' + (selSt.boss ? '+BOSS' : ''), 252, 248, cleared ? COL.green : COL.gold, 1, 'r');
    wrap(selSt.note, 242).slice(0, 2).forEach((l, i) => T(l, 12, 262 + i * 11, COL.white));

    // Show enemy modifier icons present in this stage + Goblet drop!
    const mods = new Set();
    selSt.waves.flat().forEach(e => { if (Array.isArray(e)) e.slice(1).forEach(m => mods.add(m)); });
    let mx = 12;
    if (mods.size) {
      T('Mods:', mx, 292, COL.dim); mx += 34;
      [...mods].slice(0, 6).forEach(mk => {
        const M = MODS[mk];
        if (M) { drawSpr(M.ic, mx, 291, 1, M.col, M.col, '#000'); mx += 12; }
      });
    } else {
      T('Clean waves (no enemy mods)', 12, 292, COL.dim);
    }
    if (selSt.goblet) {
      const G = GOBLETS[selSt.goblet];
      const own = save.gobletsOwned.includes(selSt.goblet);
      T((own ? 'Owned: ' : 'Drops: ') + G.n, 12, 306, own ? COL.dim : G.col);
    } else {
      T(cleared ? 'Stage cleared (replay for XP/loot)' : 'First clear unlocks next path!', 12, 306, COL.dim);
    }

    btn(262, 250, 86, 64, 'FIGHT', () => startStage(selSt.id), { border: selSt.hue, col: selSt.hue });
  }

  drawNavBar();
}

// ================== 4. HERO, STATS & SPECS SCREEN ==================
function drawHeroScreen() {
  const C = CLS[save.cls];
  const refLvl = (STAGE_BY[save.selStage] && STAGE_BY[save.selStage].lvl) || save.lvl;
  const s = calcStats(save, refLvl);
  drawShell(C.col);
  drawTopBar('HERO & STATS', C.col);

  // Left: Hero Sprite & Transparent Stats
  panel(6, 28, 152, 196, C.col);
  const bob = RM ? 0 : Math.floor(gtime * 2) % 2;
  drawHero(save.cls, save.spec, save.gear.weapon && save.gear.weapon.arch, 60, 42 - bob, 3);
  T(s.spec ? s.spec.n : C.n, 82, 86, s.spec ? s.spec.col : C.col, 1, 'c');
  T('Lv ' + save.lvl + ' (' + save.xp + '/' + xpNeed(save.lvl) + ' XP)', 82, 98, COL.dim, 1, 'c');
  bar(16, 110, 132, 3, save.xp / xpNeed(save.lvl), C.col);

  const lines = [
    ['HP',    fmtNum(s.hp), COL.green],
    ['DMG',   fmtNum(s.dmg) + '  (' + s.aps.toFixed(2) + '/s)', COL.red],
    ['DPS',   fmtNum(s.dps), COL.gold],
    ['ARM',   s.arm + ' (' + Math.round(s.dr * 100) + '% DR)', COL.blue],
    ['CRIT',  s.crit + '% (x' + s.critDmg.toFixed(2) + ')', COL.purple],
    ['STEAL', Math.round(s.steal * 100) + '%', COL.cyan],
  ];
  lines.forEach(([k, v, col], i) => {
    T(k, 14, 120 + i * 12, COL.dim);
    T(v, 150, 120 + i * 12, col, 1, 'r');
  });
  T('Wpn: ' + s.arch.n, 14, 192, COL.white);
  wrap(s.arch.desc, 138).slice(0, 2).forEach((l, i) => T(l, 14, 202 + i * 9, COL.dim));

  // Right: Stat Points (Free Respec!)
  const left = statPointsLeft(save);
  panel(164, 28, 190, 196, left > 0 ? COL.gold : COL.line);
  T('STAT POINTS: ' + left, 172, 34, left > 0 ? COL.gold : COL.white);
  btn(296, 32, 52, 15, 'RESET', () => {
    for (const k in save.stats) save.stats[k] = 0;
    SFX.click(); persist();
  }, { dis: statPointsSpent(save) === 0, col: COL.dim });

  STAT_DEFS.forEach((sd, i) => {
    const y = 54 + i * 32;
    const val = save.stats[sd.k];
    T(sd.n, 172, y, sd.col);
    T(sd.desc, 172, y + 11, COL.dim);
    btn(282, y + 2, 18, 18, '-', () => { save.stats[sd.k]--; SFX.click(); persist(); }, { dis: val <= 0 });
    T(String(val), 313, y + 7, COL.white, 1, 'c');
    btn(326, y + 2, 18, 18, '+', () => { save.stats[sd.k]++; SFX.click(); persist(); }, { dis: left <= 0, border: left > 0 ? sd.col : COL.dark, col: sd.col });
  });

  // Bottom: 3 Major Class Specs (Unlock Lv 5, Free Swap!)
  panel(6, 228, 348, 94, save.lvl >= SPEC_LV && !save.spec ? COL.gold : COL.line);
  T('CLASS SPECIALIZATION ' + (save.lvl < SPEC_LV ? '(Unlocks Lv ' + SPEC_LV + ')' : '(Free Swap!)'), 14, 234, save.lvl >= SPEC_LV ? COL.gold : COL.dim);
  C.specs.forEach((spId, i) => {
    const sp = SPECS[spId];
    const x = 12 + i * 114, y = 248, w = 108, h = 68;
    const eq = save.spec === spId;
    const locked = save.lvl < SPEC_LV;
    slotBox(x, y, w, h, eq ? sp.col : locked ? '#1a1a22' : COL.dark, eq ? '#12121a' : '#060608');
    T(sp.n, x + w / 2, y + 5, locked ? COL.dark : sp.col, 1, 'c');
    wrap(sp.passive, w - 8).slice(0, 3).forEach((l, k) => T(l, x + 4, y + 17 + k * 9, locked ? COL.dark : COL.white));
    T(sp.ultName, x + w / 2, y + 55, locked ? COL.dark : sp.col, 1, 'c');
    if (!locked) hit(x, y, w, h, () => { save.spec = spId; SFX.lvl(); persist(); showToast(sp.n + ' active!', sp.col); });
  });

  drawNavBar();
}

// ================== 5. GEAR & HYBRID SMELTER SCREEN ==================
function equipItem(it) {
  const old = save.gear[it.slot];
  save.gear[it.slot] = it;
  save.inv = save.inv.filter(x => x !== it);
  if (old) save.inv.push(old);
  selItem = { it, eq: true };
  SFX.drop();
  persist();
}

function smeltItem(it) {
  if (!it || it.lock) return;
  save.inv = save.inv.filter(x => x !== it);
  const val = RAR[it.rar].smeltVal;
  save.smelt += val;
  save.scrap += val;
  if (selItem && selItem.it === it) selItem = null;
  SFX.smelt();
  persist();
}

function smeltJunk() {
  let n = 0;
  save.inv = save.inv.filter(it => {
    if (it.lock || it.u) return true;
    const eq = save.gear[it.slot];
    if (itemPower(it) <= itemPower(eq)) {
      const val = RAR[it.rar].smeltVal;
      save.smelt += val;
      save.scrap += val;
      n++;
      return false;
    }
    return true;
  });
  selItem = null;
  if (n) { SFX.smelt(); showToast('Smelted ' + n + ' items'); persist(); }
}

function forgeFromSmelter() {
  const need = smeltNeed(save.forgeTier);
  if (save.smelt < need) return;
  if (save.inv.length >= INV_MAX) { showToast('Bag full! Smelt an item first', COL.red); return; }
  save.smelt -= need;
  const minR = clamp(save.forgeTier + 1, 1, 5); // Blue -> Green -> Red -> Ancient -> Mythic
  const it = makeItem(bestStageLvl(), save.cls, { minR, bonus: 0.45 });
  save.forgeTier = (save.forgeTier + 1) % 5;
  save.inv.push(it);
  selItem = { it, eq: false };
  SFX.forge();
  showToast('Forged ' + RAR[it.rar].n + ' ' + it.name + '!', RAR[it.rar].c);
  persist();
}

function drawGearIcon(it, cx, cy) {
  const col = RAR[it.rar].c;
  const spr = it.slot === 'weapon' && it.arch ? 'w_' + it.arch : 'ic_' + it.slot;
  const sc = it.slot === 'weapon' ? 2 : 2;
  const [w, h] = sprSize(spr, sc);
  drawSpr(spr, cx - w / 2, cy - h / 2, sc, col, '#ffffff', '#000');
}

function drawGear() {
  const C = CLS[save.cls];
  drawShell(C.col);
  drawTopBar('GEAR & SMELTER', C.col);

  // Equipped Doll + 6 Slots (Left)
  panel(6, 28, 152, 134, COL.line);
  const previewWpn = selItem && selItem.it.slot === 'weapon' ? selItem.it.arch : (save.gear.weapon && save.gear.weapon.arch);
  const bob = RM ? 0 : Math.floor(gtime * 2) % 2;
  drawHero(save.cls, save.spec, previewWpn, 18, 56 - bob, 3);
  T(C.n, 38, 108, C.col, 1, 'c');
  T('Scrap: ' + save.scrap, 38, 122, COL.gold, 1, 'c');

  SLOTS.forEach((sl, i) => {
    const x = 76 + (i % 2) * 38, y = 34 + Math.floor(i / 2) * 40;
    const it = save.gear[sl];
    const sel = selItem && selItem.it === it && it;
    slotBox(x, y, 34, 34, sel ? '#ffffff' : it ? RAR[it.rar].c : '#22222c');
    if (it) {
      drawGearIcon(it, x + 17, y + 17);
      if (it.lock) rect(x + 2, y + 2, 3, 3, COL.gold);
      if (it.u) rect(x + 29, y + 2, 3, 3, '#ffffff');
      hit(x, y, 34, 34, () => { selItem = { it, eq: true }; SFX.click(); });
    } else {
      T(SLOT_NAME[sl].slice(0, 3), x + 17, y + 13, '#2c2c38', 1, 'c');
    }
  });

  // Item Inspector (Right)
  panel(164, 28, 190, 134, selItem ? RAR[selItem.it.rar].c : COL.line);
  if (selItem) {
    const it = selItem.it;
    const eq = save.gear[it.slot];
    T(it.name, 172, 34, RAR[it.rar].c);
    T(RAR[it.rar].n + ' Lv ' + it.ilvl + (it.u ? ' UNIQUE' : ''), 172, 46, it.u ? COL.gold : COL.dim);
    let y = 58;
    modStrings(it).slice(0, 3).forEach(line => { T(line, 172, y, COL.white); y += 10; });
    if (it.u && it.uDesc) {
      wrap(it.uDesc, 176).slice(0, 2).forEach(l => { T(l, 172, y, COL.gold); y += 10; });
    } else if (it.slot === 'weapon' && it.arch) {
      wrap(ARCHS[it.arch].desc, 176).slice(0, 2).forEach(l => { T(l, 172, y, COL.cyan); y += 10; });
    }

    if (!selItem.eq) {
      const diff = itemPower(it) - itemPower(eq);
      T((diff >= 0 ? '+' : '') + diff + ' power', 172, 126, diff >= 0 ? COL.green : COL.red);
      btn(170, 138, 54, 18, 'EQUIP', () => equipItem(it), { border: COL.green, col: COL.green });
      btn(228, 138, 56, 18, it.lock ? 'UNLOCK' : 'LOCK', () => { it.lock = !it.lock; SFX.click(); persist(); }, { col: COL.gold });
      btn(288, 138, 58, 18, 'SMELT', () => smeltItem(it), { dis: !!it.lock, col: COL.red, border: it.lock ? COL.line : COL.red });
    } else {
      btn(170, 138, 60, 18, it.lock ? 'UNLOCK' : 'LOCK', () => { it.lock = !it.lock; SFX.click(); persist(); }, { col: COL.gold });
      if (it.u) {
        const tgt = bestStageLvl();
        const cost = infuseCost(it);
        const canInf = tgt > it.ilvl && save.scrap >= cost;
        btn(234, 138, 114, 18, tgt > it.ilvl ? 'INFUSE Lv' + tgt + ' (' + cost + ')' : 'MAX LVL', () => {
          save.scrap -= cost;
          infuseItem(it, tgt);
          SFX.forge();
          showToast('Infused ' + it.name + ' to Lv ' + tgt + '!', COL.gold);
          persist();
        }, { dis: !canInf, border: canInf ? COL.gold : COL.line, col: canInf ? COL.gold : COL.dim });
      } else {
        T('EQUIPPED', 240, 143, COL.green);
      }
    }
  } else {
    T('Select any item', 172, 38, COL.dim);
    wrap('Hold S or Shift + click bag items to quick-smelt!\n\nLock a Unique to Infuse it up to your current level with Scrap.', 174).forEach((l, i) => T(l, 172, 56 + i * 11, COL.dark));
  }

  // Bag Grid (24 slots: 2 rows x 12)
  T('BAG ' + save.inv.length + '/' + INV_MAX, 8, 168, COL.white);
  T('Hold S / Shift + click = quick smelt', 352, 168, COL.dim, 1, 'r');
  for (let i = 0; i < INV_MAX; i++) {
    const x = 6 + (i % 12) * 29, y = 180 + Math.floor(i / 12) * 29;
    const it = save.inv[i];
    if (it) {
      const sel = selItem && selItem.it === it;
      slotBox(x, y, 26, 26, sel ? '#ffffff' : RAR[it.rar].c);
      drawGearIcon(it, x + 13, y + 13);
      if (itemPower(it) > itemPower(save.gear[it.slot])) rect(x + 21, y + 2, 3, 3, COL.green);
      if (it.lock) rect(x + 2, y + 2, 3, 3, COL.gold);
      if (it.u) rect(x + 2, y + 21, 3, 3, '#ffffff');
      hit(x, y, 26, 26, () => {
        if (sKeyDown || shiftDown) smeltItem(it);
        else { selItem = { it, eq: false }; SFX.click(); }
      });
    } else {
      slotBox(x, y, 26, 26, '#181820', '#040406');
    }
  }

  // Hybrid Escalating Smelter Panel (y = 244..322)
  const need = smeltNeed(save.forgeTier);
  const nextR = RAR[clamp(save.forgeTier + 1, 1, 5)];
  const ready = save.smelt >= need;
  panel(6, 244, 348, 78, ready ? nextR.c : COL.line);
  T('SMELTER BAR -> ' + nextR.n.toUpperCase() + '+ GEAR', 14, 252, nextR.c);
  T(save.smelt + '/' + need, 238, 252, ready ? COL.gold : COL.white, 1, 'r');
  bar(14, 265, 224, 6, save.smelt / need, nextR.c);
  btn(246, 252, 100, 26, 'FORGE!', forgeFromSmelter, { dis: !ready, border: ready ? nextR.c : COL.line, col: ready ? nextR.c : COL.dark });

  // Auto-Smelt filter & Smelt Junk
  const autoLbl = save.autoSmelt < 0 ? 'AUTO-SMELT: OFF' : 'AUTO-SMELT: <=' + RAR[save.autoSmelt].n.toUpperCase();
  btn(14, 290, 164, 24, autoLbl, () => {
    save.autoSmelt = save.autoSmelt >= 2 ? -1 : save.autoSmelt + 1;
    SFX.click(); persist();
  }, { col: save.autoSmelt >= 0 ? RAR[save.autoSmelt].c : COL.dim, border: save.autoSmelt >= 0 ? RAR[save.autoSmelt].c : COL.dark });

  btn(186, 290, 160, 24, 'SMELT ALL WORSE', smeltJunk, { col: COL.white });

  drawNavBar();
}

// ================== 6. TRADE-OFF SKILL WEB SCREEN ==================
function drawSkills() {
  const C = CLS[save.cls];
  const web = getSkillWeb(save.cls);
  const by = {}; web.forEach(n => by[n.id] = n);
  const pts = skillPointsLeft(save);
  drawShell(C.col);
  drawTopBar('SKILL WEB', C.col);

  const WX = 6, WY = 28, WW = 348, WH = 202;
  rect(WX, WY, WW, WH, '#040406');
  frame(WX, WY, WW, WH, COL.line);

  const toScr = n => [Math.round(WX + WW / 2 + n.x - webCam.x), Math.round(WY + WH / 2 + n.y - webCam.y)];

  ctx.save();
  ctx.beginPath(); ctx.rect(WX + 1, WY + 1, WW - 2, WH - 2); ctx.clip();

  // Subtle dot grid
  for (let y = WY + 10; y < WY + WH; y += 20) for (let x = WX + 10; x < WX + WW; x += 20) rect(x, y, 1, 1, '#14141c');

  // Edges
  for (const n of web) {
    if (!n.req) continue;
    const [bx, by0] = toScr(n);
    const nOwn = n.root || !!save.skills[n.id];
    for (const rId of n.req) {
      const p = by[rId]; if (!p) continue;
      const [ax, ay] = toScr(p);
      const pOwn = p.root || !!save.skills[p.id];
      const col = nOwn && pOwn ? C.col : (pOwn || nOwn) ? '#4c4c5c' : '#1c1c26';
      drawLinePx(ax, ay, bx, by0, col, false);
    }
  }

  // Nodes
  for (const n of web) {
    const [nx, ny] = toScr(n);
    if (nx < WX - 16 || nx > WX + WW + 16 || ny < WY - 16 || ny > WY + WH + 16) continue;
    const own = n.root || !!save.skills[n.id];
    const avail = canTakeNode(save, n);
    const isCls = n.id.startsWith('c_');
    const r = n.root ? 10 : isCls ? 9 : 8;
    const col = own ? (n.root ? COL.white : isCls ? COL.gold : C.col) : avail ? COL.white : '#343442';
    const sel = selNode === n.id;

    if (sel) corners(nx - r - 3, ny - r - 3, (r + 3) * 2, (r + 3) * 2, '#ffffff', 3);
    rect(nx - r, ny - r, r * 2, r * 2, own ? darken(col, 0.65) : '#08080c');
    frame(nx - r, ny - r, r * 2, r * 2, col);
    T(n.root ? 'O' : n.n[0], nx, ny - 4, own ? '#ffffff' : col, 1, 'c');

    hit(Math.max(WX, nx - r - 3), Math.max(WY, ny - r - 3), (r + 3) * 2, (r + 3) * 2, () => {
      selNode = n.id;
      SFX.click();
    }, { webNode: true });
  }
  ctx.restore();

  // Drag region for panning web
  UI.unshift({ x: WX, y: WY, w: WW, h: WH, fn: () => {}, drag: true });

  // Top-left overlay: Skill Points & Reset/Center
  T('SKILL PTS: ' + pts, 14, 34, pts > 0 ? COL.gold : COL.white, 1, 'l', '#000');
  btn(244, 32, 48, 16, 'CENTER', () => { webCam.x = 0; webCam.y = 0; SFX.click(); }, { col: COL.dim });
  btn(296, 32, 52, 16, 'RESET', () => {
    save.skills = {};
    SFX.click(); persist();
    showToast('Skills refunded!');
  }, { dis: skillPointsSpent(save) === 0, col: COL.gold });

  // Selected Node Trade-Off Inspector (y = 234..322)
  const nd = by[selNode] || web[1];
  const own = nd.root || !!save.skills[nd.id];
  const avail = canTakeNode(save, nd);
  const canRef = canRefundNode(save, nd);
  panel(6, 234, 348, 88, own ? C.col : avail ? COL.white : COL.line);
  T(nd.n + (nd.id.startsWith('c_') ? '  [CLASS]' : ''), 14, 241, own ? C.col : COL.white);
  T(own ? 'ACTIVE' : avail ? 'AVAILABLE' : 'LOCKED', 346, 241, own ? COL.green : avail ? COL.gold : COL.dark, 1, 'r');

  T('PRO: ' + nd.up, 14, 256, COL.green);
  T('CON: ' + nd.down, 14, 270, COL.red);

  if (!nd.root) {
    if (!own) {
      btn(246, 290, 100, 24, 'LEARN (1 PT)', () => {
        save.skills[nd.id] = 1;
        SFX.lvl(); persist();
      }, { dis: !avail, border: avail ? COL.gold : COL.line, col: avail ? COL.gold : COL.dark });
    } else {
      btn(246, 290, 100, 24, 'REFUND (FREE)', () => {
        delete save.skills[nd.id];
        SFX.click(); persist();
      }, { dis: !canRef, border: canRef ? COL.white : COL.line, col: canRef ? COL.white : COL.dark });
    }
    T('Drag web to pan. Free respec anytime!', 14, 298, COL.dim);
  } else {
    T('Pick any connected node to shape your build.', 14, 298, COL.dim);
  }

  drawNavBar();
}

// ================== 7. CUSTOMIZABLE 3-GOBLET LOADOUT SCREEN ==================
function drawGoblets() {
  const C = CLS[save.cls];
  drawShell(COL.gold);
  drawTopBar('THREE GOBLETS', COL.gold);

  // Top: 3 Threshold Chalice Slots (75% / 50% / 25%)
  T('ACTIVE CHALICE SLOTS (Trigger once per wave)', 180, 32, COL.white, 1, 'c');
  for (let i = 0; i < 3; i++) {
    const x = 14 + i * 114, y = 46, w = 104, h = 88;
    const gid = save.gobletsEq[i];
    const G = gid && GOBLETS[gid];
    const sel = selGobSlot === i;
    panel(x, y, w, h, sel ? '#ffffff' : G ? G.col : COL.line, sel ? '#12121a' : '#060608');
    T('< ' + Math.round(GOBLET_TH[i] * 100) + '% HP', x + w / 2, y + 6, sel ? COL.gold : COL.dim, 1, 'c');
    drawSpr('goblet', x + w / 2 - 9, y + 22, 2, G ? G.col : '#262632', '#ffffff', '#000');
    T(G ? G.n.replace(' Goblet', '') : 'EMPTY', x + w / 2, y + 52, G ? G.col : COL.dark, 1, 'c');
    if (G) {
      btn(x + 18, y + 66, 68, 16, 'REMOVE', () => { save.gobletsEq[i] = null; SFX.click(); persist(); }, { col: COL.dim });
    } else {
      T(sel ? 'Pick below' : 'Tap slot', x + w / 2, y + 70, COL.dim, 1, 'c');
    }
    hit(x, y, w, 64, () => { selGobSlot = i; SFX.click(); });
  }

  // Bottom: All 7 Goblets (3 Core + 4 Secret)
  T('GOBLET COLLECTION (' + save.gobletsOwned.length + '/7) - Tap to slot in <' + Math.round(GOBLET_TH[selGobSlot] * 100) + '%', 180, 144, COL.dim, 1, 'c');
  GOBLET_ORDER.forEach((gid, idx) => {
    const G = GOBLETS[gid];
    const own = save.gobletsOwned.includes(gid);
    const eqIdx = save.gobletsEq.indexOf(gid);
    const y = 158 + idx * 23;
    slotBox(10, y, 340, 21, eqIdx >= 0 ? G.col : own ? COL.dark : '#181820', eqIdx >= 0 ? '#101018' : '#060608');
    drawSpr('goblet', 16, y + 5, 1, own ? G.col : '#2a2a36', '#ffffff', '#000');
    T(own ? G.n.replace(' Goblet', '') : '??? (' + G.src + ')', 32, y + 6, own ? G.col : COL.dark);
    if (own) {
      T(G.desc, 92, y + 6, COL.white);
      if (eqIdx >= 0) T(Math.round(GOBLET_TH[eqIdx] * 100) + '%', 344, y + 6, G.col, 1, 'r');
      hit(10, y, 340, 21, () => {
        // Remove from old slot if already slotted
        const old = save.gobletsEq.indexOf(gid);
        if (old >= 0) save.gobletsEq[old] = null;
        save.gobletsEq[selGobSlot] = gid;
        SFX.goblet();
        persist();
      });
    } else {
      T('Locked', 344, y + 6, '#30303c', 1, 'r');
    }
  });

  drawNavBar();
}

// ================== 8. BATTLE RENDERER & PAUSE INSPECTOR ==================
function drawBattle() {
  const st = B.st;
  drawShell(st.hue);

  ctx.save();
  if (B.shake > 0 && !RM) {
    ctx.translate(Math.round(rnd(-B.shake, B.shake)), Math.round(rnd(-B.shake, B.shake)));
  }

  // Single-color monochrome pixel stage backdrop!
  drawStageBackdrop(st.motif, st.hue, B.t);

  // Hero
  const h = B.hero;
  const hBob = RM ? 0 : Math.floor(B.t * 3) % 2;
  const hx = Math.round(h.x + h.ox + (h.lunge > 0 ? Math.sin(h.lunge / 0.14 * Math.PI) * 14 : 0) - 18);
  const hy = Math.round(h.y - 36 - hBob - (h.hop > 0 ? Math.sin(h.hop / 0.25 * Math.PI) * 10 : 0));
  rect(hx + 4, h.y, 28, 2, darken(st.hue, 0.55));
  const hFlash = h.hurt > 0 && Math.floor(h.hurt * 30) % 2 ? 'hurt' : '';
  if (B.ult.active || B.buff.invuln > 0) {
    corners(hx - 4, hy - 4, 44, 44, B.buff.invuln > 0 ? COL.cyan : h.s.spec.col, 5);
  }
  drawHero(save.cls, save.spec, save.gear.weapon && save.gear.weapon.arch, hx, hy, 3, hFlash);
  // Hero HP + Shield + Attack Progress bar above head
  bar(hx - 2, hy - 10, 40, 3, h.hp / h.max, COL.green);
  if (h.shield > 0) bar(hx - 2, hy - 14, 40, 2, h.shield / h.max, COL.cyan, '#000');
  const atkPeriod = 1 / Math.max(0.25, h.s.aps);
  bar(hx - 2, hy - 6, 40, 2, 1 - clamp(h.atkT / atkPeriod, 0, 1), CLS[save.cls].col, '#101016');

  // Enemies
  B.foes.forEach((f, i) => {
    if (f.dead) {
      if (f.twinT > 0 || f.reviveT > 0) {
        const [cx, cy] = foeCenter(f);
        T(f.twinT > 0 ? f.twinT.toFixed(1) + 's' : 'RISE', cx, cy - 4, f.twinT > 0 ? MODS.twin.col : COL.dim, 1, 'c');
      }
      return;
    }
    const [w, hh] = sprSize(f.T.spr, f.T.sc);
    const bob = f.T.fly ? Math.round(Math.sin(B.t * 4 + f.seed) * 3) - 8 : (RM ? 0 : Math.floor(B.t * 2 + f.seed) % 2);
    const lx = f.lunge > 0 ? -Math.sin(f.lunge / 0.16 * Math.PI) * 16 : 0;
    const fx = Math.round(f.x + f.ox + f.kx + lx - w / 2);
    const fy = Math.round(f.y - hh + bob - (f.wind > 0 ? 3 : 0));

    rect(fx + 4, f.y, w - 8, 2, darken(st.hue, 0.55));
    const outline = f.freezeT > 0 ? '#78e6ff' : f.wind > 0 && Math.floor(B.t * 16) % 2 ? '#ffffff' : (f.mods.includes('enrage') && f.hp / f.max <= 0.4 ? '#ff3040' : '#000000');
    const flash = f.flash > 0 ? 'white' : '';
    drawSpr(f.T.spr, fx, fy, f.T.sc, f.T.col, f.T.acc || '#ffffff', outline, flash, isLinkedInvuln(f) ? 0.5 : 1);

    // HP, Barrier & Attack Timer bars
    const bw = f.T.boss ? 62 : 34;
    const bx = Math.round(f.x + f.ox - bw / 2);
    const by = fy - 10;
    bar(bx, by, bw, 3, f.hp / f.max, f.T.boss ? st.hue : COL.red);
    if (f.barrier > 0) bar(bx, by - 4, bw, 3, f.barrier / Math.max(1, f.maxBarrier), COL.cyan, '#000');
    bar(bx, by + 4, bw, 1, f.wind > 0 ? 1 : 1 - clamp(f.timer / f.per, 0, 1), f.wind > 0 ? '#ffffff' : '#683838', '#101016');

    // Bold single-color Modifier Icons above HP bar!
    if (f.mods.length) {
      const mx0 = Math.round(f.x + f.ox - (f.mods.length * 10 - 2) / 2);
      f.mods.forEach((mk, mi) => {
        const M = MODS[mk];
        if (M) drawSpr(M.ic, mx0 + mi * 10, by - (f.barrier > 0 ? 14 : 10), 1, M.col, M.col, '#000');
      });
    }
    // Status pips (burn/bleed/chill)
    if (f.burnT > 0) rect(bx + bw + 2, by, 3, 3, '#ff7040');
    if (f.bleedT > 0) rect(bx + bw + 2, by + 4, 3, 3, '#ff5260');
    if (f.chillT > 0) rect(bx + bw + 6, by, 3, 3, '#78e6ff');

    // Target Reticle
    if (i === B.target) {
      corners(fx - 4, fy - 4, w + 8, hh + 8, Math.floor(B.t * 4) % 2 ? COL.white : COL.gold, 5);
    }

    // Click enemy: switch target (or inspect if paused!)
    hit(fx - 8, fy - 18, w + 16, hh + 24, () => {
      if (B.paused) { B.inspectFoe = f; SFX.click(); }
      else { B.target = i; SFX.click(); }
    });
  });

  // Projectiles
  for (const p of B.proj) {
    if (p.kind === 'bolt') { rect(p.x - 6, p.y - 1, 12, 2, p.col); rect(p.x + 2, p.y - 1, 4, 2, '#ffffff'); }
    else if (p.kind === 'arrow') { rect(p.x - 5, p.y, 8, 1, p.col); rect(p.x + 2, p.y - 1, 2, 3, '#ffffff'); }
    else { rect(p.x - 3, p.y - 3, 6, 6, p.col); rect(p.x - 1, p.y - 1, 2, 2, '#ffffff'); }
  }

  // Minimalist VFX
  for (const e of B.fx) {
    const p = e.t / e.dur;
    if (e.type === 'slash') {
      const r = e.big ? 24 : 16;
      for (let k = 0; k <= 16; k++) {
        const q = k / 16; if (q > p * 1.8 || q < p * 1.8 - 0.7) continue;
        const a = -2.2 + q * 2.6;
        rect(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.85, e.big ? 3 : 2, e.big ? 3 : 2, q > p * 1.8 - 0.25 ? '#ffffff' : e.col);
      }
    } else if (e.type === 'ring') {
      const s = Math.round(6 + p * 28);
      ctx.globalAlpha = 1 - p;
      frame(e.x - s, e.y - s, s * 2, s * 2, e.col);
      ctx.globalAlpha = 1;
    } else if (e.type === 'pillar') {
      ctx.globalAlpha = 1 - p;
      rect(e.x - 6, 24, 12, e.y - 24, e.col);
      rect(e.x - 2, 24, 4, e.y - 24, '#ffffff');
      ctx.globalAlpha = 1;
    } else if (e.type === 'beam') {
      ctx.globalAlpha = 1 - p;
      drawLinePx(e.x1, e.y1, e.x2, e.y2, '#ffffff');
      drawLinePx(e.x1, e.y1 - 1, e.x2, e.y2 - 1, e.col);
      drawLinePx(e.x1, e.y1 + 1, e.x2, e.y2 + 1, e.col);
      ctx.globalAlpha = 1;
    } else if (e.type === 'zap') {
      ctx.globalAlpha = 1 - p;
      let px = e.x1, py = e.y1;
      for (let i = 1; i <= 6; i++) {
        const nx = e.x1 + (e.x2 - e.x1) * i / 6 + (i < 6 ? rnd(-6, 6) : 0);
        const ny = e.y1 + (e.y2 - e.y1) * i / 6 + (i < 6 ? rnd(-6, 6) : 0);
        drawLinePx(px, py, nx, ny, i % 2 ? '#ffffff' : e.col);
        px = nx; py = ny;
      }
      ctx.globalAlpha = 1;
    } else if (e.type === 'drop') {
      ctx.globalAlpha = p > 0.7 ? (1 - p) / 0.3 : 1;
      const dy = e.y - Math.round(Math.min(1, p * 2) * 20);
      slotBox(e.x - 10, dy - 10, 20, 20, RAR[e.it.rar].c);
      drawGearIcon(e.it, e.x, dy);
      ctx.globalAlpha = 1;
    }
  }

  // Particles & Floating Numbers
  for (const p of B.parts) {
    ctx.globalAlpha = clamp(1 - p.t / p.life + 0.25, 0, 1);
    rect(p.x, p.y, p.s, p.s, p.col);
  }
  ctx.globalAlpha = 1;
  for (const n of B.nums) {
    const k = n.t / 0.78;
    ctx.globalAlpha = k > 0.65 ? (1 - k) / 0.35 : 1;
    T(n.txt, n.x, n.y - Math.round(Math.sqrt(k) * 18), n.col, n.sc, 'c', '#000');
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // ---- Top Battle Bar ----
  rect(1, 1, LW - 2, 22, '#060608');
  rect(1, 23, LW - 2, 1, st.hue);
  T(st.n, 8, 7, st.hue);
  T('Wave ' + (B.wave + 1) + '/' + st.waves.length, 230, 7, COL.white, 1, 'r');
  btn(238, 4, 34, 16, meta.speed + 'x', () => { meta.speed = meta.speed === 1 ? 2 : 1; persist(); SFX.click(); }, { col: meta.speed === 2 ? COL.gold : COL.white, border: meta.speed === 2 ? COL.gold : COL.dark });
  btn(276, 4, 78, 16, B.paused ? 'RESUME' : 'PAUSE [P]', () => { B.paused = !B.paused; B.inspectFoe = null; SFX.click(); }, { col: B.paused ? COL.gold : COL.white });

  // ---- Bottom Tactical HUD (y = 248..358) ----
  rect(1, 248, LW - 2, 111, '#060608');
  rect(1, 248, LW - 2, 1, COL.line);

  // Hero HP bar & Goblets
  T('HP ' + fmtNum(h.hp) + '/' + fmtNum(h.max) + (h.shield > 0 ? ' (+' + fmtNum(h.shield) + ')' : ''), 10, 255, COL.green);
  bar(10, 267, 176, 7, h.hp / h.max, COL.green);
  if (h.shield > 0) bar(10, 267, 176, 2, h.shield / h.max, COL.cyan, 'rgba(0,0,0,0)');

  // 3 Iconic Pixel Goblet Chalices on HUD
  T('GOBLETS', 10, 282, COL.dim);
  for (let i = 0; i < 3; i++) {
    const gx = 10 + i * 58, gy = 294;
    const gid = save.gobletsEq[i];
    const G = gid && GOBLETS[gid];
    const used = B.gobUsed[i];
    slotBox(gx, gy, 54, 24, G ? (used ? '#22222c' : G.col) : '#16161e');
    drawSpr('goblet', gx + 4, gy + 6, 1, G ? (used ? '#30303c' : G.col) : '#20202a', '#ffffff', '#000');
    const th = Math.round(Math.min(0.95, GOBLET_TH[i] + (h.s.gobEarly || 0)) * 100);
    T(th + '%', gx + 20, gy + 8, G ? (used ? COL.dark : G.col) : '#282834');
  }

  // Active Buffs line
  const buffs = [];
  if (B.buff.dmg > 0) buffs.push(['DMG+', '#5ca8ff']);
  if (B.buff.spd > 0) buffs.push(['SPD+', '#5ee87a']);
  if (B.buff.heal > 0) buffs.push(['HEAL', '#ff5260']);
  if (B.buff.crit100 > 0) buffs.push(['100%CRIT', '#ff9642']);
  if (B.buff.vamp > 0) buffs.push(['VAMP', '#ff3870']);
  if (B.buff.invuln > 0) buffs.push(['AEGIS', '#78f0ff']);
  if (B.buff.shieldDR > 0) buffs.push(['WARD', '#ffd659']);
  if (h.immuneT > 0) buffs.push(['IMMUNE', '#4ce8ff']);
  let bxx = 10;
  buffs.slice(0, 5).forEach(([lbl, c]) => { T(lbl, bxx, 326, c); bxx += textW(lbl) + 8; });
  if (!buffs.length) T('Click foes to switch target. [Space] Pause to inspect mods.', 10, 326, COL.dark);
  T('Lv ' + save.lvl + ' | XP +' + B.xp + ' | Loot ' + B.loot.length, 10, 342, COL.dim);

  // Right Side: Manual Spec ULTIMATE Button!
  const sp = h.s.spec;
  const ux = 196, uy = 256, uw = 156, uh = 62;
  if (sp) {
    const ready = canUlt();
    const act = !!B.ult.active;
    panel(ux, uy, uw, uh, ready || act ? sp.col : COL.line, ready ? '#14141e' : '#08080c');
    const fill = act ? B.ult.t / Math.max(0.1, B.ult.dur) : B.ult.m;
    bar(ux + 6, uy + 46, uw - 12, 8, fill, sp.col, '#14141c');
    T(sp.ultName, ux + uw / 2, uy + 10, ready || act ? sp.col : COL.dim, 1, 'c');
    T(act ? 'ACTIVE ' + B.ult.t.toFixed(1) + 's' : ready ? (TOUCH ? 'TAP TO UNLEASH!' : 'PRESS [K] OR CLICK!') : Math.round(B.ult.m * 100) + '% CHARGED', ux + uw / 2, uy + 26, ready ? COL.white : COL.dim, 1, 'c');
    if (ready) hit(ux, uy, uw, uh, triggerUlt);
  } else {
    panel(ux, uy, uw, uh, '#1c1c24', '#060608');
    T('ULTIMATE LOCKED', ux + uw / 2, uy + 18, COL.dark, 1, 'c');
    T('Pick a Spec at Lv ' + SPEC_LV, ux + uw / 2, uy + 34, COL.dim, 1, 'c');
  }

  // Banner overlay
  if (B.banner && !B.paused) {
    const b = B.banner, k = b.t / b.dur;
    ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
    const bw = textW(b.txt, 1) + 20;
    panel(180 - bw / 2, 34, bw, 20, b.col, '#000');
    T(b.txt, 180, 40, b.col, 1, 'c');
    ctx.globalAlpha = 1;
  }

  // Pause & Enemy Mod Inspector Overlay!
  if (B.paused) drawPauseInspect();
  else if (B.state === 'win' || B.state === 'lose') drawBattleResult();
}

function drawPauseInspect() {
  // Cover full bottom HUD cleanly while keeping enemies clickable above
  panel(4, 248, 352, 108, COL.gold, '#06060a');
  const f = B.inspectFoe || getTarget();
  if (f && !f.dead) {
    T('INSPECT: ' + f.T.n + (f.T.boss ? ' [BOSS]' : ''), 14, 256, f.T.col);
    T('HP ' + fmtNum(f.hp) + '/' + fmtNum(f.max) + ' | DMG ' + fmtNum(f.dmg), 346, 256, COL.white, 1, 'r');
    let y = 270;
    if (f.T.bossDesc) { T(f.T.bossDesc, 14, y, COL.gold); y += 11; }
    if (f.mods.length) {
      f.mods.slice(0, 3).forEach(mk => {
        const M = MODS[mk];
        if (!M) return;
        drawSpr(M.ic, 14, y, 1, M.col, M.col, '#000');
        T(M.n + ': ' + M.desc, 26, y, M.col);
        y += 11;
      });
    } else if (!f.T.bossDesc) {
      T('No special modifiers. Click any enemy above to inspect!', 14, y, COL.dim);
    }
  } else {
    T('PAUSED - Click any enemy above to read its modifiers!', 14, 258, COL.gold);
  }
  btn(14, 326, 102, 22, 'RESUME [P]', () => { B.paused = false; B.inspectFoe = null; SFX.click(); }, { border: COL.green, col: COL.green });
  btn(129, 326, 102, 22, 'RETRY', () => startStage(B.stageId, B.endlessFloor || 1), { col: COL.gold });
  btn(244, 326, 102, 22, 'WORLD MAP', () => { B = null; persist(); goto('map'); }, { col: COL.red });
}

function drawBattleResult() {
  UI = [];
  ctx.globalAlpha = 0.72; rect(0, 0, LW, LH, '#000'); ctx.globalAlpha = 1;
  const win = B.state === 'win';
  panel(34, 62, 292, 224, win ? COL.gold : COL.red, '#08080c');
  T(win ? (B.st.endless ? 'FLOOR ' + B.endlessFloor + ' CLEAR!' : 'STAGE CLEAR!') : 'DEFEATED', 180, 76, win ? COL.gold : COL.red, 2, 'c');

  T('XP +' + fmtNum(B.xp) + (B.lvlUps ? '  (+' + B.lvlUps + ' LVL!)' : ''), 180, 108, COL.white, 1, 'c');
  if (B.smeltGain > 0) T('Auto-Smelted +' + B.smeltGain + ' Smelt / Scrap', 180, 122, COL.dim, 1, 'c');

  if (B.newGoblet) {
    panel(52, 134, 256, 36, B.newGoblet.col, '#0c0c12');
    drawSpr('goblet', 60, 141, 2, B.newGoblet.col, '#ffffff', '#000');
    T('NEW GOBLET: ' + B.newGoblet.n, 86, 140, B.newGoblet.col);
    T(B.newGoblet.desc, 86, 152, COL.white);
  } else if (B.loot.length) {
    T('LOOT DROPPED (' + B.loot.length + ')', 180, 138, COL.dim, 1, 'c');
    const show = B.loot.slice(0, 8), sx = 180 - show.length * 14;
    show.forEach((it, i) => {
      slotBox(sx + i * 28, 152, 24, 24, RAR[it.rar].c);
      drawGearIcon(it, sx + i * 28 + 12, 164);
    });
  } else {
    T('All XP & loot kept - upgrade and push further!', 180, 154, COL.dim, 1, 'c');
  }

  // Quick hints on unspent points
  const tips = [];
  if (statPointsLeft(save) > 0) tips.push(statPointsLeft(save) + ' Stat Pts');
  if (skillPointsLeft(save) > 0) tips.push(skillPointsLeft(save) + ' Skill Pts');
  if (save.smelt >= smeltNeed(save.forgeTier)) tips.push('Forge Ready!');
  if (tips.length) T('Ready: ' + tips.join(' | '), 180, 188, COL.gold, 1, 'c');

  if (B.stT <= 0) {
    if (win && B.st.endless) {
      btn(52, 212, 122, 28, 'NEXT FLOOR', () => startStage('endless', B.endlessFloor + 1), { border: '#c078ff', col: '#c078ff' });
    } else if (win) {
      const next = STAGES.find(s => !s.secret && s.req.includes(B.stageId));
      if (next && stageOpen(next.id)) {
        btn(52, 212, 122, 28, 'NEXT: ' + next.id, () => startStage(next.id), { border: next.hue, col: next.hue });
      } else {
        btn(52, 212, 122, 28, 'REPLAY', () => startStage(B.stageId), { border: COL.gold, col: COL.gold });
      }
    } else {
      btn(52, 212, 122, 28, 'INSTANT RETRY', () => startStage(B.stageId, B.endlessFloor || 1), { border: COL.gold, col: COL.gold });
    }
    btn(186, 212, 122, 28, 'WORLD MAP', () => { B = null; goto('map'); });
    btn(52, 246, 82, 24, 'HERO', () => { B = null; goto('hero'); }, { badge: statPointsLeft(save) > 0 });
    btn(140, 246, 82, 24, 'GEAR', () => { B = null; goto('gear'); }, { badge: save.smelt >= smeltNeed(save.forgeTier) });
    btn(228, 246, 80, 24, 'SKILLS', () => { B = null; goto('skills'); }, { badge: skillPointsLeft(save) > 0 });
  }
}
// ================= W.A.M. 2.0 — Desktop (L) & Mobile (5-Tap W.A.M.) Admin Panel =================

const ADM = {
  god: false, ohk: false, ult: false,
  tab: 'travel', ret: 'map',
  taps: [], slot: 0, rar: 4, uniq: false,
};

function openAdmin() {
  if (scene === 'admin') return closeAdmin();
  ADM.ret = scene;
  if (B && scene === 'battle') B.paused = true;
  scene = 'admin';
  SFX.click();
}
function closeAdmin() {
  scene = ADM.ret || 'title';
  if (scene === 'battle' && !B) scene = 'map';
  if (B && scene === 'battle') B.paused = false;
  SFX.click();
}
function adminTap() {
  const now = gtime;
  ADM.taps = ADM.taps.filter(t => now - t < 2.2).concat(now);
  if (ADM.taps.length >= 5) {
    ADM.taps = [];
    openAdmin();
  } else {
    SFX.click();
  }
}

function drawAdmin() {
  drawShell(COL.red);
  rect(1, 1, LW - 2, 22, '#14080c');
  rect(1, 23, LW - 2, 1, COL.red);
  T('DEV / ADMIN PANEL', 10, 7, COL.red);
  btn(294, 4, 58, 16, 'CLOSE', closeAdmin, { border: COL.white });

  const tabs = [['travel', 'Stages'], ['hero', 'Hero'], ['gear', 'Gear'], ['cheat', 'Cheats']];
  tabs.forEach(([id, n], i) => {
    btn(8 + i * 87, 30, 82, 18, n, () => { ADM.tab = id; SFX.click(); }, { sel: ADM.tab === id, border: ADM.tab === id ? COL.gold : COL.dark, col: ADM.tab === id ? COL.gold : COL.dim });
  });

  if (!save) {
    T('Load or create a save slot first!', 180, 140, COL.gold, 1, 'c');
    return;
  }

  let y = 58;
  if (ADM.tab === 'travel') {
    T('Jump to any stage (auto-unlocks):', 12, y, COL.dim); y += 14;
    STAGES.forEach((st, i) => {
      const x = 10 + (i % 6) * 57, yy = y + Math.floor(i / 6) * 24;
      btn(x, yy, 53, 20, st.id, () => {
        startStage(st.id);
      }, { col: st.hue, border: st.secret ? COL.gold : st.hue });
    });
    y += Math.ceil(STAGES.length / 6) * 24 + 12;
    btn(10, y, 166, 24, 'UNLOCK ALL + GOBLETS', () => {
      STAGES.forEach(s => save.cleared[s.id] = true);
      GOBLET_ORDER.forEach(g => grantGoblet(g));
      persist(); showToast('All stages & 7 Goblets unlocked!');
    }, { border: COL.green, col: COL.green });
    btn(184, y, 166, 24, 'ENTER ENDLESS ABYSS', () => {
      save.cleared['4-3'] = true;
      startStage('endless', 1);
    }, { border: '#c078ff', col: '#c078ff' });
  } else if (ADM.tab === 'hero') {
    T(CLS[save.cls].n + ' Lv ' + save.lvl + ' | Scrap ' + save.scrap + ' | Smelt ' + save.smelt, 12, y, CLS[save.cls].col);
    y += 18;
    [['+1 Lv', 1], ['+5 Lv', 5], ['+10 Lv', 10], ['Lv 1', -999]].forEach(([lbl, d], i) => {
      btn(10 + i * 86, y, 80, 22, lbl, () => {
        save.lvl = d === -999 ? 1 : clamp(save.lvl + d, 1, 99);
        save.xp = 0; persist(); showToast('Level ' + save.lvl);
      });
    });
    y += 30;
    btn(10, y, 108, 22, '+50 SCRAP', () => { save.scrap += 50; persist(); showToast('+50 Scrap'); }, { col: COL.gold });
    btn(126, y, 108, 22, '+20 SMELT', () => { save.smelt += 20; persist(); showToast('+20 Smelt'); }, { col: COL.cyan });
    btn(242, y, 108, 22, 'ALL GOBLETS', () => { GOBLET_ORDER.forEach(g => grantGoblet(g)); persist(); showToast('7/7 Goblets'); }, { col: COL.green });
    y += 32;
    T('Switch Class:', 12, y, COL.dim); y += 14;
    ORDER.forEach((id, i) => {
      btn(10 + i * 116, y, 108, 22, CLS[id].n, () => {
        save.cls = id; save.spec = null; save.skills = {};
        save.gear.weapon = makeStarterWeapon(id);
        persist(); showToast('Switched to ' + CLS[id].n, CLS[id].col);
      }, { sel: save.cls === id, col: CLS[id].col, border: CLS[id].col });
    });
  } else if (ADM.tab === 'gear') {
    T('Spawn Gear for ' + CLS[save.cls].n + ' (Lv ' + save.lvl + '):', 12, y, COL.white); y += 16;
    SLOTS.forEach((sl, i) => {
      btn(10 + (i % 3) * 116, y + Math.floor(i / 3) * 24, 108, 20, SLOT_NAME[sl], () => { ADM.slot = i; SFX.click(); }, { sel: ADM.slot === i });
    });
    y += 56;
    RAR.forEach((r, i) => {
      btn(10 + (i % 3) * 116, y + Math.floor(i / 3) * 24, 108, 20, r.n, () => { ADM.rar = i; ADM.uniq = false; SFX.click(); }, { sel: !ADM.uniq && ADM.rar === i, col: r.c, border: r.c });
    });
    y += 56;
    btn(10, y, 166, 24, 'UNIQUE: ' + (ADM.uniq ? 'ON' : 'OFF'), () => { ADM.uniq = !ADM.uniq; SFX.click(); }, { sel: ADM.uniq, col: COL.gold, border: COL.gold });
    btn(184, y, 166, 24, 'SPAWN ITEM', () => {
      if (save.inv.length >= INV_MAX) { showToast('Bag full!', COL.red); return; }
      const it = makeItem(save.lvl, save.cls, { slot: SLOTS[ADM.slot], forceRar: ADM.uniq ? 5 : ADM.rar, forceUnique: ADM.uniq });
      save.inv.push(it); persist(); showToast('Spawned ' + it.name, RAR[it.rar].c);
    }, { border: COL.green, col: COL.green });
  } else {
    const tog = (lbl, k) => {
      btn(10, y, 220, 24, lbl + ': ' + (ADM[k] ? 'ON' : 'OFF'), () => { ADM[k] = !ADM[k]; SFX.click(); }, { sel: ADM[k], col: ADM[k] ? COL.green : COL.dim, border: ADM[k] ? COL.green : COL.dark });
      y += 30;
    };
    tog('GOD MODE', 'god');
    tog('ONE-HIT KILLS', 'ohk');
    tog('INFINITE ULTIMATE', 'ult');
    T('Mobile tip: tap W.A.M. logo 5x anywhere to open/close!', 10, y + 10, COL.dim);
  }
}
// ================= W.A.M. 2.0 — Main Loop & Input =================

function toLogical(e) {
  const r = cv.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * VW / r.width - OX,
    y: (e.clientY - r.top) * VH / r.height - OY,
  };
}

let dragPend = null;
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  audio();
  mouse = toLogical(e);
  for (let i = UI.length - 1; i >= 0; i--) {
    const b = UI[i];
    if (mouse.x >= b.x && mouse.x < b.x + b.w && mouse.y >= b.y && mouse.y < b.y + b.h) {
      if (scene === 'skills' && (b.drag || b.webNode)) {
        dragPend = { fn: b.fn };
        webDrag = { x: mouse.x, y: mouse.y };
        webMoved = 0;
        return;
      }
      b.fn();
      return;
    }
  }
});

cv.addEventListener('pointermove', e => {
  const m = toLogical(e);
  if (e.pointerType === 'mouse') mouse = m;
  if (scene === 'skills' && webDrag) {
    const dx = m.x - webDrag.x, dy = m.y - webDrag.y;
    webMoved += Math.abs(dx) + Math.abs(dy);
    webCam.x = clamp(webCam.x - dx, -110, 110);
    webCam.y = clamp(webCam.y - dy, -80, 80);
    webDrag = { x: m.x, y: m.y };
  }
});

function endPtr() {
  if (dragPend && webMoved < 6) dragPend.fn();
  dragPend = null;
  webDrag = null;
}
cv.addEventListener('pointerup', endPtr);
cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => {
  if (scene !== 'skills') return;
  e.preventDefault();
  webCam.x = clamp(webCam.x + e.deltaX * 0.4, -110, 110);
  webCam.y = clamp(webCam.y + e.deltaY * 0.4, -80, 80);
}, { passive: false });
cv.addEventListener('contextmenu', e => e.preventDefault());

addEventListener('keydown', e => {
  const k = e.code;
  if (k === 'KeyS') sKeyDown = true;
  if (k === 'ShiftLeft' || k === 'ShiftRight') shiftDown = true;
  if (e.repeat) return;
  audio();

  if (k === 'KeyL') { e.preventDefault(); openAdmin(); return; }
  if (scene === 'admin') { if (k === 'Escape') closeAdmin(); return; }
  if (k === 'KeyM') { meta.mute = !meta.mute; persist(); return; }

  if (scene === 'battle' && B) {
    if (k === 'Space' || k === 'KeyP' || k === 'Escape') {
      if (B.state === 'fight' || B.state === 'intro' || B.state === 'clear') {
        e.preventDefault();
        B.paused = !B.paused;
        B.inspectFoe = null;
        SFX.click();
      }
      return;
    }
    if (k === 'KeyK' || k === 'KeyU') { e.preventDefault(); triggerUlt(); return; }
    if (k === 'KeyF') { meta.speed = meta.speed === 1 ? 2 : 1; persist(); SFX.click(); return; }
    if (k === 'ArrowUp' || k === 'ArrowDown' || k === 'KeyW' || k === 'KeyS') {
      const live = B.foes.map((f, i) => f.dead ? -1 : i).filter(i => i >= 0);
      if (live.length) {
        const p = live.indexOf(B.target);
        const dir = (k === 'ArrowUp' || k === 'KeyW') ? -1 : 1;
        B.target = live[(p + dir + live.length) % live.length];
        SFX.click();
      }
      return;
    }
    if (k === 'Digit1' || k === 'Digit2' || k === 'Digit3' || k === 'Digit4') {
      const idx = +k.slice(5) - 1;
      if (B.foes[idx] && !B.foes[idx].dead) { B.target = idx; SFX.click(); }
    }
  } else if (k === 'Escape') {
    if (scene === 'hero' || scene === 'gear' || scene === 'skills' || scene === 'goblets') goto('map');
    else if (scene === 'select') goto('title');
  }
});

addEventListener('keyup', e => {
  if (e.code === 'KeyS') sKeyDown = false;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') shiftDown = false;
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && B && B.state === 'fight') B.paused = true;
  persist();
});

// Expose clean debug hook
window.WAM = {
  get meta() { return meta; },
  get save() { return save; },
  get B() { return B; },
  get scene() { return scene; },
  startStage,
  goto,
  openAdmin,
};

let lastT = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000);
  lastT = now;
  gtime += dt;

  try {
    if (scene === 'battle' && B) updateBattle(dt);
    UI = [];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, VW, VH);
    ctx.setTransform(1, 0, 0, 1, OX, OY);

    if (scene === 'title') drawTitle();
    else if (scene === 'select') drawSelect();
    else if (scene === 'map') drawMap();
    else if (scene === 'hero') drawHeroScreen();
    else if (scene === 'gear') drawGear();
    else if (scene === 'skills') drawSkills();
    else if (scene === 'goblets') drawGoblets();
    else if (scene === 'battle' && B) drawBattle();
    else if (scene === 'admin') drawAdmin();

    // Floating toast notification
    if (toast) {
      toast.t -= dt;
      if (toast.t <= 0) toast = null;
      else {
        const w = Math.min(LW - 24, textW(toast.txt) + 16);
        panel(180 - w / 2, 26, w, 18, toast.col, '#000');
        T(toast.txt, 180, 31, toast.col, 1, 'c');
      }
    }
  } catch (err) {
    console.error(err);
  }
  requestAnimationFrame(loop);
}

loadMeta();
if (DEBUG) {
  if (!meta.slots[0]) startNewSlot(0, 'warrior');
  else selectSlot(0);
  save.lvl = 10;
  save.scrap = 100;
  STAGES.forEach(s => save.cleared[s.id] = true);
  GOBLET_ORDER.forEach(g => grantGoblet(g));
  scene = 'map';
}
requestAnimationFrame(loop);
