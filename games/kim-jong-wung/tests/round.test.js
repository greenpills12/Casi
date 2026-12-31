'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(S.LINES.length === 20 && S.LINE_COUNT === 20, '20 paylines');
ok(new Set(S.LINES.map(l => l.join(','))).size === 20, 'paylines unique');
ok(S.BETS[0] === 20 && S.BETS[S.BETS.length - 1] === 1000, 'bets 20-1000');
ok(S.SYMBOLS.length === 12, '12 symbols incl wild+scatter');
ok(S.ROCKET_TABLE.reduce((a,r)=>a+r[1],0) === 100, 'rocket weights sum 100');

const LEADER3 = [['star','leader','cheese'],['tank','leader','ace'],
  ['flag','leader','star'],['cheese','tank','flag'],['ace','star','tank']];
const SCATTER3 = [['scatter','star','tank'],['ace','cheese','scatter'],
  ['flag','watch','medal'],['launcher','scatter','star'],['tank','ace','cheese']];
const LOSING = [['star','tank','ace'],['cheese','flag','watch'],
  ['medal','launcher','star'],['tank','ace','cheese'],['flag','star','tank']];

let g = S.createGame(1000);
ok(S.BETS[g.betIndex] === 100 && g.balance === 1000, 'default bet 100, balance 1000');
let r = S.playSpin(g, Math.random, LEADER3);
ok(r.wins.some(w => w.symbol === 'leader' && w.count === 3 && w.amount === 600), '3 leaders pay 120x5=600');
ok(g.balance === 1000 - 100 + r.totalWin, 'balance reconciles');
ok(r.multiplier === 1 && !r.rocketLaunched, 'no rocket in base game');

// wild substitutes (not scatter): wild+star+star = 3 stars 15x5=75
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['cheese','wild','tank'],['ace','star','flag'],
  ['tank','star','cheese'],['flag','ace','star'],['star','cheese','ace']]);
ok(r.wins.some(w => w.symbol === 'star' && w.count === 3 && w.amount === 75), 'wild substitutes for star');
ok(!r.wins.some(w => w.symbol === 'scatter'), 'scatter never line-pays');

// pure wild run pays wild table: 3 wilds = 200x5=1000
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['cheese','wild','tank'],['ace','wild','flag'],
  ['tank','wild','cheese'],['flag','ace','star'],['star','cheese','ace']]);
ok(r.wins.some(w => w.symbol === 'wild' && w.count === 3 && w.amount === 1000), '3 wilds pay 1000');

// scatter: 3 -> 2x bet + 10 free spins
g = S.createGame(1000);
r = S.playSpin(g, Math.random, SCATTER3);
ok(r.scatterCount === 3 && r.freeSpinsAwarded === 10, '3 scatters award 10 FS');
ok(r.scatterWin === 200 && g.freeSpinsLeft === 10, 'scatter pays 2x, FS state set');
const bal = g.balance;
r = S.playSpin(g, Math.random, SCATTER3, 1); // retrigger, no rocket
ok(r.inFreeSpins && g.freeSpinsLeft === 19, 'retrigger +10 (10-1+10)');
ok(g.balance === bal + r.totalWin, 'free spin deducts no bet');

// rocket launch multiplies line wins only
r = S.playSpin(g, Math.random, LEADER3, 5);
ok(r.rocketLaunched && r.multiplier === 5 && r.lineWin === 3000, 'rocket x5 on line win 600->3000');
r = S.playSpin(g, Math.random, SCATTER3, 10);
ok(r.scatterWin === 200, 'scatter pay never rocket-multiplied');
ok(S.drawRocket(() => 0) === 1 && S.drawRocket(() => 0.999) === 10, 'rocket table bounds');

// feature ends cleanly
g.freeSpinsLeft = 1;
r = S.playSpin(g, Math.random, LOSING, 1);
ok(r.inFreeSpins && g.freeSpinsLeft === 0, 'feature ends');

// 4/5 scatters pay 10x/50x
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['scatter','star','tank'],['ace','cheese','scatter'],
  ['flag','watch','medal'],['launcher','scatter','star'],['tank','scatter','cheese']]);
ok(r.scatterCount === 4 && r.scatterWin === 1000, '4 scatters pay 10x');
g = S.createGame(1000);
r = S.playSpin(g, Math.random, [['scatter','star','tank'],['scatter','cheese','ace'],
  ['scatter','watch','medal'],['scatter','ace','star'],['scatter','tank','cheese']]);
ok(r.scatterCount === 5 && r.scatterWin === 5000, '5 scatters pay 50x');

// insufficient balance refused
g = S.createGame(50);
r = S.playSpin(g, Math.random);
ok(r.error === 'insufficient' && g.balance === 50, 'insufficient refused');

// seeded loop incl. free spins + rockets
g = S.createGame(100000); g.betIndex = 0;
let a = 42; const rng = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (let k = 0; k < 25; k++) { r = S.playSpin(g, rng); assert(!r.error); while (g.freeSpinsLeft > 0) S.playSpin(g, rng); }
ok(g.balance >= 0, 'autoplay loop completes');

console.log('round.test.js PASS (' + n + ' assertions)');
