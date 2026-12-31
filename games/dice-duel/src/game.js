'use strict';
(function(){
var S=window.DiceDuelState;
var CC=window.CasiControl||null, CID='dice-duel';
function ccSync(){ if(CC) CC.syncBalance(game.state.balance); }
function ccAdjust(amt,bet){ return CC?CC.adjustPayout(amt,bet,CID):amt; }
function ccRecord(bet,paid){ if(CC) CC.recordRound(CID,bet,paid); }
function ccForce(p){ if(!CC) return null; var f=CC.shouldForceWin(CID); if(f!==null) return f;
var b=CC.biasProbability(p,CID); return b!==p ? Math.random()<b : null; }
if(CC) CC.markIntegrated(CID);
var game=S.createGame({balance:CC?CC.initialBalance(1000):1000,betIndex:1});
var sound=true,auto=false,turbo=false,rolling=false,autoTimer=null,audioCtx=null;
function $(id){return document.getElementById(id);}
function fmt(n){return Number(n).toLocaleString('en-US',{minimumFractionDigits:(n%1?2:0),maximumFractionDigits:2});}
function beep(f,d,type){ if(!sound)return; try{
  audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();
  var o=audioCtx.createOscillator(),g=audioCtx.createGain();
  o.type=type||'sine';o.frequency.value=f;g.gain.setValueAtTime(.12,audioCtx.currentTime);
  g.gain.exponentialRampToValueAtTime(.001,audioCtx.currentTime+(d||.15));
  o.connect(g);g.connect(audioCtx.destination);o.start();o.stop(audioCtx.currentTime+(d||.15));
}catch(e){} }
var PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
function buildDie(el){ el.innerHTML=''; for(var i=0;i<9;i++){var p=document.createElement('i');el.appendChild(p);} }
function setDie(el,face){ var pips=el.children; for(var i=0;i<9;i++) pips[i].className=PIPS[face].indexOf(i)>=0?'on':''; }
function renderStats(){
  var t=game.state.target,dir=game.state.dir;
  $('targetVal').textContent=t.toFixed(2);
  $('targetSlider').value=t;
  $('chanceVal').textContent=S.winChancePercent(t,dir).toFixed(2)+'%';
  $('multVal').textContent=S.multiplierFor(t,dir).toFixed(4)+'×';
  $('payoutVal').textContent=fmt(S.payoutFor(game.bet(),t,dir));
  $('resultLabel').textContent='ROLL '+(dir==='under'?'UNDER ':'OVER ')+t;
  var zone=$('winZone');
  if(dir==='under'){zone.style.left='0';zone.style.width=t+'%';}
  else{zone.style.left=t+'%';zone.style.width=(100-t)+'%';}
  $('underBtn').classList.toggle('on',dir==='under');
  $('overBtn').classList.toggle('on',dir==='over');
}
function renderMoney(){
  $('balanceVal').textContent=fmt(game.state.balance); ccSync();
  $('betVal').textContent=fmt(game.bet());
}
function renderHistory(){
  var h=$('history');h.innerHTML='';
  game.state.history.slice(0,5).forEach(function(r){
    var s=document.createElement('span');s.className='pill '+(r.win?'win':'lose');
    s.textContent=r.roll.toFixed(2);h.appendChild(s);
  });
}
function coinBurst(){
  var layer=$('coinLayer');
  for(var i=0;i<16;i++){var c=document.createElement('i');
    c.style.left=(430+Math.random()*60)+'px';c.style.top='190px';
    c.style.setProperty('--dx',((Math.random()-.5)*420)+'px');
    c.style.setProperty('--dy',(-60-Math.random()*180)+'px');
    layer.appendChild(c);(function(el){setTimeout(function(){el.remove();},1050);})(c);}
}
function doRoll(){
  if(rolling)return;
  if(game.state.balance<game.bet()){
    $('message').textContent='No coins! Tap BALANCE to refill +1,000';
    stopAuto();beep(160,.25,'square');return;
  }
  rolling=true;$('rollBtn').disabled=true;$('winBanner').hidden=true;
  var betAmt=game.bet();
  /* outcome bias: resample the roll until win/lose matches the controller */
  var force=ccForce(S.winChancePercent(game.state.target,game.state.dir)/100), r;
  if(force===null) r=game.roll();
  else { var u=Math.random();
    for(var tries=0;tries<500;tries++){ u=Math.random();
      if(S.isWin(S.rollFromU(u),game.state.target,game.state.dir)===force) break; }
    r=game.roll(u); }
  if(r.payout>0){ var adj=ccAdjust(r.payout,betAmt);
    game.state.balance=Math.round((game.state.balance+adj-r.payout)*100)/100;
    r.payout=adj; game.state.lastWin=adj; }
  ccRecord(betAmt,r.payout); ccSync();
  var dieA=$('dieA'),dieB=$('dieB'),val=$('resultVal');
  dieA.classList.add('rolling');dieB.classList.add('rolling');
  val.className='';$('message').textContent='Rolling…';
  beep(520,.08);setTimeout(function(){beep(660,.08);},90);
  var dur=turbo?260:750,t0=Date.now();
  var iv=setInterval(function(){
    setDie(dieA,1+Math.floor(Math.random()*6));
    setDie(dieB,1+Math.floor(Math.random()*6));
    val.textContent=(Math.random()*100).toFixed(2);
    if(Date.now()-t0>=dur){
      clearInterval(iv);
      dieA.classList.remove('rolling');dieB.classList.remove('rolling');
      /* dice faces echo the roll: tens digit + units digit (0 shown as 6-ish pip count clamp) */
      setDie(dieA,Math.min(6,Math.max(1,Math.floor(r.roll/10)%6+ (r.roll>=60?0:0) || 1)));
      setDie(dieB,Math.min(6,Math.max(1,Math.floor(r.roll)%6+1)));
      val.textContent=r.roll.toFixed(2);
      val.className=r.win?'win':'lose';
      var pin=$('rollPin');pin.style.opacity='1';pin.style.left=r.roll+'%';
      $('rollPinVal').textContent=r.roll.toFixed(2);
      if(r.win){
        $('message').textContent='🎉 '+(r.dir==='under'?'Under':'Over')+' '+r.target+' — you win '+fmt(r.payout)+'!';
        $('winBannerText').textContent='WIN '+fmt(r.payout);
        $('winBanner').hidden=false;coinBurst();
        beep(784,.14);setTimeout(function(){beep(988,.14);},120);setTimeout(function(){beep(1319,.22);},240);
        setTimeout(function(){$('winBanner').hidden=true;},turbo?700:1600);
      }else{
        $('message').textContent='💥 '+r.roll.toFixed(2)+' missed '+(r.dir==='under'?'under':'over')+' '+r.target+'. Roll again!';
        beep(196,.3,'triangle');
      }
      renderMoney();renderHistory();
      rolling=false;$('rollBtn').disabled=false;
      if(auto)autoTimer=setTimeout(doRoll,turbo?350:1100);
    }
  },70);
}
function stopAuto(){auto=false;$('autoBtn').classList.remove('on');$('autoBtn').innerHTML='AUTO <b>OFF</b>';if(autoTimer)clearTimeout(autoTimer);}
function init(){
  buildDie($('dieA'));buildDie($('dieB'));setDie($('dieA'),5);setDie($('dieB'),3);
  var parts=$('particles');
  for(var i=0;i<26;i++){var p=document.createElement('i');var s=3+Math.random()*6;
    p.style.width=s+'px';p.style.height=s+'px';p.style.left=(Math.random()*100)+'%';
    p.style.bottom=(-10-Math.random()*40)+'px';p.style.animationDuration=(6+Math.random()*8)+'s';
    p.style.animationDelay=(-Math.random()*8)+'s';parts.appendChild(p);}
  renderStats();renderMoney();renderHistory();
  $('targetSlider').addEventListener('input',function(e){game.setTarget(Number(e.target.value));renderStats();});
  $('underBtn').addEventListener('click',function(){game.setDir('under');renderStats();beep(440,.07);});
  $('overBtn').addEventListener('click',function(){game.setDir('over');renderStats();beep(587,.07);});
  $('betMinus').addEventListener('click',function(){game.stepBet(-1);renderMoney();renderStats();});
  $('betPlus').addEventListener('click',function(){game.stepBet(1);renderMoney();renderStats();});
  $('balancePlaque').addEventListener('click',function(){game.refill(1000);renderMoney();$('message').textContent='Refilled +1,000 coins!';beep(880,.12);});
  $('rollBtn').addEventListener('click',doRoll);
  $('autoBtn').addEventListener('click',function(){
    if(auto){stopAuto();return;}
    auto=true;$('autoBtn').classList.add('on');$('autoBtn').innerHTML='AUTO <b>ON</b>';doRoll();
  });
  $('turboBtn').addEventListener('click',function(){
    turbo=!turbo;$('turboBtn').classList.toggle('on',turbo);
    $('turboBtn').innerHTML='TURBO <b>'+(turbo?'ON':'OFF')+'</b>';
  });
  $('soundBtn').addEventListener('click',function(){sound=!sound;$('soundBtn').textContent=sound?'♪':'✕';if(sound)beep(660,.09);});
  $('infoBtn').addEventListener('click',function(){$('helpModal').hidden=false;});
  $('closeHelp').addEventListener('click',function(){$('helpModal').hidden=true;});
  $('helpModal').addEventListener('click',function(e){if(e.target===$('helpModal'))$('helpModal').hidden=true;});
}
window.DiceDuelGame={init:init,game:game};
})();
