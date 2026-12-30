// THERMAL — Seeded Endless Alpine Valley, Cumulus Cloud Streets & Wind Rings

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function todayDateStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function hashString(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// World vertical coordinate: alt = 0m (valley floor) up to ~2200m (high cumulus sky)
// World horizontal coordinate: x in meters (1000m = 1.0 km)

export class AlpineWorld {
  constructor(seedNum) {
    this.seed = seedNum;
    this.rng = mulberry32(seedNum);
    this.p1 = this.rng() * Math.PI * 2;
    this.p2 = this.rng() * Math.PI * 2;
    this.p3 = this.rng() * Math.PI * 2;

    this.thermals = []; // { x, width, baseAlt, topAlt, strength, cloudPuffs, birds }
    this.rings = []; // { x, alt, r, collected }
    this.generatedUpToX = 0;

    // Generate initial 4.5 km of Alpine cloud streets!
    this.ensureGenerated(4500);
  }

  // Smooth continuous foreground Alpine ridge altitude (meters above sea level)
  groundAltAt(x) {
    const gentle = 220 + Math.sin(x * 0.0014 + this.p1) * 140;
    const peaks = Math.sin(x * 0.0033 + this.p2) * 95 + Math.cos(x * 0.0061 + this.p3) * 42;
    // Start on a smooth elevated Wasserkuppe launch meadow around x=0
    const startBlend = Math.min(1, Math.max(0, (x - 200) / 700));
    const ridge = Math.max(95, gentle + peaks);
    return 320 * (1 - startBlend) + ridge * startBlend;
  }

  // Slope derivative d(ground)/dx: positive windward slopes produce real Anabatic Ridge Lift!
  groundSlopeAt(x) {
    return (this.groundAltAt(x + 24) - this.groundAltAt(x - 24)) / 48;
  }

  ensureGenerated(targetX) {
    while (this.generatedUpToX < targetX) {
      const startX = this.generatedUpToX === 0 ? 520 : this.generatedUpToX;
      // Cloud-street spacing increases slightly over long distances for thrilling glide strategy!
      const km = startX / 1000;
      const spacing = 580 + Math.min(340, km * 16) + this.rng() * 340;
      const tx = startX + spacing;
      const gAlt = this.groundAltAt(tx);
      const topAlt = 1120 + this.rng() * 440;
      const width = 190 + this.rng() * 95;
      const strength = 5.4 + this.rng() * 3.2; // strong m/s thermal core!

      const puffs = [];
      const nPuffs = 5 + Math.floor(this.rng() * 3);
      for (let i = 0; i < nPuffs; i++) {
        const frac = (i / (nPuffs - 1)) - 0.5;
        puffs.push({
          ox: frac * width * 1.15,
          oy: (1 - Math.abs(frac) * 1.4) * 58 + (this.rng() - 0.5) * 20,
          r: 44 + (1 - Math.abs(frac)) * 34 + this.rng() * 14,
        });
      }

      const birds = [];
      for (let b = 0; b < 3; b++) {
        birds.push({
          phase: this.rng() * Math.PI * 2,
          altFrac: 0.25 + this.rng() * 0.55,
          rad: 26 + this.rng() * 34,
        });
      }

      this.thermals.push({
        x: tx,
        width,
        baseAlt: gAlt,
        topAlt,
        strength,
        puffs,
        birds,
      });

      // Place a rewarding golden Cloud-Street Wind Ring either in the thermal climb or mid-glide!
      const ringInThermal = this.rng() < 0.52;
      const rx = ringInThermal ? tx + (this.rng() - 0.5) * 60 : tx - spacing * 0.48;
      const rGround = this.groundAltAt(rx);
      const rAlt = ringInThermal
        ? Math.max(rGround + 220, topAlt - 180 - this.rng() * 180)
        : Math.max(rGround + 180, 620 + this.rng() * 360);

      this.rings.push({
        x: rx,
        alt: rAlt,
        r: 44,
        collected: false,
      });

      this.generatedUpToX = tx;
    }

    // Prune far-behind thermals & rings to keep memory flat forever
    if (this.thermals.length > 26) {
      const cutX = targetX - 5500;
      this.thermals = this.thermals.filter((t) => t.x > cutX);
      this.rings = this.rings.filter((r) => r.x > cutX);
    }
  }

  // Sample total atmospheric vertical air velocity (m/s) at (x, alt) from thermals + anabatic ridge lift!
  sampleAirLift(x, alt) {
    let thermalLift = 0;
    for (const th of this.thermals) {
      const dx = Math.abs(x - th.x);
      if (dx < th.width * 0.65 && alt > th.baseAlt - 20 && alt < th.topAlt + 30) {
        const horiz = Math.cos((dx / (th.width * 0.65)) * Math.PI * 0.5);
        const vert = alt > th.topAlt - 80 ? Math.max(0, (th.topAlt + 30 - alt) / 110) : 1;
        thermalLift = Math.max(thermalLift, th.strength * horiz * horiz * vert);
      }
    }

    // Anabatic Ridge Lift: hugging within 210m of a windward rising ridge generates smooth slope lift!
    let ridgeLift = 0;
    const gAlt = this.groundAltAt(x);
    const agl = alt - gAlt;
    if (agl > 0 && agl < 220) {
      const slope = this.groundSlopeAt(x);
      if (slope > 0.04) {
        const prox = 1 - agl / 220;
        ridgeLift = Math.min(4.8, slope * 13 * prox);
      }
    }

    return {
      total: thermalLift + ridgeLift,
      thermal: thermalLift,
      ridge: ridgeLift,
    };
  }
}
