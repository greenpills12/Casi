// Wheel Fortune — round coordination lives in src/main.js + src/state.js today.
// This module is the stable import surface for one round; it re-exports the
// state machine so future extraction does not change callers.
(function (global) {
  'use strict';
  global.CasiGame = global.CasiGame || {};
  global.CasiGame['wheel-fortune'] = { id: 'wheel-fortune', name: "Wheel Fortune",
    entry: 'index.html', stateModule: 'src/state.js', mainModule: 'src/main.js' };
})(typeof window !== 'undefined' ? window : globalThis);
