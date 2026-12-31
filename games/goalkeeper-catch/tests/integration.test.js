'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const adapter = require('../integration/adapter.js');
const events = require('../integration/events.js');
const layout = require('../ui/layout.js');
const coord = require('../src/game.js').createShotCoordinator();
let n = 0;
function ok(c, m) { assert(c, m); n++; }
ok(adapter.mode() === 'local-demo', 'honest local-demo mode');
let nav = null;
adapter.exitToLobby({ location: { set href(v) { nav = v; } } });
ok(nav === 'https://greenpills12.github.io/Casi/', 'exit to lobby');
/* shot coordinator guard */
coord.begin();
ok(coord.isBusy(), 'busy during shot');
assert.throws(() => coord.begin(), /in progress/); n++;
coord.finish();
ok(!coord.isBusy(), 'free after shot');
return adapter.requestRound().then(
  () => { throw new Error('requestRound must refuse'); },
  (e) => {
    ok(e.code === 'unsupported', 'no fake server round');
    ok(events.validateEvent('shot-fired', { corner: 'top left' }), 'shot-fired event');
    ok(events.validateEvent('shot-resolved', { outcome: 'saved' }), 'resolved saved');
    ok(events.validateEvent('shot-resolved', { outcome: 'goal' }), 'resolved goal');
    assert.throws(() => events.validateEvent('shot-fired', { corner: 'middle' })); n++;
    assert.throws(() => events.validateEvent('shot-resolved', { outcome: 'post' })); n++;
    assert.throws(() => events.validateEvent('bogus', {})); n++;
    const classes = new Set();
    const doc = { documentElement: { classList: { toggle: (c, on) => on ? classes.add(c) : classes.delete(c) } } };
    const r = layout.applyLayout({ innerWidth: 852, innerHeight: 393 }, doc);
    ok(!r.portrait && !classes.has('portrait'), 'landscape layout flag');
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'game.json'), 'utf8'));
    ok(manifest.id === 'goalkeeper-catch' && manifest.category === 'Arcade' &&
       manifest.orientation === 'landscape' && manifest.math.authority === 'local-demo',
       'manifest honest');
    ok(Array.isArray(manifest.currencies) && manifest.currencies.length === 0,
       'no wagering: currencies []');
    const model = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'math', 'model.json'), 'utf8'));
    ok(model.saveProbability === 0.72 && model.goalProbability === 0.28, 'math model');
    const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    ok(html.includes('id="shoot"') && html.includes('id="backBtn"') &&
       html.includes("https://greenpills12.github.io/Casi/"), 'bundle has SHOOT + LOBBY back to https://greenpills12.github.io/Casi/');
    console.log('integration.test.js: ' + n + ' assertions PASS');
  });
