'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

const adapter = require('../integration/adapter.js');
ok(adapter.mode() === 'local-demo', 'mode');
let href = '';
adapter.exitToLobby({ location: { set href(v) { href = v; } } });
ok(href === 'https://greenpills12.github.io/Casi/', 'home URL exact: ' + href);
adapter.requestRound().then(() => { throw new Error('should refuse'); },
  (e) => { ok(e.code === 'unsupported', 'requestRound refuses'); });

const events = require('../integration/events.js');
ok(events.validateEvent('lane-crossed', { step: 3 }), 'event ok');
assert.throws(() => events.validateEvent('nope', {})); n++;

const manifest = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'));
ok(manifest.id === 'chicken-road' && manifest.entry === 'index.html', 'manifest');
const model = JSON.parse(fs.readFileSync(path.join(root, 'math/model.json'), 'utf8'));
ok(model.rtp === 0.97 && model.lanes === 20, 'model');

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok(!/cinzel/i.test(html), 'no Cinzel in html');
ok(html.includes('id="homeBtn"') && html.includes('id="goBtn"') && html.includes('id="cashBtn"'), 'controls present');

// no binary files anywhere in game folder
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else ok(!/\.(png|jpe?g|gif|ico)$/i.test(f) || /^(tile|icon|banner|preview)\.webp$/i.test(f.split('/').pop()), 'no binary (lobby webp exempt): ' + f);
  }
})(root);
console.log('integration PASS (' + n + ' assertions)');
