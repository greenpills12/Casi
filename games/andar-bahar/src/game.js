'use strict';
/* Game definition wrapper around pure state logic. */
const S = typeof require !== 'undefined' ? require('./state.js') : window.AndarBaharState;
const GAME = { id:'andar-bahar', name:'Andar Bahar', category:'Casino',
  payouts: S.PAY, probabilities:{ andar:S.P_ANDAR, bahar:S.P_BAHAR } };
if (typeof module !== 'undefined' && module.exports) module.exports = GAME;
if (typeof window !== 'undefined') window.AndarBaharGame = GAME;
