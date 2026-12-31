# Vegas Meteor

Las Vegas purple-night slot: 5x4, 40 paylines, fireball cash symbols, 6+ fireballs Hold & Win respins with MEGA/MAJOR/MINOR/MINI jackpots scaled to bet, random Meteor Shower, Hot Zone multiplier, FireSpark counter prize. Home -> https://greenpills12.github.io/Casi/. Green coin amounts. Simulated RTP ~93.2% (see math/model.json). Local demo coins.

## Identity

Stable ID `vegas-meteor`, title Vegas Meteor, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/vegas-meteor/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
