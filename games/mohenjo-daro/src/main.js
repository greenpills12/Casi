'use strict';
/* Mohenjo Daro boot: drifting dust motes + teal sparkles over the
 * ancient Indus city backdrop, so the scene stays alive. */
(function () {
  var dust = document.getElementById('dust');
  for (var i = 0; i < 64; i++) {
    var f = document.createElement('i');
    if (i % 4 === 0) f.className = 'spark';
    var size = 2 + Math.random() * 5;
    f.style.width = f.style.height = size + 'px';
    f.style.left = (Math.random() * 100) + 'vw';
    f.style.opacity = String(0.3 + Math.random() * 0.65);
    f.style.setProperty('--drift', (Math.random() * 90 - 45) + 'px');
    f.style.animationDuration = (6 + Math.random() * 9) + 's';
    f.style.animationDelay = (-Math.random() * 14) + 's';
    dust.appendChild(f);
  }
})();
