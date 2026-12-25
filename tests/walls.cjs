// pictures, clocks, frames and wall objects: flat on a plain wall, clear of doors, windows, corners, furniture and each other: node walls.cjs [-v]
const G = require('./load.cjs')(), v = process.argv.includes('-v'); let bad = 0, n = 0;
// [half width, bottom, top]
const WP = { paint: [.42, 1.3, 1.95], clock: [.2, 1.9, 2.3], keyrack: [.6, 1, 2], poster: [.36, 1.1, 2] };
const TALL = { wardrobe: 1.9, locker: 1.9, shelf: 1.9, tv: 1.2, fridge: 1.8, vending: 1.9, boiler: 2, curtain: 2, plant: 1.2, pipes: 2.6, partition: 2 };
for (let ch = 0; ch < 6; ch++) for (const co of [0, 1]) for (let seed = 1; seed <= 12; seed++) {
  const S = new G.Sim(ch, seed, co); S.begin(); const L = S.L, W = L.W, items = [];
  for (const p of L.props) if (WP[p.type]) items.push({ t: p.type, x: p.x, z: p.z, r: p.rot & 3, b: p.po != null ? [.48, 1.27, 1.92] : WP[p.type], p }); for (const e of L.ents) if (e.mesh === 'frame') items.push({ t: 'frame', x: e.x, z: e.z, r: (e.rot || 0) & 3, b: [.26, 1.27, 1.93] });
  for (const p of items) { n++; const nx = [0, 1, 0, -1][p.r], nz = [1, 0, -1, 0][p.r], hz = !(p.r & 1), why = [], u = hz ? p.x : p.z, w = hz ? p.z : p.x, line = Math.round(w - (hz ? nz : nx) * .1), gap = (w - line) * (hz ? nz : nx) - .078;
    if (gap < 0 || gap > .05) why.push('gap to the wall ' + gap.toFixed(2)); const h = p.b[0] + .05;
    for (let i = Math.floor(u - h); i <= Math.floor(u + h); i++) { const k = hz ? L.eN[line * W + i] : L.eW[i * (W + 1) + line]; if (k !== 1) why.push(['no wall', '', 'on a door', 'on a window', 'rail'][k] + ' at ' + i); }
    for (const q of L.props) { if (q === p.p) continue; const top = WP[q.type] ? 9 : TALL[q.type]; if (!top || top < p.b[1]) continue; const du = Math.abs((hz ? q.x : q.z) - u), dw = ((hz ? q.z : q.x) - line) * (hz ? nz : nx); const hu = WP[q.type] ? WP[q.type][0] : hz ? q.hx : q.hz; if (dw > 0 && dw < .75 && du < hu + p.b[0] && !(WP[q.type] && (WP[q.type][1] > p.b[2] || WP[q.type][2] < p.b[1]))) why.push('behind ' + q.type); }
    for (const e of L.ents) { if (e.mesh === 'frame' && p.t === 'frame' || !e.mesh && e.k !== 'keypad' || p.t === 'keyrack' && e.id === 'rack' || e.y < p.b[1] - .1 || e.y > p.b[2] + .1) continue; const du = Math.abs((hz ? e.x : e.z) - u), dw = ((hz ? e.z : e.x) - line) * (hz ? nz : nx); if (dw > -.05 && dw < .45 && du < p.b[0] + .16) why.push('covers ' + (e.id || e.mesh)); }
    if (why.length) { bad++; if (seed < 3 || v) console.log('FAIL', 'ch' + (ch + 1), co ? 'coop' : 'solo', 'seed', seed, p.t, p.x.toFixed(2), p.z.toFixed(2), 'r' + p.r, why.join(', ')); } } }
console.log(n + ' wall objects, ' + bad + ' wrong'); process.exit(bad ? 1 : 0);
