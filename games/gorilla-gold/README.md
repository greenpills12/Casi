# Gorilla Gold

Jungle gorilla slot for Casi. 5x4 reels, 40 paylines, banana cash
symbols, Hold & Win respins with Mini/Minor/Major/Grand jackpots
scaled to bet. Landscape mobile, local demo coins, no real money.

- Logic: `src/state.js` (shared page + node tests)
- Math: `math/model.json` (simulated RTP ~92.9%)
- Tests: `node tests/round.test.js && node tests/integration.test.js`
- Home: https://greenpills12.github.io/Casi/

## Identity

Stable ID `gorilla-gold`, title Gorilla Gold, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/gorilla-gold/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
