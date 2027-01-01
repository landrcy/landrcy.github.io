import { TrapezeAudio } from './audio.js';
import { TrapezeRenderer } from './renderer.js';
import { TrapezeSim } from './sim.js';

const canvas = document.getElementById('game-canvas');
const actBadge = document.getElementById('act-badge');
const hudScore = document.getElementById('hud-score');
const hudDist = document.getElementById('hud-dist');
const hudMult = document.getElementById('hud-mult');
const liveHint = document.getElementById('live-hint');

const titleOverlay = document.getElementById('title-overlay');
const pauseOverlay = document.getElementById('pause-overlay');
const endOverlay = document.getElementById('end-overlay');
const endBanner = document.getElementById('end-banner');
const endHeading = document.getElementById('end-heading');
const endScore = document.getElementById('end-score');
const endStats = document.getElementById('end-stats');
const recTour = document.getElementById('rec-tour');
const recDaily = document.getElementById('rec-daily');

const btnMute = document.getElementById('btn-mute');
const btnPause = document.getElementById('btn-pause');
const btnRestart = document.getElementById('btn-restart');
const btnPlayTour = document.getElementById('btn-play-tour');
const btnPlayDaily = document.getElementById('btn-play-daily');
const btnResume = document.getElementById('btn-resume');
const btnMenu = document.getElementById('btn-menu');
const btnRetry = document.getElementById('btn-retry');
const btnEndMenu = document.getElementById('btn-end-menu');
const mobSwing = document.getElementById('mob-swing');
const mobFlip = document.getElementById('mob-flip');

const ICON_SOUND_ON =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>';
const ICON_SOUND_OFF =
  '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';

const audio = new TrapezeAudio();
const renderer = new TrapezeRenderer(canvas);
let sim = null;

function syncUI(st) {
  if (!st) return;
  hudScore.textContent = st.score.toLocaleString();
  hudDist.textContent = `${st.distMeters}m`;
  hudMult.textContent = `×${st.mult}`;
  actBadge.textContent = st.mode === 'daily' ? `DAILY · ${st.dailyStr}` : st.actName;
  recTour.textContent = st.records.tourBest.toLocaleString();
  recDaily.textContent = st.records.dailyBest.toLocaleString();

  titleOverlay.classList.toggle('hidden', st.phase !== 'title');
  pauseOverlay.classList.toggle('hidden', st.phase !== 'paused');
  endOverlay.classList.toggle('hidden', st.phase !== 'gameover');
  liveHint.classList.toggle('hidden', st.phase !== 'playing' || st.distMeters > 45);
}

function showGameOver(sum) {
  endBanner.textContent = sum.mode === 'daily' ? `DAILY SHOW · ${sum.dailyStr}` : sum.actName;
  endHeading.textContent = sum.score >= 3000 ? 'STANDING OVATION!' : sum.score >= 1200 ? 'MAGNIFIQUE!' : 'CURTAIN CALL';
  endScore.textContent = sum.score.toLocaleString();

  const rows = [
    ['Distance Flown', `${sum.distMeters} m`],
    ['Paper Hoops Burst', String(sum.hoopsBurst)],
    ['Golden Releases', String(sum.goldenCount)],
    ['Mid-Air Tuck Flips', String(sum.flipsLanded)],
    ['Trampoline Saves', String(sum.trampolineSaves)],
  ];
  endStats.innerHTML = rows.map(([k, v]) => `<div class="end-row"><span>${k}</span><strong>${v}</strong></div>`).join('');
}

sim = new TrapezeSim(audio, {
  onStateChange: (s) => {
    if (!sim) return;
    syncUI(s);
  },
  onGameOver: (sum) => {
    if (!sim) return;
    showGameOver(sum);
  },
});

syncUI(sim.getHUDState());

// Canvas pointer hold-to-swing (window-bound release prevents stuck rope!)
let canvasHeld = false;
canvas.addEventListener('pointerdown', (e) => {
  if (!sim || sim.phase !== 'playing') return;
  if (e.button === 2) {
    sim.setTuck(true);
    return;
  }
  e.preventDefault();
  canvasHeld = true;
  sim.setHold(true);
});

window.addEventListener('pointerup', () => {
  if (!sim) return;
  if (canvasHeld) {
    canvasHeld = false;
    sim.setHold(false);
  }
  sim.setTuck(false);
});

window.addEventListener('pointercancel', () => {
  if (!sim) return;
  canvasHeld = false;
  sim.setHold(false);
  sim.setTuck(false);
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// Mobile touch buttons
mobSwing.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (sim) sim.setHold(true);
});
const endMobSwing = () => {
  if (sim) sim.setHold(false);
};
mobSwing.addEventListener('pointerup', endMobSwing);
mobSwing.addEventListener('pointercancel', endMobSwing);

mobFlip.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  if (sim) sim.setTuck(true);
});
const endMobFlip = () => {
  if (sim) sim.setTuck(false);
};
mobFlip.addEventListener('pointerup', endMobFlip);
mobFlip.addEventListener('pointercancel', endMobFlip);

// Keyboard controls
window.addEventListener('keydown', (e) => {
  if (!sim) return;
  const k = e.key.toLowerCase();

  if (k === 'm') {
    audio.unlock();
    const muted = audio.toggleMute();
    btnMute.innerHTML = muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
    return;
  }
  if (k === 'p' || k === 'escape') {
    sim.togglePause();
    return;
  }
  if (k === 'r' && sim.phase !== 'title') {
    sim.restart();
    return;
  }

  if (e.code === 'Space') {
    e.preventDefault();
    if (sim.phase === 'title') {
      sim.startGame('tour');
    } else if (sim.phase === 'gameover') {
      sim.restart();
    } else if (!e.repeat) {
      sim.setHold(true);
    }
    return;
  }

  if (k === 'w' || e.key === 'ArrowUp') {
    e.preventDefault();
    sim.setTuck(true);
  }
});

window.addEventListener('keyup', (e) => {
  if (!sim) return;
  const k = e.key.toLowerCase();
  if (e.code === 'Space') {
    e.preventDefault();
    sim.setHold(false);
  } else if (k === 'w' || e.key === 'ArrowUp') {
    sim.setTuck(false);
  }
});

// UI Buttons
btnPlayTour.addEventListener('click', () => sim.startGame('tour'));
btnPlayDaily.addEventListener('click', () => sim.startGame('daily'));
btnResume.addEventListener('click', () => sim.togglePause());
btnMenu.addEventListener('click', () => sim.returnToTitle());
btnRetry.addEventListener('click', () => sim.restart());
btnEndMenu.addEventListener('click', () => sim.returnToTitle());
btnPause.addEventListener('click', () => sim.togglePause());
btnRestart.addEventListener('click', () => sim.restart());
btnMute.addEventListener('click', () => {
  audio.unlock();
  const muted = audio.toggleMute();
  btnMute.innerHTML = muted ? ICON_SOUND_OFF : ICON_SOUND_ON;
});

const onResize = () => renderer.resize();
window.addEventListener('resize', onResize);
onResize();

// Debug / QA handle
window.__trapeze = {
  getState: () => sim.getHUDState(),
  sim,
};

let lastTs = performance.now();
function loop(ts) {
  const dt = (ts - lastTs) / 1000;
  lastTs = ts;
  sim.update(dt);
  renderer.render(sim);

  // Keep HUD live during smooth flight
  if (sim.phase === 'playing') {
    hudScore.textContent = sim.score.toLocaleString();
    hudDist.textContent = `${sim.distMeters}m`;
    hudMult.textContent = `×${sim.mult}`;
    if (sim.mode !== 'daily') actBadge.textContent = sim.actInfo.name;
  }

  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
