/* ==========================================================================
   llc-stats.js — Shared Click & Activity Tracker for LLC (landrcy.github.io)
   Records every game/site launch instantaneously in localStorage (counts,
   daily history, hour-of-day rhythm, recent log) and syncs live global click
   totals via CountAPI (countapi.mileshilliard.com) with graceful offline fallback.
   ========================================================================== */

(() => {
  const STORAGE_KEY = 'llc-stats-v1';
  const SESSION_VISIT_KEY = 'llc-visit-counted-v1';
  const GLOBAL_CACHE_KEY = 'llc-global-counts-cache-v1';
  const CACHE_TTL_MS = 45 * 1000;
  const API_BASE = 'https://countapi.mileshilliard.com/api/v1';
  const KEY_PREFIX = 'landrcy-llc-v1-';

  function todayKey(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function cleanKey(id) {
    return String(id || '')
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .slice(0, 80);
  }

  function defaultLocal() {
    return {
      clicks: {},
      lastClick: {},
      daily: {},
      hours: new Array(24).fill(0),
      recent: [],
      hubVisits: 0,
      firstVisit: Date.now(),
      themeToggles: 0,
    };
  }

  function loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultLocal();
      const parsed = JSON.parse(raw);
      const base = defaultLocal();
      return {
        clicks: parsed && typeof parsed.clicks === 'object' && parsed.clicks ? parsed.clicks : {},
        lastClick: parsed && typeof parsed.lastClick === 'object' && parsed.lastClick ? parsed.lastClick : {},
        daily: parsed && typeof parsed.daily === 'object' && parsed.daily ? parsed.daily : {},
        hours:
          Array.isArray(parsed && parsed.hours) && parsed.hours.length === 24
            ? parsed.hours.map((n) => Math.max(0, Number(n) || 0))
            : base.hours,
        recent: Array.isArray(parsed && parsed.recent) ? parsed.recent.slice(0, 30) : [],
        hubVisits: Math.max(0, Number(parsed && parsed.hubVisits) || 0),
        firstVisit: Number(parsed && parsed.firstVisit) || base.firstVisit,
        themeToggles: Math.max(0, Number(parsed && parsed.themeToggles) || 0),
      };
    } catch (_) {
      return defaultLocal();
    }
  }

  function saveLocal(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {}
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

  function invalidateGlobalCache() {
    try {
      sessionStorage.removeItem(GLOBAL_CACHE_KEY);
    } catch (_) {}
  }

  function recordClick(siteId) {
    const id = cleanKey(siteId);
    if (!id) return;

    const now = Date.now();
    const d = new Date(now);
    const day = todayKey(d);
    const hour = d.getHours();

    const data = loadLocal();
    data.clicks[id] = (Number(data.clicks[id]) || 0) + 1;
    data.lastClick[id] = now;
    data.daily[day] = (Number(data.daily[day]) || 0) + 1;

    // Keep last 60 days in daily map to keep storage lean
    const days = Object.keys(data.daily).sort();
    while (days.length > 60) {
      delete data.daily[days.shift()];
    }

    data.hours[hour] = (Number(data.hours[hour]) || 0) + 1;
    data.recent.unshift({ id, ts: now });
    if (data.recent.length > 30) data.recent.length = 30;

    saveLocal(data);
    invalidateGlobalCache();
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
    const last = matches[matches.length - 1];
    const numMatch = last.match(/>(\d+)</);
    return numMatch ? Math.max(0, parseInt(numMatch[1], 10) || 0) : 0;
  }

  async function fetchKeyCount(suffix) {
    const key = `${KEY_PREFIX}${cleanKey(suffix)}`;
    // Use /shield endpoint so uninitialized (0-click) keys return HTTP 200 instead of 404
    const url = `${API_BASE}/get/${encodeURIComponent(key)}/shield?text=c`;
    try {
      const res = await fetchWithTimeout(url, 4000);
      if (!res.ok) return null;
      const ctype = (res.headers.get('content-type') || '').toLowerCase();
      if (ctype.includes('application/json')) {
        const json = await res.json();
        return Math.max(0, Number(json && json.value) || 0);
      }
      const text = await res.text();
      return parseShieldValue(text);
    } catch (_) {
      return null;
    }
  }

  async function fetchGlobalCounts(sites, opts = {}) {
    const force = !!opts.force;
    if (!force) {
      try {
        const cachedRaw = sessionStorage.getItem(GLOBAL_CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached && cached.fetchedAt && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
            return cached;
          }
        }
      } catch (_) {}
    }

    // Fast status check first so offline/blocked environments fall back cleanly
    try {
      const statusRes = await fetchWithTimeout(`${API_BASE}/status`, 2600);
      if (!statusRes.ok) {
        return { online: false, counts: {}, hubVisits: 0, themeToggles: 0, fetchedAt: Date.now() };
      }
    } catch (_) {
      return { online: false, counts: {}, hubVisits: 0, themeToggles: 0, fetchedAt: Date.now() };
    }

    const ids = (sites || []).map((s) => cleanKey(s.id)).filter(Boolean);
    const counts = {};
    let successes = 0;

    // Fetch in polite waves of 6 to stay well under any per-second burst limit
    const BATCH = 6;
    for (let i = 0; i < ids.length; i += BATCH) {
      const slice = ids.slice(i, i + BATCH);
      const results = await Promise.all(slice.map((id) => fetchKeyCount(`site-${id}`)));
      slice.forEach((id, idx) => {
        const val = results[idx];
        if (val !== null) {
          counts[id] = val;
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

    if (payload.online) {
      try {
        sessionStorage.setItem(GLOBAL_CACHE_KEY, JSON.stringify(payload));
      } catch (_) {}
    }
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
      if (!target) return;
      const id = target.dataset.siteId;
      if (id) recordClick(id);
    };

    document.addEventListener('click', handleLaunch, { capture: true });
    document.addEventListener('auxclick', handleLaunch, { capture: true });
  }

  bindDelegatedClickTracking();
  recordHubVisit();

  window.LLCStats = {
    todayKey,
    cleanKey,
    getLocal: loadLocal,
    recordClick,
    recordHubVisit,
    recordThemeToggle,
    resetLocal,
    fetchGlobalCounts,
    getMergedCounts,
  };
})();
