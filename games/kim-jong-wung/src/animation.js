// Kim Jong Wung — animation timing shared constants. Game-specific tweens live in
// src/main.js; prefers-reduced-motion must disable decorative motion.
(function (global) { 'use strict';
  global.CasiAnimation = global.CasiAnimation || {};
  global.CasiAnimation['kim-jong-wung'] = { winBannerMs: 2400, coinFlightMs: 700,
    reducedMotionQuery: '(prefers-reduced-motion: reduce)' };
})(typeof window !== 'undefined' ? window : globalThis);
