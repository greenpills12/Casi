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
- Extensions: none. Dice are pure 2D (v1.4.0); the vendored 3D
  dice library was removed. Logic decides faces; the Ludo-style
  hop animation in `src/main.js` only shows them, settling exactly
  on the rolled faces (see `custom/README.md`).
