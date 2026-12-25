/* ===== PLACEMENT: every loose thing rests on the real surface under it, every wall thing sits in front of whatever covers the wall =====
   Purely visual: the rules of the game keep using e.x / e.z; the picture uses e.wx, e.wy, e.wz, e.ry. */
const LOOSE = new Set(['bell', 'reg', 'book', 'phone', 'bag', 'torch', 'key', 'crowbar', 'bottle', 'cell', 'matchbox', 'carbat', 'photo', 'note', 'ice', 'rope']), SMALL = new Set(['samovar', 'musicbox', 'bottles', 'candle']);
/* triangles of one placed piece of furniture, in world space */
function solidOf(L, p) {
  if (p.tri) return p.tri; const mb = new MB(), r = L.roomAt(p.x, p.z), T = []; if (PM[p.type]) { mb.at(p.x, floorY(r) + (p.y || 0), p.z).ry(p.rot * PI / 2); PM[p.type](mb, p, 0); }
  for (let i = 0; i < mb.idx.length; i += 3) for (let k = 0; k < 3; k++) { const f = mb.idx[i + k] * 10; T.push(mb.F[f], mb.F[f + 1], mb.F[f + 2]); } return p.tri = T;
}
const nearProps = (L, x, z, r, skip) => L.props.filter(p => p !== skip && Math.abs(p.x - x) < r + Math.max(p.hx, (p.w || 0) / 2) && Math.abs(p.z - z) < r + Math.max(p.hz, (p.w || 0) / 2) && p.type !== 'puddle');
/* every height where the vertical line through (x, z) meets a triangle */
function heights(T, x, z, out) {
  for (let i = 0; i < T.length; i += 9) {
    const ax = T[i] - x, az = T[i + 2] - z, bx = T[i + 3] - x, bz = T[i + 5] - z, cx = T[i + 6] - x, cz = T[i + 8] - z, u = bx * cz - bz * cx, v = cx * az - cz * ax, w = ax * bz - az * bx;
    if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue; const d = u + v + w; if (Math.abs(d) < 1e-9) continue; out.push((T[i + 1] * u + T[i + 4] * v + T[i + 7] * w) / d);
  } return out;
}
/* how far a horizontal line from the wall (nx, nz) runs before it leaves the last triangle */
function reachOut(T, x, y, z, nx, nz, max) {
  let far = 0; for (let i = 0; i < T.length; i += 9) {
    const P = k => { const X = T[i + k * 3] - x, Y = T[i + k * 3 + 1] - y, Z = T[i + k * 3 + 2] - z; return [X * nz - Z * nx, Y, X * nx + Z * nz]; }, a = P(0), b = P(1), c = P(2);
    const u = b[0] * c[1] - b[1] * c[0], v = c[0] * a[1] - c[1] * a[0], w = a[0] * b[1] - a[1] * b[0]; if ((u < 0 || v < 0 || w < 0) && (u > 0 || v > 0 || w > 0)) continue; const d = u + v + w; if (Math.abs(d) < 1e-9) continue; const t = (a[2] * u + b[2] * v + c[2] * w) / d; if (t > far && t < max) far = t;
  } return far;
}
const boxOf = f => { const m = new MB(); f(m); const b = [9, 9, 9, -9, -9, -9]; for (const i of m.idx) for (let k = 0; k < 3; k++) { const v = m.F[i * 10 + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } return b; };
/* find the spot closest to (x, z) where a hx * hz footprint lies flat with free space above it */
function restOn(L, x, z, y, fy, b, ry, taken, skip, R = .95) {
  const c = Math.cos(ry), s = Math.sin(ry), N = nearProps(L, x, z, R + .4, skip).map(p => solidOf(L, p)), room = L.roomAt(x, z), H = b[4] - b[1], mx = (b[0] + b[3]) / 2, mz = (b[2] + b[5]) / 2, ex = (b[3] - b[0]) / 2 * .94, ez = (b[5] - b[2]) / 2 * .94, S = []; for (const i of [0, -1, 1]) for (const j of [0, -1, 1]) S.push([(mx + i * ex) * c + (mz + j * ez) * s, -(mx + i * ex) * s + (mz + j * ez) * c]); const rad = Math.hypot(ex, ez);
  let best = null, bs = 1e9; for (let q = 0; q <= R + 1e-6; q += .08) { if (q > bs) break; const n = q ? Math.max(6, Math.round(TAU * q / .12)) : 1; for (let k = 0; k < n; k++) {
    const X = x + Math.cos(k / n * TAU) * q, Z = z + Math.sin(k / n * TAU) * q; let lo = 1e9, hi = -1e9, ok = 1; for (const [u, v] of S) { const px = X + u, pz = Z + v; if (L.roomAt(px + Math.sign(u) * .1, pz) !== room || L.roomAt(px, pz + Math.sign(v) * .1) !== room) { ok = 0; break; } let t = fy; const hs = []; for (const T of N) heights(T, px, pz, hs); for (const h of hs) if (h > t && h <= fy + y + .4) t = h; for (const h of hs) if (h > t + .02 && h < t + H + .12) { ok = 0; break; } if (!ok) break; if (t < lo) lo = t; if (t > hi) hi = t; }
    if (!ok || hi - lo > .045) continue; let hit = 0; for (const o of taken) if (Math.abs(o[2] - hi) < .5 && Math.hypot(o[0] - X, o[1] - Z) < o[3] + rad + .02) hit = 1; if (hit) continue; const h = hi - fy, want = y > .3, sc = q + Math.abs(h - y) * (want ? 1.1 : 3) + (want && h < .2 ? 1.2 : 0); if (sc < bs) { bs = sc; best = [X, Z, hi]; }
  } } if (best) taken.push([best[0], best[1], best[2], rad]); return best;
}
function settleProps(L) { for (const p of L.props) if (p.y > 0 && SMALL.has(p.type)) { const fy = floorY(L.roomAt(p.x, p.z)), b = boxOf(m => PM[p.type](m, p, 0)), hs = []; for (const q of nearProps(L, p.x, p.z, .1, p)) heights(solidOf(L, q), p.x, p.z, hs); let t = -1; for (const h of hs) if (h > t && h < fy + p.y + .3) t = h; if (t > fy) p.y = t - fy - b[1]; p.tri = null; } }
function placeEnts(L) {
  const W = L.W, taken = []; for (const p of L.props) if (p.y > 0 && SMALL.has(p.type)) taken.push([p.x, p.z, floorY(L.roomAt(p.x, p.z)) + p.y, .17]);
  for (const e of L.ents) { const mesh = e.k === 'note' ? 'note' : e.mesh; e.ry = (e.rot || 0) * PI / 2; e.fy = floorY(L.rooms[e.room]); e.wx = e.x; e.wz = e.z; e.wy = e.y + e.fy; e.ty = e.y; e.onWall = 0; if (e.k === 'door' || e.k === 'cont' || e.k === 'hide') { e.wy = e.fy; continue; } if (!mesh) continue;
    if (e.in) { const h = L.id[e.in]; e.wx = h.wx; e.wz = h.wz; e.wy = h.wy + .3; e.ry = h.ry; e.ty = e.wy - e.fy + .06; continue; }
    if (e.at) { e.wx = e.at[0]; e.wy = e.at[1] + e.fy; e.wz = e.at[2]; e.ry = (e.at[3] || 0) * PI / 2; e.ty = e.at[1] > .2 ? e.at[1] : e.y; if (e.k === 'note') e.onWall = 1; continue; }
    if (e.y >= 1.05 || mesh === 'broom') { const X = Math.floor(e.x), Z = Math.floor(e.z); let bd = .85, b = null; for (const [d, k, rx, wx, wz, nx, nz] of [[e.z - Z, L.eN[Z * W + X], 0, e.x, Z + .078, 0, 1], [Z + 1 - e.z, L.eN[(Z + 1) * W + X], 2, e.x, Z + .922, 0, -1], [e.x - X, L.eW[Z * (W + 1) + X], 1, X + .078, e.z, 1, 0], [X + 1 - e.x, L.eW[Z * (W + 1) + X + 1], 3, X + .922, e.z, -1, 0]]) if ((k === 1 || k === 3) && d < bd) { bd = d; b = [rx, wx, wz, nx, nz]; }
      if (b) { e.ry = b[0] * PI / 2; e.wx = b[1]; e.wz = b[2]; e.onWall = 1; if (mesh === 'broom') { e.wy = e.fy; continue; } let o = 0; for (const p of nearProps(L, e.wx, e.wz, .9)) for (const s of [-.07, 0, .07]) for (const h of [-.08, 0, .08]) o = Math.max(o, reachOut(solidOf(L, p), e.wx + s * b[4], e.wy + h, e.wz + s * b[3], b[3], b[4], .8)); e.wx += b[3] * o; e.wz += b[4] * o; e.off = o; const m = e.k === 'note' ? 'notew' : e.mesh, q = boxOf(k => DM[m](k, 0, e.v)), k = Math.max(0, Math.min(.05, -q[2])); if (mesh !== 'valve' && mesh !== 'lever') { e.wx += b[3] * k; e.wz += b[4] * k; } } if (e.onWall) continue; }
    if (!LOOSE.has(mesh)) continue; const b = boxOf(m => DM[mesh](m, 0, e.v)); if (e.k === 'note') e.ry += .4; const s = restOn(L, e.x, e.z, e.y, e.fy, b, e.ry, taken); if (s) { e.wx = s[0]; e.wz = s[1]; e.wy = s[2] - b[1] + .002; e.ty = s[2] - e.fy + (b[4] - b[1]) / 2; } else e.lost = 1;
  }
  for (const p of L.props) p.tri = null;
}
