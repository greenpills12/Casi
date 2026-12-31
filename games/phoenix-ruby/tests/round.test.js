'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(S.LINES.length === 20 && S.LINE_COUNT === 20, '20 paylines');
ok(new Set(S.LINES.map(l => l.join(','))).size === 20, 'paylines unique');
ok(S.BETS[0] === 20 && S.BETS[S.BETS.length - 1] === 1000, 'bets 20-1000');
ok(S.SYMBOLS.length === 12, '12 symbols incl wild+scatter');

const PHOENIX3 = [['queen','phoenix','lotus'],['king','phoenix','ace'],
  ['feather','phoenix','queen'],['lotus','king','feather'],['ace','queen','king']];
const SCATTER3 = [['scatter','queen','king'],['ace','lotus','scatter'],
  ['feather','ring','egg'],['crown','scatter','queen'],['king','ace','lotus']];
const LOSING = [['queen','king','ace'],['lotus','feather','ring'],
  ['egg','crown','queen'],['king','ace','lotus'],['feather','queen','king']];

// line win: 3 phoenix on middle line, bet 100 -> line bet 5 -> 100*5=500
let g = S.createGame(1000);
ok(S.BETS[g.betIndex] === 100, 'default bet 100');
ok(g.balance === 1000 && g.multiplier === 1, 'start balance 1000, multiplier x1');
let r = S.playSpin(g, Math.random, PHOENIX3);
ok(r.wins.some(w => w.symbol === 'phoenix' && w.count === 3 && w.amount === 500), '3 phoenix pay 500');
ok(g.balance === 1000 - 100 + r.totalWin, 'balance reconciles');
ok(g.multiplier === 1, 'base-game win does not raise multiplier');

// wild substitutes (not scatter): wild+queen+queen = 3 queens 10*5=50
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['lotus','wild','king'],['ace','queen','feather'],
  ['king','queen','lotus'],['feather','ace','queen'],['queen','lotus','ace']]);
ok(r.wins.some(w => w.symbol === 'queen' && w.count === 3 && w.amount === 50), 'wild substitutes for queen');
ok(!r.wins.some(w => w.symbol === 'scatter'), 'scatter never line-pays');

// pure wild run pays wild table: 3 wilds = 200*5=1000
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['lotus','wild','king'],['ace','wild','feather'],
  ['king','wild','lotus'],['feather','ace','queen'],['queen','lotus','ace']]);
ok(r.wins.some(w => w.symbol === 'wild' && w.count === 3 && w.amount === 1000), '3 wilds pay 1000');

// scatter anywhere: 3 -> 2x total bet + 10 free spins, no line win in this grid
g = S.createGame(1000);
r = S.playSpin(g, Math.random, SCATTER3);
ok(r.scatterCount === 3 && r.freeSpinsAwarded === 10, '3 scatters award 10 FS');
ok(r.scatterWin === 200 && r.lineWin === 0, 'scatter pays 2x bet, no line win');
ok(g.freeSpinsLeft === 10 && g.multiplier === 1, 'FS state set, multiplier x1');
const balBefore = g.balance;
r = S.playSpin(g, Math.random, SCATTER3); // free spin, retriggers, scatter-only win
ok(r.inFreeSpins && g.freeSpinsLeft === 19, 'retrigger +10 (10-1+10)');
ok(g.balance === balBefore + r.totalWin, 'free spin deducts no bet');
ok(g.multiplier === 1, 'scatter-only FS win does not raise multiplier');
ok(r.scatterWin === 200, 'scatter pay never multiplied');

// rebirth: line win in FS raises multiplier +1 for next spin; it then
// multiplies line wins (500 at x1 -> 1000 at x2 -> 1500 at x3)
r = S.playSpin(g, Math.random, PHOENIX3);
ok(r.multiplier === 1 && r.lineWin === 500 && g.multiplier === 2, 'FS line win raises x1->x2');
r = S.playSpin(g, Math.random, PHOENIX3);
ok(r.multiplier === 2 && r.lineWin === 1000 && g.multiplier === 3, 'x2 applies to line win, rises to x3');
r = S.playSpin(g, Math.random, PHOENIX3);
ok(r.multiplier === 3 && r.lineWin === 1500, 'x3 applies to line win');

// multiplier resets when the feature ends
g.freeSpinsLeft = 1;
r = S.playSpin(g, Math.random, LOSING);
ok(r.inFreeSpins && g.freeSpinsLeft === 0 && g.multiplier === 1, 'multiplier resets after FS end');

// 4 and 5 scatters pay 10x / 50x total bet
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['scatter','queen','king'],['ace','lotus','scatter'],
  ['feather','ring','egg'],['crown','scatter','queen'],['king','scatter','lotus']]);
ok(r.scatterCount === 4 && r.scatterWin === 1000, '4 scatters pay 10x');
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['scatter','queen','king'],['scatter','lotus','ace'],
  ['scatter','ring','egg'],['scatter','ace','queen'],['scatter','king','lotus']]);
ok(r.scatterCount === 5 && r.scatterWin === 5000, '5 scatters pay 50x');

// insufficient balance refused, nothing deducted
g = S.createGame(50); g.betIndex = 4; // bet 100
r = S.playSpin(g, Math.random);
ok(r.error === 'insufficient' && g.balance === 50, 'insufficient refused');

// seeded autoplay-style loop incl. free spins + multiplier, balance never negative
g = S.createGame(100000); g.betIndex = 0;
let a = 42; const rng = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (let k = 0; k < 25; k++) { r = S.playSpin(g, rng); assert(!r.error); while (g.freeSpinsLeft > 0) S.playSpin(g, rng); }
ok(g.balance >= 0 && g.multiplier === 1, 'autoplay loop completes, multiplier reset');

console.log('round.test.js PASS (' + n + ' assertions)');
