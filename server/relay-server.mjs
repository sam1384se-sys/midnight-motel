/* ════════════════════════════════════════════════════════════════════════════════════
   MIDNIGHT MOTEL - room relay.  One file, two ways to run it:

   A) CLOUDFLARE WORKERS (free plan is enough; also hosts the game itself)
        1.  cd server
        2.  npx wrangler login
        3.  npx wrangler deploy
      Open the https://midnight-motel.<your-account>.workers.dev address it prints: the game and
      the relay are both there, and the game's RELAY_URL = "auto" needs no change.
      Custom domain: Cloudflare dashboard > Workers > midnight-motel > Settings > Domains & Routes.
      Region: LOCATION_HINT in wrangler.toml ("me" = Middle East, "weur" / "eeur" = Europe, Frankfurt side).
      Note: *.workers.dev is filtered on some Iranian networks - a custom domain is the safer choice.

   B) ANY SMALL VPS (no packages to install, Node 18 or newer)
        PORT=8080 node relay-server.mjs
      Put it behind HTTPS (Caddy:  motel.example.com { reverse_proxy 127.0.0.1:8080 } ).

   If the game is hosted somewhere else, put  wss://your-relay-address  in RELAY_URL at the top of the
   game file, or in the game under Settings > Server.

   The relay knows nothing about the game. It pairs a host with one guest under a 4-character code
   and forwards their binary frames. Nothing is stored except the two seat tokens of an open room.
   ════════════════════════════════════════════════════════════════════════════════════ */
const GRACE_MS = 75000;        // how long a dropped player's seat is kept
const MAX_FRAME = 131072;      // largest forwarded message
const CODE = /^[A-HJ-NP-Z2-9]{4}$/;
const J = o => JSON.stringify(o);

/* seat rules shared by both runtimes. seats = { h: {tok, on, t}, g: {...} } -> error string or '' */
function takeSeat(seats, role, tok, now) {
  const s = seats[role], o = seats.h;
  if (role === 'g' && !(o && (o.on || now - o.t < GRACE_MS))) return 'noroom';
  if (s && s.tok !== tok && (s.on || now - s.t < (role === 'h' ? GRACE_MS : 0))) return role === 'h' ? 'taken' : 'full';
  seats[role] = { tok, on: 1, t: now }; return '';
}
const parse = url => { const q = url.searchParams, code = (q.get('r') || '').toUpperCase(), role = q.get('role') === 'h' ? 'h' : 'g', tok = (q.get('k') || '').slice(0, 40); return CODE.test(code) && tok.length > 7 ? { code, role, tok } : null; };

/* the game opens rooms in several places and keeps the one with the lowest ping */
const near = (url, env) => { const h = url.searchParams.get('h'); return h === 'auto' ? {} /* right beside the Cloudflare city this visitor comes in through */ : { locationHint: ['me', 'weur', 'eeur'].includes(h) ? h : env.LOCATION_HINT || 'me' }; };

/* ───────────── A) Cloudflare Worker + Durable Object ───────────── */
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/health') return new Response('ok', { headers: { 'access-control-allow-origin': '*' } });
    /* which Cloudflare city answers this visitor, and in which one the rooms live */
    if (url.pathname === '/where') { const id = env.ROOMS.newUniqueId(), r = await env.ROOMS.get(id, near(url, env)).fetch('https://room/where'); return new Response(J({ you: req.cf?.colo, country: req.cf?.country, room: await r.text() }), { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' } }); }
    if (url.pathname === '/ws') {
      if (req.headers.get('Upgrade') !== 'websocket') return new Response('websocket only', { status: 426 });
      const p = parse(url); if (!p) return new Response('bad room', { status: 400 });
      const id = env.ROOMS.idFromName(p.code), where = near(url, env); /* only counts when the room is new */
      return env.ROOMS.get(id, where).fetch(req);
    }
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response('Midnight Motel relay is running.');
  },
};
export class Room {
  constructor(state) { this.state = state; if (state.setWebSocketAutoResponse) state.setWebSocketAutoResponse(new WebSocketRequestResponsePair('p', 'p')); }
  sock(role, not) { return this.state.getWebSockets(role).find(w => w !== not && w.readyState === 1); }
  tell(role, o) { const w = this.sock(role); if (w) try { w.send(J(o)); } catch { /* already closing */ } }
  async fetch(req) {
    if (new URL(req.url).pathname === '/where') { const t = await fetch('https://www.cloudflare.com/cdn-cgi/trace').then(r => r.text()).catch(() => ''); return new Response(/colo=(\w+)/.exec(t)?.[1] || '?'); }
    const p = parse(new URL(req.url)), now = Date.now(), seats = await this.state.storage.get('seats') || {};
    for (const r of ['h', 'g']) if (seats[r]) seats[r].on = this.sock(r) ? 1 : 0;
    const [client, server] = Object.values(new WebSocketPair()), err = takeSeat(seats, p.role, p.tok, now);
    if (err) { server.accept(); server.send(J({ t: 'err', c: err })); server.close(4000, err); return new Response(null, { status: 101, webSocket: client }); }
    for (const w of this.state.getWebSockets(p.role)) { w.serializeAttachment({ old: 1 }); try { w.close(4001, 'replaced'); } catch { /* gone */ } }
    this.state.acceptWebSocket(server, [p.role]); server.serializeAttachment({ role: p.role }); await this.state.storage.put('seats', seats); await this.state.storage.deleteAlarm();
    const other = p.role === 'h' ? 'g' : 'h', on = this.sock(other) ? 1 : 0; server.send(J({ t: 'ok', peer: on })); if (on) this.tell(other, { t: 'peer', on: 1 });
    return new Response(null, { status: 101, webSocket: client });
  }
  webSocketMessage(ws, msg) {
    const a = ws.deserializeAttachment() || {}; if (a.old) return; if (typeof msg === 'string') { if (msg === 'p') ws.send('p'); else if (msg === 'bye') return this.leave(ws, a, 1); return; }
    if (msg.byteLength > MAX_FRAME) return; const o = this.sock(a.role === 'h' ? 'g' : 'h'); if (o) o.send(msg);
  }
  webSocketClose(ws) { return this.leave(ws, ws.deserializeAttachment() || {}, 0); }
  webSocketError(ws) { return this.leave(ws, ws.deserializeAttachment() || {}, 0); }
  async leave(ws, a, bye) {
    if (a.old) return; ws.serializeAttachment({ old: 1 }); this.tell(a.role === 'h' ? 'g' : 'h', { t: 'peer', on: 0, bye });
    const seats = await this.state.storage.get('seats') || {}; if (seats[a.role]) { seats[a.role].on = 0; seats[a.role].t = bye ? 0 : Date.now(); } await this.state.storage.put('seats', seats);
    try { ws.close(1000); } catch { /* closed */ } await this.state.storage.setAlarm(Date.now() + GRACE_MS + 1000);
  }
  async alarm() { if (!this.state.getWebSockets().some(w => w.readyState === 1)) await this.state.storage.deleteAll(); }
}

/* ───────────── B) plain Node server (skipped inside a Worker) ───────────── */
if (typeof WebSocketPair === 'undefined' && typeof process !== 'undefined' && process.versions?.node && !process.env.RELAY_NO_LISTEN) {
  const node = m => import('node:' + m), [http, crypto, fs, path, { fileURLToPath }] = await Promise.all([node('http'), node('crypto'), node('fs'), node('path'), node('url')]);
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../game'), rooms = new Map();
  const frame = (op, data) => { const n = data.length, h = n < 126 ? Buffer.from([128 | op, n]) : n < 65536 ? Buffer.from([128 | op, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([128 | op, 127, 0, 0, 0, 0]), (b => { b.writeUInt32BE(n); return b; })(Buffer.alloc(4))]); return Buffer.concat([h, data]); };
  const send = (s, op, d) => { if (s && !s.destroyed) s.write(frame(op, d)); }, text = (s, o) => send(s, 1, Buffer.from(J(o)));
  const server = http.createServer((req, res) => {
    const p = new URL(req.url, 'http://x').pathname; if (p === '/health') { res.writeHead(200, { 'access-control-allow-origin': '*' }); return res.end('ok'); }
    const f = p === '/' || p === '/index.html' ? 'index.html' : p === '/sw.js' ? 'sw.js' : ''; if (!f) { res.writeHead(404); return res.end('not found'); }
    fs.readFile(path.join(root, f), (e, d) => { if (e) { res.writeHead(404); return res.end('Midnight Motel relay is running.'); } res.writeHead(200, { 'content-type': f === 'sw.js' ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8', 'cache-control': 'no-cache' }); res.end(d); });
  });
  server.on('upgrade', (req, sock) => {
    const p = parse(new URL(req.url, 'http://x')), key = req.headers['sec-websocket-key']; if (!key || !req.url.startsWith('/ws') || !p) { sock.end('HTTP/1.1 400 Bad Request\r\n\r\n'); return; }
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n'); sock.setNoDelay(true); sock.on('error', () => sock.destroy());
    let R = rooms.get(p.code); if (!R) R = { seats: {}, s: {} }; const err = takeSeat(R.seats, p.role, p.tok, Date.now()); if (err) { text(sock, { t: 'err', c: err }); sock.end(frame(8, Buffer.from([15, 160]))); return; }
    rooms.set(p.code, R); const other = p.role === 'h' ? 'g' : 'h', old = R.s[p.role]; R.s[p.role] = sock; if (old) { old.stale = 1; old.end(frame(8, Buffer.from([15, 161]))); }
    text(sock, { t: 'ok', peer: R.s[other] ? 1 : 0 }); if (R.s[other]) text(R.s[other], { t: 'peer', on: 1 });
    const leave = bye => { if (sock.stale) return; sock.stale = 1; if (R.s[p.role] === sock) R.s[p.role] = null; const st = R.seats[p.role]; st.on = 0; st.t = bye ? 0 : Date.now(); if (R.s[other]) text(R.s[other], { t: 'peer', on: 0, bye: bye ? 1 : 0 }); };
    let buf = Buffer.alloc(0), parts = [], pop = 0, seen = Date.now(); const live = setInterval(() => { if (Date.now() - seen > 30000) sock.destroy(); }, 10000);
    sock.on('close', () => { clearInterval(live); leave(0); });
    sock.on('data', d => {
      seen = Date.now(); buf = buf.length ? Buffer.concat([buf, d]) : d;
      for (;;) {
        if (buf.length < 2) return; const op = buf[0] & 15, fin = buf[0] & 128; let n = buf[1] & 127, o = 2; if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); o = 4; } else if (n === 127) { if (buf.length < 10) return; n = buf.readUInt32BE(6); o = 10; } if (n > MAX_FRAME || !(buf[1] & 128)) { sock.destroy(); return; } if (buf.length < o + 4 + n) return;
        const m = buf.subarray(o, o + 4), b = Buffer.from(buf.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) b[i] ^= m[i & 3]; buf = buf.subarray(o + 4 + n);
        if (op === 8) { send(sock, 8, b); sock.end(); leave(0); return; } if (op === 9) { send(sock, 10, b); continue; } if (op === 10) continue; if (op) pop = op; parts.push(b); if (!fin) continue; const msg = parts.length > 1 ? Buffer.concat(parts) : parts[0]; parts = [];
        if (pop === 1) { const t = msg.toString(); if (t === 'p') send(sock, 1, Buffer.from('p')); else if (t === 'bye') { leave(1); sock.end(frame(8, Buffer.from([3, 232]))); return; } continue; }
        /* never queue stale movement frames behind a slow phone: snapshots (type 0x81) and late speech (0x10) are dropped, events are not */
        const t = R.s[other]; if (t && !((msg[0] === 0x81 || msg[0] === 0x10) && t.writableLength > 4096)) send(t, 2, msg);
      }
    });
  });
  setInterval(() => { const now = Date.now(); for (const [c, R] of rooms) if (!R.s.h && !R.s.g && Math.max(R.seats.h?.t || 0, R.seats.g?.t || 0) < now - GRACE_MS) rooms.delete(c); }, 15000).unref();
  const port = +(process.env.PORT || 8080); server.listen(port, process.env.HOST || '0.0.0.0', () => console.log('Midnight Motel: http://localhost:' + port));
}
