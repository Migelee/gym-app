/* IronRank service worker: offline app shell.
   Network-first for pages/scripts so updates show up right away,
   falling back to the cache when offline. Bump VERSION on release. */
const VERSION = 'ironrank-v2.0.0';
const ASSETS = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css',
  'js/data/exercises.js', 'js/data/standards.js', 'js/data/programs.js',
  'js/store.js', 'js/charts.js', 'js/silhouette.js', 'js/ui.js',
  'js/views/auth.js', 'js/views/home.js', 'js/views/workout.js', 'js/views/body.js',
  'js/views/progress.js', 'js/views/profile.js', 'js/app.js',
  'assets/icon.svg', 'assets/icon-192.png', 'assets/icon-512.png', 'assets/apple-touch-icon.png', 'assets/hero.jpg'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('index.html')))
  );
});
