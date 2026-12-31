// Mohenjo Daro — pure slot logic (shared by page + node tests).
// Local-demo authority: outcomes decided here; animation only shows them.
// Ancient Indus 5x3, 20 fixed paylines. WILD (Indus seal) substitutes for
// every symbol except SCATTER (Great Bath). 3+ scatters anywhere pay
// 2x/10x/50x total bet and award 10 free spins (retrigger +10).
// EXCAVATION: after EVERY free spin one clay dig tile auto-reveals either
// a coin prize (0x/1x/2x/3x/5x total bet) or a +1x multiplier tile. The
// dig multiplier starts at x1, multiplies LINE wins of later free spins
// only (never scatter pay, never dig coin prizes), survives retriggers
// and resets to x1 when the feature ends. A multiplier tile dug on the
// final free spin has no later spin to multiply.
(function (root) {
  'use strict';
  // CasiControl integration: shared wallet + admin payout/win-frequency.
  // Guarded - absent in node tests, so honest math/logic runs untouched.
  var CC_ID = 'mohenjo-daro';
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

  var SYMBOLS = ['dancing','priest','unicorn','bull','pot','necklace',
                 'gateway','lotus','peacock','wild','scatter'];
  // Weights per reel (same every reel), tuned by seeded simulation
  // (>=600k base spins incl. free spins + excavation) to RTP ~93-95%.
  // See math/model.json.
  var WEIGHTS = { dancing:40, priest:56, unicorn:72, bull:86, pot:100,
                  necklace:114, gateway:128, lotus:142, peacock:156,
                  wild:36, scatter:30 };
  // Line pays are multiples of LINE bet (total bet / 20) for 3/4/5 of a kind.
  var PAY = {
    dancing:[70,300,1500], priest:[45,180,600], unicorn:[35,120,420],
    bull:[25,90,300], pot:[20,65,210], necklace:[15,45,150],
    gateway:[10,35,110], lotus:[8,25,75], peacock:[6,18,60],
    wild:[150,600,3000]
  };
  var SCATTER_PAY = { 3:2, 4:10, 5:50 }; // x total bet, anywhere (5+ capped at 50x)
  var FREE_SPINS = 10;
  var LINE_COUNT = 20;
  // Excavation dig tile, revealed after every free spin. Coin prizes are
  // multiples of TOTAL bet; 'mult' adds +1x to the dig multiplier.
  var DIG_TABLE = [
    { type:'coins', x:0, weight:37 },
    { type:'coins', x:1, weight:24 },
    { type:'coins', x:2, weight:14 },
    { type:'coins', x:3, weight:7 },
    { type:'coins', x:5, weight:3 },
    { type:'mult',  x:1, weight:15 }
  ];
  // 20 paylines, row index per reel (0 top, 1 mid, 2 bottom), left to right.
  var LINES = [
    [1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],
    [0,0,1,0,0],[2,2,1,2,2],[1,0,0,0,1],[1,2,2,2,1],[1,0,1,0,1],
    [1,2,1,2,1],[0,1,1,1,0],[2,1,1,1,2],[0,1,0,1,0],[2,1,2,1,2],
    [1,1,0,1,1],[1,1,2,1,1],[0,2,0,2,0],[2,0,2,0,2],[1,0,2,0,1]
  ];
  var BETS = [20,40,60,80,100,150,200,250,300,400,500,750,1000];
  var PAY_KEYS = Object.keys(PAY);
  var totalW = SYMBOLS.reduce(function(a,s){return a+WEIGHTS[s];},0);
  var digTotalW = DIG_TABLE.reduce(function(a,d){return a+d.weight;},0);

  function drawSymbol(rng) {
    var r = rng() * totalW;
    for (var i=0;i<SYMBOLS.length;i++){ r -= WEIGHTS[SYMBOLS[i]]; if (r < 0) return SYMBOLS[i]; }
    return 'peacock';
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
  function drawDig(rng) {
    var r = rng() * digTotalW;
    for (var i=0;i<DIG_TABLE.length;i++){ r -= DIG_TABLE[i].weight; if (r < 0) return DIG_TABLE[i]; }
    return DIG_TABLE[0];
  }
  // multiplier applies to LINE wins only (excavation dig multiplier);
  // scatter pay is never multiplied.
  function evaluate(grid, bet, multiplier) {
    var mult = multiplier || 1;
    var lineBet = bet / LINE_COUNT;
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
  function spin(rng, opts) {
    var grid = opts.forcedGrid || drawGrid(rng);
    var ev = evaluate(grid, opts.bet, opts.multiplier);
    var triggered = ev.scatterCount >= 3;
    return { grid: grid, wins: ev.wins, lineWin: ev.lineWin,
      scatterCount: ev.scatterCount, scatterCells: ev.scatterCells,
      scatterWin: ev.scatterWin, totalWin: ev.totalWin,
      multiplier: opts.multiplier || 1,
      freeSpinsAwarded: triggered ? FREE_SPINS : 0 };
  }
  function createGame(balance) {
    return { balance: balance == null ? ccInitial(1000) : balance, betIndex: 4, // default bet 100
      freeSpinsLeft: 0, fsTotalWin: 0, lastWin: 0, digMultiplier: 1 };
  }
  // Applies a spin to game state. Returns result or {error}.
  // forcedDig (test hook) is a DIG_TABLE entry used instead of drawing.
  function playSpin(game, rng, forcedGrid, forcedDig) {
    var bet = BETS[game.betIndex];
    var inFS = game.freeSpinsLeft > 0;
    if (!inFS && game.balance < bet) return { error: 'insufficient' };
    if (!inFS) game.balance -= bet; else game.freeSpinsLeft--;
    // gen() is side-effect free (dig tile not applied) so ccPick can resample;
    // the chosen tile is applied exactly once below.
    var digMultBefore = game.digMultiplier;
    var res = ccPick(function () {
      var r = spin(rng, { bet: bet, forcedGrid: forcedGrid,
                          multiplier: inFS ? digMultBefore : 1 });
      // Excavation dig: one tile after every free spin.
      r.dig = null; r.digWin = 0; r.digTile = null;
      if (inFS) {
        var tile = forcedDig || drawDig(rng);
        r.digTile = tile;
        r.dig = { type: tile.type, x: tile.x };
        if (tile.type === 'coins') { r.digWin = tile.x * bet; r.totalWin += r.digWin; }
      }
      return r;
    }, ccForce(forcedGrid));
    if (inFS && res.digTile && res.digTile.type !== 'coins')
      game.digMultiplier += res.digTile.x; // applies to later free spins
    if (res.dig) res.dig.multiplierAfter = game.digMultiplier;
    delete res.digTile;
    ccSettle(res, bet, inFS);
    game.balance += res.totalWin; ccSync(game);
    game.lastWin = res.totalWin;
    if (inFS) {
      game.fsTotalWin += res.totalWin;
      if (res.freeSpinsAwarded) game.freeSpinsLeft += res.freeSpinsAwarded; // retrigger
      if (game.freeSpinsLeft === 0) game.digMultiplier = 1; // feature over
    } else if (res.freeSpinsAwarded) {
      game.freeSpinsLeft = res.freeSpinsAwarded;
      game.fsTotalWin = 0;
      game.digMultiplier = 1;
    }
    res.bet = bet; res.inFreeSpins = inFS;
    res.balance = game.balance; res.freeSpinsLeft = game.freeSpinsLeft;
    res.fsTotalWin = game.fsTotalWin; res.nextMultiplier = game.digMultiplier;
    return res;
  }
  var api = { SYMBOLS:SYMBOLS, WEIGHTS:WEIGHTS, PAY:PAY, SCATTER_PAY:SCATTER_PAY,
    DIG_TABLE:DIG_TABLE, LINES:LINES, BETS:BETS, FREE_SPINS:FREE_SPINS,
    LINE_COUNT:LINE_COUNT, drawGrid:drawGrid, drawDig:drawDig,
    evaluate:evaluate, spin:spin, createGame:createGame, playSpin:playSpin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.MohenjoDaroState = api;
})(typeof window !== 'undefined' ? window : globalThis);
