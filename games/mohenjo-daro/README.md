# Mohenjo Daro

## Identity
5x3 video slot, 20 fixed paylines, ancient Indus valley theme. Dancing
Girl (top), Priest King, Unicorn, Bull, Clay Pot, Necklace, Gateway,
Lotus, Peacock; WILD Indus seal substitutes for everything except the
Great Bath SCATTER. Category Slots, landscape, local coins
(LOCAL_COINS), local-demo authority.

## Run locally
Serve the repo root and open `games/mohenjo-daro/`, or open `index.html`
directly. No build step, no network needed; generated art
(`ui/assets.css`: --bg/--logo/--frame/--plaque/--plaque-wide/--spin/
--round-btn/--home/--coin/--sym-*), Ritik's green coin fallback and the
subset Cinzel Decorative / Baloo 2 fonts (OFL) are embedded as data URIs.

## Round walkthrough
Pick a bet (20–1,000, default 100) with the −/+ stepper, press SPIN:
bet deducted, reels stop left to right, winning cells glow while the
rest dim, line wins pay left-to-right multiples of the line bet (total
bet ÷ 20). 3+ Great Bath SCATTER anywhere pay 2x/10x/50x total bet and
award 10 free spins (retrigger +10, same bet). EXCAVATION: after every
free spin a clay dig tile flips up over the left medallion and reveals
either a coin prize (0x/1x/2x/3x/5x total bet) or a +1x multiplier
tile. The dig multiplier (left medallion) starts at x1, multiplies line
wins of later free spins only, survives retriggers and resets when the
feature ends. AUTOPLAY runs 25 spins and turns into STOP; TURBO speeds
the reels; settings (gear) toggles sound and turbo; tapping BALANCE
refills +1,000 demo coins. Home (top-left) returns to the Casi lobby.

## Dependencies
None. Plain HTML/CSS/JS, WebAudio synth sound, generated art embedded.
Math in `math/model.json` (simulated RTP ≈ 94.3% over 600k spins).

## Test
`node tests/round.test.js && node tests/integration.test.js` plus
Playwright screenshots at 918x426 / 800x360 (main, help, settings, win
and dig states via `window.__mohenjoDaro` hooks).

## Release
New game, local only — NOT pushed, awaiting user verdict.
