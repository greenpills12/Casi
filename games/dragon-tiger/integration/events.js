'use strict';
var EVENTS = ['deal-started','deal-settled','tie-hit'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'deal-settled' && !(payload.totalReturn >= 0)) throw new Error('deal-settled needs totalReturn >= 0');
  if (name === 'tie-hit' && !(payload.win > 0)) throw new Error('tie-hit needs win > 0');
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
