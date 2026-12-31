// Lilliputian Island — pure slot logic (shared by page + node tests).
// Local-demo authority: outcomes decided here; animation only shows them.
(function (root) {
  'use strict';
  // CasiControl integration: shared wallet + admin payout/win-frequency.
  // Guarded - absent in node tests, so honest math/logic runs untouched.
  var CC_ID = 'lilliputian-island';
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

  var SYMBOLS = ['wild','scatter','king','queen','soldier','ship','castle','rope','coin','egg'];
  var WEIGHTS = { wild:3, scatter:3, king:5, queen:6, soldier:8, ship:9, castle:9, rope:11, coin:13, egg:13 };
  // Pays are multiples of TOTAL bet for 3/4/5 of a kind on a line (left to right).
  var PAY = {
    king:[0.9,4.5,25], queen:[0.7,3.6,20], soldier:[0.4,2.4,10], ship:[0.32,2,8],
    castle:[0.32,2,8], rope:[0.2,1.2,5], coin:[0.16,1,4], egg:[0.16,1,4]
  };
  var SCATTER_PAY = { 3:2, 4:10, 5:50 }; // x total bet, anywhere
  var FREE_SPINS = 10;
  // 20 paylines, row index per reel (0 top,1 mid,2 bottom)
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
    return 'egg';
  }
  // grid[reel][row]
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
      // best paying symbol run from left, wild substitutes (not scatter)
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
      // pure wild run pays as king
      var w = 0; while (w < 5 && cells[w] === 'wild') w++;
      if (w >= 3) {
        var wamt = PAY.king[w-3] * bet;
        if (!best || wamt > best.amount) best = { line: li, symbol: 'wild', count: w, amount: wamt,
          cells: line.slice(0,w).map(function(row,reel){ return [reel,row]; }) };
      }
      if (best) { wins.push(best); total += best.amount; }
    });
    var scatters = 0, scatterCells = [];
    grid.forEach(function(col, reel){ col.forEach(function(s,row){
      if (s === 'scatter'){ scatters++; scatterCells.push([reel,row]); } }); });
    var scatterWin = (SCATTER_PAY[scatters] || 0) * bet;
    total += scatterWin;
    return { wins: wins, scatterCount: scatters, scatterCells: scatterCells,
             scatterWin: scatterWin, totalWin: Math.round(total) };
  }
  // One spin. opts: {bet, freeSpin:bool, multiplier:int, forcedGrid}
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
  // Applies a spin to game state. Returns result or {error}.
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
      if (game.freeSpinsLeft === 0) { /* round ends; caller reads fsTotalWin */ }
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
  root.LilliputianState = api;
})(typeof window !== 'undefined' ? window : globalThis);
