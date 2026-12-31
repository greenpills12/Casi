# Kim Jong Wung

Playful satirical red/gold parade slot for Casi. Original generated caricature art; no copied photos.

- 5x3 reels, 20 paylines, line pays x line bet (total bet / 20).
- WILD rocket substitutes for all except SCATTER; pure wild run pays.
- 3+ SCATTER launch buttons anywhere: scatter pay 2x/10x/50x total bet + 10 free spins, retrigger +10.
- Rocket Launch: each free spin may launch a rocket revealing x2/x3/x5/x10 on that spin's line wins.
- Bets 20-1000, autoplay 25 with stop, turbo, settings, refill, home to Casi lobby, green coin amounts.
- Simulated RTP approx 93% (see math/model.json). Local demo coins, no real money.
- All art/fonts embedded as text data URIs; no binary files in the repo.

## Identity

Stable ID `kim-jong-wung`, title Kim Jong Wung, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/kim-jong-wung/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
