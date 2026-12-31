'use strict';
(function () {
  var K = window.KenoGold;
  var CC=window.CasiControl||null, CID='keno-gold';
  function ccSync(){ if(CC) CC.syncBalance(balance); }
  function ccAdjust(amt,bet){ return CC?CC.adjustPayout(amt,bet,CID):amt; }
  function ccRecord(bet,paid){ if(CC) CC.recordRound(CID,bet,paid); }
  function ccForce(p){ if(!CC) return null; var f=CC.shouldForceWin(CID); if(f!==null) return f;
    var b=CC.biasProbability(p,CID); return b!==p ? Math.random()<b : null; }
  if(CC) CC.markIntegrated(CID);
  var balance = CC?CC.initialBalance(1000):1000, betIdx = 1, picks = new Set(), drawnSet = new Set(), hitSet = new Set();
  var drawing = false, soundOn = true, lastWin = 0, audioCtx = null;
  var $ = function (id) { return document.getElementById(id); };
  var board = $('board'), cells = {};
  function fmt(n) { return n.toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function bet() { return K.BETS[betIdx]; }
  function beep(freq, dur, type) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) { /* sound is decorative */ }
  }
  for (var n = 1; n <= 80; n++) {
    var b = document.createElement('button');
    b.className = 'cell'; b.textContent = n; b.dataset.n = n;
    b.setAttribute('aria-label', 'Number ' + n);
    (function (num) { b.addEventListener('click', function () { togglePick(num); }); })(n);
    board.appendChild(b); cells[n] = b;
  }
  function togglePick(num) {
    if (drawing) return;
    clearDraw();
    if (picks.has(num)) picks.delete(num);
    else if (picks.size >= 10) { setMessage('Max 10 picks, champ!'); beep(160, 0.15, 'square'); return; }
    else picks.add(num);
    beep(picks.has(num) ? 660 : 330, 0.09);
    render();
  }
  function clearDraw() { drawnSet.clear(); hitSet.clear(); $('lastBall').textContent = '?'; }
  function setMessage(t) { $('message').textContent = t; }
  function renderPay() {
    var count = picks.size;
    $('payPicks').textContent = count === 0 ? 'PICK NUMBERS' : count + (count === 1 ? ' PICK' : ' PICKS');
    var rows = '';
    if (count === 0) rows = '<span class="payRow">Tap balls to see pays</span>';
    else {
      var row = K.PAYTABLE[count];
      Object.keys(row).sort(function (a, b) { return a - b; }).forEach(function (h) {
        var live = hitSet.size === Number(h) && drawnSet.size === 20 ? ' live' : '';
        rows += '<span class="payRow' + live + '">' + h + ' hits <b>×' + row[h] + '</b></span>';
      });
    }
    $('payRows').innerHTML = rows;
  }
  function render() {
    $('balance').textContent = fmt(balance); ccSync();
    $('win').textContent = fmt(lastWin);
    $('bet').textContent = fmt(bet());
    $('pickInfo').textContent = picks.size === 0 ? 'PICK UP TO 10 NUMBERS'
      : picks.size + ' PICKED · ' + (10 - picks.size) + ' LEFT';
    for (var i = 1; i <= 80; i++) {
      var c = cells[i], cls = 'cell';
      if (hitSet.has(i)) cls += ' hit';
      else if (drawnSet.has(i)) cls += picks.has(i) ? ' hit' : ' drawn dim';
      else if (picks.has(i)) cls += ' picked';
      c.className = cls;
    }
    $('drawBtn').disabled = drawing || picks.size === 0 || balance < bet();
    renderPay();
  }
  function flyCoins() {
    var layer = $('flyLayer');
    for (var i = 0; i < 18; i++) {
      var s = document.createElement('span');
      s.className = 'flyCoin';
      s.style.left = (300 + Math.random() * 380) + 'px';
      s.style.top = (300 + Math.random() * 60) + 'px';
      s.style.animationDelay = (Math.random() * 0.35) + 's';
      layer.appendChild(s);
      (function (el) { setTimeout(function () { el.remove(); }, 1700); })(s);
    }
  }
  function draw() {
    if (drawing || picks.size === 0) return;
    if (balance < bet()) { setMessage('Tap balance + for coins!'); return; }
    drawing = true; lastWin = 0; var betAmt = bet(); balance -= betAmt; clearDraw(); ccSync();
    setMessage('Gold balls dropping…'); render();
    /* outcome bias: resample the draw until profit/no-profit matches the controller */
    function comb(n,k){ if(k<0||k>n) return 0; k=Math.min(k,n-k); var r=1;
      for(var i=0;i<k;i++) r=r*(n-i)/(i+1); return r; }
    var pWin=0;
    for(var h=0;h<=picks.size;h++) if(K.multiplierFor(picks.size,h)>1)
      pWin+=comb(picks.size,h)*comb(80-picks.size,20-h)/comb(80,20);
    var force=ccForce(pWin), drawn, result;
    for(var tries=0;;tries++){
      drawn = K.drawNumbers();
      result = K.settle(Array.from(picks), drawn, betAmt);
      if(force===null||tries>=800||(result.win>betAmt)===force) break;
    }
    var idx = 0;
    var timer = setInterval(function () {
      var num = drawn[idx++];
      drawnSet.add(num);
      if (picks.has(num)) { hitSet.add(num); beep(880 + hitSet.size * 60, 0.16); }
      else beep(440 + Math.random() * 120, 0.07);
      var lb = $('lastBall');
      lb.textContent = num;
      lb.classList.remove('pop'); void lb.offsetWidth; lb.classList.add('pop');
      setMessage(hitSet.size + ' hit' + (hitSet.size === 1 ? '' : 's') + ' · ball ' + idx + '/20');
      render();
      if (idx >= 20) {
        clearInterval(timer);
        drawing = false; var paid = result.win>0?ccAdjust(result.win,betAmt):0;
        lastWin = paid; balance += paid; ccRecord(betAmt,paid); result.win = paid;
        if (result.win > 0) {
          beep(1046, 0.3); setTimeout(function () { beep(1318, 0.35); }, 140);
          flyCoins();
          $('winAmountNum').textContent = fmt(result.win);
          $('winDetail').textContent = result.hits + ' of ' + picks.size + ' hits · ×' + result.multiplier;
          $('winTitle').textContent = result.multiplier >= 100 ? 'MEGA GOLD!' : 'GOLDEN WIN!';
          $('winBanner').classList.remove('hidden');
          setMessage('You hit ' + result.hits + '! Golden!');
        } else {
          beep(196, 0.3, 'triangle');
          setMessage(result.hits > 0 ? result.hits + ' hits — so close!' : 'No hits. Pick again!');
        }
        render();
      }
    }, 110);
  }
  $('drawBtn').addEventListener('click', draw);
  $('quickBtn').addEventListener('click', function () {
    if (drawing) return;
    clearDraw(); picks = new Set(K.quickPick(10)); beep(740, 0.12);
    setMessage('10 lucky numbers picked!'); render();
  });
  $('clearBtn').addEventListener('click', function () {
    if (drawing) return;
    clearDraw(); picks.clear(); lastWin = 0; setMessage('Pick your lucky numbers!'); render();
  });
  $('betMinus').addEventListener('click', function () { if (!drawing && betIdx > 0) { betIdx--; beep(392, 0.08); render(); } });
  $('betPlus').addEventListener('click', function () { if (!drawing && betIdx < K.BETS.length - 1) { betIdx++; beep(587, 0.08); render(); } });
  $('balPlaque').addEventListener('click', function () {
    balance += 1000; beep(988, 0.15); setMessage('+1,000 coins, on the house!'); render();
  });
  $('collectBtn').addEventListener('click', function () { $('winBanner').classList.add('hidden'); });
  $('winBanner').addEventListener('click', function (e) { if (e.target === this) this.classList.add('hidden'); });
  $('infoBtn').addEventListener('click', function () { $('help').classList.remove('hidden'); });
  $('closeHelp').addEventListener('click', function () { $('help').classList.add('hidden'); });
  $('help').addEventListener('click', function (e) { if (e.target === this) this.classList.add('hidden'); });
  $('soundBtn').addEventListener('click', function () {
    soundOn = !soundOn; this.textContent = soundOn ? '♪' : '✕'; if (soundOn) beep(660, 0.1);
  });
  $('homeBtn').addEventListener('click', function () { window.GamePackageAdapter.exitToLobby(); });
  // Help paytable summary (top prize per pick count)
  var hp = '';
  for (var p = 1; p <= 10; p++) {
    hp += '<span>' + p + ' picks top <b>×' + K.PAYTABLE[p][p] + '</b></span>';
  }
  $('helpPay').innerHTML = hp;
  // Start with a friendly quick pick so first screen shows pays
  picks = new Set(K.quickPick(10));
  setMessage('10 lucky numbers ready — DRAW!');
  render();
})();
