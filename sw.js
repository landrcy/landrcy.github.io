/* ==========================================================================
   sw.js — LLC iPhone PWA Service Worker (Instant Updates + Offline Shell)
   Uses network-first for HTML, CSS, JS, and manifest so pushes to GitHub
   Pages appear immediately on open, with cache fallback when offline.
   ========================================================================== */

const CACHE_VERSION = 'llc-app-v100';
const SHELL_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/llc.css',
  '/llc-pwa.css',
  '/llc-sites.js',
  '/llc-stats.js',
  '/llc-rifts.js',
  '/llc-app.js',
  '/llc-pwa.js',
  '/icons/apple-touch-icon-180.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/newest/',
  '/stats/',
  '/stats/stats.css',
  '/stats/stats.js',
  '/archive/',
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

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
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
            .filter((key) => key.startsWith('llc-app-') && key !== CACHE_VERSION)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

function isStaticImage(pathname) {
  return /\.(?:png|jpg|jpeg|webp|gif|svg|ico)$/i.test(pathname);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Let external requests (CountAPI, Google Fonts, YouTube, etc.) pass straight through
  if (url.origin !== self.location.origin) return;

  // Stale-while-revalidate for static imagery/icons
  if (isStaticImage(url.pathname)) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(async (cache) => {
        const cached = await cache.match(request);
        const netPromise = fetch(request)
          .then((res) => {
            if (res && res.ok) cache.put(request, res.clone()).catch(() => {});
            return res;
          })
          .catch(() => null);
        return cached || (await netPromise) || Response.error();
      })
    );
    return;
  }

  // Network-first for HTML, JS, CSS, JSON, and manifest — guarantees instant updates
  event.respondWith(
    fetch(request, { cache: 'no-cache' })
      .then((res) => {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches
            .open(CACHE_VERSION)
            .then((cache) => cache.put(request, copy))
            .catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE_VERSION);
        const exact = await cache.match(request, { ignoreSearch: true });
        if (exact) return exact;
        if (url.pathname.startsWith('/offline')) {
          const off = await cache.match('/offline/index.html');
          if (off) return off;
        }
        if (request.mode === 'navigate') {
          const home = await cache.match('/index.html');
          if (home) return home;
        }
        return Response.error();
      })
  );
});
