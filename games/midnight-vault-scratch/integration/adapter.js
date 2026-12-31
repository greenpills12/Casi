'use strict';
/* Integration adapter: the only package entry point to any platform.
 * Honest state: this Casi game is local/demo. There is no server, no
 * Zoya7 bridge and no platform SDK; balances and outcomes live in
 * ../index.html. requestRound therefore refuses instead of faking a
 * server round. exitToLobby is the one real platform action. */
function mode() { return 'local-demo'; }
function exitToLobby(win) {
  const w = win || (typeof window !== 'undefined' ? window : null);
  if (!w || !w.location) throw new Error('no window to navigate');
  w.location.href = 'https://greenpills12.github.io/Casi/';
}
function requestRound() {
  const err = new Error('no platform round service: local/demo game');
  err.code = 'unsupported';
  return Promise.reject(err);
}
const api = { mode, exitToLobby, requestRound };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageAdapter = api;
