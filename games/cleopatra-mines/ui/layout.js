'use strict';
/* Layout helper: keeps the table inside the safe viewport and flags
 * portrait/short-height so CSS can restack controls. */
function applyLayout(win, doc) {
  var w = win.innerWidth, h = win.innerHeight;
  var root = doc.documentElement;
  root.classList.toggle('portrait', h > w);
  root.classList.toggle('short', h < 430);
  return { width: w, height: h, portrait: h > w };
}
var api = { applyLayout: applyLayout };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageLayout = api;
