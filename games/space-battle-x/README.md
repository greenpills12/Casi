# Space Battle X

## Identity
- ID: `space-battle-x` · Title: Space Battle X · Version: 1.0.0 · Category: Shooters
- Owner / support contact: not recorded in this repo (no invented contact).
- Mode: local/demo inside the Casi lobby. No server, no real-money balance.

## Run locally
- Prerequisite: any static file server (e.g. Python 3).
- From the repo root: `python3 -m http.server 8000`
- Open `http://localhost:8000/games/space-battle-x/` — expected first screen: the
  Space Battle X game in landscape layout, ready to play with its local
  demo balance.

## Round walkthrough
Player sets bet amount and risk tier (Safe 1.20x / Normal 1.90x / Hard 3.80x / Insane 7.50x / Legend 15.00x), presses BET & PLAY, flies the ship through waves; payout follows the wave/risk result computed locally in index.html.
There is no adapter/server leg today: input, outcome, payout and balance
all happen inside `index.html`. `integration/adapter.js` documents that
honestly and refuses platform round requests.

## Dependencies
- Renderer: PixiJS (CDN) + embedded base64 art.
- External services: none for gameplay (CDN font/renderer where noted).
- Custom extensions: none (`custom/README.md`).

## Test
- `node games/space-battle-x/tests/round.test.js`
- `node games/space-battle-x/tests/integration.test.js`
- `python3 tools/validate-packages.py`
- No test account needed; expected result: PASS lines and validator exit 0
  apart from the recorded lobby-artwork blocker.

## Release
- Source commit before this package layer: `4d72eeb4541b81ed24089a3a26c3c6c385702cbd`.
- Deployed version: GitHub Pages from `main`
  (https://greenpills12.github.io/Casi/games/space-battle-x/).
- Previous stable version: the single-`index.html` package at the commit
  above. Rollback: revert the package-standard commit; gameplay files are
  untouched by it.
