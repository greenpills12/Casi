'use strict';
var EVENTS = ['climb-started','floor-cleared','trap-hit','cashed-out','tower-topped'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if ((name === 'cashed-out' || name === 'tower-topped') && !(payload.win >= 0))
    throw new Error(name + ' payload needs win >= 0');
  if (name === 'floor-cleared' && !(payload.cleared >= 1 && payload.cleared <= 8))
    throw new Error('floor-cleared payload needs cleared 1..8');
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
