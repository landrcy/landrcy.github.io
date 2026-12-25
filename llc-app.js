/* ==========================================================================
   llc-app.js — LLC Blocky Rift Directory Renderer, Quick Filter & Vault
   Renders All & Newest views, mounts the quiet category-jump + search bar,
   syncs theme + single-source version label, and reveals the hidden vault.
   ========================================================================== */

(() => {
  const ALL_SITES = window.LLC_SITES || [];
  const VISIBLE_SITES = ALL_SITES.filter((s) => !s.hidden);
  const HIDDEN_SITES = ALL_SITES.filter((s) => s.hidden);
  const CATEGORIES = window.LLC_CATEGORIES || [];
  const Rifts = window.LLCRifts;
  const catTitles = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.title]));

  function formatDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function buildRiftCell(site, showMeta, assetBase) {
    const li = document.createElement('li');
    li.className = 'rift-cell' + (site.featured ? ' is-featured' : '');
    li.dataset.search = `${site.title} ${site.id} ${site.category} ${catTitles[site.category] || ''}`.toLowerCase();

    if (showMeta) {
      const strip = document.createElement('div');
      strip.className = 'rift-meta-strip';
      strip.innerHTML = `<span>${catTitles[site.category] || site.category}</span><span>${formatDate(site.added)}</span>`;
      li.appendChild(strip);
    }

    const geom = Rifts.buildCrackGeometry(site);
    const a = document.createElement('a');
    a.className =
      'rift-card' +
      (site.featured ? ' is-featured' : '') +
      (site.pixel ? ' is-pixel' : ' is-smooth') +
      (site.light ? ' is-light' : '');
    a.href = site.url;
    a.dataset.siteId = site.id;
    a.setAttribute('aria-label', site.title);
    a.style.setProperty('--rim', site.rim || '#111111');
    a.style.setProperty('--glow', site.glow || site.rim || '#3b82f6');
    a.style.setProperty('--rift-bg', site.bg || '#18181c');

    a.innerHTML = `
      ${geom.shadowMarkup}
      <div class="rift-shell">
        <div class="rift-portal" style="clip-path:${geom.clipPolygon}">
          <canvas class="rift-bg-canvas" width="1" height="1" aria-hidden="true"></canvas>
          <div class="rift-depth" aria-hidden="true"></div>
          <div class="rift-title-layer">${Rifts.buildTitleHTML(site, assetBase)}</div>
        </div>
      </div>
      ${geom.svgMarkup}
      ${Rifts.buildPopoutsHTML(site, assetBase)}
    `;

    Rifts.register(a, a.querySelector('.rift-bg-canvas'), site, assetBase);
    li.appendChild(a);
    return li;
  }

  function removeFilterBar() {
    const existing = document.getElementById('hub-filter-bar');
    if (existing) existing.remove();
  }

  function mountFilterBar(dir, sections) {
    removeFilterBar();
    const bar = document.createElement('div');
    bar.id = 'hub-filter-bar';
    bar.className = 'hub-filter-bar';

    const jumps = document.createElement('div');
    jumps.className = 'jump-links';
    jumps.setAttribute('aria-label', 'Jump to category');
    for (const s of sections) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'jump-pill';
      btn.innerHTML = `${s.title} <span>${s.count}</span>`;
      btn.addEventListener('click', () => {
        const input = document.getElementById('hub-search');
        if (input && input.value) {
          input.value = '';
          applyFilter('');
        }
        if (s.expand) s.expand(true);
        s.el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      jumps.appendChild(btn);
    }

    const toolsWrap = document.createElement('div');
    toolsWrap.className = 'hub-bar-tools';

    const randomBtn = document.createElement('button');
    randomBtn.type = 'button';
    randomBtn.id = 'hub-random-btn';
    randomBtn.className = 'hub-random-btn';
    randomBtn.setAttribute('aria-label', 'Spin a random game');
    randomBtn.title = 'Spin a random game';
    randomBtn.innerHTML = `
      <svg class="hub-random-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3.5"/>
        <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor"/>
        <circle cx="15.5" cy="8.5" r="1.2" fill="currentColor"/>
        <circle cx="12" cy="12" r="1.2" fill="currentColor"/>
        <circle cx="8.5" cy="15.5" r="1.2" fill="currentColor"/>
        <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor"/>
      </svg>
      <span>Random</span>
    `;
    randomBtn.addEventListener('click', () => openRandomSpinner());

    const searchWrap = document.createElement('div');
    searchWrap.className = 'hub-search-wrap';
    searchWrap.innerHTML = `
      <svg class="hub-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <input id="hub-search" class="hub-search-input" type="search" placeholder="Filter worlds…" autocomplete="off" spellcheck="false" aria-label="Filter worlds" />
      <button type="button" class="hub-search-clear" id="hub-search-clear" aria-label="Clear filter" hidden>&times;</button>
    `;

    toolsWrap.appendChild(randomBtn);
    toolsWrap.appendChild(searchWrap);
    bar.appendChild(jumps);
    bar.appendChild(toolsWrap);
    dir.parentNode.insertBefore(bar, dir);

    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'hub-empty-msg';
    emptyMsg.hidden = true;
    dir.appendChild(emptyMsg);

    const input = searchWrap.querySelector('#hub-search');
    const clearBtn = searchWrap.querySelector('#hub-search-clear');

    function applyFilter(raw) {
      const q = (raw || '').trim().toLowerCase();
      clearBtn.hidden = !q;
      let totalVisible = 0;

      for (const s of sections) {
        let shown = 0;
        for (const li of s.cells) {
          const match = !q || (li.dataset.search || '').includes(q);
          li.hidden = !match;
          if (match) shown++;
        }
        s.el.hidden = shown === 0;
        s.countEl.textContent = q ? `${shown} / ${s.count}` : String(s.count);
        if (s.syncSearch) s.syncSearch(Boolean(q), shown);
        totalVisible += shown;
      }

      emptyMsg.hidden = totalVisible > 0;
      if (totalVisible === 0) {
        emptyMsg.textContent = `No worlds matching "${raw.trim()}".`;
      }
    }

    input.addEventListener('input', () => applyFilter(input.value));
    clearBtn.addEventListener('click', () => {
      input.value = '';
      applyFilter('');
      input.focus();
    });
  }

  // ---- Random Game Roulette Modal ----
  let randomAudioCtx = null;
  let lastRandomId = null;

  function playRouletteTick(intensity) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!randomAudioCtx) randomAudioCtx = new AC();
      if (randomAudioCtx.state === 'suspended') randomAudioCtx.resume();
      const now = randomAudioCtx.currentTime;
      const osc = randomAudioCtx.createOscillator();
      const gain = randomAudioCtx.createGain();
      osc.type = intensity > 1 ? 'triangle' : 'sine';
      const freq = intensity > 1 ? 660 : 420 + intensity * 260;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(intensity > 1 ? 990 : 180, now + (intensity > 1 ? 0.14 : 0.032));
      gain.gain.setValueAtTime(intensity > 1 ? 0.08 : 0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + (intensity > 1 ? 0.16 : 0.038));
      osc.connect(gain);
      gain.connect(randomAudioCtx.destination);
      osc.start(now);
      osc.stop(now + (intensity > 1 ? 0.18 : 0.042));
    } catch (_) {}
  }

  function getSpinPool(includeOffline) {
    return VISIBLE_SITES.filter((s) => {
      if (s.id === 'finlandia-minigames') return false;
      if (s.category === 'games' || s.category === 'ai-jam') return true;
      return includeOffline && s.category === 'offline';
    });
  }

  function openRandomSpinner() {
    let modal = document.getElementById('llc-random-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'llc-random-modal';
      modal.className = 'llc-random-modal';
      modal.setAttribute('role', 'dialog');
      modal.setAttribute('aria-modal', 'true');
      modal.setAttribute('aria-labelledby', 'llc-rand-title');
      modal.innerHTML = `
        <div class="llc-rand-backdrop" data-rand-close></div>
        <div class="llc-rand-sheet">
          <div class="llc-rand-head">
            <div>
              <h2 class="llc-rand-title" id="llc-rand-title">Random Game</h2>
              <p class="llc-rand-sub" id="llc-rand-sub">Spinning the directory…</p>
            </div>
            <button type="button" class="llc-rand-close" data-rand-close aria-label="Close">&times;</button>
          </div>
          <div class="llc-rand-viewport" id="llc-rand-viewport">
            <div class="llc-rand-pointer top" aria-hidden="true"></div>
            <div class="llc-rand-pointer bot" aria-hidden="true"></div>
            <div class="llc-rand-reel" id="llc-rand-reel"></div>
          </div>
          <div class="llc-rand-result" id="llc-rand-result">
            <div class="llc-rand-result-cat" id="llc-rand-cat"></div>
            <div class="llc-rand-result-name" id="llc-rand-name">Spinning…</div>
          </div>
          <div class="llc-rand-actions">
            <a class="llc-rand-play is-disabled" id="llc-rand-play" href="#">Play Game &rarr;</a>
            <button type="button" class="llc-rand-respin" id="llc-rand-respin">Spin Again</button>
          </div>
          <label class="llc-rand-opt">
            <input type="checkbox" id="llc-rand-offline" />
            <span>Include Offline Arcade (20 mini-games)</span>
          </label>
        </div>
      `;
      document.body.appendChild(modal);

      modal.querySelectorAll('[data-rand-close]').forEach((el) => {
        el.addEventListener('click', () => closeRandomSpinner());
      });
      modal.querySelector('#llc-rand-respin').addEventListener('click', () => runRandomSpin());
      modal.querySelector('#llc-rand-offline').addEventListener('change', () => runRandomSpin());
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('is-open')) {
          closeRandomSpinner();
        }
      });
    }

    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add('is-open'));
    runRandomSpin();
  }

  let spinRaf = 0;

  function closeRandomSpinner() {
    if (spinRaf) { cancelAnimationFrame(spinRaf); spinRaf = 0; }
    const modal = document.getElementById('llc-random-modal');
    if (!modal) return;
    modal.classList.remove('is-open');
    setTimeout(() => { if (!modal.classList.contains('is-open')) modal.hidden = true; }, 190);
  }

  function runRandomSpin() {
    if (spinRaf) { cancelAnimationFrame(spinRaf); spinRaf = 0; }
    const modal = document.getElementById('llc-random-modal');
    if (!modal) return;
    const includeOffline = modal.querySelector('#llc-rand-offline').checked;
    const pool = getSpinPool(includeOffline);
    if (!pool.length) return;

    // Pick winner (avoid repeating last spin back-to-back)
    let winner = pool[Math.floor(Math.random() * pool.length)];
    if (pool.length > 1 && winner.id === lastRandomId) {
      winner = pool[(pool.indexOf(winner) + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length];
    }
    lastRandomId = winner.id;

    const reel = modal.querySelector('#llc-rand-reel');
    const viewport = modal.querySelector('#llc-rand-viewport');
    const nameEl = modal.querySelector('#llc-rand-name');
    const catEl = modal.querySelector('#llc-rand-cat');
    const subEl = modal.querySelector('#llc-rand-sub');
    const playLink = modal.querySelector('#llc-rand-play');
    const respinBtn = modal.querySelector('#llc-rand-respin');

    // Build shuffled strip of 38 cards with winner placed cleanly at index 30
    const TOTAL = 38;
    const WIN_IDX = 30;
    const strip = [];
    for (let i = 0; i < TOTAL; i++) {
      if (i === WIN_IDX) strip.push(winner);
      else strip.push(pool[Math.floor(Math.random() * pool.length)]);
    }

    reel.innerHTML = '';
    const tileEls = strip.map((site, idx) => {
      const card = document.createElement('div');
      card.className = 'llc-rand-tile' + (site.light ? ' is-light' : '');
      card.style.setProperty('--tile-bg', site.bg || '#14151c');
      card.style.setProperty('--tile-rim', site.rim || '#3b82f6');
      card.style.setProperty('--tile-glow', site.glow || site.rim || '#3b82f6');
      card.dataset.idx = String(idx);
      const sub = (site.card && site.card.sub) ? site.card.sub : (catTitles[site.category] || 'Game');
      card.innerHTML = `<span class="llc-rand-tile-main"></span><span class="llc-rand-tile-sub"></span>`;
      card.querySelector('.llc-rand-tile-main').textContent = site.title;
      card.querySelector('.llc-rand-tile-sub').textContent = sub;
      reel.appendChild(card);
      return card;
    });

    playLink.classList.add('is-disabled');
    playLink.textContent = 'Spinning…';
    playLink.setAttribute('href', winner.url);
    playLink.dataset.siteId = winner.id;
    respinBtn.disabled = true;
    subEl.textContent = `Picking from ${pool.length} games…`;
    catEl.textContent = '';
    nameEl.textContent = 'Spinning…';

    const tileW = 164;
    const gap = 12;
    const stride = tileW + gap;
    const viewW = viewport.clientWidth || 520;
    const startX = viewW * 0.5 - tileW * 0.5 - stride * 2;
    const jitter = (Math.random() - 0.5) * 26;
    const targetX = viewW * 0.5 - tileW * 0.5 - WIN_IDX * stride + jitter;
    const snapX = viewW * 0.5 - tileW * 0.5 - WIN_IDX * stride;

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = reduceMotion ? 120 : 2550;
    const t0 = performance.now();
    let lastTickIdx = -1;

    function finishSpin() {
      reel.style.transform = `translate3d(${snapX}px, 0, 0)`;
      tileEls.forEach((el, i) => el.classList.toggle('is-winner', i === WIN_IDX));
      catEl.textContent = catTitles[winner.category] || 'Game';
      nameEl.textContent = winner.title;
      subEl.textContent = 'Ready to launch';
      playLink.textContent = `Play ${winner.title} →`;
      playLink.classList.remove('is-disabled');
      respinBtn.disabled = false;
      playRouletteTick(2);
    }

    function step(now) {
      const p = Math.min(1, (now - t0) / duration);
      // Smooth quintic-cubic deceleration curve
      const ease = 1 - Math.pow(1 - p, 4);
      const curX = startX + (targetX - startX) * ease;
      reel.style.transform = `translate3d(${curX}px, 0, 0)`;

      const centerIdx = Math.max(0, Math.min(TOTAL - 1, Math.round((viewW * 0.5 - tileW * 0.5 - curX) / stride)));
      if (centerIdx !== lastTickIdx) {
        lastTickIdx = centerIdx;
        if (strip[centerIdx]) nameEl.textContent = strip[centerIdx].title;
        if (p < 0.98) playRouletteTick(1 - p);
      }

      if (p < 1) {
        spinRaf = requestAnimationFrame(step);
      } else {
        spinRaf = 0;
        finishSpin();
      }
    }

    reel.style.transform = `translate3d(${startX}px, 0, 0)`;
    spinRaf = requestAnimationFrame(step);
  }

  function getFavoriteIds() {
    try {
      const raw = localStorage.getItem('llc-pwa-favorites-v1');
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) {
      return [];
    }
  }

  function renderCategorized(container, assetBase) {
    Rifts.reset();
    container.innerHTML = '';
    const sections = [];
    const favIds = getFavoriteIds();
    const favSet = new Set(favIds);

    // Promote favorited worlds' full rift icons directly to the very top!
    if (favIds.length) {
      const favItems = favIds
        .map((id) => VISIBLE_SITES.find((s) => s.id === id))
        .filter(Boolean);
      if (favItems.length) {
        const sec = document.createElement('section');
        sec.className = 'category-block is-favorites-section';
        sec.dataset.cat = 'favorites';
        sec.setAttribute('aria-labelledby', 'cat-favorites');

        const head = document.createElement('div');
        head.className = 'category-head';
        head.innerHTML = `<h2 class="category-title" id="cat-favorites">★ Favorites</h2><div class="category-head-right"><span class="category-count">${favItems.length}</span></div>`;
        const countEl = head.querySelector('.category-count');
        sec.appendChild(head);

        const ul = document.createElement('ul');
        ul.className = 'rift-grid';
        const cells = [];
        for (const site of favItems) {
          const li = buildRiftCell(site, false, assetBase);
          ul.appendChild(li);
          cells.push(li);
        }
        sec.appendChild(ul);
        container.appendChild(sec);
        sections.push({
          id: 'favorites',
          title: '★ Favorites',
          count: favItems.length,
          el: sec,
          countEl,
          cells,
        });
      }
    }

    for (const cat of CATEGORIES) {
      const items = VISIBLE_SITES
        .filter((s) => s.category === cat.id && !favSet.has(s.id))
        .sort((a, b) => {
          const fa = a.featured ? 0 : 1;
          const fb = b.featured ? 0 : 1;
          if (fa !== fb) return fa - fb;
          const qa = a.quiz ? 1 : 0;
          const qb = b.quiz ? 1 : 0;
          if (qa !== qb) return qa - qb;
          return (a.added || '').localeCompare(b.added || '');
        });
      if (!items.length) continue;

      const isOffline = cat.id === 'offline';
      const isAiJam = cat.id === 'ai-jam';
      const isCollapsible = isAiJam;
      const sec = document.createElement('section');
      sec.className = 'category-block' + (isCollapsible ? ' is-offline-section is-collapsed' : '');
      sec.dataset.cat = cat.id;
      sec.setAttribute('aria-labelledby', `cat-${cat.id}`);

      const head = document.createElement('div');
      head.className = 'category-head';
      head.innerHTML = `<h2 class="category-title" id="cat-${cat.id}"></h2><div class="category-head-right"><span class="category-count"></span></div>`;
      head.querySelector('.category-title').textContent = cat.title;
      const countEl = head.querySelector('.category-count');
      countEl.textContent = String(items.length);
      sec.appendChild(head);

      const ul = document.createElement('ul');
      ul.className = 'rift-grid' + (isOffline ? ' is-compact-grid' : '');
      const cells = [];
      for (const site of items) {
        const li = buildRiftCell(site, false, assetBase);
        ul.appendChild(li);
        cells.push(li);
      }

      let expandFn = null;
      let syncSearchFn = null;

      if (isCollapsible) {
        let userExpanded = false;
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'offline-toggle-btn';
        toggleBtn.setAttribute('aria-expanded', 'false');
        head.querySelector('.category-head-right').prepend(toggleBtn);

        const shelf = document.createElement('button');
        shelf.type = 'button';
        shelf.className = 'offline-collapsed-shelf';
        shelf.innerHTML = isAiJam
          ? `<span>Two Week AI Game Jam — experimental AI-built game prototypes (${items.length})</span><strong>Open Area &#9662;</strong>`
          : `<span>${items.length} zero-WiFi mini-games cached for offline play (now with Leaderboards)</span><strong>Show All &#9662;</strong>`;

        const applyExpanded = (open) => {
          sec.classList.toggle('is-collapsed', !open);
          ul.hidden = !open;
          shelf.hidden = open;
          toggleBtn.setAttribute('aria-expanded', String(open));
          toggleBtn.textContent = open ? 'Hide ▴' : 'Show ▾';
        };

        toggleBtn.addEventListener('click', () => {
          userExpanded = !userExpanded;
          applyExpanded(userExpanded);
        });
        shelf.addEventListener('click', () => {
          userExpanded = true;
          applyExpanded(true);
        });

        expandFn = (open) => {
          userExpanded = Boolean(open);
          applyExpanded(userExpanded);
        };
        syncSearchFn = (hasQuery, shownCount) => {
          if (hasQuery && shownCount > 0) applyExpanded(true);
          else applyExpanded(userExpanded);
        };

        sec.appendChild(shelf);
        applyExpanded(false);
      }

      sec.appendChild(ul);
      container.appendChild(sec);
      sections.push({
        id: cat.id,
        title: cat.title,
        count: items.length,
        el: sec,
        countEl,
        cells,
        expand: expandFn,
        syncSearch: syncSearchFn,
      });
    }

    mountFilterBar(container, sections);
  }

  function renderNewest(container, assetBase) {
    Rifts.reset();
    removeFilterBar();
    container.innerHTML = '';

    const favIds = getFavoriteIds();
    const favOrder = new Map(favIds.map((id, i) => [id, i]));
    const sorted = VISIBLE_SITES.slice().sort((a, b) => {
      const ia = favOrder.has(a.id) ? favOrder.get(a.id) : 9999;
      const ib = favOrder.has(b.id) ? favOrder.get(b.id) : 9999;
      if (ia !== ib) return ia - ib;
      if (a.added !== b.added) return (b.added || '').localeCompare(a.added || '');
      return (a.featured ? 0 : 1) - (b.featured ? 0 : 1);
    });

    const sec = document.createElement('section');
    sec.className = 'category-block';
    sec.setAttribute('aria-labelledby', 'cat-newest');

    const head = document.createElement('div');
    head.className = 'category-head';
    head.innerHTML = `<h2 class="category-title" id="cat-newest">Newest</h2><span class="category-count">${sorted.length}</span>`;
    sec.appendChild(head);

    const ul = document.createElement('ul');
    ul.className = 'rift-grid';
    for (const site of sorted) ul.appendChild(buildRiftCell(site, true, assetBase));
    sec.appendChild(ul);
    container.appendChild(sec);
  }

  function renderUpdates(container, assetBase) {
    Rifts.reset();
    removeFilterBar();
    container.innerHTML = '';

    const updates = Array.isArray(window.LLC_UPDATES) ? window.LLC_UPDATES : [];
    const sec = document.createElement('section');
    sec.className = 'category-block is-updated-section';
    sec.dataset.cat = 'updates';
    sec.setAttribute('aria-labelledby', 'cat-updates');

    const head = document.createElement('div');
    head.className = 'category-head';
    head.innerHTML = `<h2 class="category-title" id="cat-updates">Updates</h2><span class="category-count">${updates.length}</span>`;
    sec.appendChild(head);

    const grid = document.createElement('ul');
    grid.className = 'updates-grid';
    for (const u of updates) {
      const li = document.createElement('li');
      li.className = 'update-cell';
      const card = document.createElement('a');
      card.className = 'update-card';
      const rawUrl = u.url || '#';
      card.href = rawUrl.startsWith('/') && assetBase ? assetBase + rawUrl.slice(1) : rawUrl;
      if (u.id) card.dataset.siteId = u.id;
      card.style.setProperty('--up-accent', u.accent || '#38bdf8');
      const notesHtml = (u.notes || []).map((n) => `<li>${n}</li>`).join('');
      card.innerHTML = `
        <div class="update-card-top">
          <span class="update-dot" aria-hidden="true"></span>
          <strong class="update-title"></strong>
          <span class="update-badge">${u.badge || 'UPDATED'}</span>
          <span class="update-date">${u.date || ''}</span>
        </div>
        <ul class="update-notes">${notesHtml}</ul>
      `;
      card.querySelector('.update-title').textContent = u.title;
      li.appendChild(card);
      grid.appendChild(li);
    }
    sec.appendChild(grid);
    container.appendChild(sec);
  }

  function renderArcade(container, assetBase) {
    Rifts.reset();
    removeFilterBar();
    container.innerHTML = '';

    const favIds = getFavoriteIds();
    const favOrder = new Map(favIds.map((id, i) => [id, i]));
    const items = VISIBLE_SITES
      .filter((s) => s.category === 'offline')
      .sort((a, b) => {
        const ia = favOrder.has(a.id) ? favOrder.get(a.id) : 9999;
        const ib = favOrder.has(b.id) ? favOrder.get(b.id) : 9999;
        return ia - ib;
      });
    const sec = document.createElement('section');
    sec.className = 'category-block';
    sec.dataset.cat = 'offline';
    sec.setAttribute('aria-labelledby', 'cat-arcade');

    const head = document.createElement('div');
    head.className = 'category-head';
    head.innerHTML = `<h2 class="category-title" id="cat-arcade">Offline Arcade</h2><span class="category-count">${items.length}</span>`;
    sec.appendChild(head);

    const ul = document.createElement('ul');
    ul.className = 'rift-grid is-compact-grid';
    for (const site of items) ul.appendChild(buildRiftCell(site, false, assetBase));
    sec.appendChild(ul);
    container.appendChild(sec);
  }

  function mountSecretVault() {
    if (!HIDDEN_SITES.length) return;
    const page = document.querySelector('.page');
    if (!page || document.getElementById('hidden-vault-wrap')) return;

    const wrap = document.createElement('div');
    wrap.id = 'hidden-vault-wrap';
    wrap.className = 'hidden-vault-wrap';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'hidden-vault-trigger';
    btn.className = 'hidden-vault-trigger';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'hidden-vault-panel');
    btn.setAttribute('title', 'More');
    btn.textContent = '···';

    const panel = document.createElement('section');
    panel.id = 'hidden-vault-panel';
    panel.className = 'hidden-vault-panel';
    panel.hidden = true;
    panel.setAttribute('aria-label', 'Hidden archive');

    const head = document.createElement('div');
    head.className = 'vault-head';
    head.innerHTML = `<span class="vault-title">Hidden</span><span class="vault-count">${HIDDEN_SITES.length}</span>`;
    panel.appendChild(head);

    const list = document.createElement('ul');
    list.className = 'vault-list';
    for (const site of HIDDEN_SITES) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.className = 'vault-card';
      a.href = site.url;
      a.dataset.siteId = site.id;
      a.innerHTML = `<span class="vault-card-title"></span><span class="vault-card-meta">${catTitles[site.category] || site.category}</span>`;
      a.querySelector('.vault-card-title').textContent = site.title;
      li.appendChild(a);
      list.appendChild(li);
    }
    panel.appendChild(list);

    btn.addEventListener('click', () => {
      const open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute('aria-expanded', String(open));
      btn.classList.toggle('is-open', open);
      if (open) panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    wrap.appendChild(btn);
    wrap.appendChild(panel);
    page.appendChild(wrap);
  }

  const FAVICON_LIGHT =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23ffffff'/%3E%3Ctext x='16' y='23' text-anchor='middle' font-family='Times New Roman,Times,serif' font-size='20' fill='%23111111'%3EL%3C/text%3E%3C/svg%3E";
  const FAVICON_DARK =
    "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%230c0d10'/%3E%3Ctext x='16' y='23' text-anchor='middle' font-family='Times New Roman,Times,serif' font-size='20' fill='%23f2f1ed'%3EL%3C/text%3E%3C/svg%3E";

  function applyTheme(mode, persist) {
    const isDark = mode === 'dark';
    if (isDark) document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isDark ? '#0c0d10' : '#ffffff');

    const icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.setAttribute('href', isDark ? FAVICON_DARK : FAVICON_LIGHT);

    const btn = document.getElementById('theme-toggle');
    if (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      btn.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      const lbl = btn.querySelector('.theme-toggle-label');
      if (lbl) lbl.textContent = isDark ? 'Light' : 'Dark';
    }

    if (persist) {
      try { localStorage.setItem('llc-theme', isDark ? 'dark' : 'light'); } catch (_) {}
    }
  }

  window.initLLCTheme = function initLLCTheme() {
    let saved = 'light';
    try { if (localStorage.getItem('llc-theme') === 'dark') saved = 'dark'; } catch (_) {}
    applyTheme(saved, false);

    const countEl = document.getElementById('total-count');
    if (countEl && window.LLC_VERSION) {
      countEl.textContent = `V${window.LLC_VERSION}`;
    }

    const btn = document.getElementById('theme-toggle');
    if (btn && !btn.dataset.themeBound) {
      btn.dataset.themeBound = '1';
      btn.addEventListener('click', () => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        applyTheme(next, true);
        if (window.LLCStats && typeof window.LLCStats.recordThemeToggle === 'function') {
          window.LLCStats.recordThemeToggle();
        }
      });
    }

    const header = document.querySelector('.site-header');
    if (header && !document.getElementById('hub-refresh-btn')) {
      const refBtn = document.createElement('button');
      refBtn.type = 'button';
      refBtn.id = 'hub-refresh-btn';
      refBtn.className = 'refresh-toggle';
      refBtn.setAttribute('aria-label', 'Refresh site & check for updates');
      refBtn.title = 'Refresh & check for updates';
      refBtn.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
        <span class="refresh-toggle-label">Refresh</span>
      `;
      refBtn.addEventListener('click', async () => {
        if (refBtn.classList.contains('is-spinning')) return;
        refBtn.classList.add('is-spinning');
        try {
          if ('serviceWorker' in navigator) {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) await Promise.race([reg.update(), new Promise((r) => setTimeout(r, 900))]);
          }
        } catch (_) {}
        window.location.reload();
      });
      header.prepend(refBtn);
    }
  };

  window.initLLC = function initLLC(defaultMode, assetBase = '') {
    window.initLLCTheme();
    const dir = document.getElementById('directory');
    const navAll = document.getElementById('nav-all');
    const navArcade = document.getElementById('nav-arcade');
    const navNewest = document.getElementById('nav-newest');
    const navUpdates = document.getElementById('nav-updates');
    if (!dir) return;

    function resolveHashMode() {
      if (window.location.hash === '#arcade') return 'arcade';
      if (window.location.hash === '#newest') return 'newest';
      if (window.location.hash === '#updates') return 'updates';
      return defaultMode === 'arcade' || defaultMode === 'newest' || defaultMode === 'updates'
        ? defaultMode
        : 'all';
    }

    function setMode(mode, updateHash) {
      const isArcade = mode === 'arcade';
      const isNewest = mode === 'newest';
      const isUpdates = mode === 'updates';
      const isAll = !isArcade && !isNewest && !isUpdates;

      if (isArcade) renderArcade(dir, assetBase);
      else if (isNewest) renderNewest(dir, assetBase);
      else if (isUpdates) renderUpdates(dir, assetBase);
      else renderCategorized(dir, assetBase);

      const quickRail = document.getElementById('llc-quick-rail');
      if (quickRail) quickRail.hidden = !isAll;

      if (navAll) {
        navAll.classList.toggle('active', isAll);
        navAll.setAttribute('aria-current', isAll ? 'page' : 'false');
      }
      if (navArcade) {
        navArcade.classList.toggle('active', isArcade);
        navArcade.setAttribute('aria-current', isArcade ? 'page' : 'false');
      }
      if (navNewest) {
        navNewest.classList.toggle('active', isNewest);
        navNewest.setAttribute('aria-current', isNewest ? 'page' : 'false');
      }
      if (navUpdates) {
        navUpdates.classList.toggle('active', isUpdates);
        navUpdates.setAttribute('aria-current', isUpdates ? 'page' : 'false');
      }
      if (updateHash) {
        const nextUrl = isArcade
          ? '#arcade'
          : isNewest
            ? '#newest'
            : isUpdates
              ? '#updates'
              : window.location.pathname;
        history.replaceState(null, '', nextUrl);
      }
      window.dispatchEvent(new CustomEvent('llc:modechange', { detail: { mode } }));
    }

    let currentMode = resolveHashMode();
    setMode(currentMode, false);
    mountSecretVault();

    window.addEventListener('llc:favorites-changed', () => {
      const activeSearch = document.getElementById('hub-search');
      const prevQuery = activeSearch ? activeSearch.value : '';
      const sy = window.scrollY;
      setMode(currentMode, false);
      if (prevQuery) {
        const nextSearch = document.getElementById('hub-search');
        if (nextSearch) {
          nextSearch.value = prevQuery;
          nextSearch.dispatchEvent(new Event('input'));
        }
      }
      window.scrollTo(0, sy);
    });

    if (defaultMode === 'all') {
      if (navAll) navAll.addEventListener('click', (e) => { e.preventDefault(); currentMode = 'all'; setMode('all', true); });
      if (navArcade) navArcade.addEventListener('click', (e) => { e.preventDefault(); currentMode = 'arcade'; setMode('arcade', true); });
      if (navNewest) navNewest.addEventListener('click', (e) => { e.preventDefault(); currentMode = 'newest'; setMode('newest', true); });
      if (navUpdates) navUpdates.addEventListener('click', (e) => { e.preventDefault(); currentMode = 'updates'; setMode('updates', true); });
      window.addEventListener('hashchange', () => { currentMode = resolveHashMode(); setMode(currentMode, false); });
    }
  };
})();
