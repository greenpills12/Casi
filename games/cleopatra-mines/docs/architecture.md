# Architecture

- `src/state.js` — pure round logic + math, shared by page and node
  tests (`window.CleopatraMines` / `module.exports`).
- `src/main.js` — DOM rendering, tile reveal animation, synth sound,
  balance persistence (localStorage), forced-board test hook.
- `src/game.js` — reveal coordinator (duplicate submissions refused).
- `ui/style.css` — layout/materials; `ui/assets.css` + `ui/bg.css` —
  embedded generated art; `ui/layout.js` — portrait/short flags.
- `integration/adapter.js` — honest local-demo adapter; `requestRound`
  rejects `unsupported`, `exitToLobby` is the one real platform action.
