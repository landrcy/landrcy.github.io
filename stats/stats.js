/* ==========================================================================
   stats/stats.js — Lean Statistics Dashboard for LLC (landrcy.github.io)
   Zero-wait snapshot paint + live background sync, Most Clicked bar chart,
   Category Share Donut, interactive Launch Timeline, and By the Numbers.
   ========================================================================== */

(() => {
  if (typeof window.initLLCTheme === 'function') window.initLLCTheme();

  const SITES = window.LLC_SITES || [];
  const PUBLIC_SITES = SITES.filter((s) => !s.hidden);
  const HIDDEN_SITES = SITES.filter((s) => s.hidden);
  const CATEGORIES = window.LLC_CATEGORIES || [];
  const Stats = window.LLCStats;

  const CAT_COLORS = {
    games: 'var(--st-games)',
    offline: 'var(--st-offline)',
    'ai-jam': 'var(--st-ai-jam)',
    projects: 'var(--st-projects)',
    maggie: 'var(--st-maggie)',
    school: 'var(--st-school)',
    tools: 'var(--st-tools)',
  };
  const CAT_TITLES = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.title]));

  const state = {
    scope: 'global',
    catFilter: 'games',
    donutMode: 'auto', // auto -> clicks when total > 0 else catalog
    showAllRows: false,
    globalData: Stats && Stats.getCachedGlobal ? Stats.getCachedGlobal() : null,
    syncState: 'loading', // loading | live | local
    resetArmed: false,
    resetTimer: null,
  };

  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n || 0).toLocaleString('en-US');

  function fmtDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function resolveUrl(url) {
    if (!url) return '../';
    if (/^(https?:|mailto:|\/)/i.test(url)) return url;
    return '../' + url;
  }

  function activeCounts() {
    const useGlobal = state.scope === 'global' && state.globalData && state.globalData.online;
    return Stats ? Stats.getMergedCounts(SITES, state.globalData, useGlobal ? 'global' : 'local') : {};
  }

  function updateSyncStatus() {
    const dot = $('sync-dot');
    const txt = $('sync-text');
    if (!dot || !txt) return;
    dot.className = 'sync-dot';
    if (state.scope === 'local') {
      dot.classList.add('is-local');
      txt.textContent = 'Showing clicks from this browser';
    } else if (state.syncState === 'live') {
      dot.classList.add('is-live');
      txt.textContent = 'Live shared counts across all visitors';
    } else if (state.syncState === 'loading' && state.globalData && state.globalData.online) {
      dot.classList.add('is-live');
      txt.textContent = 'Showing saved totals · refreshing…';
    } else if (state.syncState === 'loading') {
      txt.textContent = 'Syncing live click counts…';
    } else {
      dot.classList.add('is-local');
      txt.textContent = 'Offline · showing this browser';
    }
  }

  function renderKPIs(counts) {
    let totalClicks = 0;
    let clickedWorlds = 0;
    let leader = null;
    let leaderVal = 0;

    for (const s of SITES) {
      const c = counts[Stats.cleanKey(s.id)] || 0;
      totalClicks += c;
      if (c > 0) clickedWorlds++;
      if (c > leaderVal) {
        leaderVal = c;
        leader = s;
      }
    }

    $('kpi-total-clicks').textContent = fmt(totalClicks);
    $('kpi-total-sub').textContent =
      totalClicks > 0
        ? `${clickedWorlds} of ${SITES.length} worlds clicked`
        : 'click any rift to start the board';

    $('kpi-leader').textContent = leader ? leader.title : 'Unclaimed';
    $('kpi-leader-sub').textContent = leader
      ? `${fmt(leaderVal)} ${leaderVal === 1 ? 'click' : 'clicks'} · ${CAT_TITLES[leader.category] || leader.category}`
      : 'first click takes the crown';

    $('kpi-catalog').textContent = `${SITES.length} worlds`;
    $('kpi-catalog-sub').textContent = `${PUBLIC_SITES.length} public · ${HIDDEN_SITES.length} hidden · V${window.LLC_VERSION || 91}`;
  }

  function renderLeaderboard(counts) {
    const wrap = $('leaderboard-wrap');
    const note = $('leaderboard-note');
    if (!wrap) return;

    const pool = state.catFilter === 'all' ? PUBLIC_SITES : PUBLIC_SITES.filter((s) => s.category === state.catFilter);
    const ranked = pool
      .map((s) => ({ site: s, clicks: counts[Stats.cleanKey(s.id)] || 0 }))
      .sort((a, b) => b.clicks - a.clicks || (b.site.added || '').localeCompare(a.site.added || ''));

    const sum = ranked.reduce((acc, r) => acc + r.clicks, 0);
    const max = ranked.length ? Math.max(1, ranked[0].clicks) : 1;
    const limit = state.showAllRows ? ranked.length : Math.min(10, ranked.length);
    const shown = ranked.slice(0, limit);

    if (note) {
      const scopeTxt = state.scope === 'global' && state.globalData && state.globalData.online ? 'Everyone' : 'Your Browser';
      note.textContent = `${scopeTxt} · ${fmt(sum)} ${sum === 1 ? 'click' : 'clicks'}`;
    }

    wrap.innerHTML = shown
      .map((item, i) => {
        const pct = sum > 0 ? Math.round((item.clicks / sum) * 100) : 0;
        const width = item.clicks > 0 ? Math.max(4, Math.round((item.clicks / max) * 100)) : 2;
        const col = CAT_COLORS[item.site.category] || 'var(--st-games)';
        const catTag = state.catFilter === 'all' ? `<span class="lb-cat">${esc(CAT_TITLES[item.site.category] || '')}</span>` : '';
        return `
          <a class="lb-row${i === 0 && item.clicks > 0 ? ' is-top1' : ''}" href="${esc(resolveUrl(item.site.url))}" data-site-id="${esc(item.site.id)}">
            <span class="lb-rank">${String(i + 1).padStart(2, '0')}</span>
            <span class="lb-meta"><span class="lb-name">${esc(item.site.title)}</span>${catTag}</span>
            <span class="lb-bar-track"><span class="lb-bar-fill${item.clicks === 0 ? ' is-zero' : ''}" style="width:${width}%;background:${col}"></span></span>
            <span class="lb-val"><span class="lb-clicks">${fmt(item.clicks)}</span><span class="lb-pct">${sum > 0 ? pct + '%' : '—'}</span></span>
          </a>
        `;
      })
      .join('');

    if (ranked.length > 10) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lb-more-btn';
      btn.textContent = state.showAllRows ? 'Show top 10' : `Show all ${ranked.length}`;
      btn.addEventListener('click', () => {
        state.showAllRows = !state.showAllRows;
        renderLeaderboard(activeCounts());
      });
      wrap.appendChild(btn);
    }
  }

  function renderDonut(counts) {
    const svg = $('donut-svg');
    const legend = $('donut-legend');
    const cVal = $('donut-center-val');
    const cLbl = $('donut-center-lbl');
    if (!svg || !legend) return;

    const totalClicks = PUBLIC_SITES.reduce((sum, s) => sum + (counts[Stats.cleanKey(s.id)] || 0), 0);
    const mode = state.donutMode === 'auto' ? (totalClicks > 0 ? 'clicks' : 'catalog') : state.donutMode;

    $('donut-mode-clicks').classList.toggle('is-active', mode === 'clicks');
    $('donut-mode-catalog').classList.toggle('is-active', mode === 'catalog');

    const rows = CATEGORIES.map((cat) => {
      const items = PUBLIC_SITES.filter((s) => s.category === cat.id);
      const val = mode === 'clicks'
        ? items.reduce((s, x) => s + (counts[Stats.cleanKey(x.id)] || 0), 0)
        : items.length;
      return { id: cat.id, title: cat.title, color: CAT_COLORS[cat.id] || 'var(--st-games)', val };
    });

    const total = rows.reduce((s, r) => s + r.val, 0);
    cVal.textContent = fmt(total);
    cLbl.textContent = mode === 'clicks' ? (total === 1 ? 'click' : 'clicks') : 'public worlds';

    const R = 68;
    const C = 2 * Math.PI * R;
    let offset = 0;

    let circles = `<circle cx="92" cy="92" r="${R}" fill="none" stroke="var(--st-track)" stroke-width="22" />`;
    if (total > 0) {
      for (const r of rows) {
        if (!r.val) continue;
        const len = (r.val / total) * C;
        const dash = Math.max(0, len - 2);
        circles += `<circle class="donut-seg" data-cat="${r.id}" cx="92" cy="92" r="${R}" fill="none" stroke="${r.color}" stroke-width="22" stroke-dasharray="${dash.toFixed(2)} ${(C - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 92 92)" />`;
        offset += len;
      }
    }
    svg.innerHTML = circles;

    legend.innerHTML = rows
      .map((r) => {
        const pct = total > 0 ? Math.round((r.val / total) * 100) : 0;
        return `
          <li class="legend-item" data-cat="${r.id}">
            <span class="legend-left"><span class="legend-swatch" style="background:${r.color}"></span><span class="legend-name">${esc(r.title)}</span></span>
            <span class="legend-right"><span class="legend-count">${fmt(r.val)}</span><span class="legend-pct">${pct}%</span></span>
          </li>
        `;
      })
      .join('');

    const jumpToCat = (catId) => {
      state.catFilter = catId;
      state.showAllRows = false;
      document.querySelectorAll('.filter-tab').forEach((b) => {
        const active = b.dataset.catFilter === catId;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      renderLeaderboard(activeCounts());
    };

    svg.querySelectorAll('.donut-seg').forEach((el) => el.addEventListener('click', () => jumpToCat(el.dataset.cat)));
    legend.querySelectorAll('.legend-item').forEach((el) => el.addEventListener('click', () => jumpToCat(el.dataset.cat)));
  }

  function renderTimeline() {
    const svg = $('timeline-svg');
    const tip = $('timeline-tooltip');
    if (!svg) return;

    const byDate = new Map();
    for (const s of SITES) {
      if (!s.added) continue;
      if (!byDate.has(s.added)) byDate.set(s.added, []);
      byDate.get(s.added).push(s.title);
    }
    const dates = Array.from(byDate.keys()).sort();
    if (!dates.length) return;

    let cum = 0;
    const pts = dates.map((d) => {
      const titles = byDate.get(d);
      cum += titles.length;
      return { date: d, label: fmtDate(d), added: titles.length, cum, titles };
    });

    const peak = pts.reduce((a, b) => (b.added > a.added ? b : a), pts[0]);
    const spanEl = $('timeline-span');
    if (spanEl) spanEl.textContent = `${pts[0].label} → ${pts[pts.length - 1].label}`;
    if (tip) tip.textContent = `Peak: ${peak.label} (+${peak.added} worlds) · hover any point to inspect`;

    const W = 540;
    const H = 210;
    const pad = { l: 28, r: 16, t: 18, b: 28 };
    const iw = W - pad.l - pad.r;
    const ih = H - pad.t - pad.b;
    const maxCum = Math.max(1, pts[pts.length - 1].cum);
    const maxAdd = Math.max(1, peak.added);

    const xAt = (i) => pad.l + (pts.length === 1 ? iw / 2 : (i / (pts.length - 1)) * iw);
    const yCum = (v) => pad.t + ih - (v / maxCum) * ih;
    const barH = (v) => (v / maxAdd) * (ih * 0.48);

    const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${xAt(i).toFixed(1)} ${yCum(p.cum).toFixed(1)}`).join(' ');
    const areaD = `${lineD} L ${xAt(pts.length - 1).toFixed(1)} ${(pad.t + ih).toFixed(1)} L ${xAt(0).toFixed(1)} ${(pad.t + ih).toFixed(1)} Z`;

    const yTicks = [0, Math.round(maxCum / 2), maxCum];
    const gridSvg = yTicks
      .map((v) => {
        const y = yCum(v).toFixed(1);
        return `<line class="tl-grid" x1="${pad.l}" y1="${y}" x2="${W - pad.r}" y2="${y}" /><text class="tl-axis-text" x="${pad.l - 6}" y="${+y + 3}" text-anchor="end">${v}</text>`;
      })
      .join('');

    const barW = Math.max(4, Math.min(12, iw / pts.length - 2));
    const barsSvg = pts
      .map((p, i) => {
        const h = barH(p.added);
        const x = xAt(i) - barW / 2;
        const y = pad.t + ih - h;
        return `<rect class="tl-bar${p === peak ? ' is-peak' : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" rx="2" />`;
      })
      .join('');

    const hitW = Math.max(14, iw / pts.length);
    const hitsSvg = pts
      .map((p, i) => {
        const cx = xAt(i);
        const cy = yCum(p.cum);
        const sample = p.titles.slice(0, 3).join(', ') + (p.titles.length > 3 ? ` +${p.titles.length - 3}` : '');
        const aria = `${p.label}: +${p.added} ${p.added === 1 ? 'world' : 'worlds'} (${p.cum} total)`;
        return `
          <circle class="tl-dot" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${p === peak ? 3.8 : 2.5}" />
          <rect class="tl-hit" data-tl-hit="${i}" data-tip="${esc(`${p.label} · +${p.added} ${p.added === 1 ? 'world' : 'worlds'} · ${p.cum} total · ${sample}`)}" aria-label="${esc(aria)}" tabindex="0" x="${(cx - hitW / 2).toFixed(1)}" y="${pad.t}" width="${hitW.toFixed(1)}" height="${ih}" />
        `;
      })
      .join('');

    const xLabels = [0, pts.indexOf(peak), pts.length - 1]
      .filter((v, i, a) => v >= 0 && a.indexOf(v) === i)
      .map((i) => `<text class="tl-axis-text" x="${xAt(i).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === pts.length - 1 ? 'end' : 'middle'}">${pts[i].label}</text>`)
      .join('');

    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `${gridSvg}<path class="tl-area" d="${areaD}" />${barsSvg}<path class="tl-line" d="${lineD}" />${hitsSvg}${xLabels}`;

    svg.querySelectorAll('[data-tl-hit]').forEach((el) => {
      const show = () => { if (tip) tip.textContent = el.dataset.tip; };
      el.addEventListener('mouseenter', show);
      el.addEventListener('focus', show);
    });
  }

  function renderAlmanac() {
    const grid = $('almanac-grid');
    if (!grid) return;

    const byDate = {};
    for (const s of SITES) byDate[s.added] = (byDate[s.added] || 0) + 1;
    const dates = Object.keys(byDate).sort();
    const peakDate = dates.reduce((a, b) => (byDate[b] > byDate[a] ? b : a), dates[0]);

    const firstMs = new Date(dates[0] + 'T00:00:00').getTime();
    const lastMs = new Date(dates[dates.length - 1] + 'T00:00:00').getTime();
    const spanDays = Math.max(1, Math.round((lastMs - firstMs) / 86400000) + 1);
    const perWeek = ((SITES.length / spanDays) * 7).toFixed(1);

    const pxCount = PUBLIC_SITES.filter((s) => s.pixel).length;
    const pxPct = Math.round((pxCount / Math.max(1, PUBLIC_SITES.length)) * 100);
    const darkCount = PUBLIC_SITES.filter((s) => !s.light).length;
    const darkPct = Math.round((darkCount / Math.max(1, PUBLIC_SITES.length)) * 100);

    const local = Stats ? Stats.getLocal() : { hubVisits: 0, themeToggles: 0 };
    const useGlobal = state.scope === 'global' && state.globalData && state.globalData.online;
    const visits = useGlobal ? Math.max(state.globalData.hubVisits || 0, local.hubVisits) : local.hubVisits;
    const toggles = useGlobal ? Math.max(state.globalData.themeToggles || 0, local.themeToggles) : local.themeToggles;

    grid.innerHTML = `
      <article class="almanac-card">
        <span class="almanac-label">Biggest Shipping Day</span>
        <div class="almanac-value">${fmtDate(peakDate)}</div>
        <span class="almanac-sub">${byDate[peakDate]} worlds launched in one day</span>
      </article>
      <article class="almanac-card">
        <span class="almanac-label">Release Pace</span>
        <div class="almanac-value">${perWeek} / wk</div>
        <span class="almanac-sub">${SITES.length} worlds across ${spanDays} days</span>
      </article>
      <article class="almanac-card">
        <span class="almanac-label">Art &amp; Atmosphere</span>
        <div class="split-bars">
          <div class="split-row">
            <div class="split-labels"><span>Pixel ${pxPct}%</span><span>Smooth ${100 - pxPct}%</span></div>
            <div class="split-track"><span class="split-a" style="width:${pxPct}%"></span><span class="split-b" style="width:${100 - pxPct}%"></span></div>
          </div>
          <div class="split-row">
            <div class="split-labels"><span>Dark ${darkPct}%</span><span>Light ${100 - darkPct}%</span></div>
            <div class="split-track"><span class="split-a" style="width:${darkPct}%"></span><span class="split-b" style="width:${100 - darkPct}%"></span></div>
          </div>
        </div>
      </article>
      <article class="almanac-card">
        <span class="almanac-label">Hub Pulse</span>
        <div class="almanac-value">${fmt(visits)}</div>
        <span class="almanac-sub">hub visits · ${fmt(toggles)} dark/light flips</span>
      </article>
    `;
  }

  function renderAll() {
    const counts = activeCounts();
    updateSyncStatus();
    renderKPIs(counts);
    renderLeaderboard(counts);
    renderDonut(counts);
    renderAlmanac();
  }

  async function syncGlobal(force) {
    if (!Stats) return;
    const btn = $('btn-refresh');
    if (btn) btn.classList.add('is-spinning');
    state.syncState = 'loading';
    updateSyncStatus();
    try {
      const res = await Stats.fetchGlobalCounts(SITES, { force: !!force });
      if (res && res.online) {
        state.globalData = res;
        state.syncState = 'live';
      } else {
        state.syncState = 'local';
      }
    } catch (_) {
      state.syncState = 'local';
    } finally {
      if (btn) btn.classList.remove('is-spinning');
      renderAll();
    }
  }

  function bindControls() {
    document.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.scope = btn.dataset.scope;
        document.querySelectorAll('.seg-btn').forEach((b) => {
          const active = b.dataset.scope === state.scope;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderAll();
      });
    });

    document.querySelectorAll('.filter-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.catFilter = btn.dataset.catFilter;
        state.showAllRows = false;
        document.querySelectorAll('.filter-tab').forEach((b) => {
          const active = b.dataset.catFilter === state.catFilter;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-selected', String(active));
        });
        renderLeaderboard(activeCounts());
      });
    });

    $('donut-mode-clicks').addEventListener('click', () => { state.donutMode = 'clicks'; renderDonut(activeCounts()); });
    $('donut-mode-catalog').addEventListener('click', () => { state.donutMode = 'catalog'; renderDonut(activeCounts()); });
    $('btn-refresh').addEventListener('click', () => syncGlobal(true));

    $('btn-surprise').addEventListener('click', () => {
      const counts = activeCounts();
      const unplayed = PUBLIC_SITES.filter((s) => (counts[Stats.cleanKey(s.id)] || 0) === 0);
      const pool = unplayed.length ? unplayed : PUBLIC_SITES;
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (!pick) return;
      Stats.recordClick(pick.id);
      window.location.href = resolveUrl(pick.url);
    });

    const resetBtn = $('btn-reset-local');
    resetBtn.addEventListener('click', () => {
      if (!state.resetArmed) {
        state.resetArmed = true;
        resetBtn.classList.add('is-armed');
        resetBtn.textContent = 'Click again to confirm';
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

    window.addEventListener('llc:stats-updated', () => renderAll());
  }

  bindControls();
  renderTimeline();
  renderAll();
  syncGlobal(false);
})();
