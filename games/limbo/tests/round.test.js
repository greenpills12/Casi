'use strict';
const assert=require('assert'); const S=require('../src/state.js');
let n=0; const ok=(c,m)=>{assert(c,m);n++;};
// formula bounds
ok(S.resultFromU(0)===0.97,'min result 0.97');
ok(S.resultFromU(0.999999999)===1000,'cap 1000');
ok(Math.abs(S.resultFromU(0.515)-2.00)<0.011,'u .515 -> ~2.00, got '+S.resultFromU(0.515));
// win chance
ok(Math.abs(S.winChance(2)-0.485)<1e-9,'2x chance 48.5%');
ok(Math.abs(S.winChance(10)-0.097)<1e-9,'10x chance 9.7%');
ok(Math.abs(S.winChance(1.5)-0.97/1.5)<1e-9,'1.5x chance');
// payout
ok(S.payoutFor(20,2)===40,'payout 20@2=40');
ok(S.payoutFor(50,1.5)===75,'payout 50@1.5=75');
// win/lose boundary: result exactly target wins
let r=S.rollRound({bet:20,target:2,u:0.515}); ok(r.result>=2&&r.win&&r.payout===40,'boundary win '+JSON.stringify(r));
r=S.rollRound({bet:20,target:2,u:0.1}); ok(!r.win&&r.payout===0&&r.profit===-20,'lose');
// target clamp
ok(S.clampTarget(0.5)===1.01&&S.clampTarget(999)===100,'clamp');
// game balance flow
const g=S.createGame({balance:1000,betIndex:1}); g.setTarget(2);
const before=g.state.balance; const rr=g.roll(0.515);
ok(g.state.balance===before-20+rr.payout,'balance reconciles');
ok(g.state.history.length===1,'history');
assert.throws(()=>S.createGame({balance:5,betIndex:1}).roll(0.5),/insufficient/); n++;
// seeded RTP simulation at several targets
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
[1.5,2,5,10].forEach(t=>{const rnd=mulberry(42);let ret=0;const N=300000;
 for(let i=0;i<N;i++){const x=S.rollRound({bet:1,target:t,u:rnd()});ret+=x.payout;}
 const rtp=ret/N; console.log('target',t,'sim RTP',(rtp*100).toFixed(2)+'%');
 ok(rtp>0.955&&rtp<0.985,'RTP near 97% at '+t+': '+rtp);});
console.log('round PASS',n,'assertions');
