# Medusa

Greek temple slot: emerald, gold and marble, Medusa with living snake hair.
5x3 reels, 20 paylines, WILD snake medallion, SCATTER stone eye.
3+ scatters = 10 free spins (retrigger +10) with **Stone Turn**: every free
spin Medusa's gaze turns 1-3 random symbols to stone WILDs.
RTP ≈ 94.9% simulated (see math/model.json). Local demo coins, no real money.
Home button returns to https://greenpills12.github.io/Casi/
All art generated and embedded as data URIs; no binary files in this folder.
Tests: `node tests/round.test.js && node tests/integration.test.js`

## Identity

Stable ID `medusa`, title Medusa, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/medusa/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
