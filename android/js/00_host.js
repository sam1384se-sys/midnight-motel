/* ===== HOST LAYER (Android app): there is no browser here. The engine writes graphics commands into memory that Java shares
   with it, and Java plays them straight into OpenGL ES 3. Text, menus and sign textures go to android.graphics the same way. =====
   Java provides (all prefixed J_): J_mem cmd/blob/paint buffers, J_flush, J_gl, J_canvas, J_measure, J_audio, J_sys, J_now, J_store */
const globalThis_ = globalThis, window = globalThis_, HW = { w: J_pre.w, h: J_pre.h, dpr: J_pre.dpr, sl: J_pre.sl, sr: J_pre.sr, st: J_pre.st, sb: J_pre.sb, api: J_pre.api }; window.innerWidth = HW.w; window.innerHeight = HW.h; window.devicePixelRatio = HW.dpr;
const performance = { now: () => J_now() };
const console = { log: (...a) => J_sys('log', a.join(' ')), error: (...a) => J_sys('err', a.map(e => e && e.stack || String(e)).join(' ')), warn: (...a) => J_sys('log', a.join(' ')) };

/* ---- timers and frames: driven by the display ---- */
const Tm = { n: 1, m: new Map(), raf: [], ev: {} };
const setTimeout = (f, ms = 0) => { const id = Tm.n++; Tm.m.set(id, { f, t: J_now() + (ms || 0), e: 0 }); return id; };
const setInterval = (f, ms) => { const id = Tm.n++; Tm.m.set(id, { f, t: J_now() + ms, e: ms }); return id; };
const clearTimeout = id => { Tm.m.delete(id); }, clearInterval = clearTimeout;
const requestAnimationFrame = f => { Tm.raf.push(f); return 1; };
const addEventListener = (t, f) => { (Tm.ev[t] = Tm.ev[t] || []).push(f); };
const fire = (t, e = {}) => { for (const f of Tm.ev[t] || []) try { f(e); } catch (x) { console.error(x); } };

/* ---- small browser-shaped helpers the shared code expects ---- */
const atob = s => { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; let o = '', b = 0, n = 0; for (const c of s) { const v = A.indexOf(c); if (v < 0) continue; b = b << 6 | v; n += 6; if (n >= 8) { n -= 8; o += String.fromCharCode(b >> n & 255); } } return o; };
class URLSearchParams { get() { return null; } }
class TextEncoder { encode(s) { s = unescape(encodeURIComponent(s)); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; } }
class TextDecoder { decode(b) { let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return decodeURIComponent(escape(s)); } }
const crypto = { getRandomValues(a) { const h = J_sys('rand', String(a.length)); for (let i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16); return a; } };
const LS = { ...J_pre.save }; const localStorage = { getItem: k => k in LS ? LS[k] : null, setItem(k, v) { v = String(v); if (LS[k] === v) return; LS[k] = v; J_store(k, v); }, removeItem(k) { if (!(k in LS)) return; delete LS[k]; J_store(k, null); } };
const location = { protocol: 'app:', hash: '', search: '', pathname: '', hostname: '', reload: () => J_sys('restart', '') };
const history = { replaceState() { } };
const matchMedia = () => ({ matches: false });
const navigator = { userAgent: 'Android native', maxTouchPoints: 5, onLine: true /* always try: with a VPN Android can say offline while the line works */, standalone: true, platform: 'Android', vibrate: ms => { J_sys('vibrate', String(Array.isArray(ms) ? ms.reduce((a, b, i) => a + (i % 2 ? 0 : b), 0) : ms)); }, share: o => { J_sys('share', o.text); return Promise.resolve(); } };

/* ---- elements: the shared code only ever sets a few properties, the drawing code in 80_nui.js reads them ---- */
class El {
  constructor(id, kids = []) { this.id = id; this.children = kids; this.dataset = {}; this.h = {}; this.textContent = ''; this.html = ''; this.sty(); this.hidden = false; this.value = ''; const c = this.cls = new Set(); this.classList = { add: k => c.add(k), remove: k => c.delete(k), contains: k => c.has(k), toggle: (k, v) => { if (v === undefined ? !c.has(k) : v) c.add(k); else c.delete(k); } }; }
  sty() { const s = this.s = {}; Object.defineProperty(s, 'setProperty', { value: (k, v) => { s[k] = v; }, enumerable: false }); }
  get style() { return this.s; } set style(v) { /* css text: the native interface has its own look */ }
  get firstChild() { return this.children[0]; } get firstElementChild() { return this.children[0]; } get lastChild() { return this.children[this.children.length - 1]; }
  get innerHTML() { return this.html; } set innerHTML(v) { this.html = v; }
  set className(v) { this.cls.clear(); for (const k of v.split(' ')) if (k) this.cls.add(k); } get className() { return [...this.cls].join(' '); }
  addEventListener(t, f) { (this.h[t] = this.h[t] || []).push(f); } emit(t, e) { for (const f of this.h[t] || []) f(e); }
  removeAttribute(a) { if (a === 'style') this.sty(); } setAttribute() { } appendChild(e) { this.children.push(e); return e; } remove() { } focus() { }
  closest(s) { return s === '.pad' && this.dataset.b ? this : null; } querySelector(s) { return s === 'em' ? this.em : null; }
}
const EL = {}; const PADS = ['run', 'crouch', 'torch', 'throw', 'hide', 'heal', 'ping', 'hand'].map(b => { const e = new El('b_' + b); e.dataset.b = b; e.em = new El('em'); e.em.hidden = true; return e; });
for (const id of ['cv', 'slat', 'hud', 'top', 'net', 'tB', 'tP', 'tM', 'vmb', 'vms', 'pmb', 'mate', 'nois', 'dot', 'pr', 'toast', 'sub', 'title', 'chap', 'sett', 'coop', 'nick', 'nn', 'pause', 'bagp', 'note', 'keyp', 'cred', 'end', 'wait', 'card', 'fade', 'hs', 'jc', 'kd']) EL[id] = new El(id);
EL.obj = new El('obj', [new El('small'), new El('b')]); EL.san = new El('san', [new El('span'), new El('i', [new El('u')])]); EL.ring = new El('ring', [new El('circle')]); EL.gau = new El('gau', [new El('i'), new El('u')]); EL.joy = new El('joy', [new El('i')]); EL.load = new El('load', [new El('b'), new El('i', [new El('u')]), new El('p')]);
const document = { hidden: false, pointerLockElement: null, title: '', documentElement: new El('html'), body: new El('body'), ev: {}, exitPointerLock() { }, addEventListener: (t, f) => addEventListener('doc:' + t, f), getElementById: id => EL[id] || null, querySelector: s => EL[s.slice(1)] || null, querySelectorAll: s => s === '.pad' ? PADS : [], createElement: t => t === 'canvas' ? new Canvas() : new El(t) };

/* ================= OpenGL ES 3 ================= */
const CI = new Int32Array(J_cmd), CF = new Float32Array(J_cmd), BB = new Uint8Array(J_blob), BF = new Float32Array(J_blob), BI = new Int32Array(J_blob), PI32 = new Int32Array(J_paint), PF32 = new Float32Array(J_paint);
let cn = 0, bo = 0; const CMAX = CI.length - 512;
const glFlush = () => { if (cn) { const n = cn; cn = 0; J_flush(n); } bo = 0; };
/* copies bytes into the shared block; returns the offset */
const blob = b => { const n = b.byteLength; if (n > BB.length) throw Error('upload too large'); if (bo + n > BB.length) glFlush(); const o = bo; BB.set(b instanceof Uint8Array ? b : new Uint8Array(b.buffer, b.byteOffset, n), o); bo = o + n + 7 & ~7; return o; };
const op1 = (o, a) => { if (cn > CMAX) glFlush(); CI[cn] = o; CI[cn + 1] = a; cn += 2; }, op2 = (o, a, b) => { if (cn > CMAX) glFlush(); CI[cn] = o; CI[cn + 1] = a; CI[cn + 2] = b; cn += 3; };
const op = (...a) => { if (cn > CMAX) glFlush(); for (let i = 0; i < a.length; i++) CI[cn++] = a[i]; };
const GLK = { ACTIVE_UNIFORMS: 0x8B86, ARRAY_BUFFER: 0x8892, BACK: 0x405, BLEND: 0xBE2, BYTE: 0x1400, CCW: 0x901, CLAMP_TO_EDGE: 0x812F, COLOR_ATTACHMENT0: 0x8CE0, COLOR_BUFFER_BIT: 0x4000, COMPARE_REF_TO_TEXTURE: 0x884E, CULL_FACE: 0xB44, CW: 0x900, DEPTH_ATTACHMENT: 0x8D00, DEPTH_BUFFER_BIT: 0x100, DEPTH_COMPONENT24: 0x81A6, DEPTH_TEST: 0xB71, DRAW_FRAMEBUFFER: 0x8CA9, ELEMENT_ARRAY_BUFFER: 0x8893, FLOAT: 0x1406, FRAGMENT_SHADER: 0x8B30, FRAMEBUFFER: 0x8D40, LEQUAL: 0x203, LINEAR: 0x2601, LINEAR_MIPMAP_LINEAR: 0x2703, LINK_STATUS: 0x8B82, MAX_SAMPLES: 0x8D57, NEAREST: 0x2600, NONE: 0, ONE: 1, ONE_MINUS_SRC_ALPHA: 0x303, POLYGON_OFFSET_FILL: 0x8037, R8: 0x8229, READ_FRAMEBUFFER: 0x8CA8, RED: 0x1903, RENDERBUFFER: 0x8D41, RGBA: 0x1908, RGBA8: 0x8058, SRC_ALPHA: 0x302, SRGB8_ALPHA8: 0x8C43, STATIC_DRAW: 0x88E4, TEXTURE0: 0x84C0, TEXTURE1: 0x84C1, TEXTURE2: 0x84C2, TEXTURE3: 0x84C3, TEXTURE5: 0x84C5, TEXTURE6: 0x84C6, TEXTURE7: 0x84C7, TEXTURE8: 0x84C8, TEXTURE_2D: 0xDE1, TEXTURE_2D_ARRAY: 0x8C1A, TEXTURE_COMPARE_FUNC: 0x884D, TEXTURE_COMPARE_MODE: 0x884C, TEXTURE_MAG_FILTER: 0x2800, TEXTURE_MIN_FILTER: 0x2801, TEXTURE_WRAP_S: 0x2802, TEXTURE_WRAP_T: 0x2803, TRIANGLES: 4, TRIANGLE_STRIP: 5, UNPACK_ALIGNMENT: 0xCF5, UNPACK_PREMULTIPLY_ALPHA_WEBGL: 0x9241, UNSIGNED_BYTE: 0x1401, UNSIGNED_INT: 0x1405, UNSIGNED_SHORT: 0x1403, VERTEX_SHADER: 0x8B31, ZERO: 0 };
let gid = 1; const H = o => o ? o.id : 0, mkO = () => ({ id: gid++ });
const GL = Object.assign({
  /* objects */
  createTexture() { const o = mkO(); op(1, o.id); return o; }, createBuffer() { const o = mkO(); op(2, o.id); return o; }, createFramebuffer() { const o = mkO(); op(3, o.id); return o; }, createRenderbuffer() { const o = mkO(); op(4, o.id); return o; }, createVertexArray() { const o = mkO(); op(5, o.id); return o; }, createProgram() { const o = mkO(); op(6, o.id); return o; }, createShader(t) { const o = mkO(); op(7, o.id, t); return o; },
  deleteTexture(o) { if (o) op(8, o.id); }, deleteBuffer(o) { if (o) op(9, o.id); }, deleteFramebuffer(o) { if (o) op(10, o.id); }, deleteRenderbuffer(o) { if (o) op(11, o.id); }, deleteVertexArray(o) { if (o) op(12, o.id); },
  activeTexture(u) { op1(13, u); }, bindTexture(t, o) { op2(14, t, H(o)); }, bindBuffer(t, o) { op(15, t, H(o)); }, bindFramebuffer(t, o) { op2(16, t, H(o)); }, bindRenderbuffer(t, o) { op(17, t, H(o)); }, bindVertexArray(o) { op1(18, H(o)); }, useProgram(o) { op1(19, H(o)); },
  attachShader(p, s) { op(20, p.id, s.id); }, compileShader(s) { op(21, s.id); }, linkProgram(p) { op(22, p.id); }, shaderSource(s, t) { glFlush(); J_gl(1, s.id, 0, t); },
  getProgramParameter(p, k) { glFlush(); return J_gl(2, p.id, k, '') | 0; }, getShaderInfoLog(s) { glFlush(); return J_gls(3, s.id, 0); }, getProgramInfoLog(p) { glFlush(); return J_gls(4, p.id, 0); }, getActiveUniform(p, i) { glFlush(); return { name: J_gls(5, p.id, i) }; }, getUniformLocation(p, n) { glFlush(); const l = J_gl(6, p.id, 0, n) | 0; return l < 0 ? null : { l }; }, getParameter(k) { glFlush(); return J_gl(7, k, 0, '') | 0; }, getExtension(n) { if (n !== 'EXT_texture_filter_anisotropic') return null; glFlush(); return J_gl(8, 0, 0, 'GL_' + n) ? { TEXTURE_MAX_ANISOTROPY_EXT: 0x84FE } : null; },
  /* state */
  enable(c) { op1(23, c); }, disable(c) { op1(24, c); }, blendFunc(a, b) { op(25, a, b); }, blendFuncSeparate(a, b, c, d) { op(26, a, b, c, d); }, depthFunc(f) { op(27, f); }, depthMask(b) { op1(28, b ? 1 : 0); }, cullFace(f) { op(29, f); }, frontFace(f) { op(30, f); }, viewport(x, y, w, h) { op(31, x, y, w, h); }, clear(m) { op(32, m); }, clearColor(r, g, b, a) { op(33, 0, 0, 0, 0); CF[cn - 4] = r; CF[cn - 3] = g; CF[cn - 2] = b; CF[cn - 1] = a; }, polygonOffset(a, b) { op(34, 0, 0); CF[cn - 2] = a; CF[cn - 1] = b; }, pixelStorei(k, v) { if (k !== 0x9241) op(35, k, v); },
  /* textures and targets */
  texStorage2D(t, l, f, w, h) { op(36, t, l, f, w, h); }, texStorage3D(t, l, f, w, h, d) { op(37, t, l, f, w, h, d); }, texParameteri(t, k, v) { op(38, t, k, v); }, texParameterf(t, k, v) { op(39, t, k, 0); CF[cn - 1] = v; }, generateMipmap(t) { op(40, t); }, texImage2D(t, l, i, w, h, b, f, ty, d) { const o = blob(d); op(41, t, l, i, w, h, f, ty, o, d.byteLength); }, texSubImage3D(t, l, x, y, z, w, h, d, f, ty, p) { const o = blob(p); op(42, t, l, x, y, z, w, h, d, f, ty, o, p.byteLength); },
  framebufferTexture2D(t, a, k, o, l) { op(43, t, a, k, H(o), l); }, framebufferTextureLayer(t, a, o, l, z) { op(44, t, a, H(o), l, z); }, framebufferRenderbuffer(t, a, k, o) { op(45, t, a, k, H(o)); }, renderbufferStorage(t, f, w, h) { op(46, t, f, w, h); }, renderbufferStorageMultisample(t, s, f, w, h) { op(47, t, s, f, w, h); }, blitFramebuffer(a, b, c, d, e, f, g, h, m, l) { op(48, a, b, c, d, e, f, g, h, m, l); }, drawBuffers(a) { op(49, a[0]); }, readBuffer(b) { op(50, b); }, readPixels(x, y, w, h, f, t, d) { glFlush(); J_gl(9, w, h, ''); d.set(BB.subarray(0, d.length)); },
  /* vertices */
  bufferData(t, d, u) { const o = blob(d); op(51, t, o, d.byteLength, u); }, enableVertexAttribArray(i) { op(52, i); }, vertexAttribPointer(i, n, t, nm, st, of) { op(53, i, n, t, nm ? 1 : 0, st, of); }, drawElements(m, n, t, o) { { if (cn > CMAX) glFlush(); CI[cn] = 54; CI[cn + 1] = m; CI[cn + 2] = n; CI[cn + 3] = t; CI[cn + 4] = o; cn += 5; }; }, drawArrays(m, f, n) { op(55, m, f, n); }, drawArraysInstanced(m, f, n, c) { op(56, m, f, n, c); },
  /* uniforms: written directly, no temporary arrays */
  uniform1i(l, v) { if (l) op(57, l.l, v); }, uniform1f(l, a) { if (!l) return; if (cn > CMAX) glFlush(); CI[cn] = 58; CI[cn + 1] = l.l; CF[cn + 2] = a; cn += 3; }, uniform2f(l, a, b) { if (!l) return; if (cn > CMAX) glFlush(); CI[cn] = 59; CI[cn + 1] = l.l; CF[cn + 2] = a; CF[cn + 3] = b; cn += 4; }, uniform3f(l, a, b, c) { if (!l) return; if (cn > CMAX) glFlush(); CI[cn] = 60; CI[cn + 1] = l.l; CF[cn + 2] = a; CF[cn + 3] = b; CF[cn + 4] = c; cn += 5; }, uniform4f(l, a, b, c, d) { if (!l) return; if (cn > CMAX) glFlush(); CI[cn] = 61; CI[cn + 1] = l.l; CF[cn + 2] = a; CF[cn + 3] = b; CF[cn + 4] = c; CF[cn + 5] = d; cn += 6; },
  uv(o, l, v, k) { if (!l) return; const n = v.length; if (cn + n > CMAX) glFlush(); CI[cn] = o; CI[cn + 1] = l.l; CI[cn + 2] = n / k; cn += 3; for (let i = 0; i < n; i++) CF[cn + i] = v[i]; cn += n; },
  uniform3fv(l, v) { this.uv(62, l, v, 3); }, uniform4fv(l, v) { this.uv(63, l, v, 4); }, uniformMatrix4fv(l, t, v) { this.uv(64, l, v, 16); }, flush() { },
}, GLK);
/* the picture is drawn at this size and scaled up to the screen by the display hardware */
{ const cv = EL.cv; let w = 2, h = 2, p = 0; const push = () => { if (p) return; p = 1; setTimeout(() => { p = 0; J_sys('surface', w + 'x' + h); }, 0); }; Object.defineProperty(cv, 'width', { get: () => w, set: v => { w = v; push(); } }); Object.defineProperty(cv, 'height', { get: () => h, set: v => { h = v; push(); } }); cv.getContext = () => GL; }

/* ================= 2D drawing (sign textures, faces, menus) -> android.graphics.Canvas ================= */
const COL = new Map(), NAMED = { white: 0xffffffff | 0, black: 0xff000000 | 0, transparent: 0 };
const argb = s => { let c = COL.get(s); if (c !== undefined) return c; if (s[0] === '#') { let h = s.slice(1); if (h.length < 6) h = h.replace(/./g, '$&$&'); c = h.length === 8 ? (parseInt(h.slice(6), 16) << 24 | parseInt(h.slice(0, 6), 16)) | 0 : (0xff000000 | parseInt(h, 16)) | 0; } else if (s.startsWith('rgb')) { const v = s.slice(s.indexOf('(') + 1).split(',').map(parseFloat); c = (Math.round((v.length > 3 ? v[3] : 1) * 255) << 24 | Math.round(v[0]) << 16 | Math.round(v[1]) << 8 | Math.round(v[2])) | 0; } else { c = NAMED[s]; if (c === undefined) throw Error('colour ' + s); } if (COL.size > 4000) COL.clear(); COL.set(s, c); return c; };
const fade = (c, a) => a >= 1 ? c : ((c >>> 24) * a << 24 | c & 0xffffff) | 0;
class Grad { constructor(k, p) { this.k = k; this.p = p; this.st = []; } addColorStop(t, c) { this.st.push([t, argb(c)]); } }
const FNT = s => { const m = /(\d+(?:\.\d+)?(?:e-?\d+)?)px/.exec(s); return [s.startsWith('900') ? 2 : /^(700|800|bold)/.test(s) ? 1 : 0, m ? +m[1] : 10]; };
const MS_ = new Map();
/* [width, height] of a text; w > 0 wraps it */
const measure = (s, f, z, w = 0) => { const k = f + '|' + z + '|' + w + '|' + s; let r = MS_.get(k); if (!r) { J_measure(s, f, z, w); r = [PF32[0], PF32[1]]; if (MS_.size > 1500) MS_.clear(); MS_.set(k, r); } return r; };
const PMAX = PI32.length - 256;
class Ctx {
  constructor(cv) { this.cv = cv; this.buf = new ArrayBuffer(1 << 14); this.I = new Int32Array(this.buf); this.F = new Float32Array(this.buf); this.reset(); this.fillStyle = '#000'; this.strokeStyle = '#000'; this.lineWidth = 1; this.globalAlpha = 1; this.lineCap = 'butt'; this.textAlign = 'start'; this.textBaseline = 'alphabetic'; this.font = '10px sans'; this.stk = []; }
  reset() { this.n = 0; this.str = []; }
  room(k) { if (this.n + k < this.I.length) return; const b = new ArrayBuffer(this.buf.byteLength * 2), I = new Int32Array(b); I.set(this.I); this.buf = b; this.I = I; this.F = new Float32Array(b); }
  o(c, ...a) { this.room(a.length + 1); this.I[this.n++] = c; for (const v of a) this.F[this.n++] = v; return this; }
  c32(v) { this.room(1); this.I[this.n++] = v; return this; }
  sty(v) { if (typeof v === 'string') { this.c32(0); this.c32(fade(argb(v), this.globalAlpha)); } else if (typeof v === 'number') { this.c32(0); this.c32(fade(v, this.globalAlpha)); } else { const m = v.st.length; this.c32(v.k); this.c32(m); this.o0(v.p); for (const [t, c] of v.st) { this.o0([t]); this.c32(fade(c, this.globalAlpha)); } } }
  o0(a) { this.room(a.length); for (const v of a) this.F[this.n++] = v; }
  save() { this.stk.push([this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha, this.lineCap, this.textAlign, this.textBaseline, this.font]); this.o(1); } restore() { const s = this.stk.pop(); if (s) [this.fillStyle, this.strokeStyle, this.lineWidth, this.globalAlpha, this.lineCap, this.textAlign, this.textBaseline, this.font] = s; this.o(2); }
  translate(x, y) { this.o(3, x, y); } scale(x, y) { this.o(4, x, y); } rotate(a) { this.o(5, a); }
  beginPath() { this.o(6); } moveTo(x, y) { this.o(7, x, y); } lineTo(x, y) { this.o(8, x, y); } quadraticCurveTo(a, b, x, y) { this.o(9, a, b, x, y); } bezierCurveTo(a, b, c, d, x, y) { this.o(10, a, b, c, d, x, y); } closePath() { this.o(11); }
  ellipse(x, y, rx, ry, rot, a, b, ccw) { let s = b - a; const T = Math.PI * 2; if (!ccw) { if (s >= T) s = T; else s = (s % T + T) % T; } else { s = -s; if (s >= T) s = -T; else s = -((s % T + T) % T); } this.o(12, x, y, rx, ry, rot || 0, a, s); } arc(x, y, r, a, b, ccw) { this.ellipse(x, y, r, r, 0, a, b, ccw); } rect(x, y, w, h) { this.o(13, x, y, w, h); }
  fill() { this.o(14); this.sty(this.fillStyle); } stroke() { this.o(15, this.lineWidth, this.lineCap === 'round' ? 1 : 0); this.sty(this.strokeStyle); } clip() { this.o(16); }
  fillRect(x, y, w, h) { this.o(17, x, y, w, h); this.sty(this.fillStyle); } strokeRect(x, y, w, h) { this.o(18, x, y, w, h, this.lineWidth); this.sty(this.strokeStyle); }
  fillText(t, x, y, mw) { const [f, z] = FNT(this.font); this.o(19, x, y, z, f, this.textAlign === 'center' ? 1 : this.textAlign === 'right' ? 2 : 0, this.textBaseline === 'middle' ? 1 : 0, mw || 0, this.str.push(String(t)) - 1); this.sty(this.fillStyle); }
  measureText(t) { const [f, z] = FNT(this.font); return { width: measure(String(t), f, 100)[0] * z / 100 }; }
  createLinearGradient(...p) { return new Grad(1, p); } createRadialGradient(x0, y0, r0, x1, y1, r1) { return new Grad(2, [x1, y1, r1, 0]); }
  drawImage(im, sx, sy, sw, sh, x, y, w, h) { this.o(20, im.id, sx, sy, sw, sh, x, y, w, h); }
  /* ---- extras for the interface ---- */
  rr(x, y, w, h, r, col, lw = 0) { this.o(21, x, y, w, h, r, lw); this.sty(col); return this; }
  /* wrapped text: align 0 start side of the script, 1 centre, 2 left, 3 right; glow = [radius, colour] */
  text(s, x, y, w, f, z, col, al = 0, glow) { this.o(22, x, y, w, z, f, al, glow ? glow[0] : 0, this.str.push(s) - 1); this.c32(glow ? fade(argb(glow[1]), this.globalAlpha) : 0); this.c32(fade(argb(col), this.globalAlpha)); return this; }
  /* svg path of an icon (24x24 box) */
  icon(d, x, y, z, col, lw = 1.7) { this.o(23, x, y, z / 24, lw, ICN[d] === undefined ? (ICN[d] = ICN.n++) : ICN[d], this.str.push(d) - 1); this.c32(fade(argb(col), this.globalAlpha)); return this; }
  /* a ring drawn clockwise from the top: part 0..1 */
  ring(x, y, r, lw, part, col) { this.o(24, x, y, r, lw, part); this.c32(fade(argb(col), this.globalAlpha)); return this; }
  send(kind, w, h) { if (this.n > PMAX) throw Error('too many drawing commands ' + this.n); PI32.set(this.I.subarray(0, this.n)); J_canvas(kind, w, h, this.n, this.str.join('\u0001')); }
  getImageData(x, y, w, h) { glFlush(); this.send(1, this.cv.width, this.cv.height); this.reset(); return { data: new Uint8ClampedArray(BB.slice(0, w * h * 4).buffer), width: w, height: h }; }
}
const ICN = { n: 0 };
class Canvas { constructor() { this.width = 2; this.height = 2; } getContext() { return this.c || (this.c = new Ctx(this)); } }
class Image { set src(v) { const r = J_sys('image', String(v)).split('x'); this.id = v; this.width = +r[0]; this.height = +r[1]; setTimeout(() => { if (this.width) this.onload(); else this.onerror(); }, 0); } }

/* ================= co-op socket ================= */
const SOCK = new Map(); let sid = 1;
class WebSocket {
  constructor(url) { this.id = sid++; this.readyState = 0; this.binaryType = 'arraybuffer'; SOCK.set(this.id, this); J_sys('ws', this.id + ' ' + url); }
  get bufferedAmount() { return +J_sys('wsbuf', String(this.id)); }
  send(d) { if (this.readyState !== 1) return; if (typeof d === 'string') J_wsend(this.id, d, 0); else { glFlush(); BB.set(d instanceof Uint8Array ? d : new Uint8Array(d.buffer || d)); J_wsend(this.id, null, d.byteLength); } }
  close() { if (this.readyState < 2) { this.readyState = 2; J_sys('wsclose', String(this.id)); } SOCK.delete(this.id); }
}
/* Java -> game: kind 1 open, 2 text, 3 bytes (in the shared block), 4 closed */
globalThis_.J_onws = (id, k, s, n) => { const w = SOCK.get(id); if (!w) return; if (k === 1) { w.readyState = 1; if (w.onopen) w.onopen({}); } else if (k === 2) { if (w.onmessage) w.onmessage({ data: s }); } else if (k === 3) { if (w.onmessage) w.onmessage({ data: BB.slice(0, n).buffer }); } else { w.readyState = 3; SOCK.delete(id); if (w.onclose) w.onclose({}); } };
/* ================= the direct line, shaped like the browser's own ================= */
const RTC = new Map(); let rid = 1;
class RtcLine { constructor(id) { this.id = id; this.readyState = 'connecting'; } get bufferedAmount() { return +J_sys('rtcbuf', String(this.id)); }
  send(d) { if (this.readyState !== 'open') throw Error('not open'); if (typeof d === 'string') J_sys('rtctext', this.id + ' ' + d); else { glFlush(); BB.set(d instanceof Uint8Array ? d : new Uint8Array(d)); J_sys('rtcsend', this.id + ' ' + d.byteLength); } } }
class PeerLine {
  constructor(o) { this.id = rid++; this.q = new Map(); this.n = 1; this.connectionState = 'new'; this.localDescription = this.remoteDescription = null; RTC.set(this.id, this); J_sys('rtcnew', this.id + ' ' + [].concat(...o.iceServers.map(s => s.urls)).join(',')); }
  ask(k, v = '') { return new Promise((y, n) => { const r = this.n++; this.q.set(r, [y, n]); J_sys('rtcask', `${this.id} ${r} ${k} ${v}`); }); }
  desc(s) { const c = s.indexOf(' '); return { type: s.slice(0, c), sdp: s.slice(c + 1) }; }
  createDataChannel(n) { J_sys('rtcask', `${this.id} 0 chan ${n}`); return this.ch = new RtcLine(this.id); }
  async createOffer() { return this.desc(await this.ask('offer')); } async createAnswer() { return this.desc(await this.ask('answer')); }
  async setLocalDescription(d) { await this.ask('local', d.type + ' ' + d.sdp); this.localDescription = d; } async setRemoteDescription(d) { await this.ask('remote', d.type + ' ' + d.sdp); this.remoteDescription = d; }
  async addIceCandidate(c) { await this.ask('ice', JSON.stringify(c)); }
  close() { if (this.ch) this.ch.readyState = 'closed'; this.connectionState = 'closed'; RTC.delete(this.id); J_sys('rtcclose', String(this.id)); }
}
PeerLine.able = () => J_sys('rtc?', '') === '1'; /* asked when a friend is there, not at the start */ globalThis_.RTCPeerConnection = PeerLine;
globalThis_.J_onrtc = (id, k, r, ok, s) => {
  const p = RTC.get(id); if (!p) return; const c = p.ch; switch (k) {
    case 'done': { const q = p.q.get(r); p.q.delete(r); if (q) q[ok ? 0 : 1](ok ? s : Error(s)); break; } case 'ice': if (p.onicecandidate) p.onicecandidate({ candidate: { toJSON: () => JSON.parse(s) } }); break; case 'state': p.connectionState = s; if (p.onconnectionstatechange) p.onconnectionstatechange(); break;
    case 'chan': if (s === 'new') { p.ch = new RtcLine(id); if (p.ondatachannel) p.ondatachannel({ channel: p.ch }); } else if (c && c.readyState !== s) { c.readyState = s; if (s === 'open' && c.onopen) c.onopen(); } break;
    case 'text': if (c && c.onmessage) c.onmessage({ data: s }); break; case 'bytes': if (c && c.onmessage) c.onmessage({ data: BB.slice(0, ok).buffer }); }
};
globalThis_.J_onsize = (w, h, dpr, sl, st, sr, sb, api) => { Object.assign(HW, { w, h, dpr, sl, st, sr, sb, api }); window.innerWidth = w; window.innerHeight = h; window.devicePixelRatio = dpr; fire('resize'); };
globalThis_.J_onhide = h => { document.hidden = !!h; if (h) { fire('blur'); fire('doc:visibilitychange'); fire('pagehide'); } else fire('doc:visibilitychange'); };
/* one display frame */
globalThis_.J_tick = () => { const n = J_now(); for (const [id, t] of [...Tm.m]) if (t.t <= n && Tm.m.has(id)) { if (t.e) t.t = n + t.e; else Tm.m.delete(id); try { t.f(); } catch (e) { console.error(e); } } const q = Tm.raf; Tm.raf = []; for (const f of q) f(n); NUI_present(); glFlush(); };
