# Dragon Tiger
Bet Dragon, Tiger or Tie. One card each, higher wins (Ace low, King high).
Dragon/Tiger pay 1:1 and lose half on a tie (RTP 96.15%). Tie pays 11:1 (RTP 92.31%).
Infinite shoe, local/demo coins. Home: https://greenpills12.github.io/Casi/

## Identity

Stable ID `dragon-tiger`, title Dragon Tiger, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/dragon-tiger/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
