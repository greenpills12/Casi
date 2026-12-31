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
ok(events.validateEvent('stone-turned', { count: 2 }), 'stone event validates');
assert.throws(() => events.validateEvent('nope', {})); n++;
assert.throws(() => events.validateEvent('stone-turned', { count: 0 })); n++;
const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'game.json'), 'utf8'));
ok(manifest.id === 'medusa' && manifest.math.authority === 'local-demo', 'manifest honest');
ok(fs.existsSync(path.join(__dirname, '..', manifest.entry)), 'entry exists');
const model = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'math', 'model.json'), 'utf8'));
ok(model.authority === 'local-demo' && /94\.9/.test(model.simulatedRTP), 'math model documented');
const settings = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'settings.json'), 'utf8'));
ok(settings.startBalance === 1000 && settings.bets[settings.defaultBetIndex] === 100, 'settings sane');
ok(settings.paylines === 20, 'settings 20 lines');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
ok(html.includes('href="https://greenpills12.github.io/Casi/"'), 'home href exact');
ok(html.includes('20') && html.includes('PAYLINES'), '20 paylines shown in UI');
ok(html.includes('STONE TURN'), 'stone turn shown in UI');
// no binary files in game folder
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
ok(walk(path.join(__dirname, '..')).every(f => !/\.(png|jpe?g|gif|ico)$/i.test(f) && !(/\.webp$/i.test(f)&&!/^(tile|icon|banner|preview)\.webp$/i.test(f.split('/').pop()))), 'no binary files');
function finish() { console.log('integration.test.js PASS (' + n + ' assertions)'); }
