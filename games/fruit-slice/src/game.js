'use strict';
/* Fruit Slice canvas engine: launch arcs, blade trail slicing, juice
   particles, fruit halves, floating score text. Logic in src/state.js. */
(function () {
  var S = window.FruitSliceState;
  var W = 918, H = 426, GRAV = 980;
  function cssVar(name) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    var m = v.match(/url\("?([^")]+)"?\)/);
    return m ? m[1] : '';
  }
  function loadImg(name) { var i = new Image(); i.src = cssVar(name); return i; }
  var IMGS = {};
  ['watermelon','orange','lemon','apple','peach','kiwi','pineapple','strawberry','golden']
    .forEach(function (id) { IMGS[id] = loadImg('--fruit-' + id); });
  IMGS.bomb = loadImg('--bomb');

  function Engine(canvas, hooks) {
    this.ctx = canvas.getContext('2d');
    this.hooks = hooks || {};
    this.items = []; this.particles = []; this.halves = []; this.floaters = [];
    this.trail = []; this.playing = false; this.run = null;
    this.spawnT = 0; this.elapsed = 0; this.shake = 0; this.flash = 0;
    this.swipeHits = null; this.lastTs = 0; this.raf = 0;
    this.bindPointer(canvas);
  }
  Engine.prototype.bindPointer = function (canvas) {
    var self = this;
    function pos(e) {
      var r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
    }
    document.addEventListener('pointerdown', function (e) {
      if (e.target !== canvas && e.target.closest && e.target.closest('button,a')) return;
      self.trail = [pos(e)]; self.swipeHits = [];
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    });
    document.addEventListener('pointermove', function (e) {
      if (!self.swipeHits) return;
      var p = pos(e), prev = self.trail[self.trail.length - 1];
      self.trail.push(p); if (self.trail.length > 14) self.trail.shift();
      if (prev && self.playing) self.sliceSegment(prev, p);
    });
    function end() {
      if (self.swipeHits && self.swipeHits.length && self.playing) self.commitSwipe();
      self.swipeHits = null; self.trail = [];
    }
    document.addEventListener('pointerup', end);
    document.addEventListener('pointercancel', end);
  };
  function segDist(px, py, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay, len2 = dx * dx + dy * dy || 1;
    var t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    var cx = ax + t * dx, cy = ay + t * dy;
    return Math.hypot(px - cx, py - cy);
  }
  Engine.prototype.sliceSegment = function (a, b) {
    if (Math.hypot(b.x - a.x, b.y - a.y) < 6) return;
    for (var i = 0; i < this.items.length; i++) {
      var it = this.items[i];
      if (it.sliced) continue;
      if (segDist(it.x, it.y, a.x, a.y, b.x, b.y) < it.r * 0.92) {
        it.sliced = true; this.swipeHits.push(it);
        this.burst(it);
        if (it.kind !== 'bomb') this.halves.push(
          { img: IMGS[it.id], x: it.x, y: it.y, vx: it.vx - 90, vy: it.vy - 40, rot: it.rot, vr: -3.4, r: it.r, side: -1, juice: it.juice },
          { img: IMGS[it.id], x: it.x, y: it.y, vx: it.vx + 90, vy: it.vy - 40, rot: it.rot, vr: 3.4, r: it.r, side: 1, juice: it.juice });
        if (this.hooks.onSliceFx) this.hooks.onSliceFx(it);
      }
    }
    this.items = this.items.filter(function (it) { return !it.sliced; });
  };
  Engine.prototype.commitSwipe = function () {
    var spawns = this.swipeHits.map(function (it) {
      return { kind: it.kind, id: it.id, points: it.points, juice: it.juice };
    });
    var events = S.applySwipe(this.run, spawns);
    var self = this;
    events.forEach(function (ev) {
      if (ev.type === 'bomb') { self.shake = 14; self.flash = 0.55; }
      if (ev.type === 'combo') self.floater(W / 2, 150, 'COMBO x' + ev.count + '  +' + ev.bonus, '#ffd23f', 34);
      if (ev.type === 'golden-time') self.floater(W / 2, 196, '+5 SECONDS!', '#ffe93d', 26);
    });
    if (this.hooks.onEvents) this.hooks.onEvents(events, this.run);
    this.checkOver();
  };
  Engine.prototype.burst = function (it) {
    var n = it.kind === 'bomb' ? 42 : 26;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 300;
      this.particles.push({ x: it.x, y: it.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        r: 2 + Math.random() * 5, life: 0.55 + Math.random() * 0.4, t: 0,
        color: it.kind === 'bomb' ? (Math.random() < 0.5 ? '#ff9f1c' : '#555555') : it.juice });
    }
    if (it.kind !== 'bomb') this.floater(it.x, it.y - it.r - 6, '+' + it.points,
      it.kind === 'golden' ? '#ffd700' : '#ffffff', it.kind === 'golden' ? 30 : 22);
  };
  Engine.prototype.floater = function (x, y, text, color, size) {
    this.floaters.push({ x: x, y: y, text: text, color: color, size: size, t: 0, life: 0.95 });
  };
  Engine.prototype.spawnWave = function () {
    var count = 1 + (Math.random() < 0.55 ? 1 : 0) + (this.elapsed > 30 && Math.random() < 0.45 ? 1 : 0);
    for (var i = 0; i < count; i++) {
      var sp = S.pickSpawn(Math.random);
      var x = 140 + Math.random() * (W - 280);
      var vx = (W / 2 - x) * (0.25 + Math.random() * 0.35) + (Math.random() - 0.5) * 90;
      var vy = -(660 + Math.random() * 140);
      this.items.push({ kind: sp.kind, id: sp.id, points: sp.points, juice: sp.juice,
        x: x, y: H + 46, vx: vx, vy: vy, r: sp.id === 'pineapple' ? 44 : 42,
        rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 3.2, sliced: false, counted: false });
    }
  };
  Engine.prototype.start = function (run) {
    this.run = run; this.items = []; this.particles = []; this.halves = []; this.floaters = [];
    this.elapsed = 0; this.spawnT = 0.25; this.playing = true; this.shake = 0; this.flash = 0;
  };
  Engine.prototype.stop = function () { this.playing = false; };
  Engine.prototype.checkOver = function () {
    if (this.run && this.run.over && this.playing) {
      this.playing = false;
      if (this.hooks.onGameOver) this.hooks.onGameOver(this.run);
    }
  };
  Engine.prototype.frame = function (ts) {
    var dt = Math.min(0.05, this.lastTs ? (ts - this.lastTs) / 1000 : 0.016);
    this.lastTs = ts;
    this.update(dt); this.draw();
    var self = this;
    this.raf = requestAnimationFrame(function (t) { self.frame(t); });
  };
  Engine.prototype.begin = function () {
    var self = this;
    this.raf = requestAnimationFrame(function (t) { self.frame(t); });
  };
  Engine.prototype.update = function (dt) {
    var i, it;
    if (this.playing && this.run) {
      this.elapsed += dt;
      var events = S.tick(this.run, dt);
      if (events.length && this.hooks.onEvents) this.hooks.onEvents(events, this.run);
      this.spawnT -= dt;
      if (this.spawnT <= 0) {
        this.spawnWave();
        var base = Math.max(0.95, 1.5 - this.elapsed * 0.009);
        this.spawnT = base * (0.75 + Math.random() * 0.5);
      }
      this.checkOver();
    }
    for (i = this.items.length - 1; i >= 0; i--) {
      it = this.items[i];
      it.vy += GRAV * dt; it.x += it.vx * dt; it.y += it.vy * dt; it.rot += it.vr * dt;
      if (it.y - it.r > H + 30 && it.vy > 0) {
        this.items.splice(i, 1);
        if (this.playing && this.run && it.kind !== 'bomb') {
          var ev = S.applyMiss(this.run, it);
          this.floater(Math.max(70, Math.min(W - 70, it.x)), H - 118, 'MISS!', '#ff5964', 24);
          if (this.hooks.onEvents) this.hooks.onEvents(ev, this.run);
          this.checkOver();
        }
      }
    }
    for (i = this.particles.length - 1; i >= 0; i--) {
      var p = this.particles[i]; p.t += dt;
      p.vy += GRAV * 0.55 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.t > p.life) this.particles.splice(i, 1);
    }
    for (i = this.halves.length - 1; i >= 0; i--) {
      var h = this.halves[i];
      h.vy += GRAV * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt;
      if (h.y - h.r > H + 40) this.halves.splice(i, 1);
    }
    for (i = this.floaters.length - 1; i >= 0; i--) {
      var f = this.floaters[i]; f.t += dt; f.y -= 44 * dt;
      if (f.t > f.life) this.floaters.splice(i, 1);
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 46);
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.6);
    if (this.hooks.onTick) this.hooks.onTick(this.run);
  };
  Engine.prototype.drawItem = function (img, x, y, r, rot, clipSide) {
    var c = this.ctx;
    c.save(); c.translate(x, y); c.rotate(rot);
    if (clipSide) { c.beginPath(); c.rect(clipSide < 0 ? -r : 0, -r, r, r * 2); c.clip(); }
    if (img && img.complete && img.naturalWidth) {
      var ar = img.naturalWidth / img.naturalHeight, w = r * 2, h = r * 2;
      if (ar > 1) h = w / ar; else w = h * ar;
      c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 10; c.shadowOffsetY = 5;
      c.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      c.fillStyle = '#ff5964'; c.beginPath(); c.arc(0, 0, r * 0.85, 0, 6.29); c.fill();
    }
    c.restore();
  };
  Engine.prototype.draw = function () {
    var c = this.ctx, i;
    c.clearRect(0, 0, W, H);
    c.save();
    if (this.shake > 0) c.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    for (i = 0; i < this.halves.length; i++) {
      var h = this.halves[i];
      this.drawItem(h.img, h.x, h.y, h.r, h.rot, h.side);
    }
    for (i = 0; i < this.items.length; i++) {
      var it = this.items[i];
      if (it.kind === 'golden') {
        var g = c.createRadialGradient(it.x, it.y, 4, it.x, it.y, it.r * 1.7);
        g.addColorStop(0, 'rgba(255,215,0,.75)'); g.addColorStop(1, 'rgba(255,215,0,0)');
        c.fillStyle = g; c.beginPath(); c.arc(it.x, it.y, it.r * 1.7, 0, 6.29); c.fill();
      }
      this.drawItem(IMGS[it.id], it.x, it.y, it.r, it.rot, 0);
    }
    for (i = 0; i < this.particles.length; i++) {
      var p = this.particles[i];
      c.globalAlpha = Math.max(0, 1 - p.t / p.life);
      c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.29); c.fill();
    }
    c.globalAlpha = 1;
    if (this.trail.length > 1) {
      c.lineCap = 'round'; c.lineJoin = 'round';
      for (var pass = 0; pass < 2; pass++) {
        c.beginPath();
        c.moveTo(this.trail[0].x, this.trail[0].y);
        for (i = 1; i < this.trail.length; i++) c.lineTo(this.trail[i].x, this.trail[i].y);
        c.strokeStyle = pass === 0 ? 'rgba(140,230,255,.45)' : 'rgba(255,255,255,.95)';
        c.lineWidth = pass === 0 ? 11 : 4.5;
        c.shadowColor = 'rgba(120,220,255,.9)'; c.shadowBlur = pass === 0 ? 16 : 8;
        c.stroke();
      }
      c.shadowBlur = 0;
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (i = 0; i < this.floaters.length; i++) {
      var f = this.floaters[i];
      c.globalAlpha = Math.max(0, 1 - f.t / f.life);
      c.font = f.size + 'px "Luckiest Guy","Baloo 2",sans-serif';
      c.lineWidth = 5; c.strokeStyle = 'rgba(46,26,0,.9)';
      c.strokeText(f.text, f.x, f.y);
      c.fillStyle = f.color; c.fillText(f.text, f.x, f.y);
    }
    c.globalAlpha = 1;
    c.restore();
    if (this.flash > 0) {
      c.fillStyle = 'rgba(255,70,40,' + (this.flash * 0.55) + ')';
      c.fillRect(0, 0, W, H);
    }
  };
  window.FruitSliceEngine = Engine;
})();
