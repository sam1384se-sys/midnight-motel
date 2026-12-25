// node shots.cjs <out dir> [w h dpr]: opens the app's script in a browser and photographs every screen
const { chromium } = require('playwright'), out = process.argv[2], [w = 640, h = 360, d = 2] = process.argv.slice(3).map(Number);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: d }); p.on('pageerror', e => console.log('PAGEERROR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 400)); });
  await p.addInitScript(() => { window.SAVE = { 'mm.cfg': JSON.stringify({ lang: 'fa', q: '0', at: 0 }) }; }); await p.goto(`http://127.0.0.1:8090/?w=${w}&h=${h}&d=${d}`); const shot = async n => { await p.waitForTimeout(350); await p.screenshot({ path: `${out}/${n}.png` }); console.log('shot', n); };
  await p.waitForTimeout(700); await shot('0load'); await p.waitForFunction(() => window.__mm && __mm.mode === 'title', null, { timeout: 60000 }); await p.waitForTimeout(900); await shot('1title');
  for (const s of (process.env.ONLY || 'sett,chap,coop,game,pause,bagp,note,keyp,end,hide,cred').split(',')) {
    if (s === 'coop') await p.evaluate(() => __mm.ui.act('coop')); else if (s === 'game') { await p.evaluate(() => { __mm.lobby = null; __mm.startSolo(0); }); await p.waitForTimeout(400); await shot('5card'); await p.waitForFunction(() => __mm.mode === 'play' && !__mm.hold, null, { timeout: 30000 }); await p.waitForTimeout(700); }
    else if (s === 'note') await p.evaluate(() => { const S = __mm.S; const e = S.L.ents.find(e => e.body); __mm.ui.note(e); }); else if (s === 'keyp') await p.evaluate(() => { __mm.S.L.ents[0].code = __mm.S.L.ents[0].code || 1234; __mm.ui.keypad(0); __mm.ui.kd(); }); else if (s === 'end') await p.evaluate(() => __mm.ui.caught()); else if (s === 'cred') await p.evaluate(() => { __mm.ui.credits(2); __mm.ui.credT = 12; }); else if (s === 'hide') await p.evaluate(() => { __mm.ui.show(''); __mm.ui.el.slat.className = 'on hear lf'; __mm.ui.el.slat.innerHTML = '<b>دیده نمی‌شه، ولی هنوز نزدیکه · سمت چپته</b>'; __mm.ui.toast('کلید رو برداشتی'); __mm.ui.say(3); }); else await p.evaluate(s => __mm.ui.show(s, 1), s);
    await shot(s);
  }
  console.log(JSON.stringify(await p.evaluate(() => ({ ...stats, errs: stats.errs.slice(0, 5), n: stats.errs.length })))); await b.close();
})().catch(e => { console.log('FAIL', e.message); process.exit(1); });
