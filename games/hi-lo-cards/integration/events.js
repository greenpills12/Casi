'use strict';
var EVENTS = ['round-started','guess-win','guess-push','guess-bust','card-skipped','cashed-out'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'cashed-out' && !(payload.win >= 0)) throw new Error('cashed-out payload needs win >= 0');
  if (name === 'guess-win' && !(payload.multiplier > 1)) throw new Error('guess-win needs multiplier > 1');
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
