# Assets — Craps Pass Line

- Background: generated felt-table artwork (emerald felt, gold rail,
  filigree), created for Casi 2026-12-26, cropped above its baked
  PASS LINE lettering so the live SVG arc renders that text. Embedded
  compressed (1280x432 WebP, ~36 KB) as a base64 data URI in
  `ui/bg.css` because binary files cannot travel the UTF-8 snapshot
  push route. No baked controls/text in the shipped crop.
- Dice library: `@3d-dice/dice-box-threejs` 0.0.12 (MIT, Copyright
  (c) 2022 3D Dice), vendored in `custom/dice/` with its LICENSE.
  Includes Three.js (MIT, Copyright 2010-2022 Three.js Authors) and
  Cannon-ES. Attribution also in `custom/README.md`.
- Everything else is drawn in code: CSS panels/chips, inline SVG
  PASS LINE arc, canvas fallback dice. No third-party fonts.
- Loading: `ui/bg.css` + `custom/dice/dice-box-threejs.es.js` are
  precached by the lobby service worker for offline play.
