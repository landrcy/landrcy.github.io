/* ==========================================================================
   sw.js — LLC Universal Offline-First Service Worker (landrcy.github.io)
   3-Bucket Architecture:
   1. SHELL_CACHE (versioned): Hub UI, /offline/ (20 arcade games), /system/,
      /stats/, /newest/, /archive/, and /offline-manifest.json.
   2. SITES_CACHE (persistent): Every same-origin site under landrcy.github.io/*
      so all 70+ sites survive hub updates and open seamlessly in Airplane Mode.
   3. CDN_CACHE (persistent): Static external libraries & fonts (KaTeX, Matter.js,
      MapLibre, Google Fonts) used by individual sites.
   ========================================================================== */

const SHELL_CACHE = 'llc-shell-v108';
const SITES_CACHE = 'llc-sites-v2';
const CDN_CACHE = 'llc-cdn-v1';

const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/offline-manifest.json',
  '/llc.css',
  '/llc-pwa.css',
  '/llc-sites.js',
  '/llc-stats.js',
  '/llc-rifts.js',
  '/llc-app.js',
  '/llc-pwa.js',
  '/space.css',
  '/space-shapes.js',
  '/icons/apple-touch-icon-180.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/newest/',
  '/stats/',
  '/stats/stats.css',
  '/stats/stats.js',
  '/archive/',
  '/system/',
  '/app/',
  '/offline/',
  '/offline/index.html',
  '/offline/arcade.css',
  '/offline/audio.js',
  '/offline/engine.js',
  '/offline/pack-asmr.js',
  '/offline/pack-rhythm.js',
  '/offline/pack-arcade.js',
  '/offline/pack-puzzle.js',
];

const CDN_HOSTS = new Set([
  'cdn.jsdelivr.net',
  'unpkg.com',
  'cdnjs.cloudflare.com',
  'esm.sh',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
]);

const HUB_PREFIXES = ['/newest', '/stats', '/archive', '/offline', '/icons', '/app'];

let cancelRequested = false;
let activeSyncRunning = false;

/* ---------------- Helpers ---------------- */

function isStaticMedia(pathname) {
  return /\.(?:png|jpg|jpeg|webp|gif|svg|ico|mp3|wav|ogg|m4a|woff|woff2|ttf|glb|gltf|bin|hdr|wasm)$/i.test(
    pathname
  );
}

function isHubAsset(pathname) {
  if (pathname === '/' || pathname === '/index.html') return true;
  if (/^\/(?:llc-|sw\.js|manifest\.webmanifest|offline-manifest\.json|space)/.test(pathname)) {
    return true;
  }
  return HUB_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'));
}

function targetCacheForPath(pathname) {
  return isHubAsset(pathname) ? SHELL_CACHE : SITES_CACHE;
}

function normalizeVariants(urlStr) {
  const u = new URL(urlStr, self.location.origin);
  const p = u.pathname;
  const variants = [u.origin + p + u.search];
  if (u.search) variants.push(u.origin + p);
  if (p.endsWith('/')) {
    variants.push(u.origin + p + 'index.html');
  } else if (p.endsWith('/index.html')) {
    variants.push(u.origin + p.slice(0, -10));
    variants.push(u.origin + p.slice(0, -11));
  } else if (!/\.[a-z0-9]{1,6}$/i.test(p)) {
    variants.push(u.origin + p + '/');
    variants.push(u.origin + p + '/index.html');
  }
  return [...new Set(variants)];
}

async function matchVault(requestOrUrl, exactSearchFirst = false) {
  const urlStr = typeof requestOrUrl === 'string' ? requestOrUrl : requestOrUrl.url;
  const u = new URL(urlStr, self.location.origin);
  const cacheNames = [SHELL_CACHE, SITES_CACHE];

  // If caller passed a cache-busting query string (?v=...), check exact match first
  if (exactSearchFirst && u.search) {
    for (const name of cacheNames) {
      const cache = await caches.open(name);
      const exact = await cache.match(urlStr, { ignoreSearch: false });
      if (exact && exact.ok) return exact;
    }
    return null;
  }

  const variants = normalizeVariants(urlStr);
  for (const name of cacheNames) {
    const cache = await caches.open(name);
    for (const v of variants) {
      const hit = await cache.match(v, { ignoreSearch: true });
      if (hit && hit.ok) return hit;
    }
  }
  return null;
}

/**
 * IMPORTANT (iOS WebKit): Caller MUST pass an already-cloned Response (or a
 * response that is not simultaneously handed to event.respondWith) so
 * response.clone() is never called asynchronously after streaming starts.
 */
async function putClonedInCache(cacheName, keyUrl, clonedResponse) {
  if (!clonedResponse) return;
  if (!clonedResponse.ok && clonedResponse.type !== 'opaque') return;
  try {
    const cache = await caches.open(cacheName);
    await cache.put(keyUrl, clonedResponse);
  } catch (_) {}
}

function safeClone(response) {
  try {
    return response ? response.clone() : null;
  } catch (_) {
    return null;
  }
}

function fetchWithTimeout(request, init, timeoutMs) {
  return new Promise((resolve, reject) => {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = setTimeout(() => {
      if (ctrl) ctrl.abort();
      reject(new Error('timeout'));
    }, timeoutMs);

    const opts = Object.assign({}, init || {}, ctrl ? { signal: ctrl.signal } : {});
    fetch(request, opts)
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

async function broadcast(msg) {
  const clients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  for (const client of clients) {
    try {
      client.postMessage(msg);
    } catch (_) {}
  }
}

/* ---------------- Lifecycle ---------------- */

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) =>
        Promise.all(
          SHELL_ASSETS.map((url) =>
            cache.add(new Request(url, { cache: 'reload' })).catch(() => {})
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                ((key.startsWith('llc-app-') || key.startsWith('llc-shell-')) && key !== SHELL_CACHE) ||
                (key.startsWith('llc-sites-') && key !== SITES_CACHE)
            )
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

/* ---------------- Offline Manifest & Vault Sync ---------------- */

async function loadManifest() {
  try {
    const cache = await caches.open(SHELL_CACHE);
    const cached = await cache.match('/offline-manifest.json', { ignoreSearch: true });
    if (cached) return await cached.json();
  } catch (_) {}
  try {
    const res = await fetch('/offline-manifest.json', { cache: 'no-cache' });
    if (res && res.ok) {
      const copy = safeClone(res);
      await putClonedInCache(SHELL_CACHE, '/offline-manifest.json', copy);
      return await res.json();
    }
  } catch (_) {}
  return null;
}

async function getCachedKeySet(cacheName) {
  const cache = await caches.open(cacheName);
  const reqs = await cache.keys();
  const set = new Set();
  for (const r of reqs) {
    try {
      const u = new URL(r.url);
      set.add(u.origin === self.location.origin ? u.pathname : r.url);
    } catch (_) {}
  }
  return set;
}

function isUrlInSet(urlStr, pathSet) {
  if (urlStr.startsWith('http://') || urlStr.startsWith('https://')) {
    return pathSet.has(urlStr);
  }
  if (pathSet.has(urlStr)) return true;
  if (urlStr.endsWith('/') && pathSet.has(urlStr + 'index.html')) return true;
  if (urlStr.endsWith('/index.html') && pathSet.has(urlStr.slice(0, -10))) return true;
  return false;
}

async function computeOfflineStatus(manifestArg) {
  const manifest = manifestArg || (await loadManifest());
  const sitePaths = await getCachedKeySet(SITES_CACHE);
  const shellPaths = await getCachedKeySet(SHELL_CACHE);
  const allLocal = new Set([...sitePaths, ...shellPaths]);

  const readyIds = [];
  const fullIds = [];
  const siteStates = {};

  if (manifest && manifest.sites) {
    for (const [id, site] of Object.entries(manifest.sites)) {
      const core = site.core || [site.entry];
      const media = site.media || [];
      let coreHave = 0;
      for (const u of core) {
        if (isUrlInSet(u, allLocal)) coreHave++;
      }
      let mediaHave = 0;
      for (const u of media) {
        if (isUrlInSet(u, allLocal)) mediaHave++;
      }

      const entryReady = isUrlInSet(site.entry, allLocal);
      const coreReady = entryReady && coreHave >= Math.max(1, Math.ceil(core.length * 0.8));
      const fullReady = coreReady && (media.length === 0 || mediaHave >= Math.ceil(media.length * 0.85));

      if (coreReady) readyIds.push(id);
      if (fullReady) fullIds.push(id);
      siteStates[id] = {
        ready: coreReady,
        full: fullReady,
        coreHave,
        coreTotal: core.length,
        mediaHave,
        mediaTotal: media.length,
        totalKB: site.totalKB || 0,
        note: site.note || null,
      };
    }
  }

  return {
    type: 'OFFLINE_STATUS',
    readyIds,
    fullIds,
    siteStates,
    totalManifestSites: manifest && manifest.sites ? Object.keys(manifest.sites).length : 0,
    cachedUrlCount: sitePaths.size,
    syncing: activeSyncRunning,
  };
}

async function cacheUrlList(urls, cdns, onStep) {
  const siteCache = await caches.open(SITES_CACHE);
  const cdnCache = await caches.open(CDN_CACHE);
  const existingLocal = await getCachedKeySet(SITES_CACHE);
  const existingCdn = await getCachedKeySet(CDN_CACHE);

  const tasks = [];
  for (const u of urls || []) {
    if (!isUrlInSet(u, existingLocal)) {
      tasks.push({ url: u, isCdn: false });
    } else if (onStep) {
      onStep(true);
    }
  }
  for (const c of cdns || []) {
    if (!existingCdn.has(c)) {
      tasks.push({ url: c, isCdn: true });
    } else if (onStep) {
      onStep(true);
    }
  }

  const CONCURRENCY = 4;
  let idx = 0;

  async function worker() {
    while (idx < tasks.length && !cancelRequested) {
      const item = tasks[idx++];
      try {
        if (item.isCdn) {
          const res = await fetch(item.url, { mode: 'cors' }).catch(() =>
            fetch(item.url, { mode: 'no-cors' })
          );
          if (res && (res.ok || res.type === 'opaque')) {
            await cdnCache.put(item.url, res.clone());
          }
        } else {
          const res = await fetch(item.url, { cache: 'default' });
          if (res && res.ok) {
            await siteCache.put(item.url, res.clone());
          }
        }
      } catch (_) {}
      if (onStep) onStep(false);
    }
  }

  const runners = [];
  for (let i = 0; i < Math.min(CONCURRENCY, Math.max(1, tasks.length)); i++) {
    runners.push(worker());
  }
  await Promise.all(runners);
}

async function crawlFallbackUrls(entryUrl) {
  const discovered = [entryUrl];
  try {
    const res = await fetch(entryUrl, { cache: 'default' });
    if (!res || !res.ok) return discovered;
    const copy = safeClone(res);
    const html = await res.text();
    await putClonedInCache(SITES_CACHE, entryUrl, copy);
    const base = new URL(entryUrl, self.location.origin);
    const re = /(?:src|href)\s*=\s*["']([^"'#]+)["']/gi;
    let m;
    while ((m = re.exec(html)) !== null) {
      const raw = m[1].trim();
      if (!raw || raw.startsWith('data:') || raw.startsWith('mailto:') || raw.startsWith('javascript:')) continue;
      try {
        const abs = new URL(raw, base);
        if (abs.origin === self.location.origin && abs.pathname.startsWith(base.pathname)) {
          discovered.push(abs.pathname);
        }
      } catch (_) {}
    }
  } catch (_) {}
  return [...new Set(discovered)];
}

async function handleCacheSites(payload) {
  if (activeSyncRunning) return;
  activeSyncRunning = true;
  cancelRequested = false;

  const mode = payload.mode === 'full' ? 'full' : 'core';
  const silent = !!payload.silent;
  const manifest = await loadManifest();

  try {
    if (!manifest || !manifest.sites) {
      activeSyncRunning = false;
      return;
    }

    const entries = Object.values(manifest.sites).filter((s) =>
      Array.isArray(payload.siteIds) && payload.siteIds.length
        ? payload.siteIds.includes(s.id)
        : true
    );

    // Include hub extras (Solar System + shared world images) first during core sync
    const hubExtra = Array.isArray(manifest.hubExtra) ? manifest.hubExtra : [];
    let totalFiles = hubExtra.length;
    for (const s of entries) {
      totalFiles += (s.core ? s.core.length : 1) + (s.cdns ? s.cdns.length : 0);
      if (mode === 'full' && s.media) totalFiles += s.media.length;
    }

    let doneFiles = 0;
    let lastEmit = 0;
    const emit = (currentTitle, doneSites, force) => {
      const now = Date.now();
      if (!force && now - lastEmit < 180) return;
      lastEmit = now;
      broadcast({
        type: 'OFFLINE_PROGRESS',
        mode,
        silent,
        doneSites,
        totalSites: entries.length,
        doneFiles,
        totalFiles,
        currentTitle,
      });
    };

    if (hubExtra.length && !cancelRequested) {
      emit('Solar System & Hub', 0, true);
      await cacheUrlList(hubExtra, [], () => {
        doneFiles++;
        emit('Solar System & Hub', 0, false);
      });
    }

    let doneSites = 0;
    for (const site of entries) {
      if (cancelRequested) break;
      const urls = [...(site.core || [site.entry])];
      if (mode === 'full' && site.media) urls.push(...site.media);
      const cdns = site.cdns || [];

      emit(site.title || site.id, doneSites, true);
      await cacheUrlList(urls, cdns, () => {
        doneFiles++;
        emit(site.title || site.id, doneSites, false);
      });
      doneSites++;
    }

    const status = await computeOfflineStatus(manifest);
    broadcast({
      type: 'OFFLINE_DONE',
      mode,
      silent,
      canceled: cancelRequested,
      status,
    });
  } finally {
    activeSyncRunning = false;
    cancelRequested = false;
  }
}

async function handleCacheOneSite(payload) {
  const siteId = payload.siteId;
  const entryUrl = payload.entryUrl;
  const manifest = await loadManifest();
  const entry = manifest && manifest.sites && siteId ? manifest.sites[siteId] : null;

  let urls = [];
  let cdns = [];
  let title = payload.title || siteId || 'World';

  if (entry) {
    title = entry.title || title;
    urls = [...(entry.core || [entry.entry]), ...(entry.media || [])];
    cdns = entry.cdns || [];
  } else if (entryUrl) {
    const u = new URL(entryUrl, self.location.origin);
    urls = await crawlFallbackUrls(u.pathname);
  }

  let done = 0;
  const total = urls.length + cdns.length;
  broadcast({
    type: 'SITE_CACHE_PROGRESS',
    siteId,
    title,
    done: 0,
    total,
  });

  await cacheUrlList(urls, cdns, () => {
    done++;
    if (done === total || done % 8 === 0) {
      broadcast({
        type: 'SITE_CACHE_PROGRESS',
        siteId,
        title,
        done,
        total,
      });
    }
  });

  const status = await computeOfflineStatus(manifest);
  broadcast({
    type: 'SITE_CACHE_DONE',
    siteId,
    title,
    total,
    status,
  });
}

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'CANCEL_CACHE') {
    cancelRequested = true;
    return;
  }
  if (data.type === 'GET_OFFLINE_STATUS') {
    event.waitUntil(
      computeOfflineStatus().then((status) => {
        if (event.source && event.source.postMessage) {
          event.source.postMessage(status);
        } else {
          broadcast(status);
        }
      })
    );
    return;
  }
  if (data.type === 'CACHE_SITES') {
    event.waitUntil(handleCacheSites(data));
    return;
  }
  if (data.type === 'CACHE_ONE_SITE') {
    event.waitUntil(handleCacheOneSite(data));
    return;
  }
  if (data.type === 'CLEAR_SITES_CACHE') {
    event.waitUntil(
      Promise.all([caches.delete(SITES_CACHE), caches.delete(CDN_CACHE)]).then(async () => {
        const status = await computeOfflineStatus();
        broadcast(status);
      })
    );
  }
});

/* ---------------- Offline Rescue Page ---------------- */

async function buildOfflineRescueResponse(url) {
  const manifest = await loadManifest();
  const status = await computeOfflineStatus(manifest);
  const readyList = (status.readyIds || []).slice(0, 12);
  const itemsHtml = readyList
    .map((id) => {
      const s = manifest && manifest.sites ? manifest.sites[id] : null;
      if (!s) return '';
      const safeTitle = String(s.title || id).replace(/[<>&"]/g, '');
      return `<a class="chip" href="${s.entry}">${safeTitle}</a>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover" />
<title>Offline — LLC</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;background:#f8f6f1;color:#181715;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  @media(prefers-color-scheme:dark){body{background:#0c0d10;color:#f2f1ed}.card{background:#16181d;border-color:rgba(255,255,255,.1)}.chip{background:#1e2028;color:#f2f1ed;border-color:rgba(255,255,255,.12)}.btn{background:#f2f1ed;color:#0c0d10}.btn.sec{background:transparent;color:#f2f1ed;border-color:rgba(255,255,255,.18)}}
  .card{width:100%;max-width:440px;background:#fff;border:1px solid rgba(0,0,0,.09);border-radius:20px;padding:26px 22px;text-align:center;box-shadow:0 16px 40px rgba(0,0,0,.08)}
  h1{margin:0 0 8px;font-family:Georgia,serif;font-weight:500;font-size:26px}
  p{margin:0 0 18px;font-size:14px;line-height:1.5;opacity:.75}
  .actions{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-bottom:18px}
  .btn{display:inline-flex;align-items:center;justify-content:center;height:40px;padding:0 16px;border-radius:11px;background:#181715;color:#fff;text-decoration:none;font-size:13.5px;font-weight:600;border:1px solid transparent}
  .btn.sec{background:transparent;color:#181715;border-color:rgba(0,0,0,.16)}
  .sub{font-size:11px;letter-spacing:.08em;text-transform:uppercase;opacity:.55;margin:14px 0 10px}
  .chips{display:flex;flex-wrap:wrap;gap:7px;justify-content:center}
  .chip{padding:6px 11px;border-radius:999px;border:1px solid rgba(0,0,0,.12);background:#f5f3ee;color:#181715;text-decoration:none;font-size:12.5px;font-weight:500}
</style>
</head>
<body>
  <div class="card">
    <h1>You’re Offline</h1>
    <p><strong>${url.pathname}</strong> hasn’t been saved to this device yet. Open it once while online — or tap Save All Sites in the LLC Saved tab.</p>
    <div class="actions">
      <a class="btn" href="/">Back to LLC</a>
      <a class="btn sec" href="/offline/">Offline Arcade</a>
    </div>
    ${itemsHtml ? `<div class="sub">Ready offline right now</div><div class="chips">${itemsHtml}</div>` : ''}
  </div>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

/* ---------------- Fetch Interception ---------------- */

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // 1. Whitelisted external CDN libraries & fonts -> stale-while-revalidate in CDN_CACHE
  if (url.origin !== self.location.origin) {
    if (!CDN_HOSTS.has(url.hostname)) return;
    event.respondWith(
      caches.open(CDN_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        const netPromise = fetch(request)
          .then((res) => {
            if (res && (res.ok || res.type === 'opaque')) {
              cache.put(request, res.clone()).catch(() => {});
            }
            return res;
          })
          .catch(() => null);
        return cached || (await netPromise) || Response.error();
      })
    );
    return;
  }

  const bucket = targetCacheForPath(url.pathname);

  // 2. Same-origin static media (images, WebGL textures, HDRI, glTF, audio, fonts, wasm)
  //    Cache-first + silent background refresh, ALWAYS cloning synchronously BEFORE returning res!
  if (isStaticMedia(url.pathname)) {
    event.respondWith(
      matchVault(request, true).then(async (cached) => {
        const netPromise = fetch(request)
          .then((res) => {
            const ct = (res && res.headers && res.headers.get('content-type')) || '';
            if (res && res.ok && res.status === 200 && !ct.includes('text/html')) {
              const copy = safeClone(res);
              if (copy) event.waitUntil(putClonedInCache(bucket, request.url, copy));
            }
            return res;
          })
          .catch(() => null);
        if (cached) {
          event.waitUntil(netPromise);
          return cached;
        }
        return (await netPromise) || Response.error();
      })
    );
    return;
  }

  // 3. Same-origin HTML, JS, CSS, JSON -> Network-first (with 3.5s Lie-Fi shield if cached) + Vault fallback
  event.respondWith(
    (async () => {
      const cached = await matchVault(request);
      try {
        const res = cached
          ? await fetchWithTimeout(request, { cache: 'no-cache' }, 3500)
          : await fetch(request, { cache: 'no-cache' });
        if (res && res.ok && (res.type === 'basic' || res.type === 'cors')) {
          const copy = safeClone(res);
          if (copy) event.waitUntil(putClonedInCache(bucket, request.url, copy));
        }
        return res;
      } catch (_) {
        if (cached) return cached;
        if (url.pathname.startsWith('/offline')) {
          const off = await matchVault('/offline/index.html');
          if (off) return off;
        }
        if (request.mode === 'navigate') {
          // If navigating directly to hub root or known hub tab, serve cached shell
          if (isHubAsset(url.pathname)) {
            const home = await matchVault('/index.html');
            if (home) return home;
          }
          return buildOfflineRescueResponse(url);
        }
        return Response.error();
      }
    })()
  );
});
