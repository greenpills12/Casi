'use strict';
/* Round coordinator: one reveal animation at a time; duplicate tile
 * submissions refused while a reveal is animating. Used by src/main.js. */
function createRoundCoordinator() {
  var busy = false;
  return {
    begin: function () {
      if (busy) throw new Error('reveal already in progress');
      busy = true;
    },
    finish: function () { busy = false; },
    isBusy: function () { return busy; },
  };
}
var api = { createRoundCoordinator: createRoundCoordinator };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CleopatraCoordinator = api;
