// Medusa — pure slot logic (shared by page + node tests). Local demo.
(function (root) {
  'use strict';
  // CasiControl integration: shared wallet + admin payout/win-frequency.
  // Guarded - absent in node tests, so honest math/logic runs untouched.
  var CC_ID = 'medusa';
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

  var SYMBOLS = ['medusa','snake','statue','shield','trident','olive','column','gem',
                 'ace','king','queen','helmet','wild','scatter'];
  var WEIGHTS = { medusa:30, snake:42, statue:54, shield:66, trident:78, olive:90,
                  column:102, gem:114, ace:126, king:136, queen:146, helmet:156,
                  wild:32, scatter:34 };
  var PAY = {
    medusa:[125,520,2600], snake:[98,380,1300], statue:[66,270,870],
    shield:[55,220,660], trident:[44,165,500], olive:[33,110,330],
    column:[27,88,250], gem:[22,66,190], ace:[13,44,120], king:[13,38,110],
    queen:[11,33,88], helmet:[11,27,76], wild:[260,1300,6200]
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
  var PAY_KEYS = Object.keys(PAY);
  var totalW = SYMBOLS.reduce(function(a,s){return a+WEIGHTS[s];},0);
  function drawSymbol(rng){var r=rng()*totalW;for(var i=0;i<SYMBOLS.length;i++){r-=WEIGHTS[SYMBOLS[i]];if(r<0)return SYMBOLS[i];}return 'helmet';}
  function drawGrid(rng){var g=[];for(var reel=0;reel<5;reel++){var c=[];for(var row=0;row<3;row++)c.push(drawSymbol(rng));g.push(c);}return g;}
  function evaluate(grid,bet){
    var lineBet=bet/LINE_COUNT,wins=[],lineTotal=0;
    LINES.forEach(function(line,li){
      var cells=line.map(function(row,reel){return grid[reel][row];});var best=null;
      PAY_KEYS.forEach(function(sym){
        var n=0;
        if(sym==='wild'){while(n<5&&cells[n]==='wild')n++;}
        else{while(n<5&&(cells[n]===sym||cells[n]==='wild'))n++;}
        if(n>=3){var amt=PAY[sym][n-3]*lineBet;
          if(!best||amt>best.amount)best={line:li,symbol:sym,count:n,amount:amt,cells:line.slice(0,n).map(function(row,reel){return[reel,row];})};}
      });
      if(best){wins.push(best);lineTotal+=best.amount;}
    });
    var scatters=0,scatterCells=[];
    grid.forEach(function(col,reel){col.forEach(function(s,row){if(s==='scatter'){scatters++;scatterCells.push([reel,row]);}});});
    var scatterWin=(SCATTER_PAY[Math.min(scatters,5)]||0)*bet;
    return{wins:wins,lineWin:Math.round(lineTotal),scatterCount:scatters,scatterCells:scatterCells,
      scatterWin:scatterWin,totalWin:Math.round(lineTotal+scatterWin)};
  }
  // Stone Turn: in free spins Medusa's gaze turns 1-3 random non-scatter,
  // non-wild cells to stone WILDs before evaluation. Returns turned cells.
  function stoneTurn(grid,rng){
    var count=1+Math.floor(rng()*3), turned=[], guard=0;
    while(turned.length<count&&guard++<80){
      var reel=Math.floor(rng()*5),row=Math.floor(rng()*3);
      if(grid[reel][row]==='scatter'||grid[reel][row]==='wild')continue;
      if(turned.some(function(c){return c[0]===reel&&c[1]===row;}))continue;
      grid[reel][row]='wild';turned.push([reel,row]);
    }
    return turned;
  }
  function spin(rng,opts){
    var grid=opts.forcedGrid?opts.forcedGrid.map(function(c){return c.slice();}):drawGrid(rng);
    var turned=opts.stoneTurn?stoneTurn(grid,rng):[];
    var ev=evaluate(grid,opts.bet);
    return{grid:grid,stoneCells:turned,wins:ev.wins,lineWin:ev.lineWin,
      scatterCount:ev.scatterCount,scatterCells:ev.scatterCells,scatterWin:ev.scatterWin,
      totalWin:ev.totalWin,freeSpinsAwarded:ev.scatterCount>=3?FREE_SPINS:0};
  }
  function createGame(balance){return{balance:balance==null?ccInitial(1000):balance,betIndex:4,freeSpinsLeft:0,fsTotalWin:0,lastWin:0};}
  function playSpin(game,rng,forcedGrid){
    var bet=BETS[game.betIndex],inFS=game.freeSpinsLeft>0;
    if(!inFS&&game.balance<bet)return{error:'insufficient'};
    if(!inFS)game.balance-=bet;else game.freeSpinsLeft--;
    var res=ccPick(function(){return spin(rng,{bet:bet,forcedGrid:forcedGrid,stoneTurn:inFS});},
      ccForce(forcedGrid));
    ccSettle(res,bet,inFS);
    game.balance+=res.totalWin;ccSync(game);game.lastWin=res.totalWin;
    if(inFS){game.fsTotalWin+=res.totalWin;if(res.freeSpinsAwarded)game.freeSpinsLeft+=res.freeSpinsAwarded;}
    else if(res.freeSpinsAwarded){game.freeSpinsLeft=res.freeSpinsAwarded;game.fsTotalWin=0;}
    res.bet=bet;res.inFreeSpins=inFS;res.balance=game.balance;
    res.freeSpinsLeft=game.freeSpinsLeft;res.fsTotalWin=game.fsTotalWin;
    return res;
  }
  var api={SYMBOLS:SYMBOLS,WEIGHTS:WEIGHTS,PAY:PAY,SCATTER_PAY:SCATTER_PAY,LINES:LINES,BETS:BETS,
    FREE_SPINS:FREE_SPINS,LINE_COUNT:LINE_COUNT,drawGrid:drawGrid,evaluate:evaluate,
    stoneTurn:stoneTurn,spin:spin,createGame:createGame,playSpin:playSpin};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.MedusaState=api;
})(typeof window!=='undefined'?window:globalThis);
