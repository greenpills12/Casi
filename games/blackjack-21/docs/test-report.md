# Blackjack 21 — test report

| Field | Evidence |
|---|---|
| Build | blackjack-21 1.0.0, structure migration 2026-12-31 |
| Environment | Node tests + landscape screenshots 918×426 / 800×360 |
| Coverage | tests/round.test.js, tests/integration.test.js, tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual |
| Economics | See math/model.json (RTP approx 99.6% with perfect basic strategy (house edge approx 0.4%) under these rules; worse play lowers RTP. Insurance is a separate side bet with its own house edge and is not counted in main-game RTP.) |
| Decision | Release when all tests pass and Ritik's phone check is clean |
