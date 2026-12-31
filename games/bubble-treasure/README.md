# Bubble Treasure
Arcade bubble shooter. Aim the golden cannon, match 3+ treasure bubbles to pop, drop floating clusters, clear levels.
Rainbow matches any colour, bomb blasts a radius. Free local arcade: entry coins per level, coin prizes for pops, local coins only, no real money.

## Identity

Stable ID `bubble-treasure`, title Bubble Treasure, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/bubble-treasure/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
