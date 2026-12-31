'use strict';
(function () {
  var S = window.RouletteState;
  var $ = function (id) { return document.getElementById(id); };
  var CC=window.CasiControl||null, CID='roulette-royal';
  function ccSync(){ if(CC) CC.syncBalance(balance); }
  function ccAdjust(amt,bet){ return CC?CC.adjustPayout(amt,bet,CID):amt; }
  function ccRecord(bet,paid){ if(CC) CC.recordRound(CID,bet,paid); }
  function ccForce(p){ if(!CC) return null; var f=CC.shouldForceWin(CID); if(f!==null) return f;
    var b=CC.biasProbability(p,CID); return b!==p ? Math.random()<b : null; }
  if(CC) CC.markIntegrated(CID);
  var balance = CC?CC.initialBalance(1000):1000, bets = {}, lastBets = null, chip = 25, spinning = false, sound = true;
  var history = [], wheelRot = 0;

  function fmt(n) { return n.toLocaleString('en-US'); }
  function beep(f, d, type) {
    if (!sound) return;
    try {
      var ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.12, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d);
      o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + d);
    } catch (e) {}
  }

  /* ---------- wheel SVG ---------- */
  function polar(cx, cy, r, deg) {
    var a = (deg - 90) * Math.PI / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  }
  function buildWheel() {
    var seg = 360 / 37, parts = [];
    parts.push('<circle cx="150" cy="150" r="148" fill="url(#rim)"/>');
    parts.push('<circle cx="150" cy="150" r="134" fill="#2a1206"/>');
    S.ORDER.forEach(function (n, i) {
      var a0 = i * seg, a1 = a0 + seg;
      var p1 = polar(150, 150, 132, a0), p2 = polar(150, 150, 132, a1);
      var p3 = polar(150, 150, 88, a1), p4 = polar(150, 150, 88, a0);
      var fill = n === 0 ? '#0a9d58' : (S.isRed(n) ? '#c21830' : '#17171f');
      parts.push('<path d="M' + p1 + ' A132 132 0 0 1 ' + p2 + ' L' + p3 + ' A88 88 0 0 0 ' + p4 +
        ' Z" fill="' + fill + '" stroke="#e8b64c" stroke-width="1.4"/>');
      var tp = polar(150, 150, 112, a0 + seg / 2);
      parts.push('<text x="' + tp[0] + '" y="' + tp[1] + '" fill="#fff" font-size="13.5" font-weight="800" ' +
        'font-family="Baloo 2,sans-serif" text-anchor="middle" dominant-baseline="central" ' +
        'transform="rotate(' + (a0 + seg / 2) + ' ' + tp[0] + ' ' + tp[1] + ')">' + n + '</text>');
    });
    parts.push('<circle cx="150" cy="150" r="86" fill="url(#hub)"/>');
    parts.push('<circle cx="150" cy="150" r="86" fill="none" stroke="#e8b64c" stroke-width="3"/>');
    parts.push('<circle cx="150" cy="150" r="30" fill="url(#hub2)" stroke="#ffe9a8" stroke-width="2.5"/>');
    $('wheel').innerHTML =
      '<defs><radialGradient id="rim" cx="38%" cy="32%"><stop offset="0%" stop-color="#ffe9a8"/>' +
      '<stop offset="55%" stop-color="#c98a12"/><stop offset="100%" stop-color="#7a4d05"/></radialGradient>' +
      '<radialGradient id="hub" cx="42%" cy="36%"><stop offset="0%" stop-color="#7a1020"/>' +
      '<stop offset="100%" stop-color="#2c040c"/></radialGradient>' +
      '<radialGradient id="hub2" cx="38%" cy="30%"><stop offset="0%" stop-color="#fff0bc"/>' +
      '<stop offset="60%" stop-color="#d9a441"/><stop offset="100%" stop-color="#8a5c08"/></radialGradient></defs>' +
      '<g id="wheelSpin">' + parts.join('') + '</g>';
  }

  /* ---------- board ---------- */
  var cellEls = {};
  function makeCell(key, label, cls, style) {
    var b = document.createElement('button');
    b.className = 'cell ' + cls; b.dataset.key = key;
    if (style) b.setAttribute('style', style);
    b.innerHTML = '<span>' + label + '</span>';
    b.addEventListener('click', function () { placeBet(key); });
    cellEls[key] = b;
    return b;
  }
  function buildBoard() {
    var grid = document.createElement('div'); grid.id = 'boardGrid';
    grid.appendChild(makeCell('n0', '0', 'zero'));
    for (var row = 0; row < 3; row++) {
      for (var col = 0; col < 12; col++) {
        var n = col * 3 + (3 - row);
        grid.appendChild(makeCell('n' + n, n, 'num ' + (S.isRed(n) ? 'red' : 'black')));
      }
      grid.appendChild(makeCell('col' + (3 - row), '2:1', 'col'));
    }
    var spacer = document.createElement('div'); grid.appendChild(spacer);
    [['dozen1', '1st 12'], ['dozen2', '2nd 12'], ['dozen3', '3rd 12']].forEach(function (d) {
      grid.appendChild(makeCell(d[0], d[1], 'out', 'grid-column:span 4'));
    });
    grid.appendChild(document.createElement('div'));
    grid.appendChild(document.createElement('div'));
    [['low', '1–18', 'out'], ['even', 'EVEN', 'out'], ['red', 'RED', 'out redBet'],
     ['black', 'BLACK', 'out blackBet'], ['odd', 'ODD', 'out'], ['high', '19–36', 'out']]
      .forEach(function (d) { grid.appendChild(makeCell(d[0], d[1], d[2], 'grid-column:span 2')); });
    grid.appendChild(document.createElement('div'));
    $('board').appendChild(grid);
  }

  /* ---------- chips ---------- */
  function buildChips() {
    [5, 10, 25, 50, 100].forEach(function (v) {
      var b = document.createElement('button');
      b.className = 'chipBtn c' + v + (v === chip ? ' sel' : '');
      b.textContent = v; b.dataset.v = v;
      b.addEventListener('click', function () {
        chip = v; beep(700, 0.06);
        document.querySelectorAll('.chipBtn').forEach(function (c) {
          c.classList.toggle('sel', Number(c.dataset.v) === v);
        });
      });
      $('chips').appendChild(b);
    });
  }

  function render() {
    $('balanceVal').textContent = fmt(balance); ccSync();
    $('betVal').textContent = fmt(S.totalBet(bets));
    Object.keys(cellEls).forEach(function (k) {
      var el = cellEls[k], old = el.querySelector('.chipStack'); el.classList.toggle('hasBet', !!bets[k]);
      if (old) old.remove();
      if (bets[k]) {
        var s = document.createElement('span');
        s.className = 'chipStack'; s.textContent = bets[k];
        el.appendChild(s);
      }
    });
    $('spinBtn').disabled = spinning || S.totalBet(bets) === 0 || S.totalBet(bets) > balance;
    $('clearBtn').disabled = spinning || S.totalBet(bets) === 0;
    $('rebetBtn').disabled = spinning || !lastBets || S.totalBet(lastBets) > balance;
  }
  function banner(t) { $('banner').textContent = t; }

  function placeBet(key) {
    if (spinning) return;
    if (S.totalBet(bets) + chip > balance) { banner('Not enough coins, Your Majesty!'); beep(180, 0.15, 'square'); return; }
    bets[key] = (bets[key] || 0) + chip;
    beep(900, 0.05); render();
  }

  function flyCoins(n) {
    var layer = $('coinLayer');
    for (var i = 0; i < Math.min(n, 26); i++) {
      var c = document.createElement('div'); c.className = 'flyCoin';
      c.style.left = (430 + Math.random() * 320) + 'px';
      c.style.top = '-30px';
      layer.appendChild(c);
      c.animate([
        { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
        { transform: 'translateY(' + (300 + Math.random() * 110) + 'px) rotate(' + (300 + Math.random() * 400) + 'deg)', opacity: 0.9 }
      ], { duration: 950 + Math.random() * 650, delay: i * 45, easing: 'cubic-bezier(.3,.7,.6,1)' })
        .onfinish = (function (el) { return function () { el.remove(); }; })(c);
    }
  }

  function spin() {
    var total = S.totalBet(bets);
    if (spinning || !total || total > balance) return;
    spinning = true;
    balance -= total; ccSync();
    lastBets = JSON.parse(JSON.stringify(bets));
    $('winVal').textContent = '0';
    document.querySelectorAll('.winCell').forEach(function (e) { e.classList.remove('winCell'); });
    banner('No more bets… ball is rolling!');
    render();
    /* outcome bias: resample the pocket until profit/no-profit matches */
    var pWin=0; for(var n=0;n<37;n++) if(S.settle(bets,n).back>total) pWin++;
    var force=ccForce(pWin/37), result;
    for(var tries=0;;tries++){ result=S.spin();
      if(force===null||tries>=400||(S.settle(bets,result).back>total)===force) break; }
    var idx = S.ORDER.indexOf(result), seg = 360 / 37;
    /* winning pocket centre ends at the top pointer */
    var target = 360 * 6 - (idx * seg + seg / 2);
    var startRot = wheelRot % 360;
    var delta = ((target - startRot) % 360 + 360) % 360 + 360 * 5;
    wheelRot += delta;
    var g = $('wheelSpin'), ball = $('ball');
    g.style.transition = 'transform 3.8s cubic-bezier(.12,.75,.16,1)';
    g.style.transform = 'rotate(' + wheelRot + 'deg)';
    ball.animate([
      { transform: 'rotate(0deg) translateY(-108px)' },
      { transform: 'rotate(-1440deg) translateY(-108px)', offset: 0.72 },
      { transform: 'rotate(-1620deg) translateY(-100px)', offset: 0.9 },
      { transform: 'rotate(-1800deg) translateY(-108px)' }
    ], { duration: 3800, easing: 'cubic-bezier(.15,.7,.25,1)', fill: 'forwards' });
    var ticks = 0, tickInt = setInterval(function () { beep(1200 - ticks * 22, 0.03); if (++ticks > 22) clearInterval(tickInt); }, 150);
    setTimeout(function () { settle(result, total); }, 3950);
  }

  function settle(result, total) {
    spinning = false;
    var r = S.settle(bets, result);
    r.back = r.back>0?ccAdjust(r.back,total):0;
    balance += r.back; ccRecord(total,r.back);
    $('winVal').textContent = fmt(r.back);
    history.unshift(result); history = history.slice(0, 8);
    $('history').innerHTML = history.map(function (n) {
      return '<span class="histBall ' + S.colorOf(n) + '">' + n + '</span>';
    }).join('');
    if (cellEls['n' + result]) cellEls['n' + result].classList.add('winCell');
    r.detail.forEach(function (d) { if (cellEls[d.key]) cellEls[d.key].classList.add('winCell'); });
    var label = result + ' ' + S.colorOf(result).toUpperCase();
    if (r.back > 0) {
      banner(label + ' — you win ' + fmt(r.back) + '!');
      $('winAmountVal').textContent = fmt(r.back);
      $('winTitle').textContent = r.back >= total * 10 ? 'ROYAL WIN!' : 'YOU WIN!';
      $('winDetail').textContent = 'Ball landed on ' + label;
      $('winBanner').classList.remove('hidden');
      flyCoins(10 + r.back / 25);
      beep(660, 0.14); setTimeout(function () { beep(880, 0.14); }, 130);
      setTimeout(function () { beep(1320, 0.22); }, 260);
      setTimeout(function () { $('winBanner').classList.add('hidden'); }, 2600);
    } else {
      banner(label + ' — no win. Place your bets!');
      beep(220, 0.2, 'triangle');
    }
    bets = {};
    render();
  }

  $('spinBtn').addEventListener('click', spin);
  $('clearBtn').addEventListener('click', function () { if (!spinning) { bets = {}; banner('Bets cleared. Place your bets!'); render(); } });
  $('rebetBtn').addEventListener('click', function () {
    if (spinning || !lastBets) return;
    if (S.totalBet(lastBets) > balance) { banner('Not enough coins to rebet!'); return; }
    bets = JSON.parse(JSON.stringify(lastBets)); beep(800, 0.06); render();
  });
  $('refillBtn').addEventListener('click', function () { balance += 1000; beep(990, 0.1); banner('+1,000 coins, Your Majesty!'); render(); });
  $('homeBtn').addEventListener('click', function () { window.GamePackageAdapter.exitToLobby(); });
  $('soundBtn').addEventListener('click', function () { sound = !sound; $('soundBtn').classList.toggle('muted', !sound); });
  $('infoBtn').addEventListener('click', function () { $('help').classList.remove('hidden'); });
  $('closeHelp').addEventListener('click', function () { $('help').classList.add('hidden'); });
  $('winBanner').addEventListener('click', function () { $('winBanner').classList.add('hidden'); });

  buildWheel(); buildBoard(); buildChips(); render();
  /* demo bets so first paint shows chips on the board */
  bets = { red: 25, n7: 10, dozen2: 25 };
  render();
})();
