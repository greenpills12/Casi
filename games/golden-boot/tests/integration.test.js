'use strict';
const assert = require('assert');
const adapter = require('../integration/adapter.js');
const events = require('../integration/events.js');
assert.strictEqual(adapter.mode(), 'local-demo');
let nav = null;
adapter.exitToLobby({ location: { set href(v) { nav = v; } } });
assert.strictEqual(nav, 'https://greenpills12.github.io/Casi/');
adapter.requestRound().then(
  () => { throw new Error('requestRound must reject'); },
  (err) => assert.strictEqual(err.code, 'unsupported')
);
assert.strictEqual(events.validateEvent('goal', { quadrant: 'TL' }), true);
assert.throws(() => events.validateEvent('goal', { quadrant: 'XX' }), /quadrant/);
assert.throws(() => events.validateEvent('nope', {}), /unknown event/);
console.log('integration.test.js PASS');
