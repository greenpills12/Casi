# Phoenix Ruby

## Identity
5x3 video slot, 20 fixed paylines, phoenix/ruby temple theme. Phoenix,
ruby, crown, golden egg, ring, feather, lotus, ace, king, queen; WILD
substitutes for everything except SCATTER. Category Slots, landscape,
local coins (LOCAL_COINS), local-demo authority.

## Run locally
Serve the repo root and open `games/phoenix-ruby/`, or open `index.html`
directly. No build step, no network needed; generated art
(`ui/assets.css`: --bg/--logo/--frame/--plaque/--medallion/--spinBtn/
--homeIcon + .sym-* classes), Ritik's green coin and the subset
Cinzel Decorative / Baloo 2 fonts (OFL) are embedded as data URIs.

## Round walkthrough
Pick a bet (20–1,000, default 100) with the −/+ stepper, press the ruby
SPIN: bet deducted, reels stop left to right, winning cells glow while
the rest dim, line wins pay left-to-right multiples of the line bet
(total bet ÷ 20). 3+ SCATTER anywhere pay 2x/10x/50x total bet and award
10 free spins (retrigger +10, same bet). In free spins the phoenix
rebirth multiplier (left medallion) starts at x1, multiplies line wins
only, and rises +1x after every free spin with a line win; it survives
retriggers and resets when the feature ends. AUTOPLAY runs 25 spins and
turns into STOP; TURBO speeds the reels; settings (gear) toggles sound
and turbo; tapping BALANCE refills +1,000 demo coins. Home (top-left)
returns to the Casi lobby.

## Dependencies
None. Plain HTML/CSS/JS, WebAudio synth sound, generated art embedded.
Math in `math/model.json` (simulated RTP ≈ 94.0% over 600k spins).

## Test
`node tests/round.test.js && node tests/integration.test.js` plus
Playwright screenshots at 918x426 / 800x360 (main, help, settings, win
states via `window.__phoenixRuby` hooks).

## Release
New game, local only — NOT pushed, awaiting user verdict.
