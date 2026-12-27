# Changelog — Craps Pass Line

## 1.4.0 — 2026-12-26

- Dice are pure 2D now (owner: 3D was hard to see): big glossy red
  rounded squares with white pips and a Ludo-style roll — faces
  cycle fast then slow, dice hop with a wobble and shadow squash,
  second die staggered, settle bounce lands exactly on the faces
  logic rolled. ~0.85s, respects prefers-reduced-motion.
- Removed the vendored @3d-dice/dice-box-threejs library (697 KB)
  and the canvas 3D cube fallback; no WebGL anywhere. Logic
  (src/state.js) unchanged. Lobby SW cache v26.

## 1.3.1 — 2026-12-26

- Visual fixes from user screenshot review: result text centered in
  the ribbon band with readable white/gold contrast (was sitting low
  over the ribbon flourish, pink on losses); point number boxes
  shrunk and tightened to design proportions with a styled POINT
  label; dice zone reshaped so the library camera keeps cubes square
  and glossy kept clear of the PASS LINE ribbon lettering. Logic and dice
  library unchanged. Lobby SW cache v25.

## 1.3.0 — 2026-12-26

- UI rebuilt from transparent cutout assets: generated art cut out
  with alpha (buttons, balance/bet/win pills, chips, ON/OFF pucks,
  point boxes, title, PASS LINE ribbon, ROLL button) embedded
  compressed in ui/assets.css (~463 KB CSS, WebP data URIs) over the
  felt BG. Live amounts overlaid on pill art; selected chip glows,
  active point glows, puck swaps ON/OFF over the point. Logic and
  dice library unchanged. Lobby SW cache v24.

## 1.2.0 — 2026-12-26

- Dice swapped to open-source @3d-dice/dice-box-threejs 0.0.12 (MIT),
  vendored in custom/dice/ (697 KB bundle + LICENSE, no CDN, offline
  precached). Predetermined pip notation: logic decides faces,
  physics only animates landing on them. Canvas cubes remain as
  fallback on load/WebGL failure or hang.
- Generated felt-table background art embedded in ui/bg.css
  (~36 KB WebP data URI, cropped to exclude baked lettering);
  win-pop + ROLL pulse polish. Lobby SW cache v23.

## 1.1.0 — 2026-12-26

- UI rebuilt to the approved design: emerald felt table with gold trim,
  gold serif title, balance pill, POINT row with ON/OFF puck riding the
  active point, glossy red dice, gold PASS LINE arc, colored chip row,
  BET/WIN pills and gold ROLL button. Dice are real 3D cubes
  (canvas-projected, six pip faces, opposites sum to 7) that tumble
  two full turns and land on the rolled faces. Logic unchanged
  (src/state.js).
- Lobby service worker cache bumped to v22.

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
