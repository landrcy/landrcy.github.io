/* ==========================================================================
   offline/pack-asmr.js — 5 Tactile & ASMR Sensory Offline Games
   1. Slime Lab         2. Kinetic Sand Cut     3. Pop-It Zen
   4. Soap Carving      5. Sand Alchemy
   ========================================================================== */

(() => {
  window.LLC_OFFLINE_GAMES = window.LLC_OFFLINE_GAMES || {};
  window.LLC_OFFLINE_ORDER = window.LLC_OFFLINE_ORDER || [];

  function register(id, meta) {
    window.LLC_OFFLINE_GAMES[id] = meta;
    if (!window.LLC_OFFLINE_ORDER.includes(id)) window.LLC_OFFLINE_ORDER.push(id);
  }

  /* ========================================================================
     1. SLIME LAB — Squishy Spring-Physics Stretchy Slime + Swirl Beads
     ======================================================================== */
  register('offline-slime', {
    title: 'Slime Lab',
    sub: 'Squish, stretch & swirl ASMR',
    group: 'asmr',
    accent: '#34d399',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const FLAVORS = [
        { name: 'Mint', c1: '#6ee7b7', c2: '#059669', spec: 'rgba(255,255,255,0.58)', bead: '#fef08a' },
        { name: 'Candy', c1: '#f9a8d4', c2: '#db2777', spec: 'rgba(255,255,255,0.62)', bead: '#bae6fd' },
        { name: 'Mango', c1: '#fde047', c2: '#ea580c', spec: 'rgba(255,255,255,0.55)', bead: '#ffffff' },
        { name: 'Galaxy', c1: '#38bdf8', c2: '#312e81', spec: 'rgba(224,242,254,0.52)', bead: '#fde047' },
        { name: 'Obsidian', c1: '#475569', c2: '#0f172a', spec: 'rgba(255,255,255,0.42)', bead: '#f59e0b' },
      ];
      let flavor = FLAVORS[0];
      let showBeads = true;
      let pokes = 0;

      const N = 40;
      const nodes = [];
      const beads = [];
      const bubbles = [];
      const ripples = [];
      let cx = cv.w / 2, cy = cv.h / 2, baseR = Math.min(cv.w, cv.h) * 0.31;

      function initSlime() {
        cx = cv.w / 2;
        cy = cv.h / 2;
        baseR = Math.min(cv.w, cv.h) * 0.31;
        nodes.length = 0;
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2;
          nodes.push({
            a,
            x: cx + Math.cos(a) * baseR,
            y: cy + Math.sin(a) * baseR,
            vx: 0,
            vy: 0,
          });
        }
        beads.length = 0;
        for (let i = 0; i < 48; i++) {
          const r = Math.sqrt(Math.random()) * baseR * 0.78;
          const a = Math.random() * Math.PI * 2;
          beads.push({
            x: cx + Math.cos(a) * r,
            y: cy + Math.sin(a) * r,
            vx: 0,
            vy: 0,
            sz: 3 + Math.random() * 4.5,
            hue: Math.random(),
          });
        }
        bubbles.length = 0;
        ripples.length = 0;
        api.setStatus('Squish!', 'Poke or drag');
      }
      initSlime();

      let pointer = { active: false, x: 0, y: 0, px: 0, py: 0 };

      function pt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function onDown(e) {
        const p = pt(e);
        pointer = { active: true, x: p.x, y: p.y, px: p.x, py: p.y };
        pokes++;
        api.setScore(pokes, `${pokes} squishes`);
        api.sfx.squish(0.95);
        ripples.push({ x: p.x, y: p.y, r: 8, alpha: 0.7 });
        for (let i = 0; i < 4; i++) {
          bubbles.push({
            x: p.x + (Math.random() - 0.5) * 32,
            y: p.y + (Math.random() - 0.5) * 32,
            r: 4 + Math.random() * 7,
            life: 1,
          });
        }
        // Impulse on nearby nodes
        for (const n of nodes) {
          const dx = n.x - p.x, dy = n.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d < baseR * 0.9) {
            const f = (1 - d / (baseR * 0.9)) * 7;
            n.vx += (dx / (d + 1)) * f;
            n.vy += (dy / (d + 1)) * f;
          }
        }
        if (Math.random() < 0.45) api.sfx.pop(0.9 + Math.random() * 0.4);
      }

      function onMove(e) {
        if (!pointer.active) return;
        const p = pt(e);
        const vx = p.x - pointer.x;
        const vy = p.y - pointer.y;
        const spd = Math.hypot(vx, vy);
        pointer.px = pointer.x;
        pointer.py = pointer.y;
        pointer.x = p.x;
        pointer.y = p.y;

        if (spd > 2) api.sfx.squish(Math.min(1, spd / 24));

        // Stretch perimeter nodes near finger
        const radius = baseR * 0.95;
        for (const n of nodes) {
          const d = Math.hypot(n.x - p.x, n.y - p.y);
          if (d < radius) {
            const w = Math.pow(1 - d / radius, 1.5);
            n.vx += vx * w * 0.65;
            n.vy += vy * w * 0.65;
          }
        }
        // Swirl internal beads
        for (const b of beads) {
          const d = Math.hypot(b.x - p.x, b.y - p.y);
          if (d < baseR * 0.65) {
            const w = 1 - d / (baseR * 0.65);
            b.vx += vx * w * 0.52;
            b.vy += vy * w * 0.52;
          }
        }
        if (spd > 12 && Math.random() < 0.22) {
          bubbles.push({ x: p.x, y: p.y, r: 3 + Math.random() * 5, life: 1 });
          api.sfx.pop(1.0 + Math.random() * 0.5);
        }
      }

      function onUp() {
        pointer.active = false;
      }

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);

      api.setControls([
        ...FLAVORS.map((f, i) => ({
          label: f.name,
          color: f.c1,
          active: i === 0,
          radioGroup: 'slime-flavor',
          onClick: () => { flavor = f; },
        })),
        {
          label: 'Beads',
          active: true,
          onClick: (btn) => {
            showBeads = !showBeads;
            btn.classList.toggle('is-active', showBeads);
          },
        },
      ]);
      api.onReset(initSlime);

      let raf = 0;
      let t = 0;
      function frame() {
        t += 0.025;
        cx = cv.w / 2;
        cy = cv.h / 2;
        baseR = Math.min(cv.w, cv.h) * 0.31;

        // Spring physics
        for (let i = 0; i < N; i++) {
          const n = nodes[i];
          const prev = nodes[(i - 1 + N) % N];
          const next = nodes[(i + 1) % N];
          const tx = cx + Math.cos(n.a) * (baseR + Math.sin(t * 1.4 + i * 0.5) * 2.5);
          const ty = cy + Math.sin(n.a) * (baseR + Math.cos(t * 1.1 + i * 0.4) * 2.5);

          n.vx += (tx - n.x) * 0.045;
          n.vy += (ty - n.y) * 0.045;
          // Neighbor cohesion
          n.vx += ((prev.x + next.x) * 0.5 - n.x) * 0.14;
          n.vy += ((prev.y + next.y) * 0.5 - n.y) * 0.14;

          n.vx *= 0.87;
          n.vy *= 0.87;
          n.x += n.vx;
          n.y += n.vy;
        }

        // Update beads
        for (const b of beads) {
          b.x += b.vx;
          b.y += b.vy;
          b.vx *= 0.91;
          b.vy *= 0.91;
          const dx = b.x - cx, dy = b.y - cy;
          const d = Math.hypot(dx, dy);
          if (d > baseR * 0.82) {
            b.vx -= (dx / d) * (d - baseR * 0.82) * 0.14;
            b.vy -= (dy / d) * (d - baseR * 0.82) * 0.14;
          }
        }

        // Draw studio surface
        ctx.fillStyle = '#0e1017';
        ctx.fillRect(0, 0, cv.w, cv.h);
        const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(cv.w, cv.h) * 0.65);
        bgGrad.addColorStop(0, 'rgba(255,255,255,0.06)');
        bgGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Build smooth closed spline path
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          const p0 = nodes[i];
          const p1 = nodes[(i + 1) % N];
          const mx = (p0.x + p1.x) * 0.5;
          const my = (p0.y + p1.y) * 0.5;
          if (i === 0) {
            const pLast = nodes[N - 1];
            ctx.moveTo((pLast.x + p0.x) * 0.5, (pLast.y + p0.y) * 0.5);
          }
          ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
        }
        ctx.closePath();

        // Soft drop shadow
        ctx.shadowColor = flavor.c2;
        ctx.shadowBlur = 32;
        const sg = ctx.createRadialGradient(cx - baseR * 0.25, cy - baseR * 0.3, baseR * 0.1, cx, cy, baseR * 1.3);
        sg.addColorStop(0, flavor.c1);
        sg.addColorStop(1, flavor.c2);
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Clip inside slime for beads, ripples, and gloss
        ctx.clip();

        if (showBeads) {
          for (const b of beads) {
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.sz, 0, Math.PI * 2);
            ctx.fillStyle = flavor.bead;
            ctx.globalAlpha = 0.72;
            ctx.fill();
            ctx.beginPath();
            ctx.arc(b.x - b.sz * 0.3, b.y - b.sz * 0.3, b.sz * 0.32, 0, Math.PI * 2);
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = 0.85;
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        // Ripples
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          rp.r += 3.2;
          rp.alpha *= 0.92;
          if (rp.alpha < 0.03) { ripples.splice(i, 1); continue; }
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,255,255,${rp.alpha.toFixed(2)})`;
          ctx.lineWidth = 2.5;
          ctx.stroke();
        }

        // Glossy specular highlights
        ctx.beginPath();
        ctx.ellipse(cx - baseR * 0.28, cy - baseR * 0.34, baseR * 0.34, baseR * 0.16, -0.55, 0, Math.PI * 2);
        ctx.fillStyle = flavor.spec;
        ctx.fill();

        ctx.beginPath();
        ctx.ellipse(cx + baseR * 0.36, cy + baseR * 0.32, baseR * 0.14, baseR * 0.06, -0.55, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fill();
        ctx.restore();

        // Surface rim
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Popping bubbles
        for (let i = bubbles.length - 1; i >= 0; i--) {
          const bb = bubbles[i];
          bb.r += 0.45;
          bb.life -= 0.035;
          if (bb.life <= 0) { bubbles.splice(i, 1); continue; }
          ctx.beginPath();
          ctx.arc(bb.x, bb.y, bb.r, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(255,255,255,${bb.life * 0.8})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     2. KINETIC SAND CUT — Slice Layered Sand Blocks Into Crumbling Grains
     ======================================================================== */
  register('offline-sand-cut', {
    title: 'Kinetic Sand Cut',
    sub: 'Slice rainbow sand & crunch',
    group: 'asmr',
    accent: '#fb923c',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;

      const PALETTES = [
        { name: 'Rainbow', cols: ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7'] },
        { name: 'Sunset', cols: ['#9f1239', '#e11d48', '#f97316', '#fbbf24', '#fef08a'] },
        { name: 'Ocean', cols: ['#0c4a6e', '#0284c7', '#38bdf8', '#67e8f9', '#ecfeff'] },
        { name: 'Matcha', cols: ['#14532d', '#16a34a', '#4ade80', '#bbf7d0', '#fef9c3'] },
      ];
      let pal = PALETTES[0];
      let slices = 0;

      // Grid of intact sand cells for the block
      const COLS = 56, ROWS = 34;
      let grid = new Uint8Array(COLS * ROWS);
      const grains = [];
      let blockRect = { x: 0, y: 0, w: 0, h: 0, cell: 5 };

      function computeRect() {
        const bw = Math.min(cv.w * 0.82, 340);
        const cell = bw / COLS;
        const bh = cell * ROWS;
        blockRect = {
          x: (cv.w - bw) / 2,
          y: cv.h * 0.24,
          w: bw,
          h: bh,
          cell,
        };
      }

      function resetBlock() {
        computeRect();
        grid = new Uint8Array(COLS * ROWS);
        for (let r = 0; r < ROWS; r++) {
          const band = Math.min(pal.cols.length - 1, Math.floor((r / ROWS) * pal.cols.length)) + 1;
          for (let c = 0; c < COLS; c++) {
            grid[r * COLS + c] = band;
          }
        }
        grains.length = 0;
        api.setStatus(slices ? `${slices} cuts` : 'Drag to slice', 'Kinetic ASMR');
      }
      resetBlock();

      let knife = { down: false, x: 0, y: 0, px: 0, py: 0, activeCut: false };

      function pt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function carveAt(x, y, vx, vy) {
        const { x: bx, y: by, cell } = blockRect;
        const gc = Math.floor((x - bx) / cell);
        const gr = Math.floor((y - by) / cell);
        let hit = 0;
        const brush = 2;
        for (let dr = -brush; dr <= brush; dr++) {
          for (let dc = -brush; dc <= brush; dc++) {
            const cc = gc + dc, rr = gr + dr;
            if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS) continue;
            const idx = rr * COLS + cc;
            const colIdx = grid[idx];
            if (colIdx > 0) {
              grid[idx] = 0;
              hit++;
              const color = pal.cols[(colIdx - 1) % pal.cols.length];
              for (let k = 0; k < 2; k++) {
                grains.push({
                  x: bx + (cc + Math.random()) * cell,
                  y: by + (rr + Math.random()) * cell,
                  vx: vx * 0.14 + (Math.random() - 0.5) * 2.8,
                  vy: vy * 0.08 - Math.random() * 1.6,
                  sz: 2.2 + Math.random() * 2.4,
                  color,
                  settled: false,
                });
              }
            }
          }
        }

        // Also drop unsupported overhanging slabs cleanly!
        if (hit > 0) {
          api.sfx.crunch(0.85);
          if (!knife.activeCut) {
            knife.activeCut = true;
            slices++;
            api.setScore(slices, `${slices} cuts`);
          }
          // Check right/left thin slices for collapse
          for (let c = 0; c < COLS; c++) {
            let colSolid = 0;
            for (let r = 0; r < ROWS; r++) if (grid[r * COLS + c] > 0) colSolid++;
            if (colSolid > 0 && colSolid < 6) {
              for (let r = 0; r < ROWS; r++) {
                const idx = r * COLS + c;
                if (grid[idx] > 0) {
                  const color = pal.cols[(grid[idx] - 1) % pal.cols.length];
                  grid[idx] = 0;
                  grains.push({
                    x: bx + c * cell,
                    y: by + r * cell,
                    vx: (c < COLS / 2 ? -1 : 1) * (1 + Math.random() * 2),
                    vy: -Math.random(),
                    sz: 2.6 + Math.random() * 2,
                    color,
                    settled: false,
                  });
                }
              }
            }
          }
          if (grains.length > 2600) grains.splice(0, grains.length - 2600);
        }
      }

      function onDown(e) {
        const p = pt(e);
        knife = { down: true, x: p.x, y: p.y, px: p.x, py: p.y, activeCut: false };
        carveAt(p.x, p.y, 0, 2);
      }
      function onMove(e) {
        if (!knife.down) return;
        const p = pt(e);
        const steps = Math.max(1, Math.ceil(Math.hypot(p.x - knife.x, p.y - knife.y) / 4));
        for (let i = 1; i <= steps; i++) {
          const ix = knife.x + ((p.x - knife.x) * i) / steps;
          const iy = knife.y + ((p.y - knife.y) * i) / steps;
          carveAt(ix, iy, p.x - knife.x, p.y - knife.y);
        }
        knife.px = knife.x;
        knife.py = knife.y;
        knife.x = p.x;
        knife.y = p.y;
      }
      function onUp() {
        knife.down = false;
        knife.activeCut = false;
      }

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);

      api.setControls([
        ...PALETTES.map((p, i) => ({
          label: p.name,
          color: p.cols[1],
          active: i === 0,
          radioGroup: 'sand-pal',
          onClick: () => { pal = p; resetBlock(); },
        })),
        { label: 'Fresh Block', onClick: resetBlock },
      ]);
      api.onReset(resetBlock);

      let raf = 0;
      function frame() {
        computeRect();
        const { x: bx, y: by, w: bw, h: bh, cell } = blockRect;
        const floorY = Math.min(cv.h - 24, by + bh + 95);

        // Background + cutting board
        ctx.fillStyle = '#14151c';
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Cutting board tray
        ctx.fillStyle = '#26211c';
        ctx.beginPath();
        ctx.roundRect(bx - 18, by - 14, bw + 36, floorY - by + 30, 18);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.08)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Draw intact sand block with subtle grain texture
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const v = grid[r * COLS + c];
            if (!v) continue;
            ctx.fillStyle = pal.cols[(v - 1) % pal.cols.length];
            ctx.fillRect(bx + c * cell, by + r * cell, cell + 0.6, cell + 0.6);
            if (((r * 7 + c * 13) & 7) === 0) {
              ctx.fillStyle = 'rgba(255,255,255,0.16)';
              ctx.fillRect(bx + c * cell, by + r * cell, cell * 0.5, cell * 0.5);
            }
          }
        }

        // Update & draw falling sand grains
        for (const g of grains) {
          if (!g.settled) {
            g.vy += 0.24;
            g.vx *= 0.985;
            g.x += g.vx;
            g.y += g.vy;
            if (g.y >= floorY - g.sz) {
              g.y = floorY - g.sz - Math.random() * 14;
              g.vx *= 0.35;
              g.vy = 0;
              g.settled = true;
            }
          }
          ctx.fillStyle = g.color;
          ctx.fillRect(g.x, g.y, g.sz, g.sz);
        }

        // Draw gleaming knife blade when dragging
        if (knife.down) {
          ctx.save();
          ctx.translate(knife.x, knife.y);
          ctx.rotate(-0.4);
          const bg = ctx.createLinearGradient(-4, -55, 14, 10);
          bg.addColorStop(0, '#f8fafc');
          bg.addColorStop(0.5, '#cbd5e1');
          bg.addColorStop(1, '#94a3b8');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(0, 12);
          ctx.lineTo(-4, -52);
          ctx.lineTo(10, -44);
          ctx.lineTo(8, 6);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(-3, -84, 12, 34);
          ctx.restore();
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     3. POP-IT ZEN — Silicone Bubble Fidget Board + 30s Speed Rush
     ======================================================================== */
  register('offline-popit', {
    title: 'Pop-It Zen',
    sub: 'Silicone fidget & speed pop',
    group: 'asmr',
    accent: '#f472b6',
    mount(api) {
      const THEMES = [
        { name: 'Rainbow', rows: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7'] },
        { name: 'Pastel', rows: ['#fda4af', '#fdba74', '#fde047', '#86efac', '#93c5fd', '#d8b4fe'] },
        { name: 'Neon', rows: ['#ff2a85', '#ff6b00', '#ffe600', '#00f59b', '#00d2ff', '#9b5dff'] },
        { name: 'Mono', rows: ['#334155', '#475569', '#64748b', '#475569', '#334155', '#1e293b'] },
      ];
      let theme = THEMES[0];
      let mode = 'zen'; // zen | rush
      let popped = new Array(36).fill(false);
      let count = 0;
      let timeLeft = 30;
      let timerId = null;
      let pointerDown = false;

      const wrap = document.createElement('div');
      wrap.className = 'arc-panel-wrap';
      const board = document.createElement('div');
      board.style.cssText =
        'display:grid;grid-template-columns:repeat(6,1fr);gap:10px;padding:16px;border-radius:26px;background:rgba(255,255,255,0.06);border:2px solid rgba(255,255,255,0.12);width:min(92vw,370px);aspect-ratio:1/1;touch-action:none;';
      wrap.appendChild(board);
      api.stage.appendChild(wrap);

      function renderBoard() {
        board.innerHTML = '';
        for (let i = 0; i < 36; i++) {
          const row = Math.floor(i / 6);
          const col = theme.rows[row];
          const b = document.createElement('button');
          b.type = 'button';
          b.dataset.idx = String(i);
          b.style.cssText =
            `appearance:none;border-radius:50%;border:2px solid rgba(0,0,0,0.28);cursor:pointer;transition:transform 0.12s cubic-bezier(.22,1.5,.36,1),box-shadow 0.14s ease,filter 0.14s ease;background:${col};`;
          applyBubbleStyle(b, popped[i]);
          board.appendChild(b);
        }
      }

      function applyBubbleStyle(el, isPopped) {
        if (isPopped) {
          el.style.transform = 'scale(0.86)';
          el.style.boxShadow = 'inset 0 6px 12px rgba(0,0,0,0.55), inset 0 -2px 4px rgba(255,255,255,0.18)';
          el.style.filter = 'brightness(0.74)';
        } else {
          el.style.transform = 'scale(1)';
          el.style.boxShadow = 'inset 0 4px 8px rgba(255,255,255,0.55), inset 0 -5px 8px rgba(0,0,0,0.32), 0 4px 10px rgba(0,0,0,0.3)';
          el.style.filter = 'brightness(1.03)';
        }
      }

      function flipBoard() {
        popped = new Array(36).fill(false);
        renderBoard();
        api.sfx.win();
      }

      function popIndex(idx) {
        if (idx < 0 || idx >= 36 || popped[idx]) return;
        if (mode === 'rush' && timeLeft <= 0) return;
        popped[idx] = true;
        count++;
        const el = board.children[idx];
        if (el) applyBubbleStyle(el, true);
        api.sfx.pop(0.82 + (idx % 6) * 0.08 + Math.floor(idx / 6) * 0.04);

        if (mode === 'rush') {
          api.setScore(count, `${count} · ${timeLeft}s`);
        } else {
          api.setScore(count, `${count} pops`);
        }

        if (popped.every(Boolean)) {
          setTimeout(flipBoard, 220);
        }
      }

      function handlePointer(e) {
        const target = document.elementFromPoint(e.clientX, e.clientY);
        if (target && target.dataset && target.dataset.idx != null) {
          popIndex(Number(target.dataset.idx));
        }
      }

      board.addEventListener('pointerdown', (e) => {
        pointerDown = true;
        handlePointer(e);
      });
      board.addEventListener('pointermove', (e) => {
        if (pointerDown) handlePointer(e);
      });
      window.addEventListener('pointerup', () => { pointerDown = false; });

      function startMode(nextMode) {
        mode = nextMode;
        if (timerId) clearInterval(timerId);
        timerId = null;
        count = 0;
        popped = new Array(36).fill(false);
        renderBoard();
        if (mode === 'rush') {
          timeLeft = 30;
          api.setStatus('0 · 30s', `Best ${api.getBest()}`);
          timerId = setInterval(() => {
            timeLeft--;
            if (timeLeft <= 0) {
              clearInterval(timerId);
              timerId = null;
              api.setScore(count, `Done: ${count}`);
              api.sfx.win();
            } else {
              api.setStatus(`${count} · ${timeLeft}s`, `Best ${api.getBest()}`);
            }
          }, 1000);
        } else {
          api.setStatus('Free Pop', 'Swipe across!');
        }
      }

      api.setControls([
        { label: 'Free Pop', active: true, radioGroup: 'pop-mode', onClick: () => startMode('zen') },
        { label: '30s Rush', radioGroup: 'pop-mode', onClick: () => startMode('rush') },
        ...THEMES.map((t, i) => ({
          label: t.name,
          color: t.rows[0],
          active: i === 0,
          radioGroup: 'pop-theme',
          onClick: () => { theme = t; renderBoard(); },
        })),
      ]);
      api.onReset(() => startMode(mode));
      startMode('zen');

      return () => {
        if (timerId) clearInterval(timerId);
      };
    },
  });

  /* ========================================================================
     4. SOAP CARVING — Peel Curly Pastel Soap Ribbons
     ======================================================================== */
  register('offline-soap', {
    title: 'Soap Carving',
    sub: 'Peel curly ASMR ribbons',
    group: 'asmr',
    accent: '#c084fc',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const BARS = [
        { name: 'Lavender', layers: ['#f3e8ff', '#d8b4fe', '#a855f7', '#6b21a8'] },
        { name: 'Rose', layers: ['#ffe4e6', '#fda4af', '#f43f5e', '#9f1239'] },
        { name: 'Mint', layers: ['#d1fae5', '#6ee7b7', '#10b981', '#047857'] },
        { name: 'Honey', layers: ['#fef9c3', '#fde047', '#f59e0b', '#b45309'] },
      ];
      let bar = BARS[0];
      const COLS = 28, ROWS = 40;
      let depths = new Uint8Array(COLS * ROWS); // 0..3 layers remaining
      const curls = [];
      let peeled = 0;
      let rect = { x: 0, y: 0, w: 0, h: 0, cw: 8, ch: 8 };

      function calcRect() {
        const bw = Math.min(cv.w * 0.68, 250);
        const bh = Math.min(cv.h * 0.66, 360);
        rect = { x: (cv.w - bw) / 2, y: (cv.h - bh) / 2 - 8, w: bw, h: bh, cw: bw / COLS, ch: bh / ROWS };
      }

      function newBar() {
        calcRect();
        depths.fill(3);
        curls.length = 0;
        api.setStatus(peeled ? `${peeled} curls` : 'Drag to carve', 'Peel layers');
      }
      newBar();

      let drag = { down: false, x: 0, y: 0 };
      function pt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function carve(x, y, vx, vy) {
        const c = Math.floor((x - rect.x) / rect.cw);
        const r = Math.floor((y - rect.y) / rect.ch);
        let shaved = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const cc = c + dc, rr = r + dr;
            if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS) continue;
            const idx = rr * COLS + cc;
            if (depths[idx] > 0) {
              const col = bar.layers[3 - depths[idx]];
              depths[idx]--;
              shaved++;
              if (Math.random() < 0.65) {
                curls.push({
                  x: rect.x + (cc + 0.5) * rect.cw,
                  y: rect.y + (rr + 0.5) * rect.ch,
                  vx: vx * 0.16 + (Math.random() - 0.5) * 2.5,
                  vy: vy * 0.12 - 1.5 - Math.random() * 2,
                  rot: Math.random() * Math.PI * 2,
                  vrot: (Math.random() - 0.5) * 0.25,
                  r: 5 + Math.random() * 5,
                  color: col,
                  life: 1,
                });
              }
            }
          }
        }
        if (shaved > 0) {
          peeled += shaved;
          api.setScore(peeled, `${peeled} curls`);
          api.sfx.crunch(0.75);
        }
      }

      function onDown(e) {
        const p = pt(e);
        drag = { down: true, x: p.x, y: p.y };
        carve(p.x, p.y, 0, 2);
      }
      function onMove(e) {
        if (!drag.down) return;
        const p = pt(e);
        carve(p.x, p.y, p.x - drag.x, p.y - drag.y);
        drag.x = p.x;
        drag.y = p.y;
      }
      function onUp() { drag.down = false; }

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);

      api.setControls([
        ...BARS.map((b, i) => ({
          label: b.name,
          color: b.layers[1],
          active: i === 0,
          radioGroup: 'soap-bar',
          onClick: () => { bar = b; newBar(); },
        })),
        { label: 'New Bar', onClick: newBar },
      ]);
      api.onReset(newBar);

      let raf = 0;
      function frame() {
        calcRect();
        ctx.fillStyle = '#12131a';
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Soap dish shadow
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.roundRect(rect.x + 8, rect.y + 12, rect.w, rect.h, 24);
        ctx.fill();

        // Clip rounded soap silhouette
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 24);
        ctx.clip();

        ctx.fillStyle = '#1f2330';
        ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const d = depths[r * COLS + c];
            if (d === 0) continue;
            ctx.fillStyle = bar.layers[3 - d];
            ctx.fillRect(rect.x + c * rect.cw, rect.y + r * rect.ch, rect.cw + 0.6, rect.ch + 0.6);
          }
        }

        // Crisp scored soap cube lines
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        for (let r = 4; r < ROWS; r += 4) {
          ctx.beginPath();
          ctx.moveTo(rect.x, rect.y + r * rect.ch);
          ctx.lineTo(rect.x + rect.w, rect.y + r * rect.ch);
          ctx.stroke();
        }
        ctx.restore();

        // Update & draw spiral soap curls
        for (let i = curls.length - 1; i >= 0; i--) {
          const s = curls[i];
          s.vy += 0.22;
          s.x += s.vx;
          s.y += s.vy;
          s.rot += s.vrot;
          s.life -= 0.011;
          if (s.y > cv.h + 30 || s.life <= 0) { curls.splice(i, 1); continue; }
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rot);
          ctx.globalAlpha = Math.min(1, s.life * 2);
          ctx.strokeStyle = s.color;
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(0, 0, s.r, 0, Math.PI * 1.45);
          ctx.stroke();
          ctx.restore();
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     5. SAND ALCHEMY — Offline Falling-Sand & Elements Toy
     ======================================================================== */
  register('offline-sand-box', {
    title: 'Sand Alchemy',
    sub: 'Falling sand, fire, water & lava',
    group: 'asmr',
    accent: '#eab308',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      // 0 empty, 1 sand, 2 water, 3 wood, 4 fire, 5 lava, 6 acid, 7 plant, 8 stone
      const EL = [
        { id: 1, name: 'Sand', col: '#eab308' },
        { id: 2, name: 'Water', col: '#38bdf8' },
        { id: 4, name: 'Fire', col: '#f97316' },
        { id: 3, name: 'Wood', col: '#92400e' },
        { id: 5, name: 'Lava', col: '#ef4444' },
        { id: 7, name: 'Plant', col: '#22c55e' },
        { id: 6, name: 'Acid', col: '#a3e635' },
        { id: 0, name: 'Erase', col: '#64748b' },
      ];
      const COLORS = {
        1: ['#facc15', '#eab308', '#d97706'],
        2: ['#38bdf8', '#0ea5e9', '#7dd3fc'],
        3: ['#78350f', '#92400e', '#b45309'],
        4: ['#fb923c', '#f97316', '#fde047'],
        5: ['#ef4444', '#dc2626', '#f97316'],
        6: ['#a3e635', '#84cc16', '#bef264'],
        7: ['#22c55e', '#16a34a', '#4ade80'],
        8: ['#64748b', '#475569', '#94a3b8'],
      };

      let curEl = 1;
      const W = 96, H = 136;
      let cells = new Uint8Array(W * H);
      let shade = new Uint8Array(W * H);

      function clearGrid() {
        cells.fill(0);
        // Starter wooden bowl
        for (let x = 22; x <= 74; x++) {
          cells[105 * W + x] = 3;
          cells[106 * W + x] = 3;
        }
        api.setStatus('Sandbox', 'Draw elements');
      }
      clearGrid();

      let drawing = false;
      function paintAt(e) {
        const r = canvas.getBoundingClientRect();
        const gx = Math.floor(((e.clientX - r.left) / r.width) * W);
        const gy = Math.floor(((e.clientY - r.top) / r.height) * H);
        const rad = curEl === 0 ? 5 : 3;
        for (let dy = -rad; dy <= rad; dy++) {
          for (let dx = -rad; dx <= rad; dx++) {
            if (dx * dx + dy * dy > rad * rad) continue;
            const x = gx + dx, y = gy + dy;
            if (x < 0 || x >= W || y < 0 || y >= H) continue;
            if (curEl === 0 || cells[y * W + x] === 0 || curEl === 4 || curEl === 6) {
              cells[y * W + x] = curEl;
              shade[y * W + x] = Math.floor(Math.random() * 3);
            }
          }
        }
        if (curEl === 1) api.sfx.crunch(0.45);
        else if (curEl === 2) api.sfx.squish(0.4);
      }

      canvas.addEventListener('pointerdown', (e) => { drawing = true; paintAt(e); });
      window.addEventListener('pointermove', (e) => { if (drawing) paintAt(e); });
      window.addEventListener('pointerup', () => { drawing = false; });

      api.setControls([
        ...EL.map((el, i) => ({
          label: el.name,
          color: el.col,
          active: i === 0,
          radioGroup: 'alch-el',
          onClick: () => { curEl = el.id; },
        })),
        { label: 'Clear', onClick: clearGrid },
      ]);
      api.onReset(clearGrid);

      function swap(a, b) {
        const t = cells[a]; cells[a] = cells[b]; cells[b] = t;
        const s = shade[a]; shade[a] = shade[b]; shade[b] = s;
      }

      function stepSim() {
        for (let y = H - 2; y >= 0; y--) {
          const dir = (y & 1) ? 1 : -1;
          for (let i = 0; i < W; i++) {
            const x = dir === 1 ? i : W - 1 - i;
            const idx = y * W + x;
            const v = cells[idx];
            if (v === 0 || v === 3 || v === 8) continue;

            const below = (y + 1) * W + x;
            const bl = x > 0 ? (y + 1) * W + (x - 1) : -1;
            const br = x < W - 1 ? (y + 1) * W + (x + 1) : -1;

            if (v === 1) { // Sand
              if (cells[below] === 0 || cells[below] === 2) swap(idx, below);
              else if (bl >= 0 && (cells[bl] === 0 || cells[bl] === 2)) swap(idx, bl);
              else if (br >= 0 && (cells[br] === 0 || cells[br] === 2)) swap(idx, br);
            } else if (v === 2 || v === 5 || v === 6) { // Liquids: water, lava, acid
              if (v === 5) { // Lava + water -> stone
                const nbs = [below, idx - 1, idx + 1, idx - W];
                for (const nb of nbs) {
                  if (nb >= 0 && nb < W * H && cells[nb] === 2) {
                    cells[nb] = 8; cells[idx] = 8; break;
                  }
                  if (nb >= 0 && nb < W * H && (cells[nb] === 3 || cells[nb] === 7) && Math.random() < 0.08) {
                    cells[nb] = 4;
                  }
                }
              }
              if (v === 6) { // Acid melts non-empty solids
                if (cells[below] === 3 || cells[below] === 8 || cells[below] === 7 || cells[below] === 1) {
                  if (Math.random() < 0.2) { cells[below] = 0; cells[idx] = 0; continue; }
                }
              }
              if (cells[below] === 0) swap(idx, below);
              else if (bl >= 0 && cells[bl] === 0) swap(idx, bl);
              else if (br >= 0 && cells[br] === 0) swap(idx, br);
              else {
                const side = Math.random() < 0.5 ? idx - 1 : idx + 1;
                if (side >= y * W && side < (y + 1) * W && cells[side] === 0) swap(idx, side);
              }
            } else if (v === 4) { // Fire rises & burns
              if (Math.random() < 0.14) { cells[idx] = 0; continue; }
              const up = (y - 1) * W + x + (Math.random() < 0.33 ? -1 : Math.random() < 0.5 ? 1 : 0);
              if (up >= 0 && up < W * H && cells[up] === 0) swap(idx, up);
              const nbs = [idx - 1, idx + 1, idx - W, below];
              for (const nb of nbs) {
                if (nb >= 0 && nb < W * H) {
                  if (cells[nb] === 2) { cells[idx] = 0; break; }
                  if ((cells[nb] === 3 || cells[nb] === 7) && Math.random() < 0.1) cells[nb] = 4;
                }
              }
            } else if (v === 7) { // Plant grows if near water
              const nbs = [idx - 1, idx + 1, idx - W, below];
              for (const nb of nbs) {
                if (nb >= 0 && nb < W * H && cells[nb] === 2 && Math.random() < 0.04) {
                  cells[nb] = 7;
                }
              }
            }
          }
        }
      }

      let raf = 0;
      function frame() {
        stepSim();
        const cw = cv.w / W;
        const ch = cv.h / H;
        ctx.fillStyle = '#0d0f15';
        ctx.fillRect(0, 0, cv.w, cv.h);

        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const v = cells[y * W + x];
            if (!v) continue;
            ctx.fillStyle = COLORS[v][shade[y * W + x] % 3];
            ctx.fillRect(x * cw, y * ch, cw + 0.6, ch + 0.6);
          }
        }
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        cv.destroy();
      };
    },
  });
})();
