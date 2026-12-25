/* ===== DOORS AS SOLID THINGS =====
   A leaf swings away from whoever opens it, nobody passes until it is out of the way, and a leaf never cuts through a body:
   it stops against people and is pushed along by them. Host, guest and solo run the same code; only "open" travels. */
const LEAF = .96, D_REST = 1.75, D_PASS = .9, D_BODY = .24;
/* how far each leaf can turn, both ways, before it meets furniture or a wall */
function doorsInit(L) {
  const n = L.ents.length; L.da = new Float32Array(n); L.dq = new Int8Array(n).fill(1); L.dp = new Uint8Array(n); L.dt = new Float32Array(n); L.dm = new Float32Array(n * 2); L.dl = L.ents.filter(e => e.k === 'door');
  for (const e of L.dl) for (const q of [1, -1]) {
    const w = e.d === 'W', base = w ? -PI / 2 : 0, own = L.roomAt(e.x + (w ? .3 * q : 0), e.z - (w ? 0 : .3 * q)); let a = .15;
    for (; a < 2.9; a += .05) { let hit = 0; for (let r = .25; r <= LEAF && !hit; r += .1) { const f = base + a * q, x = (w ? e.x : e.cx) + Math.cos(f) * r, z = (w ? e.cz : e.z) - Math.sin(f) * r; if (a > .5 && a < 2.6 && L.roomAt(x, z) !== own) hit = 1; for (const b of L.boxes) if (x > b[0] - .03 && x < b[2] + .03 && z > b[1] - .03 && z < b[3] + .03) { hit = 1; break; } } if (hit) break; }
    L.dm[e.i * 2 + (q > 0 ? 0 : 1)] = a - .05;
  }
}
const doorMax = (L, i, q) => L.dm[i * 2 + (q > 0 ? 0 : 1)];
const doorSide = (L, e, q) => doorMax(L, e.i, q) < 1.2 && doorMax(L, e.i, -q) > doorMax(L, e.i, q) + .1 ? -q : q;
/* put every leaf where its state says, without a swing (new chapter, loaded save) */
function doorsReset(L, st) { if (!L.da) doorsInit(L); for (const e of L.dl) { const i = e.i, o = st[i] & 1; L.dq[i] = doorSide(L, e, e.flip ? -1 : 1); L.dp[i] = o; L.dt[i] = 0; L.da[i] = o ? Math.min(D_REST, doorMax(L, i, L.dq[i])) * L.dq[i] : 0; } }
function doorsTick(L, st, who, dt) {
  for (const e of L.dl) {
    const i = e.i, o = st[i] & 1; let s = L.da[i] * L.dq[i]; if (!o) { L.dp[i] = 0; L.dt[i] = 0; if (s <= 0) continue; }
    const w = e.d === 'W', hx = w ? e.x : e.cx, hz = w ? e.cz : e.z;
    if (o && s < .02 && !L.dp[i]) { let b = null, bd = 9; for (const p of who) { const d = dist2(p.x, p.z, e.x, e.z); if (d < bd) { bd = d; b = p; } } const v = b ? w ? b.x - e.x : e.z - b.z : 0; L.dq[i] = doorSide(L, e, b ? v > 0 ? -1 : 1 : e.flip ? -1 : 1); s = 0; }
    const q = L.dq[i], mx = doorMax(L, i, q); let T = o ? Math.min(D_REST, mx) : 0;
    for (let k = 0; k < 2; k++) for (const p of who) {
      const dx = p.x - hx, dz = p.z - hz, d = Math.sqrt(dx * dx + dz * dz); if (d >= LEAF + D_BODY || d < .05) continue;
      const b = wrapA(Math.atan2(-dz, dx) - (w ? -PI / 2 : 0)) * q, m = d <= LEAF ? Math.asin(Math.min(1, D_BODY / d)) : Math.acos(clamp((d * d + LEAF * LEAF - D_BODY * D_BODY) / (2 * d * LEAF), -1, 1)), lo = b - m, hi = b + m; if (hi <= 0) continue;
      if (s > lo && s < hi) { if (s >= b || lo < 0) { if (o || s > .3) s = Math.min(hi, mx); } else s = lo; }
      if (s <= lo) T = Math.min(T, lo); else if (s >= hi && lo > -.6) T = Math.max(T, Math.min(hi, mx));
    }
    s = damp(s, T, o ? 7 : 11, dt); if (Math.abs(s - T) < .006) s = T; L.da[i] = Math.max(0, s) * q; if (o) { L.dt[i] += dt; if (s >= Math.min(D_PASS, mx - .05) || L.dt[i] > .9) L.dp[i] = 1; }
  }
}
/* everyone a leaf can touch */
const BODIES = [];
function bodies(S) { BODIES.length = 0; for (const p of S.p) if (p.on && p.hide < 0 && !p.dead) BODIES.push(p); if (S.m.on) BODIES.push(S.m); return BODIES; }
