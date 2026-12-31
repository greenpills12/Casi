'use strict';
/* Andar Bahar — pure logic.
   Joker card is revealed, then cards are dealt alternately starting with
   ANDAR (first card always to Andar) until a card matches the joker rank.
   That side wins. 3 matching-rank cards remain in the 51-card deck.
   Exact probabilities (first target position among 51, 3 targets):
     P(Andar) = 0.515006..., P(Bahar) = 0.484994...
   Payouts (total return incl. stake): Andar 1.90x, Bahar 2.00x.
   RTP: Andar 97.85%, Bahar 97.00%.
   Side bets (stake = 25% of main bet, rounded):
     First Card Match: first dealt card matches joker rank, p=3/51, pays 16x total, RTP 94.12%.
     Quick Match: match within first 5 dealt cards, p=0.271068, pays 3.5x total, RTP 94.87%.
*/
const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const SUITS = ['spades','hearts','diamonds','clubs'];
const P_ANDAR = 0.5150060024009602;
const P_BAHAR = 1 - P_ANDAR;
const PAY = { andar: 1.90, bahar: 2.00, first: 16, quick: 3.5 };
const BETS = [10,20,50,100,200,500,1000];

function buildDeck(){ const d=[]; for(const s of SUITS) for(let r=1;r<=13;r++) d.push({rank:r,suit:s}); return d; }
function shuffle(deck, rng){ rng=rng||Math.random; const d=deck.slice();
  for(let i=d.length-1;i>0;i--){ const j=Math.floor(rng()*(i+1)); [d[i],d[j]]=[d[j],d[i]]; } return d; }
function createGame(balance){ return { balance: balance==null?5000:balance, betIndex:3, side:'andar',
  sideFirst:false, sideQuick:false, phase:'betting', joker:null, dealt:[], winner:null,
  win:0, history:[], lastSideStake:0 }; }
function betOf(g){ return BETS[g.betIndex]; }
function sideStakeOf(g){ return Math.max(1, Math.round(betOf(g)*0.25)); }
function totalStakeOf(g){ return betOf(g) + (g.sideFirst?sideStakeOf(g):0) + (g.sideQuick?sideStakeOf(g):0); }

/* Start a round. Optional forcedDeck: array where pop() draws next card;
   first pop = joker, then alternating Andar, Bahar, Andar... */
function startRound(g, rng, forcedDeck){
  if(g.phase==='dealing') return {error:'dealing'};
  const stake = totalStakeOf(g);
  if(g.balance < stake) return {error:'insufficient'};
  g.balance -= stake;
  g.lastSideStake = sideStakeOf(g);
  g.deck = forcedDeck ? forcedDeck.slice() : shuffle(buildDeck(), rng);
  g.joker = g.deck.pop();
  g.dealt = []; g.winner = null; g.win = 0; g.phase = 'dealing';
  g.roundSide = g.side; g.roundBet = betOf(g);
  g.roundFirst = g.sideFirst; g.roundQuick = g.sideQuick;
  return {joker:g.joker, stake};
}
/* Deal one card. Returns {card, side, match, done, win} */
function dealNext(g){
  if(g.phase!=='dealing') return {error:'not-dealing'};
  const card = g.deck.pop();
  const side = g.dealt.length % 2 === 0 ? 'andar' : 'bahar'; // first card to Andar
  const entry = {card, side, match: card.rank === g.joker.rank};
  g.dealt.push(entry);
  if(!entry.match) return {card, side, match:false, done:false};
  g.winner = side; g.phase = 'done';
  let win = 0;
  if(g.roundSide === side) win += Math.round(g.roundBet * PAY[side]);
  if(g.roundFirst && g.dealt.length === 1) win += Math.round(g.lastSideStake * PAY.first);
  if(g.roundQuick && g.dealt.length <= 5) win += Math.round(g.lastSideStake * PAY.quick);
  g.win = win; g.balance += win;
  g.history.unshift(side); g.history = g.history.slice(0,14);
  return {card, side, match:true, done:true, win, winner:side, cards:g.dealt.length};
}
function refill(g){ if(g.balance < BETS[0]){ g.balance += 5000; return true; } return false; }

const api = { RANKS, SUITS, P_ANDAR, P_BAHAR, PAY, BETS, buildDeck, shuffle, createGame,
  betOf, sideStakeOf, totalStakeOf, startRound, dealNext, refill,
  RTP_ANDAR: P_ANDAR*PAY.andar, RTP_BAHAR: P_BAHAR*PAY.bahar };
if(typeof module!=='undefined' && module.exports) module.exports = api;
if(typeof window!=='undefined') window.AndarBaharState = api;
