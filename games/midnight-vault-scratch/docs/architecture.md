# Architecture — Midnight Vault Scratch

## Dependencies
- Entry: `../index.html` (playable monolith: markup, styles, game logic,
  embedded base64 art). Renderer: Canvas/DOM + embedded base64 art (no PixiJS).
- Package layer (this standard): `game.json`, `src/`, `ui/`, `config/`,
  `math/`, `integration/`, `tests/`, `docs/`. **Gameplay currently lives
  in `index.html`**; the package modules describe and guard the contract
  (state transitions, adapter, events) and are not loaded by the game.
  Splitting the monolith is future work, to be done per game with visual
  verification, not as a blind refactor.
- Lobby: repo-root `index.html` registry links to `games/midnight-vault-scratch/`;
  service worker precaches game entry files.

## One round, end to end
Player picks an amount ($1-$50), then a ticket brand of that amount, buys from a finite pack, scratches every spot; matches and bonus symbols pay the printed amounts, credited to the local $ balance. Ticket outcome is generated locally in index.html at purchase.
Load → input → local outcome → local payout → display. There is no
request/authorize/recover leg: no server exists for this game, so §4
steps 2/3/5 of the standard are BLOCKED/NOT RUN in the test report
rather than faked. Exit returns to the Casi lobby (`../../`).
