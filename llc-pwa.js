/* ==========================================================================
   llc-pwa.js — Native iPhone App Shell for LLC (landrcy.github.io)
   Provides:
   - Service worker registration + instant-update detection on resume
   - Frosted iOS bottom tab bar across Explore, Newest, Saved, Stats, Solar
   - Quick-pin Favorites + Recently Played persistence & quick-launch rail
   - Full-screen In-App World Viewer with collapsible "‹ LLC" bar for
     same-origin worlds in iOS standalone mode (never trapped without Back)
   - Smart "Add to Home Screen" install pill & step-by-step iPhone guide
   ========================================================================== */

(() => {
  const FAV_KEY = 'llc-pwa-favorites-v1';
  const RECENT_KEY = 'llc-pwa-recents-v1';
  const PREF_VIEWER_KEY = 'llc-pwa-inapp-viewer-v1';
  const DISMISS_KEY = 'llc-pwa-install-dismissed-v1';

  const isStandalone =
    (typeof window.matchMedia === 'function' &&
      window.matchMedia('(display-mode: standalone)').matches) ||
    window.navigator.standalone === true ||
    new URLSearchParams(window.location.search).get('source') === 'pwa';

  const isIOS =
    /iPad|iPhone|iPod/.test(navigator.userAgent || '') ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

  if (isStandalone) document.documentElement.classList.add('llc-standalone');
  if (isIOS) document.documentElement.classList.add('llc-ios');

  const path = window.location.pathname || '/';
  const isSubpage = /^\/(newest|stats|archive|system|app|offline)\b/.test(path);
  const BASE = isSubpage ? '../' : '';

  const ALL_SITES = window.LLC_SITES || [];
  const SITE_MAP = new Map(ALL_SITES.map((s) => [s.id, s]));
  const CAT_TITLES = Object.fromEntries(
    (window.LLC_CATEGORIES || []).map((c) => [c.id, c.title])
  );

  let deferredInstallPrompt = null;
  let swRegistration = null;

  /* ---------------- Storage Helpers ---------------- */

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  function writeJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function getFavorites() {
    const arr = readJSON(FAV_KEY, []);
    return Array.isArray(arr) ? arr.filter((id) => SITE_MAP.has(id)) : [];
  }

  function toggleFavorite(siteId) {
    if (!SITE_MAP.has(siteId)) return false;
    const favs = getFavorites();
    const idx = favs.indexOf(siteId);
    let pinned;
    if (idx >= 0) {
      favs.splice(idx, 1);
      pinned = false;
    } else {
      favs.unshift(siteId);
      pinned = true;
    }
    writeJSON(FAV_KEY, favs);
    syncPinButtons();
    renderQuickRail();
    syncTabBadge();
    return pinned;
  }

  function getRecents() {
    const arr = readJSON(RECENT_KEY, []);
    return Array.isArray(arr) ? arr.filter((id) => SITE_MAP.has(id)) : [];
  }

  function recordRecent(siteId) {
    if (!SITE_MAP.has(siteId)) return;
    const next = [siteId, ...getRecents().filter((id) => id !== siteId)].slice(0, 12);
    writeJSON(RECENT_KEY, next);
    renderQuickRail();
  }

  function isInAppViewerEnabled() {
    const saved = readJSON(PREF_VIEWER_KEY, null);
    if (typeof saved === 'boolean') return saved;
    return isStandalone;
  }

  function setInAppViewerEnabled(val) {
    writeJSON(PREF_VIEWER_KEY, !!val);
  }

  /* ---------------- URL Helpers ---------------- */

  function resolveSiteUrl(rawUrl) {
    try {
      return new URL(rawUrl, window.location.href);
    } catch (_) {
      return null;
    }
  }

  function isSameOriginSite(rawUrl) {
    const u = resolveSiteUrl(rawUrl);
    if (!u) return false;
    if (u.origin === window.location.origin) return true;
    // Allow framing landrcy.github.io links even when testing locally? No,
    // only frame exact same origin so cross-origin framing stays safe.
    return false;
  }

  /* ---------------- Toast ---------------- */

  let toastTimer = null;
  function showToast(text, actionLabel, onAction, durationMs = 4200) {
    const old = document.getElementById('llc-toast');
    if (old) old.remove();
    if (toastTimer) clearTimeout(toastTimer);

    const el = document.createElement('div');
    el.id = 'llc-toast';
    el.className = 'llc-toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');

    const span = document.createElement('span');
    span.textContent = text;
    el.appendChild(span);

    if (actionLabel && typeof onAction === 'function') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'llc-toast-btn';
      btn.textContent = actionLabel;
      btn.addEventListener('click', () => {
        el.remove();
        onAction();
      });
      el.appendChild(btn);
    }

    document.body.appendChild(el);
    if (durationMs > 0) {
      toastTimer = setTimeout(() => el.remove(), durationMs);
    }
  }

  /* ---------------- Service Worker + Instant Updates ---------------- */

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const isSecure =
      window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';
    if (!isSecure) return;

    const hadController = !!navigator.serviceWorker.controller;
    let refreshing = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      showToast('LLC updated to latest version', 'Reload', () => window.location.reload(), 0);
    });

    navigator.serviceWorker
      .register(`${BASE}sw.js`, { scope: BASE || '/' })
      .then((reg) => {
        swRegistration = reg;
        // Re-check for fresh updates whenever iPhone wakes the PWA from background
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && swRegistration) {
            swRegistration.update().catch(() => {});
          }
        });
      })
      .catch(() => {});
  }

  async function manualUpdateCheck() {
    try {
      if (swRegistration) {
        await swRegistration.update();
      }
      showToast(`LLC V${window.LLC_VERSION || ''} is up to date — reloading…`, null, null, 1800);
      setTimeout(() => window.location.reload(), 550);
    } catch (_) {
      window.location.reload();
    }
  }

  /* ---------------- Status Bar & Theme Sync ---------------- */

  function syncAppleStatusBar() {
    const isDark = document.documentElement.dataset.theme === 'dark';
    let meta = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'apple-mobile-web-app-status-bar-style';
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', isDark ? 'black-translucent' : 'default');
  }

  const themeObserver = new MutationObserver(syncAppleStatusBar);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  syncAppleStatusBar();

  /* ---------------- Pin Buttons on Rift Cards ---------------- */

  const STAR_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';
  const STAR_FILLED_SVG =
    '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>';

  function enhanceRiftCells() {
    const cells = document.querySelectorAll('.rift-cell');
    if (!cells.length) return;
    const favSet = new Set(getFavorites());

    cells.forEach((cell) => {
      if (cell.querySelector('.llc-pin-btn')) return;
      const card = cell.querySelector('a.rift-card[data-site-id]');
      if (!card) return;
      const siteId = card.dataset.siteId;
      const site = SITE_MAP.get(siteId);
      const pinned = favSet.has(siteId);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'llc-pin-btn' + (pinned ? ' is-pinned' : '');
      btn.dataset.pinSiteId = siteId;
      btn.setAttribute('aria-pressed', String(pinned));
      btn.setAttribute('aria-label', `${pinned ? 'Unpin' : 'Pin'} ${site ? site.title : siteId}`);
      btn.innerHTML = pinned ? STAR_FILLED_SVG : STAR_SVG;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const nowPinned = toggleFavorite(siteId);
        showToast(
          nowPinned ? `Pinned ${site ? site.title : 'world'} to Saved` : `Removed from Saved`,
          null,
          null,
          2000
        );
      });
      cell.appendChild(btn);
    });
  }

  function syncPinButtons() {
    const favSet = new Set(getFavorites());
    document.querySelectorAll('.llc-pin-btn[data-pin-site-id]').forEach((btn) => {
      const id = btn.dataset.pinSiteId;
      const pinned = favSet.has(id);
      btn.classList.toggle('is-pinned', pinned);
      btn.setAttribute('aria-pressed', String(pinned));
      btn.innerHTML = pinned ? STAR_FILLED_SVG : STAR_SVG;
    });
  }

  /* ---------------- Quick Rail (Pinned & Recent on Explore) ---------------- */

  function renderQuickRail() {
    const dir = document.getElementById('directory');
    if (!dir) return;
    let rail = document.getElementById('llc-quick-rail');
    if (!rail) {
      rail = document.createElement('section');
      rail.id = 'llc-quick-rail';
      rail.className = 'llc-quick-rail';
      rail.setAttribute('aria-label', 'Pinned and recent worlds');
      const filterBar = document.getElementById('hub-filter-bar');
      const anchor = filterBar || dir;
      anchor.parentNode.insertBefore(rail, anchor);
    }

    const favs = getFavorites();
    const favSet = new Set(favs);
    const recents = getRecents().filter((id) => !favSet.has(id));
    const merged = [...favs, ...recents].slice(0, 10);

    if (!merged.length) {
      rail.classList.remove('has-items');
      rail.innerHTML = '';
      return;
    }

    rail.classList.add('has-items');
    rail.innerHTML = `
      <div class="llc-quick-head">
        <span class="llc-quick-label">${favs.length ? 'Pinned & Recent' : 'Recently Opened'}</span>
        <button type="button" class="llc-quick-action" id="llc-quick-manage">Manage</button>
      </div>
      <div class="llc-quick-strip"></div>
    `;

    rail.querySelector('#llc-quick-manage').addEventListener('click', openSavedSheet);
    const strip = rail.querySelector('.llc-quick-strip');

    for (const id of merged) {
      const site = SITE_MAP.get(id);
      if (!site) continue;
      const a = document.createElement('a');
      a.className = 'llc-quick-chip';
      a.href = site.url;
      a.dataset.siteId = site.id;
      a.style.setProperty('--chip-dot', site.rim || site.glow || '#3b82f6');
      a.innerHTML = `${
        favSet.has(id)
          ? '<span class="llc-quick-star" aria-hidden="true">&#9733;</span>'
          : '<span class="llc-quick-dot" aria-hidden="true"></span>'
      }<span></span>`;
      a.querySelector('span:last-child').textContent = site.title;
      strip.appendChild(a);
    }
  }

  /* ---------------- In-App World Viewer ---------------- */

  let activeViewerEl = null;
  let savedViewerScrollY = 0;

  function applyIframeTapStability(frame) {
    try {
      const doc = frame.contentDocument;
      if (!doc || !doc.head) return;
      if (!doc.getElementById('llc-tap-stability-style')) {
        const st = doc.createElement('style');
        st.id = 'llc-tap-stability-style';
        st.textContent = [
          'html, body { touch-action: manipulation; overflow-anchor: none; overscroll-behavior-y: contain; }',
          'button, [role="button"], canvas, a { touch-action: manipulation; -webkit-tap-highlight-color: transparent; }',
        ].join('\n');
        doc.head.appendChild(st);
      }
      if (!doc.__llcDblClickGuard) {
        doc.__llcDblClickGuard = true;
        doc.addEventListener(
          'dblclick',
          (ev) => {
            if (ev.target && ev.target.closest && ev.target.closest('button, [role="button"], canvas')) {
              ev.preventDefault();
            }
          },
          { passive: false }
        );
      }
    } catch (_) {}
  }

  function closeWorldViewer() {
    if (!activeViewerEl) return;
    activeViewerEl.remove();
    activeViewerEl = null;
    document.documentElement.classList.remove('llc-viewer-open');
    document.body.style.overflow = '';
    document.body.style.top = '';
    if (savedViewerScrollY > 0) {
      window.scrollTo(0, savedViewerScrollY);
    }
  }

  function openWorldViewer(siteOrUrl, fallbackTitle) {
    closeWorldViewer();
    const site = typeof siteOrUrl === 'string' ? null : siteOrUrl;
    const rawUrl = site ? site.url : siteOrUrl;
    const title = site ? site.title : fallbackTitle || 'LLC';
    const siteId = site ? site.id : null;
    const resolved = resolveSiteUrl(rawUrl);
    if (!resolved) return;

    const viewer = document.createElement('div');
    viewer.className = 'llc-viewer';
    viewer.id = 'llc-world-viewer';
    viewer.setAttribute('role', 'dialog');
    viewer.setAttribute('aria-modal', 'true');
    viewer.setAttribute('aria-label', title);

    const pinned = siteId ? getFavorites().includes(siteId) : false;

    viewer.innerHTML = `
      <div class="llc-viewer-bar">
        <button type="button" class="llc-viewer-back" id="llc-v-back" aria-label="Back to LLC">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
          <span>LLC</span>
        </button>
        <div class="llc-viewer-title"></div>
        <div class="llc-viewer-tools">
          ${
            siteId
              ? `<button type="button" class="llc-viewer-icon ${pinned ? 'is-pinned' : ''}" id="llc-v-pin" aria-label="Pin world" title="Pin to Saved">${pinned ? STAR_FILLED_SVG : STAR_SVG}</button>`
              : ''
          }
          <button type="button" class="llc-viewer-icon" id="llc-v-reload" aria-label="Reload" title="Reload">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>
          </button>
          <a class="llc-viewer-icon" id="llc-v-ext" href="${resolved.href}" target="_blank" rel="noopener" aria-label="Open in Safari" title="Open in browser">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </a>
          <button type="button" class="llc-viewer-icon" id="llc-v-hide" aria-label="Full screen" title="Hide top bar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>
          </button>
        </div>
      </div>
      <button type="button" class="llc-viewer-pill" id="llc-v-pill" aria-label="Show LLC controls">&lsaquo; LLC</button>
      <div class="llc-viewer-frame-wrap">
        <div class="llc-viewer-loader" id="llc-v-loader">Opening&hellip;</div>
        <iframe class="llc-viewer-frame" id="llc-v-frame" src="${resolved.href}" title="${title}" allow="fullscreen; autoplay; gamepad; accelerometer; gyroscope; clipboard-write"></iframe>
      </div>
    `;

    viewer.querySelector('.llc-viewer-title').textContent = title;
    const frame = viewer.querySelector('#llc-v-frame');
    const loader = viewer.querySelector('#llc-v-loader');
    frame.addEventListener('load', () => {
      loader.classList.add('is-ready');
      applyIframeTapStability(frame);
    });
    setTimeout(() => loader.classList.add('is-ready'), 2500);

    viewer.querySelector('#llc-v-back').addEventListener('click', closeWorldViewer);
    viewer.querySelector('#llc-v-reload').addEventListener('click', () => {
      loader.classList.remove('is-ready');
      frame.src = resolved.href;
    });
    viewer.querySelector('#llc-v-hide').addEventListener('click', () => {
      viewer.classList.add('is-collapsed');
    });
    viewer.querySelector('#llc-v-pill').addEventListener('click', () => {
      viewer.classList.remove('is-collapsed');
    });

    const pinBtn = viewer.querySelector('#llc-v-pin');
    if (pinBtn && siteId) {
      pinBtn.addEventListener('click', () => {
        const nowPinned = toggleFavorite(siteId);
        pinBtn.classList.toggle('is-pinned', nowPinned);
        pinBtn.innerHTML = nowPinned ? STAR_FILLED_SVG : STAR_SVG;
      });
    }

    savedViewerScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    document.body.style.top = `-${savedViewerScrollY}px`;
    document.documentElement.classList.add('llc-viewer-open');
    document.body.style.overflow = 'hidden';
    document.body.appendChild(viewer);
    activeViewerEl = viewer;
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (activeViewerEl) closeWorldViewer();
      else closeSheets();
    }
  });

  function launchSite(site, ev) {
    if (!site) return false;
    recordRecent(site.id);
    if (isInAppViewerEnabled() && isSameOriginSite(site.url)) {
      if (ev) ev.preventDefault();
      openWorldViewer(site);
      return true;
    }
    return false;
  }

  // Intercept site launches in bubble phase (after llc-stats capture listener runs)
  document.addEventListener('click', (ev) => {
    if (ev.defaultPrevented || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) {
      return;
    }
    const anchor = ev.target && ev.target.closest ? ev.target.closest('a[data-site-id]') : null;
    if (!anchor) return;
    const site = SITE_MAP.get(anchor.dataset.siteId);
    if (!site) return;
    launchSite(site, ev);
  });

  /* ---------------- Bottom Sheets (Saved & Install) ---------------- */

  function closeSheets() {
    document.querySelectorAll('.llc-sheet-backdrop').forEach((el) => el.remove());
  }

  function openSheet(titleText, buildBody) {
    closeSheets();
    const backdrop = document.createElement('div');
    backdrop.className = 'llc-sheet-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    backdrop.setAttribute('aria-label', titleText);

    backdrop.innerHTML = `
      <div class="llc-sheet">
        <div class="llc-sheet-handle" aria-hidden="true"></div>
        <div class="llc-sheet-head">
          <h2 class="llc-sheet-title"></h2>
          <button type="button" class="llc-sheet-close" aria-label="Close">&times;</button>
        </div>
        <div class="llc-sheet-body"></div>
      </div>
    `;

    backdrop.querySelector('.llc-sheet-title').textContent = titleText;
    backdrop.querySelector('.llc-sheet-close').addEventListener('click', closeSheets);
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeSheets();
    });

    buildBody(backdrop.querySelector('.llc-sheet-body'));
    document.body.appendChild(backdrop);
  }

  function buildSavedRow(site, isPinned, onRefresh) {
    const li = document.createElement('li');
    li.className = 'llc-saved-row';

    const a = document.createElement('a');
    a.className = 'llc-saved-link';
    a.href = site.url;
    a.dataset.siteId = site.id;
    a.innerHTML = `
      <span class="llc-saved-swatch" style="background:${site.bg || '#18181c'};color:${site.light ? '#111111' : '#f2f1ed'}"></span>
      <span class="llc-saved-info">
        <span class="llc-saved-name"></span>
        <span class="llc-saved-meta"></span>
      </span>
    `;
    a.querySelector('.llc-saved-swatch').textContent = (site.title || 'L').slice(0, 1).toUpperCase();
    a.querySelector('.llc-saved-name').textContent = site.title;
    a.querySelector('.llc-saved-meta').textContent = CAT_TITLES[site.category] || site.category;
    a.addEventListener('click', () => closeSheets());

    const pinBtn = document.createElement('button');
    pinBtn.type = 'button';
    pinBtn.className = 'llc-saved-unpin' + (isPinned ? ' is-pinned' : '');
    pinBtn.setAttribute('aria-label', isPinned ? `Unpin ${site.title}` : `Pin ${site.title}`);
    pinBtn.innerHTML = isPinned ? STAR_FILLED_SVG : STAR_SVG;
    pinBtn.addEventListener('click', () => {
      toggleFavorite(site.id);
      onRefresh();
    });

    li.appendChild(a);
    li.appendChild(pinBtn);
    return li;
  }

  function openSavedSheet() {
    openSheet('LLC Library', (body) => {
      function render() {
        body.innerHTML = '';
        const favs = getFavorites();
        const favSet = new Set(favs);
        const recents = getRecents();
        const visibleSites = ALL_SITES.filter((s) => !s.hidden);

        // Quick Actions
        const actions = document.createElement('div');
        actions.className = 'llc-sheet-actions';

        const surpriseBtn = document.createElement('button');
        surpriseBtn.type = 'button';
        surpriseBtn.className = 'llc-action-btn is-primary';
        surpriseBtn.innerHTML = `
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/></svg>
          <span>Surprise Me</span>
        `;
        surpriseBtn.addEventListener('click', () => {
          if (!visibleSites.length) return;
          const pick = visibleSites[Math.floor(Math.random() * visibleSites.length)];
          closeSheets();
          if (window.LLCStats) window.LLCStats.recordClick(pick.id);
          if (!launchSite(pick)) window.location.href = pick.url;
        });

        const installOrUpdateBtn = document.createElement('button');
        installOrUpdateBtn.type = 'button';
        installOrUpdateBtn.className = 'llc-action-btn';
        installOrUpdateBtn.innerHTML = isStandalone
          ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg><span>Check Updates</span>`
          : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span>Install App</span>`;
        installOrUpdateBtn.addEventListener('click', () => {
          closeSheets();
          if (isStandalone) manualUpdateCheck();
          else openInstallSheet();
        });

        actions.appendChild(surpriseBtn);
        actions.appendChild(installOrUpdateBtn);
        body.appendChild(actions);

        // Pinned Favorites
        const favSec = document.createElement('div');
        favSec.innerHTML = `<div class="llc-section-lbl"><span>Pinned</span><span>${favs.length}</span></div>`;
        if (favs.length) {
          const ul = document.createElement('ul');
          ul.className = 'llc-saved-list';
          for (const id of favs) {
            const site = SITE_MAP.get(id);
            if (site) ul.appendChild(buildSavedRow(site, true, render));
          }
          favSec.appendChild(ul);
        } else {
          const p = document.createElement('p');
          p.className = 'llc-empty-note';
          p.textContent = 'Tap the star on any world to pin it here for one-tap access.';
          favSec.appendChild(p);
        }
        body.appendChild(favSec);

        // Recently Opened
        const recSec = document.createElement('div');
        recSec.innerHTML = `<div class="llc-section-lbl"><span>Recent</span><span>${recents.length}</span></div>`;
        if (recents.length) {
          const ul = document.createElement('ul');
          ul.className = 'llc-saved-list';
          for (const id of recents.slice(0, 6)) {
            const site = SITE_MAP.get(id);
            if (site) ul.appendChild(buildSavedRow(site, favSet.has(id), render));
          }
          recSec.appendChild(ul);
        } else {
          const p = document.createElement('p');
          p.className = 'llc-empty-note';
          p.textContent = 'Worlds you open will appear here automatically.';
          recSec.appendChild(p);
        }
        body.appendChild(recSec);

        // In-App Viewer Toggle
        const pref = document.createElement('div');
        pref.className = 'llc-pref-row';
        const enabled = isInAppViewerEnabled();
        pref.innerHTML = `
          <div class="llc-pref-copy">
            <span class="llc-pref-title">Open worlds inside LLC</span>
            <span class="llc-pref-sub">Keeps a collapsible &ldquo;&lsaquo; LLC&rdquo; back bar over games</span>
          </div>
          <button type="button" class="llc-switch" role="switch" aria-checked="${enabled}" aria-label="Open worlds inside LLC"></button>
        `;
        const sw = pref.querySelector('.llc-switch');
        sw.addEventListener('click', () => {
          const next = sw.getAttribute('aria-checked') !== 'true';
          sw.setAttribute('aria-checked', String(next));
          setInAppViewerEnabled(next);
        });
        body.appendChild(pref);

        // Footer App Meta
        const meta = document.createElement('div');
        meta.className = 'llc-app-meta';
        meta.innerHTML = `
          <span>LLC V${window.LLC_VERSION || ''} &middot; 20 Offline Games Ready</span>
          <a href="${BASE}offline/" class="llc-text-btn">Offline Arcade</a>
        `;
        body.appendChild(meta);
      }
      render();
    });
  }

  function openInstallSheet() {
    openSheet('Get the LLC App', (body) => {
      const hero = document.createElement('div');
      hero.className = 'llc-install-hero';
      hero.innerHTML = `
        <img src="${BASE}icons/apple-touch-icon-180.png" alt="LLC app icon" width="58" height="58" />
        <div>
          <h3>LLC</h3>
          <p>${
            isStandalone
              ? 'Installed on your Home Screen with instant GitHub Pages updates.'
              : 'Add LLC to your iPhone Home Screen for full-screen mode and instant updates.'
          }</p>
        </div>
      `;
      body.appendChild(hero);

      if (deferredInstallPrompt) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'llc-action-btn is-primary';
        btn.textContent = 'Install LLC Now';
        btn.addEventListener('click', async () => {
          deferredInstallPrompt.prompt();
          try {
            await deferredInstallPrompt.userChoice;
          } catch (_) {}
          deferredInstallPrompt = null;
          closeSheets();
        });
        body.appendChild(btn);
      }

      const steps = document.createElement('ol');
      steps.className = 'llc-steps';
      steps.innerHTML = `
        <li>
          <span class="llc-step-num">1</span>
          <span>Open <strong>landrcy.github.io</strong> in <strong>Safari</strong> on your iPhone.</span>
        </li>
        <li>
          <span class="llc-step-num">2</span>
          <span>Tap the <strong>Share</strong> button (the square with the upward arrow) at the bottom of Safari.</span>
        </li>
        <li>
          <span class="llc-step-num">3</span>
          <span>Scroll down, tap <strong>Add to Home Screen</strong>, and tap <strong>Add</strong>. Updates appear automatically every time you open LLC.</span>
        </li>
      `;
      body.appendChild(steps);

      const meta = document.createElement('div');
      meta.className = 'llc-app-meta';
      meta.innerHTML = `<span>LLC V${window.LLC_VERSION || ''} &middot; No App Store required</span>`;
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'llc-text-btn';
      copyBtn.textContent = 'Copy link';
      copyBtn.addEventListener('click', () => {
        const url = 'https://landrcy.github.io/';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).catch(() => {});
        }
        showToast('Copied landrcy.github.io', null, null, 2000);
      });
      meta.appendChild(copyBtn);
      body.appendChild(meta);
    });
  }

  /* ---------------- Bottom Tab Bar ---------------- */

  function getActiveTab() {
    if (path.startsWith('/newest') || window.location.hash === '#newest') return 'newest';
    if (path.startsWith('/stats')) return 'stats';
    if (path.startsWith('/system')) return 'solar';
    return 'explore';
  }

  function syncTabBadge() {
    const badge = document.getElementById('llc-saved-badge');
    if (!badge) return;
    const count = getFavorites().length;
    badge.hidden = count === 0;
    badge.textContent = count > 9 ? '9+' : String(count);
  }

  function mountTabBar() {
    if (document.getElementById('llc-tabbar')) return;
    const active = getActiveTab();
    const nav = document.createElement('nav');
    nav.id = 'llc-tabbar';
    nav.className = 'llc-tabbar';
    nav.setAttribute('aria-label', 'LLC App Navigation');

    const isHome = !isSubpage;
    nav.innerHTML = `
      <a class="llc-tab ${active === 'explore' ? 'is-active' : ''}" data-tab="explore" href="${isHome ? './' : BASE}" ${active === 'explore' ? 'aria-current="page"' : ''}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
        <span>Explore</span>
      </a>
      <a class="llc-tab ${active === 'newest' ? 'is-active' : ''}" data-tab="newest" href="${BASE}newest/" ${active === 'newest' ? 'aria-current="page"' : ''}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 5.3L20 10.5l-5.8 2.2L12 18l-2.2-5.3L4 10.5l5.8-2.2z"/></svg>
        <span>Newest</span>
      </a>
      <button type="button" class="llc-tab" data-tab="saved" id="llc-tab-saved">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
        <span>Saved</span>
        <span class="llc-tab-badge" id="llc-saved-badge" hidden>0</span>
      </button>
      <a class="llc-tab ${active === 'stats' ? 'is-active' : ''}" data-tab="stats" href="${BASE}stats/" ${active === 'stats' ? 'aria-current="page"' : ''}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
        <span>Stats</span>
      </a>
      <a class="llc-tab ${active === 'solar' ? 'is-active' : ''}" data-tab="solar" href="${BASE}system/" ${active === 'solar' ? 'aria-current="page"' : ''}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><ellipse cx="12" cy="12" rx="10.5" ry="4" transform="rotate(-24 12 12)"/></svg>
        <span>Solar</span>
      </a>
    `;

    // Smooth instant tab switching on Home between Explore & Newest
    if (isHome) {
      const exploreTab = nav.querySelector('[data-tab="explore"]');
      const newestTab = nav.querySelector('[data-tab="newest"]');
      exploreTab.addEventListener('click', (e) => {
        const navAll = document.getElementById('nav-all');
        if (navAll) {
          e.preventDefault();
          navAll.click();
          syncActiveTab('explore');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
      newestTab.addEventListener('click', (e) => {
        const navNewest = document.getElementById('nav-newest');
        if (navNewest) {
          e.preventDefault();
          navNewest.click();
          syncActiveTab('newest');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
    }

    // In standalone mode, open Solar System in the in-app viewer so the user always has a back button
    const solarTab = nav.querySelector('[data-tab="solar"]');
    solarTab.addEventListener('click', (e) => {
      if (isInAppViewerEnabled() && !path.startsWith('/system')) {
        e.preventDefault();
        openWorldViewer(`${BASE}system/`, 'Laverse Solar System');
      }
    });

    nav.querySelector('#llc-tab-saved').addEventListener('click', openSavedSheet);
    document.body.appendChild(nav);
    syncTabBadge();
  }

  function syncActiveTab(tabName) {
    document.querySelectorAll('#llc-tabbar .llc-tab').forEach((el) => {
      const isAct = el.dataset.tab === tabName;
      el.classList.toggle('is-active', isAct);
      if (isAct) el.setAttribute('aria-current', 'page');
      else el.removeAttribute('aria-current');
    });
  }

  /* ---------------- Subtle Install Pill on iOS Safari ---------------- */

  function maybeShowInstallPill() {
    if (isStandalone) return;
    if (!isIOS && !deferredInstallPrompt) return;
    if (readJSON(DISMISS_KEY, false)) return;
    if (document.getElementById('llc-install-pill')) return;

    const pill = document.createElement('div');
    pill.id = 'llc-install-pill';
    pill.className = 'llc-install-pill';
    pill.innerHTML = `
      <img src="${BASE}icons/apple-touch-icon-180.png" alt="LLC icon" width="36" height="36" />
      <div class="llc-install-copy">
        <span class="llc-install-title">Install LLC on iPhone</span>
        <span class="llc-install-sub">Full-screen app &middot; instant updates</span>
      </div>
      <button type="button" class="llc-install-cta" id="llc-install-open">Add</button>
      <button type="button" class="llc-install-close" id="llc-install-dismiss" aria-label="Dismiss">&times;</button>
    `;

    pill.querySelector('#llc-install-open').addEventListener('click', () => {
      pill.remove();
      openInstallSheet();
    });
    pill.querySelector('#llc-install-dismiss').addEventListener('click', () => {
      writeJSON(DISMISS_KEY, true);
      pill.remove();
    });
    document.body.appendChild(pill);
  }

  /* ---------------- Quiet Footer App Link ---------------- */

  function mountFooterInstallLink() {
    const links = document.querySelector('.footer-links');
    if (!links || links.querySelector('.footer-app-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'footer-app-btn';
    btn.textContent = isStandalone ? 'App' : 'iPhone App';
    btn.addEventListener('click', () => {
      if (isStandalone) openSavedSheet();
      else openInstallSheet();
    });
    links.appendChild(btn);
  }

  /* ---------------- Observe Directory Re-renders ---------------- */

  function observeDirectory() {
    const dir = document.getElementById('directory');
    if (!dir) return;
    const obs = new MutationObserver(() => {
      enhanceRiftCells();
    });
    obs.observe(dir, { childList: true });
    enhanceRiftCells();
  }

  /* ---------------- Online / Offline Feedback ---------------- */

  window.addEventListener('offline', () => {
    showToast('Offline — browsing cached LLC', null, null, 3500);
  });

  window.addEventListener('online', () => {
    showToast('Back online — checking for updates', null, null, 2400);
    if (swRegistration) swRegistration.update().catch(() => {});
  });

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    maybeShowInstallPill();
  });

  window.addEventListener('hashchange', () => {
    syncActiveTab(getActiveTab());
  });

  /* ---------------- Bootstrap ---------------- */

  function init() {
    registerServiceWorker();
    mountTabBar();
    mountFooterInstallLink();
    observeDirectory();
    renderQuickRail();
    if (isIOS && !isStandalone) {
      setTimeout(maybeShowInstallPill, 900);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.LLCPWA = {
    isStandalone,
    isIOS,
    openSavedSheet,
    openInstallSheet,
    openWorldViewer,
    closeWorldViewer,
    toggleFavorite,
    getFavorites,
    getRecents,
    checkForUpdates: manualUpdateCheck,
  };
})();
