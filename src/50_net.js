/* ===== NETWORK =====
   Host-authoritative. The guest sends its input and where it stands (20 bytes, 30 Hz). The host answers with a 20 Hz snapshot
   (~70 bytes) and, only when something changes, a small event list. Both travel as binary through the room relay.
   When both sides can (browsers and the Windows version), the two players are also linked directly (WebRTC, introduced to each
   other through the relay): inputs, snapshots and speech then skip the trip to the server. Everything that must arrive stays on
   the relay, and the moment the direct line is quiet for a second and a half all traffic is back on the relay.
   Fresh beats complete: if the socket is still busy with older bytes, a new snapshot is skipped, never queued. */
const NM = { IN: 1, JSON: 2, VOICE: 0x10, SNAP: 0x81, EV: 0x82 };
const IL = 20; /* bytes of one input */
const NERR = {
  norelay: T('No server address. Set it in Settings > Server.', 'آدرس سرور تنظیم نشده. از تنظیمات > سرور واردش کن.'), offline: T('You are offline. Solo play works without internet.', 'اینترنت قطعه. بازی تک‌نفره بدون اینترنت هم کار می‌کنه.'),
  timeout: T('The server did not answer in time.', 'سرور به‌موقع جواب نداد.'), noroom: T('No room with this code.', 'اتاقی با این کد پیدا نشد.'), full: T('That room is already full.', 'این اتاق پر شده.'), version: T('Your friend has a different version of the game. Both of you should reload.', 'نسخه‌ی بازی رفیقت فرق داره. هر دو صفحه رو دوباره باز کنید.'),
  refused: T('Could not reach the server.', 'به سرور وصل نشد.'), lost: T('Connection lost.', 'ارتباط قطع شد.'),
};
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const relayBase = () => { const s = (typeof CFG !== 'undefined' && CFG.relay || new URLSearchParams(location.search).get('relay') || RELAY_URL).trim(); if (s === 'auto') return /^https?:$/.test(location.protocol) ? location.origin.replace(/^http/, 'ws') : HOME_URL; return (/^wss?:\/\//.test(s) ? s : /^https?:\/\//.test(s) ? s.replace(/^http/, 'ws') : 'wss://' + s).replace(/\/+$/, ''); };

const STUN = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }], canRTC = () => typeof RTCPeerConnection === 'function' && (!RTCPeerConnection.able || RTCPeerConnection.able());
/* the direct line. Only the host calls; a lost packet is never repeated, the next one is newer anyway */
class Direct {
  constructor(net) { this.n = net; this.pc = null; this.dc = null; this.seen = -1e9; this.rtt = 0; this.tries = 0; this.t = {}; }
  get ok() { return !!this.dc && this.dc.readyState === 'open' && performance.now() - this.seen < 1500; }
  close() { clearInterval(this.t.ping); clearTimeout(this.t.re); const p = this.pc; this.pc = this.dc = null; this.rtt = 0; if (p) { p.onicecandidate = p.ondatachannel = p.onconnectionstatechange = null; try { p.close(); } catch { /* closed */ } } }
  make() {
    this.close(); const p = this.pc = new RTCPeerConnection({ iceServers: STUN }); this.wait = []; p.onicecandidate = e => { if (e.candidate && this.pc === p) this.n.send({ k: 'rtc', c: e.candidate.toJSON() }); }; p.ondatachannel = e => this.line(e.channel);
    p.onconnectionstatechange = () => { if (this.pc === p && p.connectionState === 'failed' && this.n.role === 'h' && this.tries < 3) { clearTimeout(this.t.re); this.t.re = setTimeout(() => this.call(), 9000); } }; return p;
  }
  line(c) {
    this.dc = c; c.binaryType = 'arraybuffer'; const hi = () => { clearInterval(this.t.ping); const f = () => { if (this.dc === c && c.readyState === 'open') try { c.send('p' + Math.round(performance.now())); } catch { /* next time */ } }; f(); this.t.ping = setInterval(f, 400); }; if (c.readyState === 'open') hi(); else c.onopen = hi;
    c.onmessage = e => { if (this.dc !== c || !this.n.peer) return; const d = e.data; if (typeof d === 'string') { if (d[0] === 'p') try { c.send('q' + d.slice(1)); } catch { /* closing */ } if (d[0] === 'q') { const now = performance.now(), r = now - d.slice(1); this.seen = now; this.tries = 0; this.rtt = this.rtt ? lerp(this.rtt, r, .2) : r; } } else { this.n.recv += d.byteLength; this.n.bin(d); } };
  }
  async call() { if (!canRTC()) return; this.tries++; try { const p = this.make(); this.line(p.createDataChannel('f', { ordered: false, maxRetransmits: 0 })); await p.setLocalDescription(await p.createOffer()); if (this.pc === p) this.n.send({ k: 'rtc', d: p.localDescription }); } catch { this.close(); } }
  async take(m) {
    if (!canRTC()) return; try {
      if (m.d) { if (m.d.type === 'offer') { if (this.n.role === 'h') return; const p = this.make(); await p.setRemoteDescription(m.d); await p.setLocalDescription(await p.createAnswer()); if (this.pc === p) this.n.send({ k: 'rtc', d: p.localDescription }); } else if (this.pc) await this.pc.setRemoteDescription(m.d); if (this.pc) { const w = this.wait; this.wait = []; for (const c of w) await this.pc.addIceCandidate(c); } }
      else if (m.c && this.pc) { if (this.pc.remoteDescription) await this.pc.addIceCandidate(m.c); else this.wait.push(m.c); }
    } catch { /* no direct line then: the relay carries everything */ }
  }
  send(b) { if (!this.ok || !this.n.peer || this.dc.bufferedAmount > 2000) return false; try { this.dc.send(b); this.n.sent += b.byteLength; return true; } catch { return false; } }
}

class Net {
  constructor(on) { this.on = on; this.ws = null; this.state = 'off'; this.rtt = 0; this.peer = 0; this.code = ''; this.role = ''; this.tok = ''; this.tries = 0; this.out = new DataView(new ArrayBuffer(4096)); this.timers = {}; this.seen = 0; this.sent = 0; this.recv = 0; this.dec = new TextDecoder(); this.enc = new TextEncoder(); this.dir = new Direct(this); this.in3 = new Uint8Array(IL * 3); this.inN = 0; }
  /* what the player feels: straight to the friend, or to the server and back */
  get lag() { return this.dir.ok ? this.dir.rtt : this.rtt; }
  mk() { return Array.from(crypto.getRandomValues(new Uint8Array(4)), v => ABC[v & 31]).join(''); }
  host() { this.role = 'h'; this.code = this.mk(); if (relayBase() !== HOME_URL || navigator.onLine === false) return this.open1(); this.dead = 0; this.set('connecting'); const n = this.pick = (this.pick || 0) + 1; this.nearest().then(r => { if (this.pick !== n || this.dead) return; if (r) this.code = r.code; this.open1(r && r.tok); if (r) setTimeout(() => { try { r.ws.close(); } catch { /* closed */ } }, 1500); }); }
  /* a room lives in one city for good and the server draws that city by lot: open a few, measure each from here, keep the closest */
  nearest() {
    return new Promise(done => {
      const base = relayBase(), L = [], t0 = performance.now(); let over = 0; const end = () => { if (over) return; over = 1; clearInterval(iv); const ok = L.filter(r => r.n > 2 && r.ws.readyState === 1).sort((a, b) => a.best - b.best), w = ok[0]; for (const r of L) if (r !== w) { r.ws.onmessage = r.ws.onclose = null; try { if (r.ws.readyState === 1) r.ws.send('bye'); r.ws.close(); } catch { /* closed */ } } if (w) w.ws.onmessage = null; done(w); };
      for (const h of ['auto', 'eeur', 'me', 'auto', 'weur', 'eeur', 'me']) { const r = { code: this.mk(), tok: this.mk() + this.mk() + this.mk(), n: 0, best: 1e9, h, t: 0 }; try { r.ws = new WebSocket(`${base}/ws?r=${r.code}&role=h&k=${r.tok}&h=${h}`); } catch { continue; } L.push(r); r.ws.binaryType = 'arraybuffer';
        r.ws.onmessage = e => { const n = performance.now(); if (e.data === 'p') { r.n++; if (r.n > 1) r.best = Math.min(r.best, n - r.t); } else if (typeof e.data !== 'string' || !e.data.includes('"ok"')) return; if (r.n < 7) { r.t = performance.now(); r.ws.send('p'); } }; }
      const iv = setInterval(() => { const t = performance.now() - t0; if (t > 3500 || t > 900 && L.every(r => r.n > 6 || r.ws.readyState > 1)) end(); }, 60);
    });
  }
  join(code) { this.pick = (this.pick || 0) + 1; this.role = 'g'; this.code = code; this.open1(); }
  open1(tok) { this.tok = tok || Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join(''); this.tries = 0; this.dead = 0; this.was = 0; this.t0 = performance.now(); this.connect(); }
  set(s, e) { this.state = s; this.on.state(s, e); }
  connect() {
    clearTimeout(this.timers.re); clearTimeout(this.timers.to); const base = relayBase(); if (!base) return this.fail('norelay'); if (navigator.onLine === false && !this.was) return this.fail('offline'); if (this.ws) { const w = this.ws; this.ws = null; w.onclose = w.onmessage = w.onerror = null; try { w.close(); } catch { /* dead */ } }
    this.set(this.was ? 'reconnecting' : 'connecting'); let ws; try { ws = new WebSocket(`${base}/ws?r=${this.code}&role=${this.role}&k=${this.tok}`); } catch { return this.fail('refused'); }
    ws.binaryType = 'arraybuffer'; this.ws = ws; this.timers.to = setTimeout(() => this.drop('timeout'), this.was ? 5000 : CONNECT_TIMEOUT);
    ws.onmessage = e => { if (this.ws !== ws) return; this.seen = performance.now(); if (typeof e.data === 'string') this.text(e.data); else { this.recv += e.data.byteLength; this.bin(e.data); } }; ws.onclose = () => { if (this.ws === ws) this.drop('refused'); }; ws.onerror = () => { };
  }
  text(s) {
    if (s === 'p') { /* the middle one of the last few, without the first (it still carries the handshake) */ const r = performance.now() - this.pt; this.pt = 0; this.ps = this.ps || []; if (this.pw) this.ps.push(r); this.pw = 1; if (this.ps.length > 8) this.ps.shift(); const a = [...this.ps].sort((x, y) => x - y); this.rtt = a[a.length >> 1] || r; return; } let m; try { m = JSON.parse(s); } catch { return; }
    if (m.t === 'ok') { clearTimeout(this.timers.to); const re = this.was; this.was = 1; this.tries = 0; this.lostT = 0; this.pt = 0; this.set('open', re); clearInterval(this.timers.ping); this.timers.ping = setInterval(() => this.ping(), 1000); this.ping(); if (m.peer) this.setPeer(1); else if (this.role === 'g' || re) this.setPeer(0); }
    else if (m.t === 'peer') this.setPeer(m.on, m.bye); else if (m.t === 'err') { if (m.c === 'taken' && !this.was) return this.host(); this.fail(NERR[m.c] ? m.c : 'refused'); }
  }
  setPeer(on, bye) { this.peer = on; if (!on) this.dir.close(); if (on) this.send({ k: 'hi', v: VERSION, r: canRTC() ? 1 : 0 }); this.on.peer(on, bye); }
  ping() { const n = performance.now(); if (n - this.seen > 7000 || this.pt && n - this.pt > 7000) return this.drop('lost'); if (!this.pt && this.ws && this.ws.readyState === 1) { this.pt = n; this.ws.send('p'); } }
  /* the socket died: retry quietly while the seat is reserved, then say so clearly */
  drop(why) {
    clearInterval(this.timers.ping); clearTimeout(this.timers.to); const w = this.ws; this.ws = null; if (w) { w.onclose = w.onmessage = null; try { w.close(); } catch { /* dead */ } } if (this.dead) return; const n = performance.now(); if (!this.was) { if (why === 'refused' && this.tries++ < 2 && n - this.t0 < CONNECT_TIMEOUT) { this.timers.re = setTimeout(() => this.connect(), 700); return; } return this.fail(why); }
    if (!this.lostT) this.lostT = n; if (n - this.lostT > PEER_GRACE) return this.fail('lost'); this.set('reconnecting'); this.timers.re = setTimeout(() => this.connect(), Math.min(3000, 250 * 2 ** this.tries++));
  }
  fail(e) { this.stop(); this.set('error', e); }
  stop() { this.dead = 1; this.dir.close(); for (const k in this.timers) { clearTimeout(this.timers[k]); clearInterval(this.timers[k]); } const w = this.ws; this.ws = null; this.peer = 0; if (w) { w.onclose = w.onmessage = null; try { if (w.readyState === 1) w.send('bye'); w.close(); } catch { /* dead */ } } }
  leave() { this.stop(); this.state = 'off'; }
  /* back from another app: check the line at once instead of waiting for a timeout */
  wake() { if (this.dead || this.state === 'off' || this.state === 'error') return; if (!this.ws || this.ws.readyState > 1) return this.connect(); this.pt = 0; this.seen = performance.now() - 4500; this.ping(); setTimeout(() => { if (this.pt) this.ping(); }, 2600); }
  busy(n = 512) { return !this.ws || this.ws.readyState !== 1 || this.ws.bufferedAmount > n; }
  raw(b) { if (this.ws && this.ws.readyState === 1 && this.peer) { this.ws.send(b); this.sent += b.byteLength; return true; } return false; }
  /* speech is only worth something now: when the line is full a packet is dropped, never queued */
  voice(b) { if (!this.dir.send(b) && !this.busy(1500)) this.raw(b); }
  send(o) { const j = this.enc.encode(JSON.stringify(o)), b = new Uint8Array(j.length + 1); b[0] = NM.JSON; b.set(j, 1); this.raw(b); }
  /* ---- frames ---- */
  sendInput(seq, i, p, fc) { const d = this.out; d.setUint8(0, NM.IN); d.setUint16(1, seq & 65535); d.setInt8(3, i.mx); d.setInt8(4, i.mz); d.setUint16(5, ((i.yaw % TAU + TAU) % TAU) / TAU * 65535); d.setInt16(7, i.pitch * 10000); d.setUint8(9, i.btn); d.setUint8(10, i.tgt); d.setUint16(11, p.x * 500); d.setUint16(13, p.z * 500); d.setInt8(15, clamp(p.vx * 24, -127, 127)); d.setInt8(16, clamp(p.vz * 24, -127, 127)); d.setUint8(17, p.st * 255); d.setUint8(18, p.ex | p.run << 1); d.setUint8(19, fc); const b = new Uint8Array(d.buffer, 0, IL), q = this.in3; /* the direct line may lose one: each packet repeats the two before it */ q.copyWithin(0, IL); q.set(b, IL * 2); this.inN = Math.min(3, this.inN + 1); return this.dir.send(q.subarray(IL * (3 - this.inN))) || this.raw(b); }
  sendEvents(ev) { let o = 3, n = 0; const d = this.out; const flush = () => { if (!n) return; d.setUint8(0, NM.EV); d.setUint16(1, n); this.raw(new Uint8Array(d.buffer, 0, o)); o = 3; n = 0; }; for (const e of ev) { if (e[0] === EV.NOISE) continue; let k = 5; while (k > 0 && !e[k]) k--; d.setUint8(o++, e[0] | k << 5); for (let i = 1; i <= k; i++) { d.setInt16(o, clamp(Math.round(e[i]), -32768, 32767)); o += 2; } n++; if (o > 3900) flush(); } flush(); }
  sendSnap(S, ack, rdy) {
    const di = rdy && this.dir.ok; if (!di && this.busy(600)) return; const d = this.out; let o = 0; d.setUint8(o, NM.SNAP); d.setUint16(o + 1, ack & 65535); d.setUint32(o + 3, S.t * 1000); o = 7;
    for (const p of S.p) { d.setUint16(o, p.x * 500); d.setUint16(o + 2, p.z * 500); d.setInt8(o + 4, clamp(p.vx * 24, -127, 127)); d.setInt8(o + 5, clamp(p.vz * 24, -127, 127)); d.setUint16(o + 6, ((p.yaw % TAU + TAU) % TAU) / TAU * 65535); d.setInt8(o + 8, p.pitch * 80); d.setUint16(o + 9, p.on | p.npc << 1 | p.flash << 2 | p.run << 3 | p.down << 4 | p.dead << 5 | (p.grab > 0) << 6 | (p.rev > 0) << 7 | p.ex << 8 | (p.inv > 0) << 9 | (p.stay ? 1 : 0) << 10 | p.fc << 11); d.setUint8(o + 11, p.cr * 255); d.setUint8(o + 12, p.hp); d.setUint8(o + 13, p.bat); d.setUint8(o + 14, p.san); d.setUint8(o + 15, p.st * 255); d.setUint8(o + 16, p.bottles | p.bands << 4); d.setUint8(o + 17, p.bats); d.setInt16(o + 18, p.hide); d.setUint8(o + 20, clamp(p.hold, 0, 1) * 255); d.setUint8(o + 21, p.gv * 255); d.setInt16(o + 22, p.he); d.setUint8(o + 24, Math.max(p.down ? p.bleed : p.deadT > 200 ? 0 : p.deadT, 0)); d.setUint8(o + 25, p.breath * 200); o += 26; }
    const m = S.m; d.setUint8(o, m.on ? 1 + m.st : 0); if (m.on) { d.setUint16(o + 1, m.x * 500); d.setUint16(o + 3, m.z * 500); d.setUint16(o + 5, ((m.yaw % TAU + TAU) % TAU) / TAU * 65535); d.setUint8(o + 7, m.spd * 40); d.setUint8(o + 8, m.vic < 0 ? 0 : m.vic | (m.rage ? 2 : 0)); o += 9; } else o++;
    const b = new Uint8Array(d.buffer, 0, o); if (!di || !this.dir.send(b)) this.raw(b);
  }
  bin(b) {
    const d = new DataView(b), k = d.getUint8(0); switch (k) {
      case NM.IN: for (let o = 0; o + IL <= b.byteLength; o += IL) this.on.input({ seq: d.getUint16(o + 1), mx: d.getInt8(o + 3), mz: d.getInt8(o + 4), yaw: wrapA(d.getUint16(o + 5) / 65535 * TAU), pitch: d.getInt16(o + 7) / 10000, btn: d.getUint8(o + 9), tgt: d.getUint8(o + 10), x: d.getUint16(o + 11) / 500, z: d.getUint16(o + 13) / 500, vx: d.getInt8(o + 15) / 24, vz: d.getInt8(o + 16) / 24, st: d.getUint8(o + 17) / 255, ex: d.getUint8(o + 18) & 1, run: d.getUint8(o + 18) >> 1 & 1, fc: d.getUint8(o + 19) }); break;
      case NM.JSON: { let m; try { m = JSON.parse(this.dec.decode(new Uint8Array(b, 1))); } catch { return; } if (m.k === 'hi' && m.v !== VERSION) { this.fail('version'); return; } if (m.k === 'hi') { this.dir.tries = 0; if (m.r && this.role === 'h') this.dir.call(); } if (m.k === 'rtc') { this.dir.take(m); return; } this.on.msg(m); break; }
      case NM.VOICE: this.on.voice(new Uint8Array(b)); break;
      case NM.EV: { const n = d.getUint16(1), out = []; let o = 3; for (let i = 0; i < n; i++) { const h = d.getUint8(o++), e = [h & 31, 0, 0, 0, 0, 0]; for (let j = 1; j <= h >> 5; j++) { e[j] = d.getInt16(o); o += 2; } out.push(e); } this.on.events(out); break; }
      case NM.SNAP: {
        const s = { ack: d.getUint16(1), t: d.getUint32(3) / 1000, p: [], m: null, at: performance.now() }; let o = 7; for (let i = 0; i < 2; i++) { const f = d.getUint16(o + 9); s.p.push({ x: d.getUint16(o) / 500, z: d.getUint16(o + 2) / 500, vx: d.getInt8(o + 4) / 24, vz: d.getInt8(o + 5) / 24, yaw: wrapA(d.getUint16(o + 6) / 65535 * TAU), pitch: d.getInt8(o + 8) / 80, on: f & 1, npc: f >> 1 & 1, flash: f >> 2 & 1, run: f >> 3 & 1, down: f >> 4 & 1, dead: f >> 5 & 1, grab: f >> 6 & 1, rev: f >> 7 & 1 ? 1 : -1, ex: f >> 8 & 1, inv: f >> 9 & 1, stay: f >> 10 & 1, fc: f >> 11, cr: d.getUint8(o + 11) / 255, hp: d.getUint8(o + 12), bat: d.getUint8(o + 13), san: d.getUint8(o + 14), st: d.getUint8(o + 15) / 255, bottles: d.getUint8(o + 16) & 15, bands: d.getUint8(o + 16) >> 4, bats: d.getUint8(o + 17), hide: d.getInt16(o + 18), hold: d.getUint8(o + 20) / 255, gv: d.getUint8(o + 21) / 255, he: d.getInt16(o + 22), bleed: d.getUint8(o + 24), deadT: d.getUint8(o + 24), breath: d.getUint8(o + 25) / 200 }); o += 26; }
        const st = d.getUint8(o); s.m = st ? { on: 1, st: st - 1, x: d.getUint16(o + 1) / 500, z: d.getUint16(o + 3) / 500, yaw: wrapA(d.getUint16(o + 5) / 65535 * TAU), spd: d.getUint8(o + 7) / 40, vic: d.getUint8(o + 8) & 1, rage: d.getUint8(o + 8) >> 1 } : { on: 0, st: 0, x: 0, z: 0, yaw: 0, spd: 0, vic: 0, rage: 0 }; this.on.snap(s); break;
      }
    }
  }
}
