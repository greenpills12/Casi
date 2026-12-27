'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// line win: 3 kings on middle line, bet 20 -> 0.9*20=18
let g = S.createGame(1000); g.betIndex = 1;
let grid = [['egg','king','coin'],['rope','king','ship'],['castle','king','egg'],
            ['coin','ship','rope'],['egg','castle','coin']];
let r = S.playSpin(g, Math.random, grid);
ok(r.totalWin === 18, '3 kings pays 18, got ' + r.totalWin);
ok(g.balance === 1000 - 20 + 18, 'balance reconciles');

// wild substitutes: wild+queen+queen = 3 queens 0.7*20=14
g = S.createGame(1000); g.betIndex = 1;
grid = [['egg','wild','coin'],['rope','queen','ship'],['castle','queen','egg'],
        ['coin','ship','rope'],['egg','castle','coin']];
r = S.playSpin(g, Math.random, grid);
ok(r.totalWin >= 14, 'wild substitutes for queen, got ' + r.totalWin);

// scatter trigger: 3 chests -> 10 free spins + 2x scatter pay
g = S.createGame(1000); g.betIndex = 1;
grid = [['scatter','egg','coin'],['rope','ship','castle'],['castle','scatter','egg'],
        ['coin','ship','rope'],['egg','castle','scatter']];
r = S.playSpin(g, Math.random, grid);
ok(r.scatterCount === 3 && r.freeSpinsAwarded === 10, '3 scatters award 10 FS');
ok(g.freeSpinsLeft === 10 && g.fsMultiplier === 1, 'FS state set');
ok(r.scatterWin === 40, 'scatter pays 2x bet');

// multiplier ladder: winning FS raises multiplier, next win multiplied
const winGrid = [['egg','king','coin'],['rope','king','ship'],['castle','king','egg'],
                 ['coin','ship','rope'],['egg','castle','coin']];
r = S.playSpin(g, Math.random, winGrid); // FS1 x1 -> 18
ok(r.inFreeSpins && r.totalWin === 18 && g.fsMultiplier === 2, 'ladder up to x2');
r = S.playSpin(g, Math.random, winGrid); // FS2 x2 -> 36
ok(r.totalWin === 36 && g.fsMultiplier === 3, 'x2 applied, ladder to x3');
ok(g.freeSpinsLeft === 8, 'FS count down');

// expanding wild on reel 3 during FS (drawn, seeded rng stub)
const seq = [0.01,0.5,0.5, 0.5,0.5,0.5, 0.01,0.5,0.5, 0.5,0.5,0.5, 0.5,0.5,0.5];
let i = 0; const stub = () => seq[i++ % seq.length];
const drawn = S.drawGrid(stub, true);
ok(drawn[2].every(s => s === 'wild'), 'reel 3 expands to all wild in FS');
const drawnBase = S.drawGrid(stub, false);
ok(!drawnBase[2].every(s => s === 'wild'), 'no expansion in base game');

// insufficient balance
g = S.createGame(5); g.betIndex = 1;
r = S.playSpin(g, Math.random);
ok(r.error === 'insufficient' && g.balance === 5, 'insufficient refused, no deduction');

// autoplay-style loop: 25 spins, balance never negative, bets deducted
g = S.createGame(100000); g.betIndex = 0;
let seed = 42; const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
for (let k = 0; k < 25; k++) { r = S.playSpin(g, rng); assert(!r.error); while (g.freeSpinsLeft > 0) S.playSpin(g, rng); }
ok(g.balance >= 0, 'autoplay loop completes');

console.log('round.test.js PASS (' + n + ' assertions)');
