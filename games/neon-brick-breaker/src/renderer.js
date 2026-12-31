// Neon Brick Breaker — rendering is DOM/CSS (ui/style.css + embedded theme art) with
// canvas/Pixi only where the game already uses it. Landscape mobile first,
// full-screen fill, safe padding, non-zoomable/non-selectable.
(function (global) { 'use strict';
  global.CasiRenderer = global.CasiRenderer || {};
  global.CasiRenderer['neon-brick-breaker'] = { orientation: 'landscape', designSizes: [[918,426],[800,360]] };
})(typeof window !== 'undefined' ? window : globalThis);
