'use strict';
/* Scale the fixed 918x426 design stage to fit any landscape viewport
 * (918x426 exact; 800x360 scales by 0.845 with no reflow). */
(function () {
  var stage = document.getElementById('stage');
  function fit() {
    var s = Math.min(window.innerWidth / 918, window.innerHeight / 426);
    stage.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  fit();
})();
