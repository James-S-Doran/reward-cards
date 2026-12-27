// Opens from the saved copy, so cards work with no signal, and refreshes that copy in the background.
const CACHE = 'reward-cards';
const FILES = ['./', 'style.css', 'app.js', 'match.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'zxing-3.1.9/zxing.js', 'zxing-3.1.9/zxing_full.wasm'];

self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES))));
self.addEventListener('activate', event => event.waitUntil(clients.claim()));
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(event.request, { ignoreSearch: true });
    // no-cache: otherwise an update can pair a new app.js with an old page.
    const fresh = fetch(event.request.url, { cache: 'no-cache' }).then(async response => {
      if (response.ok) await cache.put(event.request, response.clone());
      return response;
    });
    if (!saved) return fresh;
    event.waitUntil(fresh.catch(() => {}));
    return saved;
  })());
});
