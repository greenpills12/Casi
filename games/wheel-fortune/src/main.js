(function () {
  'use strict';
  var S = window.WheelState;
  var $ = function (id) { return document.getElementById(id); };
  /* CasiControl: shared wallet + admin control (guarded if absent). */
  var CC = (typeof window !== 'undefined' && window.CasiControl) || null;
  var CC_ID = 'wheel-fortune';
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
  var balance = ccInit(1000), betIdx = 2, win = 0, spinning = false, rotation = 0, sound = true;
  var fmt = function (n) { return n.toLocaleString('en-US'); };

  // sparkles
  var sp = $('sparkles');
  for (var i = 0; i < 42; i++) {
    var d = document.createElement('i'), sz = 2 + Math.random() * 3.5;
    d.style.cssText = 'left:' + Math.random() * 100 + '%;top:' + Math.random() * 100 + '%;width:' + sz + 'px;height:' + sz + 'px;animation-delay:' + Math.random() * 2.4 + 's';
    sp.appendChild(d);
  }

  // build glossy SVG wheel: 20 equal segments, gold rim, bulbs, pegs, radial labels
  var N = S.SEGMENTS.length, R = 200, CX = 210, CY = 210;
  function pt(r, deg) { var a = (deg - 90) * Math.PI / 180; return [CX + r * Math.cos(a), CY + r * Math.sin(a)]; }
  function segPath(i, r0, r1) {
    var a0 = i * 360 / N, a1 = (i + 1) * 360 / N;
    var p = [pt(r1, a0), pt(r1, a1), pt(r0, a1), pt(r0, a0)];
    return 'M' + p[0] + ' A' + r1 + ' ' + r1 + ' 0 0 1 ' + p[1] + ' L' + p[2] + ' A' + r0 + ' ' + r0 + ' 0 0 0 ' + p[3] + ' Z';
  }
  var svg = '<svg viewBox="0 0 420 420"><defs>';
  S.SEGMENTS.forEach(function (s, i) {
    svg += '<radialGradient id="g' + i + '" cx="50%" cy="50%" r="65%">' +
      '<stop offset="42%" stop-color="' + s.c1 + '"/><stop offset="100%" stop-color="' + s.c2 + '"/></radialGradient>';
  });
  svg += '<radialGradient id="rim" cx="50%" cy="42%" r="62%"><stop offset="78%" stop-color="#8a4b12"/>' +
    '<stop offset="88%" stop-color="#f5c542"/><stop offset="95%" stop-color="#ffe9a8"/><stop offset="100%" stop-color="#92400e"/></radialGradient></defs>';
  svg += '<circle cx="210" cy="210" r="207" fill="url(#rim)"/>';
  svg += '<circle cx="210" cy="210" r="186" fill="#2a0640"/>';
  S.SEGMENTS.forEach(function (s, i) {
    svg += '<path d="' + segPath(i, 46, 184) + '" fill="url(#g' + i + ')" stroke="#f5c542" stroke-width="2.4"/>';
    var mid = (i + 0.5) * 360 / N, lp = pt(s.jackpot ? 128 : 138, mid);
    var fs = s.jackpot ? 19 : (s.label.length > 3 ? 21 : 25);
    svg += '<text x="' + lp[0] + '" y="' + lp[1] + '" transform="rotate(' + (mid + 90) + ' ' + lp[0] + ' ' + lp[1] + ')" ' +
      'text-anchor="middle" dominant-baseline="middle" font-family="Luckiest Guy" font-size="' + fs + '" ' +
      'fill="' + (s.jackpot ? '#5b2100' : '#ffffff') + '" stroke="rgba(0,0,0,.45)" stroke-width="3.4" paint-order="stroke" letter-spacing="1">' + s.label + '</text>';
    var peg = pt(192, i * 360 / N);
    svg += '<circle cx="' + peg[0] + '" cy="' + peg[1] + '" r="5.2" fill="#ffe9a8" stroke="#92400e" stroke-width="1.6"/>';
    var bulb = pt(197.5, (i + 0.5) * 360 / N);
    svg += '<circle class="bulb" cx="' + bulb[0] + '" cy="' + bulb[1] + '" r="4.6" fill="' + (i % 2 ? '#ff5fc8' : '#fff3c4') + '"/>';
  });
  svg += '<circle cx="210" cy="210" r="47" fill="none" stroke="#f5c542" stroke-width="4"/></svg>';
  $('wheel').innerHTML = svg;

  var actx = null;
  function beep(f, t, dur, vol) {
    if (!sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var o = actx.createOscillator(), g = actx.createGain();
      o.frequency.value = f; o.type = 'triangle';
      g.gain.setValueAtTime(vol || 0.06, actx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + t + dur);
      o.connect(g).connect(actx.destination); o.start(actx.currentTime + t); o.stop(actx.currentTime + t + dur);
    } catch (e) {}
  }

  function render() {
    ccSync(balance);
    $('balance').textContent = fmt(balance);
    $('bet').textContent = fmt(S.BETS[betIdx]);
    $('win').textContent = fmt(win);
    $('jackpotAmt').textContent = fmt(S.BETS[betIdx] * 100);
  }
  function banner(t) { $('bannerText').textContent = t; }
  function addHistory(seg) {
    var h = $('history'), empty = h.querySelector('.histEmpty');
    if (empty) empty.remove();
    var el = document.createElement('span');
    el.className = 'hist' + (seg.mult >= 5 ? ' big' : seg.mult >= 1 ? ' win' : '');
    el.textContent = seg.jackpot ? 'JACKPOT' : seg.label;
    h.prepend(el);
    while (h.children.length > 6) h.lastChild.remove();
  }
  function celebrate(big) {
    var fx = $('fx'), colors = ['#ffd23e', '#ff5fc8', '#22d3ee', '#a855f7', '#4ade80'];
    for (var i = 0; i < (big ? 130 : 55); i++) {
      var c = document.createElement('div'); c.className = 'confetti';
      c.style.cssText = 'left:' + Math.random() * 100 + '%;background:' + colors[i % colors.length] +
        ';animation-duration:' + (1.6 + Math.random() * 1.8) + 's;animation-delay:' + Math.random() * 0.5 + 's;transform:rotate(' + Math.random() * 360 + 'deg)';
      fx.appendChild(c); setTimeout(function (el) { el.remove(); }, 4200, c);
    }
    var wr = $('wheelWrap').getBoundingClientRect(), br = $('balance').getBoundingClientRect();
    for (var j = 0; j < (big ? 22 : 10); j++) {
      var coin = document.createElement('div'); coin.className = 'flyCoin';
      var x = wr.left + wr.width / 2 + (Math.random() - 0.5) * 130, y = wr.top + wr.height / 2 + (Math.random() - 0.5) * 130;
      coin.style.cssText = 'left:' + x + 'px;top:' + y + 'px;--dx:' + (br.left - x) + 'px;--dy:' + (br.top - y) + 'px;animation-delay:' + j * 0.045 + 's';
      fx.appendChild(coin); setTimeout(function (el) { el.remove(); }, 2400, coin);
    }
    [523, 659, 784, 1046].forEach(function (f, k) { beep(f, k * 0.11, 0.28, 0.07); });
  }

  function spin() {
    if (spinning) return;
    var bet = S.BETS[betIdx];
    if (balance < bet) { banner('Not enough coins — tap + to refill!'); beep(180, 0, 0.25); return; }
    spinning = true; win = 0; balance -= bet; render();
    $('spinBtn').disabled = true;
    banner('Round and round she goes…');
    var ccF = ccDecision(0.15), idx;
    if (ccF === null) idx = S.pick(Math.random);
    else { var ccPool = []; S.SEGMENTS.forEach(function (sg, i) {
        if (ccF ? sg.mult >= 2 : sg.mult === 0) ccPool.push(i); });
      var ccTot = ccPool.reduce(function (a, i) { return a + S.SEGMENTS[i].prob; }, 0);
      var ccR = Math.random() * ccTot; idx = ccPool[ccPool.length - 1];
      for (var ccK = 0; ccK < ccPool.length; ccK++) {
        ccR -= S.SEGMENTS[ccPool[ccK]].prob; if (ccR < 0) { idx = ccPool[ccK]; break; } } }
    var seg = S.SEGMENTS[idx];
    // target: segment centre under top pointer, plus 5-7 full turns, small jitter inside segment
    var segAngle = 360 / N, centre = (idx + 0.5) * segAngle;
    var jitter = (Math.random() - 0.5) * segAngle * 0.55;
    var currentMod = ((rotation % 360) + 360) % 360;
    var delta = ((360 - centre + jitter - currentMod) % 360 + 360) % 360;
    var from = rotation, to = rotation + 360 * (5 + Math.floor(Math.random() * 3)) + delta;
    var dur = 5200, t0 = performance.now(), lastPeg = -1;
    function frame(now) {
      var t = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - t, 4); // easeOutQuart physics feel
      rotation = from + (to - from) * e;
      $('wheel').style.transform = 'rotate(' + rotation + 'deg)';
      var pegIdx = Math.floor(rotation / segAngle);
      if (pegIdx !== lastPeg) {
        lastPeg = pegIdx;
        if (t < 0.985) { beep(880 + Math.random() * 240, 0, 0.045, 0.028); }
        var p = $('pointer');
        p.style.transform = 'translateX(-50%) rotate(' + Math.min(16, 4 + (1 - t) * 14) + 'deg)';
        setTimeout(function () { p.style.transform = 'translateX(-50%) rotate(0deg)'; }, 55);
      }
      if (t < 1) requestAnimationFrame(frame);
      else finish(idx, seg, bet);
    }
    requestAnimationFrame(frame);
  }
  function finish(idx, seg, bet) {
    spinning = false; $('spinBtn').disabled = false;
    win = ccAdjust(S.payout(bet, idx), bet); balance += win; ccRecord(bet, win); render(); addHistory(seg);
    if (seg.jackpot) {
      banner('★ JACKPOT! 100× ★'); celebrate(true);
      $('winTitle').textContent = '★ JACKPOT! ★';
      $('winAmt').textContent = fmt(win);
      $('winSub').textContent = 'The wheel loves you — 100× your bet!';
      $('winModal').classList.remove('hidden');
    } else if (seg.mult >= 5) {
      banner('BIG WIN ' + seg.label + ' — ' + fmt(win) + ' coins!'); celebrate(true);
      $('winTitle').textContent = 'BIG WIN!';
      $('winAmt').textContent = fmt(win);
      $('winSub').textContent = seg.label + ' on a ' + fmt(bet) + ' bet';
      $('winModal').classList.remove('hidden');
    } else if (win > bet) { banner('You win ' + fmt(win) + ' coins! ' + seg.label); celebrate(false); }
    else if (win > 0) { banner(seg.label + ' — ' + fmt(win) + ' coins back'); beep(660, 0, 0.18); }
    else { banner('0× — the wheel is cruel. Spin again!'); beep(220, 0, 0.3, 0.05); }
  }

  $('spinBtn').addEventListener('click', spin);
  $('betMinus').addEventListener('click', function () { if (!spinning && betIdx > 0) { betIdx--; render(); beep(520, 0, 0.07); } });
  $('betPlus').addEventListener('click', function () { if (!spinning && betIdx < S.BETS.length - 1) { betIdx++; render(); beep(700, 0, 0.07); } });
  $('refillBtn').addEventListener('click', function () { if (!spinning) {
    var nb = ccRefill(balance, 1000); if (nb === null) return;
    var added = nb - balance; balance = nb; render();
    banner('+' + fmt(added) + ' coins added!'); beep(784, 0, 0.15); } });
  $('soundBtn').addEventListener('click', function () { sound = !sound; this.textContent = sound ? '♪' : '✕'; if (sound) beep(660, 0, 0.1); });
  $('infoBtn').addEventListener('click', function () { $('helpModal').classList.remove('hidden'); });
  $('closeHelp').addEventListener('click', function () { $('helpModal').classList.add('hidden'); });
  $('collectBtn').addEventListener('click', function () { $('winModal').classList.add('hidden'); });

  // odds table: two columns of category rows
  var rows = S.CATS.map(function (c) {
    return '<td>' + (c.mult === 100 ? 'JACKPOT 100×' : c.label) + '</td><td>' + (c.prob * 100).toFixed(c.prob < 0.01 ? 1 : 0) + '%</td>';
  });
  var html = '';
  for (var r = 0; r < rows.length; r += 2) html += '<tr>' + rows[r] + (rows[r + 1] || '<td></td><td></td>') + '</tr>';
  $('oddsTable').innerHTML = html;
  render();
  window.__wheel = { spin: spin, state: function () { return { balance: balance, win: win, spinning: spinning, rotation: rotation }; } };
})();
