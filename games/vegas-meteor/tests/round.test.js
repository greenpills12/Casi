'use strict';
const assert = require('assert');
const S = require('../src/state.js');
const M = require('../src/game.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(S.LINES.length === 40, '40 paylines');
ok(new Set(S.LINES.map(l => l.join(','))).size === 40, 'paylines unique');
ok(S.BETS[1] === 20, 'default bet 20');
ok(S.JACKPOTS.MEGA === 1000 && S.JACKPOTS.MAJOR === 100 &&
   S.JACKPOTS.MINOR === 5 && S.JACKPOTS.MINI === 2, 'jackpots 1000/100/5/2x');
ok(S.JACKPOTS.MEGA * 20 === 20000 && S.JACKPOTS.MAJOR * 20 === 2000 &&
   S.JACKPOTS.MINOR * 20 === 100 && S.JACKPOTS.MINI * 20 === 40,
   'at bet 20 jackpots show 20000/2000/100/40');
ok(['martini','roulette','sign','cards','chips','dice','A','K','Q','J','10','9','wild','fireball']
   .every(s => S.SYMBOLS.includes(s)), 'full symbol set incl ranks');

// line win: 3 martinis row0, bet20 line bet .5 -> 153*.5=76.5 on that line
let g = S.createGame(1000);
let grid = [['martini','A','K','Q'],['martini','J','10','9'],['martini','K','Q','J'],
            ['A','10','K','Q'],['K','A','J','10']];
let r = S.playSpin(g, Math.random, { grid, meteor: false, hotZone: false });
ok(r.wins.some(w => w.symbol === 'martini' && w.count === 3 && w.amount === 76.5), '3 martinis pay 76.5');
ok(g.balance === 1000 - 20 + r.totalWin, 'balance reconciles');
ok(!r.feature && !r.meteor && !r.hotZone, 'no feature without fireballs/forced off');

// wild substitutes for symbols, never for fireball
g = S.createGame(1000);
grid = [['A','wild','K','Q'],['J','dice','10','A'],['K','dice','Q','J'],
        ['A','10','K','Q'],['K','A','J','10']];
r = S.playSpin(g, Math.random, { grid, meteor: false, hotZone: false });
ok(r.wins.some(w => w.symbol === 'dice' && w.count >= 3), 'wild substitutes dice');
grid = [['fireball','A','K','Q'],['wild','J','10','9'],['wild','K','Q','J'],
        ['A','10','K','Q'],['K','A','J','10']];
r = S.playSpin(S.createGame(1000), Math.random,
  { grid, fireballs: { '0,0': { mult: 1 } }, meteor: false, hotZone: false });
ok(!r.wins.some(w => w.cells.some(p => p[0] === 0 && p[1] === 0)),
   'wild never substitutes for fireball (fireball cell in no line win)');

// Hold & Win: 6 fireballs lock, forced landings reset respins, collect values
g = S.createGame(1000);
grid = [['fireball','A','K','Q'],['fireball','J','10','9'],['fireball','K','Q','J'],
        ['fireball','10','K','Q'],['fireball','A','J','fireball']];
const fbs = { '0,0':{mult:1}, '1,0':{mult:2}, '2,0':{mult:0.5},
  '3,0':{jackpot:'MINI',mult:2}, '4,0':{mult:5}, '4,3':{mult:1.5} };
const landings = [ {}, { '0,1':{mult:2.5} }, {}, {}, {} ];
r = S.playSpin(g, Math.random, { grid, fireballs: fbs, landings, meteor: false, hotZone: false });
ok(r.fireballCount === 6 && !!r.feature, '6 fireballs trigger Hold & Win');
ok(r.feature.lockedCount === 7, 'one respin fireball locked');
ok(r.feature.steps.length === 5, 'respins reset after landing (3+ reset sequence)');
ok(r.feature.featureWin === Math.round((1+2+0.5+2+5+1.5+2.5) * 20), 'collects locked values incl MINI');
ok(r.feature.jackpots.includes('MINI'), 'jackpot tier recorded');

// 5 fireballs do not trigger
grid[4][3] = '10'; delete fbs['4,3'];
r = S.playSpin(S.createGame(1000), Math.random,
  { grid, fireballs: fbs, meteor: false, hotZone: false });
ok(r.fireballCount === 5 && !r.feature, '5 fireballs no trigger');

// full board adds MEGA
const start = {}; for (let a=0;a<5;a++) for (let b=0;b<4;b++) if (!(a===4&&b===3)) start[a+','+b]={mult:0.5};
const hold = S.playHold(Math.random, 20, start, [{ '4,3':{mult:1} }]);
ok(hold.fullBoard && hold.featureWin === Math.round((19*0.5 + 1 + 1000) * 20), 'full board MEGA bonus');

// Meteor Shower adds fireballs + wilds and can push into Hold & Win
g = S.createGame(1000);
grid = [['fireball','A','K','Q'],['fireball','J','10','9'],['fireball','K','Q','J'],
        ['A','10','K','Q'],['K','A','J','10']];
const meteorHits = [
  { reel:3, row:0, kind:'fireball', value:{mult:2} },
  { reel:4, row:0, kind:'fireball', value:{mult:1} },
  { reel:4, row:1, kind:'fireball', value:{mult:0.5} },
  { reel:0, row:1, kind:'wild' }];
r = S.playSpin(g, Math.random, { grid,
  fireballs: { '0,0':{mult:1}, '1,0':{mult:1}, '2,0':{mult:1} },
  meteor: meteorHits, hotZone: false, landings: [{}, {}, {}] });
ok(r.meteor && r.meteor.landed.length === 4, 'meteor landed 4');
ok(r.grid[0][1] === 'wild', 'meteor left a wild');
ok(r.fireballCount === 6 && !!r.feature, 'meteor fireballs trigger Hold & Win');
ok(r.baseGrid[3][0] === 'A' && r.grid[3][0] === 'fireball', 'base grid kept for animation');

// Hot Zone multiplies line win only when a winning cell is inside the 2x2
grid = [['martini','A','K','Q'],['martini','J','10','9'],['martini','K','Q','J'],
        ['A','10','K','Q'],['K','A','J','10']];
const plain = S.playSpin(S.createGame(1000), Math.random,
  { grid, meteor: false, hotZone: false });
const hot = S.playSpin(S.createGame(1000), Math.random,
  { grid, meteor: false, hotZone: { reel:0, row:0, mult:3 } });
ok(hot.hotApplied && hot.lineWin === plain.lineWin * 3, 'hot zone x3 applies inside zone');
const cold = S.playSpin(S.createGame(1000), Math.random,
  { grid, meteor: false, hotZone: { reel:3, row:2, mult:5 } });
ok(!cold.hotApplied && cold.lineWin === plain.lineWin, 'hot zone outside win does not multiply');

// FireSpark counter: fills per fireball, pays 3x bet at 50, keeps remainder,
// resets when bet changes
g = S.createGame(1000);
ok(S.applyFireSpark(g, 49, 20) === 0 && g.sparkCount === 49, 'spark counts fireballs');
ok(S.applyFireSpark(g, 3, 20) === 60 && g.sparkCount === 2, 'spark pays 3x bet, remainder kept');
ok(S.applyFireSpark(g, 1, 50) === 0 && g.sparkCount === 1, 'bet change resets spark counter');
g = S.createGame(1000); g.sparkCount = 48;
grid = [['fireball','A','K','Q'],['fireball','J','10','9'],['A','K','Q','J'],
        ['A','10','K','Q'],['K','A','J','10']];
r = S.playSpin(g, Math.random, { grid,
  fireballs: { '0,0':{mult:1}, '1,0':{mult:1} }, meteor: false, hotZone: false });
ok(r.sparkPrize === 60 && r.sparkCount === 0, 'spark prize paid through playSpin');

// state machine: legal path + illegal moves refused
let ms = M.initial();
ok(M.canSpin(ms) && M.canChangeBet(ms), 'machine starts idle');
ms = M.transition(ms, { type:'SPIN', autoLeft:25 });
ok(!M.canSpin(ms) && !M.canChangeBet(ms), 'no spin/bet-change while spinning');
assert.throws(() => M.transition(ms, { type:'SPIN' })); n++;
assert.throws(() => M.transition(ms, { type:'BET_CHANGE' })); n++;
ms = M.transition(ms, { type:'REELS_LANDED', hasMeteor:true });
ok(ms.phase === 'meteor', 'reels -> meteor');
ms = M.transition(ms, { type:'METEOR_DONE', hasFeature:true });
ok(ms.phase === 'feature', 'meteor -> feature');
ms = M.transition(ms, { type:'FEATURE_DONE', hasWin:true });
ok(ms.phase === 'winBanner', 'feature -> win banner');
ms = M.transition(ms, { type:'WIN_SHOWN' });
ok(ms.phase === 'idle', 'win banner -> idle');
ms = M.transition(ms, { type:'SETTLE' });
ok(ms.autoLeft === 24, 'settle decrements autoplay');
ms = M.transition(ms, { type:'TOGGLE', turbo:true });
ok(ms.turbo === true, 'toggle works');
ms = M.transition(ms, { type:'STOP_AUTO' });
ok(ms.autoLeft === 0, 'stop auto works');
assert.throws(() => M.transition(M.initial(), { type:'FEATURE_DONE' })); n++;

// insufficient refused
g = S.createGame(10);
r = S.playSpin(g, Math.random);
ok(r.error === 'insufficient' && g.balance === 10, 'insufficient refused');

// seeded loop completes, balance never negative
g = S.createGame(100000);
let a = 42; const rng = () => { a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; };
for (let k = 0; k < 500; k++) { r = S.playSpin(g, rng); assert(!r.error); }
ok(g.balance >= 0, 'seeded loop completes');

console.log('round.test.js PASS (' + n + ' assertions)');
