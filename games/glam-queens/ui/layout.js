// Layout helper: fit stage typography to short landscape phones.
(function(){'use strict';
 function fit(){document.documentElement.classList.toggle('short',window.innerHeight<400);
   document.documentElement.classList.toggle('portrait',window.innerHeight>window.innerWidth);}
 window.addEventListener('resize',fit);fit();
})();
