// SPARKGAP — Main Marconi Wireless Cabin Controller, UI Bindings & 60 FPS Loop

import { SparkgapAudio } from './audio.js';
import { SparkgapSim } from './sim.js';
import { SparkgapRenderer } from './renderer.js';
import { CHART_W, CHART_H, STATIONS } from './cases.js';

const chartCanvas = document.getElementById('chart-canvas');
const chartCtx = chartCanvas.getContext('2d');
const scopeCanvas = document.getElementById('scope-canvas');
const scopeCtx = scopeCanvas.getContext('2d');

const watchBadge = document.getElementById('watch-badge');
const hudCaseTitle = document.getElementById('hud-case-title');
const hudStation = document.getElementById('hud-station');
const hudSolved = document.getElementById('hud-solved');
const chartToast = document.getElementById('chart-toast');

const freqReadout = document.getElementById('freq-readout');
const lockMeter = document.getElementById('lock-meter');
const freqSlider = document.getElementById('freq-slider');
const rdfSlider = document.getElementById('rdf-slider');
const rdfDegEl = document.getElementById('rdf-deg');
const nullReadout = document.getElementById('null-readout');
const morseDots = document.getElementById('morse-dots');
const morseText = document.getElementById('morse-text');

const stnMceBtn = document.getElementById('stn-mce');
const stnVctBtn = document.getElementById('stn-vct');
const btnPlot = document.getElementById('btn-plot');
const btnKey = document.getElementById('btn-key');

const interceptList = document.getElementById('intercept-list');
const logCount = document.getElementById('log-count');
const dispatchVessel = document.getElementById('dispatch-vessel');
const pinReadout = document.getElementById('pin-readout');
const btnDispatch = document.getElementById('btn-dispatch');

const btnAudio = document.getElementById('btn-audio');
const btnCases = document.getElementById('btn-cases');
const btnReset = document.getElementById('btn-reset');

const titleOverlay = document.getElementById('title-overlay');
const watchPicker = document.getElementById('watch-picker');
const btnStartWatch = document.getElementById('btn-start-watch');

const resultOverlay = document.getElementById('result-overlay');
const resKicker = document.getElementById('res-kicker');
const resTitle = document.getElementById('res-title');
const resSummary = document.getElementById('res-summary');
const resStats = document.getElementById('res-stats');
const btnNextWatch = document.getElementById('btn-next-watch');
const btnReplayWatch = document.getElementById('btn-replay-watch');

const audio = new SparkgapAudio();
const renderer = new SparkgapRenderer();

let sim = null;
let toastTimer = null;
let selectedWatchIdx = 0;

function showToast(msg) {
  chartToast.textContent = msg;
  chartToast.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => chartToast.classList.add('hidden'), 3200);
}

function renderWatchPicker() {
  if (!sim) return;
  watchPicker.innerHTML = '';
  sim.watches.forEach((w, idx) => {
    const solved = sim.solvedIds.has(w.id);
    const btn = document.createElement('button');
    btn.className = `watch-opt${idx === selectedWatchIdx ? ' selected' : ''}${solved ? ' solved' : ''}`;
    btn.innerHTML = `
      <div class="watch-opt-num">${w.numeral}${solved ? ' · ✓ SAVED' : ''}</div>
      <div class="watch-opt-title">${w.title}</div>
    `;
    btn.addEventListener('click', () => {
      selectedWatchIdx = idx;
      renderWatchPicker();
    });
    watchPicker.appendChild(btn);
  });
}

function renderInterceptLog() {
  if (!sim) return;
  const intercepted = sim.ships.filter((s) => s.intercepted);
  logCount.textContent = `${intercepted.length} / ${sim.ships.length} SIGNALS`;

  if (intercepted.length === 0) {
    interceptList.innerHTML = '<div class="empty-log">Sweep 460–560 kHz to intercept ship spark-gap calls.</div>';
  } else {
    interceptList.innerHTML = '';
    intercepted.forEach((s) => {
      const card = document.createElement('div');
      const isSos = s.message.includes('CQD') || s.message.includes('SOS');
      card.className = `intercept-card${isSos ? ' distress' : ''}`;
      const decodedLen = Math.max(12, Math.floor(s.message.length * s.decodeProgress));
      const shownMsg = s.decodeProgress >= 1 ? s.message : s.message.slice(0, decodedLen) + '…';
      card.innerHTML = `
        <div class="ic-top">
          <span>${s.callsign} · ${s.name}</span>
          <span>${s.freq.toFixed(1)} kHz</span>
        </div>
        <div class="ic-msg">${shownMsg}</div>
      `;
      card.title = 'Click to retune receiver to this vessel';
      card.addEventListener('click', () => {
        audio.ensure();
        sim.setFrequency(s.freq);
        freqSlider.value = String(sim.freq);
        showToast(`RETUNED TO ${s.callsign} (${s.freq.toFixed(1)} kHz)`);
      });
      interceptList.appendChild(card);
    });
  }

  // Update dispatch vessel dropdown preserving selection
  const prevVal = dispatchVessel.value;
  dispatchVessel.innerHTML = '';
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = intercepted.length ? 'Select Distress Ship…' : 'Intercept signal first…';
  dispatchVessel.appendChild(placeholder);

  intercepted.forEach((s) => {
    const opt = document.createElement('option');
    opt.value = s.callsign;
    opt.textContent = `${s.callsign} — ${s.name} (${s.freq.toFixed(1)} kHz)`;
    dispatchVessel.appendChild(opt);
  });

  if (intercepted.some((s) => s.callsign === prevVal)) {
    dispatchVessel.value = prevVal;
  } else if (intercepted.length === 1) {
    dispatchVessel.value = intercepted[0].callsign;
  }
  updateDispatchButton();
}

function updateDispatchButton() {
  if (!sim) return;
  btnDispatch.disabled = !sim.pin || !dispatchVessel.value || sim.dispatched;
}

function updateHUD() {
  if (!sim) return;
  watchBadge.textContent = sim.watch.numeral;
  hudCaseTitle.textContent = sim.watch.title;
  hudStation.textContent = STATIONS[sim.activeStation].name;
  const campaignSolved = sim.watches.slice(0, 5).filter((w) => sim.solvedIds.has(w.id)).length;
  hudSolved.textContent = `${campaignSolved} / 5`;

  stnMceBtn.classList.toggle('active', sim.activeStation === 'MCE');
  stnVctBtn.classList.toggle('active', sim.activeStation === 'VCT');

  freqSlider.value = String(sim.freq);
  rdfSlider.value = String(sim.rdfDeg);
  freqReadout.textContent = `${sim.freq.toFixed(1)} kHz`;
  rdfDegEl.textContent = `${String(sim.rdfDeg).padStart(3, '0')}°`;

  pinReadout.textContent = sim.formatCoords(sim.pin);
  updateDispatchButton();
}

function updateLiveMeters() {
  if (!sim) return;
  freqReadout.textContent = `${sim.freq.toFixed(1)} kHz`;
  rdfDegEl.textContent = `${String(sim.rdfDeg).padStart(3, '0')}°`;

  if (sim.activeSignal) {
    const lockPct = Math.round(sim.signalMeter * 100);
    lockMeter.textContent = `CARRIER ${lockPct}% · ${sim.activeSignal.callsign}`;
    lockMeter.classList.add('locked');

    const nullPct = Math.round(sim.nullFactor * 100);
    const isSharpNull = nullPct <= 12;
    nullReadout.textContent = isSharpNull ? `★ NULL ${nullPct}%` : `SIGNAL ${nullPct}%`;
    nullReadout.classList.toggle('sharp-null', isSharpNull);

    // Scrolling Morse siphon paper tape
    const fullDots = sim.activeSignal.timeline.displayDots;
    const shift = Math.floor(sim.time * 12) % Math.max(1, fullDots.length);
    const wrapped = (fullDots + '   ' + fullDots).slice(shift, shift + 42);
    morseDots.textContent = wrapped;

    const chars = Math.max(10, Math.floor(sim.activeSignal.message.length * sim.activeSignal.decodeProgress));
    morseText.textContent = sim.activeSignal.decodeProgress >= 1
      ? sim.activeSignal.message
      : sim.activeSignal.message.slice(0, chars) + '▌';
  } else {
    lockMeter.textContent = sim.boostTimer > 0 ? 'QTH BOOST · STATIC' : 'QRN STATIC';
    lockMeter.classList.remove('locked');
    nullReadout.textContent = 'SIGNAL: 0%';
    nullReadout.classList.remove('sharp-null');
    morseDots.textContent = '· ·   —   ·     ·   · ·';
    morseText.textContent = 'SWEEP TUNING CAPACITOR (460–560 kHz) TO LOCK A CARRIER...';
  }
}

function showResultModal(res) {
  resultOverlay.classList.remove('hidden');
  resKicker.textContent = res.success
    ? `ADMIRALTY COMMENDATION · ${sim.watch.numeral}`
    : `DISPATCH MISSED · ${sim.watch.numeral}`;
  resTitle.textContent = res.success ? 'SURVIVORS RESCUED' : 'SEARCH CUTTER OFF-TARGET';

  if (res.success) {
    const unit = res.distNm === 1 ? 'nautical mile' : 'nautical miles';
    resSummary.textContent = `Rescue cutter reached ${res.trueShip.name} (${res.trueShip.callsign}) within ${res.distNm} ${unit}! All ships and false beacons are now revealed on the Admiralty chart.`;
  } else if (!res.rightShip) {
    const why = res.chosenShip && res.chosenShip.role === 'hoax'
      ? `${res.chosenShip.name} (${res.chosenShip.callsign}) was a FALSE BEACON whose RDF fix contradicted its claimed waters!`
      : `${res.chosenShip ? res.chosenShip.name : 'That vessel'} was not the ship in distress.`;
    resSummary.textContent = `${why} The genuine distress call came from ${res.trueShip.name} (${res.trueShip.callsign}) on ${res.trueShip.freq.toFixed(1)} kHz.`;
  } else {
    resSummary.textContent = `Right callsign (${res.trueShip.callsign}), but your rescue pin missed by ${res.distNm} nm. Swing the Bellini-Tosi loop until the signal hits a sharp NULL (<12%) on both MCE and VCT before inking each bearing.`;
  }

  resStats.innerHTML = `
    <div class="res-stat"><span>TRUE DISTRESS VESSEL</span><strong>${res.trueShip.callsign} · ${res.trueShip.name}</strong></div>
    <div class="res-stat"><span>PIN ERROR</span><strong>${res.distNm} nm</strong></div>
    <div class="res-stat"><span>TRUE FREQUENCY</span><strong>${res.trueShip.freq.toFixed(1)} kHz</strong></div>
    <div class="res-stat"><span>OUTCOME</span><strong>${res.success ? 'ALL HANDS SAVED' : 'RETRY WATCH'}</strong></div>
  `;

  btnNextWatch.textContent = sim.currentWatchIdx < sim.watches.length - 1 ? 'NEXT NIGHT WATCH' : 'OPEN WATCH LOG';
  updateHUD();
}

sim = new SparkgapSim(audio, {
  onWatchLoaded: () => {
    if (!sim) return;
    renderInterceptLog();
    updateHUD();
    showToast(sim.watch.briefing);
  },
  onIntercept: () => {
    renderInterceptLog();
  },
  onHUD: updateHUD,
  onToast: showToast,
  onResolve: showResultModal,
});

renderWatchPicker();
renderInterceptLog();
updateHUD();
showToast(sim.watch.briefing);
window.__SPARKGAP__ = { sim, audio };

// Responsive HiDPI Canvas Sizing
let chartW = 700, chartH = 460;
let scopeW = 340, scopeH = 76;

function resizeCanvases() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  const cr = chartCanvas.parentElement.getBoundingClientRect();
  chartW = Math.max(280, Math.floor(cr.width));
  chartH = Math.max(220, Math.floor(cr.height));
  chartCanvas.width = Math.floor(chartW * dpr);
  chartCanvas.height = Math.floor(chartH * dpr);
  chartCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const sr = scopeCanvas.getBoundingClientRect();
  scopeW = Math.max(220, Math.floor(sr.width));
  scopeH = Math.max(64, Math.floor(sr.height));
  scopeCanvas.width = Math.floor(scopeW * dpr);
  scopeCanvas.height = Math.floor(scopeH * dpr);
  scopeCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resizeCanvases);
resizeCanvases();

// Chart Click to Place Rescue Pin
chartCanvas.addEventListener('pointerdown', (e) => {
  audio.ensure();
  const rect = chartCanvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * CHART_W;
  const y = ((e.clientY - rect.top) / rect.height) * CHART_H;
  sim.setPin(x, y);
});

// Tuner & RDF Controls
freqSlider.addEventListener('input', () => {
  audio.ensure();
  sim.setFrequency(parseFloat(freqSlider.value));
});

rdfSlider.addEventListener('input', () => {
  audio.ensure();
  sim.setRdfDeg(parseInt(rdfSlider.value, 10));
});

stnMceBtn.addEventListener('click', () => {
  audio.ensure();
  sim.setStation('MCE');
});

stnVctBtn.addEventListener('click', () => {
  audio.ensure();
  sim.setStation('VCT');
});

btnPlot.addEventListener('click', () => {
  audio.ensure();
  sim.plotBearing();
});

// Brass Telegraph Key (Mouse/Touch + Spacebar)
btnKey.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  audio.ensure();
  sim.setKeyDown(true);
  btnKey.classList.add('active');
});
const releaseKey = () => {
  if (!sim.keyDown) return;
  sim.setKeyDown(false);
  btnKey.classList.remove('active');
};
btnKey.addEventListener('pointerup', releaseKey);
btnKey.addEventListener('pointercancel', releaseKey);
btnKey.addEventListener('pointerleave', releaseKey);

dispatchVessel.addEventListener('change', updateDispatchButton);
btnDispatch.addEventListener('click', () => {
  audio.ensure();
  sim.dispatchRescue(dispatchVessel.value);
});

// Header & Modal Buttons
btnStartWatch.addEventListener('click', () => {
  audio.ensure();
  titleOverlay.classList.add('hidden');
  resultOverlay.classList.add('hidden');
  sim.loadWatch(selectedWatchIdx);
  resizeCanvases();
});

btnCases.addEventListener('click', () => {
  selectedWatchIdx = sim.currentWatchIdx;
  renderWatchPicker();
  titleOverlay.classList.remove('hidden');
});

btnReset.addEventListener('click', () => {
  resultOverlay.classList.add('hidden');
  sim.loadWatch(sim.currentWatchIdx);
});

btnAudio.addEventListener('click', () => {
  const next = !audio.enabled;
  audio.setEnabled(next);
  btnAudio.textContent = next ? 'AUDIO ON' : 'AUDIO OFF';
});

btnNextWatch.addEventListener('click', () => {
  resultOverlay.classList.add('hidden');
  if (sim.currentWatchIdx < sim.watches.length - 1) {
    selectedWatchIdx = sim.currentWatchIdx + 1;
    sim.loadWatch(selectedWatchIdx);
  } else {
    renderWatchPicker();
    titleOverlay.classList.remove('hidden');
  }
});

btnReplayWatch.addEventListener('click', () => {
  resultOverlay.classList.add('hidden');
  sim.loadWatch(sim.currentWatchIdx);
});

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (!titleOverlay.classList.contains('hidden')) return;
  if (e.target && (e.target.tagName === 'SELECT' || e.target.tagName === 'INPUT')) return;

  if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
    e.preventDefault();
    audio.ensure();
    sim.setFrequency(sim.freq - 0.5);
    freqSlider.value = String(sim.freq);
  } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
    e.preventDefault();
    audio.ensure();
    sim.setFrequency(sim.freq + 0.5);
    freqSlider.value = String(sim.freq);
  } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    audio.ensure();
    sim.setRdfDeg(sim.rdfDeg + 2);
    rdfSlider.value = String(sim.rdfDeg);
  } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    e.preventDefault();
    audio.ensure();
    sim.setRdfDeg(sim.rdfDeg - 2);
    rdfSlider.value = String(sim.rdfDeg);
  } else if (e.code === 'Tab') {
    e.preventDefault();
    sim.setStation(sim.activeStation === 'MCE' ? 'VCT' : 'MCE');
  } else if (e.code === 'Enter') {
    e.preventDefault();
    audio.ensure();
    sim.plotBearing();
  } else if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) {
      audio.ensure();
      sim.setKeyDown(true);
      btnKey.classList.add('active');
    }
  } else if (e.code === 'KeyM') {
    btnAudio.click();
  } else if (e.code === 'KeyR') {
    btnReset.click();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    releaseKey();
  }
});

// Main 60 FPS Loop
let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  sim.step(dt);
  updateLiveMeters();
  renderer.renderChart(chartCtx, sim, chartW, chartH);
  renderer.renderScope(scopeCtx, sim, scopeW, scopeH);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
