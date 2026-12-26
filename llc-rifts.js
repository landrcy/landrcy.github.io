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
    W: [7, 119, 99, 99, 99, 107, 107, 127, 54, 0],
    '.': [2, 0, 0, 0, 0, 0, 0, 3, 3, 0],
    A: [7, 28, 54, 99, 99, 127, 99, 99, 119, 0],
    M: [7, 119, 127, 107, 107, 99, 99, 99, 119, 0],
  };

  function wamSVG(str) {
    let x = 0;
    let d = '';
    for (const ch of str) {
      const gl = WG[ch];
      if (!gl) { x += 4; continue; }
      for (let r = 0; r < 9; r++) {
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
    return `<svg class="title-wam-svg" viewBox="0 0 ${x} 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="#781826" transform="translate(1 1)" d="${d}"/><path fill="#ffffff" d="${d}"/></svg>`;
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
      /* ---- Bespoke Game & Project Icons ---- */
      case 'dissect-3d':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="8.5" fill="#0d1017" stroke="#e5a93b" stroke-width="1.6"/><polygon points="18,6.5 27.5,11.8 18,17.1 8.5,11.8" fill="rgba(246,199,104,0.2)" stroke="#f6c768" stroke-width="1.4" stroke-linejoin="round"/><polyline points="9.5,18.2 18,23 26.5,18.2" fill="none" stroke="#e53935" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><polyline points="10.5,24.2 18,28.4 25.5,24.2" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="18" cy="11.8" r="2.1" fill="#e5a93b"/></svg>`;
      case 'culture-ribbon':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="9" fill="#f8f6f1" stroke="#181715" stroke-width="1.6"/><path d="M18 7 C26 11 10 17 18 22 C26 27 12 29 18 31" fill="none" stroke="#181715" stroke-width="2.1" stroke-linecap="round"/><circle cx="18" cy="22" r="3.4" fill="#b84a27" stroke="#f8f6f1" stroke-width="1.3"/><circle cx="18" cy="11.5" r="2" fill="#f8f6f1" stroke="#181715" stroke-width="1.4"/></svg>`;
      case 'ffc-crest':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="8" fill="#111827" stroke="#f59e0b" stroke-width="1.8"/><text x="18" y="22.5" text-anchor="middle" font-family="Georgia,serif" font-size="12.5" font-weight="700" fill="#fde68a">FFC</text></svg>`;
      case 'ffc-fish':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><circle cx="18" cy="18" r="14" fill="#082f49" stroke="#38bdf8" stroke-width="1.6"/><path d="M10 18 C13 12 21 12 25 18 C21 24 13 24 10 18 Z" fill="#22d3ee"/><polygon points="24,18 30,13 30,23" fill="#0ea5e9"/><circle cx="14.5" cy="17" r="1.5" fill="#082f49"/></svg>`;
      case 'ffc-stickman':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="8" fill="#18181b" stroke="#f43f5e" stroke-width="1.6"/><circle cx="18" cy="10" r="3.2" fill="#fff"/><path d="M18 13.5 V22 M12 16.5 L18 15 L25 18 M18 22 L12.5 29 M18 22 L24 28.5" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      case 'ffc-mango':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><path d="M21 7 C27 9 29 17 25 24 C21 30 13 31 10 27 C7 23 10 16 14 11 C16 8.5 18.5 6.5 21 7 Z" fill="#f59e0b" stroke="#b45309" stroke-width="1.5"/><path d="M20 7 C22 4 26 4 27 6 C25 7.5 22 8 20 7 Z" fill="#22c55e"/><ellipse cx="17" cy="16" rx="2.5" ry="4.5" transform="rotate(24 17 16)" fill="#fde047" opacity="0.7"/></svg>`;
      case 'ffc-sprout':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><circle cx="18" cy="18" r="14" fill="#14532d" stroke="#4ade80" stroke-width="1.6"/><path d="M18 28 V15" stroke="#86efac" stroke-width="2.4" stroke-linecap="round"/><path d="M18 18 C11 18 9 12 14 10 C17 9 18 13 18 18 Z" fill="#4ade80"/><path d="M18 16 C25 15 27 9 22 8 C19 7.5 18 11.5 18 16 Z" fill="#22c55e"/></svg>`;
      case 'ffc-sword':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><circle cx="18" cy="18" r="14" fill="#1e1b4b" stroke="#818cf8" stroke-width="1.6"/><path d="M11 25 L25 11 M13 19 L17 23" stroke="#e0e7ff" stroke-width="2.6" stroke-linecap="round"/><circle cx="25" cy="11" r="2.2" fill="#facc15"/></svg>`;
      case 'ffc-spire':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="8" fill="#1c1117" stroke="#e11d48" stroke-width="1.6"/><polygon points="18,6 25,29 11,29" fill="#fb7185" opacity="0.28"/><path d="M18 7 L23 28 H13 Z" fill="none" stroke="#fda4af" stroke-width="1.8" stroke-linejoin="round"/><circle cx="18" cy="17" r="2.2" fill="#fde047"/></svg>`;
      case 'ffc-pc':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="5" y="6" width="26" height="19" rx="3" fill="#e5e7eb" stroke="#374151" stroke-width="1.8"/><rect x="8" y="9" width="20" height="12" rx="1.5" fill="#1e3a8a"/><path d="M13 28 H23 M18 25 V28" stroke="#374151" stroke-width="2.2" stroke-linecap="round"/><circle cx="14" cy="15" r="1.5" fill="#60a5fa"/><rect x="18" y="13.5" width="7" height="3" rx="1" fill="#93c5fd"/></svg>`;
      case 'ffc-town':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="8" fill="#ecfdf5" stroke="#10b981" stroke-width="1.6"/><polygon points="18,8 28,17 8,17" fill="#ef4444"/><rect x="11" y="17" width="14" height="11" fill="#fde68a" stroke="#92400e" stroke-width="1.3"/><rect x="16" y="21" width="4" height="7" fill="#92400e"/></svg>`;
      case 'ffc-sticky':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><path d="M7 6 H29 V23 L22 30 H7 Z" fill="#fef08a" stroke="#ca8a04" stroke-width="1.6" stroke-linejoin="round"/><path d="M22 30 V23 H29" fill="#fde047" stroke="#ca8a04" stroke-width="1.4"/><line x1="11" y1="13" x2="24" y2="13" stroke="#854d0e" stroke-width="1.8" stroke-linecap="round"/><line x1="11" y1="18" x2="20" y2="18" stroke="#854d0e" stroke-width="1.8" stroke-linecap="round"/></svg>`;
      case 'ffc-blackhole':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><circle cx="18" cy="18" r="14" fill="#09090b"/><ellipse cx="18" cy="18" rx="13" ry="4.5" transform="rotate(-18 18 18)" fill="none" stroke="#f97316" stroke-width="2.4"/><circle cx="18" cy="18" r="6" fill="#000" stroke="#fde047" stroke-width="1.5"/></svg>`;
      case 'ffc-plinko':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="8" fill="#0f172a" stroke="#38bdf8" stroke-width="1.6"/><circle cx="18" cy="10" r="2.6" fill="#f43f5e"/><circle cx="13" cy="17" r="1.8" fill="#e2e8f0"/><circle cx="23" cy="17" r="1.8" fill="#e2e8f0"/><circle cx="10" cy="24" r="1.8" fill="#e2e8f0"/><circle cx="18" cy="24" r="1.8" fill="#e2e8f0"/><circle cx="26" cy="24" r="1.8" fill="#e2e8f0"/></svg>`;
      case 'ffc-wave':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="8" fill="#090b16" stroke="#22d3ee" stroke-width="1.6"/><polyline points="6,23 13,12 20,24 27,13 31,18" fill="none" stroke="#22d3ee" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><polygon points="27,13 31,15 28,19" fill="#fde047"/></svg>`;
      case 'ffc-robot':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="7" y="10" width="22" height="19" rx="5" fill="#e2e8f0" stroke="#334155" stroke-width="1.8"/><line x1="18" y1="10" x2="18" y2="5" stroke="#334155" stroke-width="2"/><circle cx="18" cy="4.5" r="2" fill="#ef4444"/><circle cx="14" cy="18" r="2.2" fill="#0ea5e9"/><circle cx="22" cy="18" r="2.2" fill="#0ea5e9"/><line x1="13" y1="24" x2="23" y2="24" stroke="#334155" stroke-width="2" stroke-linecap="round"/></svg>`;
      case 'ffc-heart':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="8" fill="#09090b" stroke="#ef4444" stroke-width="1.6"/><path d="M18 27 C18 27 8 20.5 8 13.8 C8 10.5 10.6 8.5 13.4 8.5 C15.4 8.5 17 9.7 18 11.4 C19 9.7 20.6 8.5 22.6 8.5 C25.4 8.5 28 10.5 28 13.8 C28 20.5 18 27 18 27 Z" fill="#ef4444"/></svg>`;
      case 'ffc-globe':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><circle cx="18" cy="18" r="13" fill="#0f766e" stroke="#5eead4" stroke-width="1.6"/><ellipse cx="18" cy="18" rx="6.5" ry="13" fill="none" stroke="#99f6e4" stroke-width="1.4"/><line x1="5" y1="18" x2="31" y2="18" stroke="#99f6e4" stroke-width="1.4"/></svg>`;
      case 'ffc-terminal':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="5" width="30" height="26" rx="6" fill="#09090b" stroke="#22c55e" stroke-width="1.6"/><polyline points="10,14 15,18 10,22" fill="none" stroke="#4ade80" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><line x1="18" y1="22" x2="26" y2="22" stroke="#4ade80" stroke-width="2.2" stroke-linecap="round"/></svg>`;
      case 'cowboy-obby':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><path d="M5 12 Q18 16 31 12 Q28 9 24 10 L22 4 Q18 2 14 4 L12 10 Q8 9 5 12 Z" fill="#a87951" stroke="#3b2412" stroke-width="1.5" stroke-linejoin="round"/><rect x="12" y="9" width="12" height="2.4" fill="#5e3a1f"/><rect x="10" y="13" width="16" height="14" rx="1.5" fill="#3a3a3a" stroke="#181818" stroke-width="1.6"/><circle cx="15" cy="18.5" r="2.7" fill="#fff"/><circle cx="21" cy="18.5" r="2.7" fill="#fff"/><circle cx="15.8" cy="18" r="1.3" fill="#111"/><circle cx="21.8" cy="18" r="1.3" fill="#111"/><path d="M10 19 L5 18 L3 26" fill="none" stroke="#3a3a3a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 19 L31 18 L33 26" fill="none" stroke="#3a3a3a" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M1 26 H6 V30 H1 Z" fill="#9c6b43"/><path d="M30 26 H35 V30 H30 Z" fill="#9c6b43"/></svg>`;
      case 'alembic-flask':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><path d="M14 5 H22 V13 L29 27 C30 29 28 31 25 31 H11 C8 31 6 29 7 27 L14 13 Z" fill="#1e1726" stroke="#e8c678" stroke-width="2"/><path d="M10 22 H26 L28 28 C28.5 29.5 27 30 25 30 H11 C9 30 7.5 29.5 8 28 Z" fill="#ea7835"/><circle cx="16" cy="26" r="2" fill="#fde047"/><circle cx="21" cy="24" r="1.5" fill="#69cfa3"/><rect x="12.5" y="3" width="11" height="3" rx="1.2" fill="#e8c678"/></svg>`;
      case 'rng-aura':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><circle cx="18" cy="18" r="14" fill="#14111a" stroke="#facc15" stroke-width="1.8"/><path d="M18 4 L21.5 14.5 L32 18 L21.5 21.5 L18 32 L14.5 21.5 L4 18 L14.5 14.5 Z" fill="#facc15"/><path d="M18 9 L20 16 L27 18 L20 20 L18 27 L16 20 L9 18 L16 16 Z" fill="#ffffff"/></svg>`;
      case 'nexus-maze':
        return `<svg viewBox="0 0 36 36" width="30" height="30" shape-rendering="crispEdges"><rect x="3" y="3" width="30" height="30" fill="#130f1a" stroke="#f2be5c" stroke-width="2"/><polygon points="14,18 32,7 32,29" fill="rgba(56,216,240,0.32)"/><rect x="8" y="13" width="10" height="10" fill="#46c864"/><rect x="16" y="16" width="7" height="4" fill="#2d9448"/><rect x="25" y="14" width="5" height="6" fill="#ef4444"/><rect x="25" y="16" width="5" height="2" fill="#ffffff"/></svg>`;
      case 'landry-phone':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="9" fill="#ffffff" stroke="#1e1b4b" stroke-width="2.2"/><path d="M11 25 C11 15 16 10 25 10" fill="none" stroke="#4f46e5" stroke-width="4.5" stroke-linecap="round"/><circle cx="24" cy="23" r="4.5" fill="#22d3ee" stroke="#1e1b4b" stroke-width="1.8"/><path d="M19 18 L22 21" stroke="#facc15" stroke-width="3" stroke-linecap="round"/></svg>`;
      case 'bulwark-shield':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><circle cx="18" cy="18" r="14" fill="#0d0c1e" stroke="#2f3257" stroke-width="1.6"/><circle cx="18" cy="18" r="6" fill="#f4b242"/><circle cx="17" cy="17" r="2.8" fill="#fef08a"/><path d="M8 21 A11 11 0 0 0 24 27.5" fill="none" stroke="#55b096" stroke-width="3.6" stroke-linecap="round"/><path d="M9 21 A10 10 0 0 0 23 26.8" fill="none" stroke="#a7f3d0" stroke-width="1.4" stroke-linecap="round"/></svg>`;
      case 'nexus-tank':
        return `<svg viewBox="0 0 36 36" width="30" height="30" shape-rendering="crispEdges"><rect x="4" y="10" width="16" height="16" fill="#2d9448"/><rect x="6" y="12" width="12" height="12" fill="#46c864"/><rect x="14" y="16" width="12" height="4" fill="#86efac"/><polygon points="28,11 33,18 28,25 23,18" fill="#38d8f0"/><polygon points="28,14 31,18 28,22 25,18" fill="#e0fbff"/></svg>`;
      case 'toybox-pot':
        return `<svg viewBox="0 0 36 36" width="30" height="30" shape-rendering="crispEdges"><rect x="11" y="9" width="14" height="4" fill="#d97745"/><rect x="9" y="13" width="18" height="14" fill="#b4532a"/><rect x="11" y="27" width="14" height="3" fill="#7c361a"/><rect x="12" y="15" width="4" height="8" fill="#f59e6c"/><rect x="24" y="6" width="4" height="4" fill="#facc15"/><rect x="20" y="4" width="3" height="3" fill="#f97316"/></svg>`;
      case 'battle-guys':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><circle cx="11" cy="14" r="5" fill="#3b82f6"/><rect x="8" y="18" width="6" height="9" rx="3" fill="#3b82f6"/><circle cx="13" cy="13" r="1.8" fill="#fff"/><circle cx="13.6" cy="13" r="0.9" fill="#111"/><polygon points="15.5,14 19,15 15.5,16" fill="#f59e0b"/><circle cx="25" cy="14" r="5" fill="#ef4444"/><rect x="22" y="18" width="6" height="9" rx="3" fill="#ef4444"/><circle cx="23" cy="13" r="1.8" fill="#fff"/><circle cx="22.4" cy="13" r="0.9" fill="#111"/><polygon points="20.5,14 17,15 20.5,16" fill="#f59e0b"/></svg>`;
      /* ---- 20 Custom Offline Arcade Icons ---- */
      case 'oa-slime':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><path d="M18 4 C26 4 31 11 31 19 C31 27 26 32 18 32 C10 32 5 27 5 19 C5 11 10 4 18 4 Z" fill="#10b981"/><ellipse cx="14" cy="12" rx="5.5" ry="2.8" transform="rotate(-24 14 12)" fill="#a7f3d0" opacity="0.88"/><circle cx="23" cy="22" r="2.2" fill="#fef08a"/><circle cx="14" cy="24" r="1.7" fill="#fef08a"/><circle cx="20" cy="17" r="1.5" fill="#fde047"/></svg>`;
      case 'oa-knife':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="4" y="23" width="28" height="3" rx="1" fill="#f43f5e"/><rect x="4" y="26" width="28" height="3" rx="1" fill="#facc15"/><rect x="4" y="29" width="28" height="3" rx="1" fill="#38bdf8"/><path d="M10 21 L25 5 L30 9 L19 22 Z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1"/><path d="M25 5 L31 1 L34 4 L30 9 Z" fill="#334155"/></svg>`;
      case 'oa-rhythm':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="4" width="6" height="28" rx="2" fill="#1e293b"/><rect x="11" y="4" width="6" height="28" rx="2" fill="#38bdf8"/><rect x="19" y="4" width="6" height="28" rx="2" fill="#1e293b"/><rect x="27" y="4" width="6" height="28" rx="2" fill="#f472b6"/><rect x="11" y="16" width="6" height="12" rx="2" fill="#ffffff" opacity="0.85"/><path d="M19 24 V10 L29 8 V19" fill="none" stroke="#fde047" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="17" cy="24" r="3" fill="#fde047"/><circle cx="27" cy="19" r="3" fill="#fde047"/></svg>`;
      case 'oa-popit':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="8" fill="#1e1b2e" stroke="#f472b6" stroke-width="1.8"/><circle cx="12" cy="12" r="5" fill="#f43f5e"/><circle cx="10.8" cy="10.6" r="1.6" fill="#fff" opacity="0.65"/><circle cx="24" cy="12" r="5" fill="#facc15"/><circle cx="22.8" cy="10.6" r="1.6" fill="#fff" opacity="0.65"/><circle cx="12" cy="24" r="5" fill="#4ade80"/><circle cx="10.8" cy="22.6" r="1.6" fill="#fff" opacity="0.65"/><circle cx="24" cy="24" r="5" fill="#38bdf8"/><circle cx="24" cy="24" r="3.2" fill="#0284c7"/></svg>`;
      case 'oa-soap':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="5" y="13" width="22" height="18" rx="5" fill="#c084fc" stroke="#9333ea" stroke-width="1.6"/><line x1="5" y1="19" x2="27" y2="19" stroke="#f3e8ff" stroke-width="1.2" opacity="0.7"/><line x1="5" y1="25" x2="27" y2="25" stroke="#f3e8ff" stroke-width="1.2" opacity="0.7"/><path d="M22 14 C25 7 31 6 31 11 C31 14 27 14 27 11" fill="none" stroke="#f472b6" stroke-width="2.6" stroke-linecap="round"/></svg>`;
      case 'oa-alchemy':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><path d="M14 5 H22 V12 L29 27 C30 29 28 32 25 32 H11 C8 32 6 29 7 27 L14 12 Z" fill="#1e293b" stroke="#eab308" stroke-width="2"/><path d="M10.5 22 H25.5 L28 28 C28.4 29.5 27 30.5 25 30.5 H11 C9 30.5 7.6 29.5 8 28 Z" fill="#f97316"/><circle cx="16" cy="26" r="2" fill="#fde047"/><circle cx="21" cy="24" r="1.4" fill="#fde047"/><rect x="13" y="3" width="10" height="3" rx="1.2" fill="#eab308"/></svg>`;
      case 'oa-stack':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="4" y="25" width="28" height="6" rx="2" fill="#f43f5e"/><rect x="7" y="17" width="22" height="6" rx="2" fill="#fb923c"/><rect x="10" y="9" width="16" height="6" rx="2" fill="#facc15"/><rect x="13" y="3" width="10" height="4.5" rx="1.5" fill="#fde047"/></svg>`;
      case 'oa-katana':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><circle cx="18" cy="18" r="11" fill="#f43f5e"/><path d="M18 7 A11 11 0 0 1 29 18 L18 18 Z" fill="#fb923c"/><line x1="4" y1="31" x2="32" y2="5" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/><line x1="4" y1="31" x2="32" y2="5" stroke="#22d3ee" stroke-width="1.6" stroke-linecap="round"/></svg>`;
      case 'oa-orbit':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><circle cx="18" cy="18" r="12" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="3.2"/><path d="M18 6 A12 12 0 0 1 29.5 14.5" fill="none" stroke="#facc15" stroke-width="4.2" stroke-linecap="round"/><circle cx="26" cy="9" r="3.6" fill="#ffffff"/><circle cx="18" cy="18" r="3.5" fill="#38bdf8"/></svg>`;
      case 'oa-colorwheel':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><path d="M18 5 A13 13 0 0 1 31 18" fill="none" stroke="#f43f5e" stroke-width="5" stroke-linecap="round"/><path d="M31 18 A13 13 0 0 1 18 31" fill="none" stroke="#facc15" stroke-width="5" stroke-linecap="round"/><path d="M18 31 A13 13 0 0 1 5 18" fill="none" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/><path d="M5 18 A13 13 0 0 1 18 5" fill="none" stroke="#a855f7" stroke-width="5" stroke-linecap="round"/><circle cx="18" cy="18" r="4" fill="#ffffff"/></svg>`;
      case 'oa-starburst':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><path d="M18 2 L22 14 L34 18 L22 22 L18 34 L14 22 L2 18 L14 14 Z" fill="#facc15"/><path d="M18 8 L20.5 15.5 L28 18 L20.5 20.5 L18 28 L15.5 20.5 L8 18 L15.5 15.5 Z" fill="#ffffff"/></svg>`;
      case 'oa-keycap':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="4" y="5" width="28" height="26" rx="6" fill="#0ea5e9" stroke="#7dd3fc" stroke-width="1.8"/><rect x="7" y="7" width="22" height="20" rx="4" fill="#0f172a"/><text x="18" y="22" text-anchor="middle" font-family="ui-monospace,monospace" font-size="14" font-weight="800" fill="#fde047">A</text></svg>`;
      case 'oa-snake':
        return `<svg viewBox="0 0 36 36" width="30" height="30" shape-rendering="crispEdges"><rect x="6" y="24" width="18" height="6" fill="#16a34a"/><rect x="18" y="14" width="6" height="10" fill="#22c55e"/><rect x="8" y="14" width="16" height="6" fill="#4ade80"/><rect x="8" y="6" width="6" height="8" fill="#86efac"/><rect x="10" y="8" width="2" height="2" fill="#052e16"/><rect x="24" y="6" width="6" height="6" fill="#f43f5e"/></svg>`;
      case 'oa-bricks':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="4" y="5" width="13" height="5" rx="1.5" fill="#f43f5e"/><rect x="19" y="5" width="13" height="5" rx="1.5" fill="#fb923c"/><rect x="4" y="12" width="13" height="5" rx="1.5" fill="#facc15"/><rect x="19" y="12" width="13" height="5" rx="1.5" fill="#38bdf8"/><circle cx="22" cy="22" r="3" fill="#ffffff"/><rect x="9" y="28" width="18" height="4" rx="2" fill="#e2e8f0"/></svg>`;
      case 'oa-wings':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><path d="M5 18 C8 9 16 11 18 16 C20 11 28 9 31 18 C27 21 22 20 18 24 C14 20 9 21 5 18 Z" fill="#818cf8"/><circle cx="18" cy="18" r="5.5" fill="#ffffff"/><circle cx="19.8" cy="17" r="1.8" fill="#1e1b4b"/></svg>`;
      case 'oa-2048':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="3" y="3" width="30" height="30" rx="7" fill="#eab308"/><text x="18" y="22.5" text-anchor="middle" font-family="Inter,sans-serif" font-size="11.5" font-weight="900" fill="#0f172a">2048</text></svg>`;
      case 'oa-blocks':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="4" y="18" width="8" height="8" rx="2" fill="#38bdf8"/><rect x="14" y="18" width="8" height="8" rx="2" fill="#38bdf8"/><rect x="24" y="18" width="8" height="8" rx="2" fill="#38bdf8"/><rect x="14" y="8" width="8" height="8" rx="2" fill="#f43f5e"/><rect x="24" y="8" width="8" height="8" rx="2" fill="#facc15"/></svg>`;
      case 'oa-cards':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="5" y="7" width="16" height="22" rx="3" transform="rotate(-10 13 18)" fill="#f472b6" stroke="#fff" stroke-width="1.5"/><rect x="15" y="6" width="16" height="22" rx="3" transform="rotate(8 23 17)" fill="#1e1b4b" stroke="#facc15" stroke-width="1.5"/><text x="23" y="21" text-anchor="middle" font-size="11" fill="#facc15">★</text></svg>`;
      case 'oa-maze':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><rect x="4" y="4" width="28" height="28" rx="5" fill="#0f172a" stroke="#2dd4bf" stroke-width="2"/><path d="M11 4 V19 H20 M25 11 V26 H11 M18 32 V26" fill="none" stroke="#2dd4bf" stroke-width="2.4" stroke-linecap="round"/><circle cx="11" cy="11" r="2.6" fill="#5eead4"/><circle cx="25" cy="25" r="2.6" fill="#facc15"/></svg>`;
      case 'oa-mine':
        return `<svg viewBox="0 0 36 36" width="30" height="30"><circle cx="18" cy="19" r="9" fill="#ef4444"/><line x1="18" y1="5" x2="18" y2="33" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/><line x1="4" y1="19" x2="32" y2="19" stroke="#ef4444" stroke-width="3" stroke-linecap="round"/><line x1="8" y1="9" x2="28" y2="29" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/><line x1="28" y1="9" x2="8" y2="29" stroke="#ef4444" stroke-width="2.6" stroke-linecap="round"/><circle cx="15" cy="16" r="2.5" fill="#fecaca"/></svg>`;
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
        <img class="pop-el pop-left pop-sprite" src="${assetBase}world/titles/wam-warrior.png?v=3" alt="" aria-hidden="true" />
        <img class="pop-el pop-right pop-sprite" src="${assetBase}world/titles/wam-mage.png?v=3" alt="" aria-hidden="true" />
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
        // W.A.M. 2.0: atmospheric dark-fantasy pixel citadel, crimson blood-moon, torchlit spires & rising embers
        const hy = Math.round(H * 0.74);
        // Layered twilight-crimson sky bands
        px(0, 0, W, Math.round(hy * 0.34), '#0c0614');
        px(0, Math.round(hy * 0.34), W, Math.round(hy * 0.34), '#17091b');
        px(0, Math.round(hy * 0.68), W, hy - Math.round(hy * 0.68), '#2a0f22');
        // Dithered crimson horizon haze
        for (let y = hy - 12; y < hy; y += 2) {
          for (let x = (y % 4); x < W; x += 4) px(x, y, 2, 1, '#44162b');
        }
        // Subtle twinkling pixel stars in upper sky
        for (let i = 0; i < 16; i++) {
          const sx = (i * 29 + 11) % W;
          const sy = 3 + ((i * 13) % Math.max(6, Math.round(hy * 0.48)));
          const tw = Math.sin(t * 2.6 + i * 1.7) > 0.25;
          px(sx, sy, 1, 1, tw ? '#ffd6e0' : '#6c4260');
        }
        // Crimson Blood-Moon with dither halo in upper-right sky
        const mx = Math.round(W * 0.80), my = Math.round(hy * 0.34), mr = 7;
        for (let dy = -mr - 3; dy <= mr + 3; dy++) {
          for (let dx = -mr - 3; dx <= mr + 3; dx++) {
            const d2 = dx * dx + dy * dy;
            if (d2 <= mr * mr) {
              const col = (dx < -1 && dy < -1) ? '#ffc4cc' : (dx + dy < 3) ? '#ff5260' : '#b82038';
              px(mx + dx, my + dy, 1, 1, col);
            } else if (d2 <= (mr + 3) * (mr + 3) && ((dx + dy) & 1) === 0) {
              px(mx + dx, my + dy, 1, 1, '#58182c');
            }
          }
        }
        // Distant jagged mountain ridge
        for (let x = 0; x < W; x += 4) {
          const mh = Math.round(9 + Math.abs(Math.sin(x * 0.055 + 0.8)) * 10);
          px(x, hy - mh, 4, mh, '#1a0a18');
        }
        // Twin flanking gothic cathedral towers with warm flickering torchlit windows!
        const towers = [
          { x: Math.round(W * 0.13), w: 16, h: 32 },
          { x: Math.round(W * 0.26), w: 10, h: 20 },
          { x: Math.round(W * 0.72), w: 10, h: 20 },
          { x: Math.round(W * 0.84), w: 16, h: 30 },
        ];
        towers.forEach((tw, ti) => {
          const tx = tw.x - (tw.w >> 1), ty = hy - tw.h;
          // Pointed roof spire
          for (let r = 0; r < 8; r++) {
            const rw = Math.max(2, Math.round(tw.w * (r + 1) / 8));
            px(tw.x - (rw >> 1), ty - 8 + r, rw, 1, '#1c0b1a');
          }
          px(tw.x, ty - 11, 1, 3, '#7a283c');
          // Tower masonry body + rim highlight
          px(tx, ty, tw.w, tw.h, '#140714');
          px(tx, ty, tw.w, 1, '#5a1e32');
          px(tx, ty, 1, tw.h, '#3c1424');
          // Flickering golden gothic lancet windows
          const flick = Math.sin(t * 5.2 + ti * 2.3) > -0.35;
          const wCol = flick ? '#ffd659' : '#ff8a36';
          if (tw.w >= 14) {
            px(tw.x - 4, ty + 6, 2, 5, wCol);
            px(tw.x + 2, ty + 6, 2, 5, wCol);
            px(tw.x - 1, ty + 16, 2, 5, flick ? '#ff9642' : '#c84228');
          } else {
            px(tw.x - 1, ty + 5, 2, 4, wCol);
          }
        });
        // Foreground castle battlements across the horizon
        for (let x = 0; x < W; x += 12) {
          px(x, hy - 9, 12, 9, '#120612');
          px(x, hy - 12, 6, 3, '#220c1c');
          px(x, hy - 9, 12, 1, '#561c30');
        }
        // Arena floor + bright crimson horizon trim + stone floor dashes
        px(0, hy, W, H - hy, '#0d050c');
        px(0, hy, W, 1, '#a8324a');
        px(0, hy + 1, W, 1, '#4c1426');
        for (let y = hy + 5; y < H; y += 5) {
          for (let x = ((y * 5) % 16); x < W; x += 16) px(x, y, 4, 1, '#240c1a');
        }
        // Rising glowing crimson & gold embers across the citadel sky
        for (let i = 0; i < 14; i++) {
          const ex = Math.round(((i * 23 + Math.sin(t * 1.4 + i) * 5) % W + W) % W);
          const ey = Math.round(((hy - ((t * (7 + (i % 4) * 2) + i * 9) % (hy - 4))) + hy) % hy);
          px(ex, ey, 1, 1, i % 3 === 0 ? '#ffd659' : i % 2 === 0 ? '#ff5260' : '#b8324c');
        }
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
        } else if (motif === 'mine') {
          // Authentic MINE: twilight mountain sky, derrick drill tower, vertical elevator shaft, layered dirt & ore veins
          px(0, 0, W, 11, '#121324'); px(0, 11, W, 9, '#1f1d34'); px(0, 18, W, 5, '#33283c');
          for (let i = 0; i < 14; i++) px(hash(i * 19 + 2) * W, hash(i * 31 + 1) * 14, 1, 1, 'rgba(240,245,255,0.65)');
          // Distant mountains & surface grass strip
          for (let x = 0; x < W; x += 4) {
            const mh = 15 + Math.round(Math.sin(x * 0.07) * 3 + Math.cos(x * 0.13) * 2);
            px(x, mh, 4, 23 - mh, '#1a1a2a');
          }
          px(0, 22, W, 2, '#3d5a28');
          // Surface shed + tall steel derrick tower on left flank
          px(7, 15, 13, 7, '#475569'); px(8, 14, 11, 1, '#94a3b8'); px(9, 17, 9, 5, '#0f172a');
          px(24, 5, 1, 17, '#64748b'); px(30, 5, 1, 17, '#64748b');
          px(25, 4, 5, 2, '#94a3b8'); px(27, 3, 1, 1, '#ef4444');
          for (let y = 7; y < 22; y += 4) px(25, y, 5, 1, '#475569');
          // Layered underground soil strata
          px(0, 24, W, 12, '#3d2817'); px(0, 36, W, 12, '#2d1c11'); px(0, 48, W, H - 48, '#21140d');
          // Vertical elevator shaft with descending lit cage!
          px(25, 24, 5, H - 24, '#0f111a');
          px(25, 24, 1, H - 24, '#475569'); px(29, 24, 1, H - 24, '#475569');
          const cageY = 26 + ((t * 14) % Math.max(8, H - 30));
          px(26, cageY, 3, 3, '#facc15');
          // Sparkling gold, iron & diamond ore veins on flanks
          const ores = [[9, 30, '#ffd23a'], [16, 44, '#38bdf8'], [11, 52, '#f97316'], [134, 29, '#ffd23a'], [146, 38, '#38bdf8'], [128, 49, '#ffd23a'], [142, 53, '#a78bfa']];
          ores.forEach(([ox, oy, c], i) => {
            const tw = 0.55 + 0.45 * Math.sin(t * 3.4 + i * 2);
            px(ox, oy, 3, 2, c);
            px(ox + 1, oy, 1, 1, `rgba(255,255,255,${tw})`);
          });
          // Right surface dome hangar
          px(W - 26, 16, 16, 6, '#475569'); px(W - 24, 14, 12, 2, '#94a3b8'); px(W - 23, 18, 10, 4, '#0f172a');
        } else if (motif === 'forge') {
          for (let y = 0; y < H; y += 8) {
            for (let x = 0; x < W; x += 8) px(x, y, 7, 7, ((x + y) % 16 === 0) ? '#221c2c' : '#1a1522');
          }
          const ores = [[12, 14, rim], [24, 42, acc2], [134, 16, rim], [142, 40, acc2]];
          ores.forEach(([ox, oy, c]) => px(ox, oy, 4, 3, c));
        } else if (motif === 'alembic') {
          // ALEMBIC: dark kiln stone + golden brass inner trim + pouring Silica Sand, cyan Water, bubbling Molten Magma & Glow Mycelium!
          px(0, 0, W, H, '#16111a');
          px(2, 2, W - 4, 1, 'rgba(232,198,120,0.45)'); px(2, H - 3, W - 4, 1, 'rgba(232,198,120,0.45)');
          // Left flank: pouring Silica Sand dune + cool Water pool + rising steam
          for (let x = 3; x < 44; x += 2) {
            const dh = Math.max(4, Math.round(16 - Math.abs(x - 19) * 0.65));
            px(x, H - 3 - dh, 2, dh, x % 4 === 0 ? '#e8c678' : '#c9a354');
          }
          px(30, H - 10, 18, 7, '#2d7fb8'); px(30, H - 10, 18, 1, '#7dd3fc');
          for (let i = 0; i < 8; i++) {
            const sy = 5 + ((t * 28 + i * 7) % (H - 22));
            px(18 + ((i % 3) - 1), sy, 2, 2, '#f5d98e');
          }
          // Rising steam wisps above water
          for (let i = 0; i < 5; i++) {
            const wy = H - 12 - ((t * 14 + i * 9) % 34);
            const wx = 34 + Math.sin(t * 2.5 + i * 1.6) * 4;
            px(wx, wy, 2, 2, 'rgba(216,240,255,0.45)');
          }
          // Right flank: Kiln Brick basin holding bubbling Molten Magma + copper Arc Spark + glowing mycelium
          px(W - 44, H - 14, 41, 11, '#4b2d26');
          px(W - 40, H - 12, 34, 8, '#ea580c'); px(W - 38, H - 11, 30, 3, '#fb923c');
          for (let i = 0; i < 9; i++) {
            const fy = H - 14 - ((t * 22 + i * 6) % 32);
            const fx = W - 26 + Math.sin(t * 4 + i * 2.1) * 12;
            px(fx, fy, 2, 2, i % 2 === 0 ? '#fde047' : '#f97316');
          }
          // Emerald Aqua Regia / Glow Mycelium accent on upper right
          px(W - 14, 8, 6, 4, '#69cfa3'); px(W - 16, 12, 3, 2, '#34d399');
        } else if (motif === 'bulwark') {
          // BULWARK: deep dithered violet-indigo cosmos + concentric pixel star rings + golden core sun + orbiting mint shield deflecting shots!
          px(0, 0, W, H, '#0d0c1e');
          for (let i = 0; i < 36; i++) {
            const sx = hash(i * 17 + 3) * W, sy = hash(i * 29 + 7) * H;
            const tw = 0.35 + 0.65 * Math.sin(t * 2.4 + i);
            px(sx, sy, 1, 1, i % 5 === 0 ? `rgba(244,178,66,${tw})` : `rgba(180,196,255,${tw})`);
          }
          // Draw golden core + rotating mint-teal curved shield on BOTH flanks so center plaque stays crystal clear
          [[24, H * 0.5, 1], [W - 24, H * 0.5, -1]].forEach(([cx, cy, dir]) => {
            // Subtle dithered halo rings
            for (let a = 0; a < 16; a++) {
              const ang = (a / 16) * Math.PI * 2;
              px(cx + Math.cos(ang) * 17, cy + Math.sin(ang) * 17, 1, 1, 'rgba(120,130,210,0.35)');
            }
            // Golden core sun
            px(cx - 4, cy - 4, 8, 8, '#d97706');
            px(cx - 3, cy - 3, 6, 6, '#f4b242');
            px(cx - 2, cy - 2, 4, 4, '#fef08a');
            px(cx - 1, cy - 1, 2, 2, '#ffffff');
            // Orbiting curved mint-teal Bulwark shield arc
            const baseA = t * 1.45 * dir;
            for (let k = -5; k <= 5; k++) {
              const ang = baseA + k * 0.14;
              const sx = cx + Math.cos(ang) * 11;
              const sy = cy + Math.sin(ang) * 11;
              px(sx - 1, sy - 1, 2, 2, Math.abs(k) === 5 ? '#ffffff' : '#55b096');
              if (Math.abs(k) < 4) px(sx, sy, 1, 1, '#a7f3d0');
            }
            // Incoming enemy crimson projectile deflected at shield edge!
            const pProg = (t * 0.85 + (dir > 0 ? 0 : 0.5)) % 1;
            const shotA = baseA;
            const dist = 24 - pProg * 12;
            const px0 = cx + Math.cos(shotA) * dist, py0 = cy + Math.sin(shotA) * dist;
            px(px0 - 1, py0 - 1, 2, 2, pProg > 0.85 ? '#ffffff' : '#f43f5e');
          });
        } else if (motif === 'nexus-tank') {
          // NEXUS TANK REMASTERED: stone courtyard tiles + green MK-IV pixel tank firing golden shells + glowing cyan Nexus Core crystal!
          px(0, 0, W, H, '#141020');
          for (let y = 0; y < H; y += 10) {
            for (let x = 0; x < W; x += 10) {
              px(x, y, 9, 9, ((x / 10 + y / 10) % 2 === 0) ? '#1b162a' : '#161224');
            }
          }
          // Gold arena border trim
          px(2, 2, W - 4, 1, '#f4b242'); px(2, H - 3, W - 4, 1, '#f4b242');
          // Left flank: Green MK-IV armored pixel tank
          const ty = Math.round(H * 0.5 + Math.sin(t * 1.4) * 7);
          px(10, ty - 7, 14, 3, '#1e293b'); px(10, ty + 4, 14, 3, '#1e293b'); // treads
          px(11, ty - 5, 12, 10, '#2d9448'); px(12, ty - 4, 10, 8, '#46c864'); // hull
          px(14, ty - 2, 6, 4, '#166534'); // turret
          px(19, ty - 1, 9, 2, '#86efac'); // cannon barrel
          // Firing golden plasma shells across courtyard
          for (let k = 0; k < 2; k++) {
            const sx = 29 + ((t * 46 + k * 28) % 44);
            px(sx, ty - 1, 4, 2, '#facc15'); px(sx + 3, ty - 1, 1, 2, '#ffffff');
          }
          // Right flank: Glowing Cyan X-shaped Nexus Core crystal + approaching red enemies
          const nx = W - 22, ny = Math.round(H * 0.5);
          const pulse = 0.65 + 0.35 * Math.sin(t * 3.8);
          px(nx - 9, ny - 9, 18, 18, `rgba(56,216,240,${0.16 * pulse})`);
          px(nx - 6, ny - 2, 12, 4, '#0ea5e9'); px(nx - 2, ny - 6, 4, 12, '#0ea5e9');
          px(nx - 4, ny - 4, 8, 8, '#38d8f0'); px(nx - 2, ny - 2, 4, 4, '#e0fbff');
          // Approaching enemy magenta/crimson bot
          const ex = W - 40 + Math.sin(t * 2) * 3, ey = 14 + Math.cos(t * 1.7) * 4;
          px(ex, ey, 6, 5, '#e11d48'); px(ex + 1, ey + 1, 2, 2, '#fef08a');
        } else if (motif === 'nexus-maze') {
          // NEXUS MAZE: dark labyrinth walls + green pixel tank casting a sweeping cyan raycast vision cone revealing TNT-with-legs, pink burst tank & purple spider!
          px(0, 0, W, H, '#0f0c15');
          // Maze stone wall segments
          const walls = [[4, 4, 28, 6], [4, H - 10, 32, 6], [44, 4, 8, 16], [W - 44, 4, 40, 6], [W - 40, H - 10, 36, 6], [W - 14, 18, 8, 22]];
          walls.forEach(([wx, wy, ww, wh]) => {
            px(wx, wy, ww, wh, '#2a2236');
            px(wx, wy, ww, 2, '#4b3d59');
          });
          // Sweeping cyan raycast vision cone from left tank
          const tx = 20, ty = Math.round(H * 0.52);
          const sweep = Math.sin(t * 1.1) * 0.28;
          ctx.save();
          ctx.fillStyle = 'rgba(56,216,240,0.22)';
          ctx.beginPath();
          ctx.moveTo(tx + 4, ty);
          ctx.lineTo(tx + Math.cos(sweep - 0.38) * 115, ty + Math.sin(sweep - 0.38) * 115);
          ctx.lineTo(tx + Math.cos(sweep + 0.38) * 115, ty + Math.sin(sweep + 0.38) * 115);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          // Player green pixel tank on left
          px(tx - 5, ty - 4, 10, 8, '#2d9448'); px(tx - 4, ty - 3, 8, 6, '#46c864');
          px(tx + 2, ty - 1, 7, 2, '#86efac');
          // Right flank: iconic TNT-with-legs runner + pink mini tank + purple spider!
          const tntX = W - 34 + Math.sin(t * 3.2) * 3, tntY = 20;
          px(tntX, tntY, 7, 7, '#dc2626'); px(tntX, tntY + 2, 7, 2, '#f8fafc'); // TNT label stripe
          px(tntX + 1, tntY + 7, 2, 3, '#1e293b'); px(tntX + 4, tntY + 7, 2, 3, '#1e293b'); // legs!
          // Pink strafing 3-burst tank
          const pkY = H - 24 + Math.cos(t * 2.4) * 3;
          px(W - 32, pkY, 8, 6, '#ec4899'); px(W - 36, pkY + 2, 4, 2, '#f9a8d4');
          // Purple spider
          const spX = W - 20, spY = 32 + Math.sin(t * 4) * 2;
          px(spX, spY, 5, 4, '#9333ea'); px(spX - 2, spY + 1, 9, 1, '#c084fc'); px(spX + 1, spY + 1, 1, 1, '#ef4444');
        } else if (motif === 'sandbox') {
          // PIXEL TOYBOX: dark brick toybox room + hanging ceiling lamp cone + pyramid of terracotta pots, bouncing ball, green slime, yellow duck & mini-rocket!
          px(0, 0, W, H, '#1b1521');
          for (let r = 0; r < H; r += 6) {
            const off = (r % 12 === 0) ? 0 : 6;
            for (let c = -6; c < W; c += 12) px(c + off + 1, r + 1, 10, 4, '#241c2c');
          }
          // Floor wood plank
          px(0, H - 5, W, 5, '#3b2c26'); px(0, H - 5, W, 1, '#6b4f42');
          // Hanging ceiling lamp + warm golden light cone on left flank
          px(23, 0, 2, 6, '#64748b'); px(20, 6, 8, 2, '#e2e8f0'); px(22, 8, 4, 2, '#fef08a');
          ctx.fillStyle = 'rgba(254,240,138,0.12)';
          ctx.beginPath(); ctx.moveTo(21, 9); ctx.lineTo(27, 9); ctx.lineTo(44, H - 5); ctx.lineTo(4, H - 5); ctx.closePath(); ctx.fill();
          // Stacked pyramid of terracotta pots under lamp
          const drawPot = (x, y) => { px(x, y, 6, 1, '#e07a47'); px(x + 1, y + 1, 4, 5, '#b4532a'); px(x + 2, y + 2, 1, 3, '#f59e6c'); };
          drawPot(14, H - 11); drawPot(21, H - 11); drawPot(28, H - 11);
          drawPot(17, H - 17); drawPot(24, H - 17);
          drawPot(21, H - 23);
          // Bouncing red ball + green slime on left
          const by = H - 9 - Math.abs(Math.sin(t * 3.8)) * 18;
          px(7, by, 4, 4, '#ef4444'); px(8, by, 1, 1, '#fecaca');
          px(37, H - 10, 6, 5, '#4ade80'); px(38, H - 9, 2, 1, '#bbf7d0');
          // Right flank: cute pixel yellow duck + launching mini-rocket with fiery exhaust!
          px(W - 36, H - 10, 6, 5, '#facc15'); px(W - 31, H - 8, 2, 1, '#f97316'); px(W - 32, H - 9, 1, 1, '#111');
          const ry = H - 12 - ((t * 28) % (H - 10));
          px(W - 18, ry, 4, 7, '#f8fafc'); px(W - 18, ry - 2, 4, 2, '#ef4444'); px(W - 19, ry + 5, 6, 2, '#ef4444');
          px(W - 17, ry + 7, 2, 3, '#f97316'); px(W - 17, ry + 10, 2, 2, '#fde047');
        } else if (motif === 'roguelike-quiz') {
          // SPIRE & BASEMENT (TBOI & STS2 Quiz): warm dark leather basement + Isaac item pedestal with floating gold coin/heart on left + Slay the Spire cyan card fan on right!
          px(0, 0, W, H, '#17110e');
          const gL = ctx.createRadialGradient(24, H * 0.45, 2, 24, H * 0.45, 24);
          gL.addColorStop(0, 'rgba(224,90,71,0.28)'); gL.addColorStop(1, 'rgba(23,17,14,0)');
          ctx.fillStyle = gL; ctx.fillRect(0, 0, 52, H);
          // Left: Isaac stone item pedestal + bobbing gold pixel coin + crimson heart
          px(13, H - 18, 22, 3, '#9ca3af'); px(15, H - 15, 18, 7, '#4b5563'); px(14, H - 18, 20, 1, '#e5e7eb');
          const bob = Math.round(Math.sin(t * 2.6) * 2);
          px(19, 13 + bob, 10, 10, '#d97706'); px(20, 14 + bob, 8, 8, '#facc15'); px(23, 15 + bob, 2, 6, '#92400e');
          // Tiny Isaac red heart top-left
          px(8, 8, 3, 2, '#ef4444'); px(12, 8, 3, 2, '#ef4444'); px(8, 10, 7, 2, '#ef4444'); px(10, 12, 3, 2, '#dc2626');
          // Right: Slay the Spire cyan card fan + energy orb
          const gR = ctx.createRadialGradient(W - 24, H * 0.5, 2, W - 24, H * 0.5, 24);
          gR.addColorStop(0, 'rgba(56,189,248,0.25)'); gR.addColorStop(1, 'rgba(23,17,14,0)');
          ctx.fillStyle = gR; ctx.fillRect(W - 52, 0, 52, H);
          px(W - 34, 15, 13, 18, '#1e293b'); px(W - 34, 15, 13, 1, '#38bdf8'); px(W - 32, 18, 9, 6, '#0284c7');
          px(W - 22, 22, 13, 18, '#1e293b'); px(W - 22, 22, 13, 1, '#f2be5c'); px(W - 20, 25, 9, 6, '#e05a47');
          // Glowing Spire orb
          px(W - 14, 8, 5, 5, '#38bdf8'); px(W - 13, 9, 2, 2, '#e0f2fe');
        } else if (motif === 'ai-quiz') {
          // AI QUIZ: midnight navy + sweeping cyan/magenta glitch scanline + pixel-art potion card on left + split REAL|AI card on right!
          px(0, 0, W, H, '#070917');
          // Subtle cyber grid
          for (let x = 0; x < W; x += 12) px(x, 0, 1, H, 'rgba(87,240,255,0.07)');
          for (let y = 0; y < H; y += 12) px(0, y, W, 1, 'rgba(244,63,151,0.07)');
          // Left card: Pixel Art potion icon frame (just like the real AI Quiz card!)
          px(7, 10, 26, H - 20, '#111638');
          px(7, 10, 26, 1, '#38f2ff'); px(7, H - 11, 26, 1, '#38f2ff');
          px(17, 16, 6, 3, '#c2814c'); // cork
          px(14, 19, 12, 12, '#e2e8f0'); px(15, 21, 10, 9, '#06b6d4'); px(16, 22, 4, 4, '#a5f3fc'); // cyan potion
          px(12, H - 17, 16, 2, '#38f2ff');
          // Right card: magenta/cyan glitchy AI detector frame
          px(W - 33, 10, 26, H - 20, '#111638');
          px(W - 33, 10, 26, 1, '#f43f97'); px(W - 33, H - 11, 26, 1, '#f43f97');
          // Glitchy "?" mark in cyan + magenta offset
          const gx = W - 22, gy = 18;
          px(gx - 1, gy, 6, 2, '#f43f97'); px(gx + 1, gy, 6, 2, '#57f0ff');
          px(gx + 4, gy + 2, 2, 4, '#57f0ff'); px(gx + 1, gy + 5, 4, 2, '#f43f97');
          px(gx + 1, gy + 7, 2, 3, '#ffffff'); px(gx + 1, gy + 12, 2, 2, '#57f0ff');
          // Sweeping horizontal scanner beam
          const scanY = Math.round(((t * 22) % (H - 8)) + 4);
          px(0, scanY, W, 1, 'rgba(87,240,255,0.45)');
        } else {
          // Dungeon / generic crisp pixel stars & glowing blocks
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
          // AUTHENTIC ONLY UP: crisp white canvas, subtle 25m/50m height ticks, tilted dark-bordered grey stone slabs,
          // iconic charcoal squishy square character wearing a brown cowboy hat & long bent stick-arms with cowboy boots,
          // plus the classic vertical 0m–100m height meter on the right!
          const sc = Math.min(W / 380, H / 150);
          // Subtle horizontal altitude gridlines + "25m" / "50m" labels
          ctx.strokeStyle = 'rgba(0,0,0,0.08)';
          ctx.lineWidth = 1;
          [0.24, 0.56].forEach((uy, idx) => {
            const ly = Math.round(H * uy) + 0.5;
            ctx.beginPath(); ctx.moveTo(0, ly); ctx.lineTo(W, ly); ctx.stroke();
            ctx.fillStyle = 'rgba(0,0,0,0.28)';
            ctx.font = `700 ${Math.max(9, Math.round(10 * sc))}px Inter, sans-serif`;
            ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
            ctx.fillText(idx === 0 ? '50m' : '25m', 10 * sc, ly - 2);
          });
          // Clean grey studio floor strip at bottom
          ctx.fillStyle = '#efefef';
          ctx.fillRect(0, H - 10 * sc, W, 10 * sc);
          ctx.strokeStyle = '#222222'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, H - 10 * sc); ctx.lineTo(W, H - 10 * sc); ctx.stroke();

          // Tilted dark-outlined grey stone slabs (left & right climbing course)
          const slabs = [
            [0.14, 0.80, 74, 15, -0.09],
            [0.23, 0.44, 60, 14, 0.14],
            [0.09, 0.19, 52, 13, -0.12],
            [0.78, 0.72, 68, 15, 0.11],
            [0.83, 0.34, 58, 14, -0.15],
          ];
          slabs.forEach(([ux, uy, sw, sh, ang]) => {
            ctx.save();
            ctx.translate(W * ux, H * uy);
            ctx.rotate(ang);
            ctx.fillStyle = '#848484';
            ctx.strokeStyle = '#1f1f1f';
            ctx.lineWidth = Math.max(1.8, 2.2 * sc);
            ctx.fillRect(-sw * 0.5 * sc, -sh * 0.5 * sc, sw * sc, sh * sc);
            ctx.strokeRect(-sw * 0.5 * sc, -sh * 0.5 * sc, sw * sc, sh * sc);
            ctx.restore();
          });

          // ICONIC ONLY UP COWBOY CHARACTER on left climbing slab!
          const hop = Math.abs(Math.sin(t * 2.9));
          const cx = W * 0.165 + Math.sin(t * 1.45) * 6 * sc;
          const cy = H * 0.66 - hop * 16 * sc;
          const reach = Math.sin(t * 5.8) * 4 * sc;
          const bw = 20 * sc, bh = 18 * sc;
          ctx.save();
          ctx.translate(cx, cy);
          // Two long bent dark stick-arms reaching out to grab slabs
          ctx.strokeStyle = '#383838';
          ctx.lineWidth = Math.max(3, 3.6 * sc);
          ctx.lineCap = 'round'; ctx.lineJoin = 'round';
          // Left arm
          ctx.beginPath();
          ctx.moveTo(-bw * 0.48, 0);
          ctx.lineTo(-bw * 1.25, -4 * sc - reach * 0.5);
          ctx.lineTo(-bw * 1.65, 11 * sc + hop * 4 * sc);
          ctx.stroke();
          // Right arm
          ctx.beginPath();
          ctx.moveTo(bw * 0.48, 0);
          ctx.lineTo(bw * 1.25, -5 * sc + reach * 0.5);
          ctx.lineTo(bw * 1.65, 10 * sc + hop * 3 * sc);
          ctx.stroke();
          // Tiny brown cowboy boots on the hands!
          const drawBoot = (bx, by, flip) => {
            ctx.save(); ctx.translate(bx, by); ctx.scale(flip, 1);
            ctx.fillStyle = '#a8754a'; ctx.strokeStyle = '#4a2e16'; ctx.lineWidth = Math.max(1, 1.2 * sc);
            ctx.beginPath();
            ctx.moveTo(-3 * sc, -5 * sc); ctx.lineTo(2.5 * sc, -5 * sc);
            ctx.lineTo(2.5 * sc, 1 * sc); ctx.lineTo(6.5 * sc, 1.5 * sc);
            ctx.lineTo(6.5 * sc, 4.5 * sc); ctx.lineTo(-3 * sc, 4.5 * sc);
            ctx.closePath(); ctx.fill(); ctx.stroke();
            ctx.restore();
          };
          drawBoot(-bw * 1.72, 11.5 * sc + hop * 4 * sc, -1);
          drawBoot(bw * 1.72, 10.5 * sc + hop * 3 * sc, 1);

          // Charcoal squishy square torso
          const sx = 1 + (1 - hop) * 0.10, sy = 1 - (1 - hop) * 0.08;
          ctx.save(); ctx.scale(sx, sy);
          ctx.fillStyle = '#3a3a3a'; ctx.strokeStyle = '#181818'; ctx.lineWidth = Math.max(1.4, 1.8 * sc);
          ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
          ctx.strokeRect(-bw * 0.5, -bh * 0.5, bw, bh);
          // Big googly white eyes looking up toward the summit
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(-4.3 * sc, -2.5 * sc, 3.6 * sc, 0, Math.PI * 2); ctx.arc(4.3 * sc, -2.5 * sc, 3.6 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#111111';
          ctx.beginPath(); ctx.arc(-3.5 * sc, -3.4 * sc, 1.7 * sc, 0, Math.PI * 2); ctx.arc(5.1 * sc, -3.4 * sc, 1.7 * sc, 0, Math.PI * 2); ctx.fill();
          // Sculpted brown Cowboy Hat perched on top!
          ctx.fillStyle = '#b0825a'; ctx.strokeStyle = '#4a2e16'; ctx.lineWidth = Math.max(1.2, 1.5 * sc);
          ctx.beginPath();
          ctx.moveTo(-16 * sc, -bh * 0.48);
          ctx.quadraticCurveTo(0, -bh * 0.20, 16 * sc, -bh * 0.52);
          ctx.quadraticCurveTo(13 * sc, -bh * 0.72, 8 * sc, -bh * 0.68);
          ctx.lineTo(6 * sc, -bh * 1.18);
          ctx.quadraticCurveTo(0, -bh * 1.05, -6 * sc, -bh * 1.18);
          ctx.lineTo(-8 * sc, -bh * 0.66);
          ctx.quadraticCurveTo(-13 * sc, -bh * 0.70, -16 * sc, -bh * 0.48);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          // Dark leather hatband
          ctx.fillStyle = '#5c391e';
          ctx.fillRect(-7.5 * sc, -bh * 0.72, 15 * sc, 2.8 * sc);
          ctx.restore();
          ctx.restore();

          // RIGHT FLANK: Classic vertical black-outlined Height Meter (0m -> 100m)
          const mx = W - 36 * sc, my = 28 * sc, mh = H - 56 * sc, mw = 8 * sc;
          ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#222222'; ctx.lineWidth = Math.max(1.2, 1.5 * sc);
          ctx.fillRect(mx - mw * 0.5, my, mw, mh); ctx.strokeRect(mx - mw * 0.5, my, mw, mh);
          // Rising altitude marker + red best line
          const prog = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 0.85));
          const markY = my + mh * (1 - prog);
          ctx.fillStyle = '#ef4444'; ctx.fillRect(mx - mw * 0.85, my + mh * 0.22, mw * 1.7, 2 * sc);
          ctx.fillStyle = '#111111'; ctx.fillRect(mx - mw * 0.75, markY - 2 * sc, mw * 1.5, 4 * sc);
          // 100m & 0m crisp black labels
          ctx.font = `800 ${Math.max(8, Math.round(8.5 * sc))}px Inter, sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = '#111111';
          ctx.fillText('100m', mx, my - 8 * sc);
          ctx.fillText('0m', mx, my + mh + 9 * sc);
        } else if (motif === 'battle') {
          // LITTLE GUYS BATTLE: warm parchment arena, subtle dot grid, vertical dashed center divider,
          // cute blue bird-beaked little guys vs red little guys swinging swords & firing arrows!
          const sc = Math.min(W / 380, H / 150);
          ctx.fillStyle = 'rgba(0,0,0,0.065)';
          for (let x = 14; x < W; x += 22) {
            for (let y = 14; y < H; y += 22) ctx.fillRect(x, y, 1.6, 1.6);
          }
          // Vertical dashed battlefield divider
          ctx.save();
          ctx.strokeStyle = 'rgba(90,72,50,0.34)'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]);
          ctx.beginPath(); ctx.moveTo(W * 0.5, 0); ctx.lineTo(W * 0.5, H); ctx.stroke();
          ctx.restore();

          const drawGuy = (x, y, col, dir, phase) => {
            const bob = Math.abs(Math.sin(t * 5.2 + phase)) * 3 * sc;
            ctx.save(); ctx.translate(x, y - bob); ctx.scale(dir, 1);
            // Soft shadow
            ctx.fillStyle = 'rgba(0,0,0,0.12)';
            ctx.beginPath(); ctx.ellipse(0, 14 * sc + bob, 7 * sc, 2.5 * sc, 0, 0, Math.PI * 2); ctx.fill();
            // Legs
            ctx.strokeStyle = col; ctx.lineWidth = 2.6 * sc; ctx.lineCap = 'round';
            const stride = Math.sin(t * 6 + phase) * 3.5 * sc;
            ctx.beginPath(); ctx.moveTo(-2.5 * sc, 6 * sc); ctx.lineTo(-3 * sc - stride, 13 * sc);
            ctx.moveTo(2.5 * sc, 6 * sc); ctx.lineTo(3 * sc + stride, 13 * sc); ctx.stroke();
            // Cute pill body + round head
            ctx.fillStyle = col;
            ctx.beginPath(); ctx.roundRect(-5.5 * sc, -4 * sc, 11 * sc, 12 * sc, 5 * sc); ctx.fill();
            ctx.beginPath(); ctx.arc(0, -8 * sc, 6.2 * sc, 0, Math.PI * 2); ctx.fill();
            // Big white googly eye + tiny orange beak
            ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(2.5 * sc, -9 * sc, 2.5 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#111111'; ctx.beginPath(); ctx.arc(3.3 * sc, -9 * sc, 1.2 * sc, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#f59e0b';
            ctx.beginPath(); ctx.moveTo(5.6 * sc, -8.5 * sc); ctx.lineTo(9.8 * sc, -7 * sc); ctx.lineTo(5.6 * sc, -5.5 * sc); ctx.closePath(); ctx.fill();
            // Little swinging sword!
            const sw = Math.sin(t * 7 + phase) * 0.45;
            ctx.save(); ctx.translate(5 * sc, 0); ctx.rotate(-0.55 + sw);
            ctx.strokeStyle = '#64748b'; ctx.lineWidth = 2.2 * sc;
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(10 * sc, -7 * sc); ctx.stroke();
            ctx.restore();
            ctx.restore();
          };
          // 3 Blue little guys on left flank vs 3 Red little guys on right flank
          [[0.10, 0.30, 0], [0.19, 0.56, 1.4], [0.12, 0.78, 2.7]].forEach(([ux, uy, ph]) => {
            drawGuy(W * ux + Math.sin(t * 1.8 + ph) * 6 * sc, H * uy, '#3b82f6', 1, ph);
          });
          [[0.90, 0.30, 0.6], [0.81, 0.56, 2.0], [0.88, 0.78, 3.3]].forEach(([ux, uy, ph]) => {
            drawGuy(W * ux - Math.sin(t * 1.8 + ph) * 6 * sc, H * uy, '#e04842', -1, ph);
          });
          // Flying arrows across the sky!
          const aProg = (t * 0.75) % 1;
          const ax = W * (0.20 + aProg * 0.60);
          const ay = H * 0.26 - Math.sin(aProg * Math.PI) * 18 * sc;
          ctx.strokeStyle = '#5c4028'; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath(); ctx.moveTo(ax - 7 * sc, ay + 1 * sc); ctx.lineTo(ax + 7 * sc, ay - 1 * sc); ctx.stroke();
        } else if (motif === 'landry-phone') {
          // LANDRY PHONE: vibrant Gartic Phone royal-purple canvas with doodle shapes, cute ghost avatar on left & white prompt card with yellow die on right!
          const g = ctx.createLinearGradient(0, 0, W, H);
          g.addColorStop(0, '#4420cc'); g.addColorStop(1, '#240f78');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
          const sc = Math.min(W / 380, H / 150);
          // Floating subtle Gartic-style background stars & speech/sketch strokes
          ctx.strokeStyle = 'rgba(255,255,255,0.14)'; ctx.lineWidth = 2 * sc; ctx.lineCap = 'round';
          // Squiggly cyan & yellow doodle ribbons
          ctx.strokeStyle = 'rgba(34,211,238,0.45)';
          ctx.beginPath();
          for (let x = 0; x < W * 0.30; x += 6) {
            const y = H * 0.84 + Math.sin(x * 0.08 + t * 2.5) * 6 * sc;
            if (x === 0) ctx.moveTo(x + 8, y); else ctx.lineTo(x + 8, y);
          }
          ctx.stroke();
          ctx.strokeStyle = 'rgba(250,204,21,0.45)';
          ctx.beginPath();
          for (let x = 0; x < W * 0.28; x += 6) {
            const y = H * 0.16 + Math.cos(x * 0.09 + t * 2.2) * 5 * sc;
            if (x === 0) ctx.moveTo(W * 0.70 + x, y); else ctx.lineTo(W * 0.70 + x, y);
          }
          ctx.stroke();
          // Left flank: Cute circular Gartic avatar (Boo Ghost with rosy cheeks)
          const ax = W * 0.14, ay = H * 0.48 + Math.sin(t * 1.9) * 3 * sc, ar = 21 * sc;
          ctx.fillStyle = '#c084fc'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3 * sc;
          ctx.beginPath(); ctx.arc(ax, ay, ar, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1e1b4b'; ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.arc(ax, ay, ar * 0.66, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#1e1b4b';
          ctx.beginPath(); ctx.arc(ax - 5 * sc, ay - 2 * sc, 2.3 * sc, 0, Math.PI * 2); ctx.arc(ax + 5 * sc, ay - 2 * sc, 2.3 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(ax, ay + 4 * sc, 2.6 * sc, 3.6 * sc, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(244,114,182,0.55)';
          ctx.beginPath(); ctx.arc(ax - 8 * sc, ay + 2 * sc, 2.6 * sc, 0, Math.PI * 2); ctx.arc(ax + 8 * sc, ay + 2 * sc, 2.6 * sc, 0, Math.PI * 2); ctx.fill();
          // Right flank: White telephone prompt bubble + yellow bouncing die!
          const bx = W * 0.84, by = H * 0.54 + Math.cos(t * 1.7) * 3 * sc;
          ctx.save(); ctx.translate(bx, by); ctx.rotate(0.06);
          ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1e1b4b'; ctx.lineWidth = 2.4 * sc;
          ctx.beginPath(); ctx.roundRect(-28 * sc, -17 * sc, 56 * sc, 34 * sc, 9 * sc); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#6366f1'; ctx.beginPath(); ctx.roundRect(-19 * sc, -8 * sc, 32 * sc, 5 * sc, 3 * sc); ctx.fill();
          ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.roundRect(-19 * sc, 2 * sc, 22 * sc, 4 * sc, 2 * sc); ctx.fill();
          // Yellow die badge on corner
          ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#1e1b4b'; ctx.lineWidth = 1.8 * sc;
          ctx.beginPath(); ctx.arc(22 * sc, 13 * sc, 8 * sc, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = '#1e1b4b';
          ctx.beginPath(); ctx.arc(20 * sc, 11 * sc, 1.4 * sc, 0, Math.PI * 2); ctx.arc(24 * sc, 15 * sc, 1.4 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        } else {
          // LLC CARDS: hand-drawn black ink on crisp white — fanned doodle cards with cat silhouette, spiral & sparkle star!
          const sc = Math.min(W / 380, H / 150);
          const drawDoodleCard = (ux, uy, ang, kind, i) => {
            ctx.save();
            ctx.translate(W * ux, H * uy + Math.sin(t * 1.5 + i) * 3 * sc);
            ctx.rotate(ang);
            const cw = 30 * sc, ch = 40 * sc;
            ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#111111'; ctx.lineWidth = Math.max(2, 2.5 * sc);
            ctx.beginPath(); ctx.roundRect(-cw / 2, -ch / 2, cw, ch, 3 * sc); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#111111'; ctx.strokeStyle = '#111111'; ctx.lineWidth = 1.8 * sc;
            if (kind === 'cat') {
              ctx.beginPath();
              ctx.moveTo(-8 * sc, 10 * sc); ctx.lineTo(-8 * sc, -6 * sc); ctx.lineTo(-4 * sc, -12 * sc);
              ctx.lineTo(-1 * sc, -6 * sc); ctx.lineTo(3 * sc, -6 * sc); ctx.lineTo(6 * sc, -12 * sc);
              ctx.lineTo(8 * sc, -6 * sc); ctx.lineTo(8 * sc, 10 * sc); ctx.closePath(); ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(-4 * sc, -1 * sc, 2.2 * sc, 2.2 * sc); ctx.fillRect(2 * sc, -1 * sc, 2.2 * sc, 2.2 * sc);
            } else if (kind === 'spiral') {
              ctx.beginPath();
              for (let a = 0; a < 14; a += 0.35) {
                const rr = a * 0.65 * sc;
                const sx = Math.cos(a) * rr, sy = Math.sin(a) * rr;
                if (a === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
              }
              ctx.stroke();
            } else {
              // 4-point hand-drawn sparkle star
              const r = 9 * sc;
              ctx.beginPath();
              ctx.moveTo(0, -r); ctx.quadraticCurveTo(0, 0, r, 0);
              ctx.quadraticCurveTo(0, 0, 0, r); ctx.quadraticCurveTo(0, 0, -r, 0);
              ctx.quadraticCurveTo(0, 0, 0, -r); ctx.closePath(); ctx.stroke();
            }
            ctx.restore();
          };
          drawDoodleCard(0.11, 0.52, -0.18, 'cat', 0);
          drawDoodleCard(0.21, 0.48, 0.08, 'spiral', 1);
          drawDoodleCard(0.79, 0.48, -0.08, 'star', 2);
          drawDoodleCard(0.89, 0.52, 0.18, 'cat', 3);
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
        } else if (motif === 'channels') {
          // LLC Powered Channels: floating broadcast video cards + red play badges + live scrubber bars
          const glow = ctx.createRadialGradient(W * 0.5, H * 0.5, 10, W * 0.5, H * 0.5, W * 0.56);
          glow.addColorStop(0, 'rgba(255,0,51,0.16)');
          glow.addColorStop(1, 'rgba(13,9,23,0)');
          ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
          const thumbs = [
            { x: 0.11, y: 0.28, w: 66, h: 40, sp: 0.7, ph: 0.2 },
            { x: 0.17, y: 0.74, w: 58, h: 34, sp: 0.9, ph: 1.9 },
            { x: 0.87, y: 0.26, w: 64, h: 38, sp: 0.8, ph: 3.1 },
            { x: 0.82, y: 0.75, w: 60, h: 36, sp: 0.65, ph: 4.5 },
          ];
          thumbs.forEach((c) => {
            const cx = W * c.x;
            const cy = H * c.y + Math.sin(t * c.sp + c.ph) * 4;
            const x0 = cx - c.w * 0.5, y0 = cy - c.h * 0.5;
            ctx.fillStyle = 'rgba(28, 18, 38, 0.92)';
            ctx.strokeStyle = 'rgba(255, 77, 109, 0.42)';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(x0, y0, c.w, c.h, 5); ctx.fill(); ctx.stroke();
            // Red YouTube play badge in center
            ctx.fillStyle = '#ff0033';
            ctx.beginPath(); ctx.roundRect(cx - 10, cy - 7, 20, 14, 4); ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(cx - 3, cy - 3.5); ctx.lineTo(cx + 4.5, cy); ctx.lineTo(cx - 3, cy + 3.5);
            ctx.closePath(); ctx.fill();
            // Animated playback progress bar at card bottom
            const prog = ((t * 0.18 + c.ph * 0.17) % 1);
            ctx.fillStyle = 'rgba(255,255,255,0.14)';
            ctx.fillRect(x0 + 5, y0 + c.h - 6, c.w - 10, 2.5);
            ctx.fillStyle = '#ff2b55';
            ctx.fillRect(x0 + 5, y0 + c.h - 6, (c.w - 10) * prog, 2.5);
          });
          // Subtle pulsing LIVE ring in upper-left corner
          const pulse = 0.5 + 0.5 * Math.sin(t * 3.8);
          ctx.fillStyle = `rgba(255, 0, 51, ${0.4 + pulse * 0.55})`;
          ctx.beginPath(); ctx.arc(W * 0.27, H * 0.22, 3.2, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = `rgba(255, 43, 85, ${(1 - pulse) * 0.55})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(W * 0.27, H * 0.22, 4 + pulse * 7, 0, Math.PI * 2); ctx.stroke();
        } else if (motif === 'cinema') {
          // Recommend Cinema Engine: scrolling 35mm filmstrip sprockets, warm golden projector beams & star ratings
          const beamL = ctx.createLinearGradient(0, 0, W * 0.42, H);
          beamL.addColorStop(0, 'rgba(251, 191, 36, 0.26)');
          beamL.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = beamL;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(W * (0.28 + Math.sin(t * 0.7) * 0.04), H);
          ctx.lineTo(0, H);
          ctx.closePath(); ctx.fill();
          const beamR = ctx.createLinearGradient(W, 0, W * 0.58, H);
          beamR.addColorStop(0, 'rgba(107, 147, 255, 0.26)');
          beamR.addColorStop(1, 'rgba(107, 147, 255, 0)');
          ctx.fillStyle = beamR;
          ctx.beginPath();
          ctx.moveTo(W, 0);
          ctx.lineTo(W * (0.72 + Math.cos(t * 0.6) * 0.04), H);
          ctx.lineTo(W, H);
          ctx.closePath(); ctx.fill();
          // Scrolling 35mm filmstrip rails top & bottom
          ctx.fillStyle = 'rgba(6, 10, 24, 0.78)';
          ctx.fillRect(0, 0, W, 17);
          ctx.fillRect(0, H - 17, W, 17);
          const spStep = 22;
          const spOff = (t * 24) % spStep;
          ctx.fillStyle = 'rgba(251, 191, 36, 0.42)';
          for (let x = -spStep + spOff; x < W + spStep; x += spStep) {
            ctx.beginPath(); ctx.roundRect(x, 4.5, 11, 8, 2); ctx.fill();
            ctx.beginPath(); ctx.roundRect(x, H - 12.5, 11, 8, 2); ctx.fill();
          }
          // Flanking movie poster silhouettes + twinkling golden 5-star sparks
          const drawStar = (sx, sy, r, alpha) => {
            ctx.fillStyle = `rgba(251, 191, 36, ${alpha})`;
            ctx.beginPath();
            for (let k = 0; k < 10; k++) {
              const a = -Math.PI / 2 + (k * Math.PI) / 5;
              const rad = k % 2 === 0 ? r : r * 0.44;
              const px = sx + Math.cos(a) * rad, py = sy + Math.sin(a) * rad;
              if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            }
            ctx.closePath(); ctx.fill();
          };
          const posters = [[0.10, 0.52, -0.07], [0.18, 0.48, 0.05], [0.83, 0.49, -0.05], [0.90, 0.53, 0.08]];
          posters.forEach(([ux, uy, rot], idx) => {
            ctx.save();
            ctx.translate(W * ux, H * uy + Math.sin(t * 1.1 + idx) * 2.5);
            ctx.rotate(rot);
            ctx.fillStyle = idx % 2 === 0 ? 'rgba(30, 46, 94, 0.9)' : 'rgba(42, 34, 72, 0.9)';
            ctx.strokeStyle = idx % 2 === 0 ? 'rgba(122, 164, 255, 0.55)' : 'rgba(251, 191, 36, 0.55)';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(-14, -20, 28, 40, 3); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(-9, -14, 18, 18);
            ctx.fillStyle = 'rgba(251,191,36,0.5)';
            ctx.fillRect(-9, 8, 13, 3);
            ctx.fillRect(-9, 13, 8, 2);
            ctx.restore();
          });
          drawStar(W * 0.25, H * 0.30, 5.5, 0.55 + 0.4 * Math.sin(t * 2.2));
          drawStar(W * 0.75, H * 0.70, 5.0, 0.55 + 0.4 * Math.sin(t * 2.2 + 1.8));
          drawStar(W * 0.78, H * 0.29, 3.8, 0.45 + 0.45 * Math.cos(t * 2.5));
        } else if (motif === 'shaders') {
          // lan4drcy Shader Lab: parametric glowing Lissajous / plasma shader curves
          ctx.strokeStyle = 'rgba(102, 240, 255, 0.08)'; ctx.lineWidth = 1;
          for (let y = 24; y < H; y += 24) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
          for (let layer = 0; layer < 3; layer++) {
            ctx.strokeStyle = layer === 0 ? 'rgba(102,240,255,0.68)' : layer === 1 ? 'rgba(168,85,247,0.48)' : 'rgba(56,189,248,0.34)';
            ctx.lineWidth = layer === 0 ? 2 : 1.3;
            ctx.beginPath();
            for (let i = 0; i <= 90; i++) {
              const p = (i / 90) * Math.PI * 2;
              const x = W * 0.5 + Math.sin(p * (2 + layer) + t * (0.9 + layer * 0.3)) * W * 0.42;
              const y = H * 0.5 + Math.sin(p * (3 + layer) + t * 1.1 + layer) * H * 0.34;
              if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        } else if (motif === 'portfolio') {
          // Cooper City Previews: crisp floating miniature web browser wireframes over a blueprint grid
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)'; ctx.lineWidth = 1;
          for (let x = 24; x < W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
          for (let y = 24; y < H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
          const wins = [[0.14, 0.52, 72, 48, 0], [0.86, 0.48, 72, 48, 2.2]];
          wins.forEach(([ux, uy, ww, wh, ph]) => {
            const x0 = W * ux - ww * 0.5;
            const y0 = H * uy - wh * 0.5 + Math.sin(t * 1.2 + ph) * 3.5;
            ctx.fillStyle = 'rgba(15, 23, 36, 0.92)';
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.roundRect(x0, y0, ww, wh, 5); ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
            ctx.fillRect(x0 + 1, y0 + 1, ww - 2, 11);
            ['#f87171', '#fbbf24', '#4ade80'].forEach((dc, di) => {
              ctx.fillStyle = dc;
              ctx.beginPath(); ctx.arc(x0 + 7 + di * 6, y0 + 6.5, 1.8, 0, Math.PI * 2); ctx.fill();
            });
            ctx.fillStyle = 'rgba(251, 191, 36, 0.36)';
            ctx.fillRect(x0 + 7, y0 + 18, ww - 14, 10);
            ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
            ctx.fillRect(x0 + 7, y0 + 32, (ww - 18) * 0.5, 10);
            ctx.fillRect(x0 + 11 + (ww - 18) * 0.5, y0 + 32, (ww - 18) * 0.5, 10);
          });
        } else {
          // MIMIC Voice Cloning Studio: dual mirrored voice-clone oscilloscope (coral source -> cyan clone)
          ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(0, H * 0.5); ctx.lineTo(W, H * 0.5); ctx.stroke();
          // Vertical phase-lock mirror spine
          ctx.strokeStyle = 'rgba(56,232,255,0.22)';
          ctx.setLineDash([4, 4]);
          ctx.beginPath(); ctx.moveTo(W * 0.5, 14); ctx.lineTo(W * 0.5, H - 14); ctx.stroke();
          ctx.setLineDash([]);
          const drawVoice = (xStart, xEnd, col, freqMul, phaseOff) => {
            ctx.strokeStyle = col;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            for (let x = xStart; x <= xEnd; x += 3) {
              const u = (x - xStart) / Math.max(1, xEnd - xStart);
              const env = Math.sin(u * Math.PI);
              const wave =
                Math.sin(x * 0.055 * freqMul + t * 3.2 + phaseOff) * 0.55 +
                Math.sin(x * 0.12 - t * 2.1 + phaseOff) * 0.35 +
                Math.cos(x * 0.025 + t * 1.6) * 0.25;
              const y = H * 0.5 + wave * env * H * 0.32;
              if (x === xStart) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.stroke();
          };
          // Faint mirrored echo traces
          drawVoice(10, W * 0.5, 'rgba(244,63,94,0.26)', 1.25, 0.9);
          drawVoice(W * 0.5, W - 10, 'rgba(56,232,255,0.26)', 1.25, 0.9);
          // Primary live source (coral) -> cloned (electric cyan) voice traces
          drawVoice(10, W * 0.5, '#f43f5e', 1.0, 0);
          drawVoice(W * 0.5, W - 10, '#38e8ff', 1.0, 0);
          // Harmonic voiceprint sample nodes
          for (let i = 1; i <= 5; i++) {
            const lx = (W * 0.5) * (i / 6);
            const rx = W - lx;
            const env = Math.sin((i / 6) * Math.PI);
            const yOff = Math.sin(lx * 0.055 + t * 3.2) * env * H * 0.22;
            ctx.fillStyle = '#fb7185';
            ctx.beginPath(); ctx.arc(lx, H * 0.5 + yOff, 2.6, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#67e8f9';
            ctx.beginPath(); ctx.arc(rx, H * 0.5 + yOff, 2.6, 0, Math.PI * 2); ctx.fill();
          }
        }
        break;
      }

      case 'cosmic-lab': {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        if (motif === 'tunnel') {
          // Perspective: nested receding corridor frames + flanking rotating wireframe cube & isometric optical prism
          for (let i = 1; i <= 7; i++) {
            const s = Math.pow(((i + (t * 0.5) % 1) / 8), 1.5);
            ctx.strokeStyle = `rgba(232,199,131,${0.12 + s * 0.35})`;
            ctx.lineWidth = 1.2;
            ctx.strokeRect(W * (0.5 - s * 0.48), H * (0.5 - s * 0.46), W * s * 0.96, H * s * 0.92);
          }
          // Left flank: glowing isometric pink/blue impossible block (matching Perspective's 'P'!)
          const sc = Math.min(W / 380, H / 150);
          const lx = W * 0.14, ly = H * 0.5 + Math.sin(t * 1.5) * 4 * sc, sz = 16 * sc;
          ctx.fillStyle = '#7dd3fc';
          ctx.beginPath(); ctx.moveTo(lx, ly - sz); ctx.lineTo(lx + sz * 0.9, ly - sz * 0.45); ctx.lineTo(lx, ly + sz * 0.1); ctx.lineTo(lx - sz * 0.9, ly - sz * 0.45); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#f472b6';
          ctx.beginPath(); ctx.moveTo(lx, ly + sz * 0.1); ctx.lineTo(lx + sz * 0.9, ly - sz * 0.45); ctx.lineTo(lx + sz * 0.9, ly + sz * 0.65); ctx.lineTo(lx, ly + sz * 1.15); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#60a5fa';
          ctx.beginPath(); ctx.moveTo(lx, ly + sz * 0.1); ctx.lineTo(lx - sz * 0.9, ly - sz * 0.45); ctx.lineTo(lx - sz * 0.9, ly + sz * 0.65); ctx.lineTo(lx, ly + sz * 1.15); ctx.closePath(); ctx.fill();
          // Right flank: rotating golden 3D wireframe cube
          const rx = W * 0.86, ry = H * 0.5, rr = 14 * sc;
          const ca = Math.cos(t * 0.8), sa = Math.sin(t * 0.8);
          const pts = [];
          for (let i = 0; i < 8; i++) {
            const x = i & 1 ? 1 : -1, y = i & 2 ? 1 : -1, z = i & 4 ? 1 : -1;
            const nx = x * ca - z * sa, nz = x * sa + z * ca;
            const p = 1 / (2.7 - nz * 0.5);
            pts.push([rx + nx * p * rr * 2.1, ry + (y * 0.85 + nz * 0.25) * p * rr * 2.1]);
          }
          ctx.strokeStyle = 'rgba(232,199,131,0.85)'; ctx.lineWidth = 1.4 * sc;
          ctx.beginPath();
          for (let i = 0; i < 8; i++) {
            for (let b = 1; b < 8; b <<= 1) {
              if ((i & b) === 0) { ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[i | b][0], pts[i | b][1]); }
            }
          }
          ctx.stroke();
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
        } else if (motif === 'planets') {
          // Planet Lab: tactile charcoal-outlined studio beaker on the left + ringed planet & black hole on the right!
          const INK = '#1f2329';
          const sc = Math.min(W / 320, H / 130);
          // Soft pastel studio halos flanking the center wordmark
          const gL = ctx.createRadialGradient(W * 0.16, H * 0.54, 4, W * 0.16, H * 0.54, H * 0.58);
          gL.addColorStop(0, 'rgba(185,150,255,0.22)'); gL.addColorStop(1, 'rgba(185,150,255,0)');
          ctx.fillStyle = gL; ctx.fillRect(0, 0, W, H);
          const gR = ctx.createRadialGradient(W * 0.84, H * 0.52, 4, W * 0.84, H * 0.52, H * 0.58);
          gR.addColorStop(0, 'rgba(110,214,255,0.22)'); gR.addColorStop(1, 'rgba(110,214,255,0)');
          ctx.fillStyle = gR; ctx.fillRect(0, 0, W, H);

          // Delicate dashed orbital arc connecting the bench
          ctx.save();
          ctx.setLineDash([5 * sc, 5 * sc]);
          ctx.lineDashOffset = -t * 14 * sc;
          ctx.strokeStyle = 'rgba(31,35,41,0.14)';
          ctx.lineWidth = Math.max(1.2, 1.5 * sc);
          ctx.beginPath();
          ctx.ellipse(W * 0.5, H * 0.54, W * 0.42, H * 0.42, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();

          // LEFT: Charcoal-outlined Planet Lab beaker with swirling cosmic liquid & tiny Bunsen flame
          ctx.save();
          const bx = W * 0.145, by = H * 0.53 + Math.sin(t * 1.4) * 2.5 * sc;
          ctx.translate(bx, by);
          ctx.rotate(-0.1 + Math.sin(t * 1.8) * 0.04);
          const bw = 24 * sc, bh = 30 * sc, rc = 7 * sc;
          // Little flickering Bunsen flame underneath
          const fl = (9 + Math.sin(t * 11) * 1.6) * sc;
          ctx.beginPath();
          ctx.moveTo(-8 * sc, bh * 0.62);
          ctx.quadraticCurveTo(-5 * sc, bh * 0.62 - fl * 0.6, 0, bh * 0.62 - fl);
          ctx.quadraticCurveTo(5 * sc, bh * 0.62 - fl * 0.6, 8 * sc, bh * 0.62);
          ctx.closePath();
          ctx.fillStyle = '#ff8547'; ctx.fill();
          ctx.lineWidth = Math.max(1.5, 2 * sc); ctx.strokeStyle = INK; ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-4 * sc, bh * 0.61);
          ctx.quadraticCurveTo(0, bh * 0.61 - fl * 0.55, 4 * sc, bh * 0.61);
          ctx.closePath();
          ctx.fillStyle = '#ffe066'; ctx.fill();

          function beakerPath() {
            ctx.beginPath();
            ctx.moveTo(-bw * 0.66, -bh * 0.56);
            ctx.quadraticCurveTo(-bw * 0.52, -bh * 0.5, -bw * 0.5, -bh * 0.38);
            ctx.lineTo(-bw * 0.5, bh * 0.46 - rc);
            ctx.arcTo(-bw * 0.5, bh * 0.46, -bw * 0.5 + rc, bh * 0.46, rc);
            ctx.lineTo(bw * 0.5 - rc, bh * 0.46);
            ctx.arcTo(bw * 0.5, bh * 0.46, bw * 0.5, bh * 0.46 - rc, rc);
            ctx.lineTo(bw * 0.5, -bh * 0.38);
            ctx.quadraticCurveTo(bw * 0.52, -bh * 0.5, bw * 0.62, -bh * 0.54);
          }
          // Glass fill + swirling fluid clipped inside
          ctx.save();
          beakerPath(); ctx.closePath();
          ctx.fillStyle = '#e5f1fb'; ctx.fill();
          ctx.clip();
          const sw = Math.sin(t * 2.5) * 3 * sc;
          ctx.fillStyle = '#b494ff'; ctx.fillRect(-bw, -bh * 0.08, bw * 2, bh);
          ctx.fillStyle = '#6fd2eb';
          ctx.beginPath(); ctx.moveTo(-bw, 0 + sw); ctx.quadraticCurveTo(0, -6 * sc - sw, bw, 2 * sc + sw); ctx.lineTo(bw, bh); ctx.lineTo(-bw, bh); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ff7eb8';
          ctx.beginPath(); ctx.moveTo(-bw, 6 * sc - sw); ctx.quadraticCurveTo(0, 12 * sc + sw, bw, 5 * sc - sw); ctx.lineTo(bw, bh); ctx.lineTo(-bw, bh); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#ffd86b';
          ctx.beginPath(); ctx.moveTo(-bw, 11 * sc + sw * 0.6); ctx.quadraticCurveTo(0, 7 * sc, bw, 12 * sc); ctx.lineTo(bw, bh); ctx.lineTo(-bw, bh); ctx.closePath(); ctx.fill();
          // Tiny rising bubbles
          for (let b = 0; b < 3; b++) {
            const prog = (t * 0.65 + b * 0.34) % 1;
            const bux = (-5 + b * 5 + Math.sin(t * 3 + b) * 1.5) * sc;
            const buy = (12 - prog * 18) * sc;
            ctx.fillStyle = 'rgba(255,255,255,0.75)';
            ctx.beginPath(); ctx.arc(bux, buy, (1.6 + (b % 2) * 0.6) * sc, 0, Math.PI * 2); ctx.fill();
            ctx.lineWidth = Math.max(1, 1.1 * sc); ctx.strokeStyle = INK; ctx.stroke();
          }
          ctx.restore();
          // Glass shine + bold charcoal outline
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.beginPath(); ctx.roundRect(-bw * 0.38, -bh * 0.3, 3.2 * sc, bh * 0.48, 1.6 * sc); ctx.fill();
          beakerPath();
          ctx.lineWidth = Math.max(2.2, 2.7 * sc); ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
          ctx.beginPath(); ctx.ellipse(-bw * 0.02, -bh * 0.55, bw * 0.62, 2.8 * sc, 0, 0, Math.PI * 2);
          ctx.lineWidth = Math.max(1.8, 2.1 * sc); ctx.stroke();
          ctx.restore();

          // RIGHT: Charcoal-outlined Ringed Planet (back ring -> planet -> front ring)
          ctx.save();
          const px = W * 0.855, py = H * 0.52 + Math.cos(t * 1.3) * 3 * sc, pr = 17.5 * sc;
          ctx.translate(px, py);
          ctx.rotate(-0.24);
          function drawRingHalf(front) {
            ctx.save();
            ctx.beginPath();
            if (front) ctx.rect(-pr * 2.2, 0, pr * 4.4, pr * 2.2);
            else ctx.rect(-pr * 2.2, -pr * 2.2, pr * 4.4, pr * 2.2 + 1);
            ctx.clip();
            ctx.beginPath(); ctx.ellipse(0, 0, pr * 1.78, pr * 0.52, 0, 0, Math.PI * 2);
            ctx.lineWidth = Math.max(4.5, 6.2 * sc); ctx.strokeStyle = INK; ctx.stroke();
            ctx.lineWidth = Math.max(2.5, 3.2 * sc); ctx.strokeStyle = '#ffd86b'; ctx.stroke();
            ctx.restore();
          }
          drawRingHalf(false);
          // Planet body
          ctx.save();
          ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.fillStyle = '#4aa8f0'; ctx.fill(); ctx.clip();
          ctx.fillStyle = '#67c275';
          ctx.beginPath(); ctx.ellipse(-pr * 0.3 + Math.sin(t * 0.6) * pr * 0.25, -pr * 0.15, pr * 0.62, pr * 0.36, 0.25, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(pr * 0.45 + Math.sin(t * 0.6) * pr * 0.2, pr * 0.38, pr * 0.55, pr * 0.28, -0.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath(); ctx.ellipse(-pr * 0.38, -pr * 0.42, pr * 0.24, pr * 0.12, -0.7, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
          ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2);
          ctx.lineWidth = Math.max(2.2, 2.7 * sc); ctx.strokeStyle = INK; ctx.stroke();
          drawRingHalf(true);
          ctx.restore();

          // Mini Black Hole (upper right-mid) & Mini Golden Star (upper left-mid)
          ctx.save();
          const bhx = W * 0.72, bhy = H * 0.24 + Math.sin(t * 1.7 + 1) * 2.2 * sc, bhr = 7.2 * sc;
          ctx.translate(bhx, bhy); ctx.rotate(0.22);
          ctx.beginPath(); ctx.ellipse(0, 0, bhr * 2.05, bhr * 0.58, 0, 0, Math.PI * 2);
          ctx.lineWidth = Math.max(3, 4.2 * sc); ctx.strokeStyle = INK; ctx.stroke();
          ctx.lineWidth = Math.max(1.8, 2.3 * sc); ctx.strokeStyle = '#ff9f43'; ctx.stroke();
          ctx.fillStyle = '#14151c'; ctx.beginPath(); ctx.arc(0, 0, bhr, 0, Math.PI * 2); ctx.fill();
          ctx.lineWidth = Math.max(1.4, 1.8 * sc); ctx.strokeStyle = '#ffd86b'; ctx.stroke();
          ctx.restore();

          // Twinkling 4-point pastel stars
          const stars = [[0.27, 0.25, '#ffd85c', 6.5], [0.76, 0.80, '#ff8ac4', 5.5], [0.25, 0.81, '#6ef7ff', 5.0], [0.93, 0.22, '#c9a7ff', 5.2]];
          stars.forEach(([sx, sy, col, sz], idx) => {
            const pulse = (0.75 + 0.28 * Math.sin(t * 3 + idx * 1.7)) * sz * sc;
            const x0 = W * sx, y0 = H * sy;
            ctx.beginPath();
            ctx.moveTo(x0, y0 - pulse); ctx.quadraticCurveTo(x0, y0, x0 + pulse, y0);
            ctx.quadraticCurveTo(x0, y0, x0, y0 + pulse); ctx.quadraticCurveTo(x0, y0, x0 - pulse, y0);
            ctx.quadraticCurveTo(x0, y0, x0, y0 - pulse); ctx.closePath();
            ctx.fillStyle = col; ctx.fill();
            ctx.lineWidth = Math.max(1, 1.2 * sc); ctx.strokeStyle = INK; ctx.stroke();
          });
        } else if (motif === 'rng') {
          // TEST YOUR LUCK (RNG): deep black velvet + rotating golden/prismatic aura beams + mythic 4-point sparkles + signature warm pixel floor strip!
          const cx = W * 0.5, cy = H * 0.46;
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.32);
          for (let i = 0; i < 14; i++) {
            ctx.rotate(Math.PI / 7);
            ctx.fillStyle = i % 3 === 0 ? 'rgba(250,204,21,0.18)' : i % 3 === 1 ? 'rgba(192,132,252,0.15)' : 'rgba(56,189,248,0.12)';
            ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -W); ctx.lineTo(14, -W); ctx.closePath(); ctx.fill();
          }
          ctx.restore();
          // Orbiting golden/prismatic rarity star-flares on flanks
          const stars = [[0.13, 0.34, '#facc15', 11], [0.22, 0.70, '#c084fc', 8], [0.87, 0.36, '#fde047', 12], [0.78, 0.70, '#38bdf8', 8], [0.07, 0.62, '#f43f5e', 6.5]];
          stars.forEach(([ux, uy, col, sz], i) => {
            const sx = W * ux, sy = H * uy + Math.sin(t * 2.1 + i * 1.4) * 5;
            const sr = sz * (0.78 + 0.24 * Math.sin(t * 3.2 + i * 2));
            ctx.fillStyle = col;
            ctx.beginPath();
            ctx.moveTo(sx, sy - sr); ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
            ctx.quadraticCurveTo(sx, sy, sx, sy + sr); ctx.quadraticCurveTo(sx, sy, sx - sr, sy);
            ctx.quadraticCurveTo(sx, sy, sx, sy - sr); ctx.closePath(); ctx.fill();
          });
          // Signature Test Your Luck warm gold-brown pixel tiled floor strip at bottom
          const tileSz = 7;
          const fy = H - tileSz - 2;
          for (let x = 0; x < W; x += tileSz) {
            ctx.fillStyle = ((x / tileSz) | 0) % 2 === 0 ? '#3b2c1a' : '#2b2013';
            ctx.fillRect(x, fy, tileSz - 1, tileSz);
            ctx.fillStyle = '#5c4529';
            ctx.fillRect(x, fy, tileSz - 1, 1.5);
          }
        } else {
          // Sorcery / fallback: subtle orbital rings & glowing flank orbs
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

      /* ---- 20 Unique Offline Arcade Rift Scenes ---- */
      case 'oa-slime': {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#07241c'); g.addColorStop(1, '#102e25');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // Squishy wobbling slime blobs flanking left & right
        const blobs = [
          [W * 0.16, H * 0.52, H * 0.44, '#10b981', '#6ee7b7', 0],
          [W * 0.84, H * 0.50, H * 0.42, '#ec4899', '#f9a8d4', 2.1],
          [W * 0.50, H * 0.86, H * 0.30, '#34d399', '#a7f3d0', 4.0],
        ];
        blobs.forEach(([bx, by, rad, cMain, cHi, ph]) => {
          ctx.beginPath();
          for (let i = 0; i <= 24; i++) {
            const a = (i / 24) * Math.PI * 2;
            const r = rad * (1 + 0.11 * Math.sin(a * 3 + t * 2.2 + ph) + 0.06 * Math.cos(a * 5 - t * 1.6));
            const px = bx + Math.cos(a) * r, py = by + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = cMain; ctx.fill();
          ctx.beginPath();
          ctx.ellipse(bx - rad * 0.25, by - rad * 0.28, rad * 0.32, rad * 0.14, -0.45, 0, Math.PI * 2);
          ctx.fillStyle = cHi; ctx.globalAlpha = 0.65; ctx.fill(); ctx.globalAlpha = 1;
        });
        // Floating yellow/white foam beads & rising bubbles
        for (let i = 0; i < 16; i++) {
          const px = ((i * 67 + Math.sin(t + i) * 14) % W + W) % W;
          const py = ((i * 41 + Math.cos(t * 1.2 + i) * 10) % H + H) % H;
          ctx.beginPath(); ctx.arc(px, py, 3 + (i % 3), 0, Math.PI * 2);
          ctx.fillStyle = i % 2 ? '#fef08a' : '#ffffff';
          ctx.globalAlpha = 0.72; ctx.fill(); ctx.globalAlpha = 1;
        }
        break;
      }

      case 'oa-sand-cut': {
        ctx.fillStyle = '#1b1612'; ctx.fillRect(0, 0, W, H);
        const bands = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7'];
        const padY = H * 0.12, blockH = H * 0.76;
        const cutX = W * (0.14 + ((t * 0.22) % 0.74));
        const bh = blockH / bands.length;
        // Intact rainbow kinetic sand block on left/right of cut
        for (let b = 0; b < bands.length; b++) {
          const y = padY + b * bh;
          ctx.fillStyle = bands[b];
          ctx.fillRect(0, y, Math.max(0, cutX - 10), bh + 0.8);
          ctx.fillRect(cutX + 10, y, W - cutX, bh + 0.8);
          // Speckled sand grain highlights
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          for (let g = 0; g < 10; g++) {
            const gx = ((g * 47 + b * 23) % W);
            if (Math.abs(gx - cutX) > 12) ctx.fillRect(gx, y + ((g * 7) % Math.max(2, bh - 2)), 2.5, 2.5);
          }
        }
        // Cascading crumbling sand grains right along the cut line
        for (let i = 0; i < 24; i++) {
          const prog = ((t * 1.4 + i * 0.19) % 1);
          const gx = cutX + Math.sin(i * 4.1) * (6 + prog * 18);
          const gy = padY + prog * blockH;
          ctx.fillStyle = bands[i % bands.length];
          ctx.fillRect(gx, gy, 3.5, 3.5);
        }
        // Gleaming slicing blade
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(cutX - 2, padY - 12, 4, blockH + 14);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(cutX + 1.5, padY - 12, 2, blockH + 14);
        break;
      }

      case 'oa-rhythm': {
        ctx.fillStyle = '#090b15'; ctx.fillRect(0, 0, W, H);
        const lanes = 6;
        const lw = W / lanes;
        const laneCols = ['#38bdf8', '#f472b6', '#a78bfa', '#facc15', '#38bdf8', '#f472b6'];
        for (let i = 0; i < lanes; i++) {
          ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(i * lw, 0); ctx.lineTo(i * lw, H); ctx.stroke();
          // Falling illuminated tiles
          const ty = ((t * 78 + i * 57) % (H + 56)) - 56;
          const tg = ctx.createLinearGradient(0, ty, 0, ty + 48);
          tg.addColorStop(0, '#ffffff'); tg.addColorStop(0.35, laneCols[i]); tg.addColorStop(1, '#1e293b');
          ctx.fillStyle = tg;
          ctx.beginPath(); ctx.roundRect(i * lw + 5, ty, lw - 10, 46, 7); ctx.fill();
        }
        // Hit zone neon line + beat pulses
        const hy = H * 0.78;
        ctx.fillStyle = 'rgba(56,189,248,0.12)'; ctx.fillRect(0, hy - 12, W, 24);
        ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(0, hy); ctx.lineTo(W, hy); ctx.stroke();
        const pr = 10 + ((t * 40) % 26);
        ctx.strokeStyle = `rgba(244,114,182,${1 - pr / 38})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(W * 0.18, hy, pr, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(W * 0.82, hy, pr, 0, Math.PI * 2); ctx.stroke();
        break;
      }

      case 'oa-popit': {
        ctx.fillStyle = '#181022'; ctx.fillRect(0, 0, W, H);
        const rows = 4, cols = Math.max(7, Math.round(W / 38));
        const rowCols = ['#f43f5e', '#fb923c', '#facc15', '#4ade80'];
        const cw = W / cols, ch = H / rows;
        const rad = Math.min(cw, ch) * 0.36;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const cx = (c + 0.5) * cw, cy = (r + 0.5) * ch;
            const popped = Math.sin(t * 2.2 - (c * 0.55 + r * 0.7)) > 0.35;
            ctx.beginPath(); ctx.arc(cx, cy, popped ? rad * 0.84 : rad, 0, Math.PI * 2);
            ctx.fillStyle = rowCols[r % rowCols.length];
            ctx.globalAlpha = popped ? 0.45 : 0.92;
            ctx.fill();
            ctx.globalAlpha = 1;
            if (!popped) {
              ctx.beginPath(); ctx.arc(cx - rad * 0.28, cy - rad * 0.28, rad * 0.28, 0, Math.PI * 2);
              ctx.fillStyle = 'rgba(255,255,255,0.52)'; ctx.fill();
            } else {
              ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2;
              ctx.beginPath(); ctx.arc(cx, cy, rad * 0.76, 0, Math.PI * 2); ctx.stroke();
            }
          }
        }
        break;
      }

      case 'oa-soap': {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#faf5ff'); g.addColorStop(1, '#f3e8ff');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // Scored pastel soap cube lines
        ctx.strokeStyle = 'rgba(168,85,247,0.22)'; ctx.lineWidth = 1.2;
        for (let x = 22; x < W; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 18; y < H; y += 22) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        // Curly pastel soap ribbons swirling on flanks
        const curlCols = ['#c084fc', '#f472b6', '#a855f7', '#fb7185'];
        for (let i = 0; i < 14; i++) {
          const side = i % 2 === 0 ? 0.14 : 0.86;
          const cx = W * side + Math.sin(i * 2.4 + t * 0.9) * (W * 0.11);
          const cy = ((i * 29 - t * 24) % (H + 24) + H + 24) % (H + 24) - 12;
          ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 1.4 + i);
          ctx.strokeStyle = curlCols[i % curlCols.length]; ctx.lineWidth = 4; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(0, 0, 8 + (i % 4) * 2.5, 0, Math.PI * 1.45); ctx.stroke();
          ctx.restore();
        }
        break;
      }

      case 'oa-alchemy': {
        ctx.fillStyle = '#120f0d'; ctx.fillRect(0, 0, W, H);
        // Pixel sand dunes + water pool + crackling lava embers
        const p = 4;
        for (let x = 0; x < W; x += p) {
          const sandH = Math.floor((H * 0.32 + Math.sin(x * 0.045) * H * 0.14) / p) * p;
          ctx.fillStyle = x % 8 === 0 ? '#facc15' : '#eab308';
          ctx.fillRect(x, H - sandH, p, sandH);
          if (x > W * 0.34 && x < W * 0.66) {
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(x, H - Math.floor(H * 0.24 / p) * p, p, p * 3);
          }
        }
        // Pouring golden sand stream + rising fire pixels
        const streamX = Math.floor((W * 0.18) / p) * p;
        for (let i = 0; i < 10; i++) {
          const sy = Math.floor((((t * 48 + i * 11) % (H * 0.72))) / p) * p;
          ctx.fillStyle = '#fde047'; ctx.fillRect(streamX + ((i % 3) - 1) * p, sy, p, p);
        }
        for (let i = 0; i < 14; i++) {
          const fx = Math.floor((W * 0.80 + Math.sin(i * 3.1 + t * 4) * 14) / p) * p;
          const fy = Math.floor((H * 0.78 - ((t * 36 + i * 9) % (H * 0.65))) / p) * p;
          ctx.fillStyle = i % 2 ? '#f97316' : '#ef4444';
          ctx.fillRect(fx, fy, p, p);
        }
        break;
      }

      case 'oa-stack': {
        ctx.fillStyle = '#120e17'; ctx.fillRect(0, 0, W, H);
        const layers = 7;
        const bh = H / (layers + 1.4);
        for (let i = 0; i < layers; i++) {
          const bw = W * (0.84 - i * 0.06);
          const bx = (W - bw) / 2;
          const by = H - (i + 1) * (bh + 2);
          ctx.fillStyle = `hsl(${335 + i * 16}, 82%, 58%)`;
          ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 4); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.22)';
          ctx.fillRect(bx + 3, by + 2, bw - 6, 3);
        }
        // Active sliding top block
        const topW = W * 0.36;
        const slideX = W * 0.5 - topW * 0.5 + Math.sin(t * 2.4) * (W * 0.28);
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.roundRect(slideX, 8, topW, bh, 4); ctx.fill();
        break;
      }

      case 'oa-slice': {
        ctx.fillStyle = '#091219'; ctx.fillRect(0, 0, W, H);
        // Flying neon fruits/orbs on flanks
        const fruits = [[0.14, 0.35, 16, '#f43f5e'], [0.22, 0.72, 13, '#facc15'], [0.84, 0.32, 15, '#4ade80'], [0.78, 0.70, 14, '#fb923c']];
        fruits.forEach(([ux, uy, r, col], i) => {
          const fx = W * ux, fy = H * uy + Math.sin(t * 2.2 + i * 1.4) * 12;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(fx, fy, r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath(); ctx.arc(fx - r * 0.3, fy - r * 0.3, r * 0.25, 0, Math.PI * 2); ctx.fill();
        });
        // Sweeping glowing cyan katana slashes
        const slashP = (t * 0.9) % 1;
        ctx.save();
        ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.shadowColor = '#22d3ee'; ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(W * 0.05, H * 0.85);
        ctx.quadraticCurveTo(W * 0.5, H * (0.2 + slashP * 0.25), W * 0.95, H * 0.14);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.restore();
        break;
      }

      case 'oa-orbit': {
        ctx.fillStyle = '#0b0d17'; ctx.fillRect(0, 0, W, H);
        const cx = W * 0.5, cy = H * 0.5, R = Math.min(W, H) * 0.42;
        ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 7;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = 'rgba(56,189,248,0.16)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, R * 1.45, 0, Math.PI * 2); ctx.stroke();
        // Golden lock arc
        ctx.strokeStyle = '#facc15'; ctx.lineWidth = 9; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(cx, cy, R, -0.7, 0.4); ctx.stroke();
        // Orbiting bright comet
        const a = t * 2.1;
        const ox = cx + Math.cos(a) * R, oy = cy + Math.sin(a) * R;
        ctx.fillStyle = '#ffffff'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(ox, oy, 7, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
        break;
      }

      case 'oa-color-dash': {
        ctx.fillStyle = '#0e0a17'; ctx.fillRect(0, 0, W, H);
        const cols = ['#f43f5e', '#facc15', '#38bdf8', '#a855f7'];
        [[W * 0.17, H * 0.5, H * 0.36, 1], [W * 0.83, H * 0.5, H * 0.36, -1]].forEach(([cx, cy, r, d]) => {
          for (let s = 0; s < 4; s++) {
            const a0 = t * 1.3 * d + s * Math.PI * 0.5;
            ctx.beginPath(); ctx.arc(cx, cy, r, a0 + 0.08, a0 + Math.PI * 0.5 - 0.08);
            ctx.strokeStyle = cols[s]; ctx.lineWidth = 9; ctx.stroke();
          }
          const by = cy + Math.sin(t * 3.1 * d) * 14;
          ctx.fillStyle = cols[Math.floor(t) % 4];
          ctx.beginPath(); ctx.arc(cx, by, 7, 0, Math.PI * 2); ctx.fill();
        });
        break;
      }

      case 'oa-rng': {
        ctx.fillStyle = '#100d0a'; ctx.fillRect(0, 0, W, H);
        const cx = W * 0.5, cy = H * 0.5;
        // Spinning golden/violet aura rays
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.35);
        for (let i = 0; i < 12; i++) {
          ctx.rotate(Math.PI / 6);
          ctx.fillStyle = i % 2 ? 'rgba(250,204,21,0.16)' : 'rgba(192,132,252,0.14)';
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -W); ctx.lineTo(14, -W); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        // Floating 4-point rarity sparkles
        const stars = [[0.14, 0.32, '#fde047'], [0.22, 0.72, '#c084fc'], [0.84, 0.34, '#38bdf8'], [0.88, 0.70, '#fde047']];
        stars.forEach(([ux, uy, col], i) => {
          const sx = W * ux, sy = H * uy + Math.sin(t * 2 + i) * 5;
          const sr = 8 + Math.sin(t * 3 + i * 2) * 3;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(sx, sy - sr); ctx.lineTo(sx + sr * 0.3, sy - sr * 0.3);
          ctx.lineTo(sx + sr, sy); ctx.lineTo(sx + sr * 0.3, sy + sr * 0.3);
          ctx.lineTo(sx, sy + sr); ctx.lineTo(sx - sr * 0.3, sy + sr * 0.3);
          ctx.lineTo(sx - sr, sy); ctx.lineTo(sx - sr * 0.3, sy - sr * 0.3);
          ctx.closePath(); ctx.fill();
        });
        break;
      }

      case 'oa-typefall': {
        ctx.fillStyle = '#08101c'; ctx.fillRect(0, 0, W, H);
        const chars = ['R', 'I', 'F', 'T', 'N', 'E', 'O', 'N', 'Z', 'A'];
        ctx.font = '800 16px ui-monospace, monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let i = 0; i < 10; i++) {
          const lx = W * (0.08 + i * 0.092);
          const ly = ((t * 42 + i * 31) % (H + 28)) - 14;
          ctx.fillStyle = i % 3 === 0 ? '#fde047' : '#38bdf8';
          ctx.globalAlpha = 0.78;
          ctx.fillText(chars[i], lx, ly);
        }
        ctx.globalAlpha = 1;
        // Cyan laser beam zapping a falling letter
        const tx = W * (0.08 + (Math.floor(t * 1.6) % 10) * 0.092);
        ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(W * 0.5, H); ctx.lineTo(tx, H * 0.36); ctx.stroke();
        break;
      }

      case 'oa-snake': {
        ctx.fillStyle = '#09140e'; ctx.fillRect(0, 0, W, H);
        const g = 6;
        ctx.strokeStyle = 'rgba(74,222,128,0.08)'; ctx.lineWidth = 1;
        for (let x = 0; x < W; x += g * 2) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        // Winding pixel snake across the card
        const segs = 14;
        for (let i = segs - 1; i >= 0; i--) {
          const sx = Math.floor((((t * 28 - i * 6) % (W + 40) + W + 40) % (W + 40) - 20) / g) * g;
          const sy = Math.floor((H * 0.5 + Math.sin((t * 2.2 - i * 0.38)) * (H * 0.28)) / g) * g;
          ctx.fillStyle = i === 0 ? '#bbf7d0' : i % 2 ? '#4ade80' : '#22c55e';
          ctx.fillRect(sx, sy, g - 1, g - 1);
        }
        // Pulsing crimson pixel apples
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(Math.floor(W * 0.82 / g) * g, Math.floor(H * 0.3 / g) * g, g, g);
        ctx.fillRect(Math.floor(W * 0.16 / g) * g, Math.floor(H * 0.72 / g) * g, g, g);
        break;
      }

      case 'oa-bricks': {
        ctx.fillStyle = '#140e0b'; ctx.fillRect(0, 0, W, H);
        const bCols = ['#f43f5e', '#fb923c', '#facc15', '#38bdf8'];
        const cols = 8, bw = (W - 20) / cols, bh = 11;
        for (let r = 0; r < 4; r++) {
          for (let c = 0; c < cols; c++) {
            if ((r + c * 3) % 7 === 0) continue;
            ctx.fillStyle = bCols[r];
            ctx.beginPath(); ctx.roundRect(10 + c * bw + 2, 10 + r * (bh + 4), bw - 4, bh, 3); ctx.fill();
          }
        }
        // Sliding paddle & bouncing energy ball
        const px = W * 0.5 + Math.sin(t * 2.0) * (W * 0.3);
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.roundRect(px - 34, H - 18, 68, 8, 99); ctx.fill();
        const bx = W * 0.5 + Math.cos(t * 3.1) * (W * 0.36);
        const by = H * 0.62 + Math.abs(Math.sin(t * 3.4)) * (H * 0.22);
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'oa-flappy': {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#0d0f24'); g.addColorStop(1, '#1b1640');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        // Scrolling neon gate pillars
        for (let i = 0; i < 4; i++) {
          const px = ((W - ((t * 54 + i * (W * 0.32)) % (W + 60))) + W + 60) % (W + 60) - 30;
          const gapY = H * (0.34 + (i % 3) * 0.14);
          ctx.fillStyle = '#312e81'; ctx.strokeStyle = '#818cf8'; ctx.lineWidth = 2;
          ctx.fillRect(px, 0, 24, gapY - 26); ctx.strokeRect(px, 0, 24, gapY - 26);
          ctx.fillRect(px, gapY + 26, 24, H - gapY); ctx.strokeRect(px, gapY + 26, 24, H - gapY);
        }
        // Bobbing glowing flyer orb + stardust tail
        const by = H * 0.5 + Math.sin(t * 4.2) * 14;
        for (let k = 1; k <= 5; k++) {
          ctx.fillStyle = `rgba(129,140,248,${0.6 - k * 0.1})`;
          ctx.beginPath(); ctx.arc(W * 0.16 - k * 9, by + k * 2, 6 - k * 0.8, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(W * 0.16, by, 8, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'oa-2048': {
        ctx.fillStyle = '#15120e'; ctx.fillRect(0, 0, W, H);
        const tiles = [
          [0.06, 0.12, '#334155', '2'], [0.22, 0.12, '#ea580c', '8'], [0.06, 0.56, '#dc2626', '64'], [0.22, 0.56, '#eab308', '256'],
          [0.72, 0.12, '#16a34a', '512'], [0.86, 0.12, '#0284c7', '1024'], [0.72, 0.56, '#eab308', '2048'], [0.86, 0.56, '#f97316', '16'],
        ];
        const tw = Math.min(54, W * 0.13), th = H * 0.34;
        ctx.font = '800 13px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        tiles.forEach(([ux, uy, col, txt], i) => {
          const x = W * ux + Math.sin(t * 1.4 + i) * 3;
          const y = H * uy;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.roundRect(x, y, tw, th, 8); ctx.fill();
          ctx.fillStyle = col === '#eab308' ? '#0f172a' : '#ffffff';
          ctx.fillText(txt, x + tw / 2, y + th / 2);
        });
        break;
      }

      case 'oa-blocks': {
        ctx.fillStyle = '#0e1320'; ctx.fillRect(0, 0, W, H);
        const sz = 18;
        ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
        for (let x = 0; x < W; x += sz) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y < H; y += sz) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        const clusters = [
          { x: 18, y: 20, col: '#38bdf8', pts: [[0, 0], [1, 0], [2, 0], [1, 1]] },
          { x: 26, y: H - 56, col: '#f43f5e', pts: [[0, 0], [1, 0], [0, 1], [1, 1]] },
          { x: W - 82, y: 18, col: '#4ade80', pts: [[0, 0], [0, 1], [1, 1], [2, 1]] },
          { x: W - 76, y: H - 48, col: '#facc15', pts: [[0, 0], [1, 0], [2, 0]] },
        ];
        clusters.forEach((cl, i) => {
          const dy = Math.sin(t * 2 + i * 1.5) * 4;
          ctx.fillStyle = cl.col;
          cl.pts.forEach(([px, py]) => {
            ctx.beginPath(); ctx.roundRect(cl.x + px * sz, cl.y + py * sz + dy, sz - 3, sz - 3, 4); ctx.fill();
          });
        });
        break;
      }

      case 'oa-memory': {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, '#fff1f5'); g.addColorStop(1, '#fce7f3');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        const cards = [
          [0.12, 0.48, '#f472b6', '★', 0],
          [0.24, 0.54, '#a855f7', '☾', 1.5],
          [0.76, 0.54, '#f43f5e', '◆', 3.0],
          [0.88, 0.48, '#f59e0b', '✦', 4.5],
        ];
        ctx.font = '700 18px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        cards.forEach(([ux, uy, col, sym, ph]) => {
          const cx = W * ux, cy = H * uy;
          const flip = Math.cos(t * 1.6 + ph);
          const cw = Math.max(4, Math.abs(flip) * 34);
          ctx.fillStyle = flip > 0 ? '#ffffff' : col;
          ctx.strokeStyle = col; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(cx - cw / 2, cy - 24, cw, 48, 7); ctx.fill(); ctx.stroke();
          if (flip > 0.25) {
            ctx.fillStyle = col; ctx.fillText(sym, cx, cy + 1);
          }
        });
        break;
      }

      case 'oa-maze': {
        ctx.fillStyle = '#081214'; ctx.fillRect(0, 0, W, H);
        const s = 12;
        ctx.strokeStyle = '#14b8a6'; ctx.lineWidth = 2;
        for (let r = 0; r < H / s; r++) {
          for (let c = 0; c < W / s; c++) {
            const h = (r * 31 + c * 17) % 5;
            const x = c * s, y = r * s;
            ctx.beginPath();
            if (h < 2) { ctx.moveTo(x, y); ctx.lineTo(x + s, y); }
            else if (h < 4) { ctx.moveTo(x, y); ctx.lineTo(x, y + s); }
            ctx.stroke();
          }
        }
        // Moving teal runner + warm torchlight halo + gold exit beacon
        const rx = W * (0.18 + 0.14 * Math.sin(t * 1.3));
        const ry = H * (0.5 + 0.22 * Math.cos(t * 1.1));
        const rg = ctx.createRadialGradient(rx, ry, 2, rx, ry, 54);
        rg.addColorStop(0, 'rgba(45,212,191,0.45)'); rg.addColorStop(1, 'rgba(8,18,20,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#5eead4'; ctx.beginPath(); ctx.arc(rx, ry, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(W * 0.85, H * 0.5, 6, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'oa-mines': {
        ctx.fillStyle = '#120e12'; ctx.fillRect(0, 0, W, H);
        const sz = 22, cols = Math.ceil(W / sz), rows = Math.ceil(H / sz);
        const clues = { 1: '#60a5fa', 2: '#4ade80', 3: '#f87171' };
        ctx.font = '800 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const hash = (r * 13 + c * 7) % 11;
            const x = c * sz + 2, y = r * sz + 2;
            ctx.fillStyle = hash < 5 ? '#1e2230' : '#141722';
            ctx.beginPath(); ctx.roundRect(x, y, sz - 4, sz - 4, 4); ctx.fill();
            if (hash === 6 || hash === 7 || hash === 8) {
              const num = hash - 5;
              ctx.fillStyle = clues[num]; ctx.fillText(String(num), x + sz / 2 - 2, y + sz / 2 - 1);
            } else if (hash === 9) {
              ctx.fillStyle = '#ef4444'; ctx.fillText('⚑', x + sz / 2 - 2, y + sz / 2 - 1);
            }
          }
        }
        // Subtle pulsing red sonar ring on right
        const sr = 8 + ((t * 28) % 34);
        ctx.strokeStyle = `rgba(239,68,68,${1 - sr / 44})`; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(W * 0.84, H * 0.5, sr, 0, Math.PI * 2); ctx.stroke();
        break;
      }

      case 'brainrot-clicker': {
        // Left: stark pure-white plain clicker screen + Tung Tung Tung Sahur whacking a button!
        // Right: neon peak-overstimulation chaos (rainbow radial glow, soap cubes, 6-7, DVD badge, sparks!)
        const splitX = W * 0.42;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, W, H);

        // Right chaos dimension clipped diagonally
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(splitX + 18, 0);
        ctx.lineTo(W, 0);
        ctx.lineTo(W, H);
        ctx.lineTo(splitX - 18, H);
        ctx.closePath();
        ctx.clip();

        const cg = ctx.createLinearGradient(splitX, 0, W, H);
        cg.addColorStop(0, '#1a0a2e');
        cg.addColorStop(0.55, '#2b0d47');
        cg.addColorStop(1, '#0c1c36');
        ctx.fillStyle = cg;
        ctx.fillRect(0, 0, W, H);

        // Neon glow blobs
        const g1 = ctx.createRadialGradient(W * 0.78, H * 0.3, 4, W * 0.78, H * 0.3, H * 0.65);
        g1.addColorStop(0, 'rgba(236,72,153,0.45)'); g1.addColorStop(1, 'rgba(236,72,153,0)');
        ctx.fillStyle = g1; ctx.fillRect(0, 0, W, H);
        const g2 = ctx.createRadialGradient(W * 0.88, H * 0.78, 4, W * 0.88, H * 0.78, H * 0.55);
        g2.addColorStop(0, 'rgba(56,189,248,0.4)'); g2.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H);

        // Pastel soap cubes tumbling on far right
        const cubeCols = ['#f9a8d4', '#93c5fd', '#86efac', '#fde047', '#d8b4fe'];
        for (let i = 0; i < 6; i++) {
          const cx = W * (0.76 + (i % 3) * 0.075) + Math.sin(t * 2.1 + i) * 5;
          const cy = ((t * 28 + i * 26) % (H + 24)) - 12;
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(t * 1.4 + i);
          ctx.fillStyle = cubeCols[i % cubeCols.length];
          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.lineWidth = 1;
          ctx.fillRect(-6, -6, 12, 12);
          ctx.strokeRect(-6, -6, 12, 12);
          ctx.restore();
        }

        // Floating "6-7" & "BOOM!" badges + mini DVD pill on right flank
        const dvdX = W * 0.78 + Math.sin(t * 1.7) * 18;
        const dvdY = H * 0.24 + Math.cos(t * 1.3) * 10;
        ctx.fillStyle = 'rgba(10,10,20,0.85)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.roundRect(dvdX - 18, dvdY - 9, 36, 18, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#38bdf8';
        ctx.font = '900 9px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('DVD', dvdX, dvdY + 0.5);

        ctx.save();
        ctx.translate(W * 0.87, H * 0.72 + Math.sin(t * 3.6) * 5);
        ctx.rotate(0.14 * Math.sin(t * 4));
        ctx.fillStyle = '#fde047';
        ctx.font = '900 18px Outfit, sans-serif';
        ctx.fillText('6-7', 0, 0);
        ctx.restore();
        ctx.restore();

        // Electric pink-gold rift seam tearing white -> chaos
        ctx.strokeStyle = '#ec4899';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(splitX + 18, 0);
        ctx.lineTo(splitX + 2, H * 0.35);
        ctx.lineTo(splitX + 10, H * 0.55);
        ctx.lineTo(splitX - 18, H);
        ctx.stroke();

        // LEFT: Plain white "Click me" button + animated Tung Tung Tung Sahur whacking it with bat!
        const swing = Math.sin(t * 4.5);
        const hit = swing > 0.78;
        const bx = W * 0.21, by = H * 0.56 + (hit ? 2 : 0);
        ctx.fillStyle = '#111111';
        ctx.beginPath(); ctx.roundRect(bx - 27, by - 10, 54, 24, 7); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#111111'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(bx - 27, by - 13, 54, 23, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#111111';
        ctx.font = '800 9.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('Click me', bx, by - 1.5);

        // Tung Tung Tung Sahur wooden log character standing on far left swinging bat
        const tx = W * 0.088, ty = H * 0.54;
        ctx.save();
        ctx.translate(tx, ty);
        ctx.fillStyle = '#b97a45';
        ctx.strokeStyle = '#4e2c11'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(-10, -21, 20, 38, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(-3.5, -8, 3.1, 0, Math.PI * 2); ctx.arc(3.5, -8, 3.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#111111';
        ctx.beginPath(); ctx.arc(-3, -8, 1.4, 0, Math.PI * 2); ctx.arc(4, -8, 1.4, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3b1d08'; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(0, -1, 3.8, 0.2, Math.PI - 0.2); ctx.stroke();
        // Wooden bat held forward toward the button (never blocking his eyes!)
        ctx.save();
        ctx.translate(10, 2);
        ctx.rotate(0.2 + Math.max(0, swing) * 0.95);
        ctx.fillStyle = '#e5b27a'; ctx.strokeStyle = '#5c3414'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(-2, -23, 5.5, 25, 2.5); ctx.fill(); ctx.stroke();
        ctx.restore();
        ctx.restore();

        // BONK spark on hit
        if (hit) {
          ctx.fillStyle = '#f97316';
          ctx.font = '900 10px monospace';
          ctx.fillText('TUNG!', bx - 10, by - 22);
        }
        break;
      }

      case 'destruction': {
        // Minimalist architectural paper canvas + subtle isometric grid + outlined towers + pulsing vermilion shockwave & tumbling cubes
        ctx.fillStyle = '#f5f4ef';
        ctx.fillRect(0, 0, W, H);

        // Subtle isometric drafting grid
        ctx.strokeStyle = 'rgba(22,23,26,0.065)';
        ctx.lineWidth = 1;
        for (let i = -8; i <= 14; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 28, 0);
          ctx.lineTo(i * 28 + H * 1.7, H);
          ctx.moveTo(i * 28, 0);
          ctx.lineTo(i * 28 - H * 1.7, H);
          ctx.stroke();
        }

        const drawIsoBox = (cx, by, bw, bd, bh, topC, leftC, rightC) => {
          const hw = bw * 0.5;
          const hd = bd * 0.5;
          // Left face
          ctx.beginPath();
          ctx.moveTo(cx - hw, by - hd);
          ctx.lineTo(cx, by);
          ctx.lineTo(cx, by - bh);
          ctx.lineTo(cx - hw, by - hd - bh);
          ctx.closePath();
          ctx.fillStyle = leftC; ctx.fill();
          ctx.strokeStyle = '#16171a'; ctx.lineWidth = 1.25; ctx.stroke();
          // Right face
          ctx.beginPath();
          ctx.moveTo(cx + hw, by - hd);
          ctx.lineTo(cx, by);
          ctx.lineTo(cx, by - bh);
          ctx.lineTo(cx + hw, by - hd - bh);
          ctx.closePath();
          ctx.fillStyle = rightC; ctx.fill(); ctx.stroke();
          // Top face
          ctx.beginPath();
          ctx.moveTo(cx, by - bh);
          ctx.lineTo(cx + hw, by - hd - bh);
          ctx.lineTo(cx, by - bd - bh);
          ctx.lineTo(cx - hw, by - hd - bh);
          ctx.closePath();
          ctx.fillStyle = topC; ctx.fill(); ctx.stroke();
        };

        const cycle = (t * 0.42) % 1;
        const impact = Math.max(0, (cycle - 0.36) / 0.64);
        const shake = impact > 0 && impact < 0.25 ? Math.sin(t * 70) * 2.2 * (1 - impact * 4) : 0;

        ctx.save();
        ctx.translate(shake, shake * 0.5);

        // Background minimalist towers on left & right flanks
        drawIsoBox(W * 0.16, H * 0.88, 38, 22, 58, '#faf9f5', '#e9e7df', '#d7d4c9');
        drawIsoBox(W * 0.28, H * 0.94, 30, 17, 36, '#f4f8fb', '#dce7ef', '#c4d5e3');
        drawIsoBox(W * 0.85, H * 0.86, 40, 23, 66, '#f4f8fb', '#dce7ef', '#c4d5e3');
        drawIsoBox(W * 0.72, H * 0.95, 32, 18, 42, '#fcf7f0', '#eee4d8', '#dfd1c1');

        // Central collapsing tower on right-of-center
        const tx = W * 0.78;
        const ty = H * 0.76;
        if (impact <= 0) {
          drawIsoBox(tx, ty, 32, 18, 54, '#faf9f5', '#e9e7df', '#d7d4c9');
          // Incoming artillery shell arc
          const u = cycle / 0.36;
          const sx = tx - 48 * (1 - u);
          const sy = (ty - 50) - 68 * (1 - u * u);
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(sx - 10, sy - 16); ctx.lineTo(sx, sy); ctx.stroke();
          ctx.fillStyle = '#16171a';
          ctx.beginPath(); ctx.arc(sx, sy, 3, 0, Math.PI * 2); ctx.fill();
        } else {
          // Remaining broken stump + crisp crack
          const stumpH = Math.max(12, 54 * (1 - Math.min(1, impact * 2.1)));
          drawIsoBox(tx, ty, 32, 18, stumpH, '#e4e2da', '#d0cdc4', '#bdb9ae');
          // Expanding vermilion shockwave ring
          if (impact < 0.75) {
            const sr = 10 + impact * 76;
            ctx.save();
            ctx.strokeStyle = '#ef4444';
            ctx.globalAlpha = Math.max(0, 1 - impact / 0.75);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(tx, ty - 8, sr, sr * 0.56, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
          // Tumbling outlined architectural debris cubes
          for (let i = 0; i < 7; i++) {
            const ang = (i / 7) * Math.PI * 2 + 0.4;
            const d = impact * (18 + (i % 3) * 14);
            const dx = tx + Math.cos(ang) * d;
            const dy = ty - 28 + Math.sin(ang) * d * 0.5 + impact * impact * 42 - impact * 18;
            ctx.save();
            ctx.translate(dx, dy);
            ctx.rotate(impact * (3 + i));
            ctx.fillStyle = i % 2 === 0 ? '#faf9f5' : '#dce7ef';
            ctx.strokeStyle = '#16171a';
            ctx.lineWidth = 1.1;
            ctx.fillRect(-4.5, -4.5, 9, 9);
            ctx.strokeRect(-4.5, -4.5, 9, 9);
            ctx.restore();
          }
        }
        ctx.restore();
        break;
      }

      case 'culture-of-your-life': {
        // Warm cotton archival paper + dot register + smooth calligraphic twisting S-curve + gliding vermilion birthday stylus
        ctx.fillStyle = '#f8f6f1';
        ctx.fillRect(0, 0, W, H);

        // Subtle warm paper dot grid
        ctx.fillStyle = 'rgba(24, 23, 21, 0.055)';
        for (let gx = 12; gx < W; gx += 18) {
          for (let gy = 10; gy < H; gy += 18) {
            ctx.fillRect(gx, gy, 1.2, 1.2);
          }
        }

        // Miniature floating editorial photo-card silhouettes flanking the left & right wings
        const minis = [
          { x: W * 0.07, y: H * 0.16, w: 46, h: 32, c: '#d8cfc0', bday: false },
          { x: W * 0.18, y: H * 0.62, w: 48, h: 32, c: '#e8c4b5', bday: true },
          { x: W * 0.77, y: H * 0.14, w: 48, h: 32, c: '#e8c4b5', bday: true },
          { x: W * 0.85, y: H * 0.61, w: 46, h: 32, c: '#d8cfc0', bday: false },
        ];
        for (const m of minis) {
          ctx.fillStyle = m.bday ? '#faf0ec' : '#ffffff';
          ctx.strokeStyle = m.bday ? 'rgba(184, 74, 39, 0.48)' : 'rgba(24, 23, 21, 0.12)';
          ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.roundRect(m.x, m.y, m.w, m.h, 5); ctx.fill(); ctx.stroke();
          ctx.fillStyle = m.c;
          ctx.beginPath(); ctx.roundRect(m.x + 3, m.y + 3, m.w - 6, 15, 3); ctx.fill();
          ctx.fillStyle = m.bday ? 'rgba(184, 74, 39, 0.55)' : 'rgba(24, 23, 21, 0.22)';
          ctx.fillRect(m.x + 4, m.y + 21, m.w * 0.6, 2.2);
          ctx.fillStyle = 'rgba(24, 23, 21, 0.13)';
          ctx.fillRect(m.x + 4, m.y + 26, m.w * 0.42, 1.8);
        }

        // Smooth sinusoidal twisting ribbon flowing across the entire banner
        const ribbonY = (x) => H * 0.5 + Math.sin((x / W) * Math.PI * 3.4 - 0.6 + t * 0.35) * (H * 0.25);

        // Faint full archival track
        ctx.strokeStyle = 'rgba(24, 23, 21, 0.16)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 4) {
          const y = ribbonY(x);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Inked progress curve sweeping gently across time
        const sweepX = ((t * 44) % (W + 80)) - 20;
        const clampedX = Math.max(0, Math.min(W, sweepX));
        ctx.strokeStyle = '#181715';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let x = 0; x <= clampedX; x += 4) {
          const y = ribbonY(x);
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Decade milestone nodes along the twisting curve + highlighted vermilion birthday nodes
        const decades = [
          { f: 0.12, lbl: '80s', bday: false },
          { f: 0.28, lbl: '90s', bday: true },
          { f: 0.50, lbl: '00s', bday: false },
          { f: 0.72, lbl: '10s', bday: true },
          { f: 0.88, lbl: '20s', bday: false },
        ];
        ctx.font = '600 9px monospace';
        ctx.textAlign = 'center';
        for (const d of decades) {
          const nx = W * d.f;
          const ny = ribbonY(nx);
          if (d.bday) {
            const pulse = 8 + Math.sin(t * 2.8 + d.f * 5) * 2.5;
            ctx.fillStyle = 'rgba(184, 74, 39, 0.18)';
            ctx.beginPath(); ctx.arc(nx, ny, pulse, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#b84a27';
            ctx.strokeStyle = '#f8f6f1';
            ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(nx, ny, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          } else {
            ctx.fillStyle = '#f8f6f1';
            ctx.strokeStyle = '#181715';
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.arc(nx, ny, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }
          ctx.fillStyle = d.bday ? '#b84a27' : 'rgba(24, 23, 21, 0.5)';
          ctx.fillText(d.lbl, nx, ny + (ny > H * 0.5 ? -10 : 15));
        }

        // Gliding vermilion ink stylus bead
        const sy = ribbonY(clampedX);
        ctx.fillStyle = '#b84a27';
        ctx.strokeStyle = '#f8f6f1';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(clampedX, sy, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        break;
      }

      case '3d-studio': {
        // Obsidian museum studio canvas + subtle CAD drafting grid + left exploded chronograph stack + right turbo/engine dissection
        const grad = ctx.createRadialGradient(W * 0.5, H * 0.45, 8, W * 0.5, H * 0.5, W * 0.65);
        grad.addColorStop(0, '#161b26');
        grad.addColorStop(0.6, '#0e1118');
        grad.addColorStop(1, '#080a0f');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        // Subtle isometric CAD drafting grid
        ctx.strokeStyle = 'rgba(229, 169, 59, 0.055)';
        ctx.lineWidth = 1;
        for (let gx = -H; gx < W + H; gx += 26) {
          ctx.beginPath();
          ctx.moveTo(gx, 0); ctx.lineTo(gx + H * 1.15, H);
          ctx.moveTo(gx, 0); ctx.lineTo(gx - H * 1.15, H);
          ctx.stroke();
        }

        // Subtle horizontal dissection axis guide line
        ctx.save();
        ctx.setLineDash([4, 5]);
        ctx.strokeStyle = 'rgba(229, 169, 59, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(W * 0.05, H * 0.5);
        ctx.lineTo(W * 0.95, H * 0.5);
        ctx.stroke();
        ctx.restore();

        // Smooth breathing dissection factor (0 = assembled, 1 = exploded)
        const explode = 0.5 - 0.5 * Math.cos(t * 1.15);

        // ---- LEFT FLANK: Exploded Mechanical Chronograph Stack ----
        const wx = W * 0.145;
        const wy = H * 0.52;
        const spread = 6 + explode * 15;
        const drawIsoRing = (cx, cy, rx, ry, fill, stroke, lw) => {
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          if (fill) { ctx.fillStyle = fill; ctx.fill(); }
          if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1.4; ctx.stroke(); }
        };

        // Vertical explosion axis tick
        ctx.strokeStyle = 'rgba(246, 199, 104, 0.35)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(wx, wy + spread * 1.45);
        ctx.lineTo(wx, wy - spread * 1.65);
        ctx.stroke();

        // Layer 1 (bottom): Brushed steel caseback ring
        drawIsoRing(wx, wy + spread * 1.15, 25, 11.5, '#1e2430', '#94a3b8', 1.6);
        drawIsoRing(wx, wy + spread * 1.15, 17, 7.6, '#0d1017', 'rgba(229,169,59,0.55)', 1);

        // Layer 2: Spinning golden Co-Axial gear train wheel
        const gy = wy + spread * 0.32;
        ctx.save();
        ctx.translate(wx, gy);
        ctx.scale(1, 0.48);
        ctx.rotate(t * 1.25);
        ctx.fillStyle = '#d4a656';
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        const teeth = 12;
        for (let i = 0; i < teeth * 2; i++) {
          const a = (i / (teeth * 2)) * Math.PI * 2;
          const r = i % 2 === 0 ? 21 : 16.5;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#12151e';
        ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#e5a93b'; ctx.lineWidth = 2;
        for (let s = 0; s < 3; s++) {
          const a = (s / 3) * Math.PI * 2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5); ctx.stroke();
        }
        ctx.fillStyle = '#e53935';
        ctx.beginPath(); ctx.arc(0, 0, 2.8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Layer 3: Matte black chronograph dial + 3 subdials + sweeping gold hand
        const dy = wy - spread * 0.48;
        drawIsoRing(wx, dy, 24, 11, '#11141c', '#cbd5e1', 1.6);
        drawIsoRing(wx - 8, dy + 1, 4.4, 2.2, '#090b10', 'rgba(226,232,240,0.45)', 0.9);
        drawIsoRing(wx + 8, dy + 1, 4.4, 2.2, '#090b10', 'rgba(226,232,240,0.45)', 0.9);
        drawIsoRing(wx, dy + 4.8, 4.4, 2.2, '#090b10', 'rgba(226,232,240,0.45)', 0.9);
        const handA = t * 1.8;
        ctx.strokeStyle = '#f6c768';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(wx, dy);
        ctx.lineTo(wx + Math.cos(handA) * 16, dy + Math.sin(handA) * 7.2);
        ctx.stroke();

        // Layer 4 (top): Domed sapphire crystal glare ring
        const cyTop = wy - spread * 1.28;
        drawIsoRing(wx, cyTop, 22, 9.8, 'rgba(186, 230, 253, 0.14)', 'rgba(224, 242, 254, 0.62)', 1.2);
        ctx.strokeStyle = 'rgba(255,255,255,0.48)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(wx, cyTop - 1, 15, 5.8, 0, Math.PI * 1.12, Math.PI * 1.72);
        ctx.stroke();

        // ---- RIGHT FLANK: Exploded DOHC Turbo & Valvetrain Schematic ----
        const ex = W * 0.855;
        const ey = H * 0.54;

        // Floating wrinkle-red DOHC valve cover lifting with explode
        const vcY = ey - 24 - explode * 13;
        ctx.fillStyle = '#c8282b';
        ctx.strokeStyle = '#f87171';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.roundRect(ex - 26, vcY - 8, 52, 14, 4);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(ex - 20, vcY - 4, 40, 1.8);
        ctx.fillRect(ex - 20, vcY + 0.5, 40, 1.8);

        // Twin spinning gold vernier cam gears beneath valve cover
        const camY = ey - 3 - explode * 4;
        for (const ox of [-12, 12]) {
          ctx.save();
          ctx.translate(ex + ox, camY);
          ctx.rotate(ox < 0 ? t * 2.2 : -t * 2.2);
          ctx.fillStyle = '#e5a93b';
          ctx.beginPath();
          for (let i = 0; i < 16; i++) {
            const a = (i / 16) * Math.PI * 2;
            const r = i % 2 === 0 ? 10.5 : 8.2;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#b91c1c';
          ctx.beginPath(); ctx.arc(0, 0, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#e2e8f0';
          ctx.beginPath(); ctx.arc(0, 0, 2, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }

        // Bottom-right Archimedean spiral turbo compressor + spinning CNC impeller
        const tbx = ex + 4;
        const tby = ey + 21 + explode * 6;
        ctx.fillStyle = '#64748b';
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(tbx, tby, 15.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#111621';
        ctx.beginPath(); ctx.arc(tbx, tby, 9.5, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.translate(tbx, tby);
        ctx.rotate(-t * 5.2);
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.3;
        for (let b = 0; b < 8; b++) {
          const a = (b / 8) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(Math.cos(a + 0.35) * 5, Math.sin(a + 0.35) * 5, Math.cos(a) * 8.6, Math.sin(a) * 8.6);
          ctx.stroke();
        }
        ctx.fillStyle = '#f6c768';
        ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Reciprocating aluminum piston beside turbo
        const px = ex - 20;
        const py = ey + 18 + Math.sin(t * 4.4) * 5 + explode * 5;
        ctx.fillStyle = '#cbd5e1';
        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.roundRect(px - 6.5, py - 7, 13, 12, 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#334155';
        ctx.fillRect(px - 6, py - 4, 12, 1.3);
        ctx.fillRect(px - 6, py - 1.5, 12, 1.3);

        // Crisp golden studio callout reticles on corners
        ctx.strokeStyle = 'rgba(229, 169, 59, 0.42)';
        ctx.lineWidth = 1.2;
        const m = 9;
        ctx.beginPath();
        ctx.moveTo(m, m + 7); ctx.lineTo(m, m); ctx.lineTo(m + 7, m);
        ctx.moveTo(W - m - 7, m); ctx.lineTo(W - m, m); ctx.lineTo(W - m, m + 7);
        ctx.moveTo(m, H - m - 7); ctx.lineTo(m, H - m); ctx.lineTo(m + 7, H - m);
        ctx.moveTo(W - m - 7, H - m); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m, H - m - 7);
        ctx.stroke();

        // Subtle golden drifting studio dust motes
        ctx.fillStyle = 'rgba(246, 199, 104, 0.32)';
        for (let p = 0; p < 7; p++) {
          const sx = ((p * 67 + t * 12) % W);
          const sy2 = H * (0.18 + ((p * 37) % 64) / 100) + Math.sin(t * 1.5 + p) * 4;
          ctx.beginPath(); ctx.arc(sx, sy2, 1.1, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }

      /* ======================== 23 BESPOKE FFC (RAINBOWROAR14) SCENES ======================== */
      case 'ffc-geo': {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, bg);
        g.addColorStop(1, site.light ? '#e0f2fe' : '#0b2230');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Subtle topo/cartography grid
        ctx.strokeStyle = site.light ? 'rgba(15,118,110,0.11)' : 'rgba(56,189,248,0.14)';
        ctx.lineWidth = 1;
        for (let x = 0; x < W; x += 26 * sc) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y < H; y += 26 * sc) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        // Rotating wireframe globes on flanks
        for (const [gx, gy, r] of [[W * 0.14, H * 0.54, 44 * sc], [W * 0.86, H * 0.48, 38 * sc]]) {
          ctx.save();
          ctx.translate(gx, gy);
          ctx.strokeStyle = rim;
          ctx.globalAlpha = 0.34;
          ctx.lineWidth = 1.4 * sc;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
          for (let i = -2; i <= 2; i++) {
            const ry = r * Math.sin((i / 3) * 1.15);
            const rx = Math.sqrt(Math.max(1, r * r - ry * ry));
            ctx.beginPath(); ctx.ellipse(0, ry, rx, rx * 0.18, 0, 0, Math.PI * 2); ctx.stroke();
          }
          for (let m = 0; m < 4; m++) {
            const phase = ((t * 0.35 + m * 0.25) % 1) * Math.PI;
            ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(Math.cos(phase)) * r, r, 0, 0, Math.PI * 2); ctx.stroke();
          }
          // Pulsing map pin dots
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = acc2;
          for (let k = 0; k < 3; k++) {
            const a = t * 0.5 + k * 2.1;
            const px0 = Math.cos(a) * r * 0.55, py0 = Math.sin(a * 1.3) * r * 0.45;
            ctx.beginPath(); ctx.arc(px0, py0, 3 * sc, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
        break;
      }

      case 'ffc-crest-hub': {
        const g = ctx.createRadialGradient(W * 0.5, H * 0.42, 8, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
        g.addColorStop(0, '#1e1b4b');
        g.addColorStop(0.6, bg);
        g.addColorStop(1, '#060714');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Flowing golden/violet aurora ribbon
        ctx.save();
        ctx.globalAlpha = 0.28;
        ctx.strokeStyle = rim;
        ctx.lineWidth = 18 * sc;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 14) {
          const y = H * 0.5 + Math.sin(x * 0.015 + t * 1.2) * 26 * sc;
          if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
        // Orbiting gilded rings on left/right flanks
        for (const [cx, cy, r, dir] of [[W * 0.14, H * 0.5, 42 * sc, 1], [W * 0.86, H * 0.5, 42 * sc, -1]]) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate(t * 0.4 * dir);
          ctx.strokeStyle = rim;
          ctx.globalAlpha = 0.48;
          ctx.lineWidth = 1.6 * sc;
          ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.45, 0.4, 0, Math.PI * 2); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(0, 0, r * 0.82, r * 0.36, -0.6, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = glow;
          ctx.globalAlpha = 0.9;
          ctx.beginPath(); ctx.arc(Math.cos(t * 1.5) * r, Math.sin(t * 1.5) * r * 0.45, 3.2 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        // Starfield
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        for (let i = 0; i < 24; i++) {
          const sx = ((i * 59 + site.seed) % W), sy = ((i * 37) % H);
          ctx.globalAlpha = 0.3 + 0.5 * Math.sin(t * 2 + i);
          ctx.fillRect(sx, sy, 1.8 * sc, 1.8 * sc);
        }
        ctx.globalAlpha = 1;
        break;
      }

      case 'ffc-deepsea': {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#0ea5e9');
        g.addColorStop(0.28, '#0369a1');
        g.addColorStop(0.75, '#082f49');
        g.addColorStop(1, '#041424');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        // Sunbeam caustics from water surface
        for (let i = 0; i < 5; i++) {
          const bx = W * (0.12 + i * 0.2) + Math.sin(t * 0.7 + i) * 14;
          const beam = ctx.createLinearGradient(bx, 0, bx + 18, H * 0.85);
          beam.addColorStop(0, 'rgba(186,230,253,0.22)');
          beam.addColorStop(1, 'rgba(186,230,253,0)');
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(bx - 6, 0); ctx.lineTo(bx + 14, 0); ctx.lineTo(bx + 36, H); ctx.lineTo(bx - 16, H);
          ctx.closePath(); ctx.fill();
        }
        // Coral seabed silhouette
        ctx.fillStyle = '#04182a';
        ctx.beginPath();
        ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 12) {
          ctx.lineTo(x, H - 14 - Math.sin(x * 0.08) * 6 - Math.cos(x * 0.19) * 5);
        }
        ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
        // Pixel coral fronds + swaying kelp
        const kelpCols = ['#14b8a6', '#f43f5e', '#fb923c', '#22d3ee'];
        for (let i = 0; i < 8; i++) {
          const kx = W * (0.06 + i * 0.125);
          ctx.strokeStyle = kelpCols[i % kelpCols.length];
          ctx.lineWidth = Math.max(2, H * 0.035);
          ctx.beginPath();
          ctx.moveTo(kx, H);
          ctx.quadraticCurveTo(kx + Math.sin(t * 2 + i) * 8, H * 0.78, kx + Math.sin(t * 2 + i + 1) * 6, H * 0.65);
          ctx.stroke();
        }
        // Swimming neon fish
        for (let f = 0; f < 6; f++) {
          const dir = f % 2 === 0 ? 1 : -1;
          const fx = ((t * (18 + f * 5) * dir + f * 63) % (W + 40) + (W + 40)) % (W + 40) - 20;
          const fy = H * (0.24 + (f * 0.11)) + Math.sin(t * 3 + f) * 4;
          ctx.fillStyle = f % 3 === 0 ? '#fde047' : f % 3 === 1 ? '#fb7185' : '#67e8f9';
          px(fx, fy, 7, 4, ctx.fillStyle);
          px(fx - dir * 4, fy + 1, 3, 2, ctx.fillStyle);
        }
        // Rising bubbles
        ctx.fillStyle = 'rgba(224,242,254,0.55)';
        for (let b = 0; b < 10; b++) {
          const bx = (b * 43 + 11) % W;
          const by = H - ((t * (22 + (b % 3) * 8) + b * 29) % H);
          ctx.beginPath(); ctx.arc(bx, by, 1.5 + (b % 2), 0, Math.PI * 2); ctx.fill();
        }
        break;
      }

      case 'ffc-stickman': {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#18181b');
        g.addColorStop(0.65, '#27171c');
        g.addColorStop(1, '#111114');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Dojo floor line + crimson moon
        ctx.fillStyle = 'rgba(244,63,94,0.18)';
        ctx.beginPath(); ctx.arc(W * 0.5, H * 0.36, 46 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#09090b';
        ctx.fillRect(0, H * 0.80, W, H * 0.20);
        ctx.strokeStyle = 'rgba(244,63,94,0.55)';
        ctx.lineWidth = 2 * sc;
        ctx.beginPath(); ctx.moveTo(0, H * 0.80); ctx.lineTo(W, H * 0.80); ctx.stroke();
        // Two animated sparring stickmen on left & right flanks
        const drawStick = (cx, cy, dir, col, ph) => {
          ctx.save();
          ctx.translate(cx, cy + Math.abs(Math.sin(ph)) * -10 * sc);
          ctx.strokeStyle = col; ctx.fillStyle = col;
          ctx.lineWidth = 3 * sc; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(0, -34 * sc, 6.5 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath();
          ctx.moveTo(0, -27 * sc); ctx.lineTo(0, -8 * sc);
          // Legs
          ctx.moveTo(0, -8 * sc); ctx.lineTo(-9 * dir * sc, 10 * sc);
          ctx.moveTo(0, -8 * sc); ctx.lineTo(11 * dir * sc, 10 * sc - Math.sin(ph) * 6 * sc);
          // Arms + sword/kick
          ctx.moveTo(0, -22 * sc); ctx.lineTo(14 * dir * sc, -26 * sc + Math.cos(ph * 2) * 8 * sc);
          ctx.moveTo(0, -22 * sc); ctx.lineTo(-10 * dir * sc, -14 * sc);
          ctx.stroke();
          // Kinetic slash arc
          ctx.strokeStyle = glow;
          ctx.globalAlpha = 0.65;
          ctx.lineWidth = 2.4 * sc;
          ctx.beginPath();
          ctx.arc(10 * dir * sc, -22 * sc, 18 * sc, -0.8, 0.9);
          ctx.stroke();
          ctx.restore();
        };
        drawStick(W * 0.16, H * 0.74, 1, '#f8fafc', t * 4.2);
        drawStick(W * 0.84, H * 0.74, -1, '#fb7185', t * 4.2 + 1.8);
        break;
      }

      case 'ffc-lobby': {
        const g = ctx.createLinearGradient(0, 0, W, H);
        g.addColorStop(0, bg);
        g.addColorStop(1, '#1e1b4b');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Arcade pixel grid floor
        ctx.strokeStyle = 'rgba(129,140,248,0.16)';
        ctx.lineWidth = 1;
        const step = 20 * sc;
        const off = (t * 18) % step;
        for (let x = -step + off; x < W + step; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        // Floating glowing gamepad / cartridge silhouettes on flanks
        for (const [cx, cy, col, rot] of [[W * 0.14, H * 0.48, rim, -0.14], [W * 0.86, H * 0.52, acc2, 0.14]]) {
          ctx.save();
          ctx.translate(cx, cy + Math.sin(t * 2 + cx) * 5 * sc);
          ctx.rotate(rot);
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.strokeStyle = col;
          ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.roundRect(-24 * sc, -14 * sc, 48 * sc, 28 * sc, 10 * sc); ctx.fill(); ctx.stroke();
          // D-pad + buttons
          ctx.fillStyle = col;
          ctx.fillRect(-15 * sc, -2 * sc, 10 * sc, 4 * sc);
          ctx.fillRect(-12 * sc, -5 * sc, 4 * sc, 10 * sc);
          ctx.beginPath(); ctx.arc(10 * sc, -3 * sc, 3 * sc, 0, Math.PI * 2); ctx.arc(15 * sc, 3 * sc, 3 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        break;
      }

      case 'ffc-sticky': {
        // Warm corkboard backdrop with colorful pinned sticky notes
        ctx.fillStyle = '#f5e6c8';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(180,130,70,0.12)';
        for (let i = 0; i < 65; i++) {
          ctx.fillRect((i * 47) % W, (i * 29) % H, 3, 2);
        }
        const sc = H / 160;
        const notes = [
          [0.09, 0.24, '#fef08a', -0.09, '#ef4444'],
          [0.19, 0.68, '#fbcfe8', 0.07, '#3b82f6'],
          [0.82, 0.26, '#bae6fd', 0.08, '#10b981'],
          [0.90, 0.70, '#bbf7d0', -0.07, '#f59e0b'],
        ];
        notes.forEach(([nx, ny, col, rot, pin], idx) => {
          ctx.save();
          ctx.translate(W * nx, H * ny + Math.sin(t * 1.4 + idx) * 2 * sc);
          ctx.rotate(rot);
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(-19 * sc, -17 * sc, 40 * sc, 40 * sc);
          ctx.fillStyle = col;
          ctx.fillRect(-20 * sc, -20 * sc, 40 * sc, 40 * sc);
          ctx.fillStyle = 'rgba(0,0,0,0.18)';
          ctx.fillRect(-13 * sc, -6 * sc, 24 * sc, 2.5 * sc);
          ctx.fillRect(-13 * sc, 1 * sc, 18 * sc, 2.5 * sc);
          ctx.fillRect(-13 * sc, 8 * sc, 21 * sc, 2.5 * sc);
          ctx.fillStyle = pin;
          ctx.beginPath(); ctx.arc(0, -15 * sc, 3.6 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        });
        break;
      }

      case 'ffc-rng': {
        const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 6, W * 0.5, H * 0.5, Math.max(W, H) * 0.7);
        g.addColorStop(0, '#3b0764');
        g.addColorStop(0.55, '#161124');
        g.addColorStop(1, '#090612');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Spinning golden luck rays
        ctx.save();
        ctx.translate(W * 0.5, H * 0.5);
        ctx.rotate(t * 0.35);
        for (let i = 0; i < 12; i++) {
          ctx.rotate(Math.PI / 6);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(250,204,21,0.11)' : 'rgba(168,85,247,0.09)';
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14 * sc, -W); ctx.lineTo(14 * sc, -W); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        // Floating rarity stars & prism diamonds on flanks
        const cols = ['#fde047', '#38bdf8', '#f472b6', '#c084fc'];
        for (let i = 0; i < 10; i++) {
          const sx = i < 5 ? W * (0.06 + i * 0.045) : W * (0.76 + (i - 5) * 0.045);
          const sy = H * (0.2 + ((i * 23) % 60) / 100) + Math.sin(t * 2.4 + i) * 6 * sc;
          ctx.fillStyle = cols[i % cols.length];
          ctx.save(); ctx.translate(sx, sy); ctx.rotate(t + i);
          ctx.fillRect(-3.5 * sc, -3.5 * sc, 7 * sc, 7 * sc);
          ctx.restore();
        }
        break;
      }

      case 'ffc-sprout': {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#0f3322');
        g.addColorStop(0.65, '#0b2217');
        g.addColorStop(1, '#1a140d');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        // Ground mound
        ctx.fillStyle = '#2b2015';
        ctx.fillRect(0, H * 0.80, W, H * 0.20);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(0, H * 0.77, W, H * 0.05);
        // Swaying pixel trees on flanks
        for (const [tx, s] of [[W * 0.14, 1], [W * 0.86, 0.88]]) {
          const sway = Math.sin(t * 1.8 + tx) * 3;
          px(tx - 3 * s, H * 0.48, 6 * s, H * 0.30, '#78350f');
          px(tx - 16 * s + sway, H * 0.32, 32 * s, 16 * s, '#16a34a');
          px(tx - 11 * s + sway, H * 0.22, 22 * s, 12 * s, '#22c55e');
          px(tx - 6 * s + sway, H * 0.16, 12 * s, 8 * s, '#4ade80');
        }
        // Floating sunlit pollen motes
        ctx.fillStyle = '#bbf7d0';
        for (let i = 0; i < 12; i++) {
          const mx = (i * 31 + t * 10) % W;
          const my = H * 0.2 + ((i * 19) % Math.round(H * 0.55)) + Math.sin(t * 2 + i) * 4;
          px(mx, my, 2, 2, '#bbf7d0');
        }
        break;
      }

      case 'ffc-mango': {
        const g = ctx.createRadialGradient(W * 0.5, H * 0.5, 10, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
        g.addColorStop(0, '#92400e');
        g.addColorStop(0.5, '#451a03');
        g.addColorStop(1, '#1c0b04');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Tropical golden sunbeams
        ctx.save();
        ctx.translate(W * 0.5, H * 0.5);
        ctx.rotate(t * 0.25);
        for (let i = 0; i < 10; i++) {
          ctx.rotate(Math.PI / 5);
          ctx.fillStyle = 'rgba(250,204,21,0.12)';
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-16 * sc, -W); ctx.lineTo(16 * sc, -W); ctx.closePath(); ctx.fill();
        }
        ctx.restore();
        // Bouncing glossy mangoes on flanks
        for (const [mx, my, ph] of [[W * 0.14, H * 0.52, 0], [W * 0.86, H * 0.50, 2.2]]) {
          ctx.save();
          ctx.translate(mx, my + Math.sin(t * 2.8 + ph) * 6 * sc);
          ctx.rotate(Math.sin(t * 1.6 + ph) * 0.15);
          const mg = ctx.createLinearGradient(-14 * sc, -18 * sc, 14 * sc, 18 * sc);
          mg.addColorStop(0, '#fde047'); mg.addColorStop(0.55, '#f59e0b'); mg.addColorStop(1, '#ea580c');
          ctx.fillStyle = mg;
          ctx.beginPath(); ctx.ellipse(0, 0, 15 * sc, 20 * sc, 0.35, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#22c55e';
          ctx.beginPath(); ctx.ellipse(6 * sc, -18 * sc, 9 * sc, 4 * sc, -0.5, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        break;
      }

      case 'ffc-math': {
        ctx.fillStyle = '#071411';
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Coordinate plane + axes
        ctx.strokeStyle = 'rgba(16,185,129,0.14)';
        ctx.lineWidth = 1;
        for (let x = 0; x < W; x += 22 * sc) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
        for (let y = 0; y < H; y += 22 * sc) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        ctx.strokeStyle = 'rgba(110,231,183,0.34)';
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(0, H * 0.5); ctx.lineTo(W, H * 0.5); ctx.moveTo(W * 0.5, 0); ctx.lineTo(W * 0.5, H); ctx.stroke();
        // Glowing animated sine & cosine curves
        for (const [col, freq, amp, ph] of [['#10b981', 0.025, 34, 0], ['#38bdf8', 0.036, 22, 1.5]]) {
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.2 * sc;
          ctx.beginPath();
          for (let x = 0; x <= W; x += 5) {
            const y = H * 0.5 + Math.sin(x * freq + t * 2 + ph) * amp * sc;
            if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        // Moving trace dot
        const dx = ((t * 55) % W);
        const dy = H * 0.5 + Math.sin(dx * 0.025 + t * 2) * 34 * sc;
        ctx.fillStyle = '#fde047';
        ctx.beginPath(); ctx.arc(dx, dy, 4.5 * sc, 0, Math.PI * 2); ctx.fill();
        break;
      }

      case 'ffc-physics': {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Perspective 3D lab floor
        ctx.strokeStyle = 'rgba(56,189,248,0.16)';
        ctx.lineWidth = 1;
        for (let i = 0; i < 6; i++) {
          const y = H * (0.58 + i * 0.08);
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        }
        // Bouncing physics spheres + spinning wireframe cube
        const balls = [
          [0.12, '#38bdf8', 11, 2.5], [0.22, '#facc15', 8, 3.1],
          [0.78, '#f43f5e', 9, 2.8], [0.89, '#4ade80', 12, 2.2],
        ];
        balls.forEach(([ux, col, r, spd], i) => {
          const bx = W * ux + Math.sin(t * 1.1 + i) * 10 * sc;
          const bounce = Math.abs(Math.sin(t * spd + i));
          const by = H * 0.80 - bounce * H * 0.52;
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.arc(bx, by, r * sc, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath(); ctx.arc(bx - r * 0.3 * sc, by - r * 0.3 * sc, r * 0.28 * sc, 0, Math.PI * 2); ctx.fill();
        });
        break;
      }

      case 'ffc-retro-pc': {
        ctx.fillStyle = '#0c2740';
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Classic retro desktop taskbar
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(0, H - 18 * sc, W, 18 * sc);
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(4 * sc, H - 15 * sc, 34 * sc, 12 * sc);
        // Floating retro OS window frames on flanks
        for (const [wx, wy, ww, wh, bar] of [[W * 0.04, H * 0.14, 78 * sc, 54 * sc, '#1d4ed8'], [W * 0.72, H * 0.18, 86 * sc, 58 * sc, '#0f766e']]) {
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(wx, wy, ww, wh);
          ctx.fillStyle = bar;
          ctx.fillRect(wx + 2, wy + 2, ww - 4, 12 * sc);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(wx + 4, wy + 16 * sc, ww - 8, wh - 20 * sc);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(wx + 9 * sc, wy + 24 * sc, ww * 0.55, 3 * sc);
          ctx.fillRect(wx + 9 * sc, wy + 31 * sc, ww * 0.38, 3 * sc);
        }
        // Subtle CRT scanlines
        ctx.fillStyle = 'rgba(0,0,0,0.14)';
        for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
        break;
      }

      case 'ffc-blackhole': {
        ctx.fillStyle = '#040308';
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Twinkling deep space stars
        for (let i = 0; i < 34; i++) {
          const sx = (i * 53 + site.seed) % W, sy = (i * 31) % H;
          ctx.fillStyle = `rgba(255,255,255,${0.25 + 0.55 * Math.sin(t * 2 + i)})`;
          ctx.fillRect(sx, sy, 1.6 * sc, 1.6 * sc);
        }
        // Interstellar Gargantua event horizon + warped accretion disk
        const cx = W * 0.5, cy = H * 0.5;
        const halo = ctx.createRadialGradient(cx, cy, 22 * sc, cx, cy, 88 * sc);
        halo.addColorStop(0, 'rgba(253,224,71,0.55)');
        halo.addColorStop(0.35, 'rgba(249,115,22,0.28)');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.18);
        ctx.strokeStyle = '#fb923c';
        ctx.lineWidth = 6 * sc;
        ctx.beginPath(); ctx.ellipse(0, 0, 92 * sc, 18 * sc, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.5 * sc;
        ctx.beginPath(); ctx.ellipse(0, 0, 74 * sc, 13 * sc, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#000000';
        ctx.beginPath(); ctx.arc(0, 0, 26 * sc, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(253,224,71,0.85)';
        ctx.lineWidth = 2 * sc;
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'ffc-captcha': {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Clean paper form lines + animated CAPTCHA checkbox widgets on flanks
        ctx.strokeStyle = 'rgba(15,23,42,0.08)';
        ctx.lineWidth = 1;
        for (let y = 18 * sc; y < H; y += 18 * sc) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
        for (const [cx, cy, checked] of [[W * 0.13, H * 0.48, Math.sin(t * 1.5) > -0.2], [W * 0.87, H * 0.52, Math.cos(t * 1.5) > -0.2]]) {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = '#cbd5e1';
          ctx.lineWidth = 1.6 * sc;
          ctx.beginPath(); ctx.roundRect(cx - 26 * sc, cy - 22 * sc, 52 * sc, 44 * sc, 6 * sc); ctx.fill(); ctx.stroke();
          ctx.strokeStyle = checked ? '#10b981' : rim;
          ctx.lineWidth = 2.4 * sc;
          ctx.strokeRect(cx - 12 * sc, cy - 12 * sc, 24 * sc, 24 * sc);
          if (checked) {
            ctx.beginPath();
            ctx.moveTo(cx - 7 * sc, cy); ctx.lineTo(cx - 1 * sc, cy + 6 * sc); ctx.lineTo(cx + 9 * sc, cy - 6 * sc);
            ctx.stroke();
          }
        }
        break;
      }

      case 'ffc-wave': {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Corridor spikes along top & bottom
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        const spW = 24 * sc;
        const shift = (t * 68) % spW;
        for (let x = -spW - shift; x < W + spW; x += spW) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + spW * 0.5, 18 * sc); ctx.lineTo(x + spW, 0); ctx.fill();
          ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + spW * 0.5, H - 18 * sc); ctx.lineTo(x + spW, H); ctx.fill();
        }
        // Iconic Geometry-Dash zigzag wave trail!
        ctx.save();
        ctx.strokeStyle = rim;
        ctx.shadowColor = glow;
        ctx.shadowBlur = 14;
        ctx.lineWidth = 5 * sc;
        ctx.lineJoin = 'miter';
        ctx.beginPath();
        const seg = 34 * sc;
        const off = (t * 85) % (seg * 2);
        let idx = 0;
        for (let x = -seg * 2 - off; x < W * 0.84; x += seg) {
          const y = idx % 2 === 0 ? H * 0.28 : H * 0.72;
          if (idx === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          idx++;
        }
        ctx.stroke();
        // Glowing white inner wave core + dart head
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2 * sc;
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'ffc-terminal': {
        ctx.fillStyle = '#050806';
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Cascading matrix / glitch bars & evil toggle switches
        for (let c = 0; c < 18; c++) {
          const x = (c + 0.5) * (W / 18);
          const drop = ((t * (42 + (c % 4) * 14) + c * 37) % (H + 40)) - 20;
          ctx.fillStyle = c % 5 === 0 ? acc2 : rim;
          ctx.globalAlpha = 0.42;
          ctx.fillRect(x, drop - 22 * sc, 2.5 * sc, 22 * sc);
          ctx.globalAlpha = 0.85;
          ctx.fillRect(x, drop, 2.5 * sc, 4 * sc);
        }
        ctx.globalAlpha = 1;
        // Glitch scan bar
        const gy = (t * 50) % H;
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(0, gy, W, 8 * sc);
        break;
      }

      case 'ffc-escape': {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#14080e');
        g.addColorStop(1, bg);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Sweeping searchlight cones
        for (const [bx, ph, col] of [[W * 0.16, 0, 'rgba(250,204,21,0.18)'], [W * 0.84, 2.1, 'rgba(239,68,68,0.18)']]) {
          ctx.save();
          ctx.translate(bx, H);
          ctx.rotate(Math.sin(t * 1.4 + ph) * 0.55);
          ctx.fillStyle = col;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-28 * sc, -H * 1.2); ctx.lineTo(28 * sc, -H * 1.2); ctx.closePath(); ctx.fill();
          ctx.restore();
        }
        // Tactical radar pulse ring
        const rr = ((t * 48) % 90) * sc;
        ctx.strokeStyle = `rgba(239,68,68,${Math.max(0, 0.5 - rr / (110 * sc))})`;
        ctx.lineWidth = 2 * sc;
        ctx.beginPath(); ctx.arc(W * 0.5, H * 0.5, rr, 0, Math.PI * 2); ctx.stroke();
        break;
      }

      case 'ffc-plinko': {
        ctx.fillStyle = '#091120';
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Peg pyramid across full width
        ctx.fillStyle = 'rgba(226,232,240,0.55)';
        for (let r = 0; r < 5; r++) {
          const y = H * (0.18 + r * 0.15);
          const cols = 10;
          for (let c = 0; c < cols; c++) {
            const x = ((c + (r % 2) * 0.5 + 0.5) / cols) * W;
            ctx.beginPath(); ctx.arc(x, y, 2.6 * sc, 0, Math.PI * 2); ctx.fill();
          }
        }
        // Glowing multiplier slots along bottom
        const slotCols = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7'];
        const sw = W / 6;
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = slotCols[i];
          ctx.globalAlpha = 0.35;
          ctx.fillRect(i * sw + 2, H - 14 * sc, sw - 4, 14 * sc);
        }
        ctx.globalAlpha = 1;
        // Animated falling plinko balls
        for (let b = 0; b < 5; b++) {
          const p = (t * 0.55 + b * 0.21) % 1;
          const bx = W * (0.14 + b * 0.18) + Math.sin(p * 18 + b) * 14 * sc;
          const by = p * (H - 18 * sc);
          ctx.fillStyle = slotCols[b % slotCols.length];
          ctx.beginPath(); ctx.arc(bx, by, 5.5 * sc, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }

      case 'ffc-clash': {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#0f0c24');
        g.addColorStop(0.6, bg);
        g.addColorStop(1, '#1a0a16');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Citadel spires silhouette along flanks
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.beginPath();
        ctx.moveTo(0, H); ctx.lineTo(0, H * 0.35); ctx.lineTo(W * 0.08, H * 0.15); ctx.lineTo(W * 0.16, H * 0.42);
        ctx.lineTo(W * 0.84, H * 0.42); ctx.lineTo(W * 0.92, H * 0.15); ctx.lineTo(W, H * 0.35); ctx.lineTo(W, H);
        ctx.closePath(); ctx.fill();
        // Glowing crossed sword / floating card accents on flanks
        for (const [cx, dir] of [[W * 0.14, 1], [W * 0.86, -1]]) {
          ctx.save();
          ctx.translate(cx, H * 0.52 + Math.sin(t * 2.2 + dir) * 5 * sc);
          ctx.rotate(dir * 0.22);
          ctx.strokeStyle = rim;
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.lineWidth = 2 * sc;
          ctx.beginPath(); ctx.roundRect(-14 * sc, -20 * sc, 28 * sc, 40 * sc, 5 * sc); ctx.fill(); ctx.stroke();
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(0, 0, 5 * sc, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
        // Rising crimson/gold battle embers
        for (let i = 0; i < 16; i++) {
          const ex = (i * 41 + Math.sin(t + i) * 14 + W) % W;
          const ey = H - ((t * 28 + i * 27) % H);
          ctx.fillStyle = i % 2 === 0 ? '#fde047' : '#f43f5e';
          ctx.fillRect(ex, ey, 2.5 * sc, 2.5 * sc);
        }
        break;
      }

      case 'ffc-town': {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#bae6fd');
        g.addColorStop(0.68, '#ecfdf5');
        g.addColorStop(1, '#bbf7d0');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        // Rolling sunlit meadow
        ctx.fillStyle = '#4ade80';
        ctx.beginPath();
        ctx.moveTo(0, H); ctx.quadraticCurveTo(W * 0.25, H * 0.68, W * 0.5, H * 0.78);
        ctx.quadraticCurveTo(W * 0.78, H * 0.86, W, H * 0.70); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
        // Cozy cottages on left & right flanks
        for (const [hx, roof, wall] of [[W * 0.11, '#ef4444', '#fff7ed'], [W * 0.85, '#f59e0b', '#fefce8']]) {
          ctx.fillStyle = wall;
          ctx.fillRect(hx - 16 * sc, H * 0.58, 32 * sc, 24 * sc);
          ctx.fillStyle = roof;
          ctx.beginPath(); ctx.moveTo(hx - 20 * sc, H * 0.59); ctx.lineTo(hx, H * 0.42); ctx.lineTo(hx + 20 * sc, H * 0.59); ctx.closePath(); ctx.fill();
          ctx.fillStyle = '#38bdf8';
          ctx.fillRect(hx - 5 * sc, H * 0.65, 10 * sc, 8 * sc);
        }
        // Drifting clouds
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        for (let c = 0; c < 3; c++) {
          const cx = ((t * 14 + c * 150) % (W + 80)) - 40;
          const cy = H * (0.16 + c * 0.08);
          ctx.beginPath(); ctx.arc(cx, cy, 11 * sc, 0, Math.PI * 2); ctx.arc(cx + 12 * sc, cy - 3 * sc, 13 * sc, 0, Math.PI * 2); ctx.arc(cx + 24 * sc, cy, 10 * sc, 0, Math.PI * 2); ctx.fill();
        }
        break;
      }

      case 'ffc-undertale': {
        ctx.fillStyle = '#050507';
        ctx.fillRect(0, 0, W, H);
        // Classic white RPG battle box border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(2, Math.round(H * 0.04));
        ctx.strokeRect(8, 8, W - 16, H - 16);
        // Scrolling pixel white bone pillars along bottom/top edges
        const off = (t * 28) % 24;
        for (let x = 14 - off; x < W - 14; x += 24) {
          if (x > 12 && x < W - 16) {
            px(x, H - 22, 4, 12, '#ffffff');
            px(x - 2, H - 24, 8, 3, '#ffffff');
          }
        }
        // Floating glowing red SOUL hearts on left & right flanks
        for (const [hx, hy, ph] of [[W * 0.16, H * 0.46, 0], [W * 0.84, H * 0.46, 1.8]]) {
          const yy = hy + Math.sin(t * 3.5 + ph) * 5;
          px(hx - 5, yy - 4, 4, 4, '#ef4444');
          px(hx + 1, yy - 4, 4, 4, '#ef4444');
          px(hx - 6, yy - 1, 12, 4, '#ef4444');
          px(hx - 4, yy + 3, 8, 3, '#ef4444');
          px(hx - 2, yy + 6, 4, 2, '#ef4444');
        }
        break;
      }

      case 'ffc-sand': {
        ctx.fillStyle = '#120e0a';
        ctx.fillRect(0, 0, W, H);
        // Layered pixel falling-sand dunes (gold sand, cyan water, molten orange lava)
        for (let x = 0; x < W; x += 4) {
          const sandH = 14 + Math.sin(x * 0.06) * 8 + Math.cos(x * 0.13) * 5;
          px(x, H - sandH, 4, sandH, '#eab308');
          px(x, H - sandH, 4, 3, '#fde047');
        }
        // Water pool left + lava pool right
        px(6, H - 12, W * 0.28, 12, '#0ea5e9');
        px(W * 0.68, H - 11, W * 0.28, 11, '#f97316');
        // Animated falling element streams
        for (let s = 0; s < 3; s++) {
          const sx = W * (0.16 + s * 0.34);
          const col = s === 0 ? '#38bdf8' : s === 1 ? '#fde047' : '#fb923c';
          for (let d = 0; d < 8; d++) {
            const dy = ((t * 48 + d * 11 + s * 7) % (H - 16));
            px(sx + Math.sin(dy * 0.2 + s) * 3, dy, 3, 3, col);
          }
        }
        break;
      }

      case 'ffc-rider': {
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, '#0f051a');
        g.addColorStop(0.52, '#280a38');
        g.addColorStop(1, '#090616');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const sc = H / 160;
        const hor = H * 0.56;
        // Synthwave perspective highway grid
        ctx.strokeStyle = 'rgba(236,72,153,0.42)';
        ctx.lineWidth = 1.4 * sc;
        for (let i = -5; i <= 5; i++) {
          ctx.beginPath(); ctx.moveTo(W * 0.5 + i * 16 * sc, hor); ctx.lineTo(W * 0.5 + i * 84 * sc, H); ctx.stroke();
        }
        for (let r = 0; r < 6; r++) {
          const frac = ((r / 6 + (t * 0.55) % (1 / 6)));
          const y = hor + Math.pow(frac, 1.7) * (H - hor);
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
        }
        // Glowing 7D portal rings on flanks
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 2.5 * sc;
        ctx.beginPath(); ctx.ellipse(W * 0.14, H * 0.34, 24 * sc, 32 * sc, 0.2, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#f472b6';
        ctx.beginPath(); ctx.ellipse(W * 0.86, H * 0.34, 24 * sc, 32 * sc, -0.2, 0, Math.PI * 2); ctx.stroke();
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
