'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const pkg = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(pkg, 'game.json'), 'utf8'));
// Every declared path must resolve, except lobby artwork, which is a
// recorded BLOCKED item (binary PNGs cannot go through the UTF-8
// snapshot push; see docs/test-report.md).
const declared = [manifest.entry, manifest.integration.adapter, manifest.math.model];
for (const rel of declared) {
  assert.ok(fs.existsSync(path.join(pkg, rel)), 'declared path exists: ' + rel);
}
assert.deepStrictEqual(manifest.integration.extensions, []);
assert.strictEqual(manifest.math.authority, 'local-demo');
const adapter = require('../integration/adapter.js');
assert.strictEqual(adapter.mode(), 'local-demo');
let navigated = null;
adapter.exitToLobby({ location: { set href(v) { navigated = v; } } });
assert.strictEqual(navigated, 'https://greenpills12.github.io/Casi/');
adapter.requestRound().then(
  () => { throw new Error('requestRound must refuse in local-demo mode'); },
  (err) => assert.strictEqual(err.code, 'unsupported'));
const events = require('../integration/events.js');
assert.strictEqual(events.validateEvent('ready', {}), true);
assert.throws(() => events.validateEvent('nope', {}), /unknown event/);
assert.throws(() => events.validateEvent('round-settled', {}), /roundId/);
const main = require('../src/main.js');
assert.strictEqual(main.init(manifest).ready, true);
const layout = require('../ui/layout.js');
assert.strictEqual(layout.layoutFor(manifest.orientation).orientation, manifest.orientation);
console.log('integration.test.js PASS', manifest.id);
