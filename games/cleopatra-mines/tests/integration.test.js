'use strict';
const assert = require('assert');
const adapter = require('../integration/adapter.js');
const events = require('../integration/events.js');
const layout = require('../ui/layout.js');
const coord = require('../src/game.js');
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok -', name); };

ok('adapter honest local-demo, requestRound refuses', async () => {});
assert.strictEqual(adapter.mode(), 'local-demo');
adapter.requestRound().then(
  () => { throw new Error('must reject'); },
  (e) => assert.strictEqual(e.code, 'unsupported'));
ok('events validate payloads', () => {
  assert.strictEqual(events.validateEvent('tile-picked', { index: 7 }), true);
  assert.throws(() => events.validateEvent('tile-picked', { index: 25 }), /0-24/);
  assert.throws(() => events.validateEvent('nope', {}), /unknown/);
});
ok('layout flags portrait', () => {
  const classes = new Set();
  const doc = { documentElement: { classList: { toggle: (c, on) => on ? classes.add(c) : classes.delete(c) } } };
  const r = layout.applyLayout({ innerWidth: 393, innerHeight: 852 }, doc);
  assert.strictEqual(r.portrait, true); assert.ok(classes.has('portrait'));
});
ok('coordinator refuses duplicates', () => {
  const c = coord.createRoundCoordinator();
  c.begin(); assert.throws(() => c.begin(), /already/);
  c.finish(); c.begin(); c.finish();
});
console.log(`integration.test.js: ${n} passed`);
