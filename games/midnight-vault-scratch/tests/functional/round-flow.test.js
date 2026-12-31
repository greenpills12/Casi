// Midnight Vault Scratch functional: entry shell wires the package together.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8') +
  fs.readFileSync(path.join(root, 'src', 'main.js'), 'utf8') +
  fs.readFileSync(path.join(root, 'integration', 'adapter.js'), 'utf8');
assert(html.includes('https://greenpills12.github.io/Casi/'), 'home URL');
assert(/user-scalable=no/.test(html), 'non-zoomable');
console.log('midnight-vault-scratch functional OK');
