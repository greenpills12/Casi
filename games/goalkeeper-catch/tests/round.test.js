'use strict';
const assert = require('assert');
const G = require('../src/state.js');
let n = 0;
function ok(cond, msg) { assert(cond, msg); n++; }
/* corners mirror the bundle */
ok(G.CORNERS.length === 4, 'four corners');
ok(G.CORNERS[0].name === 'top left' && G.CORNERS[3].name === 'bottom right', 'corner names');
ok(G.isTop(G.CORNERS[0]) && G.isTop(G.CORNERS[1]) &&
   !G.isTop(G.CORNERS[2]) && !G.isTop(G.CORNERS[3]), 'top/bottom split at y>1.2');
ok(G.SAVE_PROBABILITY === 0.72, 'save probability 0.72');
/* corner pick: rng buckets */
ok(G.pickCorner(() => 0).name === 'top left', 'rng 0 -> corner 0');
ok(G.pickCorner(() => 0.26).name === 'top right', 'rng .26 -> corner 1');
ok(G.pickCorner(() => 0.51).name === 'bottom left', 'rng .51 -> corner 2');
ok(G.pickCorner(() => 0.99).name === 'bottom right', 'rng .99 -> corner 3');
/* save decision boundary at 0.72 (second rng call when corner forced) */
let seq = [0.71];
ok(G.decideShot(() => seq.shift(), { corner: 1 }).caught === true, 'rng .71 saves');
seq = [0.72];
ok(G.decideShot(() => seq.shift(), { corner: 1 }).caught === false, 'rng .72 concedes');
/* dive side: correct on save, wrong on goal */
let s = G.decideShot(null, { corner: 0, caught: true });
ok(s.diveSide === -1 && s.top && s.outcome === 'saved', 'save top-left dives left');
s = G.decideShot(null, { corner: 0, caught: false });
ok(s.diveSide === 1 && s.outcome === 'goal', 'goal top-left dives wrong (right)');
s = G.decideShot(null, { corner: 3, caught: true });
ok(s.diveSide === 1 && !s.top, 'save bottom-right dives right, low');
s = G.decideShot(null, { corner: 2, caught: false });
ok(s.diveSide === 1 && !s.top, 'goal bottom-left dives wrong (right)');
assert.throws(() => G.decideShot(null, { corner: 4 }), /bad corner/); n++;
/* score */
const score = G.createScore();
ok(score.saved === 0 && score.goals === 0, 'score starts 0-0');
G.applyResult(score, G.decideShot(null, { corner: 1, caught: true }));
G.applyResult(score, G.decideShot(null, { corner: 1, caught: true }));
G.applyResult(score, G.decideShot(null, { corner: 2, caught: false }));
ok(score.saved === 2 && score.goals === 1, 'score accumulates');
ok(G.scoreText(score) === 'SAVES 2 \u00b7 GOALS 1', 'score pill text');
/* long-run rates with a seeded LCG: ~72% saves, ~25% per corner */
let seed = 123456789;
const rng = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const counts = { saved: 0, corners: [0, 0, 0, 0] };
for (let i = 0; i < 20000; i++) {
  const shot = G.decideShot(rng);
  if (shot.caught) counts.saved++;
  counts.corners[G.CORNERS.indexOf(shot.corner)]++;
}
const saveRate = counts.saved / 20000;
ok(saveRate > 0.70 && saveRate < 0.74, 'save rate ~0.72, got ' + saveRate);
ok(counts.corners.every(c => c / 20000 > 0.23 && c / 20000 < 0.27),
   'corners ~uniform: ' + counts.corners.join(','));
console.log('round.test.js: ' + n + ' assertions PASS (saveRate=' +
  saveRate.toFixed(4) + ')');
