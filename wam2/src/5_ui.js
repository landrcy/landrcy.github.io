// ================= W.A.M. 2.0 — Minimalist UI & Battle Renderer =================

let scene = 'title'; // title | select | map | hero | gear | skills | goblets | battle | admin
let gtime = 0;
let pendingSlot = 0;
let delConfirm = -1;
let selCls = 'warrior';
let selItem = null; // { it, eq }
let selGobSlot = 0;
let selNode = 'c1';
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

// ================== 6. THREE GOBLETS-STYLE ICON SKILL TREE SCREEN ==================
function drawSkills() {
  const C = CLS[save.cls];
  pruneSkills(save);
  const web = getSkillWeb(save.cls);
  const by = {}; web.forEach(n => by[n.id] = n);
  const pts = skillPointsLeft(save);
  const spent = skillPointsSpent(save);
  drawShell(C.col);
  drawTopBar('SKILL TREE', C.col);

  const WX = 6, WY = 26, WW = 348, WH = 200;
  rect(WX, WY, WW, WH, '#040406');
  frame(WX, WY, WW, WH, COL.line);

  // Subtle pixel grid dots
  for (let y = WY + 14; y < WY + WH; y += 22) {
    for (let x = WX + 14; x < WX + WW; x += 22) rect(x, y, 1, 1, '#12121a');
  }

  // Top header bar inside tree panel
  T('PTS: ' + pts, 12, 31, pts > 0 ? COL.gold : COL.white);
  T('UNLOCKED: ' + spent + '/19', 76, 31, COL.dim);
  btn(278, 29, 72, 15, 'RESPEC ALL', () => {
    save.skills = {};
    SFX.click(); persist();
    showToast('All skills refunded!');
  }, { dis: spent === 0, col: COL.gold });

  // Fixed 5x4 Orthogonal Grid (ALL 20 icons fit crisply on screen with zero panning!)
  const COL_X = [42, 111, 180, 249, 318];
  const ROW_Y = [62, 108, 154, 200];
  const nodePos = n => [COL_X[n.col], ROW_Y[n.row]];

  // Orthogonal pixel circuit rails between prerequisites
  const drawRail = (ax, ay, bx, by0, col, thick) => {
    const t = thick ? 2 : 1;
    const off = thick ? -1 : 0;
    if (ax === bx) {
      rect(ax + off, Math.min(ay, by0), t, Math.abs(by0 - ay) + 1, col);
    } else if (ay === by0) {
      rect(Math.min(ax, bx), ay + off, Math.abs(bx - ax) + 1, t, col);
    } else {
      // Clean 90-degree L-elbow (horizontal first, then vertical)
      rect(Math.min(ax, bx), ay + off, Math.abs(bx - ax) + 1, t, col);
      rect(bx + off, Math.min(ay, by0), t, Math.abs(by0 - ay) + 1, col);
    }
  };

  // Draw inactive rails first, then active glowing rails on top
  for (let pass = 0; pass < 2; pass++) {
    for (const n of web) {
      if (!n.req) continue;
      const [bx, by0] = nodePos(n);
      const nOwn = n.root || !!save.skills[n.id];
      for (const rId of n.req) {
        const p = by[rId]; if (!p) continue;
        const [ax, ay] = nodePos(p);
        const pOwn = p.root || !!save.skills[p.id];
        const active = nOwn && pOwn;
        if ((pass === 0 && active) || (pass === 1 && !active)) continue;
        const col = active ? (n.key ? COL.gold : C.col) : pOwn ? '#545468' : '#1b1b26';
        drawRail(ax, ay, bx, by0, col, active);
      }
    }
  }

  // Category colors for custom pixel icons
  const tagCol = n => n.root ? COL.white
    : n.key ? COL.gold
    : n.tag === 'GOBLET' ? '#5ee87a'
    : n.tag === 'FORGE' ? '#ffa840'
    : n.id.startsWith('c') ? C.col : '#78e6ff';

  // Draw all 20 Three-Goblets-style Square Pixel Icon Tiles!
  for (const n of web) {
    const [nx, ny] = nodePos(n);
    const own = n.root || !!save.skills[n.id];
    const avail = canTakeNode(save, n);
    const sel = selNode === n.id;
    const baseCol = tagCol(n);
    const sz = n.key ? 26 : 24;
    const half = sz >> 1;
    const tx = nx - half, ty = ny - half;

    // Tile background & crisp frame
    const bg = own ? darken(baseCol, 0.72) : avail ? '#0e0e16' : '#050508';
    const bCol = own ? baseCol : avail ? '#b8b8cc' : '#2a2a36';
    rect(tx, ty, sz, sz, bg);
    frame(tx, ty, sz, sz, bCol);
    if (n.key) {
      // Gold Capstone outer corners!
      corners(tx - 2, ty - 2, sz + 4, sz + 4, own ? COL.gold : avail ? '#b89638' : '#3a3220', 4);
    }
    if (sel) {
      corners(tx - 3, ty - 3, sz + 6, sz + 6, '#ffffff', 4);
    }

    // Draw custom 10x10 pixel icon centered at 2x scale (20x20)!
    const icMain = own ? baseCol : avail ? '#d6d6e4' : '#3a3a4a';
    const icAcc = own ? '#ffffff' : avail ? baseCol : '#22222c';
    drawSpr(n.ic, nx - 10, ny - 10, 2, icMain, icAcc, null);

    // Tiny pulsing gold indicator pip on available nodes when player has points!
    if (avail && pts > 0 && !own) {
      rect(tx + sz - 4, ty + 2, 2, 2, COL.gold);
    }

    hit(tx - 3, ty - 3, sz + 6, sz + 6, () => {
      if (selNode === n.id && avail) {
        save.skills[n.id] = 1;
        SFX.lvl(); persist();
      } else {
        selNode = n.id;
        SFX.click();
      }
    });
  }

  // ---- Bottom Ability & Trade-Off Inspector (y = 230..324) ----
  const nd = by[selNode] || by.c1 || web[1];
  const own = nd.root || !!save.skills[nd.id];
  const avail = canTakeNode(save, nd);
  const canRef = canRefundNode(save, nd);
  const tCol = tagCol(nd);
  panel(6, 230, 348, 94, own ? tCol : avail ? COL.white : COL.line);

  // Enlarged framed icon badge on left
  slotBox(12, 238, 30, 30, own ? tCol : avail ? COL.white : COL.dark, own ? darken(tCol, 0.72) : '#08080c');
  drawSpr(nd.ic, 17, 243, 2, own ? tCol : avail ? '#ffffff' : '#4c4c5c', own ? '#ffffff' : tCol, null);

  // Name, Category Tag, & Status
  T(nd.n, 48, 236, own ? tCol : COL.white);
  const tagX = 48 + textW(nd.n) + 6;
  if (tagX < 252) T('[' + nd.tag + ']', tagX, 236, tCol);
  T(own ? 'ACTIVE' : avail ? 'READY' : 'LOCKED', 346, 236, own ? COL.green : avail ? COL.gold : COL.dark, 1, 'r');

  // Effect description (wrapped cleanly up to 2 lines)
  const lines = wrap(nd.up, 294).slice(0, 2);
  lines.forEach((l, i) => T(l, 48, 250 + i * 10, COL.white));

  // Downside trade-off or helpful note
  if (nd.down) {
    T('CON: ' + nd.down, 48, 273, COL.red);
  } else if (!nd.root) {
    T('No downside - triggers automatically in battle!', 48, 273, COL.green);
  }

  // Action button
  if (!nd.root) {
    if (!own) {
      btn(242, 294, 106, 24, 'UNLOCK (1 PT)', () => {
        save.skills[nd.id] = 1;
        SFX.lvl(); persist();
      }, { dis: !avail, border: avail ? COL.gold : COL.line, col: avail ? COL.gold : COL.dark });
    } else {
      btn(242, 294, 106, 24, 'REFUND (FREE)', () => {
        delete save.skills[nd.id];
        SFX.click(); persist();
      }, { dis: !canRef, border: canRef ? COL.white : COL.line, col: canRef ? COL.white : COL.dark });
    }
    T(avail ? 'Tap icon again or UNLOCK!' : own ? 'Free respec anytime.' : 'Unlock a connected node first.', 14, 302, COL.dim);
  } else {
    T('Origin Crest: branch outward to unlock abilities & keystones!', 14, 302, COL.dim);
  }

  drawNavBar();
}

// ================== 7. CUSTOMIZABLE 3-GOBLET LOADOUT SCREEN ==================
function drawGoblets() {
  const C = CLS[save.cls];
  drawShell(COL.gold);
  drawTopBar('THREE GOBLETS', COL.gold);

  // Top: 3 Threshold Chalice Slots (75% / 50% / 25%)
  T('ACTIVE CHALICE SLOTS (Trigger once per stage)', 180, 32, COL.white, 1, 'c');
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
  if (B.endlessFloor > 0) {
    T('CURSE -' + Math.round((1 - B.abyssHealM) * 100) + '% HEAL', 186, 282, '#ff6ea8', 1, 'r');
  }
  for (let i = 0; i < 3; i++) {
    const gx = 10 + i * 58, gy = 294;
    const gid = save.gobletsEq[i];
    const G = gid && GOBLETS[gid];
    const used = B.gobUsed[i];
    slotBox(gx, gy, 54, 24, G ? (used ? '#22222c' : G.col) : '#16161e');
    drawSpr('goblet', gx + 4, gy + 6, 1, G ? (used ? '#30303c' : G.col) : '#20202a', '#ffffff', '#000');
    const th = Math.round(GOBLET_TH[i] * 100);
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
