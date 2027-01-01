'use strict';
/* Vegas Meteor UI: renders outcomes decided by src/state.js, sequenced by
   the pure state machine in src/game.js. Ambient meteors streak the sky. */
(function () {
  var S = window.VegasMeteorState;
  var M = window.VegasMeteorMachine;
  /* CasiControl: shared wallet + admin control (guarded if absent). */
  var CC = (typeof window !== 'undefined' && window.CasiControl) || null;
  var CC_ID = 'vegas-meteor';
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
  var game = S.createGame(ccInit(1000));
  var machine = M.initial();
  var $ = function (id) { return document.getElementById(id); };
  var fmt = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var RANKS = { A:1, K:1, Q:1, J:1, '10':1, '9':1 };
  var cells = []; // cells[reel][row]

  // ambient meteor shower behind the chrome
  var sky = $('meteors');
  for (var i = 0; i < 16; i++) {
    var m = document.createElement('i');
    m.style.left = (18 + Math.random() * 88) + 'vw';
    m.style.top = (Math.random() * 46) + 'vh';
    m.style.animationDuration = (3.6 + Math.random() * 4.4) + 's';
    m.style.animationDelay = (-Math.random() * 8) + 's';
    sky.appendChild(m);
  }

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
      badge.className = 'fireballBadge neon';
      badge.hidden = true;
      cell.appendChild(sym); cell.appendChild(badge);
      reelsEl.appendChild(cell);
      cells[reel].push({ cell: cell, sym: sym, badge: badge });
    }
  }
  function setCell(reel, row, symbol, fireballVal) {
    var c = cells[reel][row];
    if (RANKS[symbol]) {
      c.sym.className = 'sym rankWrap';
      c.sym.innerHTML = '<span class="rankLetter rank-' + symbol + '">' + symbol + '</span>';
    } else {
      c.sym.className = 'sym sym-' + symbol;
      c.sym.innerHTML = '';
    }
    if (symbol === 'fireball' && fireballVal) {
      c.badge.hidden = false;
      c.badge.textContent = fireballVal.jackpot
        ? fireballVal.jackpot
        : fmt(fireballVal.mult * S.BETS[game.betIndex]);
      c.badge.classList.toggle('jackpot', !!fireballVal.jackpot);
    } else {
      c.badge.hidden = true;
    }
  }
  function renderGrid(grid, fireballs) {
    for (var r = 0; r < 5; r++) for (var w = 0; w < 4; w++) {
      setCell(r, w, grid[r][w], fireballs && fireballs[r + ',' + w]);
    }
  }
  function clearMarks() {
    cells.flat().forEach(function (c) {
      c.cell.classList.remove('win', 'dim', 'locked', 'fresh', 'struck');
    });
    $('hotZoneBox').hidden = true;
    ['orbMeteor', 'orbSpark', 'orbHot'].forEach(function (id) {
      $(id).classList.remove('active');
    });
  }
  function updateHud(win) {
    ccSync(game.balance);
    var bet = S.BETS[game.betIndex];
    $('balanceVal').textContent = fmt(game.balance);
    $('betVal').textContent = fmt(bet);
    if (win != null) $('winVal').textContent = fmt(win);
    $('jpMega').textContent = fmt(S.JACKPOTS.MEGA * bet);
    $('jpMajor').textContent = fmt(S.JACKPOTS.MAJOR * bet);
    $('jpMinor').textContent = fmt(S.JACKPOTS.MINOR * bet);
    $('jpMini').textContent = fmt(S.JACKPOTS.MINI * bet);
    $('sparkVal').textContent = game.sparkCount + ' / ' + S.SPARK_TARGET +
      ' · ' + fmt(S.SPARK_PRIZE_X * bet);
  }
  function setBanner(text) { $('bannerText').textContent = text; }
  function setFireballMeter(n) {
    $('fireballCount').textContent = n + ' / 6';
    $('fireballMeter').classList.toggle('hot', n >= 4);
  }

  var actx = null;
  function blip(freq, dur, type) {
    if (!machine.sound) return;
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
      coin.style.left = (290 + Math.random() * 440) + 'px';
      coin.style.animationDelay = (Math.random() * 0.5) + 's';
      coin.style.animationDuration = (0.9 + Math.random() * 0.8) + 's';
      stage.appendChild(coin);
      setTimeout(function (el) { el.remove(); }, 2200, coin);
    }
  }
  function chipIconHtml(sym) {
    if (RANKS[sym]) return '<span class="chipIcon"><span class="rankLetter rank-' +
      sym + '">' + sym + '</span></span>';
    return '<span class="chipIcon sym-' + sym + '"></span>';
  }
  function showWin(res) {
    if (res.totalWin <= 0) return;
    var chips = [], bySym = {};
    res.wins.forEach(function (w) {
      bySym[w.symbol] = bySym[w.symbol] || { count: 0, amount: 0 };
      bySym[w.symbol].count++; bySym[w.symbol].amount += w.amount;
    });
    Object.keys(bySym).forEach(function (sym) {
      chips.push({ icon: chipIconHtml(sym),
        text: '×' + bySym[sym].count + ' · ' + fmt(bySym[sym].amount) });
    });
    if (res.hotApplied) chips.push({ icon: '<span class="chipIcon orbIcon"></span>',
      text: 'HOT ZONE ×' + res.hotZone.mult });
    if (res.feature) chips.push({ icon: chipIconHtml('fireball'),
      text: 'HOLD & WIN · ' + fmt(res.feature.featureWin) });
    if (res.sparkPrize > 0) chips.push({ icon: '<span class="chipIcon" style="background-image:var(--coin)"></span>',
      text: 'FIRESPARK · ' + fmt(res.sparkPrize) });
    $('winTitle').textContent = res.feature ? 'HOLD & WIN!'
      : (res.totalWin >= S.BETS[game.betIndex] * 15 ? 'BIG WIN!' : 'WIN');
    $('winAmount').textContent = fmt(res.totalWin);
    var box = $('winChips'); box.innerHTML = '';
    chips.slice(0, 4).forEach(function (chip) {
      var el = document.createElement('span');
      el.className = 'winChip';
      el.innerHTML = chip.icon + '<span class="neon">' + chip.text + '</span>';
      box.appendChild(el);
    });
    $('winOverlay').hidden = false;
  }

  /* --- live rolling reels: symbols stream downward, blur, stagger, bounce --- */
  var ROLL_REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rollSymEl(symbol) {
    var d = document.createElement('div');
    if (RANKS[symbol]) {
      d.className = 'sym rankWrap';
      d.innerHTML = '<span class="rankLetter rank-' + symbol + '">' + symbol + '</span>';
      return d;
    }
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

  function delay(ms) {
    return new Promise(function (res) {
      setTimeout(res, machine.turbo ? ms * 0.45 : ms);
    });
  }
  function showHotZone(zone) {
    var box = $('hotZoneBox'), frame = $('frame');
    var a = cells[zone.reel][zone.row].cell.getBoundingClientRect();
    var b = cells[zone.reel + 1][zone.row + 1].cell.getBoundingClientRect();
    var f = frame.getBoundingClientRect();
    var scale = f.width / frame.offsetWidth;
    box.style.left = ((a.left - f.left) / scale - 3) + 'px';
    box.style.top = ((a.top - f.top) / scale - 3) + 'px';
    box.style.width = ((b.right - a.left) / scale + 6) + 'px';
    box.style.height = ((b.bottom - a.top) / scale + 6) + 'px';
    box.hidden = false;
  }
  async function animateMeteor(res) {
    $('orbMeteor').classList.add('active');
    $('meteorVal').textContent = 'STRIKING!';
    setBanner('Meteor Shower!');
    blip(220, 0.4, 'sawtooth');
    var frame = $('frame'), f = frame.getBoundingClientRect();
    var scale = f.width / frame.offsetWidth;
    res.meteor.landed.forEach(function (hit, idx) {
      var c = cells[hit.reel][hit.row].cell.getBoundingClientRect();
      var el = document.createElement('div');
      el.className = 'strike';
      el.style.left = ((c.left - f.left) / scale + c.width / scale / 2 - 17) + 'px';
      el.style.top = ((c.top - f.top) / scale + c.height / scale / 2 - 17) + 'px';
      el.style.animationDelay = (idx * 0.13) + 's';
      frame.appendChild(el);
      setTimeout(function () {
        setCell(hit.reel, hit.row, res.grid[hit.reel][hit.row],
          res.fireballs[hit.reel + ',' + hit.row]);
        cells[hit.reel][hit.row].cell.classList.add('struck', 'fresh');
        blip(520 + idx * 70, 0.16, 'square');
        el.remove();
      }, (machine.turbo ? 260 : 560) + idx * 130);
    });
    await delay(750 + res.meteor.landed.length * 140);
    renderGrid(res.grid, res.fireballs);
    setFireballMeter(res.fireballCount);
    $('orbMeteor').classList.remove('active');
    $('meteorVal').textContent = 'ANY SPIN!';
  }
  async function animateFeature(res) {
    var bar = $('featureBar'), text = $('featureText');
    bar.hidden = false;
    var locked = {};
    Object.keys(res.fireballs).forEach(function (k) { locked[k] = res.fireballs[k]; });
    function paint(freshKeys) {
      for (var r = 0; r < 5; r++) for (var w = 0; w < 4; w++) {
        var key = r + ',' + w, c = cells[r][w];
        if (locked[key]) {
          setCell(r, w, 'fireball', locked[key]);
          c.cell.classList.add('locked'); c.cell.classList.remove('dim');
          c.cell.classList.toggle('fresh', !!(freshKeys && freshKeys[key]));
        } else {
          c.cell.classList.add('dim'); c.cell.classList.remove('locked');
          c.badge.hidden = true;
        }
      }
    }
    text.textContent = 'HOLD & WIN! ' + res.fireballCount + ' FIREBALLS!';
    paint(null); blip(660, 0.25, 'square'); coinShower(18);
    await delay(1100);
    for (var i = 0; i < res.feature.steps.length; i++) {
      var step = res.feature.steps[i];
      var empties = [];
      for (var r = 0; r < 5; r++) for (var w = 0; w < 4; w++) {
        if (!locked[r + ',' + w]) empties.push([r, w]);
      }
      await rollEmptyCells(empties, function (p) {
        return step.landed[p[0] + ',' + p[1]] ? 'fireball'
          : S.SYMBOLS[Math.floor(Math.random() * 12)];
      }, machine.turbo);
      Object.keys(step.landed).forEach(function (k) { locked[k] = step.landed[k]; });
      paint(step.landed);
      setFireballMeter(step.lockedCount);
      text.textContent = Object.keys(step.landed).length
        ? 'YES! RESPINS RESET · ' + step.respinsLeft + ' LEFT'
        : 'RESPINS LEFT: ' + step.respinsLeft;
      if (Object.keys(step.landed).length) { blip(880, 0.2, 'square'); }
      await delay(750);
    }
    text.textContent = res.feature.fullBoard
      ? 'FULL BOARD! MEGA +' + fmt(res.feature.featureWin)
      : 'COLLECTED ' + fmt(res.feature.featureWin) + '!';
    coinShower(26); blip(1046, 0.4, 'square');
    await delay(1200);
    bar.hidden = true;
  }

  async function doSpin() {
    if (!M.canSpin(machine)) return;
    if (game.balance < S.BETS[game.betIndex]) {
      setBanner('Out of coins — tap refill!');
      machine = M.transition(machine, { type: 'SPIN', stopAuto: true });
      machine = M.transition(machine, { type: 'REELS_LANDED' });
      updateAuto();
      return;
    }
    machine = M.transition(machine, { type: 'SPIN' });
    $('spinBtn').disabled = true;
    $('winOverlay').hidden = true;
    clearMarks(); setFireballMeter(0);
    $('hotVal').textContent = 'WIN ×2–×5';
    var ccBet = S.BETS[game.betIndex], ccF = ccForce();
    var ccSnap = { balance: game.balance, sparkCount: game.sparkCount,
      sparkBet: game.sparkBet, lastWin: game.lastWin };
    var res = S.playSpin(game, Math.random);
    for (var ccTry = 0; ccF !== null && ccTry < 60 &&
        ((ccF && res.totalWin <= 0) || (!ccF && res.totalWin > 0)); ccTry++) {
      game.balance = ccSnap.balance; game.sparkCount = ccSnap.sparkCount;
      game.sparkBet = ccSnap.sparkBet; game.lastWin = ccSnap.lastWin;
      res = S.playSpin(game, Math.random);
    }
    if (res.totalWin > 0) { var ccAdj = ccAdjust(res.totalWin, ccBet);
      game.balance += ccAdj - res.totalWin; res.totalWin = ccAdj; game.lastWin = ccAdj; }
    ccRecord(ccBet, res.totalWin); ccSync(game.balance);
    updateHud(0);
    setBanner('Spinning…');
    blip(440, 0.12);
    await rollGrid(res.baseGrid, machine.turbo, function (reel) {
      for (var w = 0; w < 4; w++) {
        setCell(reel, w, res.baseGrid[reel][w], res.baseFireballs[reel + ',' + w]);
      }
      blip(300 + reel * 60, 0.08);
    });
    renderGrid(res.baseGrid, res.baseFireballs);
    setFireballMeter(Object.keys(res.baseFireballs).length);
    machine = M.transition(machine, { type: 'REELS_LANDED',
      hasMeteor: !!res.meteor,
      hasFeature: !res.meteor && !!res.feature,
      hasWin: !res.meteor && !res.feature && res.totalWin > 0 });
    if (res.meteor) {
      await delay(420);
      await animateMeteor(res);
      machine = M.transition(machine, { type: 'METEOR_DONE',
        hasFeature: !!res.feature,
        hasWin: !res.feature && res.totalWin > 0 });
    }
    if (res.hotZone) {
      showHotZone(res.hotZone);
      $('orbHot').classList.add('active');
      $('hotVal').textContent = '×' + res.hotZone.mult +
        (res.hotApplied ? ' WIN!' : ' ZONE');
      if (res.hotApplied) { setBanner('Hot Zone ×' + res.hotZone.mult + '!'); blip(980, 0.3, 'square'); }
      await delay(650);
    }
    if (res.wins.length) {
      var winCells = {};
      res.wins.forEach(function (win) {
        win.cells.forEach(function (p) { winCells[p[0] + ',' + p[1]] = true; });
      });
      for (var a = 0; a < 5; a++) for (var b = 0; b < 4; b++) {
        cells[a][b].cell.classList.toggle('win', !!winCells[a + ',' + b]);
        cells[a][b].cell.classList.toggle('dim',
          !winCells[a + ',' + b] && res.grid[a][b] !== 'fireball');
      }
    }
    if (res.sparkPrize > 0) {
      $('orbSpark').classList.add('active');
      setBanner('FireSpark pays ' + fmt(res.sparkPrize) + '!');
      blip(1174, 0.35, 'square');
    }
    if (res.feature) {
      await delay(500);
      await animateFeature(res);
      renderGrid(res.grid, res.feature.locked);
      machine = M.transition(machine, { type: 'FEATURE_DONE',
        hasWin: res.totalWin > 0 });
    }
    updateHud(res.totalWin);
    if (res.totalWin > 0) {
      if (!res.sparkPrize) setBanner(res.feature ? 'Fireball gold collected!'
        : 'Winner! +' + fmt(res.totalWin));
      if (res.totalWin >= S.BETS[game.betIndex] * 10) coinShower(24);
      blip(784, 0.25);
      showWin(res);
      await delay(turboWait());
      $('winOverlay').hidden = true;
      if (machine.phase === 'winBanner') {
        machine = M.transition(machine, { type: 'WIN_SHOWN' });
      }
    } else {
      setBanner(res.fireballCount >= 4
        ? 'So close — ' + res.fireballCount + ' fireballs!'
        : 'Light up the Strip!');
    }
    $('spinBtn').disabled = false;
    var wasAuto = machine.autoLeft > 0;
    machine = M.transition(machine, { type: 'SETTLE' });
    updateAuto();
    if (machine.autoLeft > 0) {
      setTimeout(doSpin, machine.turbo ? 120 : 350);
    } else if (wasAuto) {
      setBanner('Autoplay done!');
    }
  }
  function turboWait() { return machine.turbo ? 900 : 1700; }
  function updateAuto() {
    $('autoLabel').textContent = machine.autoLeft > 0 ? 'STOP ' + machine.autoLeft : 'AUTO';
    $('autoBtn').classList.toggle('on', machine.autoLeft > 0);
  }

  $('spinBtn').addEventListener('click', doSpin);
  $('autoBtn').addEventListener('click', function () {
    if (machine.autoLeft > 0) {
      machine = M.transition(machine, { type: 'STOP_AUTO' });
      updateAuto(); setBanner('Autoplay stopped'); return;
    }
    if (!M.canSpin(machine)) return;
    machine = M.transition(machine, { type: 'SPIN', autoLeft: 25 });
    machine = M.transition(machine, { type: 'REELS_LANDED' });
    updateAuto(); doSpin();
  });
  function setTurbo(v) {
machine = M.transition(machine, { type: 'TOGGLE', turbo: v });
    $('turboBtn').classList.toggle('on', v);
    $('turboBtn').setAttribute('aria-pressed', String(v));
    $('setTurboVal').textContent = v ? 'ON' : 'OFF';
  }
  function setSound(v) {
machine = M.transition(machine, { type: 'TOGGLE', sound: v });
    $('soundGlyph').textContent = v ? '♪' : '✕';
    $('setSoundVal').textContent = v ? 'ON' : 'OFF';
  }
  $('turboBtn').addEventListener('click', function () { setTurbo(!machine.turbo); });
  $('soundBtn').addEventListener('click', function () { setSound(!machine.sound); });
  function changeBet(delta) {
    if (!M.canChangeBet(machine)) return;
    machine = M.transition(machine, { type: 'BET_CHANGE' });
    game.betIndex = Math.max(0, Math.min(S.BETS.length - 1, game.betIndex + delta));
    game.sparkCount = 0;              // counter prize matches its bet
    game.sparkBet = S.BETS[game.betIndex];
    updateHud(); blip(delta > 0 ? 392 : 330, 0.07);
  }
  $('betMinus').addEventListener('click', function () { changeBet(-1); });
  $('betPlus').addEventListener('click', function () { changeBet(1); });
  function refill() {
    if (machine.phase !== 'idle') return;
    machine = M.transition(machine, { type: 'REFILL' });
    var nb = ccRefill(game.balance, 1000); if (nb === null) return;
    var added = nb - game.balance; game.balance = nb;
    updateHud(); setBanner('+' + fmt(added) + ' coins!'); blip(880, 0.15);
  }
  $('balancePlaque').addEventListener('click', refill);
  $('refillBtn').addEventListener('click', refill);
  $('infoBtn').addEventListener('click', function () { $('helpOverlay').hidden = false; });
  $('helpClose').addEventListener('click', function () { $('helpOverlay').hidden = true; });
  $('gearBtn').addEventListener('click', function () { $('settingsOverlay').hidden = false; });
  $('settingsClose').addEventListener('click', function () { $('settingsOverlay').hidden = true; });
  $('setSound').addEventListener('click', function () { setSound(!machine.sound); });
  $('setTurbo').addEventListener('click', function () { setTurbo(!machine.turbo); });

  // paytable, icon-led two columns (ranks are glitter typography)
  var NAMES = { martini:'Martini', roulette:'Roulette', sign:'Neon Sign',
    cards:'Cards', chips:'Chips', dice:'Dice', A:'Ace', K:'King', Q:'Queen',
    J:'Jack', '10':'Ten', '9':'Nine', wild:'WILD' };
  var pt = $('paytable');
  ['martini','roulette','sign','cards','chips','dice','A','K','Q','J','10','9','wild']
  .forEach(function (sym) {
    var row = document.createElement('div');
    row.className = 'payRow';
    row.innerHTML = (RANKS[sym]
      ? '<span class="payIcon"><span class="rankLetter rank-' + sym + '">' + sym + '</span></span>'
      : '<span class="payIcon sym-' + sym + '"></span>') +
      '<span class="payName neon">' + NAMES[sym] + '</span>' +
      '<span class="payVals neon neonGold">×3 ' + S.PAY[sym][0] + ' · ×4 ' +
      S.PAY[sym][1] + ' · ×5 ' + S.PAY[sym][2] + '</span>';
    pt.appendChild(row);
  });
  var fbRow = document.createElement('div');
  fbRow.className = 'payRow';
  fbRow.innerHTML = '<span class="payIcon sym-fireball"></span>' +
    '<span class="payName neon">Fireball</span>' +
    '<span class="payVals neon neonGold">6+ = HOLD &amp; WIN</span>';
  pt.appendChild(fbRow);

  // opening board
  var opening = S.drawGrid(Math.random);
  renderGrid(opening.grid, opening.fireballs);
  setFireballMeter(Object.keys(opening.fireballs).length);
  updateHud(0);
  window.VegasMeteorUI = { game: game, doSpin: doSpin,
    machine: function () { return machine; } };
})();
