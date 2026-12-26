# Test report — Midnight Vault Scratch 1.0.0

| Field | Evidence |
|---|---|
| Build | midnight-vault-scratch 1.0.0, package layer added 2026-12-26; gameplay file unchanged from `4d72eeb4541b81ed24089a3a26c3c6c385702cbd` |
| Environment | Local static server + Playwright WebKit (audio stubbed), node tests, python validator |
| Coverage | Package tests + page-load check only; no scripted gameplay rounds in this change |
| Economics | Not measured; local/demo balance, no RTP claim (observed RTP unavailable) |
| Variation | Not measured |
| Charts | None |
| Reliability | Duplicate-settlement guard unit-tested in `tests/round.test.js` |
| Performance | Not measured in this change |
| Decision | Package layer only; gameplay untouched. Rollback = revert commit |

## Release checklist (standard §6)
- Manifest paths/case/artwork/asset loading: PASS except lobby artwork —
  BLOCKED: `lobby/tile.png` and `lobby/icon.png` are binary PNGs and the
  GitHub snapshot push accepts UTF-8 files only; no lobby PNG exists in
  the repo to reference. Declared paths are reserved in `game.json`.
- Every control incl. Back/rules/sound/recovery: NOT RUN in this change
  (gameplay file byte-identical; load check only).
- Small landscape/notch/safe-area/resize: NOT RUN in this change.
- Duplicate requests/missing responses/disabled GC/insufficient balance:
  NOT RUN — no server/request leg exists in a local/demo game; duplicate
  settlement guard is unit-tested.
- Stakes/payouts/balance reconciliation per currency: NOT RUN (no
  scripted rounds; local demo balance only).
- Test mode isolation: PASS by construction — local/demo only, no
  production reports exist for this game.
- Repeated entry/exit resource release: NOT RUN.
- Disabling this game leaves lobby/others intact: PASS by construction —
  lobby registry untouched, package files are additive.
- Prior release restored in test env: NOT RUN (rollback is a plain revert;
  gameplay file unchanged).
