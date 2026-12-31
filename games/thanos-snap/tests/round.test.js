const assert=require('assert');const S=require('../src/state.js');
let n=0;const ok=(c,m)=>{assert(c,m);n++;};
ok(S.LINES.length===20&&S.LINE_COUNT===20,'20 paylines');
ok(new Set(S.LINES.map(l=>l.join(','))).size===20,'paylines unique');
ok(S.GEMS.length===6,'6 gems');
ok(S.SYMBOLS.length===12,'12 symbols');
ok(S.BETS[0]===50&&S.BETS[S.BETS.length-1]===1000,'bets 50-1000');
ok(S.COLLECT_CHANCE===0.05&&S.SNAP_MULT===10,'collect 5%, snap 10x');
// losing-ish grid no gems
const PLAIN=[['star','planet','crown'],['planet','crown','star'],['crown','star','planet'],['star','crown','planet'],['planet','star','crown']];
let g=S.createGame(5000);ok(S.BETS[g.betIndex]===100,'default bet 100');
let r=S.playSpin(g,Math.random,{forcedGrid:PLAIN});
ok(r.newGems.length===0&&!r.snap,'no gems no collection');
ok(g.balance===5000-100+r.totalWin,'balance reconciles');
// gem collect with forced roll success
const GEMGRID=[['gem-purple','planet','star'],['planet','crown','star'],['crown','star','planet'],['star','crown','planet'],['planet','star','crown']];
g=S.createGame(5000);r=S.playSpin(g,Math.random,{forcedGrid:GEMGRID,collectRolls:[0.01]});
ok(r.newGems.join()==='gem-purple'&&g.collected.length===1,'purple collected on 1% roll');
// failed roll
g=S.createGame(5000);r=S.playSpin(g,Math.random,{forcedGrid:GEMGRID,collectRolls:[0.5]});
ok(r.newGems.length===0&&g.collected.length===0,'no collect on failed roll');
// duplicate pays 1% bet per symbol: 2 purple, already collected -> 2 coins at bet100
const DUP=[['gem-purple','planet','star'],['planet','gem-purple','star'],['crown','star','planet'],['star','crown','planet'],['planet','star','crown']];
g=S.createGame(5000,['gem-purple']);r=S.playSpin(g,Math.random,{forcedGrid:DUP});
ok(r.duplicateCount===2&&r.duplicateWin===2,'duplicate gems pay 1% each');
// snap: 5 collected + collect 6th -> prize 1000, resets
g=S.createGame(5000,S.GEMS.slice(0,5));
const LAST=[['gem-yellow','planet','star'],['planet','crown','star'],['crown','star','planet'],['star','crown','planet'],['planet','star','crown']];
r=S.playSpin(g,Math.random,{forcedGrid:LAST,collectRolls:[0]});
ok(r.snap&&r.snap.prize===1000,'snap top prize 10x bet = 1000');
ok(g.collected.length===0&&g.snaps===1,'collection resets after snap');
ok(r.totalWin>=1000,'snap included in total win');
// scatter free spins, no collection in FS
const SC=[['scatter','planet','star'],['planet','scatter','star'],['crown','star','scatter'],['star','crown','planet'],['planet','star','crown']];
g=S.createGame(5000);r=S.playSpin(g,Math.random,{forcedGrid:SC,collectRolls:[0,0,0,0,0,0]});
ok(r.scatterCount===3&&r.freeSpinsAwarded===10&&r.scatterWin===200,'3 scatter = 2x + 10 FS');
const balBefore=g.balance;
r=S.playSpin(g,Math.random,{forcedGrid:GEMGRID,collectRolls:[0]});
ok(r.wasFree&&r.newGems.length===0,'no collection in free spins');
ok(g.balance===balBefore+r.totalWin,'free spin costs nothing');
// wild substitutes: wild+red+red middle line = 3 reds 5 x linebet5 =25
const WILD=[['planet','wild','star'],['crown','gem-red','planet'],['star','gem-red','crown'],['planet','star','crown'],['crown','planet','star']];
g=S.createGame(5000);r=S.playSpin(g,Math.random,{forcedGrid:WILD,collectRolls:[0.9]});
ok(r.wins.some(w=>w.symbol==='gem-red'&&w.count===3&&w.amount===25),'wild substitutes');
// insufficient balance throws
g=S.createGame(10);assert.throws(()=>S.playSpin(g,Math.random,{forcedGrid:PLAIN}));n++;
console.log('round PASS',n,'assertions');
