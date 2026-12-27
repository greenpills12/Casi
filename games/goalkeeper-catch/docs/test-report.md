# Test report — 1.0.0 (2026-12-26)

- Node: `tests/round.test.js` 20 assertions PASS, `tests/integration.test.js` 17 assertions PASS —
  see counts in the packaging report (corner pick, 0.72 save
  boundary, dive side, score, seeded 20k-shot save/corner rates,
  adapter/events/coordinator/layout, manifest + bundle checks).
- Validator: `python3 tools/validate-packages.py` — PASS apart from
  BLOCKED lobby PNGs (this package included).
- Browser: Playwright WebKit (pinned webkit-2359, audio stubbed),
  served from repo root, `/games/goalkeeper-catch/` loaded, SHOOT
  clicked, score/banner advanced, zero console errors; screenshot
  read visually (`your_files/casi-lobby-art/goalkeeper-catch-check.png`).
- Lobby tile/icon PNGs: BLOCKED (binary artwork, UTF-8 push route).
- Not pushed; owner review first. Lobby integration by parent.
