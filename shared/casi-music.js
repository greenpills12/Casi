/* Casi background music — procedural WebAudio, no audio files.
   Per-game themed preset, starts on first gesture, respects sound toggle. */
(function () {
  'use strict';
  // mood: [rootMidi, mode, tempo, wave, brightness]
  var MOODS = {
    egyptian:  [50, 'hijaz',   84, 'triangle', 900],
    jungle:    [45, 'minor',   96, 'triangle', 700],
    cosmic:    [48, 'lydian',  72, 'sine',     1400],
    underwater:[53, 'major',   68, 'sine',     1100],
    vegas:     [46, 'minor',  112, 'sawtooth', 1800],
    royal:     [48, 'major',   88, 'triangle', 1200],
    spooky:    [44, 'phrygian',76, 'triangle', 600],
    arcade:    [52, 'major',  128, 'square',   2200],
    cards:     [47, 'dorian', 100, 'triangle', 1000],
    glam:      [51, 'major',  104, 'triangle', 1600],
    ice:       [55, 'lydian',  80, 'sine',     2000],
    fire:      [43, 'phrygian',108,'sawtooth', 1300],
    india:     [49, 'hijaz',   92, 'triangle', 1000],
    sport:     [50, 'major',  118, 'square',   1700],
    candy:     [53, 'major',  116, 'triangle', 1900]
  };
  var PRESETS = {
    lobby: 'vegas',
    'cleopatra-mines': 'egyptian', 'mohenjo-daro': 'india',
    'angry-bulls': 'jungle', 'gorilla-gold': 'jungle', 'lilliputian-island': 'jungle',
    'cosmic-plinko': 'cosmic', 'space-battle-x': 'cosmic', 'thanos-snap': 'cosmic',
    'crash-rocket': 'cosmic', 'limbo': 'cosmic', 'dice-duel': 'arcade',
    'ocean-hunt-x': 'underwater', 'mermaid-love': 'underwater', 'bubble-treasure': 'underwater',
    'vegas-meteor': 'vegas', 'roulette-royal': 'vegas', 'wheel-fortune': 'vegas',
    'coin-pusher': 'vegas', 'supergold-bingo': 'vegas', 'midnight-vault-scratch': 'vegas',
    'baccarat': 'royal', 'blackjack-21': 'cards', 'hi-lo-cards': 'cards',
    'andar-bahar': 'india', 'dragon-tiger': 'india', 'craps-pass-line': 'cards',
    'medusa': 'spooky', 'tower-climb': 'spooky', 'keno-gold': 'royal',
    'neon-brick-breaker': 'arcade', 'fruit-slice': 'arcade', 'chicken-road': 'arcade',
    'balloon-cash': 'candy', 'ice-fruits': 'ice', 'glam-queens': 'glam',
    'phoenix-ruby': 'fire', 'kim-jong-wung': 'royal',
    'goalkeeper-catch': 'sport', 'golden-boot': 'sport', 'penalty-cashout': 'sport'
  };
  var MODES = {
    major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10],
    dorian: [0, 2, 3, 5, 7, 9, 10], phrygian: [0, 1, 3, 5, 7, 8, 10],
    lydian: [0, 2, 4, 6, 7, 9, 11], hijaz: [0, 1, 4, 5, 7, 8, 10]
  };
  var PROG = [0, 5, 3, 4]; // scale degrees of chord roots
  function freq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }

  var path = location.pathname;
  var m = path.match(/games\/([^/]+)\//);
  var gameId = m ? m[1] : 'lobby';
  var moodName = PRESETS[gameId] || 'royal';
  var mood = MOODS[moodName];
  var root = mood[0], scale = MODES[mood[1]], tempo = mood[2], wave = mood[3];

  var pref = { on: true };
  try { pref = Object.assign(pref, JSON.parse(localStorage.getItem('casi_music_v1') || '{}')); } catch (e) {}
  function savePref() { try { localStorage.setItem('casi_music_v1', JSON.stringify(pref)); } catch (e) {} }

  var ctx = null, master = null, timer = null, step = 0, nextTime = 0, started = false;
  var seed = 7; for (var i = 0; i < gameId.length; i++) seed = (seed * 31 + gameId.charCodeAt(i)) >>> 0;
  function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  var melodyDeg = 7;

  function note(midi, t, dur, type, vol, glide) {
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq(midi), t);
    if (glide) o.frequency.exponentialRampToValueAtTime(freq(midi + glide), t + dur);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.04, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(t, dur, vol, hp) {
    var len = Math.max(1, (ctx.sampleRate * dur) | 0);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    var g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(master); src.start(t);
  }
  function degMidi(deg, oct) {
    var o = Math.floor(deg / 7), s = scale[((deg % 7) + 7) % 7];
    return root + (oct || 0) * 12 + o * 12 + s;
  }
  function scheduleStep(s, t) {
    var spb = 60 / tempo / 2; // 8th notes
    var bar = Math.floor(s / 8), beat = s % 8;
    var chordDeg = PROG[bar % 4];
    if (beat === 0) { // pad chord + bass root
      [0, 2, 4].forEach(function (iv) { note(degMidi(chordDeg + iv, 1), t, spb * 8, 'sine', 0.035); });
      note(degMidi(chordDeg, 0) - 12, t, spb * 4, 'sine', 0.11);
    }
    if (beat === 4) note(degMidi(chordDeg + 4, 0) - 12, t, spb * 3, 'sine', 0.08);
    if (beat % 2 === 0 && rnd() < 0.82) { // melody random walk on chord-ish degrees
      melodyDeg += [ -2, -1, -1, 0, 1, 1, 2 ][ (rnd() * 7) | 0 ];
      melodyDeg = Math.max(4, Math.min(13, melodyDeg));
      note(degMidi(melodyDeg, 1), t, spb * 1.8, wave, wave === 'sawtooth' || wave === 'square' ? 0.022 : 0.05);
    }
    if (beat % 2 === 1) noise(t, 0.03, 0.012, 7000); // soft hat
    if (beat === 0 || beat === 4) noise(t, 0.09, 0.03, 120); // soft kick-ish thump
  }
  function tick() {
    var spb = 60 / tempo / 2;
    while (nextTime < ctx.currentTime + 0.25) { scheduleStep(step, nextTime); step++; nextTime += spb; }
  }
  function soundMutedByGame() {
    var els = document.querySelectorAll('button,[role=button]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], txt = (el.textContent || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.className || '');
      if (/sound|mute|🔊|🔇/i.test(txt) && /🔇|muted|is-off|sound-off/i.test(txt) || /sound off|music off/i.test(el.getAttribute('aria-label')||'')) return true;
    }
    return false;
  }
  function ensureCtx() {
    if (ctx) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor();
    var filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = mood[4];
    master = ctx.createGain(); master.gain.value = 0;
    master.connect(filt); filt.connect(comp); comp.connect(ctx.destination);
  }
  function play() {
    if (!pref.on || soundMutedByGame()) return;
    ensureCtx(); if (!ctx) return;
    ctx.resume();
    if (!started) { started = true; step = 0; nextTime = ctx.currentTime + 0.06; timer = setInterval(tick, 90); tick(); }
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.12, ctx.currentTime + 1.2);
    updateBtn();
  }
  function pause(fade) {
    if (!ctx || !master) { updateBtn(); return; }
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + (fade || 0.4));
    updateBtn();
  }
  function toggle() {
    pref.on = !pref.on; savePref();
    if (pref.on) play(); else pause();
    updateBtn();
  }
  // Toggle button only where no sound button exists (lobby + few games)
  var btn = null;
  function updateBtn() {
    if (btn) { btn.textContent = pref.on ? '♪' : '∅'; btn.style.opacity = pref.on ? '1' : '0.55'; btn.setAttribute('aria-label', pref.on ? 'Music on' : 'Music off'); }
  }
  function maybeAddBtn() {
    var hasSound = !!document.querySelector('button[id*=sound i],button[class*=sound i],button[aria-label*=sound i]');
    if (hasSound && gameId !== 'lobby') return;
    btn = document.createElement('button');
    btn.id = 'casi-music-btn'; btn.type = 'button';
    btn.style.cssText = 'position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));' +
      'width:38px;height:38px;border-radius:50%;z-index:99990;border:2px solid #f5c542;cursor:pointer;' +
      'background:radial-gradient(circle at 35% 30%,#7b3ff2,#2a0a5e);color:#ffe9a8;font-size:19px;line-height:1;' +
      'box-shadow:0 2px 10px rgba(0,0,0,.5);-webkit-tap-highlight-color:transparent;user-select:none';
    btn.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    document.body.appendChild(btn); updateBtn();
  }
  document.addEventListener('pointerdown', function () { play(); }, { passive: true });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'm' || e.key === 'M') toggle(); else play();
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pause(0.2); else if (started) play();
  });
  // Existing sound toggle also controls music
  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('button,[role=button]');
    if (!el || el.id === 'casi-music-btn') return;
    var txt = (el.textContent || '') + ' ' + (el.getAttribute('aria-label') || '') + ' ' + (el.id || '') + ' ' + (el.className || '');
    if (/sound|mute|🔊|🔇/i.test(txt)) setTimeout(function () { soundMutedByGame() ? pause() : play(); }, 60);
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybeAddBtn);
  else maybeAddBtn();

  window.CasiMusic = {
    gameId: gameId, mood: moodName, presets: PRESETS, moods: MOODS,
    freq: freq, toggle: toggle, play: play, pause: pause,
    state: function () { return { on: pref.on, started: started, ctxState: ctx ? ctx.state : null, gain: master ? master.gain.value : 0, mood: moodName, gameId: gameId }; }
  };
})();
