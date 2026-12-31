'use strict';
/* Round orchestration helpers (pure, tested via state). */
var S = (typeof require !== 'undefined') ? require('./state.js') : window.RouletteState;
function playRound(bets, rng) {
  var total = S.totalBet(bets);
  if (!total) throw new Error('no bets placed');
  var result = S.spin(rng);
  var r = S.settle(bets, result);
  return { result: result, color: S.colorOf(result), totalBet: total, back: r.back, net: r.back - total, detail: r.detail };
}
var api = { playRound: playRound };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.RouletteGame = api;
