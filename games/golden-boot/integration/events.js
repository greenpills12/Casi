'use strict';
/* Event names + payload validation for this package. */
var EVENTS = ['shoot', 'goal', 'saved', 'cash-out', 'bet-changed', 'exit'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (['shoot', 'goal', 'saved'].indexOf(name) !== -1 &&
      ['TL', 'TR', 'BL', 'BR'].indexOf(payload.quadrant) === -1) {
    throw new Error(name + ' payload needs quadrant TL/TR/BL/BR');
  }
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
