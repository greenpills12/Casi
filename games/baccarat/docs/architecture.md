# Architecture

- `src/state.js` — pure Punto Banco logic (tableau, payouts, roads),
  shared by page and node tests. Deterministic forced-card hook.
- `src/main.js` — rendering, sequential deal animation, roads, sound.
- `src/game.js` — round coordinator (one deal animation at a time).
- `ui/style.css` + `ui/assets.css` + `ui/bg.css` — layout, cutout art,
  generated background. `ui/layout.js` flags portrait/short viewports.
- `integration/` — honest local-demo adapter; `requestRound` refuses.
