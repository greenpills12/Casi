'use strict';
var EVENTS = ['coin-dropped', 'coins-collected', 'prize-collected', 'autoplay-stopped'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'coins-collected' && !(payload.amount > 0)) throw new Error('coins-collected needs amount > 0');
  if (name === 'prize-collected' && !payload.kind) throw new Error('prize-collected needs kind');
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
