'use strict';
/* Game identity constants shared by UI/tests. Logic lives in state.js. */
var GAME = { id: 'golden-boot', name: 'Golden Boot', version: '1.0.0' };
if (typeof module !== 'undefined' && module.exports) module.exports = GAME;
if (typeof window !== 'undefined') window.GoldenBootGame = GAME;
