'use strict';
/* Craps Pass Line — page wiring. Round logic lives in src/state.js
 * (the same module the node tests import); this file only renders it. */
(function () {
  var L = window.CrapsPassLine;
  var coord = window.CrapsCoordinator.createRoundCoordinator();
  var $ = function (id) { return document.getElementById(id); };

  var saved = null;
  try { saved = JSON.parse(localStorage.getItem('casi-craps-pass-line') || 'null'); } catch (e) { /* private mode */ }
  var state = L.createGame(saved && saved.balance > 0 ? { balance: saved.balance } : {});
  var sound = true;
  var forced = [];           // test hook queue of [d1,d2]
  var audioCtx = null;

  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8],
               5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  /* Real 3D cube dice, rendered on canvas (CSS preserve-3d does not
   * paint in every WebKit build; canvas projection is exact and
   * verifiable). Six pip faces, opposites sum to 7:
   * front 1 / back 6 / right 3 / left 4 / top 2 / bottom 5.
   * FACE_ROT brings the rolled value to the front; a fixed tilt then
   * shows top+side faces like the design dice. */
  var FACE_ROT = { 1: [0, 0], 2: [-90, 0], 3: [0, -90],
                   4: [0, 90], 5: [90, 0], 6: [0, 180] };
  var FACES = [
    { v: 1, n: [0, 0, 1],  u: [1, 0, 0],  w: [0, -1, 0] },
    { v: 6, n: [0, 0, -1], u: [-1, 0, 0], w: [0, -1, 0] },
    { v: 3, n: [1, 0, 0],  u: [0, 0, -1], w: [0, -1, 0] },
    { v: 4, n: [-1, 0, 0], u: [0, 0, 1],  w: [0, -1, 0] },
    { v: 2, n: [0, -1, 0], u: [1, 0, 0],  w: [0, 0, -1] },
    { v: 5, n: [0, 1, 0],  u: [1, 0, 0],  w: [0, 0, 1] }
  ];
  var PIP_XY = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]],
    3: [[-1, -1], [0, 0], [1, 1]],
    4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
    5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
    6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
  function rotX(a) { var c = Math.cos(a), s = Math.sin(a);
    return [1, 0, 0, 0, c, -s, 0, s, c]; }
  function rotY(a) { var c = Math.cos(a), s = Math.sin(a);
    return [c, 0, s, 0, 1, 0, -s, 0, c]; }
  function mul(A, B) { var o = [];
    for (var r = 0; r < 3; r++) for (var c = 0; c < 3; c++)
      o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[3 + c] + A[r * 3 + 2] * B[6 + c]);
    return o; }
  function apply(M, v) {
    return [M[0] * v[0] + M[1] * v[1] + M[2] * v[2],
            M[3] * v[0] + M[4] * v[1] + M[5] * v[2],
            M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
  }
  var DEG = Math.PI / 180;
  var cubes = {};
  [$('die1'), $('die2')].forEach(function (scene, idx) {
    var canvas = document.createElement('canvas');
    canvas.className = 'die-canvas';
    scene.appendChild(canvas);
    var shadow = document.createElement('div'); shadow.className = 'die-shadow';
    scene.appendChild(shadow);
    cubes[scene.id] = { canvas: canvas, ctx: canvas.getContext('2d'),
      tiltY: (idx === 0 ? -24 : 21) * DEG, ax: 0, ay: 0, spins: 0 };
  });
  function drawCube(el) {
    var c = cubes[el.id], canvas = c.canvas, ctx = c.ctx;
    var size = el.clientWidth || 64;
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var px = Math.round(size * 1.9 * dpr);
    if (canvas.width !== px) { canvas.width = px; canvas.height = px; }
    ctx.clearRect(0, 0, px, px);
    var R = mul(mul(rotX(-19 * DEG), rotY(c.tiltY)),
                mul(rotX(c.ax * DEG), rotY(c.ay * DEG)));
    var half = px * 0.235, cx = px / 2, cy = px / 2, persp = px * 2.6;
    function proj(v) {
      var p = apply(R, v), s = persp / (persp - p[2] * half);
      return [cx + p[0] * half * s, cy + p[1] * half * s, p[2]];
    }
    var drawn = FACES.map(function (f) {
      var n = apply(R, f.n);
      return { f: f, nz: n[2], shade: 0.62 + 0.38 * Math.max(0, n[2]) };
    }).filter(function (d) { return d.nz > 0.02; })
      .sort(function (a, b) { return a.nz - b.nz; });
    drawn.forEach(function (d) {
      var f = d.f, pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) {
        return proj([f.n[0] + f.u[0] * q[0] + f.w[0] * q[1],
                     f.n[1] + f.u[1] * q[0] + f.w[1] * q[1],
                     f.n[2] + f.u[2] * q[0] + f.w[2] * q[1]]);
      });
      var grad = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
      var base = [224, 20, 28];
      function col(k) { return 'rgb(' + base.map(function (x) {
        return Math.min(255, Math.round(x * d.shade * k)); }).join(',') + ')'; }
      grad.addColorStop(0, col(1.45)); grad.addColorStop(0.5, col(1)); grad.addColorStop(1, col(0.62));
      ctx.beginPath();
      pts.forEach(function (p, i) { i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
      ctx.closePath();
      ctx.fillStyle = grad; ctx.fill();
      ctx.lineJoin = 'round'; ctx.lineWidth = px * 0.045;
      ctx.strokeStyle = col(0.92); ctx.stroke();
      var edge = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]);
      PIP_XY[f.v].forEach(function (q) {
        var p = proj([f.n[0] + (f.u[0] * q[0] + f.w[0] * q[1]) * 0.52,
                      f.n[1] + (f.u[1] * q[0] + f.w[1] * q[1]) * 0.52,
                      f.n[2] + (f.u[2] * q[0] + f.w[2] * q[1]) * 0.52]);
        var r = Math.max(2, edge * 0.085);
        var g2 = ctx.createRadialGradient(p[0] - r * 0.35, p[1] - r * 0.35, r * 0.15, p[0], p[1], r);
        g2.addColorStop(0, '#ffffff'); g2.addColorStop(1, '#ddd5c2');
        ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2);
        ctx.fillStyle = g2; ctx.fill();
      });
    });
  }
  function showDie(el, face) {
    var c = cubes[el.id];
    c.ax = FACE_ROT[face][0] + c.spins * 720;
    c.ay = FACE_ROT[face][1] + c.spins * 720;
    el.dataset.face = face;
    drawCube(el);
  }
  showDie($('die1'), 3); showDie($('die2'), 4);
  window.addEventListener('resize', function () {
    drawCube($('die1')); drawCube($('die2'));
  });

  /* Open-source 3D dice: @3d-dice/dice-box-threejs 0.0.12 (MIT),
   * vendored in custom/dice/ — see custom/README.md. Game logic
   * decides the roll; the library is given predetermined faces via
   * notation "2dpip@d1,d2" (pip faces) and only animates landing on them. Payout
   * never comes from physics readback. Any load/WebGL failure keeps
   * the canvas cubes above as the fallback. */
  var diceBox = null, diceLibState = 'loading', lastLibResult = null;
  (function initDiceLib() {
    try {
      var url = new URL('custom/dice/dice-box-threejs.es.js', document.baseURI).href;
      import(url).then(function (mod) {
        var DiceBox = mod.default;
        diceBox = new DiceBox('#diceBox', {
          assetPath: './custom/dice/',
          sounds: false,
          shadows: true,
          theme_surface: 'green-felt',
          theme_material: 'plastic',
          theme_customColorset: {
            name: 'casi-red', foreground: '#ffffff', background: '#e0161e',
            outline: '#7a0a0e', texture: 'none', material: 'plastic'
          },
          baseScale: 54,
          strength: 1.1,
          light_intensity: 1.6,
          color_spotlight: 0xfff2d8
        });
        return diceBox.initialize();
      }).then(function () {
        diceLibState = 'ready';
      }).catch(function () {
        diceLibState = 'fallback';
        diceBox = null;
      });
    } catch (e) { diceLibState = 'fallback'; }
  })();
  function fmt(n) { return n.toLocaleString('en-US'); }
  function persist() {
    try { localStorage.setItem('casi-craps-pass-line', JSON.stringify({ balance: state.balance })); } catch (e) { /* ignore */ }
  }
  function beep(freq, dur, type) {
    if (!sound) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      var o = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.12, audioCtx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
      o.connect(g); g.connect(audioCtx.destination);
      o.start(); o.stop(audioCtx.currentTime + dur);
    } catch (e) { /* audio unavailable */ }
  }

  function placePuck() {
    var puck = $('puck'), row = $('pointRow');
    var target = null;
    if (state.phase === 'point') {
      target = row.querySelector('.num[data-n="' + state.point + '"]');
    } else {
      target = $('pointLabel');
    }
    if (target) {
      var tr = target.getBoundingClientRect(), rr = row.getBoundingClientRect();
      puck.style.left = (tr.left - rr.left + tr.width / 2 - puck.offsetWidth / 2) + 'px';
    }
  }

  function render(result) {
    $('balVal').textContent = fmt(state.balance);
    $('winVal').textContent = fmt(state.lastWin);
    $('betValue').textContent = fmt(state.phase === 'point' ? state.wager : state.bet);
    var banner = $('banner');
    if (state.phase === 'point') {
      banner.textContent = 'POINT IS ' + state.point;
      banner.classList.add('point');
      $('puck').setAttribute('aria-label','Puck on, point is '+state.point);
      $('puck').classList.add('on');
      $('rollLabel').textContent = 'ROLL';
    } else {
      banner.textContent = 'COME-OUT ROLL';
      banner.classList.remove('point');
      $('puck').setAttribute('aria-label','Puck off');
      $('puck').classList.remove('on');
      $('rollLabel').textContent = 'ROLL';
    }
    document.querySelectorAll('.num').forEach(function (el) {
      el.classList.toggle('on', state.phase === 'point' && +el.dataset.n === state.point);
    });
    var locked = state.phase === 'point' || coord.isRolling();
    document.querySelectorAll('.chip').forEach(function (c) {
      c.disabled = locked;
      c.classList.toggle('sel', +c.dataset.v === state.bet);
    });
    $('betMinus').disabled = locked;
    $('betPlus').disabled = locked;
    $('rollBtn').disabled = coord.isRolling() ||
      (state.phase === 'comeout' && state.bet > state.balance);
    if (state.phase === 'comeout' && state.bet > state.balance && !coord.isRolling()) {
      $('result').textContent = state.balance > 0
        ? 'Not enough coins for that bet — lower it.'
        : 'Out of coins. Tap balance to refill 1,000.';
      $('result').className = 'bad';
    }
    if (result) {
      var msg = {
        'natural': 'Natural ' + result.total + '! You win ' + fmt(result.win) + '.',
        'craps': 'Craps ' + result.total + '. Pass line loses.',
        'point-set': result.total + ' — point is ' + result.total + '. Roll it again to win.',
        'point-win': 'Point made! ' + result.total + ' wins ' + fmt(result.win) + '.',
        'seven-out': 'Seven-out. Pass line loses.',
        'neutral': result.total + ' — no decision. Roll again.',
      }[result.outcome];
      $('result').textContent = msg;
      $('result').className = (result.outcome === 'natural' || result.outcome === 'point-win')
        ? 'good' : (result.settled ? 'bad' : '');
      var chip = document.createElement('span');
      chip.textContent = result.total;
      if (result.outcome === 'natural' || result.outcome === 'point-win') chip.className = 'win';
      if (result.outcome === 'craps' || result.outcome === 'seven-out') chip.className = 'lose';
      var hist = $('history');
      hist.appendChild(chip);
      while (hist.children.length > 14) hist.removeChild(hist.firstChild);
    }
    persist();
    placePuck();
  }

  function settleRoll(faces) {
    var result;
    try {
      result = L.roll(state, faces[0], faces[1]);
    } catch (e) {
      coord.finish();
      $('result').textContent = 'Not enough coins for that bet.';
      $('result').className = 'bad';
      render();
      return;
    }
    window.GamePackageEvents.validateEvent('roll', result);
    if (result.outcome === 'point-set') window.GamePackageEvents.validateEvent('point-set', result);
    if (result.settled) window.GamePackageEvents.validateEvent('settled', result);
    if (result.outcome === 'natural' || result.outcome === 'point-win') { beep(880, 0.25); setTimeout(function () { beep(1320, 0.3); }, 130); }
    else if (result.settled) beep(160, 0.3, 'sawtooth');
    else beep(520, 0.12);
    coord.finish();
    render(result);
  }

  function doRoll() {
    try { coord.begin(); } catch (e) { return; }   // duplicate-roll guard
    var faces = forced.length ? forced.shift() : L.rollDice();
    var d1 = $('die1'), d2 = $('die2');
    d1.dataset.face = faces[0]; d2.dataset.face = faces[1];
    $('rollBtn').disabled = true;
    beep(220, 0.08, 'triangle');
    if (diceLibState === 'ready' && diceBox) {
      /* Open-source physics dice with predetermined faces: logic
       * already decided faces; notation forces the landing. */
      $('table').classList.add('lib-dice');
      var settled = false;
      var finish = function () { if (!settled) { settled = true; settleRoll(faces); } };
      var guard = setTimeout(function () {
        /* Library hung: fall back to canvas faces, settle anyway. */
        $('table').classList.remove('lib-dice');
        showDie(d1, faces[0]); showDie(d2, faces[1]);
        finish();
      }, 7000);
      try {
        diceBox.roll('2dpip@' + faces[0] + ',' + faces[1]).then(function (res) {
          lastLibResult = res;
          clearTimeout(guard);
          finish();
        }).catch(function () {
          clearTimeout(guard);
          $('table').classList.remove('lib-dice');
          showDie(d1, faces[0]); showDie(d2, faces[1]);
          finish();
        });
      } catch (e) {
        clearTimeout(guard);
        $('table').classList.remove('lib-dice');
        showDie(d1, faces[0]); showDie(d2, faces[1]);
        finish();
      }
      return;
    }
    /* Fallback: canvas 3D cubes tumble two full turns and land
     * exactly on the rolled faces. */
    var t0 = null;
    var anims = [d1, d2].map(function (el, idx) {
      var c = cubes[el.id];
      var fromX = c.ax, fromY = c.ay;
      c.spins += 1;
      return { el: el, c: c, fromX: fromX, fromY: fromY,
               toX: FACE_ROT[faces[idx]][0] + c.spins * 720,
               toY: FACE_ROT[faces[idx]][1] + c.spins * 720 };
    });
    function frame() {
      if (!t0) t0 = Date.now();
      var t = Math.min(1, (Date.now() - t0) / 720);
      var e = 1 - Math.pow(1 - t, 3);
      anims.forEach(function (a) {
        a.c.ax = a.fromX + (a.toX - a.fromX) * e;
        a.c.ay = a.fromY + (a.toY - a.fromY) * e;
        drawCube(a.el);
        var bounce = Math.abs(Math.sin(t * Math.PI * 2.2)) * (1 - t) * 26;
        a.el.style.transform = 'translateY(' + (-bounce) + 'px)';
      });
      if (t < 1) setTimeout(frame, 16);
      else anims.forEach(function (a) { a.el.style.transform = ''; drawCube(a.el); });
    }
    frame();
    setTimeout(function () { settleRoll(faces); }, 740);
  }

  $('rollBtn').addEventListener('click', doRoll);
  document.querySelectorAll('.chip').forEach(function (c) {
    c.addEventListener('click', function () {
      try { L.setBet(state, +c.dataset.v); beep(660, 0.06); render(); } catch (e) { /* locked */ }
    });
  });
  $('betMinus').addEventListener('click', function () {
    var i = L.CHIPS.indexOf(state.bet);
    try { L.setBet(state, L.CHIPS[Math.max(0, i - 1)]); render(); } catch (e) { /* locked */ }
  });
  $('betPlus').addEventListener('click', function () {
    var i = L.CHIPS.indexOf(state.bet);
    try { L.setBet(state, L.CHIPS[Math.min(L.CHIPS.length - 1, i + 1)]); render(); } catch (e) { /* locked */ }
  });
  $('balPill').addEventListener('click', function () {
    if (state.balance === 0 && state.phase === 'comeout') {
      state.balance = 1000;
      $('result').textContent = 'Refilled 1,000 coins. Place your bet.';
      $('result').className = '';
      render();
    }
  });
  $('backBtn').addEventListener('click', function () { window.GamePackageAdapter.exitToLobby(); });
  $('infoBtn').addEventListener('click', function () { $('modal').classList.add('open'); });
  $('closeBtn').addEventListener('click', function () { $('modal').classList.remove('open'); });
  $('modal').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('open'); });
  $('soundBtn').addEventListener('click', function () {
    sound = !sound;
    this.classList.toggle('muted', !sound);
    if (sound) beep(660, 0.08);
  });
  document.addEventListener('keydown', function (e) {
    if (e.code === 'Space') { e.preventDefault(); doRoll(); }
    if (e.code === 'Escape') $('modal').classList.remove('open');
  });
  function layout() { window.GamePackageLayout.applyLayout(window, document); }
  window.addEventListener('resize', function () { layout(); placePuck(); });
  layout();
  render();
  setTimeout(placePuck, 650);
  window.addEventListener('load', placePuck);

  /* Test hook (documented in docs/test-report.md): lets the browser
   * self-test force exact dice faces and read state. Not a cheat UI. */
  window.CrapsGame = {
    state: state,
    forceNextRoll: function (d1, d2) { forced.push([d1, d2]); },
    roll: doRoll,
    isRolling: function () { return coord.isRolling(); },
    diceFaces: function () { return [+$('die1').dataset.face, +$('die2').dataset.face]; },
    diceEngine: function () { return diceLibState; },
    lastLibResult: function () { return lastLibResult; },
  };
})();
