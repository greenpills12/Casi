'use strict';
(function () {
  var S = window.BubbleTreasureState;
  var R = 18, DX = 36, DY = 31.5, OX = 37, OY = 30;
  var board = document.getElementById('boardWrap');
  var boardEl = document.getElementById('board');
  var aim = document.getElementById('aim').getContext('2d');
  var fx = document.getElementById('fx');
  var els = {};
  ['balance','score','target','level','shots','entry','banner','progress',
   'currentBubble','nextBubble','cannon','overlay','overlayTitle','overlayBody','overlayBtn']
   .forEach(function (id) { els[id] = document.getElementById(id); });
  var CC=window.CasiControl||null, CID='bubble-treasure';
  function ccSync(){ if(CC) CC.syncBalance(balance); }
  function ccAdjust(amt,bet){ return CC?CC.adjustPayout(amt,bet,CID):amt; }
  function ccRecord(bet,paid){ if(CC) CC.recordRound(CID,bet,paid); }
  function ccForce(p){ if(!CC) return null; var f=CC.shouldForceWin(CID); if(f!==null) return f;
    var b=CC.biasProbability(p,CID); return b!==p ? Math.random()<b : null; }
  if(CC) CC.markIntegrated(CID);
  var balance = CC?CC.initialBalance(1000):1000, level = 1, score = 0, shotsLeft = 0, grid = null;
  var roundBet=0, roundPaid=0, roundLive=false;
  function ccEndRound(){ if(roundLive){ ccRecord(roundBet,roundPaid); roundLive=false; } }
  var current = 'red', next = 'blue', angle = -Math.PI / 2, busy = false, over = false;
  var sound = true;
  function fmt(n) { return n.toLocaleString('en-US'); }
  function pos(r, c) { return { x: OX + c * DX + (r % 2 ? DX / 2 : 0), y: OY + r * DY }; }
  function cannonPos() { return { x: 235, y: 318 }; }
  function beep(f, d) {
    if (!sound) return;
    try {
      var ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.type = 'sine'; g.gain.value = 0.08;
      o.connect(g); g.connect(ctx.destination); o.start();
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (d || 0.12));
      o.stop(ctx.currentTime + (d || 0.12));
    } catch (e) {}
  }
  function banner(t) { els.banner.textContent = t; }
  function renderStats() {
    var cfg = S.levelConfig(level);
    els.balance.textContent = fmt(balance); ccSync();
    els.score.textContent = fmt(score);
    els.target.textContent = fmt(cfg.target);
    els.level.textContent = level;
    els.shots.textContent = shotsLeft;
    els.entry.textContent = cfg.entry;
    els.progress.style.width = Math.min(100, score / cfg.target * 100) + '%';
    els.currentBubble.className = 'bub-' + current;
    els.nextBubble.className = 'bub-' + next;
  }
  function renderGrid(anim) {
    boardEl.querySelectorAll('.bubble').forEach(function (e) { e.remove(); });
    for (var r = 0; r < S.ROWS; r++) for (var c = 0; c < S.COLS; c++) {
      var v = grid[r][c]; if (!v) continue;
      var d = document.createElement('div');
      d.className = 'bubble bub-' + v;
      var p = pos(r, c);
      d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
      d.dataset.r = r; d.dataset.c = c;
      boardEl.appendChild(d);
    }
    renderStats();
  }
  function drawAim() {
    aim.clearRect(0, 0, 470, 360);
    if (busy || over) return;
    var p = cannonPos(), x = p.x, y = p.y, dx = Math.cos(angle), dy = Math.sin(angle);
    aim.fillStyle = 'rgba(255,243,196,.92)';
    for (var i = 0; i < 26; i++) {
      x += dx * 13; y += dy * 13;
      if (x < R + 6 || x > 470 - R - 6) { dx = -dx; x += dx * 13; }
      if (y < R + 4) break;
      var blocked=false;
      if(grid)for(var r=0;r<S.ROWS&&!blocked;r++)for(var c=0;c<S.COLS;c++){if(!grid[r][c])continue;var q=pos(r,c);if((q.x-x)*(q.x-x)+(q.y-y)*(q.y-y)<(R*1.8)*(R*1.8)){blocked=true;break;}}
      if(blocked)break;
      aim.beginPath(); aim.arc(x, y, 3.2, 0, 7); aim.fill();
    }
    els.cannon.style.transform = 'rotate(' + (angle * 180 / Math.PI + 42) + 'deg)';
  }
  function startLevel(n, charge) {
    var cfg = S.levelConfig(n);
    if (charge) {
      ccEndRound(); /* abandoned level still counts once */
      if (balance < cfg.entry) { balance += 1000; banner('Free refill +1,000 coins!'); }
      balance -= cfg.entry; roundBet = cfg.entry; roundPaid = 0; roundLive = true; ccSync();
    }
    level = n; score = 0; shotsLeft = cfg.shots; over = false; busy = false;
    grid = S.makeGrid(level);
    current = S.nextBubble(grid, level);
    next = S.nextBubble(grid, level);
    els.overlay.classList.add('hidden');
    renderGrid(); drawAim();
    banner('Level ' + level + ' — reach ' + fmt(cfg.target) + '!');
  }
  function nearestCell(x, y) {
    var best = null, bd = 1e9;
    for (var r = 0; r < S.ROWS; r++) for (var c = 0; c < S.COLS; c++) {
      if (grid[r][c]) continue;
      var p = pos(r, c), d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
      if (d < bd) { bd = d; best = [r, c]; }
    }
    return best;
  }
  function animateCells(cells, cls, done) {
    cells.forEach(function (cell) {
      var p = pos(cell[0], cell[1]);
      var d = document.createElement('div');
      var v = animGrid && animGrid[cell[0]][cell[1]];
      d.className = 'bubble bub-' + (v || 'rainbow') + ' ' + cls;
      d.style.left = p.x + 'px'; d.style.top = p.y + 'px';
      fx.appendChild(d);
      setTimeout(function () { d.remove(); }, 650);
    });
    setTimeout(done, cls === 'pop' ? 300 : 480);
  }
  var animGrid = null;
  function flyCoins(n) {
    for (var i = 0; i < Math.min(8, 2 + n); i++) {
      var d = document.createElement('div');
      d.className = 'flyCoin';
      d.style.left = (200 + Math.random() * 80) + 'px';
      d.style.top = (120 + Math.random() * 90) + 'px';
      d.style.animationDelay = (i * 0.06) + 's';
      fx.appendChild(d);
      setTimeout(function (el) { return function () { el.remove(); }; }(d), 1100);
    }
  }
  function scorePop(txt, x, y) {
    var d = document.createElement('div');
    d.className = 'scorePop'; d.textContent = txt;
    d.style.left = x + 'px'; d.style.top = y + 'px';
    fx.appendChild(d);
    setTimeout(function () { d.remove(); }, 950);
  }
  function endCheck(res) {
    var cfg = S.levelConfig(level);
    if (res.cleared || score >= cfg.target) {
      over = true;
      var bonus = ccAdjust(S.levelBonus(level) + shotsLeft * 10, roundBet);
      balance += bonus; roundPaid += bonus; ccEndRound();
      els.overlayTitle.textContent = res.cleared ? 'BOARD CLEAR!' : 'TARGET REACHED!';
      els.overlayBody.innerHTML = 'Score ' + fmt(score) + ' · Bonus <b>+' + fmt(bonus) +
        '</b> coins<br>Balance ' + fmt(balance);
      els.overlayBtn.textContent = 'NEXT LEVEL';
      els.overlayBtn.onclick = function () { startLevel(level + 1, true); };
      els.overlay.classList.remove('hidden');
      beep(880, .25); renderStats();
      return true;
    }
    if (shotsLeft <= 0) {
      over = true; ccEndRound();
      els.overlayTitle.textContent = 'OUT OF SHOTS!';
      els.overlayBody.innerHTML = 'Score ' + fmt(score) + ' / ' + fmt(cfg.target) +
        '<br>Retry entry ' + cfg.entry + ' coins';
      els.overlayBtn.textContent = 'RETRY LEVEL';
      els.overlayBtn.onclick = function () { startLevel(level, true); };
      els.overlay.classList.remove('hidden');
      renderStats();
      return true;
    }
    return false;
  }
  function shoot() {
    if (busy || over) return;
    busy = true; drawAim();
    var shot = current;
    current = next; next = S.nextBubble(grid, level);
    shotsLeft--;
    var p = cannonPos(), x = p.x, y = p.y - 34;
    var vx = Math.cos(angle) * 11, vy = Math.sin(angle) * 11;
    var proj = document.createElement('div');
    proj.className = 'bubble bub-' + shot;
    proj.style.zIndex = 17;
    fx.appendChild(proj);
    beep(520, .08);
    var timer = setInterval(function () {
      x += vx; y += vy;
      if (x < R + 6) { x = R + 6; vx = -vx; }
      if (x > 470 - R - 6) { x = 470 - R - 6; vx = -vx; }
      proj.style.left = x + 'px'; proj.style.top = y + 'px';
      var hit = y <= OY;
      if (!hit) {
        outer: for (var r = 0; r < S.ROWS; r++) for (var c = 0; c < S.COLS; c++) {
          if (!grid[r][c]) continue;
          var q = pos(r, c);
          if ((q.x - x) * (q.x - x) + (q.y - y) * (q.y - y) < (R * 1.72) * (R * 1.72)) { hit = true; break outer; }
        }
      }
      if (!hit) return;
      clearInterval(timer); proj.remove();
      var cell = nearestCell(x, Math.max(y, OY));
      animGrid = S.clone(grid); animGrid[cell[0]][cell[1]] = shot;
      var res = S.resolveShot(grid, cell[0], cell[1], shot);
      grid = res.grid;
      if (res.score > 0) {
        score += res.score; var drip = ccAdjust(Math.floor(res.score / 10), roundBet);
        balance += drip; roundPaid += drip;
        var cp = pos(cell[0], cell[1]);
        scorePop('+' + res.score, cp.x - 18, cp.y - 30);
        flyCoins(res.popped.length + res.dropped.length);
        beep(shot === 'bomb' ? 160 : 740, .18);
        banner(res.dropped.length ? 'POP! ' + res.dropped.length + ' fell down!' :
          shot === 'bomb' ? 'BOOM! Treasure blast!' : 'POP! +' + res.score);
      } else {
        beep(300, .1);
        banner('No match — aim for 3+!');
      }
      renderGrid();
      var finish = function () {
        busy = false;
        if (!endCheck(res)) { renderStats(); drawAim(); }
      };
      if (res.popped.length) {
        animateCells(res.popped, 'pop', function () {
          if (res.dropped.length) animateCells(res.dropped, 'drop', finish);
          else finish();
        });
      } else finish();
    }, 16);
    renderStats();
  }
  function aimAt(clientX, clientY) {
    var rect = board.getBoundingClientRect();
    var scale = rect.width / 470;
    var x = (clientX - rect.left) / scale, y = (clientY - rect.top) / scale;
    var p = cannonPos();
    angle = Math.atan2(y - p.y, x - p.x);
    var min = -Math.PI + 0.28, max = -0.28;
    angle = Math.max(min, Math.min(max, angle));
    drawAim();
  }
  board.addEventListener('pointermove', function (e) { aimAt(e.clientX, e.clientY); });
  board.addEventListener('pointerdown', function (e) { aimAt(e.clientX, e.clientY); });
  board.addEventListener('pointerup', function (e) { aimAt(e.clientX, e.clientY); shoot(); });
  document.getElementById('swapBtn').onclick = function () {
    if (busy || over) return;
    var t = current; current = next; next = t; renderStats(); beep(660, .07);
  };
  document.getElementById('restartBtn').onclick = function () { if (!busy) startLevel(level, true); };
  document.getElementById('helpBtn').onclick = function () {
    document.getElementById('help').classList.remove('hidden');
  };
  document.getElementById('closeHelp').onclick = function () {
    document.getElementById('help').classList.add('hidden');
  };
  document.getElementById('soundBtn').onclick = function () {
    sound = !sound; this.textContent = sound ? '♪' : '✕';
  };
  window.BubbleTreasureGame = { startLevel: startLevel,
    state: function () { return { balance: balance, level: level, score: score, shotsLeft: shotsLeft }; } };
  startLevel(1, true);
})();
