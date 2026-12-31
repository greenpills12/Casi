'use strict';
/* Bubble Treasure — pure game state (browser + node tests).
   Free local arcade: entry coins per level, coin prizes for pops.
   No real money, no cash prizes. */
(function (root) {
  var COLORS = ['red', 'blue', 'green', 'yellow', 'purple', 'pink'];
  var COLS = 11, ROWS = 9;
  var LEVELS = [
    { level: 1, rows: 5, colors: 4, shots: 18, target: 900, entry: 20 },
    { level: 2, rows: 6, colors: 5, shots: 18, target: 1300, entry: 30 },
    { level: 3, rows: 6, colors: 6, shots: 20, target: 1800, entry: 40 },
    { level: 4, rows: 7, colors: 6, shots: 20, target: 2400, entry: 50 },
    { level: 5, rows: 7, colors: 6, shots: 22, target: 3200, entry: 60 }
  ];
  function levelConfig(n) {
    if (n <= LEVELS.length) return LEVELS[n - 1];
    var b = LEVELS[LEVELS.length - 1], extra = n - LEVELS.length;
    return { level: n, rows: 7, colors: 6, shots: b.shots + extra,
      target: b.target + extra * 700, entry: b.entry + extra * 10 };
  }
  function emptyGrid() {
    var g = [];
    for (var r = 0; r < ROWS; r++) { g.push(new Array(COLS).fill(null)); }
    return g;
  }
  function makeGrid(level, rng) {
    rng = rng || Math.random;
    var cfg = levelConfig(level), g = emptyGrid();
    for (var r = 0; r < cfg.rows; r++) {
      for (var c = 0; c < COLS; c++) {
        if (r === cfg.rows - 1 && rng() < 0.35) continue; /* ragged bottom edge */
        g[r][c] = COLORS[Math.floor(rng() * cfg.colors)];
      }
    }
    return g;
  }
  /* Hex neighbours: odd rows shifted right by half a bubble. */
  function neighbors(r, c) {
    var odd = r % 2 === 1;
    var d = odd
      ? [[0,-1],[0,1],[-1,0],[-1,1],[1,0],[1,1]]
      : [[0,-1],[0,1],[-1,-1],[-1,0],[1,-1],[1,0]];
    var out = [];
    for (var i = 0; i < d.length; i++) {
      var nr = r + d[i][0], nc = c + d[i][1];
      if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) out.push([nr, nc]);
    }
    return out;
  }
  function key(r, c) { return r + ',' + c; }
  /* Same-colour cluster from a cell. Rainbow counts as the colour it touches:
     handled in resolveShot by trying each adjacent colour. */
  function cluster(grid, r, c, color) {
    if (!grid[r][c]) return [];
    color = color || grid[r][c];
    var seen = {}, stack = [[r, c]], out = [];
    seen[key(r, c)] = true;
    while (stack.length) {
      var cur = stack.pop(), cr = cur[0], cc = cur[1];
      if (grid[cr][cc] !== color && grid[cr][cc] !== 'rainbow') continue;
      out.push(cur);
      var ns = neighbors(cr, cc);
      for (var i = 0; i < ns.length; i++) {
        var k = key(ns[i][0], ns[i][1]);
        if (!seen[k] && grid[ns[i][0]][ns[i][1]]) { seen[k] = true; stack.push(ns[i]); }
      }
    }
    return out;
  }
  /* Bubbles not connected to the ceiling fall. */
  function floating(grid) {
    var seen = {}, stack = [];
    for (var c = 0; c < COLS; c++) if (grid[0][c]) { stack.push([0, c]); seen[key(0, c)] = true; }
    while (stack.length) {
      var cur = stack.pop(), ns = neighbors(cur[0], cur[1]);
      for (var i = 0; i < ns.length; i++) {
        var k = key(ns[i][0], ns[i][1]);
        if (!seen[k] && grid[ns[i][0]][ns[i][1]]) { seen[k] = true; stack.push(ns[i]); }
      }
    }
    var out = [];
    for (var r = 0; r < ROWS; r++) for (var c2 = 0; c2 < COLS; c2++)
      if (grid[r][c2] && !seen[key(r, c2)]) out.push([r, c2]);
    return out;
  }
  function clone(grid) { return grid.map(function (row) { return row.slice(); }); }
  function countBubbles(grid) {
    var n = 0;
    grid.forEach(function (row) { row.forEach(function (v) { if (v) n++; }); });
    return n;
  }
  /* Place a shot bubble at (r,c) and resolve pops + falls.
     Returns {grid, popped, dropped, score, cleared}. Pure: input untouched. */
  function resolveShot(gridIn, r, c, shot) {
    var grid = clone(gridIn);
    if (grid[r][c]) return { grid: grid, popped: [], dropped: [], score: 0, cleared: false, invalid: true };
    grid[r][c] = shot;
    var popped = [];
    if (shot === 'bomb') {
      popped.push([r, c]);
      neighbors(r, c).forEach(function (n) { if (grid[n[0]][n[1]]) popped.push(n); });
      /* second ring for a satisfying blast */
      var ring = popped.slice();
      ring.forEach(function (p) {
        neighbors(p[0], p[1]).forEach(function (n) {
          if (grid[n[0]][n[1]] && !popped.some(function (q) { return q[0] === n[0] && q[1] === n[1]; }))
            popped.push(n);
        });
      });
    } else if (shot === 'rainbow') {
      var best = [];
      COLORS.forEach(function (col) {
        var cl = cluster(grid, r, c, col);
        if (cl.length > best.length) best = cl;
      });
      if (best.length >= 3) popped = best;
    } else {
      var cl2 = cluster(grid, r, c, shot);
      if (cl2.length >= 3) popped = cl2;
    }
    popped.forEach(function (p) { grid[p[0]][p[1]] = null; });
    var dropped = popped.length ? floating(grid) : [];
    dropped.forEach(function (p) { grid[p[0]][p[1]] = null; });
    var score = popped.length * 30 + Math.max(0, popped.length - 3) * 20 + dropped.length * 50;
    return { grid: grid, popped: popped, dropped: dropped, score: score,
      cleared: countBubbles(grid) === 0 };
  }
  /* Next bubble: mostly colours present on board, rare specials. */
  function nextBubble(grid, level, rng) {
    rng = rng || Math.random;
    var roll = rng();
    if (roll < 0.04) return 'bomb';
    if (roll < 0.09) return 'rainbow';
    var present = COLORS.filter(function (col) {
      return grid.some(function (row) { return row.indexOf(col) >= 0; });
    });
    var pool = present.length ? present : COLORS.slice(0, levelConfig(level).colors);
    return pool[Math.floor(rng() * pool.length)];
  }
  function levelBonus(level) { return 100 + level * 50; }
  var api = { COLORS: COLORS, COLS: COLS, ROWS: ROWS, LEVELS: LEVELS,
    levelConfig: levelConfig, emptyGrid: emptyGrid, makeGrid: makeGrid,
    neighbors: neighbors, cluster: cluster, floating: floating,
    resolveShot: resolveShot, nextBubble: nextBubble,
    countBubbles: countBubbles, levelBonus: levelBonus, clone: clone };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BubbleTreasureState = api;
})(typeof window !== 'undefined' ? window : globalThis);
