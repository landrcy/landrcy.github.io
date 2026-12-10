/* ==========================================================================
   llc-rifts.js — Simplified Data-Driven Dimensional Rift Engine for LLC
   6 bespoke flagship scenes (liep, finlandia, ashaad, void, wam, atlas) +
   7 reusable parametric engines covering all 48 worlds, static SVG shadow
   compositing (zero per-frame blur thrashing), and lazy viewport animation.
   ========================================================================== */

window.LLCRifts = (() => {
  /* ------------------------------------------------------------------------
     Deterministic PRNG & Blocky / Angular Rift Silhouette Geometry
     ------------------------------------------------------------------------ */
  function mkRng(seed) {
    let s = (seed * 16807) % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 48271) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  function quant(v, step) {
    return Math.round(v / step) * step;
  }

  function stepify(pts, stepX = 12, stepY = 10) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = [quant(pts[i][0], stepX), quant(pts[i][1], stepY)];
      if (!out.length) { out.push(p); continue; }
      const prev = out[out.length - 1];
      if (prev[0] === p[0] && prev[1] === p[1]) continue;
      if (prev[0] !== p[0] && prev[1] !== p[1]) {
        const midX = quant((prev[0] + p[0]) * 0.5, stepX);
        if (midX !== prev[0] && midX !== p[0]) out.push([midX, prev[1]], [midX, p[1]]);
        else out.push([p[0], prev[1]]);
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
      const segs = isFeatured ? 16 : 9;
      const topNotch = 2 + Math.floor(r() * Math.max(4, segs - 4));
      const botNotch = 2 + Math.floor(r() * Math.max(4, segs - 4));
      const leftIn = 12 + Math.floor(r() * 2) * 12;
      const rightIn = W - 12 - Math.floor(r() * 2) * 12;
      const leftMidY = Math.round((H * 0.35) / 10) * 10 + Math.floor(r() * 5) * 10;
      const rightMidY = Math.round((H * 0.35) / 10) * 10 + Math.floor(r() * 5) * 10;
      const topPts = [];
      const botPts = [];
      for (let i = 1; i < segs; i++) {
        const x = leftIn + (i / segs) * (rightIn - leftIn);
        let y = 10 + Math.floor(r() * 2) * 10 + (i === 1 || i === segs - 1 ? 10 : 0);
        if (i === topNotch) y = 30;
        topPts.push([x, y]);
      }
      for (let i = segs - 1; i >= 1; i--) {
        const x = leftIn + (i / segs) * (rightIn - leftIn);
        let y = H - 10 - Math.floor(r() * 2) * 10 - (i === 1 || i === segs - 1 ? 10 : 0);
        if (i === botNotch) y = H - 30;
        botPts.push([x, y]);
      }
      poly = stepify([
        [0, leftMidY],
        [leftIn, Math.max(20, leftMidY - 40)],
        ...topPts,
        [rightIn, Math.max(20, rightMidY - 40)],
        [W, rightMidY],
        [rightIn, Math.min(H - 20, rightMidY + 40)],
        ...botPts,
        [leftIn, Math.min(H - 20, leftMidY + 40)],
      ], 12, 10);
    } else {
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
        let y = 10 + r() * 12 + (i === 1 || i === segs - 1 ? 10 : 0);
        if (i === topBite || i === topBite2) y = 30 + r() * 6;
        topPts.push([x, y]);
      }
      for (let i = segs - 1; i >= 1; i--) {
        const u = i / segs + (r() - 0.5) * (isFeatured ? 0.02 : 0.035);
        const x = 18 + u * (W - 36);
        let y = H - 10 - r() * 12 - (i === 1 || i === segs - 1 ? 10 : 0);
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
    const shards = shardSpots.map(([sx, sy], k) => {
      const cls = k % 2 === 0 ? 'rift-shard is-accent' : 'rift-shard is-dark';
      if (isPx) {
        const sz = 7 + Math.floor(r() * 5);
        return `<rect class="${cls}" x="${quant(sx, 2)}" y="${quant(sy, 2)}" width="${sz}" height="${sz}" />`;
      }
      const s1 = (isFeatured ? 8 : 6) + r() * 5;
      const s2 = (isFeatured ? 7 : 5) + r() * 5;
      const a1 = r() * Math.PI * 2;
      const pts = [
        [sx + Math.cos(a1) * s1, sy + Math.sin(a1) * s1],
        [sx + Math.cos(a1 + 2.2) * s2, sy + Math.sin(a1 + 2.2) * s2],
        [sx + Math.cos(a1 + 4.3) * (s1 * 0.85), sy + Math.sin(a1 + 4.3) * (s1 * 0.85)],
      ];
      return `<polygon class="${cls}" points="${pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')}" />`;
    });

    const vb = `-24 -20 ${W + 48} ${H + 40}`;
    const shadowMarkup = `
      <svg class="rift-shadow-svg" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true">
        <path class="rift-shadow-fill" d="${polyPath}" />
      </svg>
    `;
    const svgMarkup = `
      <svg class="rift-fracture-svg" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true">
        <g class="crack-shards">${shards.join('')}</g>
        <path class="crack-outline-dark" d="${polyPath}" fill="none" stroke-width="${isPx ? 5 : isFeatured ? 4.8 : 4}" stroke-linejoin="${isPx ? 'miter' : 'round'}" />
        <path class="crack-outline-glow" d="${polyPath}" fill="none" stroke-width="${isPx ? 3.2 : isFeatured ? 3.1 : 2.6}" stroke-linejoin="${isPx ? 'miter' : 'round'}" />
      </svg>
    `;
    return { clipPolygon, shadowMarkup, svgMarkup };
  }

  /* ------------------------------------------------------------------------
     Declarative Title Plaques, Emblem Icons & Flagship Logos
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
        for (let c = 0; c < gl[0]; ) {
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

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function plaqueIconHTML(icon, site) {
    const rim = site.rim || '#111111';
    const glow = site.glow || rim;
    switch (icon) {
      case 'sakura':
        return `<svg viewBox="0 0 32 32" width="32" height="32" shape-rendering="crispEdges"><rect x="13" y="13" width="6" height="9" fill="#5c3a28"/><rect x="7" y="4" width="18" height="10" fill="#f472b6"/><rect x="5" y="7" width="22" height="6" fill="#f9a8d4"/><rect x="9" y="5" width="9" height="4" fill="#fbcfe8"/><rect x="4" y="21" width="24" height="4" fill="#4ade80"/><rect x="6" y="25" width="20" height="3" fill="#7c5b43"/><rect x="13" y="26" width="3" height="2" fill="#c084fc"/></svg>`;
      case 'origami':
        return `<svg viewBox="0 0 36 36" width="28" height="28"><polygon points="18,3 33,18 18,33 3,18" fill="#c84b31"/><polygon points="18,3 33,18 18,21" fill="#e06342"/><polygon points="18,21 3,18 18,33" fill="#faf6ee" opacity="0.92"/></svg>`;
      case 'cube':
        return `<svg viewBox="0 0 36 36" width="26" height="26"><polygon points="18,3 32,11 18,19 4,11" fill="#3b82f6"/><polygon points="4,11 18,19 18,33 4,25" fill="#1d4e89"/><polygon points="32,11 18,19 18,33 32,25" fill="#12345e"/></svg>`;
      case 'desmos':
        return `<svg viewBox="0 0 36 36" width="28" height="28"><rect width="36" height="36" rx="8" fill="#15803d"/><path d="M8 11 Q18 33 28 11" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="18" cy="22" r="2.6" fill="#fff"/></svg>`;
      case 'seal':
        return `<svg viewBox="0 0 36 36" width="28" height="28"><circle cx="18" cy="18" r="15" fill="#8b2635"/><circle cx="18" cy="18" r="11.5" fill="none" stroke="#faf8f4" stroke-opacity="0.55" stroke-width="1.2"/><path d="M12 24V13.5l6-3.5 6 3.5V24M14.5 24v-7.5M18 24v-7.5M21.5 24v-7.5M10.5 24h15" fill="none" stroke="#faf8f4" stroke-width="1.7" stroke-linecap="round"/></svg>`;
      case 'check':
        return `<svg viewBox="0 0 28 28" width="26" height="26"><rect width="28" height="28" rx="7" fill="#18181b"/><path d="M8.5 14.5l3.6 3.6 7.4-8.1" fill="none" stroke="#4ade80" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      case 'drone':
        return `<svg viewBox="0 0 32 32" width="28" height="28"><rect width="32" height="32" rx="8" fill="#0b5d8a"/><rect x="6" y="6" width="20" height="20" rx="4" fill="none" stroke="#fff" stroke-width="2"/><path d="M16 10v12M10 16h12" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="16" r="2.8" fill="#38bdf8"/></svg>`;
      case 'jelly':
        return `<svg viewBox="0 0 32 32" width="28" height="28"><rect x="4" y="6" width="24" height="20" rx="9" fill="#2ecc71" stroke="#14532d" stroke-width="2.2"/><circle cx="12" cy="15" r="3" fill="#fff"/><circle cx="20" cy="15" r="3" fill="#fff"/><circle cx="13" cy="14.5" r="1.4" fill="#111"/><circle cx="21" cy="14.5" r="1.4" fill="#111"/></svg>`;
      case 'youtube':
        return `<svg viewBox="0 0 36 26" width="30" height="22"><rect width="36" height="26" rx="6" fill="#ff0033"/><polygon points="14,7 25,13 14,19" fill="#fff"/></svg>`;
      case 'rings':
        return `<svg viewBox="0 0 32 32" width="28" height="28"><rect x="3" y="3" width="26" height="26" rx="5" fill="none" stroke="#f2b880" stroke-width="2"/><rect x="8" y="8" width="16" height="16" rx="3" fill="none" stroke="#c87d4b" stroke-width="1.8"/><rect x="13" y="13" width="6" height="6" rx="1.5" fill="#f2b880"/></svg>`;
      case 'fx':
        return `<span class="plaque-chip" style="color:${glow};border-color:${rim}66;background:${rim}24">f(x)</span>`;
      case 'log':
        return `<span class="plaque-chip" style="color:${glow};border-color:${rim}66;background:${rim}24">log</span>`;
      case 'gem':
        return `<span class="plaque-gem" style="background:${glow};box-shadow:0 0 10px ${glow}"></span>`;
      case 'dot':
        return `<span class="plaque-dot" style="background:${glow}"></span>`;
      case 'versus':
        return `<span class="plaque-vs"><i style="background:#3b82f6"></i><i style="background:#ef4444"></i></span>`;
      default:
        return '';
    }
  }

  function buildTitleHTML(site, assetBase) {
    const c = site.card || { kind: 'word', main: site.title };
    switch (c.kind) {
      case 'void':
        return `<div class="void-title-anim"><div class="void-title-aura" aria-hidden="true"></div><img class="rift-title-img tall void-logo-img" src="${assetBase}${c.src}" alt="${esc(site.title)}" draggable="false" /></div>`;
      case 'img': {
        const cls = 'rift-title-img' + (c.tall ? ' tall' : '') + (c.size ? ` is-${c.size}` : '');
        return `<img class="${cls}" src="${assetBase}${c.src}" alt="${esc(site.title)}" draggable="false" />`;
      }
      case 'wam':
        return `<span class="sr-only">${esc(site.title)}</span>${wamSVG('W.A.M.')}`;
      case 'liep':
        return `<div class="rt-liep"><span class="liep-tank-badge" aria-hidden="true"><svg viewBox="0 0 64 64" width="52" height="52"><rect x="30" y="21" width="28" height="22" rx="2" fill="#999999" stroke="#555555" stroke-width="4" stroke-linejoin="round"/><circle cx="28" cy="32" r="18" fill="#00b2e1" stroke="#555555" stroke-width="4"/></svg></span><span class="rt-liep-word">liep.io</span></div>`;
      case 'photo-pair': {
        const darkCls = c.dark ? ' is-dark' : '';
        return `
          <div class="rt-photo-pair is-${c.style || 'thumb'}${darkCls}">
            <img class="pp-img is-left" src="${assetBase}${c.left}" alt="" aria-hidden="true" />
            <div class="pp-copy">
              <span class="pp-main">${esc(c.main)}</span>
              ${c.sub ? `<span class="pp-sub">${esc(c.sub)}</span>` : ''}
            </div>
            <img class="pp-img is-right" src="${assetBase}${c.right}" alt="" aria-hidden="true" />
          </div>
        `;
      }
      case 'plaque': {
        const iconMarkup = c.icon ? `<span class="plaque-icon" aria-hidden="true">${plaqueIconHTML(c.icon, site)}</span>` : '';
        const surface = c.surface || (site.light ? 'light' : 'dark');
        const font = c.font || 'sans';
        return `
          <div class="rt-plaque is-${surface} font-${font}">
            ${iconMarkup}
            <div class="plaque-stack">
              <span class="plaque-main">${esc(c.main)}</span>
              ${c.sub ? `<span class="plaque-sub">${esc(c.sub)}</span>` : ''}
            </div>
          </div>
        `;
      }
      default: {
        const font = c.font || 'sans';
        const strokeCls = c.stroke ? ' is-stroked' : '';
        const col = c.color ? ` style="color:${c.color}"` : '';
        return `
          <div class="rt-word font-${font}${strokeCls}"${col}>
            <span class="word-main">${esc(c.main || site.title)}</span>
            ${c.sub ? `<span class="word-sub">${esc(c.sub)}</span>` : ''}
          </div>
        `;
      }
    }
  }

  function buildPopoutsHTML(site, assetBase) {
    if (site.pop === 'ashaad') {
      return `
        <img class="pop-el pop-left pop-sprite" src="${assetBase}games/ashaad/ashaad.png" alt="" aria-hidden="true" />
        <img class="pop-el pop-right pop-sprite" src="${assetBase}games/ashaad/finley.png" alt="" aria-hidden="true" />
      `;
    }
    if (site.pop === 'wam') {
      return `
        <img class="pop-el pop-left pop-sprite" src="${assetBase}world/titles/wam-warrior.png" alt="" aria-hidden="true" />
        <img class="pop-el pop-right pop-sprite" src="${assetBase}world/titles/wam-mage.png" alt="" aria-hidden="true" />
      `;
    }
    return '';
  }

  /* ------------------------------------------------------------------------
     Real Satellite Earth Texture Loader (for Atlas Flagship)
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
        earthTexData = g.getImageData(0, 0, c.width, c.height).data;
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
    const lx = -0.45, ly = -0.35, lz = 0.82;
    const cosT = Math.cos(0.26), sinT = Math.sin(0.26);

    for (let py = 0; py < GLOBE_SZ; py++) {
      const ny = (py + 0.5 - half) * invR;
      const ny2 = ny * ny;
      for (let px = 0; px < GLOBE_SZ; px++) {
        const nx = (px + 0.5 - half) * invR;
        const r2 = nx * nx + ny2;
        const idx = (py * GLOBE_SZ + px) * 4;
        if (r2 >= 1) { out[idx + 3] = 0; continue; }
        const nz = Math.sqrt(1 - r2);
        const ty = ny * cosT - nz * sinT;
        const tz = ny * sinT + nz * cosT;
        const lat = Math.asin(Math.max(-1, Math.min(1, -ty)));
        const lon = Math.atan2(nx, tz) + rot;

        let sr = 32, sg = 92, sb = 158;
        if (earthTexData) {
          let u = (lon / (Math.PI * 2) + 0.5) % 1;
          if (u < 0) u += 1;
          const v = 0.5 - lat / Math.PI;
          const tidx = (Math.min(earthTexH - 1, Math.max(0, (v * earthTexH) | 0)) * earthTexW +
                        Math.min(earthTexW - 1, Math.max(0, (u * earthTexW) | 0))) * 4;
          sr = earthTexData[tidx]; sg = earthTexData[tidx + 1]; sb = earthTexData[tidx + 2];
        }
        const diff = Math.max(0.22, nx * lx + ny * ly + nz * lz);
        const rimGlow = Math.pow(1 - nz, 2.2) * 0.36;
        out[idx] = Math.min(255, sr * diff + rimGlow * 120);
        out[idx + 1] = Math.min(255, sg * diff + rimGlow * 185);
        out[idx + 2] = Math.min(255, sb * diff + rimGlow * 255);
        out[idx + 3] = 255;
      }
    }
    globeCtx.putImageData(globeImg, 0, 0);
    return globeBuf;
  }

  /* ------------------------------------------------------------------------
     Scene Renderer: 6 Bespoke Flagships + 7 Parametric Data-Driven Engines
     ------------------------------------------------------------------------ */
  function paintScene(canvas, site, t) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const rim = site.rim || '#3b82f6';
    const glow = site.glow || rim;
    const bg = site.bg || '#141418';
    const acc2 = site.accent2 || glow;
    const motif = site.motif || '';
    const px = (x, y, w, h, col) => {
      ctx.fillStyle = col;
      ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };

    switch (site.scene) {
      /* ======================== 6 BESPOKE FLAGSHIPS ======================== */
      case 'liep': {
        ctx.fillStyle = '#cdcdcd';
        ctx.fillRect(0, 0, W, H);
        const gridSz = Math.max(20, Math.round(H * 0.125));
        const gxOff = (t * 14) % gridSz;
        const gyOff = (t * 6) % gridSz;
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.085)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = -gridSz + gxOff; x < W + gridSz; x += gridSz) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = -gridSz + gyOff; y < H + gridSz; y += gridSz) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();

        const sc = H / 224;
        const drawPoly = (cx, cy, r, sides, rot, fill) => {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(rot);
          ctx.beginPath();
          for (let i = 0; i < sides; i++) {
            const a = (i / sides) * Math.PI * 2;
            const px0 = Math.cos(a) * r, py0 = Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px0, py0); else ctx.lineTo(px0, py0);
          }
          ctx.closePath();
          ctx.fillStyle = fill;
          ctx.fill();
          ctx.lineWidth = Math.max(2.2, r * 0.15);
          ctx.strokeStyle = '#555555';
          ctx.stroke();
          ctx.restore();
        };

        const shapes = [
          [0.06, 0.24, 13, 4, 0.6, '#ffe869'], [0.14, 0.80, 12, 3, -0.9, '#fc7677'],
          [0.24, 0.20, 17, 5, 0.45, '#768dfc'], [0.28, 0.82, 11, 4, 0.8, '#ffe869'],
          [0.72, 0.21, 13, 3, -0.7, '#fc7677'], [0.76, 0.80, 18, 5, 0.35, '#768dfc'],
          [0.92, 0.78, 13, 4, -0.5, '#ffe869'], [0.94, 0.24, 15, 3, 0.65, '#fc7677'],
        ];
        shapes.forEach(([ux, uy, rad, sides, spd, col], i) => {
          drawPoly(W * ux + Math.sin(t * 0.6 + i * 1.7) * 8 * sc, H * uy + Math.cos(t * 0.7 + i * 2.1) * 6 * sc, rad * sc, sides, t * spd + i, col);
        });

        // 4D spinning Tesseract on upper-right flank
        const tx = W * 0.835, ty = H * 0.27, tr = 20 * sc;
        const c1 = Math.cos(t * 0.9), s1 = Math.sin(t * 0.9), c2 = Math.cos(t * 0.65), s2 = Math.sin(t * 0.65);
        const verts = [];
        for (let i = 0; i < 16; i++) {
          const x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1, w4 = i & 8 ? 1 : -1;
          const nx = x * c1 - w4 * s1, nw = x * s1 + w4 * c1;
          const ny = y * c2 - z * s2, nz = y * s2 + z * c2;
          const p4 = 1 / (2.5 - nw * 0.65), p3 = 1 / (2.8 - nz * p4 * 0.6);
          verts.push([tx + nx * p4 * p3 * tr * 2.4, ty + ny * p4 * p3 * tr * 2.4]);
        }
        ctx.strokeStyle = 'rgba(0, 178, 225, 0.78)';
        ctx.lineWidth = 1.6 * sc;
        ctx.beginPath();
        for (let i = 0; i < 16; i++) {
          for (let bit = 1; bit < 16; bit <<= 1) {
            if ((i & bit) === 0) {
              const j = i | bit;
              ctx.moveTo(verts[i][0], verts[i][1]);
              ctx.lineTo(verts[j][0], verts[j][1]);
            }
          }
        }
        ctx.stroke();

        // Blue tank firing bullets on left flank + Red Octo-style tank on right flank
        const btx = W * 0.145, bty = H * 0.52;
        const bAng = Math.sin(t * 0.8) * 0.2;
        for (let k = 0; k < 3; k++) {
          const d = ((t * 140 + k * 56) % 168) * sc;
          const bx = btx + Math.cos(bAng) * (28 * sc + d), by = bty + Math.sin(bAng) * (28 * sc + d);
          ctx.fillStyle = '#00b2e1';
          ctx.beginPath(); ctx.arc(bx, by, 6.5 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#555'; ctx.lineWidth = 2 * sc; ctx.stroke();
        }
        ctx.save(); ctx.translate(btx, bty); ctx.rotate(bAng);
        ctx.fillStyle = '#999'; ctx.strokeStyle = '#555'; ctx.lineWidth = 3 * sc;
        ctx.fillRect(0, -10 * sc, 30 * sc, 20 * sc); ctx.strokeRect(0, -10 * sc, 30 * sc, 20 * sc);
        ctx.fillStyle = '#00b2e1'; ctx.beginPath(); ctx.arc(0, 0, 20 * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();

        const rtx = W * 0.86, rty = H * 0.56;
        ctx.save(); ctx.translate(rtx, rty); ctx.rotate(-t * 0.45);
        ctx.fillStyle = '#999'; ctx.strokeStyle = '#555'; ctx.lineWidth = 2.6 * sc;
        for (let k = 0; k < 4; k++) {
          ctx.rotate(Math.PI / 2);
          ctx.fillRect(0, -7 * sc, 26 * sc, 14 * sc); ctx.strokeRect(0, -7 * sc, 26 * sc, 14 * sc);
        }
        ctx.fillStyle = '#f14e54'; ctx.beginPath(); ctx.arc(0, 0, 17 * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
        break;
      }

      case 'finlandia': {
        const skyBands = ['#0d1022', '#12162e', '#191e3c', '#23244a', '#312650'];
        skyBands.forEach((col, b) => px(0, (b / 5) * H, W, Math.ceil(H / 5) + 1, col));
        for (let i = 0; i < 30; i++) {
          const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 2.6 + i * 1.9));
          px(hash(i * 17 + 3) * W, hash(i * 29 + 5) * H * 0.62, 1, 1, i % 4 === 0 ? `rgba(249,168,212,${tw})` : `rgba(235,242,255,${tw})`);
        }
        const bx = Math.floor(W * 0.80);
        const pulse = 0.78 + 0.22 * Math.sin(t * 3.4);
        px(bx - 2, 0, 5, H, `rgba(52,211,153,${0.14 * pulse})`);
        px(bx - 1, 0, 3, H, `rgba(110,231,183,${0.28 * pulse})`);
        px(bx, 0, 1, H, `rgba(236,253,245,${0.72 * pulse})`);

        // Left Alpine Sakura Sky-Island
        const lx = 7, ly = 36 + Math.round(Math.sin(t * 1.35) * 0.8);
        px(lx + 2, ly + 4, 34, 4, '#6e4e38'); px(lx + 5, ly + 8, 28, 4, '#586075');
        px(lx + 9, ly + 12, 20, 4, '#454c61'); px(lx + 13, ly + 16, 11, 3, '#343a4d');
        px(lx + 10, ly + 9, 3, 2, '#c084fc'); px(lx + 22, ly + 10, 3, 3, '#a855f7');
        px(lx, ly, 38, 3, '#4ade80'); px(lx + 1, ly, 36, 1, '#86efac'); px(lx + 1, ly + 3, 36, 2, '#7c5b43');
        px(lx + 14, ly - 14, 5, 14, '#5a392a'); px(lx + 15, ly - 14, 2, 14, '#7a503c');
        px(lx + 4, ly - 22, 26, 9, '#f472b6'); px(lx + 2, ly - 19, 30, 6, '#f9a8d4');
        px(lx + 8, ly - 25, 18, 5, '#fbcfe8'); px(lx + 20, ly - 15, 10, 4, '#db2777');
        const lGlow = 0.72 + 0.28 * Math.sin(t * 4.2);
        px(lx + 27, ly - 11, 1, 3, '#94a3b8'); px(lx + 27, ly - 8, 1, 2, `rgba(254,240,138,${lGlow})`);

        // Right Bed Wars satellite island + Slime arc + Petals
        const rx = W - 44, ry = 37 + Math.round(Math.cos(t * 1.45 + 1.1) * 0.8);
        px(rx + 3, ry + 4, 30, 4, '#6e4e38'); px(rx + 6, ry + 8, 24, 4, '#586075'); px(rx + 10, ry + 12, 16, 3, '#42495e');
        px(rx + 1, ry, 34, 3, '#4ade80'); px(rx + 2, ry, 32, 1, '#86efac'); px(rx + 2, ry + 3, 32, 2, '#7c5b43');
        px(rx + 11, ry - 2, 7, 2, '#10b981'); px(rx + 13, ry - 4, 3, 2, '#6ee7b7');
        px(rx + 22, ry - 3, 8, 3, '#ef4444'); px(rx + 22, ry - 3, 3, 2, '#ffffff');
        px(rx + 3, ry - 1, 5, 1, '#84cc16');
        for (let k = 0; k < 7; k++) {
          const u = (t * 0.36 + k / 7) % 1;
          px(lx + 36 + u * (rx + 5 - (lx + 36)), ly - 1 - Math.sin(u * Math.PI) * 24, 2, 1, `rgba(163,230,53,${Math.sin(u * Math.PI) * 0.8})`);
        }
        for (let i = 0; i < 24; i++) {
          const x = ((hash(i * 23 + 11) * W + t * (7 + (i % 4) * 2.2)) % (W + 8)) - 4;
          const y = ((hash(i * 37 + 19) * H + t * (4 + (i % 3) * 1.6)) % (H + 8)) - 4;
          px(x, y, i % 4 === 0 ? 2 : 1, 1, i % 3 === 0 ? '#fbcfe8' : '#f472b6');
        }
        break;
      }

      case 'ashaad': {
        px(0, 0, W, H, '#2c170b');
        const bw = 16, bh = 8;
        for (let r = 0; r <= Math.ceil(H / bh); r++) {
          const off = (r % 2) * (bw >> 1);
          for (let c = -1; c <= Math.ceil(W / bw); c++) {
            const x = c * bw + off, y = r * bh;
            px(x + 1, y + 1, bw - 2, bh - 2, (r + c) % 3 === 0 ? '#4a2815' : '#3d2010');
          }
        }
        // Dungeon doors + flickering torches on flanks + blue Isaac tears
        px(12, H - 22, 14, 22, '#693c1e'); px(14, H - 20, 10, 18, '#4a2610');
        px(W - 26, H - 22, 14, 22, '#693c1e'); px(W - 24, H - 20, 10, 18, '#4a2610');
        const fl = 0.7 + 0.3 * Math.sin(t * 11);
        px(10, H - 14, 2, 6, '#fb923c'); px(10, H - 16, 2, 3, `rgba(254,240,138,${fl})`);
        px(W - 12, H - 14, 2, 6, '#fb923c'); px(W - 12, H - 16, 2, 3, `rgba(254,240,138,${fl})`);
        for (let i = 0; i < 4; i++) {
          const tx = (t * 36 + i * 44) % W;
          px(tx, 10 + (i % 2) * 18, 4, 3, '#60a5fa');
          px(tx + 1, 10 + (i % 2) * 18, 2, 1, '#dbeafe');
        }
        break;
      }

      case 'void': {
        px(0, 0, W, H, '#05020d');
        const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 4, W * 0.5, H * 0.5, W * 0.55);
        g.addColorStop(0, 'rgba(192,77,240,0.30)');
        g.addColorStop(0.55, 'rgba(72,22,128,0.16)');
        g.addColorStop(1, 'rgba(5,2,13,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        for (let i = 0; i < 42; i++) {
          const sx = ((hash(i * 19 + 1) * W - t * (4 + (i % 4) * 4)) % W + W) % W;
          const sy = hash(i * 31 + 7) * H;
          const tw = 0.4 + 0.6 * Math.sin(t * 3 + i);
          px(sx, sy, i % 6 === 0 ? 2 : 1, 1, i % 5 === 0 ? `rgba(216,122,255,${tw})` : `rgba(240,244,255,${tw})`);
        }
        // Gliding pixel void ship on upper-left flank
        const shx = ((t * 14) % (W + 30)) - 15;
        const shy = 11 + Math.sin(t * 2.2) * 3;
        px(shx - 6, shy + 1, 5, 1, '#c04df0');
        px(shx, shy, 6, 3, '#e2e8f0');
        px(shx + 5, shy + 1, 3, 1, '#ffffff');
        break;
      }

      case 'wam': {
        px(0, 0, W, H, '#0d1c15');
        const sz = 10;
        for (let y = 0; y < H; y += sz) {
          for (let x = 0; x < W; x += sz) {
            if (((x / sz + y / sz) | 0) % 2 === 0) px(x, y, sz, sz, '#12291e');
          }
        }
        // Iconic W.A.M. timing combat bar + zipping gold cursor
        const barX = 28, barW = W - 56, barY = 7;
        px(barX, barY, barW, 4, '#09140f');
        px(barX + barW * 0.43, barY, barW * 0.14, 4, '#48c774');
        const cur = barX + (0.5 + 0.46 * Math.sin(t * 2.6)) * barW;
        px(cur - 1, barY - 1, 3, 6, '#fde047');
        break;
      }

      case 'atlas': {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);
        const globe = renderRealisticGlobe(t);
        const d = Math.min(W * 0.36, H * 0.92);
        const gx = (W - d) * 0.5, gy = (H - d) * 0.5;
        const halo = ctx.createRadialGradient(W * 0.5, H * 0.5, d * 0.35, W * 0.5, H * 0.5, d * 0.62);
        halo.addColorStop(0, 'rgba(59,146,232,0.18)');
        halo.addColorStop(1, 'rgba(59,146,232,0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, W, H);
        ctx.drawImage(globe, gx, gy, d, d);
        // Glowing red travel pin + dotted arc across the globe
        ctx.strokeStyle = 'rgba(239,68,68,0.85)';
        ctx.lineWidth = 2;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(W * 0.44, H * 0.35);
        ctx.quadraticCurveTo(W * 0.51, H * 0.24, W * 0.56, H * 0.45);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(W * 0.44, H * 0.35, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(W * 0.56, H * 0.45, 3.6, 0, Math.PI * 2); ctx.fill();
        break;
      }

      /* ======================== 7 PARAMETRIC ENGINES ======================== */
      case 'pixel-world': {
        px(0, 0, W, H, bg);
        if (motif === 'ocean') {
          px(0, 0, W, 20, '#8ecae6');
          px(0, 17, W, 5, '#ade8f4');
          px(0, 22, W, 14, '#0077b6');
          px(0, 36, W, 24, '#023e8a');
          for (let x = 0; x < W; x += 6) {
            const wy = 20 + Math.round(Math.sin(t * 2.5 + x * 0.14) * 1.6);
            px(x, wy, 5, 2, '#caf0f8');
          }
          // Bobbing message bottle
          const bx = 24 + Math.sin(t * 0.9) * 6, by = 22 + Math.sin(t * 2.4) * 2;
          px(bx, by, 5, 3, '#d9f99d'); px(bx + 5, by + 1, 2, 1, '#a16207');
        } else if (motif === 'hills') {
          px(0, 0, W, 26, '#3f96da');
          for (let i = 0; i < 3; i++) px(((t * 6 + i * 58) % (W + 30)) - 15, 5 + i * 4, 16, 4, '#ffffff');
          for (let x = 0; x < W; x += 4) {
            const h = 24 + Math.round(Math.sin(x * 0.06) * 5 + Math.cos(x * 0.11) * 3);
            px(x, h, 4, 4, '#5ec962');
            px(x, h + 4, 4, 8, '#a06036');
            px(x, h + 12, 4, H - h, '#525263');
          }
          px(26, 44, 3, 2, '#ffd23a'); px(124, 48, 3, 2, '#38bdf8');
        } else if (motif === 'city') {
          for (let i = 0; i < 18; i++) px(hash(i * 11) * W, hash(i * 17) * 22, 1, 1, '#e2e8f0');
          const bldgs = [[4, 18, 20], [26, 24, 18], [116, 20, 22], [138, 16, 20]];
          bldgs.forEach(([x, top, w]) => {
            px(x, top, w, H - top - 8, '#1e294a');
            for (let wy = top + 3; wy < H - 12; wy += 6) {
              for (let wx = x + 3; wx < x + w - 3; wx += 5) {
                px(wx, wy, 2, 3, ((wx + wy) % 7 === 0) ? '#38bdf8' : '#fde68a');
              }
            }
          });
          px(0, H - 8, W, 8, '#1f2436');
          const carX = ((t * 28) % (W + 24)) - 12;
          px(carX, H - 10, 9, 4, '#58e2ec'); px(carX + 8, H - 9, 2, 2, '#fef08a');
        } else if (motif === 'mine' || motif === 'forge') {
          for (let y = 0; y < H; y += 8) {
            for (let x = 0; x < W; x += 8) {
              px(x, y, 7, 7, ((x + y) % 16 === 0) ? '#221c2c' : '#1a1522');
            }
          }
          // Glowing ores / embers on flanks
          const ores = [[12, 14, rim], [24, 42, acc2], [134, 16, rim], [142, 40, acc2], [18, 28, '#f59e0b']];
          ores.forEach(([ox, oy, c], i) => {
            const tw = 0.65 + 0.35 * Math.sin(t * 3 + i * 2);
            px(ox, oy, 4, 3, c);
            px(ox + 1, oy, 2, 1, `rgba(255,255,255,${tw})`);
          });
          const botX = ((t * 18) % (W + 16)) - 8;
          px(botX, H - 11, 7, 5, rim); px(botX + 6, H - 10, 8, 2, 'rgba(255,240,150,0.35)');
        } else if (motif === 'bulwark' || motif === 'tank' || motif === 'sandbox') {
          for (let i = 0; i < 20; i++) {
            const x = hash(i * 19) * W, y = hash(i * 29) * H;
            px(x, y, 2, 2, i % 2 === 0 ? `${rim}55` : `${acc2}44`);
          }
          // Animated glowing core/projectile bursts on left & right flanks
          const cx = 22, cy = H * 0.5;
          px(cx - 5, cy - 5, 10, 10, rim);
          px(cx - 2, cy - 2, 4, 4, '#ffffff');
          const shotX = cx + 8 + ((t * 54) % (W - 44));
          px(shotX, cy - 1, 6, 2, acc2);
          px(W - 22, cy - 6 + Math.sin(t * 2.5) * 6, 8, 12, acc2);
        } else {
          // Dungeon / quiz / generic crisp pixel stars & glowing blocks
          for (let i = 0; i < 26; i++) {
            const x = (hash(i * 17) * W + (i % 2 ? t * 4 : -t * 3) + W * 4) % W;
            const y = hash(i * 31) * H;
            px(x, y, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2, i % 3 === 0 ? rim : `${acc2}88`);
          }
        }
        break;
      }

      case 'arcade-arena': {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        if (motif === 'obby') {
          // Clean white Only Up obby: tilted geometric stone/bounce/ice climbing blocks + bouncing jelly!
          const blocks = [
            [0.08, 0.78, 56, 13, -0.14, '#787878'], [0.22, 0.52, 48, 12, 0.16, '#2ecc71'],
            [0.12, 0.24, 44, 11, -0.08, '#9ad9f5'], [0.78, 0.74, 54, 13, 0.12, '#c99b6d'],
            [0.88, 0.44, 48, 12, -0.18, '#2ecc71'], [0.76, 0.22, 42, 11, 0.08, '#787878'],
          ];
          blocks.forEach(([ux, uy, bw, bh, ang, col], i) => {
            ctx.save();
            ctx.translate(W * ux, H * uy + Math.sin(t * 1.4 + i) * 3);
            ctx.rotate(ang);
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.roundRect(-bw / 2, -bh / 2, bw, bh, 4); ctx.fill();
            ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 1.5; ctx.stroke();
            ctx.restore();
          });
          // Bouncing jelly character on left bounce pad
          const jump = Math.abs(Math.sin(t * 3.1));
          const jx = W * 0.22, jy = H * 0.52 - 14 - jump * 26;
          const sx = 1 + (1 - jump) * 0.18, sy = 1 - (1 - jump) * 0.14;
          ctx.save(); ctx.translate(jx, jy); ctx.scale(sx, sy);
          ctx.fillStyle = '#2ecc71'; ctx.strokeStyle = '#14532d'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(-11, -10, 22, 20, 7); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-4, -2, 3, 0, Math.PI * 2); ctx.arc(4, -2, 3, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-3, -2, 1.4, 0, Math.PI * 2); ctx.arc(5, -2, 1.4, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else if (motif === 'battle') {
          // Little Guys Battle: blue vs red team dots charging on parchment field
          ctx.strokeStyle = 'rgba(0,0,0,0.06)';
          for (let x = 24; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
          for (let i = 0; i < 6; i++) {
            const bx = W * (0.08 + (i % 3) * 0.06) + Math.sin(t * 2 + i) * 6;
            const rx = W * (0.92 - (i % 3) * 0.06) - Math.sin(t * 2 + i) * 6;
            const y = H * (0.22 + (i / 6) * 0.62);
            ctx.fillStyle = '#3b82f6'; ctx.beginPath(); ctx.arc(bx, y, 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#d45448'; ctx.beginPath(); ctx.arc(rx, y, 5, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          // LLC Cards: crisp black-and-white floating TCG card silhouettes on flanks
          const cards = [[0.14, 0.5, -0.14], [0.22, 0.56, 0.06], [0.80, 0.48, -0.06], [0.87, 0.54, 0.14]];
          cards.forEach(([ux, uy, ang], i) => {
            ctx.save();
            ctx.translate(W * ux, H * uy + Math.sin(t * 1.4 + i) * 3);
            ctx.rotate(ang);
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#111111'; ctx.lineWidth = 2;
            ctx.fillRect(-16, -22, 32, 44); ctx.strokeRect(-16, -22, 32, 44);
            ctx.fillStyle = '#111111'; ctx.fillRect(-11, -15, 22, 14);
            ctx.restore();
          });
        }
        break;
      }

      case 'math-graph': {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        const step = Math.max(16, Math.round(H / 7));
        ctx.strokeStyle = site.light ? 'rgba(0,0,0,0.065)' : `${rim}18`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let x = (W * 0.5) % step; x < W; x += step) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
        for (let y = (H * 0.5) % step; y < H; y += step) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
        ctx.stroke();
        ctx.strokeStyle = site.light ? 'rgba(0,0,0,0.22)' : 'rgba(148,163,184,0.26)';
        ctx.beginPath(); ctx.moveTo(0, H * 0.55); ctx.lineTo(W, H * 0.55); ctx.moveTo(W * 0.5, 0); ctx.lineTo(W * 0.5, H); ctx.stroke();

        if (motif === 'logexp') {
          ctx.save(); ctx.setLineDash([5, 6]); ctx.strokeStyle = 'rgba(154,163,178,0.28)';
          ctx.beginPath(); ctx.moveTo(W * 0.14, H * 0.92); ctx.lineTo(W * 0.86, H * 0.08); ctx.stroke(); ctx.restore();
          ctx.strokeStyle = rim; ctx.lineWidth = 2.4; ctx.beginPath();
          for (let x = 0; x <= W; x += 4) {
            const u = (x / W) * 4.2 - 2.3;
            const y = H * 0.84 - Math.exp(u * 0.92) * H * 0.14;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.strokeStyle = acc2; ctx.lineWidth = 2.1; ctx.beginPath();
          for (let x = Math.round(W * 0.08); x <= W; x += 4) {
            const u = Math.max(0.06, (x - W * 0.07) / (W * 0.25));
            const y = H * 0.64 - Math.log(u) * H * 0.24;
            if (x === Math.round(W * 0.08)) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          const trU = -1.6 + ((t * 0.55) % 3.2);
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(((trU + 2.3) / 4.2) * W, H * 0.84 - Math.exp(trU * 0.92) * H * 0.14, 4.2, 0, Math.PI * 2); ctx.fill();
        } else {
          const phase = Math.sin(t * 0.7) * 0.14;
          ctx.strokeStyle = rim; ctx.lineWidth = 2.4; ctx.beginPath();
          for (let x = 0; x <= W; x += 4) {
            const u = (x - W * 0.5) / (W * 0.34);
            const y = H * 0.80 - (u * u * (0.68 + phase)) * H * 0.54;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          ctx.strokeStyle = acc2; ctx.lineWidth = 2; ctx.beginPath();
          for (let x = 0; x <= W; x += 4) {
            const u = (x - W * 0.5) / (W * 0.24);
            const y = H * 0.54 - Math.sin(u * 1.45 + t * 0.55) * H * 0.26;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
          const ux = 0.72 + Math.sin(t * 1.1) * 0.28;
          ctx.fillStyle = rim;
          ctx.beginPath(); ctx.arc(W * 0.5 + ux * W * 0.34, H * 0.80 - ux * ux * (0.68 + phase) * H * 0.54, 4.2, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }

      case 'editorial-paper': {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        if (motif === 'checklist') {
          const cycle = Math.floor(t * 0.65) % 4;
          const lw = Math.min(116, W * 0.27);
          const pill = (x, y, done, tag) => {
            ctx.fillStyle = '#fff'; ctx.strokeStyle = '#e4e4e7'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(x, y, lw, 22, 6); ctx.fill(); ctx.stroke();
            if (done) {
              ctx.fillStyle = '#16a34a'; ctx.beginPath(); ctx.roundRect(x + 6, y + 5, 12, 12, 3); ctx.fill();
              ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.7; ctx.beginPath();
              ctx.moveTo(x + 8.5, y + 11.2); ctx.lineTo(x + 11, y + 13.5); ctx.lineTo(x + 15.5, y + 8.8); ctx.stroke();
            } else {
              ctx.strokeStyle = '#a1a1aa'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.roundRect(x + 6, y + 5, 12, 12, 3); ctx.stroke();
            }
            ctx.fillStyle = done ? 'rgba(113,113,122,0.34)' : 'rgba(24,24,27,0.42)';
            ctx.fillRect(x + 24, y + 9, lw - 46, 3.5);
            ctx.fillStyle = tag; ctx.beginPath(); ctx.roundRect(x + lw - 18, y + 7, 11, 7, 3); ctx.fill();
          };
          pill(W * 0.04, H * 0.16, true, '#dcfce7');
          pill(W * 0.06, H * 0.45, cycle >= 1, '#fef3c7');
          pill(W * 0.04, H * 0.74, cycle >= 2, '#dbeafe');
          const rx = W - lw - W * 0.04;
          pill(rx, H * 0.18, cycle >= 3, '#fee2e2');
          pill(rx - W * 0.02, H * 0.48, true, '#dcfce7');
          pill(rx, H * 0.74, false, '#f4f4f5');
        } else if (motif === 'parchment') {
          ctx.strokeStyle = 'rgba(26,34,48,0.055)'; ctx.lineWidth = 1;
          for (let y = 18; y < H; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
          ctx.strokeStyle = 'rgba(139,38,53,0.24)';
          ctx.beginPath(); ctx.moveTo(W * 0.09, 0); ctx.lineTo(W * 0.09, H); ctx.stroke();
          const drawCard = (cx, cy, ang, col) => {
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
            ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d6cfc2'; ctx.lineWidth = 1.2;
            ctx.fillRect(-24, -15, 48, 30); ctx.strokeRect(-24, -15, 48, 30);
            ctx.fillStyle = col; ctx.fillRect(-24, -15, 48, 4);
            ctx.fillStyle = 'rgba(26,34,48,0.22)'; ctx.fillRect(-17, -4, 30, 2); ctx.fillRect(-17, 2, 22, 2);
            ctx.restore();
          };
          drawCard(W * 0.14, H * 0.34 + Math.sin(t * 1.1) * 3, -0.09, '#8b2635');
          drawCard(W * 0.87, H * 0.64 + Math.cos(t * 1.1) * 3, 0.08, '#1e3a5f');
          ctx.strokeStyle = 'rgba(154,107,32,0.45)'; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(W * 0.12, H * 0.84); ctx.lineTo(W * 0.88, H * 0.84); ctx.stroke();
          [0.18, 0.38, 0.62, 0.82].forEach((u, i) => {
            ctx.fillStyle = i % 2 === 0 ? '#8b2635' : '#1e3a5f';
            ctx.beginPath(); ctx.arc(W * u, H * 0.84, 3.6, 0, Math.PI * 2); ctx.fill();
          });
        } else if (motif === 'origami') {
          ctx.strokeStyle = 'rgba(138,115,86,0.14)'; ctx.setLineDash([4, 5]);
          ctx.beginPath(); ctx.moveTo(W * 0.5, 0); ctx.lineTo(W * 0.5, H); ctx.moveTo(0, H * 0.5); ctx.lineTo(W, H * 0.5); ctx.stroke();
          ctx.setLineDash([]);
          const drawCrane = (cx, cy, dir) => {
            const flap = Math.sin(t * 2.6 + dir) * 9;
            ctx.save(); ctx.translate(cx, cy + Math.sin(t * 1.5 + dir) * 4); ctx.scale(dir, 1);
            ctx.fillStyle = '#c84b31'; ctx.beginPath(); ctx.moveTo(-22, 2); ctx.lineTo(0, -8); ctx.lineTo(20, 4); ctx.lineTo(0, 12); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#e06342'; ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-26, -20 + flap); ctx.lineTo(8, -4); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#b13a22'; ctx.beginPath(); ctx.moveTo(6, -2); ctx.lineTo(24, -16 - flap * 0.6); ctx.lineTo(14, 4); ctx.closePath(); ctx.fill();
            ctx.restore();
          };
          drawCrane(W * 0.14, H * 0.48, 1);
          drawCrane(W * 0.86, H * 0.48, -1);
        } else if (motif === 'campus') {
          ctx.fillStyle = '#58a7c7';
          ctx.beginPath(); ctx.ellipse(W * 0.82, H * 0.65, W * 0.13, H * 0.22, -0.2, 0, Math.PI * 2); ctx.fill();
          const bldg = (x, y, s) => {
            ctx.fillStyle = '#e5dfd2'; ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x, y + s * 0.5); ctx.lineTo(x, y + s * 1.1); ctx.lineTo(x - s, y + s * 0.6); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#c4bcb0'; ctx.beginPath(); ctx.moveTo(x + s, y); ctx.lineTo(x, y + s * 0.5); ctx.lineTo(x, y + s * 1.1); ctx.lineTo(x + s, y + s * 0.6); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#fcfaf5'; ctx.beginPath(); ctx.moveTo(x, y - s * 0.5); ctx.lineTo(x + s, y); ctx.lineTo(x, y + s * 0.5); ctx.lineTo(x - s, y); ctx.closePath(); ctx.fill();
          };
          bldg(W * 0.13, H * 0.42, 22); bldg(W * 0.22, H * 0.68, 16); bldg(W * 0.86, H * 0.30, 22);
        } else if (motif === 'type') {
          ctx.font = 'italic 600 18px Georgia, serif';
          ctx.textAlign = 'center';
          const chars = ['t', 'y', 'p', 'e', 'f', 'a', 'l', 'g', 's', 'k'];
          for (let i = 0; i < 10; i++) {
            const side = i < 5 ? 0.06 + i * 0.045 : 0.76 + (i - 5) * 0.045;
            const fy = ((t * (18 + (i % 3) * 8) + hash(i * 19) * H) % (H + 26)) - 12;
            ctx.fillStyle = `rgba(92,70,46,${0.22 + (i % 3) * 0.1})`;
            ctx.fillText(chars[i], W * side, fy);
          }
        } else if (motif === 'village') {
          ctx.strokeStyle = 'rgba(138,118,86,0.28)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(0, H * 0.68); ctx.quadraticCurveTo(W * 0.25, H * 0.56, W * 0.5, H * 0.66); ctx.quadraticCurveTo(W * 0.78, H * 0.74, W, H * 0.58); ctx.stroke();
          [[0.12, 0.34, '#c46b4a'], [0.22, 0.72, '#8b9d77'], [0.82, 0.32, '#c46b4a'], [0.89, 0.68, '#7a9267']].forEach(([ux, uy, col], i) => {
            const cx = W * ux, cy = H * uy;
            if (i % 2 === 0) {
              ctx.fillStyle = '#e7dfd0'; ctx.fillRect(cx - 10, cy - 4, 20, 14);
              ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(cx - 13, cy - 4); ctx.lineTo(cx, cy - 15); ctx.lineTo(cx + 13, cy - 4); ctx.closePath(); ctx.fill();
            } else {
              ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
            }
          });
          for (let i = 0; i < 4; i++) {
            const vx = (W * (0.1 + i * 0.26) + Math.sin(t * 0.7 + i * 2) * 26);
            const vy = H * 0.64 + Math.cos(t * 1.1 + i) * 6;
            ctx.fillStyle = i % 2 === 0 ? '#2f5d50' : '#b85c38';
            ctx.beginPath(); ctx.arc(vx, vy, 3.6, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          // Gallery calm framed canvases on flanks
          ctx.strokeStyle = `${rim}26`; ctx.lineWidth = 1.2;
          for (let i = 0; i < 6; i++) {
            const fx = W * (i < 3 ? 0.08 + i * 0.07 : 0.78 + (i - 3) * 0.07);
            const fy = H * (0.28 + (i % 2) * 0.36) + Math.sin(t * 1.2 + i) * 3;
            ctx.fillStyle = '#ffffff'; ctx.fillRect(fx - 14, fy - 12, 28, 24);
            ctx.strokeRect(fx - 14, fy - 12, 28, 24);
            ctx.fillStyle = i % 2 === 0 ? `${rim}55` : `${acc2}55`;
            ctx.fillRect(fx - 9, fy - 7, 18, 14);
          }
        }
        break;
      }

      case 'photo-mosaic': {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        if (motif === 'zoom') {
          // Maggieception: infinite nested zooming frames diving into the center!
          const cx = W * 0.5, cy = H * 0.5;
          const rings = 7;
          for (let i = 0; i < rings; i++) {
            const p = ((t * 0.32 + i / rings) % 1);
            const scale = Math.pow(p, 2.1);
            const rw = W * 0.96 * scale, rh = H * 0.92 * scale;
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate((1 - p) * 0.18 * (i % 2 === 0 ? 1 : -1));
            ctx.strokeStyle = i % 2 === 0 ? `rgba(242,184,128,${0.7 * (1 - p * 0.6)})` : `rgba(200,125,75,${0.55 * (1 - p * 0.5)})`;
            ctx.lineWidth = 1.5 + scale * 2;
            ctx.strokeRect(-rw / 2, -rh / 2, rw, rh);
            ctx.restore();
          }
        } else {
          // Warm mosaic / booster sparkle / scrapbook paper tiles on flanks
          const cols = site.light ? [`${rim}28`, `${acc2}22`, 'rgba(0,0,0,0.06)'] : [`${rim}38`, `${acc2}24`, 'rgba(255,255,255,0.08)'];
          for (let i = 0; i < 16; i++) {
            const side = i < 8 ? 0 : 1;
            const x = side === 0 ? W * (0.04 + (i % 4) * 0.065) : W * (0.74 + (i % 4) * 0.065);
            const y = H * (0.18 + Math.floor((i % 8) / 4) * 0.44) + Math.sin(t * 1.1 + i) * 3;
            ctx.fillStyle = cols[i % cols.length];
            ctx.beginPath(); ctx.roundRect(x, y, 20, 24, 3); ctx.fill();
          }
        }
        break;
      }

      case 'studio-wave': {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        if (motif === 'radar') {
          // AerialScout: satellite parcel grid + sweeping cyan drone vision beam + green detection boxes
          ctx.strokeStyle = 'rgba(56,189,248,0.10)'; ctx.lineWidth = 1;
          for (let x = 20; x < W; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
          for (let y = 18; y < H; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
          const scanX = ((t * 85) % (W + 120)) - 60;
          const sg = ctx.createLinearGradient(scanX - 50, 0, scanX + 12, 0);
          sg.addColorStop(0, 'rgba(56,189,248,0)');
          sg.addColorStop(0.85, 'rgba(56,189,248,0.22)');
          sg.addColorStop(1, 'rgba(56,189,248,0.55)');
          ctx.fillStyle = sg; ctx.fillRect(scanX - 50, 0, 62, H);
          const boxes = [[0.11, 0.28, 34, 24], [0.20, 0.62, 28, 20], [0.80, 0.30, 32, 22], [0.86, 0.66, 30, 22]];
          boxes.forEach(([ux, uy, bw, bh]) => {
            const bx = W * ux, by = H * uy;
            const lit = Math.abs(scanX - bx) < 70;
            ctx.strokeStyle = lit ? '#4ade80' : 'rgba(56,189,248,0.45)';
            ctx.lineWidth = lit ? 2 : 1.2;
            ctx.strokeRect(bx - bw / 2, by - bh / 2, bw, bh);
          });
        } else {
          // Waveform / Channels equalizer / Cinema / Shaders glowing bars & sine wave
          const bars = 26;
          const bw = W / bars;
          for (let i = 0; i < bars; i++) {
            const amp = 0.22 + 0.68 * Math.abs(Math.sin(t * 2.1 + i * 0.45));
            const bh = amp * H * 0.65;
            ctx.fillStyle = i % 3 === 0 ? `${rim}44` : `${acc2}2e`;
            ctx.fillRect(i * bw + 3, (H - bh) * 0.5, Math.max(3, bw - 6), bh);
          }
          ctx.strokeStyle = rim; ctx.lineWidth = 2.2; ctx.beginPath();
          for (let x = 0; x <= W; x += 4) {
            const y = H * 0.5 + Math.sin(x * 0.03 + t * 2.8) * Math.sin((x / W) * Math.PI) * H * 0.26;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        break;
      }

      case 'cosmic-lab': {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        if (motif === 'tunnel') {
          // Perspective: nested receding corridor frames
          for (let i = 1; i <= 7; i++) {
            const s = Math.pow(((i + (t * 0.5) % 1) / 8), 1.5);
            ctx.strokeStyle = `rgba(232,199,131,${0.12 + s * 0.35})`;
            ctx.lineWidth = 1.2;
            ctx.strokeRect(W * (0.5 - s * 0.48), H * (0.5 - s * 0.46), W * s * 0.96, H * s * 0.92);
          }
        } else if (motif === 'terrain') {
          // Smooth contour bands
          for (let l = 0; l < 4; l++) {
            ctx.fillStyle = ['#78b863', '#5c8f4c', '#4a7a5c', '#5596c7'][l];
            ctx.beginPath(); ctx.moveTo(0, H);
            for (let x = 0; x <= W; x += 8) {
              const y = H * (0.34 + l * 0.16) + Math.sin(x * 0.015 + l * 1.4 + t * 0.5) * 14;
              ctx.lineTo(x, y);
            }
            ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
          }
        } else {
          // Planets / Sorcery: subtle orbital rings & glowing flank orbs
          ctx.strokeStyle = `${rim}33`; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(W * 0.5, H * 0.5, H * 0.44, 0, Math.PI * 2); ctx.stroke();
          const orbs = [[0.14, 0.36, 16, rim], [0.20, 0.72, 10, acc2], [0.84, 0.34, 14, acc2], [0.88, 0.70, 11, rim]];
          orbs.forEach(([ux, uy, rad, col], i) => {
            const ox = W * ux + Math.sin(t * 0.9 + i * 1.6) * 5;
            const oy = H * uy + Math.cos(t * 1.1 + i * 1.3) * 5;
            ctx.fillStyle = col; ctx.beginPath(); ctx.arc(ox, oy, rad, 0, Math.PI * 2); ctx.fill();
          });
        }
        break;
      }

      default:
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
    }
  }

  /* ------------------------------------------------------------------------
     Viewport-Aware Animation Loop (Zero Layout Thrashing, Lazy Canvas Init)
     ------------------------------------------------------------------------ */
  const entries = [];
  const byEl = new Map();
  let rafId = null;
  let observer = null;
  let resizeObs = null;
  let visibleCount = 0;
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function sizeCanvas(entry, rect) {
    if (entry.pixel) {
      const w = entry.featured ? 320 : 160;
      const h = entry.featured ? 80 : 60;
      if (entry.canvas.width !== w || entry.canvas.height !== h) {
        entry.canvas.width = w;
        entry.canvas.height = h;
      }
      entry.sized = true;
      return;
    }
    const r = rect || entry.canvas.getBoundingClientRect();
    if (!r || (!r.width && !r.height)) return;
    const maxW = entry.featured ? 1080 : 480;
    const maxH = entry.featured ? 260 : 200;
    const w = Math.max(240, Math.min(maxW, Math.round(r.width)));
    const h = Math.max(96, Math.min(maxH, Math.round(r.height)));
    if (entry.canvas.width !== w || entry.canvas.height !== h) {
      entry.canvas.width = w;
      entry.canvas.height = h;
    }
    entry.sized = true;
  }

  function startLoop() {
    if (reducedMotion || rafId || visibleCount <= 0 || document.hidden) return;
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (!rafId) return;
    cancelAnimationFrame(rafId);
    rafId = null;
  }

  function ensureObservers() {
    if (!observer && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (list) => {
          const nowSec = performance.now() * 0.001;
          for (const item of list) {
            const e = byEl.get(item.target);
            if (!e) continue;
            const next = item.isIntersecting;
            if (next === e.visible) continue;
            e.visible = next;
            visibleCount += next ? 1 : -1;
            if (next) {
              if (!e.sized) sizeCanvas(e);
              if (!e.painted) {
                paintScene(e.canvas, e.site, reducedMotion ? 1.2 : nowSec);
                e.painted = true;
              }
            }
          }
          if (visibleCount > 0) startLoop();
          else stopLoop();
        },
        { rootMargin: '160px 0px' }
      );
    }
    if (!resizeObs && 'ResizeObserver' in window) {
      resizeObs = new ResizeObserver((list) => {
        const nowSec = performance.now() * 0.001;
        for (const item of list) {
          const e = byEl.get(item.target);
          if (!e || e.pixel || !e.visible) continue;
          sizeCanvas(e, item.contentRect);
          paintScene(e.canvas, e.site, reducedMotion ? 1.2 : nowSec);
          e.painted = true;
        }
      });
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopLoop();
    else startLoop();
  });

  function tick(now) {
    rafId = null;
    if (reducedMotion || document.hidden || visibleCount <= 0) return;
    const t = now * 0.001;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      if (!e.visible) continue;
      if (!e.sized) sizeCanvas(e);
      paintScene(e.canvas, e.site, t);
      e.painted = true;
    }
    rafId = requestAnimationFrame(tick);
  }

  function reset() {
    stopLoop();
    if (observer) { observer.disconnect(); observer = null; }
    if (resizeObs) { resizeObs.disconnect(); resizeObs = null; }
    entries.length = 0;
    byEl.clear();
    visibleCount = 0;
  }

  function register(el, canvas, site, assetBase = '') {
    ensureObservers();
    if (site.scene === 'atlas') ensureEarthTexture(assetBase);
    const hasIO = !!observer;
    const entry = {
      el,
      canvas,
      site,
      pixel: !!site.pixel,
      featured: !!site.featured,
      visible: !hasIO,
      sized: false,
      painted: false,
    };
    entries.push(entry);
    byEl.set(el, entry);
    if (hasIO) {
      observer.observe(el);
      if (resizeObs && !entry.pixel) resizeObs.observe(el);
    } else {
      visibleCount++;
      sizeCanvas(entry);
      paintScene(canvas, site, 1.2);
      entry.painted = true;
      startLoop();
    }
  }

  return { buildCrackGeometry, buildTitleHTML, buildPopoutsHTML, register, reset };
})();
