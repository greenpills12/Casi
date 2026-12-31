'use strict';
const assert = require('assert');
const S = require('../src/state.js');
let n = 0; const ok = (c,m)=>{ assert(c,m); n++; };
const C = (rank,suit)=>({rank,suit:suit||'spades'});

ok(S.buildDeck().length===52,'52 cards');
ok(new Set(S.buildDeck().map(c=>c.rank+c.suit)).size===52,'unique');
ok(Math.abs(S.P_ANDAR-0.5150060024009602)<1e-12,'exact P(Andar)');
ok(Math.abs(S.RTP_ANDAR-0.9785)<0.001 && Math.abs(S.RTP_BAHAR-0.97)<0.001,'RTPs');
ok(S.betOf(S.createGame())===100,'default bet 100');
ok(S.sideStakeOf(S.createGame())===25,'side stake 25');

/* forced: joker 7, Andar gets 7 immediately -> first card match, Andar wins */
let g=S.createGame(5000); g.sideFirst=true; g.sideQuick=true;
let deck=[C(7,'hearts'),C(7,'spades')]; // pop: joker 7s, then 7h to Andar
let r=S.startRound(g,Math.random,deck);
ok(r.joker.rank===7 && g.balance===5000-150,'stake 100+25+25 deducted');
let d=S.dealNext(g);
ok(d.done && d.winner==='andar' && d.cards===1,'andar first-card match');
ok(g.win===190+400+88,'win 190 main + 400 first + 88 quick(87.5 rounded) got '+g.win);
ok(g.balance===4850+g.win,'balance credited');
ok(g.history[0]==='andar','history');

/* Bahar win on card 2, no side bets, bet Bahar */
g=S.createGame(5000); g.side='bahar';
deck=[C(9,'clubs'),C(3,'hearts'),C(9,'spades')]; // joker 9s, Andar 3h, Bahar 9c
S.startRound(g,Math.random,deck);
d=S.dealNext(g); ok(!d.done && d.side==='andar','first card to Andar');
d=S.dealNext(g); ok(d.done && d.winner==='bahar' && g.win===200,'bahar pays 2.00x');

/* losing side pays 0; quick side bet still pays within 5 */
g=S.createGame(5000); g.side='bahar'; g.sideQuick=true;
deck=[C(5,'diamonds'),C(5,'spades')]; // joker 5s, Andar 5d matches, main Bahar loses
S.startRound(g,Math.random,deck); S.dealNext(g);
ok(g.win===88,'quick side bet pays even when main loses, got '+g.win);

/* insufficient + refill */
g=S.createGame(5); ok(S.startRound(g).error==='insufficient','insufficient blocked');
ok(S.refill(g) && g.balance===5005,'refill');

/* simulation sanity: Andar frequency near exact */
let wins=0; const N=20000;
for(let i=0;i<N;i++){ const gg=S.createGame(100000); S.startRound(gg);
  let dd; do{ dd=S.dealNext(gg); }while(!dd.done); if(dd.winner==='andar') wins++; }
ok(Math.abs(wins/N - S.P_ANDAR) < 0.02,'sim Andar freq '+(wins/N).toFixed(3));
console.log('round PASS ('+n+' assertions)');
