/* Hors connexion : réseau d'abord (mises à jour immédiates), sinon copie en cache. */
const VERSION_CACHE = 'analyse-vibratoire-v109';
const FICHIERS = ['./', 'index.html', 'js/analyse.js', 'js/app.js', 'vendor/jspdf.umd.min.js'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSION_CACHE).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n !== VERSION_CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin || /\.(mp4|pdf)$/.test(new URL(e.request.url).pathname)) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(VERSION_CACHE).then((ca) => ca.put(e.request, c)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
