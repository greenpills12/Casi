# Penalty Cashout

Casino arcade penalty streak game. Pick a corner, beat the keeper, multiplier grows each goal, cash out anytime. Saved = streak lost.

Math: zone goal chance p, step multiplier 0.97/p, RTP 97% at any cashout point. Max streak 10 (auto-cash). Local demo coins, home -> https://greenpills12.github.io/Casi/

## Identity

Stable ID `penalty-cashout`, title Penalty Cashout, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/penalty-cashout/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
