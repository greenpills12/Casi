'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const pkg = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(pkg, 'game.json'), 'utf8'));
assert.strictEqual(manifest.id, 'craps-pass-line');
assert.strictEqual(manifest.id, path.basename(pkg), 'manifest id matches folder');
assert.strictEqual(manifest.schemaVersion, '1.0');
assert.strictEqual(manifest.entry, 'index.html');
assert.ok(fs.existsSync(path.join(pkg, 'index.html')), 'entry exists');
for (const rel of [manifest.integration.adapter, manifest.math.model,
                   'src/main.js', 'src/game.js', 'src/state.js', 'ui/style.css']) {
  assert.ok(fs.existsSync(path.join(pkg, rel)), 'declared path exists: ' + rel);
}

const L = require('../src/state.js');
const { createRoundCoordinator } = require('../src/game.js');

// Come-out naturals win 1:1 (stake deducted, stake+profit credited)
for (const [d1, d2] of [[3, 4], [5, 6]]) {
  const s = L.createGame({ balance: 1000, bet: 25 });
  const r = L.roll(s, d1, d2);
  assert.strictEqual(r.outcome, 'natural');
  assert.strictEqual(r.win, 50);
  assert.strictEqual(s.balance, 1025);
  assert.strictEqual(s.phase, 'comeout');
}
// Come-out craps loses the stake
for (const [d1, d2] of [[1, 1], [1, 2], [6, 6]]) {
  const s = L.createGame({ balance: 1000, bet: 25 });
  const r = L.roll(s, d1, d2);
  assert.strictEqual(r.outcome, 'craps');
  assert.strictEqual(r.win, 0);
  assert.strictEqual(s.balance, 975);
}
// Every point can be set; wager deducted once, bet locked during point
for (const p of L.POINTS) {
  const s = L.createGame({ balance: 1000, bet: 50 });
  const d1 = Math.min(6, p - 1), d2 = p - d1;
  const r = L.roll(s, d1, d2);
  assert.strictEqual(r.outcome, 'point-set', 'point ' + p);
  assert.strictEqual(s.point, p);
  assert.strictEqual(s.balance, 950);
  assert.throws(() => L.setBet(s, 10), /locked/);
  const n = L.roll(s, 1, 1); // 2 is neutral in point phase (unless point is 2, impossible)
  assert.strictEqual(n.outcome, 'neutral');
  assert.strictEqual(s.balance, 950, 'neutral roll is free');
}
// Point win pays 1:1
{
  const s = L.createGame({ balance: 1000, bet: 100 });
  L.roll(s, 4, 4);                    // point 8
  const r = L.roll(s, 3, 5);          // 8 again
  assert.strictEqual(r.outcome, 'point-win');
  assert.strictEqual(r.win, 200);
  assert.strictEqual(s.balance, 1100);
  assert.strictEqual(s.phase, 'comeout');
  assert.strictEqual(s.point, null);
}
// Seven-out loses; 11 is neutral in point phase
{
  const s = L.createGame({ balance: 1000, bet: 100 });
  L.roll(s, 3, 3);                    // point 6
  assert.strictEqual(L.roll(s, 5, 6).outcome, 'neutral'); // 11
  const r = L.roll(s, 3, 4);          // 7
  assert.strictEqual(r.outcome, 'seven-out');
  assert.strictEqual(s.balance, 900);
}
// Insufficient balance refused, balance untouched
{
  const s = L.createGame({ balance: 10, bet: 25 });
  assert.throws(() => L.roll(s, 3, 4), /insufficient balance/);
  assert.strictEqual(s.balance, 10);
  assert.strictEqual(s.wager, 0);
}
// Invalid faces refused
assert.throws(() => L.roll(L.createGame(), 0, 4), /1-6/);
assert.throws(() => L.roll(L.createGame(), 3, 7), /1-6/);
// Exact math constants
assert.ok(Math.abs(L.WIN_PROBABILITY - 244 / 495) < 1e-12);
assert.ok(Math.abs(L.HOUSE_EDGE - 7 / 495) < 1e-12);
// Duplicate-roll guard
const c = createRoundCoordinator();
c.begin();
assert.throws(() => c.begin(), /already in progress/);
c.finish();
c.begin(); c.finish();
console.log('round.test.js PASS', manifest.id);
