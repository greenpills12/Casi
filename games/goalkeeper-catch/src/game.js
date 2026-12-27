'use strict';
/* Shot coordinator: one shot animation at a time; duplicate SHOOT
 * submissions refused while a shot is in flight. Mirrors the bundle's
 * state guard (state === 'shoot' || state === 'fall' returns early);
 * not loaded by index.html. */
function createShotCoordinator() {
  var busy = false;
  return {
    begin: function () {
      if (busy) throw new Error('shot already in progress');
      busy = true;
    },
    finish: function () { busy = false; },
    isBusy: function () { return busy; }
  };
}
var api = { createShotCoordinator: createShotCoordinator };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GoalkeeperCatchCoordinator = api;
