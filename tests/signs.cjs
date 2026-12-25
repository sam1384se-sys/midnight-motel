// chapter 2 (and only chapter 2) has names: every way into a named room must carry one, every arrow must point the right way: node signs.cjs
const fs = require('fs'), path = require('path'), vm = require('vm'), d = path.join(__dirname, '../src/'), rd = n => fs.readFileSync(d + n + '.js', 'utf8');
const pics = rd('60b_pictures'); const src = ['00_config', '10_core', '30_level', '40_sim', '42_doors', '35_chapters', '36_chapters2'].map(rd).join('\n') + pics.slice(0, pics.indexOf('/* one name board')) + '\n;globalThis.G={TXT,CH,N,RN,PLATES,PROWS,PI,plateOf,isCorr,buildChapter};';
const c0 = { console, Math, performance, Float32Array, Int32Array, Uint32Array, Uint8Array, Int16Array, Int8Array }; vm.createContext(c0); vm.runInContext(src, c0); const { TXT, CH, N, RN, PLATES, PROWS, PI, plateOf, isCorr, buildChapter } = c0.G;
if (PLATES.length > PROWS * 6) { console.log('FAIL too many plates'); process.exit(1); }
const R = (() => {
    const out = [], name = i => TXT[i] ? TXT[i][1] : '-';
    for (let ch = 0; ch < CH.length; ch++) {
      const L = buildChapter(ch, 5, 0), bad = []; let doors = 0, arrows = 0; if (!!L.names !== (ch === 1)) bad.push('names belong to chapter 2 only'); if (ch !== 1) { if (L.ways.length) bad.push('arrow boards outside chapter 2'); out.push([ch + 1, 0, 0, bad]); continue; }
      for (const e of L.ents) if (e.k === 'door' && e.style !== 5) { const a = e.d === 'N' ? [L.roomAt(e.cx + .5, e.cz - .5), L.roomAt(e.cx + .5, e.cz + .5)] : [L.roomAt(e.cx - .5, e.cz + .5), L.roomAt(e.cx + .5, e.cz + .5)]; if (!a[0] || !a[1]) { bad.push('door to nowhere ' + e.id); continue; } if (a[0].n === a[1].n) continue; doors++; for (const q of a) if (plateOf(q) < 0 && !isCorr(q) && !q.out) bad.push('no name for ' + name(q.n) + ' at ' + e.id); }
      /* arrows: walk the real way (doors count as open) and see which side the first metres lead to */
      const W = L.W, HH = L.H, free = (x, z, d) => d === 0 ? x + 1 < W && [0, 2].includes(L.eW[z * (W + 1) + x + 1]) && L.cell[z * W + x + 1] >= 0 : d === 1 ? x > 0 && [0, 2].includes(L.eW[z * (W + 1) + x]) && L.cell[z * W + x - 1] >= 0 : d === 2 ? z + 1 < HH && [0, 2].includes(L.eN[(z + 1) * W + x]) && L.cell[(z + 1) * W + x] >= 0 : z > 0 && [0, 2].includes(L.eN[z * W + x]) && L.cell[(z - 1) * W + x] >= 0, D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const w of L.ways) { const a = w.rot * PI / 2, nx = Math.round(Math.sin(a)), nz = Math.round(Math.cos(a)), sx = Math.floor(w.x + nx * .8), sz = Math.floor(w.z + nz * .8); for (const [k, d] of w.rows) { arrows++; const pi = PLATES.indexOf(k); if (pi < 0) { bad.push('no plate ' + k); continue; }
        const far = (x0, z0) => { const st = z0 * W + x0, dd = new Map([[st, 0]]), Q = [st]; for (let i = 0; i < Q.length; i++) { const c = Q[i], x = c % W, z = (c / W) | 0, r = L.rooms[L.cell[c]]; if (r.out ? N[k] === r.n : plateOf(r) === pi) return dd.get(c); for (let j = 0; j < 4; j++) if (free(x, z, j)) { const t = c + D[j][0] + D[j][1] * W; if (!dd.has(t)) { dd.set(t, dd.get(c) + 1); Q.push(t); } } } return 1e9; };
        const best = far(sx, sz), [ux, uz] = d === 'U' ? [-nx, -nz] : d === 'R' ? [nz, -nx] : [-nz, nx]; let go = 1e9; /* any spot up to 5 m that way, not further back than the reader stands */
        for (let i = 1; i <= 5; i++) for (let q = -3; q <= 3; q++) { const x = sx + ux * i + uz * q, z = sz + uz * i + ux * q, c = L.cell[z * W + x]; if (c >= 0) go = Math.min(go, far(x, z) + Math.abs(i) + Math.abs(q)); }
        if (best > 1e8 || go > best * 1.25 + 3) bad.push(`board (${w.x.toFixed(1)}, ${w.z.toFixed(1)}) ${k} ${d}: ${go} m that way, ${best} m at best`); } }
      out.push([ch + 1, doors, arrows, bad]);
    } return out;
})();
  let n = 0; for (const [c, d, a, bad] of R) { n += bad.length; console.log(`chapter ${c}: ${d} doors, ${a} arrows`, bad.length ? '\n  ' + bad.join('\n  ') : 'ok'); } process.exit(n ? 1 : 0);
