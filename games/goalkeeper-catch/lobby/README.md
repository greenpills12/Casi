# Lobby artwork

`tile.png` / `icon.png` are declared in `game.json` but BLOCKED:
binary PNGs cannot travel the UTF-8 snapshot push route. Same known
blocker as the other Casi games; recorded in docs/test-report.md.
Lobby `index.html` / `sw.js` wiring is parent integration, not done
in this package.
