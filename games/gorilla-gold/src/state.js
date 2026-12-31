// Gorilla Gold — pure slot logic (shared by page + node tests).
// Local-demo authority: outcomes decided here; animation only shows them.
(function (root) {
  'use strict';
  // CasiControl integration: shared wallet + admin payout/win-frequency.
  // Guarded - absent in node tests, so honest math/logic runs untouched.
  var CC_ID = 'gorilla-gold';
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

  var SYMBOLS = ['leopard','lemur','toucan','pangolin','A','K','Q','J','10','wild','banana'];
  var WEIGHTS = { leopard:55, lemur:70, toucan:85, pangolin:95, A:105, K:115,
                  Q:125, J:135, '10':145, wild:35, banana:88 };
  // Line pays: multiples of LINE bet (total bet / 40) for 3/4/5 of a kind.
  var PAY = {
    leopard:[64,200,640], lemur:[48,144,440], toucan:[40,120,360],
    pangolin:[32,96,280], A:[24,80,224], K:[24,64,192], Q:[16,56,160],
    J:[16,48,128], '10':[16,40,112], wild:[120,480,1600]
  };
  var LINE_COUNT = 40;
  var LINES = [
    [0,0,0,0,0],[1,1,1,1,1],[2,2,2,2,2],[3,3,3,3,3],
    [0,1,2,1,0],[3,2,1,2,3],[0,0,1,0,0],[3,3,2,3,3],[1,0,0,0,1],[2,3,3,3,2],
    [0,1,1,1,0],[3,2,2,2,3],[1,1,0,1,1],[2,2,3,2,2],[0,1,2,3,3],[3,2,1,0,0],
    [1,2,3,2,1],[2,1,0,1,2],[0,0,1,2,3],[3,3,2,1,0],
    [1,0,1,2,3],[2,3,2,1,0],[0,1,0,1,2],[3,2,3,2,1],
    [1,2,1,0,1],[2,1,2,3,2],[0,2,1,2,0],[3,1,2,1,3],
    [1,1,2,3,3],[2,2,1,0,0],[0,1,2,2,2],[3,2,1,1,1],
    [2,2,2,1,1],[1,1,1,2,2],[0,0,0,1,1],[3,3,3,2,2],
    [1,2,2,2,1],[2,1,1,1,2],[0,2,2,2,0],[3,1,1,1,3]
  ];
  var BETS = [10,20,30,50,100,200,500];
  // Banana cash values: multiples of TOTAL bet, or a jackpot tier.
  var JACKPOTS = { MINI:10, MINOR:25, MAJOR:100, GRAND:500 };
  var BANANA_VALUES = [
    { mult:0.5, weight:30 }, { mult:1, weight:28 }, { mult:1.5, weight:16 },
    { mult:2, weight:11 }, { mult:2.5, weight:7 }, { mult:5, weight:4 },
    { mult:10, weight:2 }, { jackpot:'MINI', weight:1.2 },
    { jackpot:'MINOR', weight:0.5 }, { jackpot:'MAJOR', weight:0.2 },
    { jackpot:'GRAND', weight:0.05 }
  ];
  var HOLD_TRIGGER = 6;      // 6+ bananas anywhere
  var HOLD_RESPINS = 3;      // resets to 3 whenever a new banana lands
  var HOLD_LAND_P = 0.087;   // per empty cell per respin
  var totalW = SYMBOLS.reduce(function(a,s){ return a + WEIGHTS[s]; }, 0);
  var totalVW = BANANA_VALUES.reduce(function(a,v){ return a + v.weight; }, 0);

  function drawSymbol(rng) {
    var r = rng() * totalW;
    for (var i=0;i<SYMBOLS.length;i++){ r -= WEIGHTS[SYMBOLS[i]]; if (r < 0) return SYMBOLS[i]; }
    return '10';
  }
  function drawBananaValue(rng) {
    var r = rng() * totalVW;
    for (var i=0;i<BANANA_VALUES.length;i++){
      r -= BANANA_VALUES[i].weight;
      if (r < 0) {
        var v = BANANA_VALUES[i];
        return v.jackpot ? { jackpot:v.jackpot, mult:JACKPOTS[v.jackpot] }
                         : { mult:v.mult };
      }
    }
    return { mult:0.5 };
  }
  // grid[reel][row]; bananas: {"reel,row": {mult, jackpot?}}
  function drawGrid(rng) {
    var grid = [], bananas = {};
    for (var reel=0; reel<5; reel++){
      var col = [];
      for (var row=0; row<4; row++){
        var s = drawSymbol(rng);
        col.push(s);
        if (s === 'banana') bananas[reel+','+row] = drawBananaValue(rng);
      }
      grid.push(col);
    }
    return { grid:grid, bananas:bananas };
  }
  function evaluateLines(grid, bet) {
    var lineBet = bet / LINE_COUNT, wins = [], total = 0;
    LINES.forEach(function(line, li){
      var cells = line.map(function(row, reel){ return grid[reel][row]; });
      var best = null;
      Object.keys(PAY).forEach(function(sym){
        var n = 0;
        if (sym === 'wild') { while (n < 5 && cells[n] === 'wild') n++; }
        else { while (n < 5 && (cells[n] === sym || cells[n] === 'wild')) n++; }
        if (n >= 3) {
          var amt = PAY[sym][n-3] * lineBet;
          if (!best || amt > best.amount) best = { line:li, symbol:sym, count:n,
            amount:amt, cells:line.slice(0,n).map(function(row,reel){ return [reel,row]; }) };
        }
      });
      if (best) { wins.push(best); total += best.amount; }
    });
    return { wins:wins, lineWin:total };
  }
  // Hold & Win: bananas lock, 3 respins, new banana resets respins.
  // Returns steps for animation; forcedLandings (tests) = array of
  // per-respin objects {"reel,row": value} overriding rng landings.
  function playHold(rng, bet, startBananas, forcedLandings) {
    var locked = {};
    Object.keys(startBananas).forEach(function(k){ locked[k] = startBananas[k]; });
    var steps = [], respins = HOLD_RESPINS, guard = 0;
    while (respins > 0 && Object.keys(locked).length < 20 && guard++ < 60) {
      respins--;
      var landed = {};
      if (forcedLandings) {
        landed = forcedLandings[steps.length] || {};
      } else {
        for (var reel=0; reel<5; reel++) for (var row=0; row<4; row++){
          var key = reel+','+row;
          if (!locked[key] && rng() < HOLD_LAND_P) landed[key] = drawBananaValue(rng);
        }
      }
      var fresh = 0;
      Object.keys(landed).forEach(function(k){
        if (!locked[k]) { locked[k] = landed[k]; fresh++; }
      });
      if (fresh > 0) respins = HOLD_RESPINS;
      steps.push({ landed:landed, respinsLeft:respins,
                   lockedCount:Object.keys(locked).length });
    }
    var multSum = 0, jackpots = [];
    Object.keys(locked).forEach(function(k){
      multSum += locked[k].mult;
      if (locked[k].jackpot) jackpots.push(locked[k].jackpot);
    });
    var full = Object.keys(locked).length === 20;
    if (full) multSum += JACKPOTS.GRAND; // fill the board = GRAND bonus
    return { steps:steps, locked:locked, lockedCount:Object.keys(locked).length,
             fullBoard:full, jackpots:jackpots, multSum:multSum,
             featureWin:Math.round(multSum * bet) };
  }
  function spin(rng, opts) {
    var drawn = opts.forcedGrid
      ? { grid:opts.forcedGrid, bananas:opts.forcedBananas || {} }
      : drawGrid(rng);
    var ev = evaluateLines(drawn.grid, opts.bet);
    var bananaCount = Object.keys(drawn.bananas).length;
    var feature = null;
    if (bananaCount >= HOLD_TRIGGER) {
      feature = playHold(rng, opts.bet, drawn.bananas, opts.forcedLandings);
    }
    var totalWin = Math.round(ev.lineWin) + (feature ? feature.featureWin : 0);
    return { grid:drawn.grid, bananas:drawn.bananas, bananaCount:bananaCount,
      wins:ev.wins, lineWin:Math.round(ev.lineWin), feature:feature,
      totalWin:totalWin };
  }
  function createGame(balance) {
    return { balance: balance == null ? ccInitial(1000) : balance, betIndex:1, lastWin:0 };
  }
  function playSpin(game, rng, forced) {
    var bet = BETS[game.betIndex];
    if (game.balance < bet) return { error:'insufficient' };
    game.balance -= bet;
    forced = forced || {};
    var res = ccPick(function () { return spin(rng, { bet:bet, forcedGrid:forced.grid,
      forcedBananas:forced.bananas, forcedLandings:forced.landings }); },
      ccForce(forced.grid));
    ccSettle(res, bet, false);
    game.balance += res.totalWin; ccSync(game);
    game.lastWin = res.totalWin;
    res.bet = bet; res.balance = game.balance;
    return res;
  }
  var api = { SYMBOLS:SYMBOLS, WEIGHTS:WEIGHTS, PAY:PAY, LINES:LINES, BETS:BETS,
    LINE_COUNT:LINE_COUNT, JACKPOTS:JACKPOTS, BANANA_VALUES:BANANA_VALUES,
    HOLD_TRIGGER:HOLD_TRIGGER, HOLD_RESPINS:HOLD_RESPINS, HOLD_LAND_P:HOLD_LAND_P,
    drawGrid:drawGrid, drawBananaValue:drawBananaValue, evaluateLines:evaluateLines,
    playHold:playHold, spin:spin, createGame:createGame, playSpin:playSpin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.GorillaGoldState = api;
})(typeof window !== 'undefined' ? window : globalThis);
