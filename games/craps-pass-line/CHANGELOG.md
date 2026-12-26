# Changelog — Craps Pass Line

## 1.0.0 — 2026-12-26

- First release. Pass-line craps: come-out naturals/craps/point,
  point phase with ON/OFF puck, 1:1 payout, chips 5–100, starting
  balance 1,000 local coins (persisted in localStorage, refill at 0).
- Packaged to the Zoya7 Game Package Standard v1.0 from day one:
  pure logic in `src/state.js` shared by page and node tests.
- Known BLOCKED: `lobby/tile.png` + `lobby/icon.png` (binary artwork
  cannot travel the UTF-8 snapshot push route; lobby card art is
  inline SVG in the repo-root `index.html`).
- Rollback: revert the adding merge; package is additive.
