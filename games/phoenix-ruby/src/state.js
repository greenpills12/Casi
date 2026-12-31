// Phoenix Ruby — pure slot logic (shared by page + node tests).
// Local-demo authority: outcomes decided here; animation only shows them.
(function (root) {
  'use strict';
  var SYMBOLS = ['phoenix','ruby','crown','egg','ring','feather','lotus',
                 'ace','king','queen','wild','scatter'];
  // Weights per reel (same every reel), tuned by seeded simulation
  // (>=500k base spins incl. free spins) to RTP ~93-96%. See math/model.json.
  var WEIGHTS = { phoenix:38, ruby:52, crown:68, egg:78, ring:88, feather:98,
                  lotus:108, ace:118, king:128, queen:139, wild:35, scatter:30 };
  // Line pays are multiples of LINE bet (total bet / 20) for 3/4/5 of a kind.
  var PAY = {
    phoenix:[100,400,2000], ruby:[75,300,1000], crown:[50,200,600],
    egg:[40,150,400], ring:[30,100,300], feather:[20,70,175],
    lotus:[15,50,125], ace:[10,40,100], king:[10,30,90], queen:[10,20,60],
    wild:[200,1000,5000]
  };
  var SCATTER_PAY = { 3:2, 4:10, 5:50 }; // x total bet, anywhere (5+ capped at 50x)
  var FREE_SPINS = 10;
  var LINE_COUNT = 20;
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

  function drawSymbol(rng) {
    var r = rng() * totalW;
    for (var i=0;i<SYMBOLS.length;i++){ r -= WEIGHTS[SYMBOLS[i]]; if (r < 0) return SYMBOLS[i]; }
    return 'queen';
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
  // multiplier applies to LINE wins only (free-spins phoenix rebirth);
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
    return { balance: balance == null ? 1000 : balance, betIndex: 4, // default bet 100
      freeSpinsLeft: 0, fsTotalWin: 0, lastWin: 0, multiplier: 1 };
  }
  // Applies a spin to game state. Returns result or {error}.
  // Phoenix rebirth: in free spins the current multiplier applies to line
  // wins; after any free spin with a line win it rises +1x for the next
  // free spin. It survives retriggers and resets to x1 when the feature
  // ends (and on every fresh trigger).
  function playSpin(game, rng, forcedGrid) {
    var bet = BETS[game.betIndex];
    var inFS = game.freeSpinsLeft > 0;
    if (!inFS && game.balance < bet) return { error: 'insufficient' };
    if (!inFS) game.balance -= bet; else game.freeSpinsLeft--;
    var res = spin(rng, { bet: bet, forcedGrid: forcedGrid,
                          multiplier: inFS ? game.multiplier : 1 });
    game.balance += res.totalWin;
    game.lastWin = res.totalWin;
    if (inFS) {
      game.fsTotalWin += res.totalWin;
      if (res.lineWin > 0) game.multiplier += 1; // rebirth rises
      if (res.freeSpinsAwarded) game.freeSpinsLeft += res.freeSpinsAwarded; // retrigger
      if (game.freeSpinsLeft === 0) game.multiplier = 1; // feature over
    } else if (res.freeSpinsAwarded) {
      game.freeSpinsLeft = res.freeSpinsAwarded;
      game.fsTotalWin = 0;
      game.multiplier = 1;
    }
    res.bet = bet; res.inFreeSpins = inFS;
    res.balance = game.balance; res.freeSpinsLeft = game.freeSpinsLeft;
    res.fsTotalWin = game.fsTotalWin; res.nextMultiplier = game.multiplier;
    return res;
  }
  var api = { SYMBOLS:SYMBOLS, WEIGHTS:WEIGHTS, PAY:PAY, SCATTER_PAY:SCATTER_PAY,
    LINES:LINES, BETS:BETS, FREE_SPINS:FREE_SPINS, LINE_COUNT:LINE_COUNT,
    drawGrid:drawGrid, evaluate:evaluate, spin:spin, createGame:createGame, playSpin:playSpin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.PhoenixRubyState = api;
})(typeof window !== 'undefined' ? window : globalThis);
