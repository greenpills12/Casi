'use strict';
var EVENTS=['roll-started','roll-settled','target-changed','refilled'];
function validateEvent(name,payload){if(EVENTS.indexOf(name)===-1)throw new Error('unknown event: '+name);payload=payload||{};
 if(name==='roll-settled'&&!(payload.roll>=0))throw new Error('roll-settled needs roll');
 if(name==='target-changed'&&!(payload.target>=5&&payload.target<=95))throw new Error('target-changed needs target 5..95');
 return true;}
var api={EVENTS:EVENTS,validateEvent:validateEvent};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
if(typeof window!=='undefined')window.GamePackageEvents=api;
