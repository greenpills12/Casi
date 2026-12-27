# Architecture

Honest shape: a pre-bundled monolith plus extracted testable logic.

- `index.html` — the whole game: Three.js + six base64 GLBs inlined
  (~1.26 MB), built from the original `src/app.js` +
  `index-template.html`. It loads no package files. Only packaging
  change: a LOBBY back button (`../../`) + its CSS rule.
- `src/state.js` — pure shot logic extracted from the bundle (corners,
  0.72 save probability, dive side, score), shared by node tests.
  The bundle does NOT import it; constants mirror exactly — keep in
  sync if either changes. `src/main.js` just re-exports it.
- `src/game.js` — shot coordinator mirroring the bundle's in-flight
  guard; `ui/layout.js` mirrors the sibling layout helper;
  `ui/style.css` is the template CSS extracted for reference (live
  copy inlined in `index.html`).
- `custom/*.sculta` — Sculta text sources for the inlined GLBs.
- `integration/` — honest local-demo adapter; `requestRound` refuses.
