// Midnight Vault Scratch visual: landscape design contract recorded.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const theme = JSON.parse(fs.readFileSync(path.join(root, 'config', 'theme.json'), 'utf8'));
assert.deepStrictEqual(theme.designSizes, [[918,426],[800,360]]);
console.log('midnight-vault-scratch visual-contract OK');
