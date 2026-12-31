'use strict';
/* Baccarat UI wiring. Logic lives in src/state.js (window.Baccarat);
 * this file only renders + animates. Deal order P,B,P,B[,P3][,B3]. */
(function () {
  var B = window.Baccarat;
  var $ = function (id) { return document.getElementById(id); };
  var store = { bal: 'casi-baccarat-balance', sound: 'casi-baccarat-sound',
                hist: 'casi-baccarat-history' };
  var saved = parseFloat(localStorage.getItem(store.bal));
  var history = [];
  try { history = JSON.parse(localStorage.getItem(store.hist) || '[]'); } catch (e) { history = []; }
  var CC = window.CasiControl || null;
  if (CC) CC.markIntegrated('baccarat');
  var game = B.createGame({ balance: CC ? CC.initialBalance(isFinite(saved) ? saved : 1000)
                                         : (isFinite(saved) ? saved : 1000), history: history });
  var soundOn = localStorage.getItem(store.sound) !== 'off';
  var coord = window.BaccaratCoordinator.createRoundCoordinator();
  var selectedChip = 25;
  var SUIT_GLYPH = { S: '♠', H: '♥', D: '♦', C: '♣' };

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
    } catch (e) { /* silent */ }
  }
  var sfx = {
    chip: function () { tone(1400, 0.06, 'triangle', 0.06); tone(2100, 0.05, 'triangle', 0.04, 0.03); },
    card: function () { tone(320, 0.09, 'triangle', 0.05); },
    win: function () { [880, 1100, 1320, 1760].forEach(function (f, i) { tone(f, 0.2, 'triangle', 0.08, i * 0.09); }); },
    lose: function () { tone(220, 0.3, 'sawtooth', 0.07); tone(165, 0.4, 'sawtooth', 0.06, 0.12); },
    tie: function () { tone(660, 0.2, 'sine', 0.08); tone(660, 0.25, 'sine', 0.08, 0.18); }
  };
  function fmt(n) {
    return (Math.round(n * 100) / 100).toLocaleString('en-US',
      { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });
  }
  function save() {
    if (CC) CC.syncBalance(game.balance);
    localStorage.setItem(store.bal, String(game.balance));
    localStorage.setItem(store.hist, JSON.stringify(game.history.slice(-200)));
  }
  function bendBanner() {
    var t = $('bannerText'), arc = $('bannerArc');
    if (!t || !arc) return;
    var w = 200;
    try { w = t.getComputedTextLength() || w; } catch (e) { /* estimate */ }
    var span = Math.min(420, w + 64), x0 = 230 - span / 2, x1 = 230 + span / 2;
    /* quadratic arc: end drop = control drop / 2; target ~9px visible bend */
    arc.setAttribute('d', 'M' + x0.toFixed(1) + ' 38 Q230 14 ' + x1.toFixed(1) + ' 38');
  }
  function banner(text, cls) {
    var b = $('banner'), t = $('bannerText');
    if (t) { t.textContent = text; } else { b.textContent = text; }
    b.setAttribute('aria-label', text);
    b.className = 'show' + (cls ? ' ' + cls : '');
    bendBanner();
  }

  /* chips */
  var chipsEl = $('chips');
  B.CHIPS.forEach(function (v) {
    var c = document.createElement('button');
    c.className = 'chip art-chip-' + v + (v === selectedChip ? ' sel' : '');
    c.dataset.v = v; c.setAttribute('aria-label', 'Chip ' + v);
    c.addEventListener('click', function () {
      selectedChip = v; sfx.chip();
      chipsEl.querySelectorAll('.chip').forEach(function (el) {
        el.classList.toggle('sel', parseInt(el.dataset.v, 10) === v);
      });
    });
    chipsEl.appendChild(c);
  });

  document.querySelectorAll('.spot').forEach(function (el) {
    el.addEventListener('click', function () {
      if (coord.isBusy()) return;
      try { B.placeBet(game, el.dataset.spot, selectedChip); }
      catch (e) { banner('Not enough coins for that bet', 'lose'); return; }
      sfx.chip(); render();
    });
  });

  function cardEl(code, third) {
    var rank = B.cardRank(code), suit = code.slice(-1);
    var el = document.createElement('div');
    el.className = 'card' + (third ? ' third' : '') +
      ((suit === 'H' || suit === 'D') ? ' red' : ' black');
    el.dataset.code = code;
    var corner = '<div class="corner tl"><span class="r">' + rank + '</span>' +
      '<span class="s">' + SUIT_GLYPH[suit] + '</span></div>';
    var corner2 = '<div class="corner br"><span class="r">' + rank + '</span>' +
      '<span class="s">' + SUIT_GLYPH[suit] + '</span></div>';
    el.innerHTML = '<div class="face">' + corner +
      '<div class="pip">' + SUIT_GLYPH[suit] + '</div>' + corner2 + '</div>';
    return el;
  }
  function placeholders() {
    ['playerCards', 'bankerCards'].forEach(function (id) {
      var wrap = $(id); wrap.innerHTML = '';
      for (var i = 0; i < 2; i++) {
        var p = document.createElement('div');
        p.className = 'card placeholder'; wrap.appendChild(p);
      }
    });
    $('playerTotal').textContent = '–'; $('bankerTotal').textContent = '–';
    $('playerHand').classList.remove('winner'); $('bankerHand').classList.remove('winner');
  }

  function renderRoads() {
    var big = $('bigRoad'); big.innerHTML = '';
    var cols = B.bigRoad(game.history).slice(-11);
    cols.forEach(function (col) {
      for (var r = 0; r < 6; r++) {
        var cell = document.createElement('div');
        if (col[r]) {
          cell.className = 'cell ' + col[r].winner;
          cell.textContent = col[r].winner === 'player' ? 'P' : 'B';
          if (col[r].ties) {
            var t = document.createElement('span'); t.className = 'ties';
            t.textContent = col[r].ties > 1 ? col[r].ties : '╱'; cell.appendChild(t);
          }
          if (col[r].playerPair || col[r].bankerPair) {
            var d = document.createElement('span'); d.className = 'pairDot'; cell.appendChild(d);
          }
        }
        big.appendChild(cell);
      }
    });
    var bead = $('beadPlate'); bead.innerHTML = '';
    game.history.slice(-54).forEach(function (h) {
      var cell = document.createElement('div');
      cell.className = 'cell ' + h.winner;
      cell.textContent = h.winner === 'player' ? 'P' : (h.winner === 'banker' ? 'B' : 'T');
      bead.appendChild(cell);
    });
    var p = game.history.filter(function (h) { return h.winner === 'player'; }).length;
    var bk = game.history.filter(function (h) { return h.winner === 'banker'; }).length;
    var ti = game.history.length - p - bk;
    $('roadStats').textContent = 'P ' + p + ' · B ' + bk + ' · T ' + ti;
  }

  function render() {
    $('balVal').textContent = fmt(game.balance);
    $('betVal').textContent = fmt(B.totalBet(game.bets));
    $('winVal').textContent = fmt(game.lastWin);
    document.querySelectorAll('.spot').forEach(function (el) {
      var amt = game.bets[el.dataset.spot] || 0;
      el.querySelector('.spotAmt').textContent = amt ? fmt(amt) : '';
      el.classList.toggle('hasBet', amt > 0);
      el.disabled = coord.isBusy();
    });
    $('dealBtn').disabled = coord.isBusy() || B.totalBet(game.bets) <= 0;
    $('clearBtn').disabled = coord.isBusy() || B.totalBet(game.bets) <= 0;
    $('rebetBtn').disabled = coord.isBusy() || B.totalBet(game.lastBets) <= 0;
    $('soundBtn').classList.toggle('muted', !soundOn);
    renderRoads();
  }

  function coinPop() {
    var layer = $('coinLayer'), bal = $('balPill').getBoundingClientRect();
    var table = $('table').getBoundingClientRect();
    for (var i = 0; i < 16; i++) {
      var c = document.createElement('div'); c.className = 'fly-coin';
      var x = table.left + table.width / 2 + (Math.random() - 0.5) * 220;
      var y = table.top + table.height / 2 + (Math.random() - 0.5) * 90;
      c.style.left = x + 'px'; c.style.top = y + 'px';
      c.style.setProperty('--dx', (bal.left + bal.width / 2 - x) + 'px');
      c.style.setProperty('--dy', (bal.top + bal.height / 2 - y) + 'px');
      c.style.animationDelay = (i * 0.04) + 's';
      layer.appendChild(c);
      setTimeout(function (el) { el.remove(); }, 1700, c);
    }
  }

  function onDeal() {
    if (coord.isBusy()) return;
    var result;
    try { coord.begin(); result = B.deal(game, window.__bacForcedCards || null); }
    catch (e) { coord.finish(); banner(e.message, 'lose'); render(); return; }
    window.__bacForcedCards = null;
    placeholders(); render();
    /* sequential reveal in deal order */
    var seq = [
      { side: 'player', idx: 0 }, { side: 'banker', idx: 0 },
      { side: 'player', idx: 1 }, { side: 'banker', idx: 1 }
    ];
    if (result.player[2]) seq.push({ side: 'player', idx: 2 });
    if (result.banker[2]) seq.push({ side: 'banker', idx: 2 });
    var shown = { player: [], banker: [] };
    seq.forEach(function (step, i) {
      setTimeout(function () {
        var cards = result[step.side];
        var wrap = $(step.side + 'Cards');
        if (step.idx < 2) wrap.children[step.idx].replaceWith(cardEl(cards[step.idx], false));
        else wrap.appendChild(cardEl(cards[step.idx], true));
        shown[step.side].push(cards[step.idx]);
        $(step.side + 'Total').textContent = B.handTotal(shown[step.side]);
        sfx.card();
        if (i === seq.length - 1) settle(result);
      }, 420 * (i + 1));
    });
  }
  function settle(result) {
    var label = result.winner === 'tie' ? 'TIE ' + result.playerTotal + ' – ' + result.bankerTotal
      : (result.winner === 'player' ? 'PLAYER' : 'BANKER') + ' WINS ' +
        result.playerTotal + ' – ' + result.bankerTotal;
    if (result.natural) label += ' · NATURAL';
    if (result.playerPair) label += ' · P PAIR';
    if (result.bankerPair) label += ' · B PAIR';
    if (result.profit > 0) { label += ' · +' + fmt(result.profit); coinPop(); sfx.win(); }
    else if (result.profit < 0) { label += ' · ' + fmt(result.profit); sfx.lose(); }
    else sfx.tie();
    banner(label, result.profit > 0 ? 'win' : (result.profit < 0 ? 'lose' : ''));
    if (result.winner !== 'tie') $(result.winner + 'Hand').classList.add('winner');
    document.querySelectorAll('.spot').forEach(function (el) {
      if ((result.breakdown[el.dataset.spot] || 0) > (result.bets[el.dataset.spot] || 0)) {
        el.classList.add('won');
        setTimeout(function () { el.classList.remove('won'); }, 2200);
      }
    });
    save(); coord.finish(); render();
    /* keep bets visible until next placement clears them (state handles) */
    game.bets = B.emptyBets(); render();
    document.querySelectorAll('.spot').forEach(function (el) {
      var amt = result.bets[el.dataset.spot] || 0;
      if (amt) { el.querySelector('.spotAmt').textContent = fmt(amt); el.classList.add('hasBet'); }
    });
    $('betVal').textContent = fmt(result.stake);
  }

  $('dealBtn').addEventListener('click', onDeal);
  $('clearBtn').addEventListener('click', function () {
    try { B.clearBets(game); } catch (e) { return; }
    sfx.chip(); banner('Place your bets'); render();
  });
  $('rebetBtn').addEventListener('click', function () {
    try { B.rebet(game); } catch (e) { banner(e.message, 'lose'); return; }
    sfx.chip(); render();
  });
  $('backBtn').addEventListener('click', function () {
    window.GamePackageAdapter.exitToLobby(window);
  });
  $('soundBtn').addEventListener('click', function () {
    soundOn = !soundOn;
    localStorage.setItem(store.sound, soundOn ? 'on' : 'off');
    render(); sfx.chip();
  });
  $('infoBtn').addEventListener('click', function () { $('modal').hidden = false; });
  $('modalClose').addEventListener('click', function () { $('modal').hidden = true; });
  $('modal').addEventListener('click', function (e) {
    if (e.target === $('modal')) $('modal').hidden = true;
  });
  $('balPill').addEventListener('click', function () {
    if (coord.isBusy()) return;
    if (CC) {
      var v = parseFloat(prompt('Load wallet — enter amount to add:', '1000'));
      if (v > 0) { CC.addWallet(v); game.balance = CC.wallet(); save();
        banner('Loaded ' + fmt(v) + ' coins', 'win'); render(); }
    } else if (game.balance < B.CHIPS[0]) {
      game.balance = 1000; save(); banner('Refilled to 1,000 coins', 'win'); render();
    }
  });

  (function buildTableau() {
    var rows = [
      ['0, 1, 2', 'Always draws'],
      ['3', 'Draws unless Player third card is 8'],
      ['4', 'Draws if Player third card is 2–7'],
      ['5', 'Draws if Player third card is 4–7'],
      ['6', 'Draws if Player third card is 6–7'],
      ['7', 'Stands']
    ];
    $('tableau').innerHTML = '<table><tr><th>Banker total</th><th>Banker action</th></tr>' +
      rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') +
      '</table>';
  })();

  function layout() { window.GamePackageLayout.applyLayout(window, document); }
  window.addEventListener('resize', layout);
  layout(); placeholders(); banner('Place your bets'); render();
  /* Test hook: deterministic shoe + state inspection (local/demo). */
  window.__bac = { game: game, logic: B, render: render };
})();
