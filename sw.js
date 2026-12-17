const CACHE = 'casi-casino-v11';
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './games/space-battle-x/index.html',
  './games/ocean-hunt-x/index.html',
  './games/angry-bulls/index.html',
  './games/cosmic-plinko/index.html',
  './games/midnight-vault-scratch/index.html'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  e.respondWith(
    caches.match(e.request, {ignoreSearch: true}).then(hit => hit || fetch(e.request))
  );
});
