(function () {
  'use strict';
  var S = window.GoldenBootState;
  var $ = function (id) { return document.getElementById(id); };
  var GOALIES = [
    { name: 'Afro', art: 'var(--art-goalie1)' },
    { name: 'Beard', art: 'var(--art-goalie2)' },
    { name: 'Mohawk', art: 'var(--art-goalie3)' }
  ];
  var opts = { mute: false, sound: true, music: true, shootBtn: true, goalie: 0 };
  try { Object.assign(opts, JSON.parse(localStorage.getItem('gb-opts') || '{}')); } catch (e) {}
  var CC = window.CasiControl || null;
  if (CC) CC.markIntegrated('golden-boot');
  var state = S.createState(1000);
  // Session recovery
  try {
    var saved = JSON.parse(localStorage.getItem('gb-session') || 'null');
    if (saved && saved.state) { state = Object.assign(S.createState(1000), saved.state); }
  } catch (e) {}
  if (CC) state.balance = CC.initialBalance(state.balance);
  var selected = null, busy = false, auto = null;
  var forcedRng = null; // test hook
  window.__gb = { state: function () { return state; }, force: function (v) { forcedRng = v; }, shoot: function (q) { return doShoot(q); } };

  function save() {
    try {
      localStorage.setItem('gb-session', JSON.stringify({ state: state }));
      localStorage.setItem('gb-opts', JSON.stringify(opts));
    } catch (e) {}
  }
  function money(n) { return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  // --- audio (synth) ---
  var AC = null, musicTimer = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return AC; }
  function tone(f, d, type, vol, slide) {
    if (opts.mute || !opts.sound) return;
    var ctx = ac(); if (!ctx) return;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, ctx.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, ctx.currentTime + d);
    g.gain.setValueAtTime(vol || 0.12, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d);
    o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + d);
  }
  function snd(name) {
    if (name === 'kick') tone(140, 0.16, 'sine', 0.22, 55);
    else if (name === 'goal') { tone(660, 0.14, 'triangle', 0.16); setTimeout(function () { tone(880, 0.16, 'triangle', 0.16); }, 110); setTimeout(function () { tone(1320, 0.3, 'triangle', 0.16); }, 230); }
    else if (name === 'save') tone(220, 0.3, 'sawtooth', 0.08, 110);
    else if (name === 'cash') { tone(990, 0.12, 'square', 0.07); setTimeout(function () { tone(1480, 0.22, 'square', 0.07); }, 100); }
    else if (name === 'click') tone(520, 0.06, 'triangle', 0.08);
  }
  function music() {
    clearInterval(musicTimer);
    if (opts.mute || !opts.music) return;
    var notes = [262, 330, 392, 330];
    var i = 0;
    musicTimer = setInterval(function () {
      if (opts.mute || !opts.music) return;
      var keep = opts.sound; opts.sound = true;
      tone(notes[i++ % notes.length], 0.5, 'triangle', 0.028);
      opts.sound = keep;
    }, 620);
  }

  function render() {
    $('balanceVal').textContent = money(state.balance);
    $('totalBetVal').textContent = money(state.bet);
    $('betBox').textContent = money(state.bet);
    $('prizeVal').textContent = state.prize.toFixed(2);
    var pips = document.querySelectorAll('.pips i');
    pips.forEach(function (p, i) { p.classList.toggle('on', i < state.streak); });
    var base = state.phase === 'playing' ? state.atRisk : state.bet;
    document.querySelectorAll('.quad').forEach(function (el) {
      var q = S.QUADRANTS[el.dataset.q];
      var profit = base * (S.effectiveMultiplier(q.id, state.streak) - 1);
      el.querySelector('.qval').textContent = '+' + money(S.round2(profit));
      el.classList.toggle('selected', selected === el.dataset.q);
    });
    $('shootBtn').classList.toggle('hidden', !(opts.shootBtn && selected && !busy));
    $('cashBtn').classList.toggle('hidden', !(state.phase === 'playing' && state.streak >= 1 && !busy));
    if (state.phase === 'playing' && state.streak >= 1) $('cashBtn').textContent = 'CASH OUT ' + money(CC ? CC.adjustPayout(state.prize, state.bet, 'golden-boot') : state.prize);
    $('banner').textContent = state.phase === 'playing'
      ? (state.streak >= 1 ? 'GOAL! Heat Check — shoot again or cash out ' + money(CC ? CC.adjustPayout(state.prize, state.bet, 'golden-boot') : state.prize) : 'Pick a quadrant and shoot!')
      : 'Press & Hold Ball to Aim. Release to Shoot & Bet.';
    var locked = busy || state.phase === 'playing' || !!auto;
    ['minBtn', 'maxBtn', 'betDown', 'betUp'].forEach(function (id) { $(id).disabled = locked; });
    save();
  }

  function pop(text, bad) {
    var el = $('resultPop');
    el.textContent = text;
    el.className = (bad ? 'bad' : '') + (text.indexOf('$') >= 0 ? ' coin' : '');
    void el.offsetWidth;
    el.classList.add('show');
  }

  function ballHome() {
    var b = $('ball');
    b.classList.remove('flying');
    b.style.left = '50%'; b.style.bottom = ''; b.style.width = ''; b.style.transform = 'translateX(-50%)';
  }

  function doShoot(qid) {
    if (busy || !qid) return Promise.resolve(null);
    if (state.phase === 'over') S.resetRound(state);
    var rng = forcedRng != null ? function () { var v = forcedRng; forcedRng = null; return v; } : Math.random;
    var before = state.balance;
    var res = S.shoot(state, qid, rng);
    if (!res.ok) {
      if (res.error === 'insufficient-balance') {
        if (CC) { var v = parseFloat(prompt('Load wallet — enter amount to add:', '1000'));
          if (v > 0) { CC.addWallet(v); state.balance = CC.wallet(); pop('LOADED ' + money(v)); }
          else pop('LOW BALANCE', true); }
        else if (state.balance <= 0) { state.balance = 1000; pop('REFILL $1,000'); }
        else pop('LOW BALANCE', true);
        render();
      }
      return Promise.resolve(res);
    }
    busy = true; selected = null;
    snd('kick');
    // animate ball to quadrant, goalie dives (to quadrant on save, away on goal)
    var goal = $('goal').getBoundingClientRect();
    var stage = $('stage').getBoundingClientRect();
    var cx = goal.left + goal.width * (qid[1] === 'L' ? 0.25 : 0.75);
    var cy = goal.top + goal.height * (qid[0] === 'T' ? 0.28 : 0.72);
    var b = $('ball');
    b.classList.add('flying');
    b.style.left = ((cx - stage.left) / stage.width * 100) + '%';
    b.style.bottom = ((stage.height - (cy - stage.top)) / stage.height * 100) + '%';
    b.style.width = '44px';
    b.style.transform = 'translate(-50%,50%) rotate(320deg)';
    var diveQ = qid;
    if (res.goal) { // goalie guesses wrong
      var others = ['TL', 'TR', 'BL', 'BR'].filter(function (x) { return x !== qid; });
      diveQ = others[Math.floor(Math.random() * others.length)];
    }
    $('goalie').className = 'dive' + diveQ;
    render();
    return new Promise(function (resolve) {
      setTimeout(function () {
        if (res.goal) {
          $('net').classList.remove('ripple'); void $('net').offsetWidth; $('net').classList.add('ripple');
          snd('goal');
          pop(res.autoCashOut ? 'MAX HEAT! ' + money(res.paid) : 'GOOOOAL!');
          if (res.autoCashOut) $('winVal').textContent = 'WIN ' + money(res.paid);
        } else {
          snd('save');
          pop('SAVED!', true);
          $('winVal').textContent = '';
          b.style.transform = 'translate(-160%,120%) rotate(-200deg)';
        }
        setTimeout(function () {
          $('goalie').className = '';
          ballHome();
          busy = false;
          render();
          resolve(res);
        }, 750);
      }, 520);
    });
  }

  // --- aim: press & hold ball ---
  var aiming = false;
  function quadAt(x, y) {
    var g = $('goal').getBoundingClientRect();
    if (x < g.left || x > g.right || y < g.top || y > g.bottom) return null;
    return (y < g.top + g.height / 2 ? 'T' : 'B') + (x < g.left + g.width / 2 ? 'L' : 'R');
  }
  $('ball').addEventListener('pointerdown', function (e) {
    if (busy || auto) return;
    aiming = true;
    $('ball').setPointerCapture(e.pointerId);
    $('aimDot').style.display = 'block';
    moveAim(e);
    e.preventDefault();
  });
  function moveAim(e) {
    var d = $('aimDot');
    d.style.left = e.clientX + 'px'; d.style.top = e.clientY + 'px';
    var q = quadAt(e.clientX, e.clientY);
    document.querySelectorAll('.quad').forEach(function (el) { el.classList.toggle('aimed', el.dataset.q === q); });
  }
  $('ball').addEventListener('pointermove', function (e) { if (aiming) moveAim(e); });
  $('ball').addEventListener('pointerup', function (e) {
    if (!aiming) return;
    aiming = false;
    $('aimDot').style.display = 'none';
    document.querySelectorAll('.quad').forEach(function (el) { el.classList.remove('aimed'); });
    var q = quadAt(e.clientX, e.clientY);
    if (q) doShoot(q); // release outside goal cancels, no bet placed
  });
  $('ball').addEventListener('pointercancel', function () {
    aiming = false; $('aimDot').style.display = 'none';
  });

  // --- click select / double-click deselect ---
  document.querySelectorAll('.quad').forEach(function (el) {
    el.addEventListener('click', function () {
      if (busy || auto) return;
      selected = el.dataset.q; snd('click'); render();
    });
    el.addEventListener('dblclick', function () { selected = null; render(); });
  });
  $('shootBtn').addEventListener('click', function () { if (selected) doShoot(selected); });
  $('balanceVal').addEventListener('click', function () {
    if (!CC || busy || auto || state.phase === 'playing') return;
    var v = parseFloat(prompt('Load wallet — enter amount to add:', '1000'));
    if (v > 0) { CC.addWallet(v); state.balance = CC.wallet(); pop('LOADED ' + money(v)); render(); }
  });
  $('cashBtn').addEventListener('click', function () {
    var res = S.cashOut(state);
    if (res.ok) { snd('cash'); pop('CASHED ' + money(res.paid)); $('winVal').textContent = 'WIN ' + money(res.paid); render(); }
  });

  // --- bet controls ---
  function stepBet(dir) {
    var i = S.BET_STEPS.indexOf(state.bet);
    i = Math.max(0, Math.min(S.BET_STEPS.length - 1, i + dir));
    S.setBet(state, S.BET_STEPS[i]); snd('click'); render();
  }
  $('betUp').addEventListener('click', function () { stepBet(1); });
  $('betDown').addEventListener('click', function () { stepBet(-1); });
  $('minBtn').addEventListener('click', function () { S.setBet(state, S.BET_STEPS[0]); render(); });
  $('maxBtn').addEventListener('click', function () { S.setBet(state, S.BET_STEPS[S.BET_STEPS.length - 1]); render(); });

  // --- overlays / options ---
  function show(id, on) { $(id).classList.toggle('hidden', !on); }
  document.querySelectorAll('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { show(b.dataset.close, false); });
  });
  $('menuBtn').addEventListener('click', function () { show('menu', true); });
  $('backBtn').addEventListener('click', function () { location.href = 'https://greenpills12.github.io/Casi/'; });
  $('rulesBtn').addEventListener('click', function () { show('menu', false); show('rules', true); });
  function applyOpts() {
    $('optMute').checked = opts.mute; $('optSound').checked = opts.sound;
    $('optMusic').checked = opts.music; $('optShootBtn').checked = opts.shootBtn;
    $('goalieName').textContent = GOALIES[opts.goalie].name;
    $('goalie').style.content = GOALIES[opts.goalie].art;
    music(); render();
  }
  [['optMute', 'mute'], ['optSound', 'sound'], ['optMusic', 'music'], ['optShootBtn', 'shootBtn']].forEach(function (p) {
    $(p[0]).addEventListener('change', function () { opts[p[1]] = $(p[0]).checked; applyOpts(); });
  });
  $('goaliePrev').addEventListener('click', function () { opts.goalie = (opts.goalie + GOALIES.length - 1) % GOALIES.length; applyOpts(); });
  $('goalieNext').addEventListener('click', function () { opts.goalie = (opts.goalie + 1) % GOALIES.length; applyOpts(); });

  // intro popup
  if (!localStorage.getItem('gb-intro-off')) show('intro', true);
  $('playGameBtn').addEventListener('click', function () {
    if ($('dontShow').checked) try { localStorage.setItem('gb-intro-off', '1'); } catch (e) {}
    show('intro', false); ac(); music();
  });

  // paytable
  var rows = '<tr><th>Quadrant</th><th>Color</th><th>Multiplier</th><th>Score chance</th></tr>';
  Object.keys(S.QUADRANTS).forEach(function (id) {
    var q = S.QUADRANTS[id];
    rows += '<tr><td>' + q.name + '</td><td>' + q.color + '</td><td>x' + q.multiplier.toFixed(2) + '</td><td>' + (q.prob * 100).toFixed(1) + '%</td></tr>';
  });
  $('payTable').innerHTML = rows;

  // --- autoplay ---
  var autoQuads = ['TL', 'TR', 'BL', 'BR', 'TL'];
  function renderAutoQuads() {
    $('autoQuads').innerHTML = '';
    var shots = Math.max(1, Math.min(5, parseInt($('autoShots').value || '1', 10)));
    for (var i = 0; i < shots; i++) {
      (function (i) {
        var b = document.createElement('button');
        b.textContent = autoQuads[i];
        b.className = S.QUADRANTS[autoQuads[i]].color;
        b.addEventListener('click', function () {
          var ids = ['TL', 'TR', 'BL', 'BR'];
          autoQuads[i] = ids[(ids.indexOf(autoQuads[i]) + 1) % 4];
          renderAutoQuads();
        });
        $('autoQuads').appendChild(b);
      })(i);
    }
  }
  $('autoShots').addEventListener('change', renderAutoQuads);
  $('autoRandom').addEventListener('click', function () {
    var ids = ['TL', 'TR', 'BL', 'BR'];
    autoQuads = autoQuads.map(function () { return ids[Math.floor(Math.random() * 4)]; });
    renderAutoQuads();
  });
  $('autoBtn').addEventListener('click', function () { renderAutoQuads(); show('autoPanel', true); });
  $('autoStop').addEventListener('click', function () { if (auto) auto.stopped = true; });
  $('autoStart').addEventListener('click', function () {
    if (auto) return;
    var cfg = {
      rounds: Math.max(1, Math.min(50, parseInt($('autoRounds').value || '1', 10))),
      shotsPerRound: Math.max(1, Math.min(5, parseInt($('autoShots').value || '1', 10))),
      quadrants: autoQuads.slice(),
      stopProfit: parseFloat($('autoStopProfit').value || '0'),
      stopLoss: parseFloat($('autoStopLoss').value || '0')
    };
    auto = { cfg: cfg, roundsDone: 0, net: 0, stopped: false };
    $('autoStart').classList.add('hidden'); $('autoStop').classList.remove('hidden');
    show('autoPanel', false);
    runAuto();
  });
  function runAuto() {
    if (!auto) return;
    var stop = auto.stopped ? 'stopped' : S.autoplayShouldStop(auto.cfg, auto);
    if (stop) {
      $('autoStatus').textContent = 'Auto finished: ' + stop + ' (net ' + money(auto.net) + ')';
      pop('AUTO DONE');
      auto = null;
      $('autoStart').classList.remove('hidden'); $('autoStop').classList.add('hidden');
      render();
      return;
    }
    if (state.phase === 'over') S.resetRound(state);
    var wagered = state.bet, shot = 0;
    (function nextShot() {
      if (!auto || auto.stopped) { runAuto(); return; }
      if (shot >= auto.cfg.shotsPerRound) {
        var paid = 0;
        if (state.phase === 'playing' && state.streak >= 1) paid = S.cashOut(state).paid || 0;
        auto.net = S.round2(auto.net + paid - wagered);
        auto.roundsDone++;
        render();
        setTimeout(runAuto, 350);
        return;
      }
      var q = S.autoplayQuadrant(auto.cfg, shot);
      shot++;
      doShoot(q).then(function (res) {
        if (!res || !res.ok) { auto.stopped = true; runAuto(); return; }
        if (res.autoCashOut) {
          auto.net = S.round2(auto.net + res.paid - wagered);
          auto.roundsDone++;
          render();
          setTimeout(runAuto, 350);
          return;
        }
        if (!res.goal) {
          auto.net = S.round2(auto.net - wagered);
          auto.roundsDone++;
          render();
          setTimeout(runAuto, 350);
          return;
        }
        setTimeout(nextShot, 250);
      });
    })();
  }

  applyOpts();
  render();
})();
