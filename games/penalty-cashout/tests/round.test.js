'use strict';
const assert=require('assert');const S=require('../src/state.js');
let n=0;const ok=(c,m)=>{assert(c,m);n++;};
// step math
S.ZONES.forEach(z=>ok(Math.abs(z.p*z.step-0.97)<1e-12,'EV step '+z.id));
ok(S.ZONES.length===6,'6 zones');
let g=S.createGame(1000);S.startRound(g,100);ok(g.balance===900,'bet deducted');
let r=S.shoot(g,'top-centre',()=>0.1);ok(r.goal&&r.streak===1,'goal');
ok(Math.abs(g.multiplier-1.94)<1e-9,'mult 1.94');
ok(S.cashValue(g)===194,'cash value floor');
r=S.shoot(g,'bottom-centre',()=>0.5);ok(r.goal&&r.streak===2,'goal2');
let c=S.cashOut(g);ok(c.paid===Math.floor(100*1.94*(0.97/0.78)),'cashout paid');
ok(g.balance===900+c.paid,'balance credited');
// save loses
S.startRound(g,100);S.shoot(g,'top-left',()=>0);r=S.shoot(g,'top-left',()=>0.99);
ok(!r.goal&&!g.active&&g.streak===0,'save loses streak');
// boundary: roll == p is save
S.startRound(g,50);r=S.shoot(g,'top-centre',()=>0.5);ok(!r.goal,'roll==p saved');
// errors
assert.throws(()=>S.cashOut(g));n++;
let g2=S.createGame(10);assert.throws(()=>S.startRound(g2,100));n++;
S.startRound(g2,10);assert.throws(()=>S.cashOut(g2));n++;
assert.throws(()=>S.shoot(g2,'nope',()=>0));n++;
// auto cash at 10
let g3=S.createGame(10000);S.startRound(g3,100);
for(let i=0;i<10;i++)r=S.shoot(g3,'bottom-centre',()=>0);
ok(r.autoCash&&!g3.active&&r.paid>0,'auto cash 10');
// Monte Carlo RTP: always top-left, cash after 3 goals
let seed=42;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648;};
let wagered=0,returned=0;
for(let i=0;i<200000;i++){let gg=S.createGame(100000);S.startRound(gg,100);wagered+=100;
 let alive=true;for(let s=0;s<3&&alive;s++){let rr=S.shoot(gg,'top-left',rnd);if(!rr.goal)alive=false;}
 if(alive)returned+=S.cashOut(gg).paid;}
let rtp=returned/wagered;ok(rtp>0.94&&rtp<1.0,'MC RTP ~0.97 got '+rtp.toFixed(4));
console.log('round PASS ('+n+' assertions) MC RTP '+rtp.toFixed(4));
