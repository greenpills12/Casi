'use strict';
/* Limbo math.
 * Result multiplier R = floor( (RTP / (1-U)) * 100 ) / 100, U uniform [0,1),
 * capped at 1000.00x. Before flooring/cap, P(R >= target) = RTP/target,
 * so gross payout bet*target has expected return RTP*bet at every target.
 * RTP = 0.97 (3% house edge). Flooring to cents shaves a tiny extra amount,
 * documented in math/model.json and help. */
var RTP = 0.97;
var HOUSE_EDGE = 0.03;
var MIN_TARGET = 1.01, MAX_TARGET = 100, MAX_RESULT = 1000;
var BETS = [10,20,50,100,200,500,1000];
function clampTarget(t){ t=Math.round(Number(t)*100)/100; if(!isFinite(t)) t=2; return Math.min(MAX_TARGET,Math.max(MIN_TARGET,t)); }
function winChance(target){ return RTP/clampTarget(target); }
function payoutFor(bet,target){ return Math.round(bet*clampTarget(target)*100)/100; }
function resultFromU(u){
  u=Math.min(0.999999999,Math.max(0,Number(u)||0));
  var r=Math.floor((RTP/(1-u))*100)/100;
  return Math.min(MAX_RESULT,Math.max(0.97,r));
}
function rollRound(opts){
  opts=opts||{};
  var bet=Number(opts.bet), target=clampTarget(opts.target);
  if(!(bet>0)) throw new Error('bet must be positive');
  var u=(typeof opts.u==='number')?opts.u:Math.random();
  var result=resultFromU(u);
  var win=result>=target;
  var payout=win?payoutFor(bet,target):0;
  return {bet:bet,target:target,result:result,win:win,payout:payout,
    profit:Math.round((payout-bet)*100)/100,winChance:winChance(target),u:u};
}
function createGame(opts){
  opts=opts||{};
  var state={balance:(typeof opts.balance==='number'?opts.balance:1000),
    betIndex:(typeof opts.betIndex==='number'?opts.betIndex:1),target:2,history:[],lastWin:0,rolls:0};
  function bet(){return BETS[state.betIndex];}
  return {
    state:state,bet:bet,
    setTarget:function(t){state.target=clampTarget(t);return state.target;},
    stepBet:function(d){state.betIndex=Math.min(BETS.length-1,Math.max(0,state.betIndex+d));return bet();},
    refill:function(n){state.balance=Math.round((state.balance+(n||1000))*100)/100;return state.balance;},
    roll:function(u){
      if(state.balance<bet()) throw new Error('insufficient balance');
      state.balance=Math.round((state.balance-bet())*100)/100;
      var r=rollRound({bet:bet(),target:state.target,u:u});
      state.balance=Math.round((state.balance+r.payout)*100)/100;
      state.lastWin=r.payout; state.rolls++;
      state.history.unshift(r); state.history=state.history.slice(0,12);
      return r;
    }
  };
}
var api={RTP:RTP,HOUSE_EDGE:HOUSE_EDGE,MIN_TARGET:MIN_TARGET,MAX_TARGET:MAX_TARGET,
 MAX_RESULT:MAX_RESULT,BETS:BETS,clampTarget:clampTarget,winChance:winChance,
 payoutFor:payoutFor,resultFromU:resultFromU,rollRound:rollRound,createGame:createGame};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.LimboState=api;
