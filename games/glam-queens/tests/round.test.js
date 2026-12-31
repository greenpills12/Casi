'use strict';
const assert=require('assert');const S=require('../src/state.js');
let n=0;const ok=(c,m)=>{assert(c,m);n++};
// 3 queens middle line, bet20 -> 3*20=60 (other lines may add)
let g=S.createGame(1000);
let grid=[['nail','queen','shades'],['ring','queen','nail'],['shades','queen','ring'],['nail','shades','ring'],['ring','nail','shades']];
let r=S.playSpin(g,Math.random,grid);
ok(r.totalWin>=60,'3 queens pays >=60 got '+r.totalWin);
ok(g.balance===1000-20+r.totalWin,'balance reconciles');
// wild substitutes, not for scatter
g=S.createGame(1000);
grid=[['nail','wild','shades'],['ring','queen','nail'],['shades','queen','ring'],['nail','shades','ring'],['ring','nail','shades']];
r=S.playSpin(g,Math.random,grid);
ok(r.totalWin>=60,'wild substitutes for queen got '+r.totalWin);
// scatter 3 -> 10 FS + 2x pay
g=S.createGame(1000);
grid=[['scatter','nail','shades'],['ring','nail','shades'],['shades','scatter','ring'],['nail','shades','ring'],['ring','nail','scatter']];
r=S.playSpin(g,Math.random,grid);
ok(r.scatterCount===3&&r.freeSpinsAwarded===10,'3 scatters award 10 FS');
ok(g.freeSpinsLeft===10&&g.fsMultiplier===1,'FS state set');
ok(r.scatterWin===40,'scatter pays 2x bet');
// ladder: winning FS raises multiplier
const winGrid=[['nail','queen','shades'],['ring','queen','nail'],['shades','queen','ring'],['nail','shades','ring'],['ring','nail','shades']];
const base=S.evaluate(winGrid,20).totalWin;
r=S.playSpin(g,Math.random,winGrid);
ok(r.inFreeSpins&&r.totalWin===base&&g.fsMultiplier===2,'ladder up');
r=S.playSpin(g,Math.random,winGrid);
ok(r.totalWin===base*2&&g.fsMultiplier===3,'x2 applied');
ok(g.freeSpinsLeft===8,'FS count down');
// retrigger
grid=[['scatter','nail','shades'],['ring','nail','shades'],['shades','scatter','ring'],['nail','shades','ring'],['ring','nail','scatter']];
r=S.playSpin(g,Math.random,grid);
ok(r.inFreeSpins&&g.freeSpinsLeft===8-1+10,'retrigger +10 got '+g.freeSpinsLeft);
// expanding wild reel3 in FS only
const seq=[0.001,0.5,0.5,0.5,0.5,0.5,0.001,0.5,0.5,0.5,0.5,0.5,0.5,0.5,0.5];
let i=0;const stub=()=>seq[i++%seq.length];
ok(S.drawGrid(stub,true)[2].every(s=>s==='wild'),'reel3 expands in FS');
i=0;ok(!S.drawGrid(stub,false)[2].every(s=>s==='wild'),'no expansion base');
// insufficient
g=S.createGame(5);r=S.playSpin(g,Math.random);
ok(r.error==='insufficient'&&g.balance===5,'insufficient refused');
// bets range/default
ok(S.BETS[0]===10&&S.BETS[S.BETS.length-1]===500&&S.createGame().betIndex===1&&S.BETS[1]===20,'bets 10-500 default 20');
ok(S.LINES.length===20,'20 paylines');
console.log('round.test.js PASS ('+n+' assertions)');
