// Thanos Snap — pure slot + gem-collection logic (page + node tests).
// Local-demo authority: outcomes decided here; animation only shows them.
(function (root) {
  'use strict';
  var GEMS = ['gem-purple','gem-blue','gem-red','gem-orange','gem-green','gem-yellow'];
  var GEM_NAMES = {'gem-purple':'Power Purple','gem-blue':'Space Blue','gem-red':'Reality Red',
    'gem-orange':'Soul Orange','gem-green':'Time Green','gem-yellow':'Mind Yellow'};
  var SYMBOLS = GEMS.concat(['gauntlet','crown','planet','star','wild','scatter']);
  // Weights per cell (same every reel), tuned by seeded simulation. See math/model.json.
  var WEIGHTS = {'gem-purple':8,'gem-blue':8,'gem-red':8,'gem-orange':8,'gem-green':8,'gem-yellow':8,
    gauntlet:6,crown:12,planet:20,star:28,wild:6,scatter:5};
  // Line pays x LINE bet (total/20) for 3/4/5. Wild substitutes, no own pay.
  var PAY = {};
  GEMS.forEach(function(g){ PAY[g]=[5,15,50]; });
  PAY.gauntlet=[25,100,375]; PAY.crown=[15,50,150]; PAY.planet=[10,30,100]; PAY.star=[6,18,60];
  var SCATTER_PAY={3:2,4:10,5:50}, FREE_SPINS=10, LINE_COUNT=20;
  var COLLECT_CHANCE=0.05;      // per missing gem colour landing, paid spins only
  var SNAP_MULT=10;             // top prize x total bet of completing spin
  var DUPLICATE_MULT=0.01;      // x total bet per duplicate collected-gem symbol
  var LINES=[[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],
    [0,0,1,0,0],[2,2,1,2,2],[1,0,0,0,1],[1,2,2,2,1],[1,0,1,0,1],
    [1,2,1,2,1],[0,1,1,1,0],[2,1,1,1,2],[0,1,0,1,0],[2,1,2,1,2],
    [1,1,0,1,1],[1,1,2,1,1],[0,2,0,2,0],[2,0,2,0,2],[1,0,2,0,1]];
  var BETS=[50,100,150,200,300,500,750,1000];
  var totalW=SYMBOLS.reduce(function(a,s){return a+WEIGHTS[s];},0);
  function drawSymbol(rng){var r=rng()*totalW;for(var i=0;i<SYMBOLS.length;i++){r-=WEIGHTS[SYMBOLS[i]];if(r<0)return SYMBOLS[i];}return 'star';}
  function drawGrid(rng){var g=[];for(var c=0;c<5;c++){var col=[];for(var r=0;r<3;r++)col.push(drawSymbol(rng));g.push(col);}return g;}
  function evaluate(grid,bet){
    var lineBet=bet/LINE_COUNT,wins=[],lineTotal=0;
    LINES.forEach(function(line,li){
      var cells=line.map(function(row,reel){return grid[reel][row];}),best=null;
      Object.keys(PAY).forEach(function(sym){
        var n=0;while(n<5&&(cells[n]===sym||cells[n]==='wild'))n++;
        if(n>=3){var amt=PAY[sym][n-3]*lineBet;
          if(!best||amt>best.amount)best={line:li,symbol:sym,count:n,amount:amt,
            cells:line.slice(0,n).map(function(row,reel){return[reel,row];})};}
      });
      if(best){wins.push(best);lineTotal+=best.amount;}
    });
    var sc=0,scCells=[];
    grid.forEach(function(col,reel){col.forEach(function(s,row){if(s==='scatter'){sc++;scCells.push([reel,row]);}});});
    var scatterWin=(SCATTER_PAY[Math.min(sc,5)]||0)*bet;
    return{wins:wins,lineWin:Math.round(lineTotal),scatterCount:sc,scatterCells:scCells,
      scatterWin:scatterWin,totalWin:Math.round(lineTotal+scatterWin)};
  }
  function createGame(balance,collected){
    return{balance:balance==null?5000:balance,betIndex:1,freeSpins:0,spins:0,
      collected:(collected||[]).filter(function(g){return GEMS.indexOf(g)>=0;}),snaps:0};
  }
  function playSpin(game,rng,opts){
    opts=opts||{};rng=rng||Math.random;
    var bet=BETS[game.betIndex],wasFree=game.freeSpins>0;
    if(!wasFree){if(game.balance<bet)throw new Error('insufficient balance');game.balance-=bet;}
    else game.freeSpins--;
    game.spins++;
    var grid=opts.forcedGrid||drawGrid(rng);
    var ev=evaluate(grid,bet);
    var awarded=ev.scatterCount>=3?FREE_SPINS:0;
    if(awarded)game.freeSpins+=awarded;
    var newGems=[],duplicateWin=0,duplicateCount=0,snap=null,rolls=(opts.collectRolls||[]).slice();
    if(!wasFree){
      GEMS.forEach(function(gem){
        var count=0;grid.forEach(function(col){col.forEach(function(s){if(s===gem)count++;});});
        if(!count)return;
        if(game.collected.indexOf(gem)>=0){duplicateCount+=count;duplicateWin+=Math.round(count*bet*DUPLICATE_MULT);}
        else{
          var roll=rolls.length?rolls.shift():rng();
          if(roll<COLLECT_CHANCE){game.collected.push(gem);newGems.push(gem);}
        }
      });
      if(game.collected.length===6){
        snap={prize:SNAP_MULT*bet,bet:bet};game.snaps++;game.collected=[];
      }
    }
    var totalWin=ev.totalWin+duplicateWin+(snap?snap.prize:0);
    game.balance+=totalWin;
    return{grid:grid,bet:bet,wasFree:wasFree,wins:ev.wins,lineWin:ev.lineWin,
      scatterCount:ev.scatterCount,scatterCells:ev.scatterCells,scatterWin:ev.scatterWin,
      freeSpinsAwarded:awarded,newGems:newGems,duplicateCount:duplicateCount,
      duplicateWin:duplicateWin,snap:snap,totalWin:totalWin,balance:game.balance,
      collected:game.collected.slice(),freeSpins:game.freeSpins};
  }
  var api={GEMS:GEMS,GEM_NAMES:GEM_NAMES,SYMBOLS:SYMBOLS,WEIGHTS:WEIGHTS,PAY:PAY,
    SCATTER_PAY:SCATTER_PAY,FREE_SPINS:FREE_SPINS,LINE_COUNT:LINE_COUNT,LINES:LINES,BETS:BETS,
    COLLECT_CHANCE:COLLECT_CHANCE,SNAP_MULT:SNAP_MULT,DUPLICATE_MULT:DUPLICATE_MULT,
    drawGrid:drawGrid,evaluate:evaluate,createGame:createGame,playSpin:playSpin};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.ThanosSnapState=api;
})(typeof window!=='undefined'?window:globalThis);
