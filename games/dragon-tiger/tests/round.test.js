'use strict';
const assert=require('assert');const S=require('../src/state.js');let n=0;const ok=(c,m)=>{assert(c,m);n++};
ok(S.outcome({rank:13},{rank:1})==='dragon','K beats A (ace low)');
ok(S.outcome({rank:1},{rank:13})==='tiger','tiger K wins');
ok(S.outcome({rank:7},{rank:7})==='tie','equal tie');
let s=S.settle({dragon:100,tie:0,tiger:0},'dragon');ok(s.total===200,'dragon 1:1 return 200');
s=S.settle({dragon:100,tie:0,tiger:50},'tie');ok(s.total===75,'tie loses half dragon/tiger');
s=S.settle({dragon:0,tie:100,tiger:0},'tie');ok(s.total===1200,'tie 11:1 return 1200');
s=S.settle({dragon:100,tie:100,tiger:100},'tiger');ok(s.total===200&&s.staked===300,'mixed settle');
ok(Math.abs(S.ODDS.rtpDragon-0.961538)<1e-6,'dragon RTP 96.15');
ok(Math.abs(S.ODDS.rtpTie-12/13)<1e-9,'tie RTP 92.31');
ok(Math.abs(S.ODDS.pDragon+S.ODDS.pTiger+S.ODDS.pTie-1)<1e-9,'probs sum 1');
// seeded sim
let seed=42;const rng=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
let ret=0,ties=0;const N=200000;
for(let i=0;i<N;i++){const r=S.playRound({dragon:100,tie:0,tiger:0},rng);ret+=r.totalReturn;if(r.result==='tie')ties++;}
const rtp=ret/(N*100);ok(rtp>0.94&&rtp<0.985,'sim RTP '+rtp.toFixed(4));
ok(ties/N>0.065&&ties/N<0.09,'sim tie freq '+(ties/N).toFixed(4));
const c=S.drawCard(()=>0);ok(c.rank===1&&c.label==='A','draw A');
const c2=S.drawCard(()=>0.999);ok(c2.rank===13&&c2.label==='K','draw K');
console.log('round PASS',n,'assertions, sim RTP',rtp.toFixed(4));
