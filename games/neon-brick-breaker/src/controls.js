// Neon Brick Breaker — input bindings are wired in src/main.js (tap/click, sound toggle,
// home button top-left -> https://greenpills12.github.io/Casi/).
// config/controls.json is the declarative list of those controls.
(function (global) { 'use strict';
  global.CasiControls = global.CasiControls || {};
  global.CasiControls['neon-brick-breaker'] = ['primary-action','bet-stepper','sound-toggle','home','help'];
})(typeof window !== 'undefined' ? window : globalThis);
