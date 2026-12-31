// Midnight Vault Scratch unit: package manifest + utils.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'game.json'), 'utf8'));
assert.strictEqual(manifest.id, 'midnight-vault-scratch');
assert.strictEqual(manifest.orientation, 'landscape');
const utils = require(path.join(root, 'src', 'utils.js'));
assert.strictEqual(utils.clamp(5, 0, 3), 3);
assert.strictEqual(utils.formatCoins(1234.6), '1,235');
console.log('midnight-vault-scratch unit OK');
