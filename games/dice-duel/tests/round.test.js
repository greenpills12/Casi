'use strict';
const assert=require('assert'); const S=require('../src/state.js');
let n=0; const ok=(c,m)=>{assert(c,m);n++;};
// roll range / steps
ok(S.rollFromU(0)===0.01,'min roll 0.01');
ok(S.rollFromU(0.999999999)===100,'max roll 100.00');
ok(S.rollFromU(0.5)===50.01,'u .5 -> 50.01, got '+S.rollFromU(0.5));
// win chance both directions
ok(S.winChancePercent(50,'under')===50&&S.winChancePercent(50,'over')===50,'50/50');
ok(S.winChancePercent(25,'under')===25&&S.winChancePercent(75,'over')===25,'25% both ways');
ok(S.winChancePercent(95,'under')===95&&S.winChancePercent(95,'over')===5,'95/5');
ok(S.winChancePercent(5,'under')===5&&S.winChancePercent(5,'over')===95,'5/95');
// multiplier = 98/chance
ok(S.multiplierFor(50,'under')===1.96,'50% -> 1.96x');
ok(S.multiplierFor(25,'under')===3.92,'25% -> 3.92x');
ok(S.multiplierFor(95,'over')===19.6,'5% -> 19.6x');
ok(S.multiplierFor(10,'under')===9.8,'10% -> 9.8x');
ok(Math.abs(S.multiplierFor(95,'under')-1.0315)<1e-9,'95% -> 1.0315x floored');
// payout
ok(S.payoutFor(20,50,'under')===39.2,'payout 20@50=39.20');
ok(S.payoutFor(100,95,'over')===1960,'payout 100@5%=1960');
// win boundaries exact
ok(S.isWin(50,50,'under')===true,'roll == target wins UNDER');
ok(S.isWin(50.01,50,'under')===false,'just over target loses UNDER');
ok(S.isWin(50,50,'over')===false,'roll == target loses OVER');
ok(S.isWin(50.01,50,'over')===true,'just over target wins OVER');
// exact enumeration: chance counts over all 10000 rolls
[[50,'under'],[25,'under'],[75,'over'],[95,'over'],[5,'under']].forEach(([t,d])=>{
  let wins=0; for(let i=1;i<=10000;i++) if(S.isWin(i/100,t,d)) wins++;
  ok(wins===S.winChancePercent(t,d)*100,'exact count '+t+' '+d+': '+wins);
  const ev=wins/10000*S.multiplierFor(t,d);
  ok(ev>0.979&&ev<=0.9800001,'EV ~98% '+t+' '+d+': '+ev);
});
// round win/lose
let r=S.rollRound({bet:20,target:50,dir:'under',u:0.42});
ok(r.roll===42.01&&r.win&&r.payout===39.2&&r.profit===19.2,'win round '+JSON.stringify(r));
r=S.rollRound({bet:20,target:50,dir:'over',u:0.42});
ok(!r.win&&r.payout===0&&r.profit===-20,'lose round');
// clamp + dir norm
ok(S.clampTarget(1)===5&&S.clampTarget(200)===95&&S.clampTarget(50.6)===51,'clamp');
ok(S.normDir('over')==='over'&&S.normDir('junk')==='under','dir norm');
// game flow
const g=S.createGame({balance:1000,betIndex:1}); g.setTarget(50); g.setDir('under');
const rr=g.roll(0.42);
ok(g.state.balance===1000-20+rr.payout,'balance reconciles');
ok(g.state.history.length===1&&g.state.rolls===1,'history/rolls');
assert.throws(()=>S.createGame({balance:5,betIndex:1}).roll(0.5),/insufficient/); n++;
// seeded RTP simulation several slider positions
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
[[50,'under'],[25,'under'],[75,'over'],[10,'under'],[90,'over']].forEach(([t,d])=>{
  const rnd=mulberry(7);let ret=0;const N=300000;
  for(let i=0;i<N;i++)ret+=S.rollRound({bet:1,target:t,dir:d,u:rnd()}).payout;
  const rtp=ret/N;console.log('target',t,d,'sim RTP',(rtp*100).toFixed(2)+'%');
  ok(rtp>0.965&&rtp<0.995,'RTP near 98% '+t+' '+d+': '+rtp);
});
console.log('round PASS',n,'assertions');
