# Test report — Craps Pass Line 1.4.0

| Field | Evidence |
|---|---|
| Build | craps-pass-line 1.1.0, 2026-12-26, tester: Mint (automated) |
| Environment | Node tests; Playwright WebKit, audio stubbed, 852x393 @3x + portrait 393x852, local HTTP server |
| Coverage | Forced-face browser rounds: natural win, craps loss, point set → neutral → point win, seven-out; node logic suite covers all points/outcomes |
| Economics | Forced rounds only — observed RTP not meaningful; exact math 244/495 win, 1.41% house edge (math/model.json) |
| Variation | NOT RUN (no long-run simulation claimed) |
| Charts | NOT RUN |
| Reliability | Balance reconciled after every forced round; duplicate-roll and duplicate-settlement guards unit-tested |
| Performance | No external requests; page + modules precached by lobby SW |
| Decision | Release. Open defect: lobby PNGs BLOCKED (below). Rollback: revert adding merge. |

## Release checklist (standard §6)

- PASS — Manifest paths/case verified by `tools/validate-packages.py`
  (apart from BLOCKED lobby PNGs); assets are code-drawn, nothing to load.
- PASS — Controls exercised in browser: roll, chips, +/-, back, info,
  sound toggle. Recovery after interruption: NOT RUN (local game;
  balance persists, a live point does not survive reload — by design).
- PASS — Small landscape 852x393 and portrait screenshots read; no
  overlap/cutoff. Notch/safe-area on a physical device: NOT RUN.
- PASS — Duplicate rolls refused while animating; insufficient balance
  refused with balance untouched. Missing-response/disabled-currency
  cases do not apply (no server, one local currency): NOT RUN.
- PASS — Stakes/payouts/balance reconciled per forced round in browser.
- PASS — Test mode is the only mode (local-demo); no production reports exist.
- NOT RUN — Repeated entry/exit memory/audio release (single-page local
  game; timers are one interval per roll, cleared on land).
- PASS — Package is additive; disabling = removing registry entry,
  other games and lobby unaffected.
- NOT RUN — Prior-release restore (first release; rollback is revert).
- BLOCKED — `lobby/tile.png` + `lobby/icon.png`: binary artwork cannot
  travel the UTF-8 snapshot push route. Lobby card uses inline SVG.

UI 1.1.0 (design rebuild + 3D dice): browser suite 18/18 PASS —
forced rounds natural/craps/point-set (puck centered over point)/
neutral/point-win/seven-out with balance reconciliation, chips, info
modal, sound toggle, landscape 852x393 + portrait 393x852 screenshots
read against the approved design, zero console errors. Dice are
canvas-rendered 3D cubes (CSS preserve-3d does not paint in the test
WebKit build): mid-roll screenshot shows tumbling cubes, landed
screenshots show front faces 6+5 and 4+4 matching forced rolls.

Test hook: `window.CrapsGame.forceNextRoll(d1,d2)` queues exact faces
for the browser self-test; documented here, no cheat UI in the game.

1.2.0 (open-source dice + generated BG): browser suite 20/20 PASS —
engine reports ready (library, not fallback); forced rolls natural
6+5, craps 1+1, point 4+4, point-win 3+5, point 3+3, seven-out 3+4
each assert library landed values == forced faces, balances
reconciled (1000→1025→1000→975→1025→1000→1000), zero console
errors, WebGL renders in test WebKit. Screenshots read: landscape
852x393 @3x landed/mid-roll (red pip dice on generated felt BG, no
fake/baked controls, PASS LINE arc live), portrait 393x852 readable.
Validator PASS (7 packages apart from BLOCKED lobby PNGs); node
suites 14/14 PASS.

1.3.0 (transparent cutout asset UI): browser suite 16/16 PASS —
cutout assets load as actual controls (computed background-image
data URIs on buttons/title/pills/chips/point boxes/puck/ribbon/ROLL),
engine ready, forced rolls natural 3+4 (1000→1025), craps 1+1
(→1000), point 4+4 set (→975, chips locked, ON puck centered over
point 8, dx=0), neutral 2+3 free, point-win 3+5 (→1025), point
3+3 set (→1000), seven-out 3+4 (→1000); library landed values ==
forced faces every roll; info modal, chip select, zero console
errors. Screenshots read: landscape 852x393 @3x and portrait
393x852 — cutout art throughout, live amounts on pill art, no fake
baked numbers, no overlap/cutoff. Validator PASS (7 packages apart
from BLOCKED lobby PNGs); node suites 14/14 PASS. Assets embedded
in ui/assets.css (~463 KB WebP data URIs), precached SW v24.

1.3.1 (visual fixes from user screenshot): browser suite 14/14 PASS —
engine ready; forced natural 3+4 (1000→1025), craps 1+1 (→1000),
point 4+4 set (→975, ON puck centered over 8), neutral 2+4
("6 — no decision. Roll again." centered in ribbon band, white text,
balance unchanged), point-win 3+5 (→1025), point 3+3, seven-out
3+4; library landed values == forced faces; geometry asserted
(point boxes 38px, dice zone ends above PASS LINE ribbon, result
ribbon above dice zone); zero console errors; portrait 393x852 no
horizontal overflow, result one line. Screenshots landscape
852x393 @3x + portrait read visually vs design. Validator PASS
(7 packages apart from BLOCKED lobby PNGs); node suites 14/14 PASS.
SW v25.

## 1.4.0 pure 2D dice run (2026-12-26)

- Validator PASS (7 packages apart from BLOCKED lobby PNGs); node
  suites 14/14 PASS (all games).
- Browser Playwright WebKit (pinned webkit-2359, audio stubbed)
  18/18 PASS incl. in-page animation sampling: engine reports
  `2d`, zero canvas/WebGL, zero requests to the removed dice
  library; forced natural 3+4, craps 1+1, point 4+4 (puck centered
  over 8), neutral 2+4, point-win 3+5, point 3+3, seven-out 3+4 —
  displayed faces and lit pip counts equal forced faces every roll,
  balances reconciled; mid-roll sampling saw faces cycling with
  hop 24px + wobble 15deg before settling on 5+6; portrait 6+6,
  no horizontal overflow; zero console/page errors.
- Screenshots read: landscape 852x393 @3x + portrait 393x852 —
  big glossy red 2D dice, pips clear, dice clear of PASS LINE
  ribbon and result text, nothing overlapping.
