# Test report — 1.0.0 (2026-12-26)

- Node: `tests/round.test.js` 26 assertions PASS (tableau all banker
  branches, naturals, commission, tie/pair payouts, guards, rebet,
  big road); `tests/integration.test.js` 10 assertions PASS.
- Validator: PASS for 11 packages apart from BLOCKED lobby PNGs.
- Browser: Playwright WebKit (pinned webkit-2359, audio stubbed),
  852x393 @3x + portrait, forced hands 21/21 PASS — player natural,
  banker commission balance, tie + pair payout, third-card tableau
  (banker 3 stands vs 8), roads, modal, rebet/clear, zero console
  errors, portrait no horizontal overflow, bundle standalone file://.
- Screenshots read visually; purple-chip magenta fringe fixed.
- Lobby tile/icon PNGs: BLOCKED (binary artwork, UTF-8 push route).
- Not pushed; owner review first.
