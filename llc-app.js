/* ==========================================================================
   llc-app.js — LLC Blocky Rift Directory Renderer + Secret Bottom Vault
   Filters hidden sites out of main categories & /newest/, and unlocks them
   as a minimal dimmed list via a tiny faint "···" trigger at the bottom.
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
    const dt = new Date(y, (m || 1) - 1, d || 1);
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  function buildRiftCell(site, showMeta, assetBase) {
    const li = document.createElement('li');
    li.className = 'rift-cell' + (site.featured ? ' is-featured' : '');

    if (showMeta) {
      const strip = document.createElement('div');
      strip.className = 'rift-meta-strip';
      strip.innerHTML = `<span>${catTitles[site.category] || site.category}</span><span>${formatDate(site.added)}</span>`;
      li.appendChild(strip);
    }

    const isLight = !!site.light;
    const geom = Rifts.buildCrackGeometry(site);

    const a = document.createElement('a');
    a.className =
      'rift-card' +
      (site.featured ? ' is-featured' : '') +
      (site.pixel ? ' is-pixel' : ' is-smooth') +
      (isLight ? ' is-light' : '');
    a.href = site.url;
    a.dataset.siteId = site.id;
    a.setAttribute('aria-label', site.title);
    a.style.setProperty('--rim', site.rim || '#111111');
    a.style.setProperty('--glow', site.glow || site.rim || '#3b82f6');
    a.style.setProperty('--rift-bg', site.bg || '#18181c');

    a.innerHTML = `
      <div class="rift-shell">
        <div class="rift-portal" style="clip-path:${geom.clipPolygon}">
          <canvas class="rift-bg-canvas" aria-hidden="true"></canvas>
          <div class="rift-depth" aria-hidden="true"></div>
          <div class="rift-title-layer">${Rifts.buildTitleHTML(site, assetBase)}</div>
        </div>
      </div>
      ${geom.svgMarkup}
      ${Rifts.buildPopoutsHTML(site, assetBase)}
    `;

    const canvas = a.querySelector('.rift-bg-canvas');
    Rifts.register(a, canvas, site, assetBase);

    li.appendChild(a);
    return li;
  }

  function renderCategorized(container, assetBase) {
    Rifts.reset();
    container.innerHTML = '';

    for (const cat of CATEGORIES) {
      const items = VISIBLE_SITES
        .filter((s) => s.category === cat.id)
        .sort((a, b) => {
          // Pin featured flagship rifts to the very top
          const fa = a.featured ? 0 : 1;
          const fb = b.featured ? 0 : 1;
          if (fa !== fb) return fa - fb;
          // Pin quizzes to the bottom of Games
          const qa = a.quiz ? 1 : 0;
          const qb = b.quiz ? 1 : 0;
          if (qa !== qb) return qa - qb;
          // Chronological order (oldest -> newest)
          if (a.added !== b.added) return (a.added || '').localeCompare(b.added || '');
          return 0;
        });
      if (!items.length) continue;

      const sec = document.createElement('section');
      sec.className = 'category-block';
      sec.setAttribute('aria-labelledby', `cat-${cat.id}`);

      const head = document.createElement('div');
      head.className = 'category-head';
      head.innerHTML = `<h2 class="category-title" id="cat-${cat.id}"></h2><span class="category-count"></span>`;
      head.querySelector('.category-title').textContent = cat.title;
      head.querySelector('.category-count').textContent = String(items.length);
      sec.appendChild(head);

      const ul = document.createElement('ul');
      ul.className = 'rift-grid';
      for (const site of items) ul.appendChild(buildRiftCell(site, false, assetBase));
      sec.appendChild(ul);
      container.appendChild(sec);
    }
  }

  function renderNewest(container, assetBase) {
    Rifts.reset();
    container.innerHTML = '';

    const sorted = VISIBLE_SITES.slice().sort((a, b) => {
      if (a.added !== b.added) return (b.added || '').localeCompare(a.added || '');
      const fa = a.featured ? 0 : 1;
      const fb = b.featured ? 0 : 1;
      if (fa !== fb) return fa - fb;
      return 0;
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
      a.innerHTML = `
        <span class="vault-card-title"></span>
        <span class="vault-card-meta">${catTitles[site.category] || site.category}</span>
      `;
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
      if (open) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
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
      try { localStorage.setItem('llc-theme', isDark ? 'dark' : 'light'); } catch (e) {}
    }
  }

  window.initLLCTheme = function initLLCTheme() {
    let saved = 'light';
    try {
      if (localStorage.getItem('llc-theme') === 'dark') saved = 'dark';
    } catch (e) {}
    applyTheme(saved, false);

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
  };

  window.initLLC = function initLLC(defaultMode, assetBase = '') {
    window.initLLCTheme();
    const dir = document.getElementById('directory');
    const navAll = document.getElementById('nav-all');
    const navNewest = document.getElementById('nav-newest');
    const countEl = document.getElementById('total-count');
    if (!dir) return;

    if (countEl) countEl.textContent = `V${window.LLC_VERSION || 89}`;

    function setMode(mode, updateHash) {
      const isNewest = mode === 'newest';
      if (isNewest) renderNewest(dir, assetBase);
      else renderCategorized(dir, assetBase);

      if (navAll) {
        navAll.classList.toggle('active', !isNewest);
        navAll.setAttribute('aria-current', !isNewest ? 'page' : 'false');
      }
      if (navNewest) {
        navNewest.classList.toggle('active', isNewest);
        navNewest.setAttribute('aria-current', isNewest ? 'page' : 'false');
      }
      if (updateHash) {
        history.replaceState(null, '', isNewest ? '#newest' : window.location.pathname);
      }
    }

    const startMode =
      defaultMode === 'newest' || window.location.hash === '#newest'
        ? 'newest'
        : 'all';
    setMode(startMode, false);
    mountSecretVault();

    if (defaultMode === 'all') {
      if (navAll) {
        navAll.addEventListener('click', (e) => {
          e.preventDefault();
          setMode('all', true);
        });
      }
      if (navNewest) {
        navNewest.addEventListener('click', (e) => {
          e.preventDefault();
          setMode('newest', true);
        });
      }
      window.addEventListener('hashchange', () => {
        setMode(window.location.hash === '#newest' ? 'newest' : 'all', false);
      });
    }
  };
})();
