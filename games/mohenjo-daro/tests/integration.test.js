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
ok(events.validateEvent('dig-revealed', { type: 'coins', amount: 200 }), 'dig coins event validates');
ok(events.validateEvent('dig-revealed', { type: 'mult', multiplier: 2 }), 'dig mult event validates');
assert.throws(() => events.validateEvent('nope', {})); n++;
assert.throws(() => events.validateEvent('dig-revealed', { type: 'mult', multiplier: 1 })); n++;
assert.throws(() => events.validateEvent('dig-revealed', { type: 'coins' })); n++;

const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'));
ok(manifest.id === 'mohenjo-daro' && manifest.math.authority === 'local-demo', 'manifest honest');
ok(fs.existsSync(path.join(root, manifest.entry)), 'entry exists');
const model = JSON.parse(fs.readFileSync(path.join(root, 'math', 'model.json'), 'utf8'));
ok(model.authority === 'local-demo' && /94\.25/.test(model.simulatedRTP), 'math model documented');
ok(model.excavation && model.excavation.digTable.length === 6, 'excavation documented in math');
const settings = JSON.parse(fs.readFileSync(path.join(root, 'config', 'settings.json'), 'utf8'));
ok(settings.startBalance === 1000 && settings.bets[settings.defaultBetIndex] === 100, 'settings sane');
ok(settings.paylines === 20 && settings.bets[0] === 20 &&
   settings.bets[settings.bets.length - 1] === 1000, 'settings 20 lines, bets 20-1000');

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok(html.includes('href="https://greenpills12.github.io/Casi/"'), 'home href exact');
ok(html.includes('20') && html.includes('PAYLINES'), '20 paylines shown in UI');
ok(html.includes('EXCAVATION') && html.includes('94.3%'), 'help states dig rules + RTP honestly');
ok(html.includes('ui/assets.css') && html.includes('ui/type.css'), 'art + bundled fonts linked');

const style = fs.readFileSync(path.join(root, 'ui', 'style.css'), 'utf8');
['--bg', '--logo', '--frame', '--plaque', '--plaque-wide', '--spin',
 '--round-btn', '--home', '--coin', '--sym-dancing', '--sym-priest',
 '--sym-unicorn', '--sym-bull', '--sym-pot', '--sym-necklace',
 '--sym-gateway', '--sym-lotus', '--sym-peacock', '--sym-wild',
 '--sym-scatter'].forEach(v => ok(style.includes('var(' + v), 'style uses ' + v));
const type = fs.readFileSync(path.join(root, 'ui', 'type.css'), 'utf8');
ok(type.includes('Righteous') && type.includes('Baloo 2') &&
   type.includes('data:font/woff2;base64,'), 'bundled embedded fonts, offline');

// No binary files anywhere in the game folder (art/fonts are data URIs)
const BINARY = /\.(png|jpe?g|webp|gif|woff2?|ttf|otf|mp3|wav|mp4)$/i;
(function walk(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
    if (e.isDirectory()) walk(path.join(dir, e.name));
    else ok(!BINARY.test(e.name) || /^(tile|icon|banner|preview)\.webp$/i.test(e.name), 'no binary repo file (lobby webp exempt): ' + e.name);
  });
})(root);

function finish() { console.log('integration.test.js PASS (' + n + ' assertions)'); }
