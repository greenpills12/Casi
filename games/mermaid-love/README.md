# Mermaid Love

## Identity
5x3 video slot, 20 fixed paylines, romantic underwater theme (teal / pearl
pink / coral / gold). Mermaid, prince, pearl shell, love heart, seahorse,
starfish, treasure chest, dolphin, pink gem; WILD heart-pearl substitutes
for everything except SCATTER shell. Category Slots, landscape, local coins
(LOCAL_COINS), local-demo authority.

## Run locally
Serve the repo root and open `games/mermaid-love/`, or open `index.html`
directly. No build step, no network needed; generated art
(`ui/assets.css`: --bg/--logo/--frame/--plaque/--medallion/--spin/--home/
--coin + --sym-* vars), Ritik's green coin and the subset Pacifico / Fredoka /
Baloo 2 fonts (OFL) are embedded as data URIs.

## Round walkthrough
Pick a bet (20–1,000, default 100) with the −/+ stepper, press the pearl
SPIN: bet deducted, reels stop left to right, winning cells glow while the
rest dim, line wins pay left-to-right multiples of the line bet
(total bet ÷ 20). 3+ SCATTER anywhere pay 2x/10x/50x total bet and award
10 free spins (retrigger +10, same bet). In free spins, Love Heart symbols
are collected (left medallion shows LOVE multiplier and ♥ progress): every
5 collected hearts raise the multiplier +1x for line wins only; collection
survives retriggers and resets when the feature ends. AUTOPLAY runs 25
spins and turns into STOP; TURBO speeds the reels; settings (gear) toggles
sound and turbo; tapping BALANCE refills +1,000 demo coins. Home (top-left)
returns to the Casi lobby.

## Dependencies
None. Plain HTML/CSS/JS, WebAudio synth sound, generated art embedded.
Math in `math/model.json` (simulated RTP ≈ 94.9% over 400k spins).

## Test
`node tests/round.test.js && node tests/integration.test.js` plus
Playwright screenshots at 918x426 / 800x360 (main, help, settings, win
states via `window.__mermaidLove` hooks).

## Release
New game, local only — NOT pushed, awaiting user verdict.
