# Blackjack 21

Casino blackjack: 6-deck shoe, dealer stands on all 17s, blackjack pays 3:2,
double any first two (incl. after split), split pairs to 4 hands, insurance 2:1,
late surrender. RTP approx 99.6% with basic strategy. Local demo coins.

Home button returns to https://greenpills12.github.io/Casi/

## Identity

Stable ID `blackjack-21`, title Blackjack 21, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/blackjack-21/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
