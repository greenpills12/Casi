'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(S.LINES.length === 20 && S.LINE_COUNT === 20, '20 paylines');
ok(new Set(S.LINES.map(l => l.join(','))).size === 20, 'paylines unique');
ok(S.BETS[0] === 20 && S.BETS[S.BETS.length - 1] === 1000, 'bets 20-1000');
ok(S.SYMBOLS.length === 14, '14 symbols incl wild+scatter');

const MEDUSA3 = [['queen','medusa','olive'],['king','medusa','ace'],
  ['trident','medusa','queen'],['olive','king','trident'],['ace','queen','king']];
const SCATTER3 = [['scatter','queen','king'],['ace','olive','scatter'],
  ['trident','gem','column'],['shield','scatter','queen'],['king','ace','olive']];
const LOSING = [['queen','king','ace'],['olive','trident','gem'],
  ['column','shield','queen'],['king','ace','olive'],['trident','queen','king']];

let g = S.createGame(1000);
ok(S.BETS[g.betIndex] === 100, 'default bet 100');
let r = S.playSpin(g, Math.random, MEDUSA3);
ok(r.wins.some(w => w.symbol === 'medusa' && w.count === 3 && w.amount === 625), '3 medusa pay 125x5=625');
ok(g.balance === 1000 - 100 + r.totalWin, 'balance reconciles');
ok(r.stoneCells.length === 0, 'no stone turn in base game');

g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['olive','wild','king'],['ace','queen','trident'],
  ['king','queen','olive'],['trident','ace','queen'],['queen','olive','ace']]);
ok(r.wins.some(w => w.symbol === 'queen' && w.count === 3 && w.amount === 55), 'wild substitutes for queen 11x5=55');
ok(!r.wins.some(w => w.symbol === 'scatter'), 'scatter never line-pays');

g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['olive','wild','king'],['ace','wild','trident'],
  ['king','wild','olive'],['trident','ace','queen'],['queen','olive','ace']]);
ok(r.wins.some(w => w.symbol === 'wild' && w.count === 3 && w.amount === 1300), '3 wilds pay 260x5=1300');

g = S.createGame(1000);
r = S.playSpin(g, Math.random, SCATTER3);
ok(r.scatterCount === 3 && r.freeSpinsAwarded === 10, '3 scatters award 10 FS');
ok(r.scatterWin === 200 && r.lineWin === 0, 'scatter pays 2x bet');
ok(g.freeSpinsLeft === 10, 'FS state set');
const balBefore = g.balance;
// free spin: stone turn fires 1-3 cells, never turns scatter
let seed = 12345; const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
r = S.playSpin(g, rng, SCATTER3);
ok(r.inFreeSpins && r.stoneCells.length >= 1 && r.stoneCells.length <= 3, 'stone turn 1-3 cells in FS');
ok(r.stoneCells.every(c => SCATTER3[c[0]][c[1]] !== 'scatter'), 'stone turn never turns scatter');
ok(r.stoneCells.every(c => r.grid[c[0]][c[1]] === 'wild'), 'turned cells become wild');
ok(g.freeSpinsLeft === 19, 'retrigger +10 (10-1+10)');
ok(g.balance === balBefore + r.totalWin, 'free spin deducts no bet');

// stone turn unit: count bounds over many calls, scatter/wild untouched
for (let i = 0; i < 200; i++) {
  const grid = S.drawGrid(Math.random);
  const before = grid.map(c => c.slice());
  const turned = S.stoneTurn(grid, Math.random);
  assert(turned.length >= 1 && turned.length <= 3); 
  turned.forEach(c => { assert(before[c[0]][c[1]] !== 'scatter' && before[c[0]][c[1]] !== 'wild'); assert(grid[c[0]][c[1]] === 'wild'); });
}
n++; ok(true, 'stone turn bounds + protection over 200 calls');

g = S.createGame(50); g.betIndex = S.BETS.length - 1;
r = S.playSpin(g, Math.random, LOSING);
ok(r.error === 'insufficient' && g.balance === 50, 'insufficient balance refused');
console.log('round.test.js PASS (' + n + ' assertions)');
