const assert = require('assert'); const fs = require('fs'); const path = require('path');
const A = require('../integration/adapter.js'); const E = require('../integration/events.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
ok(A.mode() === 'local-demo', 'local demo');
let loc = {}; A.exitToLobby({location: loc});
ok(loc.href === 'https://greenpills12.github.io/Casi/', 'home exact');
A.requestRound().then(() => { throw new Error('should reject'); }, e => { ok(e.code === 'unsupported', 'no fake server'); });
ok(E.validateEvent('coins-collected', {amount: 50}), 'collect event');
assert.throws(() => E.validateEvent('nope', {})); n++;
const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
ok(html.includes('<title>Coin Pusher</title>'), 'title spelling');
ok(html.includes('https://greenpills12.github.io/Casi/'), 'home link');
ok(!/src="http|href="http(?!s:\/\/greenpills12)/.test(html), 'no CDN');
const all = ['index.html','ui/style.css','ui/type.css','src/main.js','src/state.js']
  .map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
ok(!/cinzel/i.test(all), 'no hated font');
(function walk(dir){ fs.readdirSync(dir, {withFileTypes:true}).forEach(e => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) walk(p);
  else ok(!/\.(png|jpe?g|gif|ico)$/i.test(e.name) || /^(tile|icon|banner|preview)\.webp$/i.test(e.name.split('/').pop()), 'no binary (lobby webp exempt): ' + e.name);
}); })(path.join(__dirname, '..'));
console.log('integration PASS', n, 'assertions');
