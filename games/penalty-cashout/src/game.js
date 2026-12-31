'use strict';
(function(){
var S=window.PenaltyState;
var BETS=[20,50,100,200,500,1000];
var CC=window.CasiControl||null, CID='penalty-cashout';
function ccSync(){ if(CC) CC.syncBalance(g.balance); }
function ccAdjust(amt,bet){ return CC?CC.adjustPayout(amt,bet,CID):amt; }
function ccRecord(bet,paid){ if(CC) CC.recordRound(CID,bet,paid); }
function ccForce(p){ if(!CC) return null; var f=CC.shouldForceWin(CID); if(f!==null) return f;
var b=CC.biasProbability(p,CID); return b!==p ? Math.random()<b : null; }
if(CC) CC.markIntegrated(CID);
var g=S.createGame(CC?CC.initialBalance(1000):1000); g.bet=100;
var roundForce=null,roundBet=0,shotsTaken=0,roundRecorded=true;
var busy=false, lastWin=0;
var $=function(id){return document.getElementById(id);};
var fmt=function(n){return Math.round(n).toLocaleString('en-US');};
// confetti
var conf=$('confetti'),cols=['#ffd94d','#2eff82','#ff9de2','#4dc3ff','#fff'];
for(var i=0;i<36;i++){var c=document.createElement('i');c.style.left=(Math.random()*100)+'%';
 c.style.background=cols[i%cols.length];c.style.animationDuration=(3.5+Math.random()*4)+'s';
 c.style.animationDelay=(-Math.random()*6)+'s';conf.appendChild(c);}
// zones
var zonesEl=$('zones'),zoneBtns={};
S.ZONES.forEach(function(z,idx){
 var b=document.createElement('button');b.className='zone '+(idx<3?'top':'bottom');b.disabled=true;
 b.innerHTML='<span>'+Math.round(z.p*100)+'% · x'+z.step.toFixed(2)+'</span>';
 b.setAttribute('aria-label',z.label+' goal chance '+Math.round(z.p*100)+'%');
 b.onclick=function(){shoot(z);};zonesEl.appendChild(b);zoneBtns[z.id]=b;
});
// ladder
var ladder=$('ladder'),rungs=[];
for(var r=1;r<=10;r++){var d=document.createElement('div');d.className='rung';
 d.innerHTML='<span>'+(r===10?'10 ★ AUTO':'GOAL '+r)+'</span>';ladder.appendChild(d);rungs.push(d);}
// help rows
$('payRows').innerHTML=S.ZONES.map(function(z){
 return '<div><span>'+z.label+'</span><span>'+Math.round(z.p*100)+'% · x'+z.step.toFixed(2)+'</span></div>';}).join('');
function render(){
 $('balVal').textContent=fmt(g.balance); ccSync();$('winVal').textContent=fmt(lastWin);
 $('betVal').textContent=fmt(g.bet);
 $('streakVal').textContent=g.streak+' / 10';
 $('multVal').textContent='x'+g.multiplier.toFixed(2);
 var next=g.active?Math.floor(g.bet*g.multiplier*1.244):0;
 $('nextVal').textContent=g.active?fmt(Math.floor(g.bet*g.multiplier)):'—';
 rungs.forEach(function(el,i){el.classList.toggle('on',i<g.streak);});
 $('playBtn').disabled=g.active||busy;
 $('playBtn').textContent=g.active?'SHOOT!':'PLAY';
 $('cashBtn').disabled=!g.active||g.streak===0||busy;
 $('cashVal').textContent=g.active&&g.streak>0?fmt(S.cashValue(g)):'';
 $('betMinus').disabled=g.active;$('betPlus').disabled=g.active;
 Object.keys(zoneBtns).forEach(function(id){zoneBtns[id].disabled=!g.active||busy;});
}
function msg(t){$('message').textContent=t;}
function banner(t){var b=$('banner');b.textContent=t;b.classList.add('show');
 setTimeout(function(){b.classList.remove('show');},1100);}
var ZONE_POS={'top-left':[68,40],'top-centre':[239,40],'top-right':[410,40],
 'bottom-left':[68,172],'bottom-centre':[239,172],'bottom-right':[410,172]};
function shoot(z){
 if(busy||!g.active)return;busy=true;render();
 Object.keys(zoneBtns).forEach(function(id){zoneBtns[id].className='zone '+(S.ZONES.indexOf(S.zoneById(id))<3?'top':'bottom');});
 /* outcome bias: forced first shot, biased goal probability after */
 var f=(shotsTaken===0)?roundForce:null;
 if(f===null&&CC){var bp=CC.biasProbability(z.p,CID); if(bp!==z.p) f=Math.random()<bp;}
 var res=(f===null)?S.shoot(g,z.id):S.shoot(g,z.id,function(){return f?0:0.999999;});
 shotsTaken++;
 if(res.autoCash){var adj=ccAdjust(res.paid,roundBet); g.balance+=adj-res.paid; res.paid=adj;
   if(!roundRecorded){roundRecorded=true; ccRecord(roundBet,adj);}}
 else if(!res.goal&&!roundRecorded){roundRecorded=true; ccRecord(roundBet,0);}
 // keeper dives: to chosen zone if saved, elsewhere if goal
 var keeperZone=z.id;
 if(res.goal){var others=S.ZONES.filter(function(o){return o.id!==z.id;});
   keeperZone=others[Math.floor(Math.random()*others.length)].id;}
 var kp=ZONE_POS[keeperZone],bp=ZONE_POS[z.id];
 var keeper=$('keeper');keeper.style.animation='none';
 keeper.style.transform='translate('+(kp[0]-239)+'px,'+(kp[1]-172)+'px) rotate('+(kp[0]<239?-38:kp[0]>239?38:0)+'deg)';
 var ball=$('ball');ball.style.left=bp[0]+'px';ball.style.bottom=(214-bp[1]-15)+'px';
 ball.style.width='30px';ball.style.height='30px';ball.style.marginLeft='-15px';
 setTimeout(function(){
   zoneBtns[z.id].classList.add(res.goal?'hit':'saved');
   if(res.goal){
     banner('GOAL!');msg('Goal '+res.streak+'! Multiplier x'+res.multiplier.toFixed(2)+' — shoot again or cash out!');
     if(res.autoCash){lastWin=res.paid;showWin('10 GOALS!',res.paid);}
   }else{
     banner('SAVED!');msg('Keeper saved it! Streak lost. Play again?');lastWin=0;
   }
   setTimeout(function(){
     keeper.style.transform='';keeper.style.animation='';
     ball.style.left='50%';ball.style.bottom='-34px';ball.style.width='46px';ball.style.height='46px';ball.style.marginLeft='-23px';
     busy=false;render();
   },950);
 },580);
}
function showWin(title,amt){$('winTitle').textContent=title;$('winAmt').textContent=fmt(amt);$('winPop').hidden=false;}
$('playBtn').onclick=function(){
 if(g.active||busy)return;
 try{S.startRound(g,g.bet);}catch(e){msg('Not enough balance — tap REFILL!');return;}
 roundBet=g.bet; shotsTaken=0; roundRecorded=false;
 roundForce=CC?CC.shouldForceWin(CID):null; ccSync();
 lastWin=0;msg('Pick a corner. Beat the keeper!');render();
};
$('cashBtn').onclick=function(){
 if(busy)return;var r=S.cashOut(g);var adj=ccAdjust(r.paid,roundBet);g.balance+=adj-r.paid;lastWin=adj;
 if(!roundRecorded){roundRecorded=true; ccRecord(roundBet,adj);}
 msg('Cashed out x'+r.multiplier.toFixed(2)+' after '+r.streak+' goals!');
 showWin('CASHED OUT!',adj);render();
};
$('betMinus').onclick=function(){var i=BETS.indexOf(g.bet);if(i>0)g.bet=BETS[i-1];render();};
$('betPlus').onclick=function(){var i=BETS.indexOf(g.bet);if(i<BETS.length-1)g.bet=BETS[i+1];render();};
$('refillBtn').onclick=function(){g.balance+=1000;msg('+1,000 coins added!');render();};
$('homeBtn').onclick=function(){window.GamePackageAdapter.exitToLobby(window);};
$('infoBtn').onclick=function(){$('help').hidden=false;};
$('closeHelp').onclick=function(){$('help').hidden=true;};
$('winOk').onclick=function(){$('winPop').hidden=true;};
render();
window.__penalty={game:g,shoot:shoot};
})();
