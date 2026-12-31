# Roulette Royal
European single-zero roulette. Betting board: straight numbers, dozens, columns,
red/black, even/odd, 1-18/19-36. Chips 5/10/25/50/100, clear + rebet, spinning
wheel with ball animation, history, green coin amounts, home to Casi lobby.
RTP 97.3% (36/37) on every bet; payouts 35:1 / 2:1 / 1:1. Local demo coins.

## Identity

Stable ID `roulette-royal`, title Roulette Royal, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/roulette-royal/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
