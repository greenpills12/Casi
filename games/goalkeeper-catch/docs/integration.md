# Integration

Local/demo only: no server, bridge or SDK, no wagering
(`currencies: []`). Score is a session counter, nothing persisted.
Exit-to-lobby navigates to `../../` (in-game LOBBY button and
`integration/adapter.js`). Events are validated locally; there is no
platform bus. Lobby `index.html`/`sw.js` wiring and tile/icon PNGs
are parent integration / BLOCKED (see `lobby/README.md`).
