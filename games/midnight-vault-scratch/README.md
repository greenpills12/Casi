# Midnight Vault Scratch

## Identity
- ID: `midnight-vault-scratch` · Title: Midnight Vault Scratch · Version: 1.0.0 · Category: Scratch
- Owner / support contact: not recorded in this repo (no invented contact).
- Mode: local/demo inside the Casi lobby. No server, no real-money balance.

## Run locally
- Prerequisite: any static file server (e.g. Python 3).
- From the repo root: `python3 -m http.server 8000`
- Open `http://localhost:8000/games/midnight-vault-scratch/` — expected first screen: the
  Midnight Vault Scratch game in portrait layout, ready to play with its local
  demo balance.

## Round walkthrough
Player picks an amount ($1-$50), then a ticket brand of that amount, buys from a finite pack, scratches every spot; matches and bonus symbols pay the printed amounts, credited to the local $ balance. Ticket outcome is generated locally in index.html at purchase.
There is no adapter/server leg today: input, outcome, payout and balance
all happen inside `index.html`. `integration/adapter.js` documents that
honestly and refuses platform round requests.

## Dependencies
- Renderer: Canvas/DOM + embedded base64 art (no PixiJS).
- External services: none for gameplay (CDN font/renderer where noted).
- Custom extensions: none (`custom/README.md`).

## Test
- `node games/midnight-vault-scratch/tests/round.test.js`
- `node games/midnight-vault-scratch/tests/integration.test.js`
- `python3 tools/validate-packages.py`
- No test account needed; expected result: PASS lines and validator exit 0
  apart from the recorded lobby-artwork blocker.

## Release
- Source commit before this package layer: `4d72eeb4541b81ed24089a3a26c3c6c385702cbd`.
- Deployed version: GitHub Pages from `main`
  (https://greenpills12.github.io/Casi/games/midnight-vault-scratch/).
- Previous stable version: the single-`index.html` package at the commit
  above. Rollback: revert the package-standard commit; gameplay files are
  untouched by it.
