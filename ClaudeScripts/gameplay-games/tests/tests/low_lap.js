const lib = require('../lib.js');
const cpB = require('child_process'), fsB = require('fs'), pathB = require('path'), osB = require('os');
let html = process.argv[2];
if (!html) {
  const root = pathB.join(__dirname, '..', '..');
  html = pathB.join(fsB.mkdtempSync(pathB.join(osB.tmpdir(), 'gp-low-lap-')), 'mini.html');
  const py = process.platform === 'win32' ? 'python' : 'python3';
  cpB.execFileSync(py, [pathB.join(root, 'tools', 'assemble.py')], { cwd: root, stdio: 'ignore' });
  cpB.execFileSync(py, [pathB.join(root, 'tools', 'minibuild.py'), html, 'low-lap'], { cwd: root, stdio: 'ignore' });
}
const ONLINE = process.env.LL_ONLINE !== '0', PERF = process.env.LL_PERF !== '0', SINGLE = process.env.LL_SINGLE !== '0', SCREENS = process.env.LL_SCREENS !== '0';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const out = [], fail = [];
const must = (ok, m) => { (ok ? out : fail).push(m); console.log((ok ? 'ok   ' : 'FAIL ') + m); };
const H = () => { window.__ptH = () => { const e = [...document.querySelectorAll('#frame *')].find(x => x.__pt); return e && e.__pt; }; };
const clock = (g, fps) => g.page.evaluate(F => {
  if (!window.__raf0) {
    window.__raf0 = window.requestAnimationFrame.bind(window); window.__caf0 = window.cancelAnimationFrame.bind(window); window.__off = 0;
    window.requestAnimationFrame = cb => window.__vf ? setTimeout(() => { window.__vt += 1000 / window.__vf; cb(window.__vt); }, 0) : window.__raf0(t => cb(t + window.__off));
    window.cancelAnimationFrame = id => { clearTimeout(id); window.__caf0(id); };
  }
  if (F) { if (!window.__vf) window.__vt = performance.now() + window.__off; window.__vf = F; }
  else if (window.__vf) { window.__off = window.__vt - performance.now(); window.__vf = 0; }
}, fps);
const feedOf = (g, id, skill) => g.page.evaluate(([id, skill]) => {
  const pt = window.__ptH(), sim = pt.sim, t = sim.OFFICIAL.find(x => x.id === id), T = sim.compileTrack(t.tr), car = sim.Car(T);
  car.reset(T.start.p, T.start.q);
  const b = sim.Bot(T, car, skill || t.ask), f = [];
  let n = 0, cp = 0, fin = null;
  while (fin == null && n < 120 * 200) {
    const i = b.input(1 / 120); f.push(i.up, i.dn, i.st, i.hb || 0); car.step(i, 1 / 120); n++;
    for (const ev of car.events) { if (ev.g.kind === 'cp' && ev.g.idx === cp) cp++; else if (ev.g.kind === 'fin' && cp >= T.cps.length) fin = Math.round((n - 1 + ev.f) * 1000 / 120); }
    car.events.length = 0;
  }
  window.__feed = Float64Array.from(f);
  return fin;
}, [id, skill]);
const waitFin = (g, ms) => g.page.waitForFunction(() => { const pt = window.__ptH(); return pt && pt.R && pt.R.fin != null; }, null, { timeout: ms || 240000 }).then(() => g.page.evaluate(() => window.__ptH().R.fin), () => null);
const KB = { s3: [23879, 'e24g276k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6c6g6c6k6c6k6c6k6c6k6c6k6c6k6c6k6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i12k6a6i6j6a6j6f6j6i6b6i12a6i12a6i6e6i12a6k6e6i12c6i6e6k6i6a6k6i6a6k12g6k12c6k12c6k6g6k12c6k6c6k12c6k6c6k6c6k6c6k6c6k6g6k6a6i6a6i6a6f6a6j6a6b6j6b12j6b6e6a12i6a12i6c6i6a6c6i6a6k6a12k6a6i6c6g6c6i6c6i6c12k6c6k6c6k6c6k6g6k6a6i12a6i6j6a6i6a6i12a6i6a6k6e6k6i6a6k6i6a6k6a6i6k6c6a6k6a6i6k6a6k12c6k6c6k6g6k6g6k6g6k6g6k6g6k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6c6g6c6k6c6k6c6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6k12c6k6c6k6c6k12c6i6c6e6a6i6a6b6i6a6i6a12i6a12i6a6i6a12i6a12k6a6i6a6c6i6a6i6a6c6i6a6k6a6e6a6c6k6c6k6c6k6c12k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6a6i6b6i6f6j6b6j6b6j6b6j6b6j6b6j6b6i6b6j6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6k6c6k6c6g6c6k6a6c6k6c4'], d3: [30175, 'e21g267k3c3k3g27k3c3k3g63k3c3k3g45e3g3e3i3j3i3b6f6b3j3b9f3a3i3a3j3b3i3a3b3i3a6i3a3k3g3c6k3c3k3c3k3c6k3c3g3c3g3c3g3c6k3c3k3c3g3c3g3c3g3e3c6k3i3c6g3e3c3g3c3i3c3k3c3i3c3k3g3k3c3k6c3k3g3k3g3k6c3k3c3k3c3k6c3k3c3k3g3k6c3k3g3k6c3k3g3k6g3k6c3k3c3k3c3k6c3k3c3k3g3k6c3k3c3k3g3k3g3k3g3k3g3k3g3k3c3k6c3g78k3c3k6c3k3g3k6c3k3g3k6g3k6c3k6c3k3g3k6c3k6c3k3g3k6c3k6c3k3g3k6g3k6c3k3g3k6g3k6c3k3g3k6c3k6c3k3c3k6c3k3c3k6c3k3c3k3c3k3g3k3g3k6c3k3c3k3c3k3c3k3c3k3g3k6c3k3c3k3g3k3c3k3g3k3a3i3a3i3a3i3a3i3a3i3b3i3b3i3b3i3f3e3j6e3j3a3f6a3j3a6i3a3k3e6g3i3g3i3k3c3k3a3k3e3k3i3c3i3k3c3g3k6c3k3c3k3g3k3g3k3g3k6c3k3g3k6c3k3c3k3c3k3g3k3g3k3g3k3g3k3g3k3c3k3g21c3k3a3g3c6i3g3a3g3a3c3i3c3k3c6k3c3k3c3g3c6k3c3g3c6k3c3g3c6g3c6k3c3k3c3k3c3g3c3k3c3k3c3k3c3k3c3k3c3k3c3k3c3k3c3k3c3k3a3i3a3i3a3i3c3k3c3k3c3k3c3k3c3k3g3k3c3i3g3e18a3k3a3c3k3c3k3c3g3c3k3c6k3c3g3c3g3c6k3c3k3c6k3c3k3c3g3c6k3c3k3c3k3c3g3c3g3c3g3c6k3c3k3g3c3k3c3g3c6i3c3k3g3e3g9e3g12e3g9e3g18k3c3k6c3k3c3k3g3k6c3g3k3c3k6c3k3g3k6c3k3g3k6c3k6c3k3c3k6c3k3c3k3c3k3c3k3g3k3g3k6c3k3c3k3c3k3g3k3g3k3g3k3c3k6c3g177e3g3e6f3e3f24e3f21e3f6e219c3k3c3g3c3k3c6k3c3g3c6k3a3i3e3a3c3a6k3a3e3c3a3k3a3e3c3a3i3c3a3i3c3e3c3a3i3c3a3k3a3e3c3a3k3a6k3a3g3a3c3e3a3c3i3c3e3c3a3k3a3k3a3c3i3a3k3c6k3c3k3c3k3c3k3c3k3c3k3c3k3c3k3a3i3c3e3a6i3a3i3a3j3a3f3b3i3b3a3b3a3b3a3j6a3j3i3j3i12k6i3g3c3k3c3a3k3c3i3c3g3i3e3k3e3k6c3k3c3k3g3k6c3k3c3k3c3k6c3g3k6c3g3k3g3k3g3k3g3k3g3k3g3k3g3k3c3k3g3k3c3k3c3k3c3g3a3k3c6k3e3c3e3c3e3a3c3i3c3g3c6k3c3g3c6k3c3g3c6g3c6k3c3g3c6k3c3k3c3k3c3g3c3k3c3g51e21g102c3k3c3k3c3g3c3k3c3g3'], d4: [41129, 'e24g276k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6c6g6c6k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6a6i6f6j6b6j12b6j6b6j12a6i6e6i12e6i12a6i12a6i12a6k6e6i12a6k6i6a6k6e6i6k6c6k6c6k6g6k12c6k6c6k6c6k6c6k6c6k6a6c6i6a12i6a12i6a6i6a12k6a6k6a6c6i6c6i6c6a6i6c6i6a6g6a6c6i6c6i6e18c12k6c6k6c6g6c6k6c6g6c6k6c6i6a6i6a6i6b12a6i6j12i12c6a6e6g6k6c6i6g6i6g6k6g6k12c12k12c6g18k6c6k6c6k6c6k6c6k6c12k6g6a6k6a6k6c6g6c6g6c12k6c6k6g6c6k6c6k6c6k6c6k6c6k6c6k6c6k6c6i6a6i6c6k6c6k6c6g6c6k6c12k6c6g6c12k6c12k6c6g6a6c6k6c6e6c12i6c6a6k6a6i6c6i6c6a6k6c6k6c6k6c6k6c6g6c6k6c6k6c6k6a6i6b6j6b6j6b6j6b6j6b6j6b6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6b12j12b6j6b6j6a6b6g6c18g6c12g6a12g6c12g6c12g6c12g6c12k6c6e6c6a6i6a6i6k6c6k6c6k12c6k12c6k6c6k12c6k12c6k6i6c6i6a6j6i6a6i6b6i6e6k12c6k6c6k6c6i6c6i6a6i6a6e6b6i6b6c6k6c6i6c6a6i6a6i6b6a6j6b6i6a6j6b6e6b6j6b6i6b6j6a6j6b6i6b6i6b6i6a6i6a6i6a6i6c6k6c6k6a6i6a6i6a6i6a6i6c6k6c6k6c6k6c6k6c6k6c6i6a6i6a6i6b6i6b6j6a6i6e6i6c6k6a6k6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6k12c6k6c6k6g6k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6c6k6a6i6a6i6a6j6a6j6b6i6b6j6i6b6j12a6j6i6b6i18e6i12e6i12e6i12e6i12e6k12g6k12g6k12g6k12g6k12c6k12g6k12g6k12g6k12g6k12c6k12c6k12c6k12g6k12g6k12g6k12g6k6c12k6c12k6c12k6c12k6c18g6c12g6c12g6c12g6c6a6g6c12e6c12g6a6c6g6a6c6g6a6c6g6c12g6c12g6c12g6c12g6c12g6c12k6c6g6c6g6c12k6c6k6c6k6c6k6c6k6g6k6c6k12c6k6g6k12c6k12c6k12c6k6a6i6b6i6b6j6b6j6b6j6b6j6b6j6b6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6i6a6k6c6k6c6g4'], d5: [22854, 'e21g267k3c3k3g27k3c3k3g63k3c3k3g165c3k3c3g3c6k3c6k3c3g3c6k3c6k3c3g3c6k3c3i3c3e3c3a3i6a6i6j3a3j3e3j3i3a3j3i3a3i3a3j3i3b3i3b3i3f3j3i3b3i3f3j3i3b3i3f3i3j3b3i3b3j3a3j3f3j3f3i3f3j3f3e213k15c3k6c3k3c3g3k6c3g3a3i3k3g3k6c6k3c3g3c6g3c6k3c6k3c6k3c3k3c3g3c3g3c6k3c3k3c3k3c6k3g18k3c3k6c3k6g3k6c3k6c3k6c3k3i3c3k6a3k3i3c3k3e3k6a3k3i3c3i3k3c3i3g3i3k3a3k3e3k3i3c3k3c3k3g3k6c3g3k6c3k3c3k3c3k3g3k3g3k6c3k3c3k3c3k3c3k3c3k3g3k3c3k3g42c3k3c3k3c3g3c3k3c3g3c3k3c3g3c3k3c3k3c3g3c3k3c3i3c3i3c3i3a3i3a3i3a3i3b3i3a3j3b3i3b3i3b3i3b3f3a3j3b3e3b3e3b6i3b3f3a3b3f3a3b3j3a3b3e3b3a3i3a6i3a6i3a6i3a3e3a6e3a6e3a6e3a6i3a3e3a6i3a3g3c6k3c3g3c6k3c3k3c3g3c6k3c3g3c6k3c3g3c9e3c3a3g3a6e3a6e3a6e3a3b3e3a6f3a3b3e3a6f3a6e3a6e3a6e3a6e3a6e3a6e3a6e3a6e3a6e3a6e3c3a3e3a6g3a3c3e3a3c3e3c3a3i3c3e3a6k3a3i12e9k21g3k6g3k6g3k6g3k6g3k6g3k6g3k6g3k6g3k6c3k3g3k6g3k3g3k6c3k3g3k6c3k3c3k6c3k3c3k3g3k6c3k3g3k6c3k3c3k3g3k6c3k3c3k3g3k6c3i3c3i3a3k3e3i6a3i3a3i6a3j3a3i3b3i3e3i6a3i3e3i6a3i3e3i6a3i3e3i6a3i3c3i3e3k3i3a3k3i3a3k3a3i3k3a3k3a3i3k3a3i3c3i3g3i6g3i6c3i6c3i3g3k6g3k6c3k3c3k3c3k3g3k6c3k3c3k3g3k3g3k6c3k3c3k3g3k3g3k3c3k3g3k3c3k3c3k3g27k3c3k3g3k3c3k6c1'] };
const kbFeed = (g, rle) => g.page.evaluate(rle => {
  const f = [];
  for (const m of rle.matchAll(/([a-l])(\d+)/g)) { const c = m[1].charCodeAt(0) - 97, st = (c >> 2) - 1, up = (c >> 1) & 1, dn = c & 1; for (let i = +m[2]; i > 0; i--) f.push(up, dn, st, 0); }
  window.__feed = Float64Array.from(f); return f.length / 4;
}, rle);
const kbRace = async (g, id) => { await kbFeed(g, KB[id][1]); await clock(g, 60); await g.page.evaluate(id => window.__ptH().race(id, { feed: window.__feed, kb: true }), id); const t = await waitFin(g); await clock(g, 0); return { t, rec: KB[id][0], med: await g.page.evaluate(id => window.__ptH().sim.OFFICIAL.find(x => x.id === id).med, id) }; };
async function single() {
  const store = {}, calls = [];
  const setup = async ctx => {
    await ctx.route(/supabase\.co\/rest\/v1\/rpc\/level_(share|get)/, async rt => {
      const q = rt.request(), f = /level_(share|get)/.exec(q.url())[0];
      const j = v => rt.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(v) });
      if (q.method() === 'OPTIONS') return rt.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' } });
      const b = q.postDataJSON() || {};
      calls.push([f, b]);
      if (f === 'level_share') { const c = 'K7MQ4X'; store[c] = b.p_body; return j(c); }
      return j(store[String(b.p_code || '')] || null);
    });
  };
  const g = await lib.open(html, 'low-lap', { setup });
  const p = g.page, E = (f, a) => p.evaluate(f, a);
  try {
    await g.start(); await sleep(1500); await E(H);
    must(await E(() => !!window.__ptH()), 'test hook found');

    const tracks = await E(() => {
      const pt = window.__ptH(), sim = pt.sim, res = [];
      for (const t of sim.OFFICIAL) {
        const J = sim.authorJob(t, sim.compileTrack(t.tr)); while (!J.step(500));
        const T = sim.compileTrack(t.tr), cats = new Set(t.tr.pieces.map(pc => sim.PIECES[pc[0]].cat)), keys = new Set(t.tr.pieces.map(pc => sim.PIECES[pc[0]].id));
        res.push({ id: t.id, au: t.au, got: J.res && J.res.t, med: t.med, cps: T.cps.length, onRoute: T.cps.every(c => c.order >= 0), cats: [...cats], keys: [...keys], split: /@/.test(t.str) });
      }
      return res;
    });
    must(tracks.length >= 15, tracks.length + ' built-in tracks');
    tracks.forEach(t => must(t.got === t.au, `${t.id}: a recorded run finishes in ${t.got} ms, the author time is ${t.au} ms`));
    must(tracks.every(t => t.med[0] > t.med[1] && t.med[1] > t.med[2] && t.med[2] > t.med[3] && t.med[3] === t.au), 'medal times go bronze > silver > gold > author on every track');
    must(tracks.every(t => t.cps >= 1 && t.onRoute), 'every track has checkpoints and all of them are on the way to the finish');
    const allCats = new Set(tracks.flatMap(t => t.cats)), allKeys = new Set(tracks.flatMap(t => t.keys));
    must(['Road', 'Curves', 'Banked', 'Slopes', 'Jumps', 'Loops', 'Walls'].every(c => allCats.has(c)), 'the tracks use straights, curves, banked turns, slopes, jumps, loops and wall rides: ' + [...allCats].join(','));
    must(['bo', 'ni', 'nr', 'no', 'cr1', 'cr2', 'cr3'].every(k => allKeys.has(k)), 'boosters, narrow sections and three curve radii are used');
    must(tracks.filter(t => t.split).length >= 2, 'at least two tracks have split paths');

    const city = await E(async () => {
      const pt = window.__ptH(), GY = -0.35, res = [];
      for (const id of pt.OFFI.filter(t => t.season === 1).map(t => t.id)) {
        pt.race(id); await new Promise(r => setTimeout(r, 200));
        const c = pt.city || {}, L = c.log || [], cp = pt.R.car.p, cl = c.clouds ? c.clouds.geometry.attributes.position.count : -1;
        const gp = c.glow ? c.glow.geometry.attributes.position.array : [], acc = [];
        for (let i = 0; i < gp.length; i += 108) { let y0 = 1e9, y1 = -1e9, sx = 0, sz = 0; for (let k = i; k < i + 108; k += 3) { y0 = Math.min(y0, gp[k + 1]); y1 = Math.max(y1, gp[k + 1]); sx += gp[k] / 36; sz += gp[k + 2] / 36; } acc.push(L.some(b => Math.hypot(b[0] - sx, b[1] - sz) < 0.5 && y0 >= b[2] && y1 <= b[3] + 70)); }
        const hs = L.map(b => b[3] - b[2]);
        res.push({ id, n: L.length, grounded: L.every(b => Math.abs(b[2] - GY) < 0.01 && b[3] > b[2] + 5), spread: hs.length ? Math.max(...hs) / Math.min(...hs) : 0, close: L.filter(b => Math.hypot(b[0] - cp[0], b[1] - cp[2]) < 120).length, win: !!(c.mesh && c.mesh.material.emissiveMap && c.far && c.far.material === c.mesh.material), drift: cl, acc: acc.length && acc.every(Boolean) });
      }
      return res;
    });
    must(city.length === 5 && city.every(c => c.n >= 150 && c.grounded), 'City: every building stands on the ground (' + city.map(c => c.id + ' ' + c.n + (c.grounded ? '' : ' FLOATING')).join(', ') + ')');
    must(city.every(c => c.spread >= 6 && c.close >= 10), 'City: low blocks line the road and towers rise behind them (' + city.map(c => c.id + ' x' + (c.spread || 0).toFixed(1) + ' near ' + c.close).join(', ') + ')');
    must(city.every(c => c.win && c.drift === 0 && c.acc), 'City: lit windows are part of the buildings, nothing lit drifts with the clouds, every neon trim and beacon sits on a building (' + JSON.stringify(city.map(c => [c.id, c.win, c.drift, c.acc])) + ')');

    const want = await feedOf(g, 's4');
    const fpsRes = [];
    for (const F of [30, 60, 144]) {
      await clock(g, F);
      await E(() => { const pt = window.__ptH(); pt.race('s4', { feed: window.__feed }); });
      fpsRes.push([F, await waitFin(g)]);
    }
    await clock(g, 0);
    must(fpsRes.every(x => x[1] === want), 'the same recorded inputs finish Loop Valley in the same time at 30, 60 and 144 fps: ' + fpsRes.map(x => x[0] + 'fps ' + x[1]).join(', ') + ' (sim ' + want + ')');
    const kd = []; for (const id of ['d3', 'd4', 'd5']) kd.push([id, await kbRace(g, id)]);
    must(kd.every(([, k]) => k.t === k.rec && k.t >= k.med[3]), 'Twin Canyons, Mirage Loops, Sandstorm Grand Prix: the fastest recorded keyboard runs do not beat the author time (' + kd.map(([id, k]) => id + ' keyboard ' + k.t + ' / author ' + k.med[3]).join(', ') + ')');
    const df = [];
    for (const id of ['d3', 'd4', 'd5']) { const au = await feedOf(g, id); for (const F of [30, 60, 144]) { await clock(g, F); await E(id => window.__ptH().race(id, { feed: window.__feed }), id); df.push([id, F, await waitFin(g), au]); } await clock(g, 0); }
    must(df.every(x => x[2] === x[3]), 'the new author runs of d3, d4 and d5 finish in their author time at 30, 60 and 144 fps (' + df.map(x => x[0] + ' ' + x[1] + 'fps ' + x[2] + '/' + x[3]).join(', ') + ')');
    const k3 = await kbRace(g, 's3');
    must(k3.t === k3.rec && k3.t <= k3.med[2] && k3.med[1] > k3.med[2], 'Kicker Lane: a recorded keyboard run (keys every 50 ms) finishes in ' + k3.t + ' ms (recorded ' + k3.rec + ') and earns gold, gold ' + k3.med[2] + ' (about 3 % above the run, like the other tracks), silver ' + k3.med[1]);
    const st = await E(() => { const pt = window.__ptH(); return { med: pt.P.med.s4, best: pt.P.best.s4, gh: !!localStorage.getItem('gameplay:low-lap:gh:s4'), ghOk: !!pt.sim.unpackGhost(JSON.parse(localStorage.getItem('gameplay:low-lap:gh:s4') || 'null')) }; });
    must(st.med === 4 && st.best === want, 'driving the author run gives the author medal and the best time (' + JSON.stringify(st) + ')');
    must(st.gh && st.ghOk, 'the best run is saved as a ghost that loads back');

    const codes = await E(() => {
      const pt = window.__ptH(), sim = pt.sim, eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      let rt = 0, n = 0;
      for (const t of sim.OFFICIAL) { n++; const d = sim.decodeTrack(sim.encodeTrack(t.tr)); if (d && eq(d.pieces, t.tr.pieces) && d.season === t.tr.season) rt++; }
      let seed = 7; const rnd = k => { seed = (seed * 16807) % 2147483647; return seed % k; };
      for (let i = 0; i < 40; i++) {
        n++;
        const tr = { name: 'Track ' + i + (i % 3 ? ' éü' : ''), season: rnd(3), pieces: Array.from({ length: 1 + rnd(300) }, () => [rnd(sim.PIECES.length), rnd(241) - 120, rnd(241) - 120, rnd(41), rnd(4)]) };
        const d = sim.decodeTrack(sim.encodeTrack(tr)); if (d && eq(d.pieces, tr.pieces) && d.name === tr.name && d.season === tr.season) rt++;
      }
      const good = sim.encodeTrack(sim.OFFICIAL[3].tr), bad = [], A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
      for (let i = 0; i < 10; i++) { const k = 2 + rnd(good.length - 2), c = good[k]; let r = A[rnd(64)]; if (r === c) r = A[(A.indexOf(c) + 1) % 64]; bad.push(good.slice(0, k) + r + good.slice(k + 1)); }
      for (let i = 0; i < 5; i++) bad.push(good.slice(0, 3 + rnd(good.length - 6)));
      bad.push(good + 'A', good + good.slice(2));
      bad.push('LL' + good.slice(3), 'PT' + good.slice(2), good.replace('-', '+').replace('_', '/') + '!', good.slice(0, 20) + ' ' + good.slice(20));
      bad.push('', 'LL', 'LLAAAA', 'hello world', '{"pieces":[]}', 'LL' + 'A'.repeat(5000));
      bad.push(sim.encodeTrack({ name: 'x', season: 0, pieces: [[200, 0, 0, 0, 0]] }), sim.encodeTrack({ name: 'x', season: 0, pieces: [[1, 0, 0, 50, 0]] }), sim.encodeTrack({ name: 'x', season: 0, pieces: [[1, 125, 0, 0, 0]] }));
      return { rt, n, bad: bad.length, refused: bad.filter(c => sim.decodeTrack(c) === null).length, firstPassing: bad.find(c => sim.decodeTrack(c) !== null) || null };
    });
    must(codes.rt === codes.n, `track codes round trip (${codes.rt}/${codes.n}: every built-in track and 40 random tracks)`);
    must(codes.bad === 30 && codes.refused === 30, `${codes.refused} of ${codes.bad} damaged or invented codes are refused` + (codes.firstPassing ? ' first passing: ' + codes.firstPassing : ''));

    await E(() => { const pt = window.__ptH(); pt.R && pt.S.mode !== 'menu'; });
    await p.evaluate(() => document.querySelector('#frame [data-a="exit"]') && document.querySelector('#frame [data-a="exit"]').click());
    await sleep(400);
    const nc0 = await E(() => window.__ptH().P.custom.length);
    const importCode = async c => { for (const a of ['selb', 'menu']) { await p.evaluate(a => { const b = document.querySelector(`#frame [data-a="${a}"]`); if (b) b.click(); }, a); await sleep(300); } await p.click('#frame [data-a="play"]'); await sleep(300); await p.click('#frame [data-a="tab"][data-i="3"]'); await sleep(300); await p.click('#frame [data-a="imp"]'); await sleep(300); await p.fill('#frame textarea', c); await p.click('#frame [data-a="doimp"]'); await sleep(600); };
    await importCode('LLnot-a-real-code');
    must(await E(() => window.__ptH().P.custom.length) === nc0 && !g.errs.length, 'importing a damaged code changes nothing and shows a message');
    const editorCode = await E(() => window.__ptH().sim.encodeTrack({ name: 'Imported test', season: 1, pieces: window.__ptH().sim.OFFICIAL[0].tr.pieces }));
    await importCode(editorCode);
    const imp = await E(() => { const pt = window.__ptH(); return pt.P.custom.map(c => c.name); });
    must(imp.length === nc0 + 1 && imp.includes('Imported test'), 'importing a good code adds it to custom tracks: ' + imp.join(','));
    await p.click('#frame [data-a="exp"]'); await sleep(300);
    await p.click('#frame [data-a="short"]'); await sleep(1200);
    const scm = await p.evaluate(() => (document.querySelector('#frame [data-k=scm]') || {}).textContent || '');
    must(/K7M-Q4X/.test(scm) && calls.some(c => c[0] === 'level_share' && c[1].p_game === 'low-lap' && c[1].p_body === editorCode), 'sharing gets a short code from the site: ' + scm);
    await E(() => { const pt = window.__ptH(); const id = pt.P.custom.find(c => c.name === 'Imported test').id; pt.P.custom = pt.P.custom.filter(c => c.id !== id); });
    await p.click('#frame [data-a="selb"]').catch(() => {}); await sleep(300);
    await importCode('k7m-q4x');
    const imp2 = await E(() => window.__ptH().P.custom.filter(c => c.name === 'Imported test').map(c => c.sc));
    must(imp2.length === 1 && imp2[0] === 'K7MQ4X' && calls.some(c => c[0] === 'level_get' && c[1].p_code === 'K7MQ4X'), 'typing the short code imports the track');

    await p.evaluate(() => { const b = document.querySelector('#frame [data-a="menu"]'); if (b) b.click(); }); await sleep(300);
    await p.click('#frame [data-a="editor"]'); await sleep(800);
    await p.click('#frame [data-a="e-new"]'); await sleep(300); await p.click('#frame [data-a="e-new2"]'); await sleep(300);
    const ed = await E(() => {
      const pt = window.__ptH(), D = pt.sim.DEF, r = {};
      r.onlyStart = pt.edCheck();
      const put = k => { const c = pt.E.cur; return pt.edPlace(c.cx, c.cz, c.lv, c.r, D[k].idx); };
      put('st'); put('ck'); put('st');
      r.noFinish = pt.edCheck();
      r.overlap = pt.edPlace(0, 0, 0, 0, D.st.idx);
      const keep = Object.assign({}, pt.E.cur), far = pt.edPlace(30, 30, 0, 0, D.fi.idx);
      r.farFinish = far && pt.edCheck();
      pt.E.pieces.pop(); pt.E.dirty = true; pt.E.cur = keep;
      put('fi');
      r.ok = pt.edCheck();
      pt.edPlace(-20, -20, 0, 0, D.ck.idx);
      r.lostCp = pt.edCheck();
      r.n = pt.E.pieces.length;
      pt.E.pieces.pop(); pt.E.dirty = true;
      r.ok2 = pt.edCheck();
      return r;
    });
    must(ed.onlyStart.length && /finish/i.test(ed.onlyStart[0]), 'editor: a track with only a start asks for a finish (' + ed.onlyStart + ')');
    must(ed.overlap === false, 'editor: a piece cannot go where another piece is');
    must(ed.farFinish && /cannot be reached/.test(ed.farFinish.join()), 'editor: a finish that is not connected is reported (' + ed.farFinish + ')');
    must(Array.isArray(ed.lostCp) && /not on the way/.test(ed.lostCp.join()), 'editor: a checkpoint off the road is reported (' + ed.lostCp + ')');
    must(ed.ok.length === 0 && ed.ok2.length === 0, 'editor: start, checkpoint and finish in a line is valid');
    await E(() => { const pt = window.__ptH(); pt.edPlace(-20, -20, 0, 0, pt.sim.DEF.ck.idx); pt.edTest(); });
    await sleep(300);
    must(await E(() => window.__ptH().S.mode) === 'edit', 'editor: test drive refuses an invalid track');
    await E(() => { const pt = window.__ptH(); pt.E.pieces.pop(); pt.E.dirty = true; pt.edTest(); });
    await sleep(600);
    must(await E(() => { const pt = window.__ptH(); return pt.S.mode === 'race' && pt.R && pt.R.kind === 'test'; }), 'editor: test drive starts on a valid track');

    await p.click('#frame [data-a="exit"]').catch(() => {}); await sleep(400); await p.click('#frame [data-a="e-menu"]').catch(() => {}); await sleep(400);
    await E(() => { const pt = window.__ptH(); pt.race('s1'); });
    await sleep(800);
    let rs = 0;
    for (let i = 0; i < 5; i++) {
      await p.keyboard.down('ArrowUp'); await sleep(1500); await p.keyboard.up('ArrowUp');
      await p.click('#frame [data-a="restart"]'); await sleep(200);
      if (await E(() => { const pt = window.__ptH(); return pt.R && pt.R.st === 'count' && pt.R.car.steps === 0 && pt.R.track.id === 's1'; })) rs++;
    }
    must(rs === 5 && !g.errs.length, 'restart five times: each restart puts the car back on the start with the clock at zero');
    await p.keyboard.down('ArrowUp'); await sleep(2500); await p.keyboard.press('KeyR'); await sleep(300); await p.keyboard.up('ArrowUp');
    must(await E(() => window.__ptH().R.st === 'count'), 'before the first checkpoint the checkpoint key starts the run again');
    await feedOf(g, 's1');
    await E(() => window.__ptH().race('s1', { feed: window.__feed }));
    await p.waitForFunction(() => { const r = window.__ptH().R; return r && r.last && r.st === 'run'; }, null, { timeout: 60000 });
    await sleep(1200);
    const b4 = await E(() => window.__ptH().R.car.steps);
    await p.keyboard.press('KeyR'); await sleep(100);
    const af = await E(() => { const r = window.__ptH().R, c = r.car; return { steps: c.steps, st: r.st, resets: r.resets, d: Math.hypot(c.p[0] - r.last.p[0], c.p[2] - r.last.p[2]) }; });
    must(af.st === 'run' && af.resets === 1 && af.steps >= b4 && af.d < 6, 'after a checkpoint the checkpoint key puts the car back there and the clock keeps running: ' + JSON.stringify(af));
    const SAVES = ['{', '[]', '"x"', '123', 'null', '{"best":"x"}', '{"best":{"s1":-5},"med":{"s1":9}}', '{"custom":[{"id":"c1","code":"LLbad"}]}', '{"custom":"x","prefs":7}', '{"prefs":{"gm":99,"mins":-1,"cam":"x"}}', '{"lb":{"s1":[{"t":"a"},null,5]}}', '{"split":{"s1":[1,2,"x"]}}', '{"draft":{"pieces":[[999,0,0,0,0]]}}', '{"best":{"s1":1e308},"played":-3}', JSON.stringify({ best: { s1: 25000 }, med: { s1: 2 }, custom: Array.from({ length: 500 }, (_, i) => ({ id: 'c' + i, name: 'x'.repeat(200), code: 'PT' })) })];
    let good = 0;
    for (const s of SAVES) {
      await p.evaluate(() => Ameplay.debug.close()); await sleep(200);
      await p.evaluate(v => { localStorage.setItem('gameplay:save:low-lap', v); localStorage.setItem('gameplay:low-lap:gh:s1', v); }, s);
      g.errs.length = 0;
      await p.evaluate(() => Ameplay.debug.open('low-lap')); await sleep(1500); await g.start(); await sleep(500);
      const okk = await E(() => { const pt = window.__ptH(); return !!pt && typeof pt.P.best === 'object' && Array.isArray(pt.P.custom) && pt.P.custom.length <= 200 && !!document.querySelector('#frame .menu'); });
      if (okk && !g.errs.length) good++; else console.log('  bad save', s.slice(0, 60), g.errs.slice(0, 2));
    }
    must(good === SAVES.length, `${good} of ${SAVES.length} corrupt saves load to a working menu`);
    await p.evaluate(() => { Ameplay.debug.close(); localStorage.removeItem('gameplay:save:low-lap'); localStorage.removeItem('gameplay:low-lap:gh:s1'); }); await sleep(200);
    await p.evaluate(() => Ameplay.debug.open('low-lap')); await sleep(1500); await g.start(); await sleep(400);
    await clock(g, 120);
    const slow = await feedOf(g, 's1', 0.4);
    const prev = await E(() => { const pt = window.__ptH(); return { med: pt.P.med.s1 || 0, best: pt.P.best.s1 == null ? null : pt.P.best.s1 }; });
    await E(() => window.__ptH().race('s1', { feed: window.__feed }));
    const t0 = await waitFin(g); await sleep(300);
    const lost = await E(() => { const pt = window.__ptH(), f = document.querySelector('#frame [data-k=fin]'); return { med: pt.P.med.s1 || 0, best: pt.P.best.s1, txt: f ? f.innerText.replace(/\s+/g, ' ') : '' }; });
    must(t0 === slow && lost.med === prev.med && lost.best === (prev.best == null ? slow : Math.min(prev.best, slow)) && /Next: Bronze/.test(lost.txt) && !/medal/i.test(lost.txt), 'a slow run earns no medal, keeps the saved best and medal, and shows the time needed for bronze: ' + lost.txt.slice(0, 90));
    await feedOf(g, 's1');
    await E(() => window.__ptH().race('s1', { feed: window.__feed }));
    const t1 = await waitFin(g);
    await clock(g, 0);
    await p.evaluate(() => Ameplay.debug.close()); await sleep(300);
    await p.evaluate(() => Ameplay.debug.open('low-lap')); await sleep(1500); await g.start(); await sleep(400);
    const kept = await E(() => { const pt = window.__ptH(); return { best: pt.P.best.s1, med: pt.P.med.s1 }; });
    must(t1 != null && kept.best === t1 && kept.med === 4, 'close and reopen: the best time and medal are kept (' + JSON.stringify(kept) + ')');

    const p2 = await g.ctx.newPage();
    await p2.goto(g.base + '#/low-lap'); await sleep(2500);
    const st2 = await p2.$('.g-overlay.show [data-a="1"]'); if (st2) await st2.click(); await sleep(1500); await p2.evaluate(H);
    await feedOf(g, 's2'); await clock(g, 60);
    await E(() => window.__ptH().race('s2', { feed: window.__feed }));
    const t2 = await waitFin(g); await clock(g, 0); await sleep(600);
    const inB = await p2.evaluate(() => { const pt = window.__ptH(); return { best: pt.P.best.s2, med: pt.P.med.s2 }; });
    await p2.evaluate(() => { document.querySelector('#frame [data-a=settings]').click(); document.querySelector('#frame [data-a=s-unit]').click(); }); await sleep(900);
    await p2.close();
    await p.evaluate(() => Ameplay.debug.close()); await sleep(300);
    await p.evaluate(() => Ameplay.debug.open('low-lap')); await sleep(1500); await g.start(); await sleep(400);
    const kept2 = await E(() => { const pt = window.__ptH(); return { best: pt.P.best.s2, med: pt.P.med.s2, s1: pt.P.med.s1, kmh: pt.P.set.kmh }; });
    must(t2 != null && inB.best === t2 && kept2.best === t2 && kept2.med === 4 && kept2.s1 === 4 && kept2.kmh === 0, 'two tabs: a medal won in one tab reaches the other at once and survives a save from the other tab (' + JSON.stringify({ t2, inB, kept2 }) + ')');
    must(!g.errs.length, 'no page errors: ' + g.errs.slice(0, 3).join(' | '));
  } catch (e) { must(false, 'single player run crashed: ' + String(e && e.stack || e).slice(0, 300)); }
  await g.close();
}
const rate = g => g.page.evaluate(async () => { const pt = window.__ptH(), s0 = pt.R.car.steps; let n = 0; const t0 = performance.now(); await new Promise(res => { const k = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(k); else res(); }; requestAnimationFrame(k); }); return { fps: Math.round(n / 3), simPerSec: Math.round((pt.R.car.steps - s0) / 3) }; });
async function pad() {
  const PAD = () => {
    window.__pad = { axes: [0, 0, 0, 0], b: new Array(17).fill(0) };
    Object.defineProperty(navigator, 'getGamepads', { configurable: true, value: () => [{ id: 'test pad', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: window.__pad.axes.slice(), buttons: window.__pad.b.map(v => ({ pressed: v > 0.5, touched: v > 0, value: v })) }] });
  };
  const g = await lib.open(html, 'low-lap', { gamepad: true, setup: ctx => ctx.addInitScript(PAD) });
  const p = g.page, E = f => p.evaluate(f);
  try {
    await g.start(); await sleep(1200); await E(H);
    await E(() => window.__ptH().race('s1'));
    await p.waitForFunction(() => window.__ptH().R.st === 'run', null, { timeout: 20000 });
    await E(() => { window.__pad.b[7] = 1; });
    await sleep(2500);
    const a = await E(() => { const pt = window.__ptH(), k = pt.keys(); return { up: k.up, hb: k.hb, run: pt.R.st, steps: pt.R.car.steps, kmh: Math.round(pt.R.car.spd * 3.6) }; });
    must(a.up === 1 && a.hb === 0 && a.run === 'run' && a.steps > 200 && a.kmh > 60, 'gamepad: the right trigger drives and does not restart the run, though the site also sends Enter for it ' + JSON.stringify(a));
    await E(() => { window.__pad.b[7] = 0; window.__pad.b[0] = 1; window.__pad.axes[0] = 0.8; });
    await sleep(300);
    const b = await E(() => { const k = window.__ptH().keys(); return { up: k.up, hb: k.hb, st: +k.st.toFixed(3), analog: k.analog }; });
    must(b.up === 1 && b.hb === 0 && b.analog && b.st > 0.7 && b.st < 0.8, 'gamepad: A accelerates without the handbrake and the stick steers smoothly ' + JSON.stringify(b));
    await E(() => { window.__pad.b[0] = 0; window.__pad.axes[0] = 0; window.__pad.b[3] = 1; });
    await sleep(400);
    await E(() => { window.__pad.b[3] = 0; });
    await sleep(300);
    const c = await E(() => { const R = window.__ptH().R; return { st: R.st, steps: R.car.steps }; });
    must(c.st === 'count' && c.steps === 0, 'gamepad: Y restarts the run ' + JSON.stringify(c));
    must(!g.errs.length, 'gamepad: no page errors ' + g.errs.slice(0, 3).join(' | '));
  } catch (e) { must(false, 'gamepad run crashed: ' + String(e && e.stack || e).slice(0, 300)); }
  await g.close().catch(() => {});
}
async function perf() {
  for (const [name, vp, mobile] of [['desktop 1366x768', { width: 1366, height: 768 }, false], ['phone 390x844', { width: 390, height: 844 }, true]]) {
    const g = await lib.open(html, 'low-lap', { viewport: vp, mobile });
    try {
      await g.start(); await sleep(1500); await g.page.evaluate(H);
      const heavy = await g.page.evaluate(() => { const pt = window.__ptH(), sim = pt.sim; return sim.OFFICIAL.map(t => [t.id, sim.compileTrack(t.tr).ntri]).sort((a, b) => b[1] - a[1])[0]; });
      for (const [tid, what] of [[heavy[0], 'heaviest track ' + heavy[0] + ' (' + heavy[1] + ' triangles)'], ['w3', 'busiest City track w3']]) {
        await feedOf(g, tid);
        await g.page.evaluate(id => window.__ptH().race(id, { feed: window.__feed }), tid);
        await sleep(6000);
        const c1 = await g.cost(5000), f1 = await rate(g);
        const cdp = await g.ctx.newCDPSession(g.page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        await g.page.evaluate(id => window.__ptH().race(id, { feed: window.__feed }), tid);
        await sleep(6000);
        const c4 = await g.cost(5000), f4 = await rate(g);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        must(c1 && c1.p95Ms < 16.7, `${name}, ${what}: frame cost ${JSON.stringify(c1)}, ${JSON.stringify(f1)}`);
        must(c4 && c4.p50Ms < 33 && f4.fps >= 30 && Math.abs(f4.simPerSec - 120) <= 6, `${name}, ${what}, with 4x CPU throttling: frame cost ${JSON.stringify(c4)}, ${JSON.stringify(f4)}`);
      }
      must(!g.errs.length, name + ': no page errors ' + g.errs.slice(0, 2).join(' | '));
    } catch (e) { must(false, name + ' perf crashed: ' + String(e && e.stack || e).slice(0, 300)); }
    await g.close();
  }
}
async function online() {
  const names = ['Ann', 'Ben', 'Cat'], V = [];
  try {
    for (const n of names) { const g = await lib.open(html, 'low-lap', { peer: true, name: n, viewport: { width: 1100, height: 700 } }); await g.start(); await sleep(800); await g.page.evaluate(H); V.push(g); }
    const [h, ...gs] = V;
    const tap = async (g, s) => { await g.page.waitForSelector(s, { timeout: 60000 }); await g.page.click(s); await sleep(400); };
    for (const g of V) await tap(g, '#frame [data-a="online"]');
    await tap(h, '.g-lobby [data-n="gohost"]'); await tap(h, '.g-lobby [data-n="mkpriv"]');
    await h.page.waitForFunction(() => { const c = document.querySelector('.g-lobby .gl-codetxt'); return c && !c.classList.contains('gl-pend') && /^[A-Z0-9]{4}$/.test(c.textContent.trim()); }, null, { timeout: 90000 });
    const code = await h.page.$eval('.g-lobby .gl-codetxt', e => e.textContent.trim());
    for (const g of gs) { await tap(g, '.g-lobby [data-n="gojoin"]'); await g.page.fill('.g-lobby .gl-code-in', code); await tap(g, '.g-lobby .gl-jbtn'); }
    await h.page.waitForFunction(() => document.querySelectorAll('.g-lobby .gl-players .gl-pl:not(.gl-seat)').length >= 3, null, { timeout: 120000 });
    must(true, 'three browsers in one party ' + code);
    await tap(h, '.g-lobby [data-n="play"]');
    await h.page.waitForFunction(() => { const pt = window.__ptH(); return pt && pt.net && pt.net.st === 'pick' && document.querySelector('#frame [data-a="nstart"]'); }, null, { timeout: 60000 });
    const skills = [2.4, 1.9, 1.5], fins = [];
    for (let i = 0; i < 3; i++) fins.push(await feedOf(V[i], 's6', skills[i]));
    await h.page.evaluate(() => { const pt = window.__ptH(); pt.S.sel = 's6'; });
    await tap(h, '#frame [data-a="nstart"]');
    await Promise.all(V.map(g => g.page.waitForFunction(() => { const pt = window.__ptH(); return pt && pt.R && pt.R.kind === 'online' && pt.R.track.id === 's6'; }, null, { timeout: 30000 })));
    await h.page.evaluate(() => { window.__ptH().net.endAt = Date.now() + 34000; });
    for (const g of V) await g.page.evaluate(() => { window.__ptH().R.feed = window.__feed; });
    must(true, 'everyone starts the same track when the host starts the session');
    await sleep(9000);
    const live = await Promise.all(V.map(g => g.page.evaluate(() => { const pt = window.__ptH(), r = pt.R; return { peers: r.peers ? [...r.peers.values()].filter(p => p.tp && performance.now() - p.ts < 1500).length : 0, rows: document.querySelectorAll('#frame [data-k=rank] > div').length, clock: (document.querySelector('#frame [data-k=clock]') || {}).textContent }; })));
    must(live.every(l => l.peers === 2 && l.rows === 3 && /^\d+:\d\d$/.test(l.clock || '')), 'during the race each player sees the two others as ghosts with live positions and the session clock: ' + JSON.stringify(live));
    const coll = await h.page.evaluate(() => { const r = window.__ptH().R; return r.car.steps > 0; });
    must(coll, 'the ghosts do not block the host car');
    await Promise.all(V.map(g => g.page.waitForFunction(() => { const pt = window.__ptH(); return pt && pt.net && pt.net.st === 'results'; }, null, { timeout: 90000 })));
    const res = await Promise.all(V.map(g => g.page.evaluate(() => [...document.querySelectorAll('#frame .pl-row')].map(r => r.innerText.replace(/\s+/g, ' ').trim()))));
    const fmt = ms => String(Math.floor(ms / 60000)).padStart(2, '0') + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + '.' + String(ms % 1000).padStart(3, '0');
    const expect = fins.slice().sort((a, b) => a - b).map(fmt).join(), seen = res.map(r => r.map(x => (x.match(/\d\d:\d\d\.\d{3}/) || [''])[0]).join());
    must(seen.every(x => x === expect) && res.every(r => r.filter(x => /\(/.test(x)).length === 1), 'everyone sees the same results, fastest first (' + expect + '), each with their own row marked: ' + JSON.stringify(res[1]));
    const want = fins.map(t => t);
    const sb = await h.page.evaluate(() => window.__ptH().net.best);
    must(Object.values(sb).sort((a, b) => a - b).join() === want.slice().sort((a, b) => a - b).join(), 'the host has the exact finish times of all three: ' + JSON.stringify(sb) + ' vs ' + want.join(','));
    const custom = await h.page.evaluate(() => { const pt = window.__ptH(), sim = pt.sim, code = sim.encodeTrack({ name: 'Party loop', season: 2, pieces: sim.OFFICIAL[0].tr.pieces }); pt.P.custom.push({ id: 'cparty', name: 'Party loop', code }); return code; });
    await tap(h, '#frame [data-a="n-new"]');
    await h.page.evaluate(() => { const pt = window.__ptH(); pt.S.sel = 'cparty'; });
    await tap(h, '#frame [data-a="nstart"]');
    const got = await Promise.all(V.map(g => g.page.waitForFunction(() => { const pt = window.__ptH(); return pt && pt.R && pt.R.kind === 'online' && pt.net.rd === 2 && pt.R.track; }, null, { timeout: 30000 }).then(() => g.page.evaluate(() => { const r = window.__ptH().R; return [r.track.name, r.track.custom, r.track.code]; }), () => null)));
    must(got.every(x => x && x[0] === 'Party loop' && x[1] && x[2] === custom), 'the host picks a custom track and everyone races it: ' + JSON.stringify(got.map(x => x && x.slice(0, 2))));
    await h.page.evaluate(() => { window.__ptH().net.endAt = Date.now() + 1500; });
    await Promise.all(V.map(g => g.page.waitForFunction(() => window.__ptH().net.st === 'results', null, { timeout: 30000 })));
    await tap(h, '#frame [data-a="n-again"]');
    const again = await Promise.all(V.map(g => g.page.waitForFunction(() => { const pt = window.__ptH(); return pt.net.rd === 3 && pt.R && pt.R.kind === 'online'; }, null, { timeout: 30000 }).then(() => true, () => false)));
    must(again.every(Boolean), 'rematch starts a new round for everyone');
    const errs = V.flatMap((g, i) => g.errs.map(e => names[i] + ': ' + e));
    must(!errs.length, 'online: no page errors ' + errs.slice(0, 3).join(' | '));
  } catch (e) { must(false, 'online run crashed: ' + String(e && e.stack || e).slice(0, 400)); }
  for (const g of V) await g.close().catch(() => {});
}
async function screens() {
  const click = (g, a, v) => g.page.evaluate(([a, v]) => { const b = document.querySelector(v != null ? `#frame [data-a="${a}"][data-i="${v}"]` : `#frame [data-a="${a}"]`); if (!b) throw new Error('no button ' + a); b.click(); }, [a, v]);
  const g = await lib.open(html, 'low-lap', { viewport: { width: 1366, height: 768 } });
  try {
    await g.start(); await sleep(1500); await g.page.evaluate(H);
    const fit = [];
    for (const L of ['en', 'fr', 'es', 'de', 'it', 'pt']) {
      await g.page.evaluate(l => gpI18n.set(l), L); await sleep(200);
      await click(g, 'help'); await sleep(250);
      fit.push(await g.page.evaluate(L => { const pn = document.querySelector('#frame .panel'), b = pn.querySelector('[data-a=menu]').getBoundingClientRect(), r = pn.getBoundingClientRect(); return L + (pn.scrollHeight <= pn.clientHeight + 1 && b.bottom <= r.bottom ? '' : ' cut ' + Math.round(b.bottom - r.bottom) + 'px'); }, L));
      await click(g, 'menu'); await sleep(200);
    }
    await g.page.evaluate(() => gpI18n.set('en'));
    must(fit.every(x => x.length === 2), '1366x768: How to play fits with its Back button in all six languages (' + fit.join(', ') + ')');
    await click(g, 'play'); await sleep(250); await click(g, 'tab', 3); await sleep(250);
    const empty = await g.page.evaluate(() => ({ side: (document.querySelector('#frame .side') || {}).innerText || '', race: !!document.querySelector('#frame [data-a=race]') }));
    must(!empty.race && !/Coast|City|Canyon/.test(empty.side), 'an empty Custom tab shows no other track and no Race button (' + JSON.stringify(empty.side.slice(0, 40)) + ')');
    const nm = () => g.page.evaluate(() => (document.querySelector('#frame input[data-k=ename]') || {}).value);
    const reopen = async L => { await g.page.evaluate(() => Ameplay.debug.close()); await sleep(300); await g.page.evaluate(l => gpI18n.set(l), L); await g.page.evaluate(() => Ameplay.debug.open('low-lap')); await sleep(1500); await g.start(); await sleep(400); await click(g, 'editor'); await sleep(800); };
    await click(g, 'menu'); await sleep(200); await click(g, 'editor'); await sleep(800);
    const sa = await g.page.evaluate(() => window.__ptH().sim.DEF.sa.idx);
    const names = [await nm()];
    await g.page.evaluate(() => gpI18n.set('de')); await sleep(300); names.push(await nm());
    await reopen('fr'); names.push(await nm());
    await g.page.evaluate(() => { const i = document.querySelector('#frame input[data-k=ename]'); i.value = 'Zoom'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await sleep(600);
    await g.page.evaluate(() => gpI18n.set('it')); await sleep(300); names.push(await nm());
    await reopen('pt'); names.push(await nm());
    await g.page.evaluate(() => Ameplay.debug.close()); await sleep(300);
    await g.page.evaluate(sa => localStorage.setItem('gameplay:save:low-lap', JSON.stringify({ draft: { id: null, name: 'My track', season: 0, pieces: [[sa, 0, 0, 0, 0]] } })), sa);
    await reopen('de'); names.push(await nm());
    await g.page.evaluate(() => gpI18n.set('en'));
    must(names.join('|') === 'My track|Meine Strecke|Mon circuit|Zoom|Zoom|My track', 'editor: an untouched default track name follows the site language (live and after reopening), a typed name and an old save without the flag stay as they are (' + names.join(' | ') + ')');
  } catch (e) { must(false, 'help/custom check crashed: ' + String(e && e.stack || e).slice(0, 300)); }
  await g.close();
  const ph = await lib.open(html, 'low-lap', { viewport: { width: 390, height: 844 }, mobile: true });
  try {
    await ph.start(); await sleep(1500); await ph.page.evaluate(H);
    const small = [], hidden = [];
    const measure = async name => { await sleep(300); const r = await ph.page.evaluate(() => { const fr = document.querySelector('#frame').getBoundingClientRect(); return [...document.querySelectorAll('#frame button')].filter(b => { const s = getComputedStyle(b), q = b.getBoundingClientRect(); return !b.closest('[hidden]') && s.display !== 'none' && s.visibility !== 'hidden' && q.width > 0 && q.bottom > fr.top && q.top < fr.bottom; }).map(b => { const q = b.getBoundingClientRect(); return [(b.innerText || b.getAttribute('aria-label') || b.dataset.a || '').trim().slice(0, 14), Math.round(q.width), Math.round(q.height)]; }).filter(x => x[1] < 40 || x[2] < 40); }); r.forEach(x => small.push(name + ':' + x.join(' '))); };
    const onScreen = async (sel, name) => { const ok = await ph.page.evaluate(sel => { const b = document.querySelector('#frame ' + sel); if (!b) return false; const q = b.getBoundingClientRect(), s = document.querySelector('#frame .stage').getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2; return q.top >= s.top && q.bottom <= s.bottom && document.elementFromPoint(x, y) && b.contains(document.elementFromPoint(x, y)); }, sel); if (!ok) hidden.push(name); };
    await measure('menu');
    await click(ph, 'play'); await measure('tracks'); await onScreen('[data-a=race]', 'Race'); await onScreen('[data-a=menu]', 'Back');
    await click(ph, 'menu'); await click(ph, 'settings'); await measure('settings'); await onScreen('[data-a=menu]', 'settings Back');
    await click(ph, 'menu'); await click(ph, 'garage'); await measure('garage');
    await click(ph, 'menu'); await click(ph, 'help'); await measure('help'); await onScreen('[data-a=menu]', 'help Back');
    await click(ph, 'menu'); await ph.page.evaluate(() => window.__ptH().race('w2')); await sleep(1500); await measure('race'); await onScreen('[data-a=exit]', 'Exit'); await onScreen('[data-a=restart]', 'Restart');
    must(!small.length, 'phone 390x844 with touch: every button on menu, tracks, settings, garage, help and race is at least 40 px, with a 44 px target (' + small.slice(0, 8).join(', ') + ')');
    must(!hidden.length, 'phone: Race, Back, Exit and Restart are on screen and not covered (' + hidden.join(', ') + ')');
    const ov = await ph.page.evaluate(() => { const a = document.querySelector('#frame [data-a=exit]').getBoundingClientRect(), t = document.querySelector('#frame .hud-time').getBoundingClientRect(); return Math.min(a.bottom, t.bottom) - Math.max(a.top, t.top) > 0 && Math.min(a.right, t.right) - Math.max(a.left, t.left) > 0; });
    must(!ov, 'phone race: Exit does not sit on the time card');
    must(!ph.errs.length, 'phone screens: no page errors ' + ph.errs.slice(0, 2).join(' | '));
  } catch (e) { must(false, 'phone check crashed: ' + String(e && e.stack || e).slice(0, 300)); }
  await ph.close();
  const ls = await lib.open(html, 'low-lap', { viewport: { width: 844, height: 390 }, mobile: true });
  try {
    const p = ls.page; await ls.start(); await sleep(300); await p.click('button[aria-label="Toggle fullscreen"]'); await sleep(1500); await p.evaluate(H);
    const small = [], hit = [];
    const measure = async name => { await sleep(700); const r = await p.evaluate(() => [...document.querySelectorAll('#frame .pt-ui button')].filter(b => { const s = getComputedStyle(b), q = b.getBoundingClientRect(); return !b.closest('[hidden]') && s.display !== 'none' && s.visibility !== 'hidden' && q.width > 0 && !b.classList.contains('sw') && (q.width < 43.5 || q.height < 43.5); }).map(b => { const q = b.getBoundingClientRect(); return (b.textContent.trim() || b.getAttribute('aria-label') || '').slice(0, 14) + ' ' + Math.round(q.width) + 'x' + Math.round(q.height); })); if (r.length) small.push(name + ': ' + r.slice(0, 4).join(', ')); };
    const reach = async (sel, name) => { const ok = await p.evaluate(sel => { const b = document.querySelector('#frame ' + sel); if (!b) return false; const q = b.getBoundingClientRect(), st = document.querySelector('#frame .stage').getBoundingClientRect(); if (q.top < st.top - 1 || q.bottom > st.bottom + 1 || q.left < st.left - 1 || q.right > st.right + 1) return false; const e = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!e && (e === b || b.contains(e)); }, sel); if (!ok) hit.push(name); };
    await measure('menu');
    await click(ls, 'play'); await measure('tracks'); await reach('[data-a=race]', 'Race');
    const gap = await p.evaluate(() => Math.round(document.querySelector('#frame .grid').getBoundingClientRect().top - document.querySelector('#frame .bar').getBoundingClientRect().bottom + 6));
    await click(ls, 'menu'); await click(ls, 'editor'); await sleep(600); await measure('editor'); await click(ls, 'e-share'); await measure('share');
    await p.evaluate(() => { const b = [...document.querySelectorAll('#frame .panel button')].pop(); b && b.click(); }); await sleep(300);
    await click(ls, 'e-menu'); await sleep(300); await p.evaluate(() => window.__ptH().race('w2')); await sleep(4500); await measure('race'); await reach('[data-a=exit]', 'Exit'); await reach('[data-a=restart]', 'Restart');
    const lap = await p.evaluate(() => { const R = s => [...document.querySelectorAll('#frame ' + s)].filter(e => !e.closest('[hidden]') && e.getBoundingClientRect().width > 0).map(e => [s, e.getBoundingClientRect()]); const a = R('.hud-btns .pt-b').concat(R('.hud-spd'), R('.hud-time')), b = R('.tb'), o = []; for (const [n, x] of a) for (const [m, y] of b) if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) o.push(n + '/' + m); return o; });
    must(!small.length, 'landscape phone 844x390 fullscreen with touch: every game button on menu, tracks, editor, share and race is at least 44 px (' + small.join(' | ') + ')');
    must(!hit.length && gap >= 0, 'landscape phone fullscreen: Race, Exit and Restart are on screen and not covered, the tabs bar does not cover the track cards (' + hit.join(', ') + ' gap ' + gap + ')');
    must(!lap.length, 'landscape phone race: Exit, Restart, the time card and the speed card do not sit on the touch pedals (' + lap.join(', ') + ')');
    must(!ls.errs.length, 'landscape phone: no page errors ' + ls.errs.slice(0, 2).join(' | '));
  } catch (e) { must(false, 'landscape phone check crashed: ' + String(e && e.stack || e).slice(0, 300)); }
  await ls.close();
}
async function sound() {
  const TAP = () => {
    const orig = AudioNode.prototype.connect; window.__an = [];
    AudioNode.prototype.connect = function (dst, ...a) {
      if (dst instanceof AudioDestinationNode) { const c = this.context; let an = c.__an; if (!an) { an = c.__an = c.createAnalyser(); an.fftSize = 2048; orig.call(an, dst); window.__an.push(an); } return orig.call(this, an, ...a); }
      return orig.call(this, dst, ...a);
    };
    window.__rms = () => window.__an.reduce((m, an) => { const d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d); let s = 0, pk = 0; for (const x of d) { s += x * x; pk = Math.max(pk, Math.abs(x)); } return [Math.max(m[0], Math.sqrt(s / d.length)), Math.max(m[1], pk)]; }, [0, 0]);
  };
  const g = await lib.open(html, 'low-lap', { muted: false, setup: ctx => ctx.addInitScript(TAP) });
  const p = g.page, lvl = async () => { await sleep(700); return p.evaluate(() => window.__rms()); };
  try {
    await g.start(); await sleep(1500); await p.evaluate(H);
    await p.evaluate(() => window.__ptH().race('s1')); await sleep(3700);
    await p.keyboard.down('KeyW'); await sleep(2000);
    let pk = 0; for (let i = 0; i < 15; i++) { pk = Math.max(pk, (await p.evaluate(() => window.__rms()))[1]); await sleep(100); }
    const drive = await lvl();
    await p.keyboard.press('Escape'); const paused = await lvl(); await sleep(1500); const paused2 = await lvl();
    await p.keyboard.press('Escape'); await sleep(300); const back = await lvl();
    await p.keyboard.up('KeyW');
    await p.evaluate(() => document.querySelector('#frame [data-a=exit]').click()); const m1 = await lvl(), m2 = await lvl(), menu = m1[0] < m2[0] ? m1 : m2;
    must(drive[0] > 0.02 && pk < 0.9, 'sound: the engine is heard at full throttle without clipping (rms ' + drive[0].toFixed(3) + ', peak ' + pk.toFixed(2) + ')');
    must(paused[0] < 0.004 && paused2[0] < 0.004, 'sound: the site pause silences the engine (rms ' + paused[0].toFixed(4) + ' then ' + paused2[0].toFixed(4) + ')');
    must(back[0] > 0.02 && menu[0] < 0.01, 'sound: the engine comes back after the pause and stops in the menu (' + back[0].toFixed(3) + ', ' + menu[0].toFixed(4) + ')');
  } catch (e) { must(false, 'sound check crashed: ' + String(e && e.stack || e).slice(0, 300)); }
  await g.close();
}
(async () => {
  if (SCREENS) await sound();
  if (SCREENS) await screens();
  if (SINGLE) await single();
  if (SINGLE) await pad();
  if (PERF) await perf();
  if (ONLINE) await online();
  console.log(`\n${out.length} passed, ${fail.length} failed`);
  fail.forEach(f => console.log('  FAIL ' + f));
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(String(e && e.stack || e).slice(0, 600)); process.exit(1); });
