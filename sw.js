// Always tries the network first; the saved copy only opens when there is no connection.
// On every release raise the number here, in FILES and in index.html together, so old and new files never mix.
const CACHE = 'daily-10';
const FILES = ['./', 'style.css?v=10', 'info.js?v=10', 'app.js?v=10', 'today.js?v=10', 'mine.js?v=10', 'manifest.json', 'icon-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys() // other apps on this address keep their own copies
    .then((names) => Promise.all(names.filter((name) => /^daily(-|$)/.test(name) && name !== CACHE).map((name) => caches.delete(name))))
    .then(() => self.clients.claim()),
));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        e.waitUntil(caches.open(CACHE).then((cache) => cache.put(e.request, copy)));
      }
      return res;
    }).catch(async () => (await (await caches.open(CACHE)).match(e.request, { ignoreSearch: true })) ?? Response.error()),
  );
});
