# Test report — Lilliputian Island 1.0.0 (2026-12-26)
Checks actually run:
- node tests/round.test.js — PASS (13 assertions: line win, wild sub,
  scatter trigger/pay, multiplier ladder, expanding wild, insufficient,
  autoplay loop)
- node tests/integration.test.js — PASS (7 assertions)
- tools/validate-packages.py — PASS apart from BLOCKED lobby tile/icon PNGs
- RTP simulation of src/state.js, 500k base spins incl. free spins: 94.4%
- Playwright WebKit (pinned webkit-2359, audio stubbed) 16/16 PASS:
  load/balance, forced line win 18 + balance 998 + highlights, scatter
  free-spins banner, FS completion, ladder to x3, bet change, paytable
  modal, autoplay on/off, portrait no overflow, zero console errors;
  standalone bundle file:// load, no external requests, zero errors.
- Screenshots read visually (landscape 852x393, mid-free-spins, portrait);
  AUTO button footer clipping found and fixed, suite re-run 16/16.
