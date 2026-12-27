const CACHE = 'casi-casino-v25';
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './games/space-battle-x/index.html',
  './games/ocean-hunt-x/index.html',
  './games/angry-bulls/index.html',
  './games/cosmic-plinko/index.html',
  './games/midnight-vault-scratch/index.html',
  './games/supergold-bingo/index.html',
  './games/craps-pass-line/index.html',
  './games/craps-pass-line/ui/style.css',
  './games/craps-pass-line/ui/bg.css',
  './games/craps-pass-line/ui/assets.css',
  './games/craps-pass-line/custom/dice/dice-box-threejs.es.js',
  './games/craps-pass-line/src/state.js',
  './games/craps-pass-line/src/game.js',
  './games/craps-pass-line/src/main.js',
  './games/craps-pass-line/integration/events.js',
  './games/craps-pass-line/integration/adapter.js',
  './games/craps-pass-line/ui/layout.js'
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
