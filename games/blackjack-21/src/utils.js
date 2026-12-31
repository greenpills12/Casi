// Blackjack 21 — small shared helpers (no game math here; math stays in state.js).
(function (global) { 'use strict';
  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }
  function formatCoins(n) { return Math.round(n).toLocaleString('en-US'); }
  var api = { clamp: clamp, formatCoins: formatCoins };
  global.CasiUtils = global.CasiUtils || {};
  global.CasiUtils['blackjack-21'] = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
