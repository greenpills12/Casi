'use strict';
var EVENTS = ['spin-started','spin-settled','meteor-shower','hot-zone',
              'firespark-prize','hold-win-started','hold-win-settled',
              'autoplay-stopped'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'spin-settled' && !(payload.win >= 0)) throw new Error('spin-settled payload needs win >= 0');
  if (name === 'hold-win-started' && !(payload.fireballs >= 6)) throw new Error('hold-win-started needs 6+ fireballs');
  if (name === 'meteor-shower' && !(payload.meteors >= 3 && payload.meteors <= 6)) throw new Error('meteor-shower needs 3-6 meteors');
  if (name === 'hot-zone' && !(payload.mult >= 2)) throw new Error('hot-zone needs mult >= 2');
  if (name === 'firespark-prize' && !(payload.prize > 0)) throw new Error('firespark-prize needs prize > 0');
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
