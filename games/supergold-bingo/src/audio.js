// Supergold Bingo — background music is the shared procedural engine
// (../../shared/casi-music.js, theme preset for supergold-bingo); in-game sound
// effects are WebAudio synths in src/main.js. The sound toggle mutes both.
(function (global) { 'use strict';
  global.CasiAudio = global.CasiAudio || {};
  global.CasiAudio['supergold-bingo'] = { music: 'shared/casi-music.js', sfx: 'webaudio-synth',
    startsOn: 'first user gesture' };
})(typeof window !== 'undefined' ? window : globalThis);
