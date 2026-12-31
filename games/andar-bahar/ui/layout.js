'use strict';
/* Landscape-first: stage fills viewport; compact tier via CSS max-height. */
(function(){ function fit(){ document.documentElement.classList.toggle('short', innerHeight < 400); }
  addEventListener('resize', fit); fit(); })();
