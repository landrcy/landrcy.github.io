// THERMAL — 1934 Vintage Alpine Aviation Travel Poster Gouache Canvas 2D Renderer

export class ThermalRenderer {
  constructor() {
    this.time = 0;
  }

  render(ctx, sim, width, height) {
    this.time += 0.016;
    const g = sim.glider;
    const world = sim.world;
    const km = sim.getDistanceKm();

    // Camera window: show ~1200m horizontally and ~1100m vertically so ridges & cumulus towers read gloriously!
    const viewSpanX = width < 560 ? 820 : 1220;
    const viewSpanAlt = 1120;
    const camLeftX = g.x - viewSpanX * 0.28;
    const camBaseAlt = Math.max(0, Math.min(820, g.alt - viewSpanAlt * 0.56));

    const toSX = (wx) => ((wx - camLeftX) / viewSpanX) * width;
    const toSY = (alt) => height - ((alt - camBaseAlt) / viewSpanAlt) * height;

    // 1. Dynamic 1930s Gouache Sky Gradient (Morning Cerulean -> Noon -> Alpenglow -> Twilight!)
    this._drawSky(ctx, width, height, km);

    // 2. Three Layered Gouache Parallax Alpine Mountain Ranges
    this._drawParallaxRange(ctx, width, height, camLeftX * 0.14, 0.42, '#8cb0cc', '#b8d3e3', 720, 140, 1.3);
    this._drawParallaxRange(ctx, width, height, camLeftX * 0.34, 0.56, '#5c84a3', '#80a6c2', 520, 120, 2.2);

    // 3. Cumulus Thermal Columns (shimmering warm updraft ribbons + spiraling golden birds + sculpted cumulus clouds!)
    for (const th of world.thermals) {
      const sx = toSX(th.x);
      if (sx < -260 || sx > width + 260) continue;
      this._drawThermalAndCloud(ctx, th, toSX, toSY, width / viewSpanX, height / viewSpanAlt);
    }

    // 4. Golden Cloud-Street Wind Rings
    for (const ring of world.rings) {
      if (ring.collected) continue;
      const sx = toSX(ring.x);
      if (sx < -60 || sx > width + 60) continue;
      const sy = toSY(ring.alt);
      const rad = Math.max(12, (ring.r / viewSpanAlt) * height);
      this._drawWindRing(ctx, sx, sy, rad);
    }

    // 5. Foreground Playable Alpine Ridge Terrain (with snow peaks & pine treeline!)
    this._drawForegroundTerrain(ctx, world, camLeftX, viewSpanX, width, height, toSX, toSY, km);

    // 6. Wingtip Vapor Ribbon Trail
    if (sim.trail.length > 1) {
      ctx.save();
      ctx.lineCap = 'round';
      for (let i = 1; i < sim.trail.length; i++) {
        const p0 = sim.trail[i - 1];
        const p1 = sim.trail[i];
        const frac = i / sim.trail.length;
        ctx.strokeStyle = `rgba(255, 250, 236, ${frac * p1.alpha * 0.85})`;
        ctx.lineWidth = 1.2 + frac * 2.2;
        ctx.beginPath();
        ctx.moveTo(toSX(p0.x), toSY(p0.alt));
        ctx.lineTo(toSX(p1.x), toSY(p1.alt));
        ctx.stroke();
      }
      ctx.restore();
    }

    // 7. Ring Collection Sparkles
    for (const sp of sim.sparkles) {
      const a = Math.max(0, sp.life / sp.maxLife);
      ctx.fillStyle = `rgba(255, 224, 128, ${a})`;
      ctx.beginPath();
      ctx.arc(toSX(sp.x), toSY(sp.alt), 2.5 + a * 2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 8. 1934 Rhonadler Spruce-and-Linen Sailplane Silhouette!
    this._drawSailplane(ctx, toSX(g.x), toSY(g.alt), g);

    // 9. Vintage Brass Cockpit Variometer Mini-Dial (top-left of poster sky)
    this._drawBrassDial(ctx, 44, 44, g);
  }

  _drawSky(ctx, width, height, km) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    if (km < 5) {
      // Crisp Morning Bavarian Cerulean & Chalk Mist
      grad.addColorStop(0, '#3674ad');
      grad.addColorStop(0.55, '#6ca9d4');
      grad.addColorStop(1, '#e6eef2');
    } else if (km < 12) {
      // High Alpine Cobalt Noon
      grad.addColorStop(0, '#225994');
      grad.addColorStop(0.58, '#5394c9');
      grad.addColorStop(1, '#d8ebf5');
    } else if (km < 20) {
      // Warm Golden Hour Alpenglow!
      grad.addColorStop(0, '#3d5382');
      grad.addColorStop(0.52, '#c97e68');
      grad.addColorStop(1, '#f4cfa0');
    } else {
      // Deep Cobalt Starlight Twilight
      grad.addColorStop(0, '#162544');
      grad.addColorStop(0.6, '#2d4b73');
      grad.addColorStop(1, '#8ca0b8');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Vintage Poster Sun Disc
    const sunX = width * 0.82;
    const sunY = height * (km < 12 ? 0.17 : 0.28);
    ctx.fillStyle = km >= 12 && km < 20 ? 'rgba(255, 220, 152, 0.78)' : 'rgba(255, 248, 220, 0.65)';
    ctx.beginPath();
    ctx.arc(sunX, sunY, Math.min(width, height) * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawParallaxRange(ctx, width, height, offset, baseYFrac, fillCol, snowCol, wave1, amp1, seed) {
    const baseY = height * baseYFrac;
    ctx.save();
    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let sx = 0; sx <= width + 24; sx += 24) {
      const wx = sx + offset;
      const h = Math.sin(wx * 0.004 + seed) * amp1 + Math.cos(wx * 0.011 + seed * 2) * (amp1 * 0.45);
      ctx.lineTo(sx, baseY - h);
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Subtle sunlit alpine ridge highlight along crests
    ctx.strokeStyle = snowCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let sx = 0; sx <= width + 24; sx += 24) {
      const wx = sx + offset;
      const h = Math.sin(wx * 0.004 + seed) * amp1 + Math.cos(wx * 0.011 + seed * 2) * (amp1 * 0.45);
      if (sx === 0) ctx.moveTo(sx, baseY - h);
      else ctx.lineTo(sx, baseY - h);
    }
    ctx.stroke();
    ctx.restore();
  }

  _drawThermalAndCloud(ctx, th, toSX, toSY, scaleX, scaleY) {
    const cx = toSX(th.x);
    const topY = toSY(th.topAlt);
    const botY = toSY(th.baseAlt);
    const colW = th.width * scaleX;

    // 1. Subtle Shimmering Rising Thermal Updraft Column
    ctx.save();
    const colGrad = ctx.createLinearGradient(cx, botY, cx, topY);
    colGrad.addColorStop(0, 'rgba(255, 244, 198, 0.02)');
    colGrad.addColorStop(0.5, 'rgba(255, 245, 206, 0.16)');
    colGrad.addColorStop(1, 'rgba(255, 250, 232, 0.04)');
    ctx.fillStyle = colGrad;
    ctx.fillRect(cx - colW * 0.48, topY, colW * 0.96, Math.max(20, botY - topY));

    // Animated rising warm air ribbons inside the thermal!
    ctx.strokeStyle = 'rgba(255, 250, 224, 0.42)';
    ctx.lineWidth = 1.6;
    for (let r = 0; r < 4; r++) {
      const prog = ((this.time * 0.42 + r * 0.25) % 1);
      const ry = botY - prog * (botY - topY);
      const rx = cx + Math.sin(this.time * 2.5 + r * 2.1) * (colW * 0.28);
      ctx.beginPath();
      ctx.moveTo(rx, ry + 14);
      ctx.quadraticCurveTo(rx + 6, ry, rx, ry - 14);
      ctx.stroke();
    }

    // Spiraling Golden Alpine Swifts / Eagles telegraphing strong lift!
    ctx.strokeStyle = '#25394d';
    ctx.lineWidth = 1.6;
    for (const b of th.birds) {
      const bx = cx + Math.cos(this.time * 1.9 + b.phase) * b.rad * scaleX * 1.4;
      const by = botY - b.altFrac * (botY - topY) + Math.sin(this.time * 1.9 + b.phase) * 6;
      const flap = Math.sin(this.time * 7 + b.phase) * 3;
      ctx.beginPath();
      ctx.moveTo(bx - 6, by + flap);
      ctx.quadraticCurveTo(bx - 2, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 2, by - 3, bx + 6, by + flap);
      ctx.stroke();
    }

    // 2. Sculpted Vintage Gouache Cumulus Cloud Cap!
    // Flat cool-slate cloud base shadow
    ctx.fillStyle = 'rgba(128, 152, 176, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx, topY + 6, colW * 0.62, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit warm cream puffy cumulus lobes
    ctx.fillStyle = '#faf5ea';
    for (const p of th.puffs) {
      const px = cx + p.ox * scaleX;
      const py = topY - p.oy * scaleY * 0.65;
      const pr = Math.max(14, p.r * scaleX * 0.82);
      ctx.beginPath();
      ctx.arc(px, py, pr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawWindRing(ctx, sx, sy, rad) {
    ctx.save();
    const pulse = 1 + Math.sin(this.time * 4.5) * 0.06;
    ctx.strokeStyle = 'rgba(246, 206, 102, 0.92)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rad * 0.42 * pulse, rad * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 252, 236, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rad * 0.32 * pulse, rad * 0.82 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  _drawForegroundTerrain(ctx, world, camLeftX, viewSpanX, width, height, toSX, toSY, km) {
    ctx.save();
    const stepPx = 12;

    // Deep spruce-green Alpine ridge mass
    const terrGrad = ctx.createLinearGradient(0, height * 0.55, 0, height);
    if (km >= 12 && km < 20) {
      terrGrad.addColorStop(0, '#446158');
      terrGrad.addColorStop(1, '#1e3230');
    } else {
      terrGrad.addColorStop(0, '#3e6e54');
      terrGrad.addColorStop(1, '#1f3e31');
    }
    ctx.fillStyle = terrGrad;
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let sx = 0; sx <= width + stepPx; sx += stepPx) {
      const wx = camLeftX + (sx / width) * viewSpanX;
      const gAlt = world.groundAltAt(wx);
      ctx.lineTo(sx, toSY(gAlt));
    }
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    // Sunlit windward ridge highlight (visually hints Anabatic Ridge Lift slopes!)
    ctx.lineWidth = 3;
    for (let sx = 0; sx < width; sx += stepPx) {
      const wx0 = camLeftX + (sx / width) * viewSpanX;
      const wx1 = camLeftX + ((sx + stepPx) / width) * viewSpanX;
      const g0 = world.groundAltAt(wx0);
      const g1 = world.groundAltAt(wx1);
      const rising = g1 > g0 + 0.8;
      ctx.strokeStyle = rising ? 'rgba(244, 232, 186, 0.85)' : 'rgba(90, 138, 110, 0.55)';
      ctx.beginPath();
      ctx.moveTo(sx, toSY(g0));
      ctx.lineTo(sx + stepPx, toSY(g1));
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawSailplane(ctx, sx, sy, g) {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(-g.pitch);

    // Subtle lift halo when riding strong thermal core
    if (g.inThermal || g.inRidgeLift) {
      ctx.fillStyle = 'rgba(255, 238, 168, 0.25)';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sleek 1934 Rhonadler birchwood & cream-linen fuselage
    ctx.fillStyle = '#faf3e2';
    ctx.strokeStyle = '#1c2b3a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(22, 1); // sleek nose
    ctx.quadraticCurveTo(8, -5, -6, -2);
    ctx.lineTo(-22, -1); // tail boom
    ctx.lineTo(-22, 2);
    ctx.lineTo(-4, 4);
    ctx.quadraticCurveTo(10, 5, 22, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Crimson Alpine tail fin & rudder
    ctx.fillStyle = '#cf4332';
    ctx.beginPath();
    ctx.moveTo(-16, -1);
    ctx.lineTo(-23, -10);
    ctx.lineTo(-25, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Long high-aspect-ratio crimson-tipped gull wing
    ctx.fillStyle = '#cf4332';
    ctx.beginPath();
    ctx.moveTo(6, -1);
    ctx.lineTo(-9, -4 - g.flaps * 2);
    ctx.lineTo(-11, 2 + g.flaps * 4);
    ctx.lineTo(5, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cockpit canopy glass
    ctx.fillStyle = '#3b7eb8';
    ctx.beginPath();
    ctx.ellipse(9, -1.5, 4.5, 2.2, -0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  _drawBrassDial(ctx, cx, cy, g) {
    ctx.save();
    ctx.translate(cx, cy);
    // Brass bezel
    ctx.fillStyle = 'rgba(24, 36, 48, 0.82)';
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Scale ticks (-5 m/s bottom to +5 m/s top, 0 at 9 o'clock!)
    for (let v = -5; v <= 5; v++) {
      const a = Math.PI + (v / 5) * (Math.PI * 0.72);
      ctx.strokeStyle = v > 0 ? '#6ee8ad' : v < 0 ? '#f08675' : '#fff';
      ctx.lineWidth = v === 0 ? 1.8 : 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 18);
      ctx.lineTo(Math.cos(a) * 23, Math.sin(a) * 23);
      ctx.stroke();
    }

    // Live variometer needle
    const clampedV = Math.max(-5, Math.min(5, g.climbMs));
    const na = Math.PI + (clampedV / 5) * (Math.PI * 0.72);
    ctx.strokeStyle = clampedV >= 0.4 ? '#6ee8ad' : '#f6d586';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(na) * 19, Math.sin(na) * 19);
    ctx.stroke();

    ctx.fillStyle = '#f6d586';
    ctx.beginPath();
    ctx.arc(0, 0, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = 'bold 7px monospace';
    ctx.fillStyle = '#cfdce6';
    ctx.textAlign = 'center';
    ctx.fillText('VARIO', 0, 12);
    ctx.restore();
  }
}
