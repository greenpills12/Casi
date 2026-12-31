'use strict';
var EVENTS = ['flight-launched', 'flight-cashed-out', 'flight-crashed',
              'autoplay-started', 'autoplay-stopped'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'flight-launched' && !(payload.bet > 0))
    throw new Error('flight-launched payload needs bet > 0');
  if (name === 'flight-cashed-out' &&
      !(payload.payout > 0 && payload.cashoutAt >= 1 &&
        payload.cashoutAt < payload.crashPoint))
    throw new Error('flight-cashed-out needs payout > 0 and 1 <= cashoutAt < crashPoint');
  if (name === 'flight-crashed' && !(payload.crashPoint >= 1))
    throw new Error('flight-crashed payload needs crashPoint >= 1');
  if (name === 'autoplay-started' && !(payload.rounds > 0))
    throw new Error('autoplay-started payload needs rounds > 0');
  return true;
}
var api = { EVENTS: EVENTS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
