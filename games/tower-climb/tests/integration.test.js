'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

const manifest = JSON.parse(read('game.json'));
ok(manifest.id === 'tower-climb' && manifest.entry === 'index.html', 'manifest');
const model = JSON.parse(read('math/model.json'));
ok(model.rtp === 0.97 && model.floors === 8, 'math model RTP/floors');
ok(Math.abs(model.modes.normal.topMultiplier - 24.86) < 0.01, 'normal top in model');
const settings = JSON.parse(read('config/settings.json'));
ok(settings.bets.includes(100) && settings.houseFactor === 0.97, 'settings');

const adapter = require('../integration/adapter.js');
ok(adapter.mode() === 'local-demo', 'adapter mode');
let nav = null;
adapter.exitToLobby({ location: { set href(v){ nav = v; } } });
ok(nav === 'https://greenpills12.github.io/Casi/', 'home URL exact');
const events = require('../integration/events.js');
ok(events.validateEvent('cashed-out', { win: 10 }), 'event cashed-out');
ok(events.validateEvent('floor-cleared', { cleared: 3 }), 'event floor');
assert.throws(() => events.validateEvent('nope', {})); n++;

const html = read('index.html');
ok(html.includes('https://greenpills12.github.io/Casi/'), 'home link in page');
ok(html.includes('<title>Tower Climb</title>'), 'title');
for (const id of ['homeBtn','balanceVal','betVal','actionBtn','tower','ladder','winVal','helpModal'])
  ok(html.includes('id="' + id + '"'), 'element ' + id);
const allText = ['index.html','ui/style.css','ui/type.css','src/main.js','src/state.js','src/game.js']
  .map(read).join('\n');
ok(!/cinzel/i.test(allText), 'no hated font');
ok(!/https?:\/\/(?!greenpills12\.github\.io)/.test(allText), 'no external network refs');
ok(read('ui/type.css').includes('Luckiest Guy'), 'bundled display font');
ok(read('ui/assets.css').includes('--knight') && read('ui/assets.css').includes('--coin'), 'embedded art + green coin');
// No binary files anywhere in the game folder
(function walk(dir){
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else ok(!/\.(png|jpe?g|gif|ico)$/i.test(e.name) || /^(tile|icon|banner|preview)\.webp$/i.test(e.name.split('/').pop()), 'no binary (lobby webp exempt) ' + e.name);
  }
})(root);
console.log(`integration PASS (${n} assertions)`);
