# Cosmic Plinko

## Identity
- ID: `cosmic-plinko` · Title: Cosmic Plinko · Version: 1.0.0 · Category: Arcade
- Owner / support contact: not recorded in this repo (no invented contact).
- Mode: local/demo inside the Casi lobby. No server, no real-money balance.

## Run locally
- Prerequisite: any static file server (e.g. Python 3).
- From the repo root: `python3 -m http.server 8000`
- Open `http://localhost:8000/games/cosmic-plinko/` — expected first screen: the
  Cosmic Plinko game in landscape layout, ready to play with its local
  demo balance.

## Round walkthrough
Player sets a DC bet (0.10-100) and presses DROP; the ball falls through the peg pyramid and pays the multiplier of the slot it lands in, credited locally in index.html.
There is no adapter/server leg today: input, outcome, payout and balance
all happen inside `index.html`. `integration/adapter.js` documents that
honestly and refuses platform round requests.

## Dependencies
- Renderer: PixiJS (CDN) + embedded base64 art.
- External services: none for gameplay (CDN font/renderer where noted).
- Custom extensions: none (`custom/README.md`).

## Test
- `node games/cosmic-plinko/tests/round.test.js`
- `node games/cosmic-plinko/tests/integration.test.js`
- `python3 tools/validate-packages.py`
- No test account needed; expected result: PASS lines and validator exit 0
  apart from the recorded lobby-artwork blocker.

## Release
- Source commit before this package layer: `4d72eeb4541b81ed24089a3a26c3c6c385702cbd`.
- Deployed version: GitHub Pages from `main`
  (https://greenpills12.github.io/Casi/games/cosmic-plinko/).
- Previous stable version: the single-`index.html` package at the commit
  above. Rollback: revert the package-standard commit; gameplay files are
  untouched by it.
