'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const adapter = require('../integration/adapter.js');
const events = require('../integration/events.js');
let n = 0;
function ok(cond, msg) { assert(cond, msg); n++; }

ok(adapter.mode() === 'local-demo', 'local-demo mode');
let nav = null;
adapter.exitToLobby({ location: { set href(v) { nav = v; } } });
ok(nav === 'https://greenpills12.github.io/Casi/', 'home URL exact: ' + nav);
adapter.requestRound().then(
  () => { throw new Error('requestRound must refuse'); },
  err => ok(err.code === 'unsupported', 'requestRound refuses honestly'));
ok(events.validateEvent('combo', { count: 3 }) === true, 'combo event valid');
assert.throws(() => events.validateEvent('combo', { count: 2 })); n++;
assert.throws(() => events.validateEvent('nope', {})); n++;

const root = path.join(__dirname, '..');
const index = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok(index.includes('href="https://greenpills12.github.io/Casi/"'), 'home button href');
ok(index.includes('<title>Fruit Slice</title>'), 'title');
const game = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'));
ok(game.id === 'fruit-slice' && game.category === 'Arcade' && game.name === 'Fruit Slice', 'manifest');
const model = JSON.parse(fs.readFileSync(path.join(root, 'math/model.json'), 'utf8'));
ok(model.entryCoins === 20 && /skill/i.test(model.honesty), 'honest math model');

// no binaries, no CDN, no hated font anywhere in the game folder
function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
const files = walk(root);
ok(!files.some(f=>/\.(png|jpe?g|gif|ico)$/i.test(f)||(/\.webp$/i.test(f)&&!/^(tile|icon|banner|preview)\.webp$/i.test(f.split('/').pop()))), 'no binary files');
for (const f of files) {
  const text = fs.readFileSync(f, 'utf8');
  assert(!new RegExp('cin' + 'zel', 'i').test(text), 'no hated font in ' + f);
  assert(!/https?:\/\/(?!greenpills12\.github\.io)/.test(text), 'no external URL in ' + f);
}
n += 2;
console.log('integration PASS (' + n + ' assertions)');
