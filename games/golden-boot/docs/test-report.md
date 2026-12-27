# Test report — 2026-12-26 (local build, not pushed)
- Validator: `python3 tools/validate-packages.py` PASS for 9 packages apart from known BLOCKED lobby tile/icon PNGs (incl. golden-boot).
- Node: `tests/round.test.js` PASS (RTP 95% per quadrant, reference profit values at 0.25 bet, goal/cash-out, Heat Check +5%, miss bust, max-streak-5 auto cash-out, insufficient balance, autoplay stop conditions), `tests/integration.test.js` PASS.
- Browser: Playwright WebKit (pinned webkit-2359, audio stubbed, served locally) 14/14 PASS at 852x393 @2x + portrait 393x852: forced goal, Heat Check prize math, cash out, forced save, aim-drag cancel outside goal (no bet), aim-release inside goal shoots, autoplay 3 rounds reconciled, goalie switch, rules modal, zero console errors, portrait no overflow.
- Screenshots read vs reference: landscape + mid-game + portrait; generated stadium BG, cutout logo/goalie/ball, quadrant profit labels, Heat Check panel, bet controls, balance bar; no overlap/hidden text.
- Not done: lobby registry, service worker, GitHub push — deliberately, per show-first rule and concurrent Cleopatra Mines work.
