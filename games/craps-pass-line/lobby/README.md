# Lobby artwork

`tile.png` and `icon.png` are declared in `../game.json` but BLOCKED:
binary PNGs cannot be pushed through the UTF-8 snapshot route and no
lobby PNG exists in this repo yet. The lobby currently renders this
game's card from inline SVG art in the repo-root `index.html` registry.
