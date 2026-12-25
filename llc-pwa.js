/* ==========================================================================
   llc-pwa.js — Native iPhone App Shell for LLC (landrcy.github.io)
   Provides:
   - Service worker registration + instant-update detection on resume
   - Frosted iOS bottom tab bar across Explore, Arcade, Newest, Updates, Stats
   - Quick-pin Favorites + Recently Played persistence & quick-launch rail
   - Full-screen In-App World Viewer with collapsible "‹ LLC" bar for
     same-origin worlds in iOS standalone mode (never trapped without Back)
   - Smart "Add to Home Screen" install pill & step-by-step iPhone guide
   ========================================================================== */

(() => {
  const FAV_KEY = 'llc-pwa-favorites-v1';
  const RECENT_KEY = 'llc-pwa-recents-v1';
  const PREF_VIEWER_KEY = 'llc-pwa-inapp-viewer-v1';
  const PREF_AUTO_OFFLINE_KEY = 'llc-pwa-auto-offline-v1';
  const RESUME_SYNC_KEY = 'llc-pwa-resume-sync-v1';
  const OFFLINE_SNAP_KEY = 'llc-pwa-offline-snap-v1';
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
  const isSubpage = /^\/(arcade|newest|updates|stats|archive|system|app|offline)\b/.test(path);
  const BASE = isSubpage ? '../' : '';

  const ALL_SITES = window.LLC_SITES || [];
  const SITE_MAP = new Map(ALL_SITES.map((s) => [s.id, s]));
  const OFFLINE_ARCADE_IDS = new Set(
    ALL_SITES.filter((s) => s.category === 'offline').map((s) => s.id)
  );
  const CAT_TITLES = Object.fromEntries(
    (window.LLC_CATEGORIES || []).map((c) => [c.id, c.title])
  );

  let deferredInstallPrompt = null;
  let swRegistration = null;
  let wakeLockSentinel = null;

  /* ---------------- Offline Vault State ---------------- */

  function loadOfflineSnap() {
    try {
      const raw = localStorage.getItem(OFFLINE_SNAP_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveOfflineSnap() {
    try {
      localStorage.setItem(
        OFFLINE_SNAP_KEY,
        JSON.stringify({
          readyIds: [...offlineState.readyIds],
          fullIds: [...offlineState.fullIds],
          tiers: offlineState.tiers,
          solarReady: offlineState.solarReady,
          cachedUrlCount: offlineState.cachedUrlCount,
        })
      );
    } catch (_) {}
  }

  const initialSnap = loadOfflineSnap();
  const offlineState = {
    readyIds: new Set([
      ...OFFLINE_ARCADE_IDS,
      ...((initialSnap && Array.isArray(initialSnap.readyIds) && initialSnap.readyIds) || []),
    ]),
    fullIds: new Set([
      ...OFFLINE_ARCADE_IDS,
      ...((initialSnap && Array.isArray(initialSnap.fullIds) && initialSnap.fullIds) || []),
    ]),
    siteStates: {},
    tiers: (initialSnap && initialSnap.tiers) || {
      games: { ready: 0, total: 21 },
      maggie: { ready: 0, total: 6 },
      solar: { ready: 0, total: 1 },
      ffc: { ready: 0, total: 11 },
      other: { ready: 0, total: 23 },
    },
    solarReady: !!(initialSnap && initialSnap.solarReady),
    totalManifestSites: 0,
    cachedUrlCount: (initialSnap && initialSnap.cachedUrlCount) || 0,
    syncing: false,
    syncMode: null,
    syncSilent: false,
    progress: null,
    storageBytes: null,
    offlineFilterOnly: false,
    autoSyncTriggered: false,
    quotaReached: false,
  };
  let savedSheetRerender = null;
  let activeViewerSiteId = null;

  async function acquireWakeLock() {
    try {
      if ('wakeLock' in navigator && !wakeLockSentinel && document.visibilityState === 'visible') {
        wakeLockSentinel = await navigator.wakeLock.request('screen');
        wakeLockSentinel.addEventListener('release', () => {
          wakeLockSentinel = null;
        });
      }
    } catch (_) {}
  }

  function releaseWakeLock() {
    try {
      if (wakeLockSentinel) {
        wakeLockSentinel.release().catch(() => {});
        wakeLockSentinel = null;
      }
    } catch (_) {}
  }

  function saveResumeIntent(mode) {
    try {
      if (mode) localStorage.setItem(RESUME_SYNC_KEY, JSON.stringify({ mode, ts: Date.now() }));
      else localStorage.removeItem(RESUME_SYNC_KEY);
    } catch (_) {}
  }

  function readResumeIntent() {
    try {
      const raw = localStorage.getItem(RESUME_SYNC_KEY);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      // Expire stale resume intents older than 48 hours
      if (obj && obj.mode && Date.now() - (obj.ts || 0) < 48 * 3600 * 1000) return obj.mode;
    } catch (_) {}
    return null;
  }

  function isAutoOfflineEnabled() {
    const saved = readJSON(PREF_AUTO_OFFLINE_KEY, null);
    return typeof saved === 'boolean' ? saved : true;
  }

  function setAutoOfflineEnabled(val) {
    writeJSON(PREF_AUTO_OFFLINE_KEY, !!val);
  }

  function isSiteOfflineReady(siteId) {
    return OFFLINE_ARCADE_IDS.has(siteId) || offlineState.readyIds.has(siteId);
  }

  function isSiteFullOffline(siteId) {
    return OFFLINE_ARCADE_IDS.has(siteId) || offlineState.fullIds.has(siteId);
  }

  function getOfflineCounts() {
    const visibleSameOrigin = ALL_SITES.filter(
      (s) => !s.hidden && isSameOriginSite(s.url)
    );
    const total = visibleSameOrigin.length;
    let ready = 0;
    let full = 0;
    for (const s of visibleSameOrigin) {
      if (isSiteOfflineReady(s.id)) ready++;
      if (isSiteFullOffline(s.id)) full++;
    }
    return { ready, full, total };
  }

  function formatBytes(bytes) {
    if (typeof bytes !== 'number' || !isFinite(bytes) || bytes <= 0) return '';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(bytes >= 100 * 1024 * 1024 ? 0 : 1)} MB`;
  }

  async function refreshStorageEstimate() {
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate();
        if (est && typeof est.usage === 'number') {
          offlineState.storageBytes = est.usage;
        }
      }
    } catch (_) {}
  }

  function requestPersistentStorage() {
    try {
      if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().catch(() => {});
      }
    } catch (_) {}
  }

  function postToSW(msg) {
    if (!('serviceWorker' in navigator)) return false;
    const target =
      navigator.serviceWorker.controller ||
      (swRegistration && (swRegistration.active || swRegistration.waiting));
    if (!target) return false;
    try {
      target.postMessage(msg);
      return true;
    } catch (_) {
      return false;
    }
  }

  function requestOfflineStatus() {
    postToSW({ type: 'GET_OFFLINE_STATUS' });
    refreshStorageEstimate();
  }

  function startOfflineSync(mode, silent) {
    if (!navigator.onLine) {
      if (!silent) showToast('Connect to Wi-Fi or data to save sites offline', null, null, 3000);
      return;
    }
    requestPersistentStorage();
    if (!silent) {
      acquireWakeLock();
      saveResumeIntent(mode);
    }
    offlineState.syncing = true;
    offlineState.syncMode = mode;
    offlineState.syncSilent = !!silent;
    postToSW({ type: 'CACHE_SITES', mode, silent: !!silent });
    updateOfflineUI();
  }

  function cancelOfflineSync() {
    saveResumeIntent(null);
    releaseWakeLock();
    postToSW({ type: 'CANCEL_CACHE' });
    offlineState.syncing = false;
    offlineState.progress = null;
    updateOfflineUI();
  }

  function cacheSingleSiteOffline(site) {
    if (!site) return;
    if (!navigator.onLine) {
      showToast('Connect online once to save full media for ' + site.title, null, null, 2800);
      return;
    }
    requestPersistentStorage();
    acquireWakeLock();
    postToSW({
      type: 'CACHE_ONE_SITE',
      siteId: site.id,
      entryUrl: toFfcProxyPath(site.url) || site.url,
      title: site.title,
    });
    showToast(`Saving ${site.title} for offline…`, null, null, 2400);
  }

  function applyOfflineStatusPayload(data) {
    if (!data) return;
    offlineState.readyIds = new Set([...OFFLINE_ARCADE_IDS, ...(data.readyIds || [])]);
    offlineState.fullIds = new Set([...OFFLINE_ARCADE_IDS, ...(data.fullIds || [])]);
    offlineState.siteStates = data.siteStates || {};
    if (data.tiers) offlineState.tiers = data.tiers;
    if (typeof data.solarReady === 'boolean') offlineState.solarReady = data.solarReady;
    offlineState.totalManifestSites = data.totalManifestSites || 0;
    offlineState.cachedUrlCount = data.cachedUrlCount || 0;
    offlineState.syncing = !!data.syncing;
    offlineState.quotaReached = !!data.quotaReached;
    saveOfflineSnap();
    refreshStorageEstimate().then(updateOfflineUI);
    updateOfflineUI();

    if (!offlineState.syncing && navigator.onLine) {
      // 1. If the phone shut off or locked mid-download, seamlessly resume right where it stopped!
      const resumeMode = readResumeIntent();
      if (resumeMode && !offlineState.quotaReached) {
        offlineState.autoSyncTriggered = true;
        setTimeout(() => {
          if (navigator.onLine && !offlineState.syncing && !activeViewerEl) {
            showToast('Resuming offline download where it left off…', null, null, 2400);
            startOfflineSync(resumeMode, false);
          }
        }, 700);
        return;
      }

      // 2. Otherwise auto-cache Games -> Maggie -> Solar -> More silently in background!
      if (
        !offlineState.autoSyncTriggered &&
        isAutoOfflineEnabled() &&
        !(navigator.connection && navigator.connection.saveData)
      ) {
        const counts = getOfflineCounts();
        const needsSolar = !offlineState.solarReady;
        if (counts.ready < counts.total || needsSolar) {
          offlineState.autoSyncTriggered = true;
          setTimeout(() => {
            if (navigator.onLine && !offlineState.syncing && !activeViewerEl) {
              startOfflineSync('core', true);
            }
          }, 2200);
        } else {
          offlineState.autoSyncTriggered = true;
        }
      }
    }
  }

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
    window.dispatchEvent(new CustomEvent('llc:favorites-changed', { detail: { siteId, pinned } }));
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

  const FFC_ORIGIN = 'https://rainbowroar14.github.io';

  function resolveSiteUrl(rawUrl) {
    try {
      return new URL(rawUrl, window.location.href);
    } catch (_) {
      return null;
    }
  }

  function toFfcProxyPath(rawUrl) {
    const u = resolveSiteUrl(rawUrl);
    if (!u || u.origin !== FFC_ORIGIN) return null;
    return '/ffc-app' + u.pathname + u.search;
  }

  function toViewerHref(rawUrl) {
    const u = resolveSiteUrl(rawUrl);
    if (!u) return null;
    if (u.origin === FFC_ORIGIN) {
      const hasSW = !!(navigator.serviceWorker && navigator.serviceWorker.controller);
      if (hasSW || !navigator.onLine) {
        return window.location.origin + '/ffc-app' + u.pathname + u.search;
      }
    }
    return u.href;
  }

  function isSameOriginSite(rawUrl) {
    const u = resolveSiteUrl(rawUrl);
    if (!u) return false;
    return u.origin === window.location.origin || u.origin === FFC_ORIGIN;
  }

  function canOpenInViewer(rawUrl) {
    return isSameOriginSite(rawUrl);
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
      requestOfflineStatus();
      if (!hadController || refreshing) return;
      refreshing = true;
      showToast('LLC updated to latest version', 'Reload', () => window.location.reload(), 0);
    });

    navigator.serviceWorker.addEventListener('message', (event) => {
      const data = event.data || {};
      if (data.type === 'OFFLINE_STATUS') {
        applyOfflineStatusPayload(data);
      } else if (data.type === 'OFFLINE_PROGRESS') {
        offlineState.syncing = true;
        offlineState.syncMode = data.mode;
        offlineState.syncSilent = !!data.silent;
        offlineState.progress = data;
        if (data.tiers) offlineState.tiers = data.tiers;
        updateOfflineUI();
      } else if (data.type === 'OFFLINE_DONE') {
        offlineState.syncing = false;
        offlineState.progress = null;
        releaseWakeLock();
        saveResumeIntent(null);
        if (data.status) applyOfflineStatusPayload(data.status);
        const counts = getOfflineCounts();
        if (data.quotaReached) {
          showToast(
            `Storage cap reached — ${counts.ready} priority sites kept safe`,
            null,
            null,
            4000
          );
        } else if (!data.canceled) {
          if (data.mode === 'full') {
            showToast(`Games, Maggie, Solar & full packs saved offline`, null, null, 3400);
          } else if (!data.silent) {
            showToast(`${counts.ready} / ${counts.total} sites ready offline`, null, null, 3000);
          } else if (counts.ready >= counts.total) {
            showToast(`All ${counts.total} sites ready for offline`, null, null, 2800);
          }
        }
      } else if (data.type === 'SITE_CACHE_PROGRESS') {
        updateViewerOfflineButton(data.siteId, 'saving', data.done, data.total);
      } else if (data.type === 'SITE_CACHE_DONE') {
        releaseWakeLock();
        if (data.status) applyOfflineStatusPayload(data.status);
        updateViewerOfflineButton(data.siteId, 'saved');
        showToast(
          data.quotaReached
            ? `Storage cap reached while saving ${data.title}`
            : `${data.title} saved for offline`,
          null,
          null,
          2800
        );
      }
    });

    navigator.serviceWorker
      .register(`${BASE}sw.js`, { scope: BASE || '/' })
      .then((reg) => {
        swRegistration = reg;
        navigator.serviceWorker.ready.then(() => {
          requestOfflineStatus();
        });
        // Re-check for fresh updates & re-acquire wake lock if waking mid-sync
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            if (swRegistration) swRegistration.update().catch(() => {});
            if (offlineState.syncing && !offlineState.syncSilent) acquireWakeLock();
            requestOfflineStatus();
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

    const isExploreMode =
      !isSubpage &&
      window.location.hash !== '#arcade' &&
      window.location.hash !== '#newest' &&
      window.location.hash !== '#updates';
    rail.hidden = !isExploreMode;

    const favs = getFavorites();
    const favSet = new Set(favs);
    const recents = getRecents().filter((id) => !favSet.has(id));
    const merged = [...favs, ...recents].slice(0, 10);

    if (!merged.length) {
      rail.classList.add('has-items');
      rail.innerHTML = `
        <div class="llc-quick-head">
          <span class="llc-quick-label">Saved &amp; Offline</span>
          <button type="button" class="llc-quick-action" id="llc-quick-manage">Manage</button>
        </div>
      `;
      rail.querySelector('#llc-quick-manage').addEventListener('click', openSavedSheet);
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

  const OFFLINE_DL_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>';
  const OFFLINE_OK_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>';

  function updateViewerOfflineButton(siteId, mode, done, total) {
    if (!activeViewerEl || !siteId || activeViewerSiteId !== siteId) return;
    const btn = activeViewerEl.querySelector('#llc-v-offline');
    if (!btn) return;
    const isFull = mode === 'saved' || isSiteFullOffline(siteId);
    btn.classList.toggle('is-offline-saved', isFull);
    btn.classList.toggle('is-offline-saving', mode === 'saving');
    if (mode === 'saving') {
      const pct = total ? Math.round((done / total) * 100) : 0;
      btn.title = `Saving offline… ${pct}%`;
      btn.setAttribute('aria-label', `Saving offline ${pct}%`);
    } else if (isFull) {
      btn.innerHTML = OFFLINE_OK_SVG;
      btn.title = 'Saved for offline — tap to refresh';
      btn.setAttribute('aria-label', 'Saved for offline');
    } else {
      btn.innerHTML = OFFLINE_DL_SVG;
      btn.title = 'Save full site for offline';
      btn.setAttribute('aria-label', 'Save full site for offline');
    }
  }

  function closeWorldViewer() {
    if (!activeViewerEl) return;
    activeViewerEl.remove();
    activeViewerEl = null;
    activeViewerSiteId = null;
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
    const viewerHref = toViewerHref(rawUrl);
    if (!resolved || !viewerHref) return;

    activeViewerSiteId = siteId;

    const viewer = document.createElement('div');
    viewer.className = 'llc-viewer';
    viewer.id = 'llc-world-viewer';
    viewer.setAttribute('role', 'dialog');
    viewer.setAttribute('aria-modal', 'true');
    viewer.setAttribute('aria-label', title);

    const pinned = siteId ? getFavorites().includes(siteId) : false;
    const savedFull = siteId ? isSiteFullOffline(siteId) : false;

    viewer.innerHTML = `
      <div class="llc-viewer-bar">
        <button type="button" class="llc-viewer-back" id="llc-v-back" aria-label="Back to LLC">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>
          <span>LLC</span>
        </button>
        <div class="llc-viewer-title"></div>
        <div class="llc-viewer-tools">
          ${
            siteId && !siteId.startsWith('offline-')
              ? `<button type="button" class="llc-viewer-icon" id="llc-v-lb" aria-label="Leaderboard" title="Leaderboard"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg></button>`
              : ''
          }
          ${
            siteId && isSameOriginSite(rawUrl)
              ? `<button type="button" class="llc-viewer-icon ${savedFull ? 'is-offline-saved' : ''}" id="llc-v-offline" aria-label="${savedFull ? 'Saved for offline' : 'Save full site for offline'}" title="${savedFull ? 'Saved for offline — tap to refresh' : 'Save full site for offline'}">${savedFull ? OFFLINE_OK_SVG : OFFLINE_DL_SVG}</button>`
              : ''
          }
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
        <iframe class="llc-viewer-frame" id="llc-v-frame" src="${viewerHref}" title="${title}" allow="fullscreen; autoplay; gamepad; accelerometer; gyroscope; clipboard-write"></iframe>
      </div>
    `;

    viewer.querySelector('.llc-viewer-title').textContent = title;
    const frame = viewer.querySelector('#llc-v-frame');
    const loader = viewer.querySelector('#llc-v-loader');
    frame.addEventListener('load', () => {
      loader.classList.add('is-ready');
      applyIframeTapStability(frame);
      if (siteId && isSameOriginSite(rawUrl)) {
        offlineState.readyIds.add(siteId);
        saveOfflineSnap();
        updateOfflineUI();
      }
    });
    setTimeout(() => loader.classList.add('is-ready'), 2500);

    viewer.querySelector('#llc-v-back').addEventListener('click', closeWorldViewer);
    viewer.querySelector('#llc-v-reload').addEventListener('click', () => {
      loader.classList.remove('is-ready');
      frame.src = viewerHref;
    });
    viewer.querySelector('#llc-v-hide').addEventListener('click', () => {
      viewer.classList.add('is-collapsed');
    });
    viewer.querySelector('#llc-v-pill').addEventListener('click', () => {
      viewer.classList.remove('is-collapsed');
    });

    const lbBtn = viewer.querySelector('#llc-v-lb');
    if (lbBtn && siteId) {
      lbBtn.addEventListener('click', () => {
        if (window.LLCLeaderboard) {
          const runs = window.LLCLeaderboard.getLocalRuns(siteId);
          const best = runs.length ? runs[0].score : 0;
          window.LLCLeaderboard.openModal(siteId, title, best, { allowManual: true });
        }
      });
    }

    const offBtn = viewer.querySelector('#llc-v-offline');
    if (offBtn && site) {
      offBtn.addEventListener('click', () => {
        cacheSingleSiteOffline(site);
      });
    }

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
    const sameOrigin = isSameOriginSite(site.url);
    const viewable = canOpenInViewer(site.url);
    const isFfc = !!toFfcProxyPath(site.url);
    const isPhoneLike = window.innerWidth <= 900 || 'ontouchstart' in window;
    if (!navigator.onLine && !sameOrigin) {
      if (ev) ev.preventDefault();
      showToast(`${site.title} needs internet (external site)`, null, null, 3000);
      return true;
    }
    recordRecent(site.id);
    if ((isInAppViewerEnabled() && viewable) || (!navigator.onLine && sameOrigin) || (isFfc && isPhoneLike && navigator.serviceWorker && navigator.serviceWorker.controller)) {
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
    savedSheetRerender = null;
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
    const offReady = isSiteOfflineReady(site.id);
    a.innerHTML = `
      <span class="llc-saved-swatch" style="background:${site.bg || '#18181c'};color:${site.light ? '#111111' : '#f2f1ed'}"></span>
      <span class="llc-saved-info">
        <span class="llc-saved-name"></span>
        <span class="llc-saved-meta"></span>
      </span>
    `;
    a.querySelector('.llc-saved-swatch').textContent = (site.title || 'L').slice(0, 1).toUpperCase();
    a.querySelector('.llc-saved-name').textContent = site.title;
    const catName = CAT_TITLES[site.category] || site.category;
    a.querySelector('.llc-saved-meta').textContent = offReady ? `${catName} · Offline ready` : catName;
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

  function buildOfflineCard(onRefresh) {
    const counts = getOfflineCounts();
    const card = document.createElement('div');
    card.className = 'llc-offline-card';
    card.id = 'llc-offline-card';

    const allCoreReady = counts.total > 0 && counts.ready >= counts.total;
    const allFullReady = counts.total > 0 && counts.full >= counts.total;
    const sizeTxt = formatBytes(offlineState.storageBytes);
    const activeTier = offlineState.syncing && offlineState.progress ? offlineState.progress.tier : null;
    const t = offlineState.tiers || {};
    const gT = t.games || { ready: 0, total: 21 };
    const mT = t.maggie || { ready: 0, total: 6 };
    const sT = t.solar || { ready: offlineState.solarReady ? 1 : 0, total: 1 };
    const fT = t.ffc || { ready: 0, total: 34 };
    const oT = t.other || { ready: 0, total: 23 };

    let subText = '';
    if (offlineState.syncing && offlineState.progress) {
      const p = offlineState.progress;
      const pct = p.totalFiles ? Math.min(100, Math.round((p.doneFiles / p.totalFiles) * 100)) : 0;
      subText = `Saving ${p.currentTitle || 'sites'}… (${p.doneSites}/${p.totalSites} · ${pct}%)`;
    } else if (offlineState.quotaReached) {
      subText = 'Device storage cap reached — Games, Maggie & Solar are protected.';
    } else if (allFullReady) {
      subText = 'Games, Maggie, Solar System, FFC & all other sites are saved on this device.';
    } else if (allCoreReady) {
      subText = `All ${counts.total} sites (incl. FFC) work offline now. Order: Games → Maggie → Solar → FFC → More.`;
    } else {
      subText = 'Priority order: 1. Games → 2. Maggie → 3. Solar → 4. FFC → 5. More. Resumes automatically if interrupted.';
    }

    const pctBar =
      offlineState.syncing && offlineState.progress && offlineState.progress.totalFiles
        ? Math.min(100, Math.round((offlineState.progress.doneFiles / offlineState.progress.totalFiles) * 100))
        : counts.total
        ? Math.round((counts.ready / counts.total) * 100)
        : 0;

    const pillCls = (tierKey, done) =>
      done ? 'is-done' : activeTier === tierKey ? 'is-active' : '';

    card.innerHTML = `
      <div class="llc-offline-head">
        <span class="llc-offline-status">
          <span class="llc-offline-dot ${allCoreReady ? 'is-ready' : offlineState.syncing ? 'is-syncing' : ''}" aria-hidden="true"></span>
          <strong>${counts.ready} / ${counts.total} sites ready offline</strong>
        </span>
        ${sizeTxt ? `<span class="llc-offline-size">${sizeTxt}</span>` : ''}
      </div>
      <p class="llc-offline-sub"></p>
      <div class="llc-offline-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pctBar}">
        <div class="llc-offline-bar-fill ${offlineState.syncing ? 'is-syncing' : ''}" style="width:${pctBar}%"></div>
      </div>
      <div class="llc-offline-tiers" aria-label="Download priority order">
        <span class="llc-tier-pill ${pillCls('games', gT.total > 0 && gT.ready >= gT.total)}"><strong>1. Games</strong><span>${gT.ready}/${gT.total}</span></span>
        <span class="llc-tier-pill ${pillCls('maggie', mT.total > 0 && mT.ready >= mT.total)}"><strong>2. Maggie</strong><span>${mT.ready}/${mT.total}</span></span>
        <span class="llc-tier-pill ${pillCls('solar', sT.ready >= 1)}"><strong>3. Solar</strong><span>${sT.ready >= 1 ? 'Ready' : '0/1'}</span></span>
        <span class="llc-tier-pill ${pillCls('ffc', fT.total > 0 && fT.ready >= fT.total)}"><strong>4. FFC</strong><span>${fT.ready}/${fT.total}</span></span>
        <span class="llc-tier-pill ${pillCls('other', oT.total > 0 && oT.ready >= oT.total)}"><strong>5. More</strong><span>${oT.ready}/${oT.total}</span></span>
      </div>
      <div class="llc-offline-btns"></div>
    `;
    card.querySelector('.llc-offline-sub').textContent = subText;

    const btnRow = card.querySelector('.llc-offline-btns');
    if (offlineState.syncing) {
      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'llc-offline-btn';
      cancelBtn.textContent = 'Stop';
      cancelBtn.addEventListener('click', () => {
        cancelOfflineSync();
        onRefresh();
      });
      btnRow.appendChild(cancelBtn);
    } else {
      const mainBtn = document.createElement('button');
      mainBtn.type = 'button';
      mainBtn.className = 'llc-offline-btn' + (!allCoreReady ? ' is-primary' : '');
      if (!allCoreReady) {
        mainBtn.textContent = 'Save All (Games → Maggie → Solar)';
        mainBtn.addEventListener('click', () => startOfflineSync('core', false));
      } else if (!allFullReady) {
        mainBtn.textContent = 'Download Full Media Packs';
        mainBtn.addEventListener('click', () => startOfflineSync('full', false));
      } else {
        mainBtn.textContent = 'Verify & Refresh Offline';
        mainBtn.addEventListener('click', () => startOfflineSync('full', false));
      }
      btnRow.appendChild(mainBtn);

      if (offlineState.cachedUrlCount > 0) {
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'llc-offline-clear';
        clearBtn.textContent = 'Clear';
        clearBtn.title = 'Clear cached site files';
        clearBtn.addEventListener('click', () => {
          saveResumeIntent(null);
          postToSW({ type: 'CLEAR_SITES_CACHE' });
          offlineState.readyIds = new Set(OFFLINE_ARCADE_IDS);
          offlineState.fullIds = new Set(OFFLINE_ARCADE_IDS);
          offlineState.solarReady = false;
          offlineState.cachedUrlCount = 0;
          offlineState.quotaReached = false;
          saveOfflineSnap();
          showToast('Cleared offline site cache', null, null, 2400);
          onRefresh();
        });
        btnRow.appendChild(clearBtn);
      }
    }
    return card;
  }

  function openSavedSheet() {
    requestOfflineStatus();
    let dlTab = 'ready'; // 'ready' | 'missing'
    openSheet('Offline Downloads', (body) => {
      function render() {
        body.innerHTML = '';
        const favs = getFavorites();
        const favSet = new Set(favs);
        const recents = getRecents();
        const visibleSites = ALL_SITES.filter(
          (s) => !s.hidden && (navigator.onLine || isSiteOfflineReady(s.id))
        );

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

        // Universal Offline Vault Card
        body.appendChild(buildOfflineCard(render));

        // Downloaded vs Not Downloaded site checker
        const checkable = ALL_SITES.filter((s) => !s.hidden && !s.external);
        const readySites = checkable.filter((s) => isSiteOfflineReady(s.id));
        const missingSites = checkable.filter((s) => !isSiteOfflineReady(s.id));
        const dlSec = document.createElement('div');
        dlSec.innerHTML = `
          <div class="llc-section-lbl" style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span>Games on This Device</span>
            <span style="display:inline-flex;gap:6px;">
              <button type="button" data-dltab="ready" style="border:1px solid ${dlTab === 'ready' ? 'var(--accent,#38bdf8)' : 'rgba(255,255,255,0.16)'};background:${dlTab === 'ready' ? 'rgba(56,189,248,0.16)' : 'transparent'};color:inherit;border-radius:999px;padding:3px 9px;font-size:11px;font-weight:700;cursor:pointer;">Ready (${readySites.length})</button>
              <button type="button" data-dltab="missing" style="border:1px solid ${dlTab === 'missing' ? 'var(--accent,#38bdf8)' : 'rgba(255,255,255,0.16)'};background:${dlTab === 'missing' ? 'rgba(56,189,248,0.16)' : 'transparent'};color:inherit;border-radius:999px;padding:3px 9px;font-size:11px;font-weight:700;cursor:pointer;">Not Saved (${missingSites.length})</button>
            </span>
          </div>
        `;
        dlSec.querySelectorAll('[data-dltab]').forEach((b) => {
          b.addEventListener('click', () => {
            dlTab = b.dataset.dltab;
            render();
          });
        });
        const listSites = dlTab === 'ready' ? readySites : missingSites;
        if (listSites.length) {
          const ul = document.createElement('ul');
          ul.className = 'llc-saved-list';
          ul.style.maxHeight = '240px';
          ul.style.overflowY = 'auto';
          for (const site of listSites) {
            const st = (offlineState.siteStates && offlineState.siteStates[site.id]) || null;
            const li = document.createElement('li');
            li.className = 'llc-saved-row';
            const a = document.createElement('a');
            a.className = 'llc-saved-link';
            a.href = site.url;
            a.dataset.siteId = site.id;
            const filesMeta = st && st.coreTotal ? ` · ${st.coreHave}/${st.coreTotal} files` : '';
            const kbMeta = st && st.totalKB ? ` · ${st.totalKB >= 1024 ? (st.totalKB / 1024).toFixed(1) + ' MB' : st.totalKB + ' KB'}` : '';
            a.innerHTML = `
              <span class="llc-saved-swatch" style="background:${site.bg || '#18181c'};color:${site.light ? '#111111' : '#f2f1ed'}"></span>
              <span class="llc-saved-info">
                <span class="llc-saved-name"></span>
                <span class="llc-saved-meta"></span>
              </span>
            `;
            a.querySelector('.llc-saved-swatch').textContent = (site.title || 'L').slice(0, 1).toUpperCase();
            a.querySelector('.llc-saved-name').textContent = site.title;
            a.querySelector('.llc-saved-meta').textContent =
              (dlTab === 'ready' ? '✓ Offline ready' : 'Not downloaded') + filesMeta + kbMeta;
            a.addEventListener('click', () => closeSheets());
            li.appendChild(a);

            if (dlTab === 'missing') {
              const saveBtn = document.createElement('button');
              saveBtn.type = 'button';
              saveBtn.textContent = 'Save';
              saveBtn.style.cssText = 'border:1px solid rgba(56,189,248,0.45);background:rgba(56,189,248,0.14);color:#38bdf8;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:700;cursor:pointer;flex-shrink:0;';
              saveBtn.addEventListener('click', () => {
                saveBtn.textContent = 'Saving…';
                saveBtn.disabled = true;
                postToSW({ type: 'CACHE_ONE_SITE', siteId: site.id, includeMedia: true });
                setTimeout(requestOfflineStatus, 1800);
              });
              li.appendChild(saveBtn);
            }
            ul.appendChild(li);
          }
          dlSec.appendChild(ul);
        } else {
          const p = document.createElement('p');
          p.className = 'llc-empty-note';
          p.textContent = dlTab === 'ready'
            ? 'No sites saved yet — tap Download All above to save games for offline play.'
            : 'Every single site is downloaded and ready offline!';
          dlSec.appendChild(p);
        }
        body.appendChild(dlSec);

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

        // Auto-save Offline Toggle
        const autoPref = document.createElement('div');
        autoPref.className = 'llc-pref-row';
        const autoOn = isAutoOfflineEnabled();
        autoPref.innerHTML = `
          <div class="llc-pref-copy">
            <span class="llc-pref-title">Auto-save sites for offline</span>
            <span class="llc-pref-sub">Keeps every site cached on this device automatically</span>
          </div>
          <button type="button" class="llc-switch" role="switch" aria-checked="${autoOn}" aria-label="Auto-save sites for offline"></button>
        `;
        const autoSw = autoPref.querySelector('.llc-switch');
        autoSw.addEventListener('click', () => {
          const next = autoSw.getAttribute('aria-checked') !== 'true';
          autoSw.setAttribute('aria-checked', String(next));
          setAutoOfflineEnabled(next);
          if (next && navigator.onLine && !offlineState.syncing) {
            startOfflineSync('core', true);
          }
        });
        body.appendChild(autoPref);

        // Footer App Meta
        const counts = getOfflineCounts();
        const meta = document.createElement('div');
        meta.className = 'llc-app-meta';
        meta.innerHTML = `
          <span>LLC V${window.LLC_VERSION || ''} &middot; ${counts.ready} Sites Offline Ready</span>
          <a href="${BASE}offline/" class="llc-text-btn">Offline Arcade</a>
        `;
        body.appendChild(meta);
      }
      savedSheetRerender = render;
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
    if (path.startsWith('/arcade') || path.startsWith('/offline') || window.location.hash === '#arcade') return 'arcade';
    if (path.startsWith('/newest') || window.location.hash === '#newest') return 'newest';
    if (path.startsWith('/updates') || window.location.hash === '#updates') return 'updates';
    if (path.startsWith('/stats')) return 'stats';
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
      <a class="llc-tab ${active === 'arcade' ? 'is-active' : ''}" data-tab="arcade" href="${BASE}arcade/" ${active === 'arcade' ? 'aria-current="page"' : ''}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="4"/><path d="M6 12h4"/><path d="M8 10v4"/><circle cx="15.5" cy="11" r="0.9" fill="currentColor"/><circle cx="18" cy="13" r="0.9" fill="currentColor"/></svg>
        <span>Arcade</span>
      </a>
      <a class="llc-tab ${active === 'newest' ? 'is-active' : ''}" data-tab="newest" href="${BASE}newest/" ${active === 'newest' ? 'aria-current="page"' : ''}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 5.3L20 10.5l-5.8 2.2L12 18l-2.2-5.3L4 10.5l5.8-2.2z"/></svg>
        <span>Newest</span>
      </a>
      <a class="llc-tab ${active === 'updates' ? 'is-active' : ''}" data-tab="updates" href="${BASE}updates/" ${active === 'updates' ? 'aria-current="page"' : ''}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/></svg>
        <span>Updates</span>
      </a>
      <a class="llc-tab ${active === 'stats' ? 'is-active' : ''}" data-tab="stats" href="${BASE}stats/" ${active === 'stats' ? 'aria-current="page"' : ''}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>
        <span>Stats</span>
      </a>
      <button type="button" class="llc-tab" data-tab="saved" id="llc-tab-saved">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        <span>Offline</span>
        <span class="llc-tab-badge" id="llc-saved-badge" hidden>0</span>
      </button>
    `;

    // Smooth instant tab switching on Home between Explore, Arcade, Newest & Updates
    if (isHome) {
      const bindHomeTab = (tabName, navId) => {
        const el = nav.querySelector(`[data-tab="${tabName}"]`);
        if (!el) return;
        el.addEventListener('click', (e) => {
          const target = document.getElementById(navId);
          if (target) {
            e.preventDefault();
            target.click();
            syncActiveTab(tabName);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        });
      };
      bindHomeTab('explore', 'nav-all');
      bindHomeTab('arcade', 'nav-arcade');
      bindHomeTab('newest', 'nav-newest');
      bindHomeTab('updates', 'nav-updates');
      window.addEventListener('llc:modechange', (ev) => {
        const m = ev && ev.detail && ev.detail.mode;
        if (m === 'arcade') syncActiveTab('arcade');
        else if (m === 'newest') syncActiveTab('newest');
        else if (m === 'updates') syncActiveTab('updates');
        else syncActiveTab('explore');
      });
    }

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

  /* ---------------- Offline Mode Banner & Cell Sync ---------------- */

  function renderOfflineBanner() {
    const dir = document.getElementById('directory');
    if (!dir) return;
    const isOff = !navigator.onLine;
    document.documentElement.classList.toggle('llc-is-offline', isOff);

    let bar = document.getElementById('llc-offline-banner');
    if (!isOff) {
      if (bar) bar.remove();
      offlineState.offlineFilterOnly = false;
      return;
    }

    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'llc-offline-banner';
      bar.className = 'llc-offline-banner';
      bar.setAttribute('role', 'status');
      const rail = document.getElementById('llc-quick-rail');
      const filterBar = document.getElementById('hub-filter-bar');
      const anchor = rail || filterBar || dir;
      anchor.parentNode.insertBefore(bar, anchor);
    }

    const counts = getOfflineCounts();
    bar.innerHTML = `
      <span class="llc-offline-banner-copy">
        <span class="llc-offline-dot is-ready" aria-hidden="true"></span>
        <span><strong>Offline</strong> &middot; ${counts.ready} of ${counts.total} sites ready</span>
      </span>
      <button type="button" class="llc-offline-filter ${offlineState.offlineFilterOnly ? 'is-on' : ''}" id="llc-offline-only-btn">
        ${offlineState.offlineFilterOnly ? 'Showing ready' : 'Ready only'}
      </button>
    `;
    bar.querySelector('#llc-offline-only-btn').addEventListener('click', () => {
      offlineState.offlineFilterOnly = !offlineState.offlineFilterOnly;
      renderOfflineBanner();
      syncOfflineCells();
    });
  }

  function syncOfflineCells() {
    const isOff = !navigator.onLine;
    const cells = document.querySelectorAll('.rift-cell');
    cells.forEach((cell) => {
      const card = cell.querySelector('a.rift-card[data-site-id]');
      if (!card) return;
      const siteId = card.dataset.siteId;
      const site = SITE_MAP.get(siteId);
      const canOpenOffline = site && isSameOriginSite(site.url) && isSiteOfflineReady(siteId);

      cell.classList.toggle('is-offline-unavailable', isOff && !canOpenOffline);
      cell.classList.toggle('is-offline-hidden', isOff && offlineState.offlineFilterOnly && !canOpenOffline);

      let badge = cell.querySelector('.llc-offline-need');
      if (isOff && !canOpenOffline) {
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'llc-offline-need';
          badge.textContent = 'Needs Wi-Fi';
          cell.appendChild(badge);
        }
      } else if (badge) {
        badge.remove();
      }
    });
  }

  function updateOfflineUI() {
    renderOfflineBanner();
    syncOfflineCells();
    if (activeViewerSiteId) {
      updateViewerOfflineButton(activeViewerSiteId);
    }
    if (typeof savedSheetRerender === 'function') {
      const existingCard = document.getElementById('llc-offline-card');
      if (existingCard && existingCard.parentNode) {
        const nextCard = buildOfflineCard(savedSheetRerender);
        existingCard.parentNode.replaceChild(nextCard, existingCard);
      }
    }
  }

  /* ---------------- Observe Directory Re-renders ---------------- */

  function observeDirectory() {
    const dir = document.getElementById('directory');
    if (!dir) return;
    const obs = new MutationObserver(() => {
      enhanceRiftCells();
      syncOfflineCells();
    });
    obs.observe(dir, { childList: true });
    enhanceRiftCells();
    syncOfflineCells();
  }

  /* ---------------- Online / Offline Feedback ---------------- */

  window.addEventListener('offline', () => {
    const counts = getOfflineCounts();
    updateOfflineUI();
    showToast(`Offline — ${counts.ready} sites ready to play`, null, null, 3500);
  });

  window.addEventListener('online', () => {
    updateOfflineUI();
    showToast('Back online — checking for updates', null, null, 2400);
    if (swRegistration) swRegistration.update().catch(() => {});
    requestOfflineStatus();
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
    renderOfflineBanner();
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
    saveAllOffline: (mode = 'core') => startOfflineSync(mode, false),
    saveSiteOffline: (siteId) => cacheSingleSiteOffline(SITE_MAP.get(siteId)),
    getOfflineCounts,
    isSiteOfflineReady,
  };
})();
