'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// multiplier formula + monotonic
for (const d of Object.keys(S.DIFFICULTIES)) {
  let prev = 1;
  for (let i = 1; i <= S.LANES; i++) {
    const m = S.multiplierAt(d, i);
    ok(m > prev, d + ' multiplier rises at ' + i); prev = m;
    const ev = S.survivalChance(d, i) * m;
    ok(ev <= S.RTP + 1e-9 && ev > S.RTP - 0.02, d + ' EV~RTP at ' + i + ' = ' + ev);
  }
}
ok(S.multiplierAt('easy', 20) === 2.19, 'easy lane20 x2.19 got ' + S.multiplierAt('easy', 20));
ok(S.multiplierAt('extreme', 20) > 300, 'extreme lane20 big');

// survive then crash
let r = S.createRound(100, 'medium');
let res = S.stepRound(r, () => 0.5);
ok(!res.crashed && res.step === 1 && res.multiplier === S.multiplierAt('medium', 1), 'safe step');
res = S.stepRound(r, () => 0.95);
ok(res.crashed && r.payout === 0 && r.finished, 'crash loses');
assert.throws(() => S.stepRound(r, () => 0)); n++;

// cash out
r = S.createRound(100, 'hard');
assert.throws(() => S.cashOut(r)); n++;
S.stepRound(r, () => 0.1); S.stepRound(r, () => 0.1); S.stepRound(r, () => 0.1);
const co = S.cashOut(r);
ok(co.payout === Math.round(100 * S.multiplierAt('hard', 3)), 'cashout payout');
ok(r.finished, 'cashout finishes');

// full road auto cashout
r = S.createRound(50, 'easy');
for (let i = 0; i < 20; i++) res = S.stepRound(r, () => 0.01);
ok(res.autoCashout && res.payout === Math.round(50 * 2.19), 'full road payout ' + res.payout);

// seeded sim: cash out at lane 5 medium -> RTP ~97%
let seed = 123456789;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
let wagered = 0, returned = 0;
for (let i = 0; i < 200000; i++) {
  const round = S.createRound(100, 'medium'); wagered += 100;
  let alive = true;
  for (let s = 0; s < 5; s++) { if (S.stepRound(round, rng).crashed) { alive = false; break; } }
  if (alive) returned += S.cashOut(round).payout;
}
const rtp = returned / wagered;
ok(rtp > 0.94 && rtp < 1.0, 'sim RTP ~97% got ' + rtp.toFixed(4));
console.log('round PASS (' + n + ' assertions) simRTP=' + rtp.toFixed(4));
