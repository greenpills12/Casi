# Keno Gold

Casino arcade keno for Casi. Pick 1-10 numbers from 80 (or Quick Pick 10),
20 gold balls are drawn with animation, hits glow green, pays follow the
paytable in `math/model.json` (multipliers are gross return x total bet).

- Exact RTP 93.63%-95.09% depending on pick count (hypergeometric, documented).
- Balance/bet/win use Ritik's green coin. Home button -> Casi lobby.
- Bundled Bungee + Baloo 2 fonts, generated gold/emerald/purple art embedded
  as data URIs. No binary files, no CDN.
- Tests: `node tests/round.test.js && node tests/integration.test.js`

## Identity

Stable ID `keno-gold`, title Keno Gold, version 1.0.0, owner Ritik.

## Run locally

Serve the repo root statically and open `games/keno-gold/` in landscape; or open https://greenpills12.github.io/Casi/ and tap the tile. First screen: the game, landscape full-screen.

## Round walkthrough

Input -> src/state.js outcome -> shared casi-control adjustment if /admin enabled (default OFF, fair) -> display once -> shared wallet sync.

## Dependencies

Shared `shared/casi-control.js` + `shared/casi-music.js`; no other game's private files; see docs/dependencies.md.

## Test

`node tests/round.test.js && node tests/integration.test.js` plus tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual; `node math/validation.js`.

## Release

Pushed to main via GitHub snapshot batches; previous stable = prior main commit; rollback = restore that commit's files. See CHANGELOG.md.
