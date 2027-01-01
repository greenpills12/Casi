'use strict';
/* Gorilla Gold UI: renders outcomes decided by src/state.js. */
(function () {
  var S = window.GorillaGoldState;
  var game = S.createGame();
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var spinning = false, autoLeft = 0, turbo = false, sound = true;
  var cells = []; // cells[reel][row] = element

  var reelsEl = $('reels');
  for (var reel = 0; reel < 5; reel++) {
    cells.push([]);
    for (var row = 0; row < 4; row++) {
      var cell = document.createElement('div');
      cell.className = 'cell';
      cell.style.gridColumn = String(reel + 1);
      cell.style.gridRow = String(row + 1);
      var sym = document.createElement('div');
      sym.className = 'sym';
      var badge = document.createElement('span');
      badge.className = 'bananaBadge carved';
      badge.hidden = true;
      cell.appendChild(sym); cell.appendChild(badge);
      reelsEl.appendChild(cell);
      cells[reel].push({ cell: cell, sym: sym, badge: badge });
    }
  }
  function setCell(reel, row, symbol, bananaVal) {
    var c = cells[reel][row];
    c.sym.className = 'sym sym-' + symbol;
    if (symbol === 'banana' && bananaVal) {
      c.badge.hidden = false;
      c.badge.textContent = bananaVal.jackpot
        ? bananaVal.jackpot
        : fmt(bananaVal.mult * S.BETS[game.betIndex]);
      c.badge.classList.toggle('jackpot', !!bananaVal.jackpot);
    } else {
      c.badge.hidden = true;
    }
  }
  function renderGrid(grid, bananas) {
    for (var r = 0; r < 5; r++) for (var w = 0; w < 4; w++) {
      setCell(r, w, grid[r][w], bananas && bananas[r + ',' + w]);
    }
  }
  function clearMarks() {
    cells.flat().forEach(function (c) {
      c.cell.classList.remove('win', 'dim', 'locked', 'fresh');
    });
  }
  function updateHud(win) {
    var bet = S.BETS[game.betIndex];
    $('balanceVal').textContent = fmt(game.balance);
    $('betVal').textContent = fmt(bet);
    if (win != null) $('winVal').textContent = fmt(win);
    $('jpGrand').textContent = fmt(S.JACKPOTS.GRAND * bet);
    $('jpMajor').textContent = fmt(S.JACKPOTS.MAJOR * bet);
    $('jpMinor').textContent = fmt(S.JACKPOTS.MINOR * bet);
    $('jpMini').textContent = fmt(S.JACKPOTS.MINI * bet);
  }
  function setBanner(text) { $('bannerText').textContent = text; }
  function setBananaMeter(n) {
    $('bananaCount').textContent = n + ' / 6';
    $('bananaMeter').classList.toggle('hot', n >= 4);
  }

  // tiny synth blips, no audio assets
  var actx = null;
  function blip(freq, dur, type) {
    if (!sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'triangle'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
      o.connect(g); g.connect(actx.destination);
      o.start(); o.stop(actx.currentTime + dur);
    } catch (e) { /* audio optional */ }
  }
  function coinShower(n) {
    var stage = $('stage');
    for (var i = 0; i < n; i++) {
      var coin = document.createElement('div');
      coin.className = 'flyCoin';
      coin.style.left = (300 + Math.random() * 420) + 'px';
      coin.style.animationDelay = (Math.random() * 0.5) + 's';
      coin.style.animationDuration = (0.9 + Math.random() * 0.8) + 's';
      stage.appendChild(coin);
      setTimeout(function (el) { el.remove(); }, 2200, coin);
    }
  }
  function celebrate(big) {
    var g = $('gorilla');
    g.classList.remove('celebrate');
    void g.offsetWidth;
    g.classList.add('celebrate');
    if (big) coinShower(26);
  }
  function showWin(res) {
    if (res.totalWin <= 0) return;
    var chips = [];
    var bySym = {};
    res.wins.forEach(function (w) {
      bySym[w.symbol] = bySym[w.symbol] || { count: 0, amount: 0 };
      bySym[w.symbol].count++; bySym[w.symbol].amount += w.amount;
    });
    Object.keys(bySym).forEach(function (sym) {
      chips.push({ sym: sym, text: '×' + bySym[sym].count + ' · ' + fmt(bySym[sym].amount) });
    });
    if (res.feature) {
      chips.push({ sym: 'banana', text: 'HOLD & WIN · ' + fmt(res.feature.featureWin) });
    }
    $('winTitle').textContent = res.feature ? 'HOLD & WIN!' : (res.totalWin >= S.BETS[game.betIndex] * 15 ? 'BIG WIN!' : 'WIN');
    $('winAmount').textContent = fmt(res.totalWin);
    var box = $('winChips'); box.innerHTML = '';
    chips.slice(0, 4).forEach(function (chip) {
      var el = document.createElement('span');
      el.className = 'winChip';
      el.innerHTML = '<span class="chipIcon sym-' + chip.sym + '"></span><span class="carved">' + chip.text + '</span>';
      box.appendChild(el);
    });
    $('winOverlay').hidden = false;
    setTimeout(function () { $('winOverlay').hidden = true; }, turbo ? 900 : 1700);
  }


  /* --- live rolling reels: symbols stream downward, blur, stagger, bounce --- */
  var ROLL_REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rollSymEl(symbol) {
    var d = document.createElement('div');
    
    d.className = 'sym sym-' + symbol;
    return d;
  }
  function rollStrip(left, top, width, height, pitch, finalSyms, duration, delayMs) {
    return new Promise(function (resolve) {
      var col = document.createElement('div');
      col.className = 'rollCol';
      col.style.left = left + 'px'; col.style.top = top + 'px';
      col.style.width = width + 'px'; col.style.height = height + 'px';
      var strip = document.createElement('div');
      strip.className = 'rollStrip';
      var seq = [S.SYMBOLS[Math.floor(Math.random() * S.SYMBOLS.length)]]
        .concat(finalSyms);
      var extra = 14 + Math.floor(Math.random() * 5);
      for (var i = 0; i < extra; i++) {
        seq.push(S.SYMBOLS[Math.floor(Math.random() * S.SYMBOLS.length)]);
      }
      seq.forEach(function (symbol) {
        var item = document.createElement('div');
        item.className = 'rollItem';
        item.style.height = pitch + 'px';
        item.appendChild(rollSymEl(symbol));
        strip.appendChild(item);
      });
      col.appendChild(strip);
      reelsEl.appendChild(col);
      var rowsVisible = Math.max(1, Math.round(height / pitch));
      var finalY = -pitch;
      var startY = -(seq.length - rowsVisible) * pitch;
      var finished = false;
      function done() { if (finished) return; finished = true; col.remove(); resolve(); }
      if (ROLL_REDUCED || !strip.animate) { done(); return; }
      var anim = strip.animate([
        { transform: 'translateY(' + startY + 'px)', filter: 'blur(2.6px) saturate(1.25)', offset: 0 },
        { transform: 'translateY(' + (finalY + (startY - finalY) * 0.12) + 'px)', filter: 'blur(2px) saturate(1.2)', offset: 0.62 },
        { transform: 'translateY(' + (finalY + 9) + 'px)', filter: 'blur(.4px)', offset: 0.86 },
        { transform: 'translateY(' + (finalY - 4) + 'px)', filter: 'blur(0)', offset: 0.94 },
        { transform: 'translateY(' + finalY + 'px)', filter: 'blur(0)', offset: 1 }
      ], { duration: duration, delay: delayMs, easing: 'cubic-bezier(.15,.72,.22,1)', fill: 'backwards' });
      anim.onfinish = done;
      setTimeout(done, duration + delayMs + 400);
    });
  }
  function landBounce(cellEl) {
    cellEl.classList.remove('landed'); void cellEl.offsetWidth;
    cellEl.classList.add('landed');
    setTimeout(function () { cellEl.classList.remove('landed'); }, 320);
  }

  function rollGrid(grid, isTurbo, onLand) {
    var jobs = [];
    for (var r = 0; r < 5; r++) {
      (function (reel) {
        var top = cells[reel][0].cell, bottom = cells[reel][3].cell;
        var pitch = cells[reel][1].cell.offsetTop - top.offsetTop;
        for (var w = 0; w < 4; w++) {
          cells[reel][w].sym.style.visibility = 'hidden';
          cells[reel][w].badge.hidden = true;
        }
        var finals = [grid[reel][0], grid[reel][1], grid[reel][2], grid[reel][3]];
        var dur = (820 + reel * 190) * (isTurbo ? 0.45 : 1);
        jobs.push(rollStrip(top.offsetLeft, top.offsetTop, top.offsetWidth,
          bottom.offsetTop + bottom.offsetHeight - top.offsetTop, pitch,
          finals, dur, reel * 45).then(function () {
            for (var w2 = 0; w2 < 4; w2++) {
              cells[reel][w2].sym.style.visibility = '';
              landBounce(cells[reel][w2].cell);
            }
            if (onLand) onLand(reel);
          }));
      })(r);
    }
    return Promise.all(jobs);
  }
  function rollEmptyCells(empties, finalFor, isTurbo) {
    var jobs = empties.map(function (p, idx) {
      var c = cells[p[0]][p[1]];
      var pitch = cells[p[0]][1].cell.offsetTop - cells[p[0]][0].cell.offsetTop;
      c.sym.style.visibility = 'hidden'; c.badge.hidden = true;
      var dur = (640 + (idx % 5) * 70) * (isTurbo ? 0.45 : 1);
      return rollStrip(c.cell.offsetLeft, c.cell.offsetTop, c.cell.offsetWidth,
        c.cell.offsetHeight, pitch, [finalFor(p)], dur, (p[0] * 40)).then(function () {
          c.sym.style.visibility = ''; landBounce(c.cell);
        });
    });
    return Promise.all(jobs);
  }

  function delay(ms) { return new Promise(function (res) { setTimeout(res, turbo ? ms * 0.45 : ms); }); }

  async function animateFeature(res) {
    var bar = $('featureBar'), text = $('featureText');
    bar.hidden = false;
    var locked = {};
    Object.keys(res.bananas).forEach(function (k) { locked[k] = res.bananas[k]; });
    function paint(freshKeys) {
      for (var r = 0; r < 5; r++) for (var w = 0; w < 4; w++) {
        var key = r + ',' + w, c = cells[r][w];
        if (locked[key]) {
          setCell(r, w, 'banana', locked[key]);
          c.cell.classList.add('locked'); c.cell.classList.remove('dim');
          c.cell.classList.toggle('fresh', !!(freshKeys && freshKeys[key]));
        } else {
          c.cell.classList.add('dim'); c.cell.classList.remove('locked');
          c.badge.hidden = true;
        }
      }
    }
    text.textContent = 'HOLD & WIN! ' + res.bananaCount + ' BANANAS!';
    paint(null); blip(660, 0.25, 'square'); celebrate(true);
    await delay(1100);
    for (var i = 0; i < res.feature.steps.length; i++) {
      var step = res.feature.steps[i];
      // spin the empty cells briefly
      var empties = [];
      for (var r = 0; r < 5; r++) for (var w = 0; w < 4; w++) {
        if (!locked[r + ',' + w]) empties.push([r, w]);
      }
      await rollEmptyCells(empties, function (p) {
        return step.landed[p[0] + ',' + p[1]] ? 'banana'
          : S.SYMBOLS[Math.floor(Math.random() * 9)];
      }, turbo);
      Object.keys(step.landed).forEach(function (k) { locked[k] = step.landed[k]; });
      paint(step.landed);
      setBananaMeter(step.lockedCount);
      text.textContent = Object.keys(step.landed).length
        ? 'YES! RESPINS RESET · ' + step.respinsLeft + ' LEFT'
        : 'RESPINS LEFT: ' + step.respinsLeft;
      if (Object.keys(step.landed).length) { blip(880, 0.2, 'square'); celebrate(false); }
      await delay(750);
    }
    text.textContent = res.feature.fullBoard
      ? 'FULL BOARD! GRAND +' + fmt(res.feature.featureWin)
      : 'COLLECTED ' + fmt(res.feature.featureWin) + '!';
    celebrate(true); blip(1046, 0.4, 'square');
    await delay(1200);
    bar.hidden = true;
  }

  async function doSpin() {
    if (spinning) return;
    if (game.balance < S.BETS[game.betIndex]) {
      setBanner('Out of coins — tap balance!');
      autoLeft = 0; updateAuto();
      return;
    }
    spinning = true;
    $('spinBtn').disabled = true;
    $('winOverlay').hidden = true;
    clearMarks(); setBananaMeter(0);
    var res = S.playSpin(game, Math.random);
    updateHud(0);
    setBanner('Spinning…');
    blip(440, 0.12);
    // live rolling reels, staggered stops left-to-right
    await rollGrid(res.grid, turbo, function (reel) {
      for (var w = 0; w < 4; w++) setCell(reel, w, res.grid[reel][w], res.bananas[reel + ',' + w]);
      blip(300 + reel * 60, 0.08);
    });
    renderGrid(res.grid, res.bananas);
    setBananaMeter(res.bananaCount);
    if (res.wins.length) {
      var winCells = {};
      res.wins.forEach(function (win) {
        win.cells.forEach(function (p) { winCells[p[0] + ',' + p[1]] = true; });
      });
      for (var a = 0; a < 5; a++) for (var b = 0; b < 4; b++) {
        cells[a][b].cell.classList.toggle('win', !!winCells[a + ',' + b]);
        cells[a][b].cell.classList.toggle('dim', !winCells[a + ',' + b] && res.grid[a][b] !== 'banana');
      }
    }
    if (res.feature) {
      await delay(500);
      await animateFeature(res);
      renderGrid(res.grid, res.feature.locked);
    }
    updateHud(res.totalWin);
    if (res.totalWin > 0) {
      setBanner(res.feature ? 'Banana gold collected!' : 'Winner! +' + fmt(res.totalWin));
      celebrate(res.totalWin >= S.BETS[game.betIndex] * 10);
      blip(784, 0.25);
      showWin(res);
      await delay(turbo ? 500 : 1100);
    } else {
      setBanner(res.bananaCount >= 4 ? 'So close — ' + res.bananaCount + ' bananas!' : 'Grab the gold, champ!');
    }
    spinning = false;
    $('spinBtn').disabled = false;
    if (autoLeft > 0) {
      autoLeft--; updateAuto();
      if (autoLeft > 0) setTimeout(doSpin, turbo ? 120 : 350);
      else setBanner('Autoplay done!');
    }
  }
  function updateAuto() {
    $('autoLabel').textContent = autoLeft > 0 ? 'STOP ' + autoLeft : 'AUTO';
    $('autoBtn').classList.toggle('on', autoLeft > 0);
  }

  $('spinBtn').addEventListener('click', doSpin);
  $('autoBtn').addEventListener('click', function () {
    if (autoLeft > 0) { autoLeft = 0; updateAuto(); setBanner('Autoplay stopped'); return; }
    autoLeft = 25; updateAuto(); doSpin();
  });
  function setTurbo(v) {
    turbo = v;
    $('turboBtn').classList.toggle('on', v);
    $('turboBtn').setAttribute('aria-pressed', String(v));
    $('setTurboVal').textContent = v ? 'ON' : 'OFF';
  }
  function setSound(v) {
    sound = v;
    $('soundGlyph').textContent = v ? '♪' : '✕';
    $('setSoundVal').textContent = v ? 'ON' : 'OFF';
  }
  $('turboBtn').addEventListener('click', function () { setTurbo(!turbo); });
  $('soundBtn').addEventListener('click', function () { setSound(!sound); });
  $('betMinus').addEventListener('click', function () {
    if (spinning) return;
    game.betIndex = Math.max(0, game.betIndex - 1); updateHud(); blip(330, 0.07);
  });
  $('betPlus').addEventListener('click', function () {
    if (spinning) return;
    game.betIndex = Math.min(S.BETS.length - 1, game.betIndex + 1); updateHud(); blip(392, 0.07);
  });
  $('balancePlaque').addEventListener('click', function () {
    game.balance = window.CasiControl ? window.CasiControl.addWallet(1000) : game.balance + 1000; updateHud(); setBanner('+1,000 coins!'); blip(880, 0.15);
  });
  $('infoBtn').addEventListener('click', function () { $('helpOverlay').hidden = false; });
  $('helpClose').addEventListener('click', function () { $('helpOverlay').hidden = true; });
  $('gearBtn').addEventListener('click', function () { $('settingsOverlay').hidden = false; });
  $('settingsClose').addEventListener('click', function () { $('settingsOverlay').hidden = true; });
  $('setSound').addEventListener('click', function () { setSound(!sound); });
  $('setTurbo').addEventListener('click', function () { setTurbo(!turbo); });

  // paytable, icon-led two columns
  var NAMES = { leopard:'Leopard', lemur:'Lemur', toucan:'Toucan', pangolin:'Pangolin',
    A:'Ace', K:'King', Q:'Queen', J:'Jack', '10':'Ten', wild:'WILD' };
  var pt = $('paytable');
  ['leopard','lemur','toucan','pangolin','A','K','Q','J','10','wild'].forEach(function (sym) {
    var row = document.createElement('div');
    row.className = 'payRow';
    row.innerHTML = '<span class="payIcon sym-' + sym + '"></span>' +
      '<span class="payName carved">' + NAMES[sym] + '</span>' +
      '<span class="payVals carved gold">×3 ' + S.PAY[sym][0] + ' · ×4 ' + S.PAY[sym][1] + ' · ×5 ' + S.PAY[sym][2] + '</span>';
    pt.appendChild(row);
  });
  var bananaRow = document.createElement('div');
  bananaRow.className = 'payRow';
  bananaRow.innerHTML = '<span class="payIcon sym-banana"></span>' +
    '<span class="payName carved">Banana Cash</span>' +
    '<span class="payVals carved gold">6+ = HOLD &amp; WIN</span>';
  pt.appendChild(bananaRow);

  // opening board
  var opening = S.drawGrid(Math.random);
  renderGrid(opening.grid, opening.bananas);
  setBananaMeter(Object.keys(opening.bananas).length);
  updateHud(0);
  window.GorillaGoldUI = { game: game, doSpin: doSpin };
})();
