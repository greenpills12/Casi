'use strict';
/* Crash Rocket — pure round logic (no DOM). Local demo coins only.
 *
 * Crash-point maths (documented honestly, also in math/model.json):
 *   u ~ Uniform[0,1)
 *   crash = max(1.00, 0.97 / (1 - u)), capped at 1000.00 (displayed floored to 2dp)
 * So P(crash >= m) = 0.97 / m for any m >= 1. Cashing out at any fixed
 * multiplier m therefore returns m * 0.97/m = 0.97 of the bet in the long
 * run: theoretical RTP 97%, house edge 3%, for EVERY cash-out strategy.
 * Instant crash at 1.00x happens when u < 0.03, i.e. about 3 in 100 flights.
 * Keeping the crash point exact (only the display is floored to 2dp) keeps P(crash >= m) = 0.97/m exact.
 */
var HOUSE_EDGE = 0.03;
var RTP = 0.97;
var MAX_CRASH = 1000;
var START_BALANCE = 1000;
var BETS = [10, 20, 30, 50, 75, 100, 150, 200, 300, 500];
var DEFAULT_BET_INDEX = 3; /* 50 */
var AUTO_CASHOUTS = [0, 1.5, 2, 2.5, 3, 5, 10]; /* 0 = off */
var GROWTH = 0.22; /* multiplier = e^(GROWTH * seconds) */

function floor2(x) { return Math.floor(x * 100) / 100; }

function crashPointFromRandom(u) {
  if (!(u >= 0 && u < 1)) throw new Error('u must be in [0,1)');
  var raw = RTP / (1 - u);
  if (raw < 1) return 1; /* instant crash, prob = HOUSE_EDGE */
  return Math.min(MAX_CRASH, raw);
}

function multiplierAtTime(seconds) {
  if (!(seconds >= 0)) throw new Error('seconds must be >= 0');
  return Math.exp(GROWTH * seconds);
}
function timeToMultiplier(m) {
  if (!(m >= 1)) throw new Error('multiplier must be >= 1');
  return Math.log(m) / GROWTH;
}

/* Whole-coin payout, floored (never rounds up in the player's favour). */
function payoutFor(bet, multiplier) {
  if (!(bet > 0)) throw new Error('bet must be > 0');
  if (!(multiplier >= 1)) throw new Error('multiplier must be >= 1');
  return Math.floor(bet * multiplier);
}

/* Resolve one flight. cashoutAt = multiplier the player cashed at, or
 * null/undefined if they never cashed out. Cashing at exactly the crash
 * point is too late: the rocket must still be flying, so cashoutAt must be
 * strictly below crashPoint to win. */
function resolveRound(opts) {
  var bet = opts.bet, crashPoint = opts.crashPoint, cashoutAt = opts.cashoutAt;
  if (!(bet > 0)) throw new Error('bet must be > 0');
  if (!(crashPoint >= 1)) throw new Error('crashPoint must be >= 1');
  if (cashoutAt != null && cashoutAt >= 1 && cashoutAt < crashPoint) {
    var payout = payoutFor(bet, cashoutAt);
    return { outcome: 'cashout', bet: bet, crashPoint: crashPoint,
             cashoutAt: floor2(cashoutAt), payout: payout, profit: payout - bet };
  }
  return { outcome: 'crash', bet: bet, crashPoint: crashPoint,
           cashoutAt: null, payout: 0, profit: -bet };
}

function clampBetIndex(i) { return Math.max(0, Math.min(BETS.length - 1, i)); }
function betAt(i) { return BETS[clampBetIndex(i)]; }

function historyClass(crashPoint) {
  if (crashPoint < 1.5) return 'histLow';
  if (crashPoint < 2) return 'histMid';
  if (crashPoint < 10) return 'histHigh';
  return 'histMega';
}

var api = {
  HOUSE_EDGE: HOUSE_EDGE, RTP: RTP, MAX_CRASH: MAX_CRASH,
  START_BALANCE: START_BALANCE, BETS: BETS,
  DEFAULT_BET_INDEX: DEFAULT_BET_INDEX, AUTO_CASHOUTS: AUTO_CASHOUTS,
  GROWTH: GROWTH, floor2: floor2,
  crashPointFromRandom: crashPointFromRandom,
  multiplierAtTime: multiplierAtTime, timeToMultiplier: timeToMultiplier,
  payoutFor: payoutFor, resolveRound: resolveRound,
  clampBetIndex: clampBetIndex, betAt: betAt, historyClass: historyClass
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CrashRocketState = api;
