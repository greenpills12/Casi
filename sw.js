const CACHE = 'casi-casino-v34';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './shared/casi-control.js',
  './shared/casi-music.js',
  './admin/index.html',
  './games/angry-bulls/index.html',
  './games/baccarat/index.html',
  './games/baccarat/ui/assets.css',
  './games/baccarat/ui/style.css',
  './games/baccarat/ui/bg.css',
  './games/baccarat/src/state.js',
  './games/baccarat/integration/events.js',
  './games/baccarat/integration/adapter.js',
  './games/baccarat/ui/layout.js',
  './games/baccarat/src/game.js',
  './games/baccarat/src/main.js',
  './games/cleopatra-mines/index.html',
  './games/cleopatra-mines/ui/assets.css',
  './games/cleopatra-mines/ui/style.css',
  './games/cleopatra-mines/ui/bg.css',
  './games/cleopatra-mines/src/state.js',
  './games/cleopatra-mines/integration/events.js',
  './games/cleopatra-mines/integration/adapter.js',
  './games/cleopatra-mines/ui/layout.js',
  './games/cleopatra-mines/src/game.js',
  './games/cleopatra-mines/src/main.js',
  './games/cosmic-plinko/index.html',
  './games/craps-pass-line/index.html',
  './games/craps-pass-line/ui/assets.css',
  './games/craps-pass-line/ui/style.css',
  './games/craps-pass-line/ui/bg.css',
  './games/craps-pass-line/src/state.js',
  './games/craps-pass-line/src/game.js',
  './games/craps-pass-line/integration/events.js',
  './games/craps-pass-line/integration/adapter.js',
  './games/craps-pass-line/ui/layout.js',
  './games/craps-pass-line/src/main.js',
  './games/golden-boot/index.html',
  './games/golden-boot/ui/assets.css',
  './games/golden-boot/ui/style.css',
  './games/golden-boot/src/game.js',
  './games/golden-boot/src/state.js',
  './games/golden-boot/ui/layout.js',
  './games/golden-boot/integration/events.js',
  './games/golden-boot/integration/adapter.js',
  './games/golden-boot/src/main.js',
  './games/lilliputian-island/index.html',
  './games/lilliputian-island/ui/assets.css',
  './games/lilliputian-island/ui/bg.css',
  './games/lilliputian-island/ui/style.css',
  './games/lilliputian-island/src/state.js',
  './games/lilliputian-island/integration/events.js',
  './games/lilliputian-island/integration/adapter.js',
  './games/lilliputian-island/ui/layout.js',
  './games/lilliputian-island/src/game.js',
  './games/lilliputian-island/src/main.js',
  './games/midnight-vault-scratch/index.html',
  './games/ocean-hunt-x/index.html',
  './games/space-battle-x/index.html',
  './games/supergold-bingo/index.html'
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
