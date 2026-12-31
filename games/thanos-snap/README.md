# Thanos Snap

Cosmic titan slot: collect all 6 gem stones into the golden gauntlet.
Each gem found is celebrated; collecting all 6 triggers the SNAP top
prize (10x bet) with a full-screen dust celebration, then the gauntlet
empties. 5x3, 20 paylines, wild, scatter free spins. Local demo coins.
Home: https://greenpills12.github.io/Casi/

## Identity

Stable ID `thanos-snap`, title Thanos Snap, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/thanos-snap/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
