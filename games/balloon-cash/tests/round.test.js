const assert=require('assert');const B=require('../src/state.js');
assert(Math.abs(B.POP-0.11818)<0.0001,'pop prob');
assert(Math.abs(B.STEP*B.SURVIVAL-0.97)<1e-9,'RTP factor');
let s=B.createState(1000);assert(B.start(s,100).ok);assert.strictEqual(s.balance,900);
let r=B.pump(s,()=>0.99);assert(!r.popped&&s.pumps===1);assert(Math.abs(s.multiplier-1.10)<1e-9);
r=B.pump(s,()=>0.99);assert(Math.abs(s.multiplier-1.21)<1e-9);
r=B.cashOut(s);assert.strictEqual(r.win,121);assert.strictEqual(s.balance,1021);
s=B.createState(500);B.start(s,100);r=B.pump(s,()=>0.01);assert(r.popped&&!s.active&&s.balance===400);
s=B.createState(50);assert(!B.start(s,100).ok,'insufficient');
s=B.createState(1000);B.start(s,10);for(let i=0;i<60&&s.active;i++)B.pump(s,()=>0.999);
assert(!s.active&&s.lastWin===1000,'cap 100x auto cash');
// RTP simulation: cash after 5 pumps
let rng=42;const rand=()=>{rng=(rng*1103515245+12345)%2147483648;return rng/2147483648;};
let wagered=0,returned=0;for(let n=0;n<200000;n++){let st=B.createState(100000);B.start(st,100);wagered+=100;
  for(let p=0;p<5&&st.active;p++)B.pump(st,rand);if(st.active)B.cashOut(st);returned+=st.lastWin;}
const rtp=returned/wagered;assert(rtp>0.93&&rtp<1.01,'sim RTP '+rtp);
console.log('round PASS rtp',rtp.toFixed(4));
