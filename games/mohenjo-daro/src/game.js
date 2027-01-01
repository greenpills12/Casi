'use strict';
/* Mohenjo Daro controller: reels animation, excavation dig reveal,
 * controls, help, settings, win banner, flying coins. Outcomes come
 * only from src/state.js; this file presents them. */
(function () {
  var S = window.MohenjoDaroState;
  var $ = function (id) { return document.getElementById(id); };
  var NAMES = { dancing:'Dancing Girl', priest:'Priest King', unicorn:'Unicorn',
    bull:'Bull', pot:'Clay Pot', necklace:'Necklace', gateway:'Gateway',
    lotus:'Lotus', peacock:'Peacock', wild:'WILD Seal', scatter:'Great Bath' };
  var game = S.createGame();
  var spinning = false, autoplayLeft = 0, turbo = false, soundOn = true;
  var forcedGrid = null, forcedDig = null, audio = null;

  // Reel cells (reel-major to match state grid); inner .sym is the
  // contain-fitted symbol graphic so nothing is ever clipped.
  var reelsEl = $('reels'), cells = [];
  for (var row = 0; row < 3; row++) for (var reel = 0; reel < 5; reel++) {
    var d = document.createElement('div');
    d.className = 'cell'; d.dataset.reel = reel; d.dataset.row = row;
    var sym = document.createElement('span');
    sym.className = 'sym';
    d.appendChild(sym);
    reelsEl.appendChild(d); cells.push(d);
  }
  function cellAt(reel, row) { return cells[row * 5 + reel]; }
  function setCell(reel, row, symbol) {
    cellAt(reel, row).firstChild.className = 'sym sym-' + symbol;
  }
  function showGrid(grid) {
    for (var r = 0; r < 5; r++) for (var w = 0; w < 3; w++)
      setCell(r, w, grid[r][w]);
  }
  var OPENING = [
    ['dancing','peacock','lotus'], ['gateway','wild','priest'],
    ['unicorn','scatter','peacock'], ['lotus','dancing','bull'],
    ['pot','necklace','gateway']
  ];
  showGrid(OPENING);

  function fmt(n) { return n.toLocaleString('en-US'); }
  function banner(msg) { $('bannerText').textContent = msg; }
  function render() {
    $('balanceVal').textContent = fmt(game.balance);
    $('betVal').textContent = fmt(S.BETS[game.betIndex]);
    $('winVal').textContent = fmt(game.lastWin);
    $('digVal').textContent = 'x' + game.digMultiplier;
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

  // Excavation dig tile reveal over the dig medallion, with a dust puff.
  var digTimer = null;
  function showDig(res) {
    if (!res.dig) return;
    var tile = $('digTile');
    if (res.dig.type === 'mult') {
      $('digTileIcon').className = 'sym-wild';
      $('digTileText').textContent = '+1x → x' + res.dig.multiplierAfter;
      $('digTileSub').textContent = 'DIG MULTIPLIER!';
    } else if (res.digWin > 0) {
      $('digTileIcon').className = 'sym-pot';
      $('digTileText').textContent = '+' + fmt(res.digWin);
      $('digTileSub').textContent = 'EXCAVATION!';
    } else {
      $('digTileIcon').className = 'sym-gateway';
      $('digTileText').textContent = 'DUST…';
      $('digTileSub').textContent = 'EMPTY TILE';
    }
    tile.hidden = false;
    tile.style.animation = 'none'; void tile.offsetWidth; tile.style.animation = '';
    var layer = $('flyLayer');
    for (var i = 0; i < 12; i++) {
      var p = document.createElement('div');
      p.className = 'dustPuff';
      p.style.left = (92 + Math.random() * 20) + 'px';
      p.style.top = (182 + Math.random() * 20) + 'px';
      layer.appendChild(p);
      var ang = Math.random() * Math.PI * 2, dist = 34 + Math.random() * 46;
      var anim = p.animate([
        { transform: 'translate(0,0) scale(.7)', opacity: .95 },
        { transform: 'translate(' + Math.cos(ang) * dist + 'px,' +
            (Math.sin(ang) * dist - 18) + 'px) scale(1.9)', opacity: 0 }
      ], { duration: 720, easing: 'ease-out', fill: 'forwards' });
      (function (el, a) { a.onfinish = function () { el.remove(); }; })(p, anim);
    }
    beep(res.dig.type === 'mult' ? 1046 : 587, .18, 'triangle', .08);
    clearTimeout(digTimer);
    digTimer = setTimeout(function () { tile.hidden = true; }, turbo ? 900 : 1500);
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
    if (res.digWin > 0) chips.push({ symbol: 'pot', count: res.dig.x, amount: res.digWin, dig: true });
    return chips;
  }
  var winTimer = null;
  function showWin(amount, chips, title) {
    $('winTitle').textContent = title || 'WIN';
    $('winAmount').textContent = fmt(amount);
    $('winChips').innerHTML = chips.map(function (c) {
      return '<div class="chip"><span class="chipIcon sym-' + c.symbol + '"></span>' +
        '<span>' + (c.dig ? 'Excavation' : NAMES[c.symbol]) + ' ×' + c.count + '</span>' +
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
    showDig(res);
    if (res.freeSpinsAwarded && !res.inFreeSpins) {
      banner('🏺 ' + res.freeSpinsAwarded + ' FREE SPINS — DIG EVERY SPIN! 🏺');
      beep(880, .25, 'triangle', .09); setTimeout(function(){beep(1174,.3,'triangle',.09);},140);
    } else if (res.freeSpinsAwarded) {
      banner('🏺 RETRIGGER +' + res.freeSpinsAwarded + ' FREE SPINS! 🏺');
      beep(880, .25, 'triangle', .09);
    } else if (res.inFreeSpins && game.freeSpinsLeft > 0) {
      banner(res.dig && res.dig.type === 'mult'
        ? 'DIG +1x → x' + res.dig.multiplierAfter + ' — ' + game.freeSpinsLeft + ' FREE LEFT!'
        : 'DIG x' + game.digMultiplier + ' — ' + game.freeSpinsLeft + ' FREE, WON ' + fmt(game.fsTotalWin));
    } else if (res.inFreeSpins) {
      banner('EXCAVATION DONE — FREE SPINS WON ' + fmt(game.fsTotalWin) + '!');
    } else if (res.totalWin > 0) banner('ANCIENT TREASURE — ' + fmt(res.totalWin) + '!');
    else banner('DIG UP THE ANCIENT CITY — SPIN!');
    if (res.totalWin > 0) {
      showWin(res.totalWin, chipsFor(res),
        res.freeSpinsAwarded ? 'FREE SPINS!' : (res.inFreeSpins && res.multiplier > 1 ? 'WIN x' + res.multiplier : 'WIN'));
      beep(659, .18, 'triangle', .08); setTimeout(function(){beep(988,.22,'triangle',.08);},120);
    }
    spinning = false;
    $('spinBtn').disabled = false;
    var next = game.freeSpinsLeft > 0 || autoplayLeft > 0;
    if (autoplayLeft > 0 && game.freeSpinsLeft === 0) autoplayLeft--;
    render();
    if (next) setTimeout(function () { if (game.freeSpinsLeft > 0 || autoplayLeft > 0) spinOnce(); }, turbo ? 800 : 1750);
  }


  // REAL rolling reels: per column a symbol strip streams downward with
  // motion blur, decelerates, overshoots and settles (bounce) left-to-right.
  // The last 3 tiles of each strip are exactly the math result column.
  function rollReels(res) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      showGrid(res.grid); settle(res); return;
    }
    var rr = reelsEl.getBoundingClientRect();
    var scale = rr.width / reelsEl.offsetWidth || 1;
    [0,1,2,3,4].forEach(function (reel) {
      var top = cellAt(reel, 0).getBoundingClientRect();
      var bot = cellAt(reel, 2).getBoundingClientRect();
      var w = top.width / scale, cellH = top.height / scale;
      var viewH = (bot.bottom - top.top) / scale, step = viewH / 3;
      var strip = document.createElement('div');
      strip.className = 'rollStrip';
      strip.style.left = ((top.left - rr.left) / scale) + 'px';
      strip.style.top = ((top.top - rr.top) / scale) + 'px';
      strip.style.width = w + 'px'; strip.style.height = viewH + 'px';
      var track = document.createElement('div');
      track.className = 'rollTrack';
      var count = (turbo ? 9 : 15) + reel * 3;
      var seq = [];
      for (var i = 0; i < count; i++)
        seq.push(S.SYMBOLS[Math.floor(Math.random() * S.SYMBOLS.length)]);
      seq = seq.concat(res.grid[reel]);
      seq.forEach(function (sym) {
        var t = document.createElement('div');
        t.className = 'rollTile sym-' + sym;
        t.style.height = cellH + 'px';
        t.style.marginBottom = Math.max(0, step - cellH) + 'px';
        var inner=document.createElement('span');inner.className='sym sym-'+sym;t.appendChild(inner);
        track.appendChild(t);
      });
      strip.appendChild(track);
      reelsEl.appendChild(strip);
      for (var r2 = 0; r2 < 3; r2++) cellAt(reel, r2).style.visibility = 'hidden';
      var trackH = seq.length * step - Math.max(0, step - cellH);
      var startY = -(trackH - viewH);
      var anim = track.animate([
        { transform: 'translateY(' + startY + 'px)', filter: 'blur(3px) saturate(1.25) brightness(1.08)' },
        { transform: 'translateY(10px)', filter: 'blur(.7px) saturate(1.05)', offset: .84 },
        { transform: 'translateY(-4px)', filter: 'blur(0)', offset: .93 },
        { transform: 'translateY(0)', filter: 'blur(0)' }
      ], { duration: turbo ? 340 + reel * 95 : 780 + reel * 230,
           easing: 'cubic-bezier(.3,.55,.3,1)', fill: 'forwards' });
      anim.onfinish = function () {
        for (var w2 = 0; w2 < 3; w2++) {
          setCell(reel, w2, res.grid[reel][w2]);
          var el = cellAt(reel, w2);
          el.style.visibility = '';
          el.classList.remove('land'); void el.offsetWidth; el.classList.add('land');
        }
        strip.remove();
        beep(520 + reel * 60, .08, 'sine', .04);
        if (reel === 4) settle(res);
      };
    });
  }

  function spinOnce() {
    if (spinning) return;
    hideWin();
    $('digTile').hidden = true;
    cells.forEach(function (el) { el.classList.remove('win', 'dim'); });
    var res = S.playSpin(game, Math.random, forcedGrid, forcedDig);
    forcedGrid = null; forcedDig = null;
    if (res.error) {
      autoplayLeft = 0; render();
      banner('OUT OF COINS — TAP BALANCE TO REFILL!');
      beep(196, .3, 'sawtooth', .05);
      return;
    }
    spinning = true;
    $('spinBtn').disabled = true;
    banner(res.inFreeSpins ? 'FREE SPIN — DIG x' + res.multiplier + '…' : 'SPINNING…');
    render();
    beep(440, .12, 'triangle', .05);
    rollReels(res);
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

  // Paytable (icon-led, two columns — values straight from state PAY;
  // last row is the excavation dig, icon = clay pot)
  var order = [['dancing','priest'],['unicorn','bull'],['pot','necklace'],
               ['gateway','lotus'],['peacock','wild'],['scatter','dig']];
  $('paytable').innerHTML = order.map(function (pair) {
    return pair.map(function (sym) {
      if (sym === 'dig') {
        return '<div class="payRow"><span class="payIcon sym-pot"></span>' +
          '<span class="payName carved">EXCAVATION</span>' +
          '<span class="payVals carved gold">FS DIG 0–5× / +1×</span></div>';
      }
      var vals = sym === 'scatter' ? '3+ = 10 FREE SPINS'
        : '×3 ' + S.PAY[sym][0] + ' · ×4 ' + S.PAY[sym][1] + ' · ×5 ' + S.PAY[sym][2];
      return '<div class="payRow"><span class="payIcon sym-' + sym + '"></span>' +
        '<span class="payName carved">' + NAMES[sym].toUpperCase() + '</span>' +
        '<span class="payVals carved gold">' + vals + '</span></div>';
    }).join('');
  }).join('');

  render();
  // Test/screenshot hooks (forced outcomes only; no effect on normal play)
  window.__mohenjoDaro = {
    forceNext: function (grid, dig) { forcedGrid = grid; forcedDig = dig || null; },
    spin: spinOnce,
    openHelp: function () { $('helpOverlay').hidden = false; },
    openSettings: function () { $('settingsOverlay').hidden = false; },
    showWin: function (amount, chips) { showWin(amount, chips || [], 'WIN'); },
    showDig: showDig,
    state: function () { return game; }
  };
})();
