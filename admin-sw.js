const ADMIN_CACHE = 'rt-admin-pwa-v1';
const ADMIN_ASSETS = [
  './admin.html',
  './admin.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-32.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(ADMIN_CACHE).then(async cache => {
      await Promise.all(ADMIN_ASSETS.map(url => cache.add(new Request(url, { cache: 'reload' }))));
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('rt-admin-pwa-') && k !== ADMIN_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first for admin.html so online updates arrive immediately, offline falls back to cache
  if (req.mode === 'navigate' || url.pathname.endsWith('/admin.html')) {
    event.respondWith(
      fetch(req).then(res => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(ADMIN_CACHE).then(c => c.put('./admin.html', clone)).catch(() => {});
        }
        return res;
      }).catch(() => caches.match('./admin.html', { ignoreSearch: true }))
    );
    return;
  }

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => cached || fetch(req))
  );
});
