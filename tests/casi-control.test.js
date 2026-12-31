const assert = require('assert');
// minimal localStorage shim
const store = {};
global.localStorage = { getItem:k=>k in store?store[k]:null, setItem:(k,v)=>{store[k]=String(v)}, removeItem:k=>delete store[k] };
global.location = { pathname:'/games/crash-rocket/' };
const C = require('../shared/casi-control.js');
let n=0; const ok=(c,m)=>{assert(c,m);n++};
// fair default: no distortion
ok(C.settings('crash-rocket').enabled===false,'off default');
ok(C.adjustPayout(100,50,'crash-rocket')===100,'fair payout untouched');
ok(C.shouldForceWin('crash-rocket')===null,'natural outcome');
// wallet
ok(C.wallet()===null,'wallet empty');
ok(C.initialBalance(1000)===1000 && C.wallet()===1000,'initial balance seeds wallet');
ok(C.addWallet(500)===1500,'load wallet');
ok(C.syncBalance(1234)===1234,'sync balance');
// generous preset
let db=C.loadDb(); db.global=Object.assign(C.defaults(),C.presets.generous); C.saveDb(db);
ok(C.adjustPayout(100,50,'crash-rocket')===125,'payout multiplier');
db=C.loadDb(); db.global.minWinFloor=200; db.global.maxWinCap=110; C.saveDb(db);
ok(C.adjustPayout(100,50,'crash-rocket')===110,'cap beats floor order documented');
// per-game override
db=C.loadDb(); db.games['limbo'].override=true; db.games['limbo'].enabled=true;
db.games['limbo'].payoutMultiplier=3; db.games['limbo'].maxWinCap=0; db.games['limbo'].minWinFloor=0; C.saveDb(db);
ok(C.adjustPayout(10,10,'limbo')===30,'per-game override');
ok(C.adjustPayout(100,50,'crash-rocket')===110,'global still applies elsewhere');
// win frequency extremes
db=C.loadDb(); db.global.winFrequency=100; C.saveDb(db);
ok(C.shouldForceWin('crash-rocket')===true,'100% win freq forces win');
db=C.loadDb(); db.global.winFrequency=0; C.saveDb(db);
ok(C.shouldForceWin('crash-rocket')===false,'0% win freq forces lose');
ok(C.biasProbability(0.5,'crash-rocket')===0,'bias probability');
// luck streak
db=C.loadDb(); db.global.winFrequency=null; db.global.luckStreak=3; C.saveDb(db);
C.recordRound('crash-rocket',50,0);C.recordRound('crash-rocket',50,0);C.recordRound('crash-rocket',50,0);
ok(C.shouldForceWin('crash-rocket')===true,'luck streak forces win after 3 losses');
// stats
db=C.loadDb(); const st=db.stats['crash-rocket'];
ok(st.rounds===3 && st.bet===150 && st.paid===0,'stats recorded');
C.recordRound('crash-rocket',50,125);
db=C.loadDb(); ok(db.stats['crash-rocket'].wins===1 && db.stats['crash-rocket'].sinceWin===0,'win resets streak');
ok(C.GAMES.length===40,'40 games in DB');
console.log('casi-control PASS',n,'assertions');
