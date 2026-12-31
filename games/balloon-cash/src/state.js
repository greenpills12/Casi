// Balloon Cash math — honest model.
// Each pump: multiplier x1.10. First pump survival 0.97/1.10 = 88.18%
// (pop 11.82%); later pumps survival 1/1.10 = 90.91% (pop 9.09%, fair).
// House edge taken once, so theoretical RTP = 97% for ANY cash-out
// strategy after at least one pump. Cap 100x auto-cashes.
(function (global) {
  "use strict";
  var STEP = 1.10, RTP = 0.97, SURVIVAL = RTP / STEP, POP = 1 - SURVIVAL, POP_LATER = 1 - 1 / STEP, CAP = 100;
  function popFor(pumpsDone) { return pumpsDone === 0 ? POP : POP_LATER; }
  function multiplierFor(pumps) { return Math.min(CAP, Math.pow(STEP, pumps)); }
  function createState(balance) {
    return { balance: balance == null ? 1000 : balance, bet: 100, active: false,
      pumps: 0, multiplier: 1, lastWin: 0, history: [], poppedAt: null };
  }
  function start(state, bet) {
    if (state.active) return { ok: false, reason: "active" };
    if (!(bet > 0) || bet > state.balance) return { ok: false, reason: "balance" };
    state.balance -= bet; state.bet = bet; state.active = true;
    state.pumps = 0; state.multiplier = 1; state.lastWin = 0; state.poppedAt = null;
    return { ok: true };
  }
  function pump(state, rng) {
    if (!state.active) return { ok: false, reason: "inactive" };
    var r = (rng || Math.random)();
    if (r < popFor(state.pumps)) {
      state.active = false; state.poppedAt = multiplierFor(state.pumps + 1);
      state.history.unshift({ result: "pop", pumps: state.pumps + 1, multiplier: state.poppedAt, win: 0 });
      state.history = state.history.slice(0, 8);
      return { ok: true, popped: true, multiplier: state.poppedAt };
    }
    state.pumps += 1; state.multiplier = multiplierFor(state.pumps);
    if (state.multiplier >= CAP) return cashOut(state, true);
    return { ok: true, popped: false, pumps: state.pumps, multiplier: state.multiplier };
  }
  function cashOut(state, auto) {
    if (!state.active) return { ok: false, reason: "inactive" };
    var win = Math.floor(state.bet * state.multiplier);
    state.balance += win; state.lastWin = win; state.active = false;
    state.history.unshift({ result: auto ? "cap" : "cash", pumps: state.pumps, multiplier: state.multiplier, win: win });
    state.history = state.history.slice(0, 8);
    return { ok: true, popped: false, cashed: true, auto: !!auto, win: win, multiplier: state.multiplier };
  }
  var api = { STEP: STEP, RTP: RTP, SURVIVAL: SURVIVAL, POP: POP, CAP: CAP,
    multiplierFor: multiplierFor, popFor: popFor, POP_LATER: POP_LATER, createState: createState, start: start, pump: pump, cashOut: cashOut };
  global.BalloonCash = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
