'use strict';
/* Kim Jong Wung boot: falling parade confetti over the plaza backdrop. */
(function () {
  var layer = document.getElementById('confetti');
  var colors = ['#ffd968','#ff3b30','#fff3d6','#e8a812','#ff7a5e'];
  for (var i = 0; i < 70; i++) {
    var f = document.createElement('i');
    var w = 4 + Math.random() * 6;
    f.style.width = w + 'px'; f.style.height = (w * 1.7) + 'px';
    f.style.left = (Math.random() * 100) + 'vw';
    f.style.background = colors[i % colors.length];
    f.style.opacity = String(0.45 + Math.random() * 0.55);
    f.style.setProperty('--drift', (Math.random() * 120 - 60) + 'px');
    f.style.animationDuration = (6 + Math.random() * 8) + 's';
    f.style.animationDelay = (-Math.random() * 14) + 's';
    layer.appendChild(f);
  }
})();
