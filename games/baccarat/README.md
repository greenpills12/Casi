# Baccarat

## Identity
- id: `baccarat`, version 1.0.0, category Table, landscape.
- Punto Banco baccarat for the Casi lobby. Local/demo: local coins,
  client-side shoe, no server authority.

## Run locally
Serve the repo root and open `games/baccarat/`:
`python3 -m http.server` then visit the path above. A single-file
playable bundle is also produced for owner review.

## Round walkthrough
Pick a chip, tap PLAYER / TIE / BANKER (and optional P PAIR / B PAIR
side bets), press DEAL. Cards deal P,B,P,B with exact third-card
tableau; naturals 8/9 stand. Player pays 1:1, Banker 1:1 minus 5%
commission, Tie 8:1, pairs 11:1; ties push Player/Banker bets.
Big Road + Bead Plate track history (persisted). Balance starts at
1,000, persists, refills at 0. CLEAR removes bets, REBET repeats them.

## Dependencies
None. Generated art embedded as WebP data URIs in `ui/assets.css` /
`ui/bg.css`; WebAudio synth sound; no libraries, no network.

## Test
`node tests/round.test.js && node tests/integration.test.js` and the
repo validator `python3 tools/validate-packages.py`. Browser checks:
Playwright WebKit, audio stubbed, forced hands via
`window.__bacForcedCards`.

## Release
Local build shown to the owner first; push only on his word. Lobby
tile/icon PNGs are BLOCKED on the UTF-8 snapshot push route (see
`lobby/README.md`).
