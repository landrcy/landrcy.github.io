// Procedural 1926 Montmartre Big-Top world generator (anchors, paper hoops, canvas trampolines)
// with deterministic Mulberry32 seeding for Daily Show & escalating Big-Top Acts.

export function hashStr(str) {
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

export function getTodayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const WORLD_H = 600;
export const CEILING_Y = 58;
export const FLOOR_Y = 556;

export class CirqueWorld {
  constructor(seed = 1926) {
    this.seed = seed;
    this.rng = mulberry32(seed);
    this.anchors = [];
    this.hoops = [];
    this.trampolines = [];
    this.nextAnchorX = 160;
    this.anchorCount = 0;

    // Seed initial welcoming rigging bars so the first 3 swings feel effortless & rhythmic
    this._addAnchor(160, 152, false);
    this._addAnchor(390, 148, false);
    this._addAnchor(625, 164, false);
    this._addHoop(508, 252, 42);
    this._addTrampoline(500, FLOOR_Y - 12, 108);
    this.nextAnchorX = 870;
    this.ensureAhead(2400);
  }

  getActInfo(distMeters) {
    if (distMeters < 90) return { num: 1, name: 'ACT I · MATINÉE' };
    if (distMeters < 200) return { num: 2, name: 'ACT II · PAPER HOOPS' };
    if (distMeters < 340) return { num: 3, name: 'ACT III · TWIN RIGGING' };
    if (distMeters < 520) return { num: 4, name: 'ACT IV · HIGH TENT' };
    return { num: 5, name: 'ACT V · GRAND FINALE' };
  }

  _addAnchor(x, y, moving) {
    this.anchorCount += 1;
    this.anchors.push({
      id: this.anchorCount,
      baseX: x,
      baseY: y,
      x,
      y,
      moving,
      phase: this.rng() * Math.PI * 2,
      ampX: moving ? 26 + this.rng() * 18 : 0,
      speed: moving ? 1.5 + this.rng() * 0.7 : 0,
      used: false,
      flash: 0,
    });
  }

  _addHoop(x, y, r = 40) {
    this.hoops.push({
      x,
      y,
      r,
      burst: false,
      burstAnim: 0,
    });
  }

  _addTrampoline(x, y, w = 96) {
    this.trampolines.push({
      x,
      y,
      w,
      bounceAnim: 0,
    });
  }

  ensureAhead(targetX) {
    while (this.nextAnchorX < targetX) {
      const distMeters = Math.max(0, Math.floor((this.nextAnchorX - 160) / 14));
      const act = this.getActInfo(distMeters).num;

      const spacing = 225 + Math.min(72, act * 10) + (this.rng() - 0.5) * 46;
      const y = 126 + this.rng() * 88;
      const moving = act >= 3 && this.rng() < (act >= 4 ? 0.42 : 0.25);

      const prevX = this.anchors.length > 0 ? this.anchors[this.anchors.length - 1].baseX : 160;
      const curX = this.nextAnchorX;
      this._addAnchor(curX, y, moving);

      // Place inviting Paper Hoops along natural ballistic release arcs between bars
      if (this.rng() < (act >= 2 ? 0.78 : 0.58)) {
        const midX = (prevX + curX) * 0.5 + (this.rng() - 0.5) * 28;
        const midY = 195 + this.rng() * 125;
        this._addHoop(midX, midY, 39 + (this.rng() - 0.5) * 6);
      }

      // Place tensioned canvas trampolines periodically below gaps for daring bounce saves
      if (this.rng() < 0.44) {
        const tx = (prevX + curX) * 0.5;
        this._addTrampoline(tx, FLOOR_Y - 12, act >= 4 ? 86 : 102);
      }

      this.nextAnchorX += spacing;
    }
  }

  update(dt, time) {
    for (const a of this.anchors) {
      if (a.moving) {
        a.x = a.baseX + Math.sin(time * a.speed + a.phase) * a.ampX;
      }
      if (a.flash > 0) a.flash = Math.max(0, a.flash - dt * 3.0);
    }
    for (const h of this.hoops) {
      if (h.burst && h.burstAnim < 1) {
        h.burstAnim = Math.min(1, h.burstAnim + dt * 3.6);
      }
    }
    for (const tr of this.trampolines) {
      if (tr.bounceAnim > 0) {
        tr.bounceAnim = Math.max(0, tr.bounceAnim - dt * 5.2);
      }
    }
  }

  pruneBehind(minX) {
    this.anchors = this.anchors.filter((a) => a.baseX > minX);
    this.hoops = this.hoops.filter((h) => h.x > minX);
    this.trampolines = this.trampolines.filter((tr) => tr.x > minX);
  }
}
