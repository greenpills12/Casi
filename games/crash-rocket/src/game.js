'use strict';
/* Crash Rocket — session/game flow on top of pure state.js logic.
 * rng is injectable so tests (and screenshot demo hooks) are deterministic. */
var S = (typeof module !== 'undefined' && module.exports)
  ? require('./state.js')
  : window.CrashRocketState;

function createGame(opts) {
  opts = opts || {};
  var rng = opts.rng || Math.random;
  var game = {
    balance: S.START_BALANCE,
    betIndex: S.DEFAULT_BET_INDEX,
    autoCashoutIndex: 0,
    phase: 'idle', /* idle | flying | crashed | cashed */
    crashPoint: null,
    bet: 0,
    history: [], /* recent crash points, newest first */
    lastResult: null,
    autoplayLeft: 0
  };
  game.betAmount = function () { return S.betAt(game.betIndex); };
  game.autoCashoutAt = function () { return S.AUTO_CASHOUTS[game.autoCashoutIndex]; };
  game.canLaunch = function () {
    return game.phase !== 'flying' && game.balance >= game.betAmount();
  };
  /* forcedCrashPoint is a test/demo hook only; normal play draws from rng. */
  game.launch = function (forcedCrashPoint) {
    if (!game.canLaunch()) return null;
    game.bet = game.betAmount();
    game.balance -= game.bet;
    game.crashPoint = forcedCrashPoint != null
      ? Math.max(1, Math.min(S.MAX_CRASH, S.floor2(forcedCrashPoint)))
      : S.crashPointFromRandom(rng());
    game.phase = 'flying';
    game.lastResult = null;
    return game.crashPoint;
  };
  function settle(result) {
    game.balance += result.payout;
    game.lastResult = result;
    game.phase = result.outcome === 'cashout' ? 'cashed' : 'crashed';
    game.history.unshift(result.crashPoint);
    if (game.history.length > 14) game.history.length = 14;
    return result;
  }
  /* Player cashes out at the live multiplier. Returns null if not flying
   * or already at/past the crash point (that flight is a crash). */
  game.cashOut = function (multiplier) {
    if (game.phase !== 'flying') return null;
    if (multiplier >= game.crashPoint) return game.crash();
    return settle(S.resolveRound({
      bet: game.bet, crashPoint: game.crashPoint, cashoutAt: multiplier
    }));
  };
  game.crash = function () {
    if (game.phase !== 'flying') return null;
    return settle(S.resolveRound({
      bet: game.bet, crashPoint: game.crashPoint, cashoutAt: null
    }));
  };
  game.refill = function () {
    if (game.phase === 'flying') return game.balance;
    game.balance += S.START_BALANCE;
    return game.balance;
  };
  return game;
}

var api = { createGame: createGame };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CrashRocketGame = api;
