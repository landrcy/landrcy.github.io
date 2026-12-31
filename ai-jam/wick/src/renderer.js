import { GRID_H, GRID_W, TILE_WALL } from './dungeon.js';
import { FONT_4X5, PALETTES, SPRITES } from './sprites.js';

export const SCREEN_W = 160;
export const SCREEN_H = 144;
export const TILE_SIZE = 12;
export const BOARD_OX = 2;
export const BOARD_OY = 18;

export class WickRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.canvas.width = SCREEN_W;
    this.canvas.height = SCREEN_H;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.paletteIdx = 0;
  }

  getPalette() {
    return PALETTES[this.paletteIdx];
  }

  cyclePalette() {
    this.paletteIdx = (this.paletteIdx + 1) % PALETTES.length;
    return this.getPalette();
  }

  render(game) {
    const ctx = this.ctx;
    const pal = this.getPalette().colors; // [0: lightest, 1: light-mid, 2: dark-mid, 3: darkest]
    ctx.imageSmoothingEnabled = false;

    // Background fill (darkest shade)
    ctx.fillStyle = pal[3];
    ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);

    // Subtle global flash on Flare / Oil Blast
    if (game.flashTimer > 0) {
      ctx.fillStyle = pal[0];
      ctx.fillRect(0, 0, SCREEN_W, SCREEN_H);
      return;
    }

    const sx = Math.round(game.shakeX);
    const sy = Math.round(game.shakeY);

    ctx.save();
    ctx.translate(sx, sy);

    // Always draw dungeon floor behind gameplay & overlays
    this._drawDungeon(ctx, game, pal);
    this._drawTopHUD(ctx, game, pal);
    this._drawBottomBar(ctx, game, pal);

    if (game.phase === 'title') {
      this._drawTitleOverlay(ctx, game, pal);
    } else if (game.phase === 'altar') {
      this._drawAltarOverlay(ctx, game, pal);
    } else if (game.phase === 'victory') {
      this._drawEndOverlay(ctx, game, pal, true);
    } else if (game.phase === 'gameover') {
      this._drawEndOverlay(ctx, game, pal, false);
    }

    ctx.restore();
  }

  _drawDungeon(ctx, game, pal) {
    const fl = game.floor;
    if (!fl) return;
    const tick = Math.floor(game.time * 4) % 2;

    // 1. Tiles (walls + flagstones with authentic 4-shade lighting & dither falloff)
    for (let y = 0; y < GRID_H; y++) {
      for (let x = 0; x < GRID_W; x++) {
        const px = BOARD_OX + x * TILE_SIZE;
        const py = BOARD_OY + y * TILE_SIZE;
        const l = fl.light[y][x];
        const seen = fl.seen[y][x];
        const isWall = fl.tiles[y][x] === TILE_WALL;

        if (l <= 0.14 && !seen) {
          ctx.fillStyle = pal[3];
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          continue;
        }

        if (isWall) {
          this._drawWallTile(ctx, px, py, l, pal);
        } else {
          this._drawFloorTile(ctx, px, py, x, y, l, pal);
        }
      }
    }

    // 2. Exit Stairs or B5 Sun-Tallow Crown
    const ex = fl.exit;
    if (fl.seen[ex.y][ex.x]) {
      const l = fl.light[ex.y][ex.x];
      this._drawSprite(
        ctx,
        fl.isCrownFloor ? SPRITES.crown : SPRITES.stairs,
        BOARD_OX + ex.x * TILE_SIZE,
        BOARD_OY + ex.y * TILE_SIZE,
        pal,
        l <= 0.14,
      );
    }

    // 3. Relic Altar
    if (fl.altar && fl.seen[fl.altar.y][fl.altar.x]) {
      this._drawSprite(
        ctx,
        SPRITES.altar,
        BOARD_OX + fl.altar.x * TILE_SIZE,
        BOARD_OY + fl.altar.y * TILE_SIZE,
        pal,
        fl.light[fl.altar.y][fl.altar.x] <= 0.14 || fl.altar.used,
      );
    }

    // 4. Braziers (lit braziers are ALWAYS visible as glowing beacons even when snuffed!)
    for (const br of fl.braziers) {
      const vis = br.lit || fl.seen[br.y][br.x];
      if (!vis) continue;
      const spr = br.lit ? (tick === 0 ? SPRITES.brazierOnA : SPRITES.brazierOnB) : SPRITES.brazierOff;
      this._drawSprite(
        ctx,
        spr,
        BOARD_OX + br.x * TILE_SIZE,
        BOARD_OY + br.y * TILE_SIZE,
        pal,
        !br.lit && fl.light[br.y][br.x] <= 0.14,
      );
    }

    // 5. Tallow Wax Pickups
    for (const it of fl.items) {
      if (fl.light[it.y][it.x] <= 0.14) continue;
      const bob = tick === 0 ? 0 : -1;
      this._drawSprite(ctx, SPRITES.wax, BOARD_OX + it.x * TILE_SIZE, BOARD_OY + it.y * TILE_SIZE + bob, pal, false);
    }

    // 6. Shoveable Oil Casks
    for (const cask of fl.casks) {
      if (!fl.seen[cask.y][cask.x]) continue;
      this._drawSprite(
        ctx,
        SPRITES.cask,
        BOARD_OX + cask.x * TILE_SIZE,
        BOARD_OY + cask.y * TILE_SIZE,
        pal,
        fl.light[cask.y][cask.x] <= 0.14,
      );
    }

    // 7. Enemy Telegraphs (clear floor warning markers before drawing entities)
    for (const enemy of fl.enemies) {
      if (!enemy.telegraph) continue;
      const tg = enemy.telegraph;
      if (tg.type === 'strike') {
        const tx = BOARD_OX + tg.tx * TILE_SIZE;
        const ty = BOARD_OY + tg.ty * TILE_SIZE;
        ctx.strokeStyle = pal[3];
        ctx.lineWidth = 1;
        ctx.strokeRect(tx + 1.5, ty + 1.5, TILE_SIZE - 3, TILE_SIZE - 3);
      } else if (tg.type === 'lance') {
        for (let step = 1; step <= 4; step++) {
          const lx = enemy.x + tg.dx * step;
          const ly = enemy.y + tg.dy * step;
          if (lx < 0 || ly < 0 || lx >= GRID_W || ly >= GRID_H || fl.tiles[ly][lx] === TILE_WALL) break;
          const tx = BOARD_OX + lx * TILE_SIZE;
          const ty = BOARD_OY + ly * TILE_SIZE;
          ctx.fillStyle = tick === 0 ? pal[3] : pal[0];
          ctx.fillRect(tx + 4, ty + 4, 4, 4);
        }
      }
    }

    // 8. Enemies (only visible inside active light, OR faint eyes if adjacent in darkness)
    for (const enemy of fl.enemies) {
      const l = fl.light[enemy.y][enemy.x];
      const adj = Math.abs(enemy.x - game.player.x) + Math.abs(enemy.y - game.player.y) <= 1;
      if (l <= 0.14 && !adj) continue;

      const px = BOARD_OX + enemy.x * TILE_SIZE;
      const py = BOARD_OY + enemy.y * TILE_SIZE;
      const spr =
        enemy.kind === 'rat'
          ? SPRITES.rat
          : enemy.kind === 'moth'
            ? tick === 0
              ? SPRITES.mothA
              : SPRITES.mothB
            : enemy.kind === 'knight'
              ? SPRITES.knight
              : SPRITES.gargoyle;

      this._drawSprite(ctx, spr, px, py, pal, l <= 0.25 && !enemy.flash);

      // Telegraph exclamation badge above enemy
      if (enemy.telegraph) {
        ctx.fillStyle = pal[3];
        ctx.fillRect(px + 3, py - 5, 6, 7);
        this._drawText(ctx, '!', px + 4, py - 4, pal[0]);
      } else if (enemy.hp < enemy.maxHp) {
        // Tiny HP pips for damaged multi-HP foes
        for (let i = 0; i < enemy.maxHp; i++) {
          ctx.fillStyle = i < enemy.hp ? pal[3] : pal[1];
          ctx.fillRect(px + 2 + i * 3, py - 2, 2, 2);
        }
      }
    }

    // 9. Player (Taper-Bearer)
    const p = game.player;
    const pspr = p.lit
      ? tick === 0
        ? SPRITES.playerLitA
        : SPRITES.playerLitB
      : SPRITES.playerSnuffed;
    this._drawSprite(ctx, pspr, BOARD_OX + p.x * TILE_SIZE, BOARD_OY + p.y * TILE_SIZE, pal, false);

    // 10. Active Pixel VFX (Flare flames, blasts, hit crosses)
    for (const fx of game.fx) {
      const px = BOARD_OX + fx.x * TILE_SIZE;
      const py = BOARD_OY + fx.y * TILE_SIZE;
      const ratio = fx.life / fx.maxLife;
      if (fx.kind === 'flame') {
        ctx.fillStyle = ratio > 0.5 ? pal[0] : pal[1];
        ctx.fillRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
        ctx.fillStyle = pal[3];
        ctx.fillRect(px + 4, py + 4, 4, 4);
      } else if (fx.kind === 'hit') {
        ctx.fillStyle = pal[0];
        ctx.fillRect(px + 2, py + 5, 8, 2);
        ctx.fillRect(px + 5, py + 2, 2, 8);
      } else if (fx.kind === 'spark') {
        ctx.fillStyle = pal[0];
        ctx.fillRect(px + 5, py + 2, 2, 2);
        ctx.fillRect(px + 2, py + 6, 2, 2);
        ctx.fillRect(px + 8, py + 6, 2, 2);
      }
    }
  }

  _drawWallTile(ctx, px, py, light, pal) {
    if (light <= 0.14) {
      // Explored dark catacomb stone silhouette
      ctx.fillStyle = pal[3];
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = pal[2];
      ctx.fillRect(px + 1, py + 1, TILE_SIZE - 2, 3);
      ctx.fillRect(px + 1, py + 6, 4, 4);
      ctx.fillRect(px + 7, py + 6, 4, 4);
      return;
    }

    // Lit beveled masonry stone brick
    ctx.fillStyle = pal[3];
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

    ctx.fillStyle = light > 0.52 ? pal[1] : pal[2];
    ctx.fillRect(px + 1, py + 1, 5, 4);
    ctx.fillRect(px + 7, py + 1, 4, 4);
    ctx.fillRect(px + 1, py + 6, 3, 5);
    ctx.fillRect(px + 5, py + 6, 6, 5);

    if (light > 0.62) {
      // Crisp top-edge highlight
      ctx.fillStyle = pal[0];
      ctx.fillRect(px + 1, py + 1, 5, 1);
      ctx.fillRect(px + 7, py + 1, 4, 1);
    }
  }

  _drawFloorTile(ctx, px, py, gx, gy, light, pal) {
    if (light <= 0.14) {
      // Remembered unlit stone floor (deep muted shade + sparse dot)
      ctx.fillStyle = pal[3];
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      ctx.fillStyle = pal[2];
      ctx.fillRect(px + 5, py + 5, 2, 2);
      return;
    }

    // Warm lit stone flagstone
    const base = light > 0.55 ? pal[0] : light > 0.3 ? pal[1] : pal[2];
    ctx.fillStyle = base;
    ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

    // Subtle stone flagstone seam
    ctx.fillStyle = light > 0.55 ? pal[1] : light > 0.3 ? pal[2] : pal[3];
    ctx.fillRect(px, py + TILE_SIZE - 1, TILE_SIZE, 1);
    if ((gx + gy) % 2 === 0) {
      ctx.fillRect(px + 3, py + 4, 1, 1);
    }

    // Authentic DMG Bayer 2x2 dither band near the shadow fringe
    if (light > 0.14 && light <= 0.34) {
      ctx.fillStyle = pal[3];
      for (let dy = 0; dy < TILE_SIZE; dy += 2) {
        for (let dx = (dy % 4 === 0 ? 0 : 1); dx < TILE_SIZE; dx += 2) {
          ctx.fillRect(px + dx, py + dy, 1, 1);
        }
      }
    }
  }

  _drawTopHUD(ctx, game, pal) {
    // 18px top bar: floor badge, pixel hearts, wax fuel gauge, LIT/OFF badge
    ctx.fillStyle = pal[3];
    ctx.fillRect(0, 0, SCREEN_W, 17);
    ctx.fillStyle = pal[2];
    ctx.fillRect(0, 16, SCREEN_W, 1);

    // Floor label
    this._drawText(ctx, `B${game.floorNum}`, 3, 5, pal[0]);

    // 4 crisp pixel hearts
    for (let i = 0; i < game.player.maxHp; i++) {
      const hx = 18 + i * 9;
      this._drawSprite(ctx, i < game.player.hp ? SPRITES.heartFull : SPRITES.heartEmpty, hx, 5, pal, false);
    }

    // Wax gauge bar
    this._drawText(ctx, 'WAX', 58, 5, pal[1]);
    const barX = 75;
    const barY = 5;
    const barW = 44;
    ctx.strokeStyle = pal[1];
    ctx.lineWidth = 1;
    ctx.strokeRect(barX + 0.5, barY + 0.5, barW, 6);
    const fillW = Math.round((game.player.wax / Math.max(1, game.player.maxWax)) * (barW - 2));
    ctx.fillStyle = game.player.lit ? pal[0] : pal[2];
    ctx.fillRect(barX + 1, barY + 1, fillW, 5);

    // Numeric wax + LIT/OFF pill
    const waxTxt = String(game.player.wax).padStart(2, '0');
    this._drawText(ctx, waxTxt, 123, 5, pal[0]);

    const pillTxt = game.player.lit ? 'LIT' : 'OFF';
    ctx.fillStyle = game.player.lit ? pal[0] : pal[2];
    ctx.fillRect(137, 3, 20, 9);
    this._drawText(ctx, pillTxt, 140, 5, pal[3]);
  }

  _drawBottomBar(ctx, game, pal) {
    const by = BOARD_OY + GRID_H * TILE_SIZE; // 126
    ctx.fillStyle = pal[3];
    ctx.fillRect(0, by, SCREEN_W, SCREEN_H - by);
    ctx.fillStyle = pal[2];
    ctx.fillRect(0, by, SCREEN_W, 1);

    const leftTxt = game.phase === 'playing' ? '[SPC]FLARE [X]SNUFF' : '[SPACE] CONFIRM';
    this._drawText(ctx, leftTxt, 4, by + 6, pal[1]);

    const goldTxt = `${game.getScore()}P`;
    const gw = goldTxt.length * 5;
    this._drawText(ctx, goldTxt, SCREEN_W - gw - 3, by + 6, pal[0]);
  }

  _drawTitleOverlay(ctx, game, pal) {
    // Crisp DMG cartridge title frame centered inside the 160x144 screen
    const bx = 14;
    const by = 22;
    const bw = 132;
    const bh = 98;

    ctx.fillStyle = pal[3];
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = pal[0];
    ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
    ctx.fillStyle = pal[3];
    ctx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);

    // Animated taper flame emblem above logo
    const tick = Math.floor(game.time * 5) % 2;
    this._drawSprite(ctx, tick === 0 ? SPRITES.brazierOnA : SPRITES.brazierOnB, 74, by + 9, pal, false);

    // Bold double-scale pixel title "WICK"
    this._drawTextScaled(ctx, 'WICK', 56, by + 25, pal[0], 2);
    this._drawText(ctx, '1989 CANDLE ROGUELIKE', 27, by + 40, pal[1]);

    // Divider line
    ctx.fillStyle = pal[2];
    ctx.fillRect(bx + 12, by + 49, bw - 24, 1);

    // Selectable menu rows
    const rows = ['PLAY CRYPT', 'DAILY CRYPT'];
    rows.forEach((label, idx) => {
      const ry = by + 56 + idx * 14;
      const sel = game.titleCursor === idx;
      if (sel) {
        ctx.fillStyle = pal[0];
        ctx.fillRect(bx + 18, ry - 2, bw - 36, 10);
        this._drawText(ctx, `> ${label}`, bx + 26, ry, pal[3]);
      } else {
        this._drawText(ctx, `  ${label}`, bx + 26, ry, pal[1]);
      }
    });

    this._drawText(ctx, 'PRESS SPACE OR TAP', 35, by + 86, pal[2]);
  }

  _drawAltarOverlay(ctx, game, pal) {
    const bx = 8;
    const by = 24;
    const bw = 144;
    const bh = 94;

    ctx.fillStyle = pal[3];
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = pal[0];
    ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
    ctx.fillStyle = pal[3];
    ctx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);

    this._drawText(ctx, 'RELIC ALTAR - CHOOSE', 30, by + 10, pal[0]);

    game.altarOptions.forEach((rel, idx) => {
      const ry = by + 24 + idx * 28;
      const sel = game.altarCursor === idx;
      ctx.fillStyle = sel ? pal[0] : pal[2];
      ctx.fillRect(bx + 10, ry, bw - 20, 22);
      ctx.fillStyle = sel ? pal[0] : pal[3];
      ctx.fillRect(bx + 11, ry + 1, bw - 22, 20);

      const fg = sel ? pal[3] : pal[0];
      const sub = sel ? pal[2] : pal[1];
      this._drawText(ctx, `${sel ? '>' : ' '} ${rel.name}`, bx + 14, ry + 4, fg);
      this._drawText(ctx, rel.short.slice(0, 23), bx + 16, ry + 13, sub);
    });

    this._drawText(ctx, '[SPACE/A] CLAIM RELIC', 28, by + 82, pal[1]);
  }

  _drawEndOverlay(ctx, game, pal, isWin) {
    const bx = 12;
    const by = 26;
    const bw = 136;
    const bh = 90;

    ctx.fillStyle = pal[3];
    ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = pal[0];
    ctx.fillRect(bx + 2, by + 2, bw - 4, bh - 4);
    ctx.fillStyle = pal[3];
    ctx.fillRect(bx + 4, by + 4, bw - 8, bh - 8);

    this._drawTextScaled(ctx, isWin ? 'CROWNED!' : 'EXTINGUISHED', isWin ? 40 : 20, by + 12, pal[0], isWin ? 2 : 1);
    if (!isWin) {
      this._drawText(ctx, 'THE WICK WENT COLD', 35, by + 24, pal[1]);
    } else {
      this._drawText(ctx, 'SUN-TALLOW CLAIMED!', 32, by + 28, pal[1]);
    }

    this._drawText(ctx, `FLOOR: B${game.floorNum}`, 34, by + 40, pal[0]);
    this._drawText(ctx, `FOES:  ${game.player.kills}`, 34, by + 49, pal[0]);
    this._drawText(ctx, `SCORE: ${game.getScore()}P`, 34, by + 58, pal[0]);

    ctx.fillStyle = pal[0];
    ctx.fillRect(bx + 14, by + 70, bw - 28, 11);
    this._drawText(ctx, isWin ? '> DESCEND B6+' : '> TRY AGAIN', bx + 26, by + 73, pal[3]);
  }

  _drawSprite(ctx, rows, ox, oy, pal, dimmed) {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.') continue;
        let idx = Number(ch) - 1;
        if (dimmed) idx = Math.min(3, idx + 1);
        ctx.fillStyle = pal[idx];
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  }

  _drawText(ctx, text, ox, oy, color) {
    ctx.fillStyle = color;
    const str = String(text).toUpperCase();
    let cx = ox;
    for (let i = 0; i < str.length; i++) {
      const glyph = FONT_4X5[str[i]] || FONT_4X5[' '];
      for (let r = 0; r < glyph.length; r++) {
        const line = glyph[r];
        for (let c = 0; c < line.length; c++) {
          if (line[c] === '1') ctx.fillRect(cx + c, oy + r, 1, 1);
        }
      }
      cx += 5;
    }
  }

  _drawTextScaled(ctx, text, ox, oy, color, scale) {
    ctx.fillStyle = color;
    const str = String(text).toUpperCase();
    let cx = ox;
    for (let i = 0; i < str.length; i++) {
      const glyph = FONT_4X5[str[i]] || FONT_4X5[' '];
      for (let r = 0; r < glyph.length; r++) {
        const line = glyph[r];
        for (let c = 0; c < line.length; c++) {
          if (line[c] === '1') ctx.fillRect(cx + c * scale, oy + r * scale, scale, scale);
        }
      }
      cx += 5 * scale;
    }
  }
}
