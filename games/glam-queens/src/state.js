// Glam Queens — pure slot logic (shared by page + node tests).
// Local-demo authority: outcomes decided here; animation only shows them.
(function (root) {
  'use strict';
  // CasiControl integration: shared wallet + admin payout/win-frequency.
  // Guarded - absent in node tests, so honest math/logic runs untouched.
  var CC_ID = 'glam-queens';
  function cc() { return root.CasiControl || null; }
  if (cc()) cc().markIntegrated(CC_ID);
  function ccForce(forced) { var c = cc(); return (!forced && c) ? c.shouldForceWin(CC_ID) : null; }
  // Resample outcome toward forced win/lose (max 40 draws, first match wins,
  // else best/worst seen). gen() must be side-effect free.
  function ccPick(gen, force) {
    var best = gen(), t, r;
    if (force === null || force === undefined) return best;
    for (t = 1; t < 40; t++) {
      if (force ? best.totalWin > 0 : best.totalWin === 0) break;
      r = gen();
      if (force ? r.totalWin > best.totalWin : r.totalWin < best.totalWin) best = r;
    }
    return best;
  }
  // Adjust payout before credit/display; record the round once.
  function ccSettle(res, bet, inFS) {
    var c = cc(); if (!c) return res;
    var raw = res.totalWin, paid = c.adjustPayout(raw, bet, CC_ID);
    res.rawWin = raw;
    if (paid !== raw) {
      var k = raw > 0 ? paid / raw : 0;
      ['lineWin', 'scatterWin', 'baseWin', 'digWin'].forEach(function (f) {
        if (typeof res[f] === 'number') res[f] = Math.round(res[f] * k * 100) / 100; });
      if (res.feature && typeof res.feature.featureWin === 'number')
        res.feature.featureWin = Math.round(res.feature.featureWin * k * 100) / 100;
      if (res.wins) res.wins.forEach(function (w) { w.amount = Math.round(w.amount * k * 100) / 100; });
      res.totalWin = paid;
    }
    c.recordRound(CC_ID, inFS ? 0 : bet, paid);
    return res;
  }
  function ccSync(game) { var c = cc(); if (c) c.syncBalance(game.balance); }
  function ccInitial(def) { var c = cc(); return c ? c.initialBalance(def) : def; }

  var SYMBOLS = ['wild','scatter','queen','gun','perfume','handbag','heel','lipstick','pepper','ring','nail','shades'];
  var WEIGHTS = { wild:2, scatter:2, queen:3, gun:4, perfume:5, handbag:5, heel:6, lipstick:7, pepper:8, ring:8, nail:10, shades:11 };
  // Pays are multiples of TOTAL bet for 3/4/5 of a kind on a line (left to right).
  var PAY = {
    queen:[3,15,90], gun:[2.2,11,55], perfume:[1.6,8,40], handbag:[1.4,7,32],
    heel:[1.1,5.5,27], lipstick:[0.9,4.3,22], pepper:[0.7,3.2,16],
    ring:[0.55,2.7,14], nail:[0.45,2.2,11], shades:[0.45,2.2,11]
  };
  var SCATTER_PAY = { 3:2, 4:10, 5:50 }; // x total bet, anywhere (4+ capped at 5 shown; extra scatters pay as 5)
  var FREE_SPINS = 10;
  var LINES = [
    [1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],
    [0,0,1,0,0],[2,2,1,2,2],[1,0,0,0,1],[1,2,2,2,1],[1,0,1,0,1],
    [1,2,1,2,1],[0,1,1,1,0],[2,1,1,1,2],[0,1,0,1,0],[2,1,2,1,2],
    [1,1,0,1,1],[1,1,2,1,1],[0,2,0,2,0],[2,0,2,0,2],[1,0,2,0,1]
  ];
  var BETS = [10,20,25,50,100,200,250,500];
  var totalW = SYMBOLS.reduce(function(a,s){return a+WEIGHTS[s];},0);
  function drawSymbol(rng) {
    var r = rng() * totalW;
    for (var i=0;i<SYMBOLS.length;i++){ r -= WEIGHTS[SYMBOLS[i]]; if (r < 0) return SYMBOLS[i]; }
    return 'shades';
  }
  function drawGrid(rng, expandWildReel3) {
    var grid = [];
    for (var reel=0; reel<5; reel++){
      var col = [];
      for (var row=0; row<3; row++) col.push(drawSymbol(rng));
      grid.push(col);
    }
    if (expandWildReel3 && grid[2].indexOf('wild') >= 0) grid[2] = ['wild','wild','wild'];
    return grid;
  }
  function evaluate(grid, bet) {
    var wins = [], total = 0;
    LINES.forEach(function(line, li){
      var cells = line.map(function(row, reel){ return grid[reel][row]; });
      var best = null;
      Object.keys(PAY).forEach(function(sym){
        var n = 0;
        while (n < 5 && (cells[n] === sym || cells[n] === 'wild')) n++;
        if (n >= 3) {
          var amt = PAY[sym][n-3] * bet;
          if (!best || amt > best.amount) best = { line: li, symbol: sym, count: n, amount: amt,
            cells: line.slice(0,n).map(function(row,reel){ return [reel,row]; }) };
        }
      });
      var w = 0; while (w < 5 && cells[w] === 'wild') w++;
      if (w >= 3) {
        var wamt = PAY.queen[w-3] * bet;
        if (!best || wamt > best.amount) best = { line: li, symbol: 'wild', count: w, amount: wamt,
          cells: line.slice(0,w).map(function(row,reel){ return [reel,row]; }) };
      }
      if (best) { wins.push(best); total += best.amount; }
    });
    var scatters = 0, scatterCells = [];
    grid.forEach(function(col, reel){ col.forEach(function(s,row){
      if (s === 'scatter'){ scatters++; scatterCells.push([reel,row]); } }); });
    var scatterWin = (SCATTER_PAY[Math.min(scatters,5)] || 0) * bet;
    if (scatters < 3) scatterWin = 0;
    total += scatterWin;
    return { wins: wins, scatterCount: scatters, scatterCells: scatterCells,
             scatterWin: scatterWin, totalWin: Math.round(total) };
  }
  function spin(rng, opts) {
    var grid = opts.forcedGrid || drawGrid(rng, !!opts.freeSpin);
    var ev = evaluate(grid, opts.bet);
    var mult = opts.freeSpin ? (opts.multiplier || 1) : 1;
    var win = ev.totalWin * mult;
    var triggered = ev.scatterCount >= 3;
    return { grid: grid, wins: ev.wins, scatterCount: ev.scatterCount,
      scatterCells: ev.scatterCells, scatterWin: ev.scatterWin,
      baseWin: ev.totalWin, multiplier: mult, totalWin: win,
      freeSpinsAwarded: triggered ? FREE_SPINS : 0 };
  }
  function createGame(balance) {
    return { balance: balance == null ? ccInitial(1000) : balance, betIndex: 1,
      freeSpinsLeft: 0, fsMultiplier: 1, fsTotalWin: 0, lastWin: 0 };
  }
  function playSpin(game, rng, forcedGrid) {
    var bet = BETS[game.betIndex];
    var inFS = game.freeSpinsLeft > 0;
    if (!inFS && game.balance < bet) return { error: 'insufficient' };
    if (!inFS) game.balance -= bet; else game.freeSpinsLeft--;
    var res = ccPick(function () { return spin(rng, { bet: bet, freeSpin: inFS,
      multiplier: inFS ? game.fsMultiplier : 1, forcedGrid: forcedGrid }); },
      ccForce(forcedGrid));
    ccSettle(res, bet, inFS);
    game.balance += res.totalWin; ccSync(game);
    game.lastWin = res.totalWin;
    var ladderUp = false;
    if (inFS) {
      game.fsTotalWin += res.totalWin;
      if (res.totalWin > 0) { game.fsMultiplier++; ladderUp = true; }
      if (res.freeSpinsAwarded) game.freeSpinsLeft += res.freeSpinsAwarded;
    } else if (res.freeSpinsAwarded) {
      game.freeSpinsLeft = res.freeSpinsAwarded;
      game.fsMultiplier = 1; game.fsTotalWin = 0;
    }
    res.bet = bet; res.inFreeSpins = inFS; res.ladderUp = ladderUp;
    res.balance = game.balance; res.freeSpinsLeft = game.freeSpinsLeft;
    res.fsMultiplier = game.fsMultiplier; res.fsTotalWin = game.fsTotalWin;
    return res;
  }
  var api = { SYMBOLS:SYMBOLS, WEIGHTS:WEIGHTS, PAY:PAY, SCATTER_PAY:SCATTER_PAY,
    LINES:LINES, BETS:BETS, FREE_SPINS:FREE_SPINS, drawGrid:drawGrid,
    evaluate:evaluate, spin:spin, createGame:createGame, playSpin:playSpin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GlamQueensState = api;
})(typeof window !== 'undefined' ? window : globalThis);
