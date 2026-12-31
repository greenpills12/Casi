'use strict';
/* Session wrapper: balance, bets, run lifecycle. Pure, testable. */
var S = (typeof module !== 'undefined' && module.exports)
  ? require('./state.js')
  : window.TowerClimbState;
var BETS = [10,20,30,50,100,200,500,1000];
function createSession(opts){
  opts = opts || {};
  return { balance: opts.balance != null ? opts.balance : 1000,
           betIndex: opts.betIndex != null ? opts.betIndex : 4,
           mode: opts.mode || 'normal', run:null, lastWin:0, rng:opts.rng || null };
}
function betOf(s){ return BETS[s.betIndex]; }
function setBet(s, dir){
  if (s.run && s.run.status === 'climbing') return betOf(s);
  s.betIndex = Math.max(0, Math.min(BETS.length-1, s.betIndex + dir));
  return betOf(s);
}
function setMode(s, mode){
  if (s.run && s.run.status === 'climbing') return s.mode;
  S.modeOf(mode); s.mode = mode; return s.mode;
}
function start(s){
  if (s.run && s.run.status === 'climbing') throw new Error('already climbing');
  var bet = betOf(s);
  if (s.balance < bet) throw new Error('insufficient balance');
  s.balance -= bet; s.lastWin = 0;
  s.run = S.createRun({ bet:bet, mode:s.mode, rng:s.rng || undefined });
  return s.run;
}
function pickTile(s, tile){
  if (!s.run) throw new Error('no run');
  var r = S.pick(s.run, tile);
  if (r.status === 'topped'){ s.balance += r.payout; s.lastWin = r.payout; }
  if (r.status === 'dead'){ s.lastWin = 0; }
  return r;
}
function cashOut(s){
  if (!s.run) throw new Error('no run');
  var pay = S.cashOut(s.run);
  s.balance += pay; s.lastWin = pay;
  return pay;
}
function refill(s, amount){
  amount = amount || 1000;
  if (s.balance < BETS[0]) s.balance += amount;
  return s.balance;
}
var api = { BETS:BETS, createSession:createSession, betOf:betOf, setBet:setBet,
  setMode:setMode, start:start, pickTile:pickTile, cashOut:cashOut, refill:refill };
if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.TowerClimbGame = api;
