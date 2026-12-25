const G = require('./load.cjs')(); let bad = 0;
// usage: levels.cjs            all chapters in parallel;  levels.cjs <ch>  one chapter;  levels.cjs <ch> map
if (process.argv[2] == null) { const { spawnSync, spawn } = require('child_process'); let n = 6; for (let c = 0; c < 6; c++) spawn('node', [__filename, c], { stdio: 'inherit' }).on('exit', q => { if (q) process.exitCode = 1; }); return; }
const only = +process.argv[2], map = process.argv[3] ? only : null;
for (let ch = only; ch <= only; ch++) for (let seed = 1; seed <= (map ? 1 : 20); seed++) for (const coop of [0, 1]) {
  const L = G.buildChapter(ch, seed, coop), s = G.CH[ch].start;
  if (map == ch && !coop) { for (let j = 0; j < L.NH; j++) { let r = ''; for (let i = 0; i < L.NW; i++) { const n = j * L.NW + i; let c = L.nav[n] ? (L.navDoor[n] >= 0 ? 'D' : '.') : L.roomAt(i / 2, j / 2) ? '#' : ' '; r += c; } console.log(String(j / 2).padStart(5), r); } for (const e of L.ents) if (e.id) console.log(e.k, e.id, e.x, e.z); }
  const reach = new Set(), out = new Int32Array(9000);
  for (const e of L.ents) {
    if (e.k === 'door') continue; if (!L.roomAt(e.x, e.z)) { console.log('VOID', ch, e.k, e.id, e.x, e.z); bad++; continue; }
    // a standing node with LOS inside reach
    let ok = 0; for (let j = Math.round(e.z * 2) - 4; j <= Math.round(e.z * 2) + 4 && !ok; j++) for (let i = Math.round(e.x * 2) - 4; i <= Math.round(e.x * 2) + 4 && !ok; i++) { const n = j * L.NW + i; if (i < 0 || j < 0 || !L.nav[n]) continue; const x = i / 2, z = j / 2; if (Math.hypot(x - e.x, z - e.z) > 1.7 || L.los(x, z, e.x, e.z, null) < .9) continue; if (L.path(s[0][0], s[0][1], x, z, out, null)) ok = 1; }
    if (!ok) { console.log('UNREACHABLE ch', ch + 1, e.k, e.type || '', e.id, e.x, e.z, 'seed', seed); bad++; }
  }
  for (const r of L.rooms) { let ok = 0; for (let k = 0; k < 40 && !ok; k++) { const n = L.randNode(r.i); if (n >= 0 && L.path(s[0][0], s[0][1], n % L.NW / 2, (n / L.NW | 0) / 2, out, null)) ok = 1; } if (!ok) { console.log('ROOM UNREACHABLE ch', ch + 1, r.name); bad++; } }
}
console.log(bad ? 'BAD ' + bad : 'ch' + (only + 1) + ' level ok, lines ' + G.LINES.length + ' texts ' + G.TXT.length); process.exit(bad ? 1 : 0);
