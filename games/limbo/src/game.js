'use strict';
(function(){
 var S=window.LimboState, game=S.createGame({balance:1000,betIndex:1});
 var $=function(id){return document.getElementById(id);};
 var rolling=false, auto=false, turbo=false, sound=true, autoTimer=null;
 function fmt(n){return Number(n).toLocaleString('en-US',{minimumFractionDigits:(n%1?2:0),maximumFractionDigits:2});}
 function fmt2(n){return Number(n).toFixed(2);}
 function beep(f,d,type){ if(!sound) return; try{
   var ctx=beep.ctx||(beep.ctx=new (window.AudioContext||window.webkitAudioContext)());
   var o=ctx.createOscillator(),g=ctx.createGain(); o.type=type||'sine'; o.frequency.value=f;
   g.gain.setValueAtTime(.12,ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+(d||.15));
   o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime+(d||.15)); }catch(e){} }
 function barPos(m){ /* log scale 1..100 */
   var v=Math.min(100,Math.max(1,m)); return (Math.log(v)/Math.log(100)*100); }
 function render(){
   $('balanceVal').textContent=fmt(game.state.balance);
   $('betVal').textContent=fmt(game.bet());
   $('targetVal').textContent=fmt2(game.state.target)+'×';
   $('targetMarkVal').textContent=fmt2(game.state.target)+'×';
   $('targetMark').style.left=barPos(game.state.target)+'%';
   $('chanceVal').textContent=(S.winChance(game.state.target)*100).toFixed(2)+'%';
   $('payoutVal').textContent=fmt(S.payoutFor(game.bet(),game.state.target));
   $('winVal').textContent=fmt(game.state.lastWin);
   var presetBtns=document.querySelectorAll('#presets button');
   presetBtns.forEach(function(b){b.classList.toggle('on',Math.abs(parseFloat(b.dataset.target)-game.state.target)<0.001);});
   var hist=$('history'); hist.innerHTML='';
   game.state.history.slice(0,8).forEach(function(r){
     var s=document.createElement('span'); s.className='histPill '+(r.win?'win':'lose');
     s.textContent=fmt2(r.result)+'×'; hist.appendChild(s); });
 }
 function flyCoins(){
   var layer=$('coinLayer');
   for(var i=0;i<22;i++){var c=document.createElement('span');c.className='flyCoin';
     c.style.left=(430+Math.random()*80)+'px'; c.style.top='210px';
     c.style.setProperty('--dx',(Math.random()*420-210)+'px');
     c.style.setProperty('--dy',(-60-Math.random()*170)+'px');
     layer.appendChild(c); (function(el){setTimeout(function(){el.remove();},1050);})(c); }
 }
 function stopAuto(){ auto=false; clearTimeout(autoTimer);
   $('autoBtn').classList.remove('on'); $('autoBtn').innerHTML='AUTO <b>OFF</b>'; }
 function doRoll(){
   if(rolling) return;
   if(game.state.balance<game.bet()){ $('message').textContent='Tap BALANCE to refill!'; stopAuto(); beep(160,.25,'square'); return; }
   rolling=true; $('rollBtn').disabled=true; $('winBanner').hidden=true;
   $('resultVal').className=''; $('message').textContent='Rolling… how low can it go?';
   var r; try{ r=game.roll(); }catch(e){ rolling=false; $('rollBtn').disabled=false; return; }
   var dur=turbo?260:760, start=performance.now();
   beep(520,.12,'triangle');
   function tick(now){
     var t=Math.min(1,(now-start)/dur);
     var shown=0.97+Math.random()*Math.max(1.2,r.result*1.4);
     if(t>=1) shown=r.result;
     $('resultVal').textContent=fmt2(shown)+'×';
     $('barFill').style.width=barPos(shown)+'%';
     var rm=$('resultMark'); rm.style.opacity='1'; rm.style.left=barPos(shown)+'%';
     if(t<1){ requestAnimationFrame(tick); return; }
     rolling=false; $('rollBtn').disabled=false;
     $('resultVal').className=r.win?'win':'lose';
     if(r.win){
       $('message').textContent='You cleared '+fmt2(r.target)+'× — WIN!';
       $('winBannerText').textContent='WIN '+fmt(r.payout);
       $('winBanner').hidden=false; flyCoins();
       beep(740,.16,'triangle'); setTimeout(function(){beep(990,.22,'triangle');},120);
       setTimeout(function(){$('winBanner').hidden=true;},1900);
     }else{
       $('message').textContent=fmt2(r.result)+'× is under '+fmt2(r.target)+'× — try again!';
       var pc=$('resultPlaque'); pc.classList.remove('shake'); void pc.offsetWidth; pc.classList.add('shake');
       beep(180,.28,'sawtooth');
     }
     render();
     if(auto){ autoTimer=setTimeout(doRoll,turbo?350:950); }
   }
   requestAnimationFrame(tick); render();
 }
 $('rollBtn').addEventListener('click',doRoll);
 $('betMinus').addEventListener('click',function(){game.stepBet(-1);beep(440,.07);render();});
 $('betPlus').addEventListener('click',function(){game.stepBet(1);beep(560,.07);render();});
 function targetStep(dir){ var t=game.state.target;
   var step=t<2?0.1:(t<5?0.25:(t<20?1:5));
   game.setTarget(t+dir*step); beep(dir>0?600:420,.07); render(); }
 $('targetMinus').addEventListener('click',function(){targetStep(-1);});
 $('targetPlus').addEventListener('click',function(){targetStep(1);});
 document.querySelectorAll('#presets button').forEach(function(b){
   b.addEventListener('click',function(){game.setTarget(parseFloat(b.dataset.target));beep(640,.08);render();});});
 $('balancePlaque').addEventListener('click',function(){game.refill(1000);$('message').textContent='+1,000 coins refilled!';beep(880,.15,'triangle');render();});
 $('autoBtn').addEventListener('click',function(){
   if(auto){stopAuto();return;}
   auto=true; this.classList.add('on'); this.innerHTML='AUTO <b>ON</b>'; doRoll(); });
 $('turboBtn').addEventListener('click',function(){
   turbo=!turbo; this.classList.toggle('on',turbo);
   this.innerHTML='TURBO <b>'+(turbo?'ON':'OFF')+'</b>'; });
 $('soundBtn').addEventListener('click',function(){
   sound=!sound; this.classList.toggle('off',!sound); if(sound)beep(700,.1); });
 $('infoBtn').addEventListener('click',function(){$('helpModal').hidden=false;});
 $('closeHelp').addEventListener('click',function(){$('helpModal').hidden=true;});
 $('helpModal').addEventListener('click',function(e){if(e.target===this)this.hidden=true;});
 /* test hooks */
 window.__limbo={game:game,roll:doRoll,render:render};
 render();
})();
