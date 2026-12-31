'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const C = (rank, suit) => ({ rank, suit: suit || 'spades' });

ok(S.buildDeck().length === 52, '52 cards');
ok(new Set(S.buildDeck().map(c => c.rank + c.suit)).size === 52, 'unique cards');
ok(S.RTP === 0.97, 'RTP 97%');
ok(S.betOf(S.createGame(1000)) === 50, 'default bet 50');

/* forced deck: pop() draws from end. start 7, next K (higher win),
   next K (push), next 2 (lower win) */
let g = S.createGame(1000);
let deck = [C(2,'clubs'), C(13,'hearts'), C(13,'diamonds'), C(7,'spades')];
/* pad deck to realistic remaining counts: add full deck minus used */
let used = new Set(deck.map(c => c.rank + c.suit));
deck = S.buildDeck().filter(c => !used.has(c.rank + c.suit)).concat(deck);
S.startRound(g, Math.random, deck);
ok(g.current.rank === 7 && g.balance === 950, 'start card 7, bet deducted');
let o = S.odds(g);
ok(o.remaining === 51, '51 remaining');
ok(o.higher.count === 28 && o.lower.count === 20 && o.equal === 3,
   'exact counts from 7: hi28 lo20 eq3 got ' + o.higher.count + '/' + o.lower.count + '/' + o.equal);
ok(Math.abs(o.higher.pWin * o.higher.factor + o.pEqual - 0.97) < 1e-12,
   'EV per guess exactly 97%');
let r = S.guess(g, 'higher');
ok(r.outcome === 'win' && r.card.rank === 13 && g.streak === 1, 'higher win to K');
ok(Math.abs(g.multiplier - (0.97 - 3/51) / (28/51)) < 1e-12, 'multiplier step formula');
r = S.guess(g, 'lower');
ok(r.outcome === 'push' && g.streak === 1, 'equal K pushes, streak kept');
const multBefore = g.multiplier;
r = S.guess(g, 'lower');
ok(r.outcome === 'win' && r.card.rank === 2 && g.multiplier > multBefore, 'lower win to 2 grows mult');
const pot = S.potOf(g);
r = S.cashOut(g);
ok(r.win === pot && g.balance === 950 + pot && g.phase === 'cashed', 'cash out pays pot');

/* bust */
g = S.createGame(1000);
deck = S.buildDeck().filter(c => !(c.rank===14&&c.suit==='spades') && !(c.rank===2&&c.suit==='clubs'))
  .concat([C(2,'clubs'), C(14,'spades')]);
S.startRound(g, Math.random, deck);
o = S.odds(g);
ok(o.higher.count === 0 && o.lower.count === 48, 'ace: nothing higher');
assert.throws(() => S.guess(g, 'higher'), /impossible/); n++;
r = S.guess(g, 'lower');
ok(r.outcome === 'win', 'ace to 2 lower wins');
g = S.createGame(1000);
deck = S.buildDeck().filter(c => !(c.rank===13&&c.suit==='spades') && !(c.rank===2&&c.suit==='clubs'))
  .concat([C(2,'clubs'), C(13,'spades')]);
S.startRound(g, Math.random, deck);
r = S.guess(g, 'higher');
ok(r.outcome === 'bust' && g.phase === 'busted' && g.balance === 950, 'bust loses bet');

/* skips */
g = S.createGame(1000); S.startRound(g, () => 0.5);
ok(S.skip(g) && g.skipsLeft === 2, 'skip works');
S.skip(g); S.skip(g);
ok(S.skip(g) === null && g.skipsLeft === 0, 'skips capped at 3');

/* insufficient balance */
g = S.createGame(10);
ok(S.startRound(g) === null && g.phase === 'idle', 'cannot start without balance');
S.refill(g); ok(g.balance === 1010, 'refill +1000');

/* simulation: always guess the likelier side, cash out after 3 wins.
   EV should be near 0.97^3 = 0.9127 of bet (pushes don't decay). */
let seed = 1234567;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
let wagered = 0, returned = 0;
for (let i = 0; i < 60000; i++) {
  const gg = S.createGame(100000); gg.betIndex = 0; /* bet 10 */
  S.startRound(gg, rng); wagered += 10;
  while (gg.phase === 'playing' && gg.streak < 3) {
    const oo = S.odds(gg);
    S.guess(gg, oo.higher.count >= oo.lower.count ? 'higher' : 'lower', rng);
  }
  if (gg.phase === 'playing') returned += S.cashOut(gg).win;
}
const rtp = returned / wagered;
ok(rtp > 0.86 && rtp < 0.97, 'sim RTP for 3-win cashout ~0.913, got ' + rtp.toFixed(4));
console.log('round PASS (' + n + ' assertions), sim RTP ' + (rtp*100).toFixed(2) + '%');
