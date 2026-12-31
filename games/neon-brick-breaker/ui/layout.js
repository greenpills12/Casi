// Neon Brick Breaker — layout: landscape full-screen fill (like Cleopatra Mines),
// safe-area padding so no button touches an edge/notch, portrait shows the
// rotate-to-landscape prompt. Implemented by the shared snippet in
// index.html; this file records the contract for this package.
(function (global) { 'use strict';
  global.CasiLayout = global.CasiLayout || {};
  global.CasiLayout['neon-brick-breaker'] = { orientation: 'landscape', fill: 'viewport',
    safePaddingPx: 12, zoomable: false, selectable: false };
})(typeof window !== 'undefined' ? window : globalThis);
