'use strict';
/* Round event names + payload validation (local/demo; no platform bus). */
var EVENTS = ['round-started', 'tile-picked', 'mine-hit', 'cashed-out'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'tile-picked' || name === 'mine-hit') {
    if (!Number.isInteger(payload.index) || payload.index < 0 || payload.index > 24) {
      throw new Error(name + ' payload needs tile index 0-24');
    }
  }
  if (name === 'cashed-out' && !(payload.win >= 0)) {
    throw new Error('cashed-out payload needs win >= 0');
  }
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
