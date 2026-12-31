'use strict';
/* Round event names + payload validation (local/demo; no platform bus). */
var EVENTS = ['round-started', 'lane-crossed', 'crashed', 'cashed-out', 'road-complete'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'lane-crossed' && !(payload.step > 0)) throw new Error('lane-crossed payload needs step > 0');
  if (name === 'cashed-out' && !(payload.payout >= 0)) throw new Error('cashed-out payload needs payout >= 0');
  if (name === 'road-complete' && !(payload.payout > 0)) throw new Error('road-complete payload needs payout > 0');
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
