# Ice Fruits

## Identity
5x3 video slot, 50 fixed paylines, arctic aurora theme. Frozen cherries,
lemon, grapes, watermelon, orange and blueberry, gold bell and red 7;
ice WILD substitutes for everything except SCATTER. Category Slots,
landscape, local coins (LOCAL_COINS), local-demo authority.

## Run locally
Serve the repo root and open `games/ice-fruits/`, or open `index.html`
directly. No build step, no network needed; all art and the subset
Luckiest Guy / Baloo 2 fonts (OFL) are embedded as data URIs.

## Round walkthrough
Pick a bet (50–2,000, default 100) with the −/+ stepper, press the crystal
SPIN: bet deducted, reels stop left to right, winning cells glow while the
rest dim, line wins pay left-to-right multiples of the line bet
(total bet ÷ 50). 3+ SCATTER anywhere pay 2x/10x/50x total bet and award
10 free spins (retrigger +10, same bet). AUTOPLAY runs 25 spins and turns
into STOP; TURBO speeds the reels; sound toggles; tapping BALANCE refills
+1,000 demo coins. Home (top-left) returns to the Casi lobby.

## Dependencies
None. Plain HTML/CSS/JS, WebAudio synth sound, generated art embedded.
Math in `math/model.json` (simulated RTP ≈ 93.6%).

## Test
`node tests/round.test.js && node tests/integration.test.js` plus
Playwright screenshots at 918x426 / 800x360 (main, help, win states via
`window.__iceFruits` hooks).

## Release
Recovery rebuild, local only — NOT pushed, awaiting user verdict.
