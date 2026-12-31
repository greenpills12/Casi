# Wheel Fortune
Casino money wheel. 20 glossy segments, multipliers 0x-100x JACKPOT.
Segments equal size but not equal chance; exact probabilities in math/model.json and in-game help. RTP 94% exact.
Home: https://greenpills12.github.io/Casi/ · Green coin amounts · Luckiest Guy + Baloo 2 bundled.

## Identity

Stable ID `wheel-fortune`, title Wheel Fortune, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/wheel-fortune/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
