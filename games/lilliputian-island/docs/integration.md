# Integration
Local/demo only. No server, no platform SDK, no real-money play.
`adapter.mode()` returns `local-demo`; `requestRound()` rejects with
code `unsupported` rather than faking a server round. `exitToLobby()`
navigates to the Casi lobby root. Balance/bet persist in localStorage
under `lilliputian-island`.
