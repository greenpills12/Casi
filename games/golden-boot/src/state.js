(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GoldenBootState = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  // Quadrant math: multiplier = total return on amount at risk.
  // prob chosen so multiplier * prob = 0.95 (95% RTP) before Heat Check bonus.
  // Displayed profit at bet B = B * (multiplier - 1); at B=0.25 this matches
  // the reference screen (+1.07 / +0.30 / +0.32 / +0.87).
  var QUADRANTS = {
    TL: { id: 'TL', name: 'Top Left', color: 'gold', multiplier: 5.28, prob: 0.95 / 5.28 },
    TR: { id: 'TR', name: 'Top Right', color: 'purple', multiplier: 2.20, prob: 0.95 / 2.20 },
    BL: { id: 'BL', name: 'Bottom Left', color: 'purple', multiplier: 2.28, prob: 0.95 / 2.28 },
    BR: { id: 'BR', name: 'Bottom Right', color: 'gold', multiplier: 4.48, prob: 0.95 / 4.48 }
  };
  var MAX_STREAK = 5;
  var HEAT_STEP = 0.05; // +5% multiplier per Heat Check level (streak already banked)
  var BET_STEPS = [0.25, 0.5, 1, 2, 5, 10, 25, 50, 100];
  /* CasiControl (admin wallet/payout/win-frequency); guarded for node tests. */
  var CC_ID = 'golden-boot';
  function cc() { return (typeof window !== 'undefined' && window.CasiControl) || null; }
  function ccSync(v) { var c = cc(); if (c) c.syncBalance(v); }

  function heatFactor(streak) { return 1 + HEAT_STEP * streak; }
  function effectiveMultiplier(qid, streak) {
    return QUADRANTS[qid].multiplier * heatFactor(streak);
  }
  function round2(n) { return Math.round(n * 100) / 100; }

  function createState(balance) {
    return {
      balance: balance == null ? (cc() ? cc().initialBalance(1000) : 1000) : balance,
      bet: 1,
      phase: 'idle', // idle | playing | over
      streak: 0,
      prize: 0,       // current cash-out value (0 before first goal)
      atRisk: 0,      // amount riding on next shot
      lastResult: null,
      history: []
    };
  }

  function setBet(state, bet) {
    if (state.phase === 'playing') return { ok: false, error: 'round-active' };
    if (BET_STEPS.indexOf(bet) === -1) return { ok: false, error: 'invalid-bet' };
    state.bet = bet;
    return { ok: true };
  }

  // Shoot at quadrant. rng: () => [0,1). First shot deducts bet.
  function shoot(state, qid, rng) {
    if (!QUADRANTS[qid]) return { ok: false, error: 'invalid-quadrant' };
    if (state.phase === 'over') return { ok: false, error: 'round-over' };
    var firstShot = state.phase === 'idle';
    if (firstShot) {
      if (state.balance < state.bet) return { ok: false, error: 'insufficient-balance' };
      state.balance = round2(state.balance - state.bet);
      ccSync(state.balance);
      state._ccForce = cc() ? cc().shouldForceWin(CC_ID) : null;
      state.atRisk = state.bet;
      state.prize = 0;
      state.streak = 0;
      state.phase = 'playing';
    }
    var q = QUADRANTS[qid];
    var roll = (rng || Math.random)();
    var prob = cc() ? cc().biasProbability(q.prob, CC_ID) : q.prob;
    var goal = roll < prob;
    /* forced win/lose decides the first shot of the round */
    if (firstShot && state._ccForce !== null && state._ccForce !== undefined)
      goal = state._ccForce;
    var mult = effectiveMultiplier(qid, state.streak);
    if (goal) {
      state.streak += 1;
      state.prize = round2(state.atRisk * mult);
      state.atRisk = state.prize;
      state.lastResult = { goal: true, quadrant: qid, multiplier: mult, streak: state.streak, prize: state.prize };
      state.history.push(state.lastResult);
      if (state.streak >= MAX_STREAK) {
        var paid = cashOut(state);
        return { ok: true, goal: true, autoCashOut: true, paid: paid.paid, streak: MAX_STREAK, prize: paid.paid };
      }
      return { ok: true, goal: true, streak: state.streak, prize: state.prize, multiplier: mult };
    }
    var lost = state.atRisk;
    state.lastResult = { goal: false, quadrant: qid, streak: state.streak, lost: lost };
    state.history.push(state.lastResult);
    state.phase = 'over';
    state.prize = 0;
    state.atRisk = 0;
    ccSync(state.balance);
    if (cc()) cc().recordRound(CC_ID, state.bet, 0);
    return { ok: true, goal: false, lost: lost, streak: state.streak };
  }

  function cashOut(state) {
    if (state.phase !== 'playing' || state.streak < 1) return { ok: false, error: 'nothing-to-cash' };
    var paid = state.prize;
    if (cc()) paid = cc().adjustPayout(paid, state.bet, CC_ID);
    state.balance = round2(state.balance + paid);
    ccSync(state.balance);
    if (cc()) cc().recordRound(CC_ID, state.bet, paid);
    state.phase = 'over';
    state.lastResult = { cashOut: true, paid: paid, streak: state.streak };
    state.prize = 0;
    state.atRisk = 0;
    return { ok: true, paid: paid };
  }

  function resetRound(state) {
    if (state.phase === 'playing') return { ok: false, error: 'round-active' };
    state.phase = 'idle';
    state.streak = 0;
    state.prize = 0;
    state.atRisk = 0;
    state.lastResult = null;
    return { ok: true };
  }

  // Autoplay planner: pure decision helper used by UI loop + tests.
  // cfg: {rounds, shotsPerRound, quadrants:[qid...] or 'random', stopProfit, stopLoss}
  // session: {roundsDone, net} net = total returned - total wagered this autoplay.
  function autoplayShouldStop(cfg, session) {
    if (session.roundsDone >= cfg.rounds) return 'rounds-complete';
    if (cfg.stopProfit > 0 && session.net >= cfg.stopProfit) return 'stop-profit';
    if (cfg.stopLoss > 0 && session.net <= -cfg.stopLoss) return 'stop-loss';
    return null;
  }
  function autoplayQuadrant(cfg, shotIndex, rng) {
    if (cfg.quadrants === 'random') {
      var ids = Object.keys(QUADRANTS);
      return ids[Math.floor((rng || Math.random)() * ids.length) % ids.length];
    }
    return cfg.quadrants[shotIndex % cfg.quadrants.length];
  }

  return {
    QUADRANTS: QUADRANTS, MAX_STREAK: MAX_STREAK, HEAT_STEP: HEAT_STEP, BET_STEPS: BET_STEPS,
    heatFactor: heatFactor, effectiveMultiplier: effectiveMultiplier, round2: round2,
    createState: createState, setBet: setBet, shoot: shoot, cashOut: cashOut,
    resetRound: resetRound, autoplayShouldStop: autoplayShouldStop, autoplayQuadrant: autoplayQuadrant
  };
});
