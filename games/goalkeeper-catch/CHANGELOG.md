# Changelog

## 1.0.0 — 2026-12-26
- Packaged the standalone Goalkeeper Catch 3D single-file game
  (Three.js + inlined Sculta GLBs) as a Casi package: manifest,
  extracted pure shot logic in `src/state.js`, adapter/events,
  config/math, node tests, docs.
- Added a LOBBY back button (top-left, navigates to `../../`) to
  `index.html`; gameplay bundle otherwise unchanged.
- Not pushed; owner review first. Lobby integration pending.
