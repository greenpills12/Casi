# Chicken Road
Casino arcade: hop the chicken across 20 traffic lanes. Each lane raises the
multiplier; cash out anytime or risk a car crash. Difficulty sets the safe
chance per lane (Easy 96% / Medium 90% / Hard 80% / Extreme 75%).
Multiplier after n lanes = 97% / safe^n (floored to 2dp), so RTP is 97%
at every cash-out point. Local/demo coins only.

## Identity

Stable ID `chicken-road`, title Chicken Road, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/chicken-road/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
