/* ==========================================================================
   llc-rifts.js — Bold Blocky Rift Silhouettes (Zero Thin Cracks),
   Authentic Site-Matched Live Mini-Worlds, Real Satellite Earth,
   2.5D Smooth Terrain, Animated Fractal, Street Museum, Cozy Couch Living Room,
   Animated THE VOID Logo & Site-Inspired Pop-Out Icons
   ========================================================================== */

window.LLCRifts = (() => {
  /* ------------------------------------------------------------------------
     Deterministic PRNG & Bold Blocky / Angular Rift Geometry
     Clean, chunky blocky pixel-stepped cracks (for pixel sites) and bold
     angular torn rifts (for smooth sites) — ZERO spindly thin hairline veins!
     Coordinate space: 600 x 200 (portal), SVG overflows [-24..624] x [-20..220]
     ------------------------------------------------------------------------ */
  function mkRng(seed) {
    let s = (seed * 16807) % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 48271) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function quant(v, step) {
    return Math.round(v / step) * step;
  }

  // Convert polyline to crisp chunky 90-degree pixel staircase segments
  function stepify(pts, stepX = 12, stepY = 10) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = [quant(pts[i][0], stepX), quant(pts[i][1], stepY)];
      if (!out.length) {
        out.push(p);
        continue;
      }
      const prev = out[out.length - 1];
      if (prev[0] === p[0] && prev[1] === p[1]) continue;
      if (prev[0] !== p[0] && prev[1] !== p[1]) {
        const midX = quant((prev[0] + p[0]) * 0.5, stepX);
        if (midX !== prev[0] && midX !== p[0]) {
          out.push([midX, prev[1]], [midX, p[1]]);
        } else {
          out.push([p[0], prev[1]]);
        }
      }
      out.push(p);
    }
    return out;
  }

  function buildCrackGeometry(site) {
    const isFeatured = !!site.featured;
    const W = isFeatured ? 1200 : 600;
    const H = isFeatured ? 240 : 200;
    const r = mkRng(site.seed || 42);
    const isPx = !!site.pixel;

    let poly;

    if (isPx) {
      // Chunky, bold blocky pixel-stepped rift (inspired by the beloved blocky style,
      // with bigger bold notched corners & deep pixel bites — zero thin hairlines!)
      const segs = isFeatured ? 16 : 9;
      const topNotch = 2 + Math.floor(r() * Math.max(4, segs - 4));
      const botNotch = 2 + Math.floor(r() * Math.max(4, segs - 4));
      const topPts = [];
      const botPts = [];

      const leftIn = 12 + Math.floor(r() * 2) * 12;
      const rightIn = W - 12 - Math.floor(r() * 2) * 12;
      const leftMidY = Math.round(H * 0.35 / 10) * 10 + Math.floor(r() * 5) * 10;
      const rightMidY = Math.round(H * 0.35 / 10) * 10 + Math.floor(r() * 5) * 10;

      for (let i = 1; i < segs; i++) {
        const u = i / segs;
        const x = leftIn + u * (rightIn - leftIn);
        let y = 10 + Math.floor(r() * 2) * 10;
        if (i === 1 || i === segs - 1) y += 10;
        if (i === topNotch) y = 30; // bigger bold blocky crack notch!
        topPts.push([x, y]);
      }
      for (let i = segs - 1; i >= 1; i--) {
        const u = i / segs;
        const x = leftIn + u * (rightIn - leftIn);
        let y = H - 10 - Math.floor(r() * 2) * 10;
        if (i === 1 || i === segs - 1) y -= 10;
        if (i === botNotch) y = H - 30; // bigger bold blocky crack notch!
        botPts.push([x, y]);
      }

      const raw = [
        [0, leftMidY],
        [leftIn, Math.max(20, leftMidY - 40)],
        ...topPts,
        [rightIn, Math.max(20, rightMidY - 40)],
        [W, rightMidY],
        [rightIn, Math.min(H - 20, rightMidY + 40)],
        ...botPts,
        [leftIn, Math.min(H - 20, leftMidY + 40)],
      ];
      poly = stepify(raw, 12, 10);
    } else {
      // Bold, clean angular torn rift (strong geometric facets + 1-2 big wide crack notches)
      const segs = isFeatured ? 18 : 10;
      const leftY = H * 0.41 + r() * (H * 0.18);
      const rightY = H * 0.41 + r() * (H * 0.18);
      const topBite = 2 + Math.floor(r() * (isFeatured ? 6 : 5));
      const topBite2 = isFeatured ? 10 + Math.floor(r() * 5) : -1;
      const botBite = 2 + Math.floor(r() * (isFeatured ? 6 : 5));
      const botBite2 = isFeatured ? 10 + Math.floor(r() * 5) : -1;

      const topPts = [];
      const botPts = [];
      for (let i = 1; i < segs; i++) {
        const u = i / segs + (r() - 0.5) * (isFeatured ? 0.02 : 0.035);
        const x = 18 + u * (W - 36);
        let y = 10 + r() * 12;
        if (i === 1 || i === segs - 1) y += 10;
        if (i === topBite || i === topBite2) y = 30 + r() * 6;
        topPts.push([x, y]);
      }
      for (let i = segs - 1; i >= 1; i--) {
        const u = i / segs + (r() - 0.5) * (isFeatured ? 0.02 : 0.035);
        const x = 18 + u * (W - 36);
        let y = H - 10 - r() * 12;
        if (i === 1 || i === segs - 1) y -= 10;
        if (i === botBite || i === botBite2) y = H - 30 - r() * 6;
        botPts.push([x, y]);
      }

      poly = [
        [4, leftY],
        [24, Math.max(18, leftY - 48)],
        ...topPts,
        [W - 24, Math.max(18, rightY - 48)],
        [W - 4, rightY],
        [W - 24, Math.min(H - 18, rightY + 48)],
        ...botPts,
        [24, Math.min(H - 18, leftY + 48)],
      ].map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
    }

    const clipPolygon =
      'polygon(' +
      poly.map(([x, y]) => `${((x / W) * 100).toFixed(2)}% ${((y / H) * 100).toFixed(2)}%`).join(', ') +
      ')';

    const polyPath =
      'M ' + poly.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ') + ' Z';

    // Chunky detached floating corner blocks/shards (bigger & cleaner, zero thin lines!)
    const shards = [];
    const shardSpots = isFeatured
      ? [
          [16 + r() * 20, 6 - r() * 12],
          [W * 0.34 + r() * 30, 4 - r() * 10],
          [W - 24 - r() * 20, 6 - r() * 12],
          [18 + r() * 22, H - 6 + r() * 12],
          [W * 0.66 - r() * 30, H - 4 + r() * 10],
          [W - 28 - r() * 22, H - 6 + r() * 12],
        ]
      : [
          [12 + r() * 18, 6 - r() * 12],
          [W - 22 - r() * 18, 6 - r() * 12],
          [16 + r() * 20, H - 6 + r() * 12],
          [W - 26 - r() * 20, H - 6 + r() * 12],
        ];
    for (let k = 0; k < shardSpots.length; k++) {
      const [sx, sy] = shardSpots[k];
      const cls = k % 2 === 0 ? 'rift-shard is-accent' : 'rift-shard is-dark';
      if (isPx) {
        const sz = 7 + Math.floor(r() * 5);
        shards.push(`<rect class="${cls}" x="${quant(sx, 2)}" y="${quant(sy, 2)}" width="${sz}" height="${sz}" />`);
      } else {
        const s1 = (isFeatured ? 8 : 6) + r() * 5;
        const s2 = (isFeatured ? 7 : 5) + r() * 5;
        const a1 = r() * Math.PI * 2;
        const p1 = [sx + Math.cos(a1) * s1, sy + Math.sin(a1) * s1];
        const p2 = [sx + Math.cos(a1 + 2.2) * s2, sy + Math.sin(a1 + 2.2) * s2];
        const p3 = [sx + Math.cos(a1 + 4.3) * (s1 * 0.85), sy + Math.sin(a1 + 4.3) * (s1 * 0.85)];
        shards.push(`<polygon class="${cls}" points="${p1[0].toFixed(1)},${p1[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)} ${p3[0].toFixed(1)},${p3[1].toFixed(1)}" />`);
      }
    }

    const vbW = W + 48;
    const vbH = H + 40;
    const svgMarkup = `
      <svg class="rift-fracture-svg" viewBox="-24 -20 ${vbW} ${vbH}" preserveAspectRatio="none" aria-hidden="true">
        <g class="crack-shards">${shards.join('')}</g>
        <path class="crack-outline-dark" d="${polyPath}" fill="none" stroke-width="${isPx ? 5 : isFeatured ? 4.8 : 4}" stroke-linejoin="${isPx ? 'miter' : 'round'}" />
        <path class="crack-outline-glow" d="${polyPath}" fill="none" stroke-width="${isPx ? 3.2 : isFeatured ? 3.1 : 2.6}" stroke-linejoin="${isPx ? 'miter' : 'round'}" />
      </svg>
    `;

    return { clipPolygon, svgMarkup };
  }

  /* ------------------------------------------------------------------------
     Exact W.A.M. Pixel Bitmap Title SVG
     ------------------------------------------------------------------------ */
  const WG = {
    W: [12, 3951, 1902, 1902, 1902, 1902, 1902, 1902, 1830, 2046, 1023, 0],
    '.': [3, 0, 0, 0, 0, 0, 0, 0, 0, 7, 7, 0],
    A: [10, 510, 252, 462, 462, 462, 510, 510, 462, 462, 975, 0],
    M: [12, 1023, 2046, 1830, 1902, 1902, 1902, 1902, 1902, 1902, 3951, 0],
  };

  function wamSVG(str) {
    let x = 0;
    let d = '';
    for (const ch of str) {
      const gl = WG[ch];
      if (!gl) { x += 4; continue; }
      for (let r = 0; r < 11; r++) {
        const m = gl[r + 1];
        let c = 0;
        while (c < gl[0]) {
          if ((m >> c) & 1) {
            let e = c;
            while (e < gl[0] && ((m >> e) & 1)) e++;
            d += `M${x + c} ${r}h${e - c}v1h${c - e}z`;
            c = e;
          } else c++;
        }
      }
      x += gl[0] + 1;
    }
    return `<svg class="title-wam-svg" viewBox="0 0 ${x} 12" shape-rendering="crispEdges" aria-hidden="true"><path fill="#0e2217" transform="translate(1 1)" d="${d}"/><path fill="#ffffff" d="${d}"/></svg>`;
  }

  /* ------------------------------------------------------------------------
     Equalized BIG Authentic In-Game Titles (Zero Descriptions)
     ------------------------------------------------------------------------ */
  function buildTitleHTML(site, assetBase) {
    if (site.titleStyle === 'void-anim' && site.titleImg) {
      return `
        <div class="void-title-anim">
          <div class="void-title-aura" aria-hidden="true"></div>
          <img class="rift-title-img tall void-logo-img" src="${assetBase}${site.titleImg}" alt="${site.title}" draggable="false" />
        </div>
      `;
    }
    if (site.titleImg) {
      const cls = site.titleStyle === 'img-tall' ? 'rift-title-img tall' : 'rift-title-img';
      return `<img class="${cls}" src="${assetBase}${site.titleImg}" alt="${site.title}" draggable="false" />`;
    }
    switch (site.titleStyle) {
      case 'wam':
        return `<span class="sr-only">${site.title}</span>${wamSVG('W.A.M.')}`;
      case 'roguelike':
        return `<div class="rt-tboi-sts2"><span class="tboi-word">TBOI</span><span class="quiz-amp">&amp;</span><span class="sts-wrap"><span class="sts-word">STS</span><span class="sts-two">2</span></span><span class="quiz-word">QUIZ</span></div>`;
      case 'ddom':
        return `<div class="rt-ddom-wrap"><img class="ddom-maggie is-left" src="${assetBase}world/titles/maggie-1.jpg?v=9" alt="" aria-hidden="true" /><span class="rt-ddom">DDOM</span><img class="ddom-maggie is-right" src="${assetBase}world/titles/maggie-2.jpg?v=9" alt="" aria-hidden="true" /></div>`;
      case 'llccards':
        return `<div class="rt-llccards">LLC CARDS</div>`;
      case 'aiquiz':
        return `<div class="rt-aiquiz">AI QUIZ</div>`;
      case 'gallery':
        return `<div class="rt-gallery">Pixel Art Gallery</div>`;
      case 'typefall':
        return `<div class="rt-typefall">typefall</div>`;
      case 'shaders':
        return `<div class="rt-shaders">lan4drcy</div>`;
      case 'atlas':
        return `<div class="rt-atlas">Atlas</div>`;
      case 'terrain':
        return `<div class="rt-terrain">Smooth Terrain Studio</div>`;
      case 'recommend':
        return `<div class="rt-recommend">Recommend</div>`;
      case 'channels':
        return `<div class="rt-channels"><span class="yt-play-pill">&#9654;</span>LLC Powered Channels</div>`;
      case 'mimic':
        return `<div class="rt-mimic"><span class="mimic-dot"></span>MIMIC</div>`;
      case 'aivillage':
        return `<div class="rt-aivillage">AI Village</div>`;
      case 'perspective':
        return `<div class="rt-perspective">Perspective</div>`;
      case 'planetlab':
        return `<div class="rt-planetlab">planet lab</div>`;
      case 'sandbox':
        return `<div class="rt-sandbox"><span class="sandbox-dot"></span>PIXEL TOYBOX</div>`;
      case 'battle':
        return `<div class="rt-battle"><span class="battle-pill-dot is-blue"></span>Little Guys Battle<span class="battle-pill-dot is-red"></span></div>`;
      case 'nexustank':
        return `<div class="rt-nexustank"><span class="nexustank-gem"></span>NEXUS TANK</div>`;
      case 'bulwark':
        return `<div class="rt-bulwark"><span class="bulwark-core" aria-hidden="true"></span>BULWARK</div>`;
      case 'scrapbook':
        return `<div class="rt-scrapbook-wrap"><img class="scrapbook-plate is-left" src="${assetBase}world/titles/scrapbook-cutpaper.jpg?v=15" alt="" aria-hidden="true" /><div class="rt-scrapbook"><span class="rt-scrapbook-main">Maggie</span><span class="rt-scrapbook-sub">PAPER ARCHIVE</span></div><img class="scrapbook-plate is-right" src="${assetBase}world/titles/scrapbook-watercolor.jpg?v=15" alt="" aria-hidden="true" /></div>`;
      case 'satdesmos':
        return `<div class="rt-satdesmos"><span class="sat-badge" aria-hidden="true"><svg viewBox="0 0 64 64" width="32" height="32"><rect width="64" height="64" rx="14" fill="#15803d"/><line x1="14" y1="46" x2="50" y2="46" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2.5" stroke-linecap="round"/><line x1="32" y1="14" x2="32" y2="50" stroke="#ffffff" stroke-opacity="0.35" stroke-width="2.5" stroke-linecap="round"/><path d="M 16 18 Q 32 62 48 18" fill="none" stroke="#ffffff" stroke-width="4.5" stroke-linecap="round"/><circle cx="32" cy="40" r="4.2" fill="#ffffff"/></svg></span><span class="sat-word">SAT Desmos</span></div>`;
      case 'maggietcg':
        return `<div class="rt-maggietcg-wrap"><div class="tcg-mini is-left" aria-hidden="true"><img src="${assetBase}world/titles/tcg-mythic.jpg?v=16" alt="" /><span class="tcg-stars">★★★★★</span></div><div class="rt-maggietcg"><span class="rt-maggietcg-main">MAGGIE TCG</span><span class="rt-maggietcg-sub">BOOSTER PACKS</span></div><div class="tcg-mini is-right" aria-hidden="true"><img src="${assetBase}world/titles/tcg-ultra.jpg?v=16" alt="" /><span class="tcg-stars">★★★★</span></div></div>`;
      case 'megamaggie':
        return `<div class="rt-megamaggie"><span class="rt-megamaggie-main">Mega Maggie</span><span class="rt-megamaggie-sub">3D PHOTO CLOUD</span></div>`;
      case 'sidebyside':
        return `<div class="rt-sbs-wrap"><img class="sbs-thumb is-left" src="${assetBase}world/titles/sbs-a.jpg?v=16" alt="" aria-hidden="true" /><div class="rt-sbs"><span class="rt-sbs-main">Side by Side</span><span class="rt-sbs-sub">ALIGNED ARCHIVE</span></div><img class="sbs-thumb is-right" src="${assetBase}world/titles/sbs-b.jpg?v=16" alt="" aria-hidden="true" /></div>`;
      case 'liep':
        return `<div class="rt-liep"><span class="liep-tank-badge" aria-hidden="true"><svg viewBox="0 0 64 64" width="52" height="52"><rect x="30" y="21" width="28" height="22" rx="2" fill="#999999" stroke="#555555" stroke-width="4" stroke-linejoin="round"/><circle cx="28" cy="32" r="18" fill="#00b2e1" stroke="#555555" stroke-width="4"/></svg></span><span class="rt-liep-word">liep.io</span></div>`;
      case 'origami':
        return `<div class="rt-origami"><span class="origami-mark" aria-hidden="true"><svg viewBox="0 0 36 36" width="28" height="28"><polygon points="18,3 33,18 18,33 3,18" fill="#c84b31"/><polygon points="18,3 33,18 18,21" fill="#e06342"/><polygon points="18,21 3,18 18,33" fill="#faf6ee" opacity="0.92"/></svg></span><div class="rt-origami-stack"><span class="rt-origami-main">ORIGAMI</span><span class="rt-origami-sub">3D PAPER STUDIO</span></div></div>`;
      case 'broward':
        return `<div class="rt-broward"><span class="broward-cube" aria-hidden="true"><svg viewBox="0 0 36 36" width="26" height="26"><polygon points="18,3 32,11 18,19 4,11" fill="#3b82f6"/><polygon points="4,11 18,19 18,33 4,25" fill="#1d4e89"/><polygon points="32,11 18,19 18,33 32,25" fill="#12345e"/></svg></span><span class="rt-broward-main">Isometric Broward</span></div>`;
      case 'casorter':
        return `<div class="rt-casorter"><span class="casorter-star" aria-hidden="true">✦</span><div class="rt-casorter-stack"><span class="rt-casorter-main">The CA Sorter</span><span class="rt-casorter-sub">SORTING CEREMONY</span></div><span class="casorter-star" aria-hidden="true">✦</span></div>`;
      case 'finlandia':
        return `<div class="rt-finlandia"><span class="finlandia-emblem" aria-hidden="true"><svg viewBox="0 0 32 32" width="36" height="36" shape-rendering="crispEdges"><rect x="13" y="13" width="6" height="9" fill="#5c3a28"/><rect x="14" y="13" width="2" height="9" fill="#7c523b"/><rect x="7" y="4" width="18" height="10" fill="#f472b6"/><rect x="5" y="7" width="22" height="6" fill="#f9a8d4"/><rect x="9" y="5" width="9" height="4" fill="#fbcfe8"/><rect x="18" y="10" width="5" height="3" fill="#db2777"/><rect x="4" y="21" width="24" height="4" fill="#4ade80"/><rect x="4" y="21" width="24" height="2" fill="#86efac"/><rect x="6" y="25" width="20" height="3" fill="#7c5b43"/><rect x="10" y="28" width="12" height="2" fill="#64748b"/><rect x="13" y="26" width="3" height="2" fill="#c084fc"/></svg></span><div class="rt-finlandia-stack"><span class="rt-finlandia-main">FINLANDIA</span><span class="rt-finlandia-sub">MINIGAMES &middot; MC MOD</span></div></div>`;
      case 'amh2010':
        return `<div class="rt-amh2010"><span class="amh-seal" aria-hidden="true"><svg viewBox="0 0 36 36" width="30" height="30"><circle cx="18" cy="18" r="15" fill="#8b2635"/><circle cx="18" cy="18" r="11.5" fill="none" stroke="#f7eaeb" stroke-opacity="0.55" stroke-width="1.3"/><path d="M12 24V13.5l6-3.5 6 3.5V24M14.5 24v-7.5M18 24v-7.5M21.5 24v-7.5M10.5 24h15" fill="none" stroke="#faf8f4" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span><div class="rt-amh-stack"><span class="rt-amh-main">AMH 2010</span><span class="rt-amh-sub">EXAM 3 &middot; DR. DOCKSWELL</span></div></div>`;
      case 'algebrafinal':
        return `<div class="rt-algebrafinal"><span class="alg-badge is-final" aria-hidden="true">f(x)</span><div class="rt-alg-stack"><span class="rt-alg-main">Algebra Final</span><span class="rt-alg-sub">MAC1105 &middot; EXAM REVIEW</span></div></div>`;
      case 'unit4algebra':
        return `<div class="rt-unit4algebra"><span class="alg-badge is-unit4" aria-hidden="true">log</span><div class="rt-alg-stack"><span class="rt-alg-main">Algebra Unit 4</span><span class="rt-alg-sub">4.2&ndash;4.5 &middot; HARD MODE</span></div></div>`;
      case 'todo':
        return `<div class="rt-todo"><span class="todo-check" aria-hidden="true"><svg viewBox="0 0 28 28" width="26" height="26"><rect width="28" height="28" rx="7" fill="#18181b"/><path d="M8.5 14.5l3.6 3.6 7.4-8.1" fill="none" stroke="#4ade80" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span><div class="rt-todo-stack"><span class="rt-todo-main">School To-Do</span><span class="rt-todo-sub">CLASSES &amp; CHECKLISTS</span></div></div>`;
      default:
        return `<div class="rt-default">${site.title}</div>`;
    }
  }

  /* ------------------------------------------------------------------------
     Authentic Game Character Sprites on Sides (Ashaad & W.A.M. only)
     ------------------------------------------------------------------------ */
  function buildPopoutsHTML(site, assetBase) {
    const k = site.pop;
    if (k === 'ashaad') {
      return `
        <img class="pop-el pop-left pop-sprite" src="${assetBase}games/ashaad/ashaad.png" alt="" aria-hidden="true" />
        <img class="pop-el pop-right pop-sprite" src="${assetBase}games/ashaad/finley.png" alt="" aria-hidden="true" />
      `;
    }
    if (k === 'wam') {
      return `
        <img class="pop-el pop-left pop-sprite" src="${assetBase}world/titles/wam-warrior.png" alt="" aria-hidden="true" />
        <img class="pop-el pop-right pop-sprite" src="${assetBase}world/titles/wam-mage.png" alt="" aria-hidden="true" />
      `;
    }
    return '';
  }

  /* ------------------------------------------------------------------------
     Real Satellite Earth Texture Loader (for Atlas) & Fractal Offscreen Buffer
     ------------------------------------------------------------------------ */
  let earthTexData = null;
  let earthTexW = 0;
  let earthTexH = 0;
  let earthLoadedBase = null;
  let globeBuf = null;
  let globeCtx = null;
  let globeImg = null;
  const GLOBE_SZ = 112;

  function ensureEarthTexture(assetBase) {
    if (earthLoadedBase === assetBase) return;
    earthLoadedBase = assetBase;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = img.naturalWidth || 360;
      c.height = img.naturalHeight || 180;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0, c.width, c.height);
      try {
        const id = g.getImageData(0, 0, c.width, c.height);
        earthTexData = id.data;
        earthTexW = c.width;
        earthTexH = c.height;
      } catch (_) {}
    };
    img.src = `${assetBase}world/titles/earth-tex.jpg`;
  }

  function renderRealisticGlobe(t) {
    if (!globeBuf) {
      globeBuf = document.createElement('canvas');
      globeBuf.width = GLOBE_SZ;
      globeBuf.height = GLOBE_SZ;
      globeCtx = globeBuf.getContext('2d');
      globeImg = globeCtx.createImageData(GLOBE_SZ, GLOBE_SZ);
    }
    const out = globeImg.data;
    const half = GLOBE_SZ * 0.5;
    const invR = 1 / (half - 2);
    const rot = t * 0.28;
    // Directional sunlight from upper-left-front
    const lx = -0.45, ly = -0.35, lz = 0.82;

    for (let py = 0; py < GLOBE_SZ; py++) {
      const ny = (py + 0.5 - half) * invR;
      const ny2 = ny * ny;
      for (let px = 0; px < GLOBE_SZ; px++) {
        const nx = (px + 0.5 - half) * invR;
        const r2 = nx * nx + ny2;
        const idx = (py * GLOBE_SZ + px) * 4;
        if (r2 >= 1) {
          out[idx + 3] = 0;
          continue;
        }
        const nz = Math.sqrt(1 - r2);
        // Spherical coordinates (tilt slightly ~16 deg so northern continents show clearly)
        const tilt = 0.26;
        const ty = ny * Math.cos(tilt) - nz * Math.sin(tilt);
        const tz = ny * Math.sin(tilt) + nz * Math.cos(tilt);
        const lat = Math.asin(Math.max(-1, Math.min(1, -ty)));
        const lon = Math.atan2(nx, tz) + rot;

        let sr = 32, sg = 92, sb = 158;
        if (earthTexData) {
          let u = (lon / (Math.PI * 2) + 0.5) % 1;
          if (u < 0) u += 1;
          const v = 0.5 - lat / Math.PI;
          const tx = Math.min(earthTexW - 1, Math.max(0, (u * earthTexW) | 0));
          const tyi = Math.min(earthTexH - 1, Math.max(0, (v * earthTexH) | 0));
          const tidx = (tyi * earthTexW + tx) * 4;
          sr = earthTexData[tidx];
          sg = earthTexData[tidx + 1];
          sb = earthTexData[tidx + 2];
        }

        // Subtle animated drifting cloud wisps
        const cloudN = Math.sin(lon * 3.4 - t * 0.14 + Math.cos(lat * 5.2) * 1.4) * Math.cos(lat * 4.3 + lon * 2.1);
        const cloud = cloudN > 0.52 ? Math.min(0.46, (cloudN - 0.52) * 1.1) : 0;
        sr = sr * (1 - cloud) + 245 * cloud;
        sg = sg * (1 - cloud) + 250 * cloud;
        sb = sb * (1 - cloud) + 255 * cloud;

        // Soft Lambertian daylight shading + subtle atmospheric blue Fresnel rim
        const ndotl = Math.max(0, nx * lx + ny * ly + nz * lz);
        const shade = 0.42 + 0.72 * ndotl;
        const rim = Math.pow(1 - nz, 2.6);

        let fr = sr * shade + 76 * rim;
        let fg = sg * shade + 158 * rim;
        let fb = sb * shade + 242 * rim;

        // Crisp anti-aliased sphere edge
        const edgeA = r2 > 0.94 ? Math.max(0, Math.min(1, (1 - Math.sqrt(r2)) / 0.03)) : 1;
        out[idx] = Math.min(255, fr) | 0;
        out[idx + 1] = Math.min(255, fg) | 0;
        out[idx + 2] = Math.min(255, fb) | 0;
        out[idx + 3] = (edgeA * 255) | 0;
      }
    }
    globeCtx.putImageData(globeImg, 0, 0);
    return globeBuf;
  }

  // Real-time animated Julia Set Fractal buffer (for lan4drcy)
  let fracBuf = null;
  let fracCtx = null;
  let fracImg = null;
  const FRAC_W = 132;
  const FRAC_H = 52;

  function renderFractalBuffer(t) {
    if (!fracBuf) {
      fracBuf = document.createElement('canvas');
      fracBuf.width = FRAC_W;
      fracBuf.height = FRAC_H;
      fracCtx = fracBuf.getContext('2d');
      fracImg = fracCtx.createImageData(FRAC_W, FRAC_H);
    }
    const data = fracImg.data;
    // Smoothly orbit classic electric Julia fractal parameter AND dramatically zoom in & out!
    const ang = t * 0.38;
    const cr = -0.745 + 0.085 * Math.cos(ang);
    const ci = 0.185 + 0.085 * Math.sin(ang * 1.15);
    const zoomPhase = 0.5 + 0.5 * Math.sin(t * 0.62);
    const scale = 2.35 * Math.pow(0.16, zoomPhase); // zooms from 2.35 deep into 0.38 and back out!
    const offX = 0.18 * Math.sin(t * 0.31) * (1 - scale * 0.25);
    const offY = 0.12 * Math.cos(t * 0.27) * (1 - scale * 0.25);
    const maxIter = 30;

    for (let py = 0; py < FRAC_H; py++) {
      const zy0 = ((py / FRAC_H) - 0.5) * 2.0 * scale + offY;
      for (let px = 0; px < FRAC_W; px++) {
        const zx0 = ((px / FRAC_W) - 0.5) * 3.4 * scale + offX;
        let zx = zx0;
        let zy = zy0;
        let iter = 0;
        let zx2 = zx * zx;
        let zy2 = zy * zy;
        while (zx2 + zy2 < 4.0 && iter < maxIter) {
          zy = 2 * zx * zy + ci;
          zx = zx2 - zy2 + cr;
          zx2 = zx * zx;
          zy2 = zy * zy;
          iter++;
        }
        const idx = (py * FRAC_W + px) * 4;
        if (iter === maxIter) {
          // Deep lan4drcy void core
          data[idx] = 4;
          data[idx + 1] = 8;
          data[idx + 2] = 20;
          data[idx + 3] = 255;
        } else {
          // Smooth escape-time neon palette: #03060c -> deep violet -> #66f0ff cyan -> #ff5cf0 magenta
          const mu = (iter + 1 - Math.log2(Math.log2(zx2 + zy2 + 1e-6))) / maxIter;
          const phase = mu * 6.28318 + t * 0.7;
          const c1 = 0.5 + 0.5 * Math.sin(phase);
          const c2 = 0.5 + 0.5 * Math.cos(phase * 1.35 + 1.1);
          const glow = Math.pow(mu, 0.72);
          data[idx] = Math.min(255, (14 + glow * (220 * c2 + 40 * c1))) | 0;
          data[idx + 1] = Math.min(255, (16 + glow * (235 * c1 + 45 * c2))) | 0;
          data[idx + 2] = Math.min(255, (38 + glow * (245))) | 0;
          data[idx + 3] = 255;
        }
      }
    }
    fracCtx.putImageData(fracImg, 0, 0);
    return fracBuf;
  }

  /* ------------------------------------------------------------------------
     2.5D Smooth Sculpted Plateau Helper (for Smooth Terrain Studio)
     ------------------------------------------------------------------------ */
  function drawBlobPath(ctx, cx, cy, rx, ry, lobes, phase) {
    ctx.beginPath();
    const steps = 40;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const w = 1 + 0.14 * Math.sin(a * lobes + phase) + 0.08 * Math.cos(a * (lobes + 2) - phase * 0.7);
      const x = cx + Math.cos(a) * rx * w;
      const y = cy + Math.sin(a) * ry * w;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function draw25DPlateau(ctx, cx, cy, rx, ry, lobes, phase, cliffH, topColor, wallColor, lipColor) {
    // Soft ambient contact shadow
    ctx.save();
    ctx.fillStyle = 'rgba(42, 34, 24, 0.18)';
    drawBlobPath(ctx, cx + 3, cy + cliffH + 5, rx * 1.03, ry * 1.03, lobes, phase);
    ctx.fill();
    // Vertical 2.5D cliff wall
    ctx.fillStyle = wallColor;
    drawBlobPath(ctx, cx, cy + cliffH, rx, ry, lobes, phase);
    ctx.fill();
    // Mid cliff fill for seamless vertical extrusion
    drawBlobPath(ctx, cx, cy + cliffH * 0.5, rx, ry, lobes, phase);
    ctx.fill();
    // Top sculpted terrain surface
    ctx.fillStyle = topColor;
    drawBlobPath(ctx, cx, cy, rx, ry, lobes, phase);
    ctx.fill();
    // Sunlit top bevel rim
    ctx.strokeStyle = lipColor;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     18 Authentic, Site-Matched Live Mini-World Animations
     ------------------------------------------------------------------------ */
  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function paintScene(canvas, scene, t, isPixel) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    ctx.imageSmoothingEnabled = !isPixel;

    switch (scene) {
      case 'roguelike': {
        // Real roguelike-quiz palette (#14100d / #1d1612 warm dark parchment-dungeon + #d85042 crimson + #e4ab49 gold + #5fc27c emerald)
        ctx.fillStyle = '#17110d';
        ctx.fillRect(0, 0, W, H);
        // Subtle dungeon stone floor tiles
        ctx.fillStyle = '#201813';
        for (let y = 0; y < H; y += 10) {
          for (let x = 0; x < W; x += 14) {
            if (((x / 14 + y / 10) | 0) % 2 === 0) ctx.fillRect(x, y, 13, 9);
          }
        }
        // Warm crimson-gold Isaac pedestal glow on left
        const fl = 0.82 + 0.18 * Math.sin(t * 7);
        ctx.fillStyle = `rgba(216, 80, 66, ${0.22 * fl})`;
        ctx.fillRect(6, 8, 34, H - 16);
        // Pixel Isaac item pedestal on left
        const py = H - 13;
        ctx.fillStyle = '#78685c';
        ctx.fillRect(16, py, 12, 8);
        ctx.fillStyle = '#a89688';
        ctx.fillRect(15, py - 2, 14, 3);
        // Bobbing golden relic/item above pedestal
        const bob = Math.round(Math.sin(t * 3.4) * 2);
        ctx.fillStyle = '#e4ab49';
        ctx.fillRect(19, py - 10 + bob, 6, 5);
        ctx.fillStyle = '#fff3b8';
        ctx.fillRect(21, py - 9 + bob, 2, 2);

        // Slay the Spire emerald aura & floating fanned cards on right
        ctx.fillStyle = `rgba(95, 194, 124, ${0.18 * fl})`;
        ctx.fillRect(W - 44, 8, 38, H - 16);
        for (let i = 0; i < 3; i++) {
          const cx = W - 36 + i * 9;
          const cy = Math.floor(H * 0.34 + Math.sin(t * 2.8 + i * 1.2) * 3 + (i % 2) * 4);
          ctx.fillStyle = i === 1 ? '#5fc27c' : '#e4ab49';
          ctx.fillRect(cx, cy, 7, 10);
          ctx.fillStyle = '#1d1612';
          ctx.fillRect(cx + 1, cy + 1, 5, 8);
          ctx.fillStyle = i === 0 ? '#d85042' : '#5fc27c';
          ctx.fillRect(cx + 2, cy + 3, 3, 3);
        }
        // Subtle drifting gold dust motes
        for (let i = 0; i < 10; i++) {
          const mx = Math.floor(hash(i * 3) * W);
          const my = Math.floor(H - ((t * 8 + hash(i) * H) % H));
          ctx.fillStyle = i % 2 === 0 ? 'rgba(228,171,73,0.75)' : 'rgba(95,194,124,0.65)';
          ctx.fillRect(mx, my, 1, 1);
        }
        break;
      }

      case 'llccards': {
        // Pure Black & White hand-drawn LLC Cards duel table (zero color, just like the real game!)
        ctx.fillStyle = '#f7f7f7';
        ctx.fillRect(0, 0, W, H);
        // Subtle hand-drawn black ink diagonal sketch lines
        ctx.fillStyle = '#e5e5e5';
        for (let x = -H; x < W + H; x += 10) {
          for (let y = 0; y < H; y += 2) ctx.fillRect(x + (y >> 1), y, 1, 1);
        }
        // Fanned pure black-and-white hand-inked playing cards on outer left & right flanks
        for (let i = 0; i < 4; i++) {
          const side = i < 2 ? 10 + i * 10 : W - 29 + (i - 2) * 10;
          const bob = Math.round(Math.sin(t * 2.8 + i * 1.3) * 4);
          const cy = Math.floor(H * 0.28 + (i % 2) * 10 + bob);
          ctx.fillStyle = '#111111';
          ctx.fillRect(side, cy, 9, 12);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(side + 1, cy + 1, 7, 10);
          ctx.fillStyle = '#111111';
          ctx.fillRect(side + 3, cy + 4, 3, 4);
        }
        break;
      }

      case 'mine': {
        // Real MINE palette: deep slate-purple cavern rock (#100e12 / #1a161e / #2e2834) + gold #ffd23a + cyan #7fd0ff ore + headlamp bots
        ctx.fillStyle = '#100e12';
        ctx.fillRect(0, 0, W, H);
        for (let y = 0; y < H; y += 9) {
          ctx.fillStyle = y < H * 0.35 ? '#1a161e' : y < H * 0.7 ? '#241e2b' : '#2e2834';
          ctx.fillRect(0, y, W, 8);
          ctx.fillStyle = '#07060a';
          ctx.fillRect(0, y + 8, W, 1);
        }
        // Gleaming gold & cyan diamond ore flecks
        for (let i = 0; i < 16; i++) {
          const ox = Math.floor(hash(i + 2) * (W - 4)) + 2;
          const oy = Math.floor(hash(i + 15) * (H - 4)) + 2;
          const gl = Math.sin(t * 4.5 + i * 1.4) > 0.45;
          ctx.fillStyle = i % 3 === 0 ? (gl ? '#ffffff' : '#7fd0ff') : (gl ? '#fff2a6' : '#ffd23a');
          ctx.fillRect(ox, oy, 2, 2);
        }
        // Two pixel mining robots cruising tunnels with golden headlamp cones
        for (let r = 0; r < 2; r++) {
          const dir = r === 0 ? 1 : -1;
          const ry = r === 0 ? Math.floor(H * 0.30) : Math.floor(H * 0.74);
          const prog = (t * (0.22 + r * 0.05) + r * 0.5) % 1;
          const rx = Math.floor(dir > 0 ? prog * (W + 16) - 8 : W + 8 - prog * (W + 16));
          ctx.fillStyle = 'rgba(255, 210, 58, 0.22)';
          ctx.fillRect(dir > 0 ? rx + 4 : rx - 14, ry - 2, 14, 7);
          ctx.fillStyle = '#ffd23a';
          ctx.fillRect(rx, ry, 4, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(dir > 0 ? rx + 3 : rx, ry + 1, 1, 1);
        }
        break;
      }

      case 'aiquiz': {
        // Real AI Quiz palette (#080a18 / #10142c + #57f0ff cyan + #ff5ad2 magenta + #7dff8f mint)
        const split = Math.floor(W * 0.5 + Math.sin(t * 1.4) * (W * 0.16));
        ctx.fillStyle = '#080a18';
        ctx.fillRect(0, 0, W, H);
        // Left: pixel-art landscape side
        ctx.fillStyle = '#122244';
        ctx.fillRect(0, 0, split, H);
        ctx.fillStyle = '#1c5c52';
        ctx.fillRect(0, Math.floor(H * 0.65), split, H);
        ctx.fillStyle = '#7dff8f';
        ctx.fillRect(0, Math.floor(H * 0.65), split, 2);
        ctx.fillStyle = '#ffd866';
        ctx.fillRect(14, 10, 6, 6);
        // Right: neon AI neural grid
        ctx.fillStyle = '#150d2b';
        ctx.fillRect(split, 0, W - split, H);
        ctx.fillStyle = 'rgba(255, 90, 210, 0.24)';
        for (let x = split; x < W; x += 8) ctx.fillRect(x, 0, 1, H);
        for (let y = 0; y < H; y += 8) ctx.fillRect(split, y, W - split, 1);
        for (let i = 0; i < 6; i++) {
          const nx = split + 6 + Math.floor(hash(i + 4) * Math.max(8, W - split - 10));
          const ny = Math.floor(hash(i + 12) * (H - 6)) + 3;
          ctx.fillStyle = i % 2 === 0 ? '#57f0ff' : '#ff5ad2';
          ctx.fillRect(nx, ny, 2, 2);
        }
        // Sweeping cyan-white scanner beam
        ctx.fillStyle = '#57f0ff';
        ctx.fillRect(split - 1, 0, 2, H);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(split, 0, 1, H);
        break;
      }

      case 'wam': {
        // Real W.A.M. dark arcade forest arena with timing bar & zipping pixel arrow
        ctx.fillStyle = '#0d1c15';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#142b1f';
        for (let y = 0; y < H; y += 10) for (let x = 0; x < W; x += 12) {
          if (((x / 12 + y / 10) | 0) % 2 === 0) ctx.fillRect(x, y, 12, 10);
        }
        // Retro arcade timing bar at bottom
        const barY = H - 9;
        const barW = Math.floor(W * 0.56);
        const barX = Math.floor((W - barW) * 0.5);
        ctx.fillStyle = '#060f0a';
        ctx.fillRect(barX, barY, barW, 5);
        ctx.fillStyle = '#48c774';
        ctx.fillRect(barX + Math.floor(barW * 0.36), barY + 1, Math.floor(barW * 0.28), 3);
        ctx.fillStyle = '#ffd24c';
        ctx.fillRect(barX + Math.floor(barW * 0.46), barY + 1, Math.floor(barW * 0.08), 3);
        const curX = barX + Math.floor((0.5 + 0.46 * Math.sin(t * 3.8)) * barW);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(curX, barY - 1, 2, 7);
        // Zipping pixel arrow across top
        const ax = Math.floor(((t * 62) % (W + 24)) - 12);
        const ay = 10;
        ctx.fillStyle = '#e8f5ec';
        ctx.fillRect(ax, ay, 8, 1);
        ctx.fillStyle = '#ffd24c';
        ctx.fillRect(ax + 7, ay - 1, 2, 3);
        break;
      }

      case 'void': {
        // Deep cosmic space + swirling violet-cyan accretion ring particles orbiting right behind THE VOID's black hole O!
        ctx.fillStyle = '#05020d';
        ctx.fillRect(0, 0, W, H);
        const cx = Math.floor(W * 0.5);
        const cy = Math.floor(H * 0.54);
        // Subtle pulsing purple nebula glow
        const p = 0.5 + 0.5 * Math.sin(t * 2.4);
        const ng = ctx.createRadialGradient(cx, cy, 4, cx, cy, W * 0.45);
        ng.addColorStop(0, `rgba(192, 77, 240, ${0.28 + 0.12 * p})`);
        ng.addColorStop(0.55, 'rgba(72, 22, 130, 0.16)');
        ng.addColorStop(1, 'rgba(5, 2, 13, 0)');
        ctx.fillStyle = ng;
        ctx.fillRect(0, 0, W, H);

        // Swirling accretion-disk stars spiraling around the Void black hole!
        for (let i = 0; i < 24; i++) {
          const orbit = 14 + (i % 6) * 8;
          const ang = t * (1.25 - (i % 5) * 0.14) + i * 0.85;
          const sx = Math.floor(cx + Math.cos(ang) * orbit * 1.8);
          const sy = Math.floor(cy + Math.sin(ang) * orbit * 0.62);
          ctx.fillStyle = i % 3 === 0 ? '#c04df0' : i % 3 === 1 ? '#62d4ff' : '#ffffff';
          ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1, 1);
        }
        // Distant twinkling starfield
        for (let i = 0; i < 20; i++) {
          const sx = Math.floor(hash(i + 3) * W);
          const sy = Math.floor(hash(i + 21) * H);
          const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.8 + i));
          ctx.fillStyle = `rgba(220, 200, 255, ${tw})`;
          ctx.fillRect(sx, sy, 1, 1);
        }
        // Gliding Void pixel spaceship
        const shx = Math.floor(((t * 24) % (W + 20)) - 10);
        const shy = Math.floor(11 + Math.sin(t * 3) * 3);
        ctx.fillStyle = '#62d4ff';
        ctx.fillRect(shx - 4, shy + 1, 4, 1);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(shx, shy, 5, 3);
        ctx.fillRect(shx + 5, shy + 1, 2, 1);
        break;
      }

      case 'ashaad': {
        // Real basement dungeon bricks + flickering corner torches + horizontal flying blue tears!
        ctx.fillStyle = '#3b200f';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#2a1409';
        for (let y = 0; y < H; y += 11) {
          ctx.fillRect(0, y, W, 1);
          const off = ((y / 11) | 0) % 2 === 0 ? 0 : 8;
          for (let x = off; x < W; x += 16) ctx.fillRect(x, y, 1, 11);
        }
        const fl = 0.8 + 0.2 * Math.sin(t * 11);
        for (const cx of [18, W - 20]) {
          const cy = H - 14;
          ctx.fillStyle = `rgba(255, 160, 48, ${0.28 * fl})`;
          ctx.fillRect(cx - 12, cy - 11, 24, 22);
          ctx.fillStyle = '#e8dcc0';
          ctx.fillRect(cx - 1, cy + 2, 3, 7);
          ctx.fillStyle = '#ff6a1a';
          ctx.fillRect(cx - 1, cy - 3, 3, 5);
          ctx.fillStyle = '#fff19c';
          ctx.fillRect(cx, cy - 2 - (((t * 7) | 0) % 2), 1, 2);
        }
        for (let i = 0; i < 4; i++) {
          const prog = (t * 0.55 + i * 0.27) % 1;
          const dir = i % 2 === 0 ? 1 : -1;
          const tx = Math.floor(dir > 0 ? 12 + prog * (W - 24) : W - 12 - prog * (W - 24));
          const ty = Math.floor(14 + (i * 11) % (H - 26) + Math.sin(prog * Math.PI) * -5);
          ctx.fillStyle = '#48a8e8';
          ctx.fillRect(tx - 2, ty - 1, 4, 3);
          ctx.fillStyle = '#d8f6ff';
          ctx.fillRect(tx - 1, ty - 1, 2, 1);
        }
        break;
      }

      case 'gallery': {
        // Real Pixel Art Gallery sunlit museum hall (#f4efe6 plaster, #d6be9a oak floor, skylight beams, frames, easel, strolling visitor)
        ctx.fillStyle = '#f4efe6';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#d6be9a';
        ctx.fillRect(0, H * 0.72, W, H * 0.28);
        ctx.strokeStyle = 'rgba(130, 96, 56, 0.22)';
        ctx.lineWidth = 1;
        for (let x = 0; x < W; x += 28) {
          ctx.beginPath();
          ctx.moveTo(x, H * 0.72);
          ctx.lineTo(x - 16, H);
          ctx.stroke();
        }
        // Skylight warm sunbeams
        for (let i = 0; i < 3; i++) {
          const bx = W * (0.16 + i * 0.34) + Math.sin(t * 0.7 + i) * 6;
          const sg = ctx.createLinearGradient(bx, 0, bx + 42, H * 0.78);
          sg.addColorStop(0, 'rgba(255, 248, 224, 0.55)');
          sg.addColorStop(1, 'rgba(255, 248, 224, 0)');
          ctx.fillStyle = sg;
          ctx.beginPath();
          ctx.moveTo(bx - 16, 0);
          ctx.lineTo(bx + 26, 0);
          ctx.lineTo(bx + 54, H * 0.78);
          ctx.lineTo(bx - 6, H * 0.78);
          ctx.closePath();
          ctx.fill();
        }
        // Hung framed artworks on left & right walls
        const frames = [
          [W * 0.08, H * 0.20, 34, 28, '#c84b31', '#f6d55c'],
          [W * 0.80, H * 0.18, 36, 30, '#388697', '#e8a87c'],
        ];
        for (const [fx, fy, fw, fh, c1, c2] of frames) {
          ctx.fillStyle = '#8c5a32';
          ctx.fillRect(fx, fy, fw, fh);
          ctx.fillStyle = '#fbf9f4';
          ctx.fillRect(fx + 3, fy + 3, fw - 6, fh - 6);
          ctx.fillStyle = c1;
          ctx.fillRect(fx + 6, fy + 6, (fw - 12) * 0.55, fh - 12);
          ctx.fillStyle = c2;
          ctx.fillRect(fx + 6 + (fw - 12) * 0.55, fy + 6, (fw - 12) * 0.45, fh - 12);
        }
        // Tiny strolling museum visitor walking across the oak floor
        const vx = ((t * 28) % (W + 40)) - 20;
        const vy = H * 0.74;
        ctx.fillStyle = '#2c3a47';
        ctx.beginPath();
        ctx.arc(vx, vy - 16, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(vx - 3.5, vy - 11, 7, 11);
        const leg = Math.sin(t * 7) * 3;
        ctx.strokeStyle = '#2c3a47';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(vx - 1, vy); ctx.lineTo(vx - 1 - leg, vy + 8);
        ctx.moveTo(vx + 1, vy); ctx.lineTo(vx + 1 + leg, vy + 8);
        ctx.stroke();
        break;
      }

      case 'ddom': {
        // Real DDOM warm cream paper (#f6f1e9 -> #ece4d6) matching ddom's actual website
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#fdfaf5');
        bg.addColorStop(0.5, '#f6f1e9');
        bg.addColorStop(1, '#ece4d6');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        // Subtle warm golden drifting light motes
        for (let i = 0; i < 8; i++) {
          const sx = (hash(i + 2) * W + Math.sin(t * 0.7 + i) * 10) % W;
          const sy = (hash(i + 11) * H + Math.cos(t * 0.6 + i) * 6) % H;
          ctx.fillStyle = 'rgba(196, 104, 53, 0.14)';
          ctx.beginPath();
          ctx.arc(sx, sy, 2.2 + (i % 2), 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'typefall': {
        // Real typefall warm book-paper #f7f2e7 + tumbling Times New Roman serif letters
        ctx.fillStyle = '#f7f2e7';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(17, 17, 17, 0.08)';
        for (let y = 26; y < H; y += 26) ctx.fillRect(16, y, W - 32, 1);
        const letters = 'typefallabcdefghijklmnopqrstuvwxyz';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (let i = 0; i < 16; i++) {
          const x = 22 + hash(i * 7 + 1) * (W - 44);
          const fall = (t * (28 + (i % 4) * 9) + hash(i * 11) * (H + 40)) % (H + 40) - 20;
          const rot = Math.sin(t * 1.6 + i) * 0.5;
          ctx.save();
          ctx.translate(x, fall);
          ctx.rotate(rot);
          ctx.font = `italic ${18 + (i % 3) * 5}px "Times New Roman", Georgia, serif`;
          ctx.fillStyle = `rgba(24, 20, 16, ${0.14 + (i % 3) * 0.07})`;
          ctx.fillText(letters[i % letters.length], 0, 0);
          ctx.restore();
        }
        break;
      }

      case 'shaders': {
        // Real lan4drcy animated Julia Set fractal in electric cyan (#66f0ff), violet & neon magenta (#ff5cf0) on #03060c!
        const fb = renderFractalBuffer(t);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(fb, 0, 0, W, H);
        // Subtle dark center vignette so big crisp "lan4drcy" Russo One title pops cleanly
        const vg = ctx.createRadialGradient(W * 0.5, H * 0.5, 10, W * 0.5, H * 0.5, W * 0.55);
        vg.addColorStop(0, 'rgba(3, 6, 14, 0.38)');
        vg.addColorStop(1, 'rgba(3, 6, 14, 0.06)');
        ctx.fillStyle = vg;
        ctx.fillRect(0, 0, W, H);
        break;
      }

      case 'terra': {
        // Real sunlit Terra pixel sandbox: blue sky, drifting clouds, rolling emerald grass hills, terracotta underground & glowing ores!
        const sg = ctx.createLinearGradient(0, 0, 0, H * 0.62);
        sg.addColorStop(0, '#398fd6');
        sg.addColorStop(1, '#84cef5');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, W, H);
        // Drifting pixel clouds
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        for (let i = 0; i < 4; i++) {
          const cx = Math.floor(((t * (5 + i * 1.8) + i * 48) % (W + 26)) - 14);
          const cy = 6 + (i % 2) * 8;
          ctx.fillRect(cx, cy, 14, 4);
          ctx.fillRect(cx + 3, cy - 2, 8, 2);
        }
        // Rolling pixel hills & sandstone/terracotta underground strata
        for (let x = 0; x < W; x += 2) {
          const hill = Math.floor(H * 0.58 + Math.sin(x * 0.055) * 6 + Math.cos(x * 0.11) * 3);
          ctx.fillStyle = '#52c456';
          ctx.fillRect(x, hill, 2, 4);
          ctx.fillStyle = '#38993c';
          ctx.fillRect(x, hill + 4, 2, 3);
          ctx.fillStyle = '#a86f3e';
          ctx.fillRect(x, hill + 7, 2, 12);
          ctx.fillStyle = '#754925';
          ctx.fillRect(x, hill + 19, 2, H - hill);
        }
        // Tiny pixel trees on the left & right flanks
        for (const tx of [18, W - 24]) {
          const ty = Math.floor(H * 0.56);
          ctx.fillStyle = '#6b4222';
          ctx.fillRect(tx + 2, ty - 4, 2, 6);
          ctx.fillStyle = '#2d8c36';
          ctx.fillRect(tx, ty - 10, 6, 6);
          ctx.fillStyle = '#5cd663';
          ctx.fillRect(tx + 1, ty - 12, 4, 3);
        }
        // Sparkling underground gem ores
        for (let i = 0; i < 8; i++) {
          const gx = Math.floor(10 + hash(i + 4) * (W - 20));
          const gy = Math.floor(H * 0.76 + hash(i + 9) * (H * 0.20));
          const tw = Math.sin(t * 4 + i * 1.5) > 0.3;
          ctx.fillStyle = i % 2 === 0 ? (tw ? '#ffffff' : '#66f0ff') : (tw ? '#fff4a8' : '#ffd55a');
          ctx.fillRect(gx, gy, 2, 2);
        }
        break;
      }

      case 'pmuseum': {
        // Pixel Museum: Twilight pixel city street WITH the grand classical Pixel Museum building, streetlamps, pedestrians & passing cars!
        const sg = ctx.createLinearGradient(0, 0, 0, H * 0.74);
        sg.addColorStop(0, '#0f1730');
        sg.addColorStop(1, '#223562');
        ctx.fillStyle = sg;
        ctx.fillRect(0, 0, W, H);
        // Twinkling twilight stars
        for (let i = 0; i < 12; i++) {
          const sx = Math.floor(hash(i + 3) * W);
          const sy = Math.floor(hash(i + 17) * H * 0.34);
          ctx.fillStyle = Math.sin(t * 3 + i) > 0.2 ? '#d8f4ff' : '#6a82b0';
          ctx.fillRect(sx, sy, 1, 1);
        }
        // Flanking pixel town buildings (left & right)
        const sideY = Math.floor(H * 0.34);
        const roadY = Math.floor(H * 0.78);
        ctx.fillStyle = '#2d3756';
        ctx.fillRect(2, sideY + 6, 30, roadY - sideY - 6);
        ctx.fillRect(W - 34, sideY + 4, 32, roadY - sideY - 4);
        // Warm glowing apartment windows on flanking buildings
        ctx.fillStyle = '#ffd97a';
        for (let wx = 7; wx <= 23; wx += 8) {
          ctx.fillRect(wx, sideY + 12, 4, 5);
          ctx.fillRect(wx, sideY + 22, 4, 5);
        }
        for (let wx = W - 29; wx <= W - 11; wx += 8) {
          ctx.fillRect(wx, sideY + 10, 4, 5);
          ctx.fillRect(wx, sideY + 20, 4, 5);
        }

        // Grand Classical PIXEL MUSEUM Building in center!
        const mx = Math.floor(W * 0.24);
        const mw = Math.floor(W * 0.52);
        const my = Math.floor(H * 0.26);
        const mh = roadY - my;
        // Triangular pediment roof
        ctx.fillStyle = '#8fa4c2';
        for (let step = 0; step < 7; step++) {
          ctx.fillRect(mx - 4 + step * 5, my - step, mw + 8 - step * 10, 2);
        }
        // Limestone facade
        ctx.fillStyle = '#c4d2e4';
        ctx.fillRect(mx, my + 1, mw, mh);
        ctx.fillStyle = '#334668';
        ctx.fillRect(mx + 4, my + 6, mw - 8, mh - 10);
        // Warm glowing museum gallery windows & grand arched doorway
        ctx.fillStyle = '#ffe28a';
        ctx.fillRect(Math.floor(W * 0.5) - 6, roadY - 14, 12, 14);
        ctx.fillStyle = 'rgba(255, 226, 138, 0.72)';
        ctx.fillRect(mx + 10, my + 11, 12, 12);
        ctx.fillRect(mx + mw - 22, my + 11, 12, 12);
        // 6 classical stone columns across the front of the museum
        ctx.fillStyle = '#dce8f5';
        const colCount = 6;
        for (let i = 0; i < colCount; i++) {
          const cx = Math.floor(mx + 4 + (i / (colCount - 1)) * (mw - 12));
          ctx.fillRect(cx, my + 5, 4, mh - 8);
        }
        // Museum front steps
        ctx.fillStyle = '#aebfd4';
        ctx.fillRect(mx - 4, roadY - 3, mw + 8, 3);

        // Sidewalk + asphalt street + dashed yellow lane line
        ctx.fillStyle = '#7c8596';
        ctx.fillRect(0, roadY, W, 4);
        ctx.fillStyle = '#1b1f2c';
        ctx.fillRect(0, roadY + 4, W, H - roadY - 4);
        ctx.fillStyle = '#f2c94c';
        for (let x = 4; x < W; x += 14) ctx.fillRect(x, roadY + 9, 7, 1);

        // Glowing pixel streetlamps flanking the museum
        for (const lx of [mx - 10, mx + mw + 8]) {
          ctx.fillStyle = '#4a556e';
          ctx.fillRect(lx, roadY - 14, 2, 14);
          ctx.fillStyle = 'rgba(255, 230, 140, 0.25)';
          ctx.fillRect(lx - 4, roadY - 18, 10, 8);
          ctx.fillStyle = '#fff3b0';
          ctx.fillRect(lx - 1, roadY - 15, 4, 2);
        }

        // Tiny passing pixel cars cruising down the street!
        const car1 = Math.floor(((t * 34) % (W + 24)) - 12);
        ctx.fillStyle = '#ff5a6e';
        ctx.fillRect(car1, roadY + 5, 10, 4);
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(car1 + 9, roadY + 6, 2, 2);
        const car2 = Math.floor(W + 12 - ((t * 26 + 40) % (W + 24)));
        ctx.fillStyle = '#58e2ec';
        ctx.fillRect(car2, roadY + 10, 10, 4);
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(car2 - 1, roadY + 11, 2, 2);
        break;
      }

      case 'sea': {
        // Real Sea of Thought ocean (from sea-of-thought/assets/ocean.js):
        // Sunlit sky horizon, choppy pixel surface line, deep turquoise->cobalt->indigo water,
        // angled underwater caustic shafts, swaying teal kelp, seabed & glass bottles FALLING DOWN!
        const surfBase = Math.floor(H * 0.22);
        // 1. Bright sunlit pixel sky above the water
        const skyG = ctx.createLinearGradient(0, 0, 0, surfBase);
        skyG.addColorStop(0, '#90E0EF');
        skyG.addColorStop(1, '#CAF0F8');
        ctx.fillStyle = skyG;
        ctx.fillRect(0, 0, W, surfBase + 2);
        // Sun glint on horizon
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.floor(W * 0.78), 3, 7, 4);

        // 2. Real Sea of Thought underwater depth gradient (#0096C7 -> #0055A4 -> #03045E)
        const seaG = ctx.createLinearGradient(0, surfBase, 0, H);
        seaG.addColorStop(0, '#0096C7');
        seaG.addColorStop(0.42, '#0062AD');
        seaG.addColorStop(0.78, '#083282');
        seaG.addColorStop(1, '#03045E');
        ctx.fillStyle = seaG;
        ctx.fillRect(0, surfBase, W, H - surfBase);

        // 3. Angled sunlit underwater caustic rays descending from the surface
        ctx.fillStyle = 'rgba(202, 240, 248, 0.12)';
        for (let r = 0; r < 5; r++) {
          const rx = Math.floor(14 + r * 32 + Math.sin(t * 0.8 + r) * 5);
          for (let y = surfBase; y < H - 8; y += 2) {
            const shift = Math.floor((y - surfBase) * 0.22);
            ctx.fillRect(rx - shift, y, 7, 2);
          }
        }

        // 4. Choppy pixel surface wave crest (#ADE8F4 + white sun sparkles)
        for (let x = 0; x < W; x++) {
          const sy = surfBase + Math.round(1.4 * Math.sin(x * 0.09 + t * 1.4) + 0.7 * Math.sin(x * 0.19 - t * 1.9));
          ctx.fillStyle = '#CAF0F8';
          ctx.fillRect(x, 0, 1, sy);
          ctx.fillStyle = '#ADE8F4';
          ctx.fillRect(x, sy, 1, 2);
          if (((x + ((t * 10) | 0)) % 17 === 0)) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(x, sy, 2, 1);
          }
        }

        // 5. Swaying teal kelp & hazy seabed ridges along bottom (exact ocean.js colors)
        for (let x = 0; x < W; x += 2) {
          const fh = Math.floor(5 + 2.5 * Math.sin(x * 0.08) + 1.5 * Math.cos(x * 0.15));
          ctx.fillStyle = '#0e2c66';
          ctx.fillRect(x, H - fh, 2, fh);
          ctx.fillStyle = '#3a74b8';
          ctx.fillRect(x, H - fh, 2, 1);
        }
        const kelpX = [14, 28, W - 32, W - 16];
        for (let k = 0; k < kelpX.length; k++) {
          const kx = kelpX[k];
          const kh = 14 + (k % 2) * 6;
          for (let q = 0; q < kh; q++) {
            const sway = Math.round(Math.sin(t * 1.6 + k * 1.7 + q * 0.28) * 1.8);
            ctx.fillStyle = q < 6 ? '#165e64' : '#1f7a68';
            ctx.fillRect(kx + sway, H - 4 - q, 2, 1);
          }
        }

        // 6. Glass message bottles FALLING / SINKING DOWN through the ocean with tiny bubbles!
        for (let i = 0; i < 6; i++) {
          const bx = Math.floor(14 + hash(i * 7 + 3) * (W - 28) + Math.sin(t * 1.5 + i * 2) * 3);
          const prog = (t * (0.18 + (i % 3) * 0.05) + hash(i * 13 + 1)) % 1;
          const by = Math.floor(surfBase - 4 + prog * (H - surfBase + 8));
          // Cork on top
          ctx.fillStyle = '#b87a44';
          ctx.fillRect(bx + 1, by - 1, 2, 1);
          // Glass bottle body
          ctx.fillStyle = '#90E0EF';
          ctx.fillRect(bx, by, 4, 6);
          // Parchment scroll inside
          ctx.fillStyle = '#f3dfae';
          ctx.fillRect(bx + 1, by + 2, 2, 3);
          // Glass highlight
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(bx, by + 1, 1, 2);
          // Rising bubble trailing above sinking bottle
          if (by > surfBase + 5) {
            ctx.fillStyle = 'rgba(214, 242, 255, 0.8)';
            ctx.fillRect(bx + 1 + ((i + ((t * 4) | 0)) % 2), by - 4, 1, 1);
          }
        }
        break;
      }

      case 'atlas': {
        // Real Atlas studio white canvas + 100% REALISTIC spinning satellite Earth (Esri World Imagery) + front-hemisphere red travel pins & flight arc!
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
        // Ultra-subtle studio coordinate ticks
        ctx.strokeStyle = 'rgba(20, 40, 70, 0.05)';
        ctx.lineWidth = 1;
        for (let x = 32; x < W; x += 36) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
        }
        const gx = W * 0.5;
        const gy = H * 0.5;
        const R = Math.min(W, H) * 0.43;

        // Soft studio drop shadow beneath the floating Earth
        const sh = ctx.createRadialGradient(gx, gy + R * 0.14, R * 0.6, gx, gy + R * 0.14, R * 1.18);
        sh.addColorStop(0, 'rgba(18, 42, 74, 0.14)');
        sh.addColorStop(1, 'rgba(18, 42, 74, 0)');
        ctx.fillStyle = sh;
        ctx.beginPath();
        ctx.arc(gx, gy + R * 0.14, R * 1.18, 0, Math.PI * 2);
        ctx.fill();

        // Draw realistic raycast satellite globe
        const gbuf = renderRealisticGlobe(t);
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(gbuf, gx - R, gy - R, R * 2, R * 2);

        // Front-hemisphere red travel pins & connecting route arc (hidden when rotated to back of globe!)
        const rot = t * 0.28;
        const tilt = 0.26;
        const rawPins = [
          [-1.35, 0.62], // North America
          [-0.08, 0.85], // Europe
          [0.52, 0.48],  // Mediterranean / Cairo
          [2.42, 0.62],  // Tokyo
        ];
        const vis = [];
        for (const [lon0, lat0] of rawPins) {
          const lon = lon0 - rot;
          const x3 = Math.cos(lat0) * Math.sin(lon);
          const y3 = -Math.sin(lat0);
          const z3 = Math.cos(lat0) * Math.cos(lon);
          // Apply inverse tilt for screen space
          const sy3 = y3 * Math.cos(tilt) + z3 * Math.sin(tilt);
          const sz3 = -y3 * Math.sin(tilt) + z3 * Math.cos(tilt);
          if (sz3 > 0.14) {
            vis.push([gx + x3 * R * 0.94, gy + sy3 * R * 0.94]);
          }
        }
        if (vis.length >= 2) {
          ctx.strokeStyle = 'rgba(217, 79, 48, 0.9)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i < vis.length - 1; i++) {
            const [x1, y1] = vis[i];
            const [x2, y2] = vis[i + 1];
            ctx.moveTo(x1, y1);
            ctx.quadraticCurveTo((x1 + x2) * 0.5, (y1 + y2) * 0.5 - 14, x2, y2);
          }
          ctx.stroke();
        }
        for (const [px, py] of vis) {
          ctx.fillStyle = '#d94f30';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(px, py, 4.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        break;
      }

      case 'terrain': {
        // Real Smooth Terrain Studio generated 2.5D layered SDF cliff terrain!
        // Warm parchment/sand studio base (#efe7dc) + alpine water basin + raised organic 2.5D grass, stone & mesa plateaus
        ctx.fillStyle = '#efe7dc';
        ctx.fillRect(0, 0, W, H);
        // Subtle sand/parchment contour wash
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#f3ece1');
        bg.addColorStop(1, '#e0d2bc');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        const p1 = t * 0.45;
        // Alpine smooth water pond on right-center
        ctx.fillStyle = '#9ecbe0';
        drawBlobPath(ctx, W * 0.72, H * 0.58, W * 0.24, H * 0.36, 3, -p1 * 0.6);
        ctx.fill();
        ctx.fillStyle = '#5287a6';
        drawBlobPath(ctx, W * 0.73, H * 0.60, W * 0.16, H * 0.24, 3, -p1 * 0.6 + 0.4);
        ctx.fill();

        // Tier 1: Wide lush 2.5D Grass Plateau (left & lower-center)
        draw25DPlateau(ctx, W * 0.24, H * 0.56, W * 0.26, H * 0.38, 4, p1 * 0.5, 11, '#78a363', '#537544', '#9bc786');
        // Tier 2: Raised 2.5D Stone Ridge (upper-left)
        draw25DPlateau(ctx, W * 0.16, H * 0.34, W * 0.15, H * 0.22, 5, p1 * 0.7 + 1.2, 13, '#888684', '#565452', '#aba9a6');
        // Tier 1b: Raised 2.5D Terracotta Mesa Plateau (upper-right)
        draw25DPlateau(ctx, W * 0.84, H * 0.28, W * 0.17, H * 0.24, 3, -p1 * 0.5 + 0.8, 12, '#cda97e', '#986b47', '#e6c8a3');
        // Tier 2b: Small grass hillock on lower-right
        draw25DPlateau(ctx, W * 0.50, H * 0.84, W * 0.18, H * 0.20, 4, p1 * 0.4 + 2.1, 9, '#78a363', '#537544', '#9bc786');
        break;
      }

      case 'recommend': {
        // Cozy midnight blue / indigo living room (ZERO brown!) with someone sitting on a couch
        // wondering what they should watch or read!
        const wg = ctx.createLinearGradient(0, 0, 0, H);
        wg.addColorStop(0, '#0c152d');
        wg.addColorStop(0.74, '#16264b');
        wg.addColorStop(1, '#101b36');
        ctx.fillStyle = wg;
        ctx.fillRect(0, 0, W, H);

        // Floor plane
        ctx.fillStyle = '#0d162e';
        ctx.fillRect(0, H * 0.76, W, H * 0.24);

        // Starry twilight window on far right
        const winX = W * 0.78, winY = H * 0.14, winW = 54, winH = 44;
        ctx.fillStyle = '#070e20';
        ctx.fillRect(winX, winY, winW, winH);
        ctx.strokeStyle = '#334d82';
        ctx.lineWidth = 2;
        ctx.strokeRect(winX, winY, winW, winH);
        ctx.beginPath();
        ctx.moveTo(winX + winW * 0.5, winY); ctx.lineTo(winX + winW * 0.5, winY + winH);
        ctx.moveTo(winX, winY + winH * 0.5); ctx.lineTo(winX + winW, winY + winH * 0.5);
        ctx.stroke();
        // Little crescent moon & stars in window
        ctx.fillStyle = '#d8e6ff';
        ctx.beginPath(); ctx.arc(winX + 14, winY + 12, 3.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(winX + 36, winY + 10, 2, 2);
        ctx.fillRect(winX + 42, winY + 28, 2, 2);

        // Soft flickering TV screen glow on the left wall
        const tvPulse = 0.72 + 0.28 * Math.sin(t * 3.1) * Math.cos(t * 1.7);
        const tvGlow = ctx.createRadialGradient(28, H * 0.54, 4, 46, H * 0.56, 130);
        tvGlow.addColorStop(0, `rgba(110, 178, 255, ${0.34 * tvPulse})`);
        tvGlow.addColorStop(0.6, `rgba(130, 118, 255, ${0.12 * tvPulse})`);
        tvGlow.addColorStop(1, 'rgba(16, 28, 56, 0)');
        ctx.fillStyle = tvGlow;
        ctx.fillRect(0, 0, W * 0.5, H);
        // Sleek glowing TV on left stand
        ctx.fillStyle = '#253966';
        ctx.fillRect(14, H * 0.44, 14, 34);
        ctx.fillStyle = `rgba(148, 210, 255, ${0.85 * tvPulse})`;
        ctx.fillRect(24, H * 0.46, 5, 30);

        // Cozy standing floor lamp on right casting warm soft golden-amber accent glow
        const lampX = W * 0.87;
        const lg = ctx.createRadialGradient(lampX, H * 0.40, 4, lampX, H * 0.44, 68);
        lg.addColorStop(0, 'rgba(255, 224, 145, 0.30)');
        lg.addColorStop(1, 'rgba(255, 224, 145, 0)');
        ctx.fillStyle = lg;
        ctx.fillRect(W * 0.65, 0, W * 0.35, H);
        ctx.strokeStyle = '#6077a8';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(lampX, H * 0.44); ctx.lineTo(lampX, H * 0.80); ctx.stroke();
        ctx.fillStyle = '#ffe599';
        ctx.beginPath();
        ctx.moveTo(lampX - 10, H * 0.44);
        ctx.lineTo(lampX + 10, H * 0.44);
        ctx.lineTo(lampX + 6, H * 0.34);
        ctx.lineTo(lampX - 6, H * 0.34);
        ctx.closePath();
        ctx.fill();

        // Cozy plush midnight-slate couch on lower-left
        const cx = W * 0.17;
        const cy = H * 0.63;
        ctx.fillStyle = '#243a6b';
        ctx.beginPath(); ctx.roundRect(cx - 42, cy - 6, 84, 24, 6); ctx.fill();
        ctx.fillStyle = '#324e8c';
        ctx.beginPath(); ctx.roundRect(cx - 48, cy + 4, 12, 20, 4); ctx.fill();
        ctx.beginPath(); ctx.roundRect(cx + 36, cy + 4, 12, 20, 4); ctx.fill();
        ctx.beginPath(); ctx.roundRect(cx - 38, cy + 8, 76, 16, 4); ctx.fill();

        // Person sitting comfortably on the couch thinking about what to watch or read!
        const px = cx - 4;
        const py = cy + 6;
        // Torso & head
        ctx.fillStyle = '#9bb8f5';
        ctx.beginPath(); ctx.roundRect(px - 8, py - 14, 16, 18, 6); ctx.fill();
        ctx.fillStyle = '#dce8ff';
        ctx.beginPath(); ctx.arc(px, py - 21, 7.5, 0, Math.PI * 2); ctx.fill();
        // Little thought bubble floating above person cycling smoothly between Movie & Book!
        const bBob = Math.sin(t * 2.2) * 3;
        const bx = px + 26;
        const by = py - 44 + bBob;
        ctx.fillStyle = 'rgba(226, 238, 255, 0.88)';
        ctx.beginPath(); ctx.arc(px + 9, py - 30, 2.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(px + 15, py - 36, 3.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.roundRect(bx - 16, by - 12, 32, 22, 10); ctx.fill();

        // Cycle between film/play icon ("watch") and open book icon ("read")
        const showBook = Math.sin(t * 1.1) > 0;
        if (showBook) {
          // Open book inside thought bubble
          ctx.strokeStyle = '#243a6b';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(bx - 9, by - 4);
          ctx.quadraticCurveTo(bx - 4, by - 6, bx, by - 3);
          ctx.quadraticCurveTo(bx + 4, by - 6, bx + 9, by - 4);
          ctx.lineTo(bx + 9, by + 5);
          ctx.quadraticCurveTo(bx + 4, by + 3, bx, by + 6);
          ctx.quadraticCurveTo(bx - 4, by + 3, bx - 9, by + 5);
          ctx.closePath();
          ctx.stroke();
          ctx.beginPath(); ctx.moveTo(bx, by - 3); ctx.lineTo(bx, by + 6); ctx.stroke();
        } else {
          // Film / Play icon inside thought bubble
          ctx.fillStyle = '#3b66d4';
          ctx.beginPath(); ctx.roundRect(bx - 9, by - 6, 18, 12, 3); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(bx - 2, by - 3.2);
          ctx.lineTo(bx + 4.5, by);
          ctx.lineTo(bx - 2, by + 3.2);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }

      case 'channels': {
        // Real LLC Powered Channels dark studio (#07050f / #120c1e) + YouTube red #ff0033 + #38e1d0 cyan analytics sparkline!
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#07050f');
        bg.addColorStop(1, '#181028');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        // Subtle equalizer bars across bottom
        for (let i = 0; i < 22; i++) {
          const bh = 8 + Math.abs(Math.sin(t * 3.2 + i * 0.55)) * (H * 0.30);
          ctx.fillStyle = i % 4 === 0 ? 'rgba(56, 225, 208, 0.22)' : 'rgba(255, 0, 51, 0.20)';
          ctx.fillRect(10 + i * ((W - 20) / 22), H - bh, 6, bh);
        }
        // Climbing red view-count sparkline
        ctx.strokeStyle = 'rgba(255, 52, 84, 0.85)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 8) {
          const u = x / W;
          const y = H * 0.78 - u * H * 0.42 + Math.sin(u * 10 - t * 2.4) * 7;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        break;
      }

      case 'mimic': {
        // Dark recording-studio obsidian backdrop + live glowing dual-channel cyan/indigo acoustic waveform!
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#090a0d');
        bg.addColorStop(0.5, '#101420');
        bg.addColorStop(1, '#090a0d');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        // Subtle acoustic grid lines
        ctx.strokeStyle = 'rgba(56, 232, 255, 0.07)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, H * 0.5); ctx.lineTo(W, H * 0.5);
        ctx.stroke();
        // Glowing symmetric spectrum bars
        const barCount = 34;
        const step = W / barCount;
        for (let i = 0; i < barCount; i++) {
          const u = i / (barCount - 1);
          const env = Math.sin(u * Math.PI);
          const amp = (0.18 + 0.82 * Math.abs(Math.sin(t * 3.4 + i * 0.45) * Math.cos(t * 1.9 - i * 0.25))) * env;
          const bh = Math.max(4, amp * H * 0.62);
          ctx.fillStyle = i % 3 === 0 ? 'rgba(99, 102, 241, 0.32)' : 'rgba(56, 232, 255, 0.28)';
          ctx.fillRect(i * step + 2, (H - bh) * 0.5, Math.max(2, step - 4), bh);
        }
        // Crisp glowing cyan oscilloscope sine wave sweeping across
        ctx.strokeStyle = '#38e8ff';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 4) {
          const u = x / W;
          const env = Math.sin(u * Math.PI);
          const y = H * 0.5 + Math.sin(u * 18 - t * 5.2) * Math.cos(u * 7 + t * 2.1) * (H * 0.30) * env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        break;
      }

      case 'aivillage': {
        // Warm minimalist cream sky, sage rolling hills, cottage, central fountain & R.E.P.O. stickmen!
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#f3ede0');
        sky.addColorStop(0.55, '#f6f2e9');
        sky.addColorStop(1, '#c5d3b5');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
        // Rolling sage hills
        ctx.fillStyle = '#c5d3b5';
        ctx.beginPath();
        ctx.moveTo(0, H * 0.56);
        ctx.quadraticCurveTo(W * 0.35, H * 0.42, W * 0.7, H * 0.54);
        ctx.quadraticCurveTo(W * 0.88, H * 0.50, W, H * 0.58);
        ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
        ctx.fill();
        // Little terracotta cottage on left
        ctx.fillStyle = '#faf7f0'; ctx.strokeStyle = '#2c2a26'; ctx.lineWidth = 1.6;
        ctx.fillRect(W * 0.11, H * 0.48, 34, 24); ctx.strokeRect(W * 0.11, H * 0.48, 34, 24);
        ctx.fillStyle = '#c96d51';
        ctx.beginPath();
        ctx.moveTo(W * 0.11 - 5, H * 0.49); ctx.lineTo(W * 0.11 + 17, H * 0.33); ctx.lineTo(W * 0.11 + 39, H * 0.49);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // Central fountain on right-center
        const fx = W * 0.80, fy = H * 0.74;
        ctx.fillStyle = '#dcd3c1';
        ctx.beginPath(); ctx.ellipse(fx, fy, 26, 12, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#8fb3c2';
        ctx.beginPath(); ctx.ellipse(fx, fy - 1, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
        const fp = Math.sin(t * 4.5) * 2;
        ctx.strokeStyle = 'rgba(250,247,240,0.9)'; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(fx, fy - 12); ctx.quadraticCurveTo(fx - 9, fy - 24 - fp, fx - 13, fy - 2);
        ctx.moveTo(fx, fy - 12); ctx.quadraticCurveTo(fx + 9, fy - 24 - fp, fx + 13, fy - 2);
        ctx.stroke();
        // Two animated R.E.P.O.-head stickmen chatting!
        const drawMini = (sx, sy, dir, accent, phase) => {
          const flap = Math.max(0, Math.sin(t * 6.5 + phase)) * 0.65;
          ctx.save(); ctx.translate(sx, sy);
          ctx.strokeStyle = '#22211e'; ctx.lineWidth = 2; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, -10); ctx.lineTo(-4, 0); ctx.moveTo(0, -10); ctx.lineTo(4, 0);
          ctx.moveTo(0, -10); ctx.lineTo(0, -21);
          ctx.moveTo(0, -19); ctx.lineTo(-6, -12); ctx.moveTo(0, -19); ctx.lineTo(6, -12);
          ctx.stroke();
          ctx.translate(0, -29);
          ctx.fillStyle = '#faf7f0'; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.arc(0, 0, 8, 0.08, Math.PI - 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.save();
          ctx.translate(-7 * dir, 1); ctx.rotate(-flap * dir); ctx.translate(7 * dir, -1);
          ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI - 0.08, 0.08); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.fillStyle = accent;
          ctx.beginPath(); ctx.arc(0, -2, 7.6, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
          ctx.restore();
        };
        drawMini(W * 0.25, H * 0.84, 1, '#c96d51', 0);
        drawMini(W * 0.64, H * 0.84, -1, '#6f8a6e', 2.2);
        break;
      }

      case 'perspective': {
        // Surreal minimalist 3D perspective tunnel converging onto a glowing CRT TV showing the pixel house!
        ctx.fillStyle = '#15151a';
        ctx.fillRect(0, 0, W, H);
        // Converging architectural perspective frames
        const cx = W * 0.5, cy = H * 0.52;
        for (let i = 0; i < 6; i++) {
          const p = ((i / 6) + (t * 0.14) % (1 / 6));
          const fw = W * (0.18 + p * 0.95);
          const fh = H * (0.22 + p * 0.92);
          ctx.strokeStyle = `rgba(232, 199, 131, ${(1 - p) * 0.42})`;
          ctx.lineWidth = 1.4;
          ctx.strokeRect(cx - fw * 0.5, cy - fh * 0.5, fw, fh);
        }
        // Subtle glowing CRT TV frame at vanishing point
        const tw = W * 0.28, th = H * 0.44;
        ctx.fillStyle = '#0e0e11';
        ctx.fillRect(cx - tw * 0.5 - 4, cy - th * 0.5 - 4, tw + 8, th + 8);
        ctx.fillStyle = '#efe8d8';
        ctx.fillRect(cx - tw * 0.5, cy - th * 0.5, tw, th * 0.78);
        ctx.fillStyle = '#c9b492';
        ctx.fillRect(cx - tw * 0.5, cy - th * 0.5 + th * 0.78, tw, th * 0.22);
        // Tiny pixel door glowing open inside the TV
        ctx.fillStyle = '#fff3d1';
        ctx.fillRect(cx + tw * 0.22, cy - th * 0.08, tw * 0.18, th * 0.36);
        break;
      }

      case 'planetlab': {
        // Ultra-minimal white Planet Lab with swirling cosmic beaker on left & orbiting ringed pastel planet on right
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
        const ink = '#1f2329';

        // Soft pastel glow behind beaker
        const bx = W * 0.175, by = H * 0.56, bw = H * 0.34, bh = H * 0.54;
        const bgGrad = ctx.createRadialGradient(bx, by + bh * 0.1, 4, bx, by + bh * 0.1, bh * 1.15);
        bgGrad.addColorStop(0, 'rgba(255, 166, 146, 0.26)');
        bgGrad.addColorStop(1, 'rgba(255, 166, 146, 0)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, W * 0.45, H);

        // Curved glass beaker
        ctx.save();
        ctx.translate(bx, by);
        const topY = -bh * 0.5, botY = bh * 0.5, hw = bw * 0.5, rad = bw * 0.18;
        const beakerPath = () => {
          ctx.beginPath();
          ctx.moveTo(-hw - bw * 0.12, topY - 2);
          ctx.quadraticCurveTo(-hw, topY + 2, -hw, topY + bh * 0.14);
          ctx.lineTo(-hw, botY - rad);
          ctx.quadraticCurveTo(-hw, botY, -hw + rad, botY);
          ctx.lineTo(hw - rad, botY);
          ctx.quadraticCurveTo(hw, botY, hw, botY - rad);
          ctx.lineTo(hw, topY + bh * 0.12);
          ctx.quadraticCurveTo(hw, topY + 2, hw + bw * 0.08, topY - 2);
          ctx.closePath();
        };
        // Shadow under beaker
        ctx.fillStyle = 'rgba(31, 35, 41, 0.08)';
        ctx.beginPath(); ctx.ellipse(0, botY + 5, hw * 0.9, 4, 0, 0, Math.PI * 2); ctx.fill();
        // Glass tint fill
        beakerPath();
        ctx.fillStyle = '#f2f8fc';
        ctx.fill();
        // Swirling liquid clipped to beaker
        ctx.save();
        beakerPath();
        ctx.clip();
        const liqY = topY + bh * 0.46;
        ctx.fillStyle = '#ff8b78';
        ctx.beginPath();
        ctx.moveTo(-hw - 8, botY + 4);
        for (let x = -hw - 4; x <= hw + 4; x += 6) {
          const wy = liqY + Math.sin(x * 0.12 + t * 3.8) * 3.2;
          ctx.lineTo(x, wy);
        }
        ctx.lineTo(hw + 8, botY + 4);
        ctx.closePath();
        ctx.fill();
        // Swirling pastel ribbons inside liquid
        ctx.save();
        ctx.translate(0, (liqY + botY) * 0.52);
        ctx.rotate(t * 1.4);
        ctx.fillStyle = '#d4e9a6';
        ctx.beginPath(); ctx.arc(bw * 0.08, 0, bw * 0.22, 0, Math.PI * 1.35); ctx.fill();
        ctx.fillStyle = '#9fd7c8';
        ctx.beginPath(); ctx.arc(-bw * 0.08, -2, bw * 0.16, Math.PI * 0.8, Math.PI * 2.1); ctx.fill();
        ctx.restore();
        // Rising bubbles
        ctx.strokeStyle = ink; ctx.lineWidth = 1.4;
        for (let i = 0; i < 4; i++) {
          const prog = (t * 0.45 + i * 0.27) % 1;
          const bubX = Math.sin(i * 2.3 + t * 2) * hw * 0.52;
          const bubY = botY - 8 - prog * (botY - liqY + 8);
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.beginPath(); ctx.arc(bubX, bubY, 2.2 + (i % 2), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        // Highlight bar on glass
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillRect(-hw + 5, topY + bh * 0.16, 4.5, bh * 0.58);
        ctx.restore();
        // Beaker thick charcoal outline + rim
        ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        beakerPath(); ctx.stroke();
        // Graduations
        ctx.strokeStyle = 'rgba(31,35,41,0.35)'; ctx.lineWidth = 1.6;
        for (let i = 0; i < 3; i++) {
          const gy = topY + bh * (0.35 + i * 0.18);
          ctx.beginPath(); ctx.moveTo(hw - 8, gy); ctx.lineTo(hw - 2, gy); ctx.stroke();
        }
        ctx.restore();

        // Orbiting ringed pastel gas giant on right
        const px = W * 0.845, py = H * 0.54 + Math.sin(t * 1.9) * 5, pr = H * 0.195;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-0.24);
        // Back half of ring
        ctx.lineWidth = 5; ctx.strokeStyle = ink;
        ctx.beginPath(); ctx.ellipse(0, 0, pr * 1.66, pr * 0.44, 0, Math.PI, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 2.8; ctx.strokeStyle = '#efe2cd';
        ctx.beginPath(); ctx.ellipse(0, 0, pr * 1.66, pr * 0.44, 0, Math.PI, Math.PI * 2); ctx.stroke();
        // Planet disc with pastel bands
        ctx.save();
        ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.clip();
        ctx.fillStyle = '#f6b8c4'; ctx.fillRect(-pr, -pr, pr * 2, pr * 2);
        const shift = (t * 8) % (pr * 2);
        ctx.fillStyle = '#d9edac'; ctx.fillRect(-pr, -pr * 0.36 + Math.sin(t) * 2, pr * 2, pr * 0.42);
        ctx.fillStyle = '#f7d6a8'; ctx.fillRect(-pr, pr * 0.25, pr * 2, pr * 0.32);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.ellipse(-pr * 0.34, -pr * 0.34, pr * 0.22, pr * 0.13, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = ink; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.stroke();
        // Front half of ring
        ctx.lineWidth = 5; ctx.strokeStyle = ink;
        ctx.beginPath(); ctx.ellipse(0, 0, pr * 1.66, pr * 0.44, 0, 0, Math.PI); ctx.stroke();
        ctx.lineWidth = 2.8; ctx.strokeStyle = '#efe2cd';
        ctx.beginPath(); ctx.ellipse(0, 0, pr * 1.66, pr * 0.44, 0, 0, Math.PI); ctx.stroke();
        ctx.restore();

        // Tiny glowing yellow star + mini black hole accents
        const sx = W * 0.72, sy = H * 0.23 + Math.cos(t * 2.3) * 3;
        ctx.fillStyle = '#ffe17a'; ctx.strokeStyle = ink; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(sx, sy, H * 0.06, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        const bhx = W * 0.30, bhy = H * 0.24 + Math.sin(t * 2.1 + 1) * 3;
        ctx.save(); ctx.translate(bhx, bhy); ctx.rotate(-0.22);
        ctx.strokeStyle = '#f5843b'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.ellipse(0, 0, H * 0.10, H * 0.032, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(0, 0, H * 0.052, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        break;
      }

      case 'sandbox': {
        // Pixel Toybox Sandbox: dark purple brick wall, hanging ceiling lamp with dithered light cone,
        // terracotta pot pyramid with flickering pixel fire on right, bouncing balls & spring on left
        ctx.fillStyle = '#14101a';
        ctx.fillRect(0, 0, W, H);

        // Dark purple brick grid
        for (let row = 0; row < Math.ceil(H / 6); row++) {
          const y = row * 6;
          const off = (row % 2) * 6;
          for (let col = -1; col < Math.ceil(W / 12) + 1; col++) {
            const x = col * 12 + off;
            const shade = ((row * 7 + col * 13) & 3) === 0 ? '#241e30' : '#1d1828';
            ctx.fillStyle = shade;
            ctx.fillRect(x + 1, y + 1, 10, 4);
          }
        }
        // Floor trim
        ctx.fillStyle = '#0d0912';
        ctx.fillRect(0, H - 5, W, 5);
        ctx.fillStyle = '#2d2338';
        ctx.fillRect(0, H - 5, W, 1);

        // Hanging lamp at top center + warm dithered pixel light cone
        const lx = Math.floor(W * 0.5);
        const flk = 0.92 + 0.08 * Math.sin(t * 9.5);
        for (let py = 6; py < H - 6; py += 2) {
          const spread = 4 + (py - 6) * 0.52;
          const fade = Math.max(0, 1 - (py - 6) / (H * 0.88)) * flk;
          for (let px = Math.floor(lx - spread); px <= Math.ceil(lx + spread); px += 2) {
            const d = Math.abs(px - lx) / spread;
            const intensity = (1 - d * d) * fade;
            if (intensity > (((px + py) & 2) ? 0.24 : 0.42)) {
              ctx.fillStyle = intensity > 0.55 ? 'rgba(255, 240, 184, 0.22)' : 'rgba(235, 214, 168, 0.11)';
              ctx.fillRect(px, py, 2, 2);
            }
          }
        }
        ctx.fillStyle = '#6c7288';
        ctx.fillRect(lx - 4, 2, 8, 2);
        ctx.fillStyle = '#2a2434';
        ctx.fillRect(lx - 5, 4, 10, 2);
        ctx.fillStyle = '#fff5b5';
        ctx.fillRect(lx - 2, 6, 4, 2);

        // Right: pyramid of terracotta pots + burning fire pot on top with warm radial dithered glow
        const fireX = W - 21, fireY = H - 29;
        const glowR = 24 + Math.sin(t * 11) * 2;
        for (let gy = Math.max(4, Math.floor(fireY - glowR)); gy < H - 5; gy += 2) {
          for (let gx = Math.max(W - 52, Math.floor(fireX - glowR)); gx < W - 2; gx += 2) {
            const dist = Math.hypot(gx - fireX, gy - fireY) / glowR;
            if (dist < 1) {
              const a = (1 - dist) * (1 - dist);
              if (a > (((gx ^ gy) & 2) ? 0.14 : 0.30)) {
                ctx.fillStyle = a > 0.45 ? 'rgba(255, 180, 82, 0.28)' : 'rgba(255, 134, 52, 0.14)';
                ctx.fillRect(gx, gy, 2, 2);
              }
            }
          }
        }
        const drawPot = (px, py, lit) => {
          ctx.fillStyle = '#140c10';
          ctx.fillRect(px - 1, py - 1, 10, 10);
          ctx.fillStyle = lit ? '#e59452' : '#7b4128';
          ctx.fillRect(px, py + 1, 8, 7);
          ctx.fillStyle = lit ? '#ffd38c' : '#a8603a';
          ctx.fillRect(px + 1, py, 6, 2);
          ctx.fillStyle = lit ? '#fff0bd' : '#c67d4c';
          ctx.fillRect(px + 1, py + 2, 2, 4);
        };
        // Bottom row (3 pots), middle row (2 pots), top pot (lit fire pot)
        drawPot(fireX - 14, H - 14, false);
        drawPot(fireX - 4, H - 14, false);
        drawPot(fireX + 6, H - 14, false);
        drawPot(fireX - 9, H - 23, true);
        drawPot(fireX + 1, H - 23, true);
        drawPot(fireX - 4, H - 32, true);
        // Flickering pixel flame on top pot
        const fh = 4 + ((Math.floor(t * 10) % 3) === 0 ? 2 : 0);
        const fxOff = Math.round(Math.sin(t * 14));
        ctx.fillStyle = '#ff5a22';
        ctx.fillRect(fireX - 2, H - 32 - fh, 5, fh);
        ctx.fillStyle = '#ffb830';
        ctx.fillRect(fireX - 1 + fxOff, H - 32 - fh + 1, 3, fh - 1);
        ctx.fillStyle = '#fff8c4';
        ctx.fillRect(fireX, H - 34, 2, 2);
        // Rising pixel spark
        const sparkY = Math.floor(H - 36 - ((t * 14) % 18));
        ctx.fillStyle = '#ffd86b';
        ctx.fillRect(fireX + Math.round(Math.sin(t * 7) * 3), sparkY, 1, 1);

        // Left: spring + bouncing red ball & rolling blue ball
        ctx.fillStyle = '#8b95ad';
        ctx.fillRect(14, H - 7, 10, 2);
        ctx.fillStyle = '#e03e52';
        ctx.fillRect(14, H - 9, 10, 2);
        const bounce = Math.abs(Math.sin(t * 3.8));
        const bY = Math.floor(H - 16 - bounce * 22);
        // Red bouncy ball
        ctx.fillStyle = '#a81e36';
        ctx.fillRect(16, bY, 6, 6);
        ctx.fillStyle = '#f44c54';
        ctx.fillRect(16, bY, 5, 5);
        ctx.fillStyle = '#ff9fa0';
        ctx.fillRect(17, bY + 1, 2, 2);
        // Blue bouncy ball
        const bx2 = Math.floor(33 + Math.sin(t * 1.6) * 5);
        ctx.fillStyle = '#1b5f94';
        ctx.fillRect(bx2, H - 11, 6, 6);
        ctx.fillStyle = '#33a3e8';
        ctx.fillRect(bx2, H - 11, 5, 5);
        ctx.fillStyle = '#a6e5ff';
        ctx.fillRect(bx2 + 1, H - 10, 2, 2);
        break;
      }

      case 'battle': {
        // Little Guys Battle Simulator: warm sand arena, dashed center line, blue squad vs red squad charging!
        ctx.fillStyle = '#e6d5b8';
        ctx.fillRect(0, 0, W, H);
        // Subtle sand grain dots
        ctx.fillStyle = 'rgba(138, 114, 82, 0.14)';
        for (let i = 0; i < 36; i++) {
          const gx = ((i * 73 + 17) % 100) * 0.01 * W;
          const gy = ((i * 41 + 29) % 100) * 0.01 * H;
          ctx.fillRect(gx, gy, 2, 2);
        }
        // Center dashed battle line
        ctx.save();
        ctx.strokeStyle = 'rgba(110, 92, 70, 0.34)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath(); ctx.moveTo(W * 0.5, 6); ctx.lineTo(W * 0.5, H - 6); ctx.stroke();
        ctx.restore();

        // Helper to draw a cute little guy with big expressive googly eyes
        const drawGuy = (gx, gy, team, phase) => {
          const hop = Math.abs(Math.sin(t * 5.2 + phase)) * 4.5;
          const fill = team === 'blue' ? '#3b82f6' : '#ef4444';
          const edge = team === 'blue' ? '#1d4ed8' : '#b91c1c';
          const dir = team === 'blue' ? 1 : -1;
          ctx.save();
          ctx.translate(gx, gy);
          // Ground shadow
          ctx.fillStyle = 'rgba(85, 68, 46, 0.22)';
          ctx.beginPath(); ctx.ellipse(0, 12, 8.5, 3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.translate(0, -hop);
          // Legs
          const stride = Math.sin(t * 5.2 + phase) * 3;
          ctx.strokeStyle = edge; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(-2.5, 4); ctx.lineTo(-3 - stride, 11);
          ctx.moveTo(2.5, 4); ctx.lineTo(3 + stride, 11);
          ctx.stroke();
          // Torso
          ctx.fillStyle = fill; ctx.strokeStyle = edge; ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 7.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // Arms
          ctx.beginPath();
          ctx.moveTo(-5, -2); ctx.lineTo(-9, 2 + Math.cos(t * 5.2 + phase) * 2);
          ctx.moveTo(5, -2); ctx.lineTo(9, 2 - Math.cos(t * 5.2 + phase) * 2);
          ctx.stroke();
          // Head
          ctx.beginPath(); ctx.arc(0, -11, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          // Googly eye facing opponent
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(dir * 2.4, -11.6, 3.1, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#111827';
          ctx.beginPath(); ctx.arc(dir * 3.3, -11.6, 1.4, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        };

        // Blue squad on left, Red squad on right (framed clearly outside the title pill)
        const bluePos = [
          [W * 0.11, H * 0.34, 0.0],
          [W * 0.17, H * 0.56, 1.4],
          [W * 0.12, H * 0.78, 2.7],
        ];
        const redPos = [
          [W * 0.89, H * 0.34, 0.8],
          [W * 0.83, H * 0.56, 2.1],
          [W * 0.88, H * 0.78, 3.5],
        ];
        for (const [x, y, ph] of bluePos) drawGuy(x, y, 'blue', ph);
        for (const [x, y, ph] of redPos) drawGuy(x, y, 'red', ph);

        // Two little arcing arrows crossing high/low
        const p1 = (t * 0.55) % 1;
        const ax1 = W * (0.24 + p1 * 0.52);
        const ay1 = H * 0.24 - Math.sin(p1 * Math.PI) * 18;
        ctx.strokeStyle = '#3b82f6'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ax1 - 6, ay1); ctx.lineTo(ax1 + 5, ay1); ctx.stroke();
        const p2 = (t * 0.55 + 0.5) % 1;
        const ax2 = W * (0.76 - p2 * 0.52);
        const ay2 = H * 0.82 - Math.sin(p2 * Math.PI) * 14;
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(ax2 + 6, ay2); ctx.lineTo(ax2 - 5, ay2); ctx.stroke();
        break;
      }

      case 'nexustank': {
        // Nexus Tank Remastered: moody plum-slate masonry floor, warm amber fortress perimeter walls,
        // spinning glowing cyan Nexus crystal with Bayer-dithered aura on left, emerald pixel tank firing
        // golden shots & cyan beams across goofy marching blobs on right!
        ctx.fillStyle = '#181322';
        ctx.fillRect(0, 0, W, H);
        // Dark masonry brick grid
        for (let row = 0; row < Math.ceil(H / 6); row++) {
          const y = row * 6;
          const off = (row % 2) * 6;
          for (let col = -1; col < Math.ceil(W / 12) + 1; col++) {
            const x = col * 12 + off;
            ctx.fillStyle = ((row * 5 + col * 11) & 3) === 0 ? '#2b2439' : '#231d30';
            ctx.fillRect(x + 1, y + 1, 10, 4);
            ctx.fillStyle = '#332b44';
            ctx.fillRect(x + 1, y + 1, 10, 1);
          }
        }
        // Top & bottom warm amber fortress wall strips
        ctx.fillStyle = '#1c1016';
        ctx.fillRect(0, 0, W, 6);
        ctx.fillRect(0, H - 6, W, 6);
        for (let bx = 0; bx < W; bx += 10) {
          ctx.fillStyle = (bx % 20 === 0) ? '#d8882c' : '#b8681c';
          ctx.fillRect(bx + 1, 1, 8, 4);
          ctx.fillStyle = '#f8c456';
          ctx.fillRect(bx + 1, 1, 8, 1);
          ctx.fillStyle = (bx % 20 === 0) ? '#985016' : '#7c3e12';
          ctx.fillRect(bx + 1, H - 5, 8, 4);
        }

        // Upper-left: Spinning cyan Nexus crystal with crisp dithered cyan glow!
        const nx = 22, ny = Math.floor(H * 0.34);
        const glowR = 22 + Math.sin(t * 4.5) * 2;
        for (let gy = Math.max(6, Math.floor(ny - glowR)); gy < Math.min(H - 6, Math.ceil(ny + glowR)); gy += 2) {
          for (let gx = Math.max(2, Math.floor(nx - glowR)); gx < Math.min(W - 2, Math.ceil(nx + glowR)); gx += 2) {
            const d = Math.hypot(gx - nx, gy - ny) / glowR;
            if (d < 1) {
              const a = (1 - d) * (1 - d);
              if (a > (((gx + gy) & 2) ? 0.16 : 0.34)) {
                ctx.fillStyle = a > 0.45 ? 'rgba(56, 216, 240, 0.36)' : 'rgba(56, 216, 240, 0.16)';
                ctx.fillRect(gx, gy, 2, 2);
              }
            }
          }
        }
        // 8-point spinning Nexus star
        const rot = t * 1.8;
        for (let py = -8; py <= 8; py++) {
          for (let px = -8; px <= 8; px++) {
            const d = Math.hypot(px, py);
            const a = Math.atan2(py, px);
            const r1 = 8 * (0.34 + 0.66 * Math.pow(Math.abs(Math.cos((a - rot) * 2)), 1.6));
            const r2 = 7 * (0.30 + 0.55 * Math.pow(Math.abs(Math.cos((a + rot * 1.3 + 0.78) * 2)), 1.6));
            if (d <= r1 || d <= r2) {
              ctx.fillStyle = d < 2.8 ? '#ffffff' : d < 5.2 ? '#96f6ff' : '#38d8f0';
              ctx.fillRect(nx + px, ny + py, 1, 1);
            }
          }
        }

        // Lower-left: Emerald normal-mapped pixel Tank firing across the courtyard!
        const tx = 26, ty = Math.floor(H * 0.76 + Math.sin(t * 2.4) * 3);
        ctx.fillStyle = '#12121e';
        ctx.fillRect(tx - 7, ty - 7, 14, 14);
        ctx.fillStyle = '#444c64';
        ctx.fillRect(tx - 6, ty - 6, 12, 3);
        ctx.fillRect(tx - 6, ty + 3, 12, 3);
        ctx.fillStyle = '#248c44';
        ctx.fillRect(tx - 5, ty - 4, 10, 8);
        ctx.fillStyle = '#5ee078';
        ctx.fillRect(tx - 4, ty - 3, 8, 4);
        ctx.fillStyle = '#9aa8c4';
        ctx.fillRect(tx + 2, ty - 1, 9, 2);
        ctx.fillStyle = '#e6f0ff';
        ctx.fillRect(tx + 9, ty - 1, 2, 2);

        // Flying golden shots streaking underneath the title
        for (let s = 0; s < 3; s++) {
          const p = (t * 1.35 + s * 0.33) % 1;
          const sx = Math.floor(tx + 13 + p * (W - tx - 38));
          const sy = Math.floor(ty - p * 4 + Math.sin(s * 2.1) * 2);
          ctx.fillStyle = '#22141a';
          ctx.fillRect(sx - 2, sy - 2, 5, 5);
          ctx.fillStyle = '#ffbe3c';
          ctx.fillRect(sx - 1, sy - 1, 3, 3);
          ctx.fillStyle = '#fff6c4';
          ctx.fillRect(sx - 1, sy - 1, 1, 1);
        }

        // Right: Incoming goofy normal-mapped blobs!
        const foes = [
          { x: W - 26, y: H * 0.34, col: '#b83244', hi: '#f46c68' },
          { x: W - 18, y: H * 0.62, col: '#584472', hi: '#927cb0' },
          { x: W - 34, y: H * 0.72, col: '#d49022', hi: '#ffe078' },
        ];
        for (let i = 0; i < foes.length; i++) {
          const f = foes[i];
          const fx = Math.floor(f.x - ((t * 12 + i * 9) % 14));
          const fy = Math.floor(f.y + Math.sin(t * 5 + i * 2) * 2);
          ctx.fillStyle = '#181020';
          ctx.fillRect(fx - 4, fy - 4, 9, 9);
          ctx.fillStyle = f.col;
          ctx.fillRect(fx - 3, fy - 3, 7, 7);
          ctx.fillStyle = f.hi;
          ctx.fillRect(fx - 2, fy - 2, 4, 3);
          ctx.fillStyle = '#fff6cc';
          ctx.fillRect(fx - 2, fy - 1, 2, 2);
          ctx.fillRect(fx + 1, fy - 1, 2, 2);
          ctx.fillStyle = '#181020';
          ctx.fillRect(fx - 2, fy, 1, 1);
          ctx.fillRect(fx + 1, fy, 1, 1);
        }
        break;
      }

      case 'bulwark': {
        // BULWARK: violet deep space with a wine nebula, a dotted target grid, the glowing orange core
        // locked in the middle and its teal shield arc swinging to meet blocks flying in from every side.
        // A green boomerang curves back, a teal tether sweeps in, and blocks shatter into sparks.
        ctx.fillStyle = '#0b0a1a';
        ctx.fillRect(0, 0, W, H);
        const cx = Math.floor(W * 0.83), cy = Math.floor(H / 2);
        const XS = 0.74; // canvas is stretched wide on the card, squash x so round things stay round
        // banded vignette (lighter toward the core) with dithered seams
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const r = Math.hypot((x - cx) * 0.8, (y - cy) * 1.6) / 70 + ((((x & 1) ^ (y & 1)) ? 0.04 : -0.04));
            if (r < 0.55) { ctx.fillStyle = '#191e3b'; ctx.fillRect(x, y, 1, 1); }
            else if (r < 0.9) { ctx.fillStyle = '#11132a'; ctx.fillRect(x, y, 1, 1); }
          }
        }
        // wine nebula clump on a diagonal
        for (let i = 0; i < 70; i++) {
          const a = hash(i * 3.1) * Math.PI * 2, rr = hash(i * 7.7) * 11;
          const nx = Math.floor(W * 0.42 + Math.cos(a) * rr * 1.6), ny = Math.floor(H * 0.2 + Math.sin(a) * rr);
          ctx.fillStyle = rr < 5 ? '#56284a' : '#2a1f45';
          ctx.fillRect(nx, ny, 2, 1);
        }
        for (let i = 0; i < 40; i++) {
          const a = hash(i * 5.3 + 2) * Math.PI * 2, rr = hash(i * 2.9 + 1) * 9;
          ctx.fillStyle = rr < 4 ? '#56284a' : '#2a1f45';
          ctx.fillRect(Math.floor(W * 0.16 + Math.cos(a) * rr * 1.5), Math.floor(H * 0.78 + Math.sin(a) * rr), 2, 1);
        }
        // twinkling stars
        for (let i = 0; i < 46; i++) {
          const sx = Math.floor(hash(i * 1.37) * W), sy = Math.floor(hash(i * 2.71 + 5) * H);
          const v = Math.sin(t * (0.8 + hash(i) * 2.2) + i);
          if (v > 0.9) { ctx.fillStyle = '#f4ecd6'; ctx.fillRect(sx, sy, 1, 1); ctx.fillStyle = '#8883b6'; ctx.fillRect(sx - 1, sy, 1, 1); ctx.fillRect(sx + 1, sy, 1, 1); ctx.fillRect(sx, sy - 1, 1, 1); ctx.fillRect(sx, sy + 1, 1, 1); }
          else if (v > 0.2) { ctx.fillStyle = '#525a8a'; ctx.fillRect(sx, sy, 1, 1); }
        }
        // dotted grid rings with a sweeping highlight
        const sweep = (t * 0.9) % (Math.PI * 2);
        for (const R of [17, 25, 33]) {
          const n = Math.round(Math.PI * 2 * R / 4);
          for (let k = 0; k < n; k++) {
            const a = k / n * Math.PI * 2;
            const x = Math.round(cx + Math.cos(a) * R * XS * 1.3), y = Math.round(cy + Math.sin(a) * R);
            if (x < 0 || y < 0 || x >= W || y >= H) continue;
            let da = (sweep - a) % (Math.PI * 2); if (da < 0) da += Math.PI * 2;
            ctx.fillStyle = da < 0.35 ? '#525a8a' : '#232a4d';
            ctx.fillRect(x, y, 1, 1);
          }
        }
        // incoming blocks from all around; each one is met by the shield and shatters
        const SR = 11;
        const cycle = 1.15;
        const k = Math.floor(t / cycle), f = (t % cycle) / cycle;
        const angOf = (n) => hash(n * 4.17 + 0.5) * Math.PI * 2;
        const curA = angOf(k), prevA = angOf(k - 1);
        // shield swings fast to the current block (blend from previous over the first part of the cycle)
        let dA = curA - prevA; while (dA > Math.PI) dA -= Math.PI * 2; while (dA < -Math.PI) dA += Math.PI * 2;
        const sw = Math.min(1, f / 0.35), ease = sw * sw * (3 - 2 * sw);
        const shieldA = prevA + dA * ease;
        const cols = [['#363e68', '#8883b6', '#bbb7d8'], ['#963b56', '#c75a4e', '#e9cf98'], ['#2d7678', '#55b096', '#9bd8b2'], ['#d2703d', '#e8a64e', '#e9cf98']];
        // the block of this cycle flies in, then bursts at the shield
        const bc = cols[k & 3];
        const dist = 52 - (52 - SR - 3) * Math.min(1, f / 0.8);
        if (f < 0.8) {
          const bx = Math.round(cx + Math.cos(curA) * dist * XS * 1.3), by = Math.round(cy + Math.sin(curA) * dist * 0.62);
          ctx.fillStyle = '#07060f'; ctx.fillRect(bx - 3, by - 3, 6, 6);
          ctx.fillStyle = bc[1]; ctx.fillRect(bx - 2, by - 2, 4, 4);
          ctx.fillStyle = bc[2]; ctx.fillRect(bx - 2, by - 2, 4, 1); ctx.fillRect(bx - 2, by - 2, 1, 4);
          ctx.fillStyle = bc[0]; ctx.fillRect(bx - 2, by + 1, 4, 1);
        } else {
          const p = (f - 0.8) / 0.2;
          for (let s = 0; s < 9; s++) {
            const a = curA + (hash(k * 13 + s) - 0.5) * 2.2, r = SR + 3 + p * (6 + hash(s + k) * 10);
            ctx.fillStyle = s % 3 === 0 ? '#fffaf0' : bc[1 + (s & 1)];
            ctx.fillRect(Math.round(cx + Math.cos(a) * r * XS * 1.3), Math.round(cy + Math.sin(a) * r * 0.62), 1, 1);
          }
        }
        // a second block queued farther out from a nearby angle (fair follow-up)
        const nA = angOf(k + 1), nc = cols[(k + 1) & 3], nd = 52 - 14 * f;
        const nx2 = Math.round(cx + Math.cos(nA) * nd * XS * 1.3), ny2 = Math.round(cy + Math.sin(nA) * nd * 0.62);
        if (nx2 > 1 && ny2 > 1 && nx2 < W - 2 && ny2 < H - 2) { ctx.fillStyle = '#07060f'; ctx.fillRect(nx2 - 3, ny2 - 3, 6, 6); ctx.fillStyle = nc[1]; ctx.fillRect(nx2 - 2, ny2 - 2, 4, 4); ctx.fillStyle = nc[2]; ctx.fillRect(nx2 - 2, ny2 - 2, 4, 1); }
        // green boomerang looping out and curving back
        const bt = (t * 0.45) % 1, ba = 1.6 + Math.sin(bt * Math.PI * 2) * 0.8, brr = 22 + Math.sin(bt * Math.PI) * 18;
        const bmx = Math.round(cx + Math.cos(ba) * brr * XS * 1.3), bmy = Math.round(cy + Math.sin(ba) * brr * 0.62);
        const BM = (Math.floor(t * 10) & 1) ? ['1...1', '11.11', '.111.', '..1..'] : ['11...', '.11..', '..111', '.11..', '11...'];
        for (let r = 0; r < BM.length; r++) for (let c = 0; c < BM[r].length; c++) if (BM[r][c] === '1') { ctx.fillStyle = r === 0 ? '#e9cf98' : '#55b096'; ctx.fillRect(bmx + c - 2, bmy + r - 2, 1, 1); }
        // teal tether sweeping in along the right
        const tp = (t * 0.32) % 1;
        for (let i = 0; i < 9; i++) {
          const a = 3.6 + i * 0.06 + tp * 0.5, rr = 50 - tp * 22 + i * 2;
          const lx = Math.round(cx + Math.cos(a) * rr * XS * 1.3), ly = Math.round(cy + Math.sin(a) * rr * 0.62);
          if (lx < 0 || ly < 0 || lx >= W || ly >= H) continue;
          if (i === 0 || i === 8) { ctx.fillStyle = '#07060f'; ctx.fillRect(lx - 2, ly - 2, 5, 5); ctx.fillStyle = i === 0 ? '#2d7678' : '#5a98bf'; ctx.fillRect(lx - 1, ly - 1, 3, 3); ctx.fillStyle = '#acdcee'; ctx.fillRect(lx - 1, ly - 1, 1, 1); }
          else { ctx.fillStyle = ((i + Math.floor(t * 14)) % 3) ? '#acdcee' : '#fffaf0'; ctx.fillRect(lx, ly, 1, 1); }
        }
        // core glow (dithered), the core itself, and orbiting motes
        for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
          const d = Math.hypot(x, y);
          if (d < 4.5 || d > 8 + Math.sin(t * 3.2)) continue;
          if (((x + y) & 1) === 0) { ctx.fillStyle = d < 6.5 ? '#d2703d' : '#963b56'; ctx.fillRect(cx + x, cy + y, 1, 1); }
        }
        for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
          const d = Math.hypot(x, y); if (d > 4.3) continue;
          ctx.fillStyle = d > 3.4 ? '#d2703d' : x + y > 1 ? '#e8a64e' : x + y < -2 ? '#fffaf0' : '#e9cf98';
          ctx.fillRect(cx + Math.round(x * 0.8), cy + y, 1, 1);
        }
        for (let i = 0; i < 2; i++) { const a = t * (1.4 + i * 0.6) + i * 2; ctx.fillStyle = i ? '#9bd8b2' : '#e9cf98'; ctx.fillRect(Math.round(cx + Math.cos(a) * 6), Math.round(cy + Math.sin(a) * 6), 1, 1); }
        // the shield arc (3px thick, highlight on the outer edge, cream tips, flashes white on impact)
        const hit = f > 0.78 && f < 0.88;
        for (let y = -SR - 2; y <= SR + 2; y++) for (let x = -SR - 2; x <= SR + 2; x++) {
          const d = Math.hypot(x, y);
          const px = cx + Math.round(x * XS);
          if (d < SR - 1.5 || d > SR + 1.5) continue;
          let da = Math.atan2(y, x) - shieldA; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          if (Math.abs(da) > 0.7) continue;
          ctx.fillStyle = hit ? '#fffaf0' : Math.abs(da) > 0.6 ? '#f4ecd6' : d < SR - 0.5 ? '#2d7678' : d < SR + 0.5 ? '#55b096' : '#9bd8b2';
          ctx.fillRect(px, cy + y, 1, 1);
        }
        break;
      }

      case 'scrapbook': {
        // Maggie — A Paper Archive: warm cotton-washi open sketchbook spread with subtle linen fibers,
        // central bound spine crease, staggered pastel chapter tabs, and a gently breathing peeling corner!
        const desk = ctx.createLinearGradient(0, 0, W, H);
        desk.addColorStop(0, '#eee5d5');
        desk.addColorStop(1, '#e2d4be');
        ctx.fillStyle = desk;
        ctx.fillRect(0, 0, W, H);

        // Open cotton-paper book spread inset gently inside the rift
        const padX = Math.max(10, W * 0.032);
        const padY = Math.max(8, H * 0.065);
        const bw = W - padX * 2;
        const bh = H - padY * 2;

        // Three staggered archival chapter tabs peeking on the right page edge
        const tabs = [
          { y: padY + bh * 0.14, h: bh * 0.19, col: '#c47656' },
          { y: padY + bh * 0.39, h: bh * 0.19, col: '#c8a56a' },
          { y: padY + bh * 0.64, h: bh * 0.19, col: '#8a9e82' },
        ];
        for (const tab of tabs) {
          ctx.fillStyle = tab.col;
          ctx.beginPath();
          ctx.roundRect(padX + bw - 3, tab.y, 10, tab.h, [0, 3, 3, 0]);
          ctx.fill();
        }

        // Subtle stacked page thickness shadow
        ctx.fillStyle = 'rgba(72, 54, 38, 0.11)';
        ctx.fillRect(padX + 2, padY + 3, bw, bh);

        // Main cream cotton-washi spread with lower-right corner clipped cleanly for the animated peel!
        const curl = 15 + Math.sin(t * 1.45) * 4.5;
        const rx = padX + bw;
        const by = padY + bh;

        // Warm sunlit golden-peach sheet peeking beneath the peeling corner
        ctx.fillStyle = '#e8c290';
        ctx.beginPath();
        ctx.moveTo(rx - curl - 2, by);
        ctx.lineTo(rx, by);
        ctx.lineTo(rx, by - curl - 2);
        ctx.closePath();
        ctx.fill();

        // Main warm paper sheet (with lower-right triangle folded back)
        const paper = ctx.createLinearGradient(padX, padY, rx, by);
        paper.addColorStop(0, '#fcf9f3');
        paper.addColorStop(0.5, '#faf5ec');
        paper.addColorStop(1, '#f3eadb');
        ctx.fillStyle = paper;
        ctx.beginPath();
        ctx.moveTo(padX, padY);
        ctx.lineTo(rx, padY);
        ctx.lineTo(rx, by - curl);
        ctx.lineTo(rx - curl, by);
        ctx.lineTo(padX, by);
        ctx.closePath();
        ctx.fill();

        // Delicate paper fiber flecks across the cotton stock
        ctx.fillStyle = 'rgba(130, 104, 78, 0.11)';
        for (let i = 0; i < 42; i++) {
          const fx = padX + 6 + hash(i * 19 + 3) * (bw - 12);
          const fy = padY + 5 + hash(i * 31 + 7) * (bh - 10);
          ctx.fillRect(fx, fy, (i % 3 === 0) ? 2.2 : 1.3, 1);
        }

        // Subtle fine-art hairline page rules (minimalist book margin framing)
        ctx.strokeStyle = 'rgba(148, 124, 98, 0.20)';
        ctx.lineWidth = 1;
        ctx.strokeRect(padX + 7, padY + 6, bw * 0.5 - 14, bh - 12);
        ctx.strokeRect(padX + bw * 0.5 + 7, padY + 6, bw * 0.5 - 14, bh - 12);

        // Soft bound-book center gutter crease shadow
        const midX = padX + bw * 0.5;
        const gutter = ctx.createLinearGradient(midX - 20, 0, midX + 20, 0);
        gutter.addColorStop(0, 'rgba(64, 48, 34, 0)');
        gutter.addColorStop(0.45, 'rgba(64, 48, 34, 0.08)');
        gutter.addColorStop(0.5, 'rgba(52, 38, 26, 0.16)');
        gutter.addColorStop(0.55, 'rgba(64, 48, 34, 0.07)');
        gutter.addColorStop(1, 'rgba(64, 48, 34, 0)');
        ctx.fillStyle = gutter;
        ctx.fillRect(midX - 20, padY, 40, bh);

        // Soft cast shadow from the curled-back paper flap
        ctx.fillStyle = 'rgba(46, 34, 24, 0.14)';
        ctx.beginPath();
        ctx.moveTo(rx - curl, by);
        ctx.lineTo(rx - curl * 0.85, by - curl * 0.92);
        ctx.lineTo(rx, by - curl);
        ctx.closePath();
        ctx.fill();

        // Curled-back paper underside flap with warm cotton highlight
        const flap = ctx.createLinearGradient(rx - curl, by - curl, rx, by);
        flap.addColorStop(0, '#fffdf9');
        flap.addColorStop(1, '#e8dcc8');
        ctx.fillStyle = flap;
        ctx.beginPath();
        ctx.moveTo(rx - curl, by);
        ctx.quadraticCurveTo(rx - curl * 0.72, by - curl * 0.72, rx, by - curl);
        ctx.lineTo(rx - curl * 0.78, by - curl * 0.78);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(130, 104, 78, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(rx - curl, by);
        ctx.lineTo(rx - curl * 0.78, by - curl * 0.78);
        ctx.lineTo(rx, by - curl);
        ctx.stroke();

        // Gentle drifting warm sunlit dust motes
        for (let i = 0; i < 6; i++) {
          const mx = padX + ((hash(i + 5) * bw + Math.sin(t * 0.55 + i * 1.4) * 12) % bw);
          const my = padY + ((hash(i + 17) * bh + Math.cos(t * 0.48 + i) * 7) % bh);
          ctx.fillStyle = 'rgba(168, 92, 58, 0.13)';
          ctx.beginPath();
          ctx.arc(mx, my, 1.8 + (i % 2) * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'satdesmos': {
        // SAT Desmos: crisp white Desmos coordinate grid, live animated Forest Green parabola,
        // Bluebook blue secant line with algebraically solved glowing intersection dots, and amber regression points!
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);

        // Minor + major coordinate grid
        const step = 18;
        const ox = W * 0.5;
        const oy = H * 0.56;
        ctx.strokeStyle = '#edf2f7';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = ox % step; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = oy % step; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();

        // Main X & Y axes
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, oy); ctx.lineTo(W, oy);
        ctx.moveTo(ox, 0); ctx.lineTo(ox, H);
        ctx.stroke();

        // Map math coords -> canvas pixels (x in [-6..6], y in [-2.4..2.8])
        const sx = W / 11.2;
        const sy = H / 4.4;
        const toX = (mx) => ox + mx * sx;
        const toY = (my) => oy - my * sy;

        // Warm amber regression scatter points + dashed best-fit line on left
        ctx.save();
        ctx.strokeStyle = 'rgba(217, 119, 6, 0.55)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(toX(-5.2), toY(-1.5));
        ctx.lineTo(toX(-1.4), toY(1.65));
        ctx.stroke();
        ctx.restore();
        const regPts = [[-4.8, -1.05], [-4.2, -0.78], [-3.6, -0.05], [-3.1, 0.12], [-2.5, 0.85], [-1.9, 1.15]];
        for (let i = 0; i < regPts.length; i++) {
          const [rx, ry] = regPts[i];
          ctx.fillStyle = '#d97706';
          ctx.beginPath();
          ctx.arc(toX(rx), toY(ry + Math.sin(t * 2 + i) * 0.06), 3.1, 0, Math.PI * 2);
          ctx.fill();
        }

        // Animated Desmos Forest Green parabola: y = a(x - h)^2 + k
        const a = 0.24;
        const h = 1.9 + Math.sin(t * 0.95) * 0.75;
        const k = -1.15 + Math.cos(t * 0.75) * 0.28;
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        for (let px = 0; px <= W; px += 3) {
          const mx = (px - ox) / sx;
          const my = a * (mx - h) * (mx - h) + k;
          const py = toY(my);
          if (px === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Intersecting Bluebook blue line: y = m*x + b
        const m = 0.32;
        const b = -0.55;
        ctx.strokeStyle = '#1d4ed8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, toY(m * (-ox / sx) + b));
        ctx.lineTo(W, toY(m * ((W - ox) / sx) + b));
        ctx.stroke();

        // Vertex dot (Forest Green with crisp white ring)
        const vx = toX(h), vy = toY(k);
        ctx.fillStyle = '#15803d';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(vx, vy, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        // Exact algebraic intersection dots: a*x^2 - (2ah + m)x + (ah^2 + k - b) = 0
        const qa = a;
        const qb = -(2 * a * h + m);
        const qc = a * h * h + k - b;
        const disc = qb * qb - 4 * qa * qc;
        if (disc >= 0) {
          const sd = Math.sqrt(disc);
          for (const ix of [(-qb - sd) / (2 * qa), (-qb + sd) / (2 * qa)]) {
            const iy = m * ix + b;
            const px = toX(ix), py = toY(iy);
            if (px > 4 && px < W - 4 && py > 4 && py < H - 4) {
              ctx.fillStyle = '#0f172a';
              ctx.strokeStyle = '#ffffff';
              ctx.lineWidth = 2;
              ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            }
          }
        }
        break;
      }

      case 'maggietcg': {
        // Maggie TCG: obsidian collector felt with sweeping prismatic holographic foil beams & golden star sparkles!
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, '#0b0d15');
        bg.addColorStop(0.5, '#171b2d');
        bg.addColorStop(1, '#0c0e18');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle collector diamond filigree background lattice
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.06)';
        ctx.lineWidth = 1;
        const dStep = 24;
        ctx.beginPath();
        for (let x = -H; x < W + H; x += dStep) {
          ctx.moveTo(x, 0); ctx.lineTo(x + H, H);
          ctx.moveTo(x + H, 0); ctx.lineTo(x, H);
        }
        ctx.stroke();

        // Sweeping diagonal holographic rainbow/gold prism sheen
        const sweep = ((t * 0.24) % 1.6) - 0.3;
        const sx = sweep * W;
        const holo = ctx.createLinearGradient(sx - 90, 0, sx + 90, H);
        holo.addColorStop(0, 'rgba(251, 191, 36, 0)');
        holo.addColorStop(0.28, 'rgba(244, 114, 182, 0.14)');
        holo.addColorStop(0.50, 'rgba(253, 224, 71, 0.22)');
        holo.addColorStop(0.72, 'rgba(56, 189, 248, 0.14)');
        holo.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = holo;
        ctx.fillRect(0, 0, W, H);

        // Warm central mythic aura behind MAGGIE TCG
        const aura = ctx.createRadialGradient(W * 0.5, H * 0.5, 8, W * 0.5, H * 0.5, W * 0.36);
        aura.addColorStop(0, 'rgba(245, 158, 11, 0.24)');
        aura.addColorStop(1, 'rgba(245, 158, 11, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, W, H);

        // Twinkling 4-point holographic foil sparkles
        for (let i = 0; i < 16; i++) {
          const px = 16 + hash(i * 17 + 3) * (W - 32);
          const py = 12 + hash(i * 29 + 5) * (H - 24);
          const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.4 + i * 1.9), 2);
          const r = (2.6 + (i % 3) * 1.4) * tw;
          ctx.fillStyle = i % 3 === 0 ? `rgba(255, 255, 255, ${0.85 * tw})` : `rgba(253, 224, 71, ${0.88 * tw})`;
          ctx.beginPath();
          ctx.moveTo(px, py - r);
          ctx.quadraticCurveTo(px, py, px + r, py);
          ctx.quadraticCurveTo(px, py, px, py + r);
          ctx.quadraticCurveTo(px, py, px - r, py);
          ctx.quadraticCurveTo(px, py, px, py - r);
          ctx.closePath();
          ctx.fill();
        }
        break;
      }

      case 'megamaggie': {
        // Mega Maggie: warm sunlit daylight studio with TWO orbiting 3D-in-2D floating untinted photo clouds!
        const bg = ctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, '#f8f2e9');
        bg.addColorStop(0.75, '#f2e9dc');
        bg.addColorStop(1, '#e6d9c6');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Helper: draw an orbiting holographic 3D Maggie photo cloud at (cx, cy)
        const palette = ['#f6efe4', '#ead9c1', '#dcc3a2', '#f2e6d5', '#ceb08c', '#fffaf2', '#b89674', '#5c4636'];
        const bodyPts = [
          // Head dome & snout
          [0.0, -0.62, 0.28, 0], [-0.14, -0.58, 0.24, 1], [0.14, -0.58, 0.24, 1],
          [0.0, -0.44, 0.36, 7], // dark espresso nose
          [-0.12, -0.56, 0.34, 7], [0.12, -0.56, 0.34, 7], // expressive eyes
          // Big Maggie ears
          [-0.28, -0.84, 0.16, 2], [-0.34, -0.74, 0.12, 1],
          [0.28, -0.84, 0.16, 2], [0.34, -0.74, 0.12, 1],
          // Fluffy white chest ruff
          [0.0, -0.26, 0.28, 5], [-0.16, -0.22, 0.24, 5], [0.16, -0.22, 0.24, 5],
          // Compact fawn body & haunches
          [-0.22, -0.02, 0.10, 2], [0.0, -0.02, 0.16, 1], [0.22, -0.02, 0.10, 2],
          [-0.24, 0.18, -0.08, 4], [0.0, 0.14, -0.18, 2], [0.24, 0.18, -0.08, 4],
          [-0.14, 0.34, 0.18, 0], [0.14, 0.34, 0.18, 0],
          [-0.26, 0.36, -0.18, 1], [0.26, 0.36, -0.18, 1],
          // Curled plume tail behind
          [0.0, -0.04, -0.36, 2], [0.04, -0.24, -0.42, 1], [0.08, -0.42, -0.36, 0],
          // Airy floating outer hologram photo cards
          [-0.44, -0.28, 0.04, 3], [0.46, -0.20, -0.08, 5], [-0.40, 0.24, 0.14, 6], [0.42, 0.22, 0.12, 3],
        ];

        const drawCloud = (cx, cy, scale, rotPhase, dir) => {
          // Soft studio shadow + subtle projection ring beneath cloud
          ctx.fillStyle = 'rgba(130, 96, 66, 0.10)';
          ctx.beginPath(); ctx.ellipse(cx, cy + scale * 0.56, scale * 0.52, scale * 0.14, 0, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(156, 88, 42, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.ellipse(cx, cy + scale * 0.56, scale * 0.62, scale * 0.17, 0, 0, Math.PI * 2); ctx.stroke();

          const ang = t * 0.72 * dir + rotPhase;
          const ca = Math.cos(ang), sa = Math.sin(ang);
          const proj = [];
          for (let i = 0; i < bodyPts.length; i++) {
            const [bx, by, bz, cidx] = bodyPts[i];
            const drift = Math.sin(t * 1.8 + i * 1.1) * 0.035;
            const rx = bx * ca - bz * sa;
            const rz = bx * sa + bz * ca;
            const persp = 1 / (1.85 - rz * 0.55);
            proj.push({
              x: cx + rx * scale * persp * 1.45,
              y: cy + (by + drift) * scale * persp * 1.35,
              z: rz,
              sz: (5.4 + persp * 3.8) * (scale / 54),
              col: palette[cidx],
            });
          }
          proj.sort((p1, p2) => p1.z - p2.z);
          for (const pt of proj) {
            const cw = pt.sz * 1.25;
            const ch = pt.sz;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(pt.x - cw * 0.5 - 0.8, pt.y - ch * 0.5 - 0.8, cw + 1.6, ch + 1.6);
            ctx.fillStyle = pt.col;
            ctx.fillRect(pt.x - cw * 0.5, pt.y - ch * 0.5, cw, ch);
          }
        };

        const sc = Math.min(54, H * 0.44);
        drawCloud(W * 0.155, H * 0.54, sc, 0.35, 1);
        drawCloud(W * 0.845, H * 0.54, sc, -0.55, -1);
        break;
      }

      case 'sidebyside': {
        // Side by Side: Fuseki-inspired archival white paper, precision alignment guides,
        // and a live animated teal Wiper comparison bar gliding across the center!
        ctx.fillStyle = '#fcfcfb';
        ctx.fillRect(0, 0, W, H);

        // Live animated wiper split position oscillating smoothly through center
        const wx = W * (0.5 + Math.sin(t * 1.05) * 0.16);
        ctx.fillStyle = '#f2f5f4';
        ctx.fillRect(0, 0, wx, H);

        // Subtle face-alignment horizontal eye-level & nose-level hairlines
        ctx.strokeStyle = 'rgba(0, 121, 107, 0.13)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(16, H * 0.38); ctx.lineTo(W - 16, H * 0.38);
        ctx.moveTo(16, H * 0.64); ctx.lineTo(W - 16, H * 0.64);
        ctx.stroke();

        // Corner precision registration ticks
        ctx.strokeStyle = 'rgba(0, 121, 107, 0.28)';
        ctx.lineWidth = 1.4;
        const m = 18;
        ctx.beginPath();
        ctx.moveTo(m, m + 8); ctx.lineTo(m, m); ctx.lineTo(m + 8, m);
        ctx.moveTo(W - m - 8, m); ctx.lineTo(W - m, m); ctx.lineTo(W - m, m + 8);
        ctx.moveTo(m, H - m - 8); ctx.lineTo(m, H - m); ctx.lineTo(m + 8, H - m);
        ctx.moveTo(W - m - 8, H - m); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m, H - m - 8);
        ctx.stroke();

        // Animated teal vertical Wiper line + circular grip dot
        ctx.strokeStyle = 'rgba(0, 121, 107, 0.72)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wx, 8); ctx.lineTo(wx, H - 8);
        ctx.stroke();
        ctx.fillStyle = '#00796b';
        ctx.beginPath(); ctx.arc(wx, H * 0.5, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        break;
      }

      case 'liep': {
        // liep.io: authentic Diep.io #cdcdcd grid arena, vector tanks firing bullets & rockets,
        // yellow squares, red triangles, blue pentagons, orbiting drones, and a 4D spinning Tesseract!
        ctx.fillStyle = '#cdcdcd';
        ctx.fillRect(0, 0, W, H);

        // Gently panning classic Diep.io square grid
        const gridSz = Math.max(20, Math.round(H * 0.125));
        const gxOff = (t * 14) % gridSz;
        const gyOff = (t * 6) % gridSz;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.085)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = -gridSz + gxOff; x < W + gridSz; x += gridSz) {
          ctx.moveTo(x, 0); ctx.lineTo(x, H);
        }
        for (let y = -gridSz + gyOff; y < H + gridSz; y += gridSz) {
          ctx.moveTo(0, y); ctx.lineTo(W, y);
        }
        ctx.stroke();

        // Helper: draw crisp regular Diep.io polygon
        const drawPoly = (cx, cy, r, sides, rot, fill) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          ctx.beginPath();
          for (let i = 0; i < sides; i++) {
            const a = (i / sides) * Math.PI * 2;
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.lineWidth = Math.max(2.2, r * 0.15);
          ctx.lineJoin = 'round';
          ctx.strokeStyle = '#555555';
          ctx.stroke();
          ctx.restore();
        };

        const sc = H / 224;

        // Ambient shapes scattered cleanly across left & right flanks (keeping center title crisp)
        const shapes = [
          [0.06, 0.24, 13, 4, 0.6, '#ffe869'],
          [0.14, 0.80, 12, 3, -0.9, '#fc7677'],
          [0.24, 0.20, 17, 5, 0.45, '#768dfc'],
          [0.28, 0.82, 11, 4, 0.8, '#ffe869'],
          [0.72, 0.21, 13, 3, -0.7, '#fc7677'],
          [0.76, 0.80, 18, 5, 0.35, '#768dfc'],
          [0.92, 0.78, 13, 4, -0.5, '#ffe869'],
          [0.94, 0.24, 15, 3, 0.65, '#fc7677'],
        ];
        for (let i = 0; i < shapes.length; i++) {
          const [ux, uy, rad, sides, spd, col] = shapes[i];
          const sx = W * ux + Math.sin(t * 0.6 + i * 1.7) * 8 * sc;
          const sy = H * uy + Math.cos(t * 0.7 + i * 2.1) * 6 * sc;
          drawPoly(sx, sy, rad * sc, sides, t * spd + i, col);
        }

        // Rotating 4D Tesseract (signature liep.io hyper-shape) on upper-right flank
        {
          const tx = W * 0.835;
          const ty = H * 0.27;
          const tr = 20 * sc;
          const ang1 = t * 0.9;
          const ang2 = t * 0.65;
          const c1 = Math.cos(ang1), s1 = Math.sin(ang1);
          const c2 = Math.cos(ang2), s2 = Math.sin(ang2);
          const verts = [];
          for (let i = 0; i < 16; i++) {
            let x = (i & 1) ? 1 : -1;
            let y = (i & 2) ? 1 : -1;
            let z = (i & 4) ? 1 : -1;
            let w4 = (i & 8) ? 1 : -1;
            // Rotate in XW and YZ planes
            const nx = x * c1 - w4 * s1;
            const nw = x * s1 + w4 * c1;
            const ny = y * c2 - z * s2;
            const nz = y * s2 + z * c2;
            const p4 = 1 / (2.5 - nw * 0.65);
            const p3 = 1 / (2.8 - nz * p4 * 0.6);
            verts.push([tx + nx * p4 * p3 * tr * 2.4, ty + ny * p4 * p3 * tr * 2.4]);
          }
          const glow = ctx.createRadialGradient(tx, ty, 2, tx, ty, tr * 1.7);
          glow.addColorStop(0, 'rgba(0, 212, 255, 0.34)');
          glow.addColorStop(0.6, 'rgba(168, 85, 247, 0.14)');
          glow.addColorStop(1, 'rgba(0, 212, 255, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(tx, ty, tr * 1.7, 0, Math.PI * 2); ctx.fill();

          ctx.lineWidth = Math.max(1.5, 1.9 * sc);
          for (let i = 0; i < 16; i++) {
            for (let b = 0; b < 4; b++) {
              const j = i ^ (1 << b);
              if (j > i) {
                ctx.strokeStyle = b === 3 ? 'rgba(192, 132, 252, 0.88)' : 'rgba(0, 178, 225, 0.9)';
                ctx.beginPath();
                ctx.moveTo(verts[i][0], verts[i][1]);
                ctx.lineTo(verts[j][0], verts[j][1]);
                ctx.stroke();
              }
            }
          }
        }

        // Left Hero Blue Triplet Tank firing cyan bullets across left flank (clear of center logo)
        {
          const isNarrow = W < 540;
          const bx = W * (isNarrow ? 0.12 : 0.135) + Math.sin(t * 0.9) * (isNarrow ? 5 : 10) * sc;
          const by = H * 0.54 + Math.cos(t * 1.15) * 7 * sc;
          const aim = -0.10 + Math.sin(t * 0.75) * 0.16;
          const br = (isNarrow ? 15 : 21) * sc;

          // Fired cyan bullets streaming outward within left arena flank
          const bCount = isNarrow ? 3 : 4;
          for (let k = 0; k < bCount; k++) {
            const p = ((t * 0.85 + k / bCount) % 1);
            const maxReach = isNarrow ? W * 0.12 : W * 0.165;
            const dist = (isNarrow ? 22 : 34) * sc + p * maxReach;
            const spread = ((k % 3) - 1) * 0.095;
            const px = bx + Math.cos(aim + spread) * dist;
            const py = by + Math.sin(aim + spread) * dist;
            const alpha = p > 0.72 ? (1 - p) / 0.28 : 1;
            ctx.save();
            ctx.globalAlpha = Math.max(0, alpha);
            ctx.fillStyle = '#00b2e1';
            ctx.strokeStyle = '#555555';
            ctx.lineWidth = (isNarrow ? 1.8 : 2.4) * sc;
            ctx.beginPath(); ctx.arc(px, py, (isNarrow ? 5.2 : 7.0) * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
            ctx.restore();
          }

          // Triplet barrels with live recoil
          const bsc = isNarrow ? sc * 0.72 : sc;
          const rec = Math.abs(Math.sin(t * 5.2)) * 3.5 * bsc;
          ctx.save();
          ctx.translate(bx, by);
          ctx.rotate(aim);
          ctx.fillStyle = '#999999';
          ctx.strokeStyle = '#555555';
          ctx.lineWidth = 3 * bsc;
          ctx.lineJoin = 'round';
          // Side barrels
          ctx.fillRect(4 * bsc - rec * 0.6, -15 * bsc, 28 * bsc, 10 * bsc);
          ctx.strokeRect(4 * bsc - rec * 0.6, -15 * bsc, 28 * bsc, 10 * bsc);
          ctx.fillRect(4 * bsc - rec * 0.6, 5 * bsc, 28 * bsc, 10 * bsc);
          ctx.strokeRect(4 * bsc - rec * 0.6, 5 * bsc, 28 * bsc, 10 * bsc);
          // Center main barrel
          ctx.fillRect(4 * bsc - rec, -6.5 * bsc, 34 * bsc, 13 * bsc);
          ctx.strokeRect(4 * bsc - rec, -6.5 * bsc, 34 * bsc, 13 * bsc);
          // Cyan tank hull
          ctx.beginPath();
          ctx.arc(0, 0, br, 0, Math.PI * 2);
          ctx.fillStyle = '#00b2e1';
          ctx.fill();
          ctx.lineWidth = 3.2 * bsc;
          ctx.stroke();
          ctx.restore();
        }

        // Right Rival Red Overlord Tank with orbiting triangular drones
        {
          const rx = W * 0.855 + Math.cos(t * 0.8) * 10 * sc;
          const ry = H * 0.56 + Math.sin(t * 1.05) * 9 * sc;
          const rot = Math.PI + 0.1 + Math.sin(t * 0.65) * 0.22;
          const rr = 20 * sc;

          // 4 orbiting red triangular drones
          for (let d = 0; d < 4; d++) {
            const da = t * 1.45 + d * (Math.PI * 0.5);
            const dr = (44 + Math.sin(t * 2.2 + d) * 6) * sc;
            const dx = rx - 24 * sc + Math.cos(da) * dr * 1.25;
            const dy = ry + Math.sin(da) * dr * 0.72;
            drawPoly(dx, dy, 8.5 * sc, 3, da + Math.PI * 0.5, '#f14e54');
          }

          // 4 trapezoid drone spawners
          ctx.save();
          ctx.translate(rx, ry);
          ctx.rotate(rot);
          ctx.fillStyle = '#999999';
          ctx.strokeStyle = '#555555';
          ctx.lineWidth = 2.8 * sc;
          ctx.lineJoin = 'round';
          for (let k = 0; k < 4; k++) {
            ctx.save();
            ctx.rotate(k * Math.PI * 0.5);
            ctx.beginPath();
            ctx.moveTo(8 * sc, -7 * sc);
            ctx.lineTo(27 * sc, -12 * sc);
            ctx.lineTo(27 * sc, 12 * sc);
            ctx.lineTo(8 * sc, 7 * sc);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
          // Red tank hull
          ctx.beginPath();
          ctx.arc(0, 0, rr, 0, Math.PI * 2);
          ctx.fillStyle = '#f14e54';
          ctx.fill();
          ctx.lineWidth = 3.2 * sc;
          ctx.stroke();
          ctx.restore();
        }
        break;
      }

      case 'origami': {
        // ORIGAMI: warm cream Japanese washi paper studio, delicate mountain/valley crease blueprint,
        // and two animated two-tone vermilion & cream folded paper cranes flapping smoothly!
        const bg = ctx.createRadialGradient(W * 0.5, H * 0.45, 10, W * 0.5, H * 0.5, W * 0.65);
        bg.addColorStop(0, '#faf6ee');
        bg.addColorStop(0.65, '#f3ecde');
        bg.addColorStop(1, '#e6dcc8');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle square crease-pattern grid & diagonal fold lines
        ctx.save();
        ctx.strokeStyle = 'rgba(36, 31, 26, 0.075)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(0, H * 0.5); ctx.lineTo(W, H * 0.5);
        ctx.moveTo(W * 0.5, 0); ctx.lineTo(W * 0.5, H);
        ctx.moveTo(0, 0); ctx.lineTo(W, H);
        ctx.moveTo(W, 0); ctx.lineTo(0, H);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(200, 75, 49, 0.13)';
        ctx.setLineDash([7, 3, 2, 3]);
        ctx.beginPath();
        ctx.moveTo(W * 0.25, 0); ctx.lineTo(W * 0.25, H);
        ctx.moveTo(W * 0.75, 0); ctx.lineTo(W * 0.75, H);
        ctx.stroke();
        ctx.restore();

        // Helper: animated two-tone folded origami crane
        const drawCrane = (cx, cy, s, phase, flip) => {
          const flap = Math.sin(t * 2.1 + phase);
          const bob = Math.cos(t * 2.1 + phase) * 3.5;
          ctx.save();
          ctx.translate(cx, cy + bob);
          ctx.scale(flip, 1);

          // Soft paper contact shadow below
          ctx.fillStyle = 'rgba(48, 36, 22, 0.10)';
          ctx.beginPath();
          ctx.ellipse(0, s * 0.72 - bob * 0.5, s * 0.66, s * 0.13, 0, 0, Math.PI * 2);
          ctx.fill();

          // Back wing (soft cream kami underside)
          const bwY = -s * (0.48 + flap * 0.34);
          ctx.fillStyle = '#efe7d8';
          ctx.strokeStyle = 'rgba(36, 31, 26, 0.22)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(-s * 0.18, 0);
          ctx.lineTo(s * 0.08, bwY);
          ctx.lineTo(s * 0.34, -s * 0.04);
          ctx.closePath();
          ctx.fill(); ctx.stroke();

          // Tail spire
          ctx.fillStyle = '#b43e27';
          ctx.beginPath();
          ctx.moveTo(-s * 0.26, s * 0.06);
          ctx.lineTo(-s * 0.76, -s * 0.42);
          ctx.lineTo(-s * 0.10, -s * 0.08);
          ctx.closePath();
          ctx.fill();

          // Neck & folded beak
          ctx.fillStyle = '#c84b31';
          ctx.beginPath();
          ctx.moveTo(s * 0.16, s * 0.08);
          ctx.lineTo(s * 0.56, -s * 0.48);
          ctx.lineTo(s * 0.72, -s * 0.36);
          ctx.lineTo(s * 0.50, -s * 0.32);
          ctx.lineTo(s * 0.30, s * 0.10);
          ctx.closePath();
          ctx.fill();

          // Central geometric body facet (light warm paper + vermilion shade)
          ctx.fillStyle = '#c84b31';
          ctx.beginPath();
          ctx.moveTo(-s * 0.30, s * 0.06);
          ctx.lineTo(s * 0.04, -s * 0.18);
          ctx.lineTo(s * 0.32, s * 0.08);
          ctx.lineTo(0, s * 0.24);
          ctx.closePath();
          ctx.fill();

          // Front wing (vivid vermilion kami fold with crisp highlight crease)
          const fwY = -s * (0.42 - flap * 0.40);
          ctx.fillStyle = '#dc5a3f';
          ctx.beginPath();
          ctx.moveTo(-s * 0.22, s * 0.04);
          ctx.lineTo(-s * 0.12, fwY);
          ctx.lineTo(s * 0.28, s * 0.04);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255, 250, 240, 0.55)';
          ctx.lineWidth = 1.1;
          ctx.stroke();

          ctx.restore();
        };

        const cs = Math.min(48, H * 0.34);
        drawCrane(W * 0.145, H * 0.54, cs, 0, 1);
        drawCrane(W * 0.855, H * 0.54, cs, Math.PI * 0.65, -1);
        break;
      }

      case 'broward': {
        // Isometric Broward: razor-sharp orthographic 3D campus map — manicured lawn,
        // diagonal isometric roads & walkways, reflective blue campus lake, 3D buildings & trees!
        ctx.fillStyle = '#92b86c';
        ctx.fillRect(0, 0, W, H);

        // Subtle orthographic diamond turf grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
        ctx.lineWidth = 1;
        const step = 36;
        ctx.beginPath();
        for (let i = -H; i < W + H; i += step) {
          ctx.moveTo(i, 0); ctx.lineTo(i + H * 1.8, H);
          ctx.moveTo(i, 0); ctx.lineTo(i - H * 1.8, H);
        }
        ctx.stroke();

        // Diagonal asphalt campus roads
        ctx.strokeStyle = '#cfd5db';
        ctx.lineWidth = 14;
        ctx.beginPath();
        ctx.moveTo(-20, H * 0.85); ctx.lineTo(W * 0.65, -10);
        ctx.moveTo(W * 0.35, H + 10); ctx.lineTo(W + 20, H * 0.15);
        ctx.stroke();

        // Warm tan pedestrian walkways
        ctx.strokeStyle = '#e7decb';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(W * 0.1, H * 0.15); ctx.lineTo(W * 0.9, H * 0.82);
        ctx.stroke();

        // Shimmering reflective campus lake on right-lower side
        const lx = W * 0.82, ly = H * 0.64;
        ctx.fillStyle = '#58a7c7';
        ctx.beginPath();
        ctx.ellipse(lx, ly, W * 0.13, H * 0.22, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#d9cfb8';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        // Animated water shimmer lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 3; i++) {
          const rx = lx - 14 + i * 11 + Math.sin(t * 1.8 + i) * 4;
          const ry = ly - 6 + i * 7;
          ctx.beginPath(); ctx.moveTo(rx - 8, ry); ctx.lineTo(rx + 8, ry); ctx.stroke();
        }

        // Helper: draw crisp extruded orthographic isometric 3D building
        const drawIsoBldg = (x, y, rx, ry, h, roofCol) => {
          // Ground shadow
          ctx.fillStyle = 'rgba(27, 34, 40, 0.16)';
          ctx.beginPath();
          ctx.moveTo(x + 8, y + 6);
          ctx.lineTo(x + rx + 8, y + ry * 0.55 + 6);
          ctx.lineTo(x + 8, y + ry + 6);
          ctx.lineTo(x - rx + 8, y + ry * 0.55 + 6);
          ctx.closePath();
          ctx.fill();

          // Left sunlit wall
          ctx.fillStyle = '#e5dfd2';
          ctx.beginPath();
          ctx.moveTo(x - rx, y - h + ry * 0.5);
          ctx.lineTo(x, y - h + ry);
          ctx.lineTo(x, y + ry);
          ctx.lineTo(x - rx, y + ry * 0.5);
          ctx.closePath();
          ctx.fill();

          // Right shaded wall
          ctx.fillStyle = '#c4bcb0';
          ctx.beginPath();
          ctx.moveTo(x + rx, y - h + ry * 0.5);
          ctx.lineTo(x, y - h + ry);
          ctx.lineTo(x, y + ry);
          ctx.lineTo(x + rx, y + ry * 0.5);
          ctx.closePath();
          ctx.fill();

          // Bright roof face
          ctx.fillStyle = roofCol || '#fcfaf5';
          ctx.beginPath();
          ctx.moveTo(x, y - h);
          ctx.lineTo(x + rx, y - h + ry * 0.5);
          ctx.lineTo(x, y - h + ry);
          ctx.lineTo(x - rx, y - h + ry * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(27, 34, 40, 0.18)';
          ctx.lineWidth = 1;
          ctx.stroke();
        };

        // Extruded campus buildings on left & right flanks
        drawIsoBldg(W * 0.12, H * 0.40, 26, 24, 18, '#fcfaf5');
        drawIsoBldg(W * 0.21, H * 0.72, 22, 20, 14, '#f5efe2');
        drawIsoBldg(W * 0.87, H * 0.28, 28, 24, 20, '#fcfaf5');
        drawIsoBldg(W * 0.72, H * 0.24, 18, 16, 13, '#e8edf2');

        // Crisp 3D layered campus trees
        const trees = [
          [0.06, 0.66], [0.16, 0.22], [0.28, 0.84], [0.76, 0.44], [0.93, 0.48], [0.68, 0.78]
        ];
        for (let i = 0; i < trees.length; i++) {
          const tx = W * trees[i][0];
          const ty = H * trees[i][1];
          const sway = Math.sin(t * 1.6 + i * 1.4) * 1.1;
          ctx.fillStyle = 'rgba(24, 38, 18, 0.20)';
          ctx.beginPath(); ctx.ellipse(tx + 3, ty + 4, 8, 4.5, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#4f7e3c';
          ctx.beginPath(); ctx.arc(tx + sway * 0.5, ty - 2, 7.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#6fa04e';
          ctx.beginPath(); ctx.arc(tx - 1.5 + sway, ty - 4.5, 5.2, 0, Math.PI * 2); ctx.fill();
        }

        // Gentle passing sunlit cloud shadow band
        const cloudX = ((t * 22) % (W + 180)) - 90;
        const cg = ctx.createLinearGradient(cloudX - 60, 0, cloudX + 60, H);
        cg.addColorStop(0, 'rgba(255, 255, 255, 0)');
        cg.addColorStop(0.5, 'rgba(255, 255, 255, 0.12)');
        cg.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, W, H);
        break;
      }

      case 'casorter': {
        // The CA Sorter: Enchanted Dark Academia obsidian-plum hall, rotating antique-gold
        // astrolabe rings, candlelight embers & 4 glowing House crest motes!
        const bg = ctx.createRadialGradient(W * 0.5, H * 0.48, 12, W * 0.5, H * 0.5, W * 0.62);
        bg.addColorStop(0, '#23162b');
        bg.addColorStop(0.52, '#150f19');
        bg.addColorStop(1, '#0a070c');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);

        // Subtle rotating antique-gold sorting astrolabe rings centered behind crest
        const cx = W * 0.5, cy = H * 0.5;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * 0.14);
        ctx.strokeStyle = 'rgba(216, 179, 106, 0.16)';
        ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, 0, H * 0.44, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([4, 6]);
        ctx.beginPath(); ctx.arc(0, 0, H * 0.62, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        // Arcane cardinal ticks
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * H * 0.39, Math.sin(a) * H * 0.39);
          ctx.lineTo(Math.cos(a) * H * 0.49, Math.sin(a) * H * 0.49);
          ctx.stroke();
        }
        ctx.restore();

        // Warm central candlelight glow
        const candle = 0.85 + 0.15 * Math.sin(t * 4.3);
        const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, W * 0.34);
        halo.addColorStop(0, `rgba(216, 179, 106, ${0.22 * candle})`);
        halo.addColorStop(0.55, `rgba(143, 29, 56, ${0.14 * candle})`);
        halo.addColorStop(1, 'rgba(12, 9, 14, 0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, W, H);

        // Four enchanted House crest orbs gently levitating on left & right flanks
        const houses = [
          [0.10, 0.34, '#c43456', 0],
          [0.15, 0.70, '#309b74', 1.4],
          [0.85, 0.34, '#447dd4', 2.8],
          [0.90, 0.70, '#e4be70', 4.1],
        ];
        for (const [ux, uy, col, ph] of houses) {
          const hx = W * ux + Math.sin(t * 0.85 + ph) * 4;
          const hy = H * uy + Math.cos(t * 1.15 + ph) * 6;
          const g = ctx.createRadialGradient(hx, hy, 1, hx, hy, 22);
          g.addColorStop(0, col);
          g.addColorStop(0.35, col + '55');
          g.addColorStop(1, col + '00');
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(hx, hy, 22, 0, Math.PI * 2); ctx.fill();
          // Crisp diamond crest core
          ctx.fillStyle = '#fff6e0';
          ctx.beginPath();
          ctx.moveTo(hx, hy - 4.5);
          ctx.lineTo(hx + 3.8, hy);
          ctx.lineTo(hx, hy + 4.5);
          ctx.lineTo(hx - 3.8, hy);
          ctx.closePath();
          ctx.fill();
        }

        // Drifting golden candlelight embers & twinkling dust motes
        for (let i = 0; i < 20; i++) {
          const ex = hash(i * 19 + 1) * W + Math.sin(t * 0.9 + i) * 7;
          const ey = H - ((hash(i * 31 + 7) * H + t * (10 + (i % 4) * 4)) % (H + 16)) + 8;
          const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 3.1 + i * 2.3));
          ctx.fillStyle = i % 3 === 0 ? `rgba(255, 240, 200, ${0.85 * tw})` : `rgba(216, 179, 106, ${0.78 * tw})`;
          ctx.beginPath(); ctx.arc(ex, ey, 1.3 + (i % 3) * 0.65, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }

      case 'finlandia': {
        // Finlandia Minigames: Native 160x60 pixel-art Minecraft Alpine Sakura Sky-Hub —
        // floating mossy grass & amethyst-veined cliff island with full Sakura World-Tree on left,
        // Bed Wars satellite island + glowing Emerald Beacon on right, slime launch arc & falling petals!
        const px = (x, y, w, h, col) => {
          ctx.fillStyle = col;
          ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
        };

        // Twilight alpine sky bands
        const skyBands = ['#0d1022', '#12162e', '#191e3c', '#23244a', '#312650'];
        for (let b = 0; b < skyBands.length; b++) {
          const y0 = Math.floor((b / skyBands.length) * H);
          const y1 = Math.ceil(((b + 1) / skyBands.length) * H);
          px(0, y0, W, y1 - y0, skyBands[b]);
        }

        // Twinkling pixel stars
        for (let i = 0; i < 32; i++) {
          const sx = Math.floor(hash(i * 17 + 3) * W);
          const sy = Math.floor(hash(i * 29 + 5) * (H * 0.62));
          const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.9));
          px(sx, sy, 1, 1, i % 4 === 0 ? `rgba(249, 168, 212, ${tw})` : `rgba(235, 242, 255, ${tw})`);
        }

        // Distant soft cloud wisps
        const cOff = (t * 2.2) % (W + 40);
        px(((18 + cOff) % (W + 40)) - 20, 9, 18, 2, 'rgba(244, 182, 218, 0.16)');
        px(((96 + cOff * 0.7) % (W + 40)) - 20, 14, 22, 2, 'rgba(186, 210, 255, 0.14)');

        // Vertical glowing Emerald Beacon beam rising from right Sky-Hub shrine
        const bx = Math.floor(W * 0.80);
        const pulse = 0.78 + 0.22 * Math.sin(t * 3.4);
        px(bx - 2, 0, 5, H, `rgba(52, 211, 153, ${0.14 * pulse})`);
        px(bx - 1, 0, 3, H, `rgba(110, 231, 183, ${0.28 * pulse})`);
        px(bx, 0, 1, H, `rgba(236, 253, 245, ${0.72 * pulse})`);

        // Left Floating Alpine Sakura Mountain Island (gently bobbing)
        const bobL = Math.round(Math.sin(t * 1.35) * 0.8);
        const lx = 7;
        const ly = 36 + bobL;

        // Craggy stalactite cliff underside + glowing Amethyst crystal veins
        px(lx + 2, ly + 4, 34, 4, '#6e4e38');
        px(lx + 5, ly + 8, 28, 4, '#586075');
        px(lx + 9, ly + 12, 20, 4, '#454c61');
        px(lx + 13, ly + 16, 11, 3, '#343a4d');
        px(lx + 16, ly + 19, 5, 3, '#282d3d');
        // Amethyst geodes glowing in the cliff wall
        px(lx + 10, ly + 9, 3, 2, '#c084fc');
        px(lx + 11, ly + 9, 1, 1, '#f3e8ff');
        px(lx + 22, ly + 10, 3, 3, '#a855f7');
        px(lx + 23, ly + 10, 1, 1, '#e9d5ff');
        px(lx + 16, ly + 14, 2, 2, '#c084fc');

        // Lush Minecraft grass rim + fallen pink petals
        px(lx, ly, 38, 3, '#4ade80');
        px(lx + 1, ly, 36, 1, '#86efac');
        px(lx + 1, ly + 3, 36, 2, '#7c5b43');
        px(lx + 4, ly, 2, 1, '#fbcfe8');
        px(lx + 11, ly, 3, 1, '#f9a8d4');
        px(lx + 26, ly, 2, 1, '#fbcfe8');
        px(lx + 32, ly, 3, 1, '#f9a8d4');

        // Twisting Sakura World-Tree (full canopy cleanly visible inside 60px height!)
        px(lx + 14, ly - 14, 5, 14, '#5a392a');
        px(lx + 15, ly - 14, 2, 14, '#7a503c');
        px(lx + 11, ly - 3, 3, 3, '#5a392a');
        px(lx + 19, ly - 2, 3, 2, '#472a1f');
        // Angled branches
        px(lx + 10, ly - 12, 5, 2, '#5a392a');
        px(lx + 18, ly - 11, 5, 2, '#5a392a');
        // Layered pure-pink Sakura canopy
        px(lx + 4, ly - 22, 26, 9, '#f472b6');
        px(lx + 2, ly - 19, 30, 6, '#f9a8d4');
        px(lx + 8, ly - 25, 18, 5, '#fbcfe8');
        px(lx + 11, ly - 26, 11, 2, '#fce7f3');
        px(lx + 20, ly - 15, 10, 4, '#db2777');
        px(lx + 4, ly - 14, 5, 3, '#f472b6');
        // Hanging glowing blossom tendrils & warm golden lantern
        const lGlow = 0.72 + 0.28 * Math.sin(t * 4.2);
        px(lx + 6, ly - 11, 1, 3, '#fbcfe8');
        px(lx + 27, ly - 11, 1, 3, '#94a3b8');
        px(lx + 26, ly - 8, 3, 3, `rgba(250, 204, 21, ${0.35 * lGlow})`);
        px(lx + 27, ly - 8, 1, 2, `rgba(254, 240, 138, ${lGlow})`);

        // Right Floating Bed Wars / SkyWars Satellite Island
        const bobR = Math.round(Math.cos(t * 1.45 + 1.1) * 0.8);
        const rx = W - 44;
        const ry = 37 + bobR;

        px(rx + 3, ry + 4, 30, 4, '#6e4e38');
        px(rx + 6, ry + 8, 24, 4, '#586075');
        px(rx + 10, ry + 12, 16, 3, '#42495e');
        px(rx + 14, ry + 15, 8, 3, '#313748');
        px(rx + 1, ry, 34, 3, '#4ade80');
        px(rx + 2, ry, 32, 1, '#86efac');
        px(rx + 2, ry + 3, 32, 2, '#7c5b43');

        // Beacon pyramid + tiny red Minecraft Bed + Slime Launch Pad on right island
        px(rx + 11, ry - 2, 7, 2, '#10b981');
        px(rx + 13, ry - 4, 3, 2, '#6ee7b7');
        px(rx + 22, ry - 3, 8, 3, '#ef4444');
        px(rx + 22, ry - 3, 3, 2, '#ffffff');
        px(rx + 29, ry - 1, 1, 1, '#991b1b');
        // Slime launch pad on inner rim
        px(rx + 3, ry - 1, 5, 1, '#84cc16');
        px(rx + 4, ry - 2, 3, 1, '#bef264');

        // Animated parabolic Slime Launch-Pad trail leaping between islands
        for (let k = 0; k < 7; k++) {
          const u = ((t * 0.36 + k / 7) % 1);
          const ax = (lx + 36) + u * ((rx + 5) - (lx + 36));
          const ay = (ly - 1) - Math.sin(u * Math.PI) * 24;
          const alpha = Math.sin(u * Math.PI) * 0.82;
          px(ax, ay, 2, 1, `rgba(163, 230, 53, ${alpha})`);
        }

        // Drifting Sakura petals fluttering diagonally across the whole sky
        for (let i = 0; i < 28; i++) {
          const speed = 7 + (i % 4) * 2.4;
          const pxPos = ((hash(i * 23 + 11) * W + t * speed) % (W + 8)) - 4;
          const pyPos = ((hash(i * 37 + 19) * H + t * (4 + (i % 3) * 1.6)) % (H + 8)) - 4;
          const col = i % 3 === 0 ? '#fbcfe8' : i % 3 === 1 ? '#f9a8d4' : '#f472b6';
          px(pxPos, pyPos, i % 4 === 0 ? 2 : 1, 1, col);
        }
        break;
      }

      case 'amh2010': {
        // AMH 2010 Exam 3 Review: Warm archival parchment (#FAF8F4), fine notebook rules,
        // crimson/navy/brass timeline rail, historical chapter year markers & floating flashcards!
        ctx.fillStyle = '#faf8f4';
        ctx.fillRect(0, 0, W, H);

        // Subtle warm archival vignette on edges
        const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.16, W * 0.5, H * 0.5, W * 0.62);
        vig.addColorStop(0, 'rgba(250, 248, 244, 0)');
        vig.addColorStop(1, 'rgba(200, 193, 180, 0.34)');
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);

        // Faint horizontal study-sheet ledger lines
        ctx.strokeStyle = 'rgba(26, 34, 48, 0.055)';
        ctx.lineWidth = 1;
        for (let y = 18; y < H; y += 16) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        }
        // Double crimson archival margin rule on left
        ctx.strokeStyle = 'rgba(139, 38, 53, 0.24)';
        ctx.beginPath(); ctx.moveTo(W * 0.09, 0); ctx.lineTo(W * 0.09, H); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(W * 0.09 + 3, 0); ctx.lineTo(W * 0.09 + 3, H); ctx.stroke();

        // Floating index flashcards on left & right flanks
        const drawCard = (cx, cy, ang, accentCol) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(ang);
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#d6cfc2';
          ctx.lineWidth = 1.2;
          ctx.fillRect(-26, -16, 52, 32);
          ctx.strokeRect(-26, -16, 52, 32);
          ctx.fillStyle = accentCol;
          ctx.fillRect(-26, -16, 52, 4);
          ctx.fillStyle = 'rgba(26, 34, 48, 0.22)';
          ctx.fillRect(-19, -5, 32, 2.2);
          ctx.fillRect(-19, 1, 24, 2.2);
          ctx.fillRect(-19, 7, 28, 2.2);
          ctx.restore();
        };
        drawCard(W * 0.14, H * 0.34 + Math.sin(t * 1.1) * 3, -0.09 + Math.sin(t * 0.7) * 0.02, '#8b2635');
        drawCard(W * 0.87, H * 0.66 + Math.cos(t * 1.05) * 3, 0.08 + Math.cos(t * 0.75) * 0.02, '#1e3a5f');
        drawCard(W * 0.85, H * 0.25 + Math.sin(t * 1.3 + 1) * 2.5, -0.06, '#9a6b20');

        // Brass historical timeline bar along bottom with pulsing chapter nodes (Ch. 10, 11, 13)
        const ty = H * 0.84;
        ctx.strokeStyle = 'rgba(154, 107, 32, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(W * 0.12, ty); ctx.lineTo(W * 0.88, ty); ctx.stroke();
        const nodes = [0.16, 0.34, 0.50, 0.66, 0.84];
        for (let i = 0; i < nodes.length; i++) {
          const nx = W * nodes[i];
          const p = 0.6 + 0.4 * Math.sin(t * 2.4 - i * 0.9);
          ctx.fillStyle = i % 2 === 0 ? '#8b2635' : '#1e3a5f';
          ctx.beginPath(); ctx.arc(nx, ty, 3 + p * 1.2, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }

      case 'algebrafinal': {
        // MAC1105 College Algebra Final: Deep slate coordinate grid (#0e1015), glowing blue
        // quadratic & emerald cubic curves, moving glowing root/solution points & faint math glyphs!
        ctx.fillStyle = '#0e1015';
        ctx.fillRect(0, 0, W, H);

        // Clean Cartesian grid
        const step = Math.max(16, Math.round(H / 7));
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = (W * 0.5) % step; x < W; x += step) {
          ctx.moveTo(x, 0); ctx.lineTo(x, H);
        }
        for (let y = (H * 0.5) % step; y < H; y += step) {
          ctx.moveTo(0, y); ctx.lineTo(W, y);
        }
        ctx.stroke();

        // Main axes
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, H * 0.56); ctx.lineTo(W, H * 0.56);
        ctx.moveTo(W * 0.5, 0); ctx.lineTo(W * 0.5, H);
        ctx.stroke();

        // Glowing blue quadratic parabola spanning flanks
        const phase = Math.sin(t * 0.7) * 0.14;
        ctx.strokeStyle = '#60a5fa';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 4) {
          const u = (x - W * 0.5) / (W * 0.34);
          const y = H * 0.80 - (u * u * (0.68 + phase)) * (H * 0.54);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Glowing emerald sine/cubic wave
        ctx.strokeStyle = 'rgba(34, 197, 94, 0.78)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 4) {
          const u = (x - W * 0.5) / (W * 0.24);
          const y = H * 0.54 - Math.sin(u * 1.45 + t * 0.55) * (H * 0.26);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Tracing glowing solution points along the parabola
        for (let k = 0; k < 2; k++) {
          const u = (k === 0 ? -1 : 1) * (0.72 + Math.sin(t * 1.1 + k) * 0.32);
          const px = W * 0.5 + u * W * 0.34;
          const py = H * 0.80 - (u * u * (0.68 + phase)) * (H * 0.54);
          ctx.fillStyle = 'rgba(96, 165, 250, 0.28)';
          ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#e0f2fe';
          ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }

      case 'unit4algebra': {
        // College Algebra Unit 4 (Sections 4.2–4.5): Dark obsidian grid with dashed y = x
        // reflection axis and paired glowing Amber exponential (e^x) + Cyan log (ln x) curves!
        ctx.fillStyle = '#0f1115';
        ctx.fillRect(0, 0, W, H);

        // Subtle coordinate grid
        const step = Math.max(16, Math.round(H / 7));
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = (W * 0.5) % step; x < W; x += step) {
          ctx.moveTo(x, 0); ctx.lineTo(x, H);
        }
        for (let y = (H * 0.5) % step; y < H; y += step) {
          ctx.moveTo(0, y); ctx.lineTo(W, y);
        }
        ctx.stroke();

        // Dashed mirror line y = x
        ctx.save();
        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = 'rgba(154, 163, 178, 0.28)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(W * 0.14, H * 0.92);
        ctx.lineTo(W * 0.86, H * 0.08);
        ctx.stroke();
        ctx.restore();

        // Amber exponential growth curve (left -> rising steep right)
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 4) {
          const u = (x / W) * 4.2 - 2.3;
          const y = H * 0.84 - Math.exp(u * 0.92) * (H * 0.14);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Cyan logarithmic curve (asymptote x = 0.08W -> rising gently right)
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        let started = false;
        for (let x = Math.round(W * 0.08); x <= W; x += 4) {
          const u = Math.max(0.06, (x - W * 0.07) / (W * 0.25));
          const y = H * 0.64 - Math.log(u) * (H * 0.24);
          if (!started) { ctx.moveTo(x, y); started = true; } else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Pulsing amber tracer dot riding exponential curve
        const trU = -1.6 + ((t * 0.55) % 3.2);
        const trX = ((trU + 2.3) / 4.2) * W;
        const trY = H * 0.84 - Math.exp(trU * 0.92) * (H * 0.14);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.30)';
        ctx.beginPath(); ctx.arc(trX, trY, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath(); ctx.arc(trX, trY, 3.6, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'todo': {
        // School To-Do: Ultra-minimalist calm #fafafa workspace with crisp floating task rows
        // on left & right flanks and animated emerald checkmarks ticking off smoothly!
        ctx.fillStyle = '#fafafa';
        ctx.fillRect(0, 0, W, H);

        // Subtle calm dot grid
        ctx.fillStyle = 'rgba(24, 24, 27, 0.06)';
        for (let x = 14; x < W; x += 18) {
          for (let y = 14; y < H; y += 18) {
            ctx.fillRect(x, y, 1.5, 1.5);
          }
        }

        const drawTaskPill = (x, y, w, done, tagCol) => {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#e4e4e7';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.roundRect(x, y, w, 24, 6);
          ctx.fill();
          ctx.stroke();

          // Checkbox
          if (done) {
            ctx.fillStyle = '#16a34a';
            ctx.beginPath(); ctx.roundRect(x + 7, y + 6, 12, 12, 3); ctx.fill();
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(x + 9.5, y + 12.2);
            ctx.lineTo(x + 12, y + 14.6);
            ctx.lineTo(x + 16.5, y + 9.6);
            ctx.stroke();
          } else {
            ctx.strokeStyle = '#a1a1aa';
            ctx.lineWidth = 1.4;
            ctx.beginPath(); ctx.roundRect(x + 7, y + 6, 12, 12, 3); ctx.stroke();
          }

          // Task text bar + subtle class pill
          ctx.fillStyle = done ? 'rgba(113, 113, 122, 0.35)' : 'rgba(24, 24, 27, 0.42)';
          ctx.fillRect(x + 25, y + 10, w - 50, 3.5);
          ctx.fillStyle = tagCol;
          ctx.beginPath(); ctx.roundRect(x + w - 20, y + 8, 12, 7, 3); ctx.fill();
        };

        const cycle = Math.floor(t * 0.65) % 4;
        const leftW = Math.min(118, W * 0.27);
        drawTaskPill(W * 0.04, H * 0.16, leftW, true, '#dcfce7');
        drawTaskPill(W * 0.06, H * 0.44, leftW, cycle >= 1, '#fef3c7');
        drawTaskPill(W * 0.04, H * 0.72, leftW, cycle >= 2, '#dbeafe');

        const rightX = W - leftW - W * 0.04;
        drawTaskPill(rightX, H * 0.18, leftW, cycle >= 3, '#fee2e2');
        drawTaskPill(rightX - W * 0.02, H * 0.48, leftW, true, '#dcfce7');
        drawTaskPill(rightX, H * 0.74, leftW, false, '#f4f4f5');
        break;
      }

      default:
        ctx.fillStyle = '#18181c';
        ctx.fillRect(0, 0, W, H);
    }
  }

  /* ------------------------------------------------------------------------
     Viewport-Aware Animation Loop (Pauses Offscreen Rifts Automatically)
     ------------------------------------------------------------------------ */
  const entries = [];
  let rafId = null;
  let observer = null;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function ensureObserver() {
    if (observer || !('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver(
      (list) => {
        for (const item of list) {
          const e = entries.find((x) => x.el === item.target);
          if (e) e.visible = item.isIntersecting;
        }
      },
      { rootMargin: '120px' }
    );
  }

  function sizeCanvas(entry) {
    if (entry.pixel) {
      entry.canvas.width = entry.featured ? 320 : 160;
      entry.canvas.height = entry.featured ? 80 : 60;
    } else {
      const rect = entry.canvas.getBoundingClientRect();
      const maxW = entry.featured ? 1080 : 480;
      const maxH = entry.featured ? 260 : 200;
      const w = Math.max(240, Math.min(maxW, Math.round(rect.width || (entry.featured ? 960 : 360))));
      const h = Math.max(96, Math.min(maxH, Math.round(rect.height || (entry.featured ? 224 : 140))));
      if (entry.canvas.width !== w || entry.canvas.height !== h) {
        entry.canvas.width = w;
        entry.canvas.height = h;
      }
    }
  }

  function tick(now) {
    const t = now * 0.001;
    for (const e of entries) {
      if (!e.visible) continue;
      if (!e.pixel) sizeCanvas(e);
      paintScene(e.canvas, e.scene, t, e.pixel);
    }
    if (!reducedMotion && entries.length) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function reset() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    entries.length = 0;
  }

  function register(el, canvas, site, assetBase = '') {
    ensureObserver();
    if (site.scene === 'atlas') ensureEarthTexture(assetBase);
    const entry = {
      el,
      canvas,
      scene: site.scene,
      pixel: !!site.pixel,
      featured: !!site.featured,
      visible: true,
    };
    sizeCanvas(entry);
    entries.push(entry);
    if (observer) observer.observe(el);
    paintScene(canvas, site.scene, 1.2, entry.pixel);
    if (!reducedMotion && !rafId) {
      rafId = requestAnimationFrame(tick);
    }
  }

  return {
    buildCrackGeometry,
    buildTitleHTML,
    buildPopoutsHTML,
    register,
    reset,
  };
})();
