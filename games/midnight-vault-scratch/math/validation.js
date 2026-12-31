// Midnight Vault Scratch — validate math/model.json shape. Run: node math/validation.js
'use strict';
const fs = require('fs'), path = require('path');
const model = JSON.parse(fs.readFileSync(path.join(__dirname, 'model.json'), 'utf8'));
if (!model || typeof model !== 'object') throw new Error('model.json must be an object');
const rtp = model.rtp ?? model.rtpTarget ?? model.targetRtp;
if (typeof rtp === 'number' && !(rtp > 0 && rtp <= 1.5))
  throw new Error('implausible RTP in model.json: ' + rtp);
console.log('midnight-vault-scratch math model OK' + (rtp ? ' (RTP ' + rtp + ')' : ' (no RTP claimed)'));
