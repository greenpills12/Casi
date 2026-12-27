'use strict';
/* Craps Pass Line — page wiring. Round logic lives in src/state.js
 * (the same module the node tests import); this file only renders it. */
(function () {
  var L = window.CrapsPassLine;
  var coord = window.CrapsCoordinator.createRoundCoordinator();
  var $ = function (id) { return document.getElementById(id); };

  var saved = null;
  try { saved = JSON.parse(localStorage.getItem('casi-craps-pass-line') || 'null'); } catch (e) { /* private mode */ }
  var state = L.createGame(saved && saved.balance > 0 ? { balance: saved.balance } : {});
  var sound = true;
  var forced = [];           // test hook queue of [d1,d2]
  var audioCtx = null;

  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8],
               5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  [$('die1'), $('die2')].forEach(function (die) {
    for (var i = 0; i < 9; i++) die.appendChild(document.createElement('i'));
  });
  function showDie(el, face) {
    var pips = el.children;
    for (var i = 0; i < 9; i++) pips[i].classList.toggle('show', PIPS[face].indexOf(i) !== -1);
  }
  showDie($('die1'), 3); showDie($('die2'), 4);

  function fmt(n) { return n.toLocaleString('en-US'); }
  function persist() {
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

  function render(result) {
    $('balVal').textContent = fmt(state.balance);
    $('winVal').textContent = fmt(state.lastWin);
    $('betValue').textContent = fmt(state.phase === 'point' ? state.wager : state.bet);
    var banner = $('banner');
    if (state.phase === 'point') {
      banner.textContent = 'POINT IS ' + state.point;
      banner.classList.add('point');
      $('puck').textContent = 'ON';
      $('puck').classList.add('on');
      $('hint').innerHTML = 'Roll <b>' + state.point + '</b> to win ' + fmt(state.wager) +
        '.<br>Roll 7 and you seven-out.';
      $('rollBtn').textContent = 'ROLL AGAIN';
    } else {
      banner.textContent = 'COME-OUT ROLL';
      banner.classList.remove('point');
      $('puck').textContent = 'OFF';
      $('puck').classList.remove('on');
      $('hint').innerHTML = '7 or 11 wins. 2, 3 or 12 loses.<br>Any other total sets the point.';
      $('rollBtn').textContent = 'ROLL DICE';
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
      $('result').textContent = state.balance > 0
        ? 'Not enough coins for that bet — lower it.'
        : 'Out of coins. Tap balance to refill 1,000.';
      $('result').className = 'bad';
    }
    if (result) {
      var msg = {
        'natural': 'Natural ' + result.total + '! You win ' + fmt(result.win) + '.',
        'craps': 'Craps ' + result.total + '. Pass line loses.',
        'point-set': result.total + ' — point is ' + result.total + '. Roll it again to win.',
        'point-win': 'Point made! ' + result.total + ' wins ' + fmt(result.win) + '.',
        'seven-out': 'Seven-out. Pass line loses.',
        'neutral': result.total + ' — no decision. Roll again.',
      }[result.outcome];
      $('result').textContent = msg;
      $('result').className = (result.outcome === 'natural' || result.outcome === 'point-win')
        ? 'good' : (result.settled ? 'bad' : '');
      var chip = document.createElement('span');
      chip.textContent = result.total;
      if (result.outcome === 'natural' || result.outcome === 'point-win') chip.className = 'win';
      if (result.outcome === 'craps' || result.outcome === 'seven-out') chip.className = 'lose';
      var hist = $('history');
      hist.appendChild(chip);
      while (hist.children.length > 14) hist.removeChild(hist.firstChild);
    }
    persist();
  }

  function doRoll() {
    try { coord.begin(); } catch (e) { return; }   // duplicate-roll guard
    var faces = forced.length ? forced.shift() : L.rollDice();
    var d1 = $('die1'), d2 = $('die2');
    d1.classList.add('tumbling'); d2.classList.add('tumbling');
    $('rollBtn').disabled = true;
    beep(220, 0.08, 'triangle');
    var ticks = 0;
    var iv = setInterval(function () {
      var f = L.rollDice();
      showDie(d1, f[0]); showDie(d2, f[1]);
      if (++ticks >= 7) {
        clearInterval(iv);
        d1.classList.remove('tumbling'); d2.classList.remove('tumbling');
        showDie(d1, faces[0]); showDie(d2, faces[1]);   // land on the real faces
        var result;
        try {
          result = L.roll(state, faces[0], faces[1]);
        } catch (e) {
          coord.finish();
          $('result').textContent = 'Not enough coins for that bet.';
          $('result').className = 'bad';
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
    }, 85);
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
  document.querySelector('.pill').addEventListener('click', function () {
    if (state.balance === 0 && state.phase === 'comeout') {
      state.balance = 1000;
      $('result').textContent = 'Refilled 1,000 coins. Place your bet.';
      $('result').className = '';
      render();
    }
  });
  $('backBtn').addEventListener('click', function () { window.GamePackageAdapter.exitToLobby(); });
  $('infoBtn').addEventListener('click', function () { $('modal').classList.add('open'); });
  $('closeBtn').addEventListener('click', function () { $('modal').classList.remove('open'); });
  $('modal').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('open'); });
  $('soundBtn').addEventListener('click', function () {
    sound = !sound;
    this.textContent = sound ? '♪' : '✕';
    if (sound) beep(660, 0.08);
  });
  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space') { e.preventDefault(); doRoll(); }
    if (e.code === 'Escape') $('modal').classList.remove('open');
  });
  function layout() { window.GamePackageLayout.applyLayout(window, document); }
  window.addEventListener('resize', layout);
  layout();
  render();

  /* Test hook (documented in docs/test-report.md): lets the browser
   * self-test force exact dice faces and read state. Not a cheat UI. */
  window.CrapsGame = {
    state: state,
    forceNextRoll: function (d1, d2) { forced.push([d1, d2]); },
    roll: doRoll,
    isRolling: function () { return coord.isRolling(); },
  };
})();
