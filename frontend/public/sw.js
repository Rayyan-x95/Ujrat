const CACHE_NAME = 'ujrat-v9';
const PRECACHE_ASSETS = [
  '/',
  '/offline.html',
  // The offline page uses the product font; cache it or it flashes a fallback.
  '/fonts/plus-jakarta-sans-latin-var.woff2',
  '/logo-mark.webp',
  '/logo-mark-dark.webp',
  '/logo-full.webp',
  '/logo-full-dark.webp',
  '/favicon-transparent.png',
  '/site.webmanifest'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Per-asset: one renamed logo must not abort install and strand the old
      // cache (offline.html already falls back to a 503 response).
      return Promise.allSettled(PRECACHE_ASSETS.map((asset) => cache.add(asset)));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Bypass non-GET requests, all cross-origin requests (e.g. Cloudflare
  // Turnstile, Supabase, Google Fonts), and backend API paths. Fetch() inside
  // the SW is governed by CSP `connect-src` rather than `script-src` /
  // `frame-src`, so intercepting third-party scripts such as
  // challenges.cloudflare.com/turnstile breaks their load with ERR_FAILED.
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.pathname.startsWith('/functions/v1') ||
    url.pathname.startsWith('/rest/v1') ||
    url.pathname.startsWith('/auth/v1')
  ) {
    return;
  }

  // Handle navigation requests (HTML pages) - Network-first with offline.html fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        return cache.match('/offline.html') || new Response('Offline', { status: 503 });
      })
    );
    return;
  }

  // Static assets (images, fonts, stylesheets) - Cache-first with network fallback
  if (
    request.destination === 'image' ||
    request.destination === 'font' ||
    url.pathname.match(/\.(png|jpg|jpeg|svg|webp|woff2?|ttf|css)$/)
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) return cachedResponse;
        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // Default: Network with cache fallback. Never resolve undefined:
  // caches.match() misses resolve to undefined, which throws
  // "Failed to convert value to 'Response'" inside respondWith().
  event.respondWith(
    fetch(request)
      .catch(() => caches.match(request))
      .then((fallback) => fallback || Response.error())
  );
});
