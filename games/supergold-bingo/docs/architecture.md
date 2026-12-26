# Architecture — Supergold Bingo

## Dependencies
- Entry: `../index.html` (playable monolith: markup, styles, game logic,
  embedded base64 art). Renderer: Canvas/DOM + embedded base64 art (no PixiJS).
- Package layer (this standard): `game.json`, `src/`, `ui/`, `config/`,
  `math/`, `integration/`, `tests/`, `docs/`. **Gameplay currently lives
  in `index.html`**; the package modules describe and guard the contract
  (state transitions, adapter, events) and are not loaded by the game.
  Splitting the monolith is future work, to be done per game with visual
  verification, not as a blind refactor.
- Lobby: repo-root `index.html` registry links to `games/supergold-bingo/`;
  service worker precaches game entry files.

## One round, end to end
Player toggles up to 4 cards ON ($0.05 per active card) and starts; balls are called locally in index.html, matches highlight, and completed patterns pay per the left paytable.
Load → input → local outcome → local payout → display. There is no
request/authorize/recover leg: no server exists for this game, so §4
steps 2/3/5 of the standard are BLOCKED/NOT RUN in the test report
rather than faked. Exit returns to the Casi lobby (`../../`).
