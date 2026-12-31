'use strict';
/* Game facade over the pure physics in state.js (kept for package parity). */
var S = (typeof require !== 'undefined') ? require('./state.js')
  : (typeof window !== 'undefined' ? window.CoinPusherState : null);
var api = { state: S };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CoinPusher = api;
