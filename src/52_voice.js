/* ===== VOICE CHAT =====
   Talk to your friend while you play. 12 kHz speech, 4 bits a sample (IMA ADPCM), 40 ms a packet, sent through the same room relay
   and only while somebody is really speaking (about 6 KB/s). The microphone is off until the player switches it on, and it is
   switched off the moment the room closes. Nothing is recorded or stored. The Android app has the same thing in Talk.java. */
const VR = 12000, VN = 480;
const ADS = (() => { const t = [7]; while (t.length < 89) { const s = t[t.length - 1]; t.push(Math.min(32767, s + Math.max(1, (s + 5) / 10 | 0))); } return t; })(), ADI = [-1, -1, -1, -1, 2, 4, 6, 8];
const adStep = (st, c) => { const s = ADS[st.i]; let d = s >> 3; if (c & 4) d += s; if (c & 2) d += s >> 1; if (c & 1) d += s >> 2; st.p = clamp(c & 8 ? st.p - d : st.p + d, -32768, 32767); st.i = clamp(st.i + ADI[c & 7], 0, 88); return st.p; };
/* samples (-1..1) -> one packet that can be decoded without the ones before it */
const vEnc = (a, seq, st) => { const b = new Uint8Array(5 + VN / 2); b[0] = NM.VOICE; b[1] = seq; b[2] = st.p & 255; b[3] = st.p >> 8 & 255; b[4] = st.i; for (let k = 0; k < VN; k++) { const v = clamp(a[k] * 32767 | 0, -32768, 32767); let s = ADS[st.i], d = v - st.p, c = 0; if (d < 0) { c = 8; d = -d; } if (d >= s) { c |= 4; d -= s; } s >>= 1; if (d >= s) { c |= 2; d -= s; } s >>= 1; if (d >= s) c |= 1; adStep(st, c); b[5 + (k >> 1)] |= k & 1 ? c << 4 : c; } return b; };
const vDec = b => { const o = new Float32Array(VN), st = { p: (b[2] | b[3] << 8) << 16 >> 16, i: Math.min(88, b[4]) }; for (let k = 0; k < VN; k++) o[k] = adStep(st, k & 1 ? b[5 + (k >> 1)] >> 4 : b[5 + (k >> 1)] & 15) / 32768; return o; };
const VWORK = `registerProcessor('mm-mic',class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(Math.round(sampleRate/25));this.n=0}process(i){const c=i[0][0];if(c)for(let k=0;k<c.length;k++){this.b[this.n++]=c[k];if(this.n===this.b.length){this.port.postMessage(this.b);this.n=0}}return true}})`;

class Voice {
  /* st: off, ask (waiting for the player's permission), on. me / you: who is speaking right now */
  constructor(g) { this.g = g; this.st = 'off'; this.run = 0; this.me = 0; this.heard = -1e9; this.seq = 0; this.ad = { p: 0, i: 0 }; this.buf = new Float32Array(VN); this.zero(); this.vs = 0; this.vol = 1; this.lastS = -1; this.lastV = 0; }
  zero() { this.n = 0; this.pos = 0; this.pv = 0; this.nf = .004; this.hang = 0; this.pre = null; }
  get you() { return performance.now() - this.heard < 260 ? 1 : 0; }
  async start() {
    const au = this.g.au, md = navigator.mediaDevices, id = ++this.run; au.unlock(); const c = au.cx; if (!md || !md.getUserMedia || !c) return this.g.micState(window.isSecureContext === false ? 'https' : 'none'); this.st = 'ask'; this.g.micState('ask');
    const as = t => { if (navigator.audioSession) try { navigator.audioSession.type = t; } catch { /* optional */ } }; as('play-and-record'); let s, w; const end = why => { if (s) for (const t of s.getTracks()) t.stop(); as('playback'); if (this.run === id) { this.st = 'off'; this.g.micState(why); } };
    try { s = await md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); } catch (e) { return end(e && /NotAllowed|Security/.test(e.name) ? 'no' : 'none'); }
    if (this.run !== id) { for (const t of s.getTracks()) t.stop(); return; }
    try {
      const src = c.createMediaStreamSource(s), f = (type, hz) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = hz; return b; }, hp = f('highpass', 110), l1 = f('lowpass', 5000), l2 = f('lowpass', 5000), z = c.createGain(); z.gain.value = 0; src.connect(hp).connect(l1).connect(l2);
      if (c.audioWorklet) try { if (!this.wk) { const u = URL.createObjectURL(new Blob([VWORK], { type: 'text/javascript' })); this.wk = c.audioWorklet.addModule(u); } await this.wk; w = new AudioWorkletNode(c, 'mm-mic'); w.port.onmessage = e => { if (this.run === id) this.feed(e.data, c.sampleRate); }; } catch { w = null; this.wk = null; }
      if (this.run !== id) { for (const t of s.getTracks()) t.stop(); return; }
      if (!w) { w = c.createScriptProcessor(2048, 1, 1); w.onaudioprocess = e => { if (this.run === id) this.feed(e.inputBuffer.getChannelData(0), c.sampleRate); }; } l2.connect(w).connect(z).connect(c.destination);
      this.off = () => { try { src.disconnect(); l2.disconnect(); w.disconnect(); z.disconnect(); } catch { /* already gone */ } for (const t of s.getTracks()) { t.onended = null; t.stop(); } as('playback'); }; for (const t of s.getTracks()) t.onended = () => { if (this.run === id) { this.stop(); this.g.micState('none'); } };
    } catch { return end('none'); }
    this.zero(); this.st = 'on'; this.g.micState('on');
  }
  stop() { this.run++; this.me = 0; if (this.off) { this.off(); this.off = null; } const was = this.st; this.st = 'off'; if (was !== 'off') this.g.micState('off'); }
  /* microphone samples at the rate of the sound card -> 12 kHz packets */
  feed(a, sr) { const r = sr / VR; let p = this.pos; for (; p < a.length; p += r) { const i = p | 0, y = i ? a[i - 1] : this.pv; this.buf[this.n++] = y + (a[i] - y) * (p - i); if (this.n === VN) { this.n = 0; this.pack(this.buf); } } this.pos = p - a.length; this.pv = a[a.length - 1]; }
  /* speech detector: louder than the room for a moment; keeps half a second after the last word, and the 40 ms before the first */
  pack(a) {
    let e = 0; for (const v of a) e += v * v; e = Math.sqrt(e / VN); this.nf += (e - this.nf) * (e < this.nf ? .2 : .004); if (e > Math.max(.007, this.nf * 2.6)) this.hang = 13; else if (this.hang) this.hang--; const on = this.hang ? 1 : 0;
    if (on) { if (!this.me && this.pre) this.send(this.pre); this.send(a); } else this.pre = a.slice(); this.me = on;
  }
  send(a) { this.g.net.voice(vEnc(a, this.seq = this.seq + 1 & 255, this.ad)); }
  /* a packet from the friend: put it exactly after the one before, a tenth of a second behind the line so that small delays are not heard;
     after a hiccup of the line the waiting speech is played 5% faster until it has caught up */
  recv(b) {
    this.heard = performance.now(); const au = this.g.au, c = au.cx; if (b.length !== 5 + VN / 2 || this.vs > c.currentTime * c.sampleRate && (b[1] - this.lastS & 255) > 200 || !au.on || c.state !== 'running') return; const sr = c.sampleRate, t = c.currentTime * sr, n = Math.round(sr / 25 * (this.vs > t + sr * .2 ? .95 : 1)); if (this.vs > t + sr * .7) return;
    if (!this.node) { this.node = c.createGain(); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 5400; this.node.connect(f).connect(au.master); this.setVol(this.vol); } const x = vDec(b), o = c.createBuffer(1, n, sr), d = o.getChannelData(0), r = VN / n; if (this.vs < t + sr * .01) { this.vs = Math.ceil(t + sr * .1); this.lastV = 0; } else if (b[1] !== (this.lastS + 1 & 255)) this.lastV = 0; this.lastS = b[1];
    for (let i = 0; i < n; i++) { const p = i * r, k = p | 0, y = k ? x[k - 1] : this.lastV; d[i] = y + (x[k] - y) * (p - k); } this.lastV = x[VN - 1]; const s = c.createBufferSource(); s.buffer = o; s.connect(this.node); s.start(this.vs / sr); this.vs += n;
  }
  setVol(v) { this.vol = v; if (this.node) this.node.gain.value = v * 1.8; }
}
