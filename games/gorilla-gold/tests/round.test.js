'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(S.LINES.length === 40, '40 paylines');
ok(new Set(S.LINES.map(l => l.join(','))).size === 40, 'paylines unique');
ok(S.BETS[1] === 20, 'default bet 20');
ok(S.JACKPOTS.GRAND === 500 && S.JACKPOTS.MINI === 10, 'jackpot tiers 10/25/100/500x');

// line win: 3 leopards row0, bet20 line bet .5 -> 64*.5=32 on that line
let g = S.createGame(1000);
let grid = [['leopard','A','K','Q'],['leopard','J','10','A'],['leopard','K','Q','J'],
            ['A','10','K','Q'],['K','A','J','10']];
let r = S.playSpin(g, Math.random, { grid });
ok(r.wins.some(w => w.symbol === 'leopard' && w.count === 3 && w.amount === 32), '3 leopards pay 32');
ok(g.balance === 1000 - 20 + r.totalWin, 'balance reconciles');
ok(!r.feature, 'no bananas no feature');

// wild substitutes, not for banana feature count
g = S.createGame(1000);
grid = [['A','wild','K','Q'],['J','toucan','10','A'],['K','toucan','Q','J'],
        ['A','10','K','Q'],['K','A','J','10']];
r = S.playSpin(g, Math.random, { grid });
ok(r.wins.some(w => w.symbol === 'toucan' && w.count >= 3), 'wild substitutes toucan');

// Hold & Win trigger: 6 bananas lock, forced landings reset respins, collect values
g = S.createGame(1000);
grid = [['banana','A','K','Q'],['banana','J','10','A'],['banana','K','Q','J'],
        ['banana','10','K','Q'],['banana','A','J','banana']];
const bananas = { '0,0':{mult:1}, '1,0':{mult:2}, '2,0':{mult:0.5},
  '3,0':{jackpot:'MINI',mult:10}, '4,0':{mult:5}, '4,3':{mult:1.5} };
const landings = [ {}, { '0,1':{mult:2.5} }, {}, {}, {} ];
r = S.playSpin(g, Math.random, { grid, bananas, landings });
ok(r.bananaCount === 6 && !!r.feature, '6 bananas trigger Hold & Win');
ok(r.feature.lockedCount === 7, 'one respin banana locked');
ok(r.feature.steps.length === 5, 'respins reset after landing (3+ reset sequence)');
ok(r.feature.featureWin === Math.round((1+2+0.5+10+5+1.5+2.5) * 20), 'collects locked values incl MINI');
ok(r.feature.jackpots.includes('MINI'), 'jackpot tier recorded');

// 5 bananas do not trigger
g = S.createGame(1000);
grid[4][3] = '10'; delete bananas['4,3'];
r = S.playSpin(g, Math.random, { grid, bananas });
ok(r.bananaCount === 5 && !r.feature, '5 bananas no trigger');

// full board adds GRAND
const start = {}; for (let a=0;a<5;a++) for (let b=0;b<4;b++) if (!(a===4&&b===3)) start[a+','+b]={mult:0.5};
const hold = S.playHold(Math.random, 20, start, [{ '4,3':{mult:1} }]);
ok(hold.fullBoard && hold.featureWin === Math.round((19*0.5 + 1 + 500) * 20), 'full board GRAND bonus');

// insufficient refused
g = S.createGame(10);
r = S.playSpin(g, Math.random);
ok(r.error === 'insufficient' && g.balance === 10, 'insufficient refused');

// seeded loop balance never negative, feature occurs eventually is not asserted (rare)
g = S.createGame(100000);
let a = 42; const rng = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (let k = 0; k < 200; k++) { r = S.playSpin(g, rng); assert(!r.error); }
ok(g.balance >= 0, 'seeded loop completes');

console.log('round.test.js PASS (' + n + ' assertions)');
