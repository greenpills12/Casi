'use strict';
/* Thanos Snap boot: cosmic dust particles over the nebula backdrop. */
(function () {
  var layer = document.getElementById('particles');
  for (var i = 0; i < 70; i++) {
    var p = document.createElement('i');
    var size = 2 + Math.random() * 5;
    p.style.width = p.style.height = size + 'px';
    p.style.left = (Math.random() * 100) + 'vw';
    p.style.opacity = String(0.3 + Math.random() * 0.7);
    p.style.setProperty('--drift', (Math.random() * 110 - 55) + 'px');
    p.style.animationDuration = (6 + Math.random() * 9) + 's';
    p.style.animationDelay = (-Math.random() * 14) + 's';
    layer.appendChild(p);
  }
})();
