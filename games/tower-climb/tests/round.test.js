'use strict';
const assert = require('assert');
const S = require('../src/state.js');
const G = require('../src/game.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const near = (a, b, e=1e-9) => Math.abs(a-b) < e;

// Modes and multipliers
ok(S.FLOORS === 8, '8 floors');
ok(S.MODES.easy.tiles === 4 && S.MODES.easy.traps === 1, 'easy 4/1');
ok(S.MODES.normal.tiles === 3 && S.MODES.normal.traps === 1, 'normal 3/1');
ok(S.MODES.hard.tiles === 2 && S.MODES.hard.traps === 1, 'hard 2/1');
ok(S.MODES.extreme.tiles === 3 && S.MODES.extreme.traps === 2, 'extreme 3/2');
ok(S.multiplier('normal', 0) === 0, 'no floor no multiplier');
ok(near(S.multiplier('normal', 1), 0.97 * 1.5), 'normal floor1 1.455x');
ok(near(S.multiplier('hard', 8), 0.97 * 256), 'hard top 248.32x');
ok(near(S.multiplier('extreme', 8), 0.97 * 6561), 'extreme top 6364.17x');
// RTP exactly 97% at every cash-out point, every mode
for (const id of Object.keys(S.MODES))
  for (let k = 1; k <= 8; k++)
    ok(near(S.survival(id, k) * S.multiplier(id, k), 0.97, 1e-12), `RTP ${id} floor ${k}`);
// Trap placement: right count, in range, unique
for (const id of Object.keys(S.MODES)) {
  const traps = S.makeTraps(id, () => 0.42);
  ok(traps.length === 8, id + ' trap floors');
  traps.forEach((t, f) => {
    ok(t.length === S.MODES[id].traps, id + ' trap count floor ' + f);
    ok(new Set(t).size === t.length, id + ' traps unique');
    t.forEach(x => ok(x >= 0 && x < S.MODES[id].tiles, id + ' trap in range'));
  });
}
// Deterministic run: rng 0 => shuffle picks... verify via traps directly
let run = S.createRun({ bet: 100, mode: 'normal', rng: () => 0 });
const safeTile = f => [0,1,2].find(t => !run.traps[f].includes(t));
let r = S.pick(run, safeTile(0));
ok(r.safe && r.cleared === 1, 'safe pick climbs');
ok(r.payout === Math.floor(100 * 1.455), 'floor1 payout 145');
r = S.pick(run, safeTile(1));
ok(r.safe && r.cleared === 2, 'second floor');
ok(S.cashOut(run) === Math.floor(100 * 0.97 * 2.25), 'cash out 218');
ok(run.status === 'cashed', 'status cashed');
assert.throws(() => S.pick(run, 0)); n++;
// Trap death
run = S.createRun({ bet: 50, mode: 'hard', rng: () => 0.9 });
r = S.pick(run, run.traps[0][0]);
ok(!r.safe && r.payout === 0 && run.status === 'dead', 'trap kills run');
assert.throws(() => S.cashOut(run)); n++;
// Top floor auto-pays
run = S.createRun({ bet: 20, mode: 'easy', rng: () => 0.3 });
for (let f = 0; f < 8; f++) {
  const safe = [0,1,2,3].find(t => !run.traps[f].includes(t));
  r = S.pick(run, safe);
}
ok(run.status === 'topped' && r.payout === S.payoutFor(20, 'easy', 8), 'top floor auto pay');
// Cash out before any floor rejected
run = S.createRun({ bet: 10, mode: 'normal' });
assert.throws(() => S.cashOut(run)); n++;
assert.throws(() => S.pick(run, 7)); n++;
assert.throws(() => S.createRun({ bet: 0 })); n++;
assert.throws(() => S.modeOf('insane')); n++;
// Session: balance flow
let s = G.createSession({ balance: 1000, rng: () => 0 });
ok(G.betOf(s) === 100, 'default bet 100');
G.start(s); ok(s.balance === 900, 'bet deducted');
const st = [0,1,2].find(t => !s.run.traps[0].includes(t));
G.pickTile(s, st);
ok(G.cashOut(s) === 145 && s.balance === 1045 && s.lastWin === 145, 'session cash out credits');
assert.throws(() => G.start(G.createSession({ balance: 5 }))); n++;
s = G.createSession({ balance: 3 }); G.refill(s);
ok(s.balance === 1003, 'refill when broke');
s = G.createSession({ balance: 1000 }); G.refill(s);
ok(s.balance === 1000, 'no refill when solvent');
// Bet/mode locked mid-climb
s = G.createSession({ rng: () => 0 }); G.start(s);
ok(G.setBet(s, 1) === 100, 'bet locked mid-climb');
ok(G.setMode(s, 'hard') === 'normal', 'mode locked mid-climb');
// Seeded simulation: cash out at floor 3, normal => RTP ~97%
let seed = 123456789;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
let wagered = 0, returned = 0;
for (let i = 0; i < 60000; i++) {
  const rr = S.createRun({ bet: 100, mode: 'normal', rng });
  wagered += 100;
  let alive = true;
  for (let f = 0; f < 3 && alive; f++) alive = S.pick(rr, Math.floor(rng() * 3)).safe;
  if (alive) returned += S.cashOut(rr);
}
const rtp = returned / wagered;
ok(rtp > 0.93 && rtp < 1.01, 'sim RTP ~97%, got ' + rtp.toFixed(4));
console.log(`round PASS (${n} assertions) simRTP=${rtp.toFixed(4)}`);
