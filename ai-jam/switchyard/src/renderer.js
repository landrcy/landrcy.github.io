// SWITCHYARD — Authentic 320x196 Crisp 16-Bit Pixel-Art Swiss Alpine Renderer

import { PX_W, PX_H, STATION_STYLES, sampleEdge } from './levels.js';

export class SwitchyardRenderer {
  constructor() {
    this.off = document.createElement('canvas');
    this.off.width = PX_W;
    this.off.height = PX_H;
    this.octx = this.off.getContext('2d');
    this.octx.imageSmoothingEnabled = false;
    this.time = 0;

    // Deterministic decorative spruce pines placed away from track centerlines
    this.pines = [];
    for (let i = 0; i < 68; i++) {
      this.pines.push({
        x: ((i * 73 + 17) % (PX_W - 14)) + 7,
        y: ((i * 59 + 31) % (PX_H - 30)) + 24,
        h: 7 + (i % 4) * 2,
      });
    }
  }

  render(mainCtx, sim, viewW, viewH) {
    this.time += 0.016;
    const ctx = this.octx;
    ctx.imageSmoothingEnabled = false;

    const lv = sim.level;

    // 1. Crisp 16-Bit Alpine Sky Ridge & Meadow Terrain
    ctx.fillStyle = lv.snow ? '#465e6b' : '#6596ad';
    ctx.fillRect(0, 0, PX_W, 24);

    // Snow-capped Swiss Alpine mountain peaks along top horizon
    this._drawAlpinePeaks(ctx, lv.snow);

    // Main Alpine valley meadow (warm spruce grass or dusted snow meadow!)
    ctx.fillStyle = lv.snow ? '#c9d7d9' : '#4d7a57';
    ctx.fillRect(0, 24, PX_W, PX_H - 24);

    // Subtle pixel contour stripes & meadow dither patches
    ctx.fillStyle = lv.snow ? '#b7c8cc' : '#446f4e';
    for (let y = 30; y < PX_H; y += 16) {
      for (let x = ((y * 7) % 24); x < PX_W; x += 28) {
        ctx.fillRect(x, y, 10, 2);
      }
    }

    // 2. Glacier Gorge River (if level has one)
    if (lv.river && lv.river.length > 1) {
      this._drawGlacierRiver(ctx, lv.river);
    }

    // 3. Granite Stone Viaducts beneath bridge tracks
    for (const v of lv.viaducts || []) {
      this._drawViaduct(ctx, v.x1, v.x2, v.y);
    }

    // 4. Spruce Pine Forests (skipping any tree near rails or stations)
    this._drawPines(ctx, lv);

    // 5. Railway Ballast, Wooden Sleepers & Twin Steel Rails!
    this._drawTracks(ctx, sim);

    // 6. Granite Mountain Tunnel Portals (Pass IV & V)
    for (const tun of lv.tunnels || []) {
      this._drawTunnel(ctx, tun.x, tun.y, tun.w, lv.snow);
    }

    // 7. Interactive Switch Junction Markers & Active Branch Arrows
    for (const sw of sim.switches) {
      this._drawSwitchMarker(ctx, sim, sw);
    }

    // 8. Trackside Mechanical Semaphore Signals
    for (const sig of sim.signals) {
      this._drawSemaphore(ctx, sig);
    }

    // 9. Swiss Alpine Chalet Stations with Bold Color-Coded Destination Plaques (A/B/C/D)
    for (const n of lv.nodes) {
      if (n.type === 'station') {
        this._drawChaletStation(ctx, n);
      }
    }

    // 10. Upcoming Train Countdown Telegraph Blinker at Origin Station!
    const upcoming = sim.state === 'playing' ? sim.getUpcomingAlert() : null;
    if (upcoming && Math.floor(this.time * 6) % 2 === 0) {
      const stn = lv.nodesById[upcoming.from];
      const dstStyle = STATION_STYLES[upcoming.dest];
      const bx = stn.x < 160 ? stn.x + 15 : stn.x - 27;
      const by = stn.y - 16;
      ctx.fillStyle = '#192228';
      ctx.fillRect(bx, by, 14, 10);
      ctx.fillStyle = dstStyle.color;
      ctx.fillRect(bx + 1, by + 1, 12, 8);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 7px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(upcoming.dest, bx + 7, by + 7.5);
    }

    // 11. Articulated Pixel-Art Multi-Car Trains!
    for (const tr of sim.trains) {
      this._drawTrain(ctx, tr);
    }

    // 12. Steam Puffs, Arrival Confetti & Collision Sparks
    for (const p of sim.particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      const sz = p.kind === 'steam' ? (a > 0.4 ? 3 : 2) : 2;
      ctx.fillRect(Math.round(p.x - sz * 0.5), Math.round(p.y - sz * 0.5), sz, sz);
    }
    ctx.globalAlpha = 1;

    // 13. Gentle Alpine Pixel Snowfall (Passes IV-VI)
    if (sim.snowflakes.length > 0) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      for (const fl of sim.snowflakes) {
        ctx.fillRect(Math.round(fl.x), Math.round(fl.y), 1, 1);
      }
    }

    // Blit crisp 320x196 pixel buffer to main canvas with ZERO blurring!
    mainCtx.imageSmoothingEnabled = false;
    mainCtx.clearRect(0, 0, viewW, viewH);
    mainCtx.drawImage(this.off, 0, 0, viewW, viewH);
  }

  _drawAlpinePeaks(ctx, snowy) {
    const peaks = [
      [0, 24, 34, 6, 68, 24],
      [52, 24, 96, 3, 144, 24],
      [128, 24, 178, 7, 224, 24],
      [204, 24, 256, 4, 304, 24],
      [276, 24, 308, 10, 320, 24],
    ];
    for (const [x0, y0, xp, yp, x1, y1] of peaks) {
      ctx.fillStyle = snowy ? '#5b6c75' : '#586d78';
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(xp, yp);
      ctx.lineTo(x1, y1);
      ctx.closePath();
      ctx.fill();

      // Crisp pixel snow cap
      ctx.fillStyle = '#eff4f5';
      ctx.beginPath();
      ctx.moveTo(xp - 10, yp + 7);
      ctx.lineTo(xp, yp);
      ctx.lineTo(xp + 10, yp + 7);
      ctx.lineTo(xp + 3, yp + 5);
      ctx.lineTo(xp - 4, yp + 8);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawGlacierRiver(ctx, pts) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#6f7c7a'; // rocky river bank
    ctx.lineWidth = 20;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();

    ctx.strokeStyle = '#4c889e'; // glacier turquoise water
    ctx.lineWidth = 14;
    ctx.stroke();

    // Shimmering foam ripples
    ctx.fillStyle = '#a9d7e0';
    for (let y = 32; y < PX_H - 6; y += 14) {
      const rx = pts[0].x + Math.sin(y * 0.06) * 5 + Math.sin(this.time * 2 + y) * 1.5;
      ctx.fillRect(Math.round(rx - 2), y, 4, 1);
    }
  }

  _drawViaduct(ctx, x1, x2, y) {
    const w = x2 - x1;
    // Masonry parapet & pillars
    ctx.fillStyle = '#9e9b94';
    ctx.fillRect(x1, y - 5, w, 12);
    ctx.fillStyle = '#6d6b66';
    ctx.fillRect(x1, y + 7, w, 10);
    // Stone arches carved out beneath deck
    ctx.fillStyle = '#3c6f82';
    for (let ax = x1 + 4; ax < x2 - 6; ax += 10) {
      ctx.fillRect(ax, y + 9, 6, 8);
    }
  }

  _drawPines(ctx, lv) {
    for (const p of this.pines) {
      // Keep rails & stations clear
      let tooClose = false;
      for (const n of lv.nodes) {
        if (Math.hypot(p.x - n.x, p.y - n.y) < 22) { tooClose = true; break; }
      }
      if (tooClose) continue;
      for (const e of lv.edges) {
        for (let d = 0; d <= e.len; d += 12) {
          const sp = sampleEdge(e, d);
          if (Math.hypot(p.x - sp.x, p.y - sp.y) < 13) { tooClose = true; break; }
        }
        if (tooClose) break;
      }
      if (tooClose) continue;
      if (lv.river && lv.river.length > 0 && Math.abs(p.x - lv.river[0].x) < 18) continue;

      const x = Math.round(p.x);
      const y = Math.round(p.y);
      ctx.fillStyle = '#4a3525';
      ctx.fillRect(x, y, 2, 3);
      ctx.fillStyle = '#1e3d2f';
      ctx.fillRect(x - 3, y - 2, 8, 3);
      ctx.fillStyle = '#2b5742';
      ctx.fillRect(x - 2, y - 5, 6, 3);
      ctx.fillStyle = lv.snow ? '#e8f0f2' : '#3d7055';
      ctx.fillRect(x - 1, y - 7, 4, 2);
    }
  }

  _drawTracks(ctx, sim) {
    const lv = sim.level;
    // Collect active selected branches so player instantly reads switch state!
    const activeBranches = new Set();
    for (const sw of sim.switches) {
      activeBranches.add(sw.branches[sw.state]);
    }

    // 1. Gravel ballast bed
    for (const e of lv.edges) {
      ctx.strokeStyle = '#6b5e50';
      ctx.lineWidth = 7;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      e.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      // Wooden sleepers every 6px
      ctx.fillStyle = '#47392d';
      for (let d = 3; d < e.len; d += 6) {
        const pt = sampleEdge(e, d);
        ctx.fillRect(Math.round(pt.x - 2), Math.round(pt.y - 2), 4, 4);
      }
    }

    // 2. Twin Steel Rails (highlighted warm gold-steel on lined active switch branches!)
    for (const e of lv.edges) {
      const isLined = activeBranches.has(e.id);
      ctx.strokeStyle = isLined ? '#f2d488' : '#b7c2c7';
      ctx.lineWidth = isLined ? 2.4 : 1.6;
      ctx.beginPath();
      e.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();

      ctx.strokeStyle = '#384147';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  }

  _drawTunnel(ctx, x, y, w, snowy) {
    // Stone mountain arch covering middle of track
    ctx.fillStyle = snowy ? '#8a98a0' : '#5e6b65';
    ctx.fillRect(x - 2, y - 14, w + 4, 24);
    ctx.fillStyle = snowy ? '#dbe6ea' : '#73827a';
    ctx.fillRect(x, y - 16, w, 6);
    // Masonry tunnel portals
    ctx.fillStyle = '#424245';
    ctx.fillRect(x - 2, y - 5, 3, 10);
    ctx.fillRect(x + w - 1, y - 5, 3, 10);
  }

  _drawSwitchMarker(ctx, sim, sw) {
    const x = Math.round(sw.x);
    const y = Math.round(sw.y);

    // Draw directional gold route indicator dot along active branch!
    const activeEdge = sim.level.edgesById[sw.branches[sw.state]];
    const dirDist = activeEdge.from === sw.id ? 14 : activeEdge.len - 14;
    const tip = sampleEdge(activeEdge, dirDist);
    ctx.fillStyle = '#f2c96d';
    ctx.fillRect(Math.round(tip.x - 2), Math.round(tip.y - 2), 4, 4);

    // Compact brass interlocking box badge right below/above points
    const bx = x - 7;
    const by = y + 7;
    ctx.fillStyle = sw.locked ? '#8a2b24' : '#1b262c';
    ctx.fillRect(bx, by, 15, 10);
    ctx.strokeStyle = sw.state === 1 ? '#f2c96d' : '#9fb3bd';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx + 0.5, by + 0.5, 14, 9);

    ctx.fillStyle = sw.locked ? '#ffb8b3' : '#f3ecdc';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(sw.label, x + 0.5, by + 7.5);
  }

  _drawSemaphore(ctx, sig) {
    const x = Math.round(sig.x);
    const y = Math.round(sig.y) - 9;

    // Iron semaphore mast
    ctx.fillStyle = '#252e33';
    ctx.fillRect(x - 1, y - 8, 2, 12);

    // Mechanical semaphore blade (horizontal = RED STOP, angled up = GREEN CLEAR)
    ctx.fillStyle = sig.red ? '#ea4335' : '#29c46e';
    if (sig.red) {
      ctx.fillRect(x + 1, y - 7, 7, 3);
    } else {
      ctx.fillRect(x + 1, y - 10, 6, 3);
    }

    // Signal lamp glow dot + hotkey badge
    ctx.fillStyle = sig.red ? '#ff5f52' : '#52ff9b';
    ctx.fillRect(x - 2, y - 8, 4, 4);

    ctx.fillStyle = '#182126';
    ctx.fillRect(x - 6, y - 19, 12, 9);
    ctx.fillStyle = sig.red ? '#ff9990' : '#8affbc';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(sig.key, x, y - 12);
  }

  _drawChaletStation(ctx, node) {
    const st = STATION_STYLES[node.id];
    const x = Math.round(node.x);
    const y = Math.round(node.y);

    // Stone platform
    ctx.fillStyle = '#c4baa5';
    ctx.fillRect(x - 14, y - 6, 28, 12);

    // Timber Swiss Alpine Chalet Station above platform
    const cy = y - 19;
    ctx.fillStyle = '#f2e8d2';
    ctx.fillRect(x - 11, cy + 4, 22, 10);
    // Steep pitched roof painted in station's signature color!
    ctx.fillStyle = st.color;
    ctx.fillRect(x - 13, cy, 26, 5);
    ctx.fillStyle = st.dark;
    ctx.fillRect(x - 11, cy - 2, 22, 2);

    // Bold Destination Letter Plaque
    ctx.fillStyle = st.color;
    ctx.fillRect(x - 6, cy + 5, 12, 9);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(st.code, x, cy + 12);

    // Station Name Plate underneath
    ctx.fillStyle = 'rgba(20, 29, 34, 0.82)';
    ctx.fillRect(x - 18, y + 7, 36, 9);
    ctx.fillStyle = '#f3ecdc';
    ctx.font = 'bold 6px monospace';
    ctx.fillText(st.name.slice(0, 8), x, y + 13.5);
  }

  _drawTrain(ctx, tr) {
    // Draw trailing carriages first, locomotive last (on top)
    const spacingSteps = 9;
    for (let c = tr.cars - 1; c >= 0; c--) {
      const idx = Math.min(tr.trail.length - 1, c * spacingSteps);
      const pos = tr.trail[idx];
      ctx.save();
      ctx.translate(Math.round(pos.x), Math.round(pos.y));
      ctx.rotate(pos.ang);

      // Chassis shadow
      ctx.fillStyle = '#181e22';
      ctx.fillRect(-6, -3, 12, 7);

      // Car body painted in Destination Color Livery!
      ctx.fillStyle = c === 0 ? tr.color : tr.dark;
      ctx.fillRect(-5, -3, 10, 6);

      // Cream Swiss stripe / passenger windows or timber logs
      if (tr.kind === 'freight' && c > 0) {
        ctx.fillStyle = '#a87846';
        ctx.fillRect(-4, -2, 8, 4);
      } else {
        ctx.fillStyle = '#f8f0d8';
        ctx.fillRect(-3, -2, 2, 2);
        ctx.fillRect(1, -2, 2, 2);
      }

      // Locomotive front headlight & brass cowcatcher
      if (c === 0) {
        ctx.fillStyle = '#ffe585';
        ctx.fillRect(4, -1, 2, 2);
      }
      ctx.restore();
    }

    // Floating Crisp Destination Letter Badge right above locomotive!
    const bx = Math.round(tr.x);
    const by = Math.round(tr.y) - 12;
    ctx.fillStyle = tr.holding ? '#192228' : tr.color;
    ctx.fillRect(bx - 5, by - 5, 10, 9);
    ctx.strokeStyle = tr.holding ? '#ff7066' : '#fff8e8';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 4.5, by - 4.5, 9, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(tr.dest, bx, by + 2);
  }
}
