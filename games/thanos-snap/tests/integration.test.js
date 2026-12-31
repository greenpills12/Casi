const assert=require('assert');const fs=require('fs');const path=require('path');
const A=require('../integration/adapter.js');const E=require('../integration/events.js');
let n=0;const ok=(c,m)=>{assert(c,m);n++;};
ok(A.mode()==='local-demo','local demo mode');
let loc={};A.exitToLobby({location:loc});
ok(loc.href==='https://greenpills12.github.io/Casi/','home destination exact');
A.requestRound().then(()=>{throw new Error('should reject');},e=>{ok(e.code==='unsupported','no fake server round');});
ok(E.validateEvent('gem-collected',{gem:'gem-red'}),'gem event valid');
ok(E.validateEvent('snap-top-prize',{prize:1000}),'snap event valid');
assert.throws(()=>E.validateEvent('nope',{}));n++;
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
ok(html.includes('https://greenpills12.github.io/Casi/'),'home link in page');
ok(html.includes('<title>Thanos Snap</title>'),'title spelling');
ok(!/src="http|href="http(?!s:\/\/greenpills12)/.test(html),'no CDN/external assets');
// no binary files in game folder
(function walk(dir){fs.readdirSync(dir,{withFileTypes:true}).forEach(e=>{
  const p=path.join(dir,e.name);
  if(e.isDirectory())walk(p);
  else ok(!/\.(png|jpe?g|gif|ico)$/i.test(e.name) || /^(tile|icon|banner|preview)\.webp$/i.test(e.name.split('/').pop()),'no binary (lobby webp exempt): '+e.name);
});})(path.join(__dirname,'..'));
console.log('integration PASS',n,'assertions');
