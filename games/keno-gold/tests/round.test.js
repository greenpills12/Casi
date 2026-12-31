'use strict';
const assert = require('assert');
const s = require('../src/state');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
// draw: 20 unique 1..80
for (let i = 0; i < 200; i++) {
  const d = s.drawNumbers();
  ok(d.length === 20 && new Set(d).size === 20 && d.every(x => x >= 1 && x <= 80), 'draw valid');
}
// seeded rng determinism
let seed = 42; const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const d1 = s.drawNumbers(rng); seed = 42; ok(JSON.stringify(d1) === JSON.stringify(s.drawNumbers(rng)), 'seeded draw');
// quick pick
for (let c = 1; c <= 10; c++) ok(s.quickPick(c).length === c, 'quickpick ' + c);
assert.throws(() => s.quickPick(0)); assert.throws(() => s.quickPick(11)); n += 2;
// validate picks
assert.throws(() => s.validatePicks([])); assert.throws(() => s.validatePicks([1,1]));
assert.throws(() => s.validatePicks([81])); assert.throws(() => s.validatePicks([1,2,3,4,5,6,7,8,9,10,11])); n += 4;
ok(JSON.stringify(s.validatePicks([9,3])) === '[3,9]', 'sorted');
// settle hits/win
const drawn = Array.from({length:20},(_,i)=>i+1);
let r = s.settle([1,2,3], drawn, 100);
ok(r.hits === 3 && r.multiplier === 38 && r.win === 3800, '3/3 pays x38');
r = s.settle([1,50], drawn, 20);
ok(r.hits === 1 && r.win === 20, '1/2 returns bet');
r = s.settle([50,60,70], drawn, 20);
ok(r.hits === 0 && r.win === 0, 'no hits no win');
r = s.settle([1,2,3,4,5,6,7,8,9,10], drawn, 10);
ok(r.hits === 10 && r.win === 450000, '10/10 top prize');
assert.throws(() => s.settle([1], [1,2], 10)); n++;
// paytable monotonic top prizes + exact RTP band
for (let p = 1; p <= 10; p++) {
  const rtp = s.exactRtp(p);
  ok(rtp > 0.93 && rtp < 0.96, 'rtp band picks ' + p + ' = ' + rtp);
  ok(s.multiplierFor(p, p) > 0, 'top prize picks ' + p);
}
console.log('round PASS (' + n + ' assertions)');
