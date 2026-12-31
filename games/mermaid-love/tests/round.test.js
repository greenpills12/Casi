'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(S.LINES.length === 20 && S.LINE_COUNT === 20, '20 paylines');
ok(new Set(S.LINES.map(l => l.join(','))).size === 20, 'paylines unique');
ok(S.BETS[0] === 20 && S.BETS[S.BETS.length - 1] === 1000, 'bets 20-1000');
ok(S.SYMBOLS.length === 11, '11 symbols incl wild+scatter');
ok(S.HEARTS_PER_STEP === 5, '5 hearts per multiplier step');
const MERMAID3 = [['gem','mermaid','chest'],['dolphin','mermaid','starfish'],
  ['starfish','mermaid','gem'],['chest','dolphin','seahorse'],['dolphin','gem','dolphin']];
const SCATTER3 = [['scatter','gem','dolphin'],['dolphin','chest','scatter'],
  ['starfish','seahorse','heart'],['pearl','scatter','gem'],['dolphin','dolphin','chest']];
const LOSING = [['gem','dolphin','dolphin'],['chest','starfish','seahorse'],
  ['heart','pearl','gem'],['starfish','dolphin','chest'],['dolphin','gem','dolphin']];
const HEARTS5 = [['heart','gem','heart'],['dolphin','chest','heart'],
  ['starfish','seahorse','gem'],['heart','dolphin','chest'],['gem','heart','dolphin']];
let g = S.createGame(1000);
ok(S.BETS[g.betIndex] === 100, 'default bet 100');
ok(g.balance === 1000 && g.multiplier === 1 && g.loveHearts === 0, 'start state');
let r = S.playSpin(g, Math.random, MERMAID3);
ok(r.wins.some(w => w.symbol === 'mermaid' && w.count === 3 && w.amount === 500), '3 mermaids pay 500');
ok(g.balance === 1000 - 100 + r.totalWin, 'balance reconciles');
ok(g.multiplier === 1 && g.loveHearts === 0, 'base game collects no hearts');
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['chest','wild','dolphin'],['dolphin','gem','starfish'],
  ['dolphin','gem','chest'],['starfish','dolphin','gem'],['gem','chest','dolphin']]);
ok(r.wins.some(w => w.symbol === 'gem' && w.count === 3 && w.amount === 50), 'wild substitutes for gem');
ok(!r.wins.some(w => w.symbol === 'scatter'), 'scatter never line-pays');
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['chest','wild','dolphin'],['dolphin','wild','starfish'],
  ['dolphin','wild','chest'],['starfish','dolphin','gem'],['gem','chest','dolphin']]);
ok(r.wins.some(w => w.symbol === 'wild' && w.count === 3 && w.amount === 1000), '3 wilds pay 1000');
g = S.createGame(1000);
r = S.playSpin(g, Math.random, SCATTER3);
ok(r.scatterCount === 3 && r.freeSpinsAwarded === 10, '3 scatters award 10 FS');
ok(r.scatterWin === 200, 'scatter pays 2x bet');
ok(g.freeSpinsLeft === 10 && g.multiplier === 1 && g.loveHearts === 0, 'FS state set');
const balBefore = g.balance;
r = S.playSpin(g, Math.random, SCATTER3);
ok(r.inFreeSpins && g.freeSpinsLeft === 19, 'retrigger +10');
ok(g.balance === balBefore + r.totalWin, 'free spin deducts no bet');
ok(r.scatterWin === 200, 'scatter pay never multiplied');
r = S.playSpin(g, Math.random, HEARTS5);
ok(r.hearts === 5 && g.loveHearts === 6 && g.multiplier === 2, '5 hearts raise LOVE to x2 (1 heart already collected on retrigger spin)');
r = S.playSpin(g, Math.random, MERMAID3);
ok(r.multiplier === 2 && r.lineWin === 1000, 'x2 applies to line win');
r = S.playSpin(g, Math.random, HEARTS5);
ok(g.loveHearts === 11 && g.multiplier === 3, '10+ hearts raise LOVE to x3');
r = S.playSpin(g, Math.random, MERMAID3);
ok(r.multiplier === 3 && r.lineWin === 1500, 'x3 applies to line win');
g.freeSpinsLeft = 1;
r = S.playSpin(g, Math.random, LOSING);
ok(r.inFreeSpins && g.freeSpinsLeft === 0 && g.multiplier === 1 && g.loveHearts === 0, 'reset after FS end');
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['scatter','gem','dolphin'],['dolphin','chest','scatter'],
  ['starfish','seahorse','heart'],['pearl','scatter','gem'],['dolphin','scatter','chest']]);
ok(r.scatterCount === 4 && r.scatterWin === 1000, '4 scatters pay 10x');
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['scatter','gem','dolphin'],['scatter','chest','dolphin'],
  ['scatter','seahorse','heart'],['scatter','dolphin','gem'],['scatter','dolphin','chest']]);
ok(r.scatterCount === 5 && r.scatterWin === 5000, '5 scatters pay 50x');
g = S.createGame(50); g.betIndex = 4;
r = S.playSpin(g, Math.random);
ok(r.error === 'insufficient' && g.balance === 50, 'insufficient refused');
g = S.createGame(100000); g.betIndex = 0;
let a = 42; const rng = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (let k = 0; k < 25; k++) { r = S.playSpin(g, rng); assert(!r.error); while (g.freeSpinsLeft > 0) S.playSpin(g, rng); }
ok(g.balance >= 0 && g.multiplier === 1 && g.loveHearts === 0, 'loop completes, state reset');
console.log('round.test.js PASS (' + n + ' assertions)');
