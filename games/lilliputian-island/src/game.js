// Lilliputian Island — page controller. Logic lives in src/state.js;
// this file only animates the outcome the logic already decided.
(function () {
  'use strict';
  var S = window.LilliputianState;
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return n.toLocaleString('en-US'); };
  var NAMES = { wild:'Gulliver (Wild)', scatter:'Treasure Chest', king:'King', queen:'Queen',
    soldier:'Soldier', ship:'Ship', castle:'Castle', rope:'Ropes', coin:'Gold Coin', egg:'Egg' };

  var game = S.createGame();
  try {
    var saved = JSON.parse(localStorage.getItem('lilliputian-island') || 'null');
    if (saved && typeof saved.balance === 'number') {
      // Shared wallet (CasiControl, via createGame) wins over per-game saved balance.
      if (!window.CasiControl) game.balance = saved.balance;
      game.betIndex = saved.betIndex || 1;
    }
  } catch (e) { /* fresh start */ }
  var soundOn = true, turbo = false, spinning = false;
  var autoLeft = 0, forcedGrids = [];
  var audioCtx = null;

  // build reel cells [reel][row]
  var cells = [];
  var reelsEl = $('reels');
  for (var row = 0; row < 3; row++) {
    for (var reel = 0; reel < 5; reel++) {
      var cell = document.createElement('div');
      cell.className = 'cell';
      cell.innerHTML = '<div class="sym"></div>';
      cell.dataset.reel = reel; cell.dataset.row = row;
      reelsEl.appendChild(cell);
      (cells[reel] = cells[reel] || [])[row] = cell;
    }
  }
  function setSym(reel, row, sym) {
    cells[reel][row].firstChild.style.backgroundImage =
      'var(--art-sym-' + sym + ')';
    cells[reel][row].dataset.sym = sym;
  }
  var startGrid = [['king','ship','egg'],['queen','coin','castle'],['wild','soldier','rope'],
                   ['scatter','queen','ship'],['castle','egg','king']];
  startGrid.forEach(function (col, r) { col.forEach(function (s, rw) { setSym(r, rw, s); }); });

  function beep(freq, dur, type, vol) {
    if (!soundOn) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(vol || 0.08, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) { /* audio unavailable */ }
  }
  function save() {
    try { localStorage.setItem('lilliputian-island',
      JSON.stringify({ balance: game.balance, betIndex: game.betIndex })); } catch (e) {}
  }
  function render() {
    $('balVal').textContent = fmt(game.balance);
    $('betVal').textContent = fmt(S.BETS[game.betIndex]);
    $('winVal').textContent = fmt(game.lastWin);
    $('refillBtn').hidden = !(game.balance < S.BETS[0] && game.freeSpinsLeft === 0);
    var inFS = game.freeSpinsLeft > 0;
    $('fsBanner').hidden = !inFS;
    if (inFS) { $('fsLeft').textContent = game.freeSpinsLeft;
                $('fsMult').textContent = game.fsMultiplier; }
    $('spinLabel').textContent = inFS ? 'FREE SPIN' : 'SPIN';
    save();
  }
  function message(t) {
    var el = $('message');
    el.classList.remove('win');
    el.removeAttribute('aria-label');
    el.textContent = t;
  }
  // Win banner (presentation only): green coin + amount on one centreline,
  // identical line wins grouped into icon chips (egg x3, 2 lines) instead
  // of a duplicated text list. Amounts/counts come straight from res.
  function winMessage(res) {
    var el = $('message');
    var groups = [], seen = {};
    res.wins.forEach(function (w) {
      var key = w.symbol + 'x' + w.count;
      if (!seen[key]) { seen[key] = { symbol: w.symbol, count: w.count, lines: 0 }; groups.push(seen[key]); }
      seen[key].lines++;
    });
    if (res.scatterWin > 0) groups.push({ symbol: 'scatter', count: res.scatterCount, lines: 0 });
    var plain = (res.inFreeSpins ? 'Ropes \u00d7' + res.multiplier + ' \u2014 ' : '') +
      'Win ' + fmt(res.totalWin) + (groups.length ? ' \u00b7 ' + groups.map(function (g) {
        return NAMES[g.symbol] + ' \u00d7' + g.count + (g.lines > 1 ? ' on ' + g.lines + ' lines' : '');
      }).join(', ') : '');
    el.classList.add('win');
    el.setAttribute('aria-label', plain);
    el.textContent = '';
    var top = document.createElement('span');
    top.className = 'winTop'; top.setAttribute('aria-hidden', 'true');
    if (res.inFreeSpins) {
      var ropes = document.createElement('span');
      ropes.className = 'ropesChip'; ropes.textContent = 'ROPES \u00d7' + res.multiplier;
      top.appendChild(ropes);
    }
    var coin = document.createElement('i'); coin.className = 'coinIcon winCoin';
    var amt = document.createElement('b'); amt.className = 'winAmt';
    amt.textContent = 'WIN ' + fmt(res.totalWin);
    top.appendChild(coin); top.appendChild(amt);
    el.appendChild(top);
    if (groups.length) {
      var row = document.createElement('span');
      row.className = 'winChips'; row.setAttribute('aria-hidden', 'true');
      groups.slice(0, 3).forEach(function (g) {
        var chip = document.createElement('span'); chip.className = 'winChip';
        var sym = document.createElement('i'); sym.className = 'winSym';
        sym.style.backgroundImage = 'var(--art-sym-' + g.symbol + ')';
        var txt = document.createElement('span');
        txt.textContent = '\u00d7' + g.count;
        chip.appendChild(sym); chip.appendChild(txt);
        if (g.lines > 1) {
          var badge = document.createElement('em');
          badge.textContent = g.lines + ' lines';
          chip.appendChild(badge);
        }
        row.appendChild(chip);
      });
      if (groups.length > 3) {
        var more = document.createElement('span');
        more.className = 'winChip more'; more.textContent = '+' + (groups.length - 3) + ' more';
        row.appendChild(more);
      }
      el.appendChild(row);
    }
  }
  function popMessage(label, amount) {
    var el = $('winPop');
    el.textContent = '';
    var txt = document.createElement('span'); txt.textContent = label;
    el.appendChild(txt);
    if (amount != null) {
      var coin = document.createElement('i'); coin.className = 'coinIcon popCoin';
      var amt = document.createElement('span'); amt.textContent = fmt(amount);
      el.appendChild(coin); el.appendChild(amt);
    }
    el.hidden = false;
  }

  function clearWinMarks() {
    cells.flat().forEach(function (c) { c.classList.remove('win', 'dim', 'land'); });
    $('winPop').hidden = true;
  }
  function showResult(res) {
    clearWinMarks();
    var winCells = {};
    res.wins.forEach(function (w) { w.cells.forEach(function (c) { winCells[c[0] + ',' + c[1]] = 1; }); });
    res.scatterCells.forEach(function (c) { winCells[c[0] + ',' + c[1]] = 1; });
    var anyWin = res.totalWin > 0;
    cells.forEach(function (col, r) { col.forEach(function (c, rw) {
      if (winCells[r + ',' + rw]) c.classList.add('win');
      else if (anyWin) c.classList.add('dim');
    }); });
    if (res.freeSpinsAwarded && !res.inFreeSpins) {
      message('Treasure! ' + res.freeSpinsAwarded + ' FREE SPINS — the islanders tie their ropes!');
      popMessage(res.freeSpinsAwarded + ' FREE SPINS');
      [523, 659, 784, 1046].forEach(function (f, i) {
        setTimeout(function () { beep(f, 0.22, 'triangle', 0.1); }, i * 130); });
    } else if (res.inFreeSpins && res.freeSpinsLeft === 0) {
      message('Free spins over — total win ' + fmt(res.fsTotalWin) + ' coins!');
      if (res.fsTotalWin > 0) popMessage('WIN', res.fsTotalWin);
    } else if (anyWin) {
      winMessage(res);
      if (res.totalWin >= res.bet * 10) {
        popMessage('BIG WIN', res.totalWin);
      }
      beep(880, 0.18, 'triangle', 0.09); setTimeout(function () { beep(1174, 0.22, 'triangle', 0.09); }, 120);
    } else {
      message(res.inFreeSpins ? 'No win — the ropes hold at ×' + game.fsMultiplier + '.'
                              : 'No win. The tiny islanders cheer… this time.');
    }
    render();
  }


  function rollReels(finalGrid, done) {
    var rr = reelsEl.getBoundingClientRect();
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { done(); return; }
    var landed = 0;
    [0,1,2,3,4].forEach(function (reel) {
      var top = cells[reel][0].getBoundingClientRect(), bot = cells[reel][2].getBoundingClientRect();
      var cellH = top.height, gap = (bot.top - top.top) / 2 - cellH;
      var col = document.createElement('div'); col.className = 'rollCol';
      col.style.left = (top.left - rr.left) + 'px'; col.style.top = (top.top - rr.top) + 'px';
      col.style.width = top.width + 'px'; col.style.height = (bot.bottom - top.top) + 'px';
      var strip = document.createElement('div'); strip.className = 'rollStrip'; strip.style.gap = gap + 'px';
      var syms = finalGrid[reel].slice();
      for (var i = 0; i < 14 + reel * 3; i++) syms.push(S.SYMBOLS[Math.floor(Math.random() * S.SYMBOLS.length)]);
      syms.forEach(function (sym) {
        var t = document.createElement('div'); t.className = 'cell';
        t.style.width = top.width + 'px'; t.style.height = cellH + 'px';
        t.innerHTML = '<div class="sym" style="background-image:var(--art-sym-' + sym + ')"></div>';
        strip.appendChild(t);
      });
      col.appendChild(strip); reelsEl.appendChild(col);
      var dist = (syms.length - 3) * (cellH + gap);
      var dur = (turbo ? 380 : 900) + reel * (turbo ? 90 : 230);
      var anim = strip.animate([
        { transform: 'translateY(' + (-dist) + 'px)', filter: 'blur(5px) brightness(1.1)', offset: 0 },
        { transform: 'translateY(' + (-dist * .16) + 'px)', filter: 'blur(4px) brightness(1.12)', offset: .55 },
        { transform: 'translateY(0px)', filter: 'blur(0px)', offset: .88 },
        { transform: 'translateY(' + (cellH * .10) + 'px)', filter: 'blur(0px)', offset: .93 },
        { transform: 'translateY(0px)', filter: 'blur(0px)', offset: 1 }],
        { duration: dur, easing: 'cubic-bezier(.12,.72,.18,1)', fill: 'forwards' });
      anim.onfinish = function () {
        beep(300 + reel * 60, 0.08, 'square', 0.04); col.remove();
        for (var rw = 0; rw < 3; rw++) {
          cells[reel][rw].classList.add('land'); setSym(reel, rw, finalGrid[reel][rw]);
        }
        if (++landed === 5) done();
      };
    });
  }

  function doSpin() {
    if (spinning) return;
    var forced = forcedGrids.length ? forcedGrids.shift() : null;
    var res = S.playSpin(game, Math.random, forced);
    if (res.error === 'insufficient') {
      message('Not enough coins — lower the bet or refill.');
      autoLeft = 0; $('autoBtn').classList.remove('on'); render(); return;
    }
    spinning = true;
    $('spinBtn').disabled = true;
    clearWinMarks();
    message(res.inFreeSpins ? 'Free spin — ropes ×' + res.multiplier + '…' : 'The reels turn…');
    render();
    beep(440, 0.1, 'sine', 0.05);
    rollReels(res.grid, function () {
      spinning = false;
      $('spinBtn').disabled = false;
      showResult(res);
      window.__lastResult = res;
      if (game.freeSpinsLeft > 0) {
        setTimeout(doSpin, turbo ? 350 : 900);
      } else if (autoLeft > 0) {
        autoLeft--;
        if (autoLeft === 0) $('autoBtn').classList.remove('on');
        else setTimeout(doSpin, turbo ? 200 : 550);
      }
    });
  }

  $('spinBtn').addEventListener('click', function () { autoLeft = 0; $('autoBtn').classList.remove('on'); doSpin(); });
  $('betMinus').addEventListener('click', function () {
    if (spinning || game.freeSpinsLeft > 0) return;
    game.betIndex = Math.max(0, game.betIndex - 1); beep(520, 0.06); render(); });
  $('betPlus').addEventListener('click', function () {
    if (spinning || game.freeSpinsLeft > 0) return;
    game.betIndex = Math.min(S.BETS.length - 1, game.betIndex + 1); beep(660, 0.06); render(); });
  $('autoBtn').addEventListener('click', function () {
    if (autoLeft > 0) { autoLeft = 0; this.classList.remove('on'); message('Autoplay stopped.'); return; }
    autoLeft = 25; this.classList.add('on'); message('Autoplay: 25 spins. Tap AUTO to stop.');
    if (!spinning) doSpin();
  });
  $('turboBtn').addEventListener('click', function () {
    turbo = !turbo; this.classList.toggle('on', turbo); });
  $('soundBtn').addEventListener('click', function () {
    soundOn = !soundOn; this.classList.toggle('off', !soundOn); if (soundOn) beep(880, 0.1); });
  $('infoBtn').addEventListener('click', function () { $('modal').hidden = false; });
  $('modalClose').addEventListener('click', function () { $('modal').hidden = true; });
  $('backBtn').addEventListener('click', function () {
    if (window.GamePackageAdapter) window.GamePackageAdapter.exitToLobby(); });
  $('refillBtn').addEventListener('click', function () {
    game.balance = window.CasiControl ? window.CasiControl.addWallet(1000) : game.balance + 1000; message('The islanders gift you 1,000 coins.'); render(); });

  // paytable modal content from the same PAY table the logic pays with
  var pt = $('paytable');
  Object.keys(S.PAY).concat(['wild', 'scatter']).forEach(function (sym) {
    var row = document.createElement('div'); row.className = 'row';
    var pays = sym === 'wild' ? 'substitutes all but chest'
      : sym === 'scatter' ? '3+ anywhere = 10 free spins'
      : '×3 ' + S.PAY[sym][0] + ' · ×4 ' + S.PAY[sym][1] + ' · ×5 ' + S.PAY[sym][2];
    row.innerHTML = '<div class="sym" style="background-image:var(--art-sym-' + sym + ')"></div>' +
      '<div><b>' + NAMES[sym] + '</b><br>' + pays + '</div>';
    pt.appendChild(row);
  });

  // test hooks (forced outcomes for browser self-test)
  window.__lilliputian = { game: game, state: S,
    forceNext: function (grid) { forcedGrids.push(grid); },
    spin: doSpin, isSpinning: function () { return spinning; } };
  render();
})();
