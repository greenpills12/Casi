'use strict';
/* Chicken Road math. 20 lanes. Each step survives with probability p
 * (difficulty). Multiplier after n safe steps = RTP / p^n, floored to
 * 2dp, so cashing out at any step has expected return <= RTP (97%).
 * Crash on a step loses the bet. Reaching lane 20 auto-cashes out. */
var LANES = 20;
var RTP = 0.97;
var DIFFICULTIES = {
  easy:    { label: 'EASY',    survive: 0.96 },
  medium:  { label: 'MEDIUM',  survive: 0.90 },
  hard:    { label: 'HARD',    survive: 0.80 },
  extreme: { label: 'EXTREME', survive: 0.75 }
};
function multiplierAt(difficulty, step) {
  var d = DIFFICULTIES[difficulty];
  if (!d) throw new Error('unknown difficulty ' + difficulty);
  if (step <= 0) return 1;
  if (step > LANES) step = LANES;
  return Math.floor((RTP / Math.pow(d.survive, step)) * 100) / 100;
}
function survivalChance(difficulty, step) {
  return Math.pow(DIFFICULTIES[difficulty].survive, step);
}
function createRound(bet, difficulty) {
  if (!(bet > 0)) throw new Error('bet must be positive');
  if (!DIFFICULTIES[difficulty]) throw new Error('unknown difficulty');
  return { bet: bet, difficulty: difficulty, step: 0, alive: true, finished: false, payout: 0 };
}
/* rng: function returning [0,1). Returns {crashed, step, multiplier, payout} */
function stepRound(round, rng) {
  if (round.finished || !round.alive) throw new Error('round finished');
  var p = DIFFICULTIES[round.difficulty].survive;
  var roll = (rng || Math.random)();
  if (roll >= p) {
    round.alive = false; round.finished = true; round.payout = 0;
    return { crashed: true, step: round.step, multiplier: 0, payout: 0 };
  }
  round.step += 1;
  var mult = multiplierAt(round.difficulty, round.step);
  if (round.step >= LANES) {
    round.finished = true;
    round.payout = Math.round(round.bet * mult);
  }
  return { crashed: false, step: round.step, multiplier: mult, payout: round.payout, autoCashout: round.finished };
}
function cashOut(round) {
  if (round.finished || !round.alive) throw new Error('round finished');
  if (round.step <= 0) throw new Error('take a step first');
  round.finished = true;
  round.payout = Math.round(round.bet * multiplierAt(round.difficulty, round.step));
  return { step: round.step, multiplier: multiplierAt(round.difficulty, round.step), payout: round.payout };
}
var api = { LANES: LANES, RTP: RTP, DIFFICULTIES: DIFFICULTIES,
  multiplierAt: multiplierAt, survivalChance: survivalChance,
  createRound: createRound, stepRound: stepRound, cashOut: cashOut };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.ChickenRoadState = api;
