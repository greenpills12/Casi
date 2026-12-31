# Keno Gold

Casino arcade keno for Casi. Pick 1-10 numbers from 80 (or Quick Pick 10),
20 gold balls are drawn with animation, hits glow green, pays follow the
paytable in `math/model.json` (multipliers are gross return x total bet).

- Exact RTP 93.63%-95.09% depending on pick count (hypergeometric, documented).
- Balance/bet/win use Ritik's green coin. Home button -> Casi lobby.
- Bundled Bungee + Baloo 2 fonts, generated gold/emerald/purple art embedded
  as data URIs. No binary files, no CDN.
- Tests: `node tests/round.test.js && node tests/integration.test.js`
