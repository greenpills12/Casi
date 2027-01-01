
// Glam Queens UI: animation/presentation only; outcomes from src/state.js.
(function(){'use strict';
var S=window.GlamQueensState;
var $=function(id){return document.getElementById(id)};
var NAMES={queen:'Queen',gun:'Glam Gun',perfume:'Perfume',handbag:'Handbag',heel:'High Heel',lipstick:'Lipstick',pepper:'Pepper Spray',ring:'Diamond Ring',nail:'Nail Polish',shades:'Sunglasses',wild:'WILD Crown',scatter:'Rose Scatter'};
var game=S.createGame();
var spinning=false,autoLeft=0,turbo=false,sound=true,audio=null;
var cells=[];
var INITIAL=[['lipstick','queen','perfume'],['heel','wild','handbag'],['pepper','ring','gun'],['nail','scatter','shades'],['perfume','lipstick','queen']];
function fmt(n){return n.toLocaleString('en-US')}
function beep(f,d,type){if(!sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();
 var o=audio.createOscillator(),g=audio.createGain();o.type=type||'sine';o.frequency.value=f;
 g.gain.setValueAtTime(.12,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+(d||.15));
 o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+(d||.15));}catch(e){}}
function render(){
 $('balVal').textContent=fmt(game.balance);
 $('winVal').textContent=fmt(game.lastWin);
 $('betVal').textContent=fmt(S.BETS[game.betIndex]);
 $('refillBtn').hidden=!(game.balance<S.BETS[0]&&game.freeSpinsLeft===0&&!spinning);
 var fs=game.freeSpinsLeft>0||spinning&&game._inFS;
 $('fsBanner').hidden=!fs;
 if(fs){$('fsLeft').textContent=game.freeSpinsLeft;$('fsMult').textContent=game.fsMultiplier;}
 $('autoBtn').textContent=autoLeft>0?('STOP '+autoLeft):'AUTO';
 $('autoBtn').classList.toggle('on',autoLeft>0);
 $('turboBtn').classList.toggle('on',turbo);
 $('setTurbo').textContent=turbo?'ON':'OFF';$('setTurbo').classList.toggle('on',turbo);
 $('setSound').textContent=sound?'ON':'OFF';$('setSound').classList.toggle('on',sound);
 $('soundBtn').classList.toggle('off',!sound);
}
function setMsg(html){$('message').innerHTML=html}
function drawGrid(grid){
 for(var reel=0;reel<5;reel++)for(var row=0;row<3;row++){
  var c=cells[reel][row];c.className='cell';
  c.firstChild.className='sym '+grid[reel][row];
 }
}
function highlight(res){
 var winSet={};
 res.wins.forEach(function(w){w.cells.forEach(function(c){winSet[c[0]+','+c[1]]=1})});
 if(res.scatterCount>=3)res.scatterCells.forEach(function(c){winSet[c[0]+','+c[1]]=1});
 if(!Object.keys(winSet).length)return;
 for(var reel=0;reel<5;reel++)for(var row=0;row<3;row++)
  cells[reel][row].classList.add(winSet[reel+','+row]?'win':'dim');
}
function flyCoins(){
 var box=$('coins'),stage=$('stage').getBoundingClientRect();
 for(var i=0;i<22;i++){var c=document.createElement('i');c.className='flyCoin';
  c.style.left=(stage.width*.5+(Math.random()-.5)*220)+'px';
  c.style.top=(stage.height*.52+(Math.random()-.5)*60)+'px';
  c.style.setProperty('--dx',(-stage.width*.36+(Math.random()-.5)*90)+'px');
  c.style.setProperty('--dy',(-stage.height*.28+(Math.random()-.5)*80)+'px');
  c.style.animationDelay=(Math.random()*.35)+'s';box.appendChild(c);
  (function(el){setTimeout(function(){el.remove()},1800)})(c);}
}
function showWin(res){
 if(res.totalWin<=0){$('winBanner').hidden=true;return}
 $('wbText').textContent='WIN '+fmt(res.totalWin);
 var chips={},html='';
 res.wins.forEach(function(w){var k=w.symbol+'x'+w.count;chips[k]=(chips[k]||0)+1});
 Object.keys(chips).forEach(function(k){var p=k.split('x');
  html+='<span class="chip"><i class="sym '+p[0]+'"></i>×'+p[1]+(chips[k]>1?' · '+chips[k]+' lines':'')+'</span>'});
 if(res.scatterCount>=3)html+='<span class="chip"><i class="sym scatter"></i>×'+res.scatterCount+'</span>';
 if(res.inFreeSpins&&res.multiplier>1)html+='<span class="chip">Queen ×'+res.multiplier+'</span>';
 $('wbChips').innerHTML=html;$('winBanner').hidden=false;flyCoins();
}

function rollReels(finalGrid,done){
 var reelsEl=$('reels'),rr=reelsEl.getBoundingClientRect();
 var reduced=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduced){done();return}
 var landed=0;
 for(var reel=0;reel<5;reel++)(function(reel){
  var top=cells[reel][0].getBoundingClientRect(),bot=cells[reel][2].getBoundingClientRect();
  var cellH=top.height,gap=(bot.top-top.top)/2-cellH;
  var col=document.createElement('div');col.className='rollCol';
  col.style.left=(top.left-rr.left)+'px';col.style.top=(top.top-rr.top)+'px';
  col.style.width=top.width+'px';col.style.height=(bot.bottom-top.top)+'px';
  var strip=document.createElement('div');strip.className='rollStrip';strip.style.gap=gap+'px';
  var syms=finalGrid[reel].slice();
  for(var i=0;i<14+reel*3;i++)syms.push(S.SYMBOLS[Math.floor(Math.random()*S.SYMBOLS.length)]);
  syms.forEach(function(sym){var t=document.createElement('div');t.className='cell';
   t.style.width=top.width+'px';t.style.height=cellH+'px';
   var ic=document.createElement('i');ic.className='sym '+sym;t.appendChild(ic);strip.appendChild(t);});
  col.appendChild(strip);reelsEl.appendChild(col);
  var dist=(syms.length-3)*(cellH+gap),dur=(turbo?380:900)+reel*(turbo?90:230);
  var anim=strip.animate([
   {transform:'translateY('+(-dist)+'px)',filter:'blur(5px) brightness(1.12)',offset:0},
   {transform:'translateY('+(-dist*.16)+'px)',filter:'blur(4px) brightness(1.1)',offset:.55},
   {transform:'translateY(0px)',filter:'blur(0px)',offset:.88},
   {transform:'translateY('+(cellH*.10)+'px)',filter:'blur(0px)',offset:.93},
   {transform:'translateY(0px)',filter:'blur(0px)',offset:1}],
   {duration:dur,easing:'cubic-bezier(.12,.72,.18,1)',fill:'forwards'});
  anim.onfinish=function(){beep(520+reel*60,.08,'sine',.04);col.remove();
   if(++landed===5)done();};
 })(reel);
}
function spinOnce(done){
 if(spinning)return;
 var res=S.playSpin(game,Math.random);
 if(res.error){setMsg('Out of coins,<br>Queen! Refill!');autoLeft=0;render();if(done)done(false);return}
 spinning=true;game._inFS=res.inFreeSpins;$('winBanner').hidden=true;
 $('spinBtn').disabled=true;$('spinBtn').classList.add('spinning');
 setMsg(res.inFreeSpins?'Free spin,<br>darling!':'Spinning,<br>Queen…');
 beep(660,.12,'triangle');render();
 rollReels(res.grid,function(){
  drawGrid(res.grid);highlight(res);showWin(res);
  spinning=false;game._inFS=false;$('spinBtn').disabled=false;$('spinBtn').classList.remove('spinning');
  if(res.freeSpinsAwarded){beep(880,.3,'triangle');setTimeout(function(){beep(1320,.35,'triangle')},160);
   setMsg(res.inFreeSpins?'Retrigger!<br>+10 free spins!':'10 FREE SPINS,<br>Queen!');}
  else if(res.totalWin>0){beep(990,.22,'triangle');
   setMsg(res.inFreeSpins&&res.ladderUp?'Multiplier up!<br>Queen ×'+res.fsMultiplier:'Fabulous win,<br>Queen!');}
  else setMsg(game.freeSpinsLeft>0?'Free spins left:<br>'+game.freeSpinsLeft:'Shine bright,<br>Queen! Spin!');
  render();
  if(game.freeSpinsLeft>0){setTimeout(function(){spinOnce(done)},turbo?420:1150);}
  else if(done)done(true);
 });
}
function autoStep(){
 if(autoLeft<=0){render();return}
 autoLeft--;render();
 spinOnce(function(ok){if(ok&&autoLeft>0)setTimeout(autoStep,turbo?250:650);else{autoLeft=0;render();}});
}
function buildPaytable(){
 var order=['queen','gun','perfume','handbag','heel','lipstick','pepper','ring','nail','shades'];
 var html='';
 order.forEach(function(sym){var p=S.PAY[sym];
  html+='<div class="payRow"><i class="sym '+sym+'"></i><span class="nm">'+NAMES[sym]+'</span><span class="pv">×3 '+p[0]+' · ×4 '+p[1]+' · ×5 '+p[2]+'</span></div>';});
 html+='<div class="payRow"><i class="sym wild"></i><span class="nm">WILD Crown</span><span class="pv">substitutes all but rose</span></div>';
 html+='<div class="payRow"><i class="sym scatter"></i><span class="nm">Rose Scatter</span><span class="pv">3+ = 10 free spins</span></div>';
 $('payGrid').innerHTML=html;
}
function init(){
 var reels=$('reels');
 for(var row=0;row<3;row++){for(var reel=0;reel<5;reel++){
   if(row===0)cells[reel]=[];
   var c=document.createElement('div');c.className='cell';
   var s=document.createElement('i');s.className='sym';c.appendChild(s);
   reels.appendChild(c);cells[reel][row]=c;}}
 drawGrid(INITIAL);buildPaytable();render();
 $('spinBtn').onclick=function(){beep(520,.08,'triangle');spinOnce()};
 $('betMinus').onclick=function(){if(!spinning&&game.betIndex>0){game.betIndex--;beep(440,.07);render()}};
 $('betPlus').onclick=function(){if(!spinning&&game.betIndex<S.BETS.length-1){game.betIndex++;beep(587,.07);render()}};
 $('autoBtn').onclick=function(){if(autoLeft>0){autoLeft=0;render();return}autoLeft=25;beep(740,.1,'triangle');autoStep()};
 $('turboBtn').onclick=function(){turbo=!turbo;render()};
 $('soundBtn').onclick=function(){sound=!sound;render();beep(880,.1)};
 $('gearBtn').onclick=function(){$('settingsModal').hidden=false};
 $('infoBtn').onclick=function(){$('helpModal').hidden=false};
 $('homeBtn').onclick=function(){window.GamePackageAdapter.exitToLobby()};
 $('refillBtn').onclick=function(){game.balance=window.CasiControl?window.CasiControl.addWallet(1000):game.balance+1000;setMsg('Refilled!<br>Shine on, Queen!');render()};
 $('setSound').onclick=function(){sound=!sound;render();beep(880,.1)};
 $('setTurbo').onclick=function(){turbo=!turbo;render()};
 document.querySelectorAll('[data-close]').forEach(function(b){
  b.onclick=function(){$(b.getAttribute('data-close')).hidden=true};});
 // Forced states for screenshots / QA: ?help=1 ?settings=1 ?win=1
 var q=new URLSearchParams(location.search);
 if(q.get('help'))$('helpModal').hidden=false;
 if(q.get('settings'))$('settingsModal').hidden=false;
 if(q.get('win')){
   var res={wins:[{symbol:'queen',count:3,cells:[[0,1],[1,1],[2,1]]},{symbol:'queen',count:3,cells:[[0,1],[1,0],[2,0]]}],
     scatterCount:3,scatterCells:[[3,1],[4,0],[4,2]],totalWin:1250,inFreeSpins:false,multiplier:1};
   highlight(res);showWin(res);
 }
}
window.GlamQueensGame={init:init};
})();
