# Craps Pass Line

Classic pass-line craps for the Casi lobby. Local/demo: pretend coins,
dice rolled on your device, no server.

## Identity

- ID: `craps-pass-line` · Title: Craps Pass Line · Version: 1.4.0
- Category: Table · Orientation: landscape (portrait usable)
- Owner/support: Casi repo owner (greenpills12). No separate support contact.

## Run locally

No build step, no dependencies. From the repo root:

```sh
python3 -m http.server 8000
# open http://127.0.0.1:8000/games/craps-pass-line/
```

Expected first screen: green craps table, PASS LINE arc, two dice,
COME-OUT ROLL banner, 1,000 balance, 25 bet, ROLL DICE button.

## Round walkthrough

Input (ROLL) → `src/main.js` hops the 2D dice Ludo-style, then lands
them on the real faces → `src/state.js` `roll()` applies pass-line rules (deducts
the wager on the come-out only, sets/clears the point, settles 1:1) →
result text, banner, puck, history and balance re-render. There is no
server round: `integration/adapter.js` `requestRound()` rejects
`unsupported` rather than faking one; `exitToLobby()` is the only real
platform action.

## Dependencies

None. No CDN, no fonts, no SDK. Plain HTML/CSS/JS; works offline once
precached by the lobby service worker. Custom extensions: none.

## Test

```sh
node tests/round.test.js        # pass-line logic, settlement, guards
node tests/integration.test.js  # adapter, events, layout flags
python3 ../../tools/validate-packages.py
```

No test account needed. Expected: both node suites print PASS; the
validator passes apart from the BLOCKED lobby PNGs (see lobby/README.md).

## Release

- Deployed via Casi GitHub Pages from `main`; see CHANGELOG.md.
- Previous stable version: none (1.0.0 is the first release).
- Rollback: revert the merge commit that added this package and the
  lobby registry entry; other games are untouched.
