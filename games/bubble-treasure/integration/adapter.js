'use strict';
(function(root){var api={mode:function(){return 'local-demo';},requestRound:function(){var e=new Error('unsupported');e.code='unsupported';return Promise.reject(e);}};
if(typeof module!=='undefined'&&module.exports)module.exports=api;root.BubbleTreasureAdapter=api;})(typeof window!=='undefined'?window:globalThis);
