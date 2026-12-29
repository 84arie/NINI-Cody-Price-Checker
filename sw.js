const CACHE_NAME = 'nini-cody-price-checker-v2-20261229';
const CACHE_PREFIX = 'nini-cody-price-checker-';
const INDEX_URL = new URL('index.html', self.registration.scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const response = await fetch(INDEX_URL, { cache: 'no-store' });
    if (!response.ok) throw new Error('Update not available');
    const cache = await caches.open(CACHE_NAME);
    await cache.put(INDEX_URL, response);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys.filter(k => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
        .map(k => caches.delete(k))
    );
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin ||
      !url.href.startsWith(self.registration.scope)) return;

  const isAppPage =
    url.pathname === new URL(self.registration.scope).pathname ||
    url.pathname === new URL(INDEX_URL).pathname;

  if (request.mode === 'navigate' && isAppPage) {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, { cache: 'no-store' });

        if (response.ok) {
          try {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(INDEX_URL, response.clone());
          } catch (_) {}
        }

        return response;
      } catch (_) {
        const cache = await caches.open(CACHE_NAME);

        return (await cache.match(INDEX_URL)) ||
          new Response('Sila sambungkan internet.', {
            status: 503
          });
      }
    })());
    return;
  }

  if (request.mode === 'navigate') return;

  event.respondWith((async () => {
    try {
      const response = await fetch(request, { cache: 'no-cache' });

      if (response.ok && response.type !== 'opaque') {
        try {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        } catch (_) {}
      }

      return response;
    } catch (_) {
      const cache = await caches.open(CACHE_NAME);
      return (await cache.match(request)) || Response.error();
    }
  })());
});
