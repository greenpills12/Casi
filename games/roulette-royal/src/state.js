'use strict';
/* Roulette Royal — European single-zero math. RTP 36/37 = 97.297% on every bet. */
var ORDER = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
var REDS = [1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
function isRed(n){ return REDS.indexOf(n) !== -1; }
function colorOf(n){ return n === 0 ? 'green' : (isRed(n) ? 'red' : 'black'); }
/* profit multiplier (stake returned separately on a win) */
function profitMult(key){
  if (/^n\d+$/.test(key)) return 35;
  if (/^(dozen|col)[123]$/.test(key)) return 2;
  return 1; /* red black even odd low high */
}
function betWins(key, n){
  if (/^n\d+$/.test(key)) return Number(key.slice(1)) === n;
  if (n === 0) return false;
  switch(key){
    case 'red': return isRed(n);
    case 'black': return !isRed(n);
    case 'even': return n % 2 === 0;
    case 'odd': return n % 2 === 1;
    case 'low': return n >= 1 && n <= 18;
    case 'high': return n >= 19 && n <= 36;
    case 'dozen1': return n <= 12;
    case 'dozen2': return n >= 13 && n <= 24;
    case 'dozen3': return n >= 25;
    case 'col1': return n % 3 === 1;
    case 'col2': return n % 3 === 2;
    case 'col3': return n % 3 === 0;
  }
  return false;
}
function totalBet(bets){ return Object.keys(bets).reduce(function(s,k){ return s + bets[k]; }, 0); }
/* returns total coins returned to player (stake + profit) for result n */
function settle(bets, n){
  var back = 0, detail = [];
  Object.keys(bets).forEach(function(k){
    var amt = bets[k]; if (!amt) return;
    if (betWins(k, n)) { var pay = amt * (profitMult(k) + 1); back += pay; detail.push({key:k, stake:amt, pay:pay}); }
  });
  return { back: back, detail: detail };
}
function spin(rng){ return Math.floor((rng || Math.random)() * 37); }
var api = { ORDER:ORDER, REDS:REDS, isRed:isRed, colorOf:colorOf, profitMult:profitMult,
  betWins:betWins, totalBet:totalBet, settle:settle, spin:spin, RTP: 36/37 };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.RouletteState = api;
