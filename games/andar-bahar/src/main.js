'use strict';
(function(){
const S = window.AndarBaharState;
  var CC=window.CasiControl||null, CID='andar-bahar';
  function ccSync(){ if(CC) CC.syncBalance(g.balance); }
  function ccAdjust(amt,bet){ return CC?CC.adjustPayout(amt,bet,CID):amt; }
  function ccRecord(bet,paid){ if(CC) CC.recordRound(CID,bet,paid); }
  function ccForce(p){ if(!CC) return null; var f=CC.shouldForceWin(CID); if(f!==null) return f;
    var b=CC.biasProbability(p,CID); return b!==p ? Math.random()<b : null; }
  if(CC) CC.markIntegrated(CID);
const g = S.createGame(CC?CC.initialBalance(5000):5000);
const $ = id => document.getElementById(id);
const SUIT = {spades:'♠', hearts:'♥', diamonds:'♦', clubs:'♣'};
let timer = null, turbo = false, sound = true, audio = null;
const fmt = n => Math.round(n).toLocaleString('en-US');

function beep(f, d){ if(!sound) return; try{
  audio = audio || new (window.AudioContext||window.webkitAudioContext)();
  const o = audio.createOscillator(), gn = audio.createGain();
  o.frequency.value = f; o.type = 'triangle'; gn.gain.setValueAtTime(.12, audio.currentTime);
  gn.gain.exponentialRampToValueAtTime(.001, audio.currentTime + (d||.12));
  o.connect(gn).connect(audio.destination); o.start(); o.stop(audio.currentTime + (d||.12));
}catch(e){} }

function cardEl(card, match){
  const d = document.createElement('div');
  d.className = 'card' + ((card.suit==='hearts'||card.suit==='diamonds') ? ' red' : '') + (match ? ' match' : '');
  d.innerHTML = '<span class="rank">' + S.RANKS[card.rank-1] + '</span><span class="suit">' + SUIT[card.suit] + '</span>';
  return d;
}
function render(){
  $('balance').textContent = fmt(g.balance); ccSync();
  $('win').textContent = fmt(g.win);
  $('bet').textContent = fmt(S.betOf(g));
  document.querySelectorAll('.stakeVal').forEach(e=>e.textContent=fmt(S.sideStakeOf(g)));
  $('andarBtn').classList.toggle('sel', g.side==='andar');
  $('baharBtn').classList.toggle('sel', g.side==='bahar');
  $('firstBtn').classList.toggle('on', g.sideFirst);
  $('quickBtn').classList.toggle('on', g.sideQuick);
  $('speedBtn').classList.toggle('on', turbo);
  const dealing = g.phase==='dealing';
  ['dealBtn','andarBtn','baharBtn','firstBtn','quickBtn','betMinus','betPlus'].forEach(id => $(id).disabled = dealing);
  const ac=g.dealt.filter(d=>d.side==='andar').length, bc=g.dealt.filter(d=>d.side==='bahar').length;
  $('andarPile').className='pile'+(ac>14?' denser':ac>8?' dense':'');
  $('baharPile').className='pile'+(bc>14?' denser':bc>8?' dense':'');
  $('andarCount').textContent = g.dealt.filter(d=>d.side==='andar').length + ' cards';
  $('baharCount').textContent = g.dealt.filter(d=>d.side==='bahar').length + ' cards';
  $('andarPanel').classList.toggle('winner', g.phase==='done' && g.winner==='andar');
  $('baharPanel').classList.toggle('winner', g.phase==='done' && g.winner==='bahar');
  $('history').innerHTML = g.history.map(h =>
    '<span class="histDot ' + (h==='andar'?'a':'b') + '">' + (h==='andar'?'A':'B') + '</span>').join('');
}
function setMsg(t){ $('message').textContent = t; }

function deal(){
  if(g.phase==='dealing') return;
  $('winBanner').hidden = true;
  if(g.balance < S.totalStakeOf(g)){ g.balance += 5000; setMsg('Free refill! +5,000 coins'); ccSync(); }
  const roundStake = S.totalStakeOf(g);
  /* outcome bias: resample the deck until profit/no-profit matches the controller */
  const force = ccForce(g.side==='andar' ? S.P_ANDAR : S.P_BAHAR);
  let deck = null;
  if(force !== null){
    const simWin = d => { const c=d.slice(), j=c.pop(); let n=0;
      while(c.length){ const card=c.pop(); n++;
        if(card.rank===j.rank){ const side=n%2===1?'andar':'bahar'; let w=0;
          if(g.side===side) w+=Math.round(S.betOf(g)*S.PAY[side]);
          if(g.sideFirst&&n===1) w+=Math.round(S.sideStakeOf(g)*S.PAY.first);
          if(g.sideQuick&&n<=5) w+=Math.round(S.sideStakeOf(g)*S.PAY.quick);
          return w; } }
      return 0; };
    for(let tries=0;tries<600;tries++){ deck=S.shuffle(S.buildDeck());
      if((simWin(deck)>roundStake)===force) break; }
  }
  const r = S.startRound(g, null, deck || undefined);
  if(r.error){ setMsg('Not enough coins for that bet!'); beep(160,.2); render(); return; }
  $('andarPile').innerHTML = ''; $('baharPile').innerHTML = '';
  const jc = $('jokerCard'); jc.className = 'card' + ((r.joker.suit==='hearts'||r.joker.suit==='diamonds')?' red':'');
  jc.innerHTML = '<span class="rank">' + S.RANKS[r.joker.rank-1] + '</span><span class="suit">' + SUIT[r.joker.suit] + '</span>';
  setMsg('Joker is ' + S.RANKS[r.joker.rank-1] + '! First card to ANDAR…');
  beep(660,.1); render();
  const step = () => {
    const d = S.dealNext(g);
    if(d.error){ render(); return; }
    $(d.side==='andar' ? 'andarPile' : 'baharPile').appendChild(cardEl(d.card, d.match));
    beep(d.match ? 990 : (d.side==='andar' ? 520 : 440), d.match ? .35 : .07);
    if(!d.done){
      setMsg((d.side==='andar'?'Andar':'Bahar') + ' gets ' + S.RANKS[d.card.rank-1] + SUIT[d.card.suit] +
        ' — hunting ' + S.RANKS[g.joker.rank-1] + '…');
      render(); timer = setTimeout(step, turbo ? 130 : 460);
    } else {
      if(g.win>0){ const adj=ccAdjust(g.win,roundStake); g.balance+=adj-g.win; g.win=adj; }
      ccRecord(roundStake,g.win);
      const won = g.win > 0;
      setMsg(d.winner.toUpperCase() + ' matches in ' + d.cards + ' cards!' + (won ? ' You win ' + fmt(g.win) + '!' : ''));
      $('winTitle').textContent = d.winner.toUpperCase() + ' WINS!';
      $('winAmtVal').textContent = fmt(g.win);
      $('winSub').textContent = won ? ('matched ' + S.RANKS[g.joker.rank-1] + ' on card ' + d.cards) : 'better luck next deal';
      $('winBanner').hidden = false;
      if(won){ beep(880,.18); setTimeout(()=>beep(1174,.25),140); }
      render();
      setTimeout(()=>{ $('winBanner').hidden = true; }, 2600);
    }
  };
  timer = setTimeout(step, turbo ? 220 : 650);
}

$('dealBtn').onclick = deal;
$('andarBtn').onclick = () => { g.side='andar'; beep(520,.06); render(); };
$('baharBtn').onclick = () => { g.side='bahar'; beep(440,.06); render(); };
$('firstBtn').onclick = () => { g.sideFirst=!g.sideFirst; beep(700,.06); render(); };
$('quickBtn').onclick = () => { g.sideQuick=!g.sideQuick; beep(700,.06); render(); };
$('betMinus').onclick = () => { g.betIndex=Math.max(0,g.betIndex-1); render(); };
$('betPlus').onclick = () => { g.betIndex=Math.min(S.BETS.length-1,g.betIndex+1); render(); };
$('speedBtn').onclick = () => { turbo=!turbo; render(); };
$('soundBtn').onclick = () => { sound=!sound; $('soundBtn').textContent = sound?'♪':'✕'; };
$('helpBtn').onclick = () => { $('help').hidden=false; };
$('closeHelp').onclick = () => { $('help').hidden=true; };
render();
})();
