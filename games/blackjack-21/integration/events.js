'use strict';
var EVENTS=['round-started','hand-settled','blackjack','insurance-taken','surrendered'];
function validateEvent(name,payload){ if(EVENTS.indexOf(name)===-1) throw new Error('unknown event: '+name);
  payload=payload||{}; if(name==='hand-settled'&&!(payload.credit>=0)) throw new Error('hand-settled needs credit >= 0'); return true; }
var api={EVENTS:EVENTS,validateEvent:validateEvent};
if(typeof module!=='undefined'&&module.exports) module.exports=api;
if(typeof window!=='undefined') window.GamePackageEvents=api;
