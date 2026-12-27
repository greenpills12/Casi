# Golden Boot
## Identity
Soccer penalty instant game for the Casi lobby. Id `golden-boot`, category Instant, landscape, local-demo coins. Built 2026-12-26 from the user's reference screenshots; not yet pushed or added to the lobby (show-first rule).
## Run locally
Serve the repo root, e.g. `python3 -m http.server 8000` in `~/workspace/casi-repo`, then open `http://127.0.0.1:8000/games/golden-boot/`.
## Round walkthrough
Set bet (MIN/MAX/arrows). Press & hold the ball to aim, release inside a goal quadrant to shoot (release outside cancels, no bet); or click a quadrant and press SHOOT (double-click deselects). Goal grows the prize by the quadrant multiplier; Heat Check shoot again (multiplier +5% per streak level, max 5 goals then automatic cash out) or CASH OUT. A save ends the round and loses the amount riding. Autoplay panel: up to 50 rounds, shots per round, quadrant per shot or Random, stop on profit/loss.
## Dependencies
None. Generated art embedded as WebP data URIs in `ui/assets.css`. Logic in `src/state.js`, UI in `src/main.js` + `ui/style.css`.
## Test
`node tests/round.test.js && node tests/integration.test.js`; browser self-test notes in `docs/test-report.md`.
## Release
Local only pending user approval. Lobby tile/icon PNGs BLOCKED (binary cannot go through snapshot push; see `lobby/README.md`). Lobby registry + service worker integration deliberately not done yet (concurrent Cleopatra Mines work).
