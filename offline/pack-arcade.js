/* ==========================================================================
   offline/pack-arcade.js — 5 Classic Arcade & LLC Pocket Offline Games
   11. RNG Pocket      12. TypeFall Touch      13. Neon Snake
   14. Brick Breaker   15. Flappy Rift
   ========================================================================== */

(() => {
  window.LLC_OFFLINE_GAMES = window.LLC_OFFLINE_GAMES || {};
  window.LLC_OFFLINE_ORDER = window.LLC_OFFLINE_ORDER || [];

  function register(id, meta) {
    window.LLC_OFFLINE_GAMES[id] = meta;
    if (!window.LLC_OFFLINE_ORDER.includes(id)) window.LLC_OFFLINE_ORDER.push(id);
  }

  /* ========================================================================
     11. RNG POCKET — Offline Edition of Landry's RNG Aura Roller
     ======================================================================== */
  register('offline-rng', {
    title: 'RNG Pocket',
    sub: 'Offline luck roller & auras',
    group: 'arcade',
    accent: '#facc15',
    mount(api) {
      const SAVE_KEY = 'llc-offline-rng-save-v1';
      const TIERS = [
        { name: 'Dust', odds: 2, col: '#94a3b8' },
        { name: 'Spark', odds: 4, col: '#e2e8f0' },
        { name: 'Breeze', odds: 8, col: '#7dd3fc' },
        { name: 'Moss', odds: 16, col: '#4ade80' },
        { name: 'Amber', odds: 32, col: '#fbbf24' },
        { name: 'Crimson', odds: 64, col: '#fb7185' },
        { name: 'Cobalt', odds: 128, col: '#60a5fa' },
        { name: 'Amethyst', odds: 256, col: '#c084fc' },
        { name: 'Solaris', odds: 512, col: '#f97316' },
        { name: 'Eclipse', odds: 1024, col: '#818cf8' },
        { name: 'Phantom', odds: 2500, col: '#2dd4bf' },
        { name: 'Supernova', odds: 5000, col: '#f43f5e' },
        { name: 'Celestial', odds: 10000, col: '#fde047' },
        { name: 'LLC SINGULARITY', odds: 25000, col: '#ffffff' },
      ];

      let save = { rolls: 0, luck: 1, bestOdds: 0, found: {} };
      try {
        const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
        if (s && typeof s === 'object') save = { ...save, ...s };
      } catch (_) {}

      function persist() {
        try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (_) {}
      }

      let autoId = null;
      let current = TIERS[0];

      const wrap = document.createElement('div');
      wrap.className = 'arc-panel-wrap';
      wrap.style.justifyContent = 'space-between';
      wrap.style.padding = '18px 16px';

      wrap.innerHTML = `
        <div id="rng-stage" style="flex:1;width:100%;max-width:380px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;border-radius:24px;border:1px solid rgba(255,255,255,0.12);background:radial-gradient(circle at 50% 45%, rgba(250,204,21,0.15), rgba(15,17,24,0.95));padding:22px;text-align:center;transition:box-shadow 0.22s ease,border-color 0.22s ease;">
          <span id="rng-odds" style="font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:rgba(255,255,255,0.6);">1 IN 2</span>
          <div id="rng-name" style="font-family:Georgia,serif;font-size:36px;font-weight:700;letter-spacing:0.04em;color:#f4f3ef;transition:transform 0.16s ease;">Tap Roll</div>
          <span id="rng-meta" style="font-size:12.5px;color:rgba(255,255,255,0.62);"></span>
        </div>
        <div style="width:100%;max-width:380px;display:flex;gap:10px;">
          <button type="button" id="rng-roll-btn" class="arc-big-btn" style="flex:1;padding:15px;">ROLL</button>
          <button type="button" id="rng-auto-btn" class="arc-big-btn" style="background:rgba(255,255,255,0.12);color:#fff;padding:15px 18px;">Auto</button>
        </div>
        <div id="rng-dex" style="width:100%;max-width:380px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;"></div>
      `;
      api.stage.appendChild(wrap);

      const stageCard = wrap.querySelector('#rng-stage');
      const oddsEl = wrap.querySelector('#rng-odds');
      const nameEl = wrap.querySelector('#rng-name');
      const metaEl = wrap.querySelector('#rng-meta');
      const rollBtn = wrap.querySelector('#rng-roll-btn');
      const autoBtn = wrap.querySelector('#rng-auto-btn');
      const dexEl = wrap.querySelector('#rng-dex');

      function renderDex() {
        dexEl.innerHTML = '';
        for (const t of TIERS) {
          const got = !!save.found[t.name];
          const chip = document.createElement('span');
          chip.style.cssText =
            `font-size:10.5px;padding:4px 8px;border-radius:999px;border:1px solid ${got ? t.col : 'rgba(255,255,255,0.12)'};color:${got ? t.col : 'rgba(255,255,255,0.3)'};background:${got ? 'rgba(255,255,255,0.06)' : 'transparent'};`;
          chip.textContent = got ? t.name : `1/${t.odds}`;
          dexEl.appendChild(chip);
        }
      }

      function roll() {
        save.rolls++;
        const luckMult = 1 + (save.luck - 1) * 0.45;
        let picked = TIERS[0];
        for (let i = TIERS.length - 1; i >= 0; i--) {
          if (Math.random() < luckMult / TIERS[i].odds) {
            picked = TIERS[i];
            break;
          }
        }
        current = picked;
        save.found[picked.name] = (save.found[picked.name] || 0) + 1;
        if (picked.odds > save.bestOdds) save.bestOdds = picked.odds;
        persist();

        oddsEl.textContent = `1 IN ${picked.odds.toLocaleString()}`;
        nameEl.textContent = picked.name;
        nameEl.style.color = picked.col;
        nameEl.style.transform = 'scale(1.12)';
        setTimeout(() => { nameEl.style.transform = 'scale(1)'; }, 110);

        stageCard.style.borderColor = picked.col;
        stageCard.style.boxShadow = `0 0 ${Math.min(54, 12 + Math.log2(picked.odds) * 3.5)}px ${picked.col}44`;
        const foundCount = Object.keys(save.found).length;
        metaEl.textContent = `Rolls: ${save.rolls} · Luck x${luckMult.toFixed(1)} · Dex ${foundCount}/${TIERS.length}`;

        if (picked.odds >= 256) api.sfx.win();
        else if (picked.odds >= 32) api.sfx.score(Math.floor(Math.log2(picked.odds)));
        else api.sfx.pop(0.9 + Math.random() * 0.3);

        api.setScore(save.bestOdds, `1/${save.bestOdds}`);
        renderDex();
      }

      rollBtn.addEventListener('click', roll);
      autoBtn.addEventListener('click', () => {
        if (autoId) {
          clearInterval(autoId);
          autoId = null;
          autoBtn.textContent = 'Auto';
          autoBtn.style.background = 'rgba(255,255,255,0.12)';
        } else {
          autoBtn.textContent = 'Stop';
          autoBtn.style.background = '#22c55e';
          roll();
          autoId = setInterval(roll, 260);
        }
      });

      api.setControls([
        {
          label: 'Upgrade Luck (25 rolls)',
          color: '#facc15',
          onClick: () => {
            const cost = save.luck * 25;
            if (save.rolls >= cost) {
              save.luck++;
              persist();
              api.sfx.win();
              metaEl.textContent = `Luck upgraded to Lv.${save.luck}!`;
            } else {
              api.sfx.fail();
              metaEl.textContent = `Need ${cost} total rolls (have ${save.rolls})`;
            }
          },
        },
      ]);
      api.onReset(() => {
        if (autoId) { clearInterval(autoId); autoId = null; }
        save = { rolls: 0, luck: 1, bestOdds: 0, found: {} };
        persist();
        api.setScore(0, '0');
        renderDex();
        nameEl.textContent = 'Tap Roll';
        oddsEl.textContent = '1 IN 2';
        metaEl.textContent = 'Fresh save';
      });

      renderDex();
      api.setStatus(save.bestOdds ? `1/${save.bestOdds}` : 'Ready', `${save.rolls} rolls`);

      return () => {
        if (autoId) clearInterval(autoId);
      };
    },
  });

  /* ========================================================================
     12. TYPEFALL TOUCH — Falling Word Meteors + Thumb Key Deck
     ======================================================================== */
  register('offline-typefall', {
    title: 'TypeFall Touch',
    sub: 'Blast falling words with thumbs',
    group: 'arcade',
    accent: '#38bdf8',
    mount(api) {
      const WORDS = [
        'RIFT', 'STAR', 'NEON', 'VOID', 'GLOW', 'FAST', 'JUMP', 'WAVE', 'CUBE', 'PIXEL',
        'ORBIT', 'PULSE', 'LASER', 'SPARK', 'SLIME', 'SAND', 'BEAT', 'COMET', 'SOLAR',
        'BLADE', 'DRIFT', 'FLASH', 'PRISM', 'CLOUD', 'MAGMA', 'TURBO', 'ALPHA', 'NEXUS',
      ];
      const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

      const wrap = document.createElement('div');
      wrap.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;';
      const skyBox = document.createElement('div');
      skyBox.style.cssText = 'position:relative;flex:1;min-height:0;overflow:hidden;';
      const deck = document.createElement('div');
      deck.style.cssText = 'display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:10px 12px 12px;background:rgba(15,17,24,0.96);border-top:1px solid rgba(255,255,255,0.1);flex-shrink:0;';
      wrap.appendChild(skyBox);
      wrap.appendChild(deck);
      api.stage.appendChild(wrap);

      const canvas = document.createElement('canvas');
      canvas.className = 'arc-canvas';
      skyBox.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      let w = 300, h = 300;
      const ro = new ResizeObserver(() => {
        const r = skyBox.getBoundingClientRect();
        w = Math.max(100, Math.floor(r.width));
        h = Math.max(100, Math.floor(r.height));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      });
      ro.observe(skyBox);

      let words = [];
      let lasers = [];
      let score = 0;
      let lives = 3;
      let over = false;
      let spawnT = 0;

      function getTargetWord() {
        if (!words.length) return null;
        return words.reduce((a, b) => (a.y > b.y ? a : b));
      }

      function rebuildDeck() {
        deck.innerHTML = '';
        const target = getTargetWord();
        const needed = target ? target.text[target.idx] : 'A';
        const choices = [needed];
        while (choices.length < 4) {
          const ch = ALPHA[Math.floor(Math.random() * ALPHA.length)];
          if (!choices.includes(ch)) choices.push(ch);
        }
        choices.sort(() => Math.random() - 0.5);

        for (const ch of choices) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.textContent = ch;
          btn.style.cssText =
            'appearance:none;padding:15px 0;border-radius:14px;border:1px solid rgba(255,255,255,0.16);background:rgba(255,255,255,0.09);color:#fff;font-size:20px;font-weight:800;cursor:pointer;';
          btn.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            pressLetter(ch);
          });
          deck.appendChild(btn);
        }
      }

      function spawnWord() {
        const text = WORDS[Math.floor(Math.random() * WORDS.length)];
        words.push({
          text,
          idx: 0,
          x: 56 + Math.random() * Math.max(40, w - 112),
          y: -16,
          spd: 34 + Math.min(68, score * 1.1),
        });
        rebuildDeck();
      }

      function pressLetter(ch) {
        if (over) { reset(); return; }
        const target = getTargetWord();
        if (!target) return;
        const needed = target.text[target.idx];
        if (ch.toUpperCase() === needed) {
          target.idx++;
          lasers.push({ x: target.x, y: target.y, life: 1 });
          api.sfx.pop(1.0 + target.idx * 0.12);
          if (target.idx >= target.text.length) {
            score += target.text.length * 10;
            api.sfx.score(score / 10);
            api.setScore(score, String(score));
            words = words.filter((wd) => wd !== target);
            if (!words.length) spawnWord();
          }
          rebuildDeck();
        } else {
          api.sfx.fail();
        }
      }

      function onKey(e) {
        if (/^[a-zA-Z]$/.test(e.key)) pressLetter(e.key.toUpperCase());
      }
      window.addEventListener('keydown', onKey);

      function reset() {
        words = [];
        lasers = [];
        score = 0;
        lives = 3;
        over = false;
        spawnT = 0;
        api.setScore(0, '0');
        spawnWord();
      }
      api.onReset(reset);
      reset();

      let raf = 0;
      let lastT = performance.now();
      function frame(now) {
        const dt = Math.min(0.05, (now - lastT) / 1000);
        lastT = now;

        if (!over) {
          spawnT += dt;
          if (spawnT > Math.max(1.5, 3.0 - score * 0.004) && words.length < 4) {
            spawnT = 0;
            spawnWord();
          }
          for (let i = words.length - 1; i >= 0; i--) {
            words[i].y += words[i].spd * dt;
            if (words[i].y > h - 18) {
              words.splice(i, 1);
              lives--;
              api.sfx.fail();
              if (lives <= 0) over = true;
              else if (!words.length) spawnWord();
              rebuildDeck();
            }
          }
        }

        ctx.fillStyle = '#090b12';
        ctx.fillRect(0, 0, w, h);

        // Laser shots
        for (let i = lasers.length - 1; i >= 0; i--) {
          const l = lasers[i];
          l.life -= 0.12;
          if (l.life <= 0) { lasers.splice(i, 1); continue; }
          ctx.strokeStyle = `rgba(56,189,248,${l.life})`;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(w / 2, h);
          ctx.lineTo(l.x, l.y);
          ctx.stroke();
        }

        const target = getTargetWord();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const wd of words) {
          const isT = wd === target;
          const done = wd.text.slice(0, wd.idx);
          const next = wd.text.slice(wd.idx, wd.idx + 1);
          const rest = wd.text.slice(wd.idx + 1);

          ctx.fillStyle = isT ? 'rgba(56,189,248,0.18)' : 'rgba(255,255,255,0.07)';
          ctx.strokeStyle = isT ? '#38bdf8' : 'rgba(255,255,255,0.16)';
          ctx.lineWidth = isT ? 2 : 1;
          const bw = wd.text.length * 16 + 26;
          ctx.beginPath();
          ctx.roundRect(wd.x - bw / 2, wd.y - 19, bw, 38, 12);
          ctx.fill();
          ctx.stroke();

          ctx.font = '800 18px ui-monospace, SFMono-Regular, monospace';
          const totalW = ctx.measureText(wd.text).width;
          let cx = wd.x - totalW / 2;
          ctx.textAlign = 'left';
          ctx.fillStyle = '#4ade80';
          ctx.fillText(done, cx, wd.y);
          cx += ctx.measureText(done).width;
          ctx.fillStyle = '#facc15';
          ctx.fillText(next, cx, wd.y);
          cx += ctx.measureText(next).width;
          ctx.fillStyle = '#f4f3ef';
          ctx.fillText(rest, cx, wd.y);
          ctx.textAlign = 'center';
        }

        ctx.fillStyle = '#f43f5e';
        ctx.font = '700 14px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('●'.repeat(Math.max(0, lives)) + '○'.repeat(Math.max(0, 3 - lives)), 12, 24);

        if (over) {
          ctx.fillStyle = 'rgba(9,11,18,0.8)';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.font = '800 30px sans-serif';
          ctx.fillText(`Score ${score}`, w / 2, h / 2 - 10);
          ctx.font = '500 14px sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.fillText('Tap any letter below to restart', w / 2, h / 2 + 22);
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('keydown', onKey);
        ro.disconnect();
      };
    },
  });

  /* ========================================================================
     13. NEON SNAKE — Swipe-Controlled Arcade Snake
     ======================================================================== */
  register('offline-snake', {
    title: 'Neon Snake',
    sub: 'Swipe to grow & dodge walls',
    group: 'arcade',
    accent: '#4ade80',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const COLS = 18, ROWS = 24;
      let snake = [];
      let dir = { x: 1, y: 0 };
      let nextDir = { x: 1, y: 0 };
      let food = { x: 12, y: 12 };
      let wrapWalls = true;
      let score = 0;
      let over = false;
      let stepAcc = 0;

      function placeFood() {
        for (let tries = 0; tries < 200; tries++) {
          const x = Math.floor(Math.random() * COLS);
          const y = Math.floor(Math.random() * ROWS);
          if (!snake.some((s) => s.x === x && s.y === y)) {
            food = { x, y };
            return;
          }
        }
      }

      function reset() {
        snake = [{ x: 8, y: 12 }, { x: 7, y: 12 }, { x: 6, y: 12 }];
        dir = { x: 1, y: 0 };
        nextDir = { x: 1, y: 0 };
        score = 0;
        over = false;
        stepAcc = 0;
        placeFood();
        api.setScore(0, '0');
      }

      function setDirection(dx, dy) {
        if (over) { reset(); return; }
        if (dx === -dir.x && dy === -dir.y) return;
        nextDir = { x: dx, y: dy };
      }

      let touchStart = null;
      canvas.addEventListener('pointerdown', (e) => {
        if (over) { reset(); return; }
        touchStart = { x: e.clientX, y: e.clientY };
      });
      window.addEventListener('pointermove', (e) => {
        if (!touchStart) return;
        const dx = e.clientX - touchStart.x;
        const dy = e.clientY - touchStart.y;
        if (Math.hypot(dx, dy) > 22) {
          if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? 1 : -1, 0);
          else setDirection(0, dy > 0 ? 1 : -1);
          touchStart = { x: e.clientX, y: e.clientY };
        }
      });
      window.addEventListener('pointerup', () => { touchStart = null; });

      function onKey(e) {
        if (e.key === 'ArrowUp' || e.key === 'w') setDirection(0, -1);
        else if (e.key === 'ArrowDown' || e.key === 's') setDirection(0, 1);
        else if (e.key === 'ArrowLeft' || e.key === 'a') setDirection(-1, 0);
        else if (e.key === 'ArrowRight' || e.key === 'd') setDirection(1, 0);
      }
      window.addEventListener('keydown', onKey);

      api.setControls([
        { label: 'Wrap Walls', active: true, radioGroup: 'snk-w', onClick: () => { wrapWalls = true; } },
        { label: 'Classic Walls', radioGroup: 'snk-w', onClick: () => { wrapWalls = false; } },
      ]);
      api.onReset(reset);
      reset();

      let raf = 0;
      let lastT = performance.now();
      function frame(now) {
        const dt = Math.min(0.08, (now - lastT) / 1000);
        lastT = now;

        const stepInterval = Math.max(0.068, 0.135 - score * 0.002);
        if (!over) {
          stepAcc += dt;
          if (stepAcc >= stepInterval) {
            stepAcc -= stepInterval;
            dir = nextDir;
            let nx = snake[0].x + dir.x;
            let ny = snake[0].y + dir.y;
            if (wrapWalls) {
              nx = (nx + COLS) % COLS;
              ny = (ny + ROWS) % ROWS;
            } else if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
              over = true;
              api.sfx.fail();
            }
            if (!over && snake.some((s) => s.x === nx && s.y === ny)) {
              over = true;
              api.sfx.fail();
            }
            if (!over) {
              snake.unshift({ x: nx, y: ny });
              if (nx === food.x && ny === food.y) {
                score++;
                api.sfx.score(score);
                api.setScore(score, String(score));
                placeFood();
              } else {
                snake.pop();
              }
            }
          }
        }

        const cell = Math.floor(Math.min((cv.w - 24) / COLS, (cv.h - 24) / ROWS));
        const bw = cell * COLS, bh = cell * ROWS;
        const ox = (cv.w - bw) / 2, oy = (cv.h - bh) / 2;

        ctx.fillStyle = '#090b10';
        ctx.fillRect(0, 0, cv.w, cv.h);

        ctx.fillStyle = '#11141e';
        ctx.strokeStyle = wrapWalls ? 'rgba(74,222,128,0.28)' : 'rgba(244,63,94,0.45)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(ox - 2, oy - 2, bw + 4, bh + 4, 10);
        ctx.fill();
        ctx.stroke();

        // Food orb
        ctx.fillStyle = '#f43f5e';
        ctx.shadowColor = '#f43f5e';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(ox + (food.x + 0.5) * cell, oy + (food.y + 0.5) * cell, cell * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Snake segments
        snake.forEach((s, i) => {
          const t = 1 - i / Math.max(1, snake.length);
          ctx.fillStyle = i === 0 ? '#bbf7d0' : `hsl(${142 + i * 2}, 76%, ${38 + t * 22}%)`;
          ctx.beginPath();
          ctx.roundRect(ox + s.x * cell + 1.5, oy + s.y * cell + 1.5, cell - 3, cell - 3, 5);
          ctx.fill();
        });

        if (over) {
          ctx.fillStyle = 'rgba(9,11,16,0.78)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.font = '800 32px sans-serif';
          ctx.fillText(`Length ${score + 3}`, cv.w / 2, cv.h / 2 - 10);
          ctx.font = '500 15px sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.fillText('Tap to play again', cv.w / 2, cv.h / 2 + 24);
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        window.removeEventListener('keydown', onKey);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     14. BRICK BREAKER — Multi-Ball Neon Arcade Smasher
     ======================================================================== */
  register('offline-bricks', {
    title: 'Brick Breaker',
    sub: 'Drag paddle, multi-ball smash',
    group: 'arcade',
    accent: '#fb923c',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const ROW_COLS = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7'];
      let paddle = { x: 150, w: 92 };
      let balls = [];
      let bricks = [];
      let score = 0;
      let level = 1;
      let over = false;

      function buildBricks() {
        bricks = [];
        const cols = 7, rows = 5 + Math.min(3, level - 1);
        const pad = 6;
        const bw = (cv.w - 28 - (cols - 1) * pad) / cols;
        const bh = 22;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            bricks.push({
              x: 14 + c * (bw + pad),
              y: 52 + r * (bh + pad),
              w: bw,
              h: bh,
              hp: r === 0 && level > 1 ? 2 : 1,
              col: ROW_COLS[r % ROW_COLS.length],
            });
          }
        }
      }

      function spawnBall() {
        const spd = 5.2 + Math.min(2.6, level * 0.4);
        balls = [{ x: cv.w / 2, y: cv.h - 110, vx: (Math.random() < 0.5 ? 1 : -1) * 2.8, vy: -spd, r: 8 }];
      }

      function reset() {
        score = 0;
        level = 1;
        over = false;
        paddle = { x: cv.w / 2, w: Math.min(104, cv.w * 0.28) };
        buildBricks();
        spawnBall();
        api.setScore(0, '0');
      }

      function movePaddle(e) {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left;
        paddle.x = Math.max(paddle.w / 2 + 6, Math.min(cv.w - paddle.w / 2 - 6, x));
      }

      canvas.addEventListener('pointerdown', (e) => {
        if (over) { reset(); return; }
        movePaddle(e);
      });
      window.addEventListener('pointermove', (e) => {
        if (e.buttons > 0 || e.pointerType === 'touch') movePaddle(e);
      });

      api.onReset(reset);
      reset();

      let raf = 0;
      function frame() {
        const py = cv.h - 46;
        ctx.fillStyle = '#0b0c12';
        ctx.fillRect(0, 0, cv.w, cv.h);

        if (!over) {
          for (let bi = balls.length - 1; bi >= 0; bi--) {
            const b = balls[bi];
            b.x += b.vx;
            b.y += b.vy;
            if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx); api.sfx.click(); }
            if (b.x + b.r > cv.w) { b.x = cv.w - b.r; b.vx = -Math.abs(b.vx); api.sfx.click(); }
            if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy); api.sfx.click(); }

            // Paddle bounce
            if (b.vy > 0 && b.y + b.r >= py && b.y - b.r <= py + 14 && Math.abs(b.x - paddle.x) <= paddle.w / 2 + b.r) {
              const rel = (b.x - paddle.x) / (paddle.w / 2);
              b.vx = rel * 6.2;
              b.vy = -Math.abs(b.vy);
              api.sfx.pop(1.1);
            }

            // Brick collision
            for (let i = bricks.length - 1; i >= 0; i--) {
              const br = bricks[i];
              if (b.x + b.r > br.x && b.x - b.r < br.x + br.w && b.y + b.r > br.y && b.y - b.r < br.y + br.h) {
                b.vy *= -1;
                br.hp--;
                if (br.hp <= 0) {
                  bricks.splice(i, 1);
                  score += 10;
                  api.sfx.score(score / 10);
                  api.setScore(score, String(score));
                  // Chance to spawn bonus multi-ball!
                  if (balls.length < 3 && Math.random() < 0.14) {
                    balls.push({ x: br.x + br.w / 2, y: br.y + br.h / 2, vx: -b.vx, vy: Math.abs(b.vy), r: 8 });
                  }
                } else {
                  api.sfx.click();
                }
                break;
              }
            }

            if (b.y > cv.h + 24) balls.splice(bi, 1);
          }

          if (!balls.length) {
            over = true;
            api.sfx.fail();
          } else if (!bricks.length) {
            level++;
            api.sfx.win();
            buildBricks();
            spawnBall();
          }
        }

        // Draw bricks
        for (const br of bricks) {
          ctx.fillStyle = br.col;
          ctx.beginPath();
          ctx.roundRect(br.x, br.y, br.w, br.h, 6);
          ctx.fill();
          if (br.hp > 1) {
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2;
            ctx.stroke();
          }
        }

        // Paddle
        ctx.fillStyle = '#f4f3ef';
        ctx.beginPath();
        ctx.roundRect(paddle.x - paddle.w / 2, py, paddle.w, 13, 999);
        ctx.fill();

        // Balls
        for (const b of balls) {
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.shadowBlur = 0;
        }

        if (over) {
          ctx.fillStyle = 'rgba(11,12,18,0.78)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.font = '800 32px sans-serif';
          ctx.fillText(`Score ${score}`, cv.w / 2, cv.h / 2 - 10);
          ctx.font = '500 15px sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.7)';
          ctx.fillText('Tap to break again', cv.w / 2, cv.h / 2 + 24);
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
     15. FLAPPY RIFT — One-Tap Neon Dimensional Flyer
     ======================================================================== */
  register('offline-flappy', {
    title: 'Flappy Rift',
    sub: 'One-tap dimensional gate flyer',
    group: 'arcade',
    accent: '#818cf8',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      let bird = { y: 200, vy: 0 };
      let pipes = [];
      let trail = [];
      let score = 0;
      let started = false;
      let over = false;
      let spawnX = 0;

      function reset() {
        bird = { y: cv.h * 0.45, vy: 0 };
        pipes = [];
        trail = [];
        score = 0;
        started = false;
        over = false;
        spawnX = 0;
        api.setScore(0, '0');
      }

      function flap() {
        if (over) { reset(); return; }
        started = true;
        bird.vy = -7.0;
        api.sfx.pop(1.3);
      }

      canvas.addEventListener('pointerdown', flap);
      api.onReset(reset);
      reset();

      let raf = 0;
      function frame() {
        const bx = cv.w * 0.28;
        ctx.fillStyle = '#0a0b14';
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Subtle starfield lines
        ctx.fillStyle = 'rgba(129,140,248,0.16)';
        for (let i = 0; i < 16; i++) {
          const sx = ((i * 97 - score * 12) % cv.w + cv.w) % cv.w;
          const sy = (i * 53) % cv.h;
          ctx.fillRect(sx, sy, 2, 2);
        }

        if (started && !over) {
          bird.vy += 0.34;
          bird.y += bird.vy;
          trail.push({ x: bx, y: bird.y, life: 1 });
          if (trail.length > 16) trail.shift();

          const spd = 2.8 + Math.min(1.8, score * 0.06);
          spawnX += spd;
          if (spawnX >= 188) {
            spawnX = 0;
            const gap = Math.max(122, 162 - score * 1.1);
            const minY = 74;
            const maxY = Math.max(minY + 40, cv.h - gap - 74);
            const topH = minY + Math.random() * (maxY - minY);
            pipes.push({ x: cv.w + 30, w: 54, topH, gap, passed: false });
          }

          for (let i = pipes.length - 1; i >= 0; i--) {
            const p = pipes[i];
            p.x -= spd;
            if (!p.passed && p.x + p.w < bx) {
              p.passed = true;
              score++;
              api.sfx.score(score);
              api.setScore(score, String(score));
            }
            // Hit check
            if (bx + 12 > p.x && bx - 12 < p.x + p.w) {
              if (bird.y - 12 < p.topH || bird.y + 12 > p.topH + p.gap) {
                over = true;
                api.sfx.fail();
              }
            }
            if (p.x + p.w < -20) pipes.splice(i, 1);
          }

          if (bird.y < 10 || bird.y > cv.h - 10) {
            over = true;
            api.sfx.fail();
          }
        }

        // Pipes
        for (const p of pipes) {
          ctx.fillStyle = '#1e1b4b';
          ctx.strokeStyle = '#818cf8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(p.x, -4, p.w, p.topH + 4, 8);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.roundRect(p.x, p.topH + p.gap, p.w, cv.h - (p.topH + p.gap) + 4, 8);
          ctx.fill();
          ctx.stroke();
        }

        // Trail
        for (const tr of trail) {
          tr.x -= 2.4;
          tr.life -= 0.06;
          if (tr.life > 0) {
            ctx.fillStyle = `rgba(129,140,248,${tr.life * 0.6})`;
            ctx.beginPath();
            ctx.arc(tr.x, tr.y, 7 * tr.life, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Bird diamond orb
        ctx.save();
        ctx.translate(bx, bird.y);
        ctx.rotate(Math.max(-0.5, Math.min(0.7, bird.vy * 0.07)));
        ctx.fillStyle = '#f8fafc';
        ctx.shadowColor = '#818cf8';
        ctx.shadowBlur = 16;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(5, -3, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (!started && !over) {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = '600 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Tap anywhere to fly', cv.w / 2, cv.h * 0.64);
        }

        if (over) {
          ctx.fillStyle = 'rgba(10,11,20,0.78)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.font = '800 32px sans-serif';
          ctx.fillText(`Gates: ${score}`, cv.w / 2, cv.h / 2 - 10);
          ctx.font = '500 15px sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.fillText('Tap to fly again', cv.w / 2, cv.h / 2 + 24);
        }

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', flap);
        cv.destroy();
      };
    },
  });
})();
