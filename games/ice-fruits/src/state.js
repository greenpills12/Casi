// Ice Fruits — pure slot logic (shared by page + node tests).
// Local-demo authority: outcomes decided here; animation only shows them.
(function (root) {
  'use strict';
  // CasiControl integration: shared wallet + admin payout/win-frequency.
  // Guarded - absent in node tests, so honest math/logic runs untouched.
  var CC_ID = 'ice-fruits';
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

  var SYMBOLS = ['cherries','lemon','grapes','watermelon','orange','blueberry','bell','seven','wild','scatter'];
  // Weights tuned so exact RTP (line enumeration + scatter/FS series) = 93.65%.
  var WEIGHTS = { cherries:120, lemon:110, grapes:110, watermelon:110, orange:120,
                  blueberry:143, bell:90, seven:70, wild:40, scatter:30 };
  // Line pays are multiples of LINE bet (total bet / 50) for 3/4/5 of a kind.
  var PAY = {
    seven:[65,215,650], bell:[35,100,260], grapes:[25,70,170],
    watermelon:[20,50,130], orange:[15,45,85], lemon:[15,30,65],
    cherries:[10,20,50], blueberry:[5,15,40], wild:[125,650,2500]
  };
  var SCATTER_PAY = { 3:2, 4:10, 5:50 }; // x total bet, anywhere (5+ capped at 50x)
  var FREE_SPINS = 10;
  var LINE_COUNT = 50;
  // 50 paylines, row index per reel (0 top, 1 mid, 2 bottom), left to right.
  var LINES = [
    [0,0,0,1,2],[1,1,2,2,2],[0,0,1,2,2],[0,1,0,1,1],[1,2,1,1,1],
    [0,0,0,0,0],[1,0,1,2,1],[2,2,2,2,2],[0,1,0,0,0],[1,1,0,1,1],
    [1,2,2,1,2],[2,2,2,1,0],[1,2,1,2,2],[0,0,1,1,0],[1,2,1,1,2],
    [2,2,2,2,1],[0,0,1,1,2],[1,2,1,2,1],[1,0,1,0,1],[1,1,2,2,1],
    [2,2,1,1,2],[2,1,0,1,1],[1,1,1,2,2],[0,1,1,0,1],[1,1,1,1,0],
    [0,0,1,2,1],[1,1,2,1,1],[1,2,2,2,1],[1,0,1,1,1],[2,1,2,2,1],
    [1,1,0,0,1],[0,1,1,0,0],[2,1,0,0,1],[0,1,1,1,2],[0,1,0,1,0],
    [1,1,0,0,0],[1,2,2,1,0],[0,1,1,2,1],[1,1,2,1,2],[2,1,2,1,0],
    [1,0,0,1,1],[0,1,2,1,2],[2,2,1,1,1],[1,0,1,2,2],[1,2,1,0,1],
    [1,1,0,1,0],[2,2,2,1,1],[0,1,0,0,1],[1,0,0,1,0],[1,1,2,1,0]
  ];
  var BETS = [50,100,150,200,250,500,750,1000,1500,2000];
  var totalW = SYMBOLS.reduce(function(a,s){return a+WEIGHTS[s];},0);

  function drawSymbol(rng) {
    var r = rng() * totalW;
    for (var i=0;i<SYMBOLS.length;i++){ r -= WEIGHTS[SYMBOLS[i]]; if (r < 0) return SYMBOLS[i]; }
    return 'blueberry';
  }
  // grid[reel][row]
  function drawGrid(rng) {
    var grid = [];
    for (var reel=0; reel<5; reel++){
      var col = [];
      for (var row=0; row<3; row++) col.push(drawSymbol(rng));
      grid.push(col);
    }
    return grid;
  }
  function evaluate(grid, bet) {
    var lineBet = bet / LINE_COUNT;
    var wins = [], total = 0;
    LINES.forEach(function(line, li){
      var cells = line.map(function(row, reel){ return grid[reel][row]; });
      var best = null;
      Object.keys(PAY).forEach(function(sym){
        var n = 0;
        if (sym === 'wild') { while (n < 5 && cells[n] === 'wild') n++; }
        else { while (n < 5 && (cells[n] === sym || cells[n] === 'wild')) n++; }
        if (n >= 3) {
          var amt = PAY[sym][n-3] * lineBet;
          if (!best || amt > best.amount) best = { line: li, symbol: sym, count: n, amount: amt,
            cells: line.slice(0,n).map(function(row,reel){ return [reel,row]; }) };
        }
      });
      if (best) { wins.push(best); total += best.amount; }
    });
    var scatters = 0, scatterCells = [];
    grid.forEach(function(col, reel){ col.forEach(function(s,row){
      if (s === 'scatter'){ scatters++; scatterCells.push([reel,row]); } }); });
    var scatterWin = (SCATTER_PAY[Math.min(scatters,5)] || 0) * bet;
    total += scatterWin;
    return { wins: wins, scatterCount: scatters, scatterCells: scatterCells,
             scatterWin: scatterWin, totalWin: Math.round(total) };
  }
  function spin(rng, opts) {
    var grid = opts.forcedGrid || drawGrid(rng);
    var ev = evaluate(grid, opts.bet);
    var triggered = ev.scatterCount >= 3;
    return { grid: grid, wins: ev.wins, scatterCount: ev.scatterCount,
      scatterCells: ev.scatterCells, scatterWin: ev.scatterWin,
      totalWin: ev.totalWin, freeSpinsAwarded: triggered ? FREE_SPINS : 0 };
  }
  function createGame(balance) {
    return { balance: balance == null ? ccInitial(1000) : balance, betIndex: 1,
      freeSpinsLeft: 0, fsTotalWin: 0, lastWin: 0 };
  }
  // Applies a spin to game state. Returns result or {error}.
  function playSpin(game, rng, forcedGrid) {
    var bet = BETS[game.betIndex];
    var inFS = game.freeSpinsLeft > 0;
    if (!inFS && game.balance < bet) return { error: 'insufficient' };
    if (!inFS) game.balance -= bet; else game.freeSpinsLeft--;
    var res = ccPick(function () { return spin(rng, { bet: bet, forcedGrid: forcedGrid }); },
      ccForce(forcedGrid));
    ccSettle(res, bet, inFS);
    game.balance += res.totalWin; ccSync(game);
    game.lastWin = res.totalWin;
    if (inFS) {
      game.fsTotalWin += res.totalWin;
      if (res.freeSpinsAwarded) game.freeSpinsLeft += res.freeSpinsAwarded; // retrigger
    } else if (res.freeSpinsAwarded) {
      game.freeSpinsLeft = res.freeSpinsAwarded;
      game.fsTotalWin = 0;
    }
    res.bet = bet; res.inFreeSpins = inFS;
    res.balance = game.balance; res.freeSpinsLeft = game.freeSpinsLeft;
    res.fsTotalWin = game.fsTotalWin;
    return res;
  }
  var api = { SYMBOLS:SYMBOLS, WEIGHTS:WEIGHTS, PAY:PAY, SCATTER_PAY:SCATTER_PAY,
    LINES:LINES, BETS:BETS, FREE_SPINS:FREE_SPINS, LINE_COUNT:LINE_COUNT,
    drawGrid:drawGrid, evaluate:evaluate, spin:spin, createGame:createGame, playSpin:playSpin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.IceFruitsState = api;
})(typeof window !== 'undefined' ? window : globalThis);
