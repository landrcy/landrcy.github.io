import {
  GRID_H,
  GRID_W,
  RELICS,
  TILE_FLOOR,
  TILE_WALL,
  computeShadowcast,
  generateFloor,
  getTodayKey,
  hashString,
  inBounds,
  mulberry32,
} from './dungeon.js';

const STORAGE_KEY = 'wick_dmg_records_v1';
const CARDINALS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

export class WickGame {
  constructor(audio, callbacks = {}) {
    this.audio = audio;
    this.cb = callbacks;

    this.phase = 'title'; // 'title' | 'playing' | 'altar' | 'victory' | 'gameover'
    this.mode = 'standard'; // 'standard' | 'daily'
    this.titleCursor = 0; // 0 = PLAY CRYPT, 1 = DAILY CRYPT
    this.altarCursor = 0;
    this.altarOptions = [];
    this.dailyKey = getTodayKey();
    this.rng = mulberry32(1989);

    this.floorNum = 1;
    this.floor = null;
    this.player = {
      x: 2,
      y: 4,
      hp: 4,
      maxHp: 4,
      wax: 24,
      maxWax: 24,
      lit: true,
      gold: 0,
      turn: 0,
      kills: 0,
      relics: [],
    };

    // Visual animations & juicy feedback
    this.fx = []; // { x, y, kind: 'flame'|'hit'|'spark'|'lance', life, maxLife }
    this.shakeTimer = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.flashTimer = 0;
    this.time = 0;
    this.logMsg = 'DESCEND TO B5 · CLAIM THE SUN-TALLOW';

    this.records = this._loadRecords();
    this._setupTitleBackdrop();
  }

  _loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          bestScore: Number(parsed.bestScore) || 0,
          deepest: Number(parsed.deepest) || 1,
          dailyBest: Number(parsed.dailyBest) || 0,
          dailyKey: parsed.dailyKey || '',
        };
      }
    } catch (_) {
      // Ignore storage failures
    }
    return { bestScore: 0, deepest: 1, dailyBest: 0, dailyKey: '' };
  }

  _saveRecords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records));
    } catch (_) {
      // Ignore storage failures
    }
  }

  _setupTitleBackdrop() {
    const demoRng = mulberry32(1989);
    this.floor = generateFloor(1, demoRng);
    this.player.x = this.floor.start.x;
    this.player.y = this.floor.start.y;
    this.player.lit = true;
    this._recomputeLighting();
  }

  startRun(mode = 'standard') {
    this.audio.unlock();
    this.mode = mode;
    this.dailyKey = getTodayKey();
    const seed = mode === 'daily' ? hashString(`WICK-${this.dailyKey}`) : (Date.now() ^ 0x5f3759df) >>> 0;
    this.rng = mulberry32(seed);

    this.floorNum = 1;
    this.player = {
      x: 2,
      y: 4,
      hp: 4,
      maxHp: 4,
      wax: 24,
      maxWax: 24,
      lit: true,
      gold: 0,
      turn: 0,
      kills: 0,
      relics: [],
    };
    this.fx = [];
    this.phase = 'playing';
    this._enterFloor(1);
    this._setLog('B1 CRYPT · LIGHT BRAZIERS · SNUFF TO HIDE');
    this._notify();
  }

  _enterFloor(num) {
    this.floorNum = num;
    this.floor = generateFloor(num, this.rng);
    this.player.x = this.floor.start.x;
    this.player.y = this.floor.start.y;
    if (this.player.wax > 0) this.player.lit = true;
    if (num > this.records.deepest) {
      this.records.deepest = num;
      this._saveRecords();
    }
    this._recomputeLighting();
  }

  hasRelic(id) {
    return this.player.relics.includes(id);
  }

  getScore() {
    return this.player.gold + (this.floorNum - 1) * 120 + this.player.kills * 25;
  }

  _updateHighScores() {
    const score = this.getScore();
    let dirty = false;
    if (score > this.records.bestScore) {
      this.records.bestScore = score;
      dirty = true;
    }
    if (this.mode === 'daily') {
      const prev = this.records.dailyKey === this.dailyKey ? this.records.dailyBest : 0;
      if (score > prev || this.records.dailyKey !== this.dailyKey) {
        this.records.dailyKey = this.dailyKey;
        this.records.dailyBest = Math.max(prev, score);
        dirty = true;
      }
    }
    if (dirty) this._saveRecords();
  }

  _recomputeLighting() {
    const { tiles, light, seen, braziers } = this.floor;
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        light[y][x] = 0;
      }
    }

    // Player lantern radius depends on LIT state, remaining wax, and Sun Glass relic
    let pRadius = 1.8;
    if (this.player.lit && this.player.wax > 0) {
      pRadius = this.player.wax >= 8 ? 4.4 : 3.2;
      if (this.hasRelic('sun_glass')) pRadius += 1.0;
    }
    computeShadowcast(tiles, this.player.x, this.player.y, pRadius, light);

    // Every lit brazier casts a permanent warm pool of light across the floor
    for (const br of braziers) {
      if (br.lit) {
        computeShadowcast(tiles, br.x, br.y, 3.6, light);
      }
    }

    // Mark visible tiles as explored/seen
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        if (light[y][x] > 0.14) {
          seen[y][x] = true;
        }
      }
    }
  }

  // Input Actions
  moveMenu(delta) {
    this.audio.unlock();
    if (this.phase === 'title') {
      this.titleCursor = (this.titleCursor + delta + 2) % 2;
      this.audio.playStep(true);
      this._notify();
    } else if (this.phase === 'altar' && this.altarOptions.length > 0) {
      this.altarCursor = (this.altarCursor + delta + this.altarOptions.length) % this.altarOptions.length;
      this.audio.playStep(true);
      this._notify();
    }
  }

  confirm() {
    this.audio.unlock();
    if (this.phase === 'title') {
      this.startRun(this.titleCursor === 1 ? 'daily' : 'standard');
      return;
    }
    if (this.phase === 'altar') {
      const pick = this.altarOptions[this.altarCursor];
      if (pick) this._applyRelic(pick);
      return;
    }
    if (this.phase === 'victory') {
      // Descend into Endless Catacombs (B6+)!
      this.phase = 'playing';
      this.audio.playDescend();
      this._enterFloor(this.floorNum + 1);
      this._setLog(`ENDLESS B${this.floorNum} · KEEP THE FLAME ALIVE`);
      this._notify();
      return;
    }
    if (this.phase === 'gameover') {
      this.startRun(this.mode);
    }
  }

  toggleSnuff() {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    if (!this.player.lit && this.player.wax <= 0) {
      this._setLog('NO WAX LEFT — FIND TALLOW OR A BRAZIER');
      this.audio.playStep(true);
      this._notify();
      return;
    }
    this.player.lit = !this.player.lit;
    this.audio.playSnuff(this.player.lit);
    this._recomputeLighting();
    this._setLog(this.player.lit ? 'WICK LIT · KNIGHTS CAN SPOT YOU' : 'WICK SNUFFED · HIDDEN FROM KNIGHTS');
    this._notify();
  }

  castFlare() {
    this.audio.unlock();
    if (this.phase !== 'playing') {
      this.confirm();
      return;
    }
    if (this.player.wax < 3) {
      this._setLog('NEED 3 WAX TO FLARE');
      this.audio.playStep(true);
      this._notify();
      return;
    }

    this.player.wax -= 3;
    this.player.lit = this.player.wax > 0;
    this.audio.playFlare();
    this._triggerShake(0.14, 2);
    this.flashTimer = 0.09;

    const range = this.hasRelic('iron_flint') ? 2 : 1;
    const dmg = this.hasRelic('iron_flint') ? 2 : 1;
    let hits = 0;

    for (const [dx, dy] of CARDINALS) {
      for (let step = 1; step <= range; step++) {
        const tx = this.player.x + dx * step;
        const ty = this.player.y + dy * step;
        if (!inBounds(tx, ty) || this.floor.tiles[ty][tx] === TILE_WALL) break;
        this._spawnFx(tx, ty, 'flame', 0.24);

        // Ignite unlit braziers
        const br = this.floor.braziers.find((b) => b.x === tx && b.y === ty && !b.lit);
        if (br) this._lightBrazier(br);

        // Ignite oil casks into cross explosion!
        const caskIdx = this.floor.casks.findIndex((c) => c.x === tx && c.y === ty);
        if (caskIdx >= 0) {
          this._detonateCask(tx, ty);
        }

        // Scorch enemies
        const enemy = this.floor.enemies.find((e) => e.x === tx && e.y === ty);
        if (enemy) {
          const dealt = enemy.kind === 'moth' ? 99 : dmg;
          this._damageEnemy(enemy, dealt, true);
          hits += 1;
        }
      }
    }

    this._setLog(hits > 0 ? `LANTERN FLARE SCORCHED ${hits} FOE${hits > 1 ? 'S' : ''}!` : 'LANTERN FLARE BLAZED!');
    this._endPlayerTurn(false);
  }

  waitTurn() {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    this.audio.playStep(true);
    this._setLog(this.player.lit ? 'WAITED BY LANTERN LIGHT' : 'WAITED IN SHADOW');
    this._endPlayerTurn(false);
  }

  step(dx, dy) {
    this.audio.unlock();
    if (this.phase === 'title' || this.phase === 'altar') {
      if (dy !== 0) this.moveMenu(dy > 0 ? 1 : -1);
      else if (dx !== 0) this.moveMenu(dx > 0 ? 1 : -1);
      return;
    }
    if (this.phase !== 'playing') return;

    const nx = this.player.x + dx;
    const ny = this.player.y + dy;
    if (!inBounds(nx, ny) || this.floor.tiles[ny][nx] === TILE_WALL) {
      this._setLog('COLD CATACOMB STONE');
      this._notify();
      return;
    }

    // 1. Bump-attack enemy
    const enemy = this.floor.enemies.find((e) => e.x === nx && e.y === ny);
    if (enemy) {
      this._damageEnemy(enemy, 1, false);
      this._triggerShake(0.1, 1.5);
      this._endPlayerTurn(false);
      return;
    }

    // 2. Shove Oil Cask 1 tile forward
    const cask = this.floor.casks.find((c) => c.x === nx && c.y === ny);
    if (cask) {
      const px = nx + dx;
      const py = ny + dy;
      const blocked =
        !inBounds(px, py) ||
        this.floor.tiles[py][px] === TILE_WALL ||
        this.floor.casks.some((c) => c.x === px && c.y === py) ||
        this.floor.braziers.some((b) => b.x === px && b.y === py) ||
        (this.floor.altar && this.floor.altar.x === px && this.floor.altar.y === py) ||
        this.floor.enemies.some((e) => e.x === px && e.y === py);

      if (!blocked) {
        cask.x = px;
        cask.y = py;
        this.player.x = nx;
        this.player.y = ny;
        this.audio.playShove();
        this._setLog('SHOVED OIL CASK · FLARE TO BLAST');
        this._endPlayerTurn(true);
      } else {
        this._setLog('CASK BLOCKED — HIT IT WITH FLARE!');
        this._notify();
      }
      return;
    }

    // 3. Light Brazier by bumping it
    const br = this.floor.braziers.find((b) => b.x === nx && b.y === ny);
    if (br) {
      if (!br.lit) {
        this._lightBrazier(br);
        this._endPlayerTurn(false);
      } else {
        this._setLog('BRAZIER BURNS STEADY');
        this._notify();
      }
      return;
    }

    // 4. Relic Altar interaction
    if (this.floor.altar && this.floor.altar.x === nx && this.floor.altar.y === ny) {
      if (!this.floor.altar.used) {
        this._openAltar();
      } else {
        this._setLog('ALTAR BLESSING CLAIMED');
        this._notify();
      }
      return;
    }

    // 5. Normal movement
    this.player.x = nx;
    this.player.y = ny;
    this.audio.playStep(!this.player.lit);

    // Pickup Tallow Wax
    const itemIdx = this.floor.items.findIndex((it) => it.x === nx && it.y === ny);
    if (itemIdx >= 0) {
      this.floor.items.splice(itemIdx, 1);
      const gain = 10;
      this.player.wax = Math.min(this.player.maxWax, this.player.wax + gain);
      this.player.gold += 30;
      this.audio.playPickup(false);
      this._spawnFx(nx, ny, 'spark', 0.25);
      this._setLog(`TALLOW FOUND! +${gain} WAX & +30G`);
    }

    // Exit Stairs or B5 Sun-Tallow Crown
    if (nx === this.floor.exit.x && ny === this.floor.exit.y) {
      this.player.gold += 100;
      if (this.floor.isCrownFloor) {
        this.phase = 'victory';
        this.audio.playVictory();
        this._updateHighScores();
        this._setLog('SUN-TALLOW CROWN CLAIMED!');
        this._notify();
        return;
      }
      this.audio.playDescend();
      this._enterFloor(this.floorNum + 1);
      this._setLog(`DESCENDED TO B${this.floorNum} · +100G`);
      this._notify();
      return;
    }

    this._endPlayerTurn(true);
  }

  _lightBrazier(br) {
    br.lit = true;
    this.player.wax = Math.min(this.player.maxWax, this.player.wax + 6);
    this.player.gold += 40;
    if (this.hasRelic('sun_glass') && this.player.hp < this.player.maxHp) {
      this.player.hp += 1;
    }
    this.audio.playPickup(true);
    this._spawnFx(br.x, br.y, 'flame', 0.3);
    this._setLog('BRAZIER LIT! +6 WAX · SHADES SCORCHED');

    // Immediately scorch any Shade Moths within 2 tiles of the newly lit brazier!
    for (const enemy of [...this.floor.enemies]) {
      const d = Math.abs(enemy.x - br.x) + Math.abs(enemy.y - br.y);
      if (enemy.kind === 'moth' && d <= 2) {
        this._damageEnemy(enemy, 99, true);
      }
    }
  }

  _detonateCask(cx, cy) {
    const idx = this.floor.casks.findIndex((c) => c.x === cx && c.y === cy);
    if (idx < 0) return;
    this.floor.casks.splice(idx, 1);

    this.audio.playBlast();
    this._triggerShake(0.24, 3);
    this.flashTimer = 0.14;
    this._spawnFx(cx, cy, 'flame', 0.36);

    // Cross-shaped blast reaching 2 tiles in all 4 directions
    const targets = [[cx, cy]];
    for (const [dx, dy] of CARDINALS) {
      for (let step = 1; step <= 2; step++) {
        const tx = cx + dx * step;
        const ty = cy + dy * step;
        if (!inBounds(tx, ty) || this.floor.tiles[ty][tx] === TILE_WALL) break;
        targets.push([tx, ty]);
      }
    }

    for (const [tx, ty] of targets) {
      this._spawnFx(tx, ty, 'flame', 0.34);
      // Chain-detonate other casks
      if (this.floor.casks.some((c) => c.x === tx && c.y === ty)) {
        this._detonateCask(tx, ty);
      }
      // Light braziers
      const br = this.floor.braziers.find((b) => b.x === tx && b.y === ty && !b.lit);
      if (br) this._lightBrazier(br);
      // Vaporize enemies
      const enemy = this.floor.enemies.find((e) => e.x === tx && e.y === ty);
      if (enemy) this._damageEnemy(enemy, 3, true);
    }

    this._setLog('OIL CASK DETONATED! BLAZING CROSS!');
  }

  _damageEnemy(enemy, dmg, byFire) {
    enemy.hp -= dmg;
    enemy.flash = 0.2;
    this._spawnFx(enemy.x, enemy.y, byFire ? 'flame' : 'hit', 0.2);

    if (enemy.hp <= 0) {
      this.floor.enemies = this.floor.enemies.filter((e) => e.id !== enemy.id);
      this.player.kills += 1;
      const bounty = enemy.kind === 'gargoyle' ? 50 : enemy.kind === 'knight' ? 35 : 20;
      this.player.gold += bounty;
      this.audio.playHit(true);
      this._setLog(`SLAIN ${enemy.name}! +${bounty}G`);
    } else {
      this.audio.playHit(false);
      this._setLog(`STRUCK ${enemy.name} (${enemy.hp} HP LEFT)`);
    }
  }

  _openAltar() {
    const avail = RELICS.filter((r) => !this.hasRelic(r.id));
    if (avail.length === 0) {
      this.floor.altar.used = true;
      this.player.wax = this.player.maxWax;
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
      this.audio.playPickup(true);
      this._setLog('ALTAR RESTORED FULL WAX & +1 HP');
      this._notify();
      return;
    }

    const pool = [...avail];
    const picks = [];
    while (picks.length < 2 && pool.length > 0) {
      picks.push(pool.splice(Math.floor(this.rng() * pool.length), 1)[0]);
    }
    this.altarOptions = picks;
    this.altarCursor = 0;
    this.phase = 'altar';
    this.audio.playPickup(true);
    this._notify();
  }

  _applyRelic(relic) {
    this.player.relics.push(relic.id);
    if (this.floor.altar) this.floor.altar.used = true;

    if (relic.id === 'long_wick') {
      this.player.maxWax += 10;
      this.player.wax = Math.min(this.player.maxWax, this.player.wax + 12);
    } else if (relic.id === 'quiet_boots') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
    }
    this.phase = 'playing';
    this.audio.playVictory();
    this._recomputeLighting();
    this._setLog(`RELIC GAINED: ${relic.name}`);
    this._notify();
  }

  _endPlayerTurn(moved) {
    this.player.turn += 1;

    // Burn 1 wax on movement when LIT
    if (moved && this.player.lit) {
      this.player.wax = Math.max(0, this.player.wax - 1);
      if (this.player.wax === 0) {
        this.player.lit = false;
        this.audio.playSnuff(false);
        this._setLog('WICK BURNED OUT! FIND WAX OR A BRAZIER');
      }
    }

    this._recomputeLighting();
    this._stepEnemies();
    this._recomputeLighting();
    this._updateHighScores();
    this._notify();
  }

  _stepEnemies() {
    const px = this.player.x;
    const py = this.player.y;

    for (const enemy of [...this.floor.enemies]) {
      // Enemy could have died from a triggered cask mid-turn
      if (!this.floor.enemies.includes(enemy)) continue;

      const dist = Math.abs(enemy.x - px) + Math.abs(enemy.y - py);
      const tileLit = this.floor.light[enemy.y][enemy.x] > 0.2;

      // 1. Resolve telegraphed attacks first (fair 1-turn dodge window!)
      if (enemy.telegraph) {
        const tg = enemy.telegraph;
        enemy.telegraph = null;

        if (tg.type === 'strike') {
          this._spawnFx(tg.tx, tg.ty, 'hit', 0.2);
          if (px === tg.tx && py === tg.ty) {
            this._hurtPlayer(1, `${enemy.name} STRUCK YOU!`);
          }
          continue;
        }

        if (tg.type === 'lance') {
          // Gargoyle ember beam down the telegraphed line
          for (let step = 1; step <= 4; step++) {
            const lx = enemy.x + tg.dx * step;
            const ly = enemy.y + tg.dy * step;
            if (!inBounds(lx, ly) || this.floor.tiles[ly][lx] === TILE_WALL) break;
            this._spawnFx(lx, ly, 'flame', 0.28);
            if (this.floor.casks.some((c) => c.x === lx && c.y === ly)) {
              this._detonateCask(lx, ly);
              break;
            }
            if (px === lx && py === ly) {
              this._hurtPlayer(1, 'GARGOYLE EMBER LANCE!');
              break;
            }
          }
          continue;
        }
      }

      if (this.phase !== 'playing') return;

      // 2. Enemy AI by archetype
      if (enemy.kind === 'rat') {
        if (dist === 1) {
          this._hurtPlayer(1, 'CRYPT RAT BIT YOU!');
        } else if (dist <= 4 && (tileLit || dist <= 2)) {
          this._moveEnemyToward(enemy, px, py);
        }
      } else if (enemy.kind === 'moth') {
        // Shade Moths recoil from bright player/brazier light, hunt fiercely in dark!
        if (this.player.lit && tileLit && dist <= 2) {
          // Flee 1 step away from lantern glare
          this._moveEnemyAway(enemy, px, py);
        } else if (dist === 1) {
          this._hurtPlayer(1, 'SHADE MOTH CHILLED YOU!');
        } else if (!this.player.lit && dist <= 5) {
          this._moveEnemyToward(enemy, px, py);
        } else if (dist <= 3) {
          this._moveEnemyToward(enemy, px, py);
        }
      } else if (enemy.kind === 'knight') {
        // Iron Knights hunt LIT lanterns from afar, but lose sight when SNUFFED!
        const canSense = this.player.lit
          ? tileLit || dist <= 4
          : this.hasRelic('quiet_boots')
            ? false
            : dist <= 1;

        if (dist === 1 && canSense) {
          // Telegraph crisp sword-raise! Player has 1 full turn to step aside or strike!
          enemy.telegraph = { type: 'strike', tx: px, ty: py };
          this._setLog('IRON KNIGHT RAISES BLADE (!)');
        } else if (canSense) {
          this._moveEnemyToward(enemy, px, py);
        }
      } else if (enemy.kind === 'gargoyle') {
        // Cinder Gargoyle wakes in light or close proximity, telegraphs cardinal ember lance
        const alignedX = enemy.x === px && Math.abs(enemy.y - py) <= 4;
        const alignedY = enemy.y === py && Math.abs(enemy.x - px) <= 4;
        if ((alignedX || alignedY) && (tileLit || dist <= 2) && this._clearLine(enemy.x, enemy.y, px, py)) {
          const dx = Math.sign(px - enemy.x);
          const dy = Math.sign(py - enemy.y);
          enemy.telegraph = { type: 'lance', dx, dy };
          this._setLog('GARGOYLE CHARGES EMBER LANCE (!)');
        } else if (tileLit && dist <= 5) {
          this._moveEnemyToward(enemy, px, py);
        }
      }
    }
  }

  _clearLine(x0, y0, x1, y1) {
    const dx = Math.sign(x1 - x0);
    const dy = Math.sign(y1 - y0);
    let cx = x0 + dx;
    let cy = y0 + dy;
    while (cx !== x1 || cy !== y1) {
      if (!inBounds(cx, cy) || this.floor.tiles[cy][cx] === TILE_WALL) return false;
      cx += dx;
      cy += dy;
    }
    return true;
  }

  _canEnemyEnter(x, y) {
    if (!inBounds(x, y) || this.floor.tiles[y][x] === TILE_WALL) return false;
    if (x === this.player.x && y === this.player.y) return false;
    if (this.floor.enemies.some((e) => e.x === x && e.y === y)) return false;
    if (this.floor.casks.some((c) => c.x === x && c.y === y)) return false;
    if (this.floor.braziers.some((b) => b.x === x && b.y === y)) return false;
    if (this.floor.altar && this.floor.altar.x === x && this.floor.altar.y === y) return false;
    return true;
  }

  _moveEnemyToward(enemy, tx, ty) {
    const opts = CARDINALS.map(([dx, dy]) => ({
      x: enemy.x + dx,
      y: enemy.y + dy,
      d: Math.abs(enemy.x + dx - tx) + Math.abs(enemy.y + dy - ty),
    }))
      .filter((o) => this._canEnemyEnter(o.x, o.y))
      .sort((a, b) => a.d - b.d);

    const curD = Math.abs(enemy.x - tx) + Math.abs(enemy.y - ty);
    if (opts.length > 0 && opts[0].d < curD) {
      enemy.x = opts[0].x;
      enemy.y = opts[0].y;
    }
  }

  _moveEnemyAway(enemy, tx, ty) {
    const opts = CARDINALS.map(([dx, dy]) => ({
      x: enemy.x + dx,
      y: enemy.y + dy,
      d: Math.abs(enemy.x + dx - tx) + Math.abs(enemy.y + dy - ty),
    }))
      .filter((o) => this._canEnemyEnter(o.x, o.y))
      .sort((a, b) => b.d - a.d);

    const curD = Math.abs(enemy.x - tx) + Math.abs(enemy.y - ty);
    if (opts.length > 0 && opts[0].d > curD) {
      enemy.x = opts[0].x;
      enemy.y = opts[0].y;
    }
  }

  _hurtPlayer(dmg, msg) {
    this.player.hp = Math.max(0, this.player.hp - dmg);
    this.audio.playHurt();
    this._triggerShake(0.2, 3);
    this._spawnFx(this.player.x, this.player.y, 'hit', 0.25);
    this._setLog(msg);

    if (this.player.hp <= 0) {
      this.phase = 'gameover';
      this.audio.playGameOver();
      this._updateHighScores();
      this._setLog('YOUR LANTERN WENT COLD');
    }
  }

  _triggerShake(dur, mag) {
    this.shakeTimer = Math.max(this.shakeTimer, dur);
    this.shakeX = (Math.random() < 0.5 ? -1 : 1) * mag;
    this.shakeY = (Math.random() < 0.5 ? -1 : 1) * mag * 0.7;
  }

  _spawnFx(x, y, kind, dur) {
    this.fx.push({ x, y, kind, life: dur, maxLife: dur });
  }

  _setLog(msg) {
    this.logMsg = msg;
  }

  _notify() {
    if (this.cb.onStateChange) this.cb.onStateChange(this.getHUDState());
  }

  update(dt) {
    const cdt = Math.min(0.05, dt);
    this.time += cdt;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - cdt);
      if (this.shakeTimer === 0) {
        this.shakeX = 0;
        this.shakeY = 0;
      }
    }
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - cdt);
    }

    if (this.floor) {
      for (const e of this.floor.enemies) {
        if (e.flash > 0) e.flash = Math.max(0, e.flash - cdt);
      }
    }

    for (let i = this.fx.length - 1; i >= 0; i--) {
      this.fx[i].life -= cdt;
      if (this.fx[i].life <= 0) this.fx.splice(i, 1);
    }
  }

  getHUDState() {
    return {
      phase: this.phase,
      mode: this.mode,
      floorNum: this.floorNum,
      hp: this.player.hp,
      maxHp: this.player.maxHp,
      wax: this.player.wax,
      maxWax: this.player.maxWax,
      lit: this.player.lit,
      gold: this.player.gold,
      turn: this.player.turn,
      kills: this.player.kills,
      score: this.getScore(),
      relics: this.player.relics.map((id) => RELICS.find((r) => r.id === id)).filter(Boolean),
      logMsg: this.logMsg,
      records: { ...this.records },
      dailyKey: this.dailyKey,
    };
  }
}
