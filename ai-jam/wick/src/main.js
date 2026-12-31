import { WickAudio } from './audio.js';
import { WickGame } from './game.js';
import { BOARD_OX, BOARD_OY, SCREEN_H, SCREEN_W, TILE_SIZE, WickRenderer } from './renderer.js';

const canvas = document.getElementById('game-canvas');
const lcdGrid = document.getElementById('lcd-grid');
const statusLog = document.getElementById('status-log');
const modePill = document.getElementById('mode-pill');

const sideFloor = document.getElementById('side-floor');
const sideHp = document.getElementById('side-hp');
const sideWax = document.getElementById('side-wax');
const sideLit = document.getElementById('side-lit');
const sideTurn = document.getElementById('side-turn');
const sideGold = document.getElementById('side-gold');
const sideRelics = document.getElementById('side-relics');
const sideBest = document.getElementById('side-best');
const sideDeepest = document.getElementById('side-deepest');
const sideDaily = document.getElementById('side-daily');

const btnPalette = document.getElementById('btn-palette');
const btnGrid = document.getElementById('btn-grid');
const btnMute = document.getElementById('btn-mute');
const btnRestart = document.getElementById('btn-restart');

const padUp = document.getElementById('pad-up');
const padDown = document.getElementById('pad-down');
const padLeft = document.getElementById('pad-left');
const padRight = document.getElementById('pad-right');
const padWait = document.getElementById('pad-wait');
const padA = document.getElementById('pad-a');
const padB = document.getElementById('pad-b');

const audio = new WickAudio();
const renderer = new WickRenderer(canvas);
let game = null;
let gridOn = true;

function syncUI(st) {
  if (!st) return;
  statusLog.textContent = st.logMsg;
  sideFloor.textContent = st.floorNum <= 5 ? `B${st.floorNum} / B5` : `B${st.floorNum} (∞)`;
  sideHp.textContent = `${st.hp} / ${st.maxHp}`;
  sideWax.textContent = `${st.wax} / ${st.maxWax}`;
  sideLit.textContent = st.lit ? 'LIT' : 'SNUFFED';
  sideTurn.textContent = String(st.turn);
  sideGold.textContent = `${st.score}P`;

  sideBest.textContent = `${st.records.bestScore}P`;
  sideDeepest.textContent = `B${st.records.deepest}`;
  sideDaily.textContent = `${st.records.dailyBest}P`;

  if (st.relics.length === 0) {
    sideRelics.innerHTML = '<span class="relic-empty">None yet — find Altars on B2 &amp; B4.</span>';
  } else {
    sideRelics.innerHTML = st.relics
      .map((r) => `<div class="relic-badge"><strong>${r.name}</strong> · ${r.short}</div>`)
      .join('');
  }
}

game = new WickGame(audio, {
  onStateChange: (st) => {
    if (!game) return;
    syncUI(st);
  },
});

syncUI(game.getHUDState());
btnGrid.classList.add('active');

function cyclePal() {
  const p = renderer.cyclePalette();
  modePill.textContent = p.name;
}

function toggleGrid() {
  gridOn = !gridOn;
  lcdGrid.classList.toggle('off', !gridOn);
  btnGrid.classList.toggle('active', gridOn);
}

function toggleSound() {
  audio.unlock();
  const muted = audio.toggleMute();
  btnMute.textContent = muted ? 'MUTE' : 'SFX';
  btnMute.classList.toggle('active', !muted);
}

btnMute.classList.add('active');
btnPalette.addEventListener('click', cyclePal);
btnGrid.addEventListener('click', toggleGrid);
btnMute.addEventListener('click', toggleSound);
btnRestart.addEventListener('click', () => {
  if (game) game.startRun(game.mode === 'daily' ? 'daily' : 'standard');
});

// Keyboard Controls
window.addEventListener('keydown', (e) => {
  if (!game) return;
  const k = e.key.toLowerCase();

  if (k === 'c') {
    cyclePal();
    return;
  }
  if (k === 'g') {
    toggleGrid();
    return;
  }
  if (k === 'm') {
    toggleSound();
    return;
  }
  if (k === 'r') {
    game.startRun(game.mode === 'daily' ? 'daily' : 'standard');
    return;
  }

  if (e.key === 'ArrowUp' || k === 'w') {
    e.preventDefault();
    game.step(0, -1);
  } else if (e.key === 'ArrowDown' || k === 's') {
    e.preventDefault();
    game.step(0, 1);
  } else if (e.key === 'ArrowLeft' || k === 'a') {
    e.preventDefault();
    game.step(-1, 0);
  } else if (e.key === 'ArrowRight' || k === 'd') {
    e.preventDefault();
    game.step(1, 0);
  } else if (e.code === 'Space' || k === 'z' || e.key === 'Enter') {
    e.preventDefault();
    if (game.phase === 'playing') game.castFlare();
    else game.confirm();
  } else if (k === 'x' || e.key === 'Shift') {
    e.preventDefault();
    game.toggleSnuff();
  } else if (k === '.' || k === 'e') {
    e.preventDefault();
    game.waitTurn();
  }
});

// Direct canvas click / tap support (works on Title menu, Relic Altar, End overlays, and tap-to-step!)
canvas.addEventListener('pointerdown', (e) => {
  if (!game) return;
  audio.unlock();
  const rect = canvas.getBoundingClientRect();
  const gx = ((e.clientX - rect.left) / rect.width) * SCREEN_W;
  const gy = ((e.clientY - rect.top) / rect.height) * SCREEN_H;

  if (game.phase === 'title') {
    if (gy >= 90 && gy <= 104) {
      game.titleCursor = 1;
      game.confirm();
    } else {
      game.titleCursor = 0;
      game.confirm();
    }
    return;
  }

  if (game.phase === 'altar') {
    game.altarCursor = gy >= 76 ? Math.min(1, game.altarOptions.length - 1) : 0;
    game.confirm();
    return;
  }

  if (game.phase === 'victory' || game.phase === 'gameover') {
    game.confirm();
    return;
  }

  // In-game tap on an adjacent tile steps/bumps in that direction
  const tx = Math.floor((gx - BOARD_OX) / TILE_SIZE);
  const ty = Math.floor((gy - BOARD_OY) / TILE_SIZE);
  const dx = tx - game.player.x;
  const dy = ty - game.player.y;
  if (dx === 0 && dy === 0) {
    game.waitTurn();
  } else if (Math.abs(dx) >= Math.abs(dy)) {
    game.step(Math.sign(dx), 0);
  } else {
    game.step(0, Math.sign(dy));
  }
});

// Handheld Touch D-Pad + A/B Buttons
padUp.addEventListener('click', () => game.step(0, -1));
padDown.addEventListener('click', () => game.step(0, 1));
padLeft.addEventListener('click', () => game.step(-1, 0));
padRight.addEventListener('click', () => game.step(1, 0));
padWait.addEventListener('click', () => {
  if (game.phase === 'playing') game.waitTurn();
  else game.confirm();
});
padA.addEventListener('click', () => {
  if (game.phase === 'playing') game.castFlare();
  else game.confirm();
});
padB.addEventListener('click', () => {
  if (game.phase === 'playing') game.toggleSnuff();
  else game.moveMenu(1);
});

// Clean debug & QA handle
window.__wick = {
  getState: () => game.getHUDState(),
  game,
  renderer,
};

let lastTs = performance.now();
function loop(ts) {
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;
  game.update(dt);
  renderer.render(game);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
