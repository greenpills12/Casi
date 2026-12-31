'use strict';
const assert=require('assert'); const fs=require('fs'); const path=require('path');
let n=0; const ok=(c,m)=>{assert(c,m);n++;};
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
ok(html.includes('https://greenpills12.github.io/Casi/'),'exact home URL');
ok(!/cinzel/i.test(html+fs.readFileSync(path.join(root,'ui/style.css'),'utf8')+fs.readFileSync(path.join(root,'ui/type.css'),'utf8')),'no Cinzel');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'game.json'),'utf8'));
ok(manifest.id==='andar-bahar' && manifest.name==='Andar Bahar','manifest');
const math=JSON.parse(fs.readFileSync(path.join(root,'math/model.json'),'utf8'));
ok(Math.abs(math.exactProbabilities.andar+math.exactProbabilities.bahar-1)<1e-9,'probabilities sum to 1');
const adapter=require('../integration/adapter.js');
ok(adapter.HOME_URL==='https://greenpills12.github.io/Casi/','adapter home');
/* no binary files in game folder */
function walk(d){ return fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]); }
const files=walk(root);
ok(!files.some(f=>/\.(png|jpe?g|gif|ico)$/i.test(f)||(/\.webp$/i.test(f)&&!/^(tile|icon|banner|preview)\.webp$/i.test(f.split('/').pop()))),'no binary files');
ok(files.length>=12,'file count '+files.length);
console.log('integration PASS ('+n+' assertions)');
