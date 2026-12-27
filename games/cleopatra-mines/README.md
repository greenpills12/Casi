# Cleopatra Mines

## Identity
- id: `cleopatra-mines`, version 1.0.0, category Instant, landscape.
- Egyptian 5x5 mines game for the Casi lobby. Local/demo: local coins,
  client-side board, no server authority.

## Run locally
Serve the repo root and open `games/cleopatra-mines/`:
`python3 -m http.server` then visit the path above.

## Round walkthrough
Pick bet + scarab mines (1, 2, 3, 5, 7, 10 or 15), press PLAY (bet
deducted). Uncover tiles: Sphinx grows the multiplier/prize, Scarab
Mine loses the accumulated prize and ends the round. PLAY becomes a
red CASH OUT button showing the current prize after the first safe
pick. Remaining picks counts down; finding every Sphinx auto-collects
the maximum win. Balance starts at 1,000, persists, refills at 0.

## Dependencies
None. Generated art embedded as WebP data URIs in `ui/assets.css` /
`ui/bg.css`; WebAudio synth sound; no libraries, no network.

## Test
`node tests/round.test.js && node tests/integration.test.js` and the
repo validator `python3 tools/validate-packages.py`. Browser checks:
Playwright WebKit, audio stubbed, forced boards via
`window.__cleoForcedMines`.

## Release
Local build shown to the owner first; push only on his word. Lobby
tile/icon PNGs are BLOCKED on the UTF-8 snapshot push route (see
`lobby/README.md`).
