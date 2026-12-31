'use strict';
/* Integration adapter: the only package entry point to any platform.
 * Honest state: this Casi game is local/demo. There is no server, no
 * Zoya7 bridge and no platform SDK; shots and score live client-side
 * in the index.html bundle. requestRound therefore refuses instead of
 * faking a server round. exitToLobby is the one real platform action
 * (also wired to the in-game LOBBY button). */
function mode() { return 'local-demo'; }
function exitToLobby(win) {
  var w = win || (typeof window !== 'undefined' ? window : null);
  if (!w || !w.location) throw new Error('no window to navigate');
  w.location.href = 'https://greenpills12.github.io/Casi/';
}
function requestRound() {
  var err = new Error('no platform round service: local/demo game');
  err.code = 'unsupported';
  return Promise.reject(err);
}
var api = { mode: mode, exitToLobby: exitToLobby, requestRound: requestRound };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageAdapter = api;
