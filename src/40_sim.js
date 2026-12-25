/* ===== SIMULATION: runs on the host only (or alone in solo). No DOM, no GL, no audio in here. ===== */
const ITEMS = [], ITEM = {};
const item = (id, en, fa, key = 1) => { ITEM[id] = ITEMS.length; ITEMS.push({ id, n: T(en, fa), key }); };
item('none', 'Nothing', 'هیچی', 0); item('battery', 'Battery', 'باتری', 0); item('bandage', 'Bandage', 'باند', 0); item('bottle', 'Glass bottle', 'بطری شیشه‌ای', 0);
item('keyRoom', 'Room 7 key', 'کلید اتاق ۷'); item('keyOffice', 'Office key', 'کلید دفتر'); item('crowbar', 'Crowbar', 'دیلم'); item('keyBase', 'Basement key', 'کلید زیرزمین');
item('wheel', 'Valve wheel', 'فلکه‌ی شیر آب'); item('fuse', 'Fuse', 'فیوز'); item('keyFuse', 'Fuse-room key', 'کلید اتاق فیوز');
item('key13', 'Brass key', 'کلید برنجی'); item('key13f', 'Brass key ', 'کلید برنجی '); item('key13r', 'Blood-warm key', 'کلید گرم'); item('photo', 'Old photo', 'عکس قدیمی');
item('cfuse', 'Ceramic fuse', 'فیوز سرامیکی'); item('wedge', 'Broom handle', 'دسته‌ی تی'); item('ice', 'Block of ice', 'قالب یخ'); item('keyLift', 'Lift key', 'کلید آسانسور');
item('coil', 'Copper coil', 'سیم‌پیچ مسی'); item('cable', 'Coaxial cable', 'کابل آنتن'); item('crank', 'Mast crank', 'هندل دکل'); item('rope', 'Rope', 'طناب');
item('carKey', 'Car key', 'سوییچ ماشین'); item('fuel', 'Fuel can', 'گالن بنزین'); item('carBat', 'Car battery', 'باتری ماشین'); item('matches', 'Matches', 'کبریت'); item('keyMaster', 'Master key', 'شاه‌کلید');

const SNDS = ['creak', 'slam', 'locked', 'unlock', 'pick', 'search', 'bell', 'paper', 'switch', 'spark', 'buzz', 'valve', 'metal', 'glass', 'whistle', 'scream', 'sniff', 'bang', 'thud', 'phone', 'radio', 'pumpOn', 'water', 'washer', 'winch', 'engineFail', 'engineOn', 'wood', 'click', 'steam', 'jingle', 'dust', 'scratch', 'mbox', 'mboxSlow', 'gasp', 'tv', 'growl', 'lift', 'choir', 'rip', 'drop', 'whisper', 'horn', 'knock'];
const SND = {}; SNDS.forEach((n, i) => SND[n] = i);
const EV = { ENT: 1, BAG: 2, STEP: 3, SAY: 4, SND: 5, NOTE: 6, SCARE: 7, TELE: 8, MSG: 9, LIGHT: 10, END: 11, CHEND: 12, THROW: 13, PING: 14, HURT: 15, CATCH: 16, FLASH: 17, CAUGHT: 18, ITEM: 19, SHAKE: 20, REVIVE: 21, KEYPAD: 22, VAR: 23, NOISE: 24, GND: 25 };
const SUP = ['bottles', 'bats', 'bands'], SUPI = ['bottle', 'battery', 'bandage'];
const BT = { RUN: 1, CROUCH: 2, USE: 4, FLASH: 8, THROW: 16, HIDE: 32, PING: 64, HEAL: 128 };
const SC = { mirror: 1, closet: 2, drop: 3, safe: 4, lightning: 5, grab: 6, sheet: 7, phone: 8 };
const MS = { IDLE: 0, PATROL: 1, LISTEN: 2, SEARCH: 3, CHASE: 4, GRAB: 5, STAGGER: 6, GUARD: 7 };
const REACH = 1.95;
const M_ = {
  locked: T('Locked.', 'قفله.'), boards: T('Boarded shut. Something to pry with...', 'تخته‌کوب شده. یه چیزی برای کندن لازمه...'), need: T('You need: ', 'لازم داری: '), nothing: T('Nothing here.', 'چیزی اینجا نیست.'),
  notyet: T('It does not respond.', 'جواب نمی‌ده.'), wrong: T('Wrong. He heard that.', 'اشتباه بود. شنید.'), nopress: T('No pressure. The lever must be held down.', 'فشار نداره. اهرم باید پایین نگه داشته بشه.'),
  torn: T('You tore free. The bandage is gone.', 'از دستش در رفتی. باندت مصرف شد.'), hurt: T('You are hurt. Use a bandage.', 'زخمی شدی. از باند استفاده کن.'), full: T('Your pockets are full. Open the bag and throw something out.', 'دیگه جا نداری. کیف رو باز کن و یه چیزی بنداز دور.'),
  both: T('Wait for your partner.', 'منتظر رفیقت بمون.'), again: T('You found your way back up. Barely.', 'به‌زور خودت رو بالا کشیدی.'), wedge: T('The handle holds the lever. Not for long!', 'دسته‌ی تی اهرم رو نگه داشته. زیاد دوام نمیاره!'), nohide: T('He saw you go in!', 'دید که قایم شدی!'),
};

function mkPlayer(i) { return { i, on: 0, npc: 0, x: 0, z: 0, vx: 0, vz: 0, yaw: 0, pitch: 0, st: 1, ex: 0, cr: 0, run: 0, flash: 0, bat: 100, san: 100, hp: 2, hide: -1, hideT: 0, down: 0, bleed: 0, dead: 0, deadT: 0, grab: 0, inv: 0, bottles: 0, bands: 0, bats: 0, hold: 0, he: -1, btn: 0, rev: -1, sa: 0, gv: 0, sx: 0, sz: 0, fall: 0, breath: 1, bt: 0, lit: 1, heal: 0, path: null, fc: Math.random() * 32 | 0 }; }
const mkMgr = () => ({ on: 0, x: 0, z: 0, yaw: 0, st: 0, tx: 0, tz: 0, t: 0, alert: 0, pn: 0, pi: 0, rp: 0, spd: 0, doorT: 0, sniff: 0, rage: 0, gx: 0, gz: 0, guard: 0, cool: 0, far: 0, ns: 0, vic: -1, jt: 0, camp: 0 });

const waterDepth = (r, st) => !r || !r.water ? 0 : r.drain >= 0 && st[r.drain] & 1 ? r.water * .15 : r.water;
/* gusts on the roof: a pure function of time so the guest predicts the same push as the host */
function windAt(t, o) { const k = Math.floor(t / 11), f = t - k * 11, a = hash1(k) * TAU, g = f < 2 ? 0 : f < 3.2 ? (f - 2) / 1.2 : f < 6.4 ? 1 : f < 7.4 ? 7.4 - f : 0; const s = g * (1.1 + hash1(k + 9) * .8); o.x = Math.cos(a) * s; o.z = Math.sin(a) * s; o.g = g; o.pre = f < 2 && f > .4 ? 1 : 0; return o; }
const WND = { x: 0, z: 0, g: 0, pre: 0 };

/* Shared by host simulation and guest prediction: identical inputs give identical motion. */
function movePlayer(L, st, p, inp, dt, t, adr) {
  p.yaw = inp.yaw; p.pitch = inp.pitch; p.flash = inp.btn & BT.FLASH ? 1 : 0;
  if (p.hide >= 0 || p.down || p.dead || p.grab > 0) { p.vx = p.vz = 0; p.run = 0; p.st = Math.min(1, p.st + dt * .12); return; }
  let mx = inp.mx / 127, mz = inp.mz / 127; const l = Math.sqrt(mx * mx + mz * mz); if (l > 1) { mx /= l; mz /= l; }
  const cr = inp.btn & BT.CROUCH ? 1 : 0; p.cr += clamp(cr - p.cr, -6 * dt, 6 * dt);
  const run = inp.btn & BT.RUN && !p.ex && l > .3 && !cr ? 1 : 0; p.run = run;
  if (run) { p.st -= dt / (adr ? 14 : 7.5); if (p.st <= 0) { p.st = 0; p.ex = 1; } } else { p.st = Math.min(1, p.st + dt * (l > .1 ? .09 : .16)); if (p.ex && p.st > .3) p.ex = 0; }
  const r = L.roomAt(p.x, p.z), wd = waterDepth(r, st); let sp = p.cr > .5 ? 1.05 : run ? 3.75 : 2.05;
  sp *= 1 - Math.min(.5, wd * .85); if (p.hp < 2) sp *= .9; if (p.ex) sp *= .85; if (p.hold > 0) sp *= .3;
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw), k = Math.min(1, 11 * dt);
  p.vx += ((c * mx - s * mz) * sp - p.vx) * k; p.vz += ((-s * mx - c * mz) * sp - p.vz) * k;
  let wx = 0, wz = 0; if (L.wind && r && r.out) { windAt(t, WND); const f = p.hold > 0 ? .06 /* holding on to something */ : p.cr > .5 ? .22 : 1; wx = WND.x * f; wz = WND.z * f; }
  L.collide(p.x + (p.vx + wx) * dt, p.z + (p.vz + wz) * dt, PR, st, false);
  p.x = L.ox; p.z = L.oz; if (L.ledges && !L.roomAt(p.x, p.z)) p.fall = 1;
}

/* The second player's body belongs to their own phone: it says where it stands and the host takes its word, so a slow line can never pull anybody back.
   Only the story moves them (a cupboard, a fall, his hands): the host then counts `fc` up, and ignores their reports until they have seen it. */
const stood = p => { p.ax = p.x; p.az = p.z; p.as = p.st; }, moved = p => { if (p.ax != null && (p.x !== p.ax || p.z !== p.az || p.st !== p.as)) p.fc = p.fc + 1 & 31; stood(p); };
function remotePlayer(L, st, p, i, dt) {
  moved(p); p.yaw = i.yaw; p.pitch = i.pitch; p.flash = i.btn & BT.FLASH ? 1 : 0; p.cr += clamp((i.btn & BT.CROUCH ? 1 : 0) - p.cr, -6 * dt, 6 * dt);
  if (p.hide >= 0 || p.down || p.dead || p.grab > 0 || i.fc !== p.fc) { p.vx = p.vz = 0; p.run = 0; return; }
  p.st = i.st; p.ex = i.ex; if (!i.old) { p.x = i.x; p.z = i.z; p.vx = i.vx; p.vz = i.vz; p.run = i.run; if (L.ledges && !L.roomAt(p.x, p.z)) p.fall = 1; }
  else if (i.old < 6) { L.collide(p.x + p.vx * dt, p.z + p.vz * dt, PR, st, false); if (!L.ledges || L.roomAt(L.ox, L.oz)) { p.x = L.ox; p.z = L.oz; } } /* nothing new yet: carry on for a moment */ else { p.vx = p.vz = 0; p.run = 0; }
  stood(p);
}

/* is an interactable usable right now? (pure function of synced state, so the guest shows the same prompts) */
function entReady(L, e, st, step) {
  if (e.gate && L.si[e.gate] > step) return false; if (e.until && L.si[e.until] <= step) return false;
  const s = st[e.i];
  switch (e.k) {
    case 'cont': case 'item': return !(s & 1);
    case 'gauge': return s < e.n;
    case 'use': return e.rep ? true : !(s & 1);
    case 'seq': return !(s & 1);
    case 'door': return !e.dead && !(s & 16);
    default: return true;
  }
}
const entDone = (e, st) => e.k === 'gauge' ? st[e.i] >= e.n : !!(st[e.i] & 1);

class Sim {
  constructor(ch, seed, coop) {
    this.ch = ch; this.seed = seed >>> 0; this.coop = coop ? 1 : 0; this.L = buildChapter(ch, this.seed, this.coop); this.C = CH[ch]; this.q = this.C.steps;
    this.ent = new Uint8Array(this.L.ents.length); this.L.ents.forEach((e, i) => this.ent[i] = e.st || 0); doorsReset(this.L, this.ent);
    this.bag = new Uint8Array(ITEMS.length); this.p = [mkPlayer(0), mkPlayer(1)]; this.m = mkMgr();
    this.step = -1; this.sT = 0; this.bagT = 0; this.t = 0; this.tick = 0; this.ev = []; this.vars = {}; this.timers = []; this.la = 1; this.lb = 1; this.fl = 0; this.sc = null; this.over = 0; this.flashT = 9; this.mask = 0; this.idle = 0; this.goalN = 0; this.thr = []; this.gnd = [];
    this.nodes = new Int32Array(8192); this.npcNodes = new Int32Array(4096); this.npcN = 0; this.npcI = 0; this.npcRp = 0;
    this.doorCost = d => { const s = this.ent[d]; return s & 10 ? -1 : s & 1 ? 0 : s & 4 ? 6 : .8; };
    this.npcDoor = d => this.ent[d] & 10 ? -1 : 0;
    const s = this.C.start; this.p.forEach((p, i) => { p.x = p.sx = s[i][0]; p.z = p.sz = s[i][1]; p.yaw = s[i][2] || 0; p.on = i === 0 || coop ? 1 : 0; p.bands = 1; p.bats = 1; });
    this.cp = null;
  }
  begin() { if (this.C.init) this.C.init(this); this.setStep(0); }
  /* ---- events: consumed by the local client and sent to the guest ---- */
  emit(c, a = 0, b = 0, d = 0, e = 0, f = 0) { this.ev.push([c, a, b, d, e, f]); }
  set(i, v) { if (this.ent[i] !== v) { this.ent[i] = v; this.emit(EV.ENT, i, v); } }
  setId(id, v) { this.set(this.L.id[id].i, v); }
  is(id) { return entDone(this.L.id[id], this.ent); }
  snd(n, x, z, v = 1) { this.emit(EV.SND, SND[n], x * 100, z * 100, v * 100); }
  sndE(n, id, v) { const e = typeof id === 'string' ? this.L.id[id] : id; this.snd(n, e.x, e.z, v); }
  say(...a) { for (const l of a) if (l != null) this.emit(EV.SAY, l); }
  sayS(...a) { if (!this.coop) this.say(...a); } sayC(...a) { if (this.coop) this.say(...a); }
  msg(t, pi = 2, a = -1) { this.emit(EV.MSG, t, pi, a); }
  light(a, b, m = 0) { this.la = a; this.lb = b; this.fl = m; this.emit(EV.LIGHT, a * 100, b * 100, m); }
  give(it, n = 1) { const i = ITEM[it]; this.bag[i] += n; this.emit(EV.BAG, i, this.bag[i]); }
  take(it, n = 1) { const i = ITEM[it]; this.bag[i] = Math.max(0, this.bag[i] - n); this.emit(EV.BAG, i, this.bag[i]); }
  has(it) { return this.bag[ITEM[it]]; }
  setVar(k, v) { this.vars[k] = v; const i = VARS.indexOf(k); if (i >= 0) this.emit(EV.VAR, i, v); }
  after(t, fn) { this.timers.push({ t, fn }); }
  alive() { return this.p.filter(p => p.on && !p.npc && !p.dead && !p.down); }
  eachP(fn) { for (const p of this.p) if (p.on && !p.npc && !p.dead) fn(p); }
  near(x, z, r) { return this.p.some(p => p.on && !p.npc && !p.dead && !p.down && dist2(p.x, p.z, x, z) < r * r); }
  /* ---- the Night Manager ---- */
  mgr(x, z, st = MS.PATROL) { const m = this.m; m.on = 1; m.camp = 0; m.ns = 0; m.x = x; m.z = z; m.st = st; m.t = 0; m.pn = 0; m.alert = 0; m.guard = st === MS.GUARD ? 1 : 0; m.gx = x; m.gz = z; m.tx = x; m.tz = z; m.cool = 0; this.snd('jingle', x, z, 1); }
  mgrOff() { this.m.on = 0; this.m.st = 0; this.m.rage = 0; }
  /* place him on a random reachable spot at least `d` metres from everyone */
  mgrFar(d = 13, st = MS.PATROL) {
    const L = this.L; let best = -1, bd = -1;
    for (let k = 0; k < 60; k++) { const r = L.rooms[(Math.random() * L.rooms.length) | 0]; if (!r.patrol) continue; const n = L.randNode(r.i); if (n < 0) continue; const x = n % L.NW / 2, z = (n / L.NW | 0) / 2; let q = 1e9; this.eachP(p => q = Math.min(q, dist(p.x, p.z, x, z))); if (q < d - 1) continue; const a = this.p.find(p => p.on && !p.dead) || this.p[0]; if (!L.path(x, z, a.x, a.z, L.pathBuf, this.doorCost)) continue; const s = -Math.abs(q - d - 3); if (best < 0 || s > bd) { bd = s; best = n; } }
    if (best < 0) return false; this.mgr(best % L.NW / 2, (best / L.NW | 0) / 2, st); return true;
  }
  /* everything he knows arrives through here */
  noise(x, z, r, src = -1) {
    this.emit(EV.NOISE, x * 100, z * 100, r * 10, src);
    const m = this.m; if (!m.on || m.st === MS.GRAB || m.st === MS.STAGGER || m.cool > 0) return; if (this.mask > 0) r *= .45; if (m.rage) r *= 1.7;
    const d = dist(x, z, m.x, m.z), vis = this.L.los(x, z, m.x, m.z, this.ent, .5), eff = d * (vis > .9 ? 1 : vis > 0 ? 1.25 : 1.6); if (eff > r) return;
    const s = 1 - eff / r; m.alert = Math.min(2, m.alert + s * .8);
    if (m.st === MS.CHASE) { m.tx = x; m.tz = z; m.t = 0; if (m.rp > .25) m.rp = 0; return; }
    if (m.st === MS.SEARCH && m.ns > 2 && src >= 0 && this.p[src].hide >= 0) return; /* he gives up on a cupboard after a while */
    m.tx = x; m.tz = z; m.rp = 0; m.t = 0;
    if (src >= 0 && (s > .62 || m.alert > 1.25)) { m.st = MS.CHASE; this.snd('scream', m.x, m.z, 1); } else { if (m.st !== MS.LISTEN) this.snd('growl', m.x, m.z, .8); m.st = MS.LISTEN; }
  }
  goTo(x, z) { const m = this.m; m.pn = this.L.path(m.x, m.z, x, z, this.nodes, this.doorCost); m.pi = 1; return m.pn; }
  /* the closed (or still swinging) door on the next stretch of a path, once it is within arm's reach */
  doorAhead(o, nodes, i, n) { const L = this.L; for (let k = i; k < n && k < i + 2; k++) { const d = L.navDoor[nodes[k]]; if (d >= 0 && !(this.ent[d] & 1 && L.dp[d]) && dist2(o.x, o.z, L.ents[d].x, L.ents[d].z) < .9) return d; } return -1; }
  follow(sp, dt) {
    const m = this.m, L = this.L; m.spd = 0; if (m.pi >= m.pn) return true;
    const n = this.nodes[m.pi], x = n % L.NW / 2, z = (n / L.NW | 0) / 2, dx = x - m.x, dz = z - m.z, d = Math.sqrt(dx * dx + dz * dz), dr = this.doorAhead(m, this.nodes, m.pi, m.pn);
    if (dr >= 0 && this.ent[dr] & 1) { if (!L.dp[dr]) return false; /* wait for the leaf to swing clear */ }
    else if (dr >= 0) {
      if (this.ent[dr] & 10) { m.pn = 0; return true; }
      { const bar = this.ent[dr] & 4, need = bar ? 6.5 : m.st === MS.CHASE ? .45 : .9; if (bar && Math.floor(m.doorT / 1.1) !== Math.floor((m.doorT + dt) / 1.1)) { this.snd('bang', x, z, 1); this.emit(EV.SHAKE, 40); } m.doorT += dt; if (m.doorT < need) return false; m.doorT = 0; this.set(dr, (this.ent[dr] | 1) & ~4); this.snd(bar ? 'slam' : 'creak', x, z, 1); }
    }
    const mv = sp * dt; if (d <= mv + .02) { m.x = x; m.z = z; m.pi++; } else { m.x += dx / d * mv; m.z += dz / d * mv; }
    m.yaw = lerpA(m.yaw, Math.atan2(-dx, -dz), Math.min(1, dt * 7)); m.spd = sp; return false;
  }
  /* patrol "director": usually wander near, but never right on top of, the players */
  pickPatrol() {
    const m = this.m, L = this.L; let best = -1, bs = -1e9; const a = this.alive(), t = a.length ? a[(Math.random() * a.length) | 0] : null;
    for (let k = 0; k < 14; k++) { const r = L.rooms[(Math.random() * L.rooms.length) | 0]; if (!r.patrol) continue; const n = L.randNode(r.i); if (n < 0) continue; const x = n % L.NW / 2, z = (n / L.NW | 0) / 2, d = t ? dist(x, z, t.x, t.z) : 10; const want = m.far > 0 || m.alert < .1 && Math.random() < .4 ? 17 : 8; const s = -Math.abs(d - want) - dist(x, z, m.x, m.z) * .15 + Math.random() * 3; if (s > bs) { bs = s; best = n; } }
    if (best >= 0) this.goTo(best % L.NW / 2, (best / L.NW | 0) / 2);
  }
  mgrTick(dt) {
    const m = this.m; if (!m.on) return; m.t += dt; m.rp -= dt; m.alert = Math.max(0, m.alert - dt * .06); if (m.cool > 0) m.cool -= dt; if (m.far > 0) m.far -= dt; const L = this.L;
    switch (m.st) {
      case MS.IDLE: m.spd = 0; if (m.t > 3) { m.st = MS.PATROL; m.pn = 0; } break;
      case MS.GUARD: m.spd = 0; break;
      case MS.PATROL: if (m.pn < 2 || m.pi >= m.pn) { m.spd = 0; if (m.t > 2.4) { m.t = 0; this.pickPatrol(); if (Math.random() < .5) this.snd('jingle', m.x, m.z, .8); } } else { this.follow(1.15, dt); m.t = 0; } break;
      case MS.LISTEN: if (m.rp <= 0) { this.goTo(m.tx, m.tz); m.rp = 99; } if (this.follow(2, dt) || m.pn < 2) { m.st = MS.SEARCH; m.t = 0; m.pn = 0; m.ns++; this.snd('sniff', m.x, m.z, 1); } break;
      case MS.SEARCH:
        if (m.t > (m.rage ? 5 : 8.5)) { m.pn = 0; m.t = 0; if (m.guard) { this.goTo(m.gx, m.gz); m.st = MS.IDLE; m.st = 8; } else { m.st = MS.PATROL; m.cool = m.rage ? 0 : 4; m.far = 28; m.alert = 0; if (m.ns > 2) { m.cool = 8; } m.ns = 0; } break; }
        if (m.pn < 2 || m.pi >= m.pn) { m.spd = 0; if (m.rp <= 0) { m.rp = 1.6; const r = L.nearNode(clamp(m.tx + (Math.random() - .5) * 5, 1, L.W - 1), clamp(m.tz + (Math.random() - .5) * 5, 1, L.H - 1)); if (r >= 0) this.goTo(r % L.NW / 2, (r / L.NW | 0) / 2); } } else { this.follow(1.5, dt); m.rp = 1; } break;
      case 8: if (this.follow(1.4, dt)) { m.st = MS.GUARD; m.yaw = 0; } break;
      case MS.CHASE: {
        if (m.rage) { const v = this.closest(); if (v && v.d < 15 && v.p.hide < 0) { m.tx = v.p.x; m.tz = v.p.z; m.t = 0; } }
        else for (const p of this.p) if (p.on && !p.npc && !p.down && !p.dead && p.hide < 0 && p.vx * p.vx + p.vz * p.vz > .3 && dist2(p.x, p.z, m.x, m.z) < 11 && L.los(p.x, p.z, m.x, m.z, this.ent)) { m.tx = p.x; m.tz = p.z; m.t = 0; }
        if (m.rp <= 0) { this.goTo(m.tx, m.tz); m.rp = .4; }
        const end = this.follow(m.rage ? 3.3 : 3.35, dt) || m.pn < 2;
        if (end) { const v = this.closest(); if (v && v.d < 1.6 && v.p.hide < 0 && L.los(v.p.x, v.p.z, m.x, m.z, this.ent)) { m.x += (v.p.x - m.x) * dt * 4; m.z += (v.p.z - m.z) * dt * 4; L.collide(m.x, m.z, .24, this.ent, false); m.x = L.ox; m.z = L.oz; } else if (m.t > 1.1) { m.st = MS.SEARCH; m.ns++; m.t = 0; m.pn = 0; m.rp = 0; } } break;
      }
      case MS.GRAB: { const p = this.p[m.vic]; m.spd = 0; m.yaw = Math.atan2(-(p.x - m.x), -(p.z - m.z)); if (m.t > 1.7) this.endGrab(p); break; }
      case MS.STAGGER: m.spd = 0; if (m.t > 4.5) { m.st = MS.PATROL; m.t = 9; m.pn = 0; m.cool = m.rage ? 0 : 6; m.far = 35; m.alert = 0; if (m.rage) m.st = MS.CHASE; } break;
    }
    m.jt -= dt; if (m.jt <= 0 && m.spd > 0) { m.jt = 5 + Math.random() * 5; this.snd('jingle', m.x, m.z, .6); }
    if (m.st === MS.GRAB || m.st === MS.STAGGER) return;
    /* nobody waits in front of a cupboard for ever: after a while he walks away */
    if (this.p.some(p => p.on && !p.npc && !p.dead && p.hide >= 0 && !p.found && dist2(p.x, p.z, m.x, m.z) < 25)) { m.camp += dt; if (m.camp > (m.rage ? 20 : 35) && !m.guard) { m.camp = 0; m.ns = 0; m.alert = 0; m.cool = 9; m.far = 28; m.st = MS.PATROL; m.t = 0; m.pn = 0; this.pickPatrol(); } } else if (m.camp > 0) m.camp -= dt * 2;
    for (const p of this.p) {
      if (!p.on || p.npc || p.down || p.dead || p.inv > 0 || p.grab > 0) continue; const d = dist(p.x, p.z, m.x, m.z);
      if (p.hide >= 0) {
        if (m.st === MS.CHASE && p.hideT < .8 && d < 3.6 && L.los(p.x, p.z, m.x, m.z, this.ent)) { p.found = 1; }
        if (p.found && d < 1.7) { p.found = 0; this.leaveHide(p); this.msg(M_.nohide, p.i); this.grabP(p); return; }
        /* breathing: hold still (crouch button) while he is close */
        if (d < 3 && p.san > 0) { if (p.btn & BT.CROUCH) { p.breath -= dt / 12; if (p.breath <= 0) { p.breath = .6; this.snd('gasp', p.x, p.z, .8); this.noise(p.x, p.z, 3.5, p.i); } } else { p.breath = Math.min(1, p.breath + dt * .2); p.bt += dt; if (p.bt > 3.2) { p.bt = 0; this.noise(p.x, p.z, 1.9, p.i); if (d < 1.9 && m.st === MS.CHASE) p.found = 1; } } } else p.breath = Math.min(1, p.breath + dt * .25);
        continue;
      }
      /* a friend far away sees him late: whoever is already out of reach on their own screen is not caught */
      if (d < .95 && (!p.lg || d < .5 || dist(p.x + p.vx * p.lg, p.z + p.vz * p.lg, m.x, m.z) < .95) && L.los(p.x, p.z, m.x, m.z, this.ent)) {
        const still = p.vx * p.vx + p.vz * p.vz < .15;
        if (m.st === MS.CHASE || !still) { this.grabP(p); return; }
        if (!m.sniff) this.snd('sniff', m.x, m.z, 1); m.sniff += dt; m.pi = Math.max(0, m.pi); if (m.sniff > 2.4) { m.sniff = 0; this.grabP(p); return; }
      }
    }
    if (m.sniff > 0 && !this.near(m.x, m.z, 1.2)) m.sniff = 0;
  }
  closest() { let b = null, bd = 1e9; for (const p of this.p) if (p.on && !p.npc && !p.down && !p.dead) { const d = dist(p.x, p.z, this.m.x, this.m.z); if (d < bd) { bd = d; b = p; } } return b ? { p: b, d: bd } : null; }
  grabP(p) { const m = this.m; m.st = MS.GRAB; m.t = 0; m.vic = p.i; p.grab = 1.7; p.hold = 0; this.emit(EV.CATCH, p.i); this.stat('grabs'); }
  endGrab(p) {
    const m = this.m; m.st = MS.STAGGER; m.t = 0; p.grab = 0; p.inv = 5; p.st = 1; p.ex = 0; p.san = Math.max(5, p.san - 20);
    if (p.hp > 1) { p.hp = 1; this.msg(M_.hurt, p.i); this.emit(EV.HURT, p.i); return; }
    if (!this.coop || !this.p[1 - p.i].on) { if (p.bands > 0) { p.bands--; this.msg(M_.torn, p.i); this.emit(EV.HURT, p.i); return; } p.dead = 1; } else { p.down = 1; p.bleed = 75; p.hp = 0; this.emit(EV.HURT, p.i, 1); }
    m.cool = 8;
    if (!this.alive().length) this.caught();
  }
  caught() { if (this.over) return; this.over = 1; this.emit(EV.CAUGHT); }
  stat(k) { this.vars['#' + k] = (this.vars['#' + k] || 0) + 1; }
  /* ---- scripted scares: always a sound telegraph first, then a check whether the player reacted ---- */
  scare(type, tele, x, z, o = {}) { this.sc = { type, t: tele, x, z, r: 2.4, chase: 0, pi: -1, ...o }; this.emit(EV.TELE, SC[type], x * 100, z * 100, tele * 100); }
  scareTick(dt) {
    const s = this.sc; if (!s) return; s.t -= dt; if (s.t > 0) return; this.sc = null; let hit = 0;
    this.eachP(p => { const d = dist(p.x, p.z, s.x, s.z); const close = s.look ? d < s.r && (p.flash || s.nof) : d < s.r; if (close && p.hide < 0) { hit |= 1 << p.i; p.san = Math.max(4, p.san - (s.dmg || 26)); } else if (d < 9) p.san = Math.max(4, p.san - 7); });
    this.emit(EV.SCARE, SC[s.type], hit, s.x * 100, s.z * 100, (s.yaw || 0) * 100); if (s.type !== 'lightning') this.noise(s.x, s.z, 3);
    if (s.chase) { const m = this.m; m.on = 1; m.x = s.x; m.z = s.z; m.st = MS.STAGGER; m.t = 4.5 - s.chase - (hit ? 0 : 1.2); m.pn = 0; m.guard = 0; m.chaseNext = 1; }
    if (s.fn) s.fn(this, hit);
  }
  /* ---- interactions ---- */
  leaveHide(p) { const e = this.L.ents[p.hide]; if (!e) return; this.set(e.i, 0); p.hide = -1; const n = this.L.nearNode(p.hx, p.hz); if (n >= 0) { p.x = n % this.L.NW / 2; p.z = (n / this.L.NW | 0) / 2; } this.snd('wood', p.x, p.z, .5); this.noise(p.x, p.z, 2.5, p.i); }
  canReach(p, e) { return dist2(p.x, p.z, e.x, e.z) < (REACH + .45) * (REACH + .45); }
  /* supplies put on the floor: they lie there, for both players, until somebody takes them. keys and parts stay in the bag */
  drop(i, k) {
    const p = this.p[i], G = this.gnd, L = this.L; if (!p || !p.on || p.npc || p.down || p.dead || p.grab > 0) return; if (k === 'all') { for (const q of SUP) while (p[q] > 0) this.drop(i, q); return; }
    const n = SUP.indexOf(k); if (n < 0 || !(p[k] > 0)) return; p[k]--; const h = p.hide >= 0, bx = h ? p.hx : p.x, bz = h ? p.hz : p.z; let x = bx, z = bz;
    find: for (const d of [.8, 1.1, .55, 1.4]) for (const a of [0, .3, -.3, .6, -.6, .9, -.9, 1.3, -1.3, 1.8, -1.8, 2.4, -2.4, 3.1]) { const X = bx - Math.sin(p.yaw + a) * d, Z = bz - Math.cos(p.yaw + a) * d; if (L.nav[Math.round(Z * 2) * L.NW + Math.round(X * 2)] && L.los(bx, bz, X, Z, this.ent, .5) > .9 && !G.some(o => o && dist2(o.x, o.z, X, Z) < .08)) { x = X; z = Z; break find; } }
    let s = G.findIndex(o => !o); if (s < 0) s = G.length < 48 ? G.length : G.reduce((b, o, j) => dist2(o.x, o.z, bx, bz) > dist2(G[b].x, G[b].z, bx, bz) ? j : b, 0); this.gndPut(s, n, x, z, i); this.emit(EV.GND, s, n + 1, x * 100, z * 100, i); this.noise(x, z, 3, i);
  }
  gndPut(s, n, x, z, i) { const p = this.p[i], G = this.gnd; while (G.length <= s) G.push(null); G[s] = n < 0 ? null : { n, x, z, fx: p ? p.x : x, fz: p ? p.z : z, t: p ? -.13 * G.filter(o => o && o.t <= 0).length : 9 }; }
  gndSet(a) { this.gnd = []; for (const [n, x, z] of a || []) this.gndPut(this.gnd.length, n, x, z); }
  pickUp(p, s) { const o = this.gnd[s]; if (!o || dist2(p.x, p.z, o.x, o.z) > 4 || !this.loot(p, SUPI[o.n])) return; this.gnd[s] = null; this.emit(EV.GND, s); }
  loot(p, it) {
    if (it === 'none') { this.msg(M_.nothing, p.i); return true; }
    if (!ITEMS[ITEM[it]].key) { const k = it === 'battery' ? 'bats' : it === 'bandage' ? 'bands' : 'bottles', mx = it === 'bottle' ? 4 : 5; if (p[k] >= mx) { this.msg(M_.full, p.i); return false; } p[k]++; this.emit(EV.ITEM, p.i, ITEM[it]); this.snd('pick', p.x, p.z, .6); return true; }
    this.give(it); this.emit(EV.ITEM, 2, ITEM[it]); this.snd('pick', p.x, p.z, .8); this.idle = 0; this.bagT = 0; if (this.C.onItem) this.C.onItem(this, it, p); return true;
  }
  trigger(p, e) {
    const L = this.L, s = this.ent[e.i];
    switch (e.k) {
      case 'door': {
        if (s & 8) { if (!this.has('crowbar')) { this.sndE('locked', e); this.noise(e.x, e.z, 4, p.i); this.msg(M_.boards, p.i); return; } this.set(e.i, s & ~8 | 1); this.sndE('rip', e); this.noise(e.x, e.z, 9, p.i); break; }
        if (s & 2) { if (e.lock && this.has(e.lock)) { this.set(e.i, s & ~2 | 1); this.sndE('unlock', e); this.noise(e.x, e.z, 4, p.i); if (e.eat) this.take(e.lock); break; } this.sndE('locked', e); this.noise(e.x, e.z, 4, p.i); if (e.lock && ITEM[e.lock]) this.msg(M_.need, p.i, ITEMS[ITEM[e.lock]].n); else this.msg(M_.locked, p.i); if (e.onLocked) e.onLocked(this, p, e); return; }
        if (s & 4) { this.set(e.i, s & ~4); this.sndE('wood', e); return; }
        if (s & 1) { if (this.blocked(e)) return; this.set(e.i, s & ~1); } else this.set(e.i, s | 1);
        const q = p.btn & BT.CROUCH ? 1.8 : p.run ? 8 : 4; this.sndE('creak', e, q / 8 + .2); this.noise(e.x, e.z, q, p.i); break;
      }
      case 'cont': if (!this.loot(p, e.loot || 'none')) return; this.set(e.i, 1); break;
      case 'item': if (e.item && !this.loot(p, e.item)) return; this.set(e.i, 1); break;
      case 'note': this.set(e.i, 1); this.emit(EV.NOTE, p.i, e.i); this.snd('paper', p.x, p.z, .5); this.idle = 0; break;
      case 'hide': if (s) { return; } p.hx = p.x; p.hz = p.z; this.set(e.i, 1); p.hide = e.i; p.hideT = 0; p.found = 0; p.x = e.x; p.z = e.z; this.snd('wood', p.x, p.z, .5); this.noise(p.x, p.z, 2.2, p.i); break;
      case 'keypad': this.emit(EV.KEYPAD, p.i, e.i); return;
      case 'seq': { const k = 's_' + e.g, n = this.vars[k] || 0; if (e.ord === n) { this.set(e.i, 1); this.vars[k] = n + 1; this.sndE(e.snd || 'switch', e); this.noise(e.x, e.z, 3, p.i); } else { this.vars[k] = 0; for (const o of L.ents) if (o.k === 'seq' && o.g === e.g) this.set(o.i, 0); this.sndE('buzz', e); this.noise(e.x, e.z, 11, p.i); this.msg(M_.wrong, 2); } break; }
      case 'use': {
        if (e.item && !this.has(e.item)) { this.msg(M_.need, p.i, ITEMS[ITEM[e.item]].n); this.sndE('locked', e, .5); return; }
        if (e.cond && !e.cond(this)) { this.msg(e.cmsg || M_.notyet, p.i); this.sndE('locked', e, .6); return; }
        if (e.item && e.eat) this.take(e.item); if (!e.rep) this.set(e.i, s | 1); if (e.snd) this.sndE(e.snd, e); if (e.noise) this.noise(e.x, e.z, e.noise, p.i); break;
      }
    }
    if (e.fn) e.fn(this, p, e); this.idle = 0;
  }
  blocked(e) { return this.p.some(p => p.on && dist2(p.x, p.z, e.x, e.z) < .45) || this.m.on && dist2(this.m.x, this.m.z, e.x, e.z) < .5; }
  /* typed answers from puzzle screens (keypad) */
  act(pi, ei, v) { const p = this.p[pi], e = this.L.ents[ei]; if (!e || e.k !== 'keypad' || !this.canReach(p, e) || this.ent[ei] & 1) return; if (v === e.code) { this.set(ei, 1); this.sndE('unlock', e); if (e.fn) e.fn(this, p, e); } else { this.sndE('buzz', e); this.noise(e.x, e.z, 7, pi); this.msg(M_.wrong, pi); } }

  playerTick(p, inp, dt) {
    const L = this.L, prev = p.btn, btn = inp.btn; p.btn = btn; if (p.dead) return;
    if (p.grab > 0) p.grab -= dt; if (p.inv > 0) p.inv -= dt; const ox = p.x, oz = p.z;
    if (inp.fc != null) remotePlayer(L, this.ent, p, inp, dt); else movePlayer(L, this.ent, p, inp, dt, this.t, this.m.rage);
    if (p.fall) { p.fall = 0; p.x = p.sx; p.z = p.sz; p.vx = p.vz = 0; p.san = Math.max(5, p.san - 25); p.st = 0; p.ex = 1; this.emit(EV.HURT, p.i); this.snd('drop', p.x, p.z, 1); this.msg(M_.again, p.i); this.noise(p.x, p.z, 8, p.i); }
    else if (L.ledges && this.tick % 15 === 0) { const r = L.roomAt(p.x, p.z); if (r && !r.ledge) { p.sx = p.x; p.sz = p.z; } }
    const r = L.roomAt(p.x, p.z), wd = waterDepth(r, this.ent);
    /* footsteps */
    const mv = dist(ox, oz, p.x, p.z), sp2 = p.vx * p.vx + p.vz * p.vz; if (sp2 > .1) p.sa += mv; const stride = p.cr > .5 ? .62 : p.run ? 1.15 : .78;
    if (p.sa > stride) { p.sa = 0; let n = p.cr > .5 ? 1.15 : p.run ? 11.5 : 4.6; n *= SURF_NOISE[wd > .1 ? SURF.water : SURF[r ? r.surf : 'wood'] || 0]; if (wd > .1 && p.cr > .5) n *= 1.6; if (p.hp < 2) n *= 1.12; this.noise(p.x, p.z, n, p.i); }
    /* flashlight battery: a dying torch never goes fully dark, so nobody is ever stuck */
    if (p.flash && L.torch !== 0) { p.bat -= dt * 100 / 260; if (p.bat <= 0) { if (p.bats > 0) { p.bats--; p.bat = 100; this.snd('click', p.x, p.z, .6); } else p.bat = 0; } }
    /* sanity */
    if (this.tick % 6 === 0) {
      const d6 = dt * 6, li = L.cellLight(p.x, p.z, this.la, this.lb), o = this.p[1 - p.i], pd = o.on && !o.dead ? dist(p.x, p.z, o.x, o.z) : 99; const lit = li > .16 || p.flash && p.bat > 0 || pd < 6 && o.flash; p.lit = lit ? 1 : 0;
      let ds = lit ? li > .35 ? 1.6 : .12 : -1.15; if (pd < 5) ds += .45; const m = this.m; if (m.on) { const d = dist(p.x, p.z, m.x, m.z); if (d < 9) ds -= (9 - d) * .42; } p.san = clamp(p.san + ds * d6, 0, 100);
      if (p.san <= 0) { p.bt += d6; if (p.bt > 6) { p.bt = 0; this.snd('gasp', p.x, p.z, .8); this.noise(p.x, p.z, 5, p.i); p.san = 6; } }
    }
    if (p.hide >= 0) p.hideT += dt;
    if (p.down) { p.hold = 0; p.he = -1; p.bleed -= dt; if (p.bleed <= 0) { p.down = 0; p.dead = 1; p.deadT = this.C.nores ? 1e9 : 40; if (!this.alive().length) this.caught(); } return; }
    if (p.grab > 0) return; const edge = btn & ~prev;
    /* bandage */
    if (btn & BT.HEAL && p.hp < 2 && p.bands > 0) { p.heal += dt; if (p.heal > 2) { p.heal = 0; p.hp = 2; p.bands--; this.snd('rip', p.x, p.z, .4); } } else p.heal = 0;
    if (edge & BT.PING) { this.emit(EV.PING, p.i); this.snd('whistle', p.x, p.z, .9); this.noise(p.x, p.z, 8, p.i); }
    if (edge & BT.THROW && p.bottles > 0 && p.hide < 0) { p.bottles--; const s = -Math.sin(p.yaw), c = -Math.cos(p.yaw), far = clamp(7 + p.pitch * 7, 3, 12); let d = .5; while (d < far && L.los(p.x, p.z, p.x + s * (d + .3), p.z + c * (d + .3), this.ent)) d += .3; const x = p.x + s * d, z = p.z + c * d, T0 = .25 + d / 13; this.emit(EV.THROW, p.i, x * 100, z * 100, T0 * 100); this.after(T0, S => { S.snd('glass', x, z, 1); S.noise(x, z, 18); S.stat('bottles'); if (S.C.onBottle) S.C.onBottle(S, x, z); }); }
    if (edge & BT.HIDE) { if (p.hide >= 0) this.leaveHide(p); else { let b = null, bd = 1e9; for (const e of L.ents) if (e.k === 'hide' && !this.ent[e.i]) { const d = dist2(p.x, p.z, e.x, e.z); if (d < bd) { bd = d; b = e; } } if (b && bd < REACH * REACH && L.los(p.x, p.z, b.x, b.z, this.ent, .5)) this.trigger(p, b); } return; }
    /* use / hold / revive */
    p.rev = -1; const o = this.p[1 - p.i];
    if (btn & BT.USE && inp.tgt === 254) { if (o.on && o.down && dist2(p.x, p.z, o.x, o.z) < 4) { p.rev = 1; p.hold += dt / 4; if (p.hold >= 1) { p.hold = 0; o.down = 0; o.hp = 1; o.inv = 4; if (p.bands > 0) { p.bands--; o.hp = 2; } this.emit(EV.REVIVE, o.i); this.stat('revives'); } } else p.hold = 0; return; }
    if (p.hide >= 0) { if (edge & BT.USE) this.leaveHide(p); return; }
    if (inp.tgt >= 200 && inp.tgt < 250) { p.he = -1; p.hold = 0; if (edge & BT.USE) this.pickUp(p, inp.tgt - 200); return; }
    const e = btn & BT.USE && inp.tgt < 250 ? L.ents[inp.tgt] : null;
    if (e && entReady(L, e, this.ent, this.step) && this.canReach(p, e)) {
      if (e.k === 'gauge') { if (p.he !== e.i) { p.he = e.i; p.gd = 1; if (!e.osc) p.gv = 0; } if (e.osc) { p.gv += p.gd * e.rate * dt; if (p.gv > 1) { p.gv = 1; p.gd = -1; } if (p.gv < 0) { p.gv = 0; p.gd = 1; } } else p.gv = Math.min(1, p.gv + e.rate * dt * (.6 + p.gv)); p.hold = .01; if (this.tick % 20 === 0) this.noise(e.x, e.z, e.noise || 4, p.i); return; }
      if (e.k === 'door' && L.barr && !(this.ent[e.i] & 15)) { /* tap opens, hold barricades */ if (p.he !== e.i) { if (!(edge & BT.USE)) return; p.he = e.i; p.hold = 0; } p.hold += dt / 1.1; if (p.hold >= 1) { p.hold = 0; p.he = -2; this.set(e.i, this.ent[e.i] | 4); this.sndE('slam', e, .7); this.noise(e.x, e.z, 5, p.i); this.stat('bars'); } return; }
      if (e.k === 'lever') { p.he = e.i; p.hold = .01; this.vars.lev = .2; return; }
      if (e.hold) { if (p.he !== e.i) { p.he = e.i; p.hold = 0; if (e.k === 'cont') this.sndE('search', e, .6); } p.hold += dt / e.hold; if (this.tick % 25 === 0 && e.k === 'cont') this.noise(e.x, e.z, 2.8, p.i); if (e.hn && this.tick % 20 === 0) this.noise(e.x, e.z, e.hn, p.i); if (p.hold >= 1) { p.hold = 0; p.he = -2; this.trigger(p, e); } return; }
      if (edge & BT.USE) { p.he = -2; this.trigger(p, e); } return;
    }
    if (p.he >= 0) { const g = L.ents[p.he]; if (g.k === 'gauge') this.gaugeUp(p, g); else if (g.k === 'door' && p.hold > 0 && this.canReach(p, g)) { p.he = -2; p.hold = 0; this.trigger(p, g); return; } }
    p.he = -1; p.hold = 0;
  }
  gaugeUp(p, e) { const v = p.gv; if (v >= e.lo && v <= e.hi) { this.set(e.i, this.ent[e.i] + 1); this.sndE(e.ok || 'click', e); this.idle = 0; if (e.fn) e.fn(this, p, e); } else { this.sndE(e.bad || 'buzz', e, .8); this.noise(e.x, e.z, e.bn || 9, p.i); } p.gv = 0; }
  npcTick(p, dt) {
    const L = this.L, a = this.p[0]; p.flash = a.flash; p.vx = p.vz = 0; p.cr = a.cr; const d = dist(p.x, p.z, a.x, a.z); p.yaw = lerpA(p.yaw, Math.atan2(-(a.x - p.x), -(a.z - p.z)), dt * 4); if (p.stay || d < 2.1) { this.npcN = 0; return; }
    this.npcRp -= dt; if (this.npcRp <= 0 || !this.npcN) { this.npcRp = .5; this.npcN = L.path(p.x, p.z, a.x, a.z, this.npcNodes, this.npcDoor); this.npcI = 1; }
    if (d > 16) { const n = L.nearNode(a.x, a.z); if (n >= 0) { p.x = n % L.NW / 2; p.z = (n / L.NW | 0) / 2; this.npcN = 0; } return; }
    const dr = this.npcI < this.npcN ? this.doorAhead(p, this.npcNodes, this.npcI, this.npcN) : -1; if (dr >= 0) { /* your friend uses the handle too */ const e = L.ents[dr], s = this.ent[dr]; if (s & 1) return; if (s & 10) { this.npcN = 0; return; } this.npcT = (this.npcT || 0) + dt; if (this.npcT > (s & 4 ? 1.2 : .3)) { this.npcT = 0; this.set(dr, (s | 1) & ~4); this.sndE('creak', e, .35); } return; } this.npcT = 0;
    if (this.npcI < this.npcN) { const n = this.npcNodes[this.npcI], x = n % L.NW / 2, z = (n / L.NW | 0) / 2, dx = x - p.x, dz = z - p.z, q = Math.sqrt(dx * dx + dz * dz), sp = d > 4 ? 3.6 : 2, m = sp * dt; p.run = d > 4 ? 1 : 0; if (q <= m) { p.x = x; p.z = z; this.npcI++; } else { p.x += dx / q * m; p.z += dz / q * m; } if (q > 1e-4) { p.vx = dx / q * sp; p.vz = dz / q * sp; p.yaw = lerpA(p.yaw, Math.atan2(-dx, -dz), dt * 8); } }
  }
  npc(x, z, stay = 0) { if (this.coop) return; const p = this.p[1]; p.on = 1; p.npc = 1; p.x = x; p.z = z; p.stay = stay; p.dead = p.down = 0; p.hide = -1; p.hp = 2; }
  npcOff() { if (this.coop) return; this.p[1].on = 0; }

  /* ---- objectives ---- */
  setStep(n) {
    this.step = n; this.sT = 0; this.idle = 0; this.bagT = 0; this.goalN = 0; const q = this.q[n]; if (q && q.quick) this.bagT = 41; /* on the run: the way at once */ if (q && q.skip && q.skip(this)) return this.setStep(n + 1); if (!q) { this.over = 2; this.emit(EV.CHEND, this.ch); return; }
    for (const p of this.p) if (p.dead && !this.C.nores) this.respawn(p);
    if (!q.nocp) this.cp = this.save(); this.emit(EV.STEP, n); if (q.on) q.on(this);
  }
  respawn(p) { const o = this.p[1 - p.i]; p.dead = 0; p.down = 0; p.hp = 1; p.san = 50; p.inv = 4; p.hide = -1; const n = this.L.nearNode(o.x, o.z); if (n >= 0) { p.x = n % this.L.NW / 2; p.z = (n / this.L.NW | 0) / 2; } this.emit(EV.REVIVE, p.i); }
  targets(q) { const L = this.L; let t = q.t ? (typeof q.t === 'function' ? q.t(this) : q.t).map(i => L.id[i]) : []; if (q.bag) for (const [it, n] of q.bag) if (this.has(it) < n) t = t.concat((L.loc[it] || []).map(i => L.ents[i]).filter(e => !(this.ent[e.i] & 1))); return t; }
  /* what is really still to be found or used in this step */
  goals(q) { const t = this.targets(q).filter(e => e && !entDone(e, this.ent)); return t.length || !q.tg ? t : q.tg.map(i => this.L.id[i]).filter(e => e); }
  stepOk(q) {
    if (q.w && this.sT < q.w) return false; if (q.f && !q.f(this)) return false;
    if (q.t && !q.any) { const t = typeof q.t === 'function' ? q.t(this) : q.t; for (const i of t) if (!entDone(this.L.id[i], this.ent)) return false; }
    if (q.bag) for (const [it, n] of q.bag) if (this.has(it) < n) return false;
    if (q.room || q.r) { const inside = p => q.room ? (this.L.roomAt(p.x, p.z) || {}).name === q.room : dist2(p.x, p.z, q.r[0], q.r[1]) < q.r[2] * q.r[2]; const a = this.alive(), n = a.filter(inside).length; if (!n) return false; if (q.all && n < a.length + this.p.filter(p => p.on && p.down).length) { if (this.tick % 150 === 0) this.msg(M_.both, 2); return false; } }
    return true;
  }
  update(dt, i0, i1) {
    if (this.over === 1) return; this.tick++; this.t += dt; this.sT += dt; this.idle += dt; if (this.mask > 0) this.mask -= dt;
    if (this.vars.lev > 0) this.vars.lev -= dt; if (this.vars.wedge > 0) this.vars.wedge -= dt;
    for (let i = this.timers.length - 1; i >= 0; i--) { const q = this.timers[i]; q.t -= dt; if (q.t <= 0) { this.timers.splice(i, 1); q.fn(this); } }
    doorsTick(this.L, this.ent, bodies(this), dt); const P = this.p; if (P[0].on) this.playerTick(P[0], i0, dt); if (P[1].on) { if (P[1].npc) this.npcTick(P[1], dt); else if (i1) this.playerTick(P[1], i1, dt); }
    for (const p of P) if (p.on && p.dead && !this.C.nores) { p.deadT -= dt; if (p.deadT <= 0 && this.alive().length) this.respawn(p); }
    if (this.L.storm) { this.flashT -= dt; if (this.flashT <= 0) { this.flashT = 8 + Math.random() * 14; this.emit(EV.FLASH, 60 + Math.random() * 40); this.after(.9 + Math.random(), S => S.mask = 2.6); } }
    if (this.m.chaseNext && this.m.st !== MS.STAGGER) { this.m.chaseNext = 0; this.m.cool = 0; const v = this.closest(); if (v) { this.m.st = MS.CHASE; this.m.tx = v.p.x; this.m.tz = v.p.z; this.m.t = 0; this.m.rp = 0; } }
    /* co-op lever / live water */
    const steam = this.vars.lev > 0 || this.vars.wedge > 0 ? 1 : 0; if (steam !== (this.vars.steam || 0)) this.setVar('steam', steam);
    if (this.vars.zap && zapState(this.t) === 2) this.eachP(p => { const r = this.L.roomAt(p.x, p.z); if (!r || r.name !== this.L.zap || p.down || (p.zc || 0) > this.t) return; p.zc = this.t + 3; p.san = Math.max(4, p.san - 18); p.st = 0; p.ex = 1; this.emit(EV.HURT, p.i); this.snd('spark', p.x, p.z, 1); this.noise(p.x, p.z, 12, p.i); });
    this.mgrTick(dt); this.scareTick(dt); const q = this.q[this.step]; if (!q || this.over) return;
    if (q.tick) q.tick(this, dt); if (this.over || this.q[this.step] !== q) return;
    /* the guide: when nothing new has been found for a while it names the room of the nearest thing still missing, never of one already taken */
    if (q.o != null && this.tick % 15 === 0) {
      const G = this.goals(q); if (G.length !== this.goalN) { if (G.length < this.goalN) this.bagT = 0; this.goalN = G.length; }
      if ((this.bagT += dt * 15) > 45) { this.bagT = q.quick ? 37 : 20; const a = this.alive()[0] || this.p[0]; if (G.length) { const t = G.reduce((u, v) => dist2(u.x, u.z, a.x, a.z) <= dist2(v.x, v.z, a.x, a.z) ? u : v); this.emit(EV.MSG, HINT, 4, t.i); } else { const r = q.room ? this.L.rid[q.room] : q.r ? this.L.roomAt(q.r[0], q.r[1]) : null; if (r) this.emit(EV.MSG, HINT, 3, this.L.rooms.indexOf(r)); } }
    }
    if (this.stepOk(q)) { if (q.done) q.done(this); if (!this.over) this.setStep(this.step + 1); }
  }
  /* ---- checkpoints and full network sync share one compact format ---- */
  save() { const m = this.m; return { ch: this.ch, seed: this.seed, coop: this.coop, step: this.step, t: +this.t.toFixed(2), ent: Array.from(this.ent), bag: Array.from(this.bag), vars: { ...this.vars }, l: [this.la, this.lb, this.fl], m: [m.on, +m.x.toFixed(2), +m.z.toFixed(2), m.guard, m.rage], p: this.p.map(p => [p.on, p.npc, +p.x.toFixed(2), +p.z.toFixed(2), +p.yaw.toFixed(2), Math.max(1, p.hp), p.bottles, p.bands, p.bats, Math.round(p.bat), Math.round(p.san), p.stay || 0]), g: this.gnd.filter(o => o).map(o => [o.n, +o.x.toFixed(2), +o.z.toFixed(2)]) }; }
  /* the exact spot, taken every few seconds while nobody is down. `sd`: this step's own surprises are already over */
  live() { if (this.step < 0 || this.over || this.p.some(p => p.on && !p.npc && (p.down || p.dead || p.grab > 0))) return null; const s = this.save(); this.p.forEach((p, i) => { if (p.hide >= 0) { s.p[i][2] = +p.hx.toFixed(2); s.p[i][3] = +p.hz.toFixed(2); } }); s.live = 1; s.sT = Math.round(this.sT); s.sd = !this.sc && !this.timers.length ? 1 : 0; return s; }
  /* retry = after being caught: a fair restart with him far away and basic supplies */
  load(s, retry) {
    this.gndSet(s.g);
    this.ent.set(s.ent); this.L.ents.forEach(e => { if (e.k === 'hide') this.ent[e.i] = 0; }); this.bag.set(s.bag); this.vars = { ...s.vars }; [this.la, this.lb, this.fl] = s.l; this.t = s.t; this.timers.length = 0; this.sc = null; this.over = 0; this.ev.length = 0; this.m = mkMgr(); this.flashT = 6;
    s.p.forEach((a, i) => { const p = this.p[i] = mkPlayer(i);[p.on, p.npc, p.x, p.z, p.yaw, p.hp, p.bottles, p.bands, p.bats, p.bat, p.san, p.stay] = a; p.sx = p.x; p.sz = p.z; if (retry) { p.hp = 2; p.bands = Math.max(1, p.bands); p.bat = Math.max(50, p.bat); p.san = Math.max(60, p.san); } });
    if (this.coop) { this.p[1].on = 1; if (!s.coop || this.p[1].npc) { const a = this.p[0], b = this.p[1]; b.npc = 0; b.x = a.x; b.z = a.z; b.bands = Math.max(1, b.bands); b.bat = 100; b.san = 100; b.hp = 2; } } else if (!this.p[1].npc) this.p[1].on = 0;
    if (s.m[0]) { if (s.m[3]) this.mgr(s.m[1], s.m[2], MS.GUARD); else if (!this.mgrFar(14)) this.mgr(s.m[1], s.m[2]); this.m.rage = s.m[4]; }
    doorsReset(this.L, this.ent); this.setStep(s.step);
    if (s.live && this.step === s.step) { /* middle of a step: its opening has just run again, so put back everything done since */
      this.L.ents.forEach((e, i) => { this.ent[i] = e.k === 'hide' ? 0 : s.ent[i]; }); this.bag.set(s.bag); Object.assign(this.vars, s.vars); [this.la, this.lb, this.fl] = s.l; s.p.forEach((a, i) => { const p = this.p[i];[p.on, p.npc, p.x, p.z, p.yaw] = a; p.stay = a[11]; });
      if (this.coop) this.p[1].on = 1; else if (!this.p[1].npc) this.p[1].on = 0; if (s.sd) { this.sc = null; this.timers.length = 0; this.sT = s.sT; /* time already spent hiding or waiting counts */ } if (s.sT > 8) this.ev = this.ev.filter(e => e[0] !== EV.SAY); doorsReset(this.L, this.ent);
    }
  }
}
const HINT = T('Hint: ', 'راهنمایی: ');
/* live-water cycle: 0 safe, 1 warning buzz, 2 deadly */
const zapState = t => { const f = t % 9; return f < 1.3 ? 1 : f < 3.6 ? 2 : 0; };
const VARS = ['dawn', 'gate', 'zap', 'steam', 'sig', 'music', 'whisp', 'level', 'engine', 'flood'];
