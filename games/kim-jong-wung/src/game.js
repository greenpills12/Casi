'use strict';
/* Kim Jong Wung controller: reels animation, controls, help, settings,
 * win banner, flying coins. Outcomes come only from src/state.js;
 * this file presents them. */
(function () {
  var S = window.KimJongWungState;
  var $ = function (id) { return document.getElementById(id); };
  var NAMES = { leader:'Leader', rocket:'Rocket', launcher:'Launcher', medal:'Medal', watch:'Watch', tank:'Tank', flag:'Flag', star:'Star', cheese:'Cheese', ace:'Ace', wild:'WILD', scatter:'SCATTER' };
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
    ['leader','star','cheese'], ['rocket','wild','medal'],
    ['launcher','scatter','flag'], ['ace','leader','tank'],
    ['watch','rocket','star']
  ];
  showGrid(OPENING);

  function fmt(n) { return n.toLocaleString('en-US'); }
  function banner(msg) { $('bannerText').textContent = msg; }
  function render() {
    $('balanceVal').textContent = fmt(game.balance);
    $('betVal').textContent = fmt(S.BETS[game.betIndex]);
    $('winVal').textContent = fmt(game.lastWin);
    $('multVal').textContent = '×' + game.multiplier;
    $('fsVal').textContent = game.freeSpinsLeft;
    document.body.classList.toggle('inFS', game.freeSpinsLeft > 0);
    $('spinLabel').textContent = game.freeSpinsLeft > 0 ? 'FREE' : 'SPIN';
    $('autoLabel').textContent = autoplayLeft > 0 ? 'STOP ' + autoplayLeft : 'AUTOPLAY';
    $('autoBtn').classList.toggle('on', autoplayLeft > 0);
    $('turboBtn').classList.toggle('on', turbo);
    $('turboBtn').setAttribute('aria-pressed', String(turbo));
    syncToggle($('soundToggle'), soundOn);
    syncToggle($('turboToggle'), turbo);
  }
  function syncToggle(el, on) {
    el.classList.toggle('on', on);
    el.setAttribute('aria-pressed', String(on));
    el.querySelector('.toggleText').textContent = on ? 'ON' : 'OFF';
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

  // Flying green coins from the win card to the balance plaque.
  function flyCoins() {
    var layer = $('flyLayer'), stage = $('stage');
    var sr = stage.getBoundingClientRect(), scale = sr.width / 918;
    var from = $('winCard').getBoundingClientRect();
    var to = $('balancePlaque').getBoundingClientRect();
    var fx = (from.left + from.width / 2 - sr.left) / scale;
    var fy = (from.top + from.height / 2 - sr.top) / scale;
    var tx = (to.left + to.width / 2 - sr.left) / scale;
    var ty = (to.top + to.height / 2 - sr.top) / scale;
    for (var i = 0; i < 14; i++) {
      var c = document.createElement('div');
      c.className = 'flyCoin';
      c.style.left = (fx - 13) + 'px'; c.style.top = (fy - 13) + 'px';
      layer.appendChild(c);
      var dx = tx - fx + (Math.random() * 60 - 30);
      var dy = ty - fy + (Math.random() * 30 - 15);
      var anim = c.animate([
        { transform: 'translate(0,0) scale(.6)', opacity: 0 },
        { transform: 'translate(' + dx * .45 + 'px,' + (dy * .45 - 90) + 'px) scale(1.05)', opacity: 1, offset: .55 },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.75)', opacity: 1 }
      ], { duration: turbo ? 620 : 950, delay: i * 45, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
      (function (el, a) { a.onfinish = function () { el.remove(); }; })(c, anim);
    }
  }

  function launchRocket(mult) {
    var layer = $('flyLayer'), r = document.createElement('div');
    r.className = 'rocketFly'; r.style.left = '120px'; r.style.top = '300px';
    layer.appendChild(r);
    var anim = r.animate([
      { transform: 'translate(0,0) rotate(18deg) scale(.7)', opacity: 0 },
      { transform: 'translate(300px,-190px) rotate(38deg) scale(1.15)', opacity: 1, offset: .55 },
      { transform: 'translate(640px,-320px) rotate(48deg) scale(.9)', opacity: 0 }
    ], { duration: turbo ? 800 : 1300, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'forwards' });
    anim.onfinish = function () { r.remove(); };
    beep(220, .5, 'sawtooth', .045);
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
      return '<div class="chip"><span class="chipIcon sym-' + c.symbol + '"></span>' +
        '<span>' + NAMES[c.symbol] + ' ×' + c.count + '</span>' +
        '<span class="coin chipCoin"></span><span>' + fmt(c.amount) + '</span></div>';
    }).join('');
    $('winOverlay').hidden = false;
    flyCoins();
    clearTimeout(winTimer);
    winTimer = setTimeout(hideWin, turbo ? 1150 : 2350);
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
    if (res.rocketLaunched) launchRocket(res.multiplier);
    if (res.freeSpinsAwarded && !res.inFreeSpins) {
      banner('🚀 ' + res.freeSpinsAwarded + ' FREE SPINS — ROCKET LAUNCH! 🚀');
      beep(880, .25, 'triangle', .09); setTimeout(function(){beep(1174,.3,'triangle',.09);},140);
    } else if (res.freeSpinsAwarded) {
      banner('🚀 RETRIGGER +' + res.freeSpinsAwarded + ' FREE SPINS! 🚀');
      beep(880, .25, 'triangle', .09);
    } else if (res.inFreeSpins) {
      banner(game.freeSpinsLeft > 0
        ? (res.rocketLaunched ? 'ROCKET ×' + res.multiplier + '! ' : '') + game.freeSpinsLeft + ' FREE LEFT, WON ' + fmt(game.fsTotalWin)
        : 'PARADE COMPLETE — FREE SPINS WON ' + fmt(game.fsTotalWin) + '!');
    } else if (res.totalWin > 0) banner('PARADE WIN — ' + fmt(res.totalWin) + '!');
    else banner('THE PARADE AWAITS — SPIN!');
    if (res.totalWin > 0) {
      showWin(res.totalWin, chipsFor(res),
        res.freeSpinsAwarded ? 'FREE SPINS!' : (res.rocketLaunched ? 'ROCKET WIN ×' + res.multiplier : 'WIN'));
      beep(659, .18, 'triangle', .08); setTimeout(function(){beep(988,.22,'triangle',.08);},120);
    }
    spinning = false;
    $('spinBtn').disabled = false;
    var next = game.freeSpinsLeft > 0 || autoplayLeft > 0;
    if (autoplayLeft > 0 && game.freeSpinsLeft === 0) autoplayLeft--;
    render();
    if (next) setTimeout(function () { if (game.freeSpinsLeft > 0 || autoplayLeft > 0) spinOnce(); }, turbo ? 700 : 1600);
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
    banner(res.inFreeSpins ? 'FREE SPIN — ROCKET READY…' : 'SPINNING…');
    render();
    beep(440, .12, 'triangle', .05);
    // Staggered reel stops: cycle random symbols, land left to right.
    var stopAt = [0,1,2,3,4].map(function (i) { return (turbo ? 200 : 520) + i * (turbo ? 80 : 190); });
    var timers = [0,1,2,3,4].map(function (reel) {
      return setInterval(function () {
        for (var w = 0; w < 3; w++)
          cellAt(reel, w).className = 'cell sym-' + S.SYMBOLS[Math.floor(Math.random() * S.SYMBOLS.length)];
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
  function setTurbo(v) { turbo = v; render(); }
  $('turboBtn').addEventListener('click', function () { setTurbo(!turbo); });
  $('turboToggle').addEventListener('click', function () { setTurbo(!turbo); beep(587,.07); });
  $('soundToggle').addEventListener('click', function () {
    soundOn = !soundOn; render(); if (soundOn) beep(659,.1);
  });
  $('settingsBtn').addEventListener('click', function () { $('settingsOverlay').hidden = false; });
  $('settingsClose').addEventListener('click', function () { $('settingsOverlay').hidden = true; });
  $('settingsOverlay').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });
  $('infoBtn').addEventListener('click', function () { $('helpOverlay').hidden = false; });
  $('helpClose').addEventListener('click', function () { $('helpOverlay').hidden = true; });
  $('helpOverlay').addEventListener('click', function (e) { if (e.target === this) this.hidden = true; });

  // Paytable (icon-led, two columns — values straight from state PAY)
  var order = [['leader','rocket'],['launcher','medal'],['watch','tank'],
               ['flag','star'],['cheese','ace'],['wild','scatter']];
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
  window.__kimJongWung = {
    forceNext: function (grid) { forcedGrid = grid; },
    spin: spinOnce,
    openHelp: function () { $('helpOverlay').hidden = false; },
    openSettings: function () { $('settingsOverlay').hidden = false; },
    showWin: function (amount, chips) { showWin(amount, chips || [], 'WIN'); },
    state: function () { return game; }
  };
})();
