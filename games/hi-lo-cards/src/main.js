'use strict';
(function () {
  var S = window.HiLoState, F = window.HiLoFormat;
  var $ = function (id) { return document.getElementById(id); };
  /* CasiControl: shared wallet + admin control (guarded if absent). */
  var CC = (typeof window !== 'undefined' && window.CasiControl) || null;
  var CC_ID = 'hi-lo-cards';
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
  var g = S.createGame(ccInit(1000));
  var sound = true, busy = false, ccF = null, ccRecorded = false;
  var SUIT = { spades: '♠', hearts: '♥', diamonds: '♦', clubs: '♣' };
  var RED = { hearts: true, diamonds: true };

  $('logo').src = getComputedStyle(document.documentElement)
    .getPropertyValue('--logo').trim().replace(/^url\(["']?|["']?\)$/g, '');

  var AC = null;
  function blip(freq, dur, type) {
    if (!sound) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      var o = AC.createOscillator(), gn = AC.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      gn.gain.setValueAtTime(0.12, AC.currentTime);
      gn.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + (dur || 0.15));
      o.connect(gn); gn.connect(AC.destination);
      o.start(); o.stop(AC.currentTime + (dur || 0.15));
    } catch (e) { /* no audio */ }
  }

  function cardHTML(c) {
    var r = S.rankLabel(c.rank), s = SUIT[c.suit];
    return '<div class="corner tl">' + r + '<small>' + s + '</small></div>' +
      '<div class="pip"><div class="rank">' + r + '</div><div class="suit">' + s + '</div></div>' +
      '<div class="corner br">' + r + '<small>' + s + '</small></div>';
  }
  function showCard(el, c, anim) {
    el.className = 'card face' + (RED[c.suit] ? ' red' : '') + (anim ? ' ' + anim : '');
    el.innerHTML = cardHTML(c);
  }
  function showBack(el) { el.className = 'card back'; el.innerHTML = ''; }

  function render() {
    ccSync(g.balance);
    $('balanceVal').textContent = F.fmtCoins(g.balance);
    $('betVal').textContent = S.betOf(g);
    $('multVal').textContent = F.fmtMult(g.multiplier);
    $('streakVal').textContent = 'STREAK ' + g.streak + (g.streak >= 3 ? ' ★★★' : '');
    $('skipsVal').textContent = g.skipsLeft;
    $('potVal').textContent = g.phase === 'playing' ? F.fmtCoins(S.potOf(g)) : '0';
    var playing = g.phase === 'playing';
    $('dealBtn').disabled = playing || busy;
    $('dealBtn').textContent = g.phase === 'idle' ? 'DEAL' : 'DEAL AGAIN';
    $('betMinus').disabled = playing || g.betIndex === 0;
    $('betPlus').disabled = playing || g.betIndex === S.BETS.length - 1;
    $('cashBtn').disabled = !playing || busy;
    $('skipBtn').disabled = !playing || busy || g.skipsLeft <= 0;
    if (playing) {
      var o = S.odds(g);
      $('higherBtn').disabled = busy || o.higher.count === 0;
      $('lowerBtn').disabled = busy || o.lower.count === 0;
      $('higherOdds').textContent = F.fmtPct(o.higher.pWin) + ' · pays ' + F.fmtMult(o.higher.factor);
      $('lowerOdds').textContent = F.fmtPct(o.lower.pWin) + ' · pays ' + F.fmtMult(o.lower.factor);
      $('equalNote').textContent = 'Equal rank = PUSH · ' + F.fmtPct(o.pEqual);
      $('deckNote').textContent = o.remaining + ' cards left in deck';
    } else {
      $('higherBtn').disabled = true; $('lowerBtn').disabled = true;
      $('higherOdds').textContent = '—'; $('lowerOdds').textContent = '—';
      $('equalNote').textContent = 'Equal rank = PUSH';
      $('deckNote').textContent = 'Ace is HIGH · 2 is low';
    }
    $('history').innerHTML = g.history.slice(-12).map(function (c) {
      return '<div class="histCard' + (RED[c.suit] ? ' red' : '') + '">' +
        S.rankLabel(c.rank) + SUIT[c.suit] + '</div>';
    }).join('');
  }
  function banner(t) { $('banner').textContent = t; }

  function flyCoins(n) {
    var layer = $('coinLayer');
    for (var i = 0; i < n; i++) {
      var c = document.createElement('div');
      c.className = 'flyCoin';
      c.style.left = (300 + Math.random() * 320) + 'px';
      c.style.top = '-40px';
      c.style.animationDelay = (Math.random() * 0.45) + 's';
      layer.appendChild(c);
      setTimeout(function (el) { el.remove(); }, 1900, c);
    }
  }

  $('dealBtn').addEventListener('click', function () {
    if (busy) return;
    if (!S.startRound(g)) { banner('Not enough coins — tap + to refill!'); blip(160, 0.2, 'square'); return; }
    ccF = ccForce(); ccRecorded = false;
    showCard($('currentCard'), g.current, 'flipIn');
    showBack($('nextCard'));
    banner('Higher or lower than ' + S.rankLabel(g.current.rank) + '?');
    blip(520, 0.12); setTimeout(function () { blip(760, 0.12); }, 110);
    render();
  });

  function doGuess(dir) {
    if (busy || g.phase !== 'playing') return;
    busy = true; render();
    if (ccF !== null || ccBiasActive()) {
      var ccO = S.odds(g), ccSide = dir === 'higher' ? ccO.higher : ccO.lower;
      var ccWantWin = ccF !== null ? ccF : (Math.random() < CC.biasProbability(ccSide.pWin, CC_ID));
      var ccIdx = -1;
      for (var ccI = g.deck.length - 1; ccI >= 0; ccI--) {
        var ccRank = g.deck[ccI].rank;
        var ccIsWin = dir === 'higher' ? ccRank > g.current.rank : ccRank < g.current.rank;
        var ccIsLose = dir === 'higher' ? ccRank < g.current.rank : ccRank > g.current.rank;
        if (ccWantWin ? ccIsWin : ccIsLose) { ccIdx = ccI; break; }
      }
      if (ccIdx >= 0) g.deck.push(g.deck.splice(ccIdx, 1)[0]);
    }
    var r = S.guess(g, dir);
    if (r.outcome === 'bust' && !ccRecorded) { ccRecorded = true; ccRecord(g.bet, 0); }
    if (r.forced && r.win != null) { var ccAdj = ccAdjust(r.win, g.bet);
      g.balance += ccAdj - r.win; g.lastWin = ccAdj; r.win = ccAdj;
      if (!ccRecorded) { ccRecorded = true; ccRecord(g.bet, ccAdj); } }
    showCard($('nextCard'), r.card, 'flipIn' + (r.outcome === 'bust' ? ' bustShake' : ''));
    if (r.outcome === 'win') {
      $('nextCard').classList.add('winGlow');
      banner('YES! ' + S.rankLabel(r.card.rank) + ' — multiplier ' + F.fmtMult(g.multiplier) + '!');
      blip(880, 0.16); setTimeout(function () { blip(1320, 0.2); }, 120);
    } else if (r.outcome === 'push') {
      banner('Equal rank — PUSH! Multiplier kept.');
      blip(440, 0.18);
    } else {
      banner('BUST! ' + S.rankLabel(r.card.rank) + ' — bet lost.');
      blip(140, 0.4, 'sawtooth');
    }
    setTimeout(function () {
      busy = false;
      if (g.phase === 'playing') {
        showCard($('currentCard'), g.current);
        showBack($('nextCard'));
        banner('Higher or lower than ' + S.rankLabel(g.current.rank) + '?');
      } else if (r.forced) {
        showWin(r);
      }
      render();
    }, 950);
    render();
  }
  $('higherBtn').addEventListener('click', function () { doGuess('higher'); });
  $('lowerBtn').addEventListener('click', function () { doGuess('lower'); });

  $('skipBtn').addEventListener('click', function () {
    if (busy || g.phase !== 'playing') return;
    var c = S.skip(g);
    if (!c) { banner('No skips left!'); return; }
    showCard($('currentCard'), c, 'flipIn');
    showBack($('nextCard'));
    banner('Skipped! Higher or lower than ' + S.rankLabel(c.rank) + '?');
    blip(600, 0.12);
    render();
  });

  function showWin(r) {
    $('winVal').textContent = F.fmtCoins(r.win);
    $('winSub').textContent = 'Streak ' + r.streak + ' · Multiplier ' + F.fmtMult(r.multiplier);
    $('winOverlay').hidden = false;
    flyCoins(26);
    blip(1046, 0.2); setTimeout(function () { blip(1568, 0.3); }, 150);
  }
  $('cashBtn').addEventListener('click', function () {
    if (busy || g.phase !== 'playing') return;
    var r = S.cashOut(g);
    var ccAdj = ccAdjust(r.win, g.bet); g.balance += ccAdj - r.win;
    g.lastWin = ccAdj; r.win = ccAdj;
    if (!ccRecorded) { ccRecorded = true; ccRecord(g.bet, ccAdj); }
    banner('Cashed out ' + F.fmtCoins(r.win) + ' coins!');
    showWin(r);
    render();
  });
  $('winClose').addEventListener('click', function () {
    $('winOverlay').hidden = true;
    showBack($('currentCard')); showBack($('nextCard'));
    g.history = []; g.multiplier = 1; g.streak = 0;
    banner('Place your bet and DEAL!');
    render();
  });

  $('betMinus').addEventListener('click', function () { if (g.betIndex > 0) g.betIndex--; blip(400, 0.08); render(); });
  $('betPlus').addEventListener('click', function () { if (g.betIndex < S.BETS.length - 1) g.betIndex++; blip(500, 0.08); render(); });
  $('refillBtn').addEventListener('click', function () {
    var nb = ccRefill(g.balance, 1000); if (nb === null) return;
    var added = nb - g.balance; g.balance = nb;
    banner('+' + F.fmtCoins(added) + ' coins refilled!'); blip(990, 0.15); render();
  });
  $('homeBtn').addEventListener('click', function () { window.GamePackageAdapter.exitToLobby(); });
  $('infoBtn').addEventListener('click', function () { $('helpModal').hidden = false; });
  $('soundBtn').addEventListener('click', function () { $('settingsModal').hidden = false; });
  $('soundToggle').addEventListener('click', function () {
    sound = !sound;
    this.textContent = sound ? 'ON' : 'OFF';
    this.classList.toggle('off', !sound);
    $('soundBtn').classList.toggle('muted', !sound);
  });
  document.querySelectorAll('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { $(b.getAttribute('data-close')).hidden = true; });
  });

  showBack($('currentCard')); showBack($('nextCard'));
  render();
})();
