import { CEILING_Y, FLOOR_Y, WORLD_H } from './world.js';

export class TrapezeRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = 1;
    this.w = 1280;
    this.h = 680;
    this.grainCanvas = this._buildRisographGrain();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(2.2, window.devicePixelRatio || 1);
    this.w = Math.max(300, Math.round(rect.width));
    this.h = Math.max(340, Math.round(rect.height));
    const cw = Math.round(this.w * this.dpr);
    const ch = Math.round(this.h * this.dpr);
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
  }

  _buildRisographGrain() {
    const c = document.createElement('canvas');
    c.width = 120;
    c.height = 120;
    const g = c.getContext('2d');
    g.fillStyle = '#f6eee0';
    g.fillRect(0, 0, 120, 120);
    let s = 1926;
    const rnd = () => {
      s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let y = 0; y < 120; y += 2) {
      for (let x = 0; x < 120; x += 2) {
        const v = rnd();
        g.fillStyle = v > 0.56 ? 'rgba(29, 60, 106, 0.025)' : 'rgba(180, 140, 82, 0.032)';
        g.fillRect(x, y, 2, 2);
      }
    }
    return c;
  }

  render(sim) {
    const ctx = this.ctx;
    const cw = this.w;
    const ch = this.h;
    const scale = ch / WORLD_H;
    const viewW = cw / scale;
    sim.viewW = viewW;

    ctx.save();
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Subtle paper grain background fill
    const pat = ctx.createPattern(this.grainCanvas, 'repeat');
    ctx.fillStyle = pat || '#f6eee0';
    ctx.fillRect(0, 0, cw, ch);

    const sx = (Math.random() - 0.5) * sim.shake;
    const sy = (Math.random() - 0.5) * sim.shake;
    ctx.scale(scale, scale);
    ctx.translate(sx, sy);

    this._drawBigTopBackdrop(ctx, viewW, sim);

    // World-space layer
    ctx.save();
    ctx.translate(-sim.camX, 0);

    this._drawTrampolines(ctx, sim);
    this._drawHoops(ctx, sim, false);
    this._drawAnchors(ctx, sim);
    this._drawGhost(ctx, sim);
    this._drawRopeAndAcrobat(ctx, sim);
    this._drawHoops(ctx, sim, true);
    this._drawParticles(ctx, sim);
    this._drawPopups(ctx, sim);

    ctx.restore();

    // Foreground framing marquee valance along ceiling
    this._drawCanopyValance(ctx, viewW, sim);

    ctx.restore();
  }

  _drawBigTopBackdrop(ctx, viewW, sim) {
    // 1. Diagonal warm Art-Deco ochre spotlight rays sweeping gently across the cream rag paper
    ctx.save();
    const rayOffset = -(sim.camX * 0.14) % 340;
    for (let x = rayOffset - 340; x < viewW + 400; x += 340) {
      const grad = ctx.createLinearGradient(x, 0, x + 130, WORLD_H);
      grad.addColorStop(0, 'rgba(229, 163, 40, 0.2)');
      grad.addColorStop(1, 'rgba(229, 163, 40, 0.02)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(x + 40, 0);
      ctx.lineTo(x + 110, 0);
      ctx.lineTo(x + 250, WORLD_H);
      ctx.lineTo(x + 65, WORLD_H);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Parallax French-cobalt big-top vertical tent ribs & pennant bunting
    const ribStep = 220;
    const ribStart = -((sim.camX * 0.25) % ribStep) - ribStep;
    ctx.strokeStyle = 'rgba(29, 60, 106, 0.13)';
    ctx.lineWidth = 2;
    for (let rx = ribStart; rx < viewW + ribStep; rx += ribStep) {
      ctx.beginPath();
      ctx.moveTo(rx, CEILING_Y);
      ctx.lineTo(rx, FLOOR_Y);
      ctx.stroke();

      // Draped bunting garland between tent poles
      ctx.strokeStyle = 'rgba(29, 60, 106, 0.22)';
      ctx.beginPath();
      ctx.moveTo(rx, 86);
      ctx.quadraticCurveTo(rx + ribStep * 0.5, 134, rx + ribStep, 86);
      ctx.stroke();

      // Tiny Risograph alternating vermilion & ochre bunting triangles
      for (let i = 1; i <= 5; i++) {
        const t = i / 6;
        const bx = rx + ribStep * t;
        const by = 86 + 4 * (134 - 86) * t * (1 - t);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(212, 65, 43, 0.42)' : 'rgba(229, 163, 40, 0.52)';
        ctx.beginPath();
        ctx.moveTo(bx - 7, by);
        ctx.lineTo(bx + 7, by);
        ctx.lineTo(bx, by + 13);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(29, 60, 106, 0.13)';
    }

    // 3. Distant Parisian audience gallery silhouette along the bottom
    ctx.fillStyle = 'rgba(29, 60, 106, 0.14)';
    ctx.fillRect(0, FLOOR_Y, viewW, WORLD_H - FLOOR_Y);

    ctx.strokeStyle = 'rgba(27, 24, 21, 0.32)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y);
    ctx.lineTo(viewW, FLOOR_Y);
    ctx.stroke();

    // Subtle distance tick posts every 25m along the sawdust floor
    const pxPer25m = 25 * 14;
    const firstMark = Math.floor((sim.camX - 160) / pxPer25m) * pxPer25m;
    ctx.fillStyle = 'rgba(29, 60, 106, 0.48)';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (let mx = firstMark; mx < sim.camX + viewW + pxPer25m; mx += pxPer25m) {
      const mVal = Math.round(mx / 14);
      if (mVal < 0) continue;
      const sx = mx + 160 - sim.camX;
      ctx.fillText(`${mVal}M`, sx, FLOOR_Y + 18);
    }

    ctx.restore();
  }

  _drawCanopyValance(ctx, viewW, sim) {
    // Classic 1926 Montmartre alternating vermilion & cream tent scallops at the top
    const scallopW = 48;
    const offset = -((sim.camX * 0.4) % (scallopW * 2));
    ctx.save();
    for (let x = offset - scallopW * 2; x < viewW + scallopW * 2; x += scallopW) {
      const idx = Math.round((x - offset) / scallopW);
      ctx.fillStyle = idx % 2 === 0 ? '#d4412b' : '#f6eee0';
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + scallopW, 0);
      ctx.lineTo(x + scallopW, 30);
      ctx.arc(x + scallopW * 0.5, 30, scallopW * 0.5, 0, Math.PI, false);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#1b1815';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawAnchors(ctx, sim) {
    for (const a of sim.world.anchors) {
      const isActive = sim.anchor === a;
      const isTarget = sim.targetAnchor === a;

      // Overhead steel rigging cables up to the tent canopy
      ctx.strokeStyle = 'rgba(27, 24, 21, 0.35)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(a.x - 10, CEILING_Y - 12);
      ctx.lineTo(a.x - 6, a.y);
      ctx.moveTo(a.x + 10, CEILING_Y - 12);
      ctx.lineTo(a.x + 6, a.y);
      ctx.stroke();

      // Moving bar horizontal slide track
      if (a.moving) {
        ctx.strokeStyle = 'rgba(29, 60, 106, 0.32)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(a.baseX - a.ampX, a.y);
        ctx.lineTo(a.baseX + a.ampX, a.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Live forgiving grab target halo on next catchable bar!
      if (isTarget) {
        const pulse = 18 + Math.sin(sim.time * 9) * 3.5;
        ctx.strokeStyle = '#d4412b';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(a.x, a.y, pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Brass trapeze anchor rosette
      ctx.fillStyle = isActive ? '#d4412b' : a.moving ? '#1d3c6a' : '#e5a328';
      ctx.strokeStyle = '#1b1815';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(a.x, a.y, isActive ? 11 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f6eee0';
      ctx.beginPath();
      ctx.arc(a.x, a.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  _drawHoops(ctx, sim, frontHalf) {
    for (const h of sim.world.hoops) {
      if (h.burst && h.burstAnim >= 1) continue;
      ctx.save();
      ctx.translate(h.x, h.y);

      const rx = h.r * 0.42;
      const ry = h.r;
      const startA = frontHalf ? -Math.PI * 0.5 : Math.PI * 0.5;
      const endA = frontHalf ? Math.PI * 0.5 : Math.PI * 1.5;

      // Cream tissue-paper membrane inside unbroken hoop (drawn on back pass)
      if (!frontHalf && !h.burst) {
        ctx.fillStyle = 'rgba(246, 238, 224, 0.72)';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx - 2, ry - 2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Art-Deco vermilion star emblem printed on paper hoop
        ctx.fillStyle = 'rgba(212, 65, 43, 0.55)';
        ctx.font = '800 13px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('★', 0, 1);
      }

      // Vermilion & ochre wooden hoop rim
      ctx.globalAlpha = h.burst ? 1 - h.burstAnim : 1;
      ctx.strokeStyle = '#1b1815';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, startA, endA);
      ctx.stroke();

      ctx.strokeStyle = h.burst ? '#e5a328' : '#d4412b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, startA, endA);
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawTrampolines(ctx, sim) {
    for (const tr of sim.world.trampolines) {
      const dip = Math.sin(tr.bounceAnim * Math.PI) * 10;
      const hw = tr.w * 0.5;
      ctx.save();
      // Cobalt iron legs
      ctx.strokeStyle = '#1d3c6a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tr.x - hw + 6, tr.y);
      ctx.lineTo(tr.x - hw - 4, FLOOR_Y + 4);
      ctx.moveTo(tr.x + hw - 6, tr.y);
      ctx.lineTo(tr.x + hw + 4, FLOOR_Y + 4);
      ctx.stroke();

      // Tensioned ochre & vermilion canvas bed
      ctx.strokeStyle = '#1b1815';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tr.x - hw, tr.y);
      ctx.quadraticCurveTo(tr.x, tr.y + dip, tr.x + hw, tr.y);
      ctx.stroke();

      ctx.strokeStyle = '#e5a328';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(tr.x - hw, tr.y);
      ctx.quadraticCurveTo(tr.x, tr.y + dip, tr.x + hw, tr.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawGhost(ctx, sim) {
    const g = sim.getGhostPosition();
    if (!g) return;
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#1d3c6a';
    ctx.beginPath();
    ctx.arc(g.x, g.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 8.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('BEST', g.x, g.y - 17);
    ctx.restore();
  }

  _drawRopeAndAcrobat(ctx, sim) {
    const p = sim.player;

    // 1. Flowing vermilion silk scarf ribbon
    if (p.scarf.length > 2) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < p.scarf.length; i++) {
        const t = 1 - i / p.scarf.length;
        ctx.strokeStyle = `rgba(212, 65, 43, ${t * 0.78})`;
        ctx.lineWidth = Math.max(1.5, 7 * t);
        ctx.beginPath();
        ctx.moveTo(p.scarf[i - 1].x, p.scarf[i - 1].y);
        ctx.lineTo(p.scarf[i].x, p.scarf[i].y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Taut braided trapeze rope when caught
    if (sim.anchor) {
      ctx.save();
      ctx.strokeStyle = '#1b1815';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(sim.anchor.x, sim.anchor.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      ctx.strokeStyle = '#e5a328';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(sim.anchor.x, sim.anchor.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Stylized 1926 Art-Deco Montmartre Acrobat figure
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    if (p.tucking && !sim.anchor) {
      // Compact tucked somersault silhouette
      ctx.fillStyle = '#1d3c6a';
      ctx.strokeStyle = '#1b1815';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#f6eee0';
      ctx.beginPath();
      ctx.arc(5, -5, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // Graceful outstretched acrobat torso, raised arms, and swept legs
      ctx.strokeStyle = '#1b1815';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      // Legs
      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.lineTo(-5, 20);
      ctx.moveTo(0, 7);
      ctx.lineTo(5, 19);
      ctx.stroke();

      // Arms reaching upward toward rope / forward in flight
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(-3, -17);
      ctx.moveTo(0, -4);
      ctx.lineTo(4, -17);
      ctx.stroke();

      // French-cobalt Art-Deco leotard diamond torso
      ctx.fillStyle = '#1d3c6a';
      ctx.strokeStyle = '#1b1815';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(7, 1);
      ctx.lineTo(0, 10);
      ctx.lineTo(-7, 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Gold belt sash
      ctx.strokeStyle = '#e5a328';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-5, 2);
      ctx.lineTo(5, 2);
      ctx.stroke();

      // Head + vermilion headband
      ctx.fillStyle = '#f6eee0';
      ctx.strokeStyle = '#1b1815';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -13, 5.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#d4412b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, -15);
      ctx.lineTo(5, -15);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawParticles(ctx, sim) {
    for (const pt of sim.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.w * 0.5, -pt.h * 0.5, pt.w, pt.h);
      ctx.restore();
    }
  }

  _drawPopups(ctx, sim) {
    for (const pop of sim.popups) {
      const a = Math.min(1, (pop.life / pop.maxLife) * 1.8);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `800 ${Math.round(13 * pop.scale)}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#f6eee0';
      ctx.lineWidth = 4;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }
}
