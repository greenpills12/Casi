'use strict';
/* Baccarat (Punto Banco) pure logic. Local/demo authority.
 * Exact third-card tableau, 5% banker commission, tie 8:1, pairs 11:1. */
var RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
var SUITS = ['S','H','D','C'];
var SPOTS = ['player','banker','tie','playerPair','bankerPair'];
var CHIPS = [5,10,25,100,500,1000];
var PAYOUTS = { player: 1, banker: 0.95, tie: 8, playerPair: 11, bankerPair: 11 };

function cardValue(card) {
  var rank = card.slice(0, -1);
  if (rank === 'A') return 1;
  var n = parseInt(rank, 10);
  return isNaN(n) ? 0 : (n >= 10 ? 0 : n);
}
function cardRank(card) { return card.slice(0, -1); }
function handTotal(cards) {
  return cards.reduce(function (s, c) { return s + cardValue(c); }, 0) % 10;
}
function isNatural(cards) { var t = handTotal(cards); return cards.length === 2 && (t === 8 || t === 9); }
function isPair(cards) { return cards.length >= 2 && cardRank(cards[0]) === cardRank(cards[1]); }

/* Player draws on 0-5, stands 6-7 (naturals handled by caller). */
function playerDraws(total) { return total <= 5; }
/* Banker tableau. playerThirdValue = null when player stood. */
function bankerDraws(bankerTotal, playerThirdValue) {
  if (playerThirdValue === null || playerThirdValue === undefined) return bankerTotal <= 5;
  var v = playerThirdValue;
  if (bankerTotal <= 2) return true;
  if (bankerTotal === 3) return v !== 8;
  if (bankerTotal === 4) return v >= 2 && v <= 7;
  if (bankerTotal === 5) return v >= 4 && v <= 7;
  if (bankerTotal === 6) return v === 6 || v === 7;
  return false; /* 7 stands */
}

function buildShoe(decks, rng) {
  decks = decks || 8; rng = rng || Math.random;
  var shoe = [];
  for (var d = 0; d < decks; d++)
    for (var s = 0; s < SUITS.length; s++)
      for (var r = 0; r < RANKS.length; r++) shoe.push(RANKS[r] + SUITS[s]);
  for (var i = shoe.length - 1; i > 0; i--) {
    var j = Math.floor(rng() * (i + 1));
    var t = shoe[i]; shoe[i] = shoe[j]; shoe[j] = t;
  }
  return shoe;
}

function emptyBets() { return { player: 0, banker: 0, tie: 0, playerPair: 0, bankerPair: 0 }; }
function totalBet(bets) { return SPOTS.reduce(function (s, k) { return s + (bets[k] || 0); }, 0); }

function createGame(opts) {
  opts = opts || {};
  return {
    balance: opts.balance != null ? opts.balance : 1000,
    bets: emptyBets(), lastBets: emptyBets(),
    phase: 'betting', /* betting | dealing | done */
    player: [], banker: [], result: null, history: opts.history || [],
    shoe: opts.shoe || buildShoe(8, opts.rng), roundId: 0, lastWin: 0
  };
}
function placeBet(game, spot, amount) {
  if (game.phase === 'dealing') throw new Error('round in progress');
  if (SPOTS.indexOf(spot) === -1) throw new Error('unknown spot ' + spot);
  if (!(amount > 0)) throw new Error('bad amount');
  if (game.phase === 'done') { game.bets = emptyBets(); game.phase = 'betting'; }
  if (totalBet(game.bets) + amount > game.balance) throw new Error('insufficient balance');
  game.bets[spot] += amount;
  return game.bets[spot];
}
function clearBets(game) {
  if (game.phase === 'dealing') throw new Error('round in progress');
  game.bets = emptyBets(); game.phase = 'betting';
}
function rebet(game) {
  if (game.phase === 'dealing') throw new Error('round in progress');
  if (totalBet(game.lastBets) === 0) throw new Error('no previous bets');
  if (totalBet(game.lastBets) > game.balance) throw new Error('insufficient balance');
  game.bets = Object.assign({}, game.lastBets); game.phase = 'betting';
  return game.bets;
}

/* Deal one round. forcedCards: array of card codes dealt in order
 * P,B,P,B[,P3][,B3] for deterministic tests. Returns result object. */
function deal(game, forcedCards) {
  if (game.phase === 'dealing') throw new Error('round in progress');
  var stake = totalBet(game.bets);
  if (stake <= 0) throw new Error('place a bet first');
  if (stake > game.balance) throw new Error('insufficient balance');
  game.phase = 'dealing';
  game.balance -= stake;
  game.lastBets = Object.assign({}, game.bets);
  game.roundId += 1;
  var queue = forcedCards ? forcedCards.slice() : null;
  function draw() {
    if (queue && queue.length) return queue.shift();
    if (game.shoe.length < 15) game.shoe = buildShoe(8);
    return game.shoe.pop();
  }
  var player = [draw()], banker = [draw()];
  player.push(draw()); banker.push(draw());
  var pTotal = handTotal(player), bTotal = handTotal(banker);
  var natural = isNatural(player) || isNatural(banker);
  var playerThird = null;
  if (!natural) {
    if (playerDraws(pTotal)) {
      var pc = draw(); player.push(pc); playerThird = cardValue(pc);
      pTotal = handTotal(player);
    }
    if (bankerDraws(bTotal, playerThird)) {
      banker.push(draw()); bTotal = handTotal(banker);
    }
  }
  var winner = pTotal > bTotal ? 'player' : (bTotal > pTotal ? 'banker' : 'tie');
  var pPair = isPair(player), bPair = isPair(banker);
  var returns = 0, breakdown = {};
  SPOTS.forEach(function (spot) {
    var bet = game.bets[spot] || 0, ret = 0;
    if (bet > 0) {
      if (spot === 'player') ret = winner === 'player' ? bet * 2 : (winner === 'tie' ? bet : 0);
      else if (spot === 'banker') ret = winner === 'banker' ? bet + bet * PAYOUTS.banker : (winner === 'tie' ? bet : 0);
      else if (spot === 'tie') ret = winner === 'tie' ? bet + bet * PAYOUTS.tie : 0;
      else if (spot === 'playerPair') ret = pPair ? bet + bet * PAYOUTS.playerPair : 0;
      else if (spot === 'bankerPair') ret = bPair ? bet + bet * PAYOUTS.bankerPair : 0;
    }
    breakdown[spot] = ret; returns += ret;
  });
  returns = Math.floor(returns * 100) / 100;
  game.balance = Math.floor((game.balance + returns) * 100) / 100;
  game.player = player; game.banker = banker;
  game.lastWin = returns;
  game.result = {
    roundId: game.roundId, player: player.slice(), banker: banker.slice(),
    playerTotal: pTotal, bankerTotal: bTotal, winner: winner,
    natural: natural, playerPair: pPair, bankerPair: bPair,
    stake: stake, returns: returns, profit: Math.floor((returns - stake) * 100) / 100,
    breakdown: breakdown, bets: Object.assign({}, game.bets)
  };
  game.history.push({ winner: winner, playerPair: pPair, bankerPair: bPair,
                      playerTotal: pTotal, bankerTotal: bTotal });
  game.phase = 'done';
  return game.result;
}

/* Big Road: columns of same winner; ties annotate the last cell. */
function bigRoad(history) {
  var cols = [], pendingTies = 0;
  history.forEach(function (h) {
    if (h.winner === 'tie') {
      if (cols.length) cols[cols.length - 1][cols[cols.length - 1].length - 1].ties += 1;
      else pendingTies += 1;
      return;
    }
    var cell = { winner: h.winner, ties: pendingTies, playerPair: h.playerPair, bankerPair: h.bankerPair };
    pendingTies = 0;
    var last = cols[cols.length - 1];
    if (last && last[0].winner === h.winner && last.length < 6) last.push(cell);
    else cols.push([cell]);
  });
  return cols;
}

var api = { RANKS: RANKS, SUITS: SUITS, SPOTS: SPOTS, CHIPS: CHIPS, PAYOUTS: PAYOUTS,
  cardValue: cardValue, cardRank: cardRank, handTotal: handTotal, isNatural: isNatural,
  isPair: isPair, playerDraws: playerDraws, bankerDraws: bankerDraws, buildShoe: buildShoe,
  emptyBets: emptyBets, totalBet: totalBet, createGame: createGame, placeBet: placeBet,
  clearBets: clearBets, rebet: rebet, deal: deal, bigRoad: bigRoad };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.Baccarat = api;
