// Vegas Meteor — pure UI state machine (shared by page + node tests).
// No DOM here: transition(state, event) returns a NEW state or throws on an
// illegal move, so the page can never spin twice, change bet mid-feature,
// or collect before Hold & Win settles. Math lives in src/state.js.
(function (root) {
  'use strict';
  var PHASES = ['idle','spinning','meteor','feature','winBanner'];
  var EVENTS = ['SPIN','REELS_LANDED','METEOR_DONE','FEATURE_START',
                'FEATURE_DONE','WIN_SHOWN','SETTLE','BET_CHANGE','REFILL','TOGGLE','STOP_AUTO'];

  function initial() {
    return { phase:'idle', autoLeft:0, turbo:false, sound:true };
  }
  function canSpin(s) { return s.phase === 'idle'; }
  function canChangeBet(s) { return s.phase === 'idle'; }

  // event: {type, hasMeteor?, hasFeature?, hasWin?, autoLeft?, turbo?, sound?}
  function transition(s, event) {
    if (!event || EVENTS.indexOf(event.type) === -1)
      throw new Error('unknown event: ' + (event && event.type));
    var next = { phase:s.phase, autoLeft:s.autoLeft, turbo:s.turbo, sound:s.sound };
    switch (event.type) {
      case 'SPIN':
        if (s.phase !== 'idle') throw new Error('SPIN only from idle, not ' + s.phase);
        next.phase = 'spinning';
        if (event.autoLeft != null) next.autoLeft = event.autoLeft;
        break;
      case 'REELS_LANDED':
        if (s.phase !== 'spinning') throw new Error('REELS_LANDED only from spinning');
        next.phase = event.hasMeteor ? 'meteor'
                   : event.hasFeature ? 'feature'
                   : event.hasWin ? 'winBanner' : 'idle';
        break;
      case 'METEOR_DONE':
        if (s.phase !== 'meteor') throw new Error('METEOR_DONE only from meteor');
        next.phase = event.hasFeature ? 'feature'
                   : event.hasWin ? 'winBanner' : 'idle';
        break;
      case 'FEATURE_START':
        if (s.phase !== 'spinning' && s.phase !== 'meteor')
          throw new Error('FEATURE_START only from spinning/meteor');
        next.phase = 'feature';
        break;
      case 'FEATURE_DONE':
        if (s.phase !== 'feature') throw new Error('FEATURE_DONE only from feature');
        next.phase = event.hasWin ? 'winBanner' : 'idle';
        break;
      case 'WIN_SHOWN':
        if (s.phase !== 'winBanner') throw new Error('WIN_SHOWN only from winBanner');
        next.phase = 'idle';
        break;
      case 'SETTLE': // autoplay bookkeeping after returning to idle
        if (s.phase !== 'idle') throw new Error('SETTLE only from idle');
        if (next.autoLeft > 0) next.autoLeft -= 1;
        break;
      case 'BET_CHANGE':
        if (!canChangeBet(s)) throw new Error('BET_CHANGE only when idle');
        break;
      case 'TOGGLE': // sound/turbo flips are legal in any phase
        break;
      case 'STOP_AUTO': // stopping autoplay is legal in any phase
        next.autoLeft = 0;
        break;
      case 'REFILL':
        if (s.phase !== 'idle') throw new Error('REFILL only when idle');
        break;
    }
    if (event.turbo != null) next.turbo = !!event.turbo;
    if (event.sound != null) next.sound = !!event.sound;
    if (event.stopAuto) next.autoLeft = 0;
    return next;
  }
  var api = { PHASES:PHASES, EVENTS:EVENTS, initial:initial,
              canSpin:canSpin, canChangeBet:canChangeBet, transition:transition };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.VegasMeteorMachine = api;
})(typeof window !== 'undefined' ? window : globalThis);
