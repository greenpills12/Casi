'use strict';
(function(root){var TYPES={'level-cleared':1,'bubbles-popped':1,'level-failed':1};
function validateEvent(type,payload){if(!TYPES[type])throw new Error('unknown event '+type);
if(type==='bubbles-popped'&&!(payload&&payload.count>0))throw new Error('count required');return true;}
var api={validateEvent:validateEvent};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.BubbleTreasureEvents=api;})(typeof window!=='undefined'?window:globalThis);
