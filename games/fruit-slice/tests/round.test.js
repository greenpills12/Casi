'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0;
function ok(cond, msg) { assert(cond, msg); n++; }
const fruit = id => ({ kind: 'fruit', id, points: 10, juice: '#fff' });
const golden = { kind: 'golden', id: 'golden', points: 50, juice: '#ffd700' };
const bomb = { kind: 'bomb', id: 'bomb', points: 0, juice: '#333' };

// scoring single fruit, no combo
let run = S.createRun();
let ev = S.applySwipe(run, [fruit('orange')]);
ok(run.score === 10 && run.sliced === 1, 'single fruit 10 pts');
ok(!ev.some(e => e.type === 'combo'), 'no combo for 1');
// two fruits no combo
S.applySwipe(run, [fruit('lemon'), fruit('apple')]);
ok(run.score === 30, 'two fruits 20 more, no combo bonus');
// combo 3: 30 + 5 bonus
ev = S.applySwipe(run, [fruit('kiwi'), fruit('peach'), fruit('strawberry')]);
ok(run.score === 65, 'combo3 score 65 got ' + run.score);
ok(ev.some(e => e.type === 'combo' && e.count === 3 && e.bonus === 5), 'combo event');
ok(run.bestCombo === 3, 'best combo tracked');
// combo 5: 50 + 15 bonus
S.applySwipe(run, [fruit('orange'), fruit('lemon'), fruit('apple'), fruit('kiwi'), fruit('peach')]);
ok(run.score === 130 && run.bestCombo === 5, 'combo5 bonus 15');
// golden: 50 pts + 5 sec
const t0 = run.timeLeft;
ev = S.applySwipe(run, [golden]);
ok(run.score === 180 && run.timeLeft === t0 + 5, 'golden 50 + 5s');
ok(ev.some(e => e.type === 'golden-time'), 'golden-time event');
// bomb costs life, no points
ev = S.applySwipe(run, [bomb]);
ok(run.lives === 2 && run.bombs === 1 && run.score === 180, 'bomb -1 life');
ok(ev.some(e => e.type === 'bomb'), 'bomb event');
// bomb inside combo swipe: fruits still count
run = S.createRun();
S.applySwipe(run, [fruit('orange'), bomb, fruit('lemon'), fruit('apple')]);
ok(run.score === 35 && run.lives === 2, 'combo counts despite bomb');
// miss costs life; bomb miss does not
run = S.createRun();
S.applyMiss(run, fruit('kiwi'));
ok(run.lives === 2 && run.missed === 1, 'miss -1 life');
S.applyMiss(run, bomb);
ok(run.lives === 2, 'bomb falling past is safe');
// lives out ends run; further swipes ignored
S.applyMiss(run, fruit('kiwi')); S.applyMiss(run, fruit('kiwi'));
ok(run.over && run.overReason === 'lives' && run.lives === 0, 'game over by lives');
const s0 = run.score;
S.applySwipe(run, [fruit('orange')]);
ok(run.score === s0, 'no scoring after game over');
// timer ends run
run = S.createRun();
S.tick(run, 59.5); ok(!run.over && Math.abs(run.timeLeft - 0.5) < 1e-9, 'timer ticking');
ev = S.tick(run, 1);
ok(run.over && run.overReason === 'time' && run.timeLeft === 0, 'game over by time');
// prize = floor(score/20)
run = S.createRun(); run.score = 419;
ok(S.prizeCoins(run) === 20, 'prize floor 419/20=20');
run.score = 19; ok(S.prizeCoins(run) === 0, 'prize 0 under 20');
// spawn distribution sanity (seeded LCG)
let seed = 42; const rng = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
let bombs = 0, golds = 0, fruits = 0;
for (let i = 0; i < 20000; i++) {
  const sp = S.pickSpawn(rng);
  if (sp.kind === 'bomb') bombs++; else if (sp.kind === 'golden') golds++; else fruits++;
  assert(sp.id && typeof sp.points === 'number', 'spawn shape');
}
ok(bombs / 20000 > 0.11 && bombs / 20000 < 0.17, 'bomb rate ~14%: ' + bombs / 20000);
ok(golds / 20000 > 0.02 && golds / 20000 < 0.05, 'golden rate ~3.5%: ' + golds / 20000);
ok(fruits > 15000, 'mostly fruit');
console.log('round PASS (' + n + ' assertions)');
