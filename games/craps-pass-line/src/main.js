'use strict';
/* Craps Pass Line — page wiring. Round logic lives in src/state.js
 * (the same module the node tests import); this file only renders it. */
(function () {
  var L = window.CrapsPassLine;
  var coord = window.CrapsCoordinator.createRoundCoordinator();
  var $ = function (id) { return document.getElementById(id); };

  var saved = null;
  try { saved = JSON.parse(localStorage.getItem('casi-craps-pass-line') || 'null'); } catch (e) { /* private mode */ }
  var CC = window.CasiControl || null;
  if (CC) CC.markIntegrated('craps-pass-line');
  var state = L.createGame({ balance: CC ? CC.initialBalance(saved && saved.balance > 0 ? saved.balance : 1000)
                                          : (saved && saved.balance > 0 ? saved.balance : 1000) });
  var sound = true;
  var forced = [];           // test hook queue of [d1,d2]
  var audioCtx = null;

  /* Pure 2D dice (v1.4.0): big glossy red rounded squares with
   * white pips — readable at phone size, no WebGL, no library.
   * Game logic (src/state.js) decides the faces; this only shows
   * them with a Ludo-style hop: faces cycle fast then slow, dice
   * bounce with a wobble, shadow squashes, settle bounce lands
   * exactly on the rolled faces. */
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8],
               5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  var diceEls = [$('die1'), $('die2')];
  diceEls.forEach(function (el) {
    var face = document.createElement('div'); face.className = 'die-face';
    for (var i = 0; i < 9; i++) {
      var pip = document.createElement('span'); pip.className = 'pip';
      face.appendChild(pip);
    }
    el.appendChild(face);
    var shadow = document.createElement('div'); shadow.className = 'die-shadow';
    el.appendChild(shadow);
    el.setAttribute('role', 'img');
  });
  function showDie(el, face) {
    el.dataset.face = face;
    el.setAttribute('aria-label', 'Die showing ' + face);
    var pips = el.querySelectorAll('.pip');
    for (var i = 0; i < 9; i++)
      pips[i].classList.toggle('on', PIPS[face].indexOf(i) !== -1);
  }
  showDie(diceEls[0], 3); showDie(diceEls[1], 4);

  var reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function animateDice(faces, done) {
    if (reducedMotion) {
      diceEls.forEach(function (el, idx) {
        el.style.transition = 'opacity .12s'; el.style.opacity = '0.25';
        setTimeout(function () {
          showDie(el, faces[idx]); el.style.opacity = '1';
        }, 120);
      });
      setTimeout(done, 260);
      return;
    }
    var t0 = Date.now();
    var dice = diceEls.map(function (el, idx) {
      return { el: el, shadow: el.querySelector('.die-shadow'),
               start: idx * 130, dur: 720, nextFace: 0, gap: 55,
               shown: +el.dataset.face || 1 };
    });
    function frame() {
      var now = Date.now() - t0, allDone = true;
      dice.forEach(function (d, idx) {
        var t = (now - d.start) / d.dur;
        if (t < 0) { allDone = false; return; }
        if (t >= 1) {
          showDie(d.el, faces[idx]);
          d.el.style.transform = '';
          d.shadow.style.transform = ''; d.shadow.style.opacity = '';
          return;
        }
        allDone = false;
        /* face cycling: fast, then slowing (Ludo tumble) */
        if (now >= d.nextFace) {
          var f = d.shown;
          while (f === d.shown) f = 1 + Math.floor(Math.random() * 6);
          d.shown = f; showDie(d.el, f);
          d.gap *= 1.38; d.nextFace = now + d.gap;
        }
        /* hop: three decaying bounces, wobble, squash on settle */
        var hop = Math.abs(Math.sin(t * Math.PI * 3)) * (1 - t);
        var y = -hop * 40;
        var rot = Math.sin(t * Math.PI * 4 + idx * 1.7) * (1 - t) * 20;
        var scale = 1 + hop * 0.10;
        var squash = t > 0.86 ? 1 - Math.sin((t - 0.86) / 0.14 * Math.PI) * 0.10 : 1;
        d.el.style.transform = 'translateY(' + y.toFixed(1) + 'px) rotate(' +
          rot.toFixed(1) + 'deg) scale(' + scale.toFixed(3) + ',' +
          (scale * squash).toFixed(3) + ')';
        var sh = 1 - hop * 0.45;
        d.shadow.style.transform = 'scaleX(' + sh.toFixed(3) + ')';
        d.shadow.style.opacity = (1 - hop * 0.55).toFixed(3);
      });
      if (!allDone) setTimeout(frame, 16);
      else done();
    }
    frame();
  }
  function fmt(n) { return n.toLocaleString('en-US'); }
  /* Banner message rides a clearly bent SVG arc (Lesson 2 round 2:
   * the first arc was too subtle — short messages sat on its flat
   * centre and looked straight). The arc is refitted to each message:
   * span = text width + 56, curvature chosen so the text ends drop
   * ~9px below the centre (never under ~7px), short or long. */
  function bendResult() {
    var tp = $('resultText'), arc = $('resultArc');
    var w = 0;
    try { w = tp.getComputedTextLength(); } catch (e) { /* fall back below */ }
    if (!w || !isFinite(w)) w = (tp.textContent || '').length * 7.5;
    w = Math.max(90, Math.min(336, w));
    var coin = $('resultCoin');
    if (coin && !coin.hidden) {
      var scale = ($('resultSvg').clientHeight || 52) / 52;
      coin.style.left = Math.max(14, 220 - (w * scale) / 2 - 29) + 'px';
    }
    var span = Math.min(392, w + 56);
    var delta = (w / 2) / span;
    var diff = Math.min(30, 9 / (2 * delta * delta));
    var y0 = 44, yc = y0 - diff;
    arc.setAttribute('d', 'M' + (210 - span / 2).toFixed(1) + ' ' + y0 +
      ' Q210 ' + yc.toFixed(1) + ' ' + (210 + span / 2).toFixed(1) + ' ' + y0);
  }
  function setResult(msg, cls) {
    $('resultText').textContent = msg;
    $('resultCoin').hidden = !(/win|Refilled/i.test(msg) && /\d/.test(msg));
    $('result').setAttribute('aria-label', msg);
    $('result').className = cls || '';
    bendResult();
  }
  function persist() {
    if (CC) CC.syncBalance(state.balance);
    try { localStorage.setItem('casi-craps-pass-line', JSON.stringify({ balance: state.balance })); } catch (e) { /* ignore */ }
  }
  function beep(freq, dur, type) {
    if (!sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) { /* audio unavailable */ }
  }

  function placePuck() {
    var puck = $('puck'), row = $('pointRow');
    var target = null;
    if (state.phase === 'point') {
      target = row.querySelector('.num[data-n="' + state.point + '"]');
    } else {
      target = $('pointLabel');
    }
    if (target) {
      var tr = target.getBoundingClientRect(), rr = row.getBoundingClientRect();
      puck.style.left = (tr.left - rr.left + tr.width / 2 - puck.offsetWidth / 2) + 'px';
    }
  }

  function render(result) {
    $('balVal').textContent = fmt(state.balance);
    $('winVal').textContent = fmt(state.lastWin);
    $('betValue').textContent = fmt(state.phase === 'point' ? state.wager : state.bet);
    var banner = $('banner');
    if (state.phase === 'point') {
      banner.textContent = 'POINT IS ' + state.point;
      banner.classList.add('point');
      $('puck').setAttribute('aria-label','Puck on, point is '+state.point);
      $('puck').classList.add('on');
      $('puckLabel').textContent = 'ON';
      $('rollLabel').textContent = 'ROLL';
    } else {
      banner.textContent = 'COME-OUT ROLL';
      banner.classList.remove('point');
      $('puck').setAttribute('aria-label','Puck off');
      $('puck').classList.remove('on');
      $('puckLabel').textContent = 'OFF';
      $('rollLabel').textContent = 'ROLL';
    }
    document.querySelectorAll('.num').forEach(function (el) {
      el.classList.toggle('on', state.phase === 'point' && +el.dataset.n === state.point);
    });
    var locked = state.phase === 'point' || coord.isRolling();
    document.querySelectorAll('.chip').forEach(function (c) {
      c.disabled = locked;
      c.classList.toggle('sel', +c.dataset.v === state.bet);
    });
    $('betMinus').disabled = locked;
    $('betPlus').disabled = locked;
    $('rollBtn').disabled = coord.isRolling() ||
      (state.phase === 'comeout' && state.bet > state.balance);
    if (state.phase === 'comeout' && state.bet > state.balance && !coord.isRolling()) {
      setResult(state.balance > 0
        ? 'Not enough coins for that bet — lower it.'
        : 'Out of coins. Tap balance to refill 1,000.', 'bad');
    }
    if (result) {
      var msg = {
        'natural': 'Natural ' + result.total + '! You win ' + fmt(result.win) + '.',
        'craps': 'Craps ' + result.total + '. Pass line loses.',
        'point-set': 'Point is ' + result.total + ' — roll it again to win!',
        'point-win': 'Point made! ' + result.total + ' wins ' + fmt(result.win) + '.',
        'seven-out': 'Seven-out. Pass line loses.',
        'neutral': result.total + ' — roll again!',
      }[result.outcome];
      setResult(msg, (result.outcome === 'natural' || result.outcome === 'point-win')
        ? 'good' : (result.settled ? 'bad' : ''));
      var chip = document.createElement('span');
      chip.textContent = result.total;
      if (result.outcome === 'natural' || result.outcome === 'point-win') chip.className = 'win';
      if (result.outcome === 'craps' || result.outcome === 'seven-out') chip.className = 'lose';
      var hist = $('history');
      hist.appendChild(chip);
      while (hist.children.length > 14) hist.removeChild(hist.firstChild);
    }
    persist();
    placePuck();
  }

  function settleRoll(faces) {
    var result;
    try {
      result = L.roll(state, faces[0], faces[1]);
    } catch (e) {
      coord.finish();
      setResult('Not enough coins for that bet.', 'bad');
      render();
      return;
    }
    window.GamePackageEvents.validateEvent('roll', result);
    if (result.outcome === 'point-set') window.GamePackageEvents.validateEvent('point-set', result);
    if (result.settled) window.GamePackageEvents.validateEvent('settled', result);
    if (result.outcome === 'natural' || result.outcome === 'point-win') { beep(880, 0.25); setTimeout(function () { beep(1320, 0.3); }, 130); }
    else if (result.settled) beep(160, 0.3, 'sawtooth');
    else beep(520, 0.12);
    coord.finish();
    render(result);
  }

  function doRoll() {
    try { coord.begin(); } catch (e) { return; }   // duplicate-roll guard
    var faces = forced.length ? forced.shift() : L.rollDice(null, state);
    $('rollBtn').disabled = true;
    beep(220, 0.08, 'triangle');
    animateDice(faces, function () { settleRoll(faces); });
  }

  $('rollBtn').addEventListener('click', doRoll);
  document.querySelectorAll('.chip').forEach(function (c) {
    c.addEventListener('click', function () {
      try { L.setBet(state, +c.dataset.v); beep(660, 0.06); render(); } catch (e) { /* locked */ }
    });
  });
  $('betMinus').addEventListener('click', function () {
    var i = L.CHIPS.indexOf(state.bet);
    try { L.setBet(state, L.CHIPS[Math.max(0, i - 1)]); render(); } catch (e) { /* locked */ }
  });
  $('betPlus').addEventListener('click', function () {
    var i = L.CHIPS.indexOf(state.bet);
    try { L.setBet(state, L.CHIPS[Math.min(L.CHIPS.length - 1, i + 1)]); render(); } catch (e) { /* locked */ }
  });
  $('balPill').addEventListener('click', function () {
    if (state.phase !== 'comeout' || state.wager > 0) return;
    if (CC) {
      var v = parseFloat(prompt('Load wallet — enter amount to add:', '1000'));
      if (v > 0) { CC.addWallet(v); state.balance = CC.wallet();
        setResult('Loaded ' + fmt(v) + ' coins. Place your bet.', ''); render(); }
    } else if (state.balance === 0) {
      state.balance = 1000;
      setResult('Refilled 1,000 coins. Place your bet.', '');
      render();
    }
  });
  $('backBtn').addEventListener('click', function () { window.GamePackageAdapter.exitToLobby(); });
  $('infoBtn').addEventListener('click', function () { $('modal').classList.add('open'); });
  $('closeBtn').addEventListener('click', function () { $('modal').classList.remove('open'); });
  $('modal').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('open'); });
  $('soundBtn').addEventListener('click', function () {
    sound = !sound;
    this.classList.toggle('muted', !sound);
    if (sound) beep(660, 0.08);
  });
  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space') { e.preventDefault(); doRoll(); }
    if (e.code === 'Escape') $('modal').classList.remove('open');
  });
  function layout() { window.GamePackageLayout.applyLayout(window, document); }
  window.addEventListener('resize', function () { layout(); placePuck(); });
  layout();
  render();
  bendResult();
  setTimeout(placePuck, 650);
  window.addEventListener('load', placePuck);

  /* Test hook (documented in docs/test-report.md): lets the browser
   * self-test force exact dice faces and read state. Not a cheat UI. */
  window.CrapsGame = {
    state: state,
    forceNextRoll: function (d1, d2) { forced.push([d1, d2]); },
    roll: doRoll,
    isRolling: function () { return coord.isRolling(); },
    diceFaces: function () { return [+$('die1').dataset.face, +$('die2').dataset.face]; },
    diceEngine: function () { return '2d'; },
  };
})();
