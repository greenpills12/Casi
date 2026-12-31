# Hi-Lo Cards

Casino arcade: guess whether the next card is higher or lower.
Ace high, equal rank pushes. Exact remaining-deck odds shown on both
buttons; multiplier step (0.97 - pEqual)/pWin gives 97% RTP per guess.
3 skips per round, cash out anytime, max multiplier x1000.
Home button goes to https://greenpills12.github.io/Casi/

## Identity

Stable ID `hi-lo-cards`, title Hi-Lo Cards, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/hi-lo-cards/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
