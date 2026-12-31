'use strict';
/* Cleopatra Mines UI wiring. Logic lives in src/state.js
 * (window.CleopatraMines); this file only renders + animates. */
(function () {
  var M = window.CleopatraMines;
  var $ = function (id) { return document.getElementById(id); };
  var store = { bal: 'casi-cleopatra-mines-balance', sound: 'casi-cleopatra-mines-sound',
                session: 'casi-cleopatra-mines-session' };
  var saved = parseInt(localStorage.getItem(store.bal), 10);
  var CC = window.CasiControl || null;
  if (CC) CC.markIntegrated('cleopatra-mines');
  var game = M.createGame({ balance: CC ? CC.initialBalance(isFinite(saved) ? saved : 1000)
                                         : (isFinite(saved) ? saved : 1000), bet: 10, mines: 3 });
  var soundOn = localStorage.getItem(store.sound) !== 'off';
  var coord = window.CleopatraCoordinator.createRoundCoordinator();
  var tiles = [];

  /* --- sound: tiny WebAudio synth, no assets --- */
  var actx = null;
  function tone(freq, dur, type, gain, when) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      var t = actx.currentTime + (when || 0);
      g.gain.setValueAtTime(gain || 0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(actx.destination); o.start(t); o.stop(t + dur);
    } catch (e) { /* audio unavailable: stay silent */ }
  }
  var sfx = {
    click: function () { tone(660, 0.07, 'triangle', 0.05); },
    sphinx: function (n) { tone(520 + n * 60, 0.16, 'sine', 0.09); tone(780 + n * 60, 0.2, 'sine', 0.06, 0.07); },
    mine: function () { tone(110, 0.45, 'sawtooth', 0.12); tone(70, 0.55, 'square', 0.08, 0.05); },
    cash: function () { [880, 1100, 1320, 1760].forEach(function (f, i) { tone(f, 0.18, 'triangle', 0.08, i * 0.08); }); },
  };

  function fmt(n) { return n.toLocaleString('en-US'); }
  function saveBal() {
    if (CC) CC.syncBalance(game.balance);
    localStorage.setItem(store.bal, String(game.balance));
    if (game.phase === 'playing') {
      localStorage.setItem(store.session, JSON.stringify({
        balance: game.balance, bet: game.bet, mines: game.mines,
        board: game.board, picked: game.picked, roundId: game.roundId }));
    } else localStorage.removeItem(store.session);
  }
  function restoreSession() {
    try {
      var raw = localStorage.getItem(store.session);
      if (!raw) return false;
      var s = JSON.parse(raw);
      if (!s || !Array.isArray(s.board) || s.board.length !== M.TILES) return false;
      game.balance = (CC && CC.wallet() !== null) ? CC.wallet() : s.balance;
      game.bet = s.bet; game.mines = s.mines;
      game.board = s.board; game.picked = s.picked || [];
      game.roundId = s.roundId || 1; game.phase = 'playing';
      buildBoard();
      game.picked.forEach(function (i, n) {
        tiles[i].classList.add('sphinx');
        var badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = 'x' + M.multiplierFor(game.mines, n + 1).toFixed(2);
        tiles[i].appendChild(badge);
      });
      banner('Round restored — cash out or pick again');
      return true;
    } catch (e) { return false; }
  }
  function banner(text, cls) {
    var b = $('banner'); b.textContent = text;
    b.className = 'show' + (cls ? ' ' + cls : '') +
      (/\+\d|\d coins/.test(text) ? ' has-coin' : '');
  }
  function hideBanner() { $('banner').className = ''; }

  function buildBoard() {
    var board = $('board'); board.innerHTML = ''; tiles = [];
    for (var i = 0; i < M.TILES; i++) {
      var t = document.createElement('button');
      t.className = 'tile'; t.dataset.i = i;
      t.setAttribute('aria-label', 'Tile ' + (i + 1));
      t.addEventListener('click', onTile);
      board.appendChild(t); tiles.push(t);
    }
  }

  function render() {
    var playing = game.phase === 'playing';
    var safe = M.maxPicksFor(game.mines);
    $('balVal').textContent = fmt(game.balance);
    $('betVal').textContent = game.bet.toFixed(2);
    $('minesVal').textContent = game.mines;
    $('remainVal').textContent = safe - game.picked.length;
    $('maxVal').textContent = fmt(M.maxPrize(game));
    $('foundVal').textContent = game.picked.length + ' / ' + safe;
    $('multVal').textContent = 'x' + M.multiplierFor(game.mines, game.picked.length).toFixed(2);
    $('nextVal').textContent = playing ? fmt(M.nextPrize(game)) : '—';
    $('infoBet').textContent = fmt(game.bet);
    $('infoBal').textContent = fmt(game.balance);
    $('infoWin').textContent = fmt(playing ? (CC ? CC.adjustPayout(M.currentPrize(game), game.bet, 'cleopatra-mines') : M.currentPrize(game)) : game.lastWin);
    var play = $('playBtn');
    if (playing) {
      play.classList.add('cashout');
      $('playLabel').textContent = 'CASH OUT: ' + fmt(M.currentPrize(game));
      play.disabled = game.picked.length === 0;
    } else {
      play.classList.remove('cashout');
      $('playLabel').textContent = 'PLAY!';
      play.disabled = game.balance < game.bet;
    }
    ['betMinus', 'betPlus', 'minesMinus', 'minesPlus'].forEach(function (id) {
      $(id).disabled = playing;
    });
    tiles.forEach(function (t, i) {
      var picked = game.picked.indexOf(i) !== -1;
      t.disabled = !playing || picked;
    });
    $('soundBtn').classList.toggle('muted', !soundOn);
  }

  function revealAll(hitIndex) {
    tiles.forEach(function (t, i) {
      if (game.picked.indexOf(i) !== -1) return;
      if (game.board[i]) { t.classList.add('mine'); if (i !== hitIndex) t.classList.add('dim'); }
      else t.classList.add('dim');
      t.disabled = true;
    });
  }
  function coinPop() {
    var layer = $('coinLayer'), bal = $('balPill').getBoundingClientRect();
    var board = $('board').getBoundingClientRect();
    for (var i = 0; i < 14; i++) {
      var c = document.createElement('div'); c.className = 'fly-coin';
      var x = board.left + board.width / 2 + (Math.random() - 0.5) * 160;
      var y = board.top + board.height / 2 + (Math.random() - 0.5) * 120;
      c.style.left = x + 'px'; c.style.top = y + 'px';
      c.style.setProperty('--dx', (bal.left + bal.width / 2 - x) + 'px');
      c.style.setProperty('--dy', (bal.top + bal.height / 2 - y) + 'px');
      c.style.animationDelay = (i * 0.04) + 's';
      layer.appendChild(c);
      setTimeout(function (el) { el.remove(); }, 1600, c);
    }
  }

  function onTile(ev) {
    if (coord.isBusy()) return;
    var i = parseInt(ev.currentTarget.dataset.i, 10);
    var r;
    try { coord.begin(); r = M.pick(game, i); }
    catch (e) { coord.finish(); return; }
    var t = tiles[i];
    if (r.mine) {
      t.classList.add('mine'); sfx.mine();
      revealAll(i);
      banner('SCARAB MINE! Prize lost.', 'lose');
      saveBal(); render(); coord.finish();
      return;
    }
    t.classList.add('sphinx');
    var badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = 'x' + r.multiplier.toFixed(2);
    t.appendChild(badge);
    sfx.sphinx(r.picks);
    if (r.done) {
      revealAll(-1); coinPop(); sfx.cash();
      banner('MAX WIN! +' + fmt(r.win), 'win');
      saveBal();
    } else {
      banner('+' + fmt(r.prize) + ' — cash out or pick again');
    }
    saveBal(); render();
    setTimeout(function () { coord.finish(); }, 200);
  }

  function onPlay() {
    if (game.phase === 'playing') {
      var r;
      try { r = M.cashOut(game); } catch (e) { return; }
      revealAll(-1); coinPop(); sfx.cash();
      banner('CASHED OUT +' + fmt(r.win) + ' (x' + r.multiplier.toFixed(2) + ')', 'win');
      saveBal(); render();
      return;
    }
    try { M.start(game, window.__cleoForcedMines || null); }
    catch (e) { banner('Not enough coins — tap balance to refill', 'lose'); return; }
    buildBoard(); hideBanner(); sfx.click();
    banner('Find the Sphinx — avoid ' + game.mines + ' Scarab Mines');
    saveBal(); render();
  }

  function stepBet(dir) {
    var steps = M.BET_STEPS, i = steps.indexOf(game.bet);
    i = Math.max(0, Math.min(steps.length - 1, (i === -1 ? 3 : i) + dir));
    try { M.setBet(game, steps[i]); } catch (e) { return; }
    sfx.click(); render();
  }
  function stepMines(dir) {
    var opts = M.MINES_OPTIONS, i = opts.indexOf(game.mines);
    i = Math.max(0, Math.min(opts.length - 1, i + dir));
    try { M.setMines(game, opts[i]); } catch (e) { return; }
    if (game.phase !== 'playing') buildBoard();
    sfx.click(); render();
  }

  $('playBtn').addEventListener('click', onPlay);
  $('betMinus').addEventListener('click', function () { stepBet(-1); });
  $('betPlus').addEventListener('click', function () { stepBet(1); });
  $('minesMinus').addEventListener('click', function () { stepMines(-1); });
  $('minesPlus').addEventListener('click', function () { stepMines(1); });
  $('backBtn').addEventListener('click', function () {
    window.GamePackageAdapter.exitToLobby(window);
  });
  $('soundBtn').addEventListener('click', function () {
    soundOn = !soundOn;
    localStorage.setItem(store.sound, soundOn ? 'on' : 'off');
    render(); sfx.click();
  });
  $('infoBtn').addEventListener('click', function () { $('modal').hidden = false; });
  $('modalClose').addEventListener('click', function () { $('modal').hidden = true; });
  $('modal').addEventListener('click', function (e) {
    if (e.target === $('modal')) $('modal').hidden = true;
  });
  $('balPill').addEventListener('click', function () {
    if (game.phase === 'playing') return;
    if (CC) {
      var v = parseFloat(prompt('Load wallet — enter amount to add:', '1000'));
      if (v > 0) { CC.addWallet(v); game.balance = CC.wallet(); saveBal();
        banner('Loaded ' + fmt(v) + ' coins', 'win'); render(); }
    } else if (game.balance < M.BET_STEPS[0]) {
      game.balance = 1000; saveBal(); banner('Refilled to 1,000 coins', 'win'); render();
    }
  });

  (function buildPayTable() {
    var cols = M.MINES_OPTIONS, html = '<table><tr><th>Pick</th>' +
      cols.map(function (m) { return '<th>' + m + ' mines</th>'; }).join('') + '</tr>';
    for (var pick = 1; pick <= 24; pick++) {
      html += '<tr><td>' + pick + '</td>' + cols.map(function (m) {
        var row = M.PAYTABLE[m];
        return '<td>' + (pick <= row.length ? 'x' + row[pick - 1].toFixed(2) : '—') + '</td>';
      }).join('') + '</tr>';
    }
    $('payTable').innerHTML = html + '</table>';
  })();
  function layout() { window.GamePackageLayout.applyLayout(window, document); }
  window.addEventListener('resize', layout);
  layout(); buildBoard(); restoreSession(); render();
  /* Test hook: deterministic boards + state inspection (local/demo). */
  window.__cleo = { game: game, logic: M, render: render };
})();
