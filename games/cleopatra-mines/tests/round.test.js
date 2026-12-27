'use strict';
const assert = require('assert');
const M = require('../src/state.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok -', name); };

ok('paytable exact values + max picks', () => {
  assert.strictEqual(M.multiplierFor(1, 24), 23.50);
  assert.strictEqual(M.multiplierFor(15, 5), 200);
  assert.strictEqual(M.multiplierFor(3, 2), 1.23);
  assert.strictEqual(M.maxPicksFor(1), 24);
  assert.strictEqual(M.maxPicksFor(3), 20);
  assert.strictEqual(M.maxPicksFor(15), 5);
});
ok('start deducts bet, safe picks grow prize by table', () => {
  const g = M.createGame({ balance: 1000, bet: 10, mines: 3 });
  M.start(g, [0, 1, 2]);
  assert.strictEqual(g.balance, 990);
  let r = M.pick(g, 5);
  assert.strictEqual(r.mine, false); assert.strictEqual(r.multiplier, 1.07);
  assert.strictEqual(r.prize, 10);
  r = M.pick(g, 6);
  assert.strictEqual(r.multiplier, 1.23); assert.strictEqual(r.prize, 12);
  assert.strictEqual(M.nextPrize(g), Math.floor(10 * 1.41));
  assert.strictEqual(M.maxPrize(g), Math.floor(10 * 217));
});
ok('cash out credits prize once', () => {
  const g = M.createGame({ balance: 1000, bet: 10, mines: 3 });
  M.start(g, [0, 1, 2]); M.pick(g, 5); M.pick(g, 6);
  const c = M.cashOut(g);
  assert.strictEqual(c.win, 12); assert.strictEqual(g.balance, 1002);
  assert.throws(() => M.cashOut(g), /no live round/);
});
ok('mine busts, prize lost', () => {
  const g = M.createGame({ balance: 1000, bet: 25, mines: 1 });
  M.start(g, [12]); M.pick(g, 0);
  const r = M.pick(g, 12);
  assert.strictEqual(r.mine, true); assert.strictEqual(r.win, 0);
  assert.strictEqual(g.balance, 975); assert.strictEqual(g.phase, 'busted');
});
ok('max picks auto-collects (15 mines, 5 picks, 200x)', () => {
  const g = M.createGame({ balance: 1000, bet: 5, mines: 15 });
  M.start(g, [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14]);
  let r;
  for (const i of [15,16,17,18,19]) r = M.pick(g, i);
  assert.strictEqual(r.done, true); assert.strictEqual(r.win, 1000);
  assert.strictEqual(g.balance, 1995); assert.strictEqual(g.phase, 'cashed');
});
ok('guards: duplicate pick, invalid mines, insufficient, locked bet', () => {
  const g = M.createGame({ balance: 100, bet: 10, mines: 3 });
  assert.throws(() => M.setMines(g, 4), /mines must be/);
  M.start(g, [0, 1, 2]); M.pick(g, 5);
  assert.throws(() => M.pick(g, 5), /duplicate pick/);
  assert.throws(() => M.setBet(g, 25), /locked/);
  assert.throws(() => M.pick(g, 99), /bad tile/);
  const poor = M.createGame({ balance: 5, bet: 10, mines: 1 });
  assert.throws(() => M.start(poor, [0]), /insufficient/);
  const fresh = M.createGame({ balance: 100, bet: 10, mines: 1 });
  M.start(fresh, [0]);
  assert.throws(() => M.cashOut(fresh), /pick a tile/);
});
console.log(`round.test.js: ${n} passed`);
