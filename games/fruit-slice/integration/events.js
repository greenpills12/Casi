'use strict';
var EVENTS = ['run-started', 'fruit-sliced', 'combo', 'bomb-hit', 'run-ended'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'combo' && !(payload.count >= 3)) throw new Error('combo needs count >= 3');
  if (name === 'run-ended' && !(payload.score >= 0)) throw new Error('run-ended needs score >= 0');
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
