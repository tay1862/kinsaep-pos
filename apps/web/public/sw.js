const CACHE_VERSION = 'kinsaep-pwa-v1';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;
const OFFLINE_URL = '/offline';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) =>
      cache.addAll([
        OFFLINE_URL,
        '/manifest.webmanifest',
        '/icons/icon-192.png',
        '/icons/icon-512.png',
        '/apple-touch-icon.png',
      ]),
    ),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => !key.startsWith(CACHE_VERSION))
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

const isStaticAsset = (request) => {
  return ['style', 'script', 'image', 'font'].includes(request.destination);
};

const withNetworkTimeout = async (request, timeoutMs = 5000) => {
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('network-timeout')), timeoutMs);
  });
  return Promise.race([fetch(request), timeoutPromise]);
};

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  // Never cache auth/api write behavior (online-first policy).
  if (
    url.pathname.startsWith('/v1/') ||
    url.pathname.startsWith('/api/') ||
    request.headers.has('authorization')
  ) {
    event.respondWith(
      withNetworkTimeout(request, 4000).catch(() =>
        new Response(
          JSON.stringify({
            success: false,
            message: 'Offline: cannot complete this request right now.',
          }),
          {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      ),
    );
    return;
  }

  // Navigation: network-first with offline fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      withNetworkTimeout(request, 5000)
        .then((response) => response)
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          return caches.match(OFFLINE_URL);
        }),
    );
    return;
  }

  // Static assets: cache-first.
  if (isStaticAsset(request)) {
    event.respondWith(
      caches.match(request).then(async (cached) => {
        if (cached) return cached;
        const response = await fetch(request);
        const cache = await caches.open(STATIC_CACHE);
        cache.put(request, response.clone());
        return response;
      }),
    );
    return;
  }

  // Generic GET: network-first with cache fallback.
  event.respondWith(
    withNetworkTimeout(request, 3500)
      .then(async (response) => {
        const cache = await caches.open(RUNTIME_CACHE);
        cache.put(request, response.clone());
        return response;
      })
      .catch(() => caches.match(request)),
  );
});
