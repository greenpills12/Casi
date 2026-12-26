# Architecture — Space Battle X

## Dependencies
- Entry: `../index.html` (playable monolith: markup, styles, game logic,
  embedded base64 art). Renderer: PixiJS (CDN) + embedded base64 art.
- Package layer (this standard): `game.json`, `src/`, `ui/`, `config/`,
  `math/`, `integration/`, `tests/`, `docs/`. **Gameplay currently lives
  in `index.html`**; the package modules describe and guard the contract
  (state transitions, adapter, events) and are not loaded by the game.
  Splitting the monolith is future work, to be done per game with visual
  verification, not as a blind refactor.
- Lobby: repo-root `index.html` registry links to `games/space-battle-x/`;
  service worker precaches game entry files.

## One round, end to end
Player sets bet amount and risk tier (Safe 1.20x / Normal 1.90x / Hard 3.80x / Insane 7.50x / Legend 15.00x), presses BET & PLAY, flies the ship through waves; payout follows the wave/risk result computed locally in index.html.
Load → input → local outcome → local payout → display. There is no
request/authorize/recover leg: no server exists for this game, so §4
steps 2/3/5 of the standard are BLOCKED/NOT RUN in the test report
rather than faked. Exit returns to the Casi lobby (`../../`).
