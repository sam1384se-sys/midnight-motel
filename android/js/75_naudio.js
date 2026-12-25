/* ===== SOUND (Android app): the same recordings and the same mix as the browser version, mixed by a Java thread ===== */
const AC = new Float32Array(13 * 256); let an = 0;
const aop = (...a) => { if (an + 13 > AC.length) aflush(); for (let i = 0; i < 13; i++) AC[an + i] = a[i] || 0; an += 13; };
const aflush = () => { if (!an) return; PF32.set(AC.subarray(0, an)); J_audio(an); an = 0; };
const SIX = new Map(SNDN.map((k, i) => [k, i])), LPS = ['rain', 'roof', 'wind', 'drone', 'hum', 'lap', 'tense', 'chase', 'theme', 'song'];
class NAudio {
  constructor() { this.on = 1; this.vol = { m: .9, s: 1, u: .7 }; this.mute = 0; this.stepK = 0; this.L = {}; this.raw = {}; this.mp = 1; const ct = { currentTime: 0, state: 'running' }; this.cx = ct; let f0 = 8000; this.mf = { frequency: { setTargetAtTime: v => { if (Math.abs(v - f0) > f0 * .03) { f0 = v; aop(6, v); } } } }; LPS.forEach((k, i) => { this.L[k] = { i, v: 0, c: 20000 }; aop(1, i, SIX.get('l_' + k), i > 2 && k !== 'hum' && k !== 'lap' ? 1 : 0, k === 'chase' || k === 'theme' || k === 'song' ? 0 : 1); }); }
  *prepare() { } convert() { } unlock() { }
  setVol() { const v = this.vol; aop(3, this.mute ? 0 : v.m, v.s, v.u); }
  loop(k, v, cut, tc = .4) { const l = this.L[k]; if (Math.abs(l.v - v) > .004 || !v && l.v) { l.v = v; aop(2, l.i, v, tc, 0); } if (cut && Math.abs(l.c - cut) > cut * .04) { l.c = cut; aop(2, l.i, cut, .25, 1); } }
  /* the closing song was computed when the app was built; it starts from its first note every time */
  songStep() { return true; } song(on) { if (!on === !this.sg) return; this.sg = !!on; const l = this.L.song; if (on) { aop(1, l.i, SIX.get('l_song'), 1, 0); l.v = 0; } this.loop('song', on ? 1 : 0, 0, on ? .05 : .4); }
  setPos(p, x, y, z) { aop(5, x, y, z); }
  play(k, v = 1, o) { const b = SIX.get(k); if (b === undefined || document.hidden) return null; const mode = o && o.mgr ? 3 : o && o.x != null ? 2 : o && o.pan ? 1 : 0; aop(4, b, v * (LVOL[k] || .7), (o && o.rate || 1) * (.96 + Math.random() * .08), o && o.cut || 0, mode, mode === 1 ? o.pan : mode === 2 ? o.x : 0, mode === 2 ? o.y == null ? 1.2 : o.y : 0, mode === 2 ? o.z : 0, o && o.ref || 1.6, mode >= 2 ? .35 : !o || o.dry !== 1 ? .14 : 0, o && o.delay || 0); return 1; }
  listener(x, y, z, yaw) { aop(7, x, y, z, -Math.sin(yaw), -Math.cos(yaw)); }
  pause(p) { aop(8, p ? 1 : 0); aflush(); }
}
NAudio.prototype.step = AudioSys.prototype.step;

/* voice chat: recording, packing and playing happen in Java (Talk.java); here is only the switch */
class NVoice {
  constructor(g) { this.g = g; this.st = 'off'; this.t = -1; this.q = '00'; NV_ = this; }
  poll() { const n = J_now(); if (n - this.t > 90) { this.t = n; this.q = J_sys('talk', ''); } return this.q; }
  get me() { return this.st === 'on' && this.poll()[0] === '1' ? 1 : 0; } get you() { return this.poll()[1] === '1' ? 1 : 0; }
  start() { this.st = 'ask'; this.g.micState('ask'); J_sys('mic', '1'); } stop() { const w = this.st; this.st = 'off'; J_sys('mic', '0'); if (w !== 'off') this.g.micState('off'); }
  /* 1 recording, 2 the player said yes (start now), 0 no microphone, -1 the player said no */
  told(k) { if (k === 1 && this.st === 'on') return; if (this.st === 'off') { if (k > 0) J_sys('mic', '0'); return; } if (k === 2) { J_sys('mic', '1'); return; } this.st = k > 0 ? 'on' : 'off'; this.g.micState(k > 0 ? 'on' : k < 0 ? 'no' : 'none'); }
  recv() { } setVol(v) { aop(10, v); }
}
/* Java stops the microphone when the app goes to the background; it comes back with the game */
document.addEventListener('visibilitychange', () => { if (NV_ && !document.hidden && NV_.st === 'on') J_sys('mic', '1'); });
let NV_ = null; globalThis_.J_onmic = k => { if (NV_) NV_.told(k); };
