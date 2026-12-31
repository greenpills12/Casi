# Neon Brick Breaker
Landscape arcade breakout: touch/mouse paddle, ball physics, 5 neon levels, wide/multiball/laser/life powerups, lives, combo score.
Free score mode pays 1 coin per 100 points. Optional entry 20/50 pays 2x entry plus score coins if the level is cleared before lives end; entry is lost on game over. Skill game, no RTP claim.
Home: https://greenpills12.github.io/Casi/

## Identity

Stable ID `neon-brick-breaker`, title Neon Brick Breaker, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/neon-brick-breaker/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
