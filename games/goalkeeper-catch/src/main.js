'use strict';
/* Entry note: the playable game is the pre-bundled single file
 * index.html (Three.js + base64 GLBs inlined, built from the original
 * src/app.js + index-template.html). It does not load this file.
 * This module only re-exports the extracted pure logic for tooling. */
if (typeof module !== 'undefined' && module.exports) {
  module.exports = require('./state.js');
}
