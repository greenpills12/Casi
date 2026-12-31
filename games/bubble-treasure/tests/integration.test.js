'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const adapter = require('../integration/adapter.js');
const events = require('../integration/events.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(adapter.mode() === 'local-demo', 'honest local-demo');
adapter.requestRound().then(() => { throw new Error('must refuse'); },
  (e) => { ok(e.code === 'unsupported', 'requestRound refuses'); finish(); });
ok(events.validateEvent('bubbles-popped', { count: 3 }), 'event validates');
assert.throws(() => events.validateEvent('nope', {})); n++;
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'));
ok(manifest.id === 'bubble-treasure' && manifest.category === 'Arcade', 'manifest arcade');
const model = JSON.parse(fs.readFileSync(path.join(root, 'math/model.json'), 'utf8'));
ok(/no real money/.test(model.honesty), 'entry/prize honesty');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok(html.includes('href="https://greenpills12.github.io/Casi/"'), 'home href exact');
const all = [];
(function walk(d) { fs.readdirSync(d).forEach(f => {
  const p = path.join(d, f);
  if (fs.statSync(p).isDirectory()) walk(p); else all.push(p);
}); })(root);
ok(!all.some(p => /\.(png|jpe?g|gif|ico)$/i.test(p)||(/\.webp$/i.test(p)&&!/^(tile|icon|banner|preview)\.webp$/i.test(p.split('/').pop()))), 'no binary files in repo');
const text = all.map(p => fs.readFileSync(p, 'utf8')).join('\n');
ok(!new RegExp('cin'+'zel','i').test(text), 'no hated font');
function finish() { console.log('integration.test.js PASS (' + n + ' assertions)'); }
