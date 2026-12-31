'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const adapter = require('../integration/adapter.js');
const events = require('../integration/events.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

ok(adapter.mode() === 'local-demo', 'honest local-demo mode');
let nav = null;
adapter.exitToLobby({ location: { set href(v) { nav = v; } } });
ok(nav === 'https://greenpills12.github.io/Casi/', 'home destination exact');
adapter.requestRound().then(
  () => { throw new Error('requestRound must refuse'); },
  (e) => { ok(e.code === 'unsupported', 'requestRound refuses unsupported'); finish(); });

ok(events.validateEvent('hold-win-started', { fireballs: 6 }), 'feature event validates');
assert.throws(() => events.validateEvent('hold-win-started', { fireballs: 5 })); n++;
ok(events.validateEvent('meteor-shower', { meteors: 4 }), 'meteor event validates');
assert.throws(() => events.validateEvent('meteor-shower', { meteors: 2 })); n++;
ok(events.validateEvent('hot-zone', { mult: 3 }), 'hot zone event validates');
ok(events.validateEvent('firespark-prize', { prize: 60 }), 'firespark event validates');

const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'game.json'), 'utf8'));
ok(manifest.id === 'vegas-meteor' && manifest.math.authority === 'local-demo', 'manifest honest');
ok(fs.existsSync(path.join(__dirname, '..', manifest.entry)), 'entry exists');
const model = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'math', 'model.json'), 'utf8'));
ok(model.authority === 'local-demo' && /%/.test(model.simulatedRTP), 'math documented');
const settings = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'config', 'settings.json'), 'utf8'));
ok(settings.startBalance === 1000 && settings.bets[settings.defaultBetIndex] === 20, 'settings sane');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
ok(html.includes('https://greenpills12.github.io/Casi/'), 'home link in page');
ok(!/\.(png|jpg|jpeg|webp)"/.test(html), 'no binary image files referenced');
ok(html.includes('ui/assets.css') && html.includes('ui/type.css') &&
   html.includes('ui/style.css'), 'stylesheets wired');
['MEGA','MAJOR','MINOR','MINI','METEOR SHOWER','FIRESPARK','HOT ZONE','SPIN','AUTO','TURBO','REFILL']
  .forEach(t => ok(html.includes(t), 'page shows ' + t));
const css = fs.readFileSync(path.join(__dirname, '..', 'ui', 'style.css'), 'utf8');
['--bg','--frame','--plaque','--spin','--round','--logo','--home','--orb',
 '--sym-martini','--sym-roulette','--sym-sign','--sym-cards','--sym-chips',
 '--sym-dice','--sym-wild','--sym-fireball','--coin']
  .forEach(v => ok(css.includes('var(' + v + ')'), 'style uses art var ' + v));

function finish() { console.log('integration.test.js PASS (' + n + ' assertions)'); }
