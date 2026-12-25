/* ==========================================================================
   offline/pack-puzzle.js — 5 Deeply Crafted Puzzle & Roguelite Games
   16. 2048 Forge           17. Block Blast Pro      18. Arcana Match
   19. Abyss Labyrinth      20. Minesweeper Tactical
   ========================================================================== */

(() => {
  const register = (id, meta) => {
    if (window.ArcEngine && typeof window.ArcEngine.register === 'function') {
      window.ArcEngine.register(id, meta);
    } else {
      window.LLC_OFFLINE_GAMES = window.LLC_OFFLINE_GAMES || {};
      window.LLC_OFFLINE_ORDER = window.LLC_OFFLINE_ORDER || [];
      window.LLC_OFFLINE_GAMES[id] = meta;
      if (!window.LLC_OFFLINE_ORDER.includes(id)) window.LLC_OFFLINE_ORDER.push(id);
    }
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const easeOutBack = (t) => {
    const x = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  function rrect(ctx, x, y, w, h, r) {
    if (w <= 0 || h <= 0) return;
    const rad = Math.max(0, Math.min(r, w * 0.5, h * 0.5));
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function todayKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function fmtTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, '0')}`;
  }

  /* ========================================================================
     16. 2048 FORGE — Smooth Animated Canvas 2048 with Themes & Power Tools
     ======================================================================== */
  register('offline-2048', {
    title: '2048 Forge',
    sub: 'Animated 2048 · 3 sizes · 3 themes · Power tools',
    group: 'puzzle',
    accent: '#f59e0b',
    surface: 'dark',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const grain = api.engine.makeGrainPattern(ctx, 0.032);

      const THEMES = {
        obsidian: {
          name: 'Obsidian',
          bgTop: '#0b0d13',
          bgBot: '#131622',
          boardBg: '#171b27',
          boardBorder: 'rgba(251,191,36,0.18)',
          slotBg: '#202636',
          ink: '#f8fafc',
          subInk: 'rgba(248,250,252,0.56)',
          pillBg: 'rgba(255,255,255,0.06)',
          pillBorder: 'rgba(255,255,255,0.12)',
          accent: '#f59e0b',
          tiles: {
            2: ['#283044', '#f8fafc', '#36415c'],
            4: ['#35425e', '#f8fafc', '#48587a'],
            8: ['#b45309', '#fffbeb', '#d97706'],
            16: ['#c2410c', '#fff7ed', '#ea580c'],
            32: ['#be123c', '#fff1f2', '#e11d48'],
            64: ['#991b1b', '#fef2f2', '#dc2626'],
            128: ['#ca8a04', '#fefce8', '#facc15'],
            256: ['#eab308', '#1c1917', '#fde047'],
            512: ['#f59e0b', '#1c1917', '#fcd34d'],
            1024: ['#0284c7', '#f0f9ff', '#38bdf8'],
            2048: ['#7c3aed', '#faf5ff', '#c084fc'],
            4096: ['#059669', '#ecfdf5', '#34d399'],
          },
        },
        paper: {
          name: 'Paper',
          bgTop: '#f6f1e7',
          bgBot: '#ece3d3',
          boardBg: '#ded4c2',
          boardBorder: 'rgba(42,33,24,0.16)',
          slotBg: '#cfc3ae',
          ink: '#231f1a',
          subInk: 'rgba(35,31,26,0.58)',
          pillBg: 'rgba(35,31,26,0.07)',
          pillBorder: 'rgba(35,31,26,0.16)',
          accent: '#b45309',
          tiles: {
            2: ['#faf7f0', '#2b2620', '#ffffff'],
            4: ['#efe6d5', '#2b2620', '#f7f1e5'],
            8: ['#e08b57', '#fffaf5', '#eba374'],
            16: ['#cf623b', '#fffaf5', '#de7a54'],
            32: ['#b93b3b', '#fff8f6', '#ce5252'],
            64: ['#932929', '#fff8f6', '#ad3b3b'],
            128: ['#c89b3c', '#fffdf7', '#dbb356'],
            256: ['#b88322', '#fffdf7', '#d19c38'],
            512: ['#507d5c', '#f6fbf7', '#689674'],
            1024: ['#2f6382', '#f5fafe', '#447ea0'],
            2048: ['#6d3c7a', '#fcf7fe', '#875194'],
            4096: ['#1f2937', '#f9fafb', '#374151'],
          },
        },
        cyber: {
          name: 'Cyber',
          bgTop: '#060711',
          bgBot: '#0f1026',
          boardBg: '#101329',
          boardBorder: 'rgba(56,189,248,0.34)',
          slotBg: '#181c38',
          ink: '#e0f2fe',
          subInk: 'rgba(186,230,253,0.6)',
          pillBg: 'rgba(56,189,248,0.1)',
          pillBorder: 'rgba(56,189,248,0.3)',
          accent: '#22d3ee',
          tiles: {
            2: ['#162447', '#bae6fd', '#38bdf8'],
            4: ['#1b3358', '#e0f2fe', '#22d3ee'],
            8: ['#0f4c5c', '#ecfeff', '#06b6d4'],
            16: ['#1e3a8a', '#eff6ff', '#60a5fa'],
            32: ['#4c1d95', '#f5f3ff', '#a78bfa'],
            64: ['#831843', '#fdf2f8', '#f472b6'],
            128: ['#be185d', '#fff1f2', '#fb7185'],
            256: ['#b45309', '#fffbeb', '#fbbf24'],
            512: ['#065f46', '#ecfdf5', '#34d399'],
            1024: ['#0891b2', '#ecfeff', '#67e8f9'],
            2048: ['#a21caf', '#fdf4ff', '#f0abfc'],
            4096: ['#4f46e5', '#eef2ff', '#a5b4fc'],
          },
        },
      };

      const save = api.loadSave({
        size: 4,
        theme: 'obsidian',
        tools: { undo: 2, smash: 1, swap: 1 },
        bests: { 3: 0, 4: 0, 5: 0 },
      });
      if (!save.tools) save.tools = { undo: 2, smash: 1, swap: 1 };
      if (!save.bests) save.bests = { 3: 0, 4: 0, 5: 0 };

      let size = [3, 4, 5].includes(save.size) ? save.size : 4;
      let themeKey = THEMES[save.theme] ? save.theme : 'obsidian';
      const cfg = api.setSettings([
        { key: 'boardSize', label: 'Board Size', sub: 'Grid dimensions', type: 'select', default: String(size), options: [
          { value: '3', label: '3×3 Mini' },
          { value: '4', label: '4×4 Classic' },
          { value: '5', label: '5×5 Giant' },
        ]},
        { key: 'theme', label: 'Board Theme', sub: 'Visual material palette', type: 'select', default: themeKey, options: [
          { value: 'obsidian', label: 'Obsidian' },
          { value: 'paper', label: 'Warm Paper' },
          { value: 'cyber', label: 'Cyber Neon' },
        ]},
        { key: 'fourRate', label: '4-Tile Spawn Rate', sub: 'Chance of spawning a 4', type: 'select', default: '0.1', options: [
          { value: '0.1', label: '10% Classic' },
          { value: '0.25', label: '25% Fast' },
          { value: '0.4', label: '40% Chaos' },
        ]},
        { key: 'haptics', label: 'Merge Haptics', sub: 'Vibrate on tile merges', type: 'toggle', default: true },
      ], (next, key) => {
        if (key === 'boardSize') {
          size = Number(next.boardSize) || 4;
          save.size = size;
          api.writeSave(save);
          reset();
        }
        if (key === 'theme' && THEMES[next.theme]) {
          themeKey = next.theme;
          save.theme = themeKey;
          api.writeSave(save);
        }
      });
      let nextTileId = 1;
      let grid = [];
      let ghosts = []; // sliding source tiles behind merges
      let score = 0;
      let maxTile = 0;
      let won2048 = false;
      let wonDismissed = false;
      let over = false;
      let undoStack = [];
      let toolMode = null; // null | 'smash' | 'swap'
      let swapFirst = null; // { r, c }
      let nudgeX = 0;
      let feverStreak = 0;
      let nudgeY = 0;
      let layout = { bx: 0, by: 0, bw: 300, cell: 64, gap: 8, pad: 10, toolRects: [] };

      const SLIDE_MS = 115;

      function persist() {
        save.size = size;
        save.theme = themeKey;
        if (score > (save.bests[size] || 0)) save.bests[size] = score;
        api.writeSave(save);
      }

      function computeLayout() {
        const topSpace = 52;
        const botSpace = 86;
        const availH = Math.max(180, cv.h - topSpace - botSpace);
        const bw = Math.floor(Math.min(cv.w - 24, availH, 396));
        const pad = size === 5 ? 8 : 10;
        const gap = size === 5 ? 6 : size === 4 ? 8 : 10;
        const cell = (bw - pad * 2 - gap * (size - 1)) / size;
        const bx = Math.floor((cv.w - bw) / 2);
        const by = Math.floor(topSpace + (availH - bw) / 2);

        const toolY = by + bw + 18;
        const toolW = Math.min(116, Math.floor((bw - 16) / 3));
        const totalTW = toolW * 3 + 16;
        const startTX = Math.floor((cv.w - totalTW) / 2);
        const toolH = 48;
        const toolRects = [
          { key: 'undo', label: 'Undo', icon: '↶', x: startTX, y: toolY, w: toolW, h: toolH },
          { key: 'smash', label: 'Smash', icon: '✦', x: startTX + toolW + 8, y: toolY, w: toolW, h: toolH },
          { key: 'swap', label: 'Swap', icon: '⇄', x: startTX + (toolW + 8) * 2, y: toolY, w: toolW, h: toolH },
        ];
        layout = { bx, by, bw, cell, gap, pad, toolRects };
      }

      function cellRect(r, c) {
        return {
          x: layout.bx + layout.pad + c * (layout.cell + layout.gap),
          y: layout.by + layout.pad + r * (layout.cell + layout.gap),
          s: layout.cell,
        };
      }

      function makeTile(val, r, c, now) {
        return {
          id: nextTileId++,
          val,
          r,
          c,
          fromR: r,
          fromC: c,
          slideStart: now,
          spawnStart: now,
          mergeStart: 0,
        };
      }

      function spawnRandom(delay = 0) {
        const empty = [];
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (!grid[r][c]) empty.push([r, c]);
          }
        }
        if (!empty.length) return false;
        const [r, c] = empty[Math.floor(Math.random() * empty.length)];
        const val = Math.random() < (Number(cfg.fourRate) || 0.1) ? 4 : 2;
        const now = performance.now() + delay;
        grid[r][c] = makeTile(val, r, c, now);
        maxTile = Math.max(maxTile, val);
        return true;
      }

      function snapshot() {
        return {
          score,
          maxTile,
          grid: grid.map((row) => row.map((t) => (t ? t.val : 0))),
        };
      }

      function restoreSnap(snap) {
        const now = performance.now();
        score = snap.score;
        maxTile = snap.maxTile;
        grid = snap.grid.map((row, r) =>
          row.map((v, c) => (v ? { id: nextTileId++, val: v, r, c, fromR: r, fromC: c, slideStart: 0, spawnStart: now - 40, mergeStart: 0 } : null))
        );
        ghosts = [];
        over = false;
        updateScoreBar();
      }

      function canMove() {
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (!grid[r][c]) return true;
            const v = grid[r][c].val;
            if (c < size - 1 && grid[r][c + 1] && grid[r][c + 1].val === v) return true;
            if (r < size - 1 && grid[r + 1][c] && grid[r + 1][c].val === v) return true;
          }
        }
        return false;
      }

      function updateScoreBar() {
        if (score > (save.bests[size] || 0)) save.bests[size] = score;
        api.setScore(score, `${score}`);
      }

      function reset() {
        grid = Array.from({ length: size }, () => new Array(size).fill(null));
        ghosts = [];
        score = 0;
        maxTile = 0;
        won2048 = false;
        wonDismissed = false;
        over = false;
        undoStack = [];
        toolMode = null;
        swapFirst = null;
        nudgeX = 0;
        nudgeY = 0;
        spawnRandom(0);
        spawnRandom(40);
        updateScoreBar();
        persist();
      }

      function awardToolsForMerge(val, cx, cy) {
        if (val === 128) {
          save.tools.undo = Math.min(9, save.tools.undo + 1);
          api.juice.popup(cx, cy - 22, '+1 UNDO', '#38bdf8', 15);
        } else if (val === 256) {
          save.tools.smash = Math.min(9, save.tools.smash + 1);
          api.juice.popup(cx, cy - 22, '+1 SMASH', '#fb7185', 15);
        } else if (val === 512) {
          save.tools.swap = Math.min(9, save.tools.swap + 1);
          api.juice.popup(cx, cy - 22, '+1 SWAP', '#c084fc', 15);
        } else if (val >= 1024) {
          save.tools.undo = Math.min(9, save.tools.undo + 1);
          save.tools.smash = Math.min(9, save.tools.smash + 1);
          save.tools.swap = Math.min(9, save.tools.swap + 1);
          api.juice.popup(cx, cy - 26, '+ALL TOOLS!', '#fde047', 16);
        }
      }

      function move(dir) {
        if (over) return;
        if (won2048 && !wonDismissed) return;
        if (toolMode) {
          toolMode = null;
          swapFirst = null;
        }
        computeLayout();
        const now = performance.now();
        const snap = snapshot();
        const newGrid = Array.from({ length: size }, () => new Array(size).fill(null));
        const newGhosts = [];
        let moved = false;
        let gained = 0;
        let highestMerge = 0;
        const mergeEffects = [];

        const coord = (i, j) => {
          if (dir === 'left') return [i, j];
          if (dir === 'right') return [i, size - 1 - j];
          if (dir === 'up') return [j, i];
          return [size - 1 - j, i];
        };

        for (let i = 0; i < size; i++) {
          const line = [];
          for (let j = 0; j < size; j++) {
            const [r, c] = coord(i, j);
            if (grid[r][c]) line.push(grid[r][c]);
          }
          let outIdx = 0;
          for (let k = 0; k < line.length; k++) {
            const t1 = line[k];
            const t2 = line[k + 1];
            const [tr, tc] = coord(i, outIdx);
            if (t2 && t1.val === t2.val) {
              const isSurge = t1.special === 'surge' || t2.special === 'surge';
              const isBomb = t1.special === 'bomb' || t2.special === 'bomb';
              const mVal = t1.val * (isSurge ? 4 : 2);
              gained += mVal;
              highestMerge = Math.max(highestMerge, mVal);
              moved = true;
              newGhosts.push(
                { val: t1.val, fromR: t1.r, fromC: t1.c, toR: tr, toC: tc, start: now },
                { val: t2.val, fromR: t2.r, fromC: t2.c, toR: tr, toC: tc, start: now }
              );
              const mt = {
                id: nextTileId++,
                val: mVal,
                r: tr,
                c: tc,
                fromR: tr,
                fromC: tc,
                slideStart: 0,
                spawnStart: 0,
                mergeStart: now + SLIDE_MS * 0.72,
                special: null,
              };
              newGrid[tr][tc] = mt;
              mergeEffects.push({ val: mVal, r: tr, c: tc, isSurge, isBomb });
              k++;
            } else {
              if (t1.r !== tr || t1.c !== tc) moved = true;
              t1.fromR = t1.r;
              t1.fromC = t1.c;
              t1.r = tr;
              t1.c = tc;
              t1.slideStart = now;
              t1.mergeStart = 0;
              t1.spawnStart = 0;
              newGrid[tr][tc] = t1;
            }
            outIdx++;
          }
        }

        // Subtle momentum nudge even on blocked swipe
        const nudgeAmt = moved ? 6.5 : 3.2;
        if (dir === 'left') nudgeX = -nudgeAmt;
        else if (dir === 'right') nudgeX = nudgeAmt;
        else if (dir === 'up') nudgeY = -nudgeAmt;
        else nudgeY = nudgeAmt;

        if (!moved) {
          api.sfx.woodClack(0.75, 0);
          return;
        }

        undoStack.push(snap);
        if (undoStack.length > 8) undoStack.shift();
        grid = newGrid;
        ghosts = newGhosts;

        // Bomb & Surge Relic effects + Forge Fever Streak
        if (mergeEffects.length > 0) {
          feverStreak = (feverStreak || 0) + 1;
          if (feverStreak >= 3) {
            gained = Math.round(gained * 1.5);
          }
          if (feverStreak > 0 && feverStreak % 5 === 0) {
            save.tools.smash = Math.min(9, save.tools.smash + 1);
            api.juice.popup(cv.w * 0.5, layout.by - 12, `FEVER x${feverStreak}! +1 SMASH`, '#fde047', 16);
          }
        } else {
          feverStreak = 0;
        }
        for (const mf of mergeEffects) {
          const cr = cellRect(mf.r, mf.c);
          const cx = cr.x + cr.s * 0.5;
          const cy = cr.y + cr.s * 0.5;
          if (mf.isSurge) {
            api.juice.burst(cx, cy, ['#38bdf8', '#fde047', '#ffffff'], 24, { speed: 5.8 });
            api.juice.popup(cx, cy - 18, `⚡ SURGE ×4 → ${mf.val}!`, '#38bdf8', 17);
            api.sfx.fanfare(1);
          }
          if (mf.isBomb) {
            let blasted = 0;
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                if (dr === 0 && dc === 0) continue;
                const nr = mf.r + dr, nc = mf.c + dc;
                if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc] && grid[nr][nc].val <= 4) {
                  grid[nr][nc] = null;
                  blasted++;
                }
              }
            }
            if (blasted > 0) {
              gained += blasted * 120;
              api.juice.shake(8, 0.85);
              api.juice.burst(cx, cy, ['#f43f5e', '#fb923c', '#fde047'], 26, { speed: 6.2 });
              api.juice.popup(cx, cy - 18, `💣 BLAST ×${blasted}! +${blasted * 120}`, '#fb7185', 16);
              api.sfx.explosion(false);
            }
          }
        }

        score += gained;
        maxTile = Math.max(maxTile, highestMerge);
        spawnRandom(SLIDE_MS * 0.65);
        // Occasionally bless newly spawned tile with a Surge or Bomb relic!
        if (Math.random() < 0.16) {
          const empties = [];
          for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (grid[r][c] && grid[r][c].spawnStart > 0) empties.push(grid[r][c]);
          if (empties.length) {
            const nt = empties[empties.length - 1];
            nt.special = (maxTile >= 32 && Math.random() < 0.42) ? 'bomb' : 'surge';
          }
        }
        updateScoreBar();

        // Tactile sound + harmonic bells
        api.sfx.woodClack(1.0 + Math.random() * 0.08, dir === 'left' ? -0.25 : dir === 'right' ? 0.25 : 0);
        if (highestMerge > 0) {
          const pow = Math.round(Math.log2(highestMerge));
          const scale = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84, 88];
          const midi = scale[clamp(pow - 2, 0, scale.length - 1)];
          api.sfx.playInstrument(midi, { patch: highestMerge >= 64 ? 'celesta' : 'marimba', dur: 0.34, vol: 0.19 });
          if (highestMerge >= 128) {
            api.sfx.playInstrument(midi + 7, { patch: 'rhodes', dur: 0.45, vol: 0.14 });
          }
        }

        // Particles & power tool unlocks
        for (const m of mergeEffects) {
          const cr = cellRect(m.r, m.c);
          const cx = cr.x + cr.s * 0.5;
          const cy = cr.y + cr.s * 0.5;
          if (m.val >= 64) {
            const palette = m.val >= 512 ? ['#fde047', '#f59e0b', '#38bdf8', '#ffffff'] : ['#fde047', '#fbbf24', '#fb923c', '#fff7ed'];
            api.juice.burst(cx, cy, palette, m.val >= 256 ? 26 : 16, { speed: m.val >= 256 ? 6.2 : 4.5, size: 4.5, grav: 0.12 });
            api.juice.burst(cx, cy, '#fde047', 1, { speed: 0.01, size: cr.s * 0.42, shape: 'ring', grav: 0, decay: 0.04 });
            api.juice.popup(cx, cy, `+${m.val}`, '#fde047', m.val >= 256 ? 21 : 17);
            if (m.val >= 256) api.juice.shake(5.5);
            if (m.val >= 512) api.juice.hitstop(42);
            awardToolsForMerge(m.val, cx, cy);
          } else if (m.val >= 16) {
            api.juice.burst(cx, cy, '#fbbf24', 6, { speed: 2.8, size: 2.8, grav: 0.1 });
          }
        }

        if (highestMerge >= 2048 && !won2048) {
          won2048 = true;
          api.sfx.fanfare(2);
          api.juice.flash('#fde047', 0.25);
        }

        if (!canMove()) {
          over = true;
          api.sfx.fail();
        }
        persist();
      }

      function useUndo() {
        if (save.tools.undo <= 0 || !undoStack.length) {
          api.sfx.woodClack(0.6);
          return;
        }
        save.tools.undo--;
        toolMode = null;
        swapFirst = null;
        restoreSnap(undoStack.pop());
        api.sfx.playInstrument(64, { patch: 'rhodes', dur: 0.26, vol: 0.16 });
        api.juice.popup(cv.w / 2, layout.by + 24, 'UNDONE', '#38bdf8', 17);
        persist();
      }

      function handleToolTap(key) {
        if (key === 'undo') {
          useUndo();
          return;
        }
        if (save.tools[key] <= 0) {
          api.sfx.woodClack(0.6);
          api.juice.popup(cv.w / 2, layout.by + layout.bw + 10, `Merge ${key === 'smash' ? 256 : 512} to earn`, '#fb7185', 14);
          return;
        }
        if (toolMode === key) {
          toolMode = null;
          swapFirst = null;
          api.sfx.click();
        } else {
          toolMode = key;
          swapFirst = null;
          api.sfx.playInstrument(key === 'smash' ? 67 : 72, { patch: 'celesta', dur: 0.2, vol: 0.15 });
        }
      }

      function boardCellAt(x, y) {
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            const cr = cellRect(r, c);
            if (x >= cr.x && x <= cr.x + cr.s && y >= cr.y && y <= cr.y + cr.s) {
              return { r, c, cr };
            }
          }
        }
        return null;
      }

      let sx = 0, sy = 0, tracking = false;

      function pt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function onPointerDown(e) {
        computeLayout();
        const p = pt(e);

        if (won2048 && !wonDismissed) {
          wonDismissed = true;
          api.sfx.click();
          return;
        }

        // Check tool buttons first (usable even on Game Over to save run!)
        for (const tr of layout.toolRects) {
          if (p.x >= tr.x && p.x <= tr.x + tr.w && p.y >= tr.y && p.y <= tr.y + tr.h) {
            handleToolTap(tr.key);
            return;
          }
        }

        if (over && !toolMode) {
          reset();
          api.sfx.click();
          return;
        }

        // Tool target click
        if (toolMode) {
          const hit = boardCellAt(p.x, p.y);
          if (!hit || !grid[hit.r][hit.c]) {
            toolMode = null;
            swapFirst = null;
            api.sfx.click();
            return;
          }
          if (toolMode === 'smash') {
            const t = grid[hit.r][hit.c];
            undoStack.push(snapshot());
            if (undoStack.length > 8) undoStack.shift();
            grid[hit.r][hit.c] = null;
            save.tools.smash--;
            toolMode = null;
            over = !canMove();
            const cx = hit.cr.x + hit.cr.s * 0.5;
            const cy = hit.cr.y + hit.cr.s * 0.5;
            api.juice.burst(cx, cy, ['#fb7185', '#fbbf24', '#ffffff'], 24, { speed: 6, size: 4.5, shape: 'rect' });
            api.juice.shake(7);
            api.juice.popup(cx, cy, `SMASHED ${t.val}!`, '#fb7185', 16);
            api.sfx.explosion(false);
            persist();
            return;
          }
          if (toolMode === 'swap') {
            if (!swapFirst) {
              swapFirst = { r: hit.r, c: hit.c };
              api.sfx.playInstrument(69, { patch: 'celesta', dur: 0.18, vol: 0.15 });
              return;
            }
            if (swapFirst.r === hit.r && swapFirst.c === hit.c) {
              swapFirst = null;
              api.sfx.click();
              return;
            }
            undoStack.push(snapshot());
            if (undoStack.length > 8) undoStack.shift();
            const now = performance.now();
            const a = grid[swapFirst.r][swapFirst.c];
            const b = grid[hit.r][hit.c];
            a.fromR = a.r; a.fromC = a.c; a.r = hit.r; a.c = hit.c; a.slideStart = now;
            b.fromR = b.r; b.fromC = b.c; b.r = swapFirst.r; b.c = swapFirst.c; b.slideStart = now;
            grid[hit.r][hit.c] = a;
            grid[swapFirst.r][swapFirst.c] = b;
            save.tools.swap--;
            toolMode = null;
            swapFirst = null;
            over = !canMove();
            api.sfx.playInstrument(76, { patch: 'celesta', dur: 0.3, vol: 0.18 });
            api.juice.popup(hit.cr.x + hit.cr.s * 0.5, hit.cr.y, 'SWAPPED!', '#c084fc', 16);
            persist();
            return;
          }
        }

        sx = p.x;
        sy = p.y;
        tracking = true;
      }

      function onPointerUp(e) {
        if (!tracking) return;
        tracking = false;
        const p = pt(e);
        const dx = p.x - sx;
        const dy = p.y - sy;
        if (Math.hypot(dx, dy) < 22) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
        else move(dy > 0 ? 'down' : 'up');
      }

      function onKey(e) {
        if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); move('left'); }
        else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); move('right'); }
        else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { e.preventDefault(); move('up'); }
        else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') { e.preventDefault(); move('down'); }
        else if (e.key === 'z' || e.key === 'Z') useUndo();
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('keydown', onKey);

      function buildControls() {
        api.setControls([
          { label: '3×3 Blitz', radioGroup: 'sz', active: size === 3, onClick: () => { size = 3; reset(); } },
          { label: '4×4 Classic', radioGroup: 'sz', active: size === 4, onClick: () => { size = 4; reset(); } },
          { label: '5×5 Titan', radioGroup: 'sz', active: size === 5, onClick: () => { size = 5; reset(); } },
          { sep: true },
          { label: 'Obsidian', color: '#f59e0b', radioGroup: 'th', active: themeKey === 'obsidian', onClick: () => { themeKey = 'obsidian'; persist(); } },
          { label: 'Paper', color: '#e7dcc8', radioGroup: 'th', active: themeKey === 'paper', onClick: () => { themeKey = 'paper'; persist(); } },
          { label: 'Cyber', color: '#22d3ee', radioGroup: 'th', active: themeKey === 'cyber', onClick: () => { themeKey = 'cyber'; persist(); } },
        ]);
      }

      api.onReset(reset);
      buildControls();
      reset();

      function drawTile(val, x, y, s, scale, alpha, th, isSelected, special) {
        if (scale <= 0.02 || alpha <= 0.01) return;
        const style = th.tiles[val] || th.tiles[4096];
        const [bg, fg, hi] = style;
        const rad = size === 5 ? 8 : 11;

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x + s * 0.5, y + s * 0.5);
        ctx.scale(scale, scale);

        const hs = s * 0.5;
        // Soft drop shadow
        ctx.fillStyle = themeKey === 'paper' ? 'rgba(42,33,24,0.12)' : 'rgba(0,0,0,0.34)';
        rrect(ctx, -hs, -hs + 2.5, s, s, rad);
        ctx.fill();

        // Main body
        const grad = ctx.createLinearGradient(0, -hs, 0, hs);
        grad.addColorStop(0, hi);
        grad.addColorStop(0.28, bg);
        grad.addColorStop(1, bg);
        ctx.fillStyle = grad;
        rrect(ctx, -hs, -hs, s, s, rad);
        ctx.fill();

        // Crisp bevel highlight
        ctx.strokeStyle = special === 'surge' ? '#38bdf8' : special === 'bomb' ? '#fb7185' : (themeKey === 'cyber' ? hi : 'rgba(255,255,255,0.22)');
        ctx.lineWidth = special ? 2.4 : (themeKey === 'cyber' ? 1.5 : 1);
        rrect(ctx, -hs + 0.75, -hs + 0.75, s - 1.5, s - 1.5, rad - 0.5);
        ctx.stroke();

        // High-value subtle aura
        if (val >= 128 || special) {
          ctx.shadowColor = special === 'surge' ? '#38bdf8' : special === 'bomb' ? '#f43f5e' : hi;
          ctx.shadowBlur = val >= 1024 ? 16 : 10;
          ctx.strokeStyle = special === 'surge' ? '#38bdf8' : special === 'bomb' ? '#fb7185' : hi;
          ctx.lineWidth = 1.6;
          rrect(ctx, -hs + 1, -hs + 1, s - 2, s - 2, rad - 1);
          ctx.stroke();
          ctx.shadowBlur = 0;
        }
        if (special) {
          ctx.font = `700 ${Math.round(s * 0.24)}px system-ui, sans-serif`;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'top';
          ctx.fillText(special === 'surge' ? '⚡' : '💣', hs - 4, -hs + 3);
        }

        if (isSelected) {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          rrect(ctx, -hs - 1.5, -hs - 1.5, s + 3, s + 3, rad + 1);
          ctx.stroke();
        }

        // Value typography
        const digits = String(val).length;
        const fs = Math.floor(s * (digits <= 2 ? 0.44 : digits === 3 ? 0.36 : 0.29));
        ctx.fillStyle = fg;
        ctx.font = `800 ${fs}px -apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(val), 0, 1);

        ctx.restore();
      }

      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        const dt = Math.min(40, now - lastT);
        lastT = now;
        computeLayout();
        api.juice.step(dt);

        nudgeX *= 0.8;
        nudgeY *= 0.8;
        if (Math.abs(nudgeX) < 0.08) nudgeX = 0;
        if (Math.abs(nudgeY) < 0.08) nudgeY = 0;

        const th = THEMES[themeKey];
        // Backdrop
        const bgGrad = ctx.createLinearGradient(0, 0, 0, cv.h);
        bgGrad.addColorStop(0, th.bgTop);
        bgGrad.addColorStop(1, th.bgBot);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, cv.w, cv.h);
        if (grain) {
          ctx.fillStyle = grain;
          ctx.fillRect(0, 0, cv.w, cv.h);
        }

        ctx.save();
        api.juice.applyCamera(ctx);

        // Top info strip
        const nextReward = maxTile < 128 ? '128 → Undo' : maxTile < 256 ? '256 → Smash' : maxTile < 512 ? '512 → Swap' : '1024 → +All';
        ctx.fillStyle = th.subInk;
        ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${size}×${size} Best: ${save.bests[size] || 0}`, layout.bx, Math.max(24, layout.by - 20));
        ctx.textAlign = 'right';
        ctx.fillStyle = toolMode ? (toolMode === 'smash' ? '#fb7185' : '#c084fc') : th.accent;
        const statusText = toolMode === 'smash'
          ? 'Tap any tile to SMASH'
          : toolMode === 'swap'
          ? (swapFirst ? 'Tap 2nd tile to SWAP' : 'Tap 1st tile to SWAP')
          : `Next Tool: ${nextReward}`;
        ctx.fillText(statusText, layout.bx + layout.bw, Math.max(24, layout.by - 20));

        // Board frame with momentum nudge
        ctx.save();
        ctx.translate(nudgeX, nudgeY);

        ctx.fillStyle = th.boardBg;
        rrect(ctx, layout.bx, layout.by, layout.bw, layout.bw, 18);
        ctx.fill();
        ctx.strokeStyle = toolMode
          ? (toolMode === 'smash' ? 'rgba(251,113,133,0.72)' : 'rgba(192,132,252,0.72)')
          : th.boardBorder;
        ctx.lineWidth = toolMode ? 2.2 : 1.25;
        rrect(ctx, layout.bx, layout.by, layout.bw, layout.bw, 18);
        ctx.stroke();

        // Empty slots
        const slotRad = size === 5 ? 8 : 11;
        ctx.fillStyle = th.slotBg;
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            const cr = cellRect(r, c);
            rrect(ctx, cr.x, cr.y, cr.s, cr.s, slotRad);
            ctx.fill();
          }
        }

        // Ghosts (sliding merge sources)
        for (let i = ghosts.length - 1; i >= 0; i--) {
          const g = ghosts[i];
          const t = (now - g.start) / SLIDE_MS;
          if (t >= 1) {
            ghosts.splice(i, 1);
            continue;
          }
          const e = easeOutCubic(t);
          const a = cellRect(g.fromR, g.fromC);
          const b = cellRect(g.toR, g.toC);
          drawTile(g.val, lerp(a.x, b.x, e), lerp(a.y, b.y, e), a.s, 1, 1 - t * 0.25, th, false);
        }

        // Active tiles
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            const tile = grid[r][c];
            if (!tile) continue;
            const dst = cellRect(tile.r, tile.c);
            let x = dst.x;
            let y = dst.y;
            let sc = 1;
            let al = 1;

            if (tile.slideStart && now - tile.slideStart < SLIDE_MS) {
              const e = easeOutCubic((now - tile.slideStart) / SLIDE_MS);
              const src = cellRect(tile.fromR, tile.fromC);
              x = lerp(src.x, dst.x, e);
              y = lerp(src.y, dst.y, e);
            }
            if (tile.spawnStart) {
              const dtSpawn = now - tile.spawnStart;
              if (dtSpawn < 0) {
                sc = 0;
              } else if (dtSpawn < 150) {
                sc = 0.2 + 0.8 * easeOutBack(dtSpawn / 150);
                al = clamp(dtSpawn / 90, 0, 1);
              }
            }
            if (tile.mergeStart) {
              const dtMerge = now - tile.mergeStart;
              if (dtMerge < 0) {
                sc = 0;
              } else if (dtMerge < 185) {
                const p = dtMerge / 185;
                sc = 1 + Math.sin(p * Math.PI) * 0.19;
              }
            }

            const isSel = !!(swapFirst && swapFirst.r === r && swapFirst.c === c);
            drawTile(tile.val, x, y, dst.s, sc, al, th, isSel, tile.special);
          }
        }
        ctx.restore(); // end board nudge

        // Power Tools Bar
        for (const tr of layout.toolRects) {
          const count = save.tools[tr.key] || 0;
          const active = toolMode === tr.key;
          const usable = tr.key === 'undo' ? count > 0 && undoStack.length > 0 : count > 0;
          ctx.fillStyle = active ? th.accent : th.pillBg;
          rrect(ctx, tr.x, tr.y, tr.w, tr.h, 13);
          ctx.fill();
          ctx.strokeStyle = active ? '#ffffff' : usable ? th.pillBorder : 'rgba(128,128,128,0.12)';
          ctx.lineWidth = active ? 1.8 : 1;
          rrect(ctx, tr.x, tr.y, tr.w, tr.h, 13);
          ctx.stroke();

          ctx.globalAlpha = usable || active ? 1 : 0.42;
          ctx.fillStyle = active ? '#0b0d13' : th.ink;
          ctx.font = '700 13px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${tr.icon} ${tr.label}`, tr.x + tr.w * 0.5, tr.y + tr.h * 0.38);

          ctx.font = '700 11px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillStyle = active ? '#0b0d13' : th.accent;
          ctx.fillText(`×${count}`, tr.x + tr.w * 0.5, tr.y + tr.h * 0.74);
          ctx.globalAlpha = 1;
        }

        // Overlays
        if (won2048 && !wonDismissed) {
          ctx.fillStyle = 'rgba(10,12,18,0.78)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.fillStyle = '#fde047';
          ctx.font = '800 36px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('2048 FORGED!', cv.w * 0.5, cv.h * 0.46);
          ctx.fillStyle = '#f8fafc';
          ctx.font = '600 15px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText('Tap anywhere to keep pushing higher', cv.w * 0.5, cv.h * 0.54);
        } else if (over && !toolMode) {
          ctx.fillStyle = 'rgba(10,12,18,0.72)';
          rrect(ctx, layout.bx, layout.by, layout.bw, layout.bw, 18);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 28px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('No Moves Left', cv.w * 0.5, layout.by + layout.bw * 0.42);
          ctx.fillStyle = 'rgba(255,255,255,0.78)';
          ctx.font = '600 14px -apple-system, BlinkMacSystemFont, sans-serif';
          const hasTool = (save.tools.undo > 0 && undoStack.length > 0) || save.tools.smash > 0 || save.tools.swap > 0;
          ctx.fillText(
            hasTool ? 'Use a Power Tool below or tap board to retry' : `Final Score ${score} · Tap board to retry`,
            cv.w * 0.5,
            layout.by + layout.bw * 0.56
          );
        }

        api.juice.drawFX(ctx, cv.w, cv.h);
        ctx.restore();
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('keydown', onKey);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     17. BLOCK BLAST PRO — Tactile 8x8 Jewel Puzzle + Live Clear Preview + Hold
     ======================================================================== */
  register('offline-blocks', {
    title: 'Block Blast Pro',
    sub: 'Live clear preview · Hold vault · Daily challenge',
    group: 'puzzle',
    accent: '#38bdf8',
    surface: 'dark',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const grain = api.engine.makeGrainPattern(ctx, 0.03);

      const SHAPES = [
        { cells: [[0, 0]], col: '#facc15', hi: '#fef08a', lo: '#a16207' },
        { cells: [[0, 0], [1, 0]], col: '#38bdf8', hi: '#bae6fd', lo: '#0369a1' },
        { cells: [[0, 0], [0, 1]], col: '#38bdf8', hi: '#bae6fd', lo: '#0369a1' },
        { cells: [[0, 0], [1, 0], [2, 0]], col: '#4ade80', hi: '#bbf7d0', lo: '#15803d' },
        { cells: [[0, 0], [0, 1], [0, 2]], col: '#4ade80', hi: '#bbf7d0', lo: '#15803d' },
        { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], col: '#22d3ee', hi: '#a5f3fc', lo: '#0e7490' },
        { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], col: '#22d3ee', hi: '#a5f3fc', lo: '#0e7490' },
        { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], col: '#fb7185', hi: '#fecdd3', lo: '#be123c' },
        { cells: [[0, 0], [1, 0], [0, 1]], col: '#f472b6', hi: '#fbcfe8', lo: '#be185d' },
        { cells: [[0, 0], [1, 0], [1, 1]], col: '#f472b6', hi: '#fbcfe8', lo: '#be185d' },
        { cells: [[0, 0], [1, 0], [2, 0], [0, 1]], col: '#a855f7', hi: '#e9d5ff', lo: '#6b21a8' },
        { cells: [[0, 0], [1, 0], [2, 0], [2, 1]], col: '#a855f7', hi: '#e9d5ff', lo: '#6b21a8' },
        { cells: [[0, 0], [1, 0], [1, 1], [2, 1]], col: '#fb923c', hi: '#fed7aa', lo: '#c2410c' },
        { cells: [[1, 0], [2, 0], [0, 1], [1, 1]], col: '#fb923c', hi: '#fed7aa', lo: '#c2410c' },
        { cells: [[0, 0], [1, 0], [2, 0], [1, 1]], col: '#2dd4bf', hi: '#99f6e4', lo: '#0f766e' },
        { cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], col: '#f43f5e', hi: '#fda4af', lo: '#9f1239' },
        { cells: [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]], col: '#818cf8', hi: '#c7d2fe', lo: '#4338ca' },
        { cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]], col: '#eab308', hi: '#fef08a', lo: '#a16207' },
      ];

      const N = 8;
      const DAILY_TARGETS = [900, 1900, 3200];
      const save = api.loadSave({
        mode: 'endless',
        dailyKey: '',
        dailyBest: 0,
        dailyStars: 0,
      });

      let mode = save.mode === 'daily' ? 'daily' : 'endless';
      const cfg = api.setSettings([
        { key: 'piecePool', label: 'Piece Mix', sub: 'Block shape difficulty', type: 'select', default: 'classic', options: [
          { value: 'chill', label: 'Chill (Smaller)' },
          { value: 'classic', label: 'Classic' },
          { value: 'hard', label: 'Hard (More 3×3)' },
        ]},
        { key: 'smartFit', label: 'Smart Fit Assist', sub: 'Guarantee 1 fitting piece in Endless', type: 'toggle', default: true },
        { key: 'haptics', label: 'Place Haptics', sub: 'Vibrate on line clears', type: 'toggle', default: true },
      ]);
      let rng = Math.random;
      let board = [];
      let tray = [];
      let held = null;
      let score = 0;
      let streak = 0;
      let over = false;
      let dragging = null; // { source: 'tray'|'hold', idx, shape, x, y }
      let clearingCells = []; // { r, c, col, start }
      let layout = { bx: 0, by: 0, bw: 320, cell: 40, trayY: 420, holdBox: { x: 12, y: 12, w: 62, h: 62 } };

      function computeLayout() {
        const headerH = 74;
        const trayH = 114;
        const availH = Math.max(200, cv.h - headerH - trayH - 12);
        const maxBoardW = Math.min(cv.w - 22, 368, availH);
        const cell = Math.floor(maxBoardW / N);
        const bw = cell * N;
        const bx = Math.floor((cv.w - bw) / 2);
        const by = Math.floor(headerH + (availH - bw) / 2);
        const trayY = by + bw + 14;
        const holdBox = { x: bx, y: Math.max(8, by - 66), w: 64, h: 56 };
        layout = { bx, by, bw, cell, trayY, holdBox };
      }

      function cloneShape(s) {
        return { cells: s.cells, col: s.col, hi: s.hi, lo: s.lo, used: false };
      }

      function canPlaceOn(grid, shape, r0, c0) {
        for (const [dc, dr] of shape.cells) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= N || c < 0 || c >= N || grid[r][c]) return false;
        }
        return true;
      }

      function anyFit(shape) {
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            if (canPlaceOn(board, shape, r, c)) return true;
          }
        }
        return false;
      }

      function pickShape(preferSmall = false) {
        if (preferSmall || (cfg.piecePool === 'chill' && rng() < 0.65)) {
          const smalls = SHAPES.filter((s) => s.cells.length <= 4);
          return cloneShape(smalls[Math.floor(rng() * smalls.length)]);
        }
        if (cfg.piecePool === 'hard' && rng() < 0.28) {
          const bigs = SHAPES.filter((s) => s.cells.length >= 4);
          return cloneShape(bigs[Math.floor(rng() * bigs.length)]);
        }
        // Slight weight against 3x3 giant block
        const idx = Math.floor(rng() * SHAPES.length);
        if (idx === SHAPES.length - 1 && rng() < 0.55) {
          return cloneShape(SHAPES[Math.floor(rng() * (SHAPES.length - 1))]);
        }
        return cloneShape(SHAPES[idx]);
      }

      function refillTray() {
        const list = [pickShape(false), pickShape(false), pickShape(false)];
        // In endless mode, guarantee at least 1 piece fits if Smart Fit Assist is on
        if (mode === 'endless' && cfg.smartFit && !list.some((s) => anyFit(s))) {
          const fitCandidates = SHAPES.filter((s) => anyFit(s));
          if (fitCandidates.length) {
            list[1] = cloneShape(fitCandidates[Math.floor(Math.random() * fitCandidates.length)]);
          }
        }
        tray = list;
      }

      function checkGameOver() {
        const active = tray.filter((t) => !t.used);
        for (const t of active) if (anyFit(t)) return false;
        if (held && anyFit(held)) return false;
        return active.length > 0 || !!held;
      }

      function computeClearPreview(shape, r0, c0) {
        if (!canPlaceOn(board, shape, r0, c0)) return null;
        const rows = [];
        const cols = [];
        const placedSet = new Set(shape.cells.map(([dc, dr]) => `${r0 + dr},${c0 + dc}`));
        for (let r = 0; r < N; r++) {
          let full = true;
          for (let c = 0; c < N; c++) {
            if (!board[r][c] && !placedSet.has(`${r},${c}`)) { full = false; break; }
          }
          if (full) rows.push(r);
        }
        for (let c = 0; c < N; c++) {
          let full = true;
          for (let r = 0; r < N; r++) {
            if (!board[r][c] && !placedSet.has(`${r},${c}`)) { full = false; break; }
          }
          if (full) cols.push(c);
        }
        return { rows, cols };
      }

      function saveDailyProgress() {
        if (mode !== 'daily') return;
        const tk = todayKey();
        if (save.dailyKey !== tk) {
          save.dailyKey = tk;
          save.dailyBest = 0;
          save.dailyStars = 0;
        }
        if (score > save.dailyBest) save.dailyBest = score;
        const stars = DAILY_TARGETS.filter((t) => score >= t).length;
        if (stars > save.dailyStars) save.dailyStars = stars;
        api.writeSave(save);
      }

      function placeShape(shape, r0, c0) {
        const now = performance.now();
        // ~22% chance a placed piece embeds a Power Block (Bomb, Gem, or Lightning)!
        let specialIdx = -1;
        let specialKind = null;
        if (Math.random() < 0.24) {
          specialIdx = Math.floor(Math.random() * shape.cells.length);
          const rRoll = Math.random();
          specialKind = rRoll < 0.4 ? 'bomb' : rRoll < 0.75 ? 'gem' : 'bolt';
        }
        shape.cells.forEach(([dc, dr], idx) => {
          board[r0 + dr][c0 + dc] = {
            col: shape.col,
            hi: shape.hi,
            lo: shape.lo,
            placedAt: now,
            special: idx === specialIdx ? specialKind : null,
          };
        });
        score += shape.cells.length * 10;

        const fullRows = [];
        const fullCols = [];
        for (let r = 0; r < N; r++) if (board[r].every(Boolean)) fullRows.push(r);
        for (let c = 0; c < N; c++) {
          let ok = true;
          for (let r = 0; r < N; r++) if (!board[r][c]) { ok = false; break; }
          if (ok) fullCols.push(c);
        }

        const cleared = fullRows.length + fullCols.length;
        if (cleared > 0) {
          streak++;
          const clearedCoords = new Set();
          for (const r of fullRows) for (let c = 0; c < N; c++) clearedCoords.add(`${r},${c}`);
          for (const c of fullCols) for (let r = 0; r < N; r++) clearedCoords.add(`${r},${c}`);

          // Expand Power Block triggers!
          const extraCoords = [];
          let bonusPowerPts = 0;
          for (const key of clearedCoords) {
            const [r, c] = key.split(',').map(Number);
            const cellObj = board[r][c];
            if (!cellObj || !cellObj.special) continue;
            const cx = layout.bx + (c + 0.5) * layout.cell;
            const cy = layout.by + (r + 0.5) * layout.cell;
            if (cellObj.special === 'bomb') {
              bonusPowerPts += 140;
              api.juice.popup(cx, cy - 10, '💣 3×3 BLAST!', '#fb7185', 16);
              api.sfx.explosion(false);
              for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
                const nr = r + dr, nc = c + dc;
                if (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr][nc]) extraCoords.push(`${nr},${nc}`);
              }
            } else if (cellObj.special === 'gem') {
              bonusPowerPts += 180;
              api.juice.popup(cx, cy - 10, '💎 GEM +180!', '#38bdf8', 16);
              api.sfx.fanfare(0);
            } else if (cellObj.special === 'bolt') {
              bonusPowerPts += 120;
              api.juice.popup(cx, cy - 10, '⚡ ZAP ×3!', '#fde047', 16);
              const filled = [];
              for (let rr = 0; rr < N; rr++) for (let cc = 0; cc < N; cc++) {
                if (board[rr][cc] && !clearedCoords.has(`${rr},${cc}`)) filled.push(`${rr},${cc}`);
              }
              for (let z = 0; z < 3 && filled.length; z++) {
                const pick = filled.splice(Math.floor(Math.random() * filled.length), 1)[0];
                extraCoords.push(pick);
              }
            }
          }
          for (const ek of extraCoords) clearedCoords.add(ek);

          const rainbow = ['#fb7185', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#c084fc'];
          let sumX = 0, sumY = 0, cnt = 0;
          for (const key of clearedCoords) {
            const [r, c] = key.split(',').map(Number);
            const cellObj = board[r][c];
            const cx = layout.bx + (c + 0.5) * layout.cell;
            const cy = layout.by + (r + 0.5) * layout.cell;
            sumX += cx; sumY += cy; cnt++;
            clearingCells.push({ r, c, col: cellObj ? cellObj.col : '#facc15', start: now });
            api.juice.burst(cx, cy, cleared >= 2 ? rainbow : [cellObj ? cellObj.col : '#38bdf8', '#fef08a'], cleared >= 2 ? 7 : 4, {
              speed: 4.5 + cleared * 1.1,
              size: 4.2,
              shape: 'rect',
              grav: 0.18,
            });
            board[r][c] = null;
          }

          const mult = Math.min(5, streak);
          const pts = cleared * cleared * 80 * mult + bonusPowerPts;
          score += pts;

          const midX = cnt ? sumX / cnt : cv.w * 0.5;
          const midY = cnt ? sumY / cnt : layout.by + layout.bw * 0.5;

          if (cleared >= 2 || streak >= 2) {
            api.juice.hitstop(42 + Math.min(50, cleared * 16));
            api.juice.shake(4.5 + cleared * 2.4);
            api.juice.flash('#fef08a', cleared >= 3 ? 0.26 : 0.14);
            const label = cleared >= 4 ? `MEGA ×${cleared}!` : cleared === 3 ? 'TRIPLE BLAST!' : cleared === 2 ? 'DOUBLE CLEAR!' : `COMBO ×${streak}`;
            api.juice.popup(midX, midY - 12, label, '#fde047', cleared >= 3 ? 25 : 21);
            api.juice.popup(midX, midY + 14, `+${pts}`, '#ffffff', 16);
          } else {
            api.juice.shake(2.8);
            api.juice.popup(midX, midY, `+${pts}`, '#bae6fd', 18);
          }

          // Rising marimba / fanfare audio
          const notes = [60, 64, 67, 72, 76, 79];
          for (let i = 0; i < Math.min(cleared + 1, 5); i++) {
            api.sfx.playInstrument(notes[(streak - 1 + i) % notes.length], {
              patch: cleared >= 2 ? 'celesta' : 'marimba',
              when: api.sfx.now() + i * 0.055,
              dur: 0.3,
              vol: 0.17,
            });
          }
          if (cleared >= 3) api.sfx.fanfare(1);

          // All clear bonus!
          const emptyBoard = board.every((row) => row.every((c) => !c));
          if (emptyBoard) {
            score += 500;
            api.juice.popup(cv.w * 0.5, layout.by + layout.bw * 0.45, 'ALL CLEAR +500!', '#34d399', 24);
            api.sfx.fanfare(2);
          }
        } else {
          streak = 0;
          api.sfx.woodClack(1.12, 0);
        }

        saveDailyProgress();
        api.setScore(score, mode === 'daily' ? `Daily · ${score}` : String(score));
      }

      function reset() {
        board = Array.from({ length: N }, () => new Array(N).fill(null));
        held = null;
        score = 0;
        streak = 0;
        over = false;
        dragging = null;
        clearingCells = [];

        if (mode === 'daily') {
          const tk = todayKey();
          rng = mulberry32(hashString('llc-blockblast-' + tk));
          // Seed a fun, symmetric daily puzzle starter pattern (8-10 blocks)
          const presetCols = [SHAPES[1], SHAPES[3], SHAPES[7], SHAPES[10]];
          for (let i = 0; i < 6; i++) {
            const r = 2 + Math.floor(rng() * 4);
            const c = 1 + Math.floor(rng() * 3);
            const s = presetCols[i % presetCols.length];
            board[r][c] = { col: s.col, hi: s.hi, lo: s.lo, placedAt: 0 };
            board[r][N - 1 - c] = { col: s.col, hi: s.hi, lo: s.lo, placedAt: 0 };
          }
        } else {
          rng = Math.random;
        }
        refillTray();
        api.setScore(0, mode === 'daily' ? 'Daily · 0' : '0');
      }

      function quickHoldSwap() {
        if (over) return;
        const firstIdx = tray.findIndex((t) => !t.used);
        if (firstIdx === -1 && !held) return;
        if (firstIdx === -1 && held) {
          tray[0] = held;
          tray[0].used = false;
          held = null;
        } else {
          const tmp = held;
          held = tray[firstIdx];
          if (tmp) {
            tray[firstIdx] = tmp;
            tray[firstIdx].used = false;
          } else {
            tray[firstIdx].used = true;
            if (tray.every((t) => t.used)) refillTray();
          }
        }
        api.sfx.playInstrument(71, { patch: 'celesta', dur: 0.2, vol: 0.14 });
        over = checkGameOver();
      }

      function pt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function inHoldBox(x, y, pad = 12) {
        const hb = layout.holdBox;
        return x >= hb.x - pad && x <= hb.x + hb.w + pad && y >= hb.y - pad && y <= hb.y + hb.h + pad;
      }

      function getTargetGridPos(shape, x, y) {
        const liftY = y - 66;
        const maxC = Math.max(...shape.cells.map((p) => p[0])) + 1;
        const maxR = Math.max(...shape.cells.map((p) => p[1])) + 1;
        const c0 = Math.round((x - layout.bx - (maxC * layout.cell) / 2) / layout.cell);
        const r0 = Math.round((liftY - layout.by - (maxR * layout.cell) / 2) / layout.cell);
        return { r0, c0 };
      }

      function onPointerDown(e) {
        computeLayout();
        if (over) {
          reset();
          api.sfx.click();
          return;
        }
        const p = pt(e);

        // Drag directly from HOLD vault
        if (inHoldBox(p.x, p.y, 8)) {
          if (held) {
            dragging = { source: 'hold', idx: -1, shape: held, x: p.x, y: p.y };
            api.sfx.click();
          } else {
            quickHoldSwap();
          }
          return;
        }

        // Drag from 3 tray slots
        if (p.y >= layout.trayY - 12) {
          const idx = clamp(Math.floor((p.x - layout.bx) / (layout.bw / 3)), 0, 2);
          if (tray[idx] && !tray[idx].used) {
            dragging = { source: 'tray', idx, shape: tray[idx], x: p.x, y: p.y };
            api.sfx.click();
          }
        }
      }

      function onPointerMove(e) {
        if (!dragging) return;
        const p = pt(e);
        dragging.x = p.x;
        dragging.y = p.y;
      }

      function onPointerUp() {
        if (!dragging) return;
        const { source, idx, shape, x, y } = dragging;
        dragging = null;

        // Dropping tray piece onto HOLD vault
        if (source === 'tray' && (inHoldBox(x, y, 22) || inHoldBox(x, y - 56, 20))) {
          const prevHold = held;
          held = { cells: shape.cells, col: shape.col, hi: shape.hi, lo: shape.lo, used: false };
          if (prevHold) {
            tray[idx] = { cells: prevHold.cells, col: prevHold.col, hi: prevHold.hi, lo: prevHold.lo, used: false };
          } else {
            tray[idx].used = true;
            if (tray.every((t) => t.used)) refillTray();
          }
          api.sfx.playInstrument(74, { patch: 'celesta', dur: 0.22, vol: 0.16 });
          api.juice.popup(layout.holdBox.x + layout.holdBox.w * 0.5, layout.holdBox.y + 10, 'HELD!', '#38bdf8', 14);
          if (checkGameOver()) { over = true; api.sfx.fail(); }
          return;
        }

        const { r0, c0 } = getTargetGridPos(shape, x, y);
        if (canPlaceOn(board, shape, r0, c0)) {
          if (source === 'tray') {
            tray[idx].used = true;
          } else {
            held = null;
          }
          placeShape(shape, r0, c0);
          if (tray.every((t) => t.used)) refillTray();
          if (checkGameOver()) {
            over = true;
            api.sfx.fail();
          }
        } else {
          api.sfx.woodClack(0.75);
        }
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);

      api.setControls([
        { label: 'Endless', radioGroup: 'bbm', active: mode === 'endless', onClick: () => { mode = 'endless'; save.mode = mode; api.writeSave(save); reset(); } },
        { label: 'Daily Challenge', radioGroup: 'bbm', active: mode === 'daily', onClick: () => { mode = 'daily'; save.mode = mode; api.writeSave(save); reset(); } },
        { sep: true },
        { label: 'Swap Hold', onClick: quickHoldSwap },
      ]);
      api.onReset(reset);
      reset();

      function drawJewelBlock(x, y, s, col, hi, lo, rad = 6, goldPulse = 0) {
        const bodyCol = goldPulse > 0 ? '#f59e0b' : col;
        const topHi = goldPulse > 0 ? '#fef9c3' : hi;
        const botLo = goldPulse > 0 ? '#b45309' : lo;

        ctx.fillStyle = botLo;
        rrect(ctx, x, y, s, s, rad);
        ctx.fill();

        const g = ctx.createLinearGradient(x, y, x + s, y + s);
        g.addColorStop(0, topHi);
        g.addColorStop(0.28, bodyCol);
        g.addColorStop(1, botLo);
        ctx.fillStyle = g;
        rrect(ctx, x + 1, y + 1, s - 2, s - 2, rad - 1);
        ctx.fill();

        // Inner jewel facet
        ctx.fillStyle = bodyCol;
        rrect(ctx, x + s * 0.16, y + s * 0.16, s * 0.68, s * 0.68, Math.max(2, rad - 2.5));
        ctx.fill();

        // Top glossy highlight
        ctx.fillStyle = 'rgba(255,255,255,0.34)';
        rrect(ctx, x + s * 0.15, y + s * 0.11, s * 0.7, s * 0.22, 3);
        ctx.fill();

        if (goldPulse > 0) {
          ctx.strokeStyle = `rgba(254,240,138,${0.55 + goldPulse * 0.45})`;
          ctx.lineWidth = 2;
          rrect(ctx, x + 1, y + 1, s - 2, s - 2, rad - 1);
          ctx.stroke();
        }
      }

      function drawMiniShape(shape, cx, cy, mini) {
        const maxC = Math.max(...shape.cells.map((p) => p[0])) + 1;
        const maxR = Math.max(...shape.cells.map((p) => p[1])) + 1;
        const ox = cx - (maxC * mini) * 0.5;
        const oy = cy - (maxR * mini) * 0.5;
        for (const [dc, dr] of shape.cells) {
          drawJewelBlock(ox + dc * mini + 1.2, oy + dr * mini + 1.2, mini - 2.4, shape.col, shape.hi, shape.lo, 4, 0);
        }
      }

      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        const dt = Math.min(40, now - lastT);
        lastT = now;
        computeLayout();
        api.juice.step(dt);

        const { bx, by, cell, bw, trayY, holdBox } = layout;

        // Background
        const bg = ctx.createLinearGradient(0, 0, 0, cv.h);
        bg.addColorStop(0, '#0a0d16');
        bg.addColorStop(1, '#12182a');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cv.w, cv.h);
        if (grain) {
          ctx.fillStyle = grain;
          ctx.fillRect(0, 0, cv.w, cv.h);
        }

        ctx.save();
        api.juice.applyCamera(ctx);

        // Compute live clear preview while dragging
        let hoverPos = null;
        let preview = null;
        let hoveringHold = false;
        if (dragging) {
          hoveringHold = dragging.source === 'tray' && (inHoldBox(dragging.x, dragging.y, 22) || inHoldBox(dragging.x, dragging.y - 56, 20));
          if (!hoveringHold) {
            hoverPos = getTargetGridPos(dragging.shape, dragging.x, dragging.y);
            preview = computeClearPreview(dragging.shape, hoverPos.r0, hoverPos.c0);
          }
        }
        const pulse = 0.5 + 0.5 * Math.sin(now * 0.014);
        const previewRowSet = new Set(preview ? preview.rows : []);
        const previewColSet = new Set(preview ? preview.cols : []);

        // Header: HOLD Vault + Info/Daily Bar
        ctx.fillStyle = hoveringHold ? 'rgba(56,189,248,0.22)' : 'rgba(255,255,255,0.05)';
        rrect(ctx, holdBox.x, holdBox.y, holdBox.w, holdBox.h, 13);
        ctx.fill();
        ctx.strokeStyle = hoveringHold ? '#38bdf8' : held ? 'rgba(251,191,36,0.55)' : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = hoveringHold ? 2 : 1.25;
        ctx.setLineDash(held || hoveringHold ? [] : [4, 4]);
        rrect(ctx, holdBox.x, holdBox.y, holdBox.w, holdBox.h, 13);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = hoveringHold ? '#7dd3fc' : 'rgba(255,255,255,0.58)';
        ctx.font = '800 9px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(hoveringHold ? 'DROP' : 'HOLD', holdBox.x + holdBox.w * 0.5, holdBox.y + 4);

        if (held && !(dragging && dragging.source === 'hold')) {
          const maxD = Math.max(
            Math.max(...held.cells.map((p) => p[0])) + 1,
            Math.max(...held.cells.map((p) => p[1])) + 1
          );
          const mini = Math.min(13, Math.floor(34 / maxD));
          drawMiniShape(held, holdBox.x + holdBox.w * 0.5, holdBox.y + holdBox.h * 0.58, mini);
        }

        // Right side of header: Daily Star Bar OR Endless Combo HUD
        const hudX = holdBox.x + holdBox.w + 12;
        const hudW = bx + bw - hudX;
        const hudY = holdBox.y;
        ctx.fillStyle = 'rgba(255,255,255,0.045)';
        rrect(ctx, hudX, hudY, hudW, holdBox.h, 13);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        rrect(ctx, hudX, hudY, hudW, holdBox.h, 13);
        ctx.stroke();

        if (mode === 'daily') {
          ctx.fillStyle = '#fde047';
          ctx.font = '700 11px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(`DAILY · ${todayKey()}`, hudX + 12, hudY + 8);

          const starsNow = DAILY_TARGETS.filter((t) => score >= t).length;
          ctx.textAlign = 'right';
          ctx.fillText('★'.repeat(starsNow) + '☆'.repeat(3 - starsNow), hudX + hudW - 12, hudY + 7);

          // Progress bar
          const barX = hudX + 12;
          const barY = hudY + 29;
          const barW = hudW - 24;
          const pct = clamp(score / DAILY_TARGETS[2], 0, 1);
          ctx.fillStyle = 'rgba(255,255,255,0.1)';
          rrect(ctx, barX, barY, barW, 8, 4);
          ctx.fill();
          if (pct > 0) {
            const pg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
            pg.addColorStop(0, '#38bdf8');
            pg.addColorStop(1, '#facc15');
            ctx.fillStyle = pg;
            rrect(ctx, barX, barY, Math.max(8, barW * pct), 8, 4);
            ctx.fill();
          }
          ctx.fillStyle = 'rgba(255,255,255,0.52)';
          ctx.font = '600 9.5px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(`Targets: ${DAILY_TARGETS.join(' / ')}`, barX, barY + 12);
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.font = '700 10.5px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText('SCORE', hudX + 12, hudY + 8);
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 22px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(String(score), hudX + 12, hudY + 22);

          if (streak > 0) {
            ctx.fillStyle = '#fde047';
            ctx.font = '800 13px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText(`🔥 COMBO ×${streak}`, hudX + hudW - 12, hudY + 22);
          } else {
            ctx.fillStyle = 'rgba(255,255,255,0.42)';
            ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.textAlign = 'right';
            ctx.fillText('Drag to HOLD anytime', hudX + hudW - 12, hudY + 24);
          }
        }

        // Board Frame
        ctx.fillStyle = '#141928';
        rrect(ctx, bx - 7, by - 7, bw + 14, bw + 14, 15);
        ctx.fill();
        ctx.strokeStyle = preview && (preview.rows.length || preview.cols.length)
          ? `rgba(250,204,21,${0.55 + pulse * 0.45})`
          : 'rgba(255,255,255,0.1)';
        ctx.lineWidth = preview && (preview.rows.length || preview.cols.length) ? 2 : 1.2;
        rrect(ctx, bx - 7, by - 7, bw + 14, bw + 14, 15);
        ctx.stroke();

        // Grid cells & Live Gold Preview highlight
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const x = bx + c * cell + 2;
            const y = by + r * cell + 2;
            const s = cell - 4;
            const willClear = previewRowSet.has(r) || previewColSet.has(c);

            if (board[r][c]) {
              const b = board[r][c];
              const pop = b.placedAt && now - b.placedAt < 140 ? 1 + Math.sin(((now - b.placedAt) / 140) * Math.PI) * 0.08 : 1;
              ctx.save();
              ctx.translate(x + s * 0.5, y + s * 0.5);
              ctx.scale(pop, pop);
              drawJewelBlock(-s * 0.5, -s * 0.5, s, b.col, b.hi, b.lo, 6, willClear ? pulse : 0);
              ctx.restore();
            } else {
              ctx.fillStyle = willClear ? `rgba(250,204,21,${0.18 + pulse * 0.16})` : '#1d2438';
              rrect(ctx, x, y, s, s, 6);
              ctx.fill();
            }
          }
        }

        // Pulsing gold line bands for preview rows/cols
        if (preview) {
          ctx.save();
          ctx.strokeStyle = `rgba(254,240,138,${0.65 + pulse * 0.35})`;
          ctx.lineWidth = 2.5;
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 12;
          for (const r of preview.rows) {
            rrect(ctx, bx + 1, by + r * cell + 1, bw - 2, cell - 2, 7);
            ctx.stroke();
          }
          for (const c of preview.cols) {
            rrect(ctx, bx + c * cell + 1, by + 1, cell - 2, bw - 2, 7);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Clearing cell flash animation
        for (let i = clearingCells.length - 1; i >= 0; i--) {
          const cc = clearingCells[i];
          const p = (now - cc.start) / 210;
          if (p >= 1) { clearingCells.splice(i, 1); continue; }
          const x = bx + cc.c * cell + 2;
          const y = by + cc.r * cell + 2;
          const s = (cell - 4) * (1 - p * 0.65);
          ctx.save();
          ctx.globalAlpha = 1 - p;
          ctx.fillStyle = '#fef9c3';
          rrect(ctx, x + (cell - 4 - s) * 0.5, y + (cell - 4 - s) * 0.5, s, s, 5);
          ctx.fill();
          ctx.restore();
        }

        // Placement Ghost
        if (dragging && hoverPos && preview) {
          const isLineClear = preview.rows.length + preview.cols.length > 0;
          ctx.save();
          ctx.globalAlpha = isLineClear ? 0.85 : 0.45;
          for (const [dc, dr] of dragging.shape.cells) {
            const gx = bx + (hoverPos.c0 + dc) * cell + 2;
            const gy = by + (hoverPos.r0 + dr) * cell + 2;
            drawJewelBlock(gx, gy, cell - 4, dragging.shape.col, dragging.shape.hi, dragging.shape.lo, 6, isLineClear ? pulse : 0);
          }
          ctx.restore();
        }

        // Tray Dock (3 tactile pads)
        const slotW = Math.floor((bw - 12) / 3);
        const mini = Math.min(20, Math.floor(cell * 0.52));
        for (let i = 0; i < 3; i++) {
          const sx = bx + i * (slotW + 6);
          const sy = trayY;
          const sh = 92;
          ctx.fillStyle = 'rgba(255,255,255,0.035)';
          rrect(ctx, sx, sy, slotW, sh, 14);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.07)';
          ctx.lineWidth = 1;
          rrect(ctx, sx, sy, slotW, sh, 14);
          ctx.stroke();

          const t = tray[i];
          if (!t || t.used || (dragging && dragging.source === 'tray' && dragging.idx === i)) continue;
          const fits = anyFit(t);
          ctx.save();
          if (!fits) ctx.globalAlpha = 0.4;
          drawMiniShape(t, sx + slotW * 0.5, sy + sh * 0.5, mini);
          ctx.restore();
        }

        // Floating Dragged Piece
        if (dragging) {
          const maxC = Math.max(...dragging.shape.cells.map((p) => p[0])) + 1;
          const maxR = Math.max(...dragging.shape.cells.map((p) => p[1])) + 1;
          const scale = hoveringHold ? 0.55 : 0.96;
          const ds = cell * scale;
          const ox = dragging.x - (maxC * ds) * 0.5;
          const oy = dragging.y - 66 - (maxR * ds) * 0.5;
          ctx.save();
          ctx.shadowColor = 'rgba(0,0,0,0.45)';
          ctx.shadowBlur = 16;
          ctx.shadowOffsetY = 8;
          for (const [dc, dr] of dragging.shape.cells) {
            drawJewelBlock(ox + dc * ds + 2, oy + dr * ds + 2, ds - 4, dragging.shape.col, dragging.shape.hi, dragging.shape.lo, 6, 0);
          }
          ctx.restore();
        }

        // Game Over Overlay
        if (over) {
          ctx.fillStyle = 'rgba(10,13,22,0.82)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.fillStyle = '#ffffff';
          ctx.font = '800 30px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`Score ${score}`, cv.w * 0.5, cv.h * 0.44);
          if (mode === 'daily') {
            const st = DAILY_TARGETS.filter((t) => score >= t).length;
            ctx.fillStyle = '#fde047';
            ctx.font = '700 22px sans-serif';
            ctx.fillText('★'.repeat(st) + '☆'.repeat(3 - st), cv.w * 0.5, cv.h * 0.51);
          }
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.font = '600 14.5px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText('Tap anywhere to play again', cv.w * 0.5, cv.h * 0.58);
        }

        api.juice.drawFX(ctx, cv.w, cv.h);
        ctx.restore();
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     18. ARCANA MATCH — Editorial Illustrated Tarot Memory (3 Modes + Peek)
     ======================================================================== */
  register('offline-memory', {
    title: 'Arcana Match',
    sub: '16 hand-drawn emblems · Campaign, Blitz & Zen',
    group: 'puzzle',
    accent: '#be185d',
    surface: 'light',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const grain = api.engine.makeGrainPattern(ctx, 0.032);

      // 16 Hand-Drawn Multi-Color Arcana Emblems
      const EMBLEMS = [
        { id: 'sun', name: 'SOL', c1: '#d97706', c2: '#fbbf24', bg: '#fef7e6' },
        { id: 'crescent', name: 'LUNA', c1: '#312e81', c2: '#d4a34a', bg: '#eef0fa' },
        { id: 'compass', name: 'NORTH', c1: '#9f1239', c2: '#1e3a5f', bg: '#f9eff1' },
        { id: 'crown', name: 'REX', c1: '#b45309', c2: '#e11d48', bg: '#fcf5e6' },
        { id: 'hourglass', name: 'TEMPUS', c1: '#78350f', c2: '#f59e0b', bg: '#f7f1e5' },
        { id: 'lotus', name: 'LOTUS', c1: '#be185d', c2: '#f9a8d4', bg: '#fdf1f6' },
        { id: 'prism', name: 'PRISM', c1: '#0284c7', c2: '#a855f7', bg: '#eff6fc' },
        { id: 'key', name: 'CLAVIS', c1: '#92400e', c2: '#eab308', bg: '#f9f3e4' },
        { id: 'anchor', name: 'PORTA', c1: '#0f766e', c2: '#134e4a', bg: '#ecf7f5' },
        { id: 'feather', name: 'PLUMA', c1: '#047857', c2: '#d97706', bg: '#edf7f2' },
        { id: 'flame', name: 'IGNIS', c1: '#dc2626', c2: '#fb923c', bg: '#fdf0ec' },
        { id: 'wave', name: 'AQUA', c1: '#1d4ed8', c2: '#38bdf8', bg: '#edf4fd' },
        { id: 'eye', name: 'OCULUS', c1: '#6d28d9', c2: '#d97706', bg: '#f4f0fb' },
        { id: 'sword', name: 'GLADIUS', c1: '#475569', c2: '#ca8a04', bg: '#f1f3f6' },
        { id: 'gem', name: 'GEMMA', c1: '#7c3aed', c2: '#38bdf8', bg: '#f3effd' },
        { id: 'comet', name: 'ASTRA', c1: '#0e7490', c2: '#f59e0b', bg: '#ecf7f9' },
      ];

      function drawEmblem(ctx, id, c1, c2, r) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (id === 'sun') {
          ctx.strokeStyle = c1;
          ctx.lineWidth = r * 0.12;
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * Math.PI * 2;
            const inner = r * 0.52;
            const outer = i % 2 === 0 ? r * 0.96 : r * 0.78;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner);
            ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
            ctx.stroke();
          }
          ctx.fillStyle = c2;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = c1;
          ctx.lineWidth = r * 0.09;
          ctx.stroke();
        } else if (id === 'crescent') {
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.78, 0.35, Math.PI * 2 - 0.35);
          ctx.arc(r * 0.28, -r * 0.06, r * 0.62, Math.PI * 2 - 0.5, 0.5, true);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = c2;
          for (const [sx, sy, sr] of [[r * 0.42, -r * 0.32, r * 0.14], [r * 0.62, r * 0.06, r * 0.1], [r * 0.34, r * 0.34, r * 0.09]]) {
            ctx.beginPath();
            ctx.moveTo(sx, sy - sr);
            ctx.lineTo(sx + sr * 0.35, sy - sr * 0.35);
            ctx.lineTo(sx + sr, sy);
            ctx.lineTo(sx + sr * 0.35, sy + sr * 0.35);
            ctx.lineTo(sx, sy + sr);
            ctx.lineTo(sx - sr * 0.35, sy + sr * 0.35);
            ctx.lineTo(sx - sr, sy);
            ctx.lineTo(sx - sr * 0.35, sy - sr * 0.35);
            ctx.closePath();
            ctx.fill();
          }
        } else if (id === 'compass') {
          ctx.strokeStyle = c2;
          ctx.lineWidth = r * 0.09;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
          ctx.stroke();
          // 4 minor points
          ctx.fillStyle = c2;
          for (let i = 0; i < 4; i++) {
            ctx.save();
            ctx.rotate(Math.PI / 4 + (i * Math.PI) / 2);
            ctx.beginPath();
            ctx.moveTo(0, -r * 0.58);
            ctx.lineTo(r * 0.14, 0);
            ctx.lineTo(0, r * 0.58);
            ctx.lineTo(-r * 0.14, 0);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }
          // North-South needle
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.9);
          ctx.lineTo(r * 0.22, 0);
          ctx.lineTo(-r * 0.22, 0);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#d4a373';
          ctx.beginPath();
          ctx.moveTo(0, r * 0.9);
          ctx.lineTo(r * 0.22, 0);
          ctx.lineTo(-r * 0.22, 0);
          ctx.closePath();
          ctx.fill();
        } else if (id === 'crown') {
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.moveTo(-r * 0.78, r * 0.52);
          ctx.lineTo(-r * 0.84, -r * 0.36);
          ctx.lineTo(-r * 0.35, r * 0.04);
          ctx.lineTo(0, -r * 0.62);
          ctx.lineTo(r * 0.35, r * 0.04);
          ctx.lineTo(r * 0.84, -r * 0.36);
          ctx.lineTo(r * 0.78, r * 0.52);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = c2;
          for (const [jx, jy] of [[-r * 0.42, r * 0.28], [0, r * 0.22], [r * 0.42, r * 0.28], [0, -r * 0.68]]) {
            ctx.beginPath();
            ctx.arc(jx, jy, r * 0.11, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (id === 'hourglass') {
          ctx.strokeStyle = c1;
          ctx.lineWidth = r * 0.13;
          ctx.beginPath();
          ctx.moveTo(-r * 0.66, -r * 0.78); ctx.lineTo(r * 0.66, -r * 0.78);
          ctx.moveTo(-r * 0.66, r * 0.78); ctx.lineTo(r * 0.66, r * 0.78);
          ctx.stroke();
          ctx.lineWidth = r * 0.1;
          ctx.beginPath();
          ctx.moveTo(-r * 0.52, -r * 0.74);
          ctx.lineTo(r * 0.52, -r * 0.74);
          ctx.lineTo(-r * 0.52, r * 0.74);
          ctx.lineTo(r * 0.52, r * 0.74);
          ctx.closePath();
          ctx.stroke();
          ctx.fillStyle = c2;
          ctx.beginPath();
          ctx.moveTo(-r * 0.32, -r * 0.52);
          ctx.lineTo(r * 0.32, -r * 0.52);
          ctx.lineTo(0, -r * 0.08);
          ctx.closePath();
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(-r * 0.4, r * 0.68);
          ctx.lineTo(r * 0.4, r * 0.68);
          ctx.lineTo(0, r * 0.24);
          ctx.closePath();
          ctx.fill();
        } else if (id === 'lotus') {
          const petals = [
            { a: -0.78, rx: 0.24, ry: 0.68, col: c2 },
            { a: 0.78, rx: 0.24, ry: 0.68, col: c2 },
            { a: -0.38, rx: 0.28, ry: 0.78, col: c1 },
            { a: 0.38, rx: 0.28, ry: 0.78, col: c1 },
            { a: 0, rx: 0.3, ry: 0.88, col: c2 },
          ];
          for (const pt of petals) {
            ctx.save();
            ctx.translate(0, r * 0.42);
            ctx.rotate(pt.a);
            ctx.fillStyle = pt.col;
            ctx.beginPath();
            ctx.ellipse(0, -r * pt.ry * 0.55, r * pt.rx, r * pt.ry * 0.56, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = '#f59e0b';
          ctx.beginPath();
          ctx.arc(0, r * 0.22, r * 0.16, 0, Math.PI * 2);
          ctx.fill();
        } else if (id === 'prism') {
          // Rainbow rays out
          const rays = ['#f43f5e', '#f59e0b', '#10b981', '#3b82f6'];
          rays.forEach((rc, i) => {
            ctx.strokeStyle = rc;
            ctx.lineWidth = r * 0.08;
            ctx.beginPath();
            ctx.moveTo(r * 0.2, -r * 0.05 + i * r * 0.06);
            ctx.lineTo(r * 0.92, -r * 0.28 + i * r * 0.22);
            ctx.stroke();
          });
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.strokeStyle = c1;
          ctx.lineWidth = r * 0.11;
          ctx.beginPath();
          ctx.moveTo(-r * 0.1, -r * 0.78);
          ctx.lineTo(r * 0.56, r * 0.62);
          ctx.lineTo(-r * 0.76, r * 0.62);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = c2;
          ctx.lineWidth = r * 0.07;
          ctx.beginPath();
          ctx.moveTo(-r * 0.92, r * 0.05);
          ctx.lineTo(-r * 0.36, -r * 0.04);
          ctx.stroke();
        } else if (id === 'key') {
          ctx.strokeStyle = c1;
          ctx.lineWidth = r * 0.14;
          ctx.beginPath();
          ctx.arc(0, -r * 0.44, r * 0.34, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.1);
          ctx.lineTo(0, r * 0.84);
          ctx.moveTo(0, r * 0.46);
          ctx.lineTo(r * 0.36, r * 0.46);
          ctx.moveTo(0, r * 0.72);
          ctx.lineTo(r * 0.28, r * 0.72);
          ctx.stroke();
          ctx.fillStyle = c2;
          ctx.beginPath();
          ctx.arc(0, -r * 0.44, r * 0.13, 0, Math.PI * 2);
          ctx.fill();
        } else if (id === 'anchor') {
          ctx.strokeStyle = c1;
          ctx.lineWidth = r * 0.14;
          ctx.beginPath();
          ctx.arc(0, -r * 0.62, r * 0.18, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.44); ctx.lineTo(0, r * 0.74);
          ctx.moveTo(-r * 0.44, -r * 0.18); ctx.lineTo(r * 0.44, -r * 0.18);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, r * 0.14, r * 0.64, 0.25, Math.PI - 0.25);
          ctx.stroke();
        } else if (id === 'feather') {
          ctx.save();
          ctx.rotate(0.35);
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.ellipse(0, -r * 0.1, r * 0.38, r * 0.76, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = c2;
          ctx.lineWidth = r * 0.11;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.78);
          ctx.lineTo(0, r * 0.88);
          ctx.stroke();
          ctx.restore();
        } else if (id === 'flame') {
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.9);
          ctx.bezierCurveTo(r * 0.68, -r * 0.22, r * 0.76, r * 0.68, 0, r * 0.84);
          ctx.bezierCurveTo(-r * 0.76, r * 0.68, -r * 0.68, -r * 0.22, 0, -r * 0.9);
          ctx.fill();
          ctx.fillStyle = c2;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.36);
          ctx.bezierCurveTo(r * 0.38, r * 0.06, r * 0.36, r * 0.58, 0, r * 0.72);
          ctx.bezierCurveTo(-r * 0.36, r * 0.58, -r * 0.38, r * 0.06, 0, -r * 0.36);
          ctx.fill();
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.arc(0, r * 0.42, r * 0.16, 0, Math.PI * 2);
          ctx.fill();
        } else if (id === 'wave') {
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.moveTo(-r * 0.86, r * 0.58);
          ctx.quadraticCurveTo(-r * 0.5, -r * 0.78, r * 0.22, -r * 0.48);
          ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, r * 0.22, r * 0.12);
          ctx.quadraticCurveTo(r * 0.56, r * 0.28, r * 0.86, r * 0.58);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = c2;
          ctx.lineWidth = r * 0.11;
          ctx.beginPath();
          ctx.moveTo(-r * 0.78, r * 0.74);
          ctx.quadraticCurveTo(0, r * 0.44, r * 0.78, r * 0.74);
          ctx.stroke();
        } else if (id === 'eye') {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = c1;
          ctx.lineWidth = r * 0.12;
          ctx.beginPath();
          ctx.moveTo(-r * 0.88, 0);
          ctx.quadraticCurveTo(0, -r * 0.74, r * 0.88, 0);
          ctx.quadraticCurveTo(0, r * 0.74, -r * 0.88, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = c2;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1e1b4b';
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
          ctx.fill();
        } else if (id === 'sword') {
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.92);
          ctx.lineTo(r * 0.16, r * 0.22);
          ctx.lineTo(-r * 0.16, r * 0.22);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = c2;
          ctx.lineWidth = r * 0.16;
          ctx.beginPath();
          ctx.moveTo(-r * 0.52, r * 0.24);
          ctx.lineTo(r * 0.52, r * 0.24);
          ctx.moveTo(0, r * 0.24);
          ctx.lineTo(0, r * 0.74);
          ctx.stroke();
          ctx.fillStyle = c2;
          ctx.beginPath();
          ctx.arc(0, r * 0.8, r * 0.14, 0, Math.PI * 2);
          ctx.fill();
        } else if (id === 'gem') {
          ctx.fillStyle = c1;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.86);
          ctx.lineTo(r * 0.68, -r * 0.18);
          ctx.lineTo(0, r * 0.86);
          ctx.lineTo(-r * 0.68, -r * 0.18);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = c2;
          ctx.beginPath();
          ctx.moveTo(0, -r * 0.86);
          ctx.lineTo(r * 0.32, -r * 0.18);
          ctx.lineTo(0, r * 0.36);
          ctx.lineTo(-r * 0.32, -r * 0.18);
          ctx.closePath();
          ctx.fill();
        } else if (id === 'comet') {
          ctx.strokeStyle = c1;
          ctx.lineWidth = r * 0.12;
          ctx.beginPath();
          ctx.moveTo(-r * 0.82, r * 0.64);
          ctx.quadraticCurveTo(-r * 0.2, r * 0.26, r * 0.36, -r * 0.32);
          ctx.stroke();
          ctx.lineWidth = r * 0.08;
          ctx.beginPath();
          ctx.moveTo(-r * 0.74, r * 0.28);
          ctx.quadraticCurveTo(-r * 0.22, 0, r * 0.24, -r * 0.38);
          ctx.stroke();
          ctx.fillStyle = c2;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const rad = i % 2 === 0 ? r * 0.42 : r * 0.17;
            const px = r * 0.38 + Math.cos(a) * rad;
            const py = -r * 0.38 + Math.sin(a) * rad;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      const CAMPAIGN_STAGES = [
        { cols: 3, rows: 4, star3: 9, star2: 13, title: 'Stage I · Novice' },
        { cols: 4, rows: 4, star3: 13, star2: 18, title: 'Stage II · Adept' },
        { cols: 4, rows: 5, star3: 17, star2: 23, title: 'Stage III · Mystic' },
        { cols: 4, rows: 6, star3: 21, star2: 28, title: 'Stage IV · Grand Arcana' },
      ];

      const save = api.loadSave({
        mode: 'campaign',
        stageIdx: 0,
        stars: [0, 0, 0, 0],
        blitzBest: 0,
      });

      let mode = ['campaign', 'blitz', 'zen'].includes(save.mode) ? save.mode : 'campaign';
      let stageIdx = clamp(save.stageIdx || 0, 0, CAMPAIGN_STAGES.length - 1);
      let cols = 3, rows = 4;
      let cards = [];
      let open = [];
      let moves = 0;
      let score = 0;
      let combo = 0;
      let peekLeft = 1;
      let peekUntil = 0;
      let resolveAt = 0;
      let resolvePair = null;
      let blitzTime = 60;
      let blitzOver = false;
      let stageBanner = null; // { title, stars, moves, nextFn }
      let layout = { gx: 0, gy: 0, cw: 64, ch: 84, gap: 10 };

      function syncPeekButton() {
        const el = document.getElementById('arc-mem-peek');
        if (el) {
          const sp = el.querySelector('span:last-child');
          if (sp) sp.textContent = `Peek (${peekLeft})`;
          el.classList.toggle('is-active', peekUntil > performance.now());
        }
      }

      function computeLayout() {
        const topPad = 56;
        const botPad = 18;
        const gap = rows >= 6 ? 7 : 10;
        const maxW = Math.min(cv.w - 24, 410);
        const maxH = Math.max(180, cv.h - topPad - botPad);
        let cw = (maxW - gap * (cols - 1)) / cols;
        let ch = cw * 1.24;
        if (ch * rows + gap * (rows - 1) > maxH) {
          ch = (maxH - gap * (rows - 1)) / rows;
          cw = ch / 1.24;
        }
        const totalW = cw * cols + gap * (cols - 1);
        const totalH = ch * rows + gap * (rows - 1);
        layout = {
          gx: (cv.w - totalW) * 0.5,
          gy: topPad + (maxH - totalH) * 0.5,
          cw,
          ch,
          gap,
        };
      }

      function dealBoard(keepBlitzState = false) {
        if (mode === 'campaign') {
          const st = CAMPAIGN_STAGES[stageIdx];
          cols = st.cols;
          rows = st.rows;
        } else if (mode === 'blitz') {
          cols = 4;
          rows = 4;
          if (!keepBlitzState) {
            blitzTime = 60;
            blitzOver = false;
            score = 0;
            combo = 0;
          }
        } else {
          cols = 4;
          rows = 5;
        }

        const pairCount = (cols * rows) / 2;
        const pool = EMBLEMS.slice().sort(() => Math.random() - 0.5).slice(0, pairCount);
        const deck = [];
        const now = performance.now();
        pool.forEach((em, i) => {
          deck.push({ em, matched: false, flipped: false, flipAnim: 0, matchAnim: 0, shakeAt: 0, dealAt: now + i * 24 });
          deck.push({ em, matched: false, flipped: false, flipAnim: 0, matchAnim: 0, shakeAt: 0, dealAt: now + (i + pairCount) * 24 });
        });
        deck.sort(() => Math.random() - 0.5);
        cards = deck;
        open = [];
        moves = 0;
        if (!keepBlitzState && mode !== 'blitz') {
          combo = 0;
        }
        peekLeft = Number(cfg.peekCount) || 1;
        peekUntil = 0;
        resolveAt = 0;
        resolvePair = null;
        stageBanner = null;
        syncPeekButton();
        updateHeaderStat();
      }

      const cfg = api.setSettings([
        { key: 'peekCount', label: 'Peeks per Stage', sub: 'Arcana reveal charges', type: 'select', default: '1', options: [
          { value: '1', label: '1 Classic' },
          { value: '2', label: '2 Helpful' },
          { value: '3', label: '3 Relaxed' },
        ]},
        { key: 'peekMs', label: 'Peek Duration', sub: 'How long cards stay revealed', type: 'select', default: '1650', options: [
          { value: '1100', label: '1.1s Quick' },
          { value: '1650', label: '1.6s Classic' },
          { value: '2600', label: '2.6s Long' },
        ]},
        { key: 'haptics', label: 'Match Haptics', sub: 'Vibrate on pairs & flips', type: 'toggle', default: true },
      ], (next, key) => {
        if (key === 'peekCount') {
          peekLeft = Math.max(peekLeft, Number(next.peekCount) || 1);
          syncPeekButton();
        }
      });

      function updateHeaderStat() {
        if (mode === 'campaign') {
          const totalStars = (save.stars || []).reduce((a, b) => a + b, 0);
          api.setStatus(`Stage ${stageIdx + 1}/${CAMPAIGN_STAGES.length}`, `${moves} moves · ${totalStars}★`);
        } else if (mode === 'blitz') {
          api.setScore(score, `${score} · ${Math.ceil(blitzTime)}s`);
        } else {
          api.setStatus('Zen Table', `${score} matched`);
        }
      }

      function triggerPeek() {
        if (peekLeft <= 0 || stageBanner || blitzOver || resolvePair) return;
        peekLeft--;
        peekUntil = performance.now() + (Number(cfg.peekMs) || 1650);
        api.sfx.playInstrument(74, { patch: 'celesta', dur: 0.45, vol: 0.17 });
        api.sfx.playInstrument(81, { patch: 'celesta', when: api.sfx.now() + 0.08, dur: 0.45, vol: 0.15 });
        api.juice.popup(cv.w * 0.5, 42, 'ARCANA PEEK', '#b45309', 16);
        syncPeekButton();
      }

      function cardRect(idx) {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        return {
          x: layout.gx + c * (layout.cw + layout.gap),
          y: layout.gy + r * (layout.ch + layout.gap),
          w: layout.cw,
          h: layout.ch,
        };
      }

      function onCardTap(idx) {
        const now = performance.now();
        if (stageBanner) {
          stageBanner.nextFn();
          api.sfx.click();
          return;
        }
        if (blitzOver) {
          dealBoard(false);
          api.sfx.click();
          return;
        }
        if (resolvePair || now < peekUntil) return;
        const card = cards[idx];
        if (!card || card.flipped || card.matched) return;

        card.flipped = true;
        open.push(idx);
        const cr = cardRect(idx);
        const pan = clamp(((cr.x + cr.w * 0.5) / cv.w - 0.5) * 1.4, -0.7, 0.7);
        api.sfx.cardFlick(pan);

        if (open.length === 2) {
          moves++;
          const [a, b] = open;
          if (cards[a].em.id === cards[b].em.id) {
            cards[a].matched = true;
            cards[b].matched = true;
            cards[a].matchAnim = now;
            cards[b].matchAnim = now;
            combo++;
            open = [];

            const ra = cardRect(a), rb = cardRect(b);
            const palette = [cards[a].em.c1, cards[a].em.c2, '#d4a34a', '#ffffff'];
            api.juice.burst(ra.x + ra.w * 0.5, ra.y + ra.h * 0.5, palette, 14, { speed: 4.2, size: 3.6, grav: 0.08 });
            api.juice.burst(rb.x + rb.w * 0.5, rb.y + rb.h * 0.5, palette, 14, { speed: 4.2, size: 3.6, grav: 0.08 });

            const scale = [64, 67, 69, 71, 74, 76, 79, 83];
            const mNote = scale[(combo - 1) % scale.length];
            api.sfx.playInstrument(mNote, { patch: 'celesta', dur: 0.42, vol: 0.17, pan });
            if (combo >= 2) {
              api.sfx.playInstrument(mNote + 4, { patch: 'rhodes', when: api.sfx.now() + 0.06, dur: 0.45, vol: 0.14 });
            }

            if (mode === 'blitz') {
              const pts = 50 * Math.min(5, combo);
              score += pts;
              blitzTime = Math.min(75, blitzTime + 3);
              api.juice.popup(rb.x + rb.w * 0.5, rb.y, `+${pts} · +3s`, '#be185d', 15);
            } else if (mode === 'zen') {
              score++;
            } else {
              score += 25 * combo;
              if (combo >= 2) api.juice.popup(rb.x + rb.w * 0.5, rb.y, `×${combo} HARMONY`, '#b45309', 15);
            }
            updateHeaderStat();

            // Check board clear
            if (cards.every((c) => c.matched)) {
              api.sfx.fanfare(1);
              if (mode === 'blitz') {
                score += 150;
                blitzTime = Math.min(75, blitzTime + 5);
                api.juice.popup(cv.w * 0.5, cv.h * 0.48, 'BOARD CLEAR +150 · +5s!', '#be185d', 20);
                resolvePair = { boardClear: true };
                resolveAt = now + 520;
              } else if (mode === 'campaign') {
                const st = CAMPAIGN_STAGES[stageIdx];
                const earned = moves <= st.star3 ? 3 : moves <= st.star2 ? 2 : 1;
                if (!save.stars) save.stars = [0, 0, 0, 0];
                if (earned > (save.stars[stageIdx] || 0)) save.stars[stageIdx] = earned;
                const nextIdx = (stageIdx + 1) % CAMPAIGN_STAGES.length;
                save.stageIdx = nextIdx;
                api.writeSave(save);
                stageBanner = {
                  title: st.title,
                  stars: earned,
                  moves,
                  cta: stageIdx < CAMPAIGN_STAGES.length - 1 ? 'Tap for Next Stage' : 'Tap to Replay Campaign',
                  nextFn: () => { stageIdx = nextIdx; dealBoard(false); },
                };
              } else {
                stageBanner = {
                  title: 'Table Cleared',
                  stars: 0,
                  moves,
                  cta: 'Tap for a Fresh Deal',
                  nextFn: () => dealBoard(false),
                };
              }
            }
          } else {
            combo = 0;
            resolvePair = [a, b];
            resolveAt = now + 580;
            cards[a].shakeAt = now + 180;
            cards[b].shakeAt = now + 180;
            updateHeaderStat();
          }
        }
      }

      function onPointerDown(e) {
        computeLayout();
        if (stageBanner) {
          stageBanner.nextFn();
          api.sfx.click();
          return;
        }
        if (blitzOver) {
          dealBoard(false);
          api.sfx.click();
          return;
        }
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        for (let i = 0; i < cards.length; i++) {
          const cr = cardRect(i);
          if (x >= cr.x && x <= cr.x + cr.w && y >= cr.y && y <= cr.y + cr.h) {
            onCardTap(i);
            return;
          }
        }
      }

      canvas.addEventListener('pointerdown', onPointerDown);

      api.setControls([
        { label: 'Campaign', radioGroup: 'amm', active: mode === 'campaign', onClick: () => { mode = 'campaign'; save.mode = mode; api.writeSave(save); dealBoard(false); } },
        { label: 'Time Blitz', radioGroup: 'amm', active: mode === 'blitz', onClick: () => { mode = 'blitz'; save.mode = mode; api.writeSave(save); dealBoard(false); } },
        { label: 'Zen', radioGroup: 'amm', active: mode === 'zen', onClick: () => { mode = 'zen'; save.mode = mode; api.writeSave(save); dealBoard(false); } },
        { sep: true },
        { id: 'arc-mem-peek', label: 'Peek (1)', onClick: triggerPeek },
      ]);
      api.onReset(() => {
        if (mode === 'campaign') stageIdx = 0;
        dealBoard(false);
      });
      dealBoard(false);

      function drawCardBack(w, h) {
        // Warm rose-burgundy linen card back with geometric gold filigree
        const grad = ctx.createLinearGradient(-w * 0.5, -h * 0.5, w * 0.5, h * 0.5);
        grad.addColorStop(0, '#5c1d34');
        grad.addColorStop(1, '#3b1222');
        ctx.fillStyle = grad;
        rrect(ctx, -w * 0.5, -h * 0.5, w, h, 11);
        ctx.fill();

        // Outer ivory edge
        ctx.strokeStyle = '#f5ead6';
        ctx.lineWidth = 2;
        rrect(ctx, -w * 0.5 + 1.2, -h * 0.5 + 1.2, w - 2.4, h - 2.4, 10);
        ctx.stroke();

        // Inner gold hairline frame
        ctx.strokeStyle = 'rgba(232,193,122,0.72)';
        ctx.lineWidth = 1;
        rrect(ctx, -w * 0.5 + 5.5, -h * 0.5 + 5.5, w - 11, h - 11, 6.5);
        ctx.stroke();

        // Central compass star filigree
        const mr = Math.min(w, h) * 0.24;
        ctx.strokeStyle = 'rgba(232,193,122,0.78)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(0, 0, mr * 0.85, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = '#e8c17a';
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const rad = i % 2 === 0 ? mr : mr * 0.34;
          if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
          else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
      }

      function drawCardFace(card, w, h) {
        ctx.fillStyle = card.em.bg;
        rrect(ctx, -w * 0.5, -h * 0.5, w, h, 11);
        ctx.fill();

        // Rose-gold editorial border
        ctx.strokeStyle = card.matched ? '#d4a34a' : '#c99b88';
        ctx.lineWidth = card.matched ? 2 : 1.35;
        rrect(ctx, -w * 0.5 + 1, -h * 0.5 + 1, w - 2, h - 2, 10);
        ctx.stroke();

        // Inner hairline
        ctx.strokeStyle = 'rgba(180,126,95,0.28)';
        ctx.lineWidth = 0.8;
        rrect(ctx, -w * 0.5 + 4.5, -h * 0.5 + 4.5, w - 9, h - 9, 7);
        ctx.stroke();

        // Emblem
        ctx.save();
        ctx.translate(0, -h * 0.06);
        drawEmblem(ctx, card.em.id, card.em.c1, card.em.c2, Math.min(w, h) * 0.31);
        ctx.restore();

        // Editorial serif caption
        ctx.fillStyle = '#5c4b41';
        ctx.font = `700 ${Math.max(8, Math.floor(w * 0.135))}px Georgia, "Times New Roman", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(card.em.name, 0, h * 0.37);
      }

      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        const dt = Math.min(40, now - lastT);
        lastT = now;
        computeLayout();
        api.juice.step(dt);

        // Blitz countdown
        if (mode === 'blitz' && !blitzOver && !stageBanner) {
          blitzTime = Math.max(0, blitzTime - dt / 1000);
          if (blitzTime <= 0) {
            blitzOver = true;
            if (score > (save.blitzBest || 0)) {
              save.blitzBest = score;
              api.writeSave(save);
            }
            api.sfx.fail();
          }
          updateHeaderStat();
        }

        // Resolve mismatch or blitz board clear
        if (resolvePair && now >= resolveAt) {
          if (resolvePair.boardClear) {
            resolvePair = null;
            dealBoard(true);
          } else {
            const [a, b] = resolvePair;
            if (cards[a]) cards[a].flipped = false;
            if (cards[b]) cards[b].flipped = false;
            open = [];
            resolvePair = null;
            api.sfx.cardFlick(0);
          }
        }
        if (peekUntil && now >= peekUntil) {
          peekUntil = 0;
          syncPeekButton();
          api.sfx.cardFlick(0);
        }

        // Warm Editorial Ivory Linen Background
        const bg = ctx.createLinearGradient(0, 0, 0, cv.h);
        bg.addColorStop(0, '#f8f3ea');
        bg.addColorStop(1, '#ede4d5');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cv.w, cv.h);
        if (grain) {
          ctx.fillStyle = grain;
          ctx.fillRect(0, 0, cv.w, cv.h);
        }

        // Subtle decorative gold corner rule
        ctx.strokeStyle = 'rgba(180,130,90,0.22)';
        ctx.lineWidth = 1;
        rrect(ctx, 8, 8, cv.w - 16, cv.h - 16, 16);
        ctx.stroke();

        // Top HUD Strip
        ctx.fillStyle = '#3a2d26';
        ctx.font = '700 13px Georgia, "Times New Roman", serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        if (mode === 'campaign') {
          const st = CAMPAIGN_STAGES[stageIdx];
          ctx.fillText(st.title, 20, 28);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#9a6b4a';
          ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(`3★ ≤${st.star3} · Moves: ${moves}`, cv.w - 20, 28);
        } else if (mode === 'blitz') {
          ctx.fillText(`BLITZ · ${score} pts${combo > 1 ? ` · ×${combo}` : ''}`, 20, 24);
          ctx.textAlign = 'right';
          ctx.fillStyle = blitzTime < 10 ? '#dc2626' : '#9f1239';
          ctx.font = '800 14px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(`${Math.ceil(blitzTime)}s`, cv.w - 20, 24);
          // Timer bar
          const bx = 20, bw = cv.w - 40;
          ctx.fillStyle = 'rgba(58,45,38,0.12)';
          rrect(ctx, bx, 38, bw, 6, 3);
          ctx.fill();
          ctx.fillStyle = blitzTime < 10 ? '#ef4444' : '#be185d';
          rrect(ctx, bx, 38, bw * clamp(blitzTime / 60, 0, 1), 6, 3);
          ctx.fill();
        } else {
          ctx.fillText('Zen Table · Untimed', 20, 28);
          ctx.textAlign = 'right';
          ctx.fillStyle = '#9a6b4a';
          ctx.font = '600 12px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(`Moves: ${moves} · Pairs: ${score}`, cv.w - 20, 28);
        }

        // Draw 3D Flipping Cards
        const isPeeking = now < peekUntil;
        for (let i = 0; i < cards.length; i++) {
          const card = cards[i];
          const cr = cardRect(i);
          const targetFlip = card.flipped || card.matched || isPeeking ? 1 : 0;
          const speed = dt * 0.0115;
          if (card.flipAnim < targetFlip) card.flipAnim = Math.min(targetFlip, card.flipAnim + speed);
          else if (card.flipAnim > targetFlip) card.flipAnim = Math.max(targetFlip, card.flipAnim - speed);

          const cx = cr.x + cr.w * 0.5;
          const cy = cr.y + cr.h * 0.5;
          const angle = card.flipAnim * Math.PI;
          const cosA = Math.cos(angle);
          const showFace = card.flipAnim >= 0.5;
          const scaleX = Math.max(0.03, Math.abs(cosA));
          const lift = Math.sin(angle) * 7;

          let shakeX = 0;
          if (card.shakeAt && now >= card.shakeAt && now - card.shakeAt < 260) {
            shakeX = Math.sin(((now - card.shakeAt) / 260) * Math.PI * 5) * 4.5;
          }
          let matchScale = 1;
          if (card.matchAnim && now - card.matchAnim < 260) {
            matchScale = 1 + Math.sin(((now - card.matchAnim) / 260) * Math.PI) * 0.1;
          }

          ctx.save();
          ctx.translate(cx + shakeX, cy - lift);
          // Warm paper table shadow
          ctx.fillStyle = `rgba(60,40,25,${0.12 + lift * 0.008})`;
          rrect(ctx, -cr.w * 0.48 * scaleX, -cr.h * 0.46 + 4 + lift * 0.5, cr.w * 0.96 * scaleX, cr.h * 0.96, 11);
          ctx.fill();

          ctx.scale(scaleX * matchScale, matchScale);
          ctx.globalAlpha = card.matched && !card.matchAnim ? 0.78 : card.matched && now - card.matchAnim > 320 ? 0.78 : 1;
          if (showFace) drawCardFace(card, cr.w, cr.h);
          else drawCardBack(cr.w, cr.h);
          ctx.restore();
        }

        // Stage Clear / Blitz Over Editorial Card
        if (stageBanner || blitzOver) {
          ctx.fillStyle = 'rgba(35,27,22,0.58)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          const pw = Math.min(310, cv.w - 40);
          const ph = 186;
          const px = (cv.w - pw) * 0.5;
          const py = (cv.h - ph) * 0.5;

          ctx.fillStyle = '#fbf7ef';
          rrect(ctx, px, py, pw, ph, 18);
          ctx.fill();
          ctx.strokeStyle = '#c99b88';
          ctx.lineWidth = 2;
          rrect(ctx, px, py, pw, ph, 18);
          ctx.stroke();

          ctx.textAlign = 'center';
          ctx.fillStyle = '#3a2d26';
          ctx.font = '700 22px Georgia, "Times New Roman", serif';
          ctx.fillText(blitzOver ? 'Time Up!' : stageBanner.title, cv.w * 0.5, py + 44);

          if (blitzOver) {
            ctx.fillStyle = '#be185d';
            ctx.font = '800 32px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.fillText(`${score} pts`, cv.w * 0.5, py + 94);
            ctx.fillStyle = '#7a6558';
            ctx.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.fillText(`Best Blitz: ${save.blitzBest || score} · Tap to play again`, cv.w * 0.5, py + 144);
          } else {
            if (stageBanner.stars > 0) {
              ctx.fillStyle = '#d97706';
              ctx.font = '700 30px sans-serif';
              ctx.fillText('★'.repeat(stageBanner.stars) + '☆'.repeat(3 - stageBanner.stars), cv.w * 0.5, py + 90);
            }
            ctx.fillStyle = '#7a6558';
            ctx.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.fillText(`Cleared in ${stageBanner.moves} moves`, cv.w * 0.5, py + 124);
            ctx.fillStyle = '#be185d';
            ctx.font = '700 14px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.fillText(stageBanner.cta, cv.w * 0.5, py + 154);
          }
        }

        api.juice.drawFX(ctx, cv.w, cv.h);
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onPointerDown);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     19. ABYSS LABYRINTH — Torchlit Roguelite Dungeon Explorer
     ======================================================================== */
  register('offline-maze', {
    title: 'Abyss Labyrinth',
    sub: 'Torchlit roguelite · Sentinels · Runes · Upgrades',
    group: 'puzzle',
    accent: '#f59e0b',
    surface: 'dark',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;

      const save = api.loadSave({ bestFloor: 1, bestGold: 0 });

      let floor = 1;
      let cols = 13, rows = 15;
      let maze = [];
      let seen = [];
      let player = { x: 1.5, y: 1.5, vx: 0, vy: 0, hp: 3, maxHp: 3, invulnUntil: 0, speedLv: 0, torchLv: 0, compassLv: 0 };
      let gold = 0;
      let flares = 2;
      const cfg = api.setSettings([
        { key: 'torchBonus', label: 'Torch Radius', sub: 'Visibility range in the dark', type: 'select', default: '0', options: [
          { value: '0', label: 'Standard' },
          { value: '1.2', label: 'Wide Lantern' },
          { value: '2.4', label: 'Blazing Sun' },
        ]},
        { key: 'startFlares', label: 'Starting Flares', sub: 'Stun flares per run', type: 'select', default: '2', options: [
          { value: '2', label: '2 Classic' },
          { value: '3', label: '3 Tactical' },
          { value: '5', label: '5 Abundant' },
        ]},
        { key: 'moveSpeed', label: 'Move Speed', sub: 'Explorer pace', type: 'select', default: '1', options: [
          { value: '0.88', label: '0.9x Careful' },
          { value: '1', label: '1.0x Classic' },
          { value: '1.25', label: '1.25x Swift' },
        ]},
        { key: 'haptics', label: 'Dungeon Haptics', sub: 'Vibrate on hits & keys', type: 'toggle', default: true },
      ]);
      let flareActiveUntil = 0;
      let compassPulseAt = 0;
      let compassCooldownUntil = 0;
      let keys = []; // { x, y, taken }
      let chests = []; // { x, y, opened }
      let runes = []; // { x, y, pairId, col }
      let runeCooldownUntil = 0;
      let sentinels = []; // { x, y, dir, angle, turnSpeed, speed, stunUntil, patrolPath }
      let exit = { x: 1, y: 1 };
      let shopOpen = false;
      let gameOver = false;
      let cam = { x: 1.5, y: 1.5 };
      let embers = [];

      // Input: virtual thumbstick + keys
      const heldKeys = new Set();
      let stick = null; // { id, ox, oy, cx, cy, dx, dy }
      let shopCards = [];

      function isWall(gx, gy) {
        if (gx < 0 || gy < 0 || gx >= cols || gy >= rows) return true;
        return maze[gy][gx] === 1;
      }

      // Fast grid line-of-sight for dynamic torch shadows
      function hasLOS(x0, y0, x1, y1) {
        const dx = x1 - x0;
        const dy = y1 - y0;
        const dist = Math.hypot(dx, dy);
        const steps = Math.ceil(dist * 3.2);
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          const gx = Math.floor(x0 + dx * t);
          const gy = Math.floor(y0 + dy * t);
          if (isWall(gx, gy)) return false;
        }
        return true;
      }

      function genDungeon(w, h) {
        const g = Array.from({ length: h }, () => new Uint8Array(w).fill(1));
        const stack = [[1, 1]];
        g[1][1] = 0;
        while (stack.length) {
          const [cx, cy] = stack[stack.length - 1];
          const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]].sort(() => Math.random() - 0.5);
          let carved = false;
          for (const [dx, dy] of dirs) {
            const nx = cx + dx, ny = cy + dy;
            if (nx > 0 && nx < w - 1 && ny > 0 && ny < h - 1 && g[ny][nx] === 1) {
              g[cy + dy / 2][cx + dx / 2] = 0;
              g[ny][nx] = 0;
              stack.push([nx, ny]);
              carved = true;
              break;
            }
          }
          if (!carved) stack.pop();
        }
        // Braid ~14% of interior walls to create stealth loops
        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            if (g[y][x] === 1) {
              const horiz = g[y][x - 1] === 0 && g[y][x + 1] === 0 && g[y - 1][x] === 1 && g[y + 1][x] === 1;
              const vert = g[y - 1][x] === 0 && g[y + 1][x] === 0 && g[y][x - 1] === 1 && g[y][x + 1] === 1;
              if ((horiz || vert) && Math.random() < 0.14) g[y][x] = 0;
            }
          }
        }
        return g;
      }

      function bfsDistances(sx, sy) {
        const dist = Array.from({ length: rows }, () => new Int16Array(cols).fill(-1));
        const q = [[sx, sy]];
        dist[sy][sx] = 0;
        let head = 0;
        while (head < q.length) {
          const [x, y] = q[head++];
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy;
            if (nx >= 0 && nx < cols && ny >= 0 && ny < rows && maze[ny][nx] === 0 && dist[ny][nx] === -1) {
              dist[ny][nx] = dist[y][x] + 1;
              q.push([nx, ny]);
            }
          }
        }
        return dist;
      }

      function syncButtons() {
        const fb = document.getElementById('arc-mz-flare');
        if (fb) {
          const sp = fb.querySelector('span:last-child');
          if (sp) sp.textContent = `🔥 Flare (${flares})`;
        }
        const cb = document.getElementById('arc-mz-ping');
        if (cb) {
          const sp = cb.querySelector('span:last-child');
          if (sp) sp.textContent = `🧭 Compass`;
        }
      }

      function startFloor() {
        cols = Math.min(23, 13 + Math.floor((floor - 1) / 2) * 2);
        rows = Math.min(25, 15 + Math.floor((floor - 1) / 2) * 2);
        maze = genDungeon(cols, rows);
        seen = Array.from({ length: rows }, () => new Uint8Array(cols));
        player.x = 1.5;
        player.y = 1.5;
        cam.x = 1.5;
        cam.y = 1.5;

        const dist = bfsDistances(1, 1);
        const cells = [];
        for (let r = 1; r < rows - 1; r++) {
          for (let c = 1; c < cols - 1; c++) {
            if (maze[r][c] === 0 && dist[r][c] > 0) cells.push({ x: c, y: r, d: dist[r][c] });
          }
        }
        cells.sort((a, b) => b.d - a.d);

        const used = new Set(['1,1']);
        const pickFar = (minD, preferFar = true) => {
          const pool = cells.filter((c) => !used.has(`${c.x},${c.y}`) && c.d >= minD);
          if (!pool.length) return null;
          const chosen = preferFar ? pool[Math.floor(Math.random() * Math.min(5, pool.length))] : pool[Math.floor(Math.random() * pool.length)];
          used.add(`${chosen.x},${chosen.y}`);
          return chosen;
        };

        // Locked Exit Portal at farthest point
        const ex = pickFar(6, true) || { x: cols - 2, y: rows - 2 };
        exit = { x: ex.x + 0.5, y: ex.y + 0.5 };

        // Gold Keys (1 on floors 1-2, 2 on floors 3+)
        const keyCount = floor >= 3 ? 2 : 1;
        keys = [];
        for (let i = 0; i < keyCount; i++) {
          const k = pickFar(5, false);
          if (k) keys.push({ x: k.x + 0.5, y: k.y + 0.5, taken: false });
        }

        // Treasure Chests (2-4 per floor)
        const chestCount = Math.min(4, 2 + Math.floor(floor / 2));
        chests = [];
        for (let i = 0; i < chestCount; i++) {
          const ch = pickFar(4, false);
          if (ch) chests.push({ x: ch.x + 0.5, y: ch.y + 0.5, opened: false });
        }

        // Paired Teleport Runes (1 pair on floor 2+, 2 pairs on floor 5+)
        runes = [];
        const runePairs = floor >= 5 ? 2 : floor >= 2 ? 1 : 0;
        const runeCols = ['#38bdf8', '#e879f9'];
        for (let p = 0; p < runePairs; p++) {
          const a = pickFar(3, false);
          const b = pickFar(7, true);
          if (a && b) {
            runes.push({ x: a.x + 0.5, y: a.y + 0.5, pairId: p, col: runeCols[p] });
            runes.push({ x: b.x + 0.5, y: b.y + 0.5, pairId: p, col: runeCols[p] });
          }
        }

        // Patrolling Shadow Sentinels
        sentinels = [];
        const sentCount = Math.min(5, 1 + Math.floor(floor * 0.75));
        for (let i = 0; i < sentCount; i++) {
          const sp = pickFar(6, false);
          if (!sp) continue;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          const validDir = dirs.find(([dx, dy]) => !isWall(sp.x + dx, sp.y + dy)) || [1, 0];
          sentinels.push({
            x: sp.x + 0.5,
            y: sp.y + 0.5,
            vx: validDir[0],
            vy: validDir[1],
            angle: Math.atan2(validDir[1], validDir[0]),
            speed: 1.45 + Math.min(1.1, floor * 0.14),
            stunUntil: 0,
            thinkAt: 0,
          });
        }

        if (floor > (save.bestFloor || 1)) {
          save.bestFloor = floor;
          api.writeSave(save);
        }
        shopOpen = false;
        syncButtons();
        api.setScore(floor, `Floor ${floor}`);
      }

      function startNewRun() {
        floor = 1;
        gold = 0;
        flares = Number(cfg.startFlares) || 2;
        flareActiveUntil = 0;
        compassPulseAt = 0;
        compassCooldownUntil = 0;
        gameOver = false;
        shopOpen = false;
        player = { x: 1.5, y: 1.5, vx: 0, vy: 0, hp: 3, maxHp: 3, invulnUntil: 0, speedLv: 0, torchLv: 0, compassLv: 0 };
        startFloor();
      }

      function triggerFlare() {
        if (shopOpen || gameOver) return;
        const now = performance.now();
        if (flares <= 0) {
          api.sfx.woodClack(0.65);
          api.juice.popup(cv.w * 0.5, cv.h * 0.36, 'No Flares! Open Chests', '#fb7185', 15);
          return;
        }
        flares--;
        flareActiveUntil = now + 4500;
        for (const s of sentinels) s.stunUntil = now + 4500;
        // Reveal large radius into seen memory
        const px = Math.floor(player.x), py = Math.floor(player.y);
        for (let r = Math.max(0, py - 8); r <= Math.min(rows - 1, py + 8); r++) {
          for (let c = Math.max(0, px - 8); c <= Math.min(cols - 1, px + 8); c++) {
            if (Math.hypot(c - px, r - py) <= 8) seen[r][c] = 1;
          }
        }
        api.juice.flash('#fef08a', 0.34);
        api.juice.shake(7);
        api.juice.burst(cv.w * 0.5, cv.h * 0.5, ['#fef08a', '#f59e0b', '#fb923c', '#ffffff'], 28, { speed: 6.5, size: 4.5, grav: 0 });
        api.juice.popup(cv.w * 0.5, cv.h * 0.4, 'SOLAR FLARE · SENTINELS STUNNED!', '#fde047', 16);
        api.sfx.fanfare(0);
        syncButtons();
      }

      function triggerCompass() {
        if (shopOpen || gameOver) return;
        const now = performance.now();
        const cd = Math.max(3000, 9000 - player.compassLv * 2200);
        if (now < compassCooldownUntil) {
          const left = Math.ceil((compassCooldownUntil - now) / 1000);
          api.juice.popup(cv.w * 0.5, cv.h * 0.4, `Compass ready in ${left}s`, '#38bdf8', 14);
          return;
        }
        compassPulseAt = now;
        compassCooldownUntil = now + cd;
        api.sfx.playInstrument(76, { patch: 'celesta', dur: 0.45, vol: 0.18 });
        api.sfx.playInstrument(83, { patch: 'celesta', when: api.sfx.now() + 0.08, dur: 0.45, vol: 0.14 });
      }

      function getShopItems() {
        return [
          {
            id: 'torch',
            title: 'Torch Radius+',
            desc: `Light +1.2 tiles (Lv.${player.torchLv + 1})`,
            cost: 25 + player.torchLv * 20,
            col: '#f59e0b',
            buy: () => { player.torchLv++; },
          },
          {
            id: 'boots',
            title: 'Swift Boots',
            desc: `Move speed +18% (Lv.${player.speedLv + 1})`,
            cost: 30 + player.speedLv * 25,
            col: '#38bdf8',
            buy: () => { player.speedLv++; },
          },
          {
            id: 'compass',
            title: 'Compass Pulse',
            desc: `Faster sonar & longer reveal (Lv.${player.compassLv + 1})`,
            cost: 20 + player.compassLv * 20,
            col: '#34d399',
            buy: () => { player.compassLv++; compassCooldownUntil = 0; },
          },
          {
            id: 'flare',
            title: player.hp < player.maxHp ? 'Mend + Flare' : 'Torch Flare ×2',
            desc: player.hp < player.maxHp ? 'Restore 1 Heart & +1 Flare' : 'Add 2 stun flares',
            cost: 25,
            col: '#fb7185',
            buy: () => {
              if (player.hp < player.maxHp) { player.hp++; flares += 1; }
              else flares += 2;
            },
          },
        ];
      }

      function pt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function onPointerDown(e) {
        const p = pt(e);
        if (gameOver) {
          startNewRun();
          api.sfx.click();
          return;
        }
        if (shopOpen) {
          for (const sc of shopCards) {
            if (p.x >= sc.x && p.x <= sc.x + sc.w && p.y >= sc.y && p.y <= sc.y + sc.h) {
              if (sc.descend) {
                floor++;
                api.sfx.fanfare(0);
                startFloor();
                return;
              }
              if (gold >= sc.item.cost) {
                gold -= sc.item.cost;
                sc.item.buy();
                api.sfx.playInstrument(74, { patch: 'celesta', dur: 0.32, vol: 0.18 });
                api.juice.popup(sc.x + sc.w * 0.5, sc.y + 12, 'UPGRADED!', sc.item.col, 15);
                syncButtons();
              } else {
                api.sfx.woodClack(0.65);
                api.juice.popup(sc.x + sc.w * 0.5, sc.y + 12, 'Need More Gold', '#fb7185', 14);
              }
              return;
            }
          }
          return;
        }

        // Virtual thumbstick anywhere on screen
        stick = { id: e.pointerId, ox: p.x, oy: p.y, cx: p.x, cy: p.y, dx: 0, dy: 0 };
      }

      function onPointerMove(e) {
        if (!stick || e.pointerId !== stick.id) return;
        const p = pt(e);
        const rx = p.x - stick.ox;
        const ry = p.y - stick.oy;
        const maxR = 46;
        const d = Math.hypot(rx, ry);
        if (d > maxR) {
          stick.cx = stick.ox + (rx / d) * maxR;
          stick.cy = stick.oy + (ry / d) * maxR;
          stick.dx = rx / d;
          stick.dy = ry / d;
        } else {
          stick.cx = p.x;
          stick.cy = p.y;
          stick.dx = d > 6 ? rx / maxR : 0;
          stick.dy = d > 6 ? ry / maxR : 0;
        }
      }

      function onPointerUp(e) {
        if (stick && e.pointerId === stick.id) stick = null;
      }

      let dashCooldownUntil = 0;
      let lastFace = { x: 1, y: 0 };
      function triggerDash() {
        const now = performance.now();
        if (shopOpen || gameOver || now < dashCooldownUntil) return;
        dashCooldownUntil = now + 2600;
        let dx = 0, dy = 0;
        if (heldKeys.has('arrowleft') || heldKeys.has('a')) dx -= 1;
        if (heldKeys.has('arrowright') || heldKeys.has('d')) dx += 1;
        if (heldKeys.has('arrowup') || heldKeys.has('w')) dy -= 1;
        if (heldKeys.has('arrowdown') || heldKeys.has('s')) dy += 1;
        if (stick && (Math.abs(stick.dx) > 0.15 || Math.abs(stick.dy) > 0.15)) {
          dx = stick.dx; dy = stick.dy;
        }
        const m = Math.hypot(dx, dy);
        if (m > 0.05) { dx /= m; dy /= m; lastFace = { x: dx, y: dy }; }
        else { dx = lastFace.x; dy = lastFace.y; }
        for (let step = 0; step < 8; step++) {
          moveWithCollision(player, dx * 0.26, dy * 0.26, 0.27);
        }
        player.invulnUntil = Math.max(player.invulnUntil, now + 750);
        api.sfx.whoosh(1.4, 0);
        api.juice.popup(cv.w * 0.5, cv.h * 0.42, '⚡ SHADOW DASH!', '#38bdf8', 15);
        if (cfg.haptics) api.sfx.haptic(10);
      }

      function onKeyDown(e) {
        const k = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) {
          e.preventDefault();
          heldKeys.add(k);
        } else if (k === 'shift' || k === 'q') {
          e.preventDefault();
          triggerDash();
        } else if (k === ' ' || k === 'f') {
          e.preventDefault();
          triggerFlare();
        } else if (k === 'e' || k === 'c') {
          triggerCompass();
        }
      }
      function onKeyUp(e) {
        heldKeys.delete(e.key.toLowerCase());
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);

      api.setControls([
        { id: 'arc-mz-dash', label: '⚡ Dash', onClick: triggerDash },
        { id: 'arc-mz-flare', label: '🔥 Flare (2)', onClick: triggerFlare },
        { id: 'arc-mz-ping', label: '🧭 Compass', onClick: triggerCompass },
        { sep: true },
        { label: 'New Run', onClick: startNewRun },
      ]);
      api.onReset(startNewRun);
      startNewRun();

      function moveWithCollision(ent, dx, dy, rad) {
        const tryPos = (nx, ny) => {
          const pts = [
            [nx - rad, ny - rad],
            [nx + rad, ny - rad],
            [nx - rad, ny + rad],
            [nx + rad, ny + rad],
          ];
          return pts.every(([px, py]) => !isWall(Math.floor(px), Math.floor(py)));
        };
        if (tryPos(ent.x + dx, ent.y)) ent.x += dx;
        if (tryPos(ent.x, ent.y + dy)) ent.y += dy;
      }

      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        const dt = Math.min(40, now - lastT);
        const dtS = dt / 1000;
        lastT = now;
        api.juice.step(dt);

        const tileSize = Math.floor(clamp(Math.min(cv.w / 10.5, cv.h / 13), 28, 44));
        const torchRad = 3.9 + (Number(cfg.torchBonus) || 0) + player.torchLv * 1.15 + (now < flareActiveUntil ? 4.4 : 0);
        const flicker = Math.sin(now * 0.013) * 0.14 + Math.sin(now * 0.031) * 0.07;

        // Update simulation when playing
        if (!shopOpen && !gameOver) {
          let ix = 0, iy = 0;
          if (heldKeys.has('arrowleft') || heldKeys.has('a')) ix -= 1;
          if (heldKeys.has('arrowright') || heldKeys.has('d')) ix += 1;
          if (heldKeys.has('arrowup') || heldKeys.has('w')) iy -= 1;
          if (heldKeys.has('arrowdown') || heldKeys.has('s')) iy += 1;
          if (stick && (stick.dx !== 0 || stick.dy !== 0)) {
            ix = stick.dx;
            iy = stick.dy;
          }
          const mag = Math.hypot(ix, iy);
          if (mag > 1) { ix /= mag; iy /= mag; }
          const mSpd = Number(cfg.moveSpeed) || 1;
          ix *= mSpd;
          iy *= mSpd;
          const spd = (3.65 + player.speedLv * 0.65) * dtS;
          moveWithCollision(player, ix * spd, iy * spd, 0.27);

          // Update Fog-of-War Explored Memory
          const rCheck = Math.ceil(torchRad);
          const px = Math.floor(player.x), py = Math.floor(player.y);
          for (let r = Math.max(0, py - rCheck); r <= Math.min(rows - 1, py + rCheck); r++) {
            for (let c = Math.max(0, px - rCheck); c <= Math.min(cols - 1, px + rCheck); c++) {
              const d = Math.hypot(c + 0.5 - player.x, r + 0.5 - player.y);
              if (d <= torchRad && (seen[r][c] || hasLOS(player.x, player.y, c + 0.5, r + 0.5))) {
                seen[r][c] = 1;
              }
            }
          }

          // Smooth camera follow
          cam.x += (player.x - cam.x) * Math.min(1, dtS * 9);
          cam.y += (player.y - cam.y) * Math.min(1, dtS * 9);

          // Collect Keys
          for (const k of keys) {
            if (!k.taken && Math.hypot(player.x - k.x, player.y - k.y) < 0.52) {
              k.taken = true;
              api.sfx.playInstrument(74, { patch: 'celesta', dur: 0.35, vol: 0.19 });
              api.sfx.playInstrument(81, { patch: 'celesta', when: api.sfx.now() + 0.07, dur: 0.4, vol: 0.16 });
              api.juice.popup(cv.w * 0.5, cv.h * 0.42, 'GOLD KEY FOUND!', '#fde047', 17);
            }
          }

          // Open Treasure Chests
          for (const ch of chests) {
            if (!ch.opened && Math.hypot(player.x - ch.x, player.y - ch.y) < 0.55) {
              ch.opened = true;
              const coin = 18 + Math.floor(Math.random() * 18) + floor * 3;
              gold += coin;
              const bonusFlare = Math.random() < 0.65;
              if (bonusFlare) flares++;
              if (gold > (save.bestGold || 0)) { save.bestGold = gold; api.writeSave(save); }
              api.sfx.playInstrument(69, { patch: 'marimba', dur: 0.25, vol: 0.18 });
              api.sfx.playInstrument(76, { patch: 'celesta', when: api.sfx.now() + 0.07, dur: 0.32, vol: 0.17 });
              api.juice.popup(cv.w * 0.5, cv.h * 0.42, bonusFlare ? `+${coin}g & +1 FLARE!` : `+${coin} GOLD!`, '#fbbf24', 16);
              syncButtons();
            }
          }

          // Paired Teleport Runes
          if (now >= runeCooldownUntil) {
            for (const rn of runes) {
              if (Math.hypot(player.x - rn.x, player.y - rn.y) < 0.42) {
                const twin = runes.find((other) => other !== rn && other.pairId === rn.pairId);
                if (twin) {
                  player.x = twin.x;
                  player.y = twin.y;
                  cam.x = twin.x;
                  cam.y = twin.y;
                  runeCooldownUntil = now + 1500;
                  api.sfx.playInstrument(79, { patch: 'celesta', dur: 0.4, vol: 0.19 });
                  api.juice.flash(rn.col, 0.22);
                  api.juice.popup(cv.w * 0.5, cv.h * 0.42, 'RUNE WARP!', rn.col, 17);
                  break;
                }
              }
            }
          }

          // Patrolling Shadow Sentinels
          for (const s of sentinels) {
            if (now < s.stunUntil) continue;
            const nx = s.x + s.vx * s.speed * dtS;
            const ny = s.y + s.vy * s.speed * dtS;
            const aheadX = Math.floor(nx + s.vx * 0.34);
            const aheadY = Math.floor(ny + s.vy * 0.34);
            if (isWall(aheadX, aheadY) || now > s.thinkAt) {
              const gx = Math.floor(s.x), gy = Math.floor(s.y);
              const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => !isWall(gx + dx, gy + dy));
              const nonRev = opts.filter(([dx, dy]) => !(dx === -s.vx && dy === -s.vy));
              const pick = (nonRev.length ? nonRev : opts)[Math.floor(Math.random() * (nonRev.length ? nonRev.length : opts.length))] || [0, 0];
              if (isWall(aheadX, aheadY) || Math.hypot(s.x - (gx + 0.5), s.y - (gy + 0.5)) < 0.14) {
                s.vx = pick[0];
                s.vy = pick[1];
                s.thinkAt = now + 1200 + Math.random() * 1400;
              }
            }
            moveWithCollision(s, s.vx * s.speed * dtS, s.vy * s.speed * dtS, 0.28);
            const targetAng = Math.atan2(s.vy, s.vx);
            let diff = targetAng - s.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            s.angle += diff * Math.min(1, dtS * 7);

            // Check vision cone or direct contact
            if (now >= player.invulnUntil) {
              const distP = Math.hypot(player.x - s.x, player.y - s.y);
              const angToP = Math.atan2(player.y - s.y, player.x - s.x);
              let ad = angToP - s.angle;
              while (ad > Math.PI) ad -= Math.PI * 2;
              while (ad < -Math.PI) ad += Math.PI * 2;
              const spotted = distP < 0.48 || (distP < 2.65 && Math.abs(ad) < 0.42 && hasLOS(s.x, s.y, player.x, player.y));
              if (spotted) {
                player.hp--;
                player.invulnUntil = now + 1800;
                api.juice.shake(10);
                api.juice.flash('#ef4444', 0.32);
                api.sfx.explosion(false);
                api.juice.popup(cv.w * 0.5, cv.h * 0.42, player.hp > 0 ? 'SPOTTED! -1 ♥' : 'FALLEN IN THE ABYSS', '#fb7185', 18);
                if (player.hp <= 0) {
                  gameOver = true;
                  api.sfx.fail();
                }
              }
            }
          }

          // Check Unlocked Exit Portal
          const allKeys = keys.every((k) => k.taken);
          if (allKeys && Math.hypot(player.x - exit.x, player.y - exit.y) < 0.52) {
            gold += 15 + floor * 5;
            api.sfx.fanfare(1);
            shopOpen = true;
            stick = null;
          }

          // Spawn warm drifting torch embers
          if (Math.random() < 0.35) {
            embers.push({
              x: player.x + (Math.random() - 0.5) * 0.4,
              y: player.y + (Math.random() - 0.5) * 0.4,
              vx: (Math.random() - 0.5) * 0.4,
              vy: -0.6 - Math.random() * 0.6,
              life: 1,
            });
          }
          for (let i = embers.length - 1; i >= 0; i--) {
            embers[i].x += embers[i].vx * dtS;
            embers[i].y += embers[i].vy * dtS;
            embers[i].life -= dtS * 1.4;
            if (embers[i].life <= 0) embers.splice(i, 1);
          }
        }

        // ---- RENDER DUNGEON ----
        ctx.fillStyle = '#06080e';
        ctx.fillRect(0, 0, cv.w, cv.h);

        ctx.save();
        api.juice.applyCamera(ctx);

        const ox = cv.w * 0.5 - cam.x * tileSize;
        const oy = cv.h * 0.5 - cam.y * tileSize;
        const toScreen = (wx, wy) => ({ x: ox + wx * tileSize, y: oy + wy * tileSize });

        // Draw visible & remembered dungeon tiles
        const minC = Math.max(0, Math.floor(cam.x - cv.w / (2 * tileSize) - 2));
        const maxC = Math.min(cols - 1, Math.ceil(cam.x + cv.w / (2 * tileSize) + 2));
        const minR = Math.max(0, Math.floor(cam.y - cv.h / (2 * tileSize) - 2));
        const maxR = Math.min(rows - 1, Math.ceil(cam.y + cv.h / (2 * tileSize) + 2));

        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            const dist = Math.hypot(c + 0.5 - player.x, r + 0.5 - player.y);
            const lit = dist <= torchRad + flicker && hasLOS(player.x, player.y, c + 0.5, r + 0.5);
            if (!lit && !seen[r][c]) continue;

            const sx = Math.floor(ox + c * tileSize);
            const sy = Math.floor(oy + r * tileSize);
            const wall = maze[r][c] === 1;

            if (lit) {
              const bright = clamp(1 - dist / (torchRad + flicker + 0.4), 0.14, 1);
              if (wall) {
                ctx.fillStyle = `rgba(${Math.floor(42 + 46 * bright)},${Math.floor(38 + 34 * bright)},${Math.floor(48 + 20 * bright)},1)`;
                ctx.fillRect(sx, sy, tileSize + 1, tileSize + 1);
                // Top bevel stone edge
                ctx.fillStyle = `rgba(251,191,36,${0.14 * bright})`;
                ctx.fillRect(sx, sy, tileSize, 2.5);
              } else {
                ctx.fillStyle = `rgba(${Math.floor(24 + 34 * bright)},${Math.floor(22 + 24 * bright)},${Math.floor(28 + 14 * bright)},1)`;
                ctx.fillRect(sx, sy, tileSize + 1, tileSize + 1);
                ctx.strokeStyle = `rgba(251,191,36,${0.06 * bright})`;
                ctx.lineWidth = 1;
                ctx.strokeRect(sx + 0.5, sy + 0.5, tileSize - 1, tileSize - 1);
              }
            } else {
              // Cool Slate-Blue Fog-of-War Explored Memory
              ctx.fillStyle = wall ? '#1b263b' : '#0f1727';
              ctx.fillRect(sx, sy, tileSize + 1, tileSize + 1);
              if (wall) {
                ctx.fillStyle = 'rgba(148,163,184,0.12)';
                ctx.fillRect(sx, sy, tileSize, 2);
              }
            }
          }
        }

        // Draw Paired Teleport Runes
        for (const rn of runes) {
          const d = Math.hypot(rn.x - player.x, rn.y - player.y);
          if (d > torchRad && !seen[Math.floor(rn.y)][Math.floor(rn.x)]) continue;
          const sp = toScreen(rn.x, rn.y);
          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.rotate(now * 0.002);
          ctx.strokeStyle = rn.col;
          ctx.lineWidth = 2;
          ctx.globalAlpha = d <= torchRad ? 0.92 : 0.35;
          ctx.beginPath();
          ctx.arc(0, 0, tileSize * 0.32, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeRect(-tileSize * 0.18, -tileSize * 0.18, tileSize * 0.36, tileSize * 0.36);
          ctx.restore();
        }

        // Draw Treasure Chests
        for (const ch of chests) {
          const d = Math.hypot(ch.x - player.x, ch.y - player.y);
          if (d > torchRad && !seen[Math.floor(ch.y)][Math.floor(ch.x)]) continue;
          const sp = toScreen(ch.x, ch.y);
          ctx.save();
          ctx.globalAlpha = d <= torchRad ? 1 : 0.4;
          const cw = tileSize * 0.56, chH = tileSize * 0.42;
          ctx.fillStyle = ch.opened ? '#4b3b2b' : '#92400e';
          rrect(ctx, sp.x - cw * 0.5, sp.y - chH * 0.5, cw, chH, 4);
          ctx.fill();
          ctx.strokeStyle = ch.opened ? '#78716c' : '#fbbf24';
          ctx.lineWidth = 1.8;
          rrect(ctx, sp.x - cw * 0.5, sp.y - chH * 0.5, cw, chH, 4);
          ctx.stroke();
          if (!ch.opened) {
            ctx.fillStyle = '#fde047';
            ctx.fillRect(sp.x - 2.5, sp.y - 3, 5, 6);
          }
          ctx.restore();
        }

        // Draw Gold Keys
        for (const k of keys) {
          if (k.taken) continue;
          const d = Math.hypot(k.x - player.x, k.y - player.y);
          const pingVis = now - compassPulseAt < 2600 + player.compassLv * 900;
          if (d > torchRad && !seen[Math.floor(k.y)][Math.floor(k.x)] && !pingVis) continue;
          const sp = toScreen(k.x, k.y);
          const bob = Math.sin(now * 0.006) * 3;
          ctx.save();
          ctx.translate(sp.x, sp.y + bob);
          ctx.shadowColor = '#facc15';
          ctx.shadowBlur = 12;
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.arc(-4, 0, 5.5, 0, Math.PI * 2);
          ctx.moveTo(1.5, 0); ctx.lineTo(10, 0);
          ctx.moveTo(7, 0); ctx.lineTo(7, 4.5);
          ctx.moveTo(10, 0); ctx.lineTo(10, 3.5);
          ctx.stroke();
          ctx.restore();
        }

        // Draw Exit Portal (Locked vs Unlocked)
        {
          const unlocked = keys.every((k) => k.taken);
          const sp = toScreen(exit.x, exit.y);
          const d = Math.hypot(exit.x - player.x, exit.y - player.y);
          const pingVis = now - compassPulseAt < 2600 + player.compassLv * 900;
          if (d <= torchRad || seen[Math.floor(exit.y)][Math.floor(exit.x)] || unlocked || pingVis) {
            ctx.save();
            ctx.translate(sp.x, sp.y);
            ctx.globalAlpha = d <= torchRad ? 1 : unlocked ? 0.65 : 0.35;
            ctx.shadowColor = unlocked ? '#2dd4bf' : '#f43f5e';
            ctx.shadowBlur = unlocked ? 18 : 8;
            ctx.fillStyle = unlocked ? '#0d9488' : '#4c1d2e';
            ctx.beginPath();
            ctx.arc(0, 0, tileSize * 0.36, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = unlocked ? '#5eead4' : '#fb7185';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(0, 0, tileSize * 0.36, now * 0.003, now * 0.003 + Math.PI * 1.4);
            ctx.stroke();
            if (!unlocked) {
              // Padlock glyph
              ctx.fillStyle = '#fda4af';
              ctx.fillRect(-5, -2, 10, 8);
              ctx.strokeStyle = '#fda4af';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              ctx.arc(0, -2, 3.8, Math.PI, 0);
              ctx.stroke();
            }
            ctx.restore();
          }
        }

        // Draw Patrolling Shadow Sentinels
        for (const s of sentinels) {
          const d = Math.hypot(s.x - player.x, s.y - player.y);
          if (d > torchRad + 1.2) continue;
          const sp = toScreen(s.x, s.y);
          const stunned = now < s.stunUntil;

          // Vision Cone Beam
          if (!stunned) {
            ctx.save();
            ctx.translate(sp.x, sp.y);
            const vg = ctx.createRadialGradient(0, 0, 2, 0, 0, tileSize * 2.55);
            vg.addColorStop(0, 'rgba(239,68,68,0.44)');
            vg.addColorStop(1, 'rgba(239,68,68,0)');
            ctx.fillStyle = vg;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, tileSize * 2.55, s.angle - 0.4, s.angle + 0.4);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Sentinel shadow body & crimson eyes
          ctx.save();
          ctx.translate(sp.x, sp.y);
          ctx.fillStyle = stunned ? '#38bdf8' : '#18101c';
          ctx.strokeStyle = stunned ? '#bae6fd' : '#ef4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, tileSize * 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          const ex = Math.cos(s.angle) * 4;
          const ey = Math.sin(s.angle) * 4;
          const perpX = -Math.sin(s.angle) * 3.5;
          const perpY = Math.cos(s.angle) * 3.5;
          ctx.fillStyle = stunned ? '#fef08a' : '#ff2e4c';
          ctx.shadowColor = stunned ? '#fef08a' : '#ff2e4c';
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(ex + perpX, ey + perpY, 2.3, 0, Math.PI * 2);
          ctx.arc(ex - perpX, ey - perpY, 2.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Warm Ambient Torch Glow Radial Overlay centered on player
        const pScr = toScreen(player.x, player.y);
        const tg = ctx.createRadialGradient(pScr.x, pScr.y, 4, pScr.x, pScr.y, (torchRad + flicker) * tileSize);
        tg.addColorStop(0, 'rgba(251,191,36,0.24)');
        tg.addColorStop(0.55, 'rgba(245,158,11,0.08)');
        tg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = tg;
        ctx.beginPath();
        ctx.arc(pScr.x, pScr.y, (torchRad + flicker) * tileSize, 0, Math.PI * 2);
        ctx.fill();

        // Embers
        for (const em of embers) {
          const ep = toScreen(em.x, em.y);
          ctx.fillStyle = `rgba(253,224,71,${clamp(em.life, 0, 1)})`;
          ctx.beginPath();
          ctx.arc(ep.x, ep.y, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }

        // Player Explorer
        ctx.save();
        ctx.translate(pScr.x, pScr.y);
        const blink = now < player.invulnUntil && Math.floor(now / 90) % 2 === 0;
        if (!blink) {
          ctx.shadowColor = '#f59e0b';
          ctx.shadowBlur = 16;
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(0, 0, tileSize * 0.28, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#fffbeb';
          ctx.beginPath();
          ctx.arc(-2, -2, tileSize * 0.12, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Compass Sonar Pulse Ring + Directional Arrow toward nearest Key or Exit
        const compassAge = now - compassPulseAt;
        if (compassPulseAt && compassAge < 2600 + player.compassLv * 900) {
          const p = clamp(compassAge / 1100, 0, 1);
          if (p < 1) {
            ctx.strokeStyle = `rgba(52,211,153,${(1 - p) * 0.8})`;
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(pScr.x, pScr.y, p * tileSize * 7, 0, Math.PI * 2);
            ctx.stroke();
          }
          const target = keys.find((k) => !k.taken) || exit;
          const ang = Math.atan2(target.y - player.y, target.x - player.x);
          const ax = pScr.x + Math.cos(ang) * (tileSize * 1.15);
          const ay = pScr.y + Math.sin(ang) * (tileSize * 1.15);
          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(ang);
          ctx.fillStyle = keys.some((k) => !k.taken) ? '#fde047' : '#2dd4bf';
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(-6, -6);
          ctx.lineTo(-3, 0);
          ctx.lineTo(-6, 6);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // Virtual Thumbstick Overlay
        if (stick && !shopOpen && !gameOver) {
          ctx.save();
          ctx.strokeStyle = 'rgba(251,191,36,0.42)';
          ctx.fillStyle = 'rgba(251,191,36,0.08)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(stick.ox, stick.oy, 44, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = 'rgba(253,224,71,0.72)';
          ctx.beginPath();
          ctx.arc(stick.cx, stick.cy, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // Top Translucent Dungeon HUD
        const keysGot = keys.filter((k) => k.taken).length;
        ctx.fillStyle = 'rgba(9,12,20,0.78)';
        rrect(ctx, 10, 10, cv.w - 20, 38, 12);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.1)';
        ctx.lineWidth = 1;
        rrect(ctx, 10, 10, cv.w - 20, 38, 12);
        ctx.stroke();

        ctx.font = '700 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#fb7185';
        ctx.fillText('♥'.repeat(player.hp) + '♡'.repeat(player.maxHp - player.hp), 22, 29);

        ctx.fillStyle = keysGot === keys.length ? '#2dd4bf' : '#fde047';
        ctx.textAlign = 'center';
        ctx.fillText(keysGot === keys.length ? 'Portal Open!' : `Keys ${keysGot}/${keys.length}`, cv.w * 0.48, 29);

        ctx.fillStyle = '#fbbf24';
        ctx.textAlign = 'right';
        ctx.fillText(`${gold}g  ·  F${floor}`, cv.w - 22, 29);

        // Between-Floor Upgrade Sanctuary Shop
        if (shopOpen) {
          ctx.fillStyle = 'rgba(6,8,14,0.88)';
          ctx.fillRect(0, 0, cv.w, cv.h);

          const pw = Math.min(340, cv.w - 28);
          const sx = (cv.w - pw) * 0.5;
          let sy = Math.max(26, (cv.h - 380) * 0.5);

          ctx.textAlign = 'center';
          ctx.fillStyle = '#fde047';
          ctx.font = '800 22px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(`Floor ${floor} Cleared`, cv.w * 0.5, sy + 12);
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.font = '600 13px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(`Sanctuary Forge · Gold Available: ${gold}g`, cv.w * 0.5, sy + 36);

          sy += 56;
          shopCards = [];
          const items = getShopItems();
          for (const item of items) {
            const canBuy = gold >= item.cost;
            const ch = 56;
            ctx.fillStyle = canBuy ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)';
            rrect(ctx, sx, sy, pw, ch, 13);
            ctx.fill();
            ctx.strokeStyle = canBuy ? item.col : 'rgba(255,255,255,0.1)';
            ctx.lineWidth = 1.4;
            rrect(ctx, sx, sy, pw, ch, 13);
            ctx.stroke();

            ctx.textAlign = 'left';
            ctx.fillStyle = canBuy ? '#ffffff' : 'rgba(255,255,255,0.45)';
            ctx.font = '700 14px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.fillText(item.title, sx + 14, sy + 20);
            ctx.fillStyle = 'rgba(255,255,255,0.58)';
            ctx.font = '500 11.5px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.fillText(item.desc, sx + 14, sy + 39);

            ctx.textAlign = 'right';
            ctx.fillStyle = canBuy ? '#fde047' : '#ef4444';
            ctx.font = '800 14px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.fillText(`${item.cost}g`, sx + pw - 14, sy + 29);

            shopCards.push({ x: sx, y: sy, w: pw, h: ch, item });
            sy += ch + 9;
          }

          // Descend CTA button
          sy += 6;
          ctx.fillStyle = '#2dd4bf';
          rrect(ctx, sx, sy, pw, 48, 24);
          ctx.fill();
          ctx.textAlign = 'center';
          ctx.fillStyle = '#06201e';
          ctx.font = '800 15px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(`Descend to Floor ${floor + 1} →`, cv.w * 0.5, sy + 24);
          shopCards.push({ x: sx, y: sy, w: pw, h: 48, descend: true });
        }

        // Game Over Overlay
        if (gameOver) {
          ctx.fillStyle = 'rgba(6,8,14,0.84)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fb7185';
          ctx.font = '800 28px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText('Consumed by Shadows', cv.w * 0.5, cv.h * 0.42);
          ctx.fillStyle = '#f8fafc';
          ctx.font = '600 15px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText(`Reached Floor ${floor} · Best Floor ${save.bestFloor || floor}`, cv.w * 0.5, cv.h * 0.5);
          ctx.fillStyle = '#fde047';
          ctx.font = '700 14px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.fillText('Tap anywhere to enter the Abyss again', cv.w * 0.5, cv.h * 0.58);
        }

        api.juice.drawFX(ctx, cv.w, cv.h);
        ctx.restore();
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onPointerDown);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        window.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('keyup', onKeyUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     20. MINESWEEPER TACTICAL — Crisp Canvas Minesweeper with Ripple & Chord
     ======================================================================== */
  register('offline-mines', {
    title: 'Minesweeper Tactical',
    sub: 'Safe first tap · Tap-to-chord · Long-press flag',
    group: 'puzzle',
    accent: '#38bdf8',
    surface: 'dark',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const grain = api.engine.makeGrainPattern(ctx, 0.025);

      const NUM_COLS = ['', '#60a5fa', '#4ade80', '#f87171', '#c084fc', '#fb923c', '#2dd4bf', '#fde047', '#f8fafc'];
      const DIFFS = {
        9: { size: 9, mines: 10, label: '9×9' },
        12: { size: 12, mines: 22, label: '12×12' },
        14: { size: 14, mines: 34, label: '14×14' },
      };

      const save = api.loadSave({
        diff: 9,
        bestTimes: { 9: null, 12: null, 14: null },
        wins: 0,
      });
      if (!save.bestTimes) save.bestTimes = { 9: null, 12: null, 14: null };

      let diffKey = DIFFS[save.diff] ? save.diff : 9;
      let size = DIFFS[diffKey].size;
      let mineTotal = DIFFS[diffKey].mines;
      let flagMode = false;
      const cfg = api.setSettings([
        { key: 'grid', label: 'Board Difficulty', sub: 'Grid size & mine count', type: 'select', default: String(diffKey), options: [
          { value: '9', label: '9×9 (10 mines)' },
          { value: '12', label: '12×12 (22 mines)' },
          { value: '14', label: '14×14 (34 mines)' },
        ]},
        { key: 'hints', label: 'Starting Hints', sub: 'Safe-tile reveals per board', type: 'select', default: '1', options: [
          { value: '1', label: '1 Classic' },
          { value: '2', label: '2 Tactical' },
          { value: '3', label: '3 Casual' },
        ]},
        { key: 'defaultFlag', label: 'Start in Flag Mode', sub: 'Tap flags by default', type: 'toggle', default: false },
        { key: 'haptics', label: 'Board Haptics', sub: 'Vibrate on dig, flag & boom', type: 'toggle', default: true },
      ], (next, key) => {
        if (key === 'grid') {
          const dk = Number(next.grid);
          if (DIFFS[dk]) {
            diffKey = dk;
            save.diff = dk;
            api.writeSave(save);
            initBoard();
          }
        }
        if (key === 'defaultFlag') {
          flagMode = !!next.defaultFlag;
          syncButtons();
        }
        if (key === 'hints') {
          hintLeft = Math.max(hintLeft, Number(next.hints) || 1);
          syncButtons();
        }
      });
      flagMode = !!cfg.defaultFlag;
      let grid = [];
      let placed = false;
      let over = false;
      let won = false;
      let startTime = 0;
      let elapsedSec = 0;
      let newRecord = false;
      let hintLeft = 1;
      let hintCell = null; // { r, c, until }
      let chordPulse = null; // { cells: [[r,c]], until }
      let press = null; // { r, c, x, y, downAt, flaggedByHold }
      let layout = { bx: 0, by: 0, bw: 320, cell: 32 };

      function computeLayout() {
        const topH = 54;
        const botH = 18;
        const availW = Math.min(cv.w - 18, 420);
        const availH = Math.max(180, cv.h - topH - botH);
        const cell = Math.floor(Math.min(availW, availH) / size);
        const bw = cell * size;
        layout = {
          bx: Math.floor((cv.w - bw) * 0.5),
          by: Math.floor(topH + (availH - bw) * 0.5),
          bw,
          cell,
        };
      }

      function syncButtons() {
        const mb = document.getElementById('arc-ms-mode');
        if (mb) {
          const sp = mb.querySelector('span:last-child');
          if (sp) sp.textContent = flagMode ? '🚩 Flag Mode' : '⛏ Dig Mode';
          mb.classList.toggle('is-active', flagMode);
        }
        const hb = document.getElementById('arc-ms-hint');
        if (hb) {
          const sp = hb.querySelector('span:last-child');
          if (sp) sp.textContent = `Hint (${hintLeft})`;
        }
      }

      function countFlags() {
        let f = 0;
        for (const row of grid) for (const cl of row) if (cl.flag) f++;
        return f;
      }

      function updateStatus() {
        const left = mineTotal - countFlags();
        const best = save.bestTimes[diffKey];
        if (won) {
          api.setStatus(`Cleared ${fmtTime(elapsedSec)}`, newRecord ? 'NEW RECORD!' : best != null ? `Best ${fmtTime(best)}` : '');
        } else if (over) {
          api.setStatus('DETONATED', 'Tap board to retry');
        } else {
          api.setStatus(`${left} mines`, best != null ? `Best ${fmtTime(best)}` : `${size}×${size}`);
        }
      }

      function initBoard() {
        size = DIFFS[diffKey].size;
        mineTotal = DIFFS[diffKey].mines;
        grid = Array.from({ length: size }, () =>
          Array.from({ length: size }, () => ({
            mine: false,
            rev: false,
            flag: false,
            n: 0,
            revealAt: 0,
            boomAt: 0,
            hitMine: false,
          }))
        );
        placed = false;
        over = false;
        won = false;
        shieldUsed = false;
        startTime = 0;
        elapsedSec = 0;
        newRecord = false;
        hintLeft = Number(cfg.hints) || 1;
        hintCell = null;
        chordPulse = null;
        press = null;
        syncButtons();
        updateStatus();
      }

      function seedMines(safeR, safeC) {
        let left = mineTotal;
        while (left > 0) {
          const r = Math.floor(Math.random() * size);
          const c = Math.floor(Math.random() * size);
          if (grid[r][c].mine || (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1)) continue;
          grid[r][c].mine = true;
          left--;
        }
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            let cnt = 0;
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = r + dr, nc = c + dc;
                if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc].mine) cnt++;
              }
            }
            grid[r][c].n = cnt;
          }
        }
        placed = true;
        startTime = performance.now();
      }

      function neighbors(r, c) {
        const res = [];
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < size && nc >= 0 && nc < size) res.push([nr, nc]);
          }
        }
        return res;
      }

      let shieldUsed = false;
      function detonate(r, c) {
        const now = performance.now();
        // Tactical Defusal Shield: earned once 12+ safe tiles are revealed on this board!
        let safeRevealed = 0;
        for (let rr = 0; rr < size; rr++) for (let cc = 0; cc < size; cc++) if (grid[rr][cc].rev && !grid[rr][cc].mine) safeRevealed++;
        if (!shieldUsed && safeRevealed >= 12) {
          shieldUsed = true;
          grid[r][c].flag = true;
          const cx = layout.bx + (c + 0.5) * layout.cell;
          const cy = layout.by + (r + 0.5) * layout.cell;
          api.juice.shake(7);
          api.juice.flash('#38bdf8', 0.28);
          api.juice.burst(cx, cy, ['#38bdf8', '#fde047', '#ffffff'], 24, { speed: 5.5, size: 4 });
          api.juice.popup(cx, cy - 12, '🛡 MINE DEFUSED!', '#38bdf8', 17);
          api.sfx.fanfare(0);
          updateStatus();
          return;
        }
        over = true;
        grid[r][c].hitMine = true;
        grid[r][c].rev = true;
        grid[r][c].boomAt = now;

        const cx = layout.bx + (c + 0.5) * layout.cell;
        const cy = layout.by + (r + 0.5) * layout.cell;
        api.juice.hitstop(68);
        api.juice.shake(12);
        api.juice.flash('#ef4444', 0.34);
        api.juice.burst(cx, cy, ['#ef4444', '#fb923c', '#fde047', '#ffffff'], 34, { speed: 7, size: 4.8, grav: 0.14 });
        api.sfx.explosion(true);

        for (let rr = 0; rr < size; rr++) {
          for (let cc = 0; cc < size; cc++) {
            if (grid[rr][cc].mine && !(rr === r && cc === c)) {
              const dist = Math.hypot(rr - r, cc - c);
              grid[rr][cc].rev = true;
              grid[rr][cc].boomAt = now + dist * 45;
            }
          }
        }
        updateStatus();
      }

      function checkWin() {
        let safeUnrev = 0;
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            if (!grid[r][c].mine && !grid[r][c].rev) safeUnrev++;
          }
        }
        if (safeUnrev === 0) {
          won = true;
          elapsedSec = startTime ? (performance.now() - startTime) / 1000 : 0;
          for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
              if (grid[r][c].mine) grid[r][c].flag = true;
            }
          }
          save.wins = (save.wins || 0) + 1;
          const prevBest = save.bestTimes[diffKey];
          if (prevBest == null || elapsedSec < prevBest) {
            save.bestTimes[diffKey] = Number(elapsedSec.toFixed(1));
            newRecord = true;
          }
          api.writeSave(save);
          api.saveBest(save.wins);
          api.sfx.fanfare(2);
          api.juice.flash('#34d399', 0.22);
          api.juice.burst(cv.w * 0.5, cv.h * 0.45, ['#34d399', '#38bdf8', '#fde047', '#ffffff'], 36, { speed: 6.5, size: 4.5, shape: 'rect' });
          api.juice.popup(cv.w * 0.5, cv.h * 0.4, newRecord ? 'NEW BEST TIME!' : 'SECTOR CLEARED!', '#34d399', 22);
          updateStatus();
        }
      }

      function revealCascade(startCells) {
        const now = performance.now();
        const queue = [];
        const visited = new Set();
        for (const [sr, sc] of startCells) {
          const cl = grid[sr][sc];
          if (cl.rev || cl.flag) continue;
          if (cl.mine) {
            detonate(sr, sc);
            return;
          }
          queue.push([sr, sc, 0]);
          visited.add(`${sr},${sc}`);
        }
        if (!queue.length) return;

        let opened = 0;
        let head = 0;
        while (head < queue.length) {
          const [r, c, d] = queue[head++];
          const cl = grid[r][c];
          if (cl.rev || cl.flag) continue;
          cl.rev = true;
          cl.revealAt = now + d * 24;
          opened++;
          if (hintCell && hintCell.r === r && hintCell.c === c) hintCell = null;
          if (cl.n === 0) {
            for (const [nr, nc] of neighbors(r, c)) {
              const key = `${nr},${nc}`;
              if (!visited.has(key) && !grid[nr][nc].rev && !grid[nr][nc].flag) {
                visited.add(key);
                queue.push([nr, nc, d + 1]);
              }
            }
          }
        }

        if (opened > 0) {
          if (opened >= 8) {
            api.sfx.playInstrument(67, { patch: 'marimba', dur: 0.22, vol: 0.16 });
            api.sfx.playInstrument(74, { patch: 'celesta', when: api.sfx.now() + 0.06, dur: 0.28, vol: 0.14 });
          } else {
            api.sfx.woodClack(1.18 + Math.min(0.4, opened * 0.05), 0);
          }
          checkWin();
          updateStatus();
        }
      }

      function toggleFlag(r, c) {
        const cl = grid[r][c];
        if (cl.rev || over || won) return;
        cl.flag = !cl.flag;
        api.sfx.woodClack(cl.flag ? 1.55 : 0.9, 0);
        api.sfx.haptic(10);
        const cx = layout.bx + (c + 0.5) * layout.cell;
        const cy = layout.by + (r + 0.5) * layout.cell;
        if (cl.flag) api.juice.burst(cx, cy, ['#fb7185', '#fde047'], 7, { speed: 2.8, size: 2.6, grav: 0.1 });
        updateStatus();
      }

      function tapCell(r, c) {
        if (over || won) {
          initBoard();
          api.sfx.click();
          return;
        }
        const cl = grid[r][c];

        // Tap-to-Chord on already revealed number
        if (cl.rev && cl.n > 0) {
          const nbs = neighbors(r, c);
          const flagged = nbs.filter(([nr, nc]) => grid[nr][nc].flag).length;
          const hidden = nbs.filter(([nr, nc]) => !grid[nr][nc].rev && !grid[nr][nc].flag);
          if (hidden.length === 0) return;
          if (flagged === cl.n) {
            revealCascade(hidden);
          } else {
            // Subtle tactile pulse on remaining unrevealed neighbors
            chordPulse = { cells: hidden, until: performance.now() + 260 };
            api.sfx.woodClack(0.8);
          }
          return;
        }

        if (flagMode) {
          toggleFlag(r, c);
          return;
        }
        if (cl.flag) return;
        if (!placed) seedMines(r, c);
        revealCascade([[r, c]]);
      }

      function triggerHint() {
        if (over || won || hintLeft <= 0) {
          api.sfx.woodClack(0.65);
          return;
        }
        if (!placed) {
          seedMines(Math.floor(size / 2), Math.floor(size / 2));
        }
        // Prefer safe tile on the frontier of revealed cells
        const frontier = [];
        const anySafe = [];
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            const cl = grid[r][c];
            if (!cl.mine && !cl.rev && !cl.flag) {
              anySafe.push([r, c]);
              if (neighbors(r, c).some(([nr, nc]) => grid[nr][nc].rev)) frontier.push([r, c]);
            }
          }
        }
        const pool = frontier.length ? frontier : anySafe;
        if (!pool.length) return;
        const [hr, hc] = pool[Math.floor(Math.random() * pool.length)];
        hintLeft--;
        hintCell = { r: hr, c: hc, until: performance.now() + 4500 };
        const cx = layout.bx + (hc + 0.5) * layout.cell;
        const cy = layout.by + (hr + 0.5) * layout.cell;
        api.juice.burst(cx, cy, '#34d399', 1, { speed: 0.01, size: layout.cell * 0.65, shape: 'ring', grav: 0, decay: 0.03 });
        api.sfx.playInstrument(76, { patch: 'celesta', dur: 0.4, vol: 0.18 });
        syncButtons();
      }

      function cellAt(x, y) {
        const c = Math.floor((x - layout.bx) / layout.cell);
        const r = Math.floor((y - layout.by) / layout.cell);
        if (r < 0 || r >= size || c < 0 || c >= size) return null;
        return { r, c };
      }

      function pt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function onPointerDown(e) {
        computeLayout();
        if (e.button === 2) {
          const p = pt(e);
          const hit = cellAt(p.x, p.y);
          if (hit) toggleFlag(hit.r, hit.c);
          return;
        }
        const p = pt(e);
        if (over || won) {
          initBoard();
          api.sfx.click();
          return;
        }
        const hit = cellAt(p.x, p.y);
        if (!hit) return;
        press = { r: hit.r, c: hit.c, x: p.x, y: p.y, downAt: performance.now(), flaggedByHold: false };
      }

      function onPointerMove(e) {
        if (!press) return;
        const p = pt(e);
        if (Math.hypot(p.x - press.x, p.y - press.y) > 14) press = null;
      }

      function onPointerUp() {
        if (!press) return;
        const cur = press;
        press = null;
        if (!cur.flaggedByHold) tapCell(cur.r, cur.c);
      }

      function onContextMenu(e) {
        e.preventDefault();
      }

      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('contextmenu', onContextMenu);
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('pointercancel', onPointerUp);

      api.setControls([
        { id: 'arc-ms-mode', label: '⛏ Dig Mode', onClick: () => { flagMode = !flagMode; syncButtons(); } },
        { id: 'arc-ms-hint', label: 'Hint (1)', onClick: triggerHint },
        { sep: true },
        { label: '9×9', radioGroup: 'msd', active: diffKey === 9, onClick: () => { diffKey = 9; save.diff = 9; api.writeSave(save); initBoard(); } },
        { label: '12×12', radioGroup: 'msd', active: diffKey === 12, onClick: () => { diffKey = 12; save.diff = 12; api.writeSave(save); initBoard(); } },
        { label: '14×14', radioGroup: 'msd', active: diffKey === 14, onClick: () => { diffKey = 14; save.diff = 14; api.writeSave(save); initBoard(); } },
      ]);
      api.onReset(initBoard);
      initBoard();

      let raf = 0;
      let lastT = performance.now();

      function frame(now) {
        const dt = Math.min(40, now - lastT);
        lastT = now;
        computeLayout();
        api.juice.step(dt);

        if (placed && !over && !won) {
          elapsedSec = (now - startTime) / 1000;
        }

        // Long-Press (320ms) to Flag
        if (press && !press.flaggedByHold && !over && !won) {
          const cl = grid[press.r][press.c];
          if (!cl.rev && now - press.downAt >= 320) {
            press.flaggedByHold = true;
            toggleFlag(press.r, press.c);
          }
        }

        // Sleek Tactical Slate Backdrop
        const bg = ctx.createLinearGradient(0, 0, 0, cv.h);
        bg.addColorStop(0, '#0b0f17');
        bg.addColorStop(1, '#121826');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cv.w, cv.h);
        if (grain) {
          ctx.fillStyle = grain;
          ctx.fillRect(0, 0, cv.w, cv.h);
        }

        ctx.save();
        api.juice.applyCamera(ctx);

        // Tactical Top HUD Bar
        const minesLeft = mineTotal - countFlags();
        const hudY = Math.max(8, layout.by - 46);
        ctx.fillStyle = 'rgba(255,255,255,0.045)';
        rrect(ctx, layout.bx, hudY, layout.bw, 36, 11);
        ctx.fill();
        ctx.strokeStyle = 'rgba(148,163,184,0.16)';
        ctx.lineWidth = 1;
        rrect(ctx, layout.bx, hudY, layout.bw, 36, 11);
        ctx.stroke();

        ctx.font = '700 13px -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#fb7185';
        ctx.fillText(`💣 ${minesLeft}`, layout.bx + 12, hudY + 18);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(`⏱ ${fmtTime(elapsedSec)}`, layout.bx + layout.bw * 0.5, hudY + 18);

        ctx.textAlign = 'right';
        ctx.fillStyle = 'rgba(226,232,240,0.68)';
        const bestT = save.bestTimes[diffKey];
        ctx.fillText(bestT != null ? `Best ${fmtTime(bestT)}` : 'Hold to flag', layout.bx + layout.bw - 12, hudY + 18);

        // Board Frame
        ctx.fillStyle = '#141b29';
        rrect(ctx, layout.bx - 6, layout.by - 6, layout.bw + 12, layout.bw + 12, 14);
        ctx.fill();
        ctx.strokeStyle = won ? 'rgba(52,211,153,0.55)' : over ? 'rgba(239,68,68,0.55)' : 'rgba(148,163,184,0.18)';
        ctx.lineWidth = 1.5;
        rrect(ctx, layout.bx - 6, layout.by - 6, layout.bw + 12, layout.bw + 12, 14);
        ctx.stroke();

        const pulseSet = new Set(chordPulse && now < chordPulse.until ? chordPulse.cells.map(([r, c]) => `${r},${c}`) : []);
        const gap = size >= 14 ? 1.5 : 2;
        const rad = size >= 14 ? 4 : 6;

        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            const cl = grid[r][c];
            const x = layout.bx + c * layout.cell + gap * 0.5;
            const y = layout.by + r * layout.cell + gap * 0.5;
            const s = layout.cell - gap;

            const animStarted = cl.rev && (!cl.revealAt || now >= cl.revealAt) && (!cl.boomAt || now >= cl.boomAt);

            if (!animStarted) {
              // Raised Tactile Beveled Slate Tile
              const isPulsing = pulseSet.has(`${r},${c}`);
              const isHint = hintCell && now < hintCell.until && hintCell.r === r && hintCell.c === c;
              ctx.fillStyle = isPulsing ? '#364763' : '#253146';
              rrect(ctx, x, y, s, s, rad);
              ctx.fill();

              // Top-left bevel highlight
              ctx.fillStyle = 'rgba(255,255,255,0.12)';
              rrect(ctx, x + 1, y + 1, s - 2, s * 0.35, Math.max(2, rad - 1));
              ctx.fill();
              // Bottom depth edge
              ctx.fillStyle = 'rgba(0,0,0,0.34)';
              ctx.fillRect(x + 2, y + s - 2.2, s - 4, 2);

              if (isHint) {
                const hp = 0.5 + 0.5 * Math.sin(now * 0.015);
                ctx.strokeStyle = `rgba(52,211,153,${0.55 + hp * 0.45})`;
                ctx.lineWidth = 2.4;
                rrect(ctx, x + 1, y + 1, s - 2, s - 2, rad);
                ctx.stroke();
              }

              // Crimson Flag Graphic
              if (cl.flag) {
                const wrongFlag = over && !cl.mine;
                const fx = x + s * 0.44;
                const fy = y + s * 0.22;
                ctx.strokeStyle = wrongFlag ? '#94a3b8' : '#e2e8f0';
                ctx.lineWidth = Math.max(1.5, s * 0.07);
                ctx.beginPath();
                ctx.moveTo(fx, fy);
                ctx.lineTo(fx, y + s * 0.78);
                ctx.stroke();

                ctx.fillStyle = wrongFlag ? '#64748b' : '#f43f5e';
                ctx.beginPath();
                ctx.moveTo(fx, fy);
                ctx.lineTo(x + s * 0.78, y + s * 0.38);
                ctx.lineTo(fx, y + s * 0.54);
                ctx.closePath();
                ctx.fill();

                if (wrongFlag) {
                  ctx.strokeStyle = '#ef4444';
                  ctx.lineWidth = 2;
                  ctx.beginPath();
                  ctx.moveTo(x + 4, y + 4); ctx.lineTo(x + s - 4, y + s - 4);
                  ctx.moveTo(x + s - 4, y + 4); ctx.lineTo(x + 4, y + s - 4);
                  ctx.stroke();
                }
              }
            } else {
              // Revealed Tile with Ripple Pop Animation
              const tPop = cl.revealAt ? clamp((now - cl.revealAt) / 140, 0, 1) : 1;
              const sc = 0.86 + 0.14 * easeOutBack(tPop);
              ctx.save();
              ctx.translate(x + s * 0.5, y + s * 0.5);
              ctx.scale(sc, sc);

              ctx.fillStyle = cl.hitMine ? '#991b1b' : cl.mine ? '#2a1822' : '#121824';
              rrect(ctx, -s * 0.5, -s * 0.5, s, s, rad);
              ctx.fill();
              ctx.strokeStyle = cl.hitMine ? '#ef4444' : 'rgba(148,163,184,0.08)';
              ctx.lineWidth = 1;
              rrect(ctx, -s * 0.5 + 0.5, -s * 0.5 + 0.5, s - 1, s - 1, rad);
              ctx.stroke();

              if (cl.mine) {
                const mr = s * 0.25;
                ctx.fillStyle = cl.hitMine ? '#fef08a' : '#f87171';
                ctx.beginPath();
                ctx.arc(0, 0, mr, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = cl.hitMine ? '#fb923c' : '#ef4444';
                ctx.lineWidth = Math.max(1.4, s * 0.06);
                for (let k = 0; k < 4; k++) {
                  const a = (k * Math.PI) / 4;
                  ctx.beginPath();
                  ctx.moveTo(Math.cos(a) * mr * 1.45, Math.sin(a) * mr * 1.45);
                  ctx.lineTo(-Math.cos(a) * mr * 1.45, -Math.sin(a) * mr * 1.45);
                  ctx.stroke();
                }
              } else if (cl.n > 0) {
                ctx.fillStyle = NUM_COLS[cl.n] || '#ffffff';
                ctx.font = `800 ${Math.floor(s * 0.58)}px -apple-system, BlinkMacSystemFont, sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(String(cl.n), 0, 1);
              }
              ctx.restore();
            }
          }
        }

        // Long-Press Radial Flag Progress Ring
        if (press && !press.flaggedByHold && !grid[press.r][press.c].rev) {
          const prog = clamp((now - press.downAt) / 320, 0, 1);
          if (prog > 0.12) {
            const cx = layout.bx + (press.c + 0.5) * layout.cell;
            const cy = layout.by + (press.r + 0.5) * layout.cell;
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, cy, layout.cell * 0.62, -Math.PI / 2, -Math.PI / 2 + prog * Math.PI * 2);
            ctx.stroke();
          }
        }

        // End-of-round subtle footer banner
        if (over || won) {
          const by = layout.by + layout.bw + 16;
          if (by + 28 < cv.h) {
            ctx.textAlign = 'center';
            ctx.fillStyle = won ? '#34d399' : '#fb7185';
            ctx.font = '700 13.5px -apple-system, BlinkMacSystemFont, sans-serif';
            ctx.fillText(
              won ? `Cleared in ${fmtTime(elapsedSec)} · Tap board for next sector` : 'Mine detonated · Tap board to try again',
              cv.w * 0.5,
              by + 8
            );
          }
        }

        api.juice.drawFX(ctx, cv.w, cv.h);
        ctx.restore();
        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('contextmenu', onContextMenu);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        window.removeEventListener('pointercancel', onPointerUp);
        cv.destroy();
      };
    },
  });
})();
