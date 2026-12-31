'use strict';
(function () {
  var S = window.DragonTigerState;
  var CC=window.CasiControl||null, CID='dragon-tiger';
  function ccSync(){ if(CC) CC.syncBalance(balance); }
  function ccAdjust(amt,bet){ return CC?CC.adjustPayout(amt,bet,CID):amt; }
  function ccRecord(bet,paid){ if(CC) CC.recordRound(CID,bet,paid); }
  function ccForce(p){ if(!CC) return null; var f=CC.shouldForceWin(CID); if(f!==null) return f;
    var b=CC.biasProbability(p,CID); return b!==p ? Math.random()<b : null; }
  if(CC) CC.markIntegrated(CID);
  var balance = CC?CC.initialBalance(1000):1000, win = 0, chip = 25, busy = false, sound = true;
  var bets = { dragon: 0, tie: 0, tiger: 0 };
  var lastBets = { dragon: 0, tie: 0, tiger: 0 };
  var history = [];
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var actx = null;
  function blip(f, t) {
    if (!sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = f; o.type = 'triangle';
      g.gain.setValueAtTime(0.12, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + (t || 0.15));
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + (t || 0.15));
    } catch (e) {}
  }
  function render() {
    $('balance').textContent = fmt(balance); ccSync();
    $('win').textContent = fmt(win);
    $('betDragon').textContent = fmt(bets.dragon);
    $('betTie').textContent = fmt(bets.tie);
    $('betTiger').textContent = fmt(bets.tiger);
    document.querySelectorAll('.spot').forEach(function (el) {
      el.classList.toggle('hasBet', bets[el.dataset.spot] > 0);
    });
    var h = $('history'); h.innerHTML = '';
    history.slice(-14).forEach(function (r) {
      var i = document.createElement('i');
      i.className = 'h-' + r; i.textContent = r === 'dragon' ? 'D' : r === 'tiger' ? 'T' : '=';
      h.appendChild(i);
    });
  }
  function message(t) { $('message').textContent = t; }
  var chipsEl = $('chips');
  [10, 25, 50, 100, 500].forEach(function (v) {
    var b = document.createElement('button');
    b.className = 'chip c' + v + (v === chip ? ' sel' : '');
    b.textContent = v; b.setAttribute('aria-label', 'Chip ' + v);
    b.onclick = function () {
      chip = v; blip(700, 0.08);
      chipsEl.querySelectorAll('.chip').forEach(function (c) { c.classList.remove('sel'); });
      b.classList.add('sel');
    };
    chipsEl.appendChild(b);
  });
  document.querySelectorAll('.spot').forEach(function (el) {
    el.onclick = function () {
      if (busy) return;
      if (balance < chip) { message('Not enough coins — tap + to refill!'); blip(180, 0.2); return; }
      balance -= chip; bets[el.dataset.spot] += chip; win = 0;
      blip(520, 0.09); render();
    };
  });
  $('clearBtn').onclick = function () {
    if (busy) return;
    balance += bets.dragon + bets.tie + bets.tiger;
    bets = { dragon: 0, tie: 0, tiger: 0 }; blip(340, 0.1); render();
  };
  $('rebetBtn').onclick = function () {
    if (busy) return;
    var total = lastBets.dragon + lastBets.tie + lastBets.tiger;
    if (!total) { message('No last bet yet — place a bet!'); return; }
    if (balance < total) { message('Not enough coins — tap + to refill!'); return; }
    balance += bets.dragon + bets.tie + bets.tiger - total;
    bets = { dragon: lastBets.dragon, tie: lastBets.tie, tiger: lastBets.tiger };
    blip(520, 0.09); render();
  };
  $('refillBtn').onclick = function () { balance += 1000; blip(880, 0.15); message('+1,000 coins!'); render(); };
  function face(el, card, wmVar) {
    var f = el.querySelector('.cardFace');
    f.className = 'cardFace ' + (card.red ? 'red' : 'black');
    f.innerHTML = '<div class="corner tl">' + card.label + '<br>' + card.suit + '</div>' +
      '<div class="bigSuit">' + card.suit + '</div>' +
      '<div class="wm" style="background-image:var(' + wmVar + ')"></div>' +
      '<div class="corner br">' + card.label + '<br>' + card.suit + '</div>';
  }
  function coinShower() {
    var box = $('coins');
    for (var i = 0; i < 26; i++) {
      var c = document.createElement('i');
      c.style.left = (8 + Math.random() * 84) + '%';
      c.style.top = (-40 - Math.random() * 120) + 'px';
      c.style.animationDelay = (Math.random() * 0.45) + 's';
      box.appendChild(c);
      (function (el) { setTimeout(function () { el.remove(); }, 2400); })(c);
    }
  }
  $('dealBtn').onclick = function () {
    if (busy) return;
    var staked = bets.dragon + bets.tie + bets.tiger;
    if (!staked) { message('PLACE A BET FIRST!'); blip(180, 0.2); return; }
    busy = true; $('dealBtn').disabled = true; win = 0;
    lastBets = { dragon: bets.dragon, tie: bets.tie, tiger: bets.tiger };
    document.querySelectorAll('.side,.spot').forEach(function (e) { e.classList.remove('winner', 'won'); });
    $('winBanner').classList.add('hidden');
    var dEl = $('dragonCard'), tEl = $('tigerCard');
    dEl.classList.remove('flipped'); tEl.classList.remove('flipped');
    message('Dealing…'); blip(440, 0.12); render();
    /* outcome bias: resample cards until profit/no-profit matches the controller */
    var pWin=0; [['dragon',6/13],['tiger',6/13],['tie',1/13]].forEach(function(rp){
      if(S.settle(bets,rp[0]).total>staked) pWin+=rp[1]; });
    var force=ccForce(pWin), round;
    for(var tries=0;;tries++){ round=S.playRound(bets);
      if(force===null||tries>=300||(round.profit>0)===force) break; }
    setTimeout(function () {
      face(dEl, round.dragon, '--dragon'); dEl.classList.add('flipped'); blip(660, 0.12);
    }, 420);
    setTimeout(function () {
      face(tEl, round.tiger, '--tiger'); tEl.classList.add('flipped'); blip(660, 0.12);
    }, 900);
    setTimeout(function () {
      history.push(round.result);
      var paid = round.totalReturn>0?ccAdjust(round.totalReturn,staked):0;
      balance += paid; win = paid; ccRecord(staked,paid);
      var names = { dragon: 'DRAGON WINS!', tiger: 'TIGER WINS!', tie: 'TIE! 11 : 1' };
      if (round.result !== 'tie') {
        document.querySelector('.' + round.result + 'Side').classList.add('winner');
      }
      document.querySelectorAll('.spot').forEach(function (el) {
        if (round.per[el.dataset.spot] > bets[el.dataset.spot]) el.classList.add('won');
      });
      if (paid > staked) {
        $('wbTitle').textContent = names[round.result];
        $('wbAmount').textContent = fmt(paid);
        setTimeout(function () { $('winBanner').classList.remove('hidden'); coinShower(); }, 650);
        blip(880, 0.25); setTimeout(function () { blip(1174, 0.3); }, 160);
        setTimeout(function () { $('winBanner').classList.add('hidden'); }, 3300);
      } else if (paid > 0) {
        message('Tie — half your Dragon/Tiger bet back.');
        blip(520, 0.18);
      } else {
        message(names[round.result] + ' Better luck next deal!');
        blip(220, 0.25);
      }
      if (paid > staked) message(names[round.result]);
      bets = { dragon: 0, tie: 0, tiger: 0 };
      busy = false; $('dealBtn').disabled = false; render();
    }, 1500);
  };
  $('homeBtn').onclick = function () { window.GamePackageAdapter.exitToLobby(window); };
  $('infoBtn').onclick = function () { $('help').classList.remove('hidden'); blip(700, 0.08); };
  $('closeHelp').onclick = function () { $('help').classList.add('hidden'); };
  $('soundBtn').onclick = function () {
    sound = !sound; $('soundBtn').textContent = sound ? '♪' : '✕';
    if (sound) blip(700, 0.08);
  };
  render();
})();
