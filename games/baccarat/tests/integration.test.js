'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const adapter = require('../integration/adapter.js');
const events = require('../integration/events.js');
const layout = require('../ui/layout.js');
let n = 0;
function ok(c, m) { assert(c, m); n++; }
ok(adapter.mode() === 'local-demo', 'honest local-demo mode');
let nav = null;
adapter.exitToLobby({ location: { set href(v) { nav = v; } } });
ok(nav === 'https://greenpills12.github.io/Casi/', 'exit to lobby');
return adapter.requestRound().then(
  () => { throw new Error('requestRound must refuse'); },
  (e) => {
    ok(e.code === 'unsupported', 'no fake server round');
    ok(events.validateEvent('bet-placed', { spot: 'banker' }), 'bet event');
    ok(events.validateEvent('round-settled', { winner: 'tie' }), 'settled event');
    assert.throws(() => events.validateEvent('bet-placed', { spot: 'nope' })); n++;
    assert.throws(() => events.validateEvent('bogus', {})); n++;
    const classes = new Set();
    const doc = { documentElement: { classList: { toggle: (c, on) => on ? classes.add(c) : classes.delete(c) } } };
    const r = layout.applyLayout({ innerWidth: 393, innerHeight: 852 }, doc);
    ok(r.portrait && classes.has('portrait'), 'portrait layout flag');
    const manifest = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'game.json'), 'utf8'));
    ok(manifest.id === 'baccarat' && manifest.math.authority === 'local-demo', 'manifest honest');
    const model = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'math', 'model.json'), 'utf8'));
    ok(model.payouts.bankerCommission === 0.05 && model.houseEdge.banker === 0.0106, 'math model');
    console.log('integration.test.js: ' + n + ' assertions PASS');
  });
