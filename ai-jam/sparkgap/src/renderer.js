// SPARKGAP — Admiralty North Atlantic Chart & Brass Filament Galvanometer Renderers

import { CHART_W, CHART_H, STATIONS } from './cases.js';

export class SparkgapRenderer {
  constructor() {
    this.time = 0;
  }

  // 1. Ivory & Prussian-Blue 1912 Admiralty Hydrographic Plotting Chart
  renderChart(ctx, sim, width, height) {
    this.time += 0.016;
    const sx = width / CHART_W;
    const sy = height / CHART_H;

    ctx.save();

    // Warm ivory linen chart base
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#f4ecdb');
    grad.addColorStop(1, '#e7dcc4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.scale(sx, sy);

    // Subtle Grand Banks bathymetry shelf shading (Prussian blue washes)
    ctx.fillStyle = 'rgba(29, 60, 94, 0.07)';
    ctx.beginPath();
    ctx.ellipse(615, 360, 260, 175, -0.18, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(29, 60, 94, 0.2)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(615, 360, 260, 175, -0.18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Latitude & Longitude Graticule
    ctx.strokeStyle = 'rgba(29, 60, 94, 0.14)';
    ctx.lineWidth = 1;
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = 'rgba(29, 60, 94, 0.55)';
    for (let x = 120; x < CHART_W; x += 140) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CHART_H);
      ctx.stroke();
      const lon = (61.5 - (x / CHART_W) * 14.5).toFixed(0);
      ctx.fillText(`${lon}°W`, x + 4, 16);
    }
    for (let y = 100; y < CHART_H; y += 110) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CHART_W, y);
      ctx.stroke();
      const lat = (47.6 - (y / CHART_H) * 6.8).toFixed(0);
      ctx.fillText(`${lat}°N`, 8, y - 4);
    }

    // Subtle Watermark Geographic Sector Labels (key for hoax deduction!)
    ctx.save();
    ctx.font = 'italic 15px Georgia, serif';
    ctx.fillStyle = 'rgba(29, 60, 94, 0.34)';
    ctx.textAlign = 'center';
    ctx.fillText('NORTHERN SHOALS', 535, 225);
    ctx.fillText('GRAND BANKS OF NEWFOUNDLAND', 610, 365);
    ctx.fillText('EASTERN SHELF', 835, 365);
    ctx.fillText('SOUTHERN ICE LANE', 640, 560);
    ctx.fillText('SABLE SHOALS (WEST)', 260, 445);
    ctx.restore();

    // Landmasses: Avalon Peninsula (Newfoundland) & Nova Scotia / Sable Island
    this._drawLandmass(ctx, [
      [440, 0], [740, 0], [715, 76], [648, 130], [590, 124], [542, 88], [462, 74], [430, 35],
    ], 'NEWFOUNDLAND');

    this._drawLandmass(ctx, [
      [0, 115], [140, 148], [182, 205], [125, 275], [52, 315], [0, 330],
    ], 'NOVA SCOTIA');

    // Sable Island crescent sandbar
    ctx.fillStyle = '#d8c59e';
    ctx.strokeStyle = '#4e3f2a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(STATIONS.VCT.x, STATIONS.VCT.y, 26, 8, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ornamental Nautical Compass Rose (bottom-left)
    this._drawCompassRose(ctx, 105, 555, 48);

    // Drifting Pack Icebergs
    for (const berg of sim.watch.icebergs) {
      this._drawIceberg(ctx, berg.x, berg.y);
    }

    // Active Live Sweeping Bellini-Tosi RDF Beam (dashed translucent ray)
    const activeStn = STATIONS[sim.activeStation];
    this._drawBearingRay(ctx, activeStn, sim.rdfDeg, activeStn.color, true, 0.55);

    // Inked MCE & VCT Bearing Lines (solid red & cobalt Admiralty ink!)
    if (sim.plotted.MCE) {
      this._drawBearingRay(ctx, STATIONS.MCE, sim.plotted.MCE.deg, STATIONS.MCE.color, false, 0.88);
    }
    if (sim.plotted.VCT) {
      this._drawBearingRay(ctx, STATIONS.VCT, sim.plotted.VCT.deg, STATIONS.VCT.color, false, 0.88);
    }

    // Highlighted Triangulation Cross-Fix Marker!
    if (sim.intersection) {
      const ix = sim.intersection.x;
      const iy = sim.intersection.y;
      const pulse = 10 + Math.sin(this.time * 5) * 3;
      ctx.save();
      ctx.strokeStyle = '#b83a2d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ix, iy, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(ix - 15, iy);
      ctx.lineTo(ix + 15, iy);
      ctx.moveTo(ix, iy - 15);
      ctx.lineTo(ix, iy + 15);
      ctx.stroke();
      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#8d2419';
      ctx.fillText('RDF FIX', ix + 13, iy - 10);
      ctx.restore();
    }

    // Coastal Wireless Stations (MCE Cape Race & VCT Sable Island)
    this._drawStation(ctx, STATIONS.MCE, sim.activeStation === 'MCE');
    this._drawStation(ctx, STATIONS.VCT, sim.activeStation === 'VCT');

    // Revealed Ships after Dispatch (shows real distress ship + any exposed hoax!)
    for (const s of sim.ships) {
      if (!s.revealed) continue;
      this._drawRevealedShip(ctx, s);
    }

    // Rescue Cutter Dispatch Track Animation
    if (sim.rescueAnim) {
      const ra = sim.rescueAnim;
      const cx = ra.fromX + (ra.toX - ra.fromX) * ra.prog;
      const cy = ra.fromY + (ra.toY - ra.fromY) * ra.prog;
      ctx.save();
      ctx.strokeStyle = ra.success ? '#1e6e43' : '#9c3226';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(ra.fromX, ra.fromY);
      ctx.lineTo(cx, cy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = ra.success ? '#1e6e43' : '#9c3226';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Operator's Placed Brass Rescue Pin
    if (sim.pin) {
      const px = sim.pin.x;
      const py = sim.pin.y;
      ctx.save();
      ctx.fillStyle = '#b83a2d';
      ctx.strokeStyle = '#fff5dc';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(184, 58, 45, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 16, 0, Math.PI * 2);
      ctx.stroke();

      ctx.font = 'bold 11px monospace';
      ctx.fillStyle = '#6f1b12';
      ctx.fillText('RESCUE PIN', px + 13, py + 4);
      ctx.restore();
    }

    // Subtle double-lined Edwardian chart border
    ctx.strokeStyle = '#2d4560';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(4, 4, CHART_W - 8, CHART_H - 8);

    ctx.restore();
  }

  _drawLandmass(ctx, pts, label) {
    ctx.save();
    ctx.fillStyle = '#dfd0b0';
    ctx.strokeStyle = '#4e3f2a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Label centroid
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillStyle = '#4d3a24';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy);
    ctx.restore();
  }

  _drawStation(ctx, stn, isActive) {
    ctx.save();
    if (isActive) {
      const r = 16 + Math.sin(this.time * 4) * 3;
      ctx.strokeStyle = stn.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(stn.x, stn.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = stn.color;
    ctx.strokeStyle = '#fff5dc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(stn.x, stn.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 12px monospace';
    ctx.fillStyle = '#1b140d';
    ctx.fillText(stn.short, stn.x + 12, stn.y - 8);
    ctx.restore();
  }

  _drawBearingRay(ctx, stn, deg, color, dashed, alpha) {
    const rad = (deg * Math.PI) / 180;
    const dx = Math.sin(rad);
    const dy = -Math.cos(rad);
    const len = 1200;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = dashed ? 1.8 : 2.5;
    if (dashed) ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(stn.x, stn.y);
    ctx.lineTo(stn.x + dx * len, stn.y + dy * len);
    ctx.stroke();
    ctx.setLineDash([]);

    // Degree tick tag along ray
    const lx = stn.x + dx * 105;
    const ly = stn.y + dy * 105;
    ctx.fillStyle = '#f5ecd8';
    ctx.fillRect(lx - 20, ly - 9, 40, 15);
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.strokeRect(lx - 20, ly - 9, 40, 15);
    ctx.font = 'bold 10px monospace';
    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.fillText(`${deg}°`, lx, ly + 2);
    ctx.restore();
  }

  _drawIceberg(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.strokeStyle = '#567896';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11, 5);
    ctx.lineTo(-4, -9);
    ctx.lineTo(3, -5);
    ctx.lineTo(9, -11);
    ctx.lineTo(13, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawCompassRose(ctx, cx, cy, r) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(29, 60, 94, 0.45)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
    ctx.stroke();

    for (let a = 0; a < 360; a += 45) {
      const rad = (a * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.sin(rad) * r, -Math.cos(rad) * r);
      ctx.stroke();
    }
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillStyle = '#1d3c5e';
    ctx.textAlign = 'center';
    ctx.fillText('N', 0, -r - 5);
    ctx.fillText('S', 0, r + 13);
    ctx.fillText('E', r + 9, 4);
    ctx.fillText('W', -r - 10, 4);
    ctx.restore();
  }

  _drawRevealedShip(ctx, ship) {
    ctx.save();
    const isDistress = ship.role === 'distress';
    const isHoax = ship.role === 'hoax';
    const col = isDistress ? '#1b7a47' : isHoax ? '#9d2b20' : '#3d5875';

    ctx.fillStyle = col;
    ctx.strokeStyle = '#fff5dc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y - 9);
    ctx.lineTo(ship.x + 9, ship.y);
    ctx.lineTo(ship.x, ship.y + 9);
    ctx.lineTo(ship.x - 9, ship.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = col;
    ctx.textAlign = 'center';
    const tag = isDistress ? `${ship.callsign} (TRUE SOS)` : isHoax ? `${ship.callsign} (HOAX!)` : ship.callsign;
    ctx.fillText(tag, ship.x, ship.y - 13);
    ctx.restore();
  }

  // 2. Warm Vacuum-Tube Galvanometer & Electric Spark-Gap Monitor
  renderScope(ctx, sim, width, height) {
    ctx.save();
    ctx.fillStyle = '#0c0805';
    ctx.fillRect(0, 0, width, height);

    // Subtle engraved brass graticule
    ctx.strokeStyle = 'rgba(212, 162, 76, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height * 0.5);
    ctx.lineTo(width, height * 0.5);
    for (let x = 24; x < width; x += 36) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }
    ctx.stroke();

    // Live Spark-Gap Waveform Trace (Static + Morse Carrier modulated by Bellini-Tosi Null!)
    const midY = height * 0.5;
    const carrierAmp = sim.activeSignal && sim.morseOn
      ? sim.signalMeter * (0.08 + 0.92 * sim.nullFactor) * (height * 0.36)
      : 0;
    const noiseAmp = 3.5 + sim.watch.qrn * 6.5;

    ctx.strokeStyle = sim.keyDown ? '#a5e6ff' : carrierAmp > 6 ? '#ffaa4a' : '#b87c36';
    ctx.lineWidth = sim.keyDown ? 2.4 : 1.9;
    ctx.beginPath();
    const steps = 96;
    for (let i = 0; i <= steps; i++) {
      const px = (i / steps) * width;
      let y = midY + (Math.random() - 0.5) * noiseAmp;
      if (sim.keyDown) {
        y += Math.sin(i * 0.85 + this.time * 42) * (height * 0.38);
      } else if (carrierAmp > 0.5) {
        y += Math.sin(i * 0.72 + this.time * 36) * carrierAmp;
      }
      if (i === 0) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    ctx.stroke();

    // Blue-white electric spark arc across right-side spark-gap electrodes when transmitting!
    if (sim.keyDown || sim.sparkFlash > 0.08) {
      const a = sim.keyDown ? 1 : sim.sparkFlash;
      ctx.strokeStyle = `rgba(165, 234, 255, ${a})`;
      ctx.lineWidth = 2.4;
      const gx = width - 48;
      ctx.beginPath();
      ctx.moveTo(gx, midY);
      for (let k = 1; k <= 5; k++) {
        ctx.lineTo(gx + k * 6, midY + (Math.random() - 0.5) * 14);
      }
      ctx.lineTo(gx + 34, midY);
      ctx.stroke();
    }

    ctx.restore();
  }
}
