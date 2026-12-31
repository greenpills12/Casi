'use strict';
/* Dice Duel math (classic dice).
 * Roll R is uniform over 0.01..100.00 in 0.01 steps (10000 equally likely values).
 * Player picks target T (5..95) and direction:
 *   UNDER: win if R <= T        -> win chance = T%
 *   OVER:  win if R >  T        -> win chance = (100-T)%
 * Gross multiplier M = 98 / winChancePercent, floored to 4 decimals.
 * Expected return = chance * M = 98% of bet at every slider position
 * (2% house edge), minus a negligible flooring shave. RTP 98%. */
var RTP = 0.98;
var HOUSE_EDGE = 0.02;
var MIN_TARGET = 5, MAX_TARGET = 95;
var BETS = [10,20,50,100,200,500,1000];
function clampTarget(t){ t=Math.round(Number(t)); if(!isFinite(t)) t=50; return Math.min(MAX_TARGET,Math.max(MIN_TARGET,t)); }
function normDir(d){ return d==='over' ? 'over' : 'under'; }
function winChancePercent(target,dir){ target=clampTarget(target); return normDir(dir)==='under' ? target : 100-target; }
function multiplierFor(target,dir){
  var chance=winChancePercent(target,dir);
  return Math.floor((98/chance)*10000)/10000;
}
function payoutFor(bet,target,dir){ return Math.round(bet*multiplierFor(target,dir)*100)/100; }
function rollFromU(u){
  u=Math.min(0.999999999,Math.max(0,Number(u)||0));
  return (Math.floor(u*10000)+1)/100; /* 0.01 .. 100.00 */
}
function isWin(roll,target,dir){
  target=clampTarget(target);
  return normDir(dir)==='under' ? roll<=target : roll>target;
}
function rollRound(opts){
  opts=opts||{};
  var bet=Number(opts.bet), target=clampTarget(opts.target), dir=normDir(opts.dir);
  if(!(bet>0)) throw new Error('bet must be positive');
  var u=(typeof opts.u==='number')?opts.u:Math.random();
  var roll=rollFromU(u);
  var win=isWin(roll,target,dir);
  var payout=win?payoutFor(bet,target,dir):0;
  return {bet:bet,target:target,dir:dir,roll:roll,win:win,payout:payout,
    profit:Math.round((payout-bet)*100)/100,
    chance:winChancePercent(target,dir),multiplier:multiplierFor(target,dir),u:u};
}
function createGame(opts){
  opts=opts||{};
  var state={balance:(typeof opts.balance==='number'?opts.balance:1000),
    betIndex:(typeof opts.betIndex==='number'?opts.betIndex:1),
    target:50,dir:'under',history:[],lastWin:0,rolls:0};
  function bet(){return BETS[state.betIndex];}
  return {
    state:state,bet:bet,
    setTarget:function(t){state.target=clampTarget(t);return state.target;},
    setDir:function(d){state.dir=normDir(d);return state.dir;},
    stepBet:function(d){state.betIndex=Math.min(BETS.length-1,Math.max(0,state.betIndex+d));return bet();},
    refill:function(n){state.balance=Math.round((state.balance+(n||1000))*100)/100;return state.balance;},
    roll:function(u){
      if(state.balance<bet()) throw new Error('insufficient balance');
      state.balance=Math.round((state.balance-bet())*100)/100;
      var r=rollRound({bet:bet(),target:state.target,dir:state.dir,u:u});
      state.balance=Math.round((state.balance+r.payout)*100)/100;
      state.lastWin=r.payout; state.rolls++;
      state.history.unshift(r); state.history=state.history.slice(0,12);
      return r;
    }
  };
}
var api={RTP:RTP,HOUSE_EDGE:HOUSE_EDGE,MIN_TARGET:MIN_TARGET,MAX_TARGET:MAX_TARGET,BETS:BETS,
 clampTarget:clampTarget,normDir:normDir,winChancePercent:winChancePercent,
 multiplierFor:multiplierFor,payoutFor:payoutFor,rollFromU:rollFromU,isWin:isWin,
 rollRound:rollRound,createGame:createGame};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.DiceDuelState=api;
