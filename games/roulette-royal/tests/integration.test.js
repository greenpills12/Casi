'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const A = require('../integration/adapter.js');
const E = require('../integration/events.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(A.mode() === 'local-demo', 'local demo mode');
let nav = '';
A.exitToLobby({ location: { set href(v) { nav = v; } } });
ok(nav === 'https://greenpills12.github.io/Casi/', 'home destination exact');
ok(E.validateEvent('ball-landed', { number: 0 }), 'event validates');
assert.throws(() => E.validateEvent('ball-landed', { number: 37 })); n++;
assert.throws(() => E.validateEvent('nope', {})); n++;
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'));
ok(manifest.id === 'roulette-royal' && manifest.name === 'Roulette Royal', 'manifest identity');
const model = JSON.parse(fs.readFileSync(path.join(root, 'math/model.json'), 'utf8'));
ok(/97\.3%/.test(model.rtp), 'math documents 97.3% RTP');
function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
}
const files = walk(root);
ok(!files.some(f=>/\.(png|jpe?g|gif|ico)$/i.test(f)||(/\.webp$/i.test(f)&&!/^(tile|icon|banner|preview)\.webp$/i.test(f.split('/').pop()))), 'no binary files in repo folder');
const allText = files.map(f => fs.readFileSync(f, 'utf8')).join('\n');
ok(!new RegExp('cin' + 'zel', 'i').test(allText), 'no hated font anywhere');
ok(allText.includes('https://greenpills12.github.io/Casi/'), 'home URL present');
ok(!/https?:\/\/(?!greenpills12\.github\.io)/.test(
  fs.readFileSync(path.join(root, 'index.html'), 'utf8')), 'no CDN/external refs in index');
console.log('integration PASS (' + n + ' assertions)');
