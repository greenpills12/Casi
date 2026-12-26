'use strict';
/* Event names + payload validation for this package. */
var EVENTS = ['roll', 'point-set', 'settled', 'bet-changed', 'exit'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'roll' || name === 'settled') {
    if (!Number.isInteger(payload.total) || payload.total < 2 || payload.total > 12) {
      throw new Error(name + ' payload needs total 2-12');
    }
  }
  if (name === 'point-set' && [4, 5, 6, 8, 9, 10].indexOf(payload.point) === -1) {
    throw new Error('point-set payload needs a valid point');
  }
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
