const CACHE = 'xpluscode-v5-account-orders';
const ASSETS = [
  './', 'index.html', 'service.html', 'account.html', 'site.css', 'site.js', 'data.js', 'inno-bot.js',
  'firebase-config.js', 'client-auth.js', 'client-tracking.js', 'client-integration.js',
  'icon.svg', 'xplus-symbol.svg', 'xplus-logo.webp', 'apple-touch-icon.png', 'char-idle.webp', 'char-eyes.webp', 'char-bad.webp', 'char-ok.webp', 'icon-192.png', 'icon-512.png', 'icon-512-maskable.png', 'manifest.webmanifest'
];
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(fetch(event.request).then(response => {
    if (response.ok) {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(event.request, copy));
    }
    return response;
  }).catch(() => caches.match(event.request)));
});
