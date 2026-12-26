# Integration — Midnight Vault Scratch

- SDK contract: none. This is a local/demo Casi game; there is no Zoya7
  bridge, wallet, or platform SDK in this package.
- Adapter: `../integration/adapter.js` is the only package entry point to
  any platform. `mode()` returns `local-demo`; `exitToLobby()` navigates
  to the lobby; `requestRound()` rejects with code `unsupported` instead
  of inventing a server round.
- Events: `../integration/events.js` defines `ready`, `round-started`,
  `round-settled`, `balance-changed`, `exit` with payload validation.
  Nothing emits them yet.
- Extensions: none. Failure handling: if a future platform is added, the
  adapter is where session/balance/recovery must land, with request IDs
  and round lookup per standard §4 before any real currency is declared.
