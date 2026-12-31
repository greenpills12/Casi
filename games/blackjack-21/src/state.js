'use strict';
/* Blackjack 21 — pure logic. 6-deck shoe, dealer stands on all 17s (S17),
   blackjack pays 3:2, double any first two cards (incl. after split),
   split pairs up to 4 hands, split aces get one card, late surrender,
   insurance pays 2:1. */
var RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
var SUITS = ['♠','♥','♦','♣'];
function cardValue(rank){ if(rank==='A') return 11; if(['K','Q','J'].indexOf(rank)>=0) return 10; return parseInt(rank,10); }
function createShoe(decks, rng){
  decks = decks || 6; rng = rng || Math.random;
  var shoe = [];
  for(var d=0; d<decks; d++) for(var s=0;s<4;s++) for(var r=0;r<13;r++)
    shoe.push({rank:RANKS[r], suit:SUITS[s], red:(s===1||s===2)});
  for(var i=shoe.length-1;i>0;i--){ var j=Math.floor(rng()*(i+1)); var t=shoe[i]; shoe[i]=shoe[j]; shoe[j]=t; }
  return shoe;
}
function handValue(cards){
  var total=0, aces=0;
  cards.forEach(function(c){ total+=cardValue(c.rank); if(c.rank==='A') aces++; });
  var soft=false;
  while(total>21 && aces>0){ total-=10; aces--; }
  soft = aces>0 && total<=21;
  return {total:total, soft:soft, bust:total>21};
}
function isBlackjack(cards){ return cards.length===2 && handValue(cards).total===21; }
function dealerShouldHit(cards){ var v=handValue(cards); return v.total<17; } /* stands soft 17 */
function canSplit(cards){ return cards.length===2 && cards[0].rank===cards[1].rank; }
/* Settle one finished player hand. Returns credit returned to balance
   (stake included): win 2x, blackjack 2.5x, push 1x, surrender 0.5x, lose 0. */
function settleHand(player, dealer, bet, opts){
  opts = opts || {};
  if(opts.surrendered) return {outcome:'surrender', credit:bet/2};
  var p=handValue(player), d=handValue(dealer);
  var pBJ = !opts.fromSplit && isBlackjack(player);
  var dBJ = isBlackjack(dealer);
  if(pBJ && dBJ) return {outcome:'push', credit:bet};
  if(pBJ) return {outcome:'blackjack', credit:bet*2.5};
  if(dBJ) return {outcome:'dealer-blackjack', credit:0};
  if(p.bust) return {outcome:'bust', credit:0};
  if(d.bust) return {outcome:'dealer-bust', credit:bet*2};
  if(p.total>d.total) return {outcome:'win', credit:bet*2};
  if(p.total<d.total) return {outcome:'lose', credit:0};
  return {outcome:'push', credit:bet};
}
function insuranceCredit(dealer, insuranceBet){
  return isBlackjack(dealer) ? insuranceBet*3 : 0; /* 2:1 profit + stake back */
}
var api={RANKS:RANKS,SUITS:SUITS,cardValue:cardValue,createShoe:createShoe,handValue:handValue,
  isBlackjack:isBlackjack,dealerShouldHit:dealerShouldHit,canSplit:canSplit,
  settleHand:settleHand,insuranceCredit:insuranceCredit};
if(typeof module!=='undefined'&&module.exports) module.exports=api;
if(typeof window!=='undefined') window.BlackjackState=api;
