# Neon Brick Breaker — architecture

Entry `index.html` (landscape full-screen shell) loads `src/main.js`;
`src/state.js` owns local state/math, `src/game.js` is the round surface,
`ui/style.css` + embedded theme art own appearance, `integration/adapter.js`
is the only platform entry point. Shared: `shared/casi-control.js`
(wallet + /admin RTP controller, default OFF·Fair) and
`shared/casi-music.js` (theme background music). One round: input →
state.js outcome → admin adjustment if enabled → display once → wallet sync.
