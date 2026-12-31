'use strict';
const assert=require('assert');const fs=require('fs');const path=require('path');
const adapter=require('../integration/adapter.js');const events=require('../integration/events.js');
let n=0;const ok=(c,m)=>{assert(c,m);n++};
ok(adapter.mode()==='local-demo','honest local-demo');
adapter.requestRound().then(()=>{throw new Error('must refuse')},e=>{ok(e.code==='unsupported','refuses');finish()});
ok(events.validateEvent('spin-settled',{win:10}),'event validates');
assert.throws(()=>events.validateEvent('nope',{}));n++;
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'..','game.json'),'utf8'));
ok(manifest.id==='glam-queens'&&manifest.math.authority==='local-demo','manifest honest');
ok(fs.existsSync(path.join(__dirname,'..',manifest.entry)),'entry exists');
const model=JSON.parse(fs.readFileSync(path.join(__dirname,'..','math','model.json'),'utf8'));
ok(model.authority==='local-demo'&&/94/.test(model.simulatedRTP),'math documented');
// no binary files in package
(function walk(d){fs.readdirSync(d).forEach(f=>{const p=path.join(d,f);
 if(fs.statSync(p).isDirectory())walk(p);
 else ok(!/\.(png|jpe?g|gif|ico)$/i.test(f) || /^(tile|icon|banner|preview)\.webp$/i.test(f.split('/').pop()),'no binary (lobby webp exempt): '+f);});})(path.join(__dirname,'..'));
function finish(){console.log('integration.test.js PASS ('+n+' assertions)')}
