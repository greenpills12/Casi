'use strict';
/* Presentation helpers shared by UI and tests. */
function fmtCoins(n) {
  var v = Math.round(n * 100) / 100;
  return v.toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 });
}
function fmtMult(m) { return 'x' + (m >= 100 ? m.toFixed(0) : m.toFixed(2)); }
function fmtPct(p) { return (p * 100).toFixed(1) + '%'; }
var api = { fmtCoins: fmtCoins, fmtMult: fmtMult, fmtPct: fmtPct };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.HiLoFormat = api;
