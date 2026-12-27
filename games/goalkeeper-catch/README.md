# Goalkeeper Catch

## Identity
- id: `goalkeeper-catch`, version 1.0.0, category Arcade, landscape.
- Casual 3D catch game for the Casi lobby: a boy goalkeeper dives at
  shots fired into the four corners. No wagering, no coins
  (`currencies: []`), no server authority — local/demo only.

## Run locally
Serve the repo root and open `games/goalkeeper-catch/`:
`python3 -m http.server` then visit the path above. `index.html` is a
self-contained single file (Three.js + GLB models inlined as base64),
so it also runs standalone.

## Round walkthrough
Press SHOOT (one auto-shot fires shortly after load). The ball flies
to a random corner; the keeper saves ~72% of shots by diving the
right way, otherwise it is a GOAL and the net ripples. Score pill
tracks SAVES vs GOALS for the session (not persisted). Drag to orbit,
scroll/pinch to zoom. The LOBBY button (top-left) returns to `../../`.

## Dependencies
None at runtime. Three.js and six Sculta-modeled GLBs (boy, arms,
ball, goal, pitch) are inlined into `index.html`; no network, no
audio. Sculta text sources are kept in `custom/`.

## Test
`node tests/round.test.js && node tests/integration.test.js` and the
repo validator `python3 tools/validate-packages.py`. Browser check:
Playwright WebKit (pinned webkit-2359, audio stubbed), SHOOT click,
zero console errors.

## Release
Local build shown to the owner first; push only on his word. Lobby
tile/icon PNGs are BLOCKED on the UTF-8 snapshot push route (see
`lobby/README.md`). Lobby `index.html`/`sw.js` integration is done
separately by the parent, not in this package.
