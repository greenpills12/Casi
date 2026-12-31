# Andar Bahar
Indian casino classic. Joker card opens, cards dealt alternately starting with
ANDAR until a rank matches the joker — that side wins.
Andar pays 1.90x (51.50% win, RTP 97.9%), Bahar pays 2.00x (48.50%, RTP 97.0%).
Side bets (stake 25% of main bet): First Card Match 16x, Quick Match within 5 cards 3.5x.
Home button goes to https://greenpills12.github.io/Casi/

## Identity

Stable ID `andar-bahar`, title Andar Bahar, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/andar-bahar/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
