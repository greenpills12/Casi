'use strict';
/* Keno Gold core logic (pure, testable). Pick 1-10 of 80, draw 20.
   Paytable multipliers are gross return x total bet (stake included in
   the multiplier, e.g. x1 returns the bet). Exact RTP per pick count is
   computed from the hypergeometric distribution in math/model.json. */
var PAYTABLE = {
  1: { 1: 3.8 },
  2: { 1: 1, 2: 9.5 },
  3: { 2: 3, 3: 38 },
  4: { 2: 1.5, 3: 8, 4: 90 },
  5: { 3: 4.5, 4: 25, 5: 400 },
  6: { 3: 2, 4: 10, 5: 80, 6: 1200 },
  7: { 4: 5, 5: 34, 6: 340, 7: 6000 },
  8: { 4: 3.5, 5: 14, 6: 90, 7: 900, 8: 10000 },
  9: { 4: 2, 5: 6, 6: 40, 7: 300, 8: 3000, 9: 20000 },
  10: { 5: 4.5, 6: 20, 7: 140, 8: 1400, 9: 9000, 10: 45000 }
};
var BETS = [10, 20, 50, 100, 200, 500, 1000];
function validatePicks(picks) {
  if (!Array.isArray(picks) || picks.length < 1 || picks.length > 10) throw new Error('pick 1 to 10 numbers');
  var seen = {};
  picks.forEach(function (n) {
    if (!Number.isInteger(n) || n < 1 || n > 80) throw new Error('numbers must be 1..80');
    if (seen[n]) throw new Error('duplicate pick ' + n);
    seen[n] = true;
  });
  return picks.slice().sort(function (a, b) { return a - b; });
}
function drawNumbers(rng) {
  rng = rng || Math.random;
  var pool = [];
  for (var i = 1; i <= 80; i++) pool.push(i);
  for (var j = pool.length - 1; j > 0; j--) {
    var k = Math.floor(rng() * (j + 1));
    var t = pool[j]; pool[j] = pool[k]; pool[k] = t;
  }
  return pool.slice(0, 20);
}
function quickPick(count, rng) {
  if (!Number.isInteger(count) || count < 1 || count > 10) throw new Error('count 1..10');
  return validatePicks(drawNumbers(rng).slice(0, count));
}
function multiplierFor(pickCount, hits) {
  var row = PAYTABLE[pickCount];
  if (!row) throw new Error('pickCount 1..10');
  return row[hits] || 0;
}
function settle(picks, drawn, bet) {
  picks = validatePicks(picks);
  if (!Array.isArray(drawn) || drawn.length !== 20) throw new Error('draw must be 20 numbers');
  if (!(bet > 0)) throw new Error('bet must be positive');
  var set = {};
  drawn.forEach(function (n) { set[n] = true; });
  var hitNumbers = picks.filter(function (n) { return set[n]; });
  var mult = multiplierFor(picks.length, hitNumbers.length);
  return { picks: picks, drawn: drawn.slice(), hits: hitNumbers.length,
           hitNumbers: hitNumbers, multiplier: mult, win: Math.round(bet * mult * 100) / 100 };
}
function comb(n, k) {
  if (k < 0 || k > n) return 0;
  k = Math.min(k, n - k);
  var r = 1;
  for (var i = 0; i < k; i++) r = r * (n - i) / (i + 1);
  return r;
}
function exactRtp(pickCount) {
  var total = comb(80, 20), rtp = 0;
  for (var h = 0; h <= pickCount; h++) {
    var p = comb(pickCount, h) * comb(80 - pickCount, 20 - h) / total;
    rtp += p * multiplierFor(pickCount, h);
  }
  return rtp;
}
var api = { PAYTABLE: PAYTABLE, BETS: BETS, validatePicks: validatePicks,
  drawNumbers: drawNumbers, quickPick: quickPick, multiplierFor: multiplierFor,
  settle: settle, exactRtp: exactRtp };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.KenoGold = api;
