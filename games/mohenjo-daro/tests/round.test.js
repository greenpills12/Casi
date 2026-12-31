'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(S.LINES.length === 20 && S.LINE_COUNT === 20, '20 paylines');
ok(new Set(S.LINES.map(l => l.join(','))).size === 20, 'paylines unique');
ok(S.BETS[0] === 20 && S.BETS[S.BETS.length - 1] === 1000, 'bets 20-1000');
ok(S.SYMBOLS.length === 11, '9 symbols + wild + scatter');
ok(S.SYMBOLS[0] === 'dancing', 'dancing girl is top symbol');
ok(S.DIG_TABLE.reduce((a, d) => a + d.weight, 0) === 100, 'dig weights sum 100');
const digEV = S.DIG_TABLE.filter(d => d.type === 'coins')
  .reduce((a, d) => a + d.x * d.weight, 0) / 100;
ok(Math.abs(digEV - 0.88) < 1e-9, 'dig coin EV 0.88x bet');

const DANCING3 = [['peacock','dancing','lotus'],['gateway','dancing','peacock'],
  ['lotus','dancing','bull'],['peacock','lotus','gateway'],['bull','peacock','lotus']];
const SCATTER3 = [['scatter','peacock','bull'],['lotus','scatter','gateway'],
  ['bull','lotus','peacock'],['gateway','scatter','lotus'],['peacock','bull','gateway']];
const LOSING = [['peacock','bull','lotus'],['lotus','gateway','peacock'],
  ['bull','peacock','gateway'],['gateway','lotus','bull'],['peacock','bull','lotus']];
const DIG0 = { type: 'coins', x: 0 };
const DIG2X = { type: 'coins', x: 2 };
const DIGMULT = { type: 'mult', x: 1 };

// line win: 3 dancing on middle line, bet 100 -> line bet 5 -> 70*5=350
let g = S.createGame(1000);
ok(S.BETS[g.betIndex] === 100, 'default bet 100');
ok(g.balance === 1000 && g.digMultiplier === 1, 'start balance 1000, dig x1');
let r = S.playSpin(g, Math.random, DANCING3);
ok(r.wins.some(w => w.symbol === 'dancing' && w.count === 3 && w.amount === 350), '3 dancing pay 350');
ok(g.balance === 1000 - 100 + r.totalWin, 'balance reconciles');
ok(r.dig === null && r.digWin === 0, 'no excavation dig in base game');

// wild seal substitutes (not scatter): wild+peacock+peacock = 3 peacocks 6*5=30
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['lotus','wild','bull'],['gateway','peacock','lotus'],
  ['bull','peacock','gateway'],['peacock','lotus','bull'],['lotus','bull','peacock']]);
ok(r.wins.some(w => w.symbol === 'peacock' && w.count === 3 && w.amount === 30), 'wild substitutes for peacock');
ok(!r.wins.some(w => w.symbol === 'scatter'), 'scatter never line-pays');

// pure wild run pays wild table: 3 wilds = 150*5=750
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['lotus','wild','bull'],['gateway','wild','lotus'],
  ['bull','wild','gateway'],['peacock','lotus','bull'],['lotus','bull','peacock']]);
ok(r.wins.some(w => w.symbol === 'wild' && w.count === 3 && w.amount === 750), '3 wilds pay 750');

// scatter anywhere: 3 -> 2x total bet + 10 free spins, no dig on trigger
g = S.createGame(1000);
r = S.playSpin(g, Math.random, SCATTER3);
ok(r.scatterCount === 3 && r.freeSpinsAwarded === 10, '3 scatters award 10 FS');
ok(r.scatterWin === 200 && r.lineWin === 0, 'scatter pays 2x bet, no line win');
ok(g.freeSpinsLeft === 10 && g.digMultiplier === 1, 'FS state set, dig x1');
ok(r.dig === null, 'no dig tile on triggering spin');
const balBefore = g.balance;

// excavation coin tile: retrigger spin digs 2x bet = 200, scatter unmultiplied
r = S.playSpin(g, Math.random, SCATTER3, DIG2X);
ok(r.inFreeSpins && g.freeSpinsLeft === 19, 'retrigger +10 (10-1+10)');
ok(r.dig && r.dig.type === 'coins' && r.digWin === 200, 'dig coin tile pays 2x bet');
ok(r.totalWin === 400 && g.balance === balBefore + 400, 'scatter 200 + dig 200, no bet deducted');
ok(g.fsTotalWin === 400, 'fs total includes dig coins');

// excavation multiplier tile: +1x for later free spins, then multiplies lines
r = S.playSpin(g, Math.random, LOSING, DIGMULT);
ok(r.dig.type === 'mult' && g.digMultiplier === 2 && r.totalWin === 0, 'dig mult tile raises x1->x2');
r = S.playSpin(g, Math.random, DANCING3, DIG0);
ok(r.multiplier === 2 && r.lineWin === 700, 'x2 dig multiplier applies to line win');
ok(r.digWin === 0 && g.digMultiplier === 2, 'empty dig tile pays 0, multiplier holds');

// dig coin prize is never multiplied, even at x3
g.digMultiplier = 3;
r = S.playSpin(g, Math.random, LOSING, { type: 'coins', x: 1 });
ok(r.digWin === 100 && r.totalWin === 100, 'dig coins not multiplied at x3');
r = S.playSpin(g, Math.random, SCATTER3, DIG0);
ok(r.scatterWin === 200, 'scatter pay never multiplied');

// multiplier resets when the feature ends
g.freeSpinsLeft = 1;
r = S.playSpin(g, Math.random, LOSING, DIGMULT);
ok(r.inFreeSpins && g.freeSpinsLeft === 0 && g.digMultiplier === 1,
   'dig multiplier resets after FS end (final-spin mult tile wasted)');

// 4 and 5 scatters pay 10x / 50x total bet
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['scatter','peacock','bull'],['lotus','scatter','gateway'],
  ['bull','lotus','peacock'],['gateway','scatter','lotus'],['peacock','scatter','gateway']]);
ok(r.scatterCount === 4 && r.scatterWin === 1000, '4 scatters pay 10x');
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['scatter','lotus','bull'],['scatter','peacock','gateway'],
  ['scatter','bull','peacock'],['scatter','gateway','lotus'],['scatter','peacock','gateway']]);
ok(r.scatterCount === 5 && r.scatterWin === 5000, '5 scatters pay 50x');

// insufficient balance refused, nothing deducted
g = S.createGame(50); g.betIndex = 4; // bet 100
r = S.playSpin(g, Math.random);
ok(r.error === 'insufficient' && g.balance === 50, 'insufficient refused');

// drawDig only returns table entries
let a = 7; const rng7 = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (let k = 0; k < 500; k++) assert(S.DIG_TABLE.includes(S.drawDig(rng7)));
n++;

// seeded autoplay-style loop incl. free spins + excavation
g = S.createGame(100000); g.betIndex = 0;
let digs = 0, fsSpins = 0;
for (let k = 0; k < 200; k++) {
  r = S.playSpin(g, rng7); assert(!r.error);
  while (g.freeSpinsLeft > 0) { r = S.playSpin(g, rng7); fsSpins++; if (r.dig) digs++; }
}
ok(digs === fsSpins, 'every free spin digs exactly one tile');
ok(g.balance >= 0 && g.digMultiplier === 1, 'autoplay loop completes, dig reset');

console.log('round.test.js PASS (' + n + ' assertions)');
