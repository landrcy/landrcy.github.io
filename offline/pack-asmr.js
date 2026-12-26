/* ==========================================================================
   offline/pack-asmr.js — 5 Tactile & ASMR Sensory Studio Games
   1. Slime Studio        (offline-slime)    — 5 bespoke physics materials
   2. Kinetic Sand Studio (offline-sand-cut) — True 2.5D slicing & tumbling chunks
   3. Pop-It Arcade       (offline-popit)    — 3 silicone trays & 4 playable modes
   4. Soap Carving Studio (offline-soap)     — Live 3D spiral ribbons & cube pops
   5. Alchemy Crucible    (offline-sand-box) — 12-element cellular alchemy + glow
   ========================================================================== */

(() => {
  const register = window.ArcEngine.register;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function panOf(x, w) {
    return clamp((x / Math.max(1, w)) * 1.4 - 0.7, -0.8, 0.8);
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function makeTerrazzoPattern(ctx) {
    const c = document.createElement('canvas');
    c.width = 220;
    c.height = 220;
    const g = c.getContext('2d');
    g.fillStyle = '#f5efe6';
    g.fillRect(0, 0, 220, 220);

    // Subtle warm marble veining
    g.strokeStyle = 'rgba(205, 190, 172, 0.28)';
    g.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      g.beginPath();
      let vx = (i * 41) % 220;
      let vy = 0;
      g.moveTo(vx, vy);
      for (let s = 1; s <= 8; s++) {
        vx += Math.sin(i * 2.1 + s * 0.9) * 14;
        vy = (s / 8) * 220;
        g.lineTo(vx, vy);
      }
      g.stroke();
    }

    // Terrazzo mineral chips
    const chipCols = [
      'rgba(218, 179, 148, 0.45)',
      'rgba(181, 198, 184, 0.42)',
      'rgba(229, 206, 174, 0.52)',
      'rgba(196, 165, 154, 0.36)',
      'rgba(154, 146, 138, 0.25)',
      'rgba(255, 252, 246, 0.7)',
    ];
    let seed = 1337;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 72; i++) {
      const cx = rnd() * 220;
      const cy = rnd() * 220;
      const sz = 2.2 + rnd() * 6.5;
      const sides = 3 + Math.floor(rnd() * 3);
      const rot = rnd() * Math.PI * 2;
      g.fillStyle = chipCols[i % chipCols.length];
      g.beginPath();
      for (let k = 0; k < sides; k++) {
        const a = rot + (k / sides) * Math.PI * 2 + (rnd() - 0.5) * 0.45;
        const r = sz * (0.55 + rnd() * 0.55);
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (k === 0) g.moveTo(px, py);
        else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
    }
    return ctx.createPattern(c, 'repeat');
  }

  function makeMapleWoodPattern(ctx) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 256, 0);
    bg.addColorStop(0, '#ead4b4');
    bg.addColorStop(0.35, '#e3c79f');
    bg.addColorStop(0.7, '#ebd6b8');
    bg.addColorStop(1, '#e1c49b');
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);

    // Organic maple wood grain fibers
    for (let y = 0; y < 256; y += 3) {
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= 256; x += 16) {
        const wave = Math.sin(x * 0.024 + y * 0.08) * 2.2 + Math.cos(x * 0.05 - y * 0.03) * 1.1;
        g.lineTo(x, y + wave);
      }
      g.strokeStyle = y % 9 === 0 ? 'rgba(155, 108, 62, 0.16)' : 'rgba(180, 132, 82, 0.08)';
      g.lineWidth = y % 12 === 0 ? 1.5 : 0.9;
      g.stroke();
    }
    // Subtle wood plank seam
    g.fillStyle = 'rgba(130, 88, 48, 0.12)';
    g.fillRect(0, 127, 256, 1.2);
    return ctx.createPattern(c, 'repeat');
  }

  function makeCeramicPattern(ctx) {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#f4f0e8';
    g.fillRect(0, 0, 160, 160);
    let seed = 4242;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 95; i++) {
      g.fillStyle = i % 3 === 0 ? 'rgba(130, 118, 105, 0.14)' : 'rgba(180, 168, 154, 0.12)';
      g.beginPath();
      g.arc(rnd() * 160, rnd() * 160, 0.6 + rnd() * 1.1, 0, Math.PI * 2);
      g.fill();
    }
    return ctx.createPattern(c, 'repeat');
  }

  /* ========================================================================
     1. SLIME STUDIO — 5 Bespoke Physics Materials, 3D Dimples, Mix-Ins & Pops
     ======================================================================== */
  register('offline-slime', {
    title: 'Slime Studio',
    sub: '5 tactile materials & bubble pops',
    group: 'asmr',
    accent: '#10b981',
    surface: 'light',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const terrazzo = makeTerrazzoPattern(ctx);
      const matteGrain = api.engine.makeGrainPattern(ctx, 0.055);

      const MATERIALS = [
        {
          id: 'glass',
          name: 'Clear Glass',
          dot: '#7dd3fc',
          stiff: 0.058,
          damp: 0.89,
          cohesion: 0.17,
          dragPull: 0.74,
          healRate: 0.012,
          crunchy: false,
          bubbleRate: 1.5,
        },
        {
          id: 'butter',
          name: 'Butter Clay',
          dot: '#f5c451',
          stiff: 0.016,
          damp: 0.79,
          cohesion: 0.22,
          dragPull: 0.9,
          healRate: 0.0035,
          crunchy: false,
          bubbleRate: 0.25,
        },
        {
          id: 'floam',
          name: 'Crunchy Floam',
          dot: '#5eead4',
          stiff: 0.05,
          damp: 0.85,
          cohesion: 0.15,
          dragPull: 0.7,
          healRate: 0.009,
          crunchy: true,
          bubbleRate: 0.7,
        },
        {
          id: 'galaxy',
          name: 'Galaxy Chrome',
          dot: '#818cf8',
          stiff: 0.044,
          damp: 0.91,
          cohesion: 0.14,
          dragPull: 0.82,
          healRate: 0.0085,
          crunchy: false,
          bubbleRate: 0.8,
        },
        {
          id: 'boba',
          name: 'Boba Jelly',
          dot: '#c68642',
          stiff: 0.075,
          damp: 0.925,
          cohesion: 0.12,
          dragPull: 0.68,
          healRate: 0.016,
          crunchy: false,
          bubbleRate: 0.9,
        },
      ];

      const MIXIN_TYPES = ['glitter', 'pearls', 'gold', 'fruit'];
      const MIXIN_LABELS = {
        glitter: 'Holographic Glitter',
        pearls: 'Satin Pearls',
        gold: '24k Gold Flakes',
        fruit: 'Fruit Slices',
      };

      const save = api.loadSave({ matId: 'glass', mixCycle: 0, mixTypes: [], total: 0 });
      let mat = MATERIALS.find((m) => m.id === save.matId) || MATERIALS[0];
      let tool = 'poke'; // poke | stretch
      let totalActions = save.total || 0;
      let mixCycle = save.mixCycle || 0;
      const activeMixTypes = new Set(Array.isArray(save.mixTypes) ? save.mixTypes : []);
      const cfg = api.setSettings([
        { key: 'elasticity', label: 'Elasticity', sub: 'Slime bounce & snap-back', type: 'select', default: '1', options: [
          { value: '0.68', label: 'Soft & Gooey' },
          { value: '1', label: 'Balanced' },
          { value: '1.42', label: 'Bouncy Snap' },
        ]},
        { key: 'bubbles', label: 'Bubble Pop Rate', sub: 'How fast air bubbles form', type: 'select', default: '1', options: [
          { value: '0.5', label: 'Calm' },
          { value: '1', label: 'Classic' },
          { value: '2', label: 'Ultra Fizzy' },
        ]},
        { key: 'autoSwirl', label: 'Ambient Swirl', sub: 'Gentle slow swirl motion', type: 'toggle', default: false },
        { key: 'haptics', label: 'Squish Haptics', sub: 'Vibrate on pokes & pops', type: 'toggle', default: true },
      ]);

      const N = 48;
      const nodes = [];
      const dimples = []; // { x, y, r, depth, maxDepth }
      const bubbles = []; // { x, y, vx, vy, r, shimmer, phase }
      const popRings = []; // { x, y, r, alpha, col }
      const floamBeads = []; // 80 physics foam beads
      const bobaPearls = []; // 24 chewy tapioca pearls
      const smears = []; // creamy butter ribbon smears: { pts: [{x,y}], life, width }
      const mixIns = []; // { type, x, y, vx, vy, r, rot, vrot, col, variant }
      const stars = []; // galaxy drifting stars
      let swirlAngle = 0;
      let swirlVel = 0;

      const timers = new Set();
      function safeTimeout(fn, ms) {
        const id = setTimeout(() => {
          timers.delete(id);
          fn();
        }, ms);
        timers.add(id);
        return id;
      }

      let cx = cv.w / 2;
      let cy = cv.h / 2;
      let baseR = Math.min(cv.w, cv.h) * 0.34;
      let restArea = Math.PI * baseR * baseR;

      function persist() {
        api.writeSave({
          matId: mat.id,
          mixCycle,
          mixTypes: Array.from(activeMixTypes),
          total: totalActions,
        });
      }

      function addAction(n = 1) {
        totalActions += n;
        api.setScore(totalActions, `${totalActions} ASMR`);
        if (totalActions % 4 === 0) persist();
      }

      function spawnMixInBatch(type, animateBurst) {
        const count = type === 'glitter' ? 38 : type === 'gold' ? 24 : type === 'pearls' ? 18 : 12;
        const glitterCols = ['#f472b6', '#38bdf8', '#fde047', '#a78bfa', '#34d399', '#ffffff'];
        const fruitVariants = ['kiwi', 'strawberry', 'orange', 'dragonfruit'];
        for (let i = 0; i < count; i++) {
          const r = Math.sqrt(Math.random()) * baseR * 0.78;
          const a = Math.random() * Math.PI * 2;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          mixIns.push({
            type,
            x,
            y,
            vx: animateBurst ? (Math.random() - 0.5) * 4.5 : 0,
            vy: animateBurst ? (Math.random() - 0.5) * 4.5 : 0,
            r:
              type === 'glitter'
                ? 2.2 + Math.random() * 2.8
                : type === 'gold'
                ? 4 + Math.random() * 5.5
                : type === 'pearls'
                ? 4.2 + Math.random() * 2.6
                : 7.5 + Math.random() * 3.5,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.08,
            col: glitterCols[i % glitterCols.length],
            variant: fruitVariants[i % fruitVariants.length],
          });
        }
        if (mixIns.length > 150) mixIns.splice(0, mixIns.length - 150);
      }

      function initMaterialParticles() {
        floamBeads.length = 0;
        const fCols = ['#ffffff', '#fef3c7', '#fce7f3', '#e0f2fe', '#dcfce7'];
        for (let i = 0; i < 80; i++) {
          const rad = Math.sqrt((i + 0.5) / 80) * baseR * 0.84;
          const ang = i * 2.399963;
          floamBeads.push({
            x: cx + Math.cos(ang) * rad,
            y: cy + Math.sin(ang) * rad,
            vx: 0,
            vy: 0,
            r: 5.2 + (i % 4) * 1.25,
            col: fCols[i % fCols.length],
          });
        }

        bobaPearls.length = 0;
        for (let i = 0; i < 24; i++) {
          const rad = Math.sqrt((i + 0.6) / 24) * baseR * 0.72;
          const ang = i * 2.399963 + 0.5;
          bobaPearls.push({
            x: cx + Math.cos(ang) * rad,
            y: cy + Math.sin(ang) * rad,
            vx: 0,
            vy: 0,
            r: 8.5 + (i % 3) * 1.8,
          });
        }

        stars.length = 0;
        for (let i = 0; i < 55; i++) {
          const rad = Math.sqrt(Math.random()) * baseR * 0.86;
          const ang = Math.random() * Math.PI * 2;
          stars.push({
            rad,
            ang,
            sz: 0.9 + Math.random() * 2.1,
            tw: Math.random() * Math.PI * 2,
            col: i % 4 === 0 ? '#a5f3fc' : i % 4 === 1 ? '#f5d0fe' : '#ffffff',
          });
        }

        bubbles.length = 0;
        const initBub = mat.id === 'glass' ? 18 : 7;
        for (let i = 0; i < initBub; i++) {
          const rad = Math.sqrt(Math.random()) * baseR * 0.74;
          const ang = Math.random() * Math.PI * 2;
          bubbles.push({
            x: cx + Math.cos(ang) * rad,
            y: cy + Math.sin(ang) * rad,
            vx: 0,
            vy: 0,
            r: 4 + Math.random() * 8.5,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }

      function initSlime(keepMixins = true) {
        cx = cv.w / 2;
        cy = cv.h / 2;
        baseR = clamp(Math.min(cv.w, cv.h) * 0.34, 88, 172);
        restArea = Math.PI * baseR * baseR;
        nodes.length = 0;
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2;
          nodes.push({
            a,
            x: cx + Math.cos(a) * baseR,
            y: cy + Math.sin(a) * baseR,
            vx: 0,
            vy: 0,
          });
        }
        dimples.length = 0;
        smears.length = 0;
        popRings.length = 0;
        initMaterialParticles();
        if (!keepMixins) {
          mixIns.length = 0;
          activeMixTypes.clear();
          persist();
        } else if (mixIns.length === 0 && activeMixTypes.size > 0) {
          activeMixTypes.forEach((t) => spawnMixInBatch(t, false));
        }
        api.setStatus(mat.name, totalActions ? `${totalActions} ASMR` : tool === 'poke' ? 'Tap to poke' : 'Drag to stretch');
      }
      initSlime(true);

      function isInsideSlime(x, y) {
        let inside = false;
        for (let i = 0, j = N - 1; i < N; j = i++) {
          const xi = nodes[i].x, yi = nodes[i].y;
          const xj = nodes[j].x, yj = nodes[j].y;
          const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-6) + xi);
          if (intersect) inside = !inside;
        }
        return inside;
      }

      function popBubbleAt(index) {
        const b = bubbles[index];
        if (!b) return;
        bubbles.splice(index, 1);
        const pan = panOf(b.x, cv.w);
        api.sfx.slimePop(b.r / 7, pan);
        popRings.push({
          x: b.x,
          y: b.y,
          r: b.r,
          alpha: 0.9,
          col: mat.id === 'galaxy' ? '#a5f3fc' : '#ffffff',
        });
        api.juice.burst(b.x, b.y, ['#ffffff', mat.dot], 6, { speed: 2.6, grav: 0.04, size: 2.6, decay: 0.04 });
        addAction(1);
      }

      function triggerPopAll() {
        if (bubbles.length < 6) {
          for (let i = 0; i < 12; i++) {
            const rad = Math.sqrt(Math.random()) * baseR * 0.72;
            const ang = Math.random() * Math.PI * 2;
            bubbles.push({
              x: cx + Math.cos(ang) * rad,
              y: cy + Math.sin(ang) * rad,
              vx: 0,
              vy: 0,
              r: 4.5 + Math.random() * 8,
              phase: Math.random() * Math.PI * 2,
            });
          }
        }
        // Sort left-to-right for satisfying stereo wave
        bubbles.sort((a, b) => a.x - b.x);
        const totalToPop = Math.min(bubbles.length, 24);
        api.juice.popup(cx, cy - baseR * 0.75, `Pop Chain ×${totalToPop}!`, mat.id === 'galaxy' ? '#a5f3fc' : '#0f766e', 17);
        for (let i = 0; i < totalToPop; i++) {
          safeTimeout(() => {
            if (bubbles.length > 0) popBubbleAt(0);
          }, i * 52);
        }
      }

      function addMixInCycle() {
        const type = MIXIN_TYPES[mixCycle % MIXIN_TYPES.length];
        mixCycle++;
        activeMixTypes.add(type);
        spawnMixInBatch(type, true);
        api.sfx.playInstrument(72 + (mixCycle % 5) * 2, { patch: 'celesta', dur: 0.3, vol: 0.14 });
        api.juice.popup(cx, cy - baseR * 0.68, `+ ${MIXIN_LABELS[type]}`, '#0f766e', 16);
        addAction(1);
        persist();
      }

      let pointer = { down: false, x: 0, y: 0, activeSmear: null, moved: 0 };

      function getPt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function applyPoke(x, y) {
        const pan = panOf(x, cv.w);
        // Check direct bubble pops first
        let poppedAny = false;
        for (let i = bubbles.length - 1; i >= 0; i--) {
          if (Math.hypot(bubbles[i].x - x, bubbles[i].y - y) < bubbles[i].r + 18) {
            popBubbleAt(i);
            poppedAny = true;
            break;
          }
        }

        // Leave a 3D healing dimple crater
        dimples.push({
          x,
          y,
          r: 18 + Math.random() * 8,
          depth: 1,
          maxDepth: 1,
        });
        if (dimples.length > 26) dimples.shift();

        // Radial elastic poke impulse
        const rad = baseR * 0.85;
        for (const n of nodes) {
          const dx = n.x - x;
          const dy = n.y - y;
          const d = Math.hypot(dx, dy);
          if (d < rad) {
            const f = (1 - d / rad) * (mat.id === 'boba' ? 9.5 : mat.id === 'butter' ? 4.2 : 7.0);
            n.vx += (dx / (d + 1)) * f;
            n.vy += (dy / (d + 1)) * f;
          }
        }
        // Push internal beads/pearls/mix-ins away from finger
        const pushList = (arr, strength) => {
          for (const p of arr) {
            const dx = p.x - x, dy = p.y - y;
            const d = Math.hypot(dx, dy);
            if (d < 78) {
              const w = (1 - d / 78) * strength;
              p.vx += (dx / (d + 1)) * w;
              p.vy += (dy / (d + 1)) * w;
            }
          }
        };
        pushList(floamBeads, 6.5);
        pushList(bobaPearls, 7.2);
        pushList(mixIns, 5.2);

        // Trap new air bubbles around poke
        const trapCount = mat.id === 'glass' ? 3 : mat.id === 'butter' ? 0 : 1;
        for (let i = 0; i < trapCount; i++) {
          if (bubbles.length < 44) {
            bubbles.push({
              x: x + (Math.random() - 0.5) * 34,
              y: y + (Math.random() - 0.5) * 34,
              vx: (Math.random() - 0.5) * 1.4,
              vy: (Math.random() - 0.5) * 1.4,
              r: 3.5 + Math.random() * 7.5,
              phase: Math.random() * Math.PI * 2,
            });
          }
        }

        if (!poppedAny) {
          api.sfx.slimeKnead(0.85, pan, mat.crunchy);
          if (mat.id === 'glass' && Math.random() < 0.45) api.sfx.slimePop(0.95, pan);
        }
        api.sfx.haptic(6);
        addAction(1);
      }

      function onDown(e) {
        const p = getPt(e);
        pointer = { down: true, x: p.x, y: p.y, activeSmear: null, moved: 0 };
        if (isInsideSlime(p.x, p.y) || Math.hypot(p.x - cx, p.y - cy) < baseR * 1.15) {
          if (tool === 'poke') {
            applyPoke(p.x, p.y);
          } else {
            api.sfx.slimeKnead(0.55, panOf(p.x, cv.w), mat.crunchy);
            if (mat.id === 'butter') {
              const s = { pts: [{ x: p.x, y: p.y }], life: 1, width: 22 };
              smears.push(s);
              if (smears.length > 14) smears.shift();
              pointer.activeSmear = s;
            }
          }
        }
      }

      function onMove(e) {
        if (!pointer.down) return;
        const p = getPt(e);
        const vx = p.x - pointer.x;
        const vy = p.y - pointer.y;
        const spd = Math.hypot(vx, vy);
        pointer.x = p.x;
        pointer.y = p.y;
        pointer.moved += spd;
        if (spd < 1.2) return;

        const pan = panOf(p.x, cv.w);

        if (tool === 'poke') {
          // Pressing & dragging in poke mode leaves chained dimple track & pops bubbles
          if (pointer.moved > 26 && isInsideSlime(p.x, p.y)) {
            pointer.moved = 0;
            applyPoke(p.x, p.y);
          }
          return;
        }

        // Stretch & Swirl physics
        if (spd > 2.5) api.sfx.slimeKnead(clamp(spd / 22, 0.2, 1), pan, mat.crunchy);

        const pullRad = baseR * 1.05;
        for (const n of nodes) {
          const d = Math.hypot(n.x - p.x, n.y - p.y);
          if (d < pullRad) {
            const w = Math.pow(1 - d / pullRad, 1.35) * mat.dragPull;
            n.vx += vx * w;
            n.vy += vy * w;
          }
        }

        // Swirl torque around slime center
        const rx = p.x - cx;
        const ry = p.y - cy;
        const cross = (rx * vy - ry * vx) / (baseR * baseR + 1);
        swirlVel += cross * 0.45;

        const swirlList = (arr, gain) => {
          for (const item of arr) {
            const d = Math.hypot(item.x - p.x, item.y - p.y);
            if (d < baseR * 0.72) {
              const w = (1 - d / (baseR * 0.72)) * gain;
              item.vx += vx * w;
              item.vy += vy * w;
            }
          }
        };
        swirlList(floamBeads, 0.62);
        swirlList(bobaPearls, 0.55);
        swirlList(mixIns, 0.65);
        swirlList(bubbles, 0.48);

        // Butter clay creamy smear ribbons
        if (mat.id === 'butter') {
          if (!pointer.activeSmear) {
            pointer.activeSmear = { pts: [{ x: p.x, y: p.y }], life: 1, width: 20 };
            smears.push(pointer.activeSmear);
            if (smears.length > 14) smears.shift();
          } else {
            const last = pointer.activeSmear.pts[pointer.activeSmear.pts.length - 1];
            if (Math.hypot(p.x - last.x, p.y - last.y) > 7) {
              pointer.activeSmear.pts.push({ x: p.x, y: p.y });
              if (pointer.activeSmear.pts.length > 36) pointer.activeSmear.pts.shift();
            }
          }
        }

        // Build trapped shimmering air bubbles while kneading
        if (spd > 6 && Math.random() < 0.12 * mat.bubbleRate && bubbles.length < 48 && isInsideSlime(p.x, p.y)) {
          bubbles.push({
            x: p.x + (Math.random() - 0.5) * 20,
            y: p.y + (Math.random() - 0.5) * 20,
            vx: vx * 0.25,
            vy: vy * 0.25,
            r: 3 + Math.random() * 7.5,
            phase: Math.random() * Math.PI * 2,
          });
        }
        if (pointer.moved > 52) {
          pointer.moved = 0;
          addAction(1);
        }
      }

      function onUp() {
        pointer.down = false;
        pointer.activeSmear = null;
      }

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);

      api.setControls([
        {
          label: 'Poke',
          active: true,
          radioGroup: 'slime-tool',
          onClick: () => {
            tool = 'poke';
            api.setStatus(mat.name, 'Tap to dimple & pop');
          },
        },
        {
          label: 'Stretch & Swirl',
          radioGroup: 'slime-tool',
          onClick: () => {
            tool = 'stretch';
            api.setStatus(mat.name, 'Drag to stretch & swirl');
          },
        },
        { label: '+ Mix-Ins', onClick: addMixInCycle },
        { label: 'Pop All', onClick: triggerPopAll },
        {
          label: '⚡ Bubble Storm',
          onClick: () => {
            for (let i = 0; i < 20; i++) {
              const a = Math.random() * Math.PI * 2;
              const d = Math.random() * baseR * 0.72;
              bubbles.push({
                x: cx + Math.cos(a) * d,
                y: cy + Math.sin(a) * d,
                vx: (Math.random() - 0.5) * 1.4,
                vy: (Math.random() - 0.5) * 1.4,
                r: 6 + Math.random() * 10,
                shimmer: Math.random() * Math.PI * 2,
                phase: Math.random() * Math.PI * 2,
              });
            }
            swirlVel += 0.14;
            api.sfx.playInstrument(76, { patch: 'celesta', dur: 0.35, vol: 0.16 });
            api.juice.popup(cx, cy - baseR * 0.65, '⚡ BUBBLE STORM!', '#38bdf8', 16);
          },
        },
        { sep: true },
        ...MATERIALS.map((m) => ({
          label: m.name,
          color: m.dot,
          active: m.id === mat.id,
          radioGroup: 'slime-mat',
          onClick: () => {
            mat = m;
            smears.length = 0;
            dimples.length = 0;
            initMaterialParticles();
            api.setStatus(mat.name, `${totalActions} ASMR`);
            persist();
          },
        })),
      ]);
      api.onReset(() => initSlime(false));

      function buildSlimePath() {
        ctx.beginPath();
        for (let i = 0; i < N; i++) {
          const p0 = nodes[i];
          const p1 = nodes[(i + 1) % N];
          const mx = (p0.x + p1.x) * 0.5;
          const my = (p0.y + p1.y) * 0.5;
          if (i === 0) {
            const pLast = nodes[N - 1];
            ctx.moveTo((pLast.x + p0.x) * 0.5, (pLast.y + p0.y) * 0.5);
          }
          ctx.quadraticCurveTo(p0.x, p0.y, mx, my);
        }
        ctx.closePath();
      }

      function drawMixIn(m) {
        ctx.save();
        ctx.translate(m.x, m.y);
        ctx.rotate(m.rot);
        if (m.type === 'glitter') {
          ctx.fillStyle = m.col;
          ctx.globalAlpha = 0.85;
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const px = Math.cos(a) * m.r;
            const py = Math.sin(a) * m.r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        } else if (m.type === 'gold') {
          const gg = ctx.createLinearGradient(-m.r, -m.r, m.r, m.r);
          gg.addColorStop(0, '#fef08a');
          gg.addColorStop(0.5, '#eab308');
          gg.addColorStop(1, '#a16207');
          ctx.fillStyle = gg;
          ctx.beginPath();
          ctx.moveTo(-m.r, -m.r * 0.3);
          ctx.lineTo(m.r * 0.2, -m.r * 0.9);
          ctx.lineTo(m.r, m.r * 0.2);
          ctx.lineTo(0, m.r * 0.85);
          ctx.lineTo(-m.r * 0.7, m.r * 0.5);
          ctx.closePath();
          ctx.fill();
        } else if (m.type === 'pearls') {
          const pg = ctx.createRadialGradient(-m.r * 0.35, -m.r * 0.35, m.r * 0.1, 0, 0, m.r);
          pg.addColorStop(0, '#ffffff');
          pg.addColorStop(0.6, '#f5e6d8');
          pg.addColorStop(1, '#cbb7a5');
          ctx.fillStyle = pg;
          ctx.beginPath();
          ctx.arc(0, 0, m.r, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Cute miniature fimo fruit slices
          const r = m.r;
          if (m.variant === 'kiwi') {
            ctx.fillStyle = '#4d7c0f';
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#a3e635';
            ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#ecfccb';
            ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#1c1917';
            for (let k = 0; k < 6; k++) {
              const a = (k / 6) * Math.PI * 2;
              ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.54, Math.sin(a) * r * 0.54, 0.9, 0, Math.PI * 2); ctx.fill();
            }
          } else if (m.variant === 'orange') {
            ctx.fillStyle = '#ea580c';
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fff7ed';
            ctx.beginPath(); ctx.arc(0, 0, r * 0.85, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fb923c';
            for (let k = 0; k < 6; k++) {
              const a0 = (k / 6) * Math.PI * 2 + 0.12;
              const a1 = ((k + 1) / 6) * Math.PI * 2 - 0.12;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.arc(0, 0, r * 0.76, a0, a1);
              ctx.closePath();
              ctx.fill();
            }
          } else if (m.variant === 'strawberry') {
            ctx.fillStyle = '#e11d48';
            ctx.beginPath();
            ctx.moveTo(0, r);
            ctx.bezierCurveTo(r * 1.1, r * 0.2, r * 0.9, -r * 0.9, 0, -r * 0.65);
            ctx.bezierCurveTo(-r * 0.9, -r * 0.9, -r * 1.1, r * 0.2, 0, r);
            ctx.fill();
            ctx.fillStyle = '#fda4af';
            ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.fillStyle = '#db2777';
            ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#fdf2f8';
            ctx.beginPath(); ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#18181b';
            for (let k = 0; k < 7; k++) {
              const a = k * 2.1;
              ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.44, Math.sin(a) * r * 0.44, 0.9, 0, Math.PI * 2); ctx.fill();
            }
          }
        }
        ctx.restore();
      }

      let raf = 0;
      let t = 0;
      let lastTime = performance.now();

      function frame(now) {
        const dt = clamp(now - lastTime, 4, 32);
        lastTime = now;
        const step = dt / 16.67;
        t += 0.024 * step;
        api.juice.step(dt);

        const nextCx = cv.w / 2;
        const nextCy = cv.h / 2;
        const nextR = clamp(Math.min(cv.w, cv.h) * 0.34, 88, 172);
        if (Math.abs(nextCx - cx) > 1 || Math.abs(nextCy - cy) > 1) {
          const dx = nextCx - cx, dy = nextCy - cy;
          for (const n of nodes) { n.x += dx; n.y += dy; }
          for (const b of floamBeads) { b.x += dx; b.y += dy; }
          for (const b of bobaPearls) { b.x += dx; b.y += dy; }
          for (const b of bubbles) { b.x += dx; b.y += dy; }
          for (const m of mixIns) { m.x += dx; m.y += dy; }
          cx = nextCx;
          cy = nextCy;
          baseR = nextR;
          restArea = Math.PI * baseR * baseR;
        }

        // Compute current polygon area for realistic volume preservation
        let curArea = 0;
        for (let i = 0; i < N; i++) {
          const a = nodes[i], b = nodes[(i + 1) % N];
          curArea += (a.x * b.y - b.x * a.y) * 0.5;
        }
        curArea = Math.abs(curArea);
        const pressure = clamp((restArea - curArea) / (restArea + 1), -0.4, 0.4) * 2.4;

        // Soft-body spring integration
        for (let i = 0; i < N; i++) {
          const n = nodes[i];
          const prev = nodes[(i - 1 + N) % N];
          const next = nodes[(i + 1) % N];
          const wobble = Math.sin(t * 1.5 + i * 0.42) * 1.8;
          const tx = cx + Math.cos(n.a) * (baseR + wobble);
          const ty = cy + Math.sin(n.a) * (baseR + wobble);

          const elast = Number(cfg.elasticity) || 1;
          n.vx += (tx - n.x) * mat.stiff * elast * step;
          n.vy += (ty - n.y) * mat.stiff * elast * step;
          n.vx += ((prev.x + next.x) * 0.5 - n.x) * mat.cohesion * step;
          n.vy += ((prev.y + next.y) * 0.5 - n.y) * mat.cohesion * step;

          // Outward volume conservation pressure
          const rx = n.x - cx, ry = n.y - cy;
          const rd = Math.hypot(rx, ry) + 1;
          n.vx += (rx / rd) * pressure * step;
          n.vy += (ry / rd) * pressure * step;

          const dmp = Math.pow(mat.damp, step);
          n.vx *= dmp;
          n.vy *= dmp;
          n.x += n.vx * step;
          n.y += n.vy * step;
        }

        if (cfg.autoSwirl) swirlVel += 0.00055 * step;
        swirlAngle += swirlVel * step;
        swirlVel *= Math.pow(0.95, step);

        // Update internal physics lists
        const containParticle = (p, maxRatio, damping) => {
          // Subtle swirl drift
          const rx = p.x - cx, ry = p.y - cy;
          p.vx += -ry * swirlVel * 0.04;
          p.vy += rx * swirlVel * 0.04;
          p.x += p.vx * step;
          p.y += p.vy * step;
          p.vx *= Math.pow(damping, step);
          p.vy *= Math.pow(damping, step);
          const d = Math.hypot(p.x - cx, p.y - cy);
          const lim = baseR * maxRatio;
          if (d > lim) {
            const nx = (p.x - cx) / d;
            const ny = (p.y - cy) / d;
            p.vx -= nx * (d - lim) * 0.16;
            p.vy -= ny * (d - lim) * 0.16;
          }
        };

        if (mat.id === 'floam') {
          for (let i = 0; i < floamBeads.length; i++) {
            const a = floamBeads[i];
            containParticle(a, 0.84, 0.89);
            for (let j = i + 1; j < floamBeads.length; j++) {
              const b = floamBeads[j];
              const dx = b.x - a.x, dy = b.y - a.y;
              const minD = a.r + b.r + 0.8;
              const d2 = dx * dx + dy * dy;
              if (d2 > 0.01 && d2 < minD * minD) {
                const d = Math.sqrt(d2);
                const push = (minD - d) * 0.22;
                const nx = dx / d, ny = dy / d;
                a.vx -= nx * push; a.vy -= ny * push;
                b.vx += nx * push; b.vy += ny * push;
              }
            }
          }
        } else if (mat.id === 'boba') {
          for (let i = 0; i < bobaPearls.length; i++) {
            const a = bobaPearls[i];
            containParticle(a, 0.76, 0.92);
            for (let j = i + 1; j < bobaPearls.length; j++) {
              const b = bobaPearls[j];
              const dx = b.x - a.x, dy = b.y - a.y;
              const minD = a.r + b.r + 1.5;
              const d2 = dx * dx + dy * dy;
              if (d2 > 0.01 && d2 < minD * minD) {
                const d = Math.sqrt(d2);
                const push = (minD - d) * 0.25;
                const nx = dx / d, ny = dy / d;
                a.vx -= nx * push; a.vy -= ny * push;
                b.vx += nx * push; b.vy += ny * push;
              }
            }
          }
        }

        for (const m of mixIns) {
          containParticle(m, 0.82, 0.9);
          m.rot += (m.vrot + swirlVel * 0.5) * step;
        }
        for (const b of bubbles) {
          containParticle(b, 0.78, 0.91);
          b.phase += 0.05 * step;
        }
        for (let i = dimples.length - 1; i >= 0; i--) {
          dimples[i].depth -= mat.healRate * step;
          if (dimples[i].depth <= 0.01) dimples.splice(i, 1);
        }
        for (let i = smears.length - 1; i >= 0; i--) {
          smears[i].life -= 0.0022 * step;
          if (smears[i].life <= 0.02) smears.splice(i, 1);
        }

        /* --- RENDER WARM TERRAZZO STUDIO TABLE --- */
        ctx.save();
        api.juice.applyCamera(ctx);
        ctx.fillStyle = terrazzo;
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Soft studio daylight radial warmth
        const dayGrad = ctx.createRadialGradient(cx - baseR * 0.4, cy - baseR * 0.6, 20, cx, cy, Math.max(cv.w, cv.h) * 0.85);
        dayGrad.addColorStop(0, 'rgba(255, 253, 248, 0.42)');
        dayGrad.addColorStop(0.65, 'rgba(246, 238, 227, 0.12)');
        dayGrad.addColorStop(1, 'rgba(175, 152, 130, 0.22)');
        ctx.fillStyle = dayGrad;
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Subtle studio craft mat ring under slime
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, baseR * 1.18, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(160, 140, 120, 0.18)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        // Contact shadow beneath slime (iOS-safe hardware shadowBlur)
        ctx.save();
        ctx.shadowColor = mat.id === 'glass' ? 'rgba(80, 118, 138, 0.22)' : 'rgba(65, 50, 38, 0.26)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetX = 4;
        ctx.shadowOffsetY = 12;
        buildSlimePath();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
        ctx.fill();
        ctx.restore();

        /* --- RENDER MATERIAL BODY --- */
        ctx.save();
        buildSlimePath();

        if (mat.id === 'glass') {
          const g = ctx.createRadialGradient(cx - baseR * 0.25, cy - baseR * 0.3, baseR * 0.08, cx, cy, baseR * 1.25);
          g.addColorStop(0, 'rgba(240, 252, 255, 0.48)');
          g.addColorStop(0.55, 'rgba(186, 234, 248, 0.34)');
          g.addColorStop(0.88, 'rgba(110, 198, 224, 0.44)');
          g.addColorStop(1, 'rgba(56, 152, 184, 0.56)');
          ctx.fillStyle = g;
          ctx.fill();
        } else if (mat.id === 'butter') {
          const g = ctx.createRadialGradient(cx - baseR * 0.3, cy - baseR * 0.35, baseR * 0.1, cx, cy, baseR * 1.3);
          g.addColorStop(0, '#fef3c7');
          g.addColorStop(0.55, '#f8d57e');
          g.addColorStop(1, '#e0a943');
          ctx.fillStyle = g;
          ctx.fill();
        } else if (mat.id === 'floam') {
          const g = ctx.createRadialGradient(cx - baseR * 0.28, cy - baseR * 0.3, baseR * 0.1, cx, cy, baseR * 1.25);
          g.addColorStop(0, '#a7f3d0');
          g.addColorStop(0.6, '#34d399');
          g.addColorStop(1, '#0d9488');
          ctx.fillStyle = g;
          ctx.fill();
        } else if (mat.id === 'galaxy') {
          const g = ctx.createRadialGradient(cx - baseR * 0.22, cy - baseR * 0.28, baseR * 0.08, cx, cy, baseR * 1.25);
          g.addColorStop(0, '#312e81');
          g.addColorStop(0.5, '#1e1b4b');
          g.addColorStop(1, '#09071a');
          ctx.fillStyle = g;
          ctx.fill();
        } else if (mat.id === 'boba') {
          const g = ctx.createRadialGradient(cx - baseR * 0.26, cy - baseR * 0.3, baseR * 0.08, cx, cy, baseR * 1.25);
          g.addColorStop(0, 'rgba(246, 214, 174, 0.92)');
          g.addColorStop(0.55, 'rgba(214, 154, 96, 0.9)');
          g.addColorStop(1, 'rgba(148, 86, 42, 0.94)');
          ctx.fillStyle = g;
          ctx.fill();
        }

        // Clip interior details
        ctx.clip();

        // Material-specific internal layers
        if (mat.id === 'glass') {
          // Refractive caustic light arc
          ctx.save();
          ctx.globalAlpha = 0.34;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 10;
          ctx.beginPath();
          ctx.arc(cx + baseR * 0.15, cy + baseR * 0.22, baseR * 0.65, 0.25, 1.45);
          ctx.stroke();
          ctx.restore();
        } else if (mat.id === 'butter') {
          // Creamy embossed smear trails
          for (const s of smears) {
            if (s.pts.length < 2) continue;
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            // Soft shadow under ridge
            ctx.beginPath();
            ctx.moveTo(s.pts[0].x + 2, s.pts[0].y + 3);
            for (let k = 1; k < s.pts.length; k++) ctx.lineTo(s.pts[k].x + 2, s.pts[k].y + 3);
            ctx.strokeStyle = `rgba(176, 118, 28, ${(s.life * 0.28).toFixed(3)})`;
            ctx.lineWidth = s.width;
            ctx.stroke();
            // Creamy bright ridge
            ctx.beginPath();
            ctx.moveTo(s.pts[0].x - 1, s.pts[0].y - 1);
            for (let k = 1; k < s.pts.length; k++) ctx.lineTo(s.pts[k].x - 1, s.pts[k].y - 1);
            ctx.strokeStyle = `rgba(255, 250, 232, ${(s.life * 0.68).toFixed(3)})`;
            ctx.lineWidth = s.width * 0.68;
            ctx.stroke();
            ctx.restore();
          }
          // Velvety clay grain
          if (matteGrain) {
            ctx.fillStyle = matteGrain;
            ctx.fillRect(cx - baseR * 1.4, cy - baseR * 1.4, baseR * 2.8, baseR * 2.8);
          }
        } else if (mat.id === 'floam') {
          // 80 shaded crunchy polystyrene foam beads
          for (const b of floamBeads) {
            ctx.beginPath();
            ctx.arc(b.x + 1.2, b.y + 1.6, b.r, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(6, 78, 59, 0.22)';
            ctx.fill();

            const bg = ctx.createRadialGradient(b.x - b.r * 0.35, b.y - b.r * 0.35, b.r * 0.1, b.x, b.y, b.r);
            bg.addColorStop(0, '#ffffff');
            bg.addColorStop(0.7, b.col);
            bg.addColorStop(1, '#cbd5e1');
            ctx.fillStyle = bg;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (mat.id === 'galaxy') {
          // Oil-slick iridescent marbling ribbons
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(swirlAngle + t * 0.12);
          const ribbonCols = [
            'rgba(236, 72, 153, 0.42)',
            'rgba(56, 189, 248, 0.45)',
            'rgba(168, 85, 247, 0.48)',
            'rgba(52, 211, 153, 0.35)',
          ];
          for (let r = 0; r < 4; r++) {
            ctx.beginPath();
            for (let s = 0; s <= 40; s++) {
              const frac = s / 40;
              const ang = r * 1.57 + frac * Math.PI * 2.4 + Math.sin(t + r) * 0.35;
              const rad = frac * baseR * 1.1;
              const px = Math.cos(ang) * rad;
              const py = Math.sin(ang) * rad;
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.strokeStyle = ribbonCols[r];
            ctx.lineWidth = 22;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
          // Drifting twinkling starlight
          for (const st of stars) {
            const a = st.ang + swirlAngle * 0.65 + t * 0.08;
            const sx = Math.cos(a) * st.rad;
            const sy = Math.sin(a) * st.rad;
            const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 2.2 + st.tw));
            ctx.globalAlpha = tw;
            ctx.fillStyle = st.col;
            ctx.beginPath();
            ctx.arc(sx, sy, st.sz, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (mat.id === 'boba') {
          // Creamy milk-tea swirl streaks
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(swirlAngle * 0.7);
          ctx.strokeStyle = 'rgba(255, 247, 235, 0.35)';
          ctx.lineWidth = 18;
          ctx.lineCap = 'round';
          for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.arc(0, 0, baseR * (0.3 + k * 0.22), k * 2.1, k * 2.1 + 2.4);
            ctx.stroke();
          }
          ctx.restore();

          // Dark chewy tapioca pearls rolling inside
          for (const b of bobaPearls) {
            ctx.beginPath();
            ctx.arc(b.x + 2, b.y + 3, b.r * 1.04, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(62, 32, 12, 0.28)';
            ctx.fill();

            const pg = ctx.createRadialGradient(b.x - b.r * 0.32, b.y - b.r * 0.32, b.r * 0.1, b.x, b.y, b.r);
            pg.addColorStop(0, '#5c341d');
            pg.addColorStop(0.55, '#26140c');
            pg.addColorStop(1, '#120804');
            ctx.fillStyle = pg;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = 'rgba(255, 232, 200, 0.65)';
            ctx.beginPath();
            ctx.ellipse(b.x - b.r * 0.32, b.y - b.r * 0.32, b.r * 0.28, b.r * 0.16, -0.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Sprinkled Mix-Ins
        for (const m of mixIns) drawMixIn(m);

        // 3D Healing Poke Dimple Craters
        for (const dm of dimples) {
          const d = clamp(dm.depth, 0, 1);
          const rr = dm.r * (0.72 + d * 0.28);
          const dg = ctx.createRadialGradient(
            dm.x - rr * 0.28,
            dm.y - rr * 0.28,
            rr * 0.08,
            dm.x + rr * 0.12,
            dm.y + rr * 0.12,
            rr
          );
          if (mat.id === 'galaxy') {
            dg.addColorStop(0, `rgba(0, 0, 0, ${(0.55 * d).toFixed(3)})`);
            dg.addColorStop(0.7, `rgba(12, 10, 38, ${(0.22 * d).toFixed(3)})`);
            dg.addColorStop(1, 'rgba(165, 243, 252, 0)');
          } else {
            dg.addColorStop(0, `rgba(55, 42, 32, ${(0.34 * d).toFixed(3)})`);
            dg.addColorStop(0.68, `rgba(55, 42, 32, ${(0.1 * d).toFixed(3)})`);
            dg.addColorStop(1, 'rgba(255, 255, 255, 0)');
          }
          ctx.fillStyle = dg;
          ctx.beginPath();
          ctx.arc(dm.x, dm.y, rr, 0, Math.PI * 2);
          ctx.fill();

          // Lit bottom-right inner rim of concave dimple
          ctx.beginPath();
          ctx.arc(dm.x, dm.y, rr * 0.88, 0.25, 1.35);
          ctx.strokeStyle = `rgba(255, 255, 255, ${(0.52 * d).toFixed(3)})`;
          ctx.lineWidth = 2.4;
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        // Trapped Shimmering Air Bubbles
        for (const b of bubbles) {
          const wob = 1 + Math.sin(b.phase) * 0.05;
          const r = b.r * wob;
          ctx.beginPath();
          ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
          ctx.fillStyle = mat.id === 'glass' ? 'rgba(255, 255, 255, 0.32)' : 'rgba(255, 255, 255, 0.2)';
          ctx.fill();
          ctx.strokeStyle = mat.id === 'galaxy' ? 'rgba(165, 243, 252, 0.65)' : 'rgba(255, 255, 255, 0.78)';
          ctx.lineWidth = 1.25;
          ctx.stroke();
          // Tiny bubble specular glint
          ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.beginPath();
          ctx.arc(b.x - r * 0.34, b.y - r * 0.34, Math.max(1.2, r * 0.24), 0, Math.PI * 2);
          ctx.fill();
        }

        // Specular Studio Gloss (matte soft for Butter Clay, sharp glass for Clear/Galaxy/Boba)
        if (mat.id === 'butter') {
          ctx.beginPath();
          ctx.ellipse(cx - baseR * 0.26, cy - baseR * 0.34, baseR * 0.38, baseR * 0.19, -0.5, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 253, 244, 0.26)';
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.ellipse(cx - baseR * 0.28, cy - baseR * 0.34, baseR * 0.35, baseR * 0.14, -0.58, 0, Math.PI * 2);
          ctx.fillStyle = mat.id === 'glass' ? 'rgba(255, 255, 255, 0.72)' : mat.id === 'galaxy' ? 'rgba(224, 242, 254, 0.42)' : 'rgba(255, 255, 255, 0.52)';
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(cx - baseR * 0.48, cy - baseR * 0.1, baseR * 0.08, baseR * 0.04, -0.9, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
          ctx.fill();

          ctx.beginPath();
          ctx.ellipse(cx + baseR * 0.34, cy + baseR * 0.34, baseR * 0.18, baseR * 0.07, -0.55, 0, Math.PI * 2);
          ctx.fillStyle = mat.id === 'galaxy' ? 'rgba(244, 114, 182, 0.32)' : 'rgba(255, 255, 255, 0.25)';
          ctx.fill();
        }

        ctx.restore(); // end clip

        // Crisp refractive rim border
        buildSlimePath();
        ctx.strokeStyle =
          mat.id === 'glass'
            ? 'rgba(255, 255, 255, 0.78)'
            : mat.id === 'galaxy'
            ? 'rgba(165, 243, 252, 0.45)'
            : mat.id === 'butter'
            ? 'rgba(255, 248, 225, 0.55)'
            : 'rgba(255, 255, 255, 0.48)';
        ctx.lineWidth = mat.id === 'glass' ? 2.4 : 1.8;
        ctx.stroke();

        // Popping expanding rings
        for (let i = popRings.length - 1; i >= 0; i--) {
          const rp = popRings[i];
          rp.r += 2.2 * step;
          rp.alpha -= 0.048 * step;
          if (rp.alpha <= 0) { popRings.splice(i, 1); continue; }
          ctx.beginPath();
          ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
          ctx.strokeStyle = rp.col;
          ctx.globalAlpha = rp.alpha;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // Subtle studio tool badge at bottom-center of table
        ctx.save();
        const badgeText = `${mat.name} · ${tool === 'poke' ? 'Poke Mode' : 'Stretch & Swirl'} · ${bubbles.length} bubbles`;
        ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, sans-serif';
        const tw = ctx.measureText(badgeText).width + 24;
        const bx = (cv.w - tw) / 2;
        const by = cv.h - 36;
        roundRectPath(ctx, bx, by, tw, 24, 12);
        ctx.fillStyle = 'rgba(255, 252, 246, 0.76)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 114, 98, 0.18)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#4a4036';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, cv.w / 2, by + 12.5);
        ctx.restore();

        api.juice.drawFX(ctx, cv.w, cv.h);
        ctx.restore();

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        timers.forEach((id) => clearTimeout(id));
        timers.clear();
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     2. KINETIC SAND STUDIO — True 2.5D Molds, Real Tilting Chunks & Crumbles
     ======================================================================== */
  register('offline-sand-cut', {
    title: 'Kinetic Sand Studio',
    sub: '2.5D molds, crinkle cuts & scoops',
    group: 'asmr',
    accent: '#e07a5f',
    surface: 'light',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const mapleWood = makeMapleWoodPattern(ctx);

      const MOLDS = [
        {
          id: 'rainbow',
          name: 'Rainbow Loaf',
          dot: '#fb7185',
          shape: 'loaf',
          topCol: '#f43f5e',
          cols: ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7'],
        },
        {
          id: 'matcha',
          name: 'Matcha Cake',
          dot: '#52b788',
          shape: 'cake',
          topCol: '#40916c',
          cols: ['#2d6a4f', '#faf3dd', '#52b788', '#5c4033', '#74c69d', '#faf3dd'],
        },
        {
          id: 'geode',
          name: 'Desert Geode',
          dot: '#a855f7',
          shape: 'geode',
          topCol: '#4a4540',
          cols: ['#44403c', '#57534e', '#7e22ce', '#a855f7', '#e9d5ff', '#fbbf24'],
          sparkle: true,
        },
        {
          id: 'pyramid',
          name: 'Sunset Pyramid',
          dot: '#f97316',
          shape: 'pyramid',
          topCol: '#9f1239',
          cols: ['#9f1239', '#e11d48', '#f97316', '#f59e0b', '#fcd34d', '#fde68a'],
        },
        {
          id: 'berry',
          name: 'Berry Swirl',
          dot: '#db2777',
          shape: 'loaf',
          topCol: '#be185d',
          cols: ['#881337', '#db2777', '#fbcfe8', '#6b21a8', '#f472b6', '#fff1f2'],
          swirl: true,
        },
      ];

      const save = api.loadSave({ moldId: 'rainbow', tool: 'knife', slices: 0 });
      let mold = MOLDS.find((m) => m.id === save.moldId) || MOLDS[0];
      let tool = save.tool || 'knife'; // knife | crinkle | scoop
      let slices = save.slices || 0;
      const cfg = api.setSettings([
        { key: 'gravity', label: 'Sand Gravity', sub: 'Chunk & grain fall weight', type: 'select', default: '1', options: [
          { value: '0.55', label: 'Floaty Slow-Mo' },
          { value: '1', label: 'Realistic' },
          { value: '1.5', label: 'Heavy Crisp' },
        ]},
        { key: 'haptics', label: 'Slice Haptics', sub: 'Vibrate on sand cuts', type: 'toggle', default: true },
      ]);

      const GW = 104;
      const GH = 60;
      const DEPTH_X = 14;
      const DEPTH_Y = 24;
      let grid = new Uint8Array(GW * GH);
      let totalInitialCells = 1;
      let remainingCells = 0;

      // Offscreen cached 2.5D mold sprite (rebuilt only on cut!)
      const moldOff = document.createElement('canvas');
      const moldCtx = moldOff.getContext('2d');
      let moldDirty = true;

      let board = { x: 0, y: 0, w: 300, h: 300, bx: 0, by: 0, bw: 260, bh: 150, cell: 2.5, floorY: 300 };

      // Detached physical 2.5D chunks that tilt, tip, bounce & shatter into grains
      const chunks = [];
      // Tumbling micro-grains
      const grains = [];
      // Realistic settled sand mounds along cutting board floor
      const PILE_BINS = 140;
      const pileH = new Float32Array(PILE_BINS);
      const pileCol = new Array(PILE_BINS).fill('#fb923c');
      const settledDots = []; // persistent speckled grains on the pile for rich visual texture

      function shadeHex(hex, factor) {
        const n = parseInt(hex.slice(1), 16);
        const r = clamp(Math.round(((n >> 16) & 255) * factor), 0, 255);
        const g = clamp(Math.round(((n >> 8) & 255) * factor), 0, 255);
        const b = clamp(Math.round((n & 255) * factor), 0, 255);
        return `rgb(${r},${g},${b})`;
      }

      function computeLayout() {
        const bw = clamp(cv.w * 0.72, 210, 340);
        const cell = bw / GW;
        const bh = cell * GH;
        const bx = (cv.w - bw) / 2 - DEPTH_X * 0.35;
        const by = clamp(cv.h * 0.28, 74, cv.h * 0.34);
        const floorY = Math.min(cv.h - 46, by + bh + 92);
        board = {
          x: clamp(bx - 28, 12, 60),
          y: clamp(by - DEPTH_Y - 26, 12, 80),
          w: Math.min(cv.w - 24, bw + DEPTH_X + 68),
          h: floorY - clamp(by - DEPTH_Y - 26, 12, 80) + 28,
          bx,
          by,
          bw,
          bh,
          cell,
          floorY,
        };
        const targetW = Math.ceil(bw + DEPTH_X + 24);
        const targetH = Math.ceil(bh + DEPTH_Y + 24);
        if (moldOff.width !== targetW || moldOff.height !== targetH) {
          moldOff.width = targetW;
          moldOff.height = targetH;
          moldDirty = true;
        }
      }

      function buildMold() {
        computeLayout();
        grid.fill(0);
        remainingCells = 0;
        const colsLen = mold.cols.length;
        for (let r = 0; r < GH; r++) {
          const ny = r / (GH - 1);
          for (let c = 0; c < GW; c++) {
            const nx = (c / (GW - 1)) * 2 - 1; // -1..1
            let inside = false;
            if (mold.shape === 'loaf') {
              const arch = 0.16 * (1 - nx * nx);
              const edgeRound = Math.abs(nx) > 0.86 ? (Math.abs(nx) - 0.86) * 2.2 : 0;
              inside = ny >= 0.14 - arch + edgeRound && Math.abs(nx) <= 0.96;
            } else if (mold.shape === 'cake') {
              // Two-tier sculpted matcha cake
              const topTier = ny >= 0.06 && ny < 0.38 && Math.abs(nx) <= 0.62;
              const botTier = ny >= 0.38 && Math.abs(nx) <= 0.94;
              inside = topTier || botTier;
            } else if (mold.shape === 'geode') {
              const rx = nx / 0.92;
              const ry = (ny - 0.98) / 0.92;
              const crag = Math.sin(nx * 9.5) * 0.04 + Math.cos(ny * 12) * 0.03;
              inside = rx * rx + ry * ry <= 0.95 + crag && ny >= 0.06;
            } else if (mold.shape === 'pyramid') {
              const halfW = 0.22 + ny * 0.74;
              inside = ny >= 0.08 && Math.abs(nx) <= halfW;
            }

            if (inside) {
              let band = 1;
              if (mold.id === 'geode') {
                const distFromCenter = Math.hypot(nx * 0.9, (ny - 0.76) * 1.15);
                if (distFromCenter > 0.74) band = 1; // basalt outer shell
                else if (distFromCenter > 0.64) band = 2; // slate inner crust
                else if (distFromCenter > 0.45) band = 3; // deep amethyst
                else if (distFromCenter > 0.28) band = 4; // bright crystal violet
                else if (distFromCenter > 0.15) band = 6; // 24k gold crystal vein!
                else band = 5; // pale quartz heart
              } else if (mold.swirl) {
                const wave = Math.sin(nx * 5.2 + ny * 4.5) * 0.18;
                band = clamp(Math.floor((ny + wave) * colsLen), 0, colsLen - 1) + 1;
              } else {
                band = clamp(Math.floor(ny * colsLen), 0, colsLen - 1) + 1;
              }
              grid[r * GW + c] = band;
              remainingCells++;
            }
          }
        }
        totalInitialCells = Math.max(1, remainingCells);
        chunks.length = 0;
        grains.length = 0;
        pileH.fill(0);
        settledDots.length = 0;
        moldDirty = true;
        api.setStatus(mold.name, slices ? `${slices} slices` : 'Drag to slice');
      }
      buildMold();

      function rebuildMoldCanvas() {
        const w = moldOff.width;
        const h = moldOff.height;
        const cell = board.cell;
        const ox = 8;
        const oy = DEPTH_Y + 8;
        moldCtx.clearRect(0, 0, w, h);

        // 1. Draw 2.5D Extruded Top & Right Side Faces first (painter's algorithm back-to-front)
        const steps = 7;
        for (let s = steps; s >= 1; s--) {
          const frac = s / steps;
          const dx = DEPTH_X * frac;
          const dy = -DEPTH_Y * frac;
          const shade = 0.88 + (1 - frac) * 0.16;
          for (let r = 0; r < GH; r++) {
            for (let c = 0; c < GW; c++) {
              const v = grid[r * GW + c];
              if (!v) continue;
              // Only draw surface boundary pixels for top/right extrusion (super fast!)
              const topEmpty = r === 0 || grid[(r - 1) * GW + c] === 0;
              const rightEmpty = c === GW - 1 || grid[r * GW + c + 1] === 0;
              if (!topEmpty && !rightEmpty && s > 1) continue;
              const baseHex = mold.cols[(v - 1) % mold.cols.length];
              // Top face is sunlit warm; right flank is softly shadowed
              const f = topEmpty ? shade * 1.08 : shade * 0.78;
              moldCtx.fillStyle = shadeHex(baseHex, f);
              moldCtx.fillRect(ox + c * cell + dx, oy + r * cell + dy, cell + 1.1, cell + 1.1);
            }
          }
        }

        // 2. Draw crisp Front Cross-Section Face with rich kinetic sand grain texture
        for (let r = 0; r < GH; r++) {
          for (let c = 0; c < GW; c++) {
            const v = grid[r * GW + c];
            if (!v) continue;
            const baseHex = mold.cols[(v - 1) % mold.cols.length];
            const hash = ((r * 73 + c * 151) & 31) / 31;
            const lightFactor = 0.92 + hash * 0.14 - (r / GH) * 0.08;
            moldCtx.fillStyle = shadeHex(baseHex, lightFactor);
            moldCtx.fillRect(ox + c * cell, oy + r * cell, cell + 0.75, cell + 0.75);

            // Micro-sparkle for Desert Geode crystals or subtle sand grit
            if (mold.sparkle && v >= 4 && ((r * 19 + c * 37) % 13 === 0)) {
              moldCtx.fillStyle = v === 6 ? 'rgba(255, 251, 210, 0.9)' : 'rgba(255, 255, 255, 0.72)';
              moldCtx.fillRect(ox + c * cell, oy + r * cell, cell * 0.7, cell * 0.7);
            } else if (((r * 11 + c * 23) & 15) === 0) {
              moldCtx.fillStyle = 'rgba(255, 255, 255, 0.16)';
              moldCtx.fillRect(ox + c * cell, oy + r * cell, cell * 0.55, cell * 0.55);
            }
          }
        }

        // Subtle rim highlight along top front edge
        moldCtx.fillStyle = 'rgba(255, 255, 255, 0.24)';
        for (let r = 0; r < GH; r++) {
          for (let c = 0; c < GW; c++) {
            if (grid[r * GW + c] > 0 && (r === 0 || grid[(r - 1) * GW + c] === 0)) {
              moldCtx.fillRect(ox + c * cell, oy + r * cell, cell + 0.5, Math.max(1.5, cell * 0.45));
            }
          }
        }

        moldDirty = false;
      }

      function spawnGrainsFromCells(cells, vxBias = 0, vyBias = 0) {
        const { bx, by, cell } = board;
        const maxSpawn = Math.min(cells.length, 160);
        const step = Math.max(1, Math.floor(cells.length / maxSpawn));
        for (let i = 0; i < cells.length; i += step) {
          const item = cells[i];
          const hex = mold.cols[(item.v - 1) % mold.cols.length];
          grains.push({
            x: bx + (item.c + Math.random()) * cell,
            y: by + (item.r + Math.random()) * cell,
            vx: vxBias + (Math.random() - 0.5) * 3.4,
            vy: vyBias - Math.random() * 1.8,
            sz: 2.3 + Math.random() * 2.5,
            col: shadeHex(hex, 0.88 + Math.random() * 0.24),
            sparkle: !!(mold.sparkle && item.v >= 4),
          });
        }
        if (grains.length > 900) grains.splice(0, grains.length - 900);
      }

      function detachComponentAsChunk(compCells, mainCx) {
        if (!compCells.length) return;
        const { bx, by, cell } = board;
        let minC = GW, maxC = 0, minR = GH, maxR = 0;
        let sumC = 0, sumR = 0;
        for (const it of compCells) {
          if (it.c < minC) minC = it.c;
          if (it.c > maxC) maxC = it.c;
          if (it.r < minR) minR = it.r;
          if (it.r > maxR) maxR = it.r;
          sumC += it.c;
          sumR += it.r;
        }
        const cw = maxC - minC + 1;
        const ch = maxR - minR + 1;

        // If tiny sliver, crumble immediately
        if (compCells.length < 18) {
          spawnGrainsFromCells(compCells, 0, -0.5);
          return;
        }

        // Rasterize the detached 2.5D slab onto its own mini sprite
        const sp = document.createElement('canvas');
        sp.width = Math.ceil(cw * cell + DEPTH_X + 6);
        sp.height = Math.ceil(ch * cell + DEPTH_Y + 6);
        const sc = sp.getContext('2d');
        const ox = 2;
        const oy = DEPTH_Y + 2;

        // Top/side extrusion
        for (let s = 4; s >= 1; s--) {
          const frac = s / 4;
          const dx = DEPTH_X * frac;
          const dy = -DEPTH_Y * frac;
          for (const it of compCells) {
            const hex = mold.cols[(it.v - 1) % mold.cols.length];
            sc.fillStyle = shadeHex(hex, 0.92 + (1 - frac) * 0.14);
            sc.fillRect(ox + (it.c - minC) * cell + dx, oy + (it.r - minR) * cell + dy, cell + 1, cell + 1);
          }
        }
        // Front face
        for (const it of compCells) {
          const hex = mold.cols[(it.v - 1) % mold.cols.length];
          const hash = ((it.r * 73 + it.c * 151) & 15) / 15;
          sc.fillStyle = shadeHex(hex, 0.9 + hash * 0.16);
          sc.fillRect(ox + (it.c - minC) * cell, oy + (it.r - minR) * cell, cell + 0.8, cell + 0.8);
        }

        const comX = bx + (sumC / compCells.length + 0.5) * cell;
        const comY = by + (sumR / compCells.length + 0.5) * cell;
        const dir = comX >= mainCx ? 1 : -1;

        chunks.push({
          sprite: sp,
          ox: comX - (bx + minC * cell - ox),
          oy: comY - (by + minR * cell - oy),
          x: comX,
          y: comY,
          vx: dir * (1.2 + Math.random() * 1.1),
          vy: -0.6,
          rot: 0,
          vrot: dir * (0.045 + Math.random() * 0.03),
          cells: compCells,
          minC,
          minR,
          comC: sumC / compCells.length,
          comR: sumR / compCells.length,
          life: 1,
          bounced: false,
        });
      }

      // Connected components detector -> detaches sliced-off slabs cleanly!
      function checkSeveredChunks() {
        const visited = new Uint8Array(GW * GH);
        const comps = [];
        const stack = new Int32Array(GW * GH);

        for (let i = 0; i < GW * GH; i++) {
          if (grid[i] === 0 || visited[i]) continue;
          let sp = 0;
          stack[sp++] = i;
          visited[i] = 1;
          const comp = [];
          let sumC = 0;
          let touchesBottom = false;
          while (sp > 0) {
            const idx = stack[--sp];
            const r = (idx / GW) | 0;
            const c = idx - r * GW;
            comp.push({ r, c, v: grid[idx] });
            sumC += c;
            if (r >= GH - 2) touchesBottom = true;
            if (c > 0 && grid[idx - 1] && !visited[idx - 1]) { visited[idx - 1] = 1; stack[sp++] = idx - 1; }
            if (c < GW - 1 && grid[idx + 1] && !visited[idx + 1]) { visited[idx + 1] = 1; stack[sp++] = idx + 1; }
            if (r > 0 && grid[idx - GW] && !visited[idx - GW]) { visited[idx - GW] = 1; stack[sp++] = idx - GW; }
            if (r < GH - 1 && grid[idx + GW] && !visited[idx + GW]) { visited[idx + GW] = 1; stack[sp++] = idx + GW; }
          }
          comps.push({ cells: comp, avgC: sumC / comp.length, touchesBottom });
        }

        if (comps.length <= 1) return false;

        // Keep the largest grounded component as main mold; detach all others as physical tipping 2.5D slabs!
        comps.sort((a, b) => {
          if (a.touchesBottom !== b.touchesBottom) return a.touchesBottom ? -1 : 1;
          return b.cells.length - a.cells.length;
        });
        const main = comps[0];
        const mainCx = board.bx + main.avgC * board.cell;
        let detachedAny = false;

        for (let k = 1; k < comps.length; k++) {
          const comp = comps[k];
          for (const it of comp.cells) {
            grid[it.r * GW + it.c] = 0;
            remainingCells--;
          }
          detachComponentAsChunk(comp.cells, mainCx);
          detachedAny = true;
        }
        if (detachedAny) {
          moldDirty = true;
          slices++;
          api.setScore(slices, `${slices} slices`);
          api.writeSave({ moldId: mold.id, tool, slices });
          api.sfx.sandThud(panOf(mainCx, cv.w));
          api.sfx.haptic(10);
        }
        return detachedAny;
      }

      let knife = {
        down: false,
        startX: 0,
        startY: 0,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        carvedCells: 0,
        phase: 0,
      };

      function getPt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function carvePoint(x, y, vx, vy) {
        const { bx, by, cell } = board;
        let cxPos = x;
        let cyPos = y;
        if (tool === 'crinkle') {
          // Wavy sinusoidal zigzag cut perpendicular to motion!
          const len = Math.hypot(vx, vy) + 0.001;
          const nx = -vy / len;
          const ny = vx / len;
          knife.phase += 0.36;
          const zig = Math.sin(knife.phase) * 7.5;
          cxPos += nx * zig;
          cyPos += ny * zig;
        }

        const gc = Math.floor((cxPos - bx) / cell);
        const gr = Math.floor((cyPos - by) / cell);
        const rad = tool === 'scoop' ? 6 : tool === 'crinkle' ? 2 : 1;
        let hit = 0;
        const removed = [];

        for (let dr = -rad; dr <= rad; dr++) {
          for (let dc = -rad; dc <= rad; dc++) {
            if (tool === 'scoop' && dr * dr + dc * dc > rad * rad) continue;
            const cc = gc + dc;
            const rr = gr + dr;
            if (cc < 0 || cc >= GW || rr < 0 || rr >= GH) continue;
            const idx = rr * GW + cc;
            const v = grid[idx];
            if (v > 0) {
              grid[idx] = 0;
              remainingCells--;
              hit++;
              removed.push({ r: rr, c: cc, v });
            }
          }
        }

        if (hit > 0) {
          moldDirty = true;
          knife.carvedCells += hit;
          const spd = clamp(Math.hypot(vx, vy) / 18, 0.25, 1);
          api.sfx.sandSlice(spd, panOf(x, cv.w));
          // Puff micro-grains right along the blade edge
          for (let i = 0; i < removed.length; i += Math.max(1, Math.floor(removed.length / 4))) {
            const it = removed[i];
            const hex = mold.cols[(it.v - 1) % mold.cols.length];
            grains.push({
              x: bx + (it.c + Math.random()) * cell,
              y: by + (it.r + Math.random()) * cell,
              vx: vx * 0.12 + (Math.random() - 0.5) * 2.5,
              vy: vy * 0.08 - 1.2 - Math.random() * 1.4,
              sz: 2.1 + Math.random() * 2.2,
              col: shadeHex(hex, 0.9 + Math.random() * 0.2),
              sparkle: !!(mold.sparkle && it.v >= 4),
            });
          }
          if (grains.length > 900) grains.splice(0, grains.length - 900);
        }
      }

      function onDown(e) {
        const p = getPt(e);
        knife = { down: true, startX: p.x, startY: p.y, x: p.x, y: p.y, vx: 0, vy: 2, carvedCells: 0, phase: 0 };
        carvePoint(p.x, p.y, 0, 2);
        if (tool === 'scoop' && knife.carvedCells > 8) {
          slices++;
          api.setScore(slices, `${slices} slices`);
          api.writeSave({ moldId: mold.id, tool, slices });
        }
      }

      function onMove(e) {
        if (!knife.down) return;
        const p = getPt(e);
        const dx = p.x - knife.x;
        const dy = p.y - knife.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1) return;
        knife.vx = dx;
        knife.vy = dy;
        const steps = Math.max(1, Math.ceil(dist / 3));
        for (let i = 1; i <= steps; i++) {
          carvePoint(knife.x + (dx * i) / steps, knife.y + (dy * i) / steps, dx, dy);
        }
        knife.x = p.x;
        knife.y = p.y;
        // Live severance check while slicing through!
        if (knife.carvedCells >= 6) {
          checkSeveredChunks();
        }
      }

      function onUp() {
        if (!knife.down) return;
        knife.down = false;
        const detached = checkSeveredChunks();
        if (!detached && knife.carvedCells > 18) {
          slices++;
          api.setScore(slices, `${slices} slices`);
          api.writeSave({ moldId: mold.id, tool, slices });
        }
        // Check if mold is nearly completely carved
        if (remainingCells < totalInitialCells * 0.08 && chunks.length === 0) {
          api.sfx.fanfare(0);
          api.juice.popup(cv.w / 2, board.by + 30, 'Mold Mastered!', '#b45309', 20);
        }
      }

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);

      api.setControls([
        {
          label: 'Chef Knife',
          active: tool === 'knife',
          radioGroup: 'sand-tool',
          onClick: () => { tool = 'knife'; api.writeSave({ moldId: mold.id, tool, slices }); },
        },
        {
          label: 'Crinkle',
          active: tool === 'crinkle',
          radioGroup: 'sand-tool',
          onClick: () => { tool = 'crinkle'; api.writeSave({ moldId: mold.id, tool, slices }); },
        },
        {
          label: 'Scoop',
          active: tool === 'scoop',
          radioGroup: 'sand-tool',
          onClick: () => { tool = 'scoop'; api.writeSave({ moldId: mold.id, tool, slices }); },
        },
        {
          label: '⚡ Crush Press',
          onClick: () => {
            // Hydraulic press crush: fractures top 20 rows into cascading chunks & grains!
            let crushed = 0;
            for (let r = 0; r < GH; r++) {
              for (let c = 0; c < GW; c++) {
                const idx = r * GW + c;
                if (grid[idx] > 0 && Math.random() < 0.34) {
                  const col = mold.cols[(grid[idx] - 1) % mold.cols.length];
                  grid[idx] = 0;
                  crushed++;
                  if (crushed % 5 === 0) {
                    grains.push({
                      x: board.bx + c * board.cell,
                      y: board.by + r * board.cell,
                      vx: (Math.random() - 0.5) * 4.2,
                      vy: -1.2 - Math.random() * 2.5,
                      sz: 2 + Math.random() * 2,
                      col,
                    });
                  }
                }
              }
            }
            if (crushed > 0) {
              remainingCells = Math.max(0, remainingCells - crushed);
              moldDirty = true;
              slices += 3;
              api.juice.shake(7, 0.85);
              api.juice.popup(cv.w * 0.5, board.by - 12, `HYDRAULIC CRUSH! -${crushed}`, '#fb923c', 16);
              api.sfx.sandCut(0.95, 0, true);
              if (cfg.haptics) api.sfx.haptic(16);
              api.setScore(slices, `${slices} slices`);
            }
          },
        },
        { sep: true },
        ...MOLDS.map((m) => ({
          label: m.name,
          color: m.dot,
          active: m.id === mold.id,
          radioGroup: 'sand-mold',
          onClick: () => {
            mold = m;
            api.writeSave({ moldId: mold.id, tool, slices });
            buildMold();
          },
        })),
        { sep: true },
        { label: 'New Mold', onClick: buildMold },
      ]);
      api.onReset(buildMold);

      function depositGrainToPile(x, col) {
        const rel = (x - board.x) / Math.max(1, board.w);
        const bin = clamp(Math.floor(rel * PILE_BINS), 2, PILE_BINS - 3);
        // Relax pile outward for smooth natural angle of repose
        let target = bin;
        if (pileH[bin - 1] + 2 < pileH[bin]) target = bin - 1;
        else if (pileH[bin + 1] + 2 < pileH[bin]) target = bin + 1;
        pileH[target] = Math.min(54, pileH[target] + 0.52);
        pileCol[target] = col;
        if (settledDots.length < 700) {
          settledDots.push({
            x: board.x + (target / PILE_BINS) * board.w + (Math.random() - 0.5) * 3,
            y: board.floorY - pileH[target] + Math.random() * Math.min(8, pileH[target]),
            sz: 2 + Math.random() * 2,
            col,
          });
        }
      }

      function shatterChunk(ch) {
        const pan = panOf(ch.x, cv.w);
        api.sfx.sandThud(pan);
        api.juice.shake(2.6, 0.8);
        const { cell } = board;
        const cos = Math.cos(ch.rot);
        const sin = Math.sin(ch.rot);
        const count = ch.cells.length;
        const target = clamp(count, 110, 190);
        const step = Math.max(1, Math.floor(count / target));
        for (let i = 0; i < count; i += step) {
          const it = ch.cells[i];
          const lx = (it.c - ch.comC) * cell;
          const ly = (it.r - ch.comR) * cell;
          const wx = ch.x + lx * cos - ly * sin;
          const wy = ch.y + lx * sin + ly * cos;
          const hex = mold.cols[(it.v - 1) % mold.cols.length];
          grains.push({
            x: wx,
            y: wy,
            vx: ch.vx * 0.5 + (Math.random() - 0.5) * 4.2,
            vy: -0.8 - Math.random() * 2.8,
            sz: 2.2 + Math.random() * 2.6,
            col: shadeHex(hex, 0.86 + Math.random() * 0.25),
            sparkle: !!(mold.sparkle && it.v >= 4),
          });
        }
        if (grains.length > 980) grains.splice(0, grains.length - 980);
      }

      let raf = 0;
      let lastTime = performance.now();

      function frame(now) {
        const dt = clamp(now - lastTime, 4, 32);
        lastTime = now;
        const step = dt / 16.67;
        api.juice.step(dt);
        computeLayout();
        if (moldDirty) rebuildMoldCanvas();

        /* --- UPDATE DETACHED 2.5D CHUNKS --- */
        const gravScale = Number(cfg.gravity) || 1;
        for (let i = chunks.length - 1; i >= 0; i--) {
          const ch = chunks[i];
          ch.vy += 0.24 * gravScale * step;
          ch.vx *= Math.pow(0.99, step);
          ch.x += ch.vx * step;
          ch.y += ch.vy * step;
          ch.rot += ch.vrot * step;
          ch.vrot *= Math.pow(1.015, step);
          // Impact cutting board floor -> shatter into cascading sand grains!
          if (ch.y + 18 >= board.floorY || Math.abs(ch.rot) > 1.05) {
            shatterChunk(ch);
            chunks.splice(i, 1);
          }
        }

        /* --- UPDATE TUMBLING MICRO-GRAINS --- */
        for (let i = grains.length - 1; i >= 0; i--) {
          const g = grains[i];
          g.vy += 0.25 * gravScale * step;
          g.vx *= Math.pow(0.985, step);
          g.x += g.vx * step;
          g.y += g.vy * step;
          const bin = clamp(Math.floor(((g.x - board.x) / Math.max(1, board.w)) * PILE_BINS), 0, PILE_BINS - 1);
          const ground = board.floorY - pileH[bin];
          if (g.y >= ground - g.sz) {
            depositGrainToPile(g.x, g.col);
            grains.splice(i, 1);
          } else if (g.y > cv.h + 20) {
            grains.splice(i, 1);
          }
        }

        /* --- RENDER WARM MAPLE STUDIO BOARD --- */
        ctx.save();
        api.juice.applyCamera(ctx);

        // Warm linen studio countertop background
        ctx.fillStyle = '#f3ece2';
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Maple cutting board shadow
        ctx.save();
        ctx.shadowColor = 'rgba(72, 48, 28, 0.24)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 10;
        roundRectPath(ctx, board.x, board.y, board.w, board.h, 22);
        ctx.fillStyle = '#d9bc92';
        ctx.fill();
        ctx.restore();

        // Maple board body
        ctx.save();
        roundRectPath(ctx, board.x, board.y, board.w, board.h, 22);
        ctx.fillStyle = mapleWood;
        ctx.fill();
        // Board chamfer lighting
        const boardRim = ctx.createLinearGradient(board.x, board.y, board.x, board.y + board.h);
        boardRim.addColorStop(0, 'rgba(255, 250, 240, 0.45)');
        boardRim.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
        boardRim.addColorStop(1, 'rgba(120, 74, 34, 0.25)');
        ctx.fillStyle = boardRim;
        ctx.fill();
        ctx.strokeStyle = 'rgba(138, 92, 48, 0.32)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Routed recessed juice groove around perimeter
        roundRectPath(ctx, board.x + 11, board.y + 11, board.w - 22, board.h - 22, 15);
        ctx.strokeStyle = 'rgba(130, 86, 44, 0.24)';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();

        // Ground contact shadow under intact sand mold
        if (remainingCells > 10) {
          ctx.save();
          ctx.beginPath();
          ctx.ellipse(board.bx + board.bw * 0.52, board.by + board.bh + 4, board.bw * 0.48, 12, 0, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(76, 48, 24, 0.22)';
          ctx.fill();
          ctx.restore();
        }

        // Draw Intact 2.5D Sculpted Mold
        ctx.drawImage(moldOff, board.bx - 8, board.by - DEPTH_Y - 8);

        // Draw Settled Sand Mounds on Cutting Board
        const binW = board.w / PILE_BINS;
        for (let b = 1; b < PILE_BINS - 1; b++) {
          const ph = pileH[b];
          if (ph <= 0.4) continue;
          ctx.fillStyle = pileCol[b];
          ctx.fillRect(board.x + b * binW, board.floorY - ph, binW + 1, ph + 2);
        }
        for (const d of settledDots) {
          ctx.fillStyle = d.col;
          ctx.fillRect(d.x, d.y, d.sz, d.sz);
        }

        // Draw Detached Tilting 2.5D Chunks
        for (const ch of chunks) {
          ctx.save();
          ctx.translate(ch.x, ch.y);
          ctx.rotate(ch.rot);
          ctx.shadowColor = 'rgba(60, 38, 18, 0.28)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 5;
          ctx.drawImage(ch.sprite, -ch.ox, -ch.oy);
          ctx.restore();
        }

        // Draw Active Tumbling Micro-Grains
        for (const g of grains) {
          ctx.fillStyle = g.col;
          ctx.fillRect(g.x, g.y, g.sz, g.sz);
          if (g.sparkle) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
            ctx.fillRect(g.x, g.y, g.sz * 0.5, g.sz * 0.5);
          }
        }

        // Live Cut Guide Line + Gleaming Steel Tool when dragging
        if (knife.down) {
          if (tool !== 'scoop') {
            ctx.save();
            ctx.setLineDash([5, 5]);
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(knife.startX, knife.startY);
            ctx.lineTo(knife.x, knife.y);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();
          }

          ctx.save();
          ctx.translate(knife.x, knife.y);
          if (tool === 'scoop') {
            // Gleaming Stainless-Steel Spherical Scoop
            ctx.rotate(-0.45);
            const sg = ctx.createRadialGradient(-4, -4, 2, 0, 0, 18);
            sg.addColorStop(0, '#ffffff');
            sg.addColorStop(0.55, '#cbd5e1');
            sg.addColorStop(1, '#64748b');
            ctx.fillStyle = sg;
            ctx.beginPath();
            ctx.arc(0, 0, 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            // Handle
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(-3.5, -48, 7, 34);
            ctx.fillStyle = '#5c4033';
            roundRectPath(ctx, -6, -86, 12, 40, 5);
            ctx.fill();
          } else {
            // Gleaming Chef Knife / Crinkle Cutter
            ctx.rotate(-0.32);
            const bg = ctx.createLinearGradient(-6, -54, 16, 12);
            bg.addColorStop(0, '#ffffff');
            bg.addColorStop(0.45, '#dbe4ee');
            bg.addColorStop(0.85, '#94a3b8');
            bg.addColorStop(1, '#64748b');
            ctx.fillStyle = bg;
            ctx.beginPath();
            if (tool === 'crinkle') {
              ctx.moveTo(-4, 12);
              for (let k = 0; k < 7; k++) {
                ctx.lineTo(k % 2 === 0 ? -9 : -2, 8 - k * 9);
              }
              ctx.lineTo(14, -52);
              ctx.lineTo(12, 8);
            } else {
              ctx.moveTo(-2, 14);
              ctx.lineTo(-6, -54);
              ctx.lineTo(14, -46);
              ctx.lineTo(10, 8);
            }
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(255,255,255,0.85)';
            ctx.lineWidth = 1;
            ctx.stroke();
            // Walnut handle with brass rivets
            ctx.fillStyle = '#4a3121';
            roundRectPath(ctx, -3, -94, 13, 44, 5);
            ctx.fill();
            ctx.fillStyle = '#e2b866';
            ctx.beginPath(); ctx.arc(3.5, -82, 2, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(3.5, -66, 2, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        // Studio mastery footer pill
        const pct = Math.round((1 - remainingCells / totalInitialCells) * 100);
        const label = `${mold.name} · ${pct}% carved · ${slices} slices`;
        ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, sans-serif';
        const lw = ctx.measureText(label).width + 24;
        roundRectPath(ctx, (cv.w - lw) / 2, cv.h - 34, lw, 24, 12);
        ctx.fillStyle = 'rgba(255, 250, 242, 0.84)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 86, 44, 0.2)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#4e3824';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cv.w / 2, cv.h - 21.5);

        api.juice.drawFX(ctx, cv.w, cv.h);
        ctx.restore();

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     3. POP-IT ARCADE — Canvas Matte Silicone Trays & 4 Playable Game Modes
     ======================================================================== */
  register('offline-popit', {
    title: 'Pop-It Arcade',
    sub: 'Zen, Whack Rush, Simon & Nim Duel',
    group: 'asmr',
    accent: '#ec4899',
    surface: 'light',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const matteGrain = api.engine.makeGrainPattern(ctx, 0.032);

      const SHAPES = [
        { id: 'sq6', name: '6×6 Square' },
        { id: 'hex', name: 'Honeycomb' },
        { id: 'sq8', name: '8×8 Giant' },
      ];

      const ROW_PALETTE = [
        { main: '#fb7185', light: '#fecdd3', dark: '#be123c' },
        { main: '#fb923c', light: '#fed7aa', dark: '#c2410c' },
        { main: '#facc15', light: '#fef08a', dark: '#a16207' },
        { main: '#4ade80', light: '#bbf7d0', dark: '#15803d' },
        { main: '#38bdf8', light: '#bae6fd', dark: '#0369a1' },
        { main: '#a78bfa', light: '#ddd6fe', dark: '#6d28d9' },
        { main: '#f472b6', light: '#fbcfe8', dark: '#9d174d' },
        { main: '#2dd4bf', light: '#99f6e4', dark: '#0f766e' },
      ];

      const PENTATONIC = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];

      let shapeId = 'sq6';
      let mode = 'zen'; // zen | rush | simon | duel
      const cfg = api.setSettings([
        { key: 'shape', label: 'Board Shape', sub: 'Silicone tray layout', type: 'select', default: 'sq6', options: [
          { value: 'sq6', label: '6×6 Square' },
          { value: 'hex', label: 'Honeycomb' },
          { value: 'sq8', label: '8×8 Giant' },
        ]},
        { key: 'rushSec', label: 'Whack Rush Timer', sub: 'Round length in Rush mode', type: 'select', default: '30', options: [
          { value: '20', label: '20s Sprint' },
          { value: '30', label: '30s Classic' },
          { value: '45', label: '45s Marathon' },
        ]},
        { key: 'pitch', label: 'Pop Pitch', sub: 'Silicone bubble tone', type: 'select', default: '1', options: [
          { value: '0.82', label: 'Deep Bass' },
          { value: '1', label: 'Classic' },
          { value: '1.22', label: 'Bright Crisp' },
        ]},
        { key: 'haptics', label: 'Pop Haptics', sub: 'Vibrate on every pop', type: 'toggle', default: true },
      ], (next, key) => {
        if (key === 'shape') {
          shapeId = next.shape;
          buildBubbles();
        }
      });
      let bubbles = []; // { id, row, col, x, y, r, pal, popped, depth, vel, glow, glowCol, targetTime, targetMax }
      let tray = { cx: 180, cy: 220, size: 300, r: 24 };
      let flipAnim = 0; // 0 = idle, >0 = 3D flipping 0..1
      let zenCount = 0;

      // Whack Rush state
      let rushTime = 30;
      let rushScore = 0;
      let rushCombo = 0;
      let rushActive = false;
      let rushSpawnCd = 0;

      // Simon Echo state
      let simonSeq = [];
      let simonStep = 0;
      let simonPhase = 'watch'; // watch | input | fail
      let simonRound = 0;

      // Last Pop Duel (Nim) state
      let duelTurn = 'player'; // player | ai | over
      let duelSelectedRow = -1;
      let duelTurnCols = []; // sorted col indices popped this turn
      let duelMsg = 'Pop 1–3 adjacent in one row';
      let duelWins = 0;
      let passBtnRect = { x: 0, y: 0, w: 0, h: 0, visible: false };

      const timers = new Set();
      function safeTimeout(fn, ms) {
        const id = setTimeout(() => {
          timers.delete(id);
          fn();
        }, ms);
        timers.add(id);
        return id;
      }
      function clearTimers() {
        timers.forEach((id) => clearTimeout(id));
        timers.clear();
      }

      function buildBubbles() {
        const prevStates = bubbles.map((b) => b.popped);
        const padTop = 58;
        const padBot = 74;
        const availW = cv.w - 30;
        const availH = cv.h - padTop - padBot;
        const size = clamp(Math.min(availW, availH), 210, 380);
        const cx = cv.w / 2;
        const cy = padTop + availH / 2;
        tray = { cx, cy, size, r: shapeId === 'hex' ? size * 0.5 : 30 };

        const next = [];
        let id = 0;
        if (shapeId === 'hex') {
          // 37 bubbles in 7 honeycomb rows: [4, 5, 6, 7, 6, 5, 4]
          const counts = [4, 5, 6, 7, 6, 5, 4];
          const spacing = (size * 0.82) / 7;
          const rowH = spacing * 0.87;
          const r = spacing * 0.43;
          const startY = cy - ((counts.length - 1) * rowH) / 2;
          for (let row = 0; row < counts.length; row++) {
            const cnt = counts[row];
            const startX = cx - ((cnt - 1) * spacing) / 2;
            const pal = ROW_PALETTE[row % ROW_PALETTE.length];
            for (let col = 0; col < cnt; col++) {
              const wasPop = prevStates.length === 37 ? prevStates[id] : false;
              next.push({
                id,
                row,
                col,
                x: startX + col * spacing,
                y: startY + row * rowH,
                r,
                pal,
                popped: wasPop,
                depth: wasPop ? 1 : 0,
                vel: 0,
                glow: 0,
                glowCol: '#ffffff',
                targetTime: 0,
                targetMax: 2.2,
              });
              id++;
            }
          }
        } else {
          const dim = shapeId === 'sq8' ? 8 : 6;
          const pad = size * 0.075;
          const inner = size - pad * 2;
          const cell = inner / dim;
          const r = cell * 0.415;
          const startX = cx - inner / 2 + cell / 2;
          const startY = cy - inner / 2 + cell / 2;
          for (let row = 0; row < dim; row++) {
            const pal = ROW_PALETTE[row % ROW_PALETTE.length];
            for (let col = 0; col < dim; col++) {
              const wasPop = prevStates.length === dim * dim ? prevStates[id] : false;
              next.push({
                id,
                row,
                col,
                x: startX + col * cell,
                y: startY + row * cell,
                r,
                pal,
                popped: wasPop,
                depth: wasPop ? 1 : 0,
                vel: 0,
                glow: 0,
                glowCol: '#ffffff',
                targetTime: 0,
                targetMax: 2.2,
              });
              id++;
            }
          }
        }
        bubbles = next;
      }

      function resetBoardBubbles() {
        for (const b of bubbles) {
          b.popped = false;
          b.depth = 0;
          b.vel = 0;
          b.glow = 0;
          b.targetTime = 0;
        }
      }

      function triggerFlipReset(silent = false) {
        if (flipAnim > 0) return;
        flipAnim = 0.001;
        if (!silent) api.sfx.fanfare(0);
        safeTimeout(() => {
          resetBoardBubbles();
          if (!silent) api.sfx.siliconePop(1.25, 0, true);
        }, 210);
      }

      function popBubble(b, pitchOverride, silent = false) {
        if (b.popped) return;
        b.popped = true;
        b.vel = 0.24;
        const pan = panOf(b.x, cv.w);
        if (!silent) {
          const pitch = pitchOverride || 0.8 + b.col * 0.07 + b.row * 0.035;
          api.sfx.siliconePop(pitch, pan, false);
        }
        api.juice.burst(b.x, b.y, [b.pal.light, '#ffffff', b.pal.main], 7, { speed: 2.8, grav: 0.08, size: 3.2, decay: 0.045 });
      }

      /* --- MODE CONTROLLERS --- */
      function startSimonRound() {
        simonPhase = 'watch';
        simonStep = 0;
        resetBoardBubbles();
        const nextIdx = Math.floor(Math.random() * bubbles.length);
        simonSeq.push(nextIdx);
        simonRound = simonSeq.length;
        api.setStatus(`Simon · Lvl ${simonRound}`, 'Watch the melody');

        simonSeq.forEach((idx, i) => {
          safeTimeout(() => {
            const b = bubbles[idx];
            if (!b) return;
            b.glow = 1;
            b.glowCol = '#fef08a';
            b.vel = 0.16;
            const midi = PENTATONIC[(b.row * 2 + b.col) % PENTATONIC.length];
            api.sfx.playInstrument(midi, { patch: 'marimba', dur: 0.34, vol: 0.2, pan: panOf(b.x, cv.w) });
            api.juice.burst(b.x, b.y, ['#fef08a', b.pal.light], 8, { speed: 2.5, grav: 0.04, size: 3 });
          }, 480 + i * 480);
        });

        safeTimeout(() => {
          simonPhase = 'input';
          api.setStatus(`Simon · Lvl ${simonRound}`, 'Repeat sequence!');
        }, 520 + simonSeq.length * 480);
      }

      function getRowSegments(rowBubbles) {
        const segs = [];
        let cur = [];
        for (const b of rowBubbles) {
          if (!b.popped) cur.push(b);
          else if (cur.length) { segs.push(cur); cur = []; }
        }
        if (cur.length) segs.push(cur);
        return segs;
      }

      function runAiDuelTurn() {
        duelTurn = 'ai';
        duelSelectedRow = -1;
        duelTurnCols = [];
        duelMsg = 'Studio AI is thinking...';
        api.setStatus('Last Pop Duel', 'AI turn');

        // Gather all contiguous unpopped segments across rows
        const rowsMap = new Map();
        for (const b of bubbles) {
          if (!rowsMap.has(b.row)) rowsMap.set(b.row, []);
          rowsMap.get(b.row).push(b);
        }
        const allSegs = [];
        let totalLeft = 0;
        rowsMap.forEach((arr) => {
          arr.sort((a, b) => a.col - b.col);
          for (const seg of getRowSegments(arr)) {
            allSegs.push(seg);
            totalLeft += seg.length;
          }
        });

        if (totalLeft === 0) return;

        // Smart Misère Nim AI (pop 1..3 adjacent bubbles, avoid taking the last bubble!)
        let chosen = null;
        if (totalLeft <= 4 && allSegs.length === 1 && totalLeft > 1) {
          // Leave exactly 1 bubble so player is forced to pop the last!
          chosen = allSegs[0].slice(0, totalLeft - 1);
        } else {
          // Try finding a move that leaves Nim-sum == 0 (for multi-heap) or odd number of size-1 heaps
          const grundy = (n) => n % 4;
          let xorAll = 0;
          for (const s of allSegs) xorAll ^= grundy(s.length);

          // Special endgame: only one segment > 1 left
          const bigSegs = allSegs.filter((s) => s.length > 1);
          const onesCount = allSegs.length - bigSegs.length;
          if (bigSegs.length === 1 && bigSegs[0].length <= 4) {
            const targetSize = onesCount % 2 === 0 ? 1 : 0;
            const take = bigSegs[0].length - targetSize;
            if (take >= 1 && take <= 3) chosen = bigSegs[0].slice(0, take);
          }

          if (!chosen && xorAll !== 0) {
            // Look for a 1..3 take from either end of any segment that zeros xorAll
            for (const seg of allSegs) {
              const g = grundy(seg.length);
              const want = g ^ xorAll;
              for (let take = 1; take <= Math.min(3, seg.length); take++) {
                if (grundy(seg.length - take) === want) {
                  chosen = seg.slice(0, take);
                  break;
                }
              }
              if (chosen) break;
            }
          }

          if (!chosen) {
            // Pick from the largest segment, taking 1..2 (avoiding taking the last if possible)
            allSegs.sort((a, b) => b.length - a.length);
            const s = allSegs[0];
            const take = s.length === 1 ? 1 : Math.min(s.length - 1, 1 + Math.floor(Math.random() * 2));
            chosen = s.slice(0, Math.max(1, take));
          }
        }

        chosen.forEach((b, idx) => {
          safeTimeout(() => {
            b.glow = 1;
            b.glowCol = '#fb923c';
            popBubble(b, 0.72 + idx * 0.09);
            const left = bubbles.filter((x) => !x.popped).length;
            if (idx === chosen.length - 1) {
              if (left === 0) {
                // AI popped the last bubble -> Player wins!
                duelTurn = 'over';
                duelWins++;
                duelMsg = 'AI popped the last one — You Win! Tap to rematch';
                api.setScore(duelWins, `${duelWins} Duel Wins`);
                api.sfx.fanfare(1);
                api.juice.popup(tray.cx, tray.cy, 'YOU WIN!', '#15803d', 24);
              } else {
                duelTurn = 'player';
                duelMsg = `Your turn · ${left} left (pop 1–3 adjacent)`;
                api.setStatus('Last Pop Duel', `${left} left`);
              }
            }
          }, 420 + idx * 240);
        });
      }

      function finishPlayerDuelTurn() {
        if (duelTurn !== 'player' || duelTurnCols.length === 0) return;
        const left = bubbles.filter((b) => !b.popped).length;
        if (left === 0) {
          duelTurn = 'over';
          duelMsg = 'You popped the last bubble! Tap to rematch';
          api.sfx.fail();
          api.juice.popup(tray.cx, tray.cy, 'AI WINS!', '#be123c', 22);
          return;
        }
        runAiDuelTurn();
      }

      function startMode(nextMode) {
        clearTimers();
        mode = nextMode;
        flipAnim = 0;
        buildBubbles();
        resetBoardBubbles();
        duelSelectedRow = -1;
        duelTurnCols = [];

        if (mode === 'zen') {
          api.setStatus('Zen Pop', zenCount ? `${zenCount} pops` : 'Swipe across!');
        } else if (mode === 'rush') {
          rushTime = Number(cfg.rushSec) || 30;
          rushScore = 0;
          rushCombo = 0;
          rushActive = true;
          rushSpawnCd = 0.25;
          api.setStatus('0 · 30s', 'Hit lit targets!');
        } else if (mode === 'simon') {
          simonSeq = [];
          simonRound = 0;
          startSimonRound();
        } else if (mode === 'duel') {
          duelTurn = 'player';
          duelMsg = 'Pop 1–3 adjacent in one row · Avoid last!';
          api.setStatus('Last Pop Duel', `${bubbles.length} left`);
        }
      }

      function handleBubbleHit(b, isTap) {
        if (flipAnim > 0) return;

        if (mode === 'zen') {
          if (b.popped) return;
          popBubble(b);
          zenCount++;
          api.setScore(zenCount, `${zenCount} pops`);
          if (bubbles.every((x) => x.popped)) {
            safeTimeout(() => triggerFlipReset(false), 200);
          }
        } else if (mode === 'rush') {
          if (!rushActive) {
            if (isTap) startMode('rush');
            return;
          }
          if (b.targetTime > 0) {
            b.targetTime = 0;
            b.glow = 1;
            b.glowCol = '#4ade80';
            b.vel = 0.28;
            rushCombo++;
            const pts = 10 * Math.min(5, Math.max(1, Math.floor(1 + rushCombo / 3)));
            rushScore += pts;
            const pan = panOf(b.x, cv.w);
            api.sfx.siliconePop(0.95 + Math.min(0.7, rushCombo * 0.05), pan, false);
            api.sfx.playInstrument(PENTATONIC[rushCombo % PENTATONIC.length], { patch: 'marimba', dur: 0.18, vol: 0.14, pan });
            api.juice.burst(b.x, b.y, [b.pal.main, '#fef08a', '#ffffff'], 12, { speed: 4.2, grav: 0.1, size: 3.8 });
            api.juice.popup(b.x, b.y - 12, `+${pts}${rushCombo >= 3 ? ` ×${Math.min(5, Math.floor(1 + rushCombo / 3))}` : ''}`, '#b45309', 15);
            api.setScore(rushScore, `${rushScore} · ${Math.ceil(rushTime)}s`);
          } else if (isTap) {
            rushCombo = 0;
            b.vel = 0.1;
            api.sfx.woodClack(0.75, panOf(b.x, cv.w));
          }
        } else if (mode === 'simon') {
          if (simonPhase === 'fail') {
            if (isTap) startMode('simon');
            return;
          }
          if (simonPhase !== 'input' || !isTap) return;
          const expected = simonSeq[simonStep];
          if (b.id === expected) {
            b.glow = 1;
            b.glowCol = '#fef08a';
            popBubble(b, 1.0, true);
            const midi = PENTATONIC[(b.row * 2 + b.col) % PENTATONIC.length];
            api.sfx.playInstrument(midi, { patch: 'marimba', dur: 0.3, vol: 0.2, pan: panOf(b.x, cv.w) });
            simonStep++;
            if (simonStep >= simonSeq.length) {
              simonPhase = 'watch';
              api.setScore(simonRound, `Simon Lvl ${simonRound}`);
              api.juice.popup(tray.cx, tray.cy - tray.size * 0.38, `Level ${simonRound} Clear!`, '#0f766e', 18);
              safeTimeout(() => {
                triggerFlipReset(true);
                safeTimeout(startSimonRound, 460);
              }, 260);
            }
          } else {
            simonPhase = 'fail';
            const right = bubbles[expected];
            if (right) { right.glow = 1.6; right.glowCol = '#ef4444'; }
            api.sfx.fail();
            api.juice.shake(5, 0.84);
            api.juice.popup(tray.cx, tray.cy, `Reached Lvl ${simonRound}`, '#be123c', 20);
            api.setStatus(`Simon · Lvl ${simonRound}`, 'Tap tray to retry');
          }
        } else if (mode === 'duel') {
          if (duelTurn === 'over') {
            if (isTap) startMode('duel');
            return;
          }
          if (duelTurn !== 'player' || b.popped) return;
          if (duelTurnCols.length >= 3) return;
          if (duelSelectedRow !== -1 && b.row !== duelSelectedRow) {
            if (isTap) api.sfx.woodClack(0.7, panOf(b.x, cv.w));
            return;
          }
          if (duelTurnCols.length > 0) {
            const minC = Math.min(...duelTurnCols);
            const maxC = Math.max(...duelTurnCols);
            if (b.col !== minC - 1 && b.col !== maxC + 1) {
              if (isTap) api.sfx.woodClack(0.7, panOf(b.x, cv.w));
              return;
            }
          }
          duelSelectedRow = b.row;
          duelTurnCols.push(b.col);
          popBubble(b);
          const left = bubbles.filter((x) => !x.popped).length;
          if (left === 0) {
            finishPlayerDuelTurn();
          } else if (duelTurnCols.length === 3) {
            duelMsg = '3 popped — passing turn...';
            safeTimeout(finishPlayerDuelTurn, 260);
          } else {
            duelMsg = `${duelTurnCols.length}/3 popped · Pop adjacent or Pass Turn`;
          }
        }
      }

      let pointerDown = false;
      function getPt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function findBubble(x, y) {
        for (const b of bubbles) {
          if (Math.hypot(b.x - x, b.y - y) <= b.r * 1.06) return b;
        }
        return null;
      }

      function onDown(e) {
        const p = getPt(e);
        pointerDown = true;

        // Check Pass Turn button in Last Pop Duel
        if (passBtnRect.visible &&
          p.x >= passBtnRect.x && p.x <= passBtnRect.x + passBtnRect.w &&
          p.y >= passBtnRect.y && p.y <= passBtnRect.y + passBtnRect.h) {
          api.sfx.click();
          finishPlayerDuelTurn();
          return;
        }

        const hit = findBubble(p.x, p.y);
        if (hit) {
          handleBubbleHit(hit, true);
        } else if ((mode === 'rush' && !rushActive) || (mode === 'simon' && simonPhase === 'fail') || (mode === 'duel' && duelTurn === 'over')) {
          startMode(mode);
        }
      }

      function onMove(e) {
        if (!pointerDown) return;
        if (mode === 'simon') return; // Simon uses crisp single taps
        const p = getPt(e);
        const hit = findBubble(p.x, p.y);
        if (hit) handleBubbleHit(hit, false);
      }

      function onUp() {
        pointerDown = false;
      }

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);

      api.setControls([
        { label: 'Zen Pop', active: true, radioGroup: 'pop-mode', onClick: () => startMode('zen') },
        { label: 'Whack Rush', radioGroup: 'pop-mode', onClick: () => startMode('rush') },
        { label: 'Simon Echo', radioGroup: 'pop-mode', onClick: () => startMode('simon') },
        { label: 'Last Pop Duel', radioGroup: 'pop-mode', onClick: () => startMode('duel') },
        { sep: true },
        ...SHAPES.map((s) => ({
          label: s.name,
          active: s.id === shapeId,
          radioGroup: 'pop-shape',
          onClick: () => {
            shapeId = s.id;
            startMode(mode);
          },
        })),
        { sep: true },
        { label: 'Flip Tray', onClick: () => { if (mode === 'zen') triggerFlipReset(false); else startMode(mode); } },
      ]);
      api.onReset(() => startMode(mode));

      startMode('zen');

      function drawHexTrayPath(cx, cy, radius) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 6;
          const vx = cx + Math.cos(a) * radius;
          const vy = cy + Math.sin(a) * radius;
          if (i === 0) ctx.moveTo(vx, vy);
          else ctx.lineTo(vx, vy);
        }
        ctx.closePath();
      }

      let raf = 0;
      let lastTime = performance.now();

      function frame(now) {
        const dt = clamp(now - lastTime, 4, 32);
        lastTime = now;
        const dtSec = dt / 1000;
        const step = dt / 16.67;
        api.juice.step(dt);

        // Keep layout synced with resize
        const expectedSize = clamp(Math.min(cv.w - 30, cv.h - 132), 210, 380);
        if (Math.abs(expectedSize - tray.size) > 2 || Math.abs(cv.w / 2 - tray.cx) > 2) {
          buildBubbles();
        }

        // 3D flip animation
        if (flipAnim > 0) {
          flipAnim += dtSec * 2.3;
          if (flipAnim >= 1) flipAnim = 0;
        }

        // Whack Rush gameplay loop
        if (mode === 'rush' && rushActive) {
          rushTime -= dtSec;
          if (rushTime <= 0) {
            rushTime = 0;
            rushActive = false;
            for (const b of bubbles) b.targetTime = 0;
            api.setScore(rushScore, `Done: ${rushScore}`);
            api.sfx.fanfare(1);
            api.juice.popup(tray.cx, tray.cy, `Score ${rushScore}!`, '#be185d', 24);
          } else {
            rushSpawnCd -= dtSec;
            const activeTargets = bubbles.filter((b) => b.targetTime > 0).length;
            const wantTargets = rushTime < 10 ? 3 : 2;
            if (rushSpawnCd <= 0 && activeTargets < wantTargets) {
              const pool = bubbles.filter((b) => b.targetTime <= 0);
              if (pool.length) {
                const pick = pool[Math.floor(Math.random() * pool.length)];
                pick.targetMax = clamp(2.1 - rushCombo * 0.04, 1.15, 2.1);
                pick.targetTime = pick.targetMax;
              }
              rushSpawnCd = 0.28;
            }
            for (const b of bubbles) {
              if (b.targetTime > 0) {
                b.targetTime -= dtSec;
                if (b.targetTime <= 0) {
                  b.targetTime = 0;
                  rushCombo = 0;
                }
              }
            }
            api.setStatus(`${rushScore} · ${Math.ceil(rushTime)}s`, rushCombo >= 2 ? `Combo ×${rushCombo}` : `Best ${api.getBest()}`);
          }
        }

        // Spring physics per silicone bubble
        for (const b of bubbles) {
          const target = b.popped ? 1 : 0;
          b.vel += (target - b.depth) * 0.26 * step;
          b.vel *= Math.pow(0.68, step);
          b.depth = clamp(b.depth + b.vel * step, -0.25, 1.25);
          if (b.glow > 0) b.glow = Math.max(0, b.glow - 0.045 * step);
        }

        /* --- RENDER COZY PASTEL STUDIO DESK --- */
        ctx.save();
        api.juice.applyCamera(ctx);

        const bg = ctx.createLinearGradient(0, 0, cv.w, cv.h);
        bg.addColorStop(0, '#faf4ee');
        bg.addColorStop(0.55, '#f5ebe2');
        bg.addColorStop(1, '#ede1d6');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Soft studio sunlit diagonal band
        ctx.save();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(cv.w * 0.55, 0);
        ctx.lineTo(cv.w * 0.15, cv.h);
        ctx.lineTo(0, cv.h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Top Mode Banner
        const topText =
          mode === 'zen'
            ? 'Swipe across rows to chain-pop'
            : mode === 'rush'
            ? rushActive
              ? `WHACK RUSH · ${Math.ceil(rushTime)}s · Combo ×${Math.max(1, rushCombo)}`
              : `Time's Up! Score ${rushScore} — Tap to play again`
            : mode === 'simon'
            ? simonPhase === 'watch'
              ? `Simon Echo · Level ${simonRound} — Listen & Watch`
              : simonPhase === 'input'
              ? `Repeat ${simonStep}/${simonSeq.length}`
              : `Missed! Reached Level ${simonRound} — Tap to retry`
            : duelMsg;

        ctx.font = '600 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
        const bw = Math.min(cv.w - 24, ctx.measureText(topText).width + 28);
        roundRectPath(ctx, (cv.w - bw) / 2, 14, bw, 28, 14);
        ctx.fillStyle = 'rgba(255, 252, 248, 0.86)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(140, 118, 102, 0.18)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#3d312a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(topText, cv.w / 2, 28.5);

        /* --- RENDER SCULPTED MATTE SILICONE TRAY (WITH 3D FLIP) --- */
        const scaleX = flipAnim > 0 ? Math.max(0.06, Math.abs(Math.cos(flipAnim * Math.PI))) : 1;

        ctx.save();
        ctx.translate(tray.cx, tray.cy);
        ctx.scale(scaleX, 1);
        ctx.translate(-tray.cx, -tray.cy);

        // Grounded tray shadow
        ctx.save();
        ctx.shadowColor = 'rgba(78, 56, 46, 0.24)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetY = 10;
        if (shapeId === 'hex') drawHexTrayPath(tray.cx, tray.cy, tray.size * 0.52);
        else roundRectPath(ctx, tray.cx - tray.size / 2, tray.cy - tray.size / 2, tray.size, tray.size, 32);
        ctx.fillStyle = '#e7dad0';
        ctx.fill();
        ctx.restore();

        // Outer sculpted silicone rim
        if (shapeId === 'hex') drawHexTrayPath(tray.cx, tray.cy, tray.size * 0.52);
        else roundRectPath(ctx, tray.cx - tray.size / 2, tray.cy - tray.size / 2, tray.size, tray.size, 32);
        const trayGrad = ctx.createLinearGradient(tray.cx - tray.size / 2, tray.cy - tray.size / 2, tray.cx + tray.size / 2, tray.cy + tray.size / 2);
        trayGrad.addColorStop(0, '#fff9f5');
        trayGrad.addColorStop(0.5, '#f2e8e1');
        trayGrad.addColorStop(1, '#dfd1c7');
        ctx.fillStyle = trayGrad;
        ctx.fill();
        if (matteGrain) {
          ctx.save();
          ctx.clip();
          ctx.fillStyle = matteGrain;
          ctx.fillRect(tray.cx - tray.size, tray.cy - tray.size, tray.size * 2, tray.size * 2);
          ctx.restore();
        }
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.stroke();

        // Inner recessed silicone tray lip
        if (shapeId === 'hex') drawHexTrayPath(tray.cx, tray.cy, tray.size * 0.485);
        else roundRectPath(ctx, tray.cx - tray.size / 2 + 9, tray.cy - tray.size / 2 + 9, tray.size - 18, tray.size - 18, 25);
        ctx.strokeStyle = 'rgba(130, 106, 94, 0.2)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw Each 3D Silicone Bubble
        for (const b of bubbles) {
          const d = clamp(b.depth, 0, 1);
          const squash = 1 - Math.abs(b.vel) * 0.35;
          const br = b.r * squash;

          // Silicone socket ring
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.r * 1.07, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(120, 98, 86, 0.16)';
          ctx.fill();

          if (d < 0.5) {
            // CONVEX UNPOPPED DOME
            const k = 1 - d * 2;
            // Lower cast shadow
            ctx.beginPath();
            ctx.arc(b.x + 1.5, b.y + 3 * k, br, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(62, 38, 28, 0.22)';
            ctx.fill();

            const g = ctx.createRadialGradient(
              b.x - br * 0.32,
              b.y - br * 0.34,
              br * 0.08,
              b.x,
              b.y,
              br * 1.05
            );
            g.addColorStop(0, b.pal.light);
            g.addColorStop(0.45, b.pal.main);
            g.addColorStop(1, b.pal.dark);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(b.x, b.y, br, 0, Math.PI * 2);
            ctx.fill();

            // Specular silicone highlight crescent
            ctx.beginPath();
            ctx.ellipse(b.x - br * 0.28, b.y - br * 0.3, br * 0.36, br * 0.18, -0.65, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(255, 255, 255, ${(0.55 * k).toFixed(3)})`;
            ctx.fill();
          } else {
            // CONCAVE POPPED RECESS
            const k = (d - 0.5) * 2;
            const ir = br * (0.94 - 0.05 * k);
            const g = ctx.createRadialGradient(
              b.x + ir * 0.28,
              b.y + ir * 0.28,
              ir * 0.05,
              b.x,
              b.y,
              ir * 1.08
            );
            g.addColorStop(0, b.pal.main);
            g.addColorStop(0.55, b.pal.dark);
            g.addColorStop(1, '#26181c');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(b.x, b.y, ir, 0, Math.PI * 2);
            ctx.fill();

            // Concave bottom-right rim bounce light
            ctx.beginPath();
            ctx.arc(b.x, b.y, ir * 0.86, 0.2, 1.35);
            ctx.strokeStyle = `rgba(255, 255, 255, ${(0.34 * k).toFixed(3)})`;
            ctx.lineWidth = 2;
            ctx.lineCap = 'round';
            ctx.stroke();
          }

          // Whack Rush glowing target ring
          if (b.targetTime > 0) {
            const frac = clamp(b.targetTime / b.targetMax, 0, 1);
            ctx.save();
            ctx.beginPath();
            ctx.arc(b.x, b.y, br * 0.92, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(255, 253, 224, 0.58)';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(b.x, b.y, br * (0.65 + frac * 0.52), 0, Math.PI * 2);
            ctx.strokeStyle = frac < 0.35 ? '#ef4444' : '#ffffff';
            ctx.lineWidth = 3.2;
            ctx.stroke();
            ctx.restore();
          }

          // Simon / Feedback Glow
          if (b.glow > 0.01) {
            ctx.save();
            ctx.globalAlpha = clamp(b.glow * 0.72, 0, 0.82);
            ctx.beginPath();
            ctx.arc(b.x, b.y, br * 1.04, 0, Math.PI * 2);
            ctx.fillStyle = b.glowCol;
            ctx.fill();
            ctx.restore();
          }
        }

        ctx.restore(); // end 3D flip transform

        // Floating Pass Turn Button in Last Pop Duel when player popped 1 or 2
        if (mode === 'duel' && duelTurn === 'player' && duelTurnCols.length > 0) {
          const btnW = 166;
          const btnH = 38;
          const bx = (cv.w - btnW) / 2;
          const by = Math.min(cv.h - 48, tray.cy + tray.size * 0.54 + 14);
          passBtnRect = { x: bx, y: by, w: btnW, h: btnH, visible: true };
          roundRectPath(ctx, bx, by, btnW, btnH, 19);
          ctx.fillStyle = '#1b1917';
          ctx.fill();
          ctx.fillStyle = '#faf8f5';
          ctx.font = '700 13.5px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(`End Turn (${duelTurnCols.length} popped) →`, bx + btnW / 2, by + btnH / 2 + 0.5);
        } else {
          passBtnRect.visible = false;
        }

        api.juice.drawFX(ctx, cv.w, cv.h);
        ctx.restore();

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        clearTimers();
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     4. SOAP CARVING STUDIO — Live Coiling 3D Spiral Ribbons & Glossy Cube Pops
     ======================================================================== */
  register('offline-soap', {
    title: 'Soap Carving Studio',
    sub: '3D spiral ribbons & crispy cube pops',
    group: 'asmr',
    accent: '#a855f7',
    surface: 'light',
    mount(api) {
      const cv = api.createCanvas();
      const { canvas, ctx } = cv;
      const ceramic = makeCeramicPattern(ctx);

      const BARS = [
        {
          id: 'lavender',
          name: 'Lavender Quartz',
          dot: '#c084fc',
          stamp: 'LAVANDE',
          layers: ['#f5ecff', '#e4ccff', '#c697fc', '#9d5ce6', '#6b21a8'],
          side: '#b789ec',
          bottom: '#8c55c7',
          mica: true,
        },
        {
          id: 'honey',
          name: 'Honeycomb Amber',
          dot: '#f59e0b',
          stamp: 'MIEL',
          layers: ['#fef3c7', '#fde088', '#f6b843', '#d97706', '#92400e'],
          side: '#dfa02d',
          bottom: '#b46910',
          honeycomb: true,
        },
        {
          id: 'rose',
          name: 'Rose Marble',
          dot: '#f43f5e',
          stamp: 'ROSÉE',
          layers: ['#fff0f3', '#fecdd6', '#fb8da4', '#e14d72', '#9f1239'],
          side: '#e37792',
          bottom: '#b84262',
          marble: true,
        },
        {
          id: 'ocean',
          name: 'Ocean Glass',
          dot: '#06b6d4',
          stamp: 'MARIN',
          layers: ['#e6fbfd', '#a5f0f7', '#53d3e3', '#0ea5c6', '#155e75'],
          side: '#3eb8cb',
          bottom: '#14849c',
          glass: true,
        },
        {
          id: 'onyx',
          name: 'Gold Foil Onyx',
          dot: '#fbbf24',
          stamp: 'ONYX',
          layers: ['#27272a', '#3f3f46', '#52525b', '#d97706', '#facc15'],
          side: '#3f3f46',
          bottom: '#18181b',
          mica: true,
        },
        {
          id: 'matcha',
          name: 'Matcha Swirl',
          dot: '#4ade80',
          stamp: 'MATCHA',
          layers: ['#ecfdf5', '#bbf7d0', '#4ade80', '#16a34a', '#166534'],
          side: '#4ade80',
          bottom: '#15803d',
          marble: true,
        },
      ];

      const save = api.loadSave({ barId: 'lavender', mode: 'ribbon', count: 0 });
      let bar = BARS.find((b) => b.id === save.barId) || BARS[0];
      let mode = save.mode || 'ribbon'; // ribbon | cube
      let carvedCount = save.count || 0;
      const cfg = api.setSettings([
        { key: 'gravity', label: 'Curl Gravity', sub: 'Ribbon & cube drop speed', type: 'select', default: '1', options: [
          { value: '0.55', label: 'Slow Float' },
          { value: '1', label: 'Realistic' },
          { value: '1.45', label: 'Snappy Crisp' },
        ]},
        { key: 'haptics', label: 'Carve Haptics', sub: 'Vibrate while peeling & popping', type: 'toggle', default: true },
      ]);

      const COLS = 30;
      const ROWS = 42;
      const MAX_DEPTH = 4;
      let depths = new Uint8Array(COLS * ROWS);
      // For Cube Pop mode: 6x9 crisp 3D soap cube blocks across the bar!
      const CUBE_COLS = 6;
      const CUBE_ROWS = 9;
      let cubeState = new Uint8Array(CUBE_COLS * CUBE_ROWS); // 0 = unscored, 1 = scored ready-to-pop, 2 = popped away!
      let scoreBtnRect = { x: 0, y: 0, w: 0, h: 0, visible: false };

      let rect = { x: 0, y: 0, w: 220, h: 320, cw: 7, ch: 7 };
      const soapOff = document.createElement('canvas');
      const soapCtx = soapOff.getContext('2d');
      let soapDirty = true;

      // Live coiling 3D spiral ribbon attached to blade while dragging
      let liveRibbon = null; // { x, y, angle, length, color, highlight, sideCol }
      const detachedRibbons = [];
      const flyingCubes = [];
      const settledShavings = [];

      function calcRect() {
        const bw = clamp(cv.w * 0.62, 190, 260);
        const bh = clamp(cv.h * 0.62, 260, 360);
        rect = {
          x: (cv.w - bw) / 2 - 4,
          y: (cv.h - bh) / 2 - 4,
          w: bw,
          h: bh,
          cw: bw / COLS,
          ch: bh / ROWS,
        };
        const tw = Math.ceil(bw + 28);
        const th = Math.ceil(bh + 28);
        if (soapOff.width !== tw || soapOff.height !== th) {
          soapOff.width = tw;
          soapOff.height = th;
          soapDirty = true;
        }
      }

      function newBar() {
        calcRect();
        depths.fill(MAX_DEPTH);
        cubeState.fill(0);
        liveRibbon = null;
        detachedRibbons.length = 0;
        flyingCubes.length = 0;
        settledShavings.length = 0;
        soapDirty = true;
        api.setStatus(
          bar.name,
          mode === 'ribbon' ? 'Drag blade to peel ribbons' : 'Drag to score grid, then slice!'
        );
      }
      newBar();

      function scoreWholeBar() {
        let changed = 0;
        for (let i = 0; i < cubeState.length; i++) {
          if (cubeState[i] === 0) {
            cubeState[i] = 1;
            changed++;
          }
        }
        if (changed > 0) {
          soapDirty = true;
          api.sfx.soapPeel(0.8, 0, false);
          api.sfx.woodClack(1.3, 0);
          api.juice.popup(cv.w / 2, rect.y + 30, 'Grid Scored! Now Slice!', '#6b21a8', 16);
          api.setStatus(bar.name, 'Swipe blade to pop cubes!');
        }
      }

      function rebuildSoapCanvas() {
        const { w, h, cw, ch } = rect;
        const ox = 8;
        const oy = 8;
        soapCtx.clearRect(0, 0, soapOff.width, soapOff.height);

        // 3D Extruded Bar Thickness (right & bottom beveled sides)
        const thickX = 11;
        const thickY = 14;
        soapCtx.save();
        roundRectPath(soapCtx, ox + thickX, oy + thickY, w, h, 22);
        soapCtx.fillStyle = bar.bottom;
        soapCtx.fill();
        roundRectPath(soapCtx, ox + thickX * 0.55, oy + thickY * 0.55, w, h, 22);
        soapCtx.fillStyle = bar.side;
        soapCtx.fill();
        soapCtx.restore();

        // Clip rounded artisan soap bar shape
        soapCtx.save();
        roundRectPath(soapCtx, ox, oy, w, h, 22);
        soapCtx.clip();

        // Recessed base ceramic/core bed under completely carved cells
        soapCtx.fillStyle = bar.layers[4];
        soapCtx.fillRect(ox, oy, w, h);

        // Render depth layers with real 3D bevel edge lighting between adjacent depths!
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const d = depths[r * COLS + c];
            const layerIdx = MAX_DEPTH - d;
            const px = ox + c * cw;
            const py = oy + r * ch;
            soapCtx.fillStyle = bar.layers[layerIdx];
            soapCtx.fillRect(px, py, cw + 0.7, ch + 0.7);

            // Rose Marble organic veins
            if (bar.marble && d > 0) {
              const vein = Math.sin(c * 0.42 + r * 0.25 + d * 1.4);
              if (vein > 0.78) {
                soapCtx.fillStyle = 'rgba(255, 255, 255, 0.34)';
                soapCtx.fillRect(px, py, cw + 0.5, ch + 0.5);
              }
            }
            // Lavender quartz mica shimmer
            if (bar.mica && ((r * 17 + c * 31 + d * 7) % 19 === 0)) {
              soapCtx.fillStyle = 'rgba(255, 255, 255, 0.55)';
              soapCtx.fillRect(px, py, cw * 0.45, ch * 0.45);
            }

            // Cast groove shadow if left or top neighbor is HIGHER than this cell
            const topHigher = r > 0 && depths[(r - 1) * COLS + c] > d;
            const leftHigher = c > 0 && depths[r * COLS + (c - 1)] > d;
            if (topHigher) {
              soapCtx.fillStyle = 'rgba(30, 18, 35, 0.24)';
              soapCtx.fillRect(px, py, cw + 0.5, Math.max(2, ch * 0.36));
            }
            if (leftHigher) {
              soapCtx.fillStyle = 'rgba(30, 18, 35, 0.18)';
              soapCtx.fillRect(px, py, Math.max(2, cw * 0.34), ch + 0.5);
            }
            // Lit step edge if bottom or right neighbor is LOWER
            const botLower = r < ROWS - 1 && depths[(r + 1) * COLS + c] < d;
            if (botLower) {
              soapCtx.fillStyle = 'rgba(255, 255, 255, 0.42)';
              soapCtx.fillRect(px, py + ch - 1.8, cw + 0.5, 1.8);
            }
          }
        }

        // Embossed artisan stamp on intact fresh center
        let intactCenter = 0;
        for (let r = 16; r < 26; r++) {
          for (let c = 8; c < 22; c++) {
            if (depths[r * COLS + c] === MAX_DEPTH) intactCenter++;
          }
        }
        // Delicate hexagonal honeycomb embossing on Honeycomb Amber bar
        if (bar.honeycomb) {
          soapCtx.save();
          soapCtx.strokeStyle = 'rgba(180, 105, 16, 0.2)';
          soapCtx.lineWidth = 1.2;
          const hexR = 14;
          const dx = hexR * 1.5;
          const dy = hexR * Math.sqrt(3);
          for (let col = 0; col * dx < w + hexR; col++) {
            for (let row = 0; row * dy < h + hexR; row++) {
              const hx = ox + col * dx + 6;
              const hy = oy + row * dy + (col % 2 ? dy * 0.5 : 0) + 6;
              const gc = clamp(Math.floor((hx - ox) / cw), 0, COLS - 1);
              const gr = clamp(Math.floor((hy - oy) / ch), 0, ROWS - 1);
              if (depths[gr * COLS + gc] < MAX_DEPTH - 1) continue;
              soapCtx.beginPath();
              for (let k = 0; k < 6; k++) {
                const a = (k / 6) * Math.PI * 2;
                const vx = hx + Math.cos(a) * (hexR - 2);
                const vy = hy + Math.sin(a) * (hexR - 2);
                if (k === 0) soapCtx.moveTo(vx, vy);
                else soapCtx.lineTo(vx, vy);
              }
              soapCtx.closePath();
              soapCtx.stroke();
            }
          }
          soapCtx.restore();
        }

        if (intactCenter > 85) {
          soapCtx.save();
          soapCtx.globalAlpha = clamp((intactCenter - 85) / 55, 0, 1) * 0.34;
          soapCtx.strokeStyle = bar.bottom;
          soapCtx.lineWidth = 1.6;
          roundRectPath(soapCtx, ox + w * 0.16, oy + h * 0.38, w * 0.68, h * 0.24, 10);
          soapCtx.stroke();
          soapCtx.fillStyle = bar.bottom;
          soapCtx.font = '700 14px Georgia, serif';
          soapCtx.textAlign = 'center';
          soapCtx.textBaseline = 'middle';
          soapCtx.fillText(bar.stamp, ox + w / 2, oy + h / 2);
          soapCtx.restore();
        }

        // In Cube Pop mode: draw crisp scored 3D crosshatch bevel lines over scored cubes!
        if (mode === 'cube') {
          const bwC = w / CUBE_COLS;
          const bhC = h / CUBE_ROWS;
          for (let cr = 0; cr < CUBE_ROWS; cr++) {
            for (let cc = 0; cc < CUBE_COLS; cc++) {
              const st = cubeState[cr * CUBE_COLS + cc];
              if (st !== 1) continue;
              const x0 = ox + cc * bwC;
              const y0 = oy + cr * bhC;
              // Deep crisp crosshatch razor cut groove
              soapCtx.strokeStyle = 'rgba(42, 22, 48, 0.45)';
              soapCtx.lineWidth = 2;
              soapCtx.strokeRect(x0 + 1, y0 + 1, bwC - 2, bhC - 2);
              // Glossy raised cube top-left bevel glint
              soapCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
              soapCtx.lineWidth = 1.4;
              soapCtx.beginPath();
              soapCtx.moveTo(x0 + 2.5, y0 + bhC - 3);
              soapCtx.lineTo(x0 + 2.5, y0 + 2.5);
              soapCtx.lineTo(x0 + bwC - 3, y0 + 2.5);
              soapCtx.stroke();
            }
          }
        }

        // Overall silky studio specular edge sheen
        const sheen = soapCtx.createLinearGradient(ox, oy, ox + w, oy + h);
        sheen.addColorStop(0, bar.glass ? 'rgba(255, 255, 255, 0.42)' : 'rgba(255, 255, 255, 0.26)');
        sheen.addColorStop(0.35, 'rgba(255, 255, 255, 0.04)');
        sheen.addColorStop(0.8, 'rgba(0, 0, 0, 0.03)');
        sheen.addColorStop(1, 'rgba(0, 0, 0, 0.14)');
        soapCtx.fillStyle = sheen;
        soapCtx.fillRect(ox, oy, w, h);

        soapCtx.restore();

        // Outer beveled soap rim highlight
        roundRectPath(soapCtx, ox, oy, w, h, 22);
        soapCtx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
        soapCtx.lineWidth = 2;
        soapCtx.stroke();

        soapDirty = false;
      }

      function detachLiveRibbon(vx, vy) {
        if (!liveRibbon || liveRibbon.length < 10) {
          liveRibbon = null;
          return;
        }
        detachedRibbons.push({
          x: liveRibbon.x,
          y: liveRibbon.y,
          vx: clamp(vx * 0.25, -4, 4) + (Math.random() - 0.5) * 2.2,
          vy: clamp(vy * 0.18, -3, 2) - 1.6,
          rot: liveRibbon.angle,
          vrot: (Math.random() - 0.5) * 0.18,
          length: liveRibbon.length,
          color: liveRibbon.color,
          highlight: liveRibbon.highlight,
          sideCol: liveRibbon.sideCol,
          bounces: 0,
        });
        if (detachedRibbons.length > 48) detachedRibbons.shift();
        liveRibbon = null;
      }

      function popSoapCube(cc, cr, vx, vy) {
        const idx = cr * CUBE_COLS + cc;
        if (cubeState[idx] !== 1) return;
        cubeState[idx] = 2;

        // Carve down the underlying depth cells for this cube block
        const c0 = Math.floor((cc * COLS) / CUBE_COLS);
        const c1 = Math.floor(((cc + 1) * COLS) / CUBE_COLS);
        const r0 = Math.floor((cr * ROWS) / CUBE_ROWS);
        const r1 = Math.floor(((cr + 1) * ROWS) / CUBE_ROWS);
        let depthBefore = MAX_DEPTH;
        for (let r = r0; r < r1; r++) {
          for (let c = c0; c < c1; c++) {
            depthBefore = Math.max(1, depths[r * COLS + c]);
            depths[r * COLS + c] = Math.max(0, depths[r * COLS + c] - 2);
          }
        }
        soapDirty = true;

        const cxC = rect.x + ((cc + 0.5) / CUBE_COLS) * rect.w;
        const cyC = rect.y + ((cr + 0.5) / CUBE_ROWS) * rect.h;
        const layerIdx = clamp(MAX_DEPTH - depthBefore, 0, 3);
        const pan = panOf(cxC, cv.w);

        api.sfx.soapPeel(0.85, pan, true);
        api.sfx.haptic(5);

        // Launch glossy 3D shaded tumbling soap cube!
        flyingCubes.push({
          x: cxC,
          y: cyC,
          vx: clamp(vx * 0.22, -5, 5) + (Math.random() - 0.5) * 4.2,
          vy: -2.8 - Math.random() * 3.4,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.26,
          sz: Math.min(rect.w / CUBE_COLS, rect.h / CUBE_ROWS) * 0.42,
          topCol: bar.layers[layerIdx],
          leftCol: bar.layers[Math.min(4, layerIdx + 1)],
          rightCol: bar.layers[Math.min(4, layerIdx + 2)],
          settled: false,
        });
        if (flyingCubes.length > 90) flyingCubes.shift();

        carvedCount++;
        api.setScore(carvedCount, `${carvedCount} carved`);
        if (carvedCount % 3 === 0) api.writeSave({ barId: bar.id, mode, count: carvedCount });
      }

      let drag = { down: false, x: 0, y: 0, vx: 0, vy: 0, strokeAction: null }; // strokeAction in cube mode: 'score' | 'pop'

      function getPt(e) {
        const r = canvas.getBoundingClientRect();
        return { x: e.clientX - r.left, y: e.clientY - r.top };
      }

      function carveRibbonAt(x, y, vx, vy) {
        const c = Math.floor((x - rect.x) / rect.cw);
        const r = Math.floor((y - rect.y) / rect.ch);
        if (c < 0 || c >= COLS || r < 0 || r >= ROWS) {
          if (liveRibbon) detachLiveRibbon(vx, vy);
          return;
        }
        let shaved = 0;
        let topLayer = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            const cc = c + dc;
            const rr = r + dr;
            if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS) continue;
            const idx = rr * COLS + cc;
            if (depths[idx] > 0) {
              topLayer = MAX_DEPTH - depths[idx];
              depths[idx]--;
              shaved++;
            }
          }
        }
        if (shaved > 0) {
          soapDirty = true;
          const spd = clamp(Math.hypot(vx, vy) / 16, 0.25, 1);
          const pan = panOf(x, cv.w);
          api.sfx.soapPeel(spd, pan, false);

          const ang = Math.atan2(vy, vx);
          if (!liveRibbon) {
            liveRibbon = {
              x,
              y,
              angle: ang,
              length: 8,
              color: bar.layers[clamp(topLayer, 0, 3)],
              highlight: bar.layers[0],
              sideCol: bar.layers[clamp(topLayer + 1, 1, 4)],
            };
          } else {
            liveRibbon.x = x;
            liveRibbon.y = y;
            liveRibbon.angle = ang;
            liveRibbon.length += Math.hypot(vx, vy) * 0.72;
            if (liveRibbon.length > 74) {
              detachLiveRibbon(vx, vy);
              carvedCount++;
              api.setScore(carvedCount, `${carvedCount} carved`);
              if (carvedCount % 3 === 0) api.writeSave({ barId: bar.id, mode, count: carvedCount });
            }
          }
        }
      }

      function handleCubeStroke(x, y, vx, vy) {
        const cc = Math.floor(((x - rect.x) / rect.w) * CUBE_COLS);
        const cr = Math.floor(((y - rect.y) / rect.h) * CUBE_ROWS);
        if (cc < 0 || cc >= CUBE_COLS || cr < 0 || cr >= CUBE_ROWS) return;
        const idx = cr * CUBE_COLS + cc;

        if (!drag.strokeAction) {
          drag.strokeAction = cubeState[idx] === 1 ? 'pop' : 'score';
        }

        if (drag.strokeAction === 'score') {
          let scoredAny = false;
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nc = cc + dc, nr = cr + dr;
              if (nc < 0 || nc >= CUBE_COLS || nr < 0 || nr >= CUBE_ROWS) continue;
              const nIdx = nr * CUBE_COLS + nc;
              if (cubeState[nIdx] === 0) {
                cubeState[nIdx] = 1;
                scoredAny = true;
              }
            }
          }
          if (scoredAny) {
            soapDirty = true;
            api.sfx.soapPeel(0.55, panOf(x, cv.w), false);
          }
        } else {
          // Pop scored cubes under and immediately beside the blade!
          for (let dr = 0; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nc = cc + dc, nr = cr + dr;
              if (nc >= 0 && nc < CUBE_COLS && nr >= 0 && nr < CUBE_ROWS) {
                if (cubeState[nr * CUBE_COLS + nc] === 1) {
                  popSoapCube(nc, nr, vx, vy);
                }
              }
            }
          }
        }
      }

      function onDown(e) {
        const p = getPt(e);
        if (scoreBtnRect.visible &&
          p.x >= scoreBtnRect.x && p.x <= scoreBtnRect.x + scoreBtnRect.w &&
          p.y >= scoreBtnRect.y && p.y <= scoreBtnRect.y + scoreBtnRect.h) {
          scoreWholeBar();
          return;
        }
        drag = { down: true, x: p.x, y: p.y, vx: 0, vy: 2, strokeAction: null };
        if (mode === 'ribbon') carveRibbonAt(p.x, p.y, 0, 2);
        else handleCubeStroke(p.x, p.y, 0, 2);
      }

      function onMove(e) {
        if (!drag.down) return;
        const p = getPt(e);
        const dx = p.x - drag.x;
        const dy = p.y - drag.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 1.5) return;
        drag.vx = dx;
        drag.vy = dy;
        const steps = Math.max(1, Math.ceil(dist / 5));
        for (let i = 1; i <= steps; i++) {
          const ix = drag.x + (dx * i) / steps;
          const iy = drag.y + (dy * i) / steps;
          if (mode === 'ribbon') carveRibbonAt(ix, iy, dx, dy);
          else handleCubeStroke(ix, iy, dx, dy);
        }
        drag.x = p.x;
        drag.y = p.y;
      }

      function onUp() {
        if (!drag.down) return;
        drag.down = false;
        if (liveRibbon) {
          detachLiveRibbon(drag.vx, drag.vy);
          carvedCount++;
          api.setScore(carvedCount, `${carvedCount} carved`);
          api.writeSave({ barId: bar.id, mode, count: carvedCount });
        }
        drag.strokeAction = null;
      }

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);

      api.setControls([
        {
          label: 'Ribbon Peel',
          active: mode === 'ribbon',
          radioGroup: 'soap-mode',
          onClick: () => {
            mode = 'ribbon';
            api.writeSave({ barId: bar.id, mode, count: carvedCount });
            soapDirty = true;
            api.setStatus(bar.name, 'Drag blade to peel spiral ribbons');
          },
        },
        {
          label: 'Cube Pop',
          active: mode === 'cube',
          radioGroup: 'soap-mode',
          onClick: () => {
            mode = 'cube';
            api.writeSave({ barId: bar.id, mode, count: carvedCount });
            soapDirty = true;
            api.setStatus(bar.name, 'Score grid, then swipe to pop cubes!');
          },
        },
        { sep: true },
        ...BARS.map((b) => ({
          label: b.name,
          color: b.dot,
          active: b.id === bar.id,
          radioGroup: 'soap-bar',
          onClick: () => {
            bar = b;
            api.writeSave({ barId: bar.id, mode, count: carvedCount });
            newBar();
          },
        })),
        { sep: true },
        { label: 'Fresh Bar', onClick: newBar },
      ]);
      api.onReset(newBar);

      // Draw a lush 3D shaded coiling spiral soap ribbon
      function drawSpiralRibbon(x, y, angle, length, color, highlight, sideCol) {
        const turns = clamp(length / 26, 0.45, 2.8);
        const pts = Math.max(12, Math.floor(turns * 18));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);

        // Soft cast shadow beneath curled ribbon
        ctx.beginPath();
        for (let i = 0; i <= pts; i++) {
          const frac = i / pts;
          const a = frac * turns * Math.PI * 2;
          const rad = 3.5 + (1 - frac) * (6 + turns * 4.5);
          const px = Math.cos(a) * rad + 2;
          const py = Math.sin(a) * rad + 4;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = 'rgba(60, 42, 58, 0.2)';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Outer shaded ribbon curl
        ctx.beginPath();
        for (let i = 0; i <= pts; i++) {
          const frac = i / pts;
          const a = frac * turns * Math.PI * 2;
          const rad = 3.5 + (1 - frac) * (6 + turns * 4.5);
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = sideCol;
        ctx.lineWidth = 9.5;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Main ribbon face
        ctx.strokeStyle = color;
        ctx.lineWidth = 7.2;
        ctx.stroke();

        // Silky inner curl highlight
        ctx.strokeStyle = highlight;
        ctx.lineWidth = 2.2;
        ctx.globalAlpha = 0.72;
        ctx.stroke();
        ctx.restore();
      }

      // Draw a glossy rotating 3D isometric shaded soap cube
      function draw3DCube(c) {
        const s = c.sz;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.shadowColor = 'rgba(55, 38, 52, 0.22)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetY = 3;

        // Top face
        ctx.fillStyle = c.topCol;
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.92, -s * 0.45);
        ctx.lineTo(0, s * 0.1);
        ctx.lineTo(-s * 0.92, -s * 0.45);
        ctx.closePath();
        ctx.fill();

        // Left lit face
        ctx.fillStyle = c.leftCol;
        ctx.beginPath();
        ctx.moveTo(-s * 0.92, -s * 0.45);
        ctx.lineTo(0, s * 0.1);
        ctx.lineTo(0, s * 1.05);
        ctx.lineTo(-s * 0.92, s * 0.5);
        ctx.closePath();
        ctx.fill();

        // Right shadowed face
        ctx.fillStyle = c.rightCol;
        ctx.beginPath();
        ctx.moveTo(s * 0.92, -s * 0.45);
        ctx.lineTo(0, s * 0.1);
        ctx.lineTo(0, s * 1.05);
        ctx.lineTo(s * 0.92, s * 0.5);
        ctx.closePath();
        ctx.fill();

        // Crisp specular corner edge
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-s * 0.88, -s * 0.44);
        ctx.lineTo(0, s * 0.08);
        ctx.lineTo(s * 0.88, -s * 0.44);
        ctx.stroke();
        ctx.restore();
      }

      let raf = 0;
      let lastTime = performance.now();

      function frame(now) {
        const dt = clamp(now - lastTime, 4, 32);
        lastTime = now;
        const step = dt / 16.67;
        api.juice.step(dt);
        calcRect();
        if (soapDirty) rebuildSoapCanvas();

        const trayFloor = Math.min(cv.h - 46, rect.y + rect.h + 44);

        // Update tumbling detached ribbons
        const gravScale = Number(cfg.gravity) || 1;
        for (let i = detachedRibbons.length - 1; i >= 0; i--) {
          const rb = detachedRibbons[i];
          rb.vy += 0.22 * gravScale * step;
          rb.vx *= Math.pow(0.985, step);
          rb.x += rb.vx * step;
          rb.y += rb.vy * step;
          rb.rot += rb.vrot * step;
          if (rb.y >= trayFloor) {
            rb.y = trayFloor - Math.random() * 8;
            if (rb.bounces < 1 && Math.abs(rb.vy) > 2.2) {
              rb.vy *= -0.34;
              rb.vx *= 0.65;
              rb.bounces++;
            } else {
              settledShavings.push({ ...rb });
              if (settledShavings.length > 36) settledShavings.shift();
              detachedRibbons.splice(i, 1);
            }
          }
        }

        // Update flying 3D soap cubes
        for (const c of flyingCubes) {
          if (c.settled) continue;
          c.vy += 0.26 * gravScale * step;
          c.vx *= Math.pow(0.99, step);
          c.x += c.vx * step;
          c.y += c.vy * step;
          c.rot += c.vrot * step;
          if (c.y >= trayFloor) {
            c.y = trayFloor - Math.random() * 12;
            if (Math.abs(c.vy) > 2.4) {
              c.vy *= -0.32;
              c.vx *= 0.6;
              c.vrot *= 0.5;
            } else {
              c.settled = true;
              c.vx = 0;
              c.vy = 0;
            }
          }
        }

        /* --- RENDER CLEAN CERAMIC SPA TRAY --- */
        ctx.save();
        api.juice.applyCamera(ctx);
        ctx.fillStyle = ceramic;
        ctx.fillRect(0, 0, cv.w, cv.h);

        // Soft spa ceramic dish recessed tray
        const dishX = rect.x - 36;
        const dishY = rect.y - 32;
        const dishW = rect.w + 78;
        const dishH = trayFloor - dishY + 34;

        ctx.save();
        ctx.shadowColor = 'rgba(92, 80, 68, 0.16)';
        ctx.shadowBlur = 22;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 8;
        roundRectPath(ctx, dishX, dishY, dishW, dishH, 32);
        const dishGrad = ctx.createLinearGradient(dishX, dishY, dishX + dishW, dishY + dishH);
        dishGrad.addColorStop(0, '#ffffff');
        dishGrad.addColorStop(0.55, '#faf8f4');
        dishGrad.addColorStop(1, '#ede8df');
        ctx.fillStyle = dishGrad;
        ctx.fill();
        ctx.restore();
        roundRectPath(ctx, dishX, dishY, dishW, dishH, 32);
        ctx.strokeStyle = 'rgba(180, 168, 152, 0.35)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Inner ceramic well line
        roundRectPath(ctx, dishX + 12, dishY + 12, dishW - 24, dishH - 24, 24);
        ctx.strokeStyle = 'rgba(170, 158, 144, 0.22)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Ground shadow under artisan soap bar
        ctx.save();
        ctx.shadowColor = 'rgba(72, 54, 68, 0.2)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetX = 8;
        ctx.shadowOffsetY = 14;
        roundRectPath(ctx, rect.x + 4, rect.y + 4, rect.w, rect.h, 22);
        ctx.fillStyle = bar.bottom;
        ctx.fill();
        ctx.restore();

        // Draw 3D Beveled Artisan Soap Bar
        ctx.drawImage(soapOff, rect.x - 8, rect.y - 8);

        // Draw settled & flying ribbons
        for (const s of settledShavings) {
          drawSpiralRibbon(s.x, s.y, s.rot, s.length, s.color, s.highlight, s.sideCol);
        }
        for (const rb of detachedRibbons) {
          drawSpiralRibbon(rb.x, rb.y, rb.rot, rb.length, rb.color, rb.highlight, rb.sideCol);
        }
        // Draw live coiling 3D spiral ribbon right in front of blade!
        if (liveRibbon) {
          drawSpiralRibbon(
            liveRibbon.x + Math.cos(liveRibbon.angle) * 10,
            liveRibbon.y + Math.sin(liveRibbon.angle) * 10,
            liveRibbon.angle + 0.3,
            liveRibbon.length,
            liveRibbon.color,
            liveRibbon.highlight,
            liveRibbon.sideCol
          );
        }

        // Draw glossy 3D cubes
        for (const c of flyingCubes) draw3DCube(c);

        // Draw gleaming carving blade when dragging
        if (drag.down) {
          ctx.save();
          ctx.translate(drag.x, drag.y);
          ctx.rotate(-0.42);
          const bg = ctx.createLinearGradient(-4, -46, 12, 8);
          bg.addColorStop(0, '#ffffff');
          bg.addColorStop(0.5, '#d5dee8');
          bg.addColorStop(1, '#7c8ea3');
          ctx.fillStyle = bg;
          ctx.beginPath();
          ctx.moveTo(0, 10);
          ctx.lineTo(-5, -42);
          ctx.lineTo(11, -36);
          ctx.lineTo(8, 6);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.85)';
          ctx.lineWidth = 1;
          ctx.stroke();
          // Ceramic-cream carving handle
          ctx.fillStyle = '#3f3632';
          roundRectPath(ctx, -3, -82, 12, 42, 5);
          ctx.fill();
          ctx.restore();
        }

        // Quick-Score floating button in Cube Pop mode if unscored cubes remain
        const hasUnscored = mode === 'cube' && cubeState.some((s) => s === 0);
        if (hasUnscored) {
          const bw = 152;
          const bh = 32;
          const bx = (cv.w - bw) / 2;
          const by = 14;
          scoreBtnRect = { x: bx, y: by, w: bw, h: bh, visible: true };
          roundRectPath(ctx, bx, by, bw, bh, 16);
          ctx.fillStyle = '#1f1a24';
          ctx.fill();
          ctx.fillStyle = '#fcfaf6';
          ctx.font = '700 12.5px -apple-system, BlinkMacSystemFont, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✦ Quick Score Grid', bx + bw / 2, by + bh / 2 + 0.5);
        } else {
          scoreBtnRect.visible = false;
        }

        api.juice.drawFX(ctx, cv.w, cv.h);
        ctx.restore();

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        cv.destroy();
      };
    },
  });

  /* ========================================================================
     5. PIXEL SANDBOX — 49-Element Falling-Sand & Physics Lab
     ======================================================================== */
  register('offline-sand-box', {
    title: 'Pixel Sandbox',
    sub: '49 reactive elements, circuits & thermal physics',
    group: 'asmr',
    accent: '#f59e0b',
    surface: 'dark',
    mount(api) {
      if (!document.getElementById('llc-psb-style')) {
        const st = document.createElement('style');
        st.id = 'llc-psb-style';
        st.textContent = `
          .psb-root{position:absolute;inset:0;display:flex;flex-direction:column;background:#0d0e12;color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;user-select:none;-webkit-user-select:none;overflow:hidden}
          .psb-canvas-wrap{position:relative;flex:1 1 auto;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;background:#0b0c10;overflow:hidden}
          .psb-canvas{display:block;width:100%;height:100%;touch-action:none;cursor:crosshair}
          .psb-hud{position:absolute;top:8px;left:10px;right:10px;display:flex;align-items:center;justify-content:space-between;pointer-events:none;gap:6px;z-index:4}
          .psb-badge{display:inline-flex;align-items:center;gap:6px;padding:4px 9px;border-radius:999px;background:rgba(15,17,24,0.78);border:1px solid rgba(255,255,255,0.11);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);font-size:11.5px;font-weight:600;color:#e2e8f0;letter-spacing:0.01em}
          .psb-swatch{width:9px;height:9px;border-radius:50%;flex:none;box-shadow:0 0 0 1px rgba(255,255,255,0.35)}
          .psb-flags{display:flex;align-items:center;gap:4px}
          .psb-flag{padding:3px 7px;border-radius:999px;background:rgba(245,158,11,0.2);border:1px solid rgba(245,158,11,0.45);color:#fde68a;font-size:10.5px;font-weight:700;letter-spacing:0.03em}
          .psb-flag.is-therm{background:rgba(239,68,68,0.24);border-color:rgba(248,113,113,0.55);color:#fecaca}
          .psb-dock{flex:none;background:#12141c;border-top:1px solid rgba(255,255,255,0.09);padding:5px 6px calc(6px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;gap:5px;z-index:6}
          .psb-tools{display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;padding-bottom:1px}
          .psb-tools::-webkit-scrollbar{display:none}
          .psb-tbtn{flex:none;height:28px;padding:0 8px;border-radius:7px;border:1px solid rgba(255,255,255,0.1);background:#1b1e29;color:#cbd5e1;font-size:11.5px;font-weight:600;display:inline-flex;align-items:center;gap:4px;cursor:pointer;white-space:nowrap;transition:background .12s,border-color .12s,color .12s}
          .psb-tbtn:active{transform:scale(0.95)}
          .psb-tbtn.is-on{background:#f59e0b;border-color:#fbbf24;color:#111318}
          .psb-tbtn.is-therm{background:#ef4444;border-color:#f87171;color:#fff}
          .psb-tbtn.is-danger{color:#fca5a5}
          .psb-tsep{width:1px;height:18px;background:rgba(255,255,255,0.12);flex:none;margin:0 1px}
          .psb-cats{display:flex;align-items:center;gap:3px;overflow-x:auto;scrollbar-width:none}
          .psb-cats::-webkit-scrollbar{display:none}
          .psb-cat{flex:1 0 auto;height:26px;padding:0 8px;border-radius:6px;border:1px solid transparent;background:transparent;color:#94a3b8;font-size:11px;font-weight:700;letter-spacing:0.02em;text-transform:uppercase;cursor:pointer;white-space:nowrap}
          .psb-cat.is-active{background:rgba(255,255,255,0.1);border-color:rgba(255,255,255,0.16);color:#f8fafc}
          .psb-els{display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:4px;max-height:76px;overflow-y:auto;scrollbar-width:thin;padding-right:2px}
          .psb-el{height:28px;padding:0 6px;border-radius:6px;border:1px solid rgba(255,255,255,0.09);background:#181b25;color:#e2e8f0;font-size:11.5px;font-weight:600;display:flex;align-items:center;gap:5px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;transition:border-color .1s,background .1s}
          .psb-el:active{transform:scale(0.96)}
          .psb-el.is-active{background:#272c3d;border-color:#fbbf24;box-shadow:0 0 0 1px rgba(251,191,36,0.45);color:#fff}
          .psb-el-dot{width:9px;height:9px;border-radius:3px;flex:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,0.28)}
          .psb-el-lbl{overflow:hidden;text-overflow:ellipsis}
          .psb-presets-pop{position:absolute;right:8px;bottom:154px;background:#161923;border:1px solid rgba(255,255,255,0.16);border-radius:12px;padding:8px;display:flex;flex-direction:column;gap:4px;min-width:170px;box-shadow:0 12px 32px rgba(0,0,0,0.65);z-index:20}
          .psb-presets-pop[hidden]{display:none}
          .psb-presets-title{font-size:10.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:#94a3b8;padding:2px 6px 4px}
          .psb-preset-btn{text-align:left;padding:7px 9px;border-radius:7px;border:1px solid rgba(255,255,255,0.08);background:#1f2330;color:#e2e8f0;font-size:12px;font-weight:600;cursor:pointer}
          .psb-preset-btn:hover{background:#2a3042;border-color:rgba(251,191,36,0.5)}
          @media (min-width: 720px){
            .psb-els{grid-template-columns:repeat(auto-fill,minmax(86px,1fr));max-height:72px}
          }
        `;
        document.head.appendChild(st);
      }

      // Element IDs (0..48)
      const EMPTY = 0;
      const SAND = 1, DIRT = 2, SALT = 3, SNOW = 4, GUNPOWDER = 5, THERMITE = 6, SEED = 7, ASH = 8;
      const WATER = 9, OIL = 10, GASOLINE = 11, LAVA = 12, ACID = 13, CRYO = 14, HONEY = 15, SLIME = 16, MERCURY = 17;
      const STONE = 18, WOOD = 19, GLASS = 20, ICE = 21, METAL = 22, WIRE = 23, BRICK = 24, SPONGE = 25, PLANT = 26, OBSIDIAN = 27, FUSE = 28;
      const FIRE = 29, SPARK = 30, LIGHTNING = 31, PLASMA = 32, STEAM = 33, SMOKE = 34, HYDROGEN = 35, METHANE = 36;
      const TNT = 37, C4 = 38, NUKE = 39, NAPALM = 40, FIREWORK = 41;
      const ANT = 42, FISH = 43, VIRUS = 44, CLONER = 45, BHOLE = 46, HEATER = 47, COOLER = 48;

      const CATEGORIES = [
        { key: 'powders', label: 'Powders', els: [SAND, DIRT, SALT, SNOW, GUNPOWDER, THERMITE, SEED, ASH] },
        { key: 'liquids', label: 'Liquids', els: [WATER, OIL, GASOLINE, LAVA, ACID, CRYO, HONEY, SLIME, MERCURY] },
        { key: 'solids', label: 'Solids', els: [STONE, WOOD, GLASS, ICE, METAL, WIRE, BRICK, SPONGE, PLANT, OBSIDIAN, FUSE] },
        { key: 'energy', label: 'Energy', els: [FIRE, SPARK, LIGHTNING, PLASMA, STEAM, SMOKE, HYDROGEN, METHANE] },
        { key: 'explosives', label: 'Explosives', els: [TNT, C4, NUKE, NAPALM, FIREWORK] },
        { key: 'special', label: 'Life & Spec', els: [ANT, FISH, VIRUS, CLONER, BHOLE, HEATER, COOLER, EMPTY] },
      ];

      const EL = {
        [EMPTY]:     { name: 'Erase',     col: '#334155', rgb: [16, 17, 22],    temp: 22,   dens: 0,  state: 0 },
        [SAND]:      { name: 'Sand',      col: '#eab308', rgb: [232, 188, 76],  temp: 22,   dens: 40, state: 1 },
        [DIRT]:      { name: 'Dirt',      col: '#854d0e', rgb: [134, 86, 48],   temp: 20,   dens: 42, state: 1 },
        [SALT]:      { name: 'Salt',      col: '#f1f5f9', rgb: [235, 240, 246], temp: 22,   dens: 38, state: 1 },
        [SNOW]:      { name: 'Snow',      col: '#e0f2fe', rgb: [224, 242, 254], temp: -12,  dens: 22, state: 1 },
        [GUNPOWDER]: { name: 'Gunpowder', col: '#64748b', rgb: [78, 84, 96],    temp: 22,   dens: 36, state: 1 },
        [THERMITE]:  { name: 'Thermite',  col: '#b91c1c', rgb: [168, 52, 42],   temp: 25,   dens: 48, state: 1 },
        [SEED]:      { name: 'Seed',      col: '#84cc16', rgb: [148, 198, 56],  temp: 20,   dens: 30, state: 1 },
        [ASH]:       { name: 'Ash',       col: '#9ca3af', rgb: [142, 146, 154], temp: 35,   dens: 20, state: 1 },

        [WATER]:     { name: 'Water',     col: '#38bdf8', rgb: [44, 158, 236],  temp: 20,   dens: 20, state: 2 },
        [OIL]:       { name: 'Oil',       col: '#78350f', rgb: [104, 68, 34],   temp: 22,   dens: 15, state: 2 },
        [GASOLINE]:  { name: 'Gasoline',  col: '#d97706', rgb: [212, 154, 48],  temp: 22,   dens: 13, state: 2 },
        [LAVA]:      { name: 'Lava',      col: '#ef4444', rgb: [248, 72, 24],   temp: 1100, dens: 32, state: 2 },
        [ACID]:      { name: 'Acid',      col: '#a3e635', rgb: [146, 244, 42],  temp: 28,   dens: 22, state: 2 },
        [CRYO]:      { name: 'Cryo',      col: '#67e8f9', rgb: [88, 234, 255],  temp: -185, dens: 19, state: 2 },
        [HONEY]:     { name: 'Honey',     col: '#f59e0b', rgb: [232, 162, 24],  temp: 24,   dens: 26, state: 2 },
        [SLIME]:     { name: 'Slime',     col: '#2dd4bf', rgb: [48, 218, 186],  temp: 20,   dens: 25, state: 2 },
        [MERCURY]:   { name: 'Mercury',   col: '#cbd5e1', rgb: [192, 202, 218], temp: 22,   dens: 55, state: 2 },

        [STONE]:     { name: 'Stone',     col: '#94a3b8', rgb: [118, 124, 134], temp: 20,   dens: 99, state: 3 },
        [WOOD]:      { name: 'Wood',      col: '#a16207', rgb: [138, 86, 44],   temp: 20,   dens: 99, state: 3 },
        [GLASS]:     { name: 'Glass',     col: '#bae6fd', rgb: [174, 218, 238], temp: 22,   dens: 99, state: 3 },
        [ICE]:       { name: 'Ice',       col: '#a5f3fc', rgb: [158, 228, 248], temp: -22,  dens: 99, state: 3 },
        [METAL]:     { name: 'Metal',     col: '#94a3b8', rgb: [144, 154, 168], temp: 20,   dens: 99, state: 3 },
        [WIRE]:      { name: 'Wire',      col: '#ea580c', rgb: [204, 108, 48],  temp: 22,   dens: 99, state: 3 },
        [BRICK]:     { name: 'Brick',     col: '#c2410c', rgb: [168, 72, 54],   temp: 22,   dens: 99, state: 3 },
        [SPONGE]:    { name: 'Sponge',    col: '#fde047', rgb: [228, 202, 68],  temp: 22,   dens: 99, state: 3 },
        [PLANT]:     { name: 'Plant',     col: '#22c55e', rgb: [48, 186, 86],   temp: 20,   dens: 99, state: 3 },
        [OBSIDIAN]:  { name: 'Obsidian',  col: '#6d28d9', rgb: [58, 38, 84],    temp: 25,   dens: 99, state: 3 },
        [FUSE]:      { name: 'Fuse',      col: '#d6d3d1', rgb: [188, 174, 148], temp: 22,   dens: 99, state: 3 },

        [FIRE]:      { name: 'Fire',      col: '#fb923c', rgb: [255, 134, 34],  temp: 520,  dens: 2,  state: 4 },
        [SPARK]:     { name: 'Spark',     col: '#fef08a', rgb: [255, 248, 152], temp: 420,  dens: 1,  state: 4 },
        [LIGHTNING]: { name: 'Lightning', col: '#7dd3fc', rgb: [188, 236, 255], temp: 1600, dens: 1,  state: 4 },
        [PLASMA]:    { name: 'Plasma',    col: '#e879f9', rgb: [238, 118, 255], temp: 2200, dens: 1,  state: 4 },
        [STEAM]:     { name: 'Steam',     col: '#e2e8f0', rgb: [212, 224, 236], temp: 120,  dens: 3,  state: 4 },
        [SMOKE]:     { name: 'Smoke',     col: '#64748b', rgb: [82, 86, 96],    temp: 85,   dens: 4,  state: 4 },
        [HYDROGEN]:  { name: 'Hydrogen',  col: '#f9a8d4', rgb: [244, 168, 212], temp: 22,   dens: 1,  state: 4 },
        [METHANE]:   { name: 'Methane',   col: '#86efac', rgb: [118, 218, 146], temp: 22,   dens: 3,  state: 4 },

        [TNT]:       { name: 'TNT',       col: '#dc2626', rgb: [224, 46, 46],   temp: 22,   dens: 99, state: 3 },
        [C4]:        { name: 'C-4',       col: '#fde68a', rgb: [218, 206, 156], temp: 22,   dens: 99, state: 3 },
        [NUKE]:      { name: 'Nuke',      col: '#a3e635', rgb: [166, 226, 46],  temp: 45,   dens: 99, state: 3 },
        [NAPALM]:    { name: 'Napalm',    col: '#ea580c', rgb: [236, 98, 28],   temp: 420,  dens: 28, state: 2 },
        [FIREWORK]:  { name: 'Firework',  col: '#f472b6', rgb: [244, 114, 182], temp: 22,   dens: 35, state: 5 },

        [ANT]:       { name: 'Ant',       col: '#f97316', rgb: [218, 92, 42],   temp: 24,   dens: 35, state: 5 },
        [FISH]:      { name: 'Fish',      col: '#fb7185', rgb: [252, 116, 134], temp: 20,   dens: 22, state: 5 },
        [VIRUS]:     { name: 'Virus',     col: '#a855f7', rgb: [168, 72, 244],  temp: 24,   dens: 99, state: 5 },
        [CLONER]:    { name: 'Cloner',    col: '#facc15', rgb: [248, 206, 42],  temp: 22,   dens: 99, state: 5 },
        [BHOLE]:     { name: 'Black Hole',col: '#7c3aed', rgb: [56, 18, 102],   temp: -50,  dens: 99, state: 5 },
        [HEATER]:    { name: 'Heater',    col: '#ef4444', rgb: [212, 48, 38],   temp: 950,  dens: 99, state: 5 },
        [COOLER]:    { name: 'Cooler',    col: '#38bdf8', rgb: [46, 168, 248],  temp: -160, dens: 99, state: 5 },
      };

      const isFlammable = (e) => e === WOOD || e === PLANT || e === OIL || e === GASOLINE || e === GUNPOWDER || e === FUSE || e === HYDROGEN || e === METHANE || e === SPONGE;
      const isConductive = (e) => e === WIRE || e === METAL || e === WATER || e === MERCURY;
      const isLiquid = (e) => EL[e] && EL[e].state === 2;
      const isPowder = (e) => EL[e] && EL[e].state === 1;
      const isSolidWall = (e) => EL[e] && (EL[e].state === 3 || e === CLONER || e === BHOLE || e === HEATER || e === COOLER || e === VIRUS);

      const root = document.createElement('div');
      root.className = 'psb-root';

      const canvasWrap = document.createElement('div');
      canvasWrap.className = 'psb-canvas-wrap';

      const canvas = document.createElement('canvas');
      canvas.className = 'psb-canvas';
      canvasWrap.appendChild(canvas);
      const ctx = canvas.getContext('2d');

      const hud = document.createElement('div');
      hud.className = 'psb-hud';
      const hudBadge = document.createElement('div');
      hudBadge.className = 'psb-badge';
      const hudSwatch = document.createElement('span');
      hudSwatch.className = 'psb-swatch';
      const hudText = document.createElement('span');
      hudBadge.append(hudSwatch, hudText);

      const hudFlags = document.createElement('div');
      hudFlags.className = 'psb-flags';
      hud.append(hudBadge, hudFlags);
      canvasWrap.appendChild(hud);

      const presetsPop = document.createElement('div');
      presetsPop.className = 'psb-presets-pop';
      presetsPop.hidden = true;
      presetsPop.innerHTML = `<div class="psb-presets-title">Optional Scenes</div>`;
      const PRESET_LIST = [
        { id: 'volcano', label: 'Volcano Eruption' },
        { id: 'c4circuit', label: 'C-4 Wire Detonator' },
        { id: 'antcolony', label: 'Ant Farm & Pond' },
        { id: 'fireworks', label: 'Firework Show' },
        { id: 'blackhole', label: 'Black Hole Vortex' },
        { id: 'nukelab', label: 'Thermite & Nuke Lab' },
      ];
      for (const pr of PRESET_LIST) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'psb-preset-btn';
        b.textContent = pr.label;
        b.addEventListener('click', () => {
          api.sfx.click();
          presetsPop.hidden = true;
          loadPreset(pr.id);
        });
        presetsPop.appendChild(b);
      }

      const dock = document.createElement('div');
      dock.className = 'psb-dock';
      const toolsRow = document.createElement('div');
      toolsRow.className = 'psb-tools';
      const catsRow = document.createElement('div');
      catsRow.className = 'psb-cats';
      const elsGrid = document.createElement('div');
      elsGrid.className = 'psb-els';
      dock.append(toolsRow, catsRow, elsGrid);

      root.append(canvasWrap, presetsPop, dock);
      api.stage.appendChild(root);
      api.setControls([]);

      const GW = 136;
      const GH = 156;
      const SIZE = GW * GH;
      const grid = new Uint8Array(SIZE);
      const life = new Uint8Array(SIZE);
      const shade = new Uint8Array(SIZE);
      const meta = new Uint8Array(SIZE);
      const temp = new Int16Array(SIZE);
      const stamp = new Uint16Array(SIZE);
      temp.fill(22);

      let tick = 0;
      let reactionsCount = 0;

      const simCanvas = document.createElement('canvas');
      simCanvas.width = GW;
      simCanvas.height = GH;
      const simCtx = simCanvas.getContext('2d');
      const imgData = simCtx.createImageData(GW, GH);
      const pxBuf = imgData.data;

      const glowCanvas = document.createElement('canvas');
      glowCanvas.width = 68;
      glowCanvas.height = 78;
      const glowCtx = glowCanvas.getContext('2d');

      let activeCat = 'powders';
      let activeEl = SAND;
      const BRUSH_SIZES = [1, 3, 6, 10];
      let brushIdx = 1;
      let brushShape = 'circle';
      let toolMode = 'draw';
      let paused = false;
      let gravityMode = 0;
      let thermalView = false;
      let glowEnabled = true;
      let wallBorders = true;
      let inspectText = '';
      let inspectTimer = 0;

      let cw = 300, ch = 300, dpr = 1;
      let rect = { x: 0, y: 0, w: 300, h: 300 };

      function resizeCanvas() {
        const r = canvasWrap.getBoundingClientRect();
        cw = Math.max(100, Math.floor(r.width));
        ch = Math.max(100, Math.floor(r.height));
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.floor(cw * dpr);
        canvas.height = Math.floor(ch * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const pad = 6;
        const scale = Math.min((cw - pad * 2) / GW, (ch - pad * 2) / GH);
        const w = Math.floor(GW * scale);
        const h = Math.floor(GH * scale);
        rect = { x: Math.floor((cw - w) / 2), y: Math.floor((ch - h) / 2), w, h };
      }
      resizeCanvas();
      const ro = new ResizeObserver(resizeCanvas);
      ro.observe(canvasWrap);

      function setCell(x, y, el, customLife, customMeta) {
        if (x < 0 || x >= GW || y < 0 || y >= GH) return;
        const i = y * GW + x;
        grid[i] = el;
        shade[i] = (Math.random() * 36) | 0;
        temp[i] = EL[el] ? EL[el].temp : 22;
        meta[i] = customMeta != null ? customMeta : 0;
        if (customLife != null) life[i] = customLife;
        else if (el === FIRE) life[i] = 16 + ((Math.random() * 24) | 0);
        else if (el === PLASMA) life[i] = 18 + ((Math.random() * 22) | 0);
        else if (el === STEAM) life[i] = 60 + ((Math.random() * 60) | 0);
        else if (el === SMOKE) life[i] = 45 + ((Math.random() * 45) | 0);
        else if (el === SPARK) life[i] = 10 + ((Math.random() * 10) | 0);
        else if (el === LIGHTNING) life[i] = 6;
        else if (el === FIREWORK) { life[i] = 28 + ((Math.random() * 24) | 0); meta[i] = (Math.random() * 6) | 0; }
        else if (el === ANT) { life[i] = 1; meta[i] = Math.random() < 0.5 ? 1 : 3; }
        else if (el === FISH) { life[i] = 1; meta[i] = Math.random() < 0.5 ? 1 : 3; }
        else if (el === NAPALM) life[i] = 90 + ((Math.random() * 60) | 0);
        else life[i] = 0;
      }

      function clearGrid() {
        grid.fill(EMPTY);
        life.fill(0);
        meta.fill(0);
        temp.fill(22);
        reactionsCount = 0;
      }

      function castLightning(sx, sy) {
        let x = sx, y = sy;
        reactionsCount += 3;
        api.sfx.explosion(false);
        api.juice.flash('#bae6fd', 0.14);
        for (let step = 0; step < GH; step++) {
          if (x < 0 || x >= GW || y < 0 || y >= GH) break;
          const i = y * GW + x;
          const cur = grid[i];
          if (cur === EMPTY || cur === STEAM || cur === SMOKE) {
            setCell(x, y, LIGHTNING, 7);
          } else if (cur === SAND) {
            setCell(x, y, GLASS);
            temp[i] = 1400;
            break;
          } else if (isConductive(cur)) {
            meta[i] = 12;
            temp[i] = 450;
            if (cur === WATER) setCell(x, y, STEAM);
            break;
          } else if (cur === C4 || cur === TNT || cur === GUNPOWDER || cur === HYDROGEN || cur === GASOLINE) {
            explode(x, y, cur === C4 ? 14 : 11, cur === C4);
            break;
          } else if (cur === NUKE) {
            nukeExplode(x, y);
            break;
          } else {
            temp[i] = 1500;
            setCell(x, Math.max(0, y - 1), FIRE);
            break;
          }
          y += 1;
          const r = Math.random();
          if (r < 0.32) x = Math.max(0, x - 1);
          else if (r < 0.64) x = Math.min(GW - 1, x + 1);
        }
      }

      function drawStamp(cx, cy, el) {
        if (el === LIGHTNING) {
          castLightning(cx, cy);
          return;
        }
        const r = BRUSH_SIZES[brushIdx];
        const r2 = r * r;
        const solidDraw = el === EMPTY || isSolidWall(el) || el === FIREWORK || el === ANT || el === FISH;
        for (let dy = -r; dy <= r; dy++) {
          for (let dx = -r; dx <= r; dx++) {
            if (brushShape === 'circle' && dx * dx + dy * dy > r2) continue;
            if (!solidDraw && r > 1 && Math.random() < 0.22) continue;
            if ((el === ANT || el === FISH || el === FIREWORK || el === NUKE) && (dx !== 0 || dy !== 0)) continue;
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
            const cur = grid[ny * GW + nx];
            if (el === EMPTY || cur === EMPTY || el === FIRE || el === SPARK || el === PLASMA || (el === FISH && cur === WATER)) {
              setCell(nx, ny, el);
            } else if (el === SPARK && isConductive(cur)) {
              meta[ny * GW + nx] = 10;
            }
          }
        }
      }

      function drawLineEl(x0, y0, x1, y1, el) {
        const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
        for (let s = 0; s <= steps; s++) {
          const ix = Math.round(x0 + ((x1 - x0) * s) / steps);
          const iy = Math.round(y0 + ((y1 - y0) * s) / steps);
          drawStamp(ix, iy, el);
        }
      }

      function floodFill(sx, sy, el) {
        if (sx < 0 || sx >= GW || sy < 0 || sy >= GH) return;
        const target = grid[sy * GW + sx];
        if (target === el) return;
        const q = [sx, sy];
        const visited = new Uint8Array(SIZE);
        visited[sy * GW + sx] = 1;
        let filled = 0;
        const MAX_FILL = 5000;
        while (q.length > 0 && filled < MAX_FILL) {
          const y = q.pop();
          const x = q.pop();
          setCell(x, y, el);
          filled++;
          const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
          for (const [dx, dy] of dirs) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
            const ni = ny * GW + nx;
            if (!visited[ni] && grid[ni] === target) {
              visited[ni] = 1;
              q.push(nx, ny);
            }
          }
        }
      }

      function explode(cx, cy, radius, heavy) {
        reactionsCount += heavy ? 12 : 6;
        api.sfx.explosion(radius >= 12);
        api.juice.shake(radius >= 12 ? 9 : 5, 0.84);
        api.juice.flash(heavy ? '#fef08a' : '#fb923c', heavy ? 0.22 : 0.15);
        const r2 = radius * radius;
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const d2 = dx * dx + dy * dy;
            if (d2 > r2) continue;
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
            const ni = ny * GW + nx;
            const cur = grid[ni];
            if (cur === BHOLE || cur === CLONER) continue;
            if (cur === OBSIDIAN && !heavy) continue;
            if (cur === BRICK && d2 > r2 * 0.45 && !heavy) continue;
            if (cur === NUKE && d2 > 4) {
              grid[ni] = EMPTY;
              nukeExplode(nx, ny);
              continue;
            }
            if ((cur === TNT || cur === C4 || cur === GUNPOWDER || cur === GASOLINE) && d2 > 6 && Math.random() < 0.22) {
              grid[ni] = EMPTY;
              explode(nx, ny, cur === C4 ? 13 : 9, cur === C4);
              continue;
            }
            if (d2 < r2 * 0.48) {
              setCell(nx, ny, Math.random() < 0.65 ? FIRE : (heavy ? PLASMA : SMOKE));
              temp[ni] = 900;
            } else if (Math.random() < 0.55) {
              setCell(nx, ny, Math.random() < 0.5 ? FIRE : SMOKE);
              temp[ni] = 480;
            }
          }
        }
      }

      function nukeExplode(cx, cy) {
        reactionsCount += 40;
        api.sfx.explosion(true);
        api.juice.shake(15, 0.88);
        api.juice.flash('#ffffff', 0.45);
        const radius = 28;
        const r2 = radius * radius;
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const d2 = dx * dx + dy * dy;
            if (d2 > r2) continue;
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
            const ni = ny * GW + nx;
            if (grid[ni] === BHOLE) continue;
            if (d2 < r2 * 0.35) {
              setCell(nx, ny, Math.random() < 0.55 ? PLASMA : FIRE);
              temp[ni] = 2000;
            } else if (d2 < r2 * 0.72) {
              setCell(nx, ny, Math.random() < 0.6 ? FIRE : SMOKE);
              temp[ni] = 1100;
            } else if (Math.random() < 0.65) {
              setCell(nx, ny, Math.random() < 0.4 ? ASH : SMOKE);
              temp[ni] = 550;
            }
          }
        }
      }

      function burstFirework(cx, cy, hueIdx) {
        reactionsCount += 8;
        api.sfx.pop();
        api.juice.flash('#f472b6', 0.1);
        const r = 9;
        for (let a = 0; a < 22; a++) {
          const ang = (a / 22) * Math.PI * 2 + Math.random() * 0.2;
          const dist = 2 + Math.random() * r;
          const nx = Math.round(cx + Math.cos(ang) * dist);
          const ny = Math.round(cy + Math.sin(ang) * dist);
          if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
          const pick = a % 3 === 0 ? SPARK : (a % 3 === 1 ? PLASMA : FIRE);
          setCell(nx, ny, pick, 22 + ((Math.random() * 18) | 0), hueIdx);
        }
      }

      function loadPreset(name) {
        clearGrid();
        if (name === 'volcano') {
          for (let y = Math.floor(GH * 0.52); y < GH; y++) {
            const halfW = Math.floor(((y - GH * 0.52) / (GH * 0.48)) * (GW * 0.44)) + 7;
            for (let x = Math.floor(GW / 2) - halfW; x <= Math.floor(GW / 2) + halfW; x++) {
              if (x < 0 || x >= GW) continue;
              const dist = Math.abs(x - GW / 2);
              if (dist < 6 && y < GH - 12) setCell(x, y, LAVA);
              else setCell(x, y, y > GH - 18 ? OBSIDIAN : STONE);
            }
          }
          for (let y = Math.floor(GH * 0.72); y < GH - 2; y++) {
            for (let x = 3; x < 24; x++) if (grid[y * GW + x] === EMPTY) setCell(x, y, WATER);
            for (let x = GW - 24; x < GW - 3; x++) if (grid[y * GW + x] === EMPTY) setCell(x, y, WATER);
          }
          for (let x = Math.floor(GW / 2) - 4; x <= Math.floor(GW / 2) + 4; x++) {
            setCell(x, GH - 5, CLONER, 0, LAVA);
          }
        } else if (name === 'c4circuit') {
          for (let y = GH - 38; y < GH - 8; y++) {
            for (let x = GW - 46; x < GW - 12; x++) {
              const border = y === GH - 38 || y === GH - 9 || x === GW - 46 || x === GW - 13;
              setCell(x, y, border ? BRICK : (y > GH - 24 ? C4 : EMPTY));
            }
          }
          for (let x = 14; x <= GW - 30; x++) {
            setCell(x, GH - 18, WIRE);
            setCell(x, GH - 17, WIRE);
          }
          setCell(14, GH - 19, SPARK);
          for (let x = 12; x < GW - 12; x++) setCell(x, GH - 4, STONE);
        } else if (name === 'antcolony') {
          for (let y = Math.floor(GH * 0.45); y < GH; y++) {
            for (let x = 0; x < GW; x++) {
              if (x > GW * 0.65 && y < GH * 0.68) setCell(x, y, WATER);
              else setCell(x, y, y < GH * 0.48 ? PLANT : DIRT);
            }
          }
          for (let i = 0; i < 14; i++) setCell(20 + i * 4, Math.floor(GH * 0.43), ANT);
          for (let i = 0; i < 5; i++) setCell(Math.floor(GW * 0.74) + i * 4, Math.floor(GH * 0.56), FISH);
        } else if (name === 'fireworks') {
          for (let x = 10; x < GW - 10; x++) setCell(x, GH - 6, METAL);
          for (let i = 0; i < 8; i++) {
            const bx = 20 + i * 14;
            setCell(bx, GH - 8, FIREWORK);
            setCell(bx, GH - 7, FUSE);
          }
          setCell(18, GH - 7, SPARK);
        } else if (name === 'blackhole') {
          const cx = Math.floor(GW / 2), cy = Math.floor(GH * 0.46);
          for (let dy = -3; dy <= 3; dy++) {
            for (let dx = -3; dx <= 3; dx++) {
              if (dx * dx + dy * dy <= 10) setCell(cx + dx, cy + dy, BHOLE);
            }
          }
          for (let i = 0; i < 6; i++) {
            const px = 14 + i * 22;
            setCell(px, 8, CLONER, 0, [SAND, WATER, LAVA, PLASMA, CRYO, ACID][i]);
          }
        } else if (name === 'nukelab') {
          for (let x = 28; x < GW - 28; x++) {
            for (let y = GH - 58; y < GH - 48; y++) setCell(x, y, METAL);
            for (let y = GH - 48; y < GH - 42; y++) setCell(x, y, STONE);
            setCell(x, GH - 8, OBSIDIAN);
          }
          for (let y = GH - 42; y < GH - 8; y++) {
            setCell(28, y, STONE);
            setCell(29, y, STONE);
            setCell(GW - 29, y, STONE);
            setCell(GW - 30, y, STONE);
          }
          for (let y = GH - 68; y < GH - 58; y++) {
            for (let x = Math.floor(GW / 2) - 10; x <= Math.floor(GW / 2) + 10; x++) {
              setCell(x, y, THERMITE);
            }
          }
          setCell(Math.floor(GW / 2), GH - 14, NUKE);
          setCell(Math.floor(GW / 2), GH - 70, FIRE);
        }
      }

      function swap(i, j) {
        const tg = grid[i]; grid[i] = grid[j]; grid[j] = tg;
        const tl = life[i]; life[i] = life[j]; life[j] = tl;
        const ts = shade[i]; shade[i] = shade[j]; shade[j] = ts;
        const tm = meta[i]; meta[i] = meta[j]; meta[j] = tm;
        const tt = temp[i]; temp[i] = temp[j]; temp[j] = tt;
        stamp[i] = tick;
        stamp[j] = tick;
      }

      function tryMove(x, y, nx, ny) {
        if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) {
          if (!wallBorders) {
            grid[y * GW + x] = EMPTY;
            life[y * GW + x] = 0;
            temp[y * GW + x] = 22;
            return true;
          }
          return false;
        }
        const i = y * GW + x;
        const j = ny * GW + nx;
        const a = grid[i], b = grid[j];
        if (b === EMPTY) {
          swap(i, j);
          return true;
        }
        if (EL[b] && EL[b].state !== 3 && EL[b].state !== 5 && EL[a].dens > EL[b].dens) {
          swap(i, j);
          return true;
        }
        return false;
      }

      function stepSim() {
        tick = (tick + 1) & 0xffff;
        if (tick === 0) { stamp.fill(0); tick = 1; }

        const gDir = gravityMode === 0 ? 1 : (gravityMode === 1 ? -1 : 0);
        const yStart = gDir >= 0 ? GH - 1 : 0;
        const yEnd = gDir >= 0 ? -1 : GH;
        const yStep = gDir >= 0 ? -1 : 1;

        for (let y = yStart; y !== yEnd; y += yStep) {
          const leftToRight = ((tick + y) & 1) === 0;
          const xStart = leftToRight ? 0 : GW - 1;
          const xEnd = leftToRight ? GW : -1;
          const xStep = leftToRight ? 1 : -1;

          for (let x = xStart; x !== xEnd; x += xStep) {
            const i = y * GW + x;
            const el = grid[i];
            if (el === EMPTY || stamp[i] === tick) continue;

            if ((tick & 7) === 0 && el !== LAVA && el !== FIRE && el !== PLASMA && el !== HEATER && el !== COOLER && el !== CRYO) {
              const t = temp[i];
              if (t > 24) temp[i] = t - 2;
              else if (t < 20) temp[i] = t + 1;
            }

            if (isConductive(el) && meta[i] > 0) {
              const chg = meta[i];
              if (chg >= 6) {
                const nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
                for (const [dx, dy] of nbs) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ni = ny * GW + nx;
                  const ne = grid[ni];
                  if (isConductive(ne) && meta[ni] === 0) {
                    meta[ni] = el === WIRE ? 11 : 9;
                    stamp[ni] = tick;
                  } else if (ne === C4) {
                    grid[ni] = EMPTY; explode(nx, ny, 15, true);
                  } else if (ne === TNT || ne === GUNPOWDER || ne === HYDROGEN || ne === GASOLINE) {
                    grid[ni] = EMPTY; explode(nx, ny, 10, false);
                  } else if (ne === NUKE) {
                    grid[ni] = EMPTY; nukeExplode(nx, ny);
                  } else if (ne === FUSE || ne === THERMITE) {
                    life[ni] = 40; temp[ni] = 1200;
                  } else if (ne === FIREWORK) {
                    life[ni] = Math.min(life[ni], 20);
                  }
                }
              }
              meta[i] = chg - 1;
            }

            if (el === ICE && temp[i] > 4) { setCell(x, y, WATER); continue; }
            if (el === SNOW && temp[i] > 2) { setCell(x, y, WATER); continue; }
            if (el === WATER && temp[i] < -6) { setCell(x, y, ICE); continue; }
            if (el === WATER && temp[i] > 105) { setCell(x, y, STEAM); continue; }
            if (el === SAND && temp[i] > 1100) { setCell(x, y, GLASS); reactionsCount++; continue; }

            if (isPowder(el)) {
              if (el === THERMITE && life[i] > 0) {
                life[i]--;
                temp[i] = 1850;
                reactionsCount++;
                const nbs = [[0, 1], [1, 0], [-1, 0], [0, -1]];
                for (const [dx, dy] of nbs) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ni = ny * GW + nx;
                  const ne = grid[ni];
                  if (ne === THERMITE && life[ni] === 0) { life[ni] = 55; temp[ni] = 1800; }
                  else if ((ne === METAL || ne === STONE || ne === BRICK || ne === GLASS) && Math.random() < 0.25) {
                    setCell(nx, ny, LAVA);
                  } else if (ne === EMPTY && Math.random() < 0.35) {
                    setCell(nx, ny, Math.random() < 0.5 ? SPARK : FIRE, 12);
                  } else if (ne === NUKE) {
                    grid[ni] = EMPTY; nukeExplode(nx, ny);
                  }
                }
                if (life[i] === 0) { setCell(x, y, LAVA); continue; }
              }

              if (el === SALT) {
                const dirs = [[0, 1], [1, 0], [-1, 0], [0, -1]];
                let dissolved = false;
                for (const [dx, dy] of dirs) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ne = grid[ny * GW + nx];
                  if (ne === ICE && Math.random() < 0.14) { setCell(nx, ny, WATER); reactionsCount++; }
                  else if (ne === WATER && Math.random() < 0.04) { setCell(x, y, EMPTY); dissolved = true; break; }
                }
                if (dissolved) continue;
              }

              if (el === SEED) {
                let wet = false, onSoil = false;
                for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ne = grid[ny * GW + nx];
                  if (ne === WATER) wet = true;
                  if (ne === DIRT || ne === PLANT || ne === SAND) onSoil = true;
                }
                if (wet && onSoil && Math.random() < 0.18) {
                  setCell(x, y, PLANT);
                  if (y > 1 && grid[(y - 1) * GW + x] === EMPTY) setCell(x, y - 1, PLANT);
                  reactionsCount++;
                  continue;
                }
              }

              if (gDir !== 0) {
                if (el === SNOW || el === ASH) {
                  const drift = Math.random() < 0.35 ? (Math.random() < 0.5 ? -1 : 1) : 0;
                  if (tryMove(x, y, x + drift, y + gDir)) continue;
                } else if (tryMove(x, y, x, y + gDir)) {
                  continue;
                }
                const dir = Math.random() < 0.5 ? -1 : 1;
                if (tryMove(x, y, x + dir, y + gDir)) continue;
                if (tryMove(x, y, x - dir, y + gDir)) continue;
              } else if (Math.random() < 0.12) {
                tryMove(x, y, x + (Math.random() < 0.5 ? -1 : 1), y + (Math.random() < 0.5 ? -1 : 1));
              }
              continue;
            }

            if (isLiquid(el)) {
              if (el === LAVA) {
                temp[i] = 1100;
                for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ni = ny * GW + nx;
                  const ne = grid[ni];
                  temp[ni] = Math.min(1800, temp[ni] + 120);
                  if (ne === WATER) {
                    setCell(x, y, Math.random() < 0.4 ? OBSIDIAN : STONE);
                    setCell(nx, ny, STEAM);
                    reactionsCount++;
                    break;
                  } else if (ne === CRYO) {
                    setCell(x, y, OBSIDIAN); setCell(nx, ny, STEAM); reactionsCount++; break;
                  } else if (ne === ICE || ne === SNOW) {
                    setCell(nx, ny, WATER); reactionsCount++;
                  } else if (ne === SAND && Math.random() < 0.08) {
                    setCell(nx, ny, GLASS); reactionsCount++;
                  } else if (ne === THERMITE) {
                    life[ni] = 55; temp[ni] = 1800;
                  } else if (isFlammable(ne) && Math.random() < 0.2) {
                    setCell(nx, ny, FIRE); reactionsCount++;
                  } else if (ne === TNT) {
                    grid[ni] = EMPTY; explode(nx, ny, 11, false);
                  } else if (ne === NUKE) {
                    grid[ni] = EMPTY; nukeExplode(nx, ny);
                  }
                }
                if (grid[i] !== LAVA) continue;
              } else if (el === ACID) {
                let consumed = false;
                for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ne = grid[ny * GW + nx];
                  if (ne !== EMPTY && ne !== ACID && ne !== GLASS && ne !== OBSIDIAN && ne !== CLONER && ne !== BHOLE && Math.random() < 0.14) {
                    setCell(nx, ny, Math.random() < 0.25 ? SMOKE : EMPTY);
                    reactionsCount++;
                    if (Math.random() < 0.42) { setCell(x, y, EMPTY); consumed = true; }
                    break;
                  }
                }
                if (consumed) continue;
              } else if (el === CRYO) {
                temp[i] = -185;
                for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ni = ny * GW + nx;
                  const ne = grid[ni];
                  temp[ni] = Math.max(-200, temp[ni] - 90);
                  if (ne === WATER) { setCell(nx, ny, ICE); reactionsCount++; }
                  else if (ne === LAVA) { setCell(nx, ny, OBSIDIAN); reactionsCount++; }
                  else if (ne === FIRE || ne === PLASMA) { setCell(nx, ny, SMOKE); reactionsCount++; }
                  else if (ne === VIRUS) { setCell(nx, ny, ICE); reactionsCount++; }
                }
              } else if (el === NAPALM) {
                if (life[i] > 0) life[i]--;
                if (life[i] === 0) { setCell(x, y, SMOKE); continue; }
                if (y > 0 && grid[(y - 1) * GW + x] === EMPTY && Math.random() < 0.3) setCell(x, y - 1, FIRE, 14);
                for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0]]) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ne = grid[ny * GW + nx];
                  if (isFlammable(ne) && Math.random() < 0.25) setCell(nx, ny, FIRE);
                  else if (ne === TNT) { grid[ny * GW + nx] = EMPTY; explode(nx, ny, 10, false); }
                }
              }

              if ((el === HONEY || el === SLIME || el === NAPALM) && Math.random() < 0.65) continue;
              if (el === LAVA && Math.random() < 0.35) continue;

              if (gDir !== 0) {
                if (tryMove(x, y, x, y + gDir)) continue;
                const dir = Math.random() < 0.5 ? -1 : 1;
                if (tryMove(x, y, x + dir, y + gDir)) continue;
                if (tryMove(x, y, x - dir, y + gDir)) continue;
                const spread = (el === WATER || el === GASOLINE || el === MERCURY) ? 3 : 2;
                for (let s = 1; s <= spread; s++) {
                  if (tryMove(x, y, x + dir * s, y)) break;
                  if (tryMove(x, y, x - dir * s, y)) break;
                }
              } else if (Math.random() < 0.2) {
                tryMove(x, y, x + (Math.random() < 0.5 ? -1 : 1), y + (Math.random() < 0.5 ? -1 : 1));
              }
              continue;
            }

            if (el === SPONGE) {
              if (meta[i] < 14) {
                for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ne = grid[ny * GW + nx];
                  if (ne === WATER || ne === OIL || ne === HONEY || ne === SLIME) {
                    setCell(nx, ny, EMPTY);
                    meta[i]++;
                    reactionsCount++;
                    break;
                  }
                }
              }
              continue;
            }

            if (el === PLANT) {
              if (Math.random() < 0.025) {
                for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  if (grid[ny * GW + nx] === WATER) {
                    setCell(nx, ny, PLANT);
                    reactionsCount++;
                    break;
                  }
                }
              }
              continue;
            }

            if (el === FUSE && life[i] > 0) {
              life[i]--;
              if (life[i] === 0) {
                for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ni = ny * GW + nx;
                  const ne = grid[ni];
                  if (ne === FUSE && life[ni] === 0) life[ni] = 4;
                  else if (ne === TNT || ne === GUNPOWDER || ne === GASOLINE) { grid[ni] = EMPTY; explode(nx, ny, 10, false); }
                  else if (ne === NUKE) { grid[ni] = EMPTY; nukeExplode(nx, ny); }
                  else if (ne === FIREWORK) { life[ni] = Math.min(life[ni], 22); }
                  else if (ne === THERMITE) { life[ni] = 55; }
                }
                setCell(x, y, Math.random() < 0.6 ? SPARK : ASH, 8);
              }
              continue;
            }

            if (el === FIRE || el === PLASMA || el === SPARK || el === LIGHTNING || el === STEAM || el === SMOKE || el === HYDROGEN || el === METHANE) {
              if (el === FIRE || el === PLASMA || el === SPARK || el === LIGHTNING || el === STEAM || el === SMOKE) {
                if (life[i] <= 1) {
                  setCell(x, y, el === STEAM && temp[i] < 45 ? WATER : EMPTY);
                  continue;
                }
                life[i]--;
              }

              if (el === LIGHTNING) continue;

              if (el === FIRE || el === PLASMA || el === SPARK) {
                const isPl = el === PLASMA;
                const isSp = el === SPARK;
                for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ni = ny * GW + nx;
                  const ne = grid[ni];
                  temp[ni] = Math.min(2200, temp[ni] + (isPl ? 320 : 85));
                  if (isSp && isConductive(ne) && meta[ni] === 0) {
                    meta[ni] = 11;
                    reactionsCount++;
                  } else if (ne === C4 && (isSp || isPl)) {
                    grid[ni] = EMPTY; explode(nx, ny, 15, true);
                  } else if (ne === TNT || ne === GUNPOWDER || ne === GASOLINE || ne === HYDROGEN) {
                    grid[ni] = EMPTY; explode(nx, ny, ne === TNT ? 11 : 8, false);
                  } else if (ne === NUKE) {
                    grid[ni] = EMPTY; nukeExplode(nx, ny);
                  } else if (ne === FUSE && life[ni] === 0) {
                    life[ni] = 4;
                  } else if (ne === THERMITE && life[ni] === 0) {
                    life[ni] = 55; temp[ni] = 1800;
                  } else if (ne === WATER && !isSp) {
                    setCell(nx, ny, STEAM);
                    if (!isPl) { setCell(x, y, EMPTY); break; }
                  } else if ((ne === WOOD || ne === PLANT || ne === OIL || ne === METHANE || ne === SPONGE) && Math.random() < (isPl ? 0.5 : 0.22)) {
                    setCell(nx, ny, Math.random() < 0.18 ? ASH : FIRE);
                    reactionsCount++;
                  } else if (isPl && ne === SAND) {
                    setCell(nx, ny, GLASS); reactionsCount++;
                  } else if (isPl && ne !== EMPTY && ne !== PLASMA && ne !== BHOLE && ne !== CLONER && Math.random() < 0.22) {
                    setCell(nx, ny, EMPTY); reactionsCount++;
                  } else if (ne === VIRUS) {
                    setCell(nx, ny, ASH); reactionsCount++;
                  }
                }
                if (grid[i] !== el) continue;
              }

              const riseDir = gDir === 0 ? (Math.random() < 0.5 ? -1 : 1) : -gDir;
              const dx = Math.random() < 0.5 ? -1 : (Math.random() < 0.5 ? 1 : 0);
              if (el === SPARK) {
                tryMove(x, y, x + (Math.random() < 0.5 ? -1 : 1), y + (Math.random() < 0.5 ? -1 : 1));
              } else {
                if (!tryMove(x, y, x + dx, y + riseDir)) {
                  tryMove(x, y, x + (Math.random() < 0.5 ? -1 : 1), y);
                }
              }
              continue;
            }

            if (el === FIREWORK) {
              if (life[i] <= 1 || y <= 3) {
                setCell(x, y, EMPTY);
                burstFirework(x, y, meta[i]);
                continue;
              }
              life[i]--;
              const nx = clamp(x + (Math.random() < 0.25 ? (Math.random() < 0.5 ? -1 : 1) : 0), 0, GW - 1);
              const ny = y - 1;
              if (ny >= 0 && grid[ny * GW + nx] === EMPTY) {
                swap(i, ny * GW + nx);
                if (Math.random() < 0.65) setCell(x, y, SPARK, 8);
              } else {
                setCell(x, y, EMPTY);
                burstFirework(x, y, meta[i]);
              }
              continue;
            }

            if (el === ANT) {
              let dir = meta[i] || 1;
              const dx = dir === 1 ? 1 : -1;
              if (Math.random() < 0.08) dir = dir === 1 ? 3 : 1;
              meta[i] = dir;

              let dead = false;
              for (const [hx, hy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
                const nx = x + hx, ny = y + hy;
                if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                const ne = grid[ny * GW + nx];
                if (ne === FIRE || ne === LAVA || ne === ACID || ne === PLASMA) {
                  setCell(x, y, ASH); dead = true; break;
                }
              }
              if (dead) continue;

              if (y + 1 < GH && grid[(y + 1) * GW + x] === EMPTY) {
                swap(i, (y + 1) * GW + x);
                continue;
              }
              const tx = x + dx;
              const ty = y + (Math.random() < 0.28 ? -1 : (Math.random() < 0.35 ? 1 : 0));
              if (tx >= 0 && tx < GW && ty >= 0 && ty < GH) {
                const ti = ty * GW + tx;
                const te = grid[ti];
                if (te === EMPTY) {
                  swap(i, ti);
                } else if ((te === DIRT || te === SAND || te === WOOD || te === PLANT) && Math.random() < 0.45) {
                  setCell(tx, ty, EMPTY);
                  swap(i, ti);
                  reactionsCount++;
                } else {
                  meta[i] = dir === 1 ? 3 : 1;
                }
              } else {
                meta[i] = dir === 1 ? 3 : 1;
              }
              continue;
            }

            if (el === FISH) {
              let dir = meta[i] || 1;
              const dx = dir === 1 ? 1 : -1;
              if (Math.random() < 0.06) dir = dir === 1 ? 3 : 1;
              meta[i] = dir;
              const dy = Math.random() < 0.25 ? (Math.random() < 0.5 ? -1 : 1) : 0;
              const tx = x + dx, ty = y + dy;
              if (tx >= 0 && tx < GW && ty >= 0 && ty < GH && grid[ty * GW + tx] === WATER) {
                swap(i, ty * GW + tx);
              } else if (y + 1 < GH && grid[(y + 1) * GW + x] === EMPTY) {
                swap(i, (y + 1) * GW + x);
              } else {
                meta[i] = dir === 1 ? 3 : 1;
              }
              continue;
            }

            if (el === VIRUS) {
              if (Math.random() < 0.09) {
                const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
                const [dx, dy] = dirs[(Math.random() * 4) | 0];
                const nx = x + dx, ny = y + dy;
                if (nx >= 0 && nx < GW && ny >= 0 && ny < GH) {
                  const ne = grid[ny * GW + nx];
                  if (ne !== EMPTY && ne !== VIRUS && ne !== OBSIDIAN && ne !== GLASS && ne !== BHOLE && ne !== CLONER && ne !== FIRE && ne !== LAVA && ne !== ACID && ne !== PLASMA && ne !== CRYO) {
                    setCell(nx, ny, VIRUS);
                    reactionsCount++;
                  }
                }
              }
              continue;
            }

            if (el === CLONER) {
              const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
              if (meta[i] === 0) {
                for (const [dx, dy] of dirs) {
                  const nx = x + dx, ny = y + dy;
                  if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                  const ne = grid[ny * GW + nx];
                  if (ne !== EMPTY && ne !== CLONER && ne !== BHOLE) {
                    meta[i] = ne;
                    break;
                  }
                }
              } else if (Math.random() < 0.32) {
                const [dx, dy] = dirs[(Math.random() * 4) | 0];
                const nx = x + dx, ny = y + dy;
                if (nx >= 0 && nx < GW && ny >= 0 && ny < GH && grid[ny * GW + nx] === EMPTY) {
                  setCell(nx, ny, meta[i]);
                }
              }
              continue;
            }

            if (el === BHOLE) {
              const R = 13;
              for (let k = 0; k < 10; k++) {
                const dx = ((Math.random() * (R * 2 + 1)) | 0) - R;
                const dy = ((Math.random() * (R * 2 + 1)) | 0) - R;
                if (dx === 0 && dy === 0) continue;
                const nx = x + dx, ny = y + dy;
                if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                const ni = ny * GW + nx;
                const ne = grid[ni];
                if (ne === EMPTY || ne === BHOLE) continue;
                const d2 = dx * dx + dy * dy;
                if (d2 <= 5) {
                  setCell(nx, ny, EMPTY);
                  reactionsCount++;
                } else {
                  const sx = nx - Math.sign(dx);
                  const sy = ny - Math.sign(dy);
                  if (sx >= 0 && sx < GW && sy >= 0 && sy < GH && grid[sy * GW + sx] === EMPTY) {
                    swap(ni, sy * GW + sx);
                  }
                }
              }
              continue;
            }

            if (el === HEATER) {
              temp[i] = 950;
              for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
                const nx = x + dx, ny = y + dy;
                if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                const ni = ny * GW + nx;
                temp[ni] = Math.min(1400, temp[ni] + 45);
                if (isFlammable(grid[ni]) && Math.random() < 0.08) setCell(nx, ny, FIRE);
              }
              continue;
            }

            if (el === COOLER) {
              temp[i] = -160;
              for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
                const nx = x + dx, ny = y + dy;
                if (nx < 0 || nx >= GW || ny < 0 || ny >= GH) continue;
                const ni = ny * GW + nx;
                temp[ni] = Math.max(-190, temp[ni] - 35);
                if (grid[ni] === LAVA && Math.random() < 0.25) setCell(nx, ny, OBSIDIAN);
                else if (grid[ni] === FIRE) setCell(nx, ny, SMOKE);
              }
              continue;
            }
          }
        }
      }

      function thermalRGB(t) {
        if (t <= -20) {
          const k = clamp((t + 180) / 160, 0, 1);
          return [Math.round(20 * k), Math.round(180 - 110 * k), Math.round(255 - 80 * k)];
        }
        if (t <= 80) {
          const k = clamp((t + 20) / 100, 0, 1);
          return [Math.round(18 + 38 * k), Math.round(22 + 12 * k), Math.round(92 - 22 * k)];
        }
        if (t <= 600) {
          const k = clamp((t - 80) / 520, 0, 1);
          return [Math.round(56 + 199 * k), Math.round(34 + 98 * k), Math.round(70 * (1 - k))];
        }
        const k = clamp((t - 600) / 1000, 0, 1);
        return [255, Math.round(132 + 123 * k), Math.round(255 * k)];
      }

      function renderSimBuffers() {
        glowCtx.clearRect(0, 0, 68, 78);
        for (let i = 0; i < SIZE; i++) {
          const el = grid[i];
          const p = i * 4;
          let r, g, b;

          if (thermalView) {
            const c = thermalRGB(temp[i]);
            const dim = el === EMPTY ? 0.55 : 1;
            r = (c[0] * dim) | 0;
            g = (c[1] * dim) | 0;
            b = (c[2] * dim) | 0;
          } else {
            const base = EL[el] ? EL[el].rgb : [16, 17, 22];
            const sh = shade[i] - 18;
            r = base[0] + sh;
            g = base[1] + sh;
            b = base[2] + sh;

            if (el === EMPTY) {
              r = 14; g = 15; b = 21;
            } else if (el === FIRE) {
              const hot = clamp(life[i] / 36, 0, 1);
              r = 255; g = Math.round(80 + hot * 170); b = Math.round(hot * 75);
            } else if (el === LAVA) {
              const pulse = Math.sin(tick * 0.14 + (i % 29)) * 22;
              r = 252; g = Math.round(74 + pulse); b = 20;
            } else if (el === WATER) {
              const shw = Math.sin(tick * 0.12 + (i % 19)) * 12;
              r = 40; g = Math.round(156 + shw); b = 238;
            } else if (el === BRICK) {
              const gx = i % GW, gy = (i / GW) | 0;
              if ((gy & 3) === 0 || ((gx + ((gy >> 2) & 1) * 4) & 7) === 0) {
                r = 110; g = 96; b = 88;
              }
            } else if (el === THERMITE && life[i] > 0) {
              r = 255; g = 244; b = 210;
            } else if (el === FUSE && life[i] > 0) {
              r = 255; g = 210; b = 80;
            } else if (isConductive(el) && meta[i] > 4) {
              r = 255; g = 248; b = 138;
            } else if (el === SPONGE && meta[i] > 0) {
              r -= meta[i] * 5; g -= meta[i] * 4; b += meta[i] * 4;
            } else if (el === BHOLE) {
              const pulse = Math.sin(tick * 0.16 + (i % 17)) * 18;
              r = 34 + pulse; g = 10; b = 68 + pulse;
            }
          }

          pxBuf[p] = clamp(r, 0, 255);
          pxBuf[p + 1] = clamp(g, 0, 255);
          pxBuf[p + 2] = clamp(b, 0, 255);
          pxBuf[p + 3] = 255;

          if (glowEnabled && !thermalView && (el === FIRE || el === LAVA || el === SPARK || el === LIGHTNING || el === PLASMA || el === ACID || el === NUKE || (el === THERMITE && life[i] > 0) || (isConductive(el) && meta[i] > 6))) {
            const gx = (i % GW) >> 1;
            const gy = ((i / GW) | 0) >> 1;
            glowCtx.fillStyle = el === ACID || el === NUKE ? 'rgba(155,248,52,0.55)'
              : el === PLASMA ? 'rgba(232,121,249,0.65)'
              : el === LIGHTNING ? 'rgba(125,211,252,0.8)'
              : el === SPARK || (isConductive(el) && meta[i] > 6) ? 'rgba(255,248,160,0.72)'
              : 'rgba(255,112,32,0.55)';
            glowCtx.fillRect(gx, gy, 2, 2);
          }
        }
        simCtx.putImageData(imgData, 0, 0);
      }

      let pointer = { down: false, gx: 0, gy: 0, sx: 0, sy: 0, px: 0 };

      function toGrid(e) {
        const r = canvas.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        return {
          gx: clamp(Math.floor(((x - rect.x) / Math.max(1, rect.w)) * GW), 0, GW - 1),
          gy: clamp(Math.floor(((y - rect.y) / Math.max(1, rect.h)) * GH), 0, GH - 1),
          px: x,
        };
      }

      function paintSound(px) {
        const pan = panOf(px, cw);
        if (isPowder(activeEl)) api.sfx.sandSlice(0.35, pan);
        else if (isLiquid(activeEl)) api.sfx.slimeKnead(0.28, pan, false);
        else if (activeEl === FIRE || activeEl === PLASMA || activeEl === SPARK) api.sfx.soapPeel(0.4, pan, false);
      }

      function onDown(e) {
        presetsPop.hidden = true;
        const p = toGrid(e);
        pointer = { down: true, gx: p.gx, gy: p.gy, sx: p.gx, sy: p.gy, px: p.px };
        if (toolMode === 'pick') {
          const i = p.gy * GW + p.gx;
          const hit = grid[i];
          const info = EL[hit] || EL[EMPTY];
          inspectText = `${info.name} · ${temp[i]}°C`;
          inspectTimer = 150;
          if (hit !== EMPTY) {
            activeEl = hit;
            const foundCat = CATEGORIES.find((c) => c.els.includes(hit));
            if (foundCat) activeCat = foundCat.key;
            renderCategories();
            renderElements();
          }
          updateHUD();
          api.sfx.click();
          pointer.down = false;
          return;
        }
        if (toolMode === 'fill') {
          floodFill(p.gx, p.gy, activeEl);
          api.sfx.pop();
          pointer.down = false;
          return;
        }
        if (toolMode === 'draw') {
          drawStamp(p.gx, p.gy, activeEl);
          paintSound(p.px);
        }
      }

      function onMove(e) {
        if (!pointer.down) return;
        const p = toGrid(e);
        if (toolMode === 'draw') {
          if (activeEl === LIGHTNING) {
            if ((tick & 3) === 0) castLightning(p.gx, p.gy);
          } else {
            drawLineEl(pointer.gx, pointer.gy, p.gx, p.gy, activeEl);
          }
        }
        pointer.gx = p.gx;
        pointer.gy = p.gy;
        pointer.px = p.px;
      }

      function onUp() {
        if (!pointer.down) return;
        if (toolMode === 'line') {
          drawLineEl(pointer.sx, pointer.sy, pointer.gx, pointer.gy, activeEl);
          api.sfx.click();
        }
        pointer.down = false;
      }

      canvas.addEventListener('pointerdown', onDown);
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);

      function updateHUD() {
        const info = EL[activeEl] || EL[SAND];
        hudSwatch.style.background = info.col;
        const modeLabel = toolMode === 'draw' ? `R${BRUSH_SIZES[brushIdx]}` : toolMode.toUpperCase();
        hudText.textContent = inspectTimer > 0 && inspectText ? inspectText : `${info.name} · ${modeLabel}`;

        hudFlags.innerHTML = '';
        if (paused) hudFlags.innerHTML += '<span class="psb-flag">PAUSED</span>';
        if (gravityMode === 1) hudFlags.innerHTML += '<span class="psb-flag">GRAV ↑</span>';
        else if (gravityMode === 2) hudFlags.innerHTML += '<span class="psb-flag">ZERO-G</span>';
        if (thermalView) hudFlags.innerHTML += '<span class="psb-flag is-therm">THERMAL</span>';
      }

      function renderTools() {
        toolsRow.innerHTML = '';
        const addBtn = (label, onClick, cls = '') => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'psb-tbtn' + (cls ? ' ' + cls : '');
          b.textContent = label;
          b.addEventListener('click', () => { api.sfx.click(); onClick(); });
          toolsRow.appendChild(b);
          return b;
        };
        const addSep = () => {
          const s = document.createElement('span');
          s.className = 'psb-tsep';
          toolsRow.appendChild(s);
        };

        addBtn(paused ? '▶ Play' : '⏸ Pause', () => { paused = !paused; renderTools(); updateHUD(); }, paused ? 'is-on' : '');
        if (paused) {
          addBtn('⏭ Step', () => { stepSim(); renderSimBuffers(); });
        }
        addSep();
        addBtn(`Size ${BRUSH_SIZES[brushIdx]}`, () => { brushIdx = (brushIdx + 1) % BRUSH_SIZES.length; renderTools(); updateHUD(); });
        addBtn(brushShape === 'circle' ? '●' : '■', () => { brushShape = brushShape === 'circle' ? 'square' : 'circle'; renderTools(); });
        addSep();
        addBtn('✎ Draw', () => { toolMode = 'draw'; renderTools(); updateHUD(); }, toolMode === 'draw' ? 'is-on' : '');
        addBtn('╱ Line', () => { toolMode = 'line'; renderTools(); updateHUD(); }, toolMode === 'line' ? 'is-on' : '');
        addBtn('Fill', () => { toolMode = 'fill'; renderTools(); updateHUD(); }, toolMode === 'fill' ? 'is-on' : '');
        addBtn('🔍 Pick', () => { toolMode = 'pick'; renderTools(); updateHUD(); }, toolMode === 'pick' ? 'is-on' : '');
        addSep();
        const gravLabels = ['Grav ↓', 'Grav ↑', 'Zero-G'];
        addBtn(gravLabels[gravityMode], () => { gravityMode = (gravityMode + 1) % 3; renderTools(); updateHUD(); }, gravityMode !== 0 ? 'is-on' : '');
        addBtn('🌡 Heat', () => { thermalView = !thermalView; renderTools(); updateHUD(); }, thermalView ? 'is-therm' : '');
        addBtn('Clear', () => { clearGrid(); api.setScore(0, '0'); }, 'is-danger');
        addSep();
        addBtn('Presets ▾', () => { presetsPop.hidden = !presetsPop.hidden; });
      }

      function renderCategories() {
        catsRow.innerHTML = '';
        for (const cat of CATEGORIES) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'psb-cat' + (cat.key === activeCat ? ' is-active' : '');
          b.textContent = cat.label;
          b.addEventListener('click', () => {
            api.sfx.click();
            activeCat = cat.key;
            renderCategories();
            renderElements();
          });
          catsRow.appendChild(b);
        }
      }

      function renderElements() {
        elsGrid.innerHTML = '';
        const cat = CATEGORIES.find((c) => c.key === activeCat) || CATEGORIES[0];
        for (const id of cat.els) {
          const info = EL[id];
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'psb-el' + (id === activeEl ? ' is-active' : '');
          b.innerHTML = `<span class="psb-el-dot" style="background:${info.col}"></span><span class="psb-el-lbl">${info.name}</span>`;
          b.addEventListener('click', () => {
            api.sfx.click();
            activeEl = id;
            if (toolMode === 'pick') toolMode = 'draw';
            renderElements();
            renderTools();
            updateHUD();
          });
          elsGrid.appendChild(b);
        }
      }

      api.onReset(() => {
        clearGrid();
        paused = false;
        gravityMode = 0;
        thermalView = false;
        renderTools();
        updateHUD();
        api.setScore(0, '0');
      });

      const cfg = api.setSettings([
        { key: 'simSpeed', label: 'Simulation Speed', sub: 'Physics ticks per frame', type: 'select', default: '1', options: [
          { value: '1', label: '1x Normal' },
          { value: '2', label: '2x Fast' },
          { value: '3', label: '3x Turbo' },
        ]},
        { key: 'glow', label: 'Heat & Plasma Glow', sub: 'Additive bloom on fire, lava & sparks', type: 'toggle', default: true },
        { key: 'walls', label: 'Solid Borders', sub: 'Keep elements inside the frame (off = void edges)', type: 'toggle', default: true },
      ], (next, key) => {
        if (key === 'glow') glowEnabled = !!next.glow;
        if (key === 'walls') wallBorders = !!next.walls;
      });
      glowEnabled = cfg.glow !== false;
      wallBorders = cfg.walls !== false;

      // Start on a clean BLANK canvas!
      clearGrid();
      renderTools();
      renderCategories();
      renderElements();
      updateHUD();

      let raf = 0;
      let lastTime = performance.now();

      function frame(now) {
        const dt = clamp(now - lastTime, 4, 32);
        lastTime = now;
        api.juice.step(dt);

        if (inspectTimer > 0) {
          inspectTimer--;
          if (inspectTimer === 0) updateHUD();
        }

        if (pointer.down && toolMode === 'draw') {
          if (activeEl === LIGHTNING) {
            if ((tick & 4) === 0) castLightning(pointer.gx, pointer.gy);
          } else {
            drawStamp(pointer.gx, pointer.gy, activeEl);
          }
        }

        if (!paused) {
          const simSteps = clamp(Number(cfg.simSpeed) || 1, 1, 3);
          for (let s = 0; s < simSteps; s++) stepSim();
        }
        renderSimBuffers();

        if (reactionsCount > 0 && (tick % 20 === 0)) {
          api.setScore(reactionsCount, `${reactionsCount} rx`);
        }

        ctx.save();
        api.juice.applyCamera(ctx);
        ctx.fillStyle = '#090a0e';
        ctx.fillRect(0, 0, cw, ch);

        ctx.save();
        roundRectPath(ctx, rect.x - 2, rect.y - 2, rect.w + 4, rect.h + 4, 8);
        ctx.fillStyle = '#12141c';
        ctx.fill();
        ctx.strokeStyle = wallBorders ? 'rgba(255,255,255,0.14)' : 'rgba(245,158,11,0.35)';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        roundRectPath(ctx, rect.x, rect.y, rect.w, rect.h, 6);
        ctx.clip();

        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(simCanvas, rect.x, rect.y, rect.w, rect.h);

        if (glowEnabled && !thermalView) {
          ctx.save();
          ctx.imageSmoothingEnabled = true;
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.52;
          ctx.drawImage(glowCanvas, rect.x, rect.y, rect.w, rect.h);
          ctx.globalAlpha = 0.28;
          ctx.drawImage(glowCanvas, rect.x - 8, rect.y - 8, rect.w + 16, rect.h + 16);
          ctx.restore();
        }

        if (pointer.down) {
          const toScreenX = (gx) => rect.x + ((gx + 0.5) / GW) * rect.w;
          const toScreenY = (gy) => rect.y + ((gy + 0.5) / GH) * rect.h;
          if (toolMode === 'line') {
            ctx.beginPath();
            ctx.moveTo(toScreenX(pointer.sx), toScreenY(pointer.sy));
            ctx.lineTo(toScreenX(pointer.gx), toScreenY(pointer.gy));
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
            ctx.lineWidth = Math.max(2, (BRUSH_SIZES[brushIdx] * 2 / GW) * rect.w);
            ctx.lineCap = 'round';
            ctx.stroke();
          } else if (toolMode === 'draw') {
            const sx = toScreenX(pointer.gx);
            const sy = toScreenY(pointer.gy);
            const sr = Math.max(4, (BRUSH_SIZES[brushIdx] / GW) * rect.w);
            ctx.strokeStyle = 'rgba(255,255,255,0.7)';
            ctx.lineWidth = 1.25;
            if (brushShape === 'square') {
              ctx.strokeRect(sx - sr, sy - sr, sr * 2, sr * 2);
            } else {
              ctx.beginPath();
              ctx.arc(sx, sy, sr, 0, Math.PI * 2);
              ctx.stroke();
            }
          }
        }

        ctx.restore();
        api.juice.drawFX(ctx, cw, ch);
        ctx.restore();

        raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);

      return () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        canvas.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        root.remove();
      };
    },
  });
})();
