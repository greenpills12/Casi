'use strict';const assert=require('assert'),fs=require('fs'),path=require('path');let n=0;const ok=(v,m)=>{assert(v,m);n++};
const root=path.join(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
ok(html.includes('https://greenpills12.github.io/Casi/'),'home URL');ok(html.includes('Neon Brick Breaker'),'title');ok(!/cinzel/i.test(html),'no hated font');
const adapter=require('../integration/adapter.js');ok(adapter.mode()==='local-demo','adapter mode');
let files=[];(function walk(d){fs.readdirSync(d).forEach(f=>{const p=path.join(d,f);fs.statSync(p).isDirectory()?walk(p):files.push(p)})})(root);
ok(!files.some(f=>/\.(png|jpe?g|gif|ico)$/i.test(f)||(/\.webp$/i.test(f)&&!/^(tile|icon|banner|preview)\.webp$/i.test(f.split('/').pop()))),'no binaries');
ok(JSON.parse(fs.readFileSync(path.join(root,'game.json'))).id==='neon-brick-breaker','manifest');
ok(JSON.parse(fs.readFileSync(path.join(root,'math/model.json'))).type==='skill-arcade','math honesty');
console.log('integration PASS',n,'assertions');
