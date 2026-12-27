# Integration — Craps Pass Line

- Platform: Casi lobby (static GitHub Pages PWA). Entry is
  `games/craps-pass-line/index.html`, registered in the repo-root
  lobby `GAMES` array (category Table) and precached in `sw.js`.
- SDK: none. No server, no Zoya7 bridge, no wallet. Currency is
  LOCAL_COINS (pretend), starting balance 1,000, persisted per-device
  in localStorage key `casi-craps-pass-line`; refill to 1,000 by
  tapping the balance pill at 0.
- Adapter contract: `mode()` → `local-demo`; `exitToLobby()` →
  `../../`; `requestRound()` → rejects `{code:'unsupported'}`.
  A future server round service must add request IDs + round lookup
  before any recovery claim (standard §4.5) can be made.
- Events validated in `integration/events.js`: roll, point-set,
  settled, bet-changed, exit.
- Failure handling: insufficient balance refuses the roll with the
  balance untouched; duplicate rolls during animation are refused;
  audio failure is swallowed (sound is decorative).
- Extensions: `custom/dice/` — @3d-dice/dice-box-threejs 0.0.12
  (MIT), vendored, predetermined-face notation `2dpip@d1,d2` only.
  Logic decides faces; library animates. Load/WebGL failure, roll
  rejection or 7s hang falls back to canvas cubes and settles the
  same faces (see `custom/README.md`).
