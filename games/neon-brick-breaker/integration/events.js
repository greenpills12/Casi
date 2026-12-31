'use strict';
var EVENTS=['game.start','level.clear','game.over','powerup.catch'];
if(typeof module!=='undefined'&&module.exports)module.exports={EVENTS:EVENTS};
if(typeof window!=='undefined')window.GamePackageEvents={EVENTS:EVENTS};
