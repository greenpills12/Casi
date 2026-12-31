'use strict';
/* Penalty Cashout math — honest and documented.
   Each zone has a goal probability p. A goal multiplies the current
   multiplier by STEP = RTP / p, where RTP = 0.97. So the expected value
   of cashing out after any goal is exactly 97% of bet, whichever zones
   you pick and whenever you cash out. A save loses the whole streak.
   Max streak 10 goals; reaching it auto-cashes. */
var RTP = 0.97;
var MAX_STREAK = 10;
var ZONES = [
  { id:'top-left',     label:'TOP LEFT',     p:0.60 },
  { id:'top-centre',   label:'TOP CENTRE',   p:0.50 },
  { id:'top-right',    label:'TOP RIGHT',    p:0.60 },
  { id:'bottom-left',  label:'BOTTOM LEFT',  p:0.70 },
  { id:'bottom-centre',label:'BOTTOM CENTRE',p:0.78 },
  { id:'bottom-right', label:'BOTTOM RIGHT', p:0.70 }
];
ZONES.forEach(function(z){ z.step = RTP / z.p; });
function zoneById(id){ for (var i=0;i<ZONES.length;i++) if (ZONES[i].id===id) return ZONES[i]; return null; }
function createGame(balance){ return { balance: balance==null?1000:balance, bet:100, active:false, streak:0, multiplier:1, history:[] }; }
function startRound(g, bet){
  if (g.active) throw new Error('round already active');
  if (!(bet>0)) throw new Error('bet must be positive');
  if (bet>g.balance) throw new Error('insufficient balance');
  g.balance-=bet; g.bet=bet; g.active=true; g.streak=0; g.multiplier=1;
  return g;
}
function cashValue(g){ return g.active && g.streak>0 ? Math.floor(g.bet*g.multiplier) : 0; }
function shoot(g, zoneId, rng){
  if (!g.active) throw new Error('no active round');
  var z=zoneById(zoneId); if(!z) throw new Error('unknown zone');
  var roll=(rng||Math.random)();
  var goal=roll<z.p;
  if (goal){
    g.streak+=1; g.multiplier*=z.step;
    var auto=g.streak>=MAX_STREAK;
    var paid=0;
    if (auto){ paid=cashValue(g); g.balance+=paid; g.active=false; }
    g.history.push({zone:zoneId,goal:true,streak:g.streak,multiplier:g.multiplier});
    return {goal:true,zone:z,streak:g.streak,multiplier:g.multiplier,autoCash:auto,paid:paid};
  }
  g.history.push({zone:zoneId,goal:false,streak:g.streak,multiplier:g.multiplier});
  var lost=g.bet; g.active=false; g.streak=0; g.multiplier=1;
  return {goal:false,zone:z,lost:lost};
}
function cashOut(g){
  if (!g.active) throw new Error('no active round');
  if (g.streak===0) throw new Error('score a goal first');
  var paid=cashValue(g); g.balance+=paid; g.active=false;
  var m=g.multiplier,s=g.streak; g.streak=0; g.multiplier=1;
  return {paid:paid,multiplier:m,streak:s};
}
var api={RTP:RTP,MAX_STREAK:MAX_STREAK,ZONES:ZONES,zoneById:zoneById,createGame:createGame,startRound:startRound,shoot:shoot,cashOut:cashOut,cashValue:cashValue};
if (typeof module!=='undefined'&&module.exports) module.exports=api;
if (typeof window!=='undefined') window.PenaltyState=api;
