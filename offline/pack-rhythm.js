/* ==========================================================================
   offline/pack-rhythm.js — 5 Rhythm, Timing & Reflex Offline Games
   6. Rhythm Tiles      7. Stack Tower          8. Slice Storm
   9. Orbital Tap      10. Color Switch Dash
   ========================================================================== */

(() => {
  window.LLC_OFFLINE_GAMES = window.LLC_OFFLINE_GAMES || {};
  window.LLC_OFFLINE_ORDER = window.LLC_OFFLINE_ORDER || [];

  function register(id, meta) {
    window.LLC_OFFLINE_GAMES[id] = meta;
    if (!window.LLC_OFFLINE_ORDER.includes(id)) window.LLC_OFFLINE_ORDER.push(id);
  }

  /* ========================================================================
     6. RHYTHM TILES — 4-Lane Piano & Neon Beat Tiles
     ======================================================================== */
  register('offline-rhythm-tiles', {
    title: 'Rhythm Tiles',
    sub: '4-lane synth & piano beat tap',
    group: 'rhythm',
    accent: '#38bdf8',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;

      const TRACKS = [
        { name: 'Chill Piano', speed: 290, wave: 'triangle', notes: [60, 64, 67, 72, 71, 67, 64, 62, 65, 69, 72, 74, 72, 69, 67, 64], col: '#38bdf8' },
        { name: 'Arcade Pulse', speed: 350, wave: 'square', notes: [64, 67, 71, 76, 74, 71, 67, 64, 62, 66, 69, 74, 72, 69, 66, 62], col: '#f472b6' },
        { name: 'Lo-Fi Drift', speed: 270, wave: 'sine', notes: [57, 60, 64, 67, 69, 67, 64, 60, 53, 57, 60, 64, 65, 64, 60, 57], col: '#a78bfa' },
        { name: 'Hyper Rush', speed: 430, wave: 'sawtooth', notes: [69, 72, 76, 81, 79, 76, 72, 69, 65, 69, 72, 77, 76, 72, 69, 64], col: '#facc15' },
      ];
      let track = TRACKS[0];
      let tiles = [];
      let flashes = [0, 0, 0, 0];
      let bursts = [];
      let score = 0;
      let combo = 0;
      let lives = 3;
      let noteIdx = 0;
      let running = true;
      let spawnTimer = 0;
      let speedBoost = 0;
      let lastLane = -1;
      let judgeText = '';
      let judgeAlpha = 0;

      function reset() {
        tiles = [];
        bursts = [];
        flashes = [0, 0, 0, 0];
        score = 0;
        combo = 0;
        lives = 3;
        noteIdx = 0;
        running = true;
        spawnTimer = 0;
        speedBoost = 0;
        judgeText = 'TAP TILES IN ZONE';
        judgeAlpha = 1;
        api.setScore(0, '0');
        // Pre-seed 3 tiles nicely spaced
        for (let i = 0; i < 3; i++) {
          spawnTile(-110 - i * 145);
        }
      }

      function spawnTile(startY) {
        let lane = Math.floor(Math.random() * 4);
        if (lane === lastLane && Math.random() < 0.75) lane = (lane + 1 + Math.floor(Math.random() * 3)) % 4;
        lastLane = lane;
        const midi = track.notes[noteIdx % track.notes.length];
        noteIdx++;
        tiles.push({
          lane,
          y: startY,
          h: 108,
          midi,
          hit: false,
          missed: false,
        });
      }

      function hitLane(lane) {
        if (!running) { reset(); return; }
        flashes[lane] = 1;
        const hitLine = cv.h * 0.8;

        // Find closest unhit tile in this lane
        let bestTile = null;
        let bestDist = Infinity;
        for (const t of tiles) {
          if (t.lane !== lane || t.hit || t.missed) continue;
          const center = t.y + t.h * 0.5;
          const dist = Math.abs(center - hitLine);
          if (dist < bestDist) {
            bestDist = dist;
            bestTile = t;
          }
        }

        if (bestTile && bestDist < 96) {
          bestTile.hit = true;
          const perfect = bestDist < 42;
          combo++;
          const pts = (perfect ? 20 : 10) + Math.min(30, combo * 2);
          score += pts;
          speedBoost = Math.min(220, score * 0.045);
          judgeText = perfect ? `PERFECT ${combo > 2 ? combo + 'x' : ''}` : 'GREAT';
          judgeAlpha = 1;
          api.sfx.note(bestTile.midi, 0.34, track.wave, 0.22);
          api.setScore(score, String(score));
          const lx = (lane + 0.5) * (cv.w / 4);
          bursts.push({ x: lx, y: hitLine, r: 10, alpha: 1 });
        } else {
          combo = 0;
          lives--;
          judgeText = 'MISS';
          judgeAlpha = 1;
          api.sfx.fail();
          if (lives <= 0) {
            running = false;
            api.setScore(score, `Score ${score}`);
          }
        }
      }

      function onDown(e) {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left;
        const lane = Math.max(0, Math.min(3, Math.floor((x / r.width) * 4)));
        hitLane(lane);
      }

      function onKey(e) {
        const map = { d: 0, f: 1, j: 2, k: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
        if (map[e.key] != null) hitLane(map[e.key]);
      }

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('keydown', onKey);

      api.setControls(
        TRACKS.map((tr, i) => ({
          label: tr.name,
          color: tr.col,
          active: i === 0,
          radioGroup: 'rhythm-track',
          onClick: () => { track = tr; reset(); },
        }))
      );
      api.onReset(reset);
      reset();

      let raf = 0;
      let lastT = performance.now();
      function frame(now) {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;

        const w = cv.w, h = cv.h;
        const laneW = w / 4;
        const hitLine = h * 0.8;
        const curSpeed = track.speed + speedBoost;

        if (running) {
          spawnTimer += dt * curSpeed;
          if (spawnTimer >= 142) {
            spawnTimer -= 142;
            spawnTile(-115);
          }

          for (let i = tiles.length - 1; i >= 0; i--) {
            const t = tiles[i];
            t.y += curSpeed * dt;
            if (!t.hit && !t.missed && t.y > hitLine + 65) {
              t.missed = true;
              combo = 0;
              lives--;
              judgeText = 'MISSED';
              judgeAlpha = 1;
              api.sfx.fail();
              if (lives <= 0) {
                running = false;
                api.setScore(score, `Score ${score}`);
              }
            }
            if (t.y > h + 60 || t.hit) {
              if (t.hit || t.y > h + 60) tiles.splice(i, 1);
            }
          }
        }

        // Background
        ctx.fillStyle = '#0a0b10';
        ctx.fillRect(0, 0, w, h);

        // Lane dividers + tap glow
        for (let i = 0; i < 4; i++) {
          if (flashes[i] > 0.01) {
            const lg = ctx.createLinearGradient(0, hitLine - 160, 0, h);
            lg.addColorStop(0, 'rgba(255,255,255,0)');
            lg.addColorStop(1, track.col + '44');
            ctx.fillStyle = lg;
            ctx.fillRect(i * laneW, hitLine - 160, laneW, h - hitLine + 160);
            flashes[i] *= 0.86;
          }
          if (i > 0) {
            ctx.strokeStyle = 'rgba(255,255,255,0.08)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(i * laneW, 0);
            ctx.lineTo(i * laneW, h);
            ctx.stroke();
          }
        }

        // Hit zone bar
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(0, hitLine - 34, w, 68);
        ctx.strokeStyle = track.col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, hitLine);
        ctx.lineTo(w, hitLine);
        ctx.stroke();

        // Tiles
        for (const t of tiles) {
          const x = t.lane * laneW + 7;
          const tw = laneW - 14;
          const tg = ctx.createLinearGradient(x, t.y, x, t.y + t.h);
          tg.addColorStop(0, '#ffffff');
          tg.addColorStop(0.25, track.col);
          tg.addColorStop(1, '#1e293b');
          ctx.fillStyle = t.missed ? '#ef4444' : tg;
          ctx.beginPath();
          ctx.roundRect(x, t.y, tw, t.h, 14);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.45)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }

        // Bursts
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.r += 4.5;
          b.alpha *= 0.86;
          if (b.alpha < 0.04) { bursts.splice(i, 1); continue; }
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.strokeStyle = track.col;
          ctx.globalAlpha = b.alpha;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Lives hearts top-left
        ctx.font = '700 14px -apple-system, sans-serif';
        ctx.fillStyle = '#f43f5e';
        ctx.textAlign = 'left';
        ctx.fillText('●'.repeat(Math.max(0, lives)) + '○'.repeat(Math.max(0, 3 - lives)), 14, 28);

        // Judge text
        if (judgeAlpha > 0.02) {
          ctx.save();
          ctx.globalAlpha = judgeAlpha;
          ctx.font = '800 20px -apple-system, sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(judgeText, w / 2, hitLine - 56);
          ctx.restore();
          judgeAlpha *= 0.94;
        }

        // Game Over overlay
        if (!running) {
          ctx.fillStyle = 'rgba(10,11,16,0.78)';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.font = '800 32px -apple-system, sans-serif';
          ctx.fillText(`Score ${score}`, w / 2, h / 2 - 14);
          ctx.font = '500 15px -apple-system, sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.fillText('Tap anywhere to play again', w / 2, h / 2 + 24);
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('keydown', onKey);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     7. STACK TOWER — Precision Slicing Gradient Block Stacker
     ======================================================================== */
  register('offline-stack', {
    title: 'Stack Tower',
    sub: 'Drop & slice glowing blocks',
    group: 'rhythm',
    accent: '#fb7185',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const BH = 28;
      let stack = [];
      let debris = [];
      let active = null;
      let dir = 1;
      let score = 0;
      let streak = 0;
      let over = false;
      let camY = 0;
      let hue = 190;
      let perfectFlash = 0;

      function spawnActive() {
        const top = stack[stack.length - 1];
        hue = (hue + 14) % 360;
        const speed = Math.min(340, 155 + score * 6.5);
        active = {
          x: dir > 0 ? -top.w + 16 : cv.w - 16,
          y: top.y - BH,
          w: top.w,
          hue,
          speed,
        };
      }

      function reset() {
        score = 0;
        streak = 0;
        over = false;
        debris = [];
        hue = Math.floor(Math.random() * 360);
        const startW = Math.min(cv.w * 0.56, 210);
        const baseY = cv.h * 0.72;
        stack = [{ x: (cv.w - startW) / 2, y: baseY, w: startW, hue }];
        camY = 0;
        dir = 1;
        spawnActive();
        api.setScore(0, '0');
      }

      function drop() {
        if (over) { reset(); return; }
        const top = stack[stack.length - 1];
        const diff = active.x - top.x;

        if (Math.abs(diff) <= 7) {
          // Perfect alignment!
          active.x = top.x;
          streak++;
          if (streak >= 4) active.w = Math.min(cv.w * 0.65, active.w + 8);
          stack.push({ x: active.x, y: active.y, w: active.w, hue: active.hue });
          perfectFlash = 1;
          score++;
          api.sfx.score(streak);
          api.setScore(score, String(score));
          dir *= -1;
          spawnActive();
          return;
        }

        const overlapLeft = Math.max(active.x, top.x);
        const overlapRight = Math.min(active.x + active.w, top.x + top.w);
        const overlapW = overlapRight - overlapLeft;

        if (overlapW <= 4) {
          debris.push({ x: active.x, y: active.y, w: active.w, hue: active.hue, vy: 0, vx: dir * 1.5 });
          over = true;
          api.sfx.fail();
          return;
        }

        streak = 0;
        // Cut off overhang
        const cutW = active.w - overlapW;
        const cutX = diff > 0 ? overlapRight : active.x;
        debris.push({ x: cutX, y: active.y, w: cutW, hue: active.hue, vy: -1.5, vx: diff > 0 ? 2.2 : -2.2 });

        stack.push({ x: overlapLeft, y: active.y, w: overlapW, hue: active.hue });
        score++;
        api.sfx.score(score % 8);
        api.setScore(score, String(score));
        dir *= -1;
        spawnActive();
      }

      canvas.addEventListener('pointerdown', drop);
      api.onReset(reset);
      reset();

      let raf = 0;
      let lastT = performance.now();
      function frame(now) {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;

        if (!over && active) {
          active.x += dir * active.speed * dt;
          if (dir > 0 && active.x + active.w > cv.w - 10) dir = -1;
          else if (dir < 0 && active.x < 10) dir = 1;
        }

        const targetCam = Math.max(0, (stack.length - 5) * BH);
        camY += (targetCam - camY) * 0.12;

        ctx.fillStyle = '#0d0f16';
        ctx.fillRect(0, 0, cv.w, cv.h);

        ctx.save();
        ctx.translate(0, camY);

        for (const b of stack) {
          ctx.fillStyle = `hsl(${b.hue}, 78%, 58%)`;
          ctx.beginPath();
          ctx.roundRect(b.x, b.y, b.w, BH - 2, 5);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, 5);
        }

        if (!over && active) {
          ctx.fillStyle = `hsl(${active.hue}, 82%, 64%)`;
          ctx.beginPath();
          ctx.roundRect(active.x, active.y, active.w, BH - 2, 5);
          ctx.fill();
        }

        for (let i = debris.length - 1; i >= 0; i--) {
          const d = debris[i];
          d.vy += 0.45;
          d.x += d.vx;
          d.y += d.vy;
          ctx.fillStyle = `hsla(${d.hue}, 78%, 58%, 0.72)`;
          ctx.fillRect(d.x, d.y, d.w, BH - 2);
          if (d.y - camY > cv.h + 100) debris.splice(i, 1);
        }

        if (perfectFlash > 0.03) {
          const top = stack[stack.length - 1];
          ctx.strokeStyle = `rgba(255,255,255,${perfectFlash})`;
          ctx.lineWidth = 3;
          ctx.strokeRect(top.x - 4, top.y - 4, top.w + 8, BH + 6);
          perfectFlash *= 0.88;
        }
        ctx.restore();

        // Big subtle score backdrop
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.textAlign = 'center';
        ctx.font = '800 54px -apple-system, sans-serif';
        ctx.fillText(String(score), cv.w / 2, 74);

        if (over) {
          ctx.fillStyle = 'rgba(13,15,22,0.72)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 32px -apple-system, sans-serif';
          ctx.fillText(`Height: ${score}`, cv.w / 2, cv.h / 2 - 12);
          ctx.font = '500 15px -apple-system, sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.fillText('Tap to stack again', cv.w / 2, cv.h / 2 + 22);
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', drop);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     8. SLICE STORM — Touch Katana Arcade Slicer
     ======================================================================== */
  register('offline-slice', {
    title: 'Slice Storm',
    sub: 'Swipe glowing gems, dodge bombs',
    group: 'rhythm',
    accent: '#22d3ee',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const COLORS = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
      let targets = [];
      let halves = [];
      let sparks = [];
      let trail = [];
      let score = 0;
      let lives = 3;
      let over = false;
      let spawnT = 0;
      let swiping = false;

      function reset() {
        targets = [];
        halves = [];
        sparks = [];
        trail = [];
        score = 0;
        lives = 3;
        over = false;
        spawnT = 0;
        api.setScore(0, '0');
      }

      function spawnWave() {
        const count = 1 + Math.floor(Math.random() * 3);
        for (let i = 0; i < count; i++) {
          const isBomb = Math.random() < 0.16 && score > 3;
          const x = 44 + Math.random() * (cv.w - 88);
          const vx = (cv.w / 2 - x) * (0.008 + Math.random() * 0.012);
          const vy = -(Math.sqrt(cv.h * 0.44) + 2.4 + Math.random() * 2.4);
          targets.push({
            x,
            y: cv.h + 32,
            vx,
            vy,
            r: isBomb ? 24 : 24 + Math.random() * 10,
            color: isBomb ? '#1f2937' : COLORS[Math.floor(Math.random() * COLORS.length)],
            bomb: isBomb,
            sliced: false,
          });
        }
      }

      function checkSlice(x, y) {
        if (over) return;
        let hitCount = 0;
        for (const t of targets) {
          if (t.sliced) continue;
          if (Math.hypot(t.x - x, t.y - y) < t.r + 14) {
            t.sliced = true;
            if (t.bomb) {
              over = true;
              api.sfx.fail();
              return;
            }
            hitCount++;
            score++;
            api.sfx.slice();
            api.setScore(score, String(score));
            halves.push(
              { x: t.x, y: t.y, vx: t.vx - 2.6, vy: t.vy - 1, r: t.r, color: t.color, side: -1, rot: 0 },
              { x: t.x, y: t.y, vx: t.vx + 2.6, vy: t.vy - 1, r: t.r, color: t.color, side: 1, rot: 0 }
            );
            for (let k = 0; k < 10; k++) {
              const a = Math.random() * Math.PI * 2;
              const s = 2 + Math.random() * 5;
              sparks.push({ x: t.x, y: t.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color: t.color, life: 1 });
            }
          }
        }
        if (hitCount >= 2) {
          score += hitCount;
          api.sfx.score(hitCount + 4);
          api.setScore(score, String(score));
        }
      }

      function pt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      canvas.addEventListener('pointerdown', (e) => {
        if (over) { reset(); return; }
        swiping = true;
        const p = pt(e);
        trail = [{ x: p.x, y: p.y, life: 1 }];
        checkSlice(p.x, p.y);
      });
      window.addEventListener('pointermove', (e) => {
        if (!swiping) return;
        const p = pt(e);
        trail.push({ x: p.x, y: p.y, life: 1 });
        if (trail.length > 16) trail.shift();
        checkSlice(p.x, p.y);
      });
      window.addEventListener('pointerup', () => { swiping = false; });

      api.onReset(reset);
      reset();

      let raf = 0;
      let lastT = performance.now();
      function frame(now) {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;

        ctx.fillStyle = '#0c0e15';
        ctx.fillRect(0, 0, cv.w, cv.h);

        if (!over) {
          spawnT += dt;
          if (spawnT >= Math.max(0.65, 1.35 - score * 0.012)) {
            spawnT = 0;
            spawnWave();
          }

          for (let i = targets.length - 1; i >= 0; i--) {
            const t = targets[i];
            t.vy += 0.28;
            t.x += t.vx;
            t.y += t.vy;
            if (t.sliced) { targets.splice(i, 1); continue; }
            if (t.y > cv.h + 60 && t.vy > 0) {
              if (!t.bomb) {
                lives--;
                api.sfx.fail();
                if (lives <= 0) over = true;
              }
              targets.splice(i, 1);
            }
          }
        }

        // Draw active targets
        for (const t of targets) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
          ctx.fillStyle = t.color;
          ctx.fill();
          if (t.bomb) {
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.stroke();
            ctx.fillStyle = '#ef4444';
            ctx.font = '800 18px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('✕', t.x, t.y + 1);
          } else {
            ctx.beginPath();
            ctx.arc(t.x - t.r * 0.3, t.y - t.r * 0.3, t.r * 0.26, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255,255,255,0.45)';
            ctx.fill();
          }
          ctx.restore();
        }

        // Sliced halves
        for (let i = halves.length - 1; i >= 0; i--) {
          const h = halves[i];
          h.vy += 0.34;
          h.x += h.vx;
          h.y += h.vy;
          h.rot += h.side * 0.1;
          ctx.save();
          ctx.translate(h.x, h.y);
          ctx.rotate(h.rot);
          ctx.fillStyle = h.color;
          ctx.beginPath();
          ctx.arc(0, 0, h.r, h.side < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, h.side < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          if (h.y > cv.h + 60) halves.splice(i, 1);
        }

        // Sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const s = sparks[i];
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.15;
          s.life -= 0.04;
          if (s.life <= 0) { sparks.splice(i, 1); continue; }
          ctx.globalAlpha = s.life;
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        // Glowing blade trail
        for (let i = trail.length - 1; i >= 0; i--) {
          trail[i].life -= 0.08;
          if (trail[i].life <= 0) trail.splice(i, 1);
        }
        if (trail.length > 1) {
          ctx.save();
          ctx.lineCap = 'round';
          for (let i = 1; i < trail.length; i++) {
            ctx.strokeStyle = `rgba(125,211,252,${trail[i].life})`;
            ctx.lineWidth = trail[i].life * 9;
            ctx.beginPath();
            ctx.moveTo(trail[i - 1].x, trail[i - 1].y);
            ctx.lineTo(trail[i].x, trail[i].y);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Lives
        ctx.fillStyle = '#f43f5e';
        ctx.font = '700 15px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('●'.repeat(Math.max(0, lives)) + '○'.repeat(Math.max(0, 3 - lives)), 14, 28);

        if (over) {
          ctx.fillStyle = 'rgba(12,14,21,0.78)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.font = '800 32px sans-serif';
          ctx.fillText(`Sliced: ${score}`, cv.w / 2, cv.h / 2 - 10);
          ctx.font = '500 15px sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.fillText('Tap to slice again', cv.w / 2, cv.h / 2 + 24);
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

  /* ========================================================================
     9. ORBITAL TAP — One-Thumb Hypnotic Timing Lock
     ======================================================================== */
  register('offline-orbit', {
    title: 'Orbital Tap',
    sub: 'Lock the comet in the zone',
    group: 'rhythm',
    accent: '#facc15',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      let angle = 0;
      let dir = 1;
      let speed = 2.3;
      let targetA = 1.4;
      let targetSpan = 0.72;
      let score = 0;
      let over = false;
      let pulse = 0;

      function nextTarget() {
        targetA = (angle + dir * (1.2 + Math.random() * 2.6) + Math.PI * 4) % (Math.PI * 2);
        targetSpan = Math.max(0.32, 0.74 - score * 0.012);
        speed = Math.min(5.6, 2.3 + score * 0.09);
      }

      function reset() {
        angle = 0;
        dir = 1;
        score = 0;
        over = false;
        pulse = 0;
        nextTarget();
        api.setScore(0, '0');
      }

      function angleDiff(a, b) {
        let d = (a - b + Math.PI * 3) % (Math.PI * 2) - Math.PI;
        return Math.abs(d);
      }

      function tap() {
        if (over) { reset(); return; }
        if (angleDiff(angle, targetA) <= targetSpan * 0.56) {
          score++;
          dir *= -1;
          pulse = 1;
          api.sfx.score(score);
          api.setScore(score, String(score));
          nextTarget();
        } else {
          over = true;
          api.sfx.fail();
        }
      }

      canvas.addEventListener('pointerdown', tap);
      api.onReset(reset);
      reset();

      let raf = 0;
      let lastT = performance.now();
      function frame(now) {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;

        if (!over) angle = (angle + dir * speed * dt + Math.PI * 2) % (Math.PI * 2);
        pulse *= 0.9;

        const cx = cv.w / 2, cy = cv.h / 2;
        const R = Math.min(cv.w, cv.h) * 0.34;

        ctx.fillStyle = '#0b0d14';
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Pulse shockwave
        if (pulse > 0.04) {
          ctx.beginPath();
          ctx.arc(cx, cy, R + (1 - pulse) * 48, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(250,204,21,${pulse * 0.65})`;
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Track ring
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 14;
        ctx.stroke();

        // Target golden arc
        ctx.beginPath();
        ctx.arc(cx, cy, R, targetA - targetSpan / 2, targetA + targetSpan / 2);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 16;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Comet orb
        const ox = cx + Math.cos(angle) * R;
        const oy = cy + Math.sin(angle) * R;
        ctx.beginPath();
        ctx.arc(ox, oy, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#38bdf8';
        ctx.shadowBlur = 18;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Center score
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '800 52px -apple-system, sans-serif';
        ctx.fillText(String(score), cx, cy - 4);
        ctx.font = '500 12px -apple-system, sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fillText(over ? 'TAP TO RETRY' : 'TAP IN GOLD ZONE', cx, cy + 34);

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', tap);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     10. COLOR SWITCH DASH — Bounce Through Rotating Color Rings
     ======================================================================== */
  register('offline-color-dash', {
    title: 'Color Dash',
    sub: 'Bounce through matching rings',
    group: 'rhythm',
    accent: '#a855f7',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const COLS = ['#f43f5e', '#facc15', '#38bdf8', '#a855f7'];
      let ball = { y: 0, vy: 0, col: 0 };
      let rings = [];
      let camY = 0;
      let score = 0;
      let over = false;
      let started = false;

      function spawnRing(y) {
        rings.push({
          y,
          r: 68,
          rot: Math.random() * Math.PI * 2,
          spd: (Math.random() < 0.5 ? 1 : -1) * (1.3 + Math.min(1.5, score * 0.05)),
          scored: false,
          switchY: y - 125,
          switched: false,
        });
      }

      function reset() {
        score = 0;
        over = false;
        started = false;
        ball = { y: cv.h * 0.72, vy: 0, col: Math.floor(Math.random() * 4) };
        camY = 0;
        rings = [];
        for (let i = 0; i < 6; i++) spawnRing(cv.h * 0.48 - i * 250);
        api.setScore(0, '0');
      }

      function jump() {
        if (over) { reset(); return; }
        started = true;
        ball.vy = -7.6;
        api.sfx.pop(1.2);
      }

      canvas.addEventListener('pointerdown', jump);
      api.onReset(reset);
      reset();

      let raf = 0;
      let lastT = performance.now();
      function frame(now) {
        const dt = Math.min(0.04, (now - lastT) / 1000);
        lastT = now;

        const cx = cv.w / 2;

        if (!over && started) {
          ball.vy += 0.34;
          ball.y += ball.vy;
          const targetCam = Math.min(camY, ball.y - cv.h * 0.55);
          camY += (targetCam - camY) * 0.14;

          if (ball.y - camY > cv.h + 40) {
            over = true;
            api.sfx.fail();
          }

          for (const rg of rings) {
            rg.rot = (rg.rot + rg.spd * dt + Math.PI * 2) % (Math.PI * 2);
            const dy = ball.y - rg.y;
            const dist = Math.abs(dy);
            // Check collision with top or bottom edge of ring
            if (Math.abs(dist - rg.r) < 13) {
              // Contact angle: bottom is PI/2, top is 3*PI/2
              const contactA = dy > 0 ? Math.PI * 0.5 : Math.PI * 1.5;
              const rel = (contactA - rg.rot + Math.PI * 4) % (Math.PI * 2);
              const seg = Math.floor(rel / (Math.PI * 0.5)) % 4;
              if (seg !== ball.col) {
                over = true;
                api.sfx.fail();
              }
            }
            if (!rg.scored && ball.y < rg.y) {
              rg.scored = true;
              score++;
              api.sfx.score(score);
              api.setScore(score, String(score));
              const highest = rings[rings.length - 1].y;
              spawnRing(highest - 250);
            }
            if (!rg.switched && Math.abs(ball.y - rg.switchY) < 18) {
              rg.switched = true;
              ball.col = (ball.col + 1 + Math.floor(Math.random() * 3)) % 4;
              api.sfx.click();
            }
          }
        }

        ctx.fillStyle = '#0c0d14';
        ctx.fillRect(0, 0, cv.w, cv.h);

        ctx.save();
        ctx.translate(0, -camY);

        for (const rg of rings) {
          for (let s = 0; s < 4; s++) {
            const a0 = rg.rot + s * Math.PI * 0.5;
            ctx.beginPath();
            ctx.arc(cx, rg.y, rg.r, a0 + 0.04, a0 + Math.PI * 0.5 - 0.04);
            ctx.strokeStyle = COLS[s];
            ctx.lineWidth = 13;
            ctx.stroke();
          }
          if (!rg.switched) {
            for (let s = 0; s < 4; s++) {
              ctx.beginPath();
              ctx.moveTo(cx, rg.switchY);
              ctx.arc(cx, rg.switchY, 12, s * Math.PI * 0.5, (s + 1) * Math.PI * 0.5);
              ctx.closePath();
              ctx.fillStyle = COLS[s];
              ctx.fill();
            }
          }
        }

        // Player orb
        ctx.beginPath();
        ctx.arc(cx, ball.y, 11, 0, Math.PI * 2);
        ctx.fillStyle = COLS[ball.col];
        ctx.shadowColor = COLS[ball.col];
        ctx.shadowBlur = 16;
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.restore();

        if (!started && !over) {
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.font = '600 15px -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Tap to bounce through matching colors', cx, cv.h - 46);
        }
        if (over) {
          ctx.fillStyle = 'rgba(12,13,20,0.76)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.font = '800 32px sans-serif';
          ctx.fillText(`Score ${score}`, cx, cv.h / 2 - 10);
          ctx.font = '500 15px sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.fillText('Tap to bounce again', cx, cv.h / 2 + 24);
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', jump);
        cv.destroy();
      };
    },
  });
})();
