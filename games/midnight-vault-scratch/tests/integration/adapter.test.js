// Midnight Vault Scratch integration: adapter/events/session/connector surfaces exist.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
for (const f of ['integration/adapter.js','integration/events.js',
                 'integration/session.js','integration/connector.js'])
  assert(fs.existsSync(path.join(root, f)), f);
console.log('midnight-vault-scratch integration-surface OK');
