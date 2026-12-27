'use strict';
/* Round event names + payload validation (local/demo; no platform bus). */
var EVENTS = ['bet-placed', 'round-dealt', 'round-settled'];
var SPOTS = ['player', 'banker', 'tie', 'playerPair', 'bankerPair'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'bet-placed' && SPOTS.indexOf(payload.spot) === -1) {
    throw new Error('bet-placed payload needs a valid spot');
  }
  if (name === 'round-settled' && ['player', 'banker', 'tie'].indexOf(payload.winner) === -1) {
    throw new Error('round-settled payload needs winner player|banker|tie');
  }
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
