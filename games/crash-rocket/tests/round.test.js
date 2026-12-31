'use strict';
const assert = require('assert');
const S = require('../src/state.js');
const { createGame } = require('../src/game.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (a, b, eps, m) => ok(Math.abs(a - b) <= eps, m + ` (${a} vs ${b})`);

/* crash point formula */
ok(S.crashPointFromRandom(0) === 1, 'u=0 instant crash 1.00');
ok(S.crashPointFromRandom(0.029) === 1, 'u<0.03 instant crash');
near(S.crashPointFromRandom(0.03), 1.0, 0.001, 'u=0.03 boundary ~1.00');
near(S.crashPointFromRandom(0.515), 2.0, 0.001, 'u=0.515 -> 2.00x');
near(S.crashPointFromRandom(0.903), 10.0, 0.001, 'u=0.903 -> 10.00x');
ok(S.crashPointFromRandom(0.999999) === S.MAX_CRASH, 'crash capped at MAX_CRASH');
assert.throws(() => S.crashPointFromRandom(1)); n++;
assert.throws(() => S.crashPointFromRandom(-0.1)); n++;
/* monotonic in u */
let prev = 0;
for (let u = 0; u < 1; u += 0.01) {
  const cp = S.crashPointFromRandom(u);
  ok(cp >= prev && cp >= 1, 'crash monotonic and >=1 at u=' + u.toFixed(2));
  prev = cp;
}

/* growth curve */
near(S.multiplierAtTime(0), 1, 1e-9, 'multiplier starts 1.00');
near(S.multiplierAtTime(S.timeToMultiplier(2)), 2, 1e-9, 'time<->multiplier round trip 2x');
near(S.multiplierAtTime(S.timeToMultiplier(10)), 10, 1e-9, 'time<->multiplier round trip 10x');
ok(S.multiplierAtTime(5) > S.multiplierAtTime(4), 'multiplier rises exponentially');

/* payout + resolution */
ok(S.payoutFor(50, 2.47) === 123, 'payout floors bet x multiplier');
ok(S.payoutFor(10, 1.05) === 10, 'payout whole coins');
let r = S.resolveRound({ bet: 50, crashPoint: 5.25, cashoutAt: 2.47 });
ok(r.outcome === 'cashout' && r.payout === 123 && r.profit === 73, 'cashout win resolves');
r = S.resolveRound({ bet: 50, crashPoint: 1.83, cashoutAt: null });
ok(r.outcome === 'crash' && r.payout === 0 && r.profit === -50, 'crash loses bet');
r = S.resolveRound({ bet: 50, crashPoint: 2.0, cashoutAt: 2.0 });
ok(r.outcome === 'crash', 'cashing exactly at crash point is too late');
r = S.resolveRound({ bet: 50, crashPoint: 1.0, cashoutAt: 1.0 });
ok(r.outcome === 'crash', 'instant crash cannot be cashed');

/* bets */
ok(S.betAt(S.DEFAULT_BET_INDEX) === 50, 'default bet 50');
ok(S.BETS[0] === 10 && S.BETS[S.BETS.length - 1] === 500, 'bet range 10-500');
ok(S.clampBetIndex(-3) === 0 && S.clampBetIndex(99) === S.BETS.length - 1, 'bet index clamps');

/* session flow with deterministic rng */
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
let g = createGame({ rng: () => 0.515 }); /* crash 2.00 */
ok(g.balance === 1000 && g.betAmount() === 50, 'starts 1000 balance, 50 bet');
ok(g.launch() === 2.0 && g.balance === 950 && g.phase === 'flying', 'launch deducts bet');
let res = g.cashOut(1.5);
ok(res.outcome === 'cashout' && res.payout === 75 && g.balance === 1025, 'cashout credits payout');
ok(g.history[0] === 2.0, 'history records crash point');
g = createGame({ rng: () => 0.01 }); /* instant crash */
g.launch();
res = g.cashOut(1.2);
ok(res.outcome === 'crash' && g.balance === 950, 'cash attempt past crash point loses');
g = createGame({ rng: () => 0.9 });
g.launch(3.5); /* forced crash hook */
ok(g.crashPoint === 3.5, 'forced crash hook for tests/demo');
res = g.crash();
ok(res.outcome === 'crash' && g.balance === 950, 'crash settle');
ok(g.cashOut(2) === null && g.crash() === null, 'no double settle');
g.balance = 30;
ok(!g.canLaunch() && g.launch() === null, 'cannot launch bet above balance');
g.refill();
ok(g.balance === 1030 && g.canLaunch(), 'refill +1000');

/* history colours */
ok(S.historyClass(1.0) === 'histLow' && S.historyClass(1.8) === 'histMid' &&
   S.historyClass(3.2) === 'histHigh' && S.historyClass(25) === 'histMega',
   'history pill colour bands');

/* RTP simulation: every fixed cash-out strategy returns ~97% */
[1.5, 2, 5, 10].forEach((target, idx) => {
  const rng = mulberry32(12345 + idx * 777);
  const N = 200000, bet = 100;
  let returned = 0, instant = 0;
  for (let i = 0; i < N; i++) {
    const cp = S.crashPointFromRandom(rng());
    if (cp <= 1) instant++;
    if (target < cp) returned += S.payoutFor(bet, target);
  }
  const rtp = returned / (N * bet);
  console.log(`  cash-out ${target}x simulated RTP ${(rtp * 100).toFixed(2)}%`);
  near(rtp, 0.97, 0.015, `RTP ~97% cashing at ${target}x`);
  if (idx === 0) near(instant / N, 0.03, 0.004, 'instant crash ~3%');
});

console.log('round.test.js PASS (' + n + ' assertions)');
