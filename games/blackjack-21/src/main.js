'use strict';
(function(){
var S=window.BlackjackState;
var $=function(id){return document.getElementById(id)};
var CC=window.CasiControl||null, CID='blackjack-21';
function ccSync(){ if(CC) CC.syncBalance(balance); }
function ccAdjust(amt,bet){ return CC?CC.adjustPayout(amt,bet,CID):amt; }
function ccRecord(bet,paid){ if(CC) CC.recordRound(CID,bet,paid); }
function ccForce(p){ if(!CC) return null; var f=CC.shouldForceWin(CID); if(f!==null) return f;
var b=CC.biasProbability(p,CID); return b!==p ? Math.random()<b : null; }
if(CC) CC.markIntegrated(CID);
var balance=CC?CC.initialBalance(1000):1000, bet=0, roundForce=null, roundRecorded=true, shoe=S.createShoe(6), dealer=[], hands=[], active=0,
    phase='betting', insuranceBet=0, lastWin=0, sound=true, busy=false;
function fmt(n){return Math.round(n).toLocaleString('en-US')}
function beep(f,d){ if(!sound) return; try{ var ctx=beep.ctx||(beep.ctx=new (window.AudioContext||window.webkitAudioContext)());
  var o=ctx.createOscillator(),g=ctx.createGain(); o.frequency.value=f; o.type='sine';
  g.gain.setValueAtTime(.12,ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+(d||.12));
  o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime+(d||.12)); }catch(e){} }
function draw(){ if(shoe.length<52){ shoe=S.createShoe(6); banner('Fresh shoe shuffled!'); } return shoe.pop(); }
function banner(t,win){ var b=$('banner'); b.textContent=t; b.className=win?'win':''; b.id='banner'; }
function cardEl(c,faceDown){
  var d=document.createElement('div');
  if(faceDown){ d.className='card back'; return d; }
  var face=['J','Q','K'].indexOf(c.rank)>=0;
  d.className='card'+(c.red?' redSuit':'')+(face?' face':'');
  d.innerHTML='<div class="corner">'+c.rank+'<small>'+c.suit+'</small></div>'+
    '<div class="pip">'+(face?c.rank:c.suit)+'</div>'+
    '<div class="corner br">'+c.rank+'<small>'+c.suit+'</small></div>';
  return d;
}
function render(reveal){
  $('balanceVal').textContent=fmt(balance); ccSync();
  $('betVal').textContent=fmt(phase==='betting'?bet:hands.reduce(function(a,h){return a+h.bet},0)+insuranceBet);
  $('winVal').textContent=fmt(lastWin);
  var dc=$('dealerCards'); dc.innerHTML='';
  dealer.forEach(function(c,i){ dc.appendChild(cardEl(c, i===1&&!reveal&&phase!=='done')); });
  $('dealerTotal').textContent = dealer.length? (reveal||phase==='done'? S.handValue(dealer).total : S.cardValue(dealer[0].rank)) : '?';
  var ph=$('playerHands'); ph.innerHTML='';
  hands.forEach(function(h,i){
    var wrap=document.createElement('div'); wrap.className='pHand'+(i===active&&phase==='playing'?' active':'');
    var row=document.createElement('div'); row.className='handCards';
    h.cards.forEach(function(c){ row.appendChild(cardEl(c)); });
    var tag=document.createElement('div'); tag.className='handTag';
    var v=S.handValue(h.cards);
    tag.textContent=(hands.length>1?'Hand '+(i+1)+' · ':'')+v.total+(v.soft&&v.total!==21?' soft':'')+' · bet '+fmt(h.bet)+(h.result?' · '+h.result:'');
    wrap.appendChild(row); wrap.appendChild(tag); ph.appendChild(wrap);
  });
  var pt=$('playerTotal'); pt.textContent=hands.length?S.handValue(hands[Math.min(active,hands.length-1)].cards).total:''; pt.style.visibility=hands.length?'visible':'hidden';
  updateButtons();
}
function updateButtons(){
  var betting=phase==='betting';
  document.querySelectorAll('.chip').forEach(function(ch){ ch.disabled=!betting||busy; });
  $('clearBtn').hidden=!betting; $('dealBtn').hidden=!betting;
  $('dealBtn').disabled=betting&&(bet<=0||busy);
  $('clearBtn').disabled=bet<=0;
  $('playBtns').hidden=phase!=='playing';
  $('insuranceBtns').hidden=phase!=='insurance';
  if(phase==='playing'&&hands[active]){
    var h=hands[active];
    $('hitBtn').disabled=busy; $('standBtn').disabled=busy;
    $('doubleBtn').disabled=busy||h.cards.length!==2||balance<h.bet;
    $('splitBtn').disabled=busy||!S.canSplit(h.cards)||hands.length>=4||balance<h.bet||h.splitAces;
    $('surrenderBtn').disabled=busy||h.cards.length!==2||hands.length>1||h.fromSplit;
  }
}
function coinShower(n){
  var layer=$('coinLayer');
  for(var i=0;i<Math.min(26,6+n);i++){ var c=document.createElement('div'); c.className='flyCoin';
    c.style.left=(300+Math.random()*320)+'px'; c.style.bottom=(30+Math.random()*50)+'px';
    c.style.animationDelay=(Math.random()*.35)+'s'; layer.appendChild(c);
    setTimeout(function(el){el.remove()},1800,c); }
}
document.querySelectorAll('.chip').forEach(function(ch){
  ch.addEventListener('click',function(){ var v=+ch.dataset.chip;
    if(balance<bet+v){ banner('Not enough balance — tap + to refill!'); return; }
    bet+=v; beep(880,.07); render(); });
});
$('clearBtn').addEventListener('click',function(){ bet=0; render(); });
$('refillBtn').addEventListener('click',function(){ balance+=1000; beep(1200,.12); banner('Refilled +1,000 coins!'); render(); });
$('dealBtn').addEventListener('click',deal);
function deal(){
  if(bet<=0||bet>balance) return;
  balance-=bet; lastWin=0; insuranceBet=0; active=0; roundRecorded=false; ccSync();
  /* outcome bias: resample the initial deal toward/away from a strong player hand */
  roundForce=ccForce(0.42);
  for(var tries=0;;tries++){
    hands=[{cards:[draw(),draw()],bet:bet,fromSplit:false,splitAces:false,result:''}];
    dealer=[draw(),draw()];
    if(roundForce===null||tries>=60) break;
    var pt=S.handValue(hands[0].cards).total, up=S.cardValue(dealer[0].rank);
    var fav=(S.isBlackjack(hands[0].cards)&&!S.isBlackjack(dealer))||(!S.isBlackjack(dealer)&&pt>=19&&up<=6);
    var unfav=S.isBlackjack(dealer)||(pt<=16&&up>=10);
    if(roundForce?fav:unfav) break;
  }
  phase='playing'; beep(660,.09); render(false);
  var playerBJ=S.isBlackjack(hands[0].cards), dealerBJ=S.isBlackjack(dealer);
  if(dealer[0].rank==='A'&&!playerBJ&&balance>=Math.floor(bet/2)&&bet>=2){
    phase='insurance'; $('insAmt').textContent=fmt(Math.floor(bet/2));
    banner('Dealer shows Ace — insurance?'); render(false); return;
  }
  afterInsurance(playerBJ,dealerBJ);
}
function afterInsurance(playerBJ,dealerBJ){
  if(dealerBJ||playerBJ){ finishRound(); return; }
  banner('Your move — hit or stand?'); render(false);
}
$('insYes').addEventListener('click',function(){
  insuranceBet=Math.floor(bet/2); balance-=insuranceBet; phase='playing';
  afterInsurance(S.isBlackjack(hands[0].cards),S.isBlackjack(dealer));
});
$('insNo').addEventListener('click',function(){ phase='playing';
  afterInsurance(S.isBlackjack(hands[0].cards),S.isBlackjack(dealer)); });
function nextHand(){
  active++;
  while(active<hands.length&&hands[active].done) active++;
  if(active>=hands.length){ dealerTurn(); return; }
  var h=hands[active];
  if(h.cards.length===1){ h.cards.push(draw()); beep(660,.08); }
  if(h.splitAces||S.handValue(h.cards).total>=21){ h.done=true; render(false); setTimeout(nextHand,420); return; }
  banner('Hand '+(active+1)+' — your move!'); render(false);
}
function endHand(){ hands[active].done=true; render(false); setTimeout(nextHand,380); }
$('hitBtn').addEventListener('click',function(){ var h=hands[active]; h.cards.push(draw()); beep(740,.08);
  var v=S.handValue(h.cards); render(false);
  if(v.bust){ h.result='BUST'; banner('Bust! '+v.total); beep(220,.25); endHand(); }
  else if(v.total===21){ banner('21!'); endHand(); } });
$('standBtn').addEventListener('click',function(){ beep(520,.08); endHand(); });
$('doubleBtn').addEventListener('click',function(){ var h=hands[active];
  balance-=h.bet; h.bet*=2; h.cards.push(draw()); beep(980,.1);
  var v=S.handValue(h.cards); if(v.bust)h.result='BUST';
  banner('Double! You have '+v.total); render(false); endHand(); });
$('splitBtn').addEventListener('click',function(){ var h=hands[active];
  balance-=h.bet;
  var aces=h.cards[0].rank==='A';
  var nh={cards:[h.cards.pop()],bet:h.bet,fromSplit:true,splitAces:aces,result:''};
  h.fromSplit=true; h.splitAces=aces;
  hands.splice(active+1,0,nh);
  h.cards.push(draw()); beep(860,.09); render(false);
  if(aces||S.handValue(h.cards).total>=21){ h.done=true; setTimeout(nextHand,450); }
  else banner('Split! Play hand '+(active+1)); });
$('surrenderBtn').addEventListener('click',function(){ var h=hands[active];
  h.surrendered=true; h.result='SURRENDER'; banner('Surrendered — half back.'); endHand(); });
function drawDealer(){
  /* bias dealer draws: bust card when forcing a win, made hand when forcing a loss */
  if(roundForce!==null){
    var total=S.handValue(dealer).total;
    for(var i=0;i<shoe.length;i++){
      var v=S.cardValue(shoe[i].rank), nt=total+v; if(shoe[i].rank==='A'&&nt>21) nt-=10;
      if(roundForce?nt>21:(nt>=19&&nt<=21)) return shoe.splice(i,1)[0];
    }
  }
  return draw();
}
function dealerTurn(){
  phase='dealer'; render(true);
  var anyLive=hands.some(function(h){ return !h.surrendered&&!S.handValue(h.cards).bust; });
  function step(){
    if(anyLive&&S.dealerShouldHit(dealer)){ dealer.push(drawDealer()); beep(600,.08); render(true); setTimeout(step,520); }
    else finishRound();
  }
  setTimeout(step,520);
}
function finishRound(){
  phase='done';
  var credit=0, notes=[];
  hands.forEach(function(h){
    var r=S.settleHand(h.cards,dealer,h.bet,{fromSplit:h.fromSplit,surrendered:h.surrendered});
    credit+=r.credit;
    h.result={blackjack:'BLACKJACK!',win:'WIN','dealer-bust':'WIN',push:'PUSH',bust:'BUST',lose:'LOSE',
      'dealer-blackjack':'DEALER BJ',surrender:'SURRENDER'}[r.outcome]||r.outcome;
    notes.push(h.result);
  });
  var ins=S.insuranceCredit(dealer,insuranceBet); credit+=ins;
  var staked=hands.reduce(function(a,h){return a+h.bet},0)+insuranceBet;
  if(credit>staked) credit=ccAdjust(credit,staked);
  balance+=credit; lastWin=credit;
  if(!roundRecorded){ roundRecorded=true; ccRecord(staked,credit); }
  var profit=credit-staked;
  var msg;
  if(notes.indexOf('BLACKJACK!')>=0) msg='BLACKJACK! You win '+fmt(profit)+'!';
  else if(profit>0) msg='You win '+fmt(profit)+'!';
  else if(profit===0) msg='Push — bet returned.';
  else msg='Dealer wins. Deal again?';
  if(ins>0) msg+=' Insurance paid '+fmt(ins-insuranceBet)+' profit.';
  banner(msg,profit>0);
  if(profit>0){ coinShower(Math.min(20,profit/25)); beep(1046,.14); setTimeout(function(){beep(1318,.16)},130); }
  else beep(330,.18);
  phase='betting'; bet=0; render(true);
  /* keep finished cards visible until next chip/deal */
  phase='done'; updateButtons();
  $('clearBtn').hidden=true; $('dealBtn').hidden=false; $('dealBtn').textContent='DEAL AGAIN';
  $('dealBtn').disabled=true;
  document.querySelectorAll('.chip').forEach(function(ch){ ch.disabled=false; });
}
/* chip click after a finished round returns to betting */
document.querySelectorAll('.chip').forEach(function(ch){
  ch.addEventListener('click',function(){ if(phase==='done'){ phase='betting'; dealer=[]; hands=[]; lastWin=0;
    $('dealBtn').textContent='DEAL'; banner('Place your chips and DEAL!'); render(); } });
});
$('homeBtn').addEventListener('click',function(){ window.GamePackageAdapter.exitToLobby(window); });
$('infoBtn').addEventListener('click',function(){ $('helpModal').hidden=false; });
$('helpClose').addEventListener('click',function(){ $('helpModal').hidden=true; });
$('soundBtn').addEventListener('click',function(){ sound=!sound; $('soundBtn').classList.toggle('off',!sound); });
/* sparkles */
var sp=$('sparkles');
for(var i=0;i<36;i++){ var s=document.createElement('div'); s.className='spark';
  var sz=2+Math.random()*3; s.style.cssText='left:'+(Math.random()*100)+'%;top:'+(Math.random()*70)+'%;width:'+sz+'px;height:'+sz+'px;animation-delay:'+(Math.random()*2.4)+'s';
  sp.appendChild(s); }
render();
})();
