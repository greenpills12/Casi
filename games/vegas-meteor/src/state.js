// Vegas Meteor — pure slot logic (shared by page + node tests).
// Local-demo authority: outcomes decided here; animation only shows them.
// 5x4, 40 paylines. Fireballs carry cash / jackpot values; 6+ trigger
// Hold & Win. Random features: Meteor Shower, Hot Zone, FireSpark counter.
(function (root) {
  'use strict';
  var SYMBOLS = ['martini','roulette','sign','cards','chips','dice',
                 'A','K','Q','J','10','9','wild','fireball'];
  var WEIGHTS = { martini:45, roulette:55, sign:65, cards:75, chips:85,
                  dice:95, A:100, K:110, Q:120, J:130, '10':140, '9':150,
                  wild:34, fireball:92 };
  // Line pays: multiples of LINE bet (total bet / 40) for 3/4/5 of a kind.
  var PAY = {
    martini:[153,466,1526], roulette:[119,339,1018], sign:[85,271,763],
    cards:[68,212,594], chips:[55,161,441], dice:[42,127,339],
    A:[36,106,288], K:[30,89,229], Q:[23,72,187], J:[20,59,153],
    '10':[17,49,127], '9':[15,40,102], wild:[254,1018,3392]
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
  // Jackpots scale with TOTAL bet: at bet 20 -> MINI 40, MINOR 100,
  // MAJOR 2,000, MEGA 20,000.
  var JACKPOTS = { MINI:2, MINOR:5, MAJOR:100, MEGA:1000 };
  // Fireball cash values: multiples of TOTAL bet, or a jackpot tier.
  var FIREBALL_VALUES = [
    { mult:0.5, weight:24 }, { mult:1, weight:26 }, { mult:1.5, weight:18 },
    { mult:2, weight:14 }, { mult:2.5, weight:9 }, { mult:5, weight:6 },
    { mult:10, weight:2.5 }, { jackpot:'MINI', weight:0.5 },
    { jackpot:'MINOR', weight:0.25 }, { jackpot:'MAJOR', weight:0.02 },
    { jackpot:'MEGA', weight:0.002 }
  ];
  var HOLD_TRIGGER = 6;       // 6+ fireballs anywhere
  var HOLD_RESPINS = 3;       // resets to 3 whenever a new fireball lands
  var HOLD_LAND_P = 0.087;    // per empty cell per respin
  var METEOR_P = 0.01;       // random Meteor Shower chance per base spin
  var METEOR_MIN = 3, METEOR_MAX = 6;   // meteors added when it fires
  var METEOR_FIREBALL_P = 0.65;         // else the meteor leaves a WILD
  var HOTZONE_P = 0.04;       // random Hot Zone chance per base spin
  var HOTZONE_MULTS = [ { mult:2, weight:60 }, { mult:3, weight:30 },
                        { mult:5, weight:10 } ];
  var SPARK_TARGET = 50;      // fireballs counted to fill the FireSpark orb
  var SPARK_PRIZE_X = 3;      // prize = 3x total bet when the counter fills

  var totalW = SYMBOLS.reduce(function(a,s){ return a + WEIGHTS[s]; }, 0);
  var totalVW = FIREBALL_VALUES.reduce(function(a,v){ return a + v.weight; }, 0);
  var totalHW = HOTZONE_MULTS.reduce(function(a,v){ return a + v.weight; }, 0);

  function drawSymbol(rng) {
    var r = rng() * totalW;
    for (var i=0;i<SYMBOLS.length;i++){ r -= WEIGHTS[SYMBOLS[i]]; if (r < 0) return SYMBOLS[i]; }
    return '9';
  }
  function drawFireballValue(rng) {
    var r = rng() * totalVW;
    for (var i=0;i<FIREBALL_VALUES.length;i++){
      r -= FIREBALL_VALUES[i].weight;
      if (r < 0) {
        var v = FIREBALL_VALUES[i];
        return v.jackpot ? { jackpot:v.jackpot, mult:JACKPOTS[v.jackpot] }
                         : { mult:v.mult };
      }
    }
    return { mult:0.5 };
  }
  // grid[reel][row]; fireballs: {"reel,row": {mult, jackpot?}}
  function drawGrid(rng) {
    var grid = [], fireballs = {};
    for (var reel=0; reel<5; reel++){
      var col = [];
      for (var row=0; row<4; row++){
        var s = drawSymbol(rng);
        col.push(s);
        if (s === 'fireball') fireballs[reel+','+row] = drawFireballValue(rng);
      }
      grid.push(col);
    }
    return { grid:grid, fireballs:fireballs };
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
        // fireball never pays on a line and WILD never substitutes for it:
        // a fireball cell simply breaks the run above (it is neither sym
        // nor wild), which is exactly the rule.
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
  // Meteor Shower: drops METEOR_MIN..MAX meteors on distinct cells that do
  // not already hold a fireball. Each meteor leaves a fireball (with a
  // cash/jackpot value) or a WILD. Mutates copies; returns what landed.
  // forced = [{reel,row,kind:'fireball'|'wild',value?}] for tests.
  function applyMeteorShower(rng, grid, fireballs, forced) {
    var g = grid.map(function(col){ return col.slice(); });
    var fb = {};
    Object.keys(fireballs).forEach(function(k){ fb[k] = fireballs[k]; });
    var landed = [];
    if (forced) {
      forced.forEach(function(m){
        var key = m.reel + ',' + m.row;
        if (m.kind === 'fireball') { g[m.reel][m.row] = 'fireball'; fb[key] = m.value || { mult:1 }; }
        else { g[m.reel][m.row] = 'wild'; delete fb[key]; }
        landed.push({ reel:m.reel, row:m.row, kind:m.kind });
      });
      return { grid:g, fireballs:fb, landed:landed };
    }
    var open = [];
    for (var reel=0; reel<5; reel++) for (var row=0; row<4; row++)
      if (g[reel][row] !== 'fireball') open.push([reel,row]);
    var count = METEOR_MIN + Math.floor(rng() * (METEOR_MAX - METEOR_MIN + 1));
    for (var i=0; i<count && open.length; i++){
      var idx = Math.floor(rng() * open.length);
      var cell = open.splice(idx, 1)[0];
      var key2 = cell[0] + ',' + cell[1];
      if (rng() < METEOR_FIREBALL_P) {
        g[cell[0]][cell[1]] = 'fireball';
        fb[key2] = drawFireballValue(rng);
        landed.push({ reel:cell[0], row:cell[1], kind:'fireball' });
      } else {
        g[cell[0]][cell[1]] = 'wild';
        delete fb[key2];
        landed.push({ reel:cell[0], row:cell[1], kind:'wild' });
      }
    }
    return { grid:g, fireballs:fb, landed:landed };
  }
  // Hot Zone: a random 2x2 zone + multiplier. If any winning line cell sits
  // inside the zone, the whole line win is multiplied.
  // forced = {reel,row,mult} (top-left of zone) for tests.
  function drawHotZone(rng, forced) {
    if (forced) return { reel:forced.reel, row:forced.row, mult:forced.mult };
    var r = rng() * totalHW, mult = 2;
    for (var i=0;i<HOTZONE_MULTS.length;i++){
      r -= HOTZONE_MULTS[i].weight;
      if (r < 0) { mult = HOTZONE_MULTS[i].mult; break; }
    }
    return { reel:Math.floor(rng()*4), row:Math.floor(rng()*3), mult:mult };
  }
  function hotZoneApplies(zone, wins) {
    if (!zone || !wins.length) return false;
    return wins.some(function(w){
      return w.cells.some(function(p){
        return p[0] >= zone.reel && p[0] <= zone.reel+1 &&
               p[1] >= zone.row && p[1] <= zone.row+1;
      });
    });
  }
  // Hold & Win: fireballs lock, 3 respins, new fireball resets respins.
  // Returns steps for animation; forcedLandings (tests) = array of
  // per-respin objects {"reel,row": value} overriding rng landings.
  function playHold(rng, bet, startFireballs, forcedLandings) {
    var locked = {};
    Object.keys(startFireballs).forEach(function(k){ locked[k] = startFireballs[k]; });
    var steps = [], respins = HOLD_RESPINS, guard = 0;
    while (respins > 0 && Object.keys(locked).length < 20 && guard++ < 60) {
      respins--;
      var landed = {};
      if (forcedLandings) {
        landed = forcedLandings[steps.length] || {};
      } else {
        for (var reel=0; reel<5; reel++) for (var row=0; row<4; row++){
          var key = reel+','+row;
          if (!locked[key] && rng() < HOLD_LAND_P) landed[key] = drawFireballValue(rng);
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
    if (full) multSum += JACKPOTS.MEGA; // fill the board = MEGA bonus
    return { steps:steps, locked:locked, lockedCount:Object.keys(locked).length,
             fullBoard:full, jackpots:jackpots, multSum:multSum,
             featureWin:Math.round(multSum * bet) };
  }
  // One base spin. opts: {bet, forcedGrid, forcedFireballs, forcedLandings,
  // forceMeteor (true|false|forced list), forceHotZone (zone|false)}.
  // Random features are decided here, before lines/Hold are evaluated, so
  // Meteor-added fireballs/wilds count for everything that follows.
  function spin(rng, opts) {
    var drawn = opts.forcedGrid
      ? { grid:opts.forcedGrid.map(function(c){ return c.slice(); }),
          fireballs:opts.forcedFireballs || {} }
      : drawGrid(rng);
    var baseGrid = drawn.grid.map(function(c){ return c.slice(); });
    var baseFireballs = {};
    Object.keys(drawn.fireballs).forEach(function(k){ baseFireballs[k] = drawn.fireballs[k]; });

    var meteor = null;
    var meteorFires = Array.isArray(opts.forceMeteor) ? true
      : (opts.forceMeteor != null ? !!opts.forceMeteor : rng() < METEOR_P);
    if (meteorFires) {
      meteor = applyMeteorShower(rng, drawn.grid, drawn.fireballs,
        Array.isArray(opts.forceMeteor) ? opts.forceMeteor : null);
      drawn = { grid:meteor.grid, fireballs:meteor.fireballs };
    }
    var ev = evaluateLines(drawn.grid, opts.bet);
    var hotZone = null, hotApplied = false, lineWin = ev.lineWin;
    var hotFires = opts.forceHotZone != null ? !!opts.forceHotZone
                                             : rng() < HOTZONE_P;
    if (hotFires) {
      hotZone = drawHotZone(rng,
        (opts.forceHotZone && typeof opts.forceHotZone === 'object')
          ? opts.forceHotZone : null);
      hotApplied = hotZoneApplies(hotZone, ev.wins);
      if (hotApplied) lineWin = ev.lineWin * hotZone.mult;
    }
    var fireballCount = Object.keys(drawn.fireballs).length;
    var feature = null;
    if (fireballCount >= HOLD_TRIGGER) {
      feature = playHold(rng, opts.bet, drawn.fireballs, opts.forcedLandings);
    }
    var lineWinCoins = Math.round(lineWin);
    var totalWin = lineWinCoins + (feature ? feature.featureWin : 0);
    return { grid:drawn.grid, fireballs:drawn.fireballs,
      baseGrid:baseGrid, baseFireballs:baseFireballs,
      fireballCount:fireballCount, wins:ev.wins, lineWin:lineWinCoins,
      rawLineWin:Math.round(ev.lineWin), meteor:meteor,
      hotZone:hotZone, hotApplied:hotApplied, feature:feature,
      totalWin:totalWin };
  }
  function createGame(balance) {
    return { balance: balance == null ? 1000 : balance, betIndex:1,
             lastWin:0, sparkCount:0, sparkBet:BETS[1] };
  }
  // FireSpark: every fireball on the final base grid (incl. Meteor-added)
  // fills the counter by 1. At SPARK_TARGET it pays SPARK_PRIZE_X x bet
  // and the counter keeps any remainder. Changing bet resets the counter
  // (prize always matches the bet the counter was built at).
  function applyFireSpark(game, fireballCount, bet) {
    if (game.sparkBet !== bet) { game.sparkCount = 0; game.sparkBet = bet; }
    game.sparkCount += fireballCount;
    var prizes = 0;
    while (game.sparkCount >= SPARK_TARGET) {
      game.sparkCount -= SPARK_TARGET;
      prizes += Math.round(SPARK_PRIZE_X * bet);
    }
    return prizes;
  }
  function playSpin(game, rng, forced) {
    var bet = BETS[game.betIndex];
    if (game.balance < bet) return { error:'insufficient' };
    game.balance -= bet;
    forced = forced || {};
    var res = spin(rng, { bet:bet, forcedGrid:forced.grid,
      forcedFireballs:forced.fireballs, forcedLandings:forced.landings,
      forceMeteor:forced.meteor, forceHotZone:forced.hotZone });
    res.sparkPrize = applyFireSpark(game, res.fireballCount, bet);
    res.sparkCount = game.sparkCount;
    res.totalWin += res.sparkPrize;
    game.balance += res.totalWin;
    game.lastWin = res.totalWin;
    res.bet = bet; res.balance = game.balance;
    return res;
  }
  var api = { SYMBOLS:SYMBOLS, WEIGHTS:WEIGHTS, PAY:PAY, LINES:LINES, BETS:BETS,
    LINE_COUNT:LINE_COUNT, JACKPOTS:JACKPOTS, FIREBALL_VALUES:FIREBALL_VALUES,
    HOLD_TRIGGER:HOLD_TRIGGER, HOLD_RESPINS:HOLD_RESPINS, HOLD_LAND_P:HOLD_LAND_P,
    METEOR_P:METEOR_P, METEOR_MIN:METEOR_MIN, METEOR_MAX:METEOR_MAX,
    METEOR_FIREBALL_P:METEOR_FIREBALL_P, HOTZONE_P:HOTZONE_P,
    HOTZONE_MULTS:HOTZONE_MULTS, SPARK_TARGET:SPARK_TARGET,
    SPARK_PRIZE_X:SPARK_PRIZE_X, drawGrid:drawGrid,
    drawFireballValue:drawFireballValue, evaluateLines:evaluateLines,
    applyMeteorShower:applyMeteorShower, drawHotZone:drawHotZone,
    hotZoneApplies:hotZoneApplies, playHold:playHold, spin:spin,
    createGame:createGame, applyFireSpark:applyFireSpark, playSpin:playSpin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.VegasMeteorState = api;
})(typeof window !== 'undefined' ? window : globalThis);
