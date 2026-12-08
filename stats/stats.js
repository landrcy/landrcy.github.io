/* ==========================================================================
   stats/stats.js — Interactive Charts, Click Leaderboards & Fun Stats for LLC
   Zero external dependencies. Renders responsive SVG graphs, live global +
   local click leaderboards, launch timeline, play rhythm, and discovery grid.
   ========================================================================== */

(() => {
  const ALL_SITES = window.LLC_SITES || [];
  const VISIBLE_SITES = ALL_SITES.filter((s) => !s.hidden);
  const HIDDEN_SITES = ALL_SITES.filter((s) => s.hidden);
  const CATEGORIES = window.LLC_CATEGORIES || [];
  const Stats = window.LLCStats;

  const siteById = Object.fromEntries(ALL_SITES.map((s) => [Stats.cleanKey(s.id), s]));
  const catTitles = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.title]));

  const state = {
    scope: 'global', // 'global' | 'local'
    category: 'games', // 'games' | 'all' | 'projects' | 'maggie' | 'tools'
    donutMode: 'auto', // 'auto' | 'clicks' | 'catalog'
    showAllLeaderboard: false,
    hoveredDonutCat: null,
    globalData: { online: false, counts: {}, hubVisits: 0, themeToggles: 0, fetchedAt: 0 },
    loadingGlobal: true,
    resetArmed: false,
    resetTimer: null,
  };

  function isDarkTheme() {
    return document.documentElement.dataset.theme === 'dark';
  }

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (clean.length === 3) {
      return [
        parseInt(clean[0] + clean[0], 16),
        parseInt(clean[1] + clean[1], 16),
        parseInt(clean[2] + clean[2], 16),
      ];
    }
    if (clean.length !== 6) return [100, 100, 110];
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }

  function rgbToHex(r, g, b) {
    const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
    return (
      '#' +
      [clamp(r), clamp(g), clamp(b)]
        .map((v) => v.toString(16).padStart(2, '0'))
        .join('')
    );
  }

  function luminance(r, g, b) {
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  }

  function siteAccent(site) {
    const dark = isDarkTheme();
    const raw = dark ? (site.glow || site.rim || '#a8a8b2') : (site.rim || site.glow || '#111111');
    let [r, g, b] = hexToRgb(raw);
    const lum = luminance(r, g, b);
    if (dark && lum < 0.28) {
      r = r + (220 - r) * 0.52;
      g = g + (220 - g) * 0.52;
      b = b + (228 - b) * 0.52;
    } else if (!dark && lum > 0.72) {
      r *= 0.68;
      g *= 0.68;
      b *= 0.68;
    }
    return rgbToHex(r, g, b);
  }

  function categoryColor(catId) {
    const dark = isDarkTheme();
    const palette = dark
      ? { games: '#38bdf8', projects: '#fb923c', maggie: '#2dd4bf', school: '#4ade80', tools: '#a1a1aa' }
      : { games: '#0284c7', projects: '#c2410c', maggie: '#0f766e', school: '#15803d', tools: '#52525b' };
    return palette[catId] || (dark ? '#d4d4d8' : '#3f3f46');
  }

  function fmtNum(n) {
    return Number(n || 0).toLocaleString('en-US');
  }

  function fmtDateShort(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function fmtRelative(ts) {
    if (!ts) return '';
    const sec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
    if (sec < 45) return 'just now';
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const days = Math.floor(hr / 24);
    if (days < 14) return `${days}d ago`;
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function initialsFor(title) {
    const words = String(title || '').replace(/[^a-zA-Z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
    if (!words.length) return '?';
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function activeCounts() {
    return Stats.getMergedCounts(ALL_SITES, state.globalData, state.scope);
  }

  function sumObject(obj) {
    return Object.values(obj).reduce((acc, v) => acc + (Number(v) || 0), 0);
  }

  /* ========================================================================
     1. Sync Status & Scope Controls
     ======================================================================== */
  function updateSyncStatus() {
    const dot = document.getElementById('sync-dot');
    const text = document.getElementById('sync-text');
    const refreshBtn = document.getElementById('btn-refresh');
    if (refreshBtn) refreshBtn.classList.toggle('is-spinning', state.loadingGlobal);

    if (!dot || !text) return;
    if (state.loadingGlobal) {
      dot.classList.remove('is-live');
      text.textContent = 'Syncing live click counts…';
      return;
    }

    if (state.scope === 'global' && state.globalData.online) {
      dot.classList.add('is-live');
      text.textContent = 'Live community clicks synced';
    } else if (state.scope === 'local') {
      dot.classList.remove('is-live');
      text.textContent = 'Showing clicks saved in this browser';
    } else {
      dot.classList.remove('is-live');
      text.textContent = 'Offline fallback — showing this browser’s clicks';
    }
  }

  /* ========================================================================
     2. Top 4-Column Editorial KPI Strip
     ======================================================================== */
  function renderKpis() {
    const counts = activeCounts();
    const local = Stats.getLocal();
    const totalClicks = sumObject(counts);
    const activeSites = ALL_SITES.filter((s) => (counts[Stats.cleanKey(s.id)] || 0) > 0);

    // Top game/world overall (prefer Games when tied at >0)
    const ranked = ALL_SITES.map((s) => ({
      site: s,
      clicks: counts[Stats.cleanKey(s.id)] || 0,
    })).sort((a, b) => {
      if (b.clicks !== a.clicks) return b.clicks - a.clicks;
      if (a.site.category === 'games' && b.site.category !== 'games') return -1;
      if (b.site.category === 'games' && a.site.category !== 'games') return 1;
      return 0;
    });
    const leader = ranked[0];

    // Explorer progress (strictly personal local clicks)
    const visitedVisible = VISIBLE_SITES.filter((s) => (local.clicks[Stats.cleanKey(s.id)] || 0) > 0).length;
    const visitedHidden = HIDDEN_SITES.filter((s) => (local.clicks[Stats.cleanKey(s.id)] || 0) > 0).length;
    const explorePct = Math.round((visitedVisible / Math.max(1, VISIBLE_SITES.length)) * 100);

    // Launch velocity
    const dates = ALL_SITES.map((s) => s.added).filter(Boolean).sort();
    const firstDate = dates[0];
    const lastDate = dates[dates.length - 1];
    const spanDays =
      firstDate && lastDate
        ? Math.max(1, Math.round((new Date(lastDate) - new Date(firstDate)) / 86400000) + 1)
        : 1;

    const elTotal = document.getElementById('kpi-total-clicks');
    const elTotalSub = document.getElementById('kpi-total-sub');
    if (elTotal) elTotal.textContent = fmtNum(totalClicks);
    if (elTotalSub) {
      elTotalSub.textContent =
        totalClicks > 0
          ? `across ${activeSites.length} clicked ${activeSites.length === 1 ? 'world' : 'worlds'}`
          : 'click any rift to start the board';
    }

    const elLeader = document.getElementById('kpi-leader');
    const elLeaderSub = document.getElementById('kpi-leader-sub');
    if (elLeader && elLeaderSub) {
      if (leader && leader.clicks > 0) {
        elLeader.innerHTML = `<a href="${escapeHtml(leader.site.url)}" data-site-id="${escapeHtml(leader.site.id)}">${escapeHtml(leader.site.title)}</a>`;
        const share = totalClicks > 0 ? Math.round((leader.clicks / totalClicks) * 100) : 0;
        elLeaderSub.textContent = `${fmtNum(leader.clicks)} ${leader.clicks === 1 ? 'click' : 'clicks'} · ${share}% of all launches`;
      } else {
        elLeader.textContent = 'Unclaimed';
        elLeaderSub.textContent = 'first click takes the crown';
      }
    }

    const elExplored = document.getElementById('kpi-explored');
    const elExploredSub = document.getElementById('kpi-explored-sub');
    if (elExplored) elExplored.textContent = `${visitedVisible} / ${VISIBLE_SITES.length}`;
    if (elExploredSub) {
      elExploredSub.textContent =
        visitedHidden > 0
          ? `${explorePct}% explored · ${visitedHidden}/${HIDDEN_SITES.length} hidden found`
          : `${explorePct}% of public worlds visited`;
    }

    const elCatalog = document.getElementById('kpi-catalog');
    const elCatalogSub = document.getElementById('kpi-catalog-sub');
    if (elCatalog) elCatalog.textContent = `${ALL_SITES.length} worlds`;
    if (elCatalogSub) {
      elCatalogSub.textContent = `built in ${spanDays} days · V${window.LLC_VERSION || 90}`;
    }
  }

  /* ========================================================================
     3. Most Clicked Horizontal Bar Leaderboard
     ======================================================================== */
  function renderLeaderboard() {
    const wrap = document.getElementById('leaderboard-wrap');
    const note = document.getElementById('leaderboard-note');
    if (!wrap) return;

    const counts = activeCounts();
    const pool = ALL_SITES.filter((s) => {
      if (state.category === 'all') return !s.hidden || (counts[Stats.cleanKey(s.id)] || 0) > 0;
      if (s.category !== state.category) return false;
      return !s.hidden || (counts[Stats.cleanKey(s.id)] || 0) > 0;
    });

    const rows = pool
      .map((site) => ({
        site,
        clicks: counts[Stats.cleanKey(site.id)] || 0,
      }))
      .sort((a, b) => {
        if (b.clicks !== a.clicks) return b.clicks - a.clicks;
        if (a.site.featured !== b.site.featured) return a.site.featured ? -1 : 1;
        return (b.site.added || '').localeCompare(a.site.added || '');
      });

    const catTotal = rows.reduce((acc, r) => acc + r.clicks, 0);
    const maxClicks = rows.length ? rows[0].clicks : 0;

    if (note) {
      const scopeLabel = state.scope === 'global' && state.globalData.online ? 'All visitors' : 'This browser';
      note.textContent = `${scopeLabel} · ${fmtNum(catTotal)} ${catTotal === 1 ? 'click' : 'clicks'}`;
    }

    if (catTotal === 0) {
      const picks = rows.slice(0, 6);
      const singularMap = {
        all: 'world',
        games: 'game',
        projects: 'project',
        maggie: 'Maggie',
        school: 'school',
        tools: 'tool',
      };
      const label = singularMap[state.category] || 'world';
      wrap.innerHTML = `
        <div class="lb-empty">
          <h3 class="lb-empty-title">No ${escapeHtml(label)} clicks recorded yet</h3>
          <p class="lb-empty-desc">
            Live click tracking just went live in V${window.LLC_VERSION || 90}. Launch any rift on the hub — or pick one below — and watch the leaderboard climb in real time.
          </p>
          <div class="quick-launch-row">
            ${picks
              .map(
                ({ site }) => `
              <a class="quick-chip" href="${escapeHtml(site.url)}" data-site-id="${escapeHtml(site.id)}">
                <span class="quick-chip-dot" style="background:${siteAccent(site)}"></span>
                <span>${escapeHtml(site.title)}</span>
              </a>`
              )
              .join('')}
          </div>
        </div>
      `;
      return;
    }

    const limit = state.showAllLeaderboard ? rows.length : Math.min(10, rows.length);
    const visibleRows = rows.slice(0, limit);

    const html = visibleRows
      .map((row, idx) => {
        const rank = idx + 1;
        const rankClass = rank <= 3 && row.clicks > 0 ? ` rank-${rank}` : '';
        const pct = catTotal > 0 ? (row.clicks / catTotal) * 100 : 0;
        const widthPct = maxClicks > 0 ? (row.clicks / maxClicks) * 100 : 0;
        const accent = siteAccent(row.site);
        const pctLabel = row.clicks > 0 ? (pct < 1 ? '<1%' : `${Math.round(pct)}%`) : '0%';
        const sub =
          (catTitles[row.site.category] || row.site.category) +
          (row.site.hidden ? ' · Hidden' : '');

        return `
          <a class="lb-row" href="${escapeHtml(row.site.url)}" data-site-id="${escapeHtml(row.site.id)}">
            <span class="lb-rank${rankClass}">${String(rank).padStart(2, '0')}</span>
            <div class="lb-site">
              <span class="lb-swatch" style="background:${accent}"></span>
              <div class="lb-name-wrap">
                <span class="lb-name">${escapeHtml(row.site.title)}</span>
                <span class="lb-cat">${escapeHtml(sub)}</span>
              </div>
            </div>
            <div class="lb-bar-track" aria-hidden="true">
              <div class="lb-bar-fill${row.clicks > 0 ? ' has-value' : ''}" style="width:${widthPct.toFixed(1)}%;background:${accent}"></div>
            </div>
            <div class="lb-metric">
              <span class="lb-count">${fmtNum(row.clicks)}</span>
              <span class="lb-pct">${pctLabel}</span>
            </div>
          </a>
        `;
      })
      .join('');

    const toggleFooter =
      rows.length > 10
        ? `
          <div class="lb-footer">
            <span class="stats-note">Showing top ${visibleRows.length} of ${rows.length}</span>
            <button type="button" class="ghost-btn" id="btn-toggle-lb-all">
              ${state.showAllLeaderboard ? 'Show top 10' : `Show all ${rows.length}`}
            </button>
          </div>
        `
        : '';

    wrap.innerHTML = html + toggleFooter;

    const toggleBtn = document.getElementById('btn-toggle-lb-all');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        state.showAllLeaderboard = !state.showAllLeaderboard;
        renderLeaderboard();
      });
    }
  }

  /* ========================================================================
     4. Category Breakdown Donut Chart (SVG)
     ======================================================================== */
  function renderCategoryDonut() {
    const svg = document.getElementById('donut-svg');
    const centerVal = document.getElementById('donut-center-val');
    const centerLbl = document.getElementById('donut-center-lbl');
    const legend = document.getElementById('donut-legend');
    const btnClicks = document.getElementById('donut-mode-clicks');
    const btnCatalog = document.getElementById('donut-mode-catalog');
    if (!svg || !legend) return;

    const counts = activeCounts();
    const totalClicks = sumObject(counts);
    const mode =
      state.donutMode === 'auto'
        ? totalClicks > 0
          ? 'clicks'
          : 'catalog'
        : state.donutMode;

    if (btnClicks) btnClicks.classList.toggle('is-active', mode === 'clicks');
    if (btnCatalog) btnCatalog.classList.toggle('is-active', mode === 'catalog');

    const slices = CATEGORIES.map((cat) => {
      const sitesInCat = ALL_SITES.filter((s) => s.category === cat.id);
      const val =
        mode === 'clicks'
          ? sitesInCat.reduce((acc, s) => acc + (counts[Stats.cleanKey(s.id)] || 0), 0)
          : sitesInCat.length;
      return {
        id: cat.id,
        title: cat.title,
        value: val,
        color: categoryColor(cat.id),
      };
    });

    const total = slices.reduce((acc, s) => acc + s.value, 0);
    const radius = 66;
    const circ = 2 * Math.PI * radius;
    const nonZero = slices.filter((s) => s.value > 0);
    const gap = nonZero.length > 1 ? 2.6 : 0;

    let offset = 0;
    const arcsHtml =
      total === 0
        ? `<circle cx="92" cy="92" r="${radius}" fill="none" stroke="var(--bar-track)" stroke-width="24"></circle>`
        : nonZero
            .map((slice) => {
              const frac = slice.value / total;
              const segLen = Math.max(2, frac * circ - gap);
              const dashOffset = -offset;
              offset += frac * circ;
              const isActive = state.hoveredDonutCat === slice.id;
              const isDim = state.hoveredDonutCat && !isActive;
              return `
                <circle
                  class="donut-arc${isActive ? ' is-active' : ''}${isDim ? ' is-dim' : ''}"
                  data-donut-cat="${slice.id}"
                  cx="92"
                  cy="92"
                  r="${radius}"
                  stroke="${slice.color}"
                  stroke-dasharray="${segLen.toFixed(2)} ${(circ - segLen).toFixed(2)}"
                  stroke-dashoffset="${dashOffset.toFixed(2)}"
                  transform="rotate(-90 92 92)"
                ></circle>
              `;
            })
            .join('');

    svg.innerHTML = arcsHtml;

    const focused = state.hoveredDonutCat
      ? slices.find((s) => s.id === state.hoveredDonutCat)
      : null;

    if (centerVal && centerLbl) {
      if (focused) {
        const pct = total > 0 ? Math.round((focused.value / total) * 100) : 0;
        centerVal.textContent = `${pct}%`;
        centerLbl.textContent = `${focused.title} (${fmtNum(focused.value)})`;
      } else {
        centerVal.textContent = fmtNum(total);
        centerLbl.textContent = mode === 'clicks' ? 'total clicks' : 'total worlds';
      }
    }

    legend.innerHTML = slices
      .map((s) => {
        const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
        const active = state.hoveredDonutCat === s.id ? ' is-active' : '';
        return `
          <li class="legend-item${active}" data-donut-cat="${s.id}" tabindex="0">
            <span class="legend-left">
              <span class="legend-swatch" style="background:${s.color}"></span>
              <span class="legend-name">${escapeHtml(s.title)}</span>
            </span>
            <span class="legend-nums">${fmtNum(s.value)}<span>${pct}%</span></span>
          </li>
        `;
      })
      .join('');

    const bindFocus = (el) => {
      const id = el.dataset.donutCat;
      el.addEventListener('mouseenter', () => {
        state.hoveredDonutCat = id;
        renderCategoryDonut();
      });
      el.addEventListener('mouseleave', () => {
        state.hoveredDonutCat = null;
        renderCategoryDonut();
      });
      el.addEventListener('focus', () => {
        state.hoveredDonutCat = id;
        renderCategoryDonut();
      });
      el.addEventListener('blur', () => {
        state.hoveredDonutCat = null;
        renderCategoryDonut();
      });
    };

    svg.querySelectorAll('[data-donut-cat]').forEach(bindFocus);
    legend.querySelectorAll('[data-donut-cat]').forEach(bindFocus);
  }

  /* ========================================================================
     5. Launch Timeline & Cumulative Growth Chart (Interactive SVG)
     ======================================================================== */
  function renderTimelineChart() {
    const svg = document.getElementById('timeline-svg');
    const tooltip = document.getElementById('timeline-tooltip');
    if (!svg) return;

    const grouped = new Map();
    for (const site of ALL_SITES) {
      if (!site.added) continue;
      if (!grouped.has(site.added)) grouped.set(site.added, []);
      grouped.get(site.added).push(site);
    }

    const points = Array.from(grouped.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .reduce((acc, [date, list]) => {
        const prevCum = acc.length ? acc[acc.length - 1].cum : 0;
        acc.push({
          date,
          label: fmtDateShort(date),
          count: list.length,
          cum: prevCum + list.length,
          sites: list,
        });
        return acc;
      }, []);

    if (!points.length) return;

    const W = 560;
    const H = 224;
    const padL = 32;
    const padR = 14;
    const padT = 18;
    const padB = 30;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxCum = points[points.length - 1].cum;
    const maxDaily = Math.max(...points.map((p) => p.count));
    const stepX = points.length > 1 ? plotW / (points.length - 1) : plotW;
    const barW = Math.max(8, Math.min(20, stepX * 0.56));

    const xAt = (i) => padL + i * stepX;
    const yCum = (v) => padT + plotH - (v / maxCum) * plotH;
    const hDaily = (v) => (v / maxDaily) * (plotH * 0.72);

    const gridTicks = [0, Math.round(maxCum * 0.5), maxCum];
    const gridSvg = gridTicks
      .map((val) => {
        const y = yCum(val);
        return `
          <line class="chart-grid-line" x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" />
          <text class="chart-axis-text" x="${padL - 8}" y="${(y + 3.5).toFixed(1)}" text-anchor="end">${val}</text>
        `;
      })
      .join('');

    const linePts = points.map((p, i) => `${xAt(i).toFixed(1)},${yCum(p.cum).toFixed(1)}`);
    const areaPath = `M ${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} L ${linePts.join(' L ')} L ${xAt(points.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;
    const linePath = `M ${linePts.join(' L ')}`;

    const barsSvg = points
      .map((p, i) => {
        const bh = hDaily(p.count);
        const bx = xAt(i) - barW / 2;
        const by = padT + plotH - bh;
        const isPeak = p.count === maxDaily;
        return `<rect class="timeline-bar${isPeak ? ' is-peak' : ''}" data-tl-idx="${i}" x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="2"></rect>`;
      })
      .join('');

    const dotsSvg = points
      .map((p, i) => {
        const isPeak = p.count === maxDaily;
        return `<circle class="timeline-dot${isPeak ? ' is-peak' : ''}" data-tl-dot="${i}" cx="${xAt(i).toFixed(1)}" cy="${yCum(p.cum).toFixed(1)}" r="${isPeak ? 4.2 : 3}"></circle>`;
      })
      .join('');

    // Show clean sparse x-axis date ticks (first, peak, last, and ~2 middle anchors)
    const peakIdx = points.findIndex((p) => p.count === maxDaily);
    const tickSet = new Set([0, points.length - 1, peakIdx, Math.floor(points.length * 0.35)]);
    const xLabelsSvg = Array.from(tickSet)
      .filter((i) => i >= 0 && i < points.length)
      .sort((a, b) => a - b)
      .map((i) => {
        const anchor = i === 0 ? 'start' : i === points.length - 1 ? 'end' : 'middle';
        return `<text class="chart-axis-text" x="${xAt(i).toFixed(1)}" y="${H - 8}" text-anchor="${anchor}">${points[i].label}</text>`;
      })
      .join('');

    const hitColsSvg = points
      .map((p, i) => {
        const hx = i === 0 ? padL : xAt(i) - stepX / 2;
        const hw = i === 0 || i === points.length - 1 ? stepX / 2 + 6 : stepX;
        return `<rect class="timeline-hit" data-tl-hit="${i}" x="${hx.toFixed(1)}" y="${padT}" width="${hw.toFixed(1)}" height="${plotH + 14}" tabindex="0" aria-label="${p.label}: ${p.count} launched, ${p.cum} total"></rect>`;
      })
      .join('');

    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `
      ${gridSvg}
      <path class="timeline-area" d="${areaPath}" />
      ${barsSvg}
      <path class="timeline-line" d="${linePath}" />
      ${dotsSvg}
      ${xLabelsSvg}
      ${hitColsSvg}
    `;

    const showTip = (idx) => {
      const p = points[idx];
      if (!p || !tooltip) return;
      svg.querySelectorAll('.timeline-bar').forEach((b) =>
        b.classList.toggle('is-hovered', Number(b.dataset.tlIdx) === idx)
      );
      svg.querySelectorAll('.timeline-dot').forEach((d) =>
        d.setAttribute('r', Number(d.dataset.tlDot) === idx ? '5.5' : Number(d.dataset.tlDot) === peakIdx ? '4.2' : '3')
      );

      const names = p.sites.map((s) => s.title);
      const preview = names.length > 5 ? `${names.slice(0, 5).join(', ')} +${names.length - 5} more` : names.join(', ');
      tooltip.innerHTML = `
        <div class="tt-date">${escapeHtml(p.label)} · ${p.date.slice(0, 4)}</div>
        <div class="tt-main">+${p.count} ${p.count === 1 ? 'world' : 'worlds'} &middot; ${p.cum} total</div>
        <div class="tt-list">${escapeHtml(preview)}</div>
      `;

      // Pin tooltip cleanly left or right of cursor side so it never overflows
      const onRightHalf = idx > points.length * 0.55;
      tooltip.style.left = onRightHalf ? '12px' : 'auto';
      tooltip.style.right = onRightHalf ? 'auto' : '12px';
      tooltip.classList.add('is-visible');
    };

    const hideTip = () => {
      if (tooltip) tooltip.classList.remove('is-visible');
      svg.querySelectorAll('.timeline-bar').forEach((b) => b.classList.remove('is-hovered'));
      svg.querySelectorAll('.timeline-dot').forEach((d) =>
        d.setAttribute('r', Number(d.dataset.tlDot) === peakIdx ? '4.2' : '3')
      );
    };

    svg.querySelectorAll('[data-tl-hit]').forEach((el) => {
      const idx = Number(el.dataset.tlHit);
      el.addEventListener('mouseenter', () => showTip(idx));
      el.addEventListener('focus', () => showTip(idx));
      el.addEventListener('click', () => showTip(idx));
    });
    svg.addEventListener('mouseleave', hideTip);
  }

  /* ========================================================================
     6. 24-Hour Play Rhythm + 14-Day Activity Sparkline
     ======================================================================== */
  function renderRhythmChart() {
    const svg = document.getElementById('rhythm-svg');
    const personaEl = document.getElementById('rhythm-persona');
    const descEl = document.getElementById('rhythm-desc');
    const sparkWrap = document.getElementById('spark-bars');
    const sparkTotalEl = document.getElementById('spark-total');
    if (!svg) return;

    const local = Stats.getLocal();
    const hours = local.hours || new Array(24).fill(0);
    const totalHours = hours.reduce((a, b) => a + b, 0);
    const maxHour = Math.max(1, ...hours);

    // Determine fun persona
    let persona = 'Fresh Explorer';
    let desc = 'Launch a few games to map your play hours';
    if (totalHours > 0) {
      let peakHr = 0;
      for (let h = 1; h < 24; h++) {
        if (hours[h] > hours[peakHr]) peakHr = h;
      }
      const peakLabel =
        peakHr === 0 ? '12 AM' : peakHr < 12 ? `${peakHr} AM` : peakHr === 12 ? '12 PM' : `${peakHr - 12} PM`;
      if (peakHr >= 22 || peakHr <= 4) {
        persona = 'Night Owl';
        desc = `Most active around ${peakLabel}`;
      } else if (peakHr >= 5 && peakHr <= 11) {
        persona = 'Early Bird';
        desc = `Peak launches around ${peakLabel}`;
      } else if (peakHr >= 12 && peakHr <= 16) {
        persona = 'Afternoon Arcade';
        desc = `Peak launches around ${peakLabel}`;
      } else {
        persona = 'Evening Regular';
        desc = `Prime time around ${peakLabel}`;
      }
    }

    if (personaEl) personaEl.textContent = persona;
    if (descEl) descEl.textContent = desc;

    const W = 440;
    const H = 146;
    const padL = 8;
    const padR = 8;
    const padT = 12;
    const padB = 26;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const colW = plotW / 24;
    const barW = Math.max(6, colW - 4);

    const bars = hours
      .map((val, h) => {
        const bh = val > 0 ? Math.max(6, (val / maxHour) * plotH) : 5;
        const x = padL + h * colW + (colW - barW) / 2;
        const y = padT + plotH - bh;
        const hrName = h === 0 ? '12 AM' : h < 12 ? `${h} AM` : h === 12 ? '12 PM' : `${h - 12} PM`;
        return `
          <rect class="rhythm-bar${val === 0 ? ' is-zero' : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="2">
            <title>${hrName}: ${val} ${val === 1 ? 'click' : 'clicks'}</title>
          </rect>
        `;
      })
      .join('');

    const ticks = [
      { h: 0, lbl: '12a' },
      { h: 6, lbl: '6a' },
      { h: 12, lbl: '12p' },
      { h: 18, lbl: '6p' },
      { h: 23, lbl: '11p' },
    ];
    const axis = ticks
      .map(({ h, lbl }) => {
        const x = padL + h * colW + colW / 2;
        return `<text class="chart-axis-text" x="${x.toFixed(1)}" y="${H - 7}" text-anchor="middle">${lbl}</text>`;
      })
      .join('');

    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `
      <line class="chart-grid-line" x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" />
      ${bars}
      ${axis}
    `;

    // 14-day click sparkline
    if (sparkWrap) {
      const days = [];
      const now = new Date();
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        const key = Stats.todayKey(d);
        days.push({
          key,
          label: fmtDateShort(key),
          count: Math.max(0, Number(local.daily && local.daily[key]) || 0),
        });
      }
      const maxD = Math.max(1, ...days.map((d) => d.count));
      const total14 = days.reduce((a, d) => a + d.count, 0);
      if (sparkTotalEl) {
        sparkTotalEl.textContent = `${fmtNum(total14)} ${total14 === 1 ? 'click' : 'clicks'} in 14d`;
      }
      sparkWrap.innerHTML = days
        .map((d) => {
          const pct = d.count > 0 ? Math.max(16, Math.round((d.count / maxD) * 100)) : 9;
          return `
            <div class="spark-col" title="${d.label}: ${d.count} ${d.count === 1 ? 'click' : 'clicks'}">
              <div class="spark-fill${d.count === 0 ? ' is-empty' : ''}" style="height:${pct}%"></div>
            </div>
          `;
        })
        .join('');
    }
  }

  /* ========================================================================
     7. World Discovery Matrix & Recent Launches
     ======================================================================== */
  function renderDiscoveryMatrix() {
    const grid = document.getElementById('discovery-grid');
    const progFill = document.getElementById('discovery-progress-fill');
    const progText = document.getElementById('discovery-progress-text');
    const caption = document.getElementById('discovery-caption');
    const recentList = document.getElementById('recent-list');
    if (!grid) return;

    const local = Stats.getLocal();
    const visitedVisible = VISIBLE_SITES.filter((s) => (local.clicks[Stats.cleanKey(s.id)] || 0) > 0).length;
    const visitedHidden = HIDDEN_SITES.filter((s) => (local.clicks[Stats.cleanKey(s.id)] || 0) > 0).length;
    const pct = Math.round((visitedVisible / Math.max(1, VISIBLE_SITES.length)) * 100);

    if (progFill) progFill.style.width = `${pct}%`;
    if (progText) {
      progText.textContent = `${visitedVisible}/${VISIBLE_SITES.length} public · ${visitedHidden}/${HIDDEN_SITES.length} hidden`;
    }

    const ordered = [];
    for (const cat of CATEGORIES) {
      ordered.push(...VISIBLE_SITES.filter((s) => s.category === cat.id));
    }

    grid.innerHTML = ordered
      .map((site) => {
        const clicks = local.clicks[Stats.cleanKey(site.id)] || 0;
        const visited = clicks > 0;
        const accent = siteAccent(site);
        const [ar, ag, ab] = hexToRgb(accent);
        const fg = luminance(ar, ag, ab) > 0.6 ? '#111111' : '#ffffff';
        const style = visited ? ` style="background:${accent};color:${fg}"` : '';
        return `
          <a
            class="discovery-tile${visited ? ' is-visited' : ''}"
            href="${escapeHtml(site.url)}"
            data-site-id="${escapeHtml(site.id)}"
            data-tile-title="${escapeHtml(site.title)}"
            data-tile-cat="${escapeHtml(catTitles[site.category] || site.category)}"
            data-tile-clicks="${clicks}"
            title="${escapeHtml(site.title)} (${clicks} ${clicks === 1 ? 'click' : 'clicks'})"
            ${style}
          >${escapeHtml(initialsFor(site.title))}</a>
        `;
      })
      .join('');

    const defaultCap =
      visitedVisible === 0
        ? 'Hover any tile to inspect · click to explore a world'
        : visitedVisible === VISIBLE_SITES.length
          ? 'Every public LLC world explored!'
          : `${VISIBLE_SITES.length - visitedVisible} public worlds left to discover`;
    if (caption) caption.textContent = defaultCap;

    grid.querySelectorAll('.discovery-tile').forEach((tile) => {
      const show = () => {
        if (!caption) return;
        const c = Number(tile.dataset.tileClicks) || 0;
        const status = c > 0 ? `${fmtNum(c)} ${c === 1 ? 'click' : 'clicks'}` : 'Not clicked yet';
        caption.textContent = `${tile.dataset.tileTitle} · ${tile.dataset.tileCat} · ${status}`;
      };
      tile.addEventListener('mouseenter', show);
      tile.addEventListener('focus', show);
      tile.addEventListener('mouseleave', () => {
        if (caption) caption.textContent = defaultCap;
      });
      tile.addEventListener('blur', () => {
        if (caption) caption.textContent = defaultCap;
      });
    });

    if (recentList) {
      const recent = (local.recent || [])
        .map((r) => ({ site: siteById[Stats.cleanKey(r.id)], ts: r.ts }))
        .filter((r) => r.site)
        .slice(0, 5);

      if (!recent.length) {
        recentList.innerHTML = `<li class="stats-note">Your recent launches will appear here.</li>`;
      } else {
        recentList.innerHTML = recent
          .map(
            ({ site, ts }) => `
            <li>
              <a class="recent-item" href="${escapeHtml(site.url)}" data-site-id="${escapeHtml(site.id)}">
                <span class="recent-item-left">
                  <span class="lb-swatch" style="background:${siteAccent(site)}"></span>
                  <span class="recent-title">${escapeHtml(site.title)}</span>
                </span>
                <span class="recent-time">${escapeHtml(fmtRelative(ts))}</span>
              </a>
            </li>
          `
          )
          .join('');
      }
    }
  }

  /* ========================================================================
     8. Fun LLC Statistics Almanac ("By the Numbers")
     ======================================================================== */
  function renderAlmanac() {
    const grid = document.getElementById('almanac-grid');
    if (!grid) return;

    // 1. Biggest drop day
    const byDate = {};
    for (const s of ALL_SITES) {
      if (!s.added) continue;
      (byDate[s.added] = byDate[s.added] || []).push(s.title);
    }
    const peakEntry = Object.entries(byDate).sort((a, b) => b[1].length - a[1].length)[0];
    const peakDate = peakEntry ? fmtDateShort(peakEntry[0]) : '—';
    const peakCount = peakEntry ? peakEntry[1].length : 0;
    const peakSample = peakEntry ? peakEntry[1].slice(0, 4).join(', ') : '';

    // 2. Art style split
    const pixelCount = ALL_SITES.filter((s) => s.pixel).length;
    const smoothCount = ALL_SITES.length - pixelCount;
    const pixelPct = Math.round((pixelCount / Math.max(1, ALL_SITES.length)) * 100);
    const smoothPct = 100 - pixelPct;

    // 3. Atmosphere split
    const darkCount = ALL_SITES.filter((s) => !s.light).length;
    const lightCount = ALL_SITES.length - darkCount;
    const darkPct = Math.round((darkCount / Math.max(1, ALL_SITES.length)) * 100);
    const lightPct = 100 - darkPct;

    // 4. The Maggie Factor
    const maggieSites = ALL_SITES.filter((s) => s.category === 'maggie');
    const maggiePct = ((maggieSites.length / Math.max(1, ALL_SITES.length)) * 100).toFixed(1).replace(/\.0$/, '');

    // 5. Oldest -> Newest span
    const chrono = ALL_SITES.filter((s) => s.added)
      .slice()
      .sort((a, b) => {
        if (a.added !== b.added) return a.added.localeCompare(b.added);
        return (a.featured ? 1 : 0) - (b.featured ? 1 : 0);
      });
    const oldest = chrono[0];
    const newest = chrono[chrono.length - 1];
    const spanDays =
      oldest && newest
        ? Math.max(1, Math.round((new Date(newest.added) - new Date(oldest.added)) / 86400000) + 1)
        : 1;
    const perWeek = ((ALL_SITES.length / spanDays) * 7).toFixed(1);

    // 6. Hub Pulse + Title Records
    const local = Stats.getLocal();
    const visits =
      state.scope === 'global' && state.globalData.online
        ? Math.max(state.globalData.hubVisits || 0, local.hubVisits || 0)
        : local.hubVisits || 0;
    const themeFlips =
      state.scope === 'global' && state.globalData.online
        ? Math.max(state.globalData.themeToggles || 0, local.themeToggles || 0)
        : local.themeToggles || 0;
    const sortedTitles = ALL_SITES.slice().sort((a, b) => b.title.length - a.title.length);
    const longestTitle = sortedTitles[0] ? sortedTitles[0].title : '';
    const shortestTitle = sortedTitles[sortedTitles.length - 1] ? sortedTitles[sortedTitles.length - 1].title : '';

    grid.innerHTML = `
      <article class="almanac-card">
        <span class="almanac-eyebrow">Biggest Shipping Day</span>
        <div class="almanac-stat">${escapeHtml(peakDate)} &middot; ${peakCount} worlds</div>
        <p class="almanac-desc">
          Single-day record including ${escapeHtml(peakSample)}${peakCount > 4 ? ` & ${peakCount - 4} more` : ''}.
        </p>
      </article>

      <article class="almanac-card">
        <span class="almanac-eyebrow">Art Style Split</span>
        <div class="almanac-stat">${pixelCount} Pixel / ${smoothCount} Smooth</div>
        <div class="ratio-bar" aria-hidden="true">
          <div class="ratio-seg-a" style="width:${pixelPct}%"></div>
          <div class="ratio-seg-b" style="width:${smoothPct}%"></div>
        </div>
        <div class="ratio-labels">
          <span>Pixel Art ${pixelPct}%</span>
          <span>Smooth &amp; Vector ${smoothPct}%</span>
        </div>
      </article>

      <article class="almanac-card">
        <span class="almanac-eyebrow">World Atmosphere</span>
        <div class="almanac-stat">${darkCount} Dark / ${lightCount} Light</div>
        <div class="ratio-bar" aria-hidden="true">
          <div class="ratio-seg-a" style="width:${darkPct}%"></div>
          <div class="ratio-seg-b" style="width:${lightPct}%"></div>
        </div>
        <div class="ratio-labels">
          <span>Dark Rifts ${darkPct}%</span>
          <span>Light Rifts ${lightPct}%</span>
        </div>
      </article>

      <article class="almanac-card">
        <span class="almanac-eyebrow">The Maggie Index</span>
        <div class="almanac-stat">${maggieSites.length} worlds (${maggiePct}%)</div>
        <p class="almanac-desc">
          Dedicated to Maggie: ${escapeHtml(maggieSites.map((s) => s.title).join(', '))}.
        </p>
      </article>

      <article class="almanac-card">
        <span class="almanac-eyebrow">Release Cadence</span>
        <div class="almanac-stat">${perWeek} sites / week</div>
        <p class="almanac-desc">
          From ${escapeHtml(oldest ? oldest.title : '')} (${fmtDateShort(oldest && oldest.added)}) to ${escapeHtml(newest ? newest.title : '')} (${fmtDateShort(newest && newest.added)}) — ${spanDays} days.
        </p>
      </article>

      <article class="almanac-card">
        <span class="almanac-eyebrow">Hub Pulse &amp; Trivia</span>
        <div class="almanac-stat">${fmtNum(visits)} ${visits === 1 ? 'visit' : 'visits'} &middot; ${fmtNum(themeFlips)} flips</div>
        <p class="almanac-desc">
          Longest title: “${escapeHtml(longestTitle)}” (${longestTitle.length}). Shortest: “${escapeHtml(shortestTitle)}” (${shortestTitle.length}).
        </p>
      </article>
    `;
  }

  function renderAll() {
    updateSyncStatus();
    renderKpis();
    renderLeaderboard();
    renderCategoryDonut();
    renderTimelineChart();
    renderRhythmChart();
    renderDiscoveryMatrix();
    renderAlmanac();
  }

  async function syncGlobal(force = false) {
    state.loadingGlobal = true;
    updateSyncStatus();
    const res = await Stats.fetchGlobalCounts(ALL_SITES, { force });
    state.globalData = res;
    state.loadingGlobal = false;
    renderAll();
  }

  function bindControls() {
    const versionEl = document.getElementById('total-count');
    if (versionEl) versionEl.textContent = `V${window.LLC_VERSION || 90}`;

    // Scope switcher (Everyone / Your Browser)
    document.querySelectorAll('[data-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.scope = btn.dataset.scope;
        document.querySelectorAll('[data-scope]').forEach((b) => {
          const on = b.dataset.scope === state.scope;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        renderAll();
      });
    });

    // Leaderboard category tabs
    document.querySelectorAll('[data-cat-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.catFilter;
        state.showAllLeaderboard = false;
        document.querySelectorAll('[data-cat-filter]').forEach((b) => {
          const on = b.dataset.catFilter === state.category;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });
        renderLeaderboard();
      });
    });

    // Donut mode switch (Clicks / Catalog)
    const donutClicks = document.getElementById('donut-mode-clicks');
    const donutCatalog = document.getElementById('donut-mode-catalog');
    if (donutClicks) {
      donutClicks.addEventListener('click', () => {
        state.donutMode = 'clicks';
        renderCategoryDonut();
      });
    }
    if (donutCatalog) {
      donutCatalog.addEventListener('click', () => {
        state.donutMode = 'catalog';
        renderCategoryDonut();
      });
    }

    // Refresh live counts
    const refreshBtn = document.getElementById('btn-refresh');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', () => syncGlobal(true));
    }

    // Surprise Me launcher (prefers unplayed visible games!)
    const surpriseBtn = document.getElementById('btn-surprise');
    if (surpriseBtn) {
      surpriseBtn.addEventListener('click', () => {
        const local = Stats.getLocal();
        const visibleGames = VISIBLE_SITES.filter((s) => s.category === 'games');
        const unplayedGames = visibleGames.filter((s) => !(local.clicks[Stats.cleanKey(s.id)] > 0));
        const pool = unplayedGames.length ? unplayedGames : visibleGames.length ? visibleGames : VISIBLE_SITES;
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (!pick) return;
        Stats.recordClick(pick.id);
        window.location.href = pick.url;
      });
    }

    // Two-step Reset Local Browser Stats
    const resetBtn = document.getElementById('btn-reset-local');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (!state.resetArmed) {
          state.resetArmed = true;
          resetBtn.classList.add('is-armed');
          resetBtn.textContent = 'Confirm reset?';
          clearTimeout(state.resetTimer);
          state.resetTimer = setTimeout(() => {
            state.resetArmed = false;
            resetBtn.classList.remove('is-armed');
            resetBtn.textContent = 'Reset browser stats';
          }, 4000);
          return;
        }
        clearTimeout(state.resetTimer);
        state.resetArmed = false;
        resetBtn.classList.remove('is-armed');
        resetBtn.textContent = 'Reset browser stats';
        Stats.resetLocal();
        renderAll();
      });
    }

    // Re-render live when clicks happen or theme flips
    window.addEventListener('llc:stats-updated', () => renderAll());
    window.addEventListener('storage', (e) => {
      if (e.key === 'llc-stats-v1') renderAll();
    });

    const themeObs = new MutationObserver(() => renderAll());
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }

  if (typeof window.initLLCTheme === 'function') {
    window.initLLCTheme();
  }
  bindControls();
  renderAll();
  syncGlobal(false);
})();
