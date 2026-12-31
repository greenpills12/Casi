# Glam Queens

5x3 glam slot, 20 paylines. Queen oval portrait pays most; lipstick, pepper spray,
glam gun, perfume, heel, handbag, diamond ring, nail polish, sunglasses.
WILD crown substitutes for all except the rose SCATTER. 3+ roses pay 2x/10x/50x
total bet and award 10 free spins; in free spins a WILD on reel 3 expands to fill
the reel, each winning free spin raises the multiplier +1x, retrigger +10.

Bets 10-500 (default 20), start balance 1,000 local demo coins, AUTO 25, TURBO,
settings (sound/turbo), refill, home to the Casi lobby. RTP ~94% simulated (target ~94.4%)
(see math/model.json). Local/demo only: no server, outcomes in src/state.js,
all art embedded as data URIs in ui/assets.css (no binary files in repo).

Run: open index.html. Tests: `node tests/round.test.js && node tests/integration.test.js`.
QA states: `?help=1`, `?settings=1`, `?win=1`.

## Identity

Stable ID `glam-queens`, title Glam Queens, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/glam-queens/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
