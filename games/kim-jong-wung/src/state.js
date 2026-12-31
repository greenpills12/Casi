// Kim Jong Wung — pure slot logic (shared by page + node tests).
// Local-demo authority: outcomes decided here; animation only shows them.
(function (root) {
  'use strict';
  // CasiControl integration: shared wallet + admin payout/win-frequency.
  // Guarded - absent in node tests, so honest math/logic runs untouched.
  var CC_ID = 'kim-jong-wung';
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

  var SYMBOLS = ['leader','rocket','launcher','medal','watch','tank','flag',
                 'star','cheese','ace','wild','scatter'];
  var WEIGHTS = { leader:34, rocket:48, launcher:62, medal:74, watch:84,
    tank:94, flag:104, star:114, cheese:126, ace:138, wild:30, scatter:27 };
  // Line pays x LINE bet (total bet / 20), 3/4/5 of a kind.
  var PAY = {
    leader:[120,500,2500], rocket:[80,300,1200], launcher:[60,200,700],
    medal:[45,160,450], watch:[35,120,350], tank:[25,90,250],
    flag:[20,70,200], star:[15,55,150], cheese:[12,40,110],
    ace:[10,30,90], wild:[200,1000,5000]
  };
  var SCATTER_PAY = { 3:2, 4:10, 5:50 };
  var FREE_SPINS = 10, LINE_COUNT = 20;
  var LINES = [
    [1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],
    [0,0,1,0,0],[2,2,1,2,2],[1,0,0,0,1],[1,2,2,2,1],[1,0,1,0,1],
    [1,2,1,2,1],[0,1,1,1,0],[2,1,1,1,2],[0,1,0,1,0],[2,1,2,1,2],
    [1,1,0,1,1],[1,1,2,1,1],[0,2,0,2,0],[2,0,2,0,2],[1,0,2,0,1]
  ];
  var BETS = [20,40,60,80,100,150,200,250,300,400,500,750,1000];
  // Rocket Launch (free spins): each free spin may launch a rocket that
  // reveals a multiplier for that spin's LINE wins (scatter pay unmultiplied).
  // [multiplier, weight] — x1 means no rocket launched.
  var ROCKET_TABLE = [[1,65],[2,18],[3,9],[5,5],[10,3]];
  var rocketTotal = ROCKET_TABLE.reduce(function(a,r){return a+r[1];},0);
  var PAY_KEYS = Object.keys(PAY);
  var totalW = SYMBOLS.reduce(function(a,s){return a+WEIGHTS[s];},0);

  function drawSymbol(rng) {
    var r = rng() * totalW;
    for (var i=0;i<SYMBOLS.length;i++){ r -= WEIGHTS[SYMBOLS[i]]; if (r < 0) return SYMBOLS[i]; }
    return 'ace';
  }
  function drawGrid(rng) {
    var grid = [];
    for (var reel=0; reel<5; reel++){
      var col = [];
      for (var row=0; row<3; row++) col.push(drawSymbol(rng));
      grid.push(col);
    }
    return grid;
  }
  function drawRocket(rng) {
    var r = rng() * rocketTotal;
    for (var i=0;i<ROCKET_TABLE.length;i++){ r -= ROCKET_TABLE[i][1]; if (r < 0) return ROCKET_TABLE[i][0]; }
    return 1;
  }
  function evaluate(grid, bet, multiplier) {
    var mult = multiplier || 1, lineBet = bet / LINE_COUNT;
    var wins = [], lineTotal = 0;
    LINES.forEach(function(line, li){
      var cells = line.map(function(row, reel){ return grid[reel][row]; });
      var best = null;
      PAY_KEYS.forEach(function(sym){
        var n = 0;
        if (sym === 'wild') { while (n < 5 && cells[n] === 'wild') n++; }
        else { while (n < 5 && (cells[n] === sym || cells[n] === 'wild')) n++; }
        if (n >= 3) {
          var amt = PAY[sym][n-3] * lineBet * mult;
          if (!best || amt > best.amount) best = { line: li, symbol: sym, count: n, amount: amt,
            cells: line.slice(0,n).map(function(row,reel){ return [reel,row]; }) };
        }
      });
      if (best) { wins.push(best); lineTotal += best.amount; }
    });
    var scatters = 0, scatterCells = [];
    grid.forEach(function(col, reel){ col.forEach(function(s,row){
      if (s === 'scatter'){ scatters++; scatterCells.push([reel,row]); } }); });
    var scatterWin = (SCATTER_PAY[Math.min(scatters,5)] || 0) * bet;
    return { wins: wins, lineWin: Math.round(lineTotal),
      scatterCount: scatters, scatterCells: scatterCells,
      scatterWin: scatterWin, totalWin: Math.round(lineTotal + scatterWin) };
  }
  function createGame(balance) {
    return { balance: balance == null ? ccInitial(1000) : balance, betIndex: 4,
      freeSpinsLeft: 0, fsTotalWin: 0, lastWin: 0, multiplier: 1 };
  }
  // forcedGrid / forcedMultiplier are test hooks only.
  function playSpin(game, rng, forcedGrid, forcedMultiplier) {
    var bet = BETS[game.betIndex];
    var inFS = game.freeSpinsLeft > 0;
    if (!inFS && game.balance < bet) return { error: 'insufficient' };
    if (!inFS) game.balance -= bet; else game.freeSpinsLeft--;
    // gen() is side-effect free so ccPick can resample; chosen outcome applied once.
    var picked = ccPick(function () {
      var m = inFS ? (forcedMultiplier != null ? forcedMultiplier : drawRocket(rng)) : 1;
      var g = forcedGrid || drawGrid(rng);
      var e = evaluate(g, bet, m);
      return { mult: m, grid: g, ev: e, totalWin: e.totalWin };
    }, ccForce(forcedGrid));
    var mult = picked.mult, grid = picked.grid, ev = picked.ev;
    game.multiplier = mult;
    var awarded = ev.scatterCount >= 3 ? FREE_SPINS : 0;
    ccSettle(ev, bet, inFS); // adjusts ev.totalWin before credit/display
    game.balance += ev.totalWin; ccSync(game);
    game.lastWin = ev.totalWin;
    if (inFS) {
      game.fsTotalWin += ev.totalWin;
      if (awarded) game.freeSpinsLeft += awarded;
    } else if (awarded) {
      game.freeSpinsLeft = awarded;
      game.fsTotalWin = 0;
    }
    return { grid: grid, wins: ev.wins, lineWin: ev.lineWin,
      scatterCount: ev.scatterCount, scatterCells: ev.scatterCells,
      scatterWin: ev.scatterWin, totalWin: ev.totalWin, rawWin: ev.rawWin,
      multiplier: mult, rocketLaunched: inFS && mult > 1,
      freeSpinsAwarded: awarded, bet: bet, inFreeSpins: inFS,
      balance: game.balance, freeSpinsLeft: game.freeSpinsLeft,
      fsTotalWin: game.fsTotalWin };
  }
  var api = { SYMBOLS:SYMBOLS, WEIGHTS:WEIGHTS, PAY:PAY, SCATTER_PAY:SCATTER_PAY,
    LINES:LINES, BETS:BETS, FREE_SPINS:FREE_SPINS, LINE_COUNT:LINE_COUNT,
    ROCKET_TABLE:ROCKET_TABLE, drawGrid:drawGrid, drawRocket:drawRocket,
    evaluate:evaluate, createGame:createGame, playSpin:playSpin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.KimJongWungState = api;
})(typeof window !== 'undefined' ? window : globalThis);
