const CACHE_NAME = 'crip-smart-guide-v16';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/crip-map.png',
  '/images/crip-logo.png',
  '/images/crip-icon.png',
  '/images/terminal-map.svg',
  '/images/places/bai-dai-beach.jpg',
  '/images/places/tu-van-pagoda.jpg',
  '/images/places/ponagar-towers.jpg',
  '/images/places/dam-market.jpg',
  '/images/places/i-resort-mud.jpg',
  '/images/places/long-son-buddha.jpg',
  '/images/places/poi-currency.jpg',
  '/images/places/poi-sim.jpg',
  '/images/places/poi-medical.jpg',
  '/images/places/poi-dutyfree.jpg',
  '/images/places/poi-wc.jpg',
  '/images/places/poi-shuttle.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(STATIC_ASSETS);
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
  // Never intercept Supabase API, Realtime, or Vercel /api/ serverless requests
  if (
    event.request.url.includes('supabase.co') ||
    event.request.url.includes('/api/')
  ) {
    return;
  }

  // Navigation request fallback
  if (event.request.mode === 'navigate') {
    event.respondWith(
      fetch(event.request).catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Cache-first for images and assets
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return networkResponse;
      }).catch(() => {
        // Return null or fallback
      });
    })
  );
});
