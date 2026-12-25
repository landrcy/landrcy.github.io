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
