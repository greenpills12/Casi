(function () {
  "use strict";
  var B = window.BalloonCash, V = window.BalloonView;
  var bets = [10, 20, 50, 100, 200, 500, 1000], betIdx = 3;
  var s = B.createState(1000), sound = true, busy = false;
  var $ = function (id) { return document.getElementById(id); };
  // confetti
  var cols = ["#ff4081", "#ffd23e", "#4dd0e1", "#b388ff", "#69f0ae"];
  for (var i = 0; i < 36; i++) {
    var c = document.createElement("i");
    c.style.left = Math.random() * 100 + "%"; c.style.background = cols[i % cols.length];
    c.style.animationDuration = 5 + Math.random() * 6 + "s";
    c.style.animationDelay = -Math.random() * 8 + "s"; $("confetti").appendChild(c);
  }
  function beep(f, d) {
    if (!sound) return;
    try { var ctx = beep.ctx || (beep.ctx = new (window.AudioContext || window.webkitAudioContext)());
      var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; o.type = "sine";
      g.gain.setValueAtTime(.12, ctx.currentTime); g.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + d);
      o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + d); } catch (e) {}
  }
  function render(msg) {
    $("balance").textContent = V.fmt(s.balance);
    $("bet").textContent = V.fmt(s.active ? s.bet : bets[betIdx]);
    $("win").textContent = V.fmt(s.lastWin);
    $("mult").textContent = "×" + s.multiplier.toFixed(2);
    $("nextMult").textContent = "×" + B.multiplierFor(s.pumps + 1).toFixed(2);
    $("risk").textContent = (B.popFor(s.pumps) * 100).toFixed(1) + "%";
    var bal = $("balloon");
    bal.style.transform = "scale(" + V.scaleFor(s.pumps) + ")";
    bal.classList.toggle("shake", s.active && s.pumps >= 6);
    $("pumpText").textContent = s.active ? "PUMP!" : "START";
    $("pumpSub").textContent = s.active ? "×1.10 · pop risk " + (B.popFor(s.pumps)*100).toFixed(1) + "%" : "bet " + V.fmt(bets[betIdx]);
    $("cashBtn").disabled = !s.active;
    $("cashSub").textContent = s.active ? V.fmt(Math.floor(s.bet * s.multiplier)) + " coins" : "—";
    $("betDown").disabled = $("betUp").disabled = s.active;
    if (msg) $("message").textContent = msg;
    $("history").innerHTML = s.history.map(function (h) {
      return '<i class="' + (h.result === "pop" ? "pop" : "") + '">' +
        (h.result === "pop" ? "POP ×" + h.multiplier.toFixed(2) : "×" + h.multiplier.toFixed(2)) + "</i>";
    }).join("");
  }
  function flyCoins() {
    for (var i = 0; i < 18; i++) {
      var c = document.createElement("i");
      c.style.left = 44 + Math.random() * 12 + "%"; c.style.top = "46%";
      c.style.setProperty("--dx", (Math.random() * 520 - 260) + "px");
      c.style.setProperty("--dy", (Math.random() * -260 - 40) + "px");
      $("flyCoins").appendChild(c); setTimeout(function (el) { el.remove(); }, 1200, c);
    }
  }
  function celebrate(win) {
    $("winAmt").textContent = V.fmt(win); $("winBanner").classList.add("show"); flyCoins();
    beep(880, .18); setTimeout(function () { beep(1320, .25); }, 130);
    setTimeout(function () { $("winBanner").classList.remove("show"); }, 1900);
  }
  $("pumpBtn").onclick = function () {
    if (busy) return;
    if (!s.active) {
      var r = B.start(s, bets[betIdx]);
      if (!r.ok) { render("Not enough coins — tap + to refill!"); beep(180, .2); return; }
      $("balloon").classList.remove("popped"); $("popBurst").classList.remove("show");
      beep(520, .12); render("Balloon ready — PUMP or cash out!");
      window.BalloonEvents.emit("start", { bet: s.bet }); return;
    }
    var res = B.pump(s); busy = true;
    if (res.popped) {
      beep(90, .45); $("balloon").classList.add("popped"); $("popBurst").classList.add("show");
      render("POP! It burst at ×" + res.multiplier.toFixed(2) + " — bet lost.");
      window.BalloonEvents.emit("pop", res);
      setTimeout(function () { busy = false; s.multiplier = 1; s.pumps = 0;
        $("balloon").classList.remove("popped"); $("popBurst").classList.remove("show"); render(); }, 1500);
    } else if (res.cashed) {
      render("MAX ×100! Auto cash out!"); celebrate(res.win); busy = false;
    } else {
      beep(420 + s.pumps * 45, .1);
      render("Pump " + s.pumps + "! ×" + s.multiplier.toFixed(2) + " — cash " +
        V.fmt(Math.floor(s.bet * s.multiplier)) + " or pump again?");
      busy = false;
    }
  };
  $("cashBtn").onclick = function () {
    if (busy || !s.active) return;
    var res = B.cashOut(s);
    if (res.ok) { render("Cashed out ×" + res.multiplier.toFixed(2) + " — sweet!"); celebrate(res.win);
      window.BalloonEvents.emit("cashout", res); }
  };
  $("betDown").onclick = function () { betIdx = Math.max(0, betIdx - 1); beep(600, .06); render(); };
  $("betUp").onclick = function () { betIdx = Math.min(bets.length - 1, betIdx + 1); beep(700, .06); render(); };
  $("refill").onclick = function () { if (!s.active) { s.balance += 1000; beep(990, .15); render("Refilled +1,000 coins!"); } };
  $("soundBtn").onclick = function () { sound = !sound; this.textContent = sound ? "♪" : "✕"; };
  $("infoBtn").onclick = function () { $("help").classList.remove("hidden"); };
  $("closeHelp").onclick = function () { $("help").classList.add("hidden"); };
  render();
})();
