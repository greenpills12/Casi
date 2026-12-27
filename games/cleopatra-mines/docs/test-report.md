# Test report — 2026-12-26 local build (not pushed)

- Node: `tests/round.test.js` 6/6 PASS (exact paytable values, max
  picks, start/pick/cash-out/mine/max-pick auto-collect, guards);
  `tests/integration.test.js` 4/4 PASS.
- Validator: `tools/validate-packages.py` PASS for 8 packages apart
  from BLOCKED lobby tile/icon PNGs (binary push route).
- Browser: Playwright WebKit (pinned webkit-2359, audio stubbed),
  852x393 @2x + portrait 393x852, forced boards: 22/22 PASS — start,
  bet deduction, safe picks vs exact table (x1.07/x1.23), NEXT WIN,
  FOUND/REMAINING counts, CASH OUT label + balance, duplicate pick
  ignored, session recovery after reload, mine bust + reveal, mines
  stepper options, info modal + paytable, portrait no overflow, zero
  console errors.
- Screenshots read vs reference: landscape + mid-game + portrait;
  banner/cash-out/info-bar/portrait-panel defects found and fixed.
