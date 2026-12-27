'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const adapter = require('../integration/adapter.js');
const events = require('../integration/events.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(adapter.mode() === 'local-demo', 'honest local-demo mode');
adapter.requestRound().then(
  () => { throw new Error('requestRound must refuse'); },
  (e) => { ok(e.code === 'unsupported', 'requestRound refuses unsupported'); finish(); });

ok(events.validateEvent('spin-settled', { win: 10 }), 'event validates');
assert.throws(() => events.validateEvent('nope', {})); n++;

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'game.json'), 'utf8'));
ok(manifest.id === 'lilliputian-island' && manifest.math.authority === 'local-demo', 'manifest honest');
ok(fs.existsSync(path.join(__dirname, '..', manifest.entry)), 'entry exists');
const model = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'math', 'model.json'), 'utf8'));
ok(model.authority === 'local-demo' && /94\.4/.test(model.simulatedRTP), 'math model documented');

function finish() { console.log('integration.test.js PASS (' + n + ' assertions)'); }
