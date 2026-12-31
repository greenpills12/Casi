# Zoya7 Game Package Standard v1.0

**Status — Proposed source standard for HTML5 games**  
**Suggested repository location — docs/ZOYA7_GAME_PACKAGE_STANDARD.md**

A developer opening any game should be able to find its entry point, trace one round, run its tests and restore the previous release without reading a chat history.

## 1. Package layout

Use one stable ID per game. Preserve existing IDs when renaming a title. Each of the ten directories has a fixed purpose. Only custom/ allows a game-specific internal layout. The tree shows the required baseline. Use a README in an otherwise empty directory so Git tracks it.

```text
games/<game-id>/
├── game.json                   Package identity and connection requirements
├── index.html                  Browser shell that loads src/main.js
├── README.md                   Quick start, owner and release instructions
├── CHANGELOG.md                Version, date, changes and rollback notes
├── src/
│   ├── main.js                 Initialize, connect and clean up
│   ├── game.js                 Coordinate one round
│   └── state.js                Local state and allowed transitions
├── ui/
│   ├── layout.js               Controls, safe areas and resize behavior
│   └── style.css               Game-specific appearance
├── assets/
│   └── README.md               Asset origin, rights and loading requirements
├── config/
│   ├── settings.json           Non-secret client defaults
│   └── rules.json              Player-facing rules and help
├── math/
│   └── model.json              Model ID, revision and authoritative provider
├── integration/
│   ├── adapter.js              Only entry point to the platform SDK
│   └── events.js               Event names and payload validation
├── custom/
│   └── README.md               Extension inventory or “None”
├── lobby/
│   ├── tile.png                Lobby artwork
│   └── icon.png                Compact artwork
├── tests/
│   ├── round.test.js           State transitions and duplicate results
│   └── integration.test.js     SDK, errors and recovery
└── docs/
    ├── architecture.md         Dependencies and one round traced end to end
    ├── integration.md          SDK contract, extensions and failure handling
    └── test-report.md          Version-specific evidence and open defects
```

**Optional files by role**

| Need | Location |
|---|---|
| Drawing, input, animation, sound | src/renderer.js, controls.js, animation.js, audio.js |
| Help, menus, confirmations | ui/menu.js, dialogs.js, components/ |
| Media | assets/images/, sprites/, models/, fonts/, music/, sfx/ |
| Displayed pay table | math/paytable.json, versioned to match server rules |
| Session recovery | integration/session.js |
| Additional coverage | tests/visual/, performance/, mathematical/, fixtures/ |
| Unique platform connection | custom/<extension-name>/ |

Use lowercase kebab-case for new filenames. Preserve established SDK and release filenames where required. Never import another game's private files. Shared functionality belongs in the platform SDK.

## 2. Example game.json

This illustrative source manifest uses a fictional game. Keep the existing uploader contract until a compatible build adapter exists.

```json
{
  "schemaVersion": "1.0",
  "id": "orbitdrop",
  "name": "Orbit Drop",
  "version": "1.0.0",
  "category": "INSTANT",
  "entry": "index.html",
  "orientation": "landscape",
  "integration": {
    "adapter": "integration/adapter.js",
    "extensions": ["custom/multi-ball/index.js"]
  },
  "currencies": ["GC", "DC"],
  "math": {"authority": "server", "model": "math/model.json"},
  "lobby": {"tile": "lobby/tile.png", "icon": "lobby/icon.png"},
  "testMode": true
}
```

All fields shown are required for this proposed profile. Use an empty extensions array for standard games. Each declared path must resolve inside the package with exact casing. Reject duplicate IDs, missing files, unsupported versions and undeclared extensions. A declared currency or feature still requires platform approval at runtime.

## 3. The one flexible folder

Example for a game that needs several simultaneous ball animations.

```text
custom/
├── README.md
└── multi-ball/
    ├── index.js
    ├── queue.js
    └── queue.test.js
```

The adapter passes the extension only the callbacks it needs. The extension maps each response to its ball using a round ID. A repeated response cannot create another payout. If the connection breaks, reconcile outstanding rounds before enabling new requests.

For each extension, record its purpose, entry file, inputs, outputs, permissions, timeout behavior, cleanup, tests and removal procedure in custom/README.md. If required support is missing, show an unavailable state and allow return to the lobby.

Never store secrets, access the database directly, modify balances, bypass authorization or replace an authoritative outcome inside custom/. A new privileged operation requires a separate server review.

## 4. Trace a round

1. **Load** — main.js checks configuration, required assets and SDK readiness. Keep Play disabled until ready.
2. **Request** — game.js sends the action through adapter.js with a unique request ID. Prevent accidental duplicate submissions.
3. **Authorize** — the approved server validates the session, currency, limits and available balance. The game displays the server result.
4. **Present** — render the result once. Keep GC and DC independent. Never infer a payout from an animation.
5. **Recover** — after a timeout, query the existing round before retrying. Show pending, rejected and completed states separately.
6. **Exit** — stop timers, listeners and audio. Preserve unresolved round references for reconciliation. Return to the lobby.

Use the approved native or external wallet contract where applicable. Document its actual authority and settlement path. Do not change an existing game's mathematics to fit this layout.

## 5. Required README for every game

Copy these headings into README.md and replace every prompt.

- **Identity** — stable ID, title, version, owner and support contact.
- **Run locally** — prerequisites, exact commands and expected first screen.
- **Round walkthrough** — input → adapter → server → result → display.
- **Dependencies** — SDK version, renderer, external services and custom extensions.
- **Test** — exact commands, test account requirements and expected results.
- **Release** — source commit, deployed version, previous stable version and rollback steps.

## 6. One-game release checklist

Record PASS, FAIL, BLOCKED or NOT RUN with evidence for each check. A missing result cannot count as a pass.

- [ ] Manifest paths, case, artwork and asset loading verified from a clean build.
- [ ] Every control works, including Back, rules, sound and recovery after interruption.
- [ ] Small landscape screen, notch, safe areas and resize checked on recorded devices.
- [ ] Duplicate requests, missing responses, disabled GC and insufficient balances tested.
- [ ] Recorded stakes, payouts and balance changes reconciled separately for each currency.
- [ ] Test mode uses test accounts and leaves production reports unaffected.
- [ ] Repeated entry and exit release timers, memory and audio.
- [ ] Disabling this game leaves the lobby, other games and historical records intact.
- [ ] Prior release restored successfully in a test environment.

### Test report template

| Field | Enter measured evidence |
|---|---|
| Build | ID, version, commit, date and tester |
| Environment | Device, browser, SDK, configuration and currency |
| Coverage | Attempted, completed, failed, pending and excluded rounds |
| Economics | Total stake, gross payout, observed RTP, configured target if applicable |
| Variation | Profitable-round rate, payout multiple SD, maximum net drawdown |
| Charts | Cumulative RTP, cumulative net, payout distribution and latency |
| Reliability | Balance mismatches, duplicate settlements and recovery results |
| Performance | Load time, frame rate, peak memory and sample sizes |
| Decision | Release or hold, unresolved defects, reviewer and rollback build |

Observed RTP = total gross payout divided by total stake for valid settled rounds. Report it as unavailable when total stake is zero. Separate currencies, game versions and rule changes. Report gaps and exclusions. A short run cannot establish long-run fairness.

Block release for unresolved security, settlement or balance-integrity defects. Record incomplete testing explicitly.

## 7. Adoption and change control

Start with one pilot. Keep existing web/games/<id>/<version>/ releases intact. Map the source package into the existing deployment format and verify parity before changing any live route. Flutter games can follow the same ownership and evidence rules while retaining Dart entry points.

Every AI-generated change must list files changed, dependencies affected, behavior changed, tests actually run, remaining uncertainty and rollback steps. Update game documentation in the same change. Follow AGENTS.md and the existing platform contracts wherever this proposal differs.

## 8. Expanded structure adopted 2026-12-31

Every Casi game package now also carries the expanded tree: `src/controls.js`,
`renderer.js`, `animation.js`, `audio.js`, `utils.js`; `ui/menu.js`,
`dialogs.js`, `components/`; `assets/images|icons|sprites|animations|models|
fonts|music|sfx/`; `config/controls.json`, `theme.json`; `math/paytable.json`,
`outcomes.json`, `validation.js`; `integration/session.js`, `connector.js`;
`lobby/tile.webp`, `icon.webp`, `banner.webp`, `preview.webp`;
`tests/unit|functional|integration|mathematical|performance|visual|fixtures/`;
`docs/mechanics.md`, `dependencies.md`, `known-issues.md`.
`tools/validate-packages.py` enforces this baseline. Binary WebP lobby art is
generated in each package; the live lobby tile stays embedded in the root
index.html because the GitHub push route is UTF-8 text only.
