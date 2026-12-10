/* ==========================================================================
   llc-stats.js — Lean Click & Activity Tracker for LLC (landrcy.github.io)
   Records launches instantly in localStorage, caches last-known live snapshot
   for zero-wait painting on /stats/, and syncs global totals in fast batches.
   ========================================================================== */

(() => {
  const STORAGE_KEY = 'llc-stats-v1';
  const SESSION_VISIT_KEY = 'llc-visit-counted-v1';
  const SNAPSHOT_KEY = 'llc-global-snapshot-v1';
  const CACHE_TTL_MS = 45 * 1000;
  const API_BASE = 'https://countapi.mileshilliard.com/api/v1';
  const KEY_PREFIX = 'landrcy-llc-v1-';

  function cleanKey(id) {
    return String(id || '').toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 80);
  }

  function defaultLocal() {
    return { clicks: {}, hubVisits: 0, themeToggles: 0 };
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultLocal();
      const p = JSON.parse(raw);
      return {
        clicks: p && typeof p.clicks === 'object' && p.clicks ? p.clicks : {},
        hubVisits: Math.max(0, Number(p && p.hubVisits) || 0),
        themeToggles: Math.max(0, Number(p && p.themeToggles) || 0),
      };
    } catch (_) {
      return defaultLocal();
    }
  }

  function saveLocal(data) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); } catch (_) {}
  }

  function getCachedGlobal() {
    try {
      const raw = localStorage.getItem(SNAPSHOT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.counts ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function saveCachedGlobal(payload) {
    try { localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(payload)); } catch (_) {}
  }

  function pingGlobalHit(suffix) {
    if (typeof fetch !== 'function') return;
    const key = `${KEY_PREFIX}${cleanKey(suffix)}`;
    try {
      fetch(`${API_BASE}/hit/${encodeURIComponent(key)}`, {
        method: 'GET',
        mode: 'cors',
        keepalive: true,
        cache: 'no-store',
      }).catch(() => {});
    } catch (_) {}
  }

  function markGlobalStale() {
    const cached = getCachedGlobal();
    if (!cached) return;
    cached.stale = true;
    saveCachedGlobal(cached);
  }

  function recordClick(siteId) {
    const id = cleanKey(siteId);
    if (!id) return;
    const data = loadLocal();
    data.clicks[id] = (Number(data.clicks[id]) || 0) + 1;
    saveLocal(data);
    markGlobalStale();
    pingGlobalHit(`site-${id}`);
    try {
      window.dispatchEvent(new CustomEvent('llc:stats-updated', { detail: { siteId: id } }));
    } catch (_) {}
  }

  function recordHubVisit() {
    try {
      if (sessionStorage.getItem(SESSION_VISIT_KEY)) return;
      sessionStorage.setItem(SESSION_VISIT_KEY, '1');
    } catch (_) {}
    const data = loadLocal();
    data.hubVisits = (Number(data.hubVisits) || 0) + 1;
    saveLocal(data);
    pingGlobalHit('hub-visits');
  }

  function recordThemeToggle() {
    const data = loadLocal();
    data.themeToggles = (Number(data.themeToggles) || 0) + 1;
    saveLocal(data);
    pingGlobalHit('theme-toggles');
  }

  function resetLocal() {
    const fresh = defaultLocal();
    fresh.hubVisits = 1;
    saveLocal(fresh);
    try {
      window.dispatchEvent(new CustomEvent('llc:stats-updated', { detail: { reset: true } }));
    } catch (_) {}
    return fresh;
  }

  async function fetchWithTimeout(url, ms) {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), ms) : null;
    try {
      return await fetch(url, {
        method: 'GET',
        mode: 'cors',
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined,
      });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function parseShieldValue(svgText) {
    const matches = svgText.match(/<text[^>]*>([^<]+)<\/text>/g);
    if (!matches || !matches.length) return 0;
    const m = matches[matches.length - 1].match(/>(\d+)</);
    return m ? Math.max(0, parseInt(m[1], 10) || 0) : 0;
  }

  async function fetchKeyCount(suffix) {
    const key = `${KEY_PREFIX}${cleanKey(suffix)}`;
    const url = `${API_BASE}/get/${encodeURIComponent(key)}/shield?text=c`;
    try {
      const res = await fetchWithTimeout(url, 3800);
      if (!res.ok) return null;
      const ctype = (res.headers.get('content-type') || '').toLowerCase();
      if (ctype.includes('application/json')) {
        const json = await res.json();
        return Math.max(0, Number(json && json.value) || 0);
      }
      return parseShieldValue(await res.text());
    } catch (_) {
      return null;
    }
  }

  async function fetchGlobalCounts(sites, opts = {}) {
    const force = !!opts.force;
    const cached = getCachedGlobal();
    if (!force && cached && !cached.stale && cached.fetchedAt && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
      return cached;
    }

    // Optional single-request worker endpoint override
    if (window.LLC_STATS_ENDPOINT) {
      try {
        const res = await fetchWithTimeout(window.LLC_STATS_ENDPOINT, 3500);
        if (res.ok) {
          const j = await res.json();
          const payload = {
            online: true,
            counts: j.counts || {},
            hubVisits: Number(j.hubVisits) || 0,
            themeToggles: Number(j.themeToggles) || 0,
            fetchedAt: Date.now(),
          };
          saveCachedGlobal(payload);
          return payload;
        }
      } catch (_) {}
    }

    try {
      const statusRes = await fetchWithTimeout(`${API_BASE}/status`, 2400);
      if (!statusRes.ok) {
        return { online: false, counts: {}, hubVisits: 0, themeToggles: 0, fetchedAt: Date.now() };
      }
    } catch (_) {
      return { online: false, counts: {}, hubVisits: 0, themeToggles: 0, fetchedAt: Date.now() };
    }

    const ids = (sites || []).map((s) => cleanKey(s.id)).filter(Boolean);
    const counts = {};
    let successes = 0;

    // Fetch in faster waves of 10
    const BATCH = 10;
    for (let i = 0; i < ids.length; i += BATCH) {
      const slice = ids.slice(i, i + BATCH);
      const results = await Promise.all(slice.map((id) => fetchKeyCount(`site-${id}`)));
      slice.forEach((id, idx) => {
        if (results[idx] !== null) {
          counts[id] = results[idx];
          successes++;
        }
      });
    }

    const [hubVisits, themeToggles] = await Promise.all([
      fetchKeyCount('hub-visits'),
      fetchKeyCount('theme-toggles'),
    ]);

    const payload = {
      online: successes > 0 || hubVisits !== null,
      counts,
      hubVisits: hubVisits || 0,
      themeToggles: themeToggles || 0,
      fetchedAt: Date.now(),
    };
    if (payload.online) saveCachedGlobal(payload);
    return payload;
  }

  function getMergedCounts(sites, globalData, mode) {
    const local = loadLocal();
    const out = {};
    for (const site of sites || []) {
      const id = cleanKey(site.id);
      const localVal = Math.max(0, Number(local.clicks[id]) || 0);
      if (mode === 'global' && globalData && globalData.online) {
        const remoteVal = Math.max(0, Number(globalData.counts && globalData.counts[id]) || 0);
        out[id] = Math.max(remoteVal, localVal);
      } else {
        out[id] = localVal;
      }
    }
    return out;
  }

  let delegated = false;
  function bindDelegatedClickTracking() {
    if (delegated) return;
    delegated = true;
    const handleLaunch = (ev) => {
      if (ev.type === 'auxclick' && ev.button !== 1) return;
      const target = ev.target && ev.target.closest ? ev.target.closest('a[data-site-id]') : null;
      if (target && target.dataset.siteId) recordClick(target.dataset.siteId);
    };
    document.addEventListener('click', handleLaunch, { capture: true });
    document.addEventListener('auxclick', handleLaunch, { capture: true });
  }

  bindDelegatedClickTracking();
  recordHubVisit();

  window.LLCStats = {
    cleanKey,
    getLocal: loadLocal,
    getCachedGlobal,
    recordClick,
    recordHubVisit,
    recordThemeToggle,
    resetLocal,
    fetchGlobalCounts,
    getMergedCounts,
  };
})();
