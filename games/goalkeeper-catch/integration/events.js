'use strict';
/* Shot event names + payload validation (local/demo; no platform bus). */
var EVENTS = ['shot-fired', 'shot-resolved'];
var CORNERS = ['top left', 'top right', 'bottom left', 'bottom right'];
function validateEvent(name, payload) {
  if (EVENTS.indexOf(name) === -1) throw new Error('unknown event: ' + name);
  payload = payload || {};
  if (name === 'shot-fired' && CORNERS.indexOf(payload.corner) === -1) {
    throw new Error('shot-fired payload needs a valid corner');
  }
  if (name === 'shot-resolved' && ['saved', 'goal'].indexOf(payload.outcome) === -1) {
    throw new Error('shot-resolved payload needs outcome saved|goal');
  }
  return true;
}
var api = { EVENTS: EVENTS, CORNERS: CORNERS, validateEvent: validateEvent };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageEvents = api;
