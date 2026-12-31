'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

function gridWith(cells) {
  const g = S.emptyGrid();
  cells.forEach(([r, c, v]) => { g[r][c] = v; });
  return g;
}
/* match 3 pops */
let g = gridWith([[0,0,'red'],[0,1,'red'],[0,3,'blue']]);
let res = S.resolveShot(g, 0, 2, 'red');
ok(res.popped.length === 3, 'match 3 pops');
ok(res.score === 90, 'pop score 30 each');
ok(S.countBubbles(res.grid) === 1, 'blue remains');
ok(g[0][2] === null, 'input grid untouched (pure)');
/* no match sticks */
res = S.resolveShot(g, 1, 0, 'green');
ok(res.popped.length === 0 && res.grid[1][0] === 'green', 'no match sticks');
/* falling cluster */
g = gridWith([[0,0,'red'],[0,1,'red'],[1,0,'blue'],[2,0,'blue']]);
res = S.resolveShot(g, 0, 2, 'red');
ok(res.popped.length === 3, 'ceiling cluster pops');
ok(res.dropped.length === 2, 'disconnected blues fall');
ok(res.cleared === true, 'board cleared');
ok(res.score === 90 + 100, 'fall score 50 each');
/* rainbow wild */
g = gridWith([[0,0,'blue'],[0,1,'blue'],[0,4,'red']]);
res = S.resolveShot(g, 0, 2, 'rainbow');
ok(res.popped.length === 3, 'rainbow completes match');
/* bomb blast */
g = gridWith([[0,5,'red'],[0,6,'blue'],[1,5,'green'],[1,6,'yellow'],[0,0,'pink']]);
res = S.resolveShot(g, 0, 4, 'bomb');
ok(res.popped.length >= 4, 'bomb blasts radius');
ok(res.grid[0][0] === 'pink', 'far bubble survives bomb');
/* big cluster bonus */
g = gridWith([[0,0,'red'],[0,1,'red'],[0,2,'red'],[0,3,'red']]);
res = S.resolveShot(g, 0, 4, 'red');
ok(res.popped.length === 5 && res.score === 5 * 30 + 2 * 20, 'big cluster bonus');
/* levels */
ok(S.levelConfig(1).entry === 20 && S.levelConfig(1).shots === 18, 'level1 config');
ok(S.levelConfig(9).target > S.levelConfig(5).target, 'levels scale');
const lg = S.makeGrid(1, () => 0.5);
ok(S.countBubbles(lg) > 30, 'level grid populated');
ok(S.nextBubble(lg, 1, () => 0.5) !== undefined, 'next bubble drawn');
ok(S.levelBonus(1) === 150, 'level bonus');
console.log('round.test.js PASS (' + n + ' assertions)');
