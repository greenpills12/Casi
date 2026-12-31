'use strict';
/* Crash Rocket — DOM/canvas presentation. All money maths lives in
 * src/state.js + src/game.js; this file only renders and animates. */
(function () {
  var S = window.CrashRocketState;
  /* CasiControl: shared wallet + admin control (guarded if absent). */
  var CC = (typeof window !== 'undefined' && window.CasiControl) || null;
  var CC_ID = 'crash-rocket';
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
  var game = window.CrashRocketGame.createGame();
  game.balance = ccInit(S.START_BALANCE);
  var ccRoundDemo = false;
  var $ = function (id) { return document.getElementById(id); };
  var els = {
    history: $('history'), multVal: $('multVal'), multSub: $('multSub'),
    rocket: $('rocket'), explosion: $('explosion'), banner: $('banner'),
    bannerText: $('bannerText'), winCard: $('winCard'), winAmount: $('winAmount'),
    winSub: $('winSub'), balanceVal: $('balanceVal'), betVal: $('betVal'),
    autoOutVal: $('autoOutVal'), actionBtn: $('actionBtn'),
    actionLabel: $('actionLabel'), actionSubVal: $('actionSubVal'),
    autoBtn: $('autoBtn'), autoLabel: $('autoLabel'),
    betMinus: $('betMinus'), betPlus: $('betPlus'),
    autoOutMinus: $('autoOutMinus'), autoOutPlus: $('autoOutPlus'),
    balancePlaque: $('balancePlaque'), helpOverlay: $('helpOverlay'),
    soundBtn: $('soundBtn'), stars: $('stars'), canvas: $('curve')
  };
  var ctx = els.canvas.getContext('2d');
  var W = 640, H = 344, DPR = els.canvas.width / W;
  var PLOT = { x0: 108, y0: 262, x1: 592, y1: 52 };
  var raf = null, startAt = 0, elapsed = 0, frozen = false;
  var soundOn = true, audio = null, autoplayTimer = null;

  function fmt(n) { return n.toLocaleString('en-US'); }
  function fmtM(m) { return m.toFixed(2) + '×'; }

  /* stars */
  for (var i = 0; i < 70; i++) {
    var st = document.createElement('span');
    st.className = 'star';
    var sz = 1.5 + Math.random() * 2.6;
    st.style.width = st.style.height = sz + 'px';
    st.style.left = (Math.random() * 100) + '%';
    st.style.top = (Math.random() * 100) + '%';
    st.style.animationDelay = (Math.random() * 1.8) + 's';
    els.stars.appendChild(st);
  }

  function beep(freq, dur, type, gain) {
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(gain || 0.06, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
      o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + dur);
    } catch (e) { /* sound is decoration */ }
  }

  /* map (seconds, multiplier) -> panel point, axes rescale as it climbs */
  function point(t, m, tNow, mNow) {
    var xMax = Math.max(7, tNow * 1.32);
    var yMax = Math.max(2.4, mNow * 1.5);
    return {
      x: PLOT.x0 + (PLOT.x1 - PLOT.x0) * Math.min(1, t / xMax),
      y: PLOT.y0 - (PLOT.y0 - PLOT.y1) * Math.min(1, (Math.max(1, m) - 1) / (yMax - 1))
    };
  }

  function drawCurve(tNow, mNow, crashed) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    /* dashed grid */
    ctx.save();
    ctx.strokeStyle = 'rgba(190,170,255,.22)'; ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 8]);
    [0.25, 0.5, 0.75, 1].forEach(function (f) {
      var y = PLOT.y0 - (PLOT.y0 - PLOT.y1) * f;
      ctx.beginPath(); ctx.moveTo(PLOT.x0 - 34, y); ctx.lineTo(PLOT.x1 + 26, y); ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(PLOT.x0 - 34, PLOT.y0); ctx.lineTo(PLOT.x1 + 26, PLOT.y0); ctx.stroke();
    ctx.restore();
    if (tNow <= 0) return point(0, 1, 0, 1);
    var steps = Math.max(2, Math.min(140, Math.floor(tNow * 30)));
    var pts = [];
    for (var k = 0; k <= steps; k++) {
      var t = tNow * k / steps;
      pts.push(point(t, S.multiplierAtTime(t), tNow, mNow));
    }
    /* fill under curve */
    ctx.beginPath();
    ctx.moveTo(pts[0].x, PLOT.y0);
    pts.forEach(function (p) { ctx.lineTo(p.x, p.y); });
    ctx.lineTo(pts[pts.length - 1].x, PLOT.y0);
    ctx.closePath();
    var fill = ctx.createLinearGradient(0, PLOT.y1, 0, PLOT.y0);
    fill.addColorStop(0, crashed ? 'rgba(255,80,40,.34)' : 'rgba(0,255,170,.30)');
    fill.addColorStop(1, 'rgba(120,60,255,.05)');
    ctx.fillStyle = fill; ctx.fill();
    /* glowing line */
    ctx.beginPath();
    pts.forEach(function (p, idx) { idx ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
    var line = ctx.createLinearGradient(PLOT.x0, 0, PLOT.x1, 0);
    line.addColorStop(0, '#ffd23e');
    line.addColorStop(0.55, crashed ? '#ff7b00' : '#3dff9e');
    line.addColorStop(1, crashed ? '#ff3b30' : '#37e6ff');
    ctx.strokeStyle = line; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.shadowColor = crashed ? 'rgba(255,80,0,.9)' : 'rgba(0,255,170,.85)';
    ctx.shadowBlur = 16; ctx.stroke(); ctx.shadowBlur = 0;
    return pts[pts.length - 1];
  }

  function placeRocket(p, tiltDeg) {
    els.rocket.style.left = (p.x - 59) + 'px';
    els.rocket.style.top = (p.y - 62) + 'px';
    els.rocket.style.transform = 'rotate(' + tiltDeg + 'deg)';
  }

  function renderHistory() {
    els.history.innerHTML = '';
    if (!game.history.length) {
      var ph = document.createElement('span');
      ph.className = 'histEmpty';
      ph.textContent = 'Recent flights appear here →';
      els.history.appendChild(ph);
      return;
    }
    game.history.forEach(function (cp) {
      var pill = document.createElement('span');
      pill.className = 'histPill ' + S.historyClass(cp);
      pill.textContent = fmtM(cp);
      els.history.appendChild(pill);
    });
  }

  function renderControls(liveMult) {
    els.balanceVal.textContent = fmt(game.balance);
    els.betVal.textContent = fmt(game.betAmount());
    var ao = game.autoCashoutAt();
    els.autoOutVal.textContent = ao ? fmtM(ao) : 'OFF';
    var flying = game.phase === 'flying';
    [els.betMinus, els.betPlus, els.autoOutMinus, els.autoOutPlus]
      .forEach(function (b) { b.disabled = flying; });
    els.actionBtn.classList.toggle('cashout', flying);
    if (flying) {
      els.actionLabel.textContent = 'CASH OUT!';
      els.actionSubVal.textContent = fmt(S.payoutFor(game.bet, Math.max(1, liveMult || 1)));
      els.actionBtn.setAttribute('aria-label', 'Cash out now');
      els.actionBtn.disabled = false;
    } else {
      els.actionLabel.textContent = 'LAUNCH!';
      els.actionSubVal.textContent = fmt(game.betAmount());
      els.actionBtn.setAttribute('aria-label', 'Launch');
      els.actionBtn.disabled = !game.canLaunch();
      if (!game.canLaunch() && game.balance < game.betAmount()) {
        els.multSub.textContent = 'Out of coins — tap balance to refill!';
      }
    }
    var autoOn = game.autoplayLeft > 0;
    els.autoBtn.classList.toggle('on', autoOn);
    els.autoBtn.setAttribute('aria-pressed', autoOn ? 'true' : 'false');
    els.autoLabel.textContent = autoOn ? 'STOP AUTO (' + game.autoplayLeft + ')' : 'AUTO ×10';
  }

  function showBanner(text) {
    els.bannerText.textContent = text;
    els.banner.hidden = false;
  }
  function hideBanner() { els.banner.hidden = true; }

  function renderIdle() {
    elapsed = 0;
    els.multVal.textContent = '1.00×';
    els.multVal.className = '';
    els.multSub.textContent = 'Ready for lift-off!';
    els.explosion.hidden = true;
    els.winCard.hidden = true;
    els.rocket.hidden = false;
    els.rocket.classList.remove('flying');
    placeRocket(drawCurve(0, 1, false), -10);
    renderHistory(); renderControls(1);
  }

  function frame(now) {
    if (frozen || game.phase !== 'flying') return;
    elapsed = (now - startAt) / 1000;
    var m = S.multiplierAtTime(elapsed);
    var ao = game.autoCashoutAt();
    if (ao && m >= ao && ao < game.crashPoint) { settle(game.cashOut(ao)); return; }
    if (m >= game.crashPoint && elapsed > 0.45) { settle(game.crash()); return; }
    var shown = Math.min(m, game.crashPoint);
    els.multVal.textContent = fmtM(shown);
    els.multVal.className = shown >= 2 ? 'hot' : '';
    els.multSub.textContent = 'Cash out before it crashes!';
    var p = drawCurve(elapsed, shown, false);
    placeRocket(p, -14 + Math.min(38, elapsed * 4.5));
    renderControls(shown);
    raf = requestAnimationFrame(frame);
  }

  function launch(forcedCrashPoint) {
    var ccDemo = forcedCrashPoint != null, ccPoint = forcedCrashPoint;
    if (!ccDemo && game.canLaunch()) {
      var ccF = ccForce();
      if (ccF === true) ccPoint = Math.max(3, (game.autoCashoutAt() || 2) * 1.6) + Math.random() * 7;
      else if (ccF === false) ccPoint = 1;
      else if (ccBiasActive()) { var ccRtp = CC.biasProbability(0.485, CC_ID) * 2;
        ccPoint = Math.max(1, Math.min(S.MAX_CRASH, ccRtp / (1 - Math.random()))); }
    }
    if (game.launch(ccPoint) == null) return false;
    ccRoundDemo = ccDemo; ccSync(game.balance);
    frozen = false;
    hideBanner();
    els.winCard.hidden = true;
    els.explosion.hidden = true;
    els.rocket.hidden = false;
    els.rocket.classList.add('flying');
    els.multVal.className = '';
    beep(220, 0.35, 'sawtooth', 0.04);
    setTimeout(function () { beep(440, 0.3, 'sawtooth', 0.035); }, 140);
    startAt = performance.now();
    elapsed = 0;
    renderControls(1);
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
    return true;
  }

  function settle(result) {
    if (!result) return;
    if (!ccRoundDemo) {
      if (result.payout > 0) { var ccAdj = ccAdjust(result.payout, result.bet);
        game.balance += ccAdj - result.payout; result.payout = ccAdj;
        result.profit = ccAdj - result.bet; }
      ccRecord(result.bet, result.payout); ccSync(game.balance);
    }
    cancelAnimationFrame(raf);
    els.rocket.classList.remove('flying');
    var tEnd = S.timeToMultiplier(result.crashPoint);
    if (result.outcome === 'crash') {
      elapsed = Math.max(elapsed, Math.min(tEnd, elapsed + 0.001));
      var p = drawCurve(Math.max(tEnd, 0.45), result.crashPoint, true);
      els.multVal.textContent = fmtM(result.crashPoint);
      els.multVal.className = 'boom';
      els.multSub.textContent = result.crashPoint <= 1
        ? 'Instant crash at 1.00×!' : 'Crashed at ' + fmtM(result.crashPoint) + '!';
      els.rocket.hidden = true;
      els.explosion.hidden = false;
      els.explosion.style.left = (p.x - 95) + 'px';
      els.explosion.style.top = (p.y - 100) + 'px';
      showBanner('BOOM! Lost ' + fmt(result.bet));
      beep(90, 0.55, 'sawtooth', 0.09);
    } else {
      var tCash = S.timeToMultiplier(result.cashoutAt);
      var pc = drawCurve(tCash, result.cashoutAt, false);
      placeRocket(pc, -14 + Math.min(38, tCash * 4.5));
      els.multVal.textContent = fmtM(result.cashoutAt);
      els.multVal.className = 'hot';
      els.multSub.textContent = 'Safe landing, captain!';
      els.winAmount.textContent = fmt(result.payout);
      els.winSub.textContent = 'at ' + fmtM(result.cashoutAt) +
        ' · profit +' + fmt(result.profit);
      els.winCard.hidden = false;
      showBanner('Cashed out at ' + fmtM(result.cashoutAt) + '!');
      beep(660, 0.18, 'triangle', 0.07);
      setTimeout(function () { beep(990, 0.28, 'triangle', 0.07); }, 130);
    }
    renderHistory(); renderControls(1);
    scheduleAutoplay();
  }

  function scheduleAutoplay() {
    if (game.autoplayLeft <= 0) return;
    game.autoplayLeft--;
    renderControls(1);
    if (game.autoplayLeft <= 0 || !game.canLaunch()) {
      game.autoplayLeft = 0; renderControls(1); return;
    }
    autoplayTimer = setTimeout(function () { launch(); }, 1500);
  }

  els.actionBtn.addEventListener('click', function () {
    if (game.phase === 'flying') {
      var m = S.multiplierAtTime(elapsed);
      settle(m >= game.crashPoint ? game.crash() : game.cashOut(m));
    } else {
      launch();
    }
  });
  els.betMinus.addEventListener('click', function () {
    game.betIndex = S.clampBetIndex(game.betIndex - 1); beep(520, 0.07, 'triangle', 0.04); renderControls(1);
  });
  els.betPlus.addEventListener('click', function () {
    game.betIndex = S.clampBetIndex(game.betIndex + 1); beep(640, 0.07, 'triangle', 0.04); renderControls(1);
  });
  els.autoOutMinus.addEventListener('click', function () {
    game.autoCashoutIndex = Math.max(0, game.autoCashoutIndex - 1); renderControls(1);
  });
  els.autoOutPlus.addEventListener('click', function () {
    game.autoCashoutIndex = Math.min(S.AUTO_CASHOUTS.length - 1, game.autoCashoutIndex + 1);
    renderControls(1);
  });
  els.autoBtn.addEventListener('click', function () {
    if (game.autoplayLeft > 0) {
      game.autoplayLeft = 0;
      clearTimeout(autoplayTimer);
      renderControls(1);
      return;
    }
    if (!game.autoCashoutAt()) game.autoCashoutIndex = 2; /* default auto-out 2.00× */
    game.autoplayLeft = 10;
    renderControls(1);
    if (game.phase !== 'flying') launch();
  });
  els.balancePlaque.addEventListener('click', function () {
    if (game.phase === 'flying') return;
    var nb = ccRefill(game.balance, 1000); if (nb === null) return;
    var added = nb - game.balance; game.balance = nb;
    showBanner('+' + fmt(added) + ' coins refilled!');
    renderControls(1);
  });
  $('infoBtn').addEventListener('click', function () { els.helpOverlay.hidden = false; });
  $('helpClose').addEventListener('click', function () { els.helpOverlay.hidden = true; });
  els.helpOverlay.addEventListener('click', function (e) {
    if (e.target === els.helpOverlay) els.helpOverlay.hidden = true;
  });
  els.soundBtn.addEventListener('click', function () {
    soundOn = !soundOn;
    els.soundBtn.classList.toggle('off', !soundOn);
  });

  /* deterministic hooks for tests + screenshots (?demo=flying&mult=2.47 etc.) */
  function freezeAt(mult) {
    frozen = true;
    cancelAnimationFrame(raf);
    elapsed = S.timeToMultiplier(mult);
    els.multVal.textContent = fmtM(mult);
    els.multVal.className = mult >= 2 ? 'hot' : '';
    els.multSub.textContent = 'Cash out before it crashes!';
    els.rocket.classList.add('flying');
    placeRocket(drawCurve(elapsed, mult, false), -14 + Math.min(38, elapsed * 4.5));
    renderControls(mult);
  }
  window.__crashRocket = { game: game, launch: launch, freezeAt: freezeAt,
    cashOutNow: function () { settle(game.cashOut(S.multiplierAtTime(elapsed))); } };

  renderIdle();
  var q = new URLSearchParams(location.search);
  var demo = q.get('demo');
  if (demo === 'help') els.helpOverlay.hidden = false;
  else if (demo === 'flying') { launch(9.99); freezeAt(parseFloat(q.get('mult')) || 2.47); }
  else if (demo === 'win') { launch(5.25); settle(game.cashOut(2.47)); }
  else if (demo === 'crash') { launch(1.83); elapsed = S.timeToMultiplier(1.83); settle(game.crash()); }
})();
