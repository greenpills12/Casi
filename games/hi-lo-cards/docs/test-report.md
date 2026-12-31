# Hi-Lo Cards — test report

| Field | Evidence |
|---|---|
| Build | hi-lo-cards 1.0.0, structure migration 2026-12-31 |
| Environment | Node tests + landscape screenshots 918×426 / 800×360 |
| Coverage | tests/round.test.js, tests/integration.test.js, tests/unit, tests/functional, tests/integration, tests/mathematical, tests/performance, tests/visual |
| Economics | See math/model.json (RTP 97% expected value per guess (3% house edge per guess): pWin*factor + pEqual = 0.97 exactly for every card and direction) |
| Decision | Release when all tests pass and Ritik's phone check is clean |
