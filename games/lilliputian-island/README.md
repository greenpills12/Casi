# Lilliputian Island

## Identity
5x3 video slot, 20 paylines. You are Gulliver, the giant washed up on
Lilliput: tiny king, queen, soldiers, ships, castle, ropes, coins and the
Big/Little-Endian egg. Gulliver is wild; treasure chests are scatter.
Category Slots, landscape, local coins (LOCAL_COINS), local-demo authority.

## Run locally
Serve the repo root and open `games/lilliputian-island/`, or open the
single-file bundle `lilliputian-island-playable.html`. No build step,
no network needed; art is embedded as WebP data URIs.

## Round walkthrough
Pick a bet (+/-), press SPIN: bet deducted, reels stop left to right,
line wins highlight and pay left-to-right multiples of total bet.
3+ treasure chests anywhere pay scatter (2x/10x/50x) and award 10 free
spins: Gulliver expands on reel 3, and each winning free spin ties
another rope (+1x multiplier for the rest of the round, retrigger +10).
AUTO = 25 spins, TURBO = faster reels. Balance/bet persist locally;
refill +1,000 at zero.

## Dependencies
None. Plain HTML/CSS/JS, WebAudio synth sound, generated art embedded.
Math in `math/model.json` (simulated RTP ~94.4%).

## Test
`node tests/round.test.js && node tests/integration.test.js` plus
Playwright WebKit browser self-test with forced grids
(`window.__lilliputian.forceNext`). See `docs/test-report.md`.

## Release
Local build only (2026-12-26), NOT pushed — awaiting user verdict.
Lobby tile/icon PNGs BLOCKED (binary vs UTF-8 snapshot-push route),
see `lobby/README.md`. Not yet registered in the lobby.
