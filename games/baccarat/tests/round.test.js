'use strict';
const assert = require('assert');
const B = require('../src/state.js');
let n = 0;
function ok(cond, msg) { assert(cond, msg); n++; }
function game(bets, balance) {
  const g = B.createGame({ balance: balance == null ? 1000 : balance });
  Object.keys(bets).forEach(s => B.placeBet(g, s, bets[s]));
  return g;
}
/* values */
ok(B.cardValue('AS') === 1 && B.cardValue('9H') === 9 && B.cardValue('10D') === 0 &&
   B.cardValue('KC') === 0 && B.cardValue('QS') === 0, 'card values');
ok(B.handTotal(['7S', '8H']) === 5 && B.handTotal(['9S', '9H']) === 8, 'mod 10');
/* tableau: banker branches */
ok(B.bankerDraws(2, 8) === true && B.bankerDraws(3, 8) === false && B.bankerDraws(3, 7) === true, 'banker 3 vs 8');
ok(B.bankerDraws(4, 1) === false && B.bankerDraws(4, 2) === true && B.bankerDraws(4, 7) === true && B.bankerDraws(4, 8) === false, 'banker 4');
ok(B.bankerDraws(5, 3) === false && B.bankerDraws(5, 4) === true && B.bankerDraws(5, 7) === true, 'banker 5');
ok(B.bankerDraws(6, 5) === false && B.bankerDraws(6, 6) === true && B.bankerDraws(6, 7) === true && B.bankerDraws(6, 8) === false, 'banker 6');
ok(B.bankerDraws(7, 6) === false && B.bankerDraws(0, 0) === true, 'banker 7/0');
ok(B.bankerDraws(5, null) === true && B.bankerDraws(6, null) === false, 'player stood');
ok(B.playerDraws(5) && !B.playerDraws(6), 'player draws 0-5');
/* natural: P 9 vs B 8, no third cards */
let g = game({ player: 100 });
let r = B.deal(g, ['9S', '8H', 'KS', 'QD', '5C', '5D']);
ok(r.winner === 'player' && r.natural && r.player.length === 2 && r.banker.length === 2, 'natural stands');
ok(g.balance === 1100 && r.profit === 100, 'player 1:1');
/* banker win with 5% commission: B 9 natural vs P 7 */
g = game({ banker: 100 });
r = B.deal(g, ['7S', '9H', 'KS', 'QD']);
ok(r.winner === 'banker' && r.returns === 195 && g.balance === 1095, 'banker commission');
/* tie 8:1, player bet pushes */
g = game({ tie: 10, player: 50 });
r = B.deal(g, ['8S', '8H', 'KS', 'QD']);
ok(r.winner === 'tie' && r.returns === 90 + 50 && g.balance === 1080, 'tie pays 8:1 + push');
/* third card: P 2+3=5 draws 8 -> 3; B 3 stands vs 8; tie 3-3 */
g = game({ tie: 10 });
r = B.deal(g, ['2S', '3H', '3D', 'KS', '8C', '9D']);
ok(r.player.length === 3 && r.banker.length === 2 && r.playerTotal === 3 && r.winner === 'tie', 'banker 3 stands vs 8');
/* third card: P 5 draws 6 -> 1; B 6 draws vs 6 -> +2 = 8 banker wins */
g = game({ banker: 100 });
r = B.deal(g, ['2S', '6H', '3D', 'KS', '6C', '2D']);
ok(r.banker.length === 3 && r.bankerTotal === 8 && r.winner === 'banker', 'banker 6 draws vs 6');
/* player stands 7, banker 5 draws */
g = game({ player: 10 });
r = B.deal(g, ['7S', '5H', 'KS', 'QD', '3C']);
ok(r.player.length === 2 && r.banker.length === 3 && r.bankerTotal === 8 && r.winner === 'banker', 'player stands, banker draws');
/* pairs 11:1 both */
g = game({ playerPair: 10, bankerPair: 10, player: 10 });
r = B.deal(g, ['8S', '8H', '8D', '8C']);
ok(r.playerPair && r.bankerPair && r.winner === 'tie' && r.returns === 120 + 120 + 10, 'pairs pay 11:1');
/* losing bet + history + big road */
g = game({ player: 100 });
r = B.deal(g, ['2S', '9H', 'KS', 'QD']);
ok(g.balance === 900 && g.history.length === 1 && g.history[0].winner === 'banker', 'loss + history');
const cols = B.bigRoad([
  { winner: 'player' }, { winner: 'player' }, { winner: 'tie' },
  { winner: 'banker' }, { winner: 'banker' }, { winner: 'banker' }, { winner: 'player' }]);
ok(cols.length === 3 && cols[0].length === 2 && cols[0][1].ties === 1 && cols[1].length === 3, 'big road columns + tie mark');
/* guards */
assert.throws(() => B.deal(B.createGame({}), []), /place a bet/); n++;
assert.throws(() => B.placeBet(B.createGame({ balance: 50 }), 'player', 100), /insufficient/); n++;
g = game({ player: 10 }); g.phase = 'dealing';
assert.throws(() => B.deal(g, []), /in progress/); n++;
assert.throws(() => B.placeBet(g, 'player', 5), /in progress/); n++;
/* rebet + clear */
g = game({ banker: 25, tie: 5 });
B.deal(g, ['7S', '9H', 'KS', 'QD']);
B.rebet(g);
ok(B.totalBet(g.bets) === 30 && g.phase === 'betting', 'rebet restores');
B.clearBets(g);
ok(B.totalBet(g.bets) === 0, 'clear');
/* shoe: 8 decks = 416 cards */
ok(B.buildShoe(8, () => 0.5).length === 416, '8-deck shoe');
console.log('round.test.js: ' + n + ' assertions PASS');
