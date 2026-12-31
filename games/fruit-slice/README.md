# Fruit Slice

Swipe-slicing arcade game for Casi. Fruits launch in arcs for a 60-second
run; slice with mouse/touch blade trail, chain 3+ fruit combos, dodge bombs,
grab the golden fruit for 50 points + 5 seconds. Missed fruit or a bomb
costs one of 3 lives.

- Entry: 20 demo coins. Prize: floor(score / 20) coins. Free +1,000 refill
  by tapping balance. Skill-based, no RTP, no real money.
- Home button (top-left) returns to https://greenpills12.github.io/Casi/
- Generated glossy fruit/bamboo art embedded as data URIs (no binary files,
  no CDN). Bundled Luckiest Guy + Baloo 2 fonts.
- Tests: `node tests/round.test.js && node tests/integration.test.js`

## Identity

Stable ID `fruit-slice`, title Fruit Slice, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/fruit-slice/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
