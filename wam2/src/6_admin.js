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
      startStage('endless', save.endlessStart || 1);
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
    btn(10, y, 80, 22, '+50 SCRAP', () => { save.scrap += 50; persist(); showToast('+50 Scrap'); }, { col: COL.gold });
    btn(96, y, 80, 22, '+20 SMELT', () => { save.smelt += 20; persist(); showToast('+20 Smelt'); }, { col: COL.cyan });
    btn(182, y, 82, 22, 'ALL GOBLET', () => { GOBLET_ORDER.forEach(g => grantGoblet(g)); persist(); showToast('7/7 Goblets'); }, { col: COL.green });
    btn(270, y, 80, 22, 'RESET SPEC', () => { save.spec = null; save.spec2 = null; confirmSpec = null; persist(); showToast('Spec unlocked (Admin)'); }, { col: COL.red });
    y += 32;
    T('Switch Class:', 12, y, COL.dim); y += 14;
    ORDER.forEach((id, i) => {
      btn(10 + i * 116, y, 108, 22, CLS[id].n, () => {
        save.cls = id; save.spec = null; save.spec2 = null; confirmSpec = null; save.skills = {};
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
