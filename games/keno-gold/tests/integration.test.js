'use strict';
const assert = require('assert');
const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const adapter = require('../integration/adapter');
const events = require('../integration/events');
ok(adapter.mode() === 'local-demo', 'mode');
let href = ''; adapter.exitToLobby({ location: { set href(v) { href = v; } } });
ok(href === 'https://greenpills12.github.io/Casi/', 'home url exact');
ok(events.validateEvent('draw-settled', { win: 5 }), 'event ok');
assert.throws(() => events.validateEvent('nope', {})); n++;
const game = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'));
ok(game.id === 'keno-gold' && game.name === 'Keno Gold', 'manifest');
const math = JSON.parse(fs.readFileSync(path.join(root, 'math/model.json'), 'utf8'));
ok(math.draw === 20 && math.pool === 80, 'math model');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
ok(html.includes('Keno Gold') && html.includes('homeBtn'), 'index');
const css = fs.readFileSync(path.join(root, 'ui/style.css'), 'utf8') +
  fs.readFileSync(path.join(root, 'ui/type.css'), 'utf8');
ok(!/cinzel/i.test(css + html), 'no hated font');
ok(!/https?:\/\/(?!greenpills12\.github\.io)/.test(html), 'no CDN');
// no binary files in game folder
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else ok(!/\.(png|jpe?g|gif|ico)$/i.test(f) || /^(tile|icon|banner|preview)\.webp$/i.test(f.split('/').pop()), 'no binary (lobby webp exempt) ' + f);
  }
})(root);
console.log('integration PASS (' + n + ' assertions)');
