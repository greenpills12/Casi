# Architecture — Craps Pass Line

Unlike the older Casi monoliths, this game was built package-first:
`index.html` is a shell that loads `ui/assets.css` (transparent
cutout UI art as WebP data URIs), `ui/style.css`, `ui/bg.css` and
the JS modules. Cutout art is the actual controls; live amounts are
overlaid text.

- `src/state.js` — pure pass-line logic (createGame/setBet/roll).
  The SAME module runs in the page (`window.CrapsPassLine`) and in
  node tests (`module.exports`). This is the math authority, and it
  is local/demo: dice are client-side `Math.random`, balance is local
  coins persisted in localStorage.
- `src/game.js` — roll coordinator; refuses duplicate rolls while the
  dice animate.
- `src/main.js` — DOM wiring and rendering only; no rules live here.
- `ui/style.css`, `ui/layout.js` — felt-table theme, portrait/short
  flags for restacking.
- `integration/adapter.js` — only platform entry point. No server,
  no bridge: `requestRound()` rejects `unsupported`, `exitToLobby()`
  navigates to the lobby. `integration/events.js` validates payloads.

One round end to end: ROLL tap → coordinator locks → logic picks
faces → open-source physics dice (custom/dice, predetermined
notation) tumble and land on those faces (canvas cubes if the
library/WebGL is unavailable) → `state.roll()` deducts (come-out
only), evaluates natural/craps/point/point-win/seven-out/neutral,
settles 1:1 exactly once (settled-round guard) → main.js re-renders
banner, puck, numbers, history, balance → coordinator unlocks.
