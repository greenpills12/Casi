# Architecture
- `src/state.js` — pure logic (weights, paylines, evaluation, free spins,
  multiplier ladder), shared by page and node tests. Decides every outcome.
- `src/game.js` — page controller: reel animation, win highlights, sound
  (WebAudio synth), autoplay/turbo, persistence (balance+bet in localStorage).
- `src/main.js` — responsive layout flags via `ui/layout.js`.
- `ui/assets.css`, `ui/bg.css` — embedded generated art (WebP data URIs).
- `integration/` — adapter (local-demo, refuses server rounds) + event names.
