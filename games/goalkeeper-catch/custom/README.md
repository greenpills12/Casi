# Custom extensions

Sculta model sources (UTF-8 text) for the six GLBs inlined in
`index.html`: `arm_l.sculta`, `arm_r.sculta`, `ball.sculta`, `boy.sculta`, `goal.sculta`, `pitch.sculta`.

The compiled `.glb` binaries and preview PNGs are NOT in this package
(UTF-8 text only); they stay with the original build under
`your_files/goalkeeper-3d/src/`. Rebuild = re-export GLBs from these
sources, re-bundle Three.js + base64 GLBs into the single file.
No third-party code beyond Three.js (inlined in the bundle).
