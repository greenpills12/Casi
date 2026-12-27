'use strict';
/* Layout helper: flags portrait/short-height viewports. The bundle
 * handles its own resize (camera fov/distance); this mirrors the
 * sibling-package helper for tooling/tests. */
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
