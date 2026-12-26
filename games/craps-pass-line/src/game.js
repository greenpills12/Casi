'use strict';
/* Round coordinator: one roll at a time, duplicate submissions refused
 * while dice are animating. Used by src/main.js; tested in node. */
function createRoundCoordinator() {
  var rolling = false;
  return {
    begin: function () {
      if (rolling) throw new Error('roll already in progress');
      rolling = true;
    },
    finish: function () { rolling = false; },
    isRolling: function () { return rolling; },
  };
}
var api = { createRoundCoordinator: createRoundCoordinator };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CrapsCoordinator = api;
