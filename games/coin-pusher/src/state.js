'use strict';
/* Coin Pusher physics + economy (pure, testable).
   Field: x 0..100 (left..right), y 0..100 (back pusher .. front edge).
   Coins are circles. The pusher plate sweeps the back zone; coins pushed
   past y=100 fall into the tray and pay. Front-corner gutters (x<7 or
   x>93 at the edge) swallow coins with no pay — the house edge, stated
   honestly in help. Prize gems pay 5x coin value, chips 2x. */
var FIELD = { w: 100, h: 100, coinR: 3.4, gutter: 7 };
var VALUES = [10, 25, 50, 100];

function makeCoin(x, y, kind) {
  return { x: x, y: y, vx: 0, vy: 0, r: kind === 'gem' ? 3.0 : FIELD.coinR,
           kind: kind || 'coin', spin: Math.random() * 6.28, settled: 0 };
}
function seedShelf(rng) {
  rng = rng || Math.random;
  var coins = [];
  for (var row = 0; row < 7; row++) {
    for (var i = 0; i < 11; i++) {
      if (rng() < 0.12) continue;
      var x = 10 + i * 8 + (row % 2 ? 3.6 : 0) + (rng() - 0.5) * 1.6;
      var y = 36 + row * 8.8 + (rng() - 0.5) * 1.6;
      coins.push(makeCoin(Math.min(92, x), y, 'coin'));
    }
  }
  coins.push(makeCoin(30, 58, 'gem'));
  coins.push(makeCoin(68, 66, 'gem'));
  coins.push(makeCoin(50, 46, 'chip'));
  coins.push(makeCoin(82, 52, 'chip'));
  return coins;
}
/* One physics step. pusherY = front face of the pusher plate.
   Returns {collected:[coins], lost:[coins]} removed this step. */
function step(coins, pusherY, dt) {
  dt = Math.min(dt || 0.016, 0.033);
  var i, j, c;
  for (i = 0; i < coins.length; i++) {
    c = coins[i];
    // pusher plate shoves anything it touches forward
    if (c.y - c.r < pusherY && c.y > pusherY - 14) {
      c.y = pusherY + c.r;
      if (c.vy < 24) c.vy = 24;
    }
    c.x += c.vx * dt; c.y += c.vy * dt;
    c.vx *= 0.94; c.vy *= 0.94;
    if (Math.abs(c.vx) < 0.05) c.vx = 0;
    if (Math.abs(c.vy) < 0.05) c.vy = 0;
    // side walls
    if (c.x < c.r + 1) { c.x = c.r + 1; c.vx = Math.abs(c.vx) * 0.4; }
    if (c.x > FIELD.w - c.r - 1) { c.x = FIELD.w - c.r - 1; c.vx = -Math.abs(c.vx) * 0.4; }
    if (c.y < c.r) { c.y = c.r; c.vy = Math.abs(c.vy) * 0.3; }
  }
  // coin-coin collisions (positional, a few relaxation passes)
  for (var pass = 0; pass < 3; pass++) {
    for (i = 0; i < coins.length; i++) {
      for (j = i + 1; j < coins.length; j++) {
        var a = coins[i], b = coins[j];
        var dx = b.x - a.x, dy = b.y - a.y;
        var min = a.r + b.r, d2 = dx * dx + dy * dy;
        if (d2 > 0.0001 && d2 < min * min) {
          var d = Math.sqrt(d2), push = (min - d) / 2;
          var nx = dx / d, ny = dy / d;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
          // transfer a little momentum forward so piles cascade
          b.vy += Math.max(0, a.vy) * 0.55 * Math.max(0, ny); a.vy += Math.max(0, b.vy) * 0.55 * Math.max(0, -ny);
          a.vy *= 0.92;
        }
      }
    }
  }
  var collected = [], lost = [], keep = [];
  for (i = 0; i < coins.length; i++) {
    c = coins[i];
    if (c.y - c.r > FIELD.h) {
      if (c.x < FIELD.gutter + c.r || c.x > FIELD.w - FIELD.gutter - c.r) lost.push(c);
      else collected.push(c);
    } else keep.push(c);
  }
  coins.length = 0;
  for (i = 0; i < keep.length; i++) coins.push(keep[i]);
  return { collected: collected, lost: lost };
}
function prizeFor(coin, coinValue) {
  if (coin.kind === 'gem') return coinValue * 5;
  if (coin.kind === 'chip') return coinValue * 2;
  return coinValue;
}
function pusherAt(t) { // t seconds -> plate front y, sweeps 16..30
  return 23 + Math.sin(t * 1.7) * 7;
}
var api = { FIELD: FIELD, VALUES: VALUES, makeCoin: makeCoin, seedShelf: seedShelf,
            step: step, prizeFor: prizeFor, pusherAt: pusherAt };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CoinPusherState = api;
