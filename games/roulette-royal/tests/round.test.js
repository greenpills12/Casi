'use strict';
const assert = require('assert');
const S = require('../src/state.js');
const G = require('../src/game.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(S.ORDER.length === 37 && new Set(S.ORDER).size === 37, '37 unique pockets');
ok(S.ORDER[0] === 0 && S.ORDER[1] === 32 && S.ORDER[36] === 26, 'European order');
ok(S.REDS.length === 18 && S.isRed(7) && !S.isRed(8) && S.colorOf(0) === 'green', 'colours');
/* straight */
ok(S.settle({n7:10}, 7).back === 360, 'straight pays 35:1 + stake');
ok(S.settle({n7:10}, 8).back === 0, 'straight misses');
ok(S.settle({n0:10}, 0).back === 360, 'zero straight pays');
/* even money */
ok(S.settle({red:25}, 7).back === 50, 'red wins 1:1');
ok(S.settle({red:25}, 8).back === 0, 'red loses to black');
ok(S.settle({black:25}, 8).back === 50, 'black wins');
ok(S.settle({even:10}, 12).back === 20 && S.settle({odd:10}, 12).back === 0, 'even/odd');
ok(S.settle({low:10}, 18).back === 20 && S.settle({high:10}, 18).back === 0, 'low/high boundary');
ok(S.settle({high:10}, 19).back === 20, 'high wins 19');
/* zero kills outside bets */
ok(S.settle({red:25, even:25, low:25, dozen1:25, col1:25}, 0).back === 0, 'zero kills outside bets');
/* dozens + columns 2:1 */
ok(S.settle({dozen1:10}, 12).back === 30 && S.settle({dozen2:10}, 13).back === 30 && S.settle({dozen3:10}, 36).back === 30, 'dozens pay 2:1');
ok(S.settle({dozen1:10}, 13).back === 0, 'dozen boundary');
ok(S.settle({col1:10}, 34).back === 30 && S.settle({col2:10}, 35).back === 30 && S.settle({col3:10}, 36).back === 30, 'columns pay 2:1');
ok(S.settle({col3:10}, 34).back === 0, 'column miss');
/* combined + totals */
ok(S.totalBet({red:25, n7:10}) === 35, 'total bet');
ok(S.settle({red:25, n7:10, dozen1:10}, 7).back === 50 + 360 + 30, 'combined settle');
/* RTP exact: every bet type returns 36/37 */
for (const key of ['n7','red','black','even','odd','low','high','dozen2','col2']) {
  let back = 0; for (let i = 0; i < 37; i++) back += S.settle({[key]:37}, i).back;
  ok(back === 37 * 36, 'RTP 36/37 for ' + key);
}
ok(Math.abs(S.RTP - 36/37) < 1e-12, 'RTP constant');
/* round */
const r = G.playRound({red:10}, () => 7/37);
ok(r.result === 7 && r.back === 20 && r.net === 10, 'playRound win');
assert.throws(() => G.playRound({}, Math.random)); n++;
console.log('round PASS (' + n + ' assertions)');
