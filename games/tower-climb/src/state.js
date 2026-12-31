'use strict';
/* Tower Climb pure logic. 8 floors; each floor hides traps among tiles.
 * Multiplier after clearing k floors = 0.97 * (tiles/safe)^k, so every
 * cash-out point has exactly 97% RTP: P(survive k) * multiplier = 0.97. */
var FLOORS = 8;
var HOUSE_FACTOR = 0.97;
var MODES = {
  easy:    { id:'easy',    label:'EASY',    tiles:4, traps:1 },
  normal:  { id:'normal',  label:'NORMAL',  tiles:3, traps:1 },
  hard:    { id:'hard',    label:'HARD',    tiles:2, traps:1 },
  extreme: { id:'extreme', label:'EXTREME', tiles:3, traps:2 }
};
function modeOf(id){ var m=MODES[id]; if(!m) throw new Error('unknown mode '+id); return m; }
function safeOf(m){ return m.tiles - m.traps; }
function multiplier(modeId, cleared){
  var m = modeOf(modeId);
  if (cleared <= 0) return 0;
  if (cleared > FLOORS) cleared = FLOORS;
  return HOUSE_FACTOR * Math.pow(m.tiles / safeOf(m), cleared);
}
function survival(modeId, cleared){
  var m = modeOf(modeId);
  return Math.pow(safeOf(m) / m.tiles, cleared);
}
function payoutFor(bet, modeId, cleared){
  return Math.floor(bet * multiplier(modeId, cleared));
}
function makeTraps(modeId, rng){
  var m = modeOf(modeId), floors = [];
  rng = rng || Math.random;
  for (var f=0; f<FLOORS; f++){
    var idx = [];
    for (var i=0;i<m.tiles;i++) idx.push(i);
    for (var j=idx.length-1;j>0;j--){ var k=Math.floor(rng()*(j+1)); var t=idx[j]; idx[j]=idx[k]; idx[k]=t; }
    floors.push(idx.slice(0, m.traps).sort(function(a,b){return a-b;}));
  }
  return floors;
}
function createRun(opts){
  opts = opts || {};
  var bet = opts.bet, modeId = opts.mode || 'normal';
  if (!(bet > 0)) throw new Error('bet must be positive');
  modeOf(modeId);
  return { bet:bet, mode:modeId, traps:makeTraps(modeId, opts.rng),
           cleared:0, picks:[], status:'climbing', payout:0 };
}
function pick(run, tile){
  if (!run || run.status !== 'climbing') throw new Error('run is not climbing');
  var m = modeOf(run.mode);
  if (!(tile >= 0 && tile < m.tiles)) throw new Error('tile out of range');
  var floor = run.cleared;
  run.picks.push(tile);
  if (run.traps[floor].indexOf(tile) !== -1){
    run.status = 'dead'; run.payout = 0;
    return { safe:false, floor:floor, cleared:run.cleared, payout:0, status:run.status };
  }
  run.cleared += 1;
  if (run.cleared >= FLOORS){
    run.status = 'topped';
    run.payout = payoutFor(run.bet, run.mode, FLOORS);
  }
  return { safe:true, floor:floor, cleared:run.cleared,
           multiplier:multiplier(run.mode, run.cleared),
           payout:run.status==='topped' ? run.payout : payoutFor(run.bet, run.mode, run.cleared),
           status:run.status };
}
function cashOut(run){
  if (!run || run.status !== 'climbing') throw new Error('nothing to cash out');
  if (run.cleared < 1) throw new Error('clear a floor before cashing out');
  run.status = 'cashed';
  run.payout = payoutFor(run.bet, run.mode, run.cleared);
  return run.payout;
}
var api = { FLOORS:FLOORS, HOUSE_FACTOR:HOUSE_FACTOR, MODES:MODES, modeOf:modeOf,
  safeOf:safeOf, multiplier:multiplier, survival:survival, payoutFor:payoutFor,
  makeTraps:makeTraps, createRun:createRun, pick:pick, cashOut:cashOut };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.TowerClimbState = api;
