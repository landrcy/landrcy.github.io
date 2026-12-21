/* ==========================================================================
   offline/pack-puzzle.js — 5 Brain, Puzzle & Chill Offline Games
   16. 2048 Prism      17. Block Blast      18. Memory Flip
   19. Maze Runner     20. Pocket Mines
   ========================================================================== */

(() => {
  window.LLC_OFFLINE_GAMES = window.LLC_OFFLINE_GAMES || {};
  window.LLC_OFFLINE_ORDER = window.LLC_OFFLINE_ORDER || [];

  function register(id, meta) {
    window.LLC_OFFLINE_GAMES[id] = meta;
    if (!window.LLC_OFFLINE_ORDER.includes(id)) window.LLC_OFFLINE_ORDER.push(id);
  }

  /* ========================================================================
     16. 2048 PRISM — Smooth Swipe 2048 With Undo
     ======================================================================== */
  register('offline-2048', {
    title: '2048 Prism',
    sub: 'Swipe tiles to reach 2048',
    group: 'puzzle',
    accent: '#fbbf24',
    mount(api) {
      const TILE_STYLES = {
        0: ['#1a1d27', 'transparent'],
        2: ['#272c3a', '#f8fafc'],
        4: ['#334155', '#f8fafc'],
        8: ['#ea580c', '#ffffff'],
        16: ['#f97316', '#ffffff'],
        32: ['#e11d48', '#ffffff'],
        64: ['#dc2626', '#ffffff'],
        128: ['#ca8a04', '#ffffff'],
        256: ['#eab308', '#0f172a'],
        512: ['#16a34a', '#ffffff'],
        1024: ['#0284c7', '#ffffff'],
        2048: ['#9333ea', '#ffffff'],
      };

      let grid = [];
      let score = 0;
      let prevSnap = null;

      const wrap = document.createElement('div');
      wrap.className = 'arc-panel-wrap';
      const board = document.createElement('div');
      board.style.cssText =
        'display:grid;grid-template-columns:repeat(4,1fr);gap:10px;padding:12px;border-radius:20px;background:#12141c;border:1px solid rgba(255,255,255,0.12);width:min(92vw,372px);aspect-ratio:1/1;touch-action:none;';
      const hint = document.createElement('div');
      hint.style.cssText = 'font-size:12.5px;color:rgba(255,255,255,0.52);';
      hint.textContent = 'Swipe anywhere to slide tiles';
      wrap.appendChild(board);
      wrap.appendChild(hint);
      api.stage.appendChild(wrap);

      function addRandom() {
        const empty = [];
        for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (grid[r][c] === 0) empty.push([r, c]);
        if (!empty.length) return;
        const [r, c] = empty[Math.floor(Math.random() * empty.length)];
        grid[r][c] = Math.random() < 0.9 ? 2 : 4;
      }

      function render() {
        board.innerHTML = '';
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            const v = grid[r][c];
            const [bg, fg] = TILE_STYLES[v] || ['#f43f5e', '#ffffff'];
            const cell = document.createElement('div');
            cell.style.cssText =
              `display:flex;align-items:center;justify-content:center;border-radius:12px;background:${bg};color:${fg};font-weight:800;font-size:${v >= 1024 ? 22 : v >= 128 ? 26 : 30}px;transition:transform 0.1s ease;`;
            cell.textContent = v ? String(v) : '';
            board.appendChild(cell);
          }
        }
        api.setScore(score, String(score));
      }

      function slideLine(line) {
        const nz = line.filter((x) => x > 0);
        const out = [];
        let gained = 0;
        for (let i = 0; i < nz.length; i++) {
          if (nz[i] === nz[i + 1]) {
            const m = nz[i] * 2;
            out.push(m);
            gained += m;
            i++;
          } else {
            out.push(nz[i]);
          }
        }
        while (out.length < 4) out.push(0);
        return { out, gained };
      }

      function canMove() {
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < 4; c++) {
            if (grid[r][c] === 0) return true;
            if (c < 3 && grid[r][c] === grid[r][c + 1]) return true;
            if (r < 3 && grid[r][c] === grid[r + 1][c]) return true;
          }
        }
        return false;
      }

      function move(dir) {
        const snap = { grid: grid.map((r) => r.slice()), score };
        let moved = false;
        let gained = 0;

        for (let i = 0; i < 4; i++) {
          let line = [];
          for (let j = 0; j < 4; j++) {
            if (dir === 'left') line.push(grid[i][j]);
            else if (dir === 'right') line.push(grid[i][3 - j]);
            else if (dir === 'up') line.push(grid[j][i]);
            else line.push(grid[3 - j][i]);
          }
          const res = slideLine(line);
          gained += res.gained;
          for (let j = 0; j < 4; j++) {
            let r = i, c = j;
            if (dir === 'right') c = 3 - j;
            else if (dir === 'up') { r = j; c = i; }
            else if (dir === 'down') { r = 3 - j; c = i; }
            if (grid[r][c] !== res.out[j]) moved = true;
            grid[r][c] = res.out[j];
          }
        }

        if (moved) {
          prevSnap = snap;
          score += gained;
          addRandom();
          render();
          if (gained > 0) api.sfx.score(Math.floor(Math.log2(Math.max(2, gained))));
          else api.sfx.click();
          if (!canMove()) {
            hint.textContent = 'No moves left — tap Restart or Undo';
            api.sfx.fail();
          }
        }
      }

      let sx = 0, sy = 0, tracking = false;
      wrap.addEventListener('pointerdown', (e) => {
        sx = e.clientX;
        sy = e.clientY;
        tracking = true;
      });
      window.addEventListener('pointerup', (e) => {
        if (!tracking) return;
        tracking = false;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.hypot(dx, dy) < 24) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? 'right' : 'left');
        else move(dy > 0 ? 'down' : 'up');
      });

      function onKey(e) {
        if (e.key === 'ArrowLeft') move('left');
        else if (e.key === 'ArrowRight') move('right');
        else if (e.key === 'ArrowUp') move('up');
        else if (e.key === 'ArrowDown') move('down');
      }
      window.addEventListener('keydown', onKey);

      function reset() {
        grid = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
        score = 0;
        prevSnap = null;
        hint.textContent = 'Swipe anywhere to slide tiles';
        addRandom();
        addRandom();
        render();
      }

      api.setControls([
        {
          label: 'Undo',
          onClick: () => {
            if (!prevSnap) return;
            grid = prevSnap.grid;
            score = prevSnap.score;
            prevSnap = null;
            hint.textContent = 'Undid last move';
            render();
          },
        },
      ]);
      api.onReset(reset);
      reset();

      return () => {
        window.removeEventListener('keydown', onKey);
      };
    },
  });

  /* ========================================================================
     17. BLOCK BLAST — Drag & Drop 8x8 Row/Col Clearing Puzzle
     ======================================================================== */
  register('offline-blocks', {
    title: 'Block Blast',
    sub: 'Place shapes, clear rows & cols',
    group: 'puzzle',
    accent: '#38bdf8',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const SHAPES = [
        { cells: [[0, 0]], col: '#facc15' },
        { cells: [[0, 0], [1, 0]], col: '#38bdf8' },
        { cells: [[0, 0], [0, 1]], col: '#38bdf8' },
        { cells: [[0, 0], [1, 0], [2, 0]], col: '#4ade80' },
        { cells: [[0, 0], [0, 1], [0, 2]], col: '#4ade80' },
        { cells: [[0, 0], [1, 0], [0, 1], [1, 1]], col: '#fb7185' },
        { cells: [[0, 0], [1, 0], [2, 0], [0, 1]], col: '#a855f7' },
        { cells: [[0, 0], [1, 0], [1, 1], [2, 1]], col: '#fb923c' },
        { cells: [[0, 0], [1, 0], [2, 0], [1, 1]], col: '#2dd4bf' },
        { cells: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], col: '#f43f5e' },
      ];

      const N = 8;
      let board = [];
      let tray = [];
      let score = 0;
      let over = false;
      let dragging = null; // { idx, shape, x, y }
      let layout = { bx: 0, by: 0, cell: 36, trayY: 360 };

      function computeLayout() {
        const maxBoardW = Math.min(cv.w - 28, 356, cv.h * 0.58);
        const cell = Math.floor(maxBoardW / N);
        const bw = cell * N;
        layout = {
          bx: (cv.w - bw) / 2,
          by: Math.max(18, (cv.h - bw - 148) / 2),
          cell,
          bw,
          trayY: Math.max(18, (cv.h - bw - 148) / 2) + bw + 26,
        };
      }

      function refillTray() {
        tray = [0, 1, 2].map(() => {
          const s = SHAPES[Math.floor(Math.random() * SHAPES.length)];
          return { cells: s.cells, col: s.col, used: false };
        });
      }

      function canPlace(shape, r0, c0) {
        for (const [dc, dr] of shape.cells) {
          const r = r0 + dr, c = c0 + dc;
          if (r < 0 || r >= N || c < 0 || c >= N || board[r][c]) return false;
        }
        return true;
      }

      function checkGameOver() {
        const active = tray.filter((t) => !t.used);
        if (!active.length) return false;
        for (const t of active) {
          for (let r = 0; r < N; r++) {
            for (let c = 0; c < N; c++) {
              if (canPlace(t, r, c)) return false;
            }
          }
        }
        return true;
      }

      function placeShape(shape, r0, c0) {
        for (const [dc, dr] of shape.cells) {
          board[r0 + dr][c0 + dc] = shape.col;
        }
        score += shape.cells.length * 5;

        const fullRows = [];
        const fullCols = [];
        for (let r = 0; r < N; r++) if (board[r].every(Boolean)) fullRows.push(r);
        for (let c = 0; c < N; c++) {
          let ok = true;
          for (let r = 0; r < N; r++) if (!board[r][c]) ok = false;
          if (ok) fullCols.push(c);
        }

        const cleared = fullRows.length + fullCols.length;
        for (const r of fullRows) for (let c = 0; c < N; c++) board[r][c] = null;
        for (const c of fullCols) for (let r = 0; r < N; r++) board[r][c] = null;

        if (cleared > 0) {
          score += cleared * cleared * 50;
          api.sfx.win();
        } else {
          api.sfx.pop(1.0);
        }
        api.setScore(score, String(score));
      }

      function reset() {
        board = Array.from({ length: N }, () => new Array(N).fill(null));
        score = 0;
        over = false;
        dragging = null;
        refillTray();
        api.setScore(0, '0');
      }

      function pt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function getTargetGridPos(shape, x, y) {
        const liftY = y - 62;
        const maxC = Math.max(...shape.cells.map((p) => p[0])) + 1;
        const maxR = Math.max(...shape.cells.map((p) => p[1])) + 1;
        const c0 = Math.round((x - layout.bx - (maxC * layout.cell) / 2) / layout.cell);
        const r0 = Math.round((liftY - layout.by - (maxR * layout.cell) / 2) / layout.cell);
        return { r0, c0 };
      }

      canvas.addEventListener('pointerdown', (e) => {
        if (over) { reset(); return; }
        computeLayout();
        const p = pt(e);
        if (p.y >= layout.trayY - 14) {
          const slotW = cv.w / 3;
          const idx = Math.max(0, Math.min(2, Math.floor(p.x / slotW)));
          if (tray[idx] && !tray[idx].used) {
            dragging = { idx, shape: tray[idx], x: p.x, y: p.y };
            api.sfx.click();
          }
        }
      });

      window.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        const p = pt(e);
        dragging.x = p.x;
        dragging.y = p.y;
      });

      window.addEventListener('pointerup', () => {
        if (!dragging) return;
        const { idx, shape, x, y } = dragging;
        dragging = null;
        const { r0, c0 } = getTargetGridPos(shape, x, y);
        if (canPlace(shape, r0, c0)) {
          tray[idx].used = true;
          placeShape(shape, r0, c0);
          if (tray.every((t) => t.used)) refillTray();
          if (checkGameOver()) {
            over = true;
            api.sfx.fail();
          }
        }
      });

      api.onReset(reset);
      reset();

      let raf = 0;
      function frame() {
        computeLayout();
        const { bx, by, cell, bw, trayY } = layout;

        ctx.fillStyle = '#0c0e15';
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Board background
        ctx.fillStyle = '#151824';
        ctx.beginPath();
        ctx.roundRect(bx - 6, by - 6, bw + 12, bw + 12, 14);
        ctx.fill();

        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            const x = bx + c * cell + 2;
            const y = by + r * cell + 2;
            ctx.fillStyle = board[r][c] || '#1e2232';
            ctx.beginPath();
            ctx.roundRect(x, y, cell - 4, cell - 4, 6);
            ctx.fill();
          }
        }

        // Hover placement ghost
        if (dragging) {
          const { r0, c0 } = getTargetGridPos(dragging.shape, dragging.x, dragging.y);
          const ok = canPlace(dragging.shape, r0, c0);
          if (ok) {
            ctx.fillStyle = dragging.shape.col + '55';
            for (const [dc, dr] of dragging.shape.cells) {
              ctx.beginPath();
              ctx.roundRect(bx + (c0 + dc) * cell + 2, by + (r0 + dr) * cell + 2, cell - 4, cell - 4, 6);
              ctx.fill();
            }
          }
        }

        // Tray pieces
        const slotW = cv.w / 3;
        const mini = Math.min(22, cell * 0.56);
        tray.forEach((t, i) => {
          if (t.used || (dragging && dragging.idx === i)) return;
          const maxC = Math.max(...t.cells.map((p) => p[0])) + 1;
          const maxR = Math.max(...t.cells.map((p) => p[1])) + 1;
          const ox = slotW * (i + 0.5) - (maxC * mini) / 2;
          const oy = trayY + 46 - (maxR * mini) / 2;
          ctx.fillStyle = t.col;
          for (const [dc, dr] of t.cells) {
            ctx.beginPath();
            ctx.roundRect(ox + dc * mini + 1.5, oy + dr * mini + 1.5, mini - 3, mini - 3, 4);
            ctx.fill();
          }
        });

        // Floating dragged piece
        if (dragging) {
          const maxC = Math.max(...dragging.shape.cells.map((p) => p[0])) + 1;
          const maxR = Math.max(...dragging.shape.cells.map((p) => p[1])) + 1;
          const ox = dragging.x - (maxC * cell) / 2;
          const oy = dragging.y - 62 - (maxR * cell) / 2;
          ctx.fillStyle = dragging.shape.col;
          for (const [dc, dr] of dragging.shape.cells) {
            ctx.beginPath();
            ctx.roundRect(ox + dc * cell + 2, oy + dr * cell + 2, cell - 4, cell - 4, 6);
            ctx.fill();
          }
        }

        if (over) {
          ctx.fillStyle = 'rgba(12,14,21,0.8)';
          ctx.fillRect(0, 0, cv.w, cv.h);
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.font = '800 32px sans-serif';
          ctx.fillText(`Score ${score}`, cv.w / 2, cv.h / 2 - 10);
          ctx.font = '500 15px sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.fillText('Tap to blast again', cv.w / 2, cv.h / 2 + 24);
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
     18. MEMORY FLIP — Escalating Symbol Pair Match
     ======================================================================== */
  register('offline-memory', {
    title: 'Memory Flip',
    sub: 'Match pairs & level up grids',
    group: 'puzzle',
    accent: '#f472b6',
    mount(api) {
      const SYMBOLS = ['◆', '★', '●', '▲', '✦', '☀', '☾', '⚡', '✿', '❖'];
      const COLS = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7', '#f472b6', '#2dd4bf', '#818cf8', '#fbbf24'];
      let level = 1;
      let score = 0;
      let cards = [];
      let open = [];
      let lock = false;

      const wrap = document.createElement('div');
      wrap.className = 'arc-panel-wrap';
      const grid = document.createElement('div');
      wrap.appendChild(grid);
      api.stage.appendChild(wrap);

      function startLevel() {
        const pairs = level === 1 ? 6 : level === 2 ? 8 : 10;
        const cols = pairs === 10 ? 4 : 4;
        grid.style.cssText = `display:grid;grid-template-columns:repeat(${cols},1fr);gap:10px;width:min(92vw,372px);`;
        const deck = [];
        for (let i = 0; i < pairs; i++) {
          deck.push({ sym: SYMBOLS[i], col: COLS[i], matched: false, flipped: false });
          deck.push({ sym: SYMBOLS[i], col: COLS[i], matched: false, flipped: false });
        }
        deck.sort(() => Math.random() - 0.5);
        cards = deck;
        open = [];
        lock = false;
        render();
        api.setScore(score, `Lv.${level} · ${score}`);
      }

      function render() {
        grid.innerHTML = '';
        cards.forEach((c, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          const up = c.flipped || c.matched;
          btn.style.cssText =
            `appearance:none;aspect-ratio:1/1.05;border-radius:14px;border:1.5px solid ${up ? c.col : 'rgba(255,255,255,0.14)'};background:${up ? 'rgba(255,255,255,0.09)' : '#171a26'};color:${up ? c.col : 'rgba(255,255,255,0.22)'};font-size:28px;font-weight:700;cursor:pointer;opacity:${c.matched ? 0.55 : 1};transition:transform 0.14s ease,border-color 0.14s ease;`;
          btn.textContent = up ? c.sym : '·';
          btn.addEventListener('click', () => flip(idx));
          grid.appendChild(btn);
        });
      }

      function flip(idx) {
        if (lock || cards[idx].flipped || cards[idx].matched) return;
        cards[idx].flipped = true;
        open.push(idx);
        api.sfx.pop(1.0 + open.length * 0.15);
        render();

        if (open.length === 2) {
          lock = true;
          const [a, b] = open;
          if (cards[a].sym === cards[b].sym) {
            cards[a].matched = true;
            cards[b].matched = true;
            score += 25 * level;
            api.sfx.score(level + 2);
            api.setScore(score, `Lv.${level} · ${score}`);
            open = [];
            lock = false;
            render();
            if (cards.every((c) => c.matched)) {
              api.sfx.win();
              setTimeout(() => { level++; startLevel(); }, 650);
            }
          } else {
            setTimeout(() => {
              cards[a].flipped = false;
              cards[b].flipped = false;
              open = [];
              lock = false;
              render();
            }, 520);
          }
        }
      }

      api.onReset(() => { level = 1; score = 0; startLevel(); });
      startLevel();
      return () => {};
    },
  });

  /* ========================================================================
     19. MAZE RUNNER — Procedural Torchlit Labyrinth (Nexus Maze Pocket)
     ======================================================================== */
  register('offline-maze', {
    title: 'Maze Runner',
    sub: 'Torchlit procedural labyrinths',
    group: 'puzzle',
    accent: '#2dd4bf',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      let floor = 1;
      let cols = 11, rows = 15;
      let maze = [];
      let player = { x: 1, y: 1 };
      let goal = { x: 9, y: 13 };
      let torchMode = true;

      function genMaze(w, h) {
        const g = Array.from({ length: h }, () => new Uint8Array(w).fill(1));
        function carve(x, y) {
          g[y][x] = 0;
          const dirs = [[2, 0], [-2, 0], [0, 2], [0, -2]].sort(() => Math.random() - 0.5);
          for (const [dx, dy] of dirs) {
            const nx = x + dx, ny = y + dy;
            if (nx > 0 && nx < w - 1 && ny > 0 && ny < h - 1 && g[ny][nx] === 1) {
              g[y + dy / 2][x + dx / 2] = 0;
              carve(nx, ny);
            }
          }
        }
        carve(1, 1);
        return g;
      }

      function startFloor() {
        cols = Math.min(21, 9 + Math.floor((floor - 1) / 2) * 2);
        rows = Math.min(27, 13 + Math.floor((floor - 1) / 2) * 2);
        maze = genMaze(cols, rows);
        player = { x: 1, y: 1 };
        goal = { x: cols - 2, y: rows - 2 };
        maze[goal.y][goal.x] = 0;
        api.setScore(floor, `Floor ${floor}`);
      }

      function moveStep(dx, dy) {
        const nx = player.x + dx, ny = player.y + dy;
        if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || maze[ny][nx] === 1) return;
        player.x = nx;
        player.y = ny;
        api.sfx.click();
        if (player.x === goal.x && player.y === goal.y) {
          floor++;
          api.sfx.win();
          startFloor();
        }
      }

      let sx = 0, sy = 0, down = false;
      canvas.addEventListener('pointerdown', (e) => {
        sx = e.clientX;
        sy = e.clientY;
        down = true;
      });
      window.addEventListener('pointermove', (e) => {
        if (!down) return;
        const dx = e.clientX - sx, dy = e.clientY - sy;
        if (Math.hypot(dx, dy) > 22) {
          if (Math.abs(dx) > Math.abs(dy)) moveStep(dx > 0 ? 1 : -1, 0);
          else moveStep(0, dy > 0 ? 1 : -1);
          sx = e.clientX;
          sy = e.clientY;
        }
      });
      window.addEventListener('pointerup', () => { down = false; });

      function onKey(e) {
        if (e.key === 'ArrowUp' || e.key === 'w') moveStep(0, -1);
        else if (e.key === 'ArrowDown' || e.key === 's') moveStep(0, 1);
        else if (e.key === 'ArrowLeft' || e.key === 'a') moveStep(-1, 0);
        else if (e.key === 'ArrowRight' || e.key === 'd') moveStep(1, 0);
      }
      window.addEventListener('keydown', onKey);

      api.setControls([
        { label: 'Torch Fog', active: true, onClick: (b) => { torchMode = !torchMode; b.classList.toggle('is-active', torchMode); } },
        { label: '↑', onClick: () => moveStep(0, -1) },
        { label: '↓', onClick: () => moveStep(0, 1) },
        { label: '←', onClick: () => moveStep(-1, 0) },
        { label: '→', onClick: () => moveStep(1, 0) },
      ]);
      api.onReset(() => { floor = 1; startFloor(); });
      startFloor();

      let raf = 0;
      function frame() {
        const cell = Math.floor(Math.min((cv.w - 20) / cols, (cv.h - 20) / rows));
        const ox = (cv.w - cell * cols) / 2;
        const oy = (cv.h - cell * rows) / 2;

        ctx.fillStyle = '#090b10';
        ctx.fillRect(0, 0, cv.w, cv.h);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const dist = Math.hypot(c - player.x, r - player.y);
            if (torchMode && dist > 4.6) continue;
            const alpha = torchMode ? Math.max(0.08, 1 - dist / 4.8) : 1;
            ctx.globalAlpha = alpha;
            ctx.fillStyle = maze[r][c] === 1 ? '#1e2436' : '#0f131d';
            ctx.fillRect(ox + c * cell, oy + r * cell, cell, cell);
          }
        }
        ctx.globalAlpha = 1;

        // Goal portal (always faintly visible beacon)
        ctx.fillStyle = '#facc15';
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(ox + (goal.x + 0.5) * cell, oy + (goal.y + 0.5) * cell, cell * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Player
        ctx.fillStyle = '#2dd4bf';
        ctx.shadowColor = '#2dd4bf';
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(ox + (player.x + 0.5) * cell, oy + (player.y + 0.5) * cell, cell * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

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
     20. POCKET MINES — Clean Touch Minesweeper
     ======================================================================== */
  register('offline-mines', {
    title: 'Pocket Mines',
    sub: 'Safe first tap Minesweeper',
    group: 'puzzle',
    accent: '#ef4444',
    mount(api) {
      const NUM_COLS = ['', '#60a5fa', '#4ade80', '#f87171', '#c084fc', '#fb923c', '#2dd4bf', '#facc15', '#ffffff'];
      let size = 8, mineTotal = 10;
      let flagMode = false;
      let grid = [];
      let placed = false;
      let over = false;
      let won = false;
      let wins = 0;

      const wrap = document.createElement('div');
      wrap.className = 'arc-panel-wrap';
      const board = document.createElement('div');
      wrap.appendChild(board);
      api.stage.appendChild(wrap);

      function initBoard() {
        grid = Array.from({ length: size }, () =>
          Array.from({ length: size }, () => ({ mine: false, rev: false, flag: false, n: 0 }))
        );
        placed = false;
        over = false;
        won = false;
        render();
        api.setStatus(`${mineTotal} mines`, flagMode ? 'Flag mode' : 'Reveal mode');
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
      }

      function reveal(r, c) {
        if (over || won) return;
        const cell = grid[r][c];
        if (flagMode) {
          if (!cell.rev) {
            cell.flag = !cell.flag;
            api.sfx.click();
            render();
          }
          return;
        }
        if (cell.flag || cell.rev) return;
        if (!placed) seedMines(r, c);

        if (cell.mine) {
          over = true;
          for (const row of grid) for (const cl of row) if (cl.mine) cl.rev = true;
          api.sfx.fail();
          api.setStatus('BOOM!', 'Tap restart');
          render();
          return;
        }

        const stack = [[r, c]];
        while (stack.length) {
          const [cr, cc] = stack.pop();
          const cl = grid[cr][cc];
          if (cl.rev || cl.flag) continue;
          cl.rev = true;
          if (cl.n === 0) {
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = cr + dr, nc = cc + dc;
                if (nr >= 0 && nr < size && nc >= 0 && nc < size && !grid[nr][nc].rev) {
                  stack.push([nr, nc]);
                }
              }
            }
          }
        }
        api.sfx.pop(1.05);

        let unrevealedSafe = 0;
        for (const row of grid) for (const cl of row) if (!cl.mine && !cl.rev) unrevealedSafe++;
        if (unrevealedSafe === 0) {
          won = true;
          wins++;
          api.sfx.win();
          api.setScore(wins, `Cleared! (${wins})`);
        }
        render();
      }

      function render() {
        board.style.cssText = `display:grid;grid-template-columns:repeat(${size},1fr);gap:5px;width:min(92vw,372px);aspect-ratio:1/1;`;
        board.innerHTML = '';
        let flags = 0;
        for (let r = 0; r < size; r++) {
          for (let c = 0; c < size; c++) {
            const cl = grid[r][c];
            if (cl.flag) flags++;
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.style.cssText =
              `appearance:none;border-radius:8px;border:1px solid rgba(255,255,255,0.12);font-weight:800;font-size:${size > 8 ? 14 : 17}px;cursor:pointer;background:${
                cl.rev ? (cl.mine ? '#dc2626' : '#121520') : '#23283a'
              };color:${cl.rev && cl.n ? NUM_COLS[cl.n] : '#ffffff'};`;
            if (cl.rev) btn.textContent = cl.mine ? '✦' : cl.n ? String(cl.n) : '';
            else btn.textContent = cl.flag ? '⚑' : '';
            btn.addEventListener('click', () => reveal(r, c));
            board.appendChild(btn);
          }
        }
        if (!over && !won) api.setStatus(`${Math.max(0, mineTotal - flags)} left`, flagMode ? 'Flag mode' : 'Tap to dig');
      }

      api.setControls([
        { label: 'Dig', active: true, radioGroup: 'mine-tool', onClick: () => { flagMode = false; render(); } },
        { label: 'Flag ⚑', color: '#f43f5e', radioGroup: 'mine-tool', onClick: () => { flagMode = true; render(); } },
        { label: 'Easy 8×8', active: true, radioGroup: 'mine-sz', onClick: () => { size = 8; mineTotal = 10; initBoard(); } },
        { label: 'Hard 10×10', radioGroup: 'mine-sz', onClick: () => { size = 10; mineTotal = 18; initBoard(); } },
      ]);
      api.onReset(initBoard);
      initBoard();
      return () => {};
    },
  });
})();
