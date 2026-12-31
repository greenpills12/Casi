# Tower Climb

Casino arcade climb game. Pick a safe tile on each of 8 castle floors,
dodge the traps, watch the multiplier rise, cash out anytime — or reach
the treasure at the top.

## Difficulties

| Mode | Tiles | Traps | Safe/floor | Top multiplier |
|---|---|---|---|---|
| Easy | 4 | 1 | 75% | 9.69× |
| Normal | 3 | 1 | 66.7% | 24.86× |
| Hard | 2 | 1 | 50% | 248.32× |
| Extreme | 3 | 2 | 33.3% | 6,364.17× |

## Math

Multiplier after clearing k floors = `0.97 × (tiles / safe)^k`.
Survival probability to floor k = `(safe / tiles)^k`, so the expected
return at **every** cash-out point is exactly **97% RTP**. Payouts are
floored to whole coins. Top floor pays automatically. See
`math/model.json`.

## Run / test

Open `index.html` (landscape). Tests: `node tests/round.test.js` and
`node tests/integration.test.js`. Art is generated and embedded as
data-URI WebP in `ui/assets.css` (no binary files); fonts are bundled
Luckiest Guy + Baloo 2 in `ui/type.css`. Home button goes to
https://greenpills12.github.io/Casi/ and amounts use Ritik's green coin.
