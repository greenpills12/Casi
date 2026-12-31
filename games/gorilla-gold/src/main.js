'use strict';
/* Gorilla Gold boot: drifting jungle sparkles/fireflies. */
(function () {
  var layer = document.getElementById('leaves');
  for (var i = 0; i < 42; i++) {
    var f = document.createElement('i');
    var size = 2 + Math.random() * 4;
    f.style.width = f.style.height = size + 'px';
    f.style.left = (Math.random() * 100) + 'vw';
    f.style.top = (Math.random() * 100) + 'vh';
    f.style.opacity = String(0.3 + Math.random() * 0.7);
    f.style.animationDuration = (5 + Math.random() * 7) + 's';
    f.style.animationDelay = (-Math.random() * 10) + 's';
    layer.appendChild(f);
  }
})();
