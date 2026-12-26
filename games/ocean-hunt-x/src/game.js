'use strict';
/* Round coordination descriptor. The playable round currently runs inside
 * ../index.html (monolith); this module only guards the round lifecycle
 * contract (unique round id, no duplicate settlement) for package tests
 * and future extraction. It does not decide outcomes or payouts. */
const stateModule = (typeof require !== 'undefined')
  ? require('./state.js')
  : window.GamePackageState;
function createRoundCoordinator() {
  const state = stateModule.createState();
  let seq = 0;
  return {
    state,
    begin() {
      const roundId = 'local-' + (++seq);
      stateModule.transition(state, 'playing', roundId);
      return roundId;
    },
    settle() { stateModule.transition(state, 'settled'); },
    reset() { stateModule.transition(state, 'idle'); },
  };
}
const api = { createRoundCoordinator };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageRound = api;
