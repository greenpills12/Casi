'use strict';
var EVENTS = ['round-started','bets-placed','ball-landed','round-settled'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'ball-landed' && !(payload.number >= 0 && payload.number <= 36)) throw new Error('ball-landed needs number 0-36');
  if (name === 'round-settled' && !(payload.win >= 0)) throw new Error('round-settled needs win >= 0');
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
