// SPARKGAP — Radio Resonance, Bellini-Tosi RDF Null Physics & Triangulation Engine

import { CHART_W, CHART_H, STATIONS, getAllWatches } from './cases.js';
import { buildMorseTimeline, sampleMorseTimeline } from './morse.js';

const STORAGE_KEY = 'sparkgap_1912_records_v1';

export function computeTrueBearing(station, target) {
  const rad = Math.atan2(target.x - station.x, -(target.y - station.y));
  return ((rad * 180) / Math.PI + 360) % 360;
}

// Compute geometric intersection of two compass bearing rays from MCE and VCT
export function intersectBearings(stnA, degA, stnB, degB) {
  const radA = (degA * Math.PI) / 180;
  const radB = (degB * Math.PI) / 180;
  const dxA = Math.sin(radA);
  const dyA = -Math.cos(radA);
  const dxB = Math.sin(radB);
  const dyB = -Math.cos(radB);

  const det = dxA * dyB - dyA * dxB;
  if (Math.abs(det) < 0.04) return null; // Nearly parallel lines

  const rx = stnB.x - stnA.x;
  const ry = stnB.y - stnA.y;
  const t = (rx * dyB - ry * dxB) / det;
  const u = (rx * dyA - ry * dxA) / det;

  // Both rays must intersect forward (or reciprocal within chart)
  if (t < 20 || u < 20) return null;
  const x = stnA.x + t * dxA;
  const y = stnA.y + t * dyA;
  if (x < 20 || x > CHART_W - 20 || y < 20 || y > CHART_H - 20) return null;
  return { x, y };
}

export class SparkgapSim {
  constructor(audio, callbacks = {}) {
    this.audio = audio;
    this.cb = callbacks;
    this.watches = getAllWatches();
    this.solvedIds = this._loadSolved();
    this.currentWatchIdx = 0;

    this.freq = 492.0; // 460..560 kHz
    this.activeStation = 'MCE';
    this.rdfDeg = 160;
    this.keyDown = false;
    this.boostTimer = 0; // Brass key QTH? interrogation boosts weak signals for 10s!
    this.sparkFlash = 0;
    this.time = 0;

    this.plotted = { MCE: null, VCT: null }; // { deg, freq }
    this.intersection = null;
    this.pin = null; // { x, y }
    this.dispatched = false;
    this.rescueAnim = null; // { fromX, fromY, toX, toY, prog, success }

    this.loadWatch(0);
  }

  _loadSolved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return new Set(JSON.parse(raw));
    } catch (_) {}
    return new Set();
  }

  _saveSolved() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.solvedIds]));
    } catch (_) {}
  }

  loadWatch(idx) {
    this.currentWatchIdx = Math.max(0, Math.min(this.watches.length - 1, idx));
    const w = this.watches[this.currentWatchIdx];
    this.watch = w;

    this.ships = w.ships.map((s, i) => ({
      ...s,
      timeline: buildMorseTimeline(s.message, 0.082),
      timeOffset: i * 1.9,
      intercepted: false,
      decodeProgress: 0, // 0..1
      revealed: false,
    }));

    this.freq = 492.0;
    this.activeStation = 'MCE';
    this.rdfDeg = 160;
    this.plotted = { MCE: null, VCT: null };
    this.intersection = null;
    this.pin = null;
    this.dispatched = false;
    this.rescueAnim = null;
    this.boostTimer = 0;
    this.activeSignal = null;
    this.signalMeter = 0;
    this.nullFactor = 1;
    this.morseOn = false;

    this.cb.onWatchLoaded && this.cb.onWatchLoaded();
  }

  setFrequency(khz) {
    this.freq = Math.max(460, Math.min(560, Math.round(khz * 2) / 2));
  }

  setStation(stnId) {
    if (stnId !== 'MCE' && stnId !== 'VCT') return;
    this.activeStation = stnId;
    // Convenient default seaward aim if switching first time
    if (stnId === 'MCE' && (this.rdfDeg < 90 || this.rdfDeg > 250)) {
      this.rdfDeg = 165;
    } else if (stnId === 'VCT' && (this.rdfDeg < 40 || this.rdfDeg > 165)) {
      this.rdfDeg = 100;
    }
    this.cb.onHUD && this.cb.onHUD();
  }

  setRdfDeg(deg) {
    this.rdfDeg = ((Math.round(deg) % 360) + 360) % 360;
  }

  setKeyDown(down) {
    const wasDown = this.keyDown;
    this.keyDown = down;
    this.audio.setKeyDown(down);
    if (down && !wasDown) {
      this.sparkFlash = 1.0;
      this.boostTimer = 12.0;
      this.cb.onToast && this.cb.onToast('⚡ QTH? PULSE SENT — DISTANT CARRIERS BOOSTED FOR 12s');
    }
  }

  plotBearing() {
    const stn = this.activeStation;
    this.plotted[stn] = { deg: this.rdfDeg, freq: this.freq };
    this.audio.playInkPlot();

    // Recalculate geometric triangulation intersection if both MCE & VCT are plotted!
    if (this.plotted.MCE && this.plotted.VCT) {
      this.intersection = intersectBearings(
        STATIONS.MCE, this.plotted.MCE.deg,
        STATIONS.VCT, this.plotted.VCT.deg
      );
      if (this.intersection) {
        this.cb.onToast && this.cb.onToast('CROSS-BEARING FIX PLOTTED! CLICK THE INTERSECTION TO PIN RESCUE');
      } else {
        this.cb.onToast && this.cb.onToast(`${stn} BEARING ${this.rdfDeg}° INKED (LINES DO NOT CROSS ON CHART)`);
      }
    } else {
      const other = stn === 'MCE' ? 'VCT' : 'MCE';
      this.cb.onToast && this.cb.onToast(`${stn} BEARING ${this.rdfDeg}° INKED — NOW SWITCH TO ${other} FOR CROSS-FIX`);
    }
    this.cb.onHUD && this.cb.onHUD();
  }

  setPin(x, y) {
    if (this.dispatched) return;
    // Gently snap to intersection if player clicks close to their own plotted cross-fix!
    if (this.intersection && Math.hypot(x - this.intersection.x, y - this.intersection.y) < 28) {
      this.pin = { x: this.intersection.x, y: this.intersection.y };
    } else {
      this.pin = {
        x: Math.max(40, Math.min(CHART_W - 40, x)),
        y: Math.max(40, Math.min(CHART_H - 40, y)),
      };
    }
    this.audio.playInkPlot();
    this.cb.onHUD && this.cb.onHUD();
  }

  // Format chart pixel coordinates as authentic North Atlantic Lat/Lon (Grand Banks)
  formatCoords(pt) {
    if (!pt) return 'NOT SET';
    const lat = 47.6 - (pt.y / CHART_H) * 6.8; // ~47.6°N down to 40.8°N
    const lon = 61.5 - (pt.x / CHART_W) * 14.5; // ~61.5°W across to 47.0°W
    return `${lat.toFixed(2)}°N  ${lon.toFixed(2)}°W`;
  }

  dispatchRescue(selectedCallsign) {
    if (!this.pin || this.dispatched) return;
    const trueShip = this.ships.find((s) => s.role === 'distress');
    const chosenShip = this.ships.find((s) => s.callsign === selectedCallsign);

    const distPx = Math.hypot(this.pin.x - trueShip.x, this.pin.y - trueShip.y);
    const distNm = Math.round(distPx * 0.42); // Nautical miles scale
    const rightShip = chosenShip && chosenShip.callsign === trueShip.callsign;
    const accurateFix = distPx <= 68;
    const success = rightShip && accurateFix;

    this.dispatched = true;
    // Reveal all ships on chart so operator sees exact truth & any hoax exposed!
    for (const s of this.ships) s.revealed = true;

    this.rescueAnim = {
      fromX: STATIONS.MCE.x,
      fromY: STATIONS.MCE.y,
      toX: this.pin.x,
      toY: this.pin.y,
      prog: 0,
      success,
    };

    if (success) {
      this.solvedIds.add(this.watch.id);
      this._saveSolved();
    }

    this.audio.playDispatchResult(success);
    this.cb.onResolve && this.cb.onResolve({
      success,
      rightShip,
      accurateFix,
      distNm,
      trueShip,
      chosenShip,
    });
  }

  step(dt) {
    const cdt = Math.min(0.05, dt);
    this.time += cdt;
    this.boostTimer = Math.max(0, this.boostTimer - cdt);
    this.sparkFlash = Math.max(0, this.sparkFlash - cdt * 3.8);

    if (this.rescueAnim && this.rescueAnim.prog < 1) {
      this.rescueAnim.prog = Math.min(1, this.rescueAnim.prog + cdt * 0.7);
    }

    // Evaluate radio resonance across all active ships in this watch!
    const stn = STATIONS[this.activeStation];
    let bestShip = null;
    let bestResonance = 0;

    for (const ship of this.ships) {
      // Optional battery frequency drift on harder watches
      const liveFreq = ship.freq + Math.sin(this.time * 0.45) * ship.drift;
      const df = Math.abs(this.freq - liveFreq);
      // Sharp Lorentzian receiver selectivity (~1.8 kHz half-width)
      const res = 1 / (1 + (df / 1.85) ** 2);
      const boost = this.boostTimer > 0 ? 1.35 : 1.0;
      const eff = Math.min(1, res * ship.strength * boost);
      if (eff > bestResonance) {
        bestResonance = eff;
        bestShip = ship;
      }
    }

    this.activeSignal = bestResonance > 0.36 ? bestShip : null;
    this.signalMeter = bestResonance;

    if (this.activeSignal) {
      // Bellini-Tosi Loop Null physics: |sin(rdfDeg - trueBearing)|
      const trueDeg = computeTrueBearing(stn, this.activeSignal);
      const diffRad = ((this.rdfDeg - trueDeg) * Math.PI) / 180;
      this.nullFactor = Math.abs(Math.sin(diffRad));

      // Signal audible strength modulated by loop orientation!
      const audibleCarrier = bestResonance * (0.06 + 0.94 * this.nullFactor);
      const sample = sampleMorseTimeline(this.activeSignal.timeline, this.time + this.activeSignal.timeOffset);
      this.morseOn = sample.on;

      // Unlock & progressively decode ship into Intercept Logbook when tuned sharply
      if (bestResonance > 0.62) {
        if (!this.activeSignal.intercepted) {
          this.activeSignal.intercepted = true;
          this.cb.onIntercept && this.cb.onIntercept(this.activeSignal);
        }
        const prevProg = this.activeSignal.decodeProgress;
        this.activeSignal.decodeProgress = Math.min(1, prevProg + cdt * 0.34);
        if (prevProg < 1 && this.activeSignal.decodeProgress >= 1) {
          this.cb.onIntercept && this.cb.onIntercept(this.activeSignal);
        }
      }

      this.audio.updateRadio(this.freq, audibleCarrier, this.activeSignal.pitch, this.morseOn, this.watch.qrn);
    } else {
      this.nullFactor = 1;
      this.morseOn = false;
      this.audio.updateRadio(this.freq, 0, 600, false, this.watch.qrn);
    }
  }
}
