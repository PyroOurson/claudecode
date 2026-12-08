const lib = require('../lib.js');
const N = Math.max(2, Math.min(8, +(process.env.WORMS_N || 8)));
const PLAY_MS = +(process.env.PLAY_MS || 240000);
const TURNS = +(process.env.WORMS_TURNS || N + 2);
const sleep = ms => new Promise(r => setTimeout(r, ms));
for (let i = 1; i <= 8; i++) lib.USERS['load' + i] = ['load' + i + '@example.com', 'Passw0rd123'];
const st = v => v.page.evaluate(() => { const R = [...document.querySelectorAll('#frame *')].find(e => e._wk); if (!R || !R._wk.G) return null; const W = R._wk, G = W.G; return { scene: W.scene, ph: G.phase, tm: G.tm, tn: G.turnNo, mine: !!W.mine(), teams: G.teams.map(t => [t.name, !!t.human]), worms: G.worms.map(w => [Math.round(w.tx == null ? w.x : w.tx), Math.round(w.ty == null ? w.y : w.ty), Math.round(w.hp), w.dead ? 1 : 0]) }; }).catch(() => null);
(async () => {
  const b = await lib.launch();
  const V = [], fail = [], out = [];
  const must = (ok, m) => (ok ? out : fail).push(m);
  try {
    for (let i = 1; i <= N; i++) V.push(await lib.player(b, 'load' + i, { viewport: { width: 960, height: 600 } }));
    const h = V[0];
    await h.toParty('worms', 'Play online');
    await h.click('gohost'); await h.click('mkpriv'); await h.waitLobby(1);
    const code = (await h.lobby()).code;
    must(/^[A-Z0-9]{4}$/.test(code), 'load_player1 hosts a Worms party (' + code + ')');
    const opts = await h.page.evaluate(() => [...document.querySelectorAll('.g-lobby select[data-n=sizesel] option')].map(o => +o.value));
    must(opts.indexOf(8) >= 0 && Math.max(...opts) === 8, 'the size menu goes up to 8: ' + opts.join(','));
    await h.page.selectOption('.g-lobby select[data-n=sizesel]', String(N));
    if (await h.page.evaluate(() => { const s = document.querySelector('.g-lobby [data-n="bots"]'); return !!s && s.getAttribute('aria-checked') === 'true'; })) await h.click('bots');
    await Promise.all(V.slice(1).map(async (g, i) => { await sleep(i * 1500); await g.toParty('worms', 'Play online'); await g.click('gojoin'); await g.page.fill('.g-lobby .gl-code-in', code); await g.tap('.g-lobby .gl-jbtn'); await g.waitLobby(2, 180000); }));
    await h.waitLobby(N, 180000);
    const names = (await h.lobby()).players.map(s => s.trim()).sort();
    const want = Array.from({ length: N }, (_, i) => 'load_player' + (i + 1)).sort();
    must(JSON.stringify(names) === JSON.stringify(want), N + ' players in the lobby, named from their accounts: ' + names.join(', '));
    await sleep(1500);
    await h.click('play');
    await Promise.all(V.map(v => v.page.waitForFunction(() => { const R = [...document.querySelectorAll('#frame *')].find(e => e._wk); return R && R._wk.G && R._wk.scene === 'play'; }, null, { timeout: 90000 })));
    const s0 = await st(h);
    must(s0 && s0.teams.length === N && s0.teams.every(t => t[1]), 'the match starts with ' + N + ' human teams: ' + JSON.stringify(s0 && s0.teams));
    must(s0 && s0.teams.map(t => t[0]).sort().join() === want.join(), 'teams are named after the accounts: ' + (s0 ? s0.teams.map(t => t[0]).join(', ') : ''));
    const fired = new Set(), order = [], who = new Set();
    const t0 = Date.now();
    while (Date.now() - t0 < PLAY_MS) {
      const S = await Promise.all(V.map(st));
      const hs = S[0];
      if (!hs) break;
      if (!order.length || order[order.length - 1][0] !== hs.tn) order.push([hs.tn, hs.tm]);
      await Promise.all(S.map(async (s, i) => {
        if (!s || !s.mine || s.ph !== 'turn' || fired.has(s.tn)) return;
        fired.add(s.tn); who.add(i);
        const p = V[i].page;
        await sleep(600); await p.keyboard.down(' '); await sleep(450 + Math.random() * 400); await p.keyboard.up(' ');
      }));
      if (hs.ph === 'over' || (order.length > TURNS && who.size >= Math.min(N, TURNS))) break;
      await sleep(350);
    }
    must(order.length > TURNS, 'turns played: ' + order.map(o => o[1]).join(' '));
    must(who.size >= Math.min(N, TURNS), 'players who fired on their own turn: ' + who.size + ' of ' + N);
    await V[0].page.waitForFunction(() => { const G = [...document.querySelectorAll('#frame *')].find(e => e._wk)._wk.G; return G.phase === 'over' || (G.phase === 'turn' && G.tl < G.cfg.tt - 3); }, null, { timeout: 120000 });
    const cmp = S => { const base = S[0].worms; return S.slice(1).map((s, i) => [i + 2, s ? Math.max(...s.worms.map((w, k) => Math.abs(w[0] - base[k][0]) + Math.abs(w[1] - base[k][1]))) : -1, s ? s.worms.filter((w, k) => Math.abs(w[2] - base[k][2]) > 0 || w[3] !== base[k][3]).length : -1]); };
    const good = off => off.every(o => o[1] >= 0 && o[1] <= 4 && o[2] === 0);
    let off = cmp(await Promise.all(V.map(st))), first = off, tries = 1;
    while (!good(off) && tries < 4) { await sleep(1500); off = cmp(await Promise.all(V.map(st))); tries++; }
    if (tries > 1) console.log('worm state matched after ' + tries + ' samples, first sample: ' + JSON.stringify(first));
    must(good(off), 'every guest has the host’s worm positions, health and deaths during a quiet moment of a turn, within 4.5 s ([guest, max offset px, worms with other health]): ' + JSON.stringify(off) + (tries > 1 ? ', first sample ' + JSON.stringify(first) : ''));
    const errs = V.map((v, i) => v.log.filter(l => /pageerror/.test(l)).map(l => 'load_player' + (i + 1) + ': ' + l)).flat();
    must(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { fail.push('crashed: ' + String(e && e.message || e).split('\n')[0]); }
  await b.close().catch(() => {});
  out.forEach(m => console.log('PASS ' + m));
  fail.forEach(m => console.log('FAIL ' + m));
  console.log(fail.length ? fail.length + ' failing' : 'all passing');
  process.exit(fail.length ? 1 : 0);
})();
