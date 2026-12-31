'use strict';
/* Dragon Tiger — pure logic. Infinite shoe: each card rank uniform 1..13
 * (A low, K high), suits decorative. P(Dragon)=P(Tiger)=6/13,
 * P(Tie)=1/13. Dragon/Tiger pay 1:1 and lose HALF on a tie
 * (RTP 96.15%). Tie pays 11:1 (RTP 92.31%). */
var RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
var SUITS = ['♠','♥','♦','♣'];
var SPOTS = ['dragon','tie','tiger'];
function drawCard(rng) {
  rng = rng || Math.random;
  var rank = 1 + Math.floor(rng() * 13);
  var suit = Math.floor(rng() * 4);
  return { rank: rank, label: RANKS[rank - 1], suit: SUITS[suit], red: suit === 1 || suit === 2 };
}
function outcome(dragon, tiger) {
  if (dragon.rank > tiger.rank) return 'dragon';
  if (tiger.rank > dragon.rank) return 'tiger';
  return 'tie';
}
/* bets: {dragon,tie,tiger} stakes. Returns total return (stake+profit)
 * and per-spot returns. */
function settle(bets, result) {
  var per = { dragon: 0, tie: 0, tiger: 0 };
  SPOTS.forEach(function (s) {
    var stake = bets[s] || 0;
    if (!stake) return;
    if (s === result) per[s] = s === 'tie' ? stake * 12 : stake * 2;
    else if (result === 'tie' && s !== 'tie') per[s] = stake / 2;
  });
  return { per: per, total: per.dragon + per.tie + per.tiger,
           staked: (bets.dragon||0) + (bets.tie||0) + (bets.tiger||0) };
}
function playRound(bets, rng) {
  var dragon = drawCard(rng), tiger = drawCard(rng);
  var result = outcome(dragon, tiger);
  var s = settle(bets, result);
  return { dragon: dragon, tiger: tiger, result: result,
           per: s.per, totalReturn: s.total, staked: s.staked,
           profit: s.total - s.staked };
}
var ODDS = {
  pDragon: 6/13, pTiger: 6/13, pTie: 1/13,
  rtpDragon: (6/13)*2 + (1/13)*0.5,
  rtpTie: (1/13)*12
};
var api = { RANKS: RANKS, SUITS: SUITS, SPOTS: SPOTS, drawCard: drawCard,
            outcome: outcome, settle: settle, playRound: playRound, ODDS: ODDS };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.DragonTigerState = api;
