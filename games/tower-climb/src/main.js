'use strict';
(function(){
  var S = window.TowerClimbState, G = window.TowerClimbGame;
  var $ = function(id){ return document.getElementById(id); };
  var CC=window.CasiControl||null, CID='tower-climb';
  function ccSync(){ if(CC) CC.syncBalance(session.balance); }
  function ccAdjust(amt,bet){ return CC?CC.adjustPayout(amt,bet,CID):amt; }
  function ccRecord(bet,paid){ if(CC) CC.recordRound(CID,bet,paid); }
  function ccForce(p){ if(!CC) return null; var f=CC.shouldForceWin(CID); if(f!==null) return f;
    var b=CC.biasProbability(p,CID); return b!==p ? Math.random()<b : null; }
  if(CC) CC.markIntegrated(CID);
  var session = G.createSession({balance:CC?CC.initialBalance(1000):1000});
  var roundForce=null, roundBet=0, roundRecorded=true;
  var soundOn = true, audio = null, busy = false;
  function fmt(n){ return Math.round(n).toLocaleString('en-US'); }
  function fmtMult(m){ return (m >= 100 ? m.toFixed(1) : m.toFixed(2)) + 'x'; }
  function beep(freq, dur, type, gain){
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(gain || .12, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + (dur || .15));
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + (dur || .15));
    } catch(e){}
  }
  function banner(t){ $('bannerText').textContent = t; }
  function climbing(){ return session.run && session.run.status === 'climbing'; }

  function renderTower(){
    var m = S.modeOf(session.mode), run = session.run, tower = $('tower');
    tower.innerHTML = '';
    for (var f = S.FLOORS - 1; f >= 0; f--){
      var row = document.createElement('div');
      row.className = 'floor';
      var isCurrent = climbing() && run.cleared === f;
      var isDone = run && run.cleared > f;
      if (isCurrent) row.className += ' current';
      if (isDone) row.className += ' done';
      var num = document.createElement('span');
      num.className = 'floorNum carved'; num.textContent = (f + 1);
      row.appendChild(num);
      for (var t = 0; t < m.tiles; t++){
        var tile = document.createElement('button');
        tile.className = 'tile'; tile.dataset.floor = f; tile.dataset.tile = t;
        tile.setAttribute('aria-label', 'Floor ' + (f+1) + ' tile ' + (t+1));
        var icon = document.createElement('span'); icon.className = 'tIcon keyIcon';
        var picked = run && run.picks[f] === t;
        var isTrap = run && run.traps[f].indexOf(t) !== -1;
        var finished = run && !climbing();
        if (picked && isTrap){ tile.className += ' trapHit'; icon.className = 'tIcon'; }
        else if (picked){ tile.className += ' safe'; icon.className = 'tIcon'; }
        else if (finished && isTrap){ tile.className += ' trapShow'; icon.className = 'tIcon'; }
        else if (finished || isDone){ tile.className += ' dim'; }
        tile.appendChild(icon);
        if (isCurrent){
          (function(tileIdx){ tile.addEventListener('click', function(){ onPick(tileIdx); }); })(t);
        }
        row.appendChild(tile);
      }
      tower.appendChild(row);
    }
  }
  function renderLadder(){
    var run = session.run, cleared = run ? run.cleared : 0, lad = $('ladder');
    lad.innerHTML = '';
    for (var f = S.FLOORS; f >= 1; f--){
      var rung = document.createElement('div');
      rung.className = 'rung carved' + (f === cleared + 1 && climbing() ? ' next' : '') + (f <= cleared ? ' done' : '');
      rung.innerHTML = '<span class="rFloor">FLOOR ' + f + '</span><span>' + fmtMult(S.multiplier(session.mode, f)) + '</span>';
      lad.appendChild(rung);
    }
    $('topPrize').textContent = 'TOP ' + fmtMult(S.multiplier(session.mode, S.FLOORS)) +
      ' · ' + fmt(G.betOf(session) * S.multiplier(session.mode, S.FLOORS));
  }
  function render(){
    $('balanceVal').textContent = fmt(session.balance); ccSync();
    $('betVal').textContent = fmt(G.betOf(session));
    $('winVal').textContent = fmt(session.lastWin);
    document.querySelectorAll('.modeBtn').forEach(function(b){
      b.classList.toggle('sel', b.dataset.mode === session.mode);
      b.disabled = climbing();
    });
    $('betMinus').disabled = climbing(); $('betPlus').disabled = climbing();
    var btn = $('actionBtn'), label = $('actionLabel'), sub = $('actionSub');
    if (climbing() && session.run.cleared >= 1){
      btn.className = 'cash'; btn.disabled = busy;
      var pay = ccAdjust(S.payoutFor(session.run.bet, session.mode, session.run.cleared), session.run.bet);
      label.textContent = 'CASH OUT';
      sub.textContent = fmtMult(S.multiplier(session.mode, session.run.cleared)) + ' · ' + fmt(pay);
    } else if (climbing()){
      btn.className = ''; btn.disabled = true;
      label.textContent = 'PICK A TILE!'; sub.textContent = 'FLOOR 1 OF 8';
    } else {
      btn.className = ''; btn.disabled = busy || session.balance < G.betOf(session);
      label.textContent = 'START CLIMB';
      sub.textContent = session.balance < G.betOf(session) ? 'TAP BALANCE TO REFILL' : 'BET ' + fmt(G.betOf(session));
    }
    renderTower(); renderLadder();
  }
  function flyCoins(){
    var stage = $('stage');
    for (var i = 0; i < 16; i++){
      var c = document.createElement('span'); c.className = 'flyCoin';
      c.style.left = (430 + Math.random() * 60) + 'px';
      c.style.top = (170 + Math.random() * 40) + 'px';
      c.style.setProperty('--dx', (Math.random() * 420 - 330) + 'px');
      c.style.setProperty('--dy', (-120 - Math.random() * 160) + 'px');
      stage.appendChild(c);
      (function(el){ setTimeout(function(){ el.remove(); }, 1050); })(c);
    }
  }
  function showWin(title, amount){
    $('winBannerTitle').textContent = title;
    $('winBannerVal').textContent = fmt(amount);
    $('winBanner').hidden = false; flyCoins();
    setTimeout(function(){ $('winBanner').hidden = true; }, 2200);
  }
  function onPick(tile){
    if (busy || !climbing()) return;
    busy = true;
    /* outcome bias: move this floor's trap off/onto the picked tile */
    var run=session.run, m=S.modeOf(session.mode);
    var f=(run.cleared===0)?roundForce:null;
    if(f===null&&CC){ var p=(m.tiles-m.traps)/m.tiles, bp=CC.biasProbability(p,CID);
      if(bp!==p) f=Math.random()<bp; }
    if(f!==null){ var traps=run.traps[run.cleared];
      if(f&&traps.indexOf(tile)>=0){ for(var t=0;t<m.tiles;t++)
        if(t!==tile&&traps.indexOf(t)<0){ traps[traps.indexOf(tile)]=t; break; } }
      if(!f&&traps.indexOf(tile)<0) traps[0]=tile; }
    var r = G.pickTile(session, tile);
    if (!r.safe){
      if(!roundRecorded){ roundRecorded=true; ccRecord(roundBet,0); }
      beep(120, .45, 'sawtooth', .16);
      banner('TRAP! THE TOWER CLAIMS YOUR BET.');
      busy = false; render(); return;
    }
    beep(520 + r.cleared * 90, .16, 'triangle', .14);
    if (r.status === 'topped'){
      beep(880, .3, 'triangle', .15); setTimeout(function(){ beep(1320, .4, 'triangle', .15); }, 160);
      banner('TOP FLOOR! TREASURE IS YOURS!');
      var adj=ccAdjust(r.payout,roundBet); session.balance+=adj-r.payout; session.lastWin=adj;
      if(!roundRecorded){ roundRecorded=true; ccRecord(roundBet,adj); }
      showWin('TOWER CONQUERED!', adj);
    } else {
      banner('SAFE! FLOOR ' + (r.cleared + 1) + ' — OR CASH OUT ' + fmt(ccAdjust(r.payout,roundBet)) + '?');
    }
    busy = false; render();
  }
  $('actionBtn').addEventListener('click', function(){
    if (busy) return;
    if (climbing()){
      if (session.run.cleared < 1) return;
      var pay = G.cashOut(session);
      var adj = ccAdjust(pay,roundBet); session.balance+=adj-pay; session.lastWin=adj;
      if(!roundRecorded){ roundRecorded=true; ccRecord(roundBet,adj); }
      beep(990, .3, 'triangle', .15);
      banner('CASHED OUT ON FLOOR ' + session.run.cleared + '!');
      showWin('CASHED OUT!', adj); render();
    } else {
      roundBet = G.betOf(session);
      try { G.start(session); } catch(e){ banner('NOT ENOUGH COINS — TAP BALANCE TO REFILL!'); return; }
      roundForce = CC?CC.shouldForceWin(CID):null; roundRecorded=false; ccSync();
      beep(440, .15, 'triangle', .12);
      banner('FLOOR 1 — PICK A SAFE TILE!');
      render();
    }
  });
  $('betMinus').addEventListener('click', function(){ G.setBet(session, -1); beep(330,.08); render(); });
  $('betPlus').addEventListener('click', function(){ G.setBet(session, 1); beep(390,.08); render(); });
  document.querySelectorAll('.modeBtn').forEach(function(b){
    b.addEventListener('click', function(){ G.setMode(session, b.dataset.mode); beep(360,.08); render(); });
  });
  $('balancePlaque').addEventListener('click', function(){
    var before = session.balance;
    if(session.balance < G.betOf(session)) session.balance += 1000; else G.refill(session, 1000);
    if (session.balance > before){ banner('+1,000 COINS — CLIMB AGAIN!'); beep(760,.2,'triangle',.13); }
    render();
  });
  $('soundBtn').addEventListener('click', function(){
    soundOn = !soundOn; $('soundBtn').classList.toggle('muted', !soundOn);
    if (soundOn) beep(660,.1);
  });
  function renderOdds(){
    var html = '';
    Object.keys(S.MODES).forEach(function(id){
      var m = S.MODES[id];
      html += '<div class="oddsRow"><span>' + m.label + ' · ' + m.tiles + ' tiles, ' + m.traps +
        (m.traps > 1 ? ' traps' : ' trap') + '</span><b>TOP ' + fmtMult(S.multiplier(id, S.FLOORS)) + '</b></div>';
    });
    $('oddsTable').innerHTML = html;
  }
  $('infoBtn').addEventListener('click', function(){ renderOdds(); $('helpModal').hidden = false; });
  document.querySelectorAll('[data-close]').forEach(function(b){
    b.addEventListener('click', function(){ $(b.dataset.close).hidden = true; });
  });
  /* ambient sparks */
  var sparks = $('sparks');
  for (var i = 0; i < 26; i++){
    var s = document.createElement('i');
    var size = 2 + Math.random() * 3.5;
    s.style.width = s.style.height = size + 'px';
    s.style.left = Math.random() * 100 + '%';
    s.style.bottom = Math.random() * 30 + '%';
    s.style.animationDuration = (3.5 + Math.random() * 4) + 's';
    s.style.animationDelay = (Math.random() * 5) + 's';
    sparks.appendChild(s);
  }
  render();
})();
