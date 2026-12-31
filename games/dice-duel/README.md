# Dice Duel

Casino arcade dice: slide the target, pick UNDER or OVER, roll 0.01-100.00.
Multiplier = 98 / win-chance%, RTP 98% (2% house edge), see math/model.json.
Home returns to https://greenpills12.github.io/Casi/

## Identity

Stable ID `dice-duel`, title Dice Duel, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/dice-duel/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
