'use strict';
/* Medusa boot: rising emerald sparkles over the emerald temple backdrop. */
(function () {
  var embers = document.getElementById('embers');
  for (var i = 0; i < 64; i++) {
    var f = document.createElement('i');
    var size = 2 + Math.random() * 5;
    f.style.width = f.style.height = size + 'px';
    f.style.left = (Math.random() * 100) + 'vw';
    f.style.opacity = String(0.35 + Math.random() * 0.65);
    f.style.setProperty('--drift', (Math.random() * 90 - 45) + 'px');
    f.style.animationDuration = (5 + Math.random() * 8) + 's';
    f.style.animationDelay = (-Math.random() * 12) + 's';
    embers.appendChild(f);
  }
})();
