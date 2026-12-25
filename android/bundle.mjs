// node android/bundle.mjs <outDir>  ->  game.js + sounds + ready-made people, for the Android app (no web page in it)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..'), out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
const src = fs.readdirSync(path.join(root, 'src')).filter(f => f.endsWith('.js')).sort().map(f => [f, fs.readFileSync(path.join(root, 'src', f), 'utf8').trim()]), code = Object.fromEntries(src);
/* ---- 1. sounds and character models are made once here, so an old phone does not have to ---- */
if (!process.argv.includes('--js')) {
  const pure = src.filter(([f]) => f < '80').map(([, c]) => c).join('\n') + ';\n' + /const FACE = .*?HQ = .*?;\n/s.exec(code['90_main.js'])[0] + `
  const A = new AudioSys(); for (const _ of A.prepare()); A.raw.l_song = (() => { const g = composeSong(); for (;;) { const r = g.next(); if (r.done) return r.value; } })(); OUT.raw = A.raw;
  OUT.mesh = []; for (const t of [0, 1, 2]) { CLOTH_STEP = t < 1 ? 2 : 1; const put = (k, m, J) => OUT.mesh.push([k + t, m.n, new Uint8Array(m.buf, 0, m.n * 40), Uint16Array.from(m.idx), J]); for (let w = 0; w < 3; w++) { const h = makeHuman(w, HQ(t)); if (h.mb.n > 65535) throw Error('too big'); put('h' + w, h.mb, h.J); } for (let w = 0; w < 2; w++) { { const m = makeViewModel(t < 2 ? 1 : 0, w); put('v' + w, m, m.cuff); } put('l' + w, makeLeftHand(t < 2 ? 1 : 0, w)); } }`;
  const c = { console, performance, atob, OUT: {}, window: {}, document: {}, POSTERS: [] }; vm.createContext(c); vm.runInContext(pure, c);
  const names = Object.keys(c.OUT.raw), parts = [], lens = []; for (const k of names) { const r = c.OUT.raw[k]; let m = 0; for (const v of r) m = Math.max(m, Math.abs(v)); const g = m > 1 ? m : 1, b = Buffer.alloc(r.length * 2); for (let i = 0; i < r.length; i++) b.writeInt16LE(Math.round(r[i] / g * 32767), i * 2); parts.push(b); lens.push([r.length, g]); }
  const head = Buffer.alloc(4 + names.length * 8); head.writeInt32LE(names.length, 0); lens.forEach(([n, g], i) => { head.writeInt32LE(n, 4 + i * 8); head.writeFloatLE(g, 8 + i * 8); }); fs.writeFileSync(path.join(out, 'snd.bin'), Buffer.concat([head, ...parts]));
  let o = 0; const mb = [], ix = {}; for (const [k, n, v, i, J] of c.OUT.mesh) { const I = Buffer.from(i.buffer, i.byteOffset, i.byteLength), pad = (4 - I.length % 4) % 4; ix[k] = { n, o, v: v.byteLength, i: I.length, J }; mb.push(Buffer.from(v), I, Buffer.alloc(pad)); o += v.byteLength + I.length + pad; }
  fs.writeFileSync(path.join(out, 'mesh.bin'), Buffer.concat(mb)); fs.writeFileSync(path.join(out, '..', 'baked.json'), JSON.stringify({ names, ix }));
}
const { names, ix } = JSON.parse(fs.readFileSync(path.join(out, '..', 'baked.json')));
const posters = fs.readdirSync(path.join(root, 'posters')).filter(f => /\.(jpe?g|png|webp)$/i.test(f)).sort().slice(0, 6); posters.forEach((f, i) => fs.copyFileSync(path.join(root, 'posters', f), path.join(out, 'poster' + i)));
/* ---- 2. the shared game code, with the browser parts swapped for the native ones ---- */
const swap = (f, a, b) => { const n = code[f].split(a).length - 1; if (n !== 1) throw Error(`${f}: "${a}" found ${n} times`); code[f] = code[f].replace(a, () => b); };
swap('90_main.js', 'new AudioSys()', 'new NAudio()'); swap('90_main.js', 'new Voice(this)', 'new NVoice(this)'); swap('90_main.js', 'new UI(this)', 'new NUI(this)'); swap('90_main.js', 'makeHuman(w, q)', "baked('h', w, t0)"); swap('90_main.js', 'makeViewModel(hq, w)', "baked('v', w, t0).mb"); swap('90_main.js', 'makeLeftHand(hq, w)', "baked('l', w, t0).mb");
/* the wall and floor textures come ready-made too (bake-textures.cjs): their shader is so long that an old phone could need minutes to compile it */
swap('63_gl.js', "if (!this.progs.has('tex')) this.prog('tex', VS_FULL.replace('.99999', '0.'), TEX_FS); ", '');
{ const a = code['63_gl.js'], i = a.indexOf('for (let i = 0; i < NLAY; i++) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb);'), e = 'gl.bindFramebuffer(gl.FRAMEBUFFER, null); yield; } }', j = a.indexOf(e, i); if (i < 0 || j < 0 || j - i > 900) throw Error('texture loop not found');
  code['63_gl.js'] = a.slice(0, i) + `for (let i = 0; i < NLAY; i++) { for (const [t, s, m] of [[A, size, 'c'], [N_, ns, 'n']]) { if (m === 'c' && skip.includes(i)) continue; glFlush(); J_sys('tex', 't' + i + m + ' ' + s); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, s, s, 1, gl.RGBA, gl.UNSIGNED_BYTE, BB.slice(0, s * s * 4)); } yield; }` + a.slice(j + e.length); }
code['60_tex.js'] = code['60_tex.js'].replace(/const TEX_FS = `[^`]*`;/, ''); if (/TEX_FS/.test(Object.values(code).join(''))) throw Error('texture shader still used');
swap('90_main.js', 'mob ? 1 : 2', 'J_pre.tier'); /* first guess from memory and processor, then the real speed decides */
swap('90_main.js', "ui.loading(1); this.mode = 'title';", "ui.loading(1); J_sys('booted', ''); this.mode = 'title';");
swap('90_main.js', "t_('This browser has no WebGL 2. Please update it (iOS 15 or newer).', 'این مرورگر WebGL 2 نداره. لطفاً به‌روزش کن (iOS 15 به بالا).')", "t_('This phone has no OpenGL ES 3 graphics.', 'گرافیک این گوشی OpenGL ES 3 نداره.')"); code['90_main.js'] = code['90_main.js'].replace(/\ntry \{ if \(location\.protocol === 'https:'[^\n]*$/, '');
const baked = `const SNDN = ${JSON.stringify(names)}, MIX = ${JSON.stringify(ix)}, POSTERS = ${JSON.stringify(posters.map((_, i) => i))};
const baked = (k, w, t) => { const e = MIX[k + w + Math.min(t, 2)]; glFlush(); J_sys('mesh', e.o + ' ' + (e.v + e.i)); const b = BB.slice(0, e.v + e.i).buffer; return { J: e.J, mb: { n: e.n, cuff: e.J, buf: b.slice(0, e.v), idx: new Uint16Array(b.slice(e.v)) } }; };`;
const js = f => fs.readFileSync(path.join(here, 'js', f), 'utf8').trim(), all = [js('00_host.js'), baked, ...src.map(([f]) => f === '80_ui.js' ? code[f] + '\n' + js('75_naudio.js') : f === '81_input.js' ? js('85_nui.js') + '\n' + code[f] : code[f])].join('\n');
new Function(all); fs.writeFileSync(path.join(out, 'game.js'), `(() => { 'use strict';\n${all}\n})();`); console.log('game.js', all.length, names.length + ' sounds');
