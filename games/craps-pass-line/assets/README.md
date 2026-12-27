# Assets — Craps Pass Line

- Background: generated felt-table artwork (emerald felt, gold rail,
  filigree), created for Casi 2026-12-26, cropped above its baked
  PASS LINE lettering so the live SVG arc renders that text. Embedded
  compressed (1280x432 WebP, ~36 KB) as a base64 data URI in
  `ui/bg.css` because binary files cannot travel the UTF-8 snapshot
  push route. No baked controls/text in the shipped crop.
- Dice: pure 2D, drawn in CSS (glossy red faces, white pips) —
  no image or library assets. The vendored 3D dice library shipped
  in v1.2.0–v1.3.1 was removed in v1.4.0.
- UI cutouts: generated casino UI art (buttons, pills, chips,
  pucks, point boxes, title, ribbons, ROLL button) created for Casi
  2026-12-26, cut out with transparency from keying-background sprite
  sheets, resized ~2-3x display size and embedded as WebP data URIs
  in `ui/assets.css` (~463 KB) because binary files cannot travel
  the UTF-8 snapshot push. Live amounts are overlaid text; no baked
  numbers ship. Dice-pair/die cutouts are reference only — live dice
  are the CSS 2D faces. No third-party fonts.
- Loading: `ui/bg.css` + `ui/assets.css` are precached by the lobby
  service worker for offline play.
