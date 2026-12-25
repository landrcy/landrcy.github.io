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
