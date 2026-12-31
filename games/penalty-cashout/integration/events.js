'use strict';
var EVENTS=['round_start','shot_goal','shot_saved','cash_out','exit_to_lobby'];
if(typeof module!=='undefined'&&module.exports)module.exports={EVENTS:EVENTS};
if(typeof window!=='undefined')window.PenaltyEvents={EVENTS:EVENTS};
