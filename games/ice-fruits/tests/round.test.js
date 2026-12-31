'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(S.LINES.length === 50, '50 paylines');
ok(new Set(S.LINES.map(l => l.join(','))).size === 50, 'paylines unique');
ok(S.BETS[0] === 50 && S.BETS[S.BETS.length - 1] === 2000, 'bets 50-2000');

// line win: 3 red 7 on middle line, bet 100 -> line bet 2 -> 65*2=130 on that line
let g = S.createGame(1000); // default betIndex 1 = 100
ok(S.BETS[g.betIndex] === 100, 'default bet 100');
let grid = [['cherries','seven','lemon'],['grapes','seven','orange'],['bell','seven','cherries'],
            ['lemon','orange','grapes'],['orange','lemon','bell']];
let r = S.playSpin(g, Math.random, grid);
ok(r.wins.some(w => w.symbol === 'seven' && w.count === 3 && w.amount === 130), '3 sevens pay 130');
ok(g.balance === 1000 - 100 + r.totalWin, 'balance reconciles');

// wild substitutes (not scatter): wild+cherries+cherries = 3 cherries 10*2=20
g = S.createGame(1000);
grid = [['lemon','wild','grapes'],['orange','cherries','lemon'],['grapes','cherries','orange'],
        ['lemon','bell','grapes'],['orange','lemon','cherries']];
r = S.playSpin(g, Math.random, grid);
ok(r.wins.some(w => w.symbol === 'cherries' && w.count >= 3), 'wild substitutes for cherries');
ok(!r.wins.some(w => w.symbol === 'scatter'), 'scatter never line-pays');

// pure wild run pays wild table: 3 wilds = 125*2=250
g = S.createGame(1000);
grid = [['lemon','wild','grapes'],['orange','wild','lemon'],['grapes','wild','orange'],
        ['lemon','bell','grapes'],['orange','lemon','cherries']];
r = S.playSpin(g, Math.random, grid);
ok(r.wins.some(w => w.symbol === 'wild' && w.count === 3 && w.amount === 250), '3 wilds pay 250');

// scatter anywhere: 3 -> 2x total bet + 10 free spins; free spin costs nothing; retrigger adds 10
g = S.createGame(1000);
grid = [['scatter','cherries','lemon'],['grapes','orange','scatter'],['bell','cherries','grapes'],
        ['lemon','orange','bell'],['orange','scatter','lemon']];
r = S.playSpin(g, Math.random, grid);
ok(r.scatterCount === 3 && r.freeSpinsAwarded === 10, '3 scatters award 10 FS');
ok(r.scatterWin === 200, 'scatter pays 2x bet');
ok(g.freeSpinsLeft === 10, 'FS state set');
const balBefore = g.balance;
r = S.playSpin(g, Math.random, grid); // free spin, retriggers
ok(r.inFreeSpins && g.freeSpinsLeft === 19, 'retrigger +10 (10-1+10)');
ok(g.balance === balBefore + r.totalWin, 'free spin deducts no bet');

// 5 scatters pay 50x
g = S.createGame(1000);
grid = [['scatter','cherries','lemon'],['scatter','orange','grapes'],['scatter','cherries','bell'],
        ['scatter','orange','lemon'],['scatter','lemon','orange']];
r = S.playSpin(g, Math.random, grid);
ok(r.scatterWin === 5000, '5 scatters pay 50x');

// insufficient balance refused, nothing deducted
g = S.createGame(50); g.betIndex = 1;
r = S.playSpin(g, Math.random);
ok(r.error === 'insufficient' && g.balance === 50, 'insufficient refused');

// seeded autoplay-style loop incl. free spins, balance never negative
g = S.createGame(100000); g.betIndex = 0;
let a = 42; const rng = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (let k = 0; k < 25; k++) { r = S.playSpin(g, rng); assert(!r.error); while (g.freeSpinsLeft > 0) S.playSpin(g, rng); }
ok(g.balance >= 0, 'autoplay loop completes');

console.log('round.test.js PASS (' + n + ' assertions)');
