'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const adapter = require('../integration/adapter.js');
const events = require('../integration/events.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(adapter.mode() === 'local-demo', 'honest local-demo mode');
let nav = null;
adapter.exitToLobby({ location: { set href(v) { nav = v; } } });
ok(nav === 'https://greenpills12.github.io/Casi/', 'home destination exact');
adapter.requestRound().then(
  () => { throw new Error('requestRound must refuse'); },
  (e) => { ok(e.code === 'unsupported', 'requestRound refuses unsupported'); finish(); });

ok(events.validateEvent('hold-win-started', { bananas: 6 }), 'feature event validates');
assert.throws(() => events.validateEvent('hold-win-started', { bananas: 5 })); n++;

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'game.json'), 'utf8'));
ok(manifest.id === 'gorilla-gold' && manifest.math.authority === 'local-demo', 'manifest honest');
ok(fs.existsSync(path.join(__dirname, '..', manifest.entry)), 'entry exists');
const model = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'math', 'model.json'), 'utf8'));
ok(model.authority === 'local-demo' && /92\.9/.test(model.simulatedRTP), 'math documented');
const settings = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'settings.json'), 'utf8'));
ok(settings.startBalance === 1000 && settings.bets[settings.defaultBetIndex] === 20, 'settings sane');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
ok(html.includes('https://greenpills12.github.io/Casi/'), 'home link in page');
ok(!/\.(png|jpg|jpeg|webp)"/.test(html), 'no binary image files referenced');

function finish() { console.log('integration.test.js PASS (' + n + ' assertions)'); }
