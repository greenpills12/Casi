# Custom extensions — Craps Pass Line

## dice/ — open-source 3D physics dice

- Purpose: animate two red pip dice tumbling with real physics
  (Three.js + Cannon-ES) instead of the hand-built canvas cubes.
- Library: `@3d-dice/dice-box-threejs` 0.0.12, MIT License
  (Copyright (c) 2022 3D Dice), vendored unmodified:
  `dice/dice-box-threejs.es.js` (697,074 bytes, self-contained bundle
  incl. Three.js/Cannon-ES) + `dice/LICENSE`. No sounds/textures
  vendored; red theme is config colors only (`theme_customColorset`,
  texture "none"), so nothing binary ships.
- Entry: dynamic `import()` in `src/main.js`; container `#diceBox`.
- Inputs: predetermined faces from game logic only, notation
  `2dpip@d1,d2`. The library never decides the outcome; payout comes
  from `src/state.js`, never physics readback.
- Outputs: roll-complete promise; result values recorded for tests
  (`CrapsGame.lastLibResult()`), not used for settlement.
- Permissions: none. No network, storage, wallet or balance access.
- Timeout/failure: load or WebGL failure, roll rejection, or 7s hang
  falls back to the canvas 3D cubes in `src/main.js` and settles the
  same faces. Game never blocks on the library.
- Cleanup: dice cleared by the library on each roll; page unload
  drops the WebGL context with the page.
- Tests: browser forced rolls assert library landed values equal the
  forced faces (natural/craps/point/point-win/seven-out), see
  `docs/test-report.md`.
- Removal: delete `custom/dice/`, the import block in `src/main.js`,
  and the extension entry in `game.json`; canvas dice take over.
