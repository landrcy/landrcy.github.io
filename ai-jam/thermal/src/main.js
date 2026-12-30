// THERMAL — Main Flight Controller, Keyboard/Touch Stick, Variometer HUD & Loop

import { ThermalAudio } from './audio.js';
import { ThermalSim } from './sim.js';
import { ThermalRenderer } from './renderer.js';

const canvas = document.getElementById('thermal-canvas');
const ctx = canvas.getContext('2d');

const timeBadge = document.getElementById('time-badge');
const hudDist = document.getElementById('hud-dist');
const hudAlt = document.getElementById('hud-alt');
const hudSpd = document.getElementById('hud-spd');
const hudVario = document.getElementById('hud-vario');
const hudScore = document.getElementById('hud-score');
const varioNeedle = document.getElementById('vario-needle');
const flightToast = document.getElementById('flight-toast');

const btnSound = document.getElementById('btn-sound');
const btnRestart = document.getElementById('btn-restart');
const btnLaunch = document.getElementById('btn-launch');
const btnFlyAgain = document.getElementById('btn-fly-again');
const btnToggleSeed = document.getElementById('btn-toggle-seed');
const modeDaily = document.getElementById('mode-daily');
const modeFree = document.getElementById('mode-free');

const titleOverlay = document.getElementById('title-overlay');
const titleRecords = document.getElementById('title-records');
const endOverlay = document.getElementById('end-overlay');
const endKicker = document.getElementById('end-kicker');
const endTitle = document.getElementById('end-title');
const endCopy = document.getElementById('end-copy');
const endGrid = document.getElementById('end-grid');

const audio = new ThermalAudio();
const renderer = new ThermalRenderer();

let sim = null;
let toastTimer = null;

function showToast(msg, tone = 'lift') {
  flightToast.textContent = msg;
  flightToast.className = `flight-toast ${tone}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => flightToast.classList.add('hidden'), 2400);
}

function updateHUD() {
  if (!sim) return;
  const g = sim.glider;
  const km = sim.getDistanceKm();
  const tod = sim.getTimeOfDayInfo();

  timeBadge.textContent = `${tod.label} · ${sim.seedLabel}`;
  hudDist.textContent = `${km.toFixed(1)} km`;
  hudAlt.textContent = `${Math.max(0, Math.round(g.alt))} m`;
  hudSpd.textContent = `${Math.round(g.speed * 3.6)} km/h`;

  const sign = g.climbMs >= 0 ? '+' : '';
  hudVario.textContent = `${sign}${g.climbMs.toFixed(1)} m/s`;
  hudVario.className = `dial-val vario${g.climbMs > 0.4 ? ' lift' : g.climbMs < -1.8 ? ' sink' : ''}`;
  hudScore.textContent = sim.score.toLocaleString();

  // Horizontal variometer ribbon needle (-5..+5 m/s -> 4%..96%)
  const pct = 50 + Math.max(-46, Math.min(46, (g.climbMs / 5) * 46));
  varioNeedle.style.left = `${pct}%`;

  titleRecords.innerHTML =
    `Best Distance: <strong>${sim.records.bestKm.toFixed(1)} km</strong> · ` +
    `Best Score: <strong>${sim.records.bestScore.toLocaleString()}</strong> · ` +
    `Peak Alt: <strong>${sim.records.maxAlt} m</strong>`;
}

function showEndModal() {
  updateHUD();
  endOverlay.classList.remove('hidden');
  const km = sim.getDistanceKm();
  endKicker.textContent = `${sim.seedLabel} · ${sim.flightTime.toFixed(1)}s ALOFT`;
  endTitle.textContent = sim.softLanding ? 'MEADOW TOUCHDOWN' : 'ALPINE RIDGE LANDING';
  endCopy.textContent = sim.softLanding
    ? `Graceful wooden-skid touchdown after ${km.toFixed(2)} km of zero-engine soaring (+300 soft-landing bonus).`
    : `Touched down steep on the ridge after ${km.toFixed(2)} km. Pull nose level before landing and hold SPACE inside cumulus thermals for extra climb!`;

  endGrid.innerHTML = `
    <div class="log-cell"><span>DISTANCE SOARED</span><strong>${km.toFixed(2)} km</strong></div>
    <div class="log-cell"><span>FLIGHT SCORE</span><strong>${sim.score.toLocaleString()}</strong></div>
    <div class="log-cell"><span>PEAK ALTITUDE</span><strong>${Math.round(sim.maxAltReached)} m</strong></div>
    <div class="log-cell"><span>CLOUD GATES</span><strong>${sim.ringsCollected} (BEST ${sim.bestChainThisFlight}×)</strong></div>
  `;
}

sim = new ThermalSim(audio, {
  onHUD: updateHUD,
  onToast: showToast,
  onEnd: showEndModal,
});
updateHUD();
window.__THERMAL__ = { sim, audio };

// Responsive HiDPI Canvas
let viewW = 900, viewH = 540;
function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = Math.max(300, Math.floor(rect.width));
  viewH = Math.max(220, Math.floor(rect.height));
  canvas.width = Math.floor(viewW * dpr);
  canvas.height = Math.floor(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Seed Mode Switcher
function setMode(mode) {
  modeDaily.classList.toggle('active', mode === 'daily');
  modeFree.classList.toggle('active', mode === 'free');
  sim.reset(mode, true);
  updateHUD();
}
modeDaily.addEventListener('click', () => setMode('daily'));
modeFree.addEventListener('click', () => setMode('free'));

btnLaunch.addEventListener('click', () => {
  titleOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');
  sim.launch();
});

btnFlyAgain.addEventListener('click', () => {
  endOverlay.classList.add('hidden');
  sim.reset(sim.mode, false);
  sim.launch();
});

btnToggleSeed.addEventListener('click', () => {
  const next = sim.mode === 'daily' ? 'free' : 'daily';
  endOverlay.classList.add('hidden');
  titleOverlay.classList.remove('hidden');
  setMode(next);
});

btnRestart.addEventListener('click', () => {
  endOverlay.classList.add('hidden');
  if (sim.state === 'title') {
    sim.reset(sim.mode, true);
  } else {
    titleOverlay.classList.add('hidden');
    sim.reset(sim.mode, false);
    sim.launch();
  }
});

btnSound.addEventListener('click', () => {
  const next = !audio.enabled;
  audio.setEnabled(next);
  btnSound.textContent = next ? 'AUDIO ON' : 'AUDIO OFF';
});

// Keyboard Controls
const keyToAct = {
  KeyW: 'up',
  ArrowUp: 'up',
  KeyS: 'down',
  ArrowDown: 'down',
  Space: 'flaps',
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space' && sim.state === 'title') {
    e.preventDefault();
    btnLaunch.click();
    return;
  }
  if (e.code === 'KeyR' && sim.state !== 'title') {
    e.preventDefault();
    btnRestart.click();
    return;
  }
  if (e.code === 'KeyM') {
    btnSound.click();
    return;
  }
  const act = keyToAct[e.code];
  if (act) {
    e.preventDefault();
    sim.input[act] = true;
    const btn = document.querySelector(`[data-act="${act}"]`);
    if (btn) btn.classList.add('pressed');
  }
});

window.addEventListener('keyup', (e) => {
  const act = keyToAct[e.code];
  if (act) {
    sim.input[act] = false;
    const btn = document.querySelector(`[data-act="${act}"]`);
    if (btn) btn.classList.remove('pressed');
  }
});

// Touch / Pointer Hold Controls
document.querySelectorAll('.stick-btn').forEach((btn) => {
  const act = btn.dataset.act;
  const press = (e) => {
    e.preventDefault();
    audio.ensure();
    sim.input[act] = true;
    btn.classList.add('pressed');
  };
  const release = () => {
    sim.input[act] = false;
    btn.classList.remove('pressed');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerleave', release);
});

// 60 FPS Flight Loop
let lastTime = performance.now();
let hudAcc = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  sim.step(dt);
  hudAcc += dt;
  if (hudAcc > 0.08) {
    hudAcc = 0;
    updateHUD();
  }
  renderer.render(ctx, sim, viewW, viewH);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
