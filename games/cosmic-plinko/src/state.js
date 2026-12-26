'use strict';
/* Package-layer round state machine (Zoya7 Package Standard v1.0).
 * Describes the round lifecycle of this local/demo game. Gameplay itself
 * currently lives in ../index.html; this module does not run the game. */
const TRANSITIONS = {
  idle: ['playing'],
  playing: ['settled', 'idle'],
  settled: ['idle'],
};
function createState() {
  return { phase: 'idle', roundId: null, settledRounds: [] };
}
function transition(state, next, roundId) {
  const allowed = TRANSITIONS[state.phase] || [];
  if (!allowed.includes(next)) {
    throw new Error('invalid transition ' + state.phase + ' -> ' + next);
  }
  if (next === 'playing') {
    if (!roundId) throw new Error('roundId required to start a round');
    if (state.settledRounds.includes(roundId)) {
      throw new Error('round already settled: ' + roundId);
    }
    state.roundId = roundId;
  }
  if (next === 'settled') {
    if (state.settledRounds.includes(state.roundId)) {
      throw new Error('duplicate settlement: ' + state.roundId);
    }
    state.settledRounds.push(state.roundId);
  }
  if (next === 'idle') state.roundId = null;
  state.phase = next;
  return state;
}
const api = { TRANSITIONS, createState, transition };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageState = api;
