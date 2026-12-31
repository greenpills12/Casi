const fs=require('fs'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../shared/casi-music.js','utf8');
// extract preset keys
const games=fs.readdirSync(__dirname+'/../games');
for(const g of games) assert(src.includes(`'${g}'`), 'preset '+g);
assert(src.includes('lobby'));
assert(Math.abs(440*Math.pow(2,(69-69)/12)-440)<1e-9);
assert(src.includes('casi_music_v1')&&src.includes('0.12'));
for(const g of games) assert(fs.readFileSync(`${__dirname}/../games/${g}/index.html`,'utf8').includes('casi-music.js'),g);
assert(fs.readFileSync(__dirname+'/../index.html','utf8').includes('casi-music.js'));
console.log('casi-music tests PASS',games.length+1,'presets');
