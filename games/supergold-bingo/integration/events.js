'use strict';
/* Package event names + payload validation. Local/demo game: there is no
 * platform SDK emitting these today; they are the contract future
 * integration must use. */
const EVENTS = ['ready', 'round-started', 'round-settled', 'balance-changed', 'exit'];
function validateEvent(name, payload) {
  if (!EVENTS.includes(name)) throw new Error('unknown event: ' + name);
  if (payload !== undefined && (typeof payload !== 'object' || payload === null)) {
    throw new Error('payload must be an object');
  }
  if ((name === 'round-started' || name === 'round-settled') &&
      !(payload && payload.roundId)) {
    throw new Error(name + ' requires payload.roundId');
  }
  return true;
}
const api = { EVENTS, validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
