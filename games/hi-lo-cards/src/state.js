'use strict';
/* Hi-Lo Cards — pure game logic. One fresh shuffled 52-card deck per round.
   Ace is HIGH (rank 14), 2 is low. Equal rank = PUSH (multiplier kept,
   drawn card becomes the new current card).
   Honest odds: probabilities are exact counts from the remaining deck.
   Multiplier step per correct guess = (RTP - pEqual) / pWin, so the
   expected value of the pot after any guess is exactly RTP x pot
   (pWin*factor + pEqual*1 = RTP). RTP 0.97 = 3% house edge per guess. */
var RTP = 0.97;
var MAX_MULT = 1000;
var MAX_SKIPS = 3;
var BETS = [10, 20, 50, 100, 250, 500];
var SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];
var RANKS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
var RANK_LABEL = { 11: 'J', 12: 'Q', 13: 'K', 14: 'A' };

function rankLabel(r) { return RANK_LABEL[r] || String(r); }
function buildDeck() {
  var d = [];
  SUITS.forEach(function (s) { RANKS.forEach(function (r) { d.push({ rank: r, suit: s }); }); });
  return d;
}
function shuffle(deck, rng) {
  rng = rng || Math.random;
  for (var i = deck.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var t = deck[i]; deck[i] = deck[j]; deck[j] = t;
  }
  return deck;
}
function createGame(balance) {
  return {
    balance: balance == null ? 1000 : balance,
    betIndex: 2, /* 50 */
    phase: 'idle', /* idle | playing | busted | cashed */
    deck: [], current: null, history: [],
    multiplier: 1, streak: 0, skipsLeft: MAX_SKIPS,
    bet: 0, lastWin: 0
  };
}
function betOf(g) { return BETS[g.betIndex]; }
function potOf(g) { return Math.floor(g.bet * g.multiplier * 100) / 100; }

/* Exact odds from the remaining deck for the current card. */
function odds(g) {
  var hi = 0, lo = 0, eq = 0;
  g.deck.forEach(function (c) {
    if (c.rank > g.current.rank) hi++;
    else if (c.rank < g.current.rank) lo++;
    else eq++;
  });
  var n = g.deck.length;
  function side(count) {
    var pWin = n ? count / n : 0, pEq = n ? eq / n : 0;
    var factor = pWin > 0 ? (RTP - pEq) / pWin : 0;
    return { count: count, pWin: pWin, factor: factor };
  }
  return { higher: side(hi), lower: side(lo), equal: eq, remaining: n,
           pEqual: n ? eq / n : 0 };
}

function startRound(g, rng, forcedDeck) {
  var bet = betOf(g);
  if (g.phase === 'playing') throw new Error('round already in progress');
  if (g.balance < bet) return null;
  g.balance -= bet;
  g.bet = bet;
  g.deck = forcedDeck ? forcedDeck.slice() : shuffle(buildDeck(), rng);
  g.current = g.deck.pop();
  g.history = [g.current];
  g.multiplier = 1; g.streak = 0; g.skipsLeft = MAX_SKIPS;
  g.lastWin = 0; g.phase = 'playing';
  return g.current;
}

/* guess: 'higher' | 'lower'. Returns result object. */
function guess(g, dir, rng) {
  if (g.phase !== 'playing') throw new Error('no round in progress');
  if (dir !== 'higher' && dir !== 'lower') throw new Error('bad guess');
  var o = odds(g);
  var side = dir === 'higher' ? o.higher : o.lower;
  if (side.count === 0) throw new Error('impossible guess');
  var prev = g.current;
  var card = g.deck.pop();
  g.history.push(card);
  g.current = card;
  var outcome;
  if (card.rank === prev.rank) {
    outcome = 'push';
  } else if ((dir === 'higher' && card.rank > prev.rank) ||
             (dir === 'lower' && card.rank < prev.rank)) {
    outcome = 'win';
    g.streak++;
    g.multiplier = Math.min(MAX_MULT, g.multiplier * side.factor);
  } else {
    outcome = 'bust';
    g.phase = 'busted';
    g.lastWin = 0;
  }
  if (g.phase === 'playing' && g.deck.length === 0) {
    /* deck exhausted: forced cash out at current multiplier */
    return cashOut(g, { card: card, prev: prev, outcome: outcome, forced: true });
  }
  return { card: card, prev: prev, outcome: outcome, factor: side.factor,
           multiplier: g.multiplier, pot: potOf(g), streak: g.streak };
}

function skip(g) {
  if (g.phase !== 'playing') throw new Error('no round in progress');
  if (g.skipsLeft <= 0) return null;
  if (g.deck.length === 0) return null;
  g.skipsLeft--;
  g.current = g.deck.pop();
  g.history.push(g.current);
  return g.current;
}

function cashOut(g, extra) {
  if (g.phase !== 'playing') throw new Error('no round in progress');
  var win = potOf(g);
  g.balance += win;
  g.lastWin = win;
  g.phase = 'cashed';
  var r = { win: win, multiplier: g.multiplier, streak: g.streak, outcome: 'cashout' };
  if (extra) { for (var k in extra) r[k] = extra[k]; r.win = win; }
  return r;
}

function refill(g, amount) { g.balance += amount || 1000; return g.balance; }

var api = { RTP: RTP, MAX_MULT: MAX_MULT, MAX_SKIPS: MAX_SKIPS, BETS: BETS,
  SUITS: SUITS, RANKS: RANKS, rankLabel: rankLabel, buildDeck: buildDeck,
  shuffle: shuffle, createGame: createGame, betOf: betOf, potOf: potOf,
  odds: odds, startRound: startRound, guess: guess, skip: skip,
  cashOut: cashOut, refill: refill };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.HiLoState = api;
