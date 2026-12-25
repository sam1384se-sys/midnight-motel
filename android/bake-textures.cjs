// node android/bake-textures.cjs <out dir>: draws every wall, floor and wood texture once, as raw RGBA, for pack-textures.py
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), out = path.resolve(process.argv[2]); fs.mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 180 } });
  await p.addInitScript(() => { try { localStorage.setItem('mm.cfg', JSON.stringify({ lang: 'fa', q: '1', at: 1 })); } catch { /* no storage */ } });
  await p.goto('file://' + path.join(__dirname, '..', 'game', 'index.html')); await p.waitForFunction(() => window.__mm && __mm.mode === 'title', null, { timeout: 60000 });
  const n = await p.evaluate(() => { __mm.mode = 'bake'; const R = __mm.R, gl = R.gl, fb = gl.createFramebuffer(); window.grab = (i, m) => { const s = m ? R.texSize / 2 : R.texSize, d = new Uint8Array(s * s * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, m ? R.tN : R.tA, 0, i); gl.readPixels(0, 0, s, s, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.bindFramebuffer(gl.FRAMEBUFFER, null); let t = ''; for (let k = 0; k < d.length; k += 8192) t += String.fromCharCode(...d.subarray(k, k + 8192)); return btoa(t); }; return R.texSize; });
  if (n !== 512) throw Error('texture size ' + n); const made = [28, 29, 30, 31, 32, 33, 34, 36, 37, 38, 39, 40, 41, 42];
  for (let i = 0; i < 43; i++) for (const m of [0, 1]) { if (!m && made.includes(i)) continue; fs.writeFileSync(path.join(out, `t${i}${m ? 'n' : 'c'}.rgba`), Buffer.from(await p.evaluate(([i, m]) => window.grab(i, m), [i, m]), 'base64')); }
  await b.close(); console.log('textures', fs.readdirSync(out).length);
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
