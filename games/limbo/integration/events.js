'use strict';
var EVENTS=['roll-started','roll-settled','target-changed','refilled'];
function validateEvent(name,payload){if(EVENTS.indexOf(name)===-1)throw new Error('unknown event: '+name);payload=payload||{};
 if(name==='roll-settled'&&!(payload.result>=0))throw new Error('roll-settled needs result');
 if(name==='target-changed'&&!(payload.target>=1.01))throw new Error('target-changed needs target');
 return true;}
var api={EVENTS:EVENTS,validateEvent:validateEvent};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.GamePackageEvents=api;
