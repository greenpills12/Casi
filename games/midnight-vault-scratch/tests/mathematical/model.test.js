// Midnight Vault Scratch mathematical: model parses, RTP plausible when claimed.
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..');
const model = JSON.parse(fs.readFileSync(path.join(root, 'math', 'model.json'), 'utf8'));
const rtp = model.rtp ?? model.rtpTarget ?? model.targetRtp;
if (typeof rtp === 'number') assert(rtp > 0 && rtp <= 1.5, 'RTP ' + rtp);
console.log('midnight-vault-scratch mathematical OK');
