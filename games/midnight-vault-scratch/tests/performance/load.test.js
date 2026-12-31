// Midnight Vault Scratch performance: entry + style stay within sane static budgets.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const bytes = ['index.html','ui/style.css','src/main.js','src/state.js']
  .reduce((n, f) => n + fs.statSync(path.join(root, f)).size, 0);
assert(bytes < 4_000_000, 'static payload ' + bytes);
console.log('midnight-vault-scratch performance OK (' + bytes + ' bytes core)');
