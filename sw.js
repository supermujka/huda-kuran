/* Huda Kur'an Service Worker — generated at build time */
const CACHE_VERSION = 'c281375461a2';
const RUNTIME_VERSION = '40d6fb8fb9c3';
const SHELL_CACHE = `huda-kuran-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `huda-kuran-runtime-${RUNTIME_VERSION}`;
const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./data/quran_bs.dat",
  "./fonts/uthmanic_hafs_v22.ttf",
  "./fonts/surah_names.ttf",
  "./fonts/amiri_regular.ttf",
  "./fonts/lora_editorial.ttf",
  "./assets/index-BXvzNN0Z.css",
  "./assets/index-wgc7wYDG.js"
];

const resolveUrl = (relPath) => new URL(relPath, self.registration.scope).href;

/**
 * Adds COOP/COEP/CORP headers so browsers enable SharedArrayBuffer / crossOriginIsolated,
 * unlocking multi-threaded onnxruntime-web WASM SIMD without server-side headers.
 */
function withIsolationHeaders(res) {
  if (!res || res.type === 'opaque' || res.status === 0) return res;
  const headers = new Headers(res.headers);
  headers.set('Cross-Origin-Opener-Policy', 'same-origin');
  headers.set('Cross-Origin-Embedder-Policy', 'credentialless');
  headers.set('Cross-Origin-Resource-Policy', 'same-origin');
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => {
      const urls = PRECACHE_URLS.map(resolveUrl);
      return cache.addAll(urls);
    }),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter(
            (key) =>
              (key.startsWith('huda-kuran-shell-') && key !== SHELL_CACHE) ||
              (key.startsWith('huda-kuran-runtime-') && key !== RUNTIME_CACHE),
          )
          .map((key) => caches.delete(key)),
      ),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // Never intercept tilawa.dev (Tilawa SDK owns Cache API `tilawa-models-v6`)
  if (url.origin === 'https://tilawa.dev' || url.hostname.endsWith('.tilawa.dev')) {
    return;
  }

  // Pass EveryAyah MP3 audio directly to the network (avoid unbounded mobile cache growth)
  if (url.hostname === 'everyayah.com' || url.hostname.endsWith('.everyayah.com')) {
    return;
  }

  // Ignore other cross-origin requests
  if (url.origin !== self.location.origin) {
    return;
  }

  const scopePath = new URL(self.registration.scope).pathname;
  const relPath = url.pathname.startsWith(scopePath)
    ? url.pathname.slice(scopePath.length)
    : url.pathname.replace(/^\//, '');

  // Standalone promo page: never fall back to React SPA index.html
  if (relPath === 'promo' || relPath.startsWith('promo/')) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            event.waitUntil(
              caches.open(RUNTIME_CACHE).then((c) => c.put(req, copy)).catch(() => {}),
            );
          }
          return res;
        })
        .catch(() => caches.match(req)),
    );
    return;
  }

  // Navigation requests for the SPA: CacheFirst from SHELL_CACHE (atomic shell),
  // network fallback only on cache miss — never overwrite SHELL_CACHE from network.
  if (req.mode === 'navigate') {
    event.respondWith(
      caches.open(SHELL_CACHE).then((cache) =>
        cache.match(resolveUrl('./index.html')).then((hit) => {
          if (hit) return withIsolationHeaders(hit);
          return fetch(req).then((res) => withIsolationHeaders(res));
        }),
      ),
    );
    return;
  }

  const isLazyAiOrOrt =
    relPath.startsWith('ort/') ||
    relPath.startsWith('assets/tilawa-core-') ||
    relPath.startsWith('assets/ort-web-');

  if (isLazyAiOrOrt) {
    // On-demand CacheFirst for lazy AI chunks and ORT WASM/MJS
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        cache.match(req).then((hit) => {
          if (hit) return withIsolationHeaders(hit);
          return fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              event.waitUntil(cache.put(req, copy).catch(() => {}));
            }
            return withIsolationHeaders(res);
          });
        }),
      ),
    );
    return;
  }

  // Shell assets (HTML, JS, CSS, fonts, quran_bs.dat, icons, manifest): CacheFirst
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return withIsolationHeaders(hit);
      return fetch(req).then((res) => {
        if (res.ok && (res.type === 'basic' || res.type === 'default')) {
          const copy = res.clone();
          event.waitUntil(
            caches.open(SHELL_CACHE).then((c) => c.put(req, copy)).catch(() => {}),
          );
        }
        return withIsolationHeaders(res);
      });
    }),
  );
});
