// loads the simulation half of the game (no DOM) for headless tests
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = () => { const d = path.join(__dirname, '../src/'); const f = ['00_config', '10_core', '30_level', '40_sim', '42_doors', '35_chapters', '36_chapters2'];
  const src = f.map(n => fs.readFileSync(d + n + '.js', 'utf8')).join('\n') + '\n;globalThis.G={TXT,LINES,ITEMS,ITEM,SNDS,SND,EV,BT,SC,MS,PROPS,Level,Sim,CH,buildChapter,entReady,entDone,movePlayer,dist,dist2,REACH,TICK,setLang:l=>LANG=l};';
  const c = { console, Math, performance, Float32Array, Int32Array, Uint32Array, Uint8Array, Int16Array, Int8Array }; vm.createContext(c); vm.runInContext(src, c, { filename: 'sim.js' }); return c.G; };
