/* ==========================================================================
   offline/engine.js — Shared Game Feel, Juice, Particles & Persistence Core
   Provides camera screen-shake, hitstop freeze frames, pooled particles,
   floating animated popups, per-game localStorage saves, and visual helpers.
   ========================================================================== */

(() => {
  window.LLC_OFFLINE_GAMES = window.LLC_OFFLINE_GAMES || {};
  window.LLC_OFFLINE_ORDER = window.LLC_OFFLINE_ORDER || [];

  function register(id, meta) {
    window.LLC_OFFLINE_GAMES[id] = meta;
    if (!window.LLC_OFFLINE_ORDER.includes(id)) window.LLC_OFFLINE_ORDER.push(id);
  }

  function createJuice() {
    const particles = [];
    const popups = [];
    let shakeMag = 0;
    let shakeDecay = 0.86;
    let hitstopMs = 0;
    let flashAlpha = 0;
    let flashCol = '#ffffff';

    return {
      shake(mag = 6, decay = 0.85) {
        shakeMag = Math.max(shakeMag, mag);
        shakeDecay = decay;
      },
      hitstop(ms = 55) {
        hitstopMs = Math.max(hitstopMs, ms);
      },
      flash(col = '#ffffff', alpha = 0.25) {
        flashCol = col;
        flashAlpha = Math.max(flashAlpha, alpha);
      },
      burst(x, y, col, count = 14, opts = {}) {
        const speed = opts.speed || 4.8;
        const grav = opts.grav != null ? opts.grav : 0.16;
        const size = opts.size || 4;
        const shape = opts.shape || 'circle';
        for (let i = 0; i < count; i++) {
          const a = opts.angle != null
            ? opts.angle + (Math.random() - 0.5) * (opts.spread || 1.2)
            : Math.random() * Math.PI * 2;
          const s = (0.35 + Math.random() * 0.85) * speed;
          particles.push({
            x,
            y,
            vx: Math.cos(a) * s,
            vy: Math.sin(a) * s + (opts.vyBias || 0),
            grav,
            sz: size * (0.6 + Math.random() * 0.7),
            col: Array.isArray(col) ? col[i % col.length] : col,
            life: 1,
            decay: opts.decay || (0.022 + Math.random() * 0.02),
            shape,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.25,
          });
        }
        if (particles.length > 420) particles.splice(0, particles.length - 420);
      },
      popup(x, y, text, col = '#ffffff', size = 18) {
        popups.push({ x, y, vy: -1.6, text, col, size, life: 1, scale: 1.35 });
        if (popups.length > 24) popups.shift();
      },
      step(dtMs) {
        if (shakeMag > 0.15) shakeMag *= shakeDecay;
        else shakeMag = 0;
        if (flashAlpha > 0.008) flashAlpha *= 0.86;
        else flashAlpha = 0;

        for (let i = particles.length - 1; i >= 0; i--) {
          const p = particles[i];
          p.vy += p.grav;
          p.vx *= 0.985;
          p.x += p.vx;
          p.y += p.vy;
          p.rot += p.vrot;
          p.life -= p.decay;
          if (p.life <= 0) particles.splice(i, 1);
        }
        for (let i = popups.length - 1; i >= 0; i--) {
          const f = popups[i];
          f.y += f.vy;
          f.vy *= 0.94;
          f.scale += (1 - f.scale) * 0.2;
          f.life -= 0.024;
          if (f.life <= 0) popups.splice(i, 1);
        }

        if (hitstopMs > 0) {
          hitstopMs = Math.max(0, hitstopMs - dtMs);
          return true; // frozen frame
        }
        return false;
      },
      applyCamera(ctx) {
        if (shakeMag > 0.15) {
          const ox = (Math.random() - 0.5) * 2 * shakeMag;
          const oy = (Math.random() - 0.5) * 2 * shakeMag;
          ctx.translate(ox, oy);
        }
      },
      drawFX(ctx, w, h) {
        for (const p of particles) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
          ctx.fillStyle = p.col;
          ctx.translate(p.x, p.y);
          if (p.shape === 'rect') {
            ctx.rotate(p.rot);
            ctx.fillRect(-p.sz * 0.6, -p.sz * 0.6, p.sz * 1.2, p.sz * 1.2);
          } else if (p.shape === 'ring') {
            ctx.strokeStyle = p.col;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(0, 0, p.sz * (2.5 - p.life * 1.5), 0, Math.PI * 2);
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, p.sz * Math.max(0.3, p.life), 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }
        for (const f of popups) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.4));
          ctx.translate(f.x, f.y);
          ctx.scale(f.scale, f.scale);
          ctx.font = `800 ${f.size}px -apple-system, BlinkMacSystemFont, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = 4;
          ctx.strokeStyle = 'rgba(0,0,0,0.65)';
          ctx.strokeText(f.text, 0, 0);
          ctx.fillStyle = f.col;
          ctx.fillText(f.text, 0, 0);
          ctx.restore();
        }
        if (flashAlpha > 0.01 && w && h) {
          ctx.save();
          ctx.globalAlpha = flashAlpha;
          ctx.fillStyle = flashCol;
          ctx.fillRect(0, 0, w, h);
          ctx.restore();
        }
      },
    };
  }

  function loadSave(key, fallback) {
    try {
      const raw = localStorage.getItem('llc-oa-save-' + key);
      if (!raw) return typeof fallback === 'function' ? fallback() : JSON.parse(JSON.stringify(fallback));
      return { ...(typeof fallback === 'function' ? fallback() : fallback), ...JSON.parse(raw) };
    } catch (_) {
      return typeof fallback === 'function' ? fallback() : JSON.parse(JSON.stringify(fallback));
    }
  }

  function writeSave(key, data) {
    try {
      localStorage.setItem('llc-oa-save-' + key, JSON.stringify(data));
    } catch (_) {}
  }

  // Generate subtle cached noise grain pattern for tactile matte surfaces
  function makeGrainPattern(ctx, alpha = 0.04) {
    const c = document.createElement('canvas');
    c.width = 96; c.height = 96;
    const g = c.getContext('2d');
    const img = g.createImageData(96, 96);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 0;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v;
      img.data[i + 3] = Math.floor(Math.random() * 255 * alpha);
    }
    g.putImageData(img, 0, 0);
    return ctx.createPattern(c, 'repeat');
  }

  window.ArcEngine = {
    register,
    createJuice,
    loadSave,
    writeSave,
    makeGrainPattern,
  };
})();
