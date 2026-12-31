'use strict';
/* Fruit Slice UI wiring: balance/entry/prize, HUD, overlays, synth sound. */
(function () {
  var S = window.FruitSliceState, CFG = S.CONFIG;
  var $ = function (id) { return document.getElementById(id); };
  var CC=window.CasiControl||null, CID='fruit-slice';
  function ccSync(){ if(CC) CC.syncBalance(balance); }
  function ccAdjust(amt,bet){ return CC?CC.adjustPayout(amt,bet,CID):amt; }
  function ccRecord(bet,paid){ if(CC) CC.recordRound(CID,bet,paid); }
  function ccForce(p){ if(!CC) return null; var f=CC.shouldForceWin(CID); if(f!==null) return f;
    var b=CC.biasProbability(p,CID); return b!==p ? Math.random()<b : null; }
  if(CC) CC.markIntegrated(CID);
  var balance = CC?CC.initialBalance(CFG.startBalance):CFG.startBalance, best = 0, soundOn = true, run = null, bannerT = 0, roundLive = false;
  try { best = parseInt(localStorage.getItem('fruit-slice-best') || '0', 10) || 0; } catch (e) {}

  var AC = null;
  function beep(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var o = AC.createOscillator(), g = AC.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.12, AC.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur);
      o.connect(g); g.connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
    } catch (e) {}
  }
  function fmt(n) { return n.toLocaleString('en-US'); }
  function renderHud() {
    $('balanceVal').textContent = fmt(balance); ccSync();
    $('bestVal').textContent = fmt(best);
    $('scoreVal').textContent = fmt(run ? run.score : 0);
    var t = run ? Math.ceil(run.timeLeft) : CFG.runSeconds;
    $('timerVal').textContent = t;
    $('timerVal').classList.toggle('low', !!run && !run.over && t <= 10);
    var lives = run ? run.lives : CFG.lives;
    var hearts = $('livesRow').children;
    for (var i = 0; i < hearts.length; i++) hearts[i].classList.toggle('lost', i >= lives);
    $('startBtn').disabled = balance < CFG.entry;
    $('startLabel').textContent = balance < CFG.entry ? 'REFILL' : 'PLAY';
  }
  function showBanner(text) {
    var b = $('banner');
    $('bannerText').textContent = text;
    b.hidden = false;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    clearTimeout(bannerT);
    bannerT = setTimeout(function () { b.hidden = true; }, 1100);
  }
  function flyCoins(n) {
    var layer = $('flyLayer');
    for (var i = 0; i < Math.min(14, 4 + n); i++) {
      var c = document.createElement('span');
      c.className = 'flyCoin';
      c.style.left = (430 + Math.random() * 90) + 'px';
      c.style.top = '210px';
      layer.appendChild(c);
      (function (el, delay) {
        setTimeout(function () {
          el.style.transition = 'all .85s cubic-bezier(.2,.8,.3,1)';
          el.style.left = '120px'; el.style.top = '352px'; el.style.opacity = '0.15';
          setTimeout(function () { el.remove(); }, 900);
        }, delay);
      })(c, i * 55);
    }
  }

  var engine = new window.FruitSliceEngine($('gameCanvas'), {
    onSliceFx: function (it) {
      if (it.kind === 'bomb') { beep(90, 0.45, 'sawtooth', 0.22); }
      else if (it.kind === 'golden') { beep(1180, 0.16, 'triangle', 0.16); setTimeout(function () { beep(1560, 0.2, 'triangle', 0.16); }, 90); }
      else beep(620 + Math.random() * 420, 0.09, 'triangle', 0.1);
    },
    onEvents: function (events) {
      events.forEach(function (ev) {
        if (ev.type === 'combo') { showBanner('COMBO x' + ev.count + '  +' + ev.bonus + '!'); beep(880, 0.18, 'triangle', 0.15); }
        if (ev.type === 'bomb') showBanner('BOOM! -1 LIFE');
        if (ev.type === 'golden-time') showBanner('GOLDEN! +5 SECONDS');
      });
      renderHud();
    },
    onTick: function () { if (run && !run.over) renderHud(); },
    onGameOver: function (finished) {
      document.body.classList.remove('playing');
      var prize = ccAdjust(S.prizeCoins(finished), CFG.entry);
      balance += prize;
      if(roundLive){ roundLive=false; ccRecord(CFG.entry,prize); }
      if (finished.score > best) {
        best = finished.score;
        try { localStorage.setItem('fruit-slice-best', String(best)); } catch (e) {}
      }
      $('overTitle').textContent = finished.overReason === 'time' ? 'TIME UP!' : 'OUT OF LIVES!';
      $('overScore').textContent = fmt(finished.score);
      $('overSliced').textContent = fmt(finished.sliced);
      $('overCombo').textContent = finished.bestCombo ? 'x' + finished.bestCombo : '—';
      $('prizeVal').textContent = fmt(prize);
      $('againBtn').querySelector('.carved').textContent =
        balance >= CFG.entry ? 'PLAY AGAIN · 20' : 'REFILL +1,000 FREE';
      setTimeout(function () {
        $('overOverlay').hidden = false;
        if (prize > 0) { flyCoins(prize); beep(990, 0.22, 'triangle', 0.16); }
      }, 650);
      renderHud();
    }
  });
  engine.begin();

  function startRun() {
    if (balance < CFG.entry) { balance += CFG.refill; renderHud(); return; }
    balance -= CFG.entry; roundLive = true; ccSync();
    run = S.createRun();
    $('startOverlay').hidden = true;
    $('overOverlay').hidden = true;
    document.body.classList.add('playing');
    engine.start(run);
    showBanner('SLICE!');
    beep(740, 0.14, 'triangle', 0.14);
    renderHud();
  }
  $('startBtn').addEventListener('click', startRun);
  $('againBtn').addEventListener('click', function () {
    if (balance < CFG.entry) { balance += CFG.refill; $('overOverlay').hidden = true; renderHud(); return; }
    startRun();
  });
  $('balancePlaque').addEventListener('click', function () {
    balance += CFG.refill; beep(1040, 0.14, 'triangle', 0.13); renderHud();
  });
  $('infoBtn').addEventListener('click', function () { $('helpOverlay').hidden = false; });
  $('helpClose').addEventListener('click', function () { $('helpOverlay').hidden = true; });
  $('settingsBtn').addEventListener('click', function () { $('settingsOverlay').hidden = false; });
  $('settingsClose').addEventListener('click', function () { $('settingsOverlay').hidden = true; });
  $('soundToggle').addEventListener('click', function () {
    soundOn = !soundOn;
    this.classList.toggle('on', soundOn);
    this.setAttribute('aria-pressed', String(soundOn));
    this.querySelector('.toggleText').textContent = soundOn ? 'ON' : 'OFF';
  });
  renderHud();
  window.__fruitSlice = { engine: engine, startRun: startRun,
    getRun: function () { return run; }, getBalance: function () { return balance; } };
})();
