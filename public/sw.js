const CACHE = 'bdh-v2';
const PRECACHE = ['/', '/index.html', '/logo.png', '/favicon.ico'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(PRECACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = e.request.url;

  if (
    url.includes('/api/') ||
    url.includes('/socket.io/') ||
    url.includes('/health') ||
    url.includes('/ready')
  ) return;

  if (e.request.method !== 'GET') return;

  e.respondWith(
    caches.match(e.request).then(cached => {
      if (cached) {
        const revalidate = fetch(e.request)
          .then(res => {
            if (res.status === 200) {
              caches.open(CACHE).then(c => c.put(e.request, res.clone()));
            }
            return res;
          })
          .catch(() => { });
        if (e.request.destination === 'document') return revalidate.catch(() => cached);
        return cached;
      }

      return fetch(e.request)
        .then(res => {
          const cacheable = ['document', 'script', 'style', 'image', 'font'];
          if (res.status === 200 && cacheable.includes(e.request.destination)) {
            caches.open(CACHE).then(c => c.put(e.request, res.clone()));
          }
          return res;
        })
        .catch(() => {
          if (e.request.destination === 'document') {
            return caches.match('/index.html');
          }
        });
    })
  );
});