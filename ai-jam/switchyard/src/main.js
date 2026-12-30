// SWITCHYARD — Main Signal Box Controller, Click Hit-Testing, Lever Frame & Loop

import { SwitchyardAudio } from './audio.js';
import { SwitchyardSim } from './sim.js';
import { SwitchyardRenderer } from './renderer.js';
import { LEVELS, PX_W, PX_H } from './levels.js';

const canvas = document.getElementById('rail-canvas');
const ctx = canvas.getContext('2d');

const passTag = document.getElementById('pass-tag');
const hudDone = document.getElementById('hud-done');
const hudScore = document.getElementById('hud-score');
const hudSafety = document.getElementById('hud-safety');
const hudNext = document.getElementById('hud-next');
const railToast = document.getElementById('rail-toast');

const btnSpeed = document.getElementById('btn-speed');
const btnPause = document.getElementById('btn-pause');
const btnSound = document.getElementById('btn-sound');
const btnPasses = document.getElementById('btn-passes');
const btnReset = document.getElementById('btn-reset');

const switchLevers = document.getElementById('switch-levers');
const signalLevers = document.getElementById('signal-levers');

const titleOverlay = document.getElementById('title-overlay');
const passGrid = document.getElementById('pass-grid');
const btnStartPass = document.getElementById('btn-start-pass');

const endOverlay = document.getElementById('end-overlay');
const endKicker = document.getElementById('end-kicker');
const endTitle = document.getElementById('end-title');
const endStars = document.getElementById('end-stars');
const endSummary = document.getElementById('end-summary');
const endStats = document.getElementById('end-stats');
const btnNextPass = document.getElementById('btn-next-pass');
const btnRetryPass = document.getElementById('btn-retry-pass');

const audio = new SwitchyardAudio();
const renderer = new SwitchyardRenderer();

let sim = null;
let selectedPassIdx = 0;
let toastTimer = null;

function showToast(msg, tone = 'info') {
  railToast.textContent = msg;
  railToast.className = `rail-toast${tone === 'danger' ? ' danger' : ''}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => railToast.classList.add('hidden'), 2800);
}

function renderPassGrid() {
  if (!sim) return;
  passGrid.innerHTML = '';
  LEVELS.forEach((lv, idx) => {
    const stars = sim.records.stars[lv.id] || 0;
    const starText = lv.endless
      ? (sim.records.endlessBest > 0 ? `BEST ${sim.records.endlessBest}` : '∞')
      : ('★'.repeat(stars) + '☆'.repeat(3 - stars));
    const card = document.createElement('button');
    card.className = `pass-card${idx === selectedPassIdx ? ' selected' : ''}`;
    card.innerHTML = `
      <div class="pass-card-top"><span>${lv.numeral}</span><span>${starText}</span></div>
      <div class="pass-card-name">${lv.name}</div>
      <div class="pass-card-sub">${lv.subtitle}</div>
    `;
    card.addEventListener('click', () => {
      selectedPassIdx = idx;
      renderPassGrid();
    });
    passGrid.appendChild(card);
  });
}

function buildLeverFrame() {
  if (!sim) return;
  switchLevers.innerHTML = '';
  sim.switches.forEach((sw) => {
    const btn = document.createElement('button');
    btn.className = `lever-btn${sw.state === 1 ? ' sw-b' : ''}${sw.locked ? ' locked' : ''}`;
    btn.dataset.swId = sw.id;
    btn.innerHTML = `<span class="lever-dot"></span><span>${sw.label}:${sw.state === 0 ? 'A' : 'B'}</span><kbd>${sw.key}</kbd>`;
    btn.addEventListener('click', () => {
      audio.ensure();
      sim.toggleSwitch(sw.id);
    });
    switchLevers.appendChild(btn);
  });

  signalLevers.innerHTML = '';
  sim.signals.forEach((sig) => {
    const btn = document.createElement('button');
    btn.className = `lever-btn ${sig.red ? 'sig-red' : 'sig-green'}`;
    btn.dataset.sigId = sig.id;
    btn.innerHTML = `<span class="lever-dot"></span><span>${sig.label}:${sig.red ? 'STOP' : 'CLR'}</span><kbd>${sig.key}</kbd>`;
    btn.addEventListener('click', () => {
      audio.ensure();
      sim.toggleSignal(sig.id);
    });
    signalLevers.appendChild(btn);
  });
}

function syncLeverFrameStates() {
  if (!sim) return;
  sim.switches.forEach((sw) => {
    const btn = switchLevers.querySelector(`[data-sw-id="${sw.id}"]`);
    if (!btn) return;
    btn.className = `lever-btn${sw.state === 1 ? ' sw-b' : ''}${sw.locked ? ' locked' : ''}`;
    btn.querySelector('span:nth-child(2)').textContent = `${sw.label}:${sw.state === 0 ? 'A' : 'B'}`;
  });
  sim.signals.forEach((sig) => {
    const btn = signalLevers.querySelector(`[data-sig-id="${sig.id}"]`);
    if (!btn) return;
    btn.className = `lever-btn ${sig.red ? 'sig-red' : 'sig-green'}`;
    btn.querySelector('span:nth-child(2)').textContent = `${sig.label}:${sig.red ? 'STOP' : 'CLR'}`;
  });
}

function updateHUD() {
  if (!sim) return;
  passTag.textContent = `${sim.level.numeral} · ${sim.level.name}`;
  if (sim.level.endless) {
    hudDone.textContent = `${sim.dispatched} CLEARED`;
  } else {
    hudDone.textContent = `${sim.dispatched} / ${sim.level.schedule.length}`;
  }
  hudScore.textContent = sim.score.toLocaleString();

  hudSafety.innerHTML = '';
  for (let i = 0; i < sim.maxSafety; i++) {
    const lamp = document.createElement('span');
    lamp.className = `lamp${i >= sim.safety ? ' lost' : ''}`;
    hudSafety.appendChild(lamp);
  }

  const next = sim.pendingSchedule.find((s) => !s.spawned);
  if (next) {
    const eta = Math.max(0, Math.ceil(next.time - sim.elapsed));
    hudNext.textContent = `${next.from}→${next.dest} (${eta}s)`;
  } else if (sim.level.endless) {
    const eta = Math.max(0, Math.ceil(sim.nextEndlessTime - sim.elapsed));
    hudNext.textContent = `IN ${eta}s`;
  } else {
    hudNext.textContent = sim.trains.length ? 'FINAL TRAINS' : 'CLEAR';
  }

  btnPause.textContent = sim.paused ? 'RESUME' : 'PAUSE';
  btnPause.classList.toggle('active', sim.paused);
  btnSpeed.textContent = `${sim.speedMul}×`;
  btnSpeed.classList.toggle('active', sim.speedMul > 1);

  syncLeverFrameStates();
}

function showEndModal({ won, stars }) {
  updateHUD();
  endOverlay.classList.remove('hidden');
  endKicker.textContent = `${sim.level.numeral} · ${sim.level.name}`;
  endTitle.textContent = won ? 'SHIFT CLEARED' : 'SAFETY INCIDENT';
  endStars.textContent = sim.level.endless
    ? (sim.score >= sim.records.endlessBest ? '★ NEW RECORD ★' : 'WINTER SHIFT LOGGED')
    : ('★'.repeat(stars) + '☆'.repeat(3 - stars));
  endSummary.textContent = won
    ? `Outstanding interlocking work! Safely dispatched ${sim.dispatched} Alpine trains with ${sim.safety}/${sim.maxSafety} safety lamps intact.`
    : `Operations halted after ${sim.collisions} collisions and ${sim.misrouted} misrouted trains. Hold slower freights at red semaphores (Q/W/E/R) before junctions!`;

  endStats.innerHTML = `
    <div class="end-stat"><span>TRAINS DISPATCHED</span><strong>${sim.dispatched}</strong></div>
    <div class="end-stat"><span>SHIFT SCORE</span><strong>${sim.score.toLocaleString()}</strong></div>
    <div class="end-stat"><span>COLLISIONS</span><strong>${sim.collisions}</strong></div>
    <div class="end-stat"><span>MISROUTED</span><strong>${sim.misrouted}</strong></div>
  `;

  btnNextPass.textContent = sim.levelIdx < LEVELS.length - 1 ? 'NEXT ALPINE PASS' : 'CHOOSE PASS';
}

sim = new SwitchyardSim(audio, {
  onLevelLoaded: () => {
    if (!sim) return;
    buildLeverFrame();
    updateHUD();
  },
  onHUD: updateHUD,
  onToast: showToast,
  onEnd: showEndModal,
});

buildLeverFrame();
renderPassGrid();
updateHUD();
window.__SWITCHYARD__ = { sim, audio };

// Responsive Canvas Sizing preserving crisp pixel rendering
let viewW = 640, viewH = 392;
function resizeCanvas() {
  const rect = canvas.parentElement.getBoundingClientRect();
  viewW = Math.max(320, Math.floor(rect.width));
  viewH = Math.max(196, Math.floor(rect.height));
  canvas.width = viewW;
  canvas.height = viewH;
  ctx.imageSmoothingEnabled = false;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Direct Pixel-Coordinate Hit Testing on Canvas (Switches, Semaphores & Trains!)
canvas.addEventListener('pointerdown', (e) => {
  if (sim.state !== 'playing') return;
  audio.ensure();
  const rect = canvas.getBoundingClientRect();
  const px = ((e.clientX - rect.left) / rect.width) * PX_W;
  const py = ((e.clientY - rect.top) / rect.height) * PX_H;

  // 1. Check Switches (generous 18px touch hit radius!)
  for (const sw of sim.switches) {
    if (Math.hypot(px - sw.x, py - sw.y) <= 19 || Math.hypot(px - sw.x, py - (sw.y + 11)) <= 14) {
      sim.toggleSwitch(sw.id);
      return;
    }
  }

  // 2. Check Semaphores
  for (const sig of sim.signals) {
    if (Math.hypot(px - sig.x, py - (sig.y - 12)) <= 17) {
      sim.toggleSignal(sig.id);
      return;
    }
  }

  // 3. Check Trains (Emergency Hold toggle!)
  for (const tr of sim.trains) {
    if (Math.hypot(px - tr.x, py - tr.y) <= 15) {
      sim.toggleTrainHold(tr.id);
      return;
    }
  }
});

// UI Buttons
btnStartPass.addEventListener('click', () => {
  audio.ensure();
  titleOverlay.classList.add('hidden');
  endOverlay.classList.add('hidden');
  sim.loadLevel(selectedPassIdx, false);
  sim.startPlay();
});

btnPasses.addEventListener('click', () => {
  selectedPassIdx = sim.levelIdx;
  renderPassGrid();
  endOverlay.classList.add('hidden');
  titleOverlay.classList.remove('hidden');
});

btnNextPass.addEventListener('click', () => {
  audio.ensure();
  endOverlay.classList.add('hidden');
  if (sim.levelIdx < LEVELS.length - 1) {
    selectedPassIdx = sim.levelIdx + 1;
    sim.loadLevel(selectedPassIdx, false);
    sim.startPlay();
  } else {
    renderPassGrid();
    titleOverlay.classList.remove('hidden');
  }
});

btnRetryPass.addEventListener('click', () => {
  audio.ensure();
  endOverlay.classList.add('hidden');
  sim.loadLevel(sim.levelIdx, false);
  sim.startPlay();
});

btnReset.addEventListener('click', () => {
  endOverlay.classList.add('hidden');
  titleOverlay.classList.add('hidden');
  sim.loadLevel(sim.levelIdx, false);
  sim.startPlay();
});

btnPause.addEventListener('click', () => {
  if (sim.state !== 'playing') return;
  sim.paused = !sim.paused;
  updateHUD();
});

btnSpeed.addEventListener('click', () => {
  sim.speedMul = sim.speedMul === 1 ? 2 : 1;
  updateHUD();
});

btnSound.addEventListener('click', () => {
  const next = !audio.enabled;
  audio.setEnabled(next);
  btnSound.textContent = next ? 'AUDIO ON' : 'AUDIO OFF';
});

// Keyboard Signal Box Hotkeys
window.addEventListener('keydown', (e) => {
  if (!titleOverlay.classList.contains('hidden')) {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      btnStartPass.click();
    }
    return;
  }

  if (e.code === 'Space') {
    e.preventDefault();
    btnPause.click();
    return;
  }
  if (e.code === 'KeyF') { btnSpeed.click(); return; }
  if (e.code === 'KeyM') { btnSound.click(); return; }
  if (e.code === 'KeyR' && !sim.signals.some((s) => s.key === 'R')) { btnReset.click(); return; }

  // 1-6: Throw Mechanical Switch Points
  if (e.key >= '1' && e.key <= '6') {
    const idx = parseInt(e.key, 10) - 1;
    if (sim.switches[idx]) {
      audio.ensure();
      sim.toggleSwitch(sim.switches[idx].id);
    }
    return;
  }

  // Q/W/E/R: Toggle Semaphores
  const upper = e.key.toUpperCase();
  const sig = sim.signals.find((s) => s.key === upper);
  if (sig) {
    audio.ensure();
    sim.toggleSignal(sig.id);
  }
});

// Main 60 FPS Simulation & Crisp Pixel-Art Render Loop
let lastTime = performance.now();
let hudTick = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  sim.step(dt);

  hudTick += dt;
  if (hudTick > 0.2) {
    hudTick = 0;
    updateHUD();
  }

  renderer.render(ctx, sim, viewW, viewH);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
