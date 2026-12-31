// Balloon Cash — background music is the shared procedural engine
// (../../shared/casi-music.js, theme preset for balloon-cash); in-game sound
// effects are WebAudio synths in src/main.js. The sound toggle mutes both.
(function (global) { 'use strict';
  global.CasiAudio = global.CasiAudio || {};
  global.CasiAudio['balloon-cash'] = { music: 'shared/casi-music.js', sfx: 'webaudio-synth',
    startsOn: 'first user gesture' };
})(typeof window !== 'undefined' ? window : globalThis);
