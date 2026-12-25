// autopilot used by the headless playthrough and by the browser test
module.exports = function makeBot(G, S, pi, o = {}) {
  const nodes = new Int32Array(20000); const inp = { mx: 0, mz: 0, yaw: 0, pitch: 0, btn: 0, tgt: 255 }; let n = 0, k = 0, rp = 0, gx = 0, gz = 0, useT = 0, stuck = 0, lx = 0, lz = 0, side = 0, calm = 0;
  const B = G.BT, doorCost = d => S.ent[d] & 16 ? -1 : S.ent[d] & 2 && !(S.L.ents[d].lock && S.has(S.L.ents[d].lock)) || S.ent[d] & 8 && !S.has('crowbar') ? -1 : .2;
  const near = (p, x, z, r) => G.dist(p.x, p.z, x, z) < r;
  function stand(e, p) { const L = S.L; let b = -1, bd = 1e9; for (let j = Math.round(e.z * 2) - 4; j <= Math.round(e.z * 2) + 4; j++) for (let i = Math.round(e.x * 2) - 4; i <= Math.round(e.x * 2) + 4; i++) { const m = j * L.NW + i; if (i < 0 || j < 0 || !L.nav[m]) continue; const x = i / 2, z = j / 2, d = Math.hypot(x - e.x, z - e.z); if (d > 1.6 || L.los(x, z, e.x, e.z, S.ent) < .9) continue; if (d < bd) { const c = L.path(p.x, p.z, x, z, L.pathBuf, doorCost); if (c) { bd = d; b = m; } } } return b < 0 ? null : [b % L.NW / 2, (b / L.NW | 0) / 2]; }
  function go(p, x, z, run) {
    const L = S.L; if (rp-- <= 0 || gx !== x || gz !== z) { n = L.path(p.x, p.z, x, z, nodes, doorCost); k = 1; rp = 15; gx = x; gz = z; if (!n) { bot.fail = 'no path ' + x + ',' + z; return false; } bot.fail = 0; }
    if (k >= n) return true; const c = nodes[k], tx = c % L.NW / 2, tz = (c / L.NW | 0) / 2, d = G.dist(p.x, p.z, tx, tz); const dr = L.navDoor[c];
    if (dr >= 0 && !(S.ent[dr] & 1) && d < 1.2) { inp.tgt = dr; inp.btn |= useT++ % 10 < 5 ? B.USE : 0; inp.mz = 0; return false; }
    if (d < .16) k++; inp.yaw = Math.atan2(-(tx - p.x), -(tz - p.z)); inp.mz = 127; if (run) inp.btn |= B.RUN;
    if (S.tick % 30 === 0) { if (G.dist(p.x, p.z, lx, lz) < .1) { stuck++; side = 25; } else stuck = 0; lx = p.x; lz = p.z; } if (side > 0) { side--; inp.mx = side > 12 ? 100 : -100; } if (stuck > 20) { bot.fail = 'stuck at ' + p.x.toFixed(1) + ',' + p.z.toFixed(1); }
    return false;
  }
  let ue, us; function useEnt(p, e) { if (ue !== e || S.tick % 45 === 0) { ue = e; us = stand(e, p); } const s = us; if (!s) { bot.fail = 'cannot stand at ' + (e.id || e.k + e.i); return; } if (!near(p, s[0], s[1], p.he === e.i && p.hold > 0 ? .9 : .35)) { go(p, s[0], s[1], bot.run); return; } inp.tgt = e.i; if (e.k === 'keypad') { S.act(pi, e.i, e.code); return; } if (e.k === 'gauge') { inp.btn |= p.gv > (e.lo + e.hi) / 2 - .02 && p.gv < e.hi - .02 ? 0 : B.USE; return; } inp.btn |= e.hold || e.k === 'lever' ? B.USE : useT++ % 8 < 4 ? B.USE : 0; }
  const bot = { fail: 0, run: 0, step() {
    const p = S.p[pi], q = S.q[S.step], L = S.L, m = S.m; inp.mx = inp.mz = 0; inp.btn = o.dark ? 0 : B.FLASH; inp.tgt = 255; inp.pitch = 0; if (!q || p.dead || p.down) return inp; const mate = S.p[1 - pi]; bot.run = o.run || m.rage;
    if (p.hp < 2 && p.bands > 0 && (!m.on || G.dist(p.x, p.z, m.x, m.z) > 6)) inp.btn |= B.HEAL;
    // fear: a cautious (not clever) player
    if (o.careful && m.on && !m.rage) { const d = G.dist(p.x, p.z, m.x, m.z);
      if (p.hide >= 0) { if (d < 3.4) inp.btn |= B.CROUCH; if (m.st === 4 || m.st === 2 || d < 7) calm = 0; else calm++; if (calm < 60 && !(d > 14)) return inp; inp.btn |= S.tick % 6 < 3 ? B.HIDE : 0; return inp; }
      calm = 0; if (m.st === 4 || (d < 7 && m.st !== 7)) { let b = null, bd = 1e9; for (const e of L.ents) if (e.k === 'hide' && !S.ent[e.i]) { const dd = G.dist(p.x, p.z, e.x, e.z); if (dd < bd && G.dist(e.x, e.z, m.x, m.z) > 2) { bd = dd; b = e; } } if (b && (m.st === 4 || bd < 9)) { if (bot.hb !== b || S.tick >= bot.ht) { bot.ht = S.tick + 40; bot.hb = b; bot.hs = stand(b, p); } const s = bot.hs; if (s) { if (near(p, s[0], s[1], .4)) inp.btn |= S.tick % 6 < 3 ? B.HIDE : 0; else go(p, s[0], s[1], m.st === 4); return inp; } } }
      if (d < 9 && m.st !== 4) inp.btn |= B.CROUCH; }
    if (p.hide >= 0) { if (q.id === 'hide1' || (q.w && !q.t)) return inp; inp.btn |= S.tick % 6 < 3 ? B.HIDE : 0; return inp; }
    if (S.coop && mate.on && mate.down && (!m.on || G.dist(m.x, m.z, mate.x, mate.z) > 5)) { if (!near(p, mate.x, mate.z, 1.5)) { const s = L.nearNode(mate.x, mate.z); go(p, s % L.NW / 2, (s / L.NW | 0) / 2, 1); return inp; } inp.tgt = 254; inp.btn |= B.USE; return inp; }
    if (q.lv) { const lever = L.id.lever, val = L.ents[S.targets(q)[0] ? S.targets(q)[0].i : 0]; if (S.coop) { useEnt(p, pi === 0 ? lever : val); if (pi === 1 && val && !S.vars.steam) inp.btn &= ~B.USE; } else { if ((S.vars.wedge || 0) < 3) { bot.wg = 1; } if (bot.wg) { useEnt(p, L.id.wedgeU); if (S.vars.wedge > 40) bot.wg = 0; } else useEnt(p, val); } return inp; }
    if (q.id === 'lure') { if (!p.bottles) { useEnt(p, L.id.bot); if (0) return inp; return inp; } if (go(p, 34, 18.5, 0)) { inp.yaw = Math.PI / 2; inp.pitch = .6; inp.btn |= S.tick % 40 < 3 ? B.THROW : 0; } return inp; }
    if (q.id === 'chute') { useEnt(p, L.id.chute); return inp; } if (q.id === 'run') { go(p, 29, 37.5, 1); return inp; }
    if (q.id === 'front' && !S.coop && o.rescue && !S.vars.fr) { useEnt(p, L.id.untie); return inp; }
    if (q.id === 'hide1' || q.w && !q.t) { if (!o.careful && !o.hide) return inp; if (S.tick >= (bot.wt || 0) || bot.wk !== S.step) { bot.wk = S.step; bot.wt = S.tick + 45; bot.ws = null; for (const e of L.ents.filter(e => e.k === 'hide' && !S.ent[e.i]).sort((a, b) => G.dist2(p.x, p.z, a.x, a.z) - G.dist2(p.x, p.z, b.x, b.z)).slice(0, 6)) if (bot.ws = stand(e, p)) break; } { const s = bot.ws; if (s) { if (near(p, s[0], s[1], .4)) inp.btn |= S.tick % 6 < 3 ? B.HIDE : 0; else go(p, s[0], s[1], 0); } } return inp; }
    if (q.tg) { if (pi === 0 || mate.dead || q.tg[0] !== 'radio') useEnt(p, L.id[q.tg[0]]); return inp; }
    let t = S.targets(q).filter(e => !G.entDone(e, S.ent)); if (t.length && t[0].k === 'seq') t.sort((a, b) => a.ord - b.ord);
    if (t.length) { let e = t[0]; if (e.k !== 'seq' && t.length > 1) { if (S.coop && pi) e = t[1]; else if (!S.coop) t.sort((a, b) => G.dist2(a.x, a.z, p.x, p.z) - G.dist2(b.x, b.z, p.x, p.z)), e = t[0]; } if (e.k === 'door') { go(p, e.x, e.z, bot.run); return inp; } if (S.coop && pi && !mate.dead && t.length === 1 && e.k !== 'item' && e.k !== 'cont') { if (!near(p, S.p[0].x, S.p[0].z, 3)) { const s = L.nearNode(S.p[0].x, S.p[0].z); go(p, s % L.NW / 2, (s / L.NW | 0) / 2, bot.run); } return inp; } useEnt(p, e); return inp; }
    if (q.room) { const r = L.rid[q.room]; if (L.roomAt(p.x, p.z) === r && !(q.id === 'zapx')) { inp.mz = 0; return inp; } if (!bot.rn || bot.rnS !== S.step) { bot.rn = 0; for (let z = r.z + .5; z < r.z + r.d && !bot.rn; z += .5) for (let x = r.x + .5; x < r.x + r.w && !bot.rn; x += .5) { const m = Math.round(z * 2) * L.NW + Math.round(x * 2); if (L.nav[m] && L.roomAt(x, z) === r && L.path(p.x, p.z, x, z, L.pathBuf, doorCost)) bot.rn = [x, z]; } bot.rnS = S.step; if (!bot.rn) { bot.fail = 'room unreachable ' + q.room; return inp; } } go(p, bot.rn[0], bot.rn[1], bot.run); return inp; }
    return inp; } };
  return bot;
};
