'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'); let n=0; const ok=(c,m)=>{assert(c,m);n++;};
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
ok(html.includes('https://greenpills12.github.io/Casi/'),'home URL exact');
ok(html.includes('<title>Limbo</title>'),'title');
ok(!/cinzel/i.test(html),'no Cinzel in html');
['ui/style.css','ui/type.css','ui/assets.css','ui/layout.js','src/state.js','src/game.js','src/main.js'].forEach(f=>{
 ok(fs.existsSync(path.join(root,f)),'exists '+f);
 ok(!/cinzel/i.test(fs.readFileSync(path.join(root,f),'utf8')),'no Cinzel '+f);});
const adapter=require('../integration/adapter.js');
ok(adapter.mode()==='local-demo','adapter mode');
let href=''; adapter.exitToLobby({location:{set href(v){href=v;}}});
ok(href==='https://greenpills12.github.io/Casi/','exitToLobby URL');
const ev=require('../integration/events.js');
ok(ev.validateEvent('roll-settled',{result:2.5}),'event ok');
assert.throws(()=>ev.validateEvent('nope',{})); n++;
const game=JSON.parse(fs.readFileSync(path.join(root,'game.json'),'utf8'));
ok(game.id==='limbo'&&game.name==='Limbo','manifest');
const model=JSON.parse(fs.readFileSync(path.join(root,'math/model.json'),'utf8'));
ok(model.rtpPercent===97&&model.houseEdgePercent===3,'math honest');
// no binary files in game folder
(function walk(d){fs.readdirSync(d,{withFileTypes:true}).forEach(e=>{const p=path.join(d,e.name);
 if(e.isDirectory())walk(p); else ok(!/\.(png|jpe?g|gif|ico)$/i.test(e.name) || /^(tile|icon|banner|preview)\.webp$/i.test(e.name.split('/').pop()),'no binary (lobby webp exempt) '+p);});})(root);
console.log('integration PASS',n,'assertions');
