const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// seeded shelf has coins + prizes inside field
let seed = 42; const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const shelf = S.seedShelf(rng);
ok(shelf.length > 50, 'shelf loaded');
ok(shelf.some(c => c.kind === 'gem') && shelf.some(c => c.kind === 'chip'), 'prizes seeded');
ok(shelf.every(c => c.x >= 0 && c.x <= 100 && c.y >= 0 && c.y <= 100), 'all inside field');
// prize values
ok(S.prizeFor({kind:'coin'}, 25) === 25, 'coin 1x');
ok(S.prizeFor({kind:'chip'}, 25) === 50, 'chip 2x');
ok(S.prizeFor({kind:'gem'}, 25) === 125, 'gem 5x');
// pusher sweeps in range
for (let t = 0; t < 20; t += 0.37) { const y = S.pusherAt(t); ok(y >= 15.9 && y <= 30.1, 'pusher range'); }
// coin past front centre collects, corner gutter loses
let coins = [S.makeCoin(50, 104, 'coin'), S.makeCoin(4, 104, 'gem'), S.makeCoin(96, 104, 'chip')];
let res = S.step(coins, 16, 0.016);
ok(res.collected.length === 1 && res.collected[0].kind === 'coin', 'centre collects');
ok(res.lost.length === 2, 'gutters swallow corners');
ok(coins.length === 0, 'removed from shelf');
// pusher shoves a coin forward
coins = [S.makeCoin(50, 24, 'coin')];
S.step(coins, 30, 0.016);
ok(coins[0].y >= 30 + coins[0].r - 0.01 && coins[0].vy > 0, 'pusher shoves forward');
// pile cascade: dropped coins eventually push some off the front
coins = S.seedShelf(rng);
let collected = 0, lost = 0;
for (let i = 0; i < 60 * 45; i++) {
  if (i % 50 === 0) { const c = S.makeCoin(20 + (i / 50 % 7) * 10, 12, 'coin'); c.vy = 26; coins.push(c); }
  const r = S.step(coins, S.pusherAt(i / 60), 1 / 60);
  collected += r.collected.length; lost += r.lost.length;
}
ok(collected > 0, 'cascade collects coins: ' + collected);
ok(coins.every(c => isFinite(c.x) && isFinite(c.y)), 'physics finite');
ok(coins.every(c => c.x >= c.r && c.x <= 100 - c.r + 0.01), 'walls hold');
// overlap relaxation separates stacked coins
coins = [S.makeCoin(50, 60, 'coin'), S.makeCoin(51, 60, 'coin')];
for (let i = 0; i < 30; i++) S.step(coins, 16, 1 / 60);
const d = Math.hypot(coins[1].x - coins[0].x, coins[1].y - coins[0].y);
ok(d > 5.5, 'coins separate, d=' + d.toFixed(2));
console.log('round PASS', n, 'assertions; cascade collected', collected, 'lost', lost);
