'use strict';
var EVENTS = ['draw-started', 'draw-settled', 'quick-pick'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'draw-settled' && !(payload.win >= 0)) throw new Error('draw-settled payload needs win >= 0');
  if (name === 'draw-started' && !(payload.picks >= 1 && payload.picks <= 10)) throw new Error('draw-started payload needs picks 1..10');
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
