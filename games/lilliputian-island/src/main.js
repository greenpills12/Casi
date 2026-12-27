// Entry: apply responsive layout flags, keep them current on resize.
(function () {
  'use strict';
  function apply() {
    if (window.GamePackageLayout) window.GamePackageLayout.applyLayout(window, document);
  }
  apply();
  window.addEventListener('resize', apply);
  window.addEventListener('orientationchange', apply);
})();
