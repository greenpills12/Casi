# Casi Casino

A landscape PWA lobby with four playable PixiJS browser games.
Each game is a single self-contained HTML file — no build step.

| Game | Folder | What it is |
|---|---|---|
| Space Battle X | `games/space-battle-x/` | 2D space-shooter betting game: waves, risk tiers, cash out |
| Ocean Hunt X | `games/ocean-hunt-x/` | Underwater fish-shooting betting game: cannon power, prize table |
| Angry Bulls | `games/angry-bulls/` | 5x3 jungle slot, 243 ways, multiplier panel |
| Cosmic Plinko | `games/cosmic-plinko/` | Glass-dome plinko, 100x/10x/2x/0x slots |

## Play

Serve the folder over HTTPS (or localhost) and open `index.html`.
On a phone, use **Install App** / Add to Home Screen — it installs as a
fullscreen landscape PWA and works offline after the first load.

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

Demo balances only — no real money.
