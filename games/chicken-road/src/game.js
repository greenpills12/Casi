'use strict';
(function () {
  var S = window.ChickenRoadState;
  var LANE_W = 72, ROAD_X = 84;
  var BETS = [10, 20, 50, 100, 200, 500, 1000];
  /* CasiControl: shared wallet + admin control (guarded if absent). */
  var CC = (typeof window !== 'undefined' && window.CasiControl) || null;
  var CC_ID = 'chicken-road';
  if (CC) CC.markIntegrated(CC_ID);
  function ccInit(def) { return CC ? CC.initialBalance(def) : def; }
  function ccSync(v) { if (CC) CC.syncBalance(v); }
  function ccAdjust(amount, bet) { return CC ? CC.adjustPayout(amount, bet, CC_ID) : amount; }
  function ccRecord(bet, paid) { if (CC) CC.recordRound(CC_ID, bet, paid); }
  function ccForce() { return CC ? CC.shouldForceWin(CC_ID) : null; }
  function ccBiasActive() { if (!CC) return false; var s = CC.settings(CC_ID);
    return !!(s.enabled && +s.targetRtp !== 97 && (s.winFrequency === null || s.winFrequency === undefined || s.winFrequency === '')); }
  function ccDecision(p) { var f = ccForce(); if (f !== null) return f;
    if (ccBiasActive()) { var bp = CC.biasProbability(p, CC_ID); if (bp !== p) return Math.random() < bp; } return null; }
  function ccRefill(current, defAmt) { var amt = defAmt;
    if (typeof prompt !== 'undefined') { var v = prompt('Load wallet \u2014 enter coins to add:', String(defAmt));
      if (v === null) return null; amt = parseFloat(v); if (!(amt > 0)) return null; }
    amt = Math.round(amt * 100) / 100;
    if (CC) { CC.syncBalance(current); return CC.addWallet(amt); } return current + amt; }
  var balance = ccInit(1000), betIdx = 3, difficulty = 'easy';
  var ccF = null, ccRecorded = false;
  var round = null, busy = false, soundOn = true;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };

  var audio = null;
  function beep(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.12, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
    } catch (e) { /* silent */ }
  }
  function cluck() { beep(880, 0.09, 'square', 0.05); setTimeout(function () { beep(660, 0.1, 'square', 0.05); }, 80); }
  function crashSound() { beep(140, 0.4, 'sawtooth', 0.16); beep(90, 0.5, 'triangle', 0.18); }
  function coinSound() { [988, 1319, 1568].forEach(function (f, i) { setTimeout(function () { beep(f, 0.16, 'sine', 0.1); }, i * 90); }); }

  function buildSigns() {
    var wrap = $('signs'); wrap.innerHTML = '';
    for (var i = 1; i <= S.LANES; i++) {
      var d = document.createElement('div');
      d.className = 'sign'; d.id = 'sign' + i;
      d.style.left = ((i - 1) * LANE_W) + 'px';
      d.textContent = '×' + S.multiplierAt(difficulty, i).toFixed(2);
      wrap.appendChild(d);
    }
  }
  function chickenX(step) { return 22 + step * LANE_W; }
  function placeChicken(step) {
    $('chicken').style.left = chickenX(step) + 'px';
    var cam = Math.max(0, Math.min(1620 - 918, chickenX(step) - 330));
    $('world').style.transform = 'translateX(' + (-cam) + 'px)';
  }
  function refreshSigns() {
    var step = round ? round.step : 0;
    for (var i = 1; i <= S.LANES; i++) {
      var el = $('sign' + i);
      el.className = 'sign' + (i <= step ? ' done' : (i === step + 1 && round && !round.finished ? ' next' : ''));
    }
  }
  function refresh() {
    ccSync(balance);
    $('balance').textContent = fmt(balance);
    $('betVal').textContent = fmt(BETS[betIdx]);
    var step = round && !round.finished ? round.step : 0;
    var nextStep = Math.min(S.LANES, step + 1);
    $('multLabel').textContent = 'NEXT LANE ' + nextStep;
    $('multVal').textContent = '×' + S.multiplierAt(difficulty, nextStep).toFixed(2);
    $('chanceVal').textContent = Math.round(S.DIFFICULTIES[difficulty].survive * 100) + '% SAFE';
    var cashable = round && !round.finished && round.step > 0;
    $('cashBtn').disabled = !cashable || busy;
    $('cashVal').textContent = cashable ? fmt(round.bet * S.multiplierAt(difficulty, round.step)) : '0';
    $('goText').textContent = round && !round.finished ? 'STEP!' : 'GO!';
    $('goBtn').disabled = busy;
    document.querySelectorAll('.diffBtn').forEach(function (b) {
      b.classList.toggle('sel', b.dataset.diff === difficulty);
      b.disabled = !!(round && !round.finished);
    });
    $('betMinus').disabled = $('betPlus').disabled = !!(round && !round.finished);
    refreshSigns();
  }
  function banner(t) { $('banner').textContent = t; }
  function toast(t) {
    var el = $('toast'); el.textContent = t; el.classList.add('show');
    setTimeout(function () { el.classList.remove('show'); }, 950);
  }

  /* ambient traffic */
  var carImgs = ['var(--car1)', 'var(--car2)', 'var(--car3)'];
  function spawnCar(fast, targetStep, crash) {
    var car = document.createElement('div');
    car.className = 'car';
    car.style.backgroundImage = carImgs[Math.floor(Math.random() * 3)];
    var laneY = Math.random() < 0.5 ? 78 : 142;
    car.style.top = laneY + 'px';
    $('cars').appendChild(car);
    var worldLeft = -parseFloat(($('world').style.transform.match(/-?[\d.]+/) || [0])[0]);
    var startX = worldLeft - 180, endX = worldLeft + 980;
    if (crash) { endX = chickenX(targetStep) - 108; car.style.top = '104px'; }
    var dur = fast ? 620 : 2600 + Math.random() * 1800;
    car.animate([
      { transform: 'translateX(' + startX + 'px)' },
      { transform: 'translateX(' + endX + 'px)' }
    ], { duration: dur, easing: crash ? 'cubic-bezier(.2,.7,.4,1)' : 'linear', fill: 'forwards' });
    setTimeout(function () { car.remove(); }, dur + 60);
    return dur;
  }
  setInterval(function () { if (!document.hidden && Math.random() < 0.75) spawnCar(false); }, 1500);
  spawnCar(false); setTimeout(function () { spawnCar(false); }, 700);

  function feathers() {
    var wrap = $('feathers');
    for (var i = 0; i < 16; i++) {
      var f = document.createElement('div'); f.className = 'feather';
      f.style.left = '28px'; f.style.top = '26px'; wrap.appendChild(f);
      var dx = (Math.random() - 0.5) * 190, dy = -40 - Math.random() * 90;
      f.animate([
        { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: 'translate(' + dx + 'px,' + (dy + 130) + 'px) rotate(' + (Math.random() * 540 - 270) + 'deg)', opacity: 0 }
      ], { duration: 950 + Math.random() * 500, easing: 'ease-out', fill: 'forwards' });
      (function (el) { setTimeout(function () { el.remove(); }, 1600); })(f);
    }
  }
  function flyCoins() {
    var stage = $('stage');
    for (var i = 0; i < 14; i++) {
      var c = document.createElement('div'); c.className = 'flyCoin';
      c.style.left = (430 + Math.random() * 60) + 'px'; c.style.top = '210px';
      stage.appendChild(c);
      var dx = (Math.random() - 0.5) * 340, dy = -120 - Math.random() * 130;
      c.animate([
        { transform: 'translate(0,0) scale(.6)', opacity: 1 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(1.15)', opacity: 1, offset: 0.55 },
        { transform: 'translate(' + (dx * 1.25) + 'px,60px) scale(.9)', opacity: 0 }
      ], { duration: 1050 + Math.random() * 350, easing: 'ease-out', fill: 'forwards' });
      (function (el) { setTimeout(function () { el.remove(); }, 1600); })(c);
    }
  }

  function resetChicken() {
    var ch = $('chicken');
    ch.className = 'idle'; placeChicken(0);
  }
  function startRound() {
    var bet = BETS[betIdx];
    if (balance < bet) { banner('Not enough coins — tap + to refill!'); return false; }
    balance -= bet;
    round = S.createRound(bet, difficulty);
    ccF = ccForce(); ccRecorded = false;
    resetChicken();
    banner('Cross the road, chicken!');
    return true;
  }
  function endRound() { round = null; refresh(); }

  function onGo() {
    if (busy) return;
    if (!round || round.finished) { if (!startRound()) { refresh(); return; } }
    busy = true; refresh();
    var ccRng = Math.random;
    if (ccF === true) ccRng = function () { return 0; };
    else if (ccF === false) ccRng = function () { return 0.999; };
    else if (ccBiasActive()) { var ccBp = CC.biasProbability(S.DIFFICULTIES[round.difficulty].survive, CC_ID);
      ccRng = function () { return Math.random() < ccBp ? 0 : 0.999; }; }
    var result = S.stepRound(round, ccRng);
    var ch = $('chicken');
    if (result.crashed) {
      if (!ccRecorded) { ccRecorded = true; ccRecord(round.bet, 0); }
      var target = round.step + 1;
      ch.classList.remove('idle'); ch.classList.add('hop');
      placeChicken(target); cluck();
      setTimeout(function () {
        spawnCar(true, target, true);
        setTimeout(function () {
          ch.classList.remove('hop'); ch.classList.add('dead');
          feathers(); crashSound();
          banner('SPLAT! Car got the chicken!');
          toast('CRASH!');
          busy = false;
          setTimeout(function () { endRound(); resetChicken(); banner('Cross the road, chicken!'); }, 1500);
          refresh();
        }, 430);
      }, 300);
    } else {
      ch.classList.remove('idle'); ch.classList.add('hop');
      placeChicken(result.step); cluck();
      spawnCar(true);
      setTimeout(function () {
        ch.classList.remove('hop'); ch.classList.add('idle');
        toast('×' + result.multiplier.toFixed(2));
        if (result.autoCashout) {
          var ccAdj = ccAdjust(result.payout, round.bet); balance += ccAdj;
          if (!ccRecorded) { ccRecorded = true; ccRecord(round.bet, ccAdj); }
          coinSound(); flyCoins();
          banner('ALL 20 LANES! Chicken legend!');
          showWin(ccAdj, 'ALL 20 LANES!');
          endRound();
        } else {
          banner('Lane ' + result.step + ' safe! ×' + result.multiplier.toFixed(2) + ' — step or cash out?');
        }
        busy = false; refresh();
      }, 560);
    }
    refresh();
  }
  function showWin(amount, title) {
    $('winTitle').textContent = title || 'YOU MADE IT!';
    $('winVal').textContent = fmt(amount);
    $('winOverlay').hidden = false;
  }
  function onCash() {
    if (busy || !round || round.finished || round.step <= 0) return;
    var res = S.cashOut(round);
    var ccAdj = ccAdjust(res.payout, round.bet); balance += ccAdj;
    if (!ccRecorded) { ccRecorded = true; ccRecord(round.bet, ccAdj); }
    coinSound(); flyCoins();
    banner('Cashed out at lane ' + res.step + ' — ×' + res.multiplier.toFixed(2) + '!');
    showWin(ccAdj, 'CASHED OUT ×' + res.multiplier.toFixed(2));
    endRound();
  }

  function buildHelpOdds() {
    var wrap = $('helpOdds'); wrap.innerHTML = '';
    Object.keys(S.DIFFICULTIES).forEach(function (k) {
      var d = S.DIFFICULTIES[k];
      var chip = document.createElement('div'); chip.className = 'oddChip';
      chip.innerHTML = d.label + ' <b>' + Math.round(d.survive * 100) + '%</b> safe · lane 20 <b>×' +
        S.multiplierAt(k, S.LANES).toFixed(2) + '</b>';
      wrap.appendChild(chip);
    });
  }

  $('goBtn').addEventListener('click', onGo);
  $('cashBtn').addEventListener('click', onCash);
  $('betMinus').addEventListener('click', function () { betIdx = Math.max(0, betIdx - 1); refresh(); });
  $('betPlus').addEventListener('click', function () { betIdx = Math.min(BETS.length - 1, betIdx + 1); refresh(); });
  document.querySelectorAll('.diffBtn').forEach(function (b) {
    b.addEventListener('click', function () {
      difficulty = b.dataset.diff; buildSigns(); refresh();
      banner(S.DIFFICULTIES[difficulty].label + ' traffic — ' +
        Math.round(S.DIFFICULTIES[difficulty].survive * 100) + '% safe per lane!');
    });
  });
  $('refillBtn').addEventListener('click', function () {
    var nb = ccRefill(balance, 1000); if (nb === null) return;
    balance = nb; coinSound(); refresh(); });
  $('soundBtn').addEventListener('click', function () {
    soundOn = !soundOn; $('soundBtn').classList.toggle('off', !soundOn);
  });
  $('infoBtn').addEventListener('click', function () { buildHelpOdds(); $('helpOverlay').hidden = false; });
  $('helpClose').addEventListener('click', function () { $('helpOverlay').hidden = true; });
  $('winClose').addEventListener('click', function () {
    $('winOverlay').hidden = true; resetChicken(); banner('Cross the road, chicken!');
  });
  $('homeBtn').addEventListener('click', function () { window.GamePackageAdapter.exitToLobby(); });

  buildSigns(); resetChicken(); refresh();
  window.__chickenRoad = { getBalance: function () { return balance; } };
})();
