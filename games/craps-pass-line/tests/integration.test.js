'use strict';
const assert = require('assert');
const adapter = require('../integration/adapter.js');
const events = require('../integration/events.js');
const layout = require('../ui/layout.js');

assert.strictEqual(adapter.mode(), 'local-demo');
let nav = null;
adapter.exitToLobby({ location: { set href(v) { nav = v; } } });
assert.strictEqual(nav, 'https://greenpills12.github.io/Casi/');
assert.throws(() => adapter.exitToLobby(null), /no window/);
// No fake server round: adapter refuses with code unsupported
adapter.requestRound().then(
  () => { throw new Error('requestRound must reject'); },
  (err) => assert.strictEqual(err.code, 'unsupported')
);
assert.strictEqual(events.validateEvent('roll', { total: 7 }), true);
assert.strictEqual(events.validateEvent('point-set', { point: 8 }), true);
assert.throws(() => events.validateEvent('roll', { total: 13 }), /total 2-12/);
assert.throws(() => events.validateEvent('point-set', { point: 7 }), /valid point/);
assert.throws(() => events.validateEvent('nope', {}), /unknown event/);
// Layout flags
const classes = new Set();
const fakeDoc = { documentElement: { classList: { toggle: (c, on) => on ? classes.add(c) : classes.delete(c) } } };
let r = layout.applyLayout({ innerWidth: 852, innerHeight: 393 }, fakeDoc);
assert.strictEqual(r.portrait, false);
assert.ok(classes.has('short') && !classes.has('portrait'));
r = layout.applyLayout({ innerWidth: 393, innerHeight: 852 }, fakeDoc);
assert.strictEqual(r.portrait, true);
assert.ok(classes.has('portrait'));
console.log('integration.test.js PASS craps-pass-line');
