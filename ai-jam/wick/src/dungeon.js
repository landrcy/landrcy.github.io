// Seeded 13x9 catacomb floor generator with BFS connectivity guarantee & symmetric octant shadowcasting FOV.

export const GRID_W = 13;
export const GRID_H = 9;

export const TILE_WALL = 1;
export const TILE_FLOOR = 0;

export const RELICS = [
  {
    id: 'long_wick',
    name: 'LONG WICK',
    short: '+10 MAX WAX & REFILL',
    desc: 'Max Wax +10 and restores +12 Wax immediately.',
  },
  {
    id: 'iron_flint',
    name: 'IRON FLINT',
    short: 'FLARE 2-TILE & 2 DMG',
    desc: 'Lantern Flare reaches 2 tiles in all 4 directions and deals 2 damage.',
  },
  {
    id: 'quiet_boots',
    name: 'QUIET BOOTS',
    short: 'SHADOW STEP +1 HP',
    desc: 'Snuffed steps stay silent even next to Knights; restores +1 HP.',
  },
  {
    id: 'sun_glass',
    name: 'SUN GLASS',
    short: '+1 LIGHT & BRAZIER HEAL',
    desc: '+1 lantern radius; lighting any Brazier restores +1 HP.',
  },
];

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getTodayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < GRID_W && y < GRID_H;
}

// Symmetric 8-octant recursive shadowcasting FOV
const OCTANTS = [
  [1, 0, 0, 1],
  [0, 1, 1, 0],
  [0, -1, 1, 0],
  [-1, 0, 0, 1],
  [-1, 0, 0, -1],
  [0, -1, -1, 0],
  [0, 1, -1, 0],
  [1, 0, 0, -1],
];

export function computeShadowcast(tiles, ox, oy, radius, outLight) {
  const r2 = radius * radius;
  if (inBounds(ox, oy)) {
    outLight[oy][ox] = Math.max(outLight[oy][ox], 1.0);
  }

  function cast(row, startSlope, endSlope, xx, xy, yx, yy) {
    if (startSlope < endSlope) return;
    let nextStart = startSlope;
    for (let i = row; i <= Math.ceil(radius); i++) {
      let blocked = false;
      for (let dx = -i, dy = -i; dx <= 0; dx++) {
        const lSlope = (dx - 0.5) / (dy + 0.5);
        const rSlope = (dx + 0.5) / (dy - 0.5);
        if (startSlope < rSlope) continue;
        if (endSlope > lSlope) break;

        const mx = ox + dx * xx + dy * xy;
        const my = oy + dx * yx + dy * yy;
        if (!inBounds(mx, my)) continue;

        const dist2 = dx * dx + dy * dy;
        if (dist2 <= r2) {
          const falloff = Math.max(0.18, 1 - Math.sqrt(dist2) / (radius + 0.6));
          if (falloff > outLight[my][mx]) {
            outLight[my][mx] = falloff;
          }
        }

        const opaque = tiles[my][mx] === TILE_WALL;
        if (blocked) {
          if (opaque) {
            nextStart = rSlope;
          } else {
            blocked = false;
            startSlope = nextStart;
          }
        } else if (opaque && i < radius) {
          blocked = true;
          cast(i + 1, startSlope, lSlope, xx, xy, yx, yy);
          nextStart = rSlope;
        }
      }
      if (blocked) break;
    }
  }

  for (const [xx, xy, yx, yy] of OCTANTS) {
    cast(1, 1.0, 0.0, xx, xy, yx, yy);
  }
}

export function generateFloor(floorNum, rng) {
  // Retry until we have a rich, well-connected catacomb layout
  for (let attempt = 0; attempt < 25; attempt++) {
    const tiles = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(TILE_WALL));

    // Carve 3-4 overlapping pillared crypt chambers inside border (1..11, 1..7)
    const roomCount = 4 + (floorNum >= 3 ? 1 : 0);
    const centers = [];
    for (let r = 0; r < roomCount; r++) {
      const rw = 3 + Math.floor(rng() * 3); // 3..5
      const rh = 3 + Math.floor(rng() * 2); // 3..4
      const rx = 1 + Math.floor(rng() * (GRID_W - rw - 1));
      const ry = 1 + Math.floor(rng() * (GRID_H - rh - 1));
      for (let y = ry; y < ry + rh; y++) {
        for (let x = rx; x < rx + rw; x++) {
          tiles[y][x] = TILE_FLOOR;
        }
      }
      centers.push([Math.floor(rx + rw / 2), Math.floor(ry + rh / 2)]);
    }

    // Connect room centers with crisp L-corridors
    for (let i = 1; i < centers.length; i++) {
      const [x0, y0] = centers[i - 1];
      const [x1, y1] = centers[i];
      let cx = x0;
      let cy = y0;
      while (cx !== x1) {
        tiles[cy][cx] = TILE_FLOOR;
        cx += cx < x1 ? 1 : -1;
      }
      while (cy !== y1) {
        tiles[cy][cx] = TILE_FLOOR;
        cy += cy < y1 ? 1 : -1;
      }
      tiles[cy][cx] = TILE_FLOOR;
    }

    // Sprinkle 2-4 tactical shadow-casting stone pillars inside open floors
    const floorCells = [];
    for (let y = 1; y < GRID_H - 1; y++) {
      for (let x = 1; x < GRID_W - 1; x++) {
        if (tiles[y][x] === TILE_FLOOR) floorCells.push([x, y]);
      }
    }
    if (floorCells.length < 34) continue;

    for (let p = 0; p < 3; p++) {
      const [px, py] = floorCells[Math.floor(rng() * floorCells.length)];
      // Only place pillar if all 4 cardinal neighbors are floor (preserves wide loops!)
      if (
        tiles[py - 1][px] === TILE_FLOOR &&
        tiles[py + 1][px] === TILE_FLOOR &&
        tiles[py][px - 1] === TILE_FLOOR &&
        tiles[py][px + 1] === TILE_FLOOR
      ) {
        tiles[py][px] = TILE_WALL;
      }
    }

    // Verify full connectivity from start cell using BFS
    const open = [];
    for (let y = 1; y < GRID_H - 1; y++) {
      for (let x = 1; x < GRID_W - 1; x++) {
        if (tiles[y][x] === TILE_FLOOR) open.push({ x, y });
      }
    }
    const start = open[Math.floor(rng() * open.length)];
    const distMap = bfsDistances(tiles, start.x, start.y);
    const reachable = open.filter((c) => distMap[c.y][c.x] >= 0);
    if (reachable.length < 32) continue;

    // Close off any tiny disconnected pockets
    for (const c of open) {
      if (distMap[c.y][c.x] < 0) tiles[c.y][c.x] = TILE_WALL;
    }

    // Place exit stairs / Sun-Tallow Crown on one of the farthest tiles
    reachable.sort((a, b) => distMap[b.y][b.x] - distMap[a.y][a.x]);
    const exitCell = reachable[Math.floor(rng() * Math.min(4, reachable.length))];
    if (distMap[exitCell.y][exitCell.x] < 6) continue;

    const used = new Set([`${start.x},${start.y}`, `${exitCell.x},${exitCell.y}`]);
    const takeSpot = (minDistFromStart = 2) => {
      const candidates = reachable.filter(
        (c) => !used.has(`${c.x},${c.y}`) && distMap[c.y][c.x] >= minDistFromStart,
      );
      if (candidates.length === 0) return null;
      const pick = candidates[Math.floor(rng() * candidates.length)];
      used.add(`${pick.x},${pick.y}`);
      return pick;
    };

    // Place 2-3 Braziers (1 near mid-dungeon, 1 near exit)
    const braziers = [];
    const brazierCount = floorNum === 1 ? 2 : 3;
    for (let i = 0; i < brazierCount; i++) {
      const spot = takeSpot(i === 0 ? 2 : 4);
      if (spot) braziers.push({ x: spot.x, y: spot.y, lit: false });
    }

    // Place 2-3 Tallow Wax pickups
    const items = [];
    const waxCount = 3;
    for (let i = 0; i < waxCount; i++) {
      const spot = takeSpot(2);
      if (spot) items.push({ x: spot.x, y: spot.y, kind: 'wax' });
    }

    // Place 2 shoveable Oil Casks
    const casks = [];
    const caskCount = floorNum >= 2 ? 3 : 2;
    for (let i = 0; i < caskCount; i++) {
      const spot = takeSpot(2);
      if (spot) casks.push({ x: spot.x, y: spot.y });
    }

    // Relic Altar on B2, B4, and every even endless floor
    let altar = null;
    if (floorNum % 2 === 0) {
      const spot = takeSpot(3);
      if (spot) altar = { x: spot.x, y: spot.y, used: false };
    }

    // Populate enemies scaled by floor
    const enemies = [];
    const spawnEnemy = (kind, minDist) => {
      const spot = takeSpot(minDist);
      if (!spot) return;
      const stats = {
        rat: { hp: 1, maxHp: 1, name: 'CRYPT RAT' },
        moth: { hp: 1, maxHp: 1, name: 'SHADE MOTH' },
        knight: { hp: 2, maxHp: 2, name: 'IRON KNIGHT' },
        gargoyle: { hp: 3, maxHp: 3, name: 'GARGOYLE' },
      }[kind];
      enemies.push({
        id: Math.random().toString(36).slice(2, 8),
        kind,
        name: stats.name,
        x: spot.x,
        y: spot.y,
        hp: stats.hp,
        maxHp: stats.maxHp,
        telegraph: null, // { type: 'strike'|'lance', tx, ty, dx, dy }
        alert: false,
        flash: 0,
      });
    };

    if (floorNum === 1) {
      spawnEnemy('rat', 3);
      spawnEnemy('rat', 4);
      spawnEnemy('moth', 4);
      spawnEnemy('knight', 5);
    } else if (floorNum === 2) {
      spawnEnemy('rat', 3);
      spawnEnemy('moth', 3);
      spawnEnemy('moth', 5);
      spawnEnemy('knight', 4);
      spawnEnemy('knight', 5);
    } else if (floorNum === 3) {
      spawnEnemy('moth', 3);
      spawnEnemy('moth', 4);
      spawnEnemy('knight', 4);
      spawnEnemy('knight', 5);
      spawnEnemy('gargoyle', 5);
    } else {
      spawnEnemy('moth', 3);
      spawnEnemy('moth', 4);
      spawnEnemy('knight', 3);
      spawnEnemy('knight', 5);
      spawnEnemy('gargoyle', 4);
      spawnEnemy('gargoyle', 5);
    }

    const seen = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(false));
    const light = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(0));

    return {
      floorNum,
      tiles,
      seen,
      light,
      start,
      exit: exitCell,
      isCrownFloor: floorNum === 5,
      braziers,
      items,
      casks,
      altar,
      enemies,
    };
  }

  // Fallback open room if RNG ever missed 25 retries
  const tiles = Array.from({ length: GRID_H }, (_, y) =>
    Array.from({ length: GRID_W }, (_, x) =>
      x === 0 || y === 0 || x === GRID_W - 1 || y === GRID_H - 1 ? TILE_WALL : TILE_FLOOR,
    ),
  );
  return {
    floorNum,
    tiles,
    seen: Array.from({ length: GRID_H }, () => Array(GRID_W).fill(false)),
    light: Array.from({ length: GRID_H }, () => Array(GRID_W).fill(0)),
    start: { x: 2, y: 4 },
    exit: { x: 10, y: 4 },
    isCrownFloor: floorNum === 5,
    braziers: [{ x: 6, y: 2, lit: false }, { x: 6, y: 6, lit: false }],
    items: [{ x: 4, y: 4, kind: 'wax' }, { x: 8, y: 4, kind: 'wax' }],
    casks: [{ x: 6, y: 4 }],
    altar: floorNum % 2 === 0 ? { x: 5, y: 6, used: false } : null,
    enemies: [{ id: 'e1', kind: 'rat', name: 'CRYPT RAT', x: 8, y: 2, hp: 1, maxHp: 1, telegraph: null, alert: false, flash: 0 }],
  };
}

function bfsDistances(tiles, sx, sy) {
  const dist = Array.from({ length: GRID_H }, () => Array(GRID_W).fill(-1));
  const q = [[sx, sy]];
  dist[sy][sx] = 0;
  let head = 0;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (head < q.length) {
    const [x, y] = q[head++];
    for (const [dx, dy] of dirs) {
      const nx = x + dx;
      const ny = y + dy;
      if (inBounds(nx, ny) && tiles[ny][nx] === TILE_FLOOR && dist[ny][nx] === -1) {
        dist[ny][nx] = dist[y][x] + 1;
        q.push([nx, ny]);
      }
    }
  }
  return dist;
}
