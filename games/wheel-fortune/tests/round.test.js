const assert=require('assert');const S=require('../src/state.js');
let n=0;const ok=(c,m)=>{assert(c,m);n++};
ok(Math.abs(S.probSum()-1)<1e-12,'probabilities sum to 1');
ok(Math.abs(S.rtp()-0.94)<1e-12,'exact RTP 94%: '+S.rtp());
ok(S.SEGMENTS.length===20,'20 segments');
ok(S.SEGMENTS.reduce((a,s)=>a+s.prob,0).toFixed(12)==='1.000000000000','segment probs sum 1');
S.CATS.forEach(c=>ok(S.SEGMENTS.filter(s=>s.mult===c.mult).length===c.count,'count '+c.label));
ok(S.payout(50,S.SEGMENTS.findIndex(s=>s.jackpot))===5000,'jackpot pays 100x');
ok(S.payout(50,S.SEGMENTS.findIndex(s=>s.mult===0))===0,'zero pays 0');
ok(S.pick(()=>0)===0,'rng 0 picks first');
ok(S.SEGMENTS[S.pick(()=>0.9995)].jackpot,'rng near 1 picks jackpot');
// seeded simulation RTP sanity
let seed=42;const rng=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
let ret=0;const N=400000;for(let i=0;i<N;i++)ret+=S.SEGMENTS[S.pick(rng)].mult;
const sim=ret/N;ok(sim>0.90&&sim<0.98,'sim RTP '+sim.toFixed(4));
console.log('round PASS',n,'assertions, exact RTP',(S.rtp()*100)+'% sim',(sim*100).toFixed(2)+'%');
