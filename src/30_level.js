/* ===== LEVEL: rooms on a 1 m grid, thin walls on cell edges, props, interactables, navigation ===== */
const ED = { NONE: 0, WALL: 1, DOOR: 2, WIN: 3, RAIL: 4 };
const WALL_T = 0.08, PR = 0.26;                       // wall half-thickness, player radius
const SURF = { wood: 0, tile: 1, carpet: 2, concrete: 3, water: 4, wet: 5, metal: 6 };
const SURF_NOISE = [1.1, 1, 0.7, 1, 1.6, 0.8, 1.35];

/* prop footprints: [width, depth, height, collides] - meshes live in the renderer */
const PROPS = {
  bed: [1.5, 2.1, .6, 1], night: [.5, .42, .55, 1], wardrobe: [1.1, .6, 2.1, 1], locker: [.95, .5, 1.95, 1], table: [1.5, .9, .78, 1], tablec: [1.7, 1.0, .78, 1],
  desk: [1.4, .6, .78, 1], recept: [4.4, .8, 1.12, 1], chair: [.46, .46, .9, 1], couch: [2, .85, .85, 1], arm: [.9, .85, .85, 1], tv: [.8, .45, 1.05, 1],
  sinkm: [.7, .45, 2, 1], toilet: [.4, .65, .8, 1], tub: [1.6, .75, .6, 1], shelf: [1.6, .45, 1.9, 1], crate: [.8, .8, .8, 1], barrel: [.6, .6, .9, 1],
  boiler: [2.4, 1.6, 2.4, 1], pump: [1.5, .9, 1.2, 1], fusebox: [.8, .18, 1.3, 0], panel: [.6, .16, 1.2, 0], washer: [.75, .7, 1, 1], dryer: [.8, .8, 1.8, 1],
  stove: [1.2, .7, .95, 1], fridge: [.8, .75, 1.9, 1], counter: [1.6, .65, .92, 1], island: [2.4, .9, .92, 1], cart: [.9, .6, .95, 1], sheet: [2.4, .06, 2.1, 0],
  ac: [1.8, 1.1, 1.2, 1], tank: [1.7, 1.7, 2.2, 1], duct: [.6, 3, .6, 1], dish: [1, 1, 1.4, 1], mast: [.7, .7, 7, 1], vent: [.6, .6, .9, 1], car: [1.75, 4.3, 1.4, 1],
  lamppost: [.2, .2, 4.6, 1], neon: [4.6, .5, 5.6, 0], roofsign: [7, .6, 3.4, 1], tree: [.4, .4, 5, 1], vending: [.95, .75, 1.85, 1], samovar: [.4, .4, .6, 0], rug: [2.6, 1.7, 0, 0],
  plant: [.45, .45, 1.2, 1], paint: [.8, .05, 1.8, 0], clock: [.4, .06, 2.2, 0], keyrack: [1.5, .1, 1.8, 0], safe: [.6, .55, .7, 1], boxes: [1.1, .8, 1.2, 1], pipes: [1, .2, 2.6, 0],
  column: [.6, .6, 3, 1], winch: [.8, .6, 1.1, 1], gate: [6, .2, 2.4, 0], trash: [.35, .35, .5, 1], bench: [1.6, .4, .45, 1], hook: [.5, .5, 2.6, 0], gen: [1.6, .9, 1.1, 1],
  radio: [.9, .5, 1.3, 1], phone: [.3, .25, 1.1, 0], musicbox: [.4, .3, .9, 0], cage: [1.6, .06, 2.2, 1], candle: [.2, .2, .3, 0], stairs: [2, 2.6, 2.8, 1], stairdown: [2, 3, 1, 1], lift: [2.6, .3, 2.6, 0], ladder: [.6, .15, 3, 0],
  sign: [1.4, .06, 2.4, 0], roomnum: [.3, .04, 1.8, 0], stand: [.5, .4, .95, 1], bottles: [.4, .3, .3, 0], tele: [.6, .5, 1, 1], partition: [2, .1, 2, 1], puddle: [2, 2, 0, 0],
};

class Level {
  constructor(W, H, seed) {
    this.W = W; this.H = H; this.seed = seed; this.rng = makeRng(seed);
    this.cell = new Int16Array(W * H).fill(-1);
    this.eN = new Uint8Array(W * (H + 1)); this.eW = new Uint8Array((W + 1) * H);
    this.dN = new Int16Array(W * (H + 1)).fill(-1); this.dW = new Int16Array((W + 1) * H).fill(-1);
    this.rooms = []; this.ents = []; this.props = []; this.lamps = []; this.id = {}; this.rid = {}; this.ov = []; this.loc = {}; this.ways = [];
  }
  /* f/w/c: floor, wall, ceiling material; h ceiling height; y floor offset; out: open sky; wh: outside wall height */
  room(name, x, z, w, h, o = {}) {
    const r = { name, x, z, w, d: h, f: 'wood', wl: 'paper', c: 'plaster', h: 3, y: 0, out: false, wh: 4.4, wet: 0, surf: 'wood', n: -1, tint: [1, 1, 1], patrol: 1, ...o, i: this.rooms.length };
    this.rooms.push(r); this.rid[name] = r;
    for (let j = z; j < z + h; j++) for (let i = x; i < x + w; i++) this.cell[j * this.W + i] = r.i;
    return r;
  }
  open(x, z, d, n = 1) { for (let i = 0; i < n; i++) this.ov.push(d === 'N' ? [x + i, z, d, ED.NONE] : [x, z + i, d, ED.NONE]); }
  win(x, z, d, n = 1) { for (let i = 0; i < n; i++) this.ov.push(d === 'N' ? [x + i, z, d, ED.WIN] : [x, z + i, d, ED.WIN]); }
  rail(x, z, d, n = 1) { for (let i = 0; i < n; i++) this.ov.push(d === 'N' ? [x + i, z, d, ED.RAIL] : [x, z + i, d, ED.RAIL]); }
  ent(k, id, x, z, o = {}) {
    const e = { k, id, x, z, y: 1, i: this.ents.length, st: 0, hold: 0, ...o };
    this.ents.push(e); if (id) this.id[id] = e; return e;
  }
  /* door state bits: 1 open, 2 locked, 4 barricaded, 8 boarded shut */
  door(id, x, z, d, o = {}) {
    const e = this.ent('door', id, d === 'N' ? x + .5 : x, d === 'N' ? z : z + .5, { d, cx: x, cz: z, style: 0, ...o });
    e.st = (o.lock ? 2 : 0) | (o.boards ? 8 : 0) | (o.open ? 1 : 0);
    this.ov.push([x, z, d, ED.DOOR, e.i]); return e;
  }
  /* a board with arrows on a wall (or on a post); rot as for props: 0 is read from +z */
  way(x, z, rot, rows, o = {}) { const a = rot * PI / 2, k = o.post ? 0 : WALL_T + .02; this.ways.push({ x: x + Math.sin(a) * k, z: z + Math.cos(a) * k, rot, rows, ...o }); }
  prop(type, x, z, rot = 0, o = {}) {
    const P = PROPS[type]; if (!P) throw Error('prop ' + type);
    const p = { type, x, z, rot, y: 0, ...o }; this.props.push(p);
    const s = rot & 1; p.hx = (s ? P[1] : P[0]) / 2; p.hz = (s ? P[0] : P[1]) / 2; p.col = P[3] && !o.nocol; return p;
  }
  /* searchable furniture: a prop plus an interactable in front of it */
  cont(type, x, z, rot, grp = 'any', o = {}) {
    const p = this.prop(type, x, z, rot, { dyn: 1 }), P = PROPS[type];
    const e = this.ent('cont', o.id || '', x, z, { type, rot, y: Math.min(1.1, P[2] * .8), hold: 1.6, grp, loot: null, ...o }); p.ent = e.i; return e;
  }
  hide(type, x, z, rot, o = {}) {
    const p = this.prop(type, x, z, rot, { dyn: 1 });
    const e = this.ent('hide', o.id || '', x, z, { type, rot, y: type === 'wardrobe' || type === 'locker' ? 1.2 : .6, ...o }); p.ent = e.i; return e;
  }
  lamp(x, z, o = {}) { this.lamps.push({ x, z, y: 2.7, c: [1, .72, .42], i: 1.6, r: 8, g: 0, fix: 1, ...o }); }
  /* put `n` of an item in random containers of the given groups */
  stash(item, n, grps) {
    const c = this.rng.shuffle(this.ents.filter(e => e.k === 'cont' && !e.loot && grps.includes(e.grp)));
    if (c.length < n) throw Error('stash ' + item + ' ' + c.length);
    for (let i = 0; i < n; i++) { c[i].loot = item; (this.loc[item] = this.loc[item] || []).push(c[i].i); }
  }
  /* remaining containers get supplies (or nothing) */
  supplies(bat, band) {
    const c = this.rng.shuffle(this.ents.filter(e => e.k === 'cont' && !e.loot));
    c.forEach((e, i) => { e.loot = i < bat ? 'battery' : i < bat + band ? 'bandage' : this.rng() < .35 ? 'bottle' : 'none'; });
  }
  roomAt(x, z) { const i = Math.floor(x), j = Math.floor(z); if (i < 0 || j < 0 || i >= this.W || j >= this.H) return null; const c = this.cell[j * this.W + i]; return c < 0 ? null : this.rooms[c]; }

  finish() {
    const { W, H, cell, eN, eW, rooms } = this;
    const kind = (a, b) => { if (a === b) return ED.NONE; const A = a < 0 ? null : rooms[a], B = b < 0 ? null : rooms[b]; const v = !A || !B; if (v && (A || B).ledge) return ED.NONE; if (v && (A || B).parapet) return ED.RAIL; return ED.WALL; };
    for (let z = 0; z <= H; z++) for (let x = 0; x < W; x++) eN[z * W + x] = kind(z ? cell[(z - 1) * W + x] : -1, z < H ? cell[z * W + x] : -1);
    for (let z = 0; z < H; z++) for (let x = 0; x <= W; x++) eW[z * (W + 1) + x] = kind(x ? cell[z * W + x - 1] : -1, x < W ? cell[z * W + x] : -1);
    for (const [x, z, d, k, i] of this.ov) if (d === 'N') { eN[z * W + x] = k; if (k === ED.DOOR) this.dN[z * W + x] = i; } else { eW[z * (W + 1) + x] = k; if (k === ED.DOOR) this.dW[z * (W + 1) + x] = i; }
    /* prop collision boxes indexed by cell */
    const lists = Array.from({ length: W * H }, () => []); this.boxes = [];
    for (const p of this.props) if (p.col) {
      const b = [p.x - p.hx, p.z - p.hz, p.x + p.hx, p.z + p.hz], i = this.boxes.push(b) - 1;
      for (let z = Math.floor(b[1] - .4); z <= Math.floor(b[3] + .4); z++) for (let x = Math.floor(b[0] - .4); x <= Math.floor(b[2] + .4); x++) if (x >= 0 && z >= 0 && x < W && z < H) lists[z * W + x].push(i);
    }
    this.boxAt = lists;
    for (const e of this.ents) { const r = this.roomAt(e.x, e.z); e.room = r ? r.i : -1; }
    this.portals(); this.panes(); this.buildNav(); this.lightCells();
    return this;
  }
  /* coarse light probes: used by the sanity rule and to light characters / movable objects */
  lightCells() {
    const { W, H } = this; this.pA = new Float32Array(W * H * 3); this.pB = new Float32Array(W * H * 3);
    for (const l of this.lamps) { const o = l.g ? this.pB : this.pA, R = l.r;
      for (let z = Math.max(0, Math.floor(l.z - R)); z < Math.min(H, l.z + R); z++) for (let x = Math.max(0, Math.floor(l.x - R)); x < Math.min(W, l.x + R); x++) {
        if (this.cell[z * W + x] < 0) continue; const d = Math.hypot(x + .5 - l.x, z + .5 - l.z, l.y - 1.2); if (d > R) continue; const v = this.los(l.x, l.z, x + .5, z + .5, null, .3); if (!v) continue;
        const f = lampFall(d, R) * l.i * v * .8, q = (z * W + x) * 3; o[q] += l.c[0] * f; o[q + 1] += l.c[1] * f; o[q + 2] += l.c[2] * f; } }
  }
  cellLight(x, z, a, b) { const i = Math.floor(x), j = Math.floor(z); if (i < 0 || j < 0 || i >= this.W || j >= this.H) return 0; const q = (j * this.W + i) * 3, A = this.pA, B = this.pB; return (A[q] + A[q + 1] + A[q + 2]) * a * .33 + (B[q] + B[q + 1] + B[q + 2]) * b * .33; }
  /* openings between rooms: used for visibility culling, sound and lamp leaks */
  portals() {
    const { W, H, cell, eN, eW, rooms } = this; for (const r of rooms) r.portals = [];
    const add = (a, b, x0, z0, x1, z1, door) => { rooms[a].portals.push({ to: b, x0, z0, x1, z1, door }); rooms[b].portals.push({ to: a, x0, z0, x1, z1, door }); };
    for (let z = 1; z < H; z++) for (let x = 0; x < W; x++) { const a = cell[(z - 1) * W + x], b = cell[z * W + x], k = eN[z * W + x]; if (a >= 0 && b >= 0 && a !== b && (k === 0 || k === 2 || k === 4)) add(a, b, x, z, x + 1, z, this.dN[z * W + x]); }
    for (let z = 0; z < H; z++) for (let x = 1; x < W; x++) { const a = cell[z * W + x - 1], b = cell[z * W + x], k = eW[z * (W + 1) + x]; if (a >= 0 && b >= 0 && a !== b && (k === 0 || k === 2 || k === 4)) add(a, b, x, z, x, z + 1, this.dW[z * (W + 1) + x]); }
  }
  /* what the eye can pass: the openings above, plus windows (sound, light leaks and the Night Manager still stop at the glass) */
  panes() {
    const { W, H, cell, eN, eW, rooms } = this; for (const r of rooms) r.vp = r.portals.slice(); this.glass = []; let g = null;
    const pane = (a, b, x0, z0, x1, z1) => { if (a < 0 || b < 0 || a === b) return; if (g && g.a === a && g.b === b && g.x1 === x0 && g.z1 === z0) { g.x1 = x1; g.z1 = z1; } else this.glass.push(g = { a, b, x0, z0, x1, z1 }); };
    for (let z = 1; z < H; z++) for (let x = 0; x < W; x++) if (eN[z * W + x] === ED.WIN) pane(cell[(z - 1) * W + x], cell[z * W + x], x, z, x + 1, z);
    for (let x = 1; x < W; x++) for (let z = 0; z < H; z++) if (eW[z * (W + 1) + x] === ED.WIN) pane(cell[z * W + x - 1], cell[z * W + x], x, z, x, z + 1);
    for (const p of this.glass) for (const [a, b] of [[p.a, p.b], [p.b, p.a]]) if (!(rooms[a].out && curtained(rooms[b]))) rooms[a].vp.push({ to: b, x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, door: -1 });
  }
  edgeSolid(k, d, st, ign) { return k === ED.WALL || k === ED.WIN || k === ED.RAIL || (k === ED.DOOR && !ign && !(st && (st[d] & 1) && (!this.dp || this.dp[d]))); }
  /* circle against walls + props; result in this.ox / this.oz */
  collide(x, z, r, st, ign) {
    const { W, H, eN, eW, dN, dW } = this; const R = r + WALL_T; this.hit = 0;
    for (let pass = 0; pass < 2; pass++) {
      const cx = Math.floor(x), cz = Math.floor(z);
      for (let j = cz - 1; j <= cz + 2; j++) for (let i = cx - 1; i <= cx + 1; i++) {
        if (i < 0 || i >= W || j < 0 || j > H) continue;
        const k = eN[j * W + i]; if (!k || !this.edgeSolid(k, dN[j * W + i], st, ign)) continue;
        const px = clamp(x, i, i + 1), dx = x - px, dz = z - j, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
        const d = Math.sqrt(d2) || 1e-4; x = px + dx / d * R; z = j + (dz || 1e-4) / d * R; this.hit = 1;
      }
      for (let j = cz - 1; j <= cz + 1; j++) for (let i = cx - 1; i <= cx + 2; i++) {
        if (j < 0 || j >= H || i < 0 || i > W) continue;
        const k = eW[j * (W + 1) + i]; if (!k || !this.edgeSolid(k, dW[j * (W + 1) + i], st, ign)) continue;
        const pz = clamp(z, j, j + 1), dx = x - i, dz = z - pz, d2 = dx * dx + dz * dz; if (d2 >= R * R) continue;
        const d = Math.sqrt(d2) || 1e-4; x = i + (dx || 1e-4) / d * R; z = pz + dz / d * R; this.hit = 1;
      }
      const c = Math.floor(z) * W + Math.floor(x); if (x < 0 || z < 0 || x >= W || z >= H) continue;
      const l = this.boxAt[c];
      for (let n = 0; n < l.length; n++) {
        const b = this.boxes[l[n]], px = clamp(x, b[0], b[2]), pz = clamp(z, b[1], b[3]), dx = x - px, dz = z - pz, d2 = dx * dx + dz * dz;
        if (d2 >= r * r) continue; this.hit = 1;
        if (d2 > 1e-8) { const d = Math.sqrt(d2); x = px + dx / d * r; z = pz + dz / d * r; }
        else { const l0 = x - b[0], l1 = b[2] - x, l2 = z - b[1], l3 = b[3] - z, m = Math.min(l0, l1, l2, l3); if (m === l0) x = b[0] - r; else if (m === l1) x = b[2] + r; else if (m === l2) z = b[1] - r; else z = b[3] + r; }
      }
    }
    this.ox = x; this.oz = z; return this.hit;
  }
  /* line of sight over the edge grid; returns 0..1 transmission (doors leak a little when `leak` > 0) */
  los(x0, z0, x1, z1, st, leak = 0) {
    const { W, H } = this, dx = x1 - x0, dz = z1 - z0; let t = 1;
    if (Math.abs(dx) > 1e-6) { const s = dx > 0 ? 1 : -1; let i = dx > 0 ? Math.floor(x0) + 1 : Math.ceil(x0) - 1; for (; (i - x1) * s < 0; i += s) { const z = z0 + dz * (i - x0) / dx, j = Math.floor(z); if (j < 0 || j >= H || i < 0 || i > W) continue; const q = j * (W + 1) + i, k = this.eW[q]; if (k === 1 || k === 3) return 0; if (k === 2 && !(st && (st[this.dW[q]] & 1))) { if (!leak) return 0; t *= leak; } } }
    if (Math.abs(dz) > 1e-6) { const s = dz > 0 ? 1 : -1; let j = dz > 0 ? Math.floor(z0) + 1 : Math.ceil(z0) - 1; for (; (j - z1) * s < 0; j += s) { const x = x0 + dx * (j - z0) / dz, i = Math.floor(x); if (i < 0 || i >= W || j < 0 || j > H) continue; const q = j * W + i, k = this.eN[q]; if (k === 1 || k === 3) return 0; if (k === 2 && !(st && (st[this.dN[q]] & 1))) { if (!leak) return 0; t *= leak; } } }
    return t;
  }
  /* ---- navigation: half-metre nodes, A* on pooled typed arrays ---- */
  buildNav() {
    const { W, H } = this, NW = this.NW = W * 2 + 1, NH = this.NH = H * 2 + 1, N = NW * NH;
    this.nav = new Uint8Array(N); this.navDoor = new Int16Array(N).fill(-1);
    for (let j = 0; j < NH; j++) for (let i = 0; i < NW; i++) {
      const x = i / 2, z = j / 2; const r = this.roomAt(x, z) || this.roomAt(x - .01, z - .01); if (!r) continue;
      if (!(i & 1) || !(j & 1)) { let v = 0; for (const [a, b] of [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]]) if (!this.roomAt(x + a, z + b)) v = 1; if (v) continue; }
      if (!this.collide(x, z, .235, null, true)) this.nav[j * NW + i] = 1;
    }
    for (const e of this.ents) if (e.k === 'door') this.navDoor[Math.round(e.z * 2) * NW + Math.round(e.x * 2)] = e.i;
    this.g = new Float32Array(N); this.from = new Int32Array(N); this.gen = new Uint32Array(N); this.shut = new Uint32Array(N); this.cur = 0; this.heap = new Int32Array(N * 2); this.hf = new Float32Array(N * 2);
    this.pathBuf = new Int32Array(N);
  }
  nearNode(x, z, rad = 3) {
    const ci = Math.round(x * 2), cj = Math.round(z * 2); let b = -1, bd = 1e9;
    for (let j = cj - rad; j <= cj + rad; j++) for (let i = ci - rad; i <= ci + rad; i++) { if (i < 0 || j < 0 || i >= this.NW || j >= this.NH) continue; const n = j * this.NW + i; if (!this.nav[n]) continue; const d = dist2(i / 2, j / 2, x, z); if (d < bd && (d < .1 || this.los(x, z, i / 2, j / 2, null, .5))) { bd = d; b = n; } }
    return b;
  }
  /* returns node count; nodes (start->goal) in out[]. doorCost(entIdx) -> extra cost or <0 = impassable */
  path(x0, z0, x1, z1, out, doorCost) {
    const s = this.nearNode(x0, z0), t = this.nearNode(x1, z1); if (s < 0 || t < 0) return 0;
    const { NW, NH, nav, g, from, gen, shut, heap, hf, navDoor } = this, cur = ++this.cur, ti = t % NW, tj = (t / NW) | 0; let n = 0;
    const push = (v, f) => { let i = n++; while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; heap[i] = heap[p]; hf[i] = hf[p]; i = p; } heap[i] = v; hf[i] = f; };
    const pop = () => { const r = heap[0], v = heap[--n], f = hf[n]; let i = 0; for (; ;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && hf[c + 1] < hf[c]) c++; if (hf[c] >= f) break; heap[i] = heap[c]; hf[i] = hf[c]; i = c; } heap[i] = v; hf[i] = f; return r; };
    gen[s] = cur; g[s] = 0; from[s] = -1; push(s, 0);
    while (n) {
      const c = pop(); if (c === t) break; if (shut[c] === cur) continue; shut[c] = cur; /* every node is opened once: without this, rounding could reopen nodes without end */ const ci = c % NW, cj = (c / NW) | 0, gc = g[c];
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue; const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= NW || j >= NH) continue; const m = j * NW + i; if (!nav[m] || shut[m] === cur) continue;
        if (di && dj && (!nav[c + di] || !nav[c + dj * NW])) continue;
        let cost = di && dj ? .707 : .5; const d = navDoor[m]; if (d >= 0) { const k = doorCost ? doorCost(d) : 0; if (k < 0) continue; cost += k; }
        const ng = gc + cost; if (gen[m] === cur && g[m] <= ng) continue; gen[m] = cur; g[m] = ng; from[m] = c;
        if (n < heap.length - 1) push(m, ng + Math.hypot(i - ti, j - tj) * .5);
      }
    }
    if (gen[t] !== cur) return 0; let k = 0; for (let c = t; c >= 0; c = from[c]) k++; let i = k; for (let c = t; c >= 0; c = from[c]) out[--i] = c; return k;
  }
  randNode(room) { const r = this.rooms[room]; for (let k = 0; k < 24; k++) { const i = Math.round((r.x + Math.random() * r.w) * 2), j = Math.round((r.z + Math.random() * r.d) * 2), n = j * this.NW + i; if (this.nav[n] && this.roomAt(i / 2, j / 2) === r) return n; } return -1; }
}
const lampFall = (d, R) => { const k = 1 - d / R; return k <= 0 ? 0 : k * k / (.35 + d * d * .16); };
/* guests keep their curtains drawn: lit cloth from the car park, a clear view out from inside */
const curtained = r => !!r && /^room\d/.test(r.name);
