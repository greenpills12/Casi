'use strict';
/* Layout descriptor: orientation + safe-area contract for this package.
 * The game's real layout/resize code currently lives in ../index.html. */
function layoutFor(orientation) {
  if (!['landscape', 'portrait'].includes(orientation)) {
    throw new Error('unknown orientation: ' + orientation);
  }
  return {
    orientation,
    safeArea: 'env(safe-area-inset-*)',
    resizeEvent: 'resize',
    note: 'index.html owns the live layout; this is the package contract.',
  };
}
const api = { layoutFor };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.GamePackageLayout = api;
