'use strict';
/* Craps Pass Line — pure round logic (Zoya7 Package Standard v1.0).
 * This exact module runs in the browser page (window.CrapsPassLine)
 * and in the node tests (module.exports). Local/demo: dice are rolled
 * client-side, balance is local coins, no server authority is claimed.
 *
 * Pass-line rules:
 *  Come-out: 7/11 natural (win 1:1), 2/3/12 craps (lose),
 *            4/5/6/8/9/10 sets the point.
 *  Point phase: roll the point again to win 1:1, roll 7 to lose
 *            (seven-out), anything else rolls again.
 * Exact win probability 244/495 = 49.29...%, house edge 7/495 = 1.41...%.
 */
/* CasiControl (admin wallet/payout/win-frequency); guarded so node tests pass. */
var CC_ID = 'craps-pass-line';
function cc() { return (typeof window !== 'undefined' && window.CasiControl) || null; }
function ccSync(v) { var c = cc(); if (c) c.syncBalance(v); }
var POINTS = [4, 5, 6, 8, 9, 10];
var CHIPS = [5, 10, 25, 50, 100];

function createGame(opts) {
  opts = opts || {};
  return {
    balance: opts.balance != null ? opts.balance : (cc() ? cc().initialBalance(1000) : 1000),
    bet: opts.bet != null ? opts.bet : 25,
    phase: 'comeout',          // 'comeout' | 'point'
    point: null,
    wager: 0,                  // amount actually at risk this round
    roundId: 0,
    settledRounds: [],
    history: [],               // totals, newest last
    lastWin: 0,
  };
}

function setBet(state, amount) {
  if (state.phase !== 'comeout' || state.wager > 0) {
    throw new Error('bet is locked while a round is live');
  }
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('bet must be positive');
  state.bet = amount;
  return state.bet;
}

function settle(state, outcome) {
  if (state.settledRounds.indexOf(state.roundId) !== -1) {
    throw new Error('duplicate settlement: round ' + state.roundId);
  }
  state.settledRounds.push(state.roundId);
  var win = 0;
  if (outcome === 'natural' || outcome === 'point-win') {
    win = state.wager * 2;               // stake back + 1:1 profit
    if (cc()) win = cc().adjustPayout(win, state.wager, CC_ID);
    state.balance += win;
  }
  ccSync(state.balance);
  if (cc()) cc().recordRound(CC_ID, state.wager, win);
  state.lastWin = win;
  var net = win - state.wager;
  state.wager = 0;
  state.point = null;
  state.phase = 'comeout';
  return { win: win, net: net };
}

/* Apply one dice roll. d1/d2 are the real faces (1-6). The wager is
 * deducted on the come-out roll only; point-phase rolls are free. */
function roll(state, d1, d2) {
  [d1, d2].forEach(function (d) {
    if (!Number.isInteger(d) || d < 1 || d > 6) throw new Error('die face must be 1-6: ' + d);
  });
  var total = d1 + d2;
  var outcome, settled = null;

  if (state.phase === 'comeout') {
    if (state.wager === 0) {
      if (state.bet > state.balance) {
        var err = new Error('insufficient balance');
        err.code = 'balance';
        throw err;
      }
      state.roundId += 1;
      state.wager = state.bet;
      state.balance -= state.wager;
      ccSync(state.balance);
      state.lastWin = 0;
    }
    if (total === 7 || total === 11) outcome = 'natural';
    else if (total === 2 || total === 3 || total === 12) outcome = 'craps';
    else {
      outcome = 'point-set';
      state.point = total;
      state.phase = 'point';
    }
    if (outcome !== 'point-set') settled = settle(state, outcome);
  } else { // point phase
    if (total === state.point) outcome = 'point-win';
    else if (total === 7) outcome = 'seven-out';
    else outcome = 'neutral';
    if (outcome !== 'neutral') settled = settle(state, outcome);
  }

  state.history.push(total);
  if (state.history.length > 24) state.history.shift();
  return {
    d1: d1, d2: d2, total: total, outcome: outcome,
    phase: state.phase, point: state.point,
    win: settled ? settled.win : 0,
    net: settled ? settled.net : 0,
    settled: !!settled,
    balance: state.balance, wager: state.wager, roundId: state.roundId,
  };
}

/* rng faces; when state is passed, CasiControl win-frequency biases the
 * total: forced win = natural on come-out / point made; forced lose =
 * craps on come-out / seven-out. Decision taken once per round. */
function rollDice(rng, state) {
  rng = rng || Math.random;
  var faces = function () { return [1 + Math.floor(rng() * 6), 1 + Math.floor(rng() * 6)]; };
  if (!state || !cc()) return faces();
  if (state.phase === 'comeout' && state.wager === 0)
    state._ccForce = cc().shouldForceWin(CC_ID);
  var force = state._ccForce;
  if (force === null || force === undefined) return faces();
  var want;
  if (state.phase === 'point') want = force ? [state.point] : [7];
  else want = force ? [7, 11] : [2, 3, 12];
  for (var i = 0; i < 200; i++) {
    var f = faces();
    if (want.indexOf(f[0] + f[1]) !== -1) return f;
  }
  var t = want[0], d1 = Math.max(1, Math.min(6, t - 1));
  return [d1, t - d1];
}

var api = {
  POINTS: POINTS, CHIPS: CHIPS,
  createGame: createGame, setBet: setBet, roll: roll, rollDice: rollDice,
  WIN_PROBABILITY: 244 / 495, HOUSE_EDGE: 7 / 495,
};
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CrapsPassLine = api;
