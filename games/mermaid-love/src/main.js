'use strict';
/* Mermaid Love boot: rising bubbles over the coral castle backdrop. */
(function () {
  var bubbles = document.getElementById('bubbles');
  for (var i = 0; i < 64; i++) {
    var f = document.createElement('i');
    var size = 3 + Math.random() * 9;
    f.style.width = f.style.height = size + 'px';
    f.style.left = (Math.random() * 100) + 'vw';
    f.style.opacity = String(0.35 + Math.random() * 0.65);
    f.style.setProperty('--drift', (Math.random() * 90 - 45) + 'px');
    f.style.animationDuration = (5 + Math.random() * 8) + 's';
    f.style.animationDelay = (-Math.random() * 12) + 's';
    bubbles.appendChild(f);
  }
})();
