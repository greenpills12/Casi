// Wheel Fortune math. Segments are equal size on screen but NOT equal chance:
// exact category probabilities below are disclosed in help and math/model.json.
(function (root) {
  'use strict';
  // multiplier, total probability, segment count, label, colours
  var CATS = [
    { mult: 0,    prob: 0.25,  count: 4, label: '0×',       c1: '#3b1470', c2: '#1d083f' },
    { mult: 0.2,  prob: 0.20,  count: 3, label: '0.2×',     c1: '#0e7d8c', c2: '#063a44' },
    { mult: 0.5,  prob: 0.20,  count: 3, label: '0.5×',     c1: '#2563eb', c2: '#122f7a' },
    { mult: 1,    prob: 0.20,  count: 3, label: '1×',       c1: '#16a34a', c2: '#075e2a' },
    { mult: 2,    prob: 0.08,  count: 2, label: '2×',       c1: '#f59e0b', c2: '#92400e' },
    { mult: 3,    prob: 0.04,  count: 1, label: '3×',       c1: '#f97316', c2: '#7c2d12' },
    { mult: 5,    prob: 0.02,  count: 1, label: '5×',       c1: '#ec4899', c2: '#831843' },
    { mult: 10,   prob: 0.007, count: 1, label: '10×',      c1: '#a855f7', c2: '#581c87' },
    { mult: 25,   prob: 0.002, count: 1, label: '25×',      c1: '#e11d48', c2: '#881337' },
    { mult: 100,  prob: 0.001, count: 1, label: 'JACKPOT',  c1: '#facc15', c2: '#b45309' }
  ];
  // Interleave so colours/multipliers spread around the wheel.
  var ORDER = [0,3,1,4,0,2,5,1,3,0,6,2,4,1,0,7,3,2,8,9];
  var SEGMENTS = [], seen = {};
  ORDER.forEach(function (ci) {
    var c = CATS[ci]; seen[ci] = (seen[ci] || 0) + 1;
    SEGMENTS.push({ cat: ci, mult: c.mult, label: c.label, c1: c.c1, c2: c.c2,
      prob: c.prob / c.count, jackpot: c.mult === 100 });
  });
  function rtp() { return CATS.reduce(function (s, c) { return s + c.mult * c.prob; }, 0); }
  function probSum() { return CATS.reduce(function (s, c) { return s + c.prob; }, 0); }
  function pick(rng) {
    var r = (rng || Math.random)(), acc = 0;
    for (var i = 0; i < SEGMENTS.length; i++) { acc += SEGMENTS[i].prob; if (r < acc) return i; }
    return SEGMENTS.length - 1;
  }
  function payout(bet, segIndex) { return Math.round(bet * SEGMENTS[segIndex].mult); }
  var BETS = [10, 20, 50, 100, 200, 500, 1000];
  var api = { CATS: CATS, SEGMENTS: SEGMENTS, BETS: BETS, rtp: rtp, probSum: probSum, pick: pick, payout: payout };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.WheelState = api;
})(typeof window !== 'undefined' ? window : globalThis);
