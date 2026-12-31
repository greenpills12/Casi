'use strict';
(function(){var layer=document.getElementById('particles');
for(var i=0;i<55;i++){var p=document.createElement('i');var s=2+Math.random()*4;
p.style.width=p.style.height=s+'px';p.style.left=(Math.random()*100)+'vw';
p.style.opacity=String(.35+Math.random()*.65);p.style.setProperty('--drift',(Math.random()*90-45)+'px');
p.style.animationDuration=(7+Math.random()*8)+'s';p.style.animationDelay=(-Math.random()*12)+'s';
layer.appendChild(p);}})();
