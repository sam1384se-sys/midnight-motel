// headless playthrough: node play.cjs <chapter 0-5> <seed> <coop 0/1> <mode god|real> [rescue]
const G = require('./load.cjs')(), makeBot = require('./bot.cjs'); const [, , ch, seed, coop, mode, rescue] = process.argv;
const run = (ch, seed, coop, mode, rescue) => {
  const W0 = Date.now(); const S = new G.Sim(ch, seed, coop); S.begin(); const o = { careful: mode === 'real', rescue }; let b = [makeBot(G, S, 0, o), makeBot(G, S, 1, o)]; let t0 = 0, st = -1, deaths = 0, log = [], maxT = 3600; const inp0 = { mx: 0, mz: 0, yaw: 0, pitch: 0, btn: 0, tgt: 255 }; let T = 0, scares = 0, chases = 0, cst = 0;
  for (let i = 0; i < 30 * maxT; i++) {
    if (S.step !== st) { if (st >= 0) log.push((S.q[st] || {}).id + ':' + Math.round(T - t0)); st = S.step; t0 = T; } T += G.TICK;
    if (mode === 'god') for (const p of S.p) { p.inv = 1; p.found = 0; p.san = 80; } S.update(G.TICK, b[0].step(), coop ? b[1].step() : null);
    for (const e of S.ev) if (e[0] === G.EV.SCARE) scares++; if (S.m.st === 4 && cst !== 4) chases++; cst = S.m.st; S.ev.length = 0;
    if (S.over === 1) { deaths++; if (deaths > 25) return { ok: 0, why: 'dies', step: S.q[S.step].id, log }; S.load(S.cp, 1); b = [makeBot(G, S, 0, o), makeBot(G, S, 1, o)]; }
    if (S.over >= 2) { log.push((S.q[st] || {}).id + ':' + Math.round(T - t0)); return { ok: 1, min: +(T / 60).toFixed(1), deaths, scares, chases, ending: S.ending, log: log.join(' ') }; }
    if (i % 300 === 0 && Date.now() - W0 > 40000) return { ok: 0, why: 'wallclock', step: S.q[S.step].id, T, fail: b[0].fail, log: log.join(' ') };
    if (T - t0 > (mode === 'real' ? 900 : 420)) return { ok: 0, why: 'timeout', step: S.q[S.step].id, fail: [b[0].fail, b[1].fail], p: S.p.map(p => [p.x.toFixed(1), p.z.toFixed(1), p.hide, p.down]), m: [S.m.on, S.m.x, S.m.z, S.m.st], log: log.join(' ') };
  } return { ok: 0, why: 'max' };
};
module.exports = run; if (require.main === module) { const seeds = seed.includes('-') ? Array.from({ length: seed.split('-')[1] - seed.split('-')[0] + 1 }, (_, i) => +seed.split('-')[0] + i) : [+seed]; let bad = 0; for (const s of seeds) { const r = run(+ch, s, +coop, mode, +rescue); if (!r.ok) bad++; console.log('ch' + (+ch + 1), 'seed', s, +coop ? 'coop' : 'solo', JSON.stringify(r)); } process.exit(bad ? 1 : 0); }
