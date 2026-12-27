# Custom extensions — Craps Pass Line

None. The vendored @3d-dice/dice-box-threejs 3D dice extension
(v1.2.0–v1.3.1) was removed in v1.4.0 at the owner's request: 3D
dice were hard to see on the phone. Dice are now pure 2D (glossy
red pip faces drawn in `ui/style.css`, Ludo-style hop animation in
`src/main.js`); game logic in `src/state.js` still decides every
face and the animation only shows them. No WebGL, no third-party
code, nothing to remove.
