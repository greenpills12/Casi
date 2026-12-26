# Angry Bulls

## Identity
- ID: `angry-bulls` · Title: Angry Bulls · Version: 1.0.0 · Category: Slots
- Owner / support contact: not recorded in this repo (no invented contact).
- Mode: local/demo inside the Casi lobby. No server, no real-money balance.

## Run locally
- Prerequisite: any static file server (e.g. Python 3).
- From the repo root: `python3 -m http.server 8000`
- Open `http://localhost:8000/games/angry-bulls/` — expected first screen: the
  Angry Bulls game in landscape layout, ready to play with its local
  demo balance.

## Round walkthrough
Player sets bet and presses SPIN; the 5x3 reels (243 ways) settle locally in index.html, WILD substitutes, and any win is credited to the local balance.
There is no adapter/server leg today: input, outcome, payout and balance
all happen inside `index.html`. `integration/adapter.js` documents that
honestly and refuses platform round requests.

## Dependencies
- Renderer: PixiJS (CDN) + embedded base64 art.
- External services: none for gameplay (CDN font/renderer where noted).
- Custom extensions: none (`custom/README.md`).

## Test
- `node games/angry-bulls/tests/round.test.js`
- `node games/angry-bulls/tests/integration.test.js`
- `python3 tools/validate-packages.py`
- No test account needed; expected result: PASS lines and validator exit 0
  apart from the recorded lobby-artwork blocker.

## Release
- Source commit before this package layer: `4d72eeb4541b81ed24089a3a26c3c6c385702cbd`.
- Deployed version: GitHub Pages from `main`
  (https://greenpills12.github.io/Casi/games/angry-bulls/).
- Previous stable version: the single-`index.html` package at the commit
  above. Rollback: revert the package-standard commit; gameplay files are
  untouched by it.
