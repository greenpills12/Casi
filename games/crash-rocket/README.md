# Crash Rocket

Original aviator-style multiplier crash game in a deep-space neon theme: place a bet, launch the rocket, watch the multiplier climb along its glowing curve, and cash out before it explodes. Bet stepper 10–500 (default 50), balance 1,000, green-coin amounts, colour-coded history pills of recent crash points, optional auto cash-out target (1.50×–10.00×) and AUTO ×10 autoplay. Home -> https://greenpills12.github.io/Casi/. Local demo coins.

Maths (honest): crash = max(1.00, 0.97/(1−u)) capped at 1000×, u uniform — about 3 in 100 flights crash instantly at 1.00×, and theoretical RTP is 97% (3% house edge) for any cash-out strategy. See math/model.json; simulation-verified in tests/round.test.js.

## Identity

Stable ID `crash-rocket`, title Crash Rocket, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/crash-rocket/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
