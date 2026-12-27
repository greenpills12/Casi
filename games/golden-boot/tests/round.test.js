'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const pkg = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(pkg, 'game.json'), 'utf8'));
assert.strictEqual(manifest.id, 'golden-boot');
assert.strictEqual(manifest.id, path.basename(pkg));
assert.ok(fs.existsSync(path.join(pkg, 'index.html')));
for (const rel of [manifest.integration.adapter, manifest.math.model, 'src/main.js', 'src/state.js', 'ui/style.css', 'ui/assets.css']) {
  assert.ok(fs.existsSync(path.join(pkg, rel)), 'declared path exists: ' + rel);
}
const S = require('../src/state.js');
const goal = () => 0;       // rng below every prob
const miss = () => 0.999;   // rng above every prob

// RTP per quadrant = 95%
for (const id of Object.keys(S.QUADRANTS)) {
  const q = S.QUADRANTS[id];
  assert.ok(Math.abs(q.multiplier * q.prob - 0.95) < 1e-9, id + ' RTP');
}
// Reference-screen profit display at 0.25 bet
assert.strictEqual(S.round2(0.25 * (S.QUADRANTS.TL.multiplier - 1)), 1.07);
assert.strictEqual(S.round2(0.25 * (S.QUADRANTS.TR.multiplier - 1)), 0.30);
assert.strictEqual(S.round2(0.25 * (S.QUADRANTS.BL.multiplier - 1)), 0.32);
assert.strictEqual(S.round2(0.25 * (S.QUADRANTS.BR.multiplier - 1)), 0.87);
// Gold = higher payout, lower chance than purple
assert.ok(S.QUADRANTS.TL.multiplier > S.QUADRANTS.TR.multiplier && S.QUADRANTS.TL.prob < S.QUADRANTS.TR.prob);

// Goal then cash out: bet 1 on TR x2.20 -> prize 2.20
let st = S.createState(1000);
let r = S.shoot(st, 'TR', goal);
assert.strictEqual(r.goal, true); assert.strictEqual(st.balance, 999); assert.strictEqual(st.prize, 2.2);
r = S.cashOut(st);
assert.strictEqual(r.paid, 2.2); assert.strictEqual(st.balance, 1001.2);

// Heat Check: second goal multiplier +5%
st = S.createState(1000);
S.shoot(st, 'BL', goal); // prize 2.28
r = S.shoot(st, 'BL', goal); // 2.28 * 2.28*1.05
assert.strictEqual(st.prize, S.round2(2.28 * 2.28 * 1.05));

// Miss loses amount riding, round over
st = S.createState(1000);
S.shoot(st, 'TL', goal);
r = S.shoot(st, 'TL', miss);
assert.strictEqual(r.goal, false); assert.strictEqual(st.phase, 'over'); assert.strictEqual(st.balance, 999);
assert.strictEqual(S.shoot(st, 'TL', goal).ok, false);
assert.strictEqual(S.cashOut(st).ok, false);

// Max streak 5 auto cash-out
st = S.createState(1000);
for (let i = 0; i < 4; i++) { r = S.shoot(st, 'TR', goal); assert.strictEqual(r.autoCashOut, undefined); }
r = S.shoot(st, 'TR', goal);
assert.strictEqual(r.autoCashOut, true); assert.strictEqual(st.phase, 'over');
assert.ok(st.balance > 1000);

// Insufficient balance + invalid inputs, no deduction
st = S.createState(0.5);
assert.strictEqual(S.shoot(st, 'TL', goal).error, 'insufficient-balance');
assert.strictEqual(st.balance, 0.5);
assert.strictEqual(S.shoot(st, 'XX', goal).error, 'invalid-quadrant');
assert.strictEqual(S.setBet(st, 3).error, 'invalid-bet');
assert.strictEqual(S.setBet(st, 0.25).ok, true);

// Autoplay stop conditions
const cfg = { rounds: 10, shotsPerRound: 2, quadrants: ['TL', 'BR'], stopProfit: 50, stopLoss: 20 };
assert.strictEqual(S.autoplayShouldStop(cfg, { roundsDone: 10, net: 0 }), 'rounds-complete');
assert.strictEqual(S.autoplayShouldStop(cfg, { roundsDone: 3, net: 50 }), 'stop-profit');
assert.strictEqual(S.autoplayShouldStop(cfg, { roundsDone: 3, net: -20 }), 'stop-loss');
assert.strictEqual(S.autoplayShouldStop(cfg, { roundsDone: 3, net: 5 }), null);
assert.strictEqual(S.autoplayQuadrant(cfg, 3), 'BR');
assert.ok(['TL', 'TR', 'BL', 'BR'].includes(S.autoplayQuadrant({ quadrants: 'random' }, 0, () => 0.99)));
console.log('round.test.js PASS');
