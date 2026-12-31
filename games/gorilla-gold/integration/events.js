'use strict';
var EVENTS = ['spin-started','spin-settled','hold-win-started','hold-win-settled','autoplay-stopped'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'spin-settled' && !(payload.win >= 0)) throw new Error('spin-settled payload needs win >= 0');
  if (name === 'hold-win-started' && !(payload.bananas >= 6)) throw new Error('hold-win-started needs 6+ bananas');
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
