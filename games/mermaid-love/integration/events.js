'use strict';
/* Round event names + payload validation (local/demo; no platform bus). */
var EVENTS = ['spin-started', 'spin-settled', 'free-spins-awarded',
              'multiplier-raised', 'autoplay-stopped'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'spin-settled' && !(payload.win >= 0)) {
    throw new Error('spin-settled payload needs win >= 0');
  }
  if (name === 'free-spins-awarded' && !(payload.count > 0)) {
    throw new Error('free-spins-awarded payload needs count > 0');
  }
  if (name === 'multiplier-raised' && !(payload.multiplier > 1)) {
    throw new Error('multiplier-raised payload needs multiplier > 1');
  }
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
