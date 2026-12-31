'use strict';
(function () {
  var S = window.CoinPusherState;
  var canvas = document.getElementById('field');
  var ctx = canvas.getContext('2d');
  var W = canvas.width, H = canvas.height;
  /* CasiControl: shared wallet + admin control (guarded if absent). */
  var CC = (typeof window !== 'undefined' && window.CasiControl) || null;
  var CC_ID = 'coin-pusher';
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
  var balance = ccInit(1000), winTotal = 0, valIdx = 1, aimX = 50, ccPendingBet = 0;
  var coins = S.seedShelf();
  var auto = false, autoTimer = 0, sound = true, last = performance.now(), t0 = last;
  var falling = []; // tray animation {x,y,vy,kind}
  var coinImg = new Image();
  coinImg.src = getComputedStyle(document.documentElement).getPropertyValue('--coin')
    .trim().replace(/^url\(["']?/, '').replace(/["']?\)$/, '');

  var $ = function (id) { return document.getElementById(id); };
  function fmt(n) { return n.toLocaleString('en-US'); }
  function coinValue() { return S.VALUES[valIdx]; }
  function renderHud() {
    ccSync(balance);
    $('balance').textContent = fmt(balance);
    $('win').textContent = fmt(winTotal);
    $('coinValue').textContent = coinValue();
    $('dropCost').textContent = coinValue();
    $('shelfCount').textContent = coins.length;
    $('dropBtn').disabled = balance < coinValue();
  }
  var toastTimer = 0;
  function toast(msg) {
    var el = $('toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 1100);
  }
  function beep(freq, dur) {
    if (!sound) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      var ac = beep.ac || (beep.ac = new AC());
      var o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = freq; o.type = 'sine';
      g.gain.setValueAtTime(0.08, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
    } catch (e) { /* silent */ }
  }
  function drop() {
    var v = coinValue();
    if (balance < v) { toast('REFILL!'); return false; }
    balance -= v; ccPendingBet += v;
    var c = S.makeCoin(aimX + (Math.random() - 0.5) * 1.2, 12, 'coin');
    c.vy = 26;
    coins.push(c);
    // occasional prize rides in with the pile
    if (Math.random() < 0.07) {
      var p = S.makeCoin(14 + Math.random() * 72, 20, Math.random() < 0.4 ? 'gem' : 'chip');
      p.vy = 10; coins.push(p);
    }
    beep(880, 0.08);
    renderHud();
    return true;
  }
  function toPx(x, y) { return [x / 100 * W, 26 + y / 100 * (H - 52)]; }
  function drawCoin(c) {
    var p = toPx(c.x, c.y), r = c.r / 100 * W;
    ctx.save(); ctx.translate(p[0], p[1]); ctx.scale(1, 0.68); ctx.translate(-p[0], -p[1]);
    ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 3;
    if (c.kind === 'gem') {
      var g = ctx.createLinearGradient(p[0] - r, p[1] - r, p[0] + r, p[1] + r);
      g.addColorStop(0, '#fda4af'); g.addColorStop(0.5, '#e11d48'); g.addColorStop(1, '#881337');
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(p[0], p[1] - r); ctx.lineTo(p[0] + r, p[1] - r * 0.25);
      ctx.lineTo(p[0], p[1] + r); ctx.lineTo(p[0] - r, p[1] - r * 0.25);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fecdd3'; ctx.lineWidth = 1.6; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.75)';
      ctx.beginPath(); ctx.ellipse(p[0] - r * 0.3, p[1] - r * 0.35, r * 0.22, r * 0.13, -0.6, 0, 6.29); ctx.fill();
    } else if (c.kind === 'chip') {
      ctx.fillStyle = '#7c3aed'; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.29); ctx.fill();
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.arc(p[0], p[1], r - 2, 0, 6.29); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.arc(p[0], p[1], r * 0.45, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#7c3aed'; ctx.font = '800 ' + Math.round(r * 0.8) + 'px "Baloo 2",sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('2×', p[0], p[1] + 1);
    } else if (coinImg.complete && coinImg.naturalWidth) {
      ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.29); ctx.clip();
      ctx.drawImage(coinImg, p[0] - r * 1.14, p[1] - r * 1.14, r * 2.28, r * 2.28);
      ctx.restore(); ctx.save();
      ctx.strokeStyle = 'rgba(253,230,138,.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(p[0], p[1], r - 1, 0, 6.29); ctx.stroke();
    } else {
      var gg = ctx.createRadialGradient(p[0] - r * 0.35, p[1] - r * 0.35, r * 0.15, p[0], p[1], r);
      gg.addColorStop(0, '#bbf7d0'); gg.addColorStop(0.55, '#22c55e'); gg.addColorStop(1, '#14532d');
      ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.29); ctx.fill();
    }
    ctx.restore();
  }
  function draw(pusherY) {
    // shelf
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#3b1470'); grad.addColorStop(0.55, '#2e1065'); grad.addColorStop(1, '#1d083f');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(251,191,36,.16)'; ctx.lineWidth = 1;
    for (var i = 1; i < 6; i++) {
      var y = 26 + i * (H - 52) / 6;
      ctx.beginPath(); ctx.moveTo(8, y); ctx.lineTo(W - 8, y); ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,217,77,.05)';
    for (var sx = 0; sx < 8; sx++) ctx.fillRect(14 + sx * (W - 28) / 8, 24, (W - 28) / 16, H - 60);
    var rail = ctx.createLinearGradient(0, 0, 14, 0);
    rail.addColorStop(0, '#92400e'); rail.addColorStop(0.5, '#f59e0b'); rail.addColorStop(1, '#fde68a');
    ctx.fillStyle = rail; ctx.fillRect(0, 18, 11, H - 44); ctx.fillRect(W - 11, 18, 11, H - 44);
    // pusher plate
    var py = toPx(0, pusherY)[1];
    var pg = ctx.createLinearGradient(0, py - 30, 0, py + 4);
    pg.addColorStop(0, '#fde68a'); pg.addColorStop(0.5, '#f59e0b'); pg.addColorStop(1, '#92400e');
    ctx.fillStyle = pg;
    ctx.beginPath(); ctx.roundRect(10, py - 30, W - 20, 34, 8); ctx.fill();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(69,26,3,.85)';
    ctx.font = '17px Bungee, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('★ PUSHER ★', W / 2, py - 12);
    ctx.fillStyle = '#fff3d6';
    for (var rv = 0; rv < 9; rv++) { ctx.beginPath(); ctx.arc(34 + rv * (W - 68) / 8, py - 25, 2.6, 0, 6.29); ctx.fill(); }
    // aim guide
    var ax = aimX / 100 * W;
    ctx.strokeStyle = 'rgba(253,230,138,.5)'; ctx.setLineDash([4, 6]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ax, 2); ctx.lineTo(ax, py - 34); ctx.stroke(); ctx.setLineDash([]);
    // coins sorted back-to-front for overlap depth
    var sorted = coins.slice().sort(function (a, b) { return a.y - b.y; });
    for (var k = 0; k < sorted.length; k++) drawCoin(sorted[k]);
    // front edge + gutters + tray
    var ey = toPx(0, 100)[1];
    ctx.fillStyle = '#12042b'; ctx.fillRect(0, ey + 8, W, H - ey);
    var gw = S.FIELD.gutter / 100 * W;
    ctx.fillStyle = 'rgba(225,29,72,.75)';
    ctx.fillRect(0, ey - 4, gw, 12); ctx.fillRect(W - gw, ey - 4, gw, 12);
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(gw, ey - 4, W - gw * 2, 5);
    ctx.fillStyle = '#ffe9b0'; ctx.font = '14px Bungee, sans-serif';
    ctx.fillText('▼ ▼ ▼', W / 2, ey + 20);
    ctx.fillStyle = '#fecdd3'; ctx.font = '800 10px "Baloo 2",sans-serif';
    ctx.fillText('GUTTER', gw / 2 + 4, ey + 20);
    ctx.fillText('GUTTER', W - gw / 2 - 4, ey + 20);
    // falling into tray
    for (var f = falling.length - 1; f >= 0; f--) {
      var it = falling[f];
      it.y += it.vy; it.vy += 0.7;
      drawCoin({ x: it.x, y: 100 + (it.y - ey) / (H - 52) * 100, r: 3.4, kind: it.kind });
      if (it.y > H + 24) falling.splice(f, 1);
    }
  }
  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05); last = now;
    var t = (now - t0) / 1000;
    var pusherY = S.pusherAt(t);
    var res = S.step(coins, pusherY, dt);
    if (res.collected.length || res.lost.length) {
      var gained = 0;
      res.collected.forEach(function (c) {
        gained += S.prizeFor(c, coinValue());
        falling.push({ x: c.x, y: toPx(0, 100)[1], vy: 1.5, kind: c.kind });
      });
      if (gained > 0) {
        var ccAdj = ccAdjust(gained, ccPendingBet || coinValue());
        balance += ccAdj; winTotal += ccAdj;
        ccRecord(ccPendingBet, ccAdj); ccPendingBet = 0;
        toast('+' + fmt(ccAdj));
        beep(ccAdj >= coinValue() * 5 ? 1320 : 990, 0.14);
      }
      renderHud();
    }
    if (auto) {
      autoTimer += dt;
      if (autoTimer > 0.85) { autoTimer = 0; if (!drop()) { auto = false; $('autoBtn').classList.remove('on'); $('autoBtn').textContent = 'AUTO DROP'; } }
    }
    if (coins.length < 34 && Math.random() < dt * 0.8) {
      var refill = S.makeCoin(12 + Math.random() * 76, 18, Math.random() < 0.12 ? 'chip' : 'coin');
      refill.vy = 16; coins.push(refill); renderHud();
    }
    $('chute').style.left = (13 + aimX / 100 * W) + 'px';
    draw(pusherY);
    requestAnimationFrame(frame);
  }
  function aimFromEvent(e) {
    var r = canvas.getBoundingClientRect();
    var cx = (e.touches && e.touches[0] ? e.touches[0].clientX : e.clientX);
    aimX = Math.max(6, Math.min(94, (cx - r.left) / r.width * 100));
  }
  canvas.addEventListener('pointermove', aimFromEvent);
  canvas.addEventListener('pointerdown', function (e) { aimFromEvent(e); drop(); });
  $('dropBtn').addEventListener('click', drop);
  $('autoBtn').addEventListener('click', function () {
    auto = !auto; autoTimer = 1;
    this.classList.toggle('on', auto);
    this.textContent = auto ? 'STOP AUTO' : 'AUTO DROP';
  });
  $('valUp').addEventListener('click', function () { valIdx = Math.min(S.VALUES.length - 1, valIdx + 1); renderHud(); });
  $('valDown').addEventListener('click', function () { valIdx = Math.max(0, valIdx - 1); renderHud(); });
  $('refillBtn').addEventListener('click', function () {
    var nb = ccRefill(balance, 1000); if (nb === null) return;
    var added = nb - balance; balance = nb; toast('+' + fmt(added)); renderHud(); });
  $('soundBtn').addEventListener('click', function () { sound = !sound; this.style.opacity = sound ? 1 : 0.55; });
  $('infoBtn').addEventListener('click', function () { $('help').hidden = false; });
  $('closeHelp').addEventListener('click', function () { $('help').hidden = true; });
  renderHud();
  requestAnimationFrame(frame);
  window.CoinPusherGame = { drop: drop, coins: function () { return coins; },
    balance: function () { return balance; } };
})();
