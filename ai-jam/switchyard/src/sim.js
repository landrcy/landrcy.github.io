// SWITCHYARD — Deterministic Railway Graph Interlocking & Multi-Car Train Simulation

import { LEVELS, compileLevel, sampleEdge, STATION_STYLES } from './levels.js';

const STORAGE_KEY = 'switchyard_alpine_records_v1';

const TRAIN_KINDS = {
  express: { label: 'EXP', maxSpeed: 34, cars: 3, bonus: 160 },
  mail: { label: 'MAIL', maxSpeed: 27, cars: 2, bonus: 120 },
  freight: { label: 'FRT', maxSpeed: 21, cars: 3, bonus: 100 },
};

export class SwitchyardSim {
  constructor(audio, callbacks = {}) {
    this.audio = audio;
    this.cb = callbacks;
    this.records = this._loadRecords();

    this.levelIdx = 0;
    this.state = 'title'; // 'title' | 'playing' | 'won' | 'lost'
    this.paused = false;
    this.speedMul = 1;
    this.time = 0;

    this.loadLevel(0, true);
  }

  _loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { stars: {}, endlessBest: 0, totalDispatched: 0 };
  }

  _saveRecords() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.records));
    } catch (_) {}
  }

  loadLevel(idx, keepTitle = false) {
    this.levelIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    this.level = compileLevel(LEVELS[this.levelIdx]);

    this.switches = this.level.nodes
      .filter((n) => n.type === 'switch')
      .map((n, i) => ({
        id: n.id,
        label: n.label,
        key: String(i + 1),
        x: n.x,
        y: n.y,
        trunk: n.trunk,
        branches: n.branches,
        state: n.initState || 0,
        locked: false,
      }));
    this.switchesById = {};
    this.switches.forEach((s) => (this.switchesById[s.id] = s));

    this.signals = this.level.signals.map((g) => {
      const e = this.level.edgesById[g.edgeId];
      const pt = sampleEdge(e, e.len * g.frac);
      return {
        ...g,
        red: !!g.initRed,
        x: pt.x,
        y: pt.y,
        distOnEdge: e.len * g.frac,
      };
    });

    this.pendingSchedule = this.level.schedule.map((s) => ({ ...s, spawned: false }));
    this.nextEndlessTime = 2.0;
    this.endlessCount = 0;

    this.trains = [];
    this.particles = []; // steam puffs, snow, collision sparks, arrival confetti
    this.snowflakes = [];
    if (this.level.snow) {
      for (let i = 0; i < 48; i++) {
        this.snowflakes.push({
          x: Math.random() * 320,
          y: Math.random() * 196,
          vy: 12 + Math.random() * 14,
          vx: -4 - Math.random() * 6,
        });
      }
    }

    this.nextTrainId = 1;
    this.score = 0;
    this.dispatched = 0;
    this.misrouted = 0;
    this.collisions = 0;
    this.safety = 3;
    this.maxSafety = 3;
    this.elapsed = 0;
    this.paused = false;
    this.state = keepTitle ? 'title' : 'playing';

    this.cb.onLevelLoaded && this.cb.onLevelLoaded();
  }

  startPlay() {
    this.state = 'playing';
    this.paused = false;
    this.cb.onHUD && this.cb.onHUD();
    this.cb.onToast && this.cb.onToast(this.level.briefing, 'info');
  }

  toggleSwitch(swId) {
    const sw = this.switchesById[swId];
    if (!sw) return false;
    // Authentic Mechanical Interlocking: refuse throw if a train occupies points!
    if (sw.locked) {
      this.audio.playLockedRattle();
      this.cb.onToast && this.cb.onToast(`${sw.label} INTERLOCKED — TRAIN ON POINTS`, 'danger');
      return false;
    }
    sw.state = sw.state === 0 ? 1 : 0;
    this.audio.playSwitchThrow(sw.state === 1);
    this.cb.onHUD && this.cb.onHUD();
    return true;
  }

  toggleSignal(sigId) {
    const sig = this.signals.find((g) => g.id === sigId);
    if (!sig) return false;
    sig.red = !sig.red;
    this.audio.playSignalToggle(!sig.red);
    this.cb.onHUD && this.cb.onHUD();
    return true;
  }

  toggleTrainHold(trainId) {
    const tr = this.trains.find((t) => t.id === trainId);
    if (!tr) return false;
    tr.manualHold = !tr.manualHold;
    this.audio.playSignalToggle(!tr.manualHold);
    this.cb.onToast && this.cb.onToast(
      tr.manualHold ? `TRAIN →${tr.dest} HELD ON BRAKES` : `TRAIN →${tr.dest} RELEASED`,
      'info'
    );
    return true;
  }

  getUpcomingAlert() {
    const next = this.pendingSchedule.find((s) => !s.spawned);
    if (!next) return null;
    const eta = next.time - this.elapsed;
    if (eta > 3.6 || eta < 0) return null;
    return { ...next, eta };
  }

  _spawnTrain(spec) {
    const stn = this.level.nodesById[spec.from];
    const edge = this.level.edgesById[stn.exitEdge];
    const dir = stn.exitDir;
    const dist = dir === 1 ? 6 : edge.len - 6;
    const meta = TRAIN_KINDS[spec.kind] || TRAIN_KINDS.mail;
    const style = STATION_STYLES[spec.dest];
    const pt = sampleEdge(edge, dist);

    // Build initial position history so multi-car carriages trail cleanly out of the depot
    const trail = [];
    for (let k = 0; k < 42; k++) {
      trail.push({ x: pt.x, y: pt.y, ang: dir === 1 ? pt.ang : pt.ang + Math.PI });
    }

    this.trains.push({
      id: this.nextTrainId++,
      from: spec.from,
      dest: spec.dest,
      kind: spec.kind,
      label: meta.label,
      color: style.color,
      dark: style.dark,
      cars: meta.cars,
      maxSpeed: meta.maxSpeed,
      bonus: meta.bonus,
      speed: meta.maxSpeed * 0.65,
      edgeId: edge.id,
      dir,
      dist,
      x: pt.x,
      y: pt.y,
      ang: dir === 1 ? pt.ang : pt.ang + Math.PI,
      trail,
      manualHold: false,
      holding: false,
      steamTimer: 0,
    });

    this.audio.playTrainWhistle(spec.kind === 'express');
    this.cb.onHUD && this.cb.onHUD();
  }

  step(dt) {
    const rawDt = Math.min(0.05, dt);
    this.time += rawDt;

    // Snow always gently drifts for atmospheric Alpine mood
    for (const fl of this.snowflakes) {
      fl.x += fl.vx * rawDt;
      fl.y += fl.vy * rawDt;
      if (fl.y > 196) { fl.y = -2; fl.x = Math.random() * 320; }
      if (fl.x < 0) fl.x = 320;
    }

    // Update particles even if paused/ended
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * rawDt;
      p.y += p.vy * rawDt;
      p.life -= rawDt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    if (this.state !== 'playing' || this.paused) return;

    const cdt = rawDt * this.speedMul;
    this.elapsed += cdt;

    // Spawn scheduled trains
    for (const item of this.pendingSchedule) {
      if (!item.spawned && this.elapsed >= item.time) {
        item.spawned = true;
        this._spawnTrain(item);
      }
    }

    // Endless Rush Hour spawner
    if (this.level.endless && this.elapsed >= this.nextEndlessTime) {
      this.endlessCount += 1;
      const west = ['A', 'C'];
      const east = ['B', 'D'];
      const goEast = Math.random() < 0.5;
      const from = goEast ? west[Math.floor(Math.random() * 2)] : east[Math.floor(Math.random() * 2)];
      const dest = goEast ? east[Math.floor(Math.random() * 2)] : west[Math.floor(Math.random() * 2)];
      const kinds = ['express', 'mail', 'freight'];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      this._spawnTrain({ from, dest, kind });
      const interval = Math.max(3.6, 7.6 - this.endlessCount * 0.16);
      this.nextEndlessTime = this.elapsed + interval;
    }

    // Update mechanical point locks (lock any switch with a train within 14px!)
    for (const sw of this.switches) {
      sw.locked = this.trains.some((tr) => Math.hypot(tr.x - sw.x, tr.y - sw.y) < 15);
    }

    // Advance trains along graph edges
    for (let i = this.trains.length - 1; i >= 0; i--) {
      const tr = this.trains[i];
      const edge = this.level.edgesById[tr.edgeId];

      // Determine if train must brake for: (1) manual hold, (2) red semaphore ahead, (3) same-dir leader ahead
      let blocked = tr.manualHold;

      if (!blocked) {
        for (const sig of this.signals) {
          if (!sig.red || sig.edgeId !== tr.edgeId) continue;
          const delta = (sig.distOnEdge - tr.dist) * tr.dir;
          if (delta > 1 && delta < 16) {
            blocked = true;
            break;
          }
        }
      }

      // Gentle spacing behind a slower train going the same direction on the same edge
      if (!blocked) {
        for (const other of this.trains) {
          if (other.id === tr.id || other.edgeId !== tr.edgeId || other.dir !== tr.dir) continue;
          const gap = (other.dist - tr.dist) * tr.dir;
          if (gap > 0 && gap < 28) {
            blocked = true;
            break;
          }
        }
      }

      tr.holding = blocked;
      const targetSpd = blocked ? 0 : tr.maxSpeed;
      const accel = blocked ? 85 : 42;
      if (tr.speed < targetSpd) tr.speed = Math.min(targetSpd, tr.speed + accel * cdt);
      else if (tr.speed > targetSpd) tr.speed = Math.max(targetSpd, tr.speed - accel * cdt);

      const moveDist = tr.speed * cdt;
      tr.dist += moveDist * tr.dir;

      // Check node transitions!
      if (tr.dist >= edge.len || tr.dist <= 0) {
        const overflow = tr.dist >= edge.len ? tr.dist - edge.len : -tr.dist;
        const arrivedNodeId = tr.dist >= edge.len ? edge.to : edge.from;
        const node = this.level.nodesById[arrivedNodeId];

        if (node.type === 'station') {
          this._handleStationArrival(tr, node);
          this.trains.splice(i, 1);
          continue;
        } else if (node.type === 'switch') {
          const sw = this.switchesById[node.id];
          let nextEdgeId;
          if (tr.edgeId === sw.trunk) {
            // Facing move: follow current switch lever!
            nextEdgeId = sw.branches[sw.state];
          } else {
            // Trailing move: smoothly merge onto trunk!
            nextEdgeId = sw.trunk;
          }
          const nextEdge = this.level.edgesById[nextEdgeId];
          tr.edgeId = nextEdgeId;
          if (nextEdge.from === node.id) {
            tr.dir = 1;
            tr.dist = Math.min(nextEdge.len, overflow);
          } else {
            tr.dir = -1;
            tr.dist = Math.max(0, nextEdge.len - overflow);
          }
        }
      }

      // Sample current locomotive pixel position & update carriage trail history
      const curEdge = this.level.edgesById[tr.edgeId];
      const pt = sampleEdge(curEdge, tr.dist);
      tr.x = pt.x;
      tr.y = pt.y;
      tr.ang = tr.dir === 1 ? pt.ang : pt.ang + Math.PI;

      if (moveDist > 0.15) {
        tr.trail.unshift({ x: tr.x, y: tr.y, ang: tr.ang });
        if (tr.trail.length > 60) tr.trail.pop();
      }

      // Puff cozy pixel steam smoke!
      tr.steamTimer -= cdt;
      if (tr.steamTimer <= 0) {
        tr.steamTimer = tr.holding ? 0.42 : 0.19;
        this.particles.push({
          kind: 'steam',
          x: tr.x + (Math.random() - 0.5) * 2,
          y: tr.y - 3,
          vx: (Math.random() - 0.5) * 5,
          vy: -8 - Math.random() * 6,
          life: 0.75,
          maxLife: 0.75,
          color: '#f2f0e6',
        });
      }
    }

    // Check train-to-train collisions (head-on or diamond crossing!)
    const collidedIds = new Set();
    for (let i = 0; i < this.trains.length; i++) {
      for (let j = i + 1; j < this.trains.length; j++) {
        const a = this.trains[i];
        const b = this.trains[j];
        // Ignore safe same-edge same-direction spacing
        if (a.edgeId === b.edgeId && a.dir === b.dir) continue;
        if (Math.hypot(a.x - b.x, a.y - b.y) < 11) {
          collidedIds.add(a.id);
          collidedIds.add(b.id);
          this._emitCollisionSparks((a.x + b.x) * 0.5, (a.y + b.y) * 0.5);
        }
      }
    }

    if (collidedIds.size > 0) {
      this.trains = this.trains.filter((t) => !collidedIds.has(t.id));
      this.collisions += 1;
      this.safety = Math.max(0, this.safety - 1);
      this.audio.playAlertHorn();
      this.cb.onToast && this.cb.onToast('⚠ TRACK COLLISION! SAFETY RATING REDUCED', 'danger');
      this.cb.onHUD && this.cb.onHUD();
      if (this.safety <= 0) {
        this._finishPass(false);
        return;
      }
    }

    // Check Pass Completion (all scheduled trains spawned & cleared!)
    if (!this.level.endless) {
      const allSpawned = this.pendingSchedule.every((s) => s.spawned);
      if (allSpawned && this.trains.length === 0) {
        this._finishPass(true);
      }
    }
  }

  _handleStationArrival(tr, station) {
    if (tr.dest === station.id) {
      this.dispatched += 1;
      this.score += tr.bonus;
      this.audio.playArrivalBell();
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        this.particles.push({
          kind: 'spark',
          x: station.x,
          y: station.y - 6,
          vx: Math.cos(a) * (14 + Math.random() * 14),
          vy: Math.sin(a) * (14 + Math.random() * 14) - 8,
          life: 0.55,
          maxLife: 0.55,
          color: tr.color,
        });
      }
      this.cb.onToast && this.cb.onToast(`✓ ${tr.label} ARRIVED AT ${STATION_STYLES[station.id].name} (+${tr.bonus})`, 'info');
    } else {
      this.misrouted += 1;
      this.safety = Math.max(0, this.safety - 1);
      this.audio.playAlertHorn();
      this.cb.onToast && this.cb.onToast(
        `✗ WRONG DEPOT! WANTED ${tr.dest} (${STATION_STYLES[tr.dest].name}), ENTERED ${station.id}`,
        'danger'
      );
      if (this.safety <= 0) {
        this._finishPass(false);
      }
    }
    this.cb.onHUD && this.cb.onHUD();
  }

  _emitCollisionSparks(x, y) {
    for (let k = 0; k < 18; k++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 12 + Math.random() * 28;
      this.particles.push({
        kind: 'spark',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 6,
        life: 0.65,
        maxLife: 0.65,
        color: k % 2 === 0 ? '#ff6b4a' : '#ffd86b',
      });
    }
  }

  _finishPass(won) {
    this.state = won ? 'won' : 'lost';
    const stars = won ? (this.safety === 3 ? 3 : this.safety === 2 ? 2 : 1) : 0;

    if (won && !this.level.endless) {
      const prev = this.records.stars[this.level.id] || 0;
      if (stars > prev) this.records.stars[this.level.id] = stars;
      this.audio.playPassVictory();
    }
    if (this.level.endless && this.score > this.records.endlessBest) {
      this.records.endlessBest = this.score;
    }
    this.records.totalDispatched += this.dispatched;
    this._saveRecords();
    this.cb.onEnd && this.cb.onEnd({ won, stars });
  }
}
