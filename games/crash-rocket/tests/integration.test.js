'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const adapter = require('../integration/adapter.js');
const events = require('../integration/events.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

ok(adapter.mode() === 'local-demo', 'honest local-demo mode');
let nav = null;
adapter.exitToLobby({ location: { set href(v) { nav = v; } } });
ok(nav === 'https://greenpills12.github.io/Casi/', 'home destination exact');
adapter.requestRound().then(
  () => { throw new Error('requestRound must refuse'); },
  (e) => { ok(e.code === 'unsupported', 'requestRound refuses unsupported'); finish(); });

ok(events.validateEvent('flight-launched', { bet: 50 }), 'launch event validates');
assert.throws(() => events.validateEvent('flight-launched', { bet: 0 })); n++;
ok(events.validateEvent('flight-cashed-out', { payout: 123, cashoutAt: 2.47, crashPoint: 5.25 }),
   'cashout event validates');
assert.throws(() => events.validateEvent('flight-cashed-out',
  { payout: 100, cashoutAt: 2, crashPoint: 2 })); n++;
ok(events.validateEvent('flight-crashed', { crashPoint: 1 }), 'crash event validates');
assert.throws(() => events.validateEvent('nope', {})); n++;

const manifest = JSON.parse(read('game.json'));
ok(manifest.id === 'crash-rocket' && manifest.math.authority === 'local-demo', 'manifest honest');
ok(fs.existsSync(path.join(root, manifest.entry)), 'entry exists');
const model = JSON.parse(read('math/model.json'));
ok(model.authority === 'local-demo' && /97%/.test(model.theoreticalRTP) &&
   /0\.97 \/ \(1 - u\)/.test(model.crashPointFormula), 'math documented honestly');
const settings = JSON.parse(read('config/settings.json'));
ok(settings.startBalance === 1000 && settings.bets[settings.defaultBetIndex] === 50 &&
   settings.bets[0] === 10 && settings.bets[settings.bets.length - 1] === 500,
   'settings sane: 1000 balance, 50 default bet, 10-500 range');

const html = read('index.html');
ok(html.includes('https://greenpills12.github.io/Casi/'), 'home link in page');
ok(html.includes('ui/assets.css') && html.includes('ui/type.css') &&
   html.includes('ui/style.css'), 'stylesheets wired');
['LAUNCH!', 'BALANCE', 'BET', 'AUTO CASH-OUT', 'AUTO ×10', 'HOW TO PLAY', 'CLOSE',
 'Cash out before BOOM!', '97%'].forEach(t => ok(html.includes(t), 'page shows ' + t));
const main = read('src/main.js');
ok(main.includes('CASH OUT!'), 'live cash-out button label wired');
ok(main.includes('__crashRocket'), 'deterministic test hook exposed');

const css = read('ui/style.css');
['--bg', '--rocket', '--explosion', '--logo', '--plaque', '--cashout',
 '--launch', '--home', '--medallion', '--coin', '--planet']
  .forEach(v => ok(css.includes('var(' + v), 'style uses art var ' + v));
const type = read('ui/type.css');
ok(type.includes('Bungee') && type.includes('Baloo 2') && type.includes('data:font/woff2'),
   'bundled embedded fonts');

/* no binary files anywhere in the game, no hated font */
let files = [];
(function walk(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p); else files.push(p);
  });
})(root);
files.forEach(f => {
  const lobbyWebp = /(tile|icon|banner|preview)\.webp$/i.test(f);
  ok(lobbyWebp || !/\.(png|jpe?g|webp|gif|woff2?|ttf|otf|mp3|wav)$/i.test(f),
     'no binary repo file (lobby webp exempt): ' + path.relative(root, f));
  if (lobbyWebp) return;
  const text = fs.readFileSync(f, 'utf8');
  ok(!new RegExp('cin' + 'zel', 'i').test(text), 'no hated font in ' + path.relative(root, f));
  ok(!text.includes('\uFFFD'), 'valid utf8 text: ' + path.relative(root, f));
});

function finish() { console.log('integration.test.js PASS (' + n + ' assertions)'); }
