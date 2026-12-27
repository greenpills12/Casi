'use strict';
/* Layout flags: portrait / short-height classes on <html> for CSS hooks. */
function applyLayout(win, doc) {
  var portrait = win.innerHeight > win.innerWidth;
  var short = win.innerHeight < 450;
  doc.documentElement.classList.toggle('portrait', portrait);
  doc.documentElement.classList.toggle('short', short);
  return { portrait: portrait, short: short };
}
var api = { applyLayout: applyLayout };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') {
  window.GamePackageLayout = api;
  var run = function () { applyLayout(window, document); };
  window.addEventListener('resize', run);
  if (document.readyState !== 'loading') run();
  else document.addEventListener('DOMContentLoaded', run);
}
