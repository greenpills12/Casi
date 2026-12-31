'use strict';
/* Ice Fruits controller: reels animation, controls, help, win banner.
 * Outcomes come only from src/state.js; this file presents them. */
(function () {
  var S = window.IceFruitsState;
  var $ = function (id) { return document.getElementById(id); };
  var NAMES = { cherries:'Cherries', lemon:'Lemon', grapes:'Grapes', watermelon:'Watermelon',
    orange:'Orange', blueberry:'Blueberry', bell:'Gold Bell', seven:'Red 7', wild:'WILD', scatter:'SCATTER' };
  var game = S.createGame();
  var spinning = false, autoplayLeft = 0, turbo = false, soundOn = true;
  var forcedGrid = null, audio = null;

  // Reel cells (reel-major to match state grid)
  var reelsEl = $('reels'), cells = [];
  for (var row = 0; row < 3; row++) for (var reel = 0; reel < 5; reel++) {
    var d = document.createElement('div');
    d.className = 'cell'; d.dataset.reel = reel; d.dataset.row = row;
    reelsEl.appendChild(d); cells.push(d);
  }
  function cellAt(reel, row) { return cells[row * 5 + reel]; }
  function showGrid(grid) {
    for (var r = 0; r < 5; r++) for (var w = 0; w < 3; w++)
      cellAt(r, w).className = 'cell sym-' + grid[r][w];
  }
  var OPENING = [
    ['cherries','blueberry','cherries'], ['lemon','wild','bell'],
    ['grapes','scatter','cherries'], ['watermelon','seven','blueberry'],
    ['bell','orange','grapes']
  ];
  showGrid(OPENING);

  function fmt(n) { return n.toLocaleString('en-US'); }
  function banner(msg) { $('bannerText').textContent = msg; }
  function render() {
    $('balanceVal').textContent = fmt(game.balance);
    $('betVal').textContent = fmt(S.BETS[game.betIndex]);
    $('winVal').textContent = fmt(game.lastWin);
    $('spinLabel').textContent = game.freeSpinsLeft > 0 ? 'FREE' : 'SPIN';
    $('autoLabel').textContent = autoplayLeft > 0 ? 'STOP ' + autoplayLeft : 'AUTOPLAY';
    $('autoBtn').classList.toggle('on', autoplayLeft > 0);
    $('turboBtn').classList.toggle('on', turbo);
    $('turboBtn').setAttribute('aria-pressed', String(turbo));
  }

  function beep(freq, dur, type, gain) {
    if (!soundOn) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(gain || 0.06, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
      o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
    } catch (e) { /* sound is decorative */ }
  }

  function chipsFor(res) {
    var agg = {};
    res.wins.forEach(function (w) {
      var k = w.symbol + 'x' + w.count;
      agg[k] = agg[k] || { symbol: w.symbol, count: w.count, amount: 0 };
      agg[k].amount += w.amount;
    });
    var chips = Object.keys(agg).map(function (k) { return agg[k]; })
      .sort(function (a, b) { return b.amount - a.amount; }).slice(0, 3);
    if (res.scatterWin > 0) chips.push({ symbol: 'scatter', count: res.scatterCount, amount: res.scatterWin });
    return chips;
  }
  var winTimer = null;
  function showWin(amount, chips, title) {
    $('winTitle').textContent = title || 'WIN';
    $('winAmount').textContent = fmt(amount);
    $('winChips').innerHTML = chips.map(function (c) {
      var label = (c.symbol === 'seven' ? '7' : NAMES[c.symbol]) + ' ×' + c.count;
      return '<div class="chip"><span class="chipIcon sym-' + c.symbol + '"></span><span>' + label + '</span></div>';
    }).join('');
    $('winOverlay').hidden = false;
    clearTimeout(winTimer);
    winTimer = setTimeout(hideWin, turbo ? 1100 : 2300);
  }
  function hideWin() { $('winOverlay').hidden = true; clearTimeout(winTimer); }
  $('winOverlay').addEventListener('click', hideWin);

  function settle(res) {
    showGrid(res.grid);
    var winCells = {};
    res.wins.forEach(function (w) { w.cells.forEach(function (c) { winCells[c[0] + ',' + c[1]] = 1; }); });
    if (res.scatterCount >= 3) res.scatterCells.forEach(function (c) { winCells[c[0] + ',' + c[1]] = 1; });
    if (res.totalWin > 0) cells.forEach(function (el) {
      var k = el.dataset.reel + ',' + el.dataset.row;
      el.classList.toggle('win', !!winCells[k]);
      el.classList.toggle('dim', !winCells[k]);
    });
    render();
    if (res.freeSpinsAwarded) {
      banner('❄ ' + res.freeSpinsAwarded + ' FREE SPINS! ❄');
      beep(880, .25, 'triangle', .09); setTimeout(function(){beep(1174,.3,'triangle',.09);},140);
    } else if (res.inFreeSpins) {
      banner(game.freeSpinsLeft > 0
        ? 'FREE SPINS LEFT: ' + game.freeSpinsLeft + ' — WON ' + fmt(game.fsTotalWin)
        : 'FREE SPINS WON ' + fmt(game.fsTotalWin) + '!');
    } else if (res.totalWin > 0) banner('FROSTY WIN — ' + fmt(res.totalWin) + '!');
    else banner('FROSTY FRUITS AWAIT — SPIN!');
    if (res.totalWin > 0) {
      showWin(res.totalWin, chipsFor(res), res.freeSpinsAwarded ? 'FREE SPINS!' : 'WIN');
      beep(659, .18, 'triangle', .08); setTimeout(function(){beep(988,.22,'triangle',.08);},120);
    }
    spinning = false;
    $('spinBtn').disabled = false;
    var next = game.freeSpinsLeft > 0 || autoplayLeft > 0;
    if (autoplayLeft > 0 && game.freeSpinsLeft === 0) autoplayLeft--;
    render();
    if (next) setTimeout(function () { if (game.freeSpinsLeft > 0 || autoplayLeft > 0) spinOnce(); }, turbo ? 650 : 1500);
  }

  function spinOnce() {
    if (spinning) return;
    hideWin();
    cells.forEach(function (el) { el.classList.remove('win', 'dim'); });
    var res = S.playSpin(game, Math.random, forcedGrid);
    forcedGrid = null;
    if (res.error) {
      autoplayLeft = 0; render();
      banner('OUT OF COINS — TAP BALANCE TO REFILL!');
      beep(196, .3, 'sawtooth', .05);
      return;
    }
    spinning = true;
    $('spinBtn').disabled = true;
    banner(game.freeSpinsLeft > 0 || res.inFreeSpins ? 'FREE SPIN…' : 'SPINNING…');
    render();
    beep(440, .12, 'triangle', .05);
    // Staggered reel stops: cycle random symbols, land left to right.
    var stopAt = [0,1,2,3,4].map(function (i) { return (turbo ? 200 : 520) + i * (turbo ? 80 : 190); });
    var timers = [0,1,2,3,4].map(function (reel) {
      return setInterval(function () {
        for (var w = 0; w < 3; w++)
          cellAt(reel, w).className = 'cell sym-' + S.SYMBOLS[Math.floor(Math.random() * 10)];
      }, 70);
    });
    stopAt.forEach(function (t, reel) {
      setTimeout(function () {
        clearInterval(timers[reel]);
        for (var w = 0; w < 3; w++) cellAt(reel, w).className = 'cell sym-' + res.grid[reel][w];
        beep(520 + reel * 60, .08, 'sine', .04);
        if (reel === 4) settle(res);
      }, t);
    });
  }

  $('spinBtn').addEventListener('click', function () { autoplayLeft = 0; spinOnce(); });
  $('betMinus').addEventListener('click', function () {
    if (!spinning && game.freeSpinsLeft === 0) { game.betIndex = Math.max(0, game.betIndex - 1); render(); beep(392,.07); }
  });
  $('betPlus').addEventListener('click', function () {
    if (!spinning && game.freeSpinsLeft === 0) { game.betIndex = Math.min(S.BETS.length - 1, game.betIndex + 1); render(); beep(587,.07); }
  });
  $('balancePlaque').addEventListener('click', function () {
    game.balance = window.CasiControl ? window.CasiControl.addWallet(1000) : game.balance + 1000; render(); banner('REFILLED +1,000 COINS!'); beep(784,.15,'triangle',.07);
  });
  $('autoBtn').addEventListener('click', function () {
    if (autoplayLeft > 0) { autoplayLeft = 0; render(); banner('AUTOPLAY STOPPED'); return; }
    autoplayLeft = 25; render(); spinOnce();
  });
  $('turboBtn').addEventListener('click', function () { turbo = !turbo; render(); });
  $('soundBtn').addEventListener('click', function () {
    soundOn = !soundOn; $('soundBtn').classList.toggle('muted', !soundOn);
    if (soundOn) beep(659,.1);
  });
  $('infoBtn').addEventListener('click', function () { $('helpOverlay').hidden = false; });
  $('helpClose').addEventListener('click', function () { $('helpOverlay').hidden = true; });
  $('helpOverlay').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });

  // Paytable (icon-led, two columns — values straight from state PAY)
  var order = [['seven','bell'],['grapes','watermelon'],['orange','lemon'],
               ['cherries','blueberry'],['wild','scatter']];
  $('paytable').innerHTML = order.map(function (pair) {
    return pair.map(function (sym) {
      var vals = sym === 'scatter' ? '3+ = 10 FREE SPINS'
        : '×3 ' + S.PAY[sym][0] + ' · ×4 ' + S.PAY[sym][1] + ' · ×5 ' + S.PAY[sym][2];
      return '<div class="payRow"><span class="payIcon sym-' + sym + '"></span>' +
        '<span class="payName carved">' + NAMES[sym].toUpperCase() + '</span>' +
        '<span class="payVals carved gold">' + vals + '</span></div>';
    }).join('');
  }).join('');

  render();
  // Test/screenshot hooks (forced outcomes only; no effect on normal play)
  window.__iceFruits = {
    forceNext: function (grid) { forcedGrid = grid; },
    spin: spinOnce,
    openHelp: function () { $('helpOverlay').hidden = false; },
    showWin: function (amount, chips) { showWin(amount, chips || [], 'WIN'); },
    state: function () { return game; }
  };
})();
