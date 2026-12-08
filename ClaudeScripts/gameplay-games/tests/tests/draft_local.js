const lib = require('../lib.js');
const cpB = require('child_process'), fsB = require('fs'), pathB = require('path'), osB = require('os');
let html = process.argv[2];
if (!html) {
  const root = pathB.join(__dirname, '..', '..');
  html = pathB.join(fsB.mkdtempSync(pathB.join(osB.tmpdir(), 'gp-draft-')), 'mini.html');
  const py = process.platform === 'win32' ? 'python' : 'python3';
  cpB.execFileSync(py, [pathB.join(root, 'tools', 'assemble.py')], { cwd: root, stdio: 'ignore' });
  cpB.execFileSync(py, [pathB.join(root, 'tools', 'minibuild.py'), html, 'the-20-dollar-draft'], { cwd: root, stdio: 'ignore' });
}
const ID = 'the-20-dollar-draft';
const out = [], fail = [];
const must = (ok, m) => { (ok ? out : fail).push(m); if (!ok) console.log('FAIL ' + m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const g = await lib.open(html, ID, { viewport: { width: 1366, height: 768 } });
  const { page } = g;
  const K = () => page.evaluate(() => { const r = document.querySelector('#frame .g-root'); const k = r && r._dr; if (!k || !k.view) return { mode: k && k.mode }; const v = k.view; return { mode: k.mode, ph: v.ph, sealed: v.sealed, turn: v.lot ? v.lot.turn : -1, inn: v.lot && v.lot.inn, sl: v.lot && v.lot.sl, m: v.P.map(p => p.m), ro: v.P.map(p => p.ro.length), names: v.P.map(p => p.nm), hand: k.hand, handOk: k.handOk, res: v.J && v.J.res, dn: v.dn, D: v.D }; });
  const P = sel => page.click(`.dr-pane [data-p="${sel}"]`);
  const visible = sel => page.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.offsetParent !== null; }, sel);
  try {
    await g.start();
    await sleep(700);
    must(await visible('.dr-pane [data-p="local"]'), 'menu shows Pass and play');
    await P('solo'); await sleep(250);
    const lv0 = await page.evaluate(() => (document.querySelector('.dr-pane [data-p^="set:lvl:"].on') || {}).dataset);
    must(lv0 && lv0.p === 'set:lvl:medium', 'a new player starts against Medium computers: ' + JSON.stringify(lv0));
    await P('back'); await sleep(250);
    await P('local'); await sleep(300);
    await P('set:n:3'); await sleep(200);
    const names = ['Mia', 'Leo', 'Zoe'];
    for (let i = 0; i < 3; i++) await page.fill(`.dr-pane [data-nm="${i}"]`, names[i]);
    await P('set:sealed:1'); await P('set:tm:0'); await P('cat:heroes'); await sleep(200);
    await P('go');
    await sleep(500);
    let k = await K();
    must(k.mode === 'local' && k.sealed && JSON.stringify(k.names) === JSON.stringify(names), 'pass and play starts with three named drafters and sealed bids: ' + JSON.stringify(k.names));
    must(k.D === 15, 'three drafters get 15 reveals (' + k.D + ')');
    let hands = 0, leak = 0, lots = 0, lastDn = 0, wrongHand = 0, t0 = Date.now();
    while (Date.now() - t0 < 240000) {
      k = await K();
      if (k.ph === 'decide' || k.ph === 'over') break;
      if (k.dn !== lastDn) { lastDn = k.dn; lots++; }
      if (k.ph === 'bid' && await visible('.dr-hand')) {
        const txt = await page.evaluate(() => document.querySelector('.dr-hand').innerText);
        const who = names.find(n => txt.includes(n));
        if (!(who && k.hand >= 0 && names[k.hand] === who)) wrongHand++;
        const shown = await page.evaluate(() => document.querySelector('.dr-ctl').innerText);
        if (/\$[1-9]/.test((shown.match(/\n\$\d+\n/) || [''])[0])) leak++;
        await page.click('.dr-hand [data-p="ok"]');
        hands++;
        await sleep(120);
        const sv = await page.evaluate(() => document.querySelector('.dr-sv').innerText.trim());
        if (sv !== '$0') leak++;
        const r = Math.random();
        if (r < 0.2) await page.click('.dr-ctl [data-a="pass"]');
        else {
          const ups = 1 + Math.floor(Math.random() * 4);
          for (let i = 0; i < ups; i++) { const b = await page.$('.dr-ctl [data-a="r1"]:not([disabled])'); if (b) await b.click(); }
          if (Math.random() < 0.3) await page.keyboard.press('Enter'); else await page.click('.dr-ctl [data-a="lock"]');
        }
        await sleep(150);
        continue;
      }
      await sleep(200);
    }
    k = await K();
    must(k.ph === 'decide', 'sealed pass-and-play draft reaches the decide screen (' + k.ph + ')');
    must(hands >= 10 && !wrongHand, 'hand-over screen shown before each secret bid, naming the right drafter (' + hands + ' times, ' + wrongHand + ' wrong)');
    must(!leak, 'a new drafter never sees the previous sealed amount (' + leak + ' leaks)');
    must(k.ro.every(x => x === 5), 'every roster has exactly 5 names: ' + JSON.stringify(k.ro));
    must(k.m.every(x => x >= 0), 'money never negative: ' + JSON.stringify(k.m));
    await g.shot(require('path').join(require('path').dirname(html), 'shots'), 'local-decide');
    await page.click('.dr-jd [data-a="decide:1"]');
    await sleep(600);
    k = await K();
    must(k.ph === 'over' && k.res && k.res.w[0] === 1, 'choosing a winner ends the draft with that winner');
    const head = await page.evaluate(() => document.querySelector('.dr-jd h3').innerText);
    must(/Leo wins/.test(head), 'result says Leo wins (' + head + ')');
    await page.click('.dr-jd [data-a="setup"]'); await sleep(300);
    const kept = await page.evaluate(() => [...document.querySelectorAll('.dr-pane [data-nm]')].map(x => x.value));
    must(JSON.stringify(kept) === JSON.stringify(names), 'names are remembered for the next draft');
    await P('set:sealed:0'); await P('set:tm:6'); await P('set:n:2'); await P('cat:dinner'); await sleep(200);
    await P('go'); await sleep(400);
    let timeouts = 0, acts = 0; t0 = Date.now();
    while (Date.now() - t0 < 200000) {
      k = await K();
      if (k.ph === 'decide' || k.ph === 'over') break;
      if (k.ph === 'bid' && k.turn >= 0) {
        if (Math.random() < 0.08) { timeouts++; await sleep(6500); continue; }
        const keys = ['1', '2', 'p', 'p', '1', '5', 'a'];
        const key = keys[Math.floor(Math.random() * keys.length)];
        await page.keyboard.press(key === 'a' && Math.random() < 0.7 ? 'p' : key);
        acts++;
        await sleep(250);
        continue;
      }
      await sleep(200);
    }
    k = await K();
    must(k.ph === 'decide', 'open-bidding pass-and-play with a 6 s timer finishes (' + k.ph + ', ' + acts + ' key presses, ' + timeouts + ' timeouts)');
    must(k.ro.every(x => x === 5) && k.m.every(x => x >= 0), 'open bidding: rosters 5 each and money never negative ' + JSON.stringify([k.ro, k.m]));
    await page.click('.dr-jd [data-a="decide:-1"]'); await sleep(500);
    k = await K();
    must(k.ph === 'over' && k.res && !k.res.w.length, 'a draw can be called');
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Escape'); await sleep(250);
      const ing = await visible('.dr-pane [data-p="resume"]');
      if (!ing) { must(false, 'Esc opens the in-game menu (restart ' + (i + 1) + ')'); break; }
      await P('restart'); await sleep(900);
      k = await K();
      must(k.ph === 'intro' && k.ro.every(x => x === 0) && k.m.every(x => x === 20), 'restart ' + (i + 1) + ' gives a fresh draft');
    }
    await page.keyboard.press('Escape'); await sleep(250);
    await P('quit'); await sleep(400);
    must(await visible('.dr-pane [data-p="solo"]'), 'quit returns to the menu');
    const stat = () => page.evaluate(id => { try { return JSON.parse(localStorage.getItem('gameplay:save:' + id)).stat || {}; } catch (e) { return {}; } }, ID);
    const solo = async (lvl, smart) => {
      await P('solo'); await sleep(200); await P('set:opp:1'); await P('set:lvl:' + lvl); await P('set:tm:6'); await P('set:sealed:0'); await P('set:stick:0'); await P('cat:dinner'); await P('go');
      const t1 = Date.now();
      while (Date.now() - t1 < 150000) {
        const s = await page.evaluate(id => { const k = document.querySelector('#frame .g-root')._dr, v = k.view; if (!v) return null; const l = typeof Ameplay.debug.games === 'function' ? Ameplay.debug.games() : Ameplay.debug.games, T = l.find(x => x.id === id)._t; return { ph: v.ph, turn: v.lot ? v.lot.turn : -1, h: v.lot ? v.lot.h : 0, m: v.P[0].m, left: 5 - v.P[0].ro.length, r: v.lot ? T.itemRating(v.cat, v.lot.c) : 0 }; }, ID);
        if (!s || s.ph === 'over') break;
        if (s.ph === 'bid' && s.turn === 0) {
          const cap = smart ? Math.min(s.m - (s.left - 1), Math.max(0, Math.round((s.r - 62) / 2.2))) : 0;
          await page.click(s.h + 1 <= cap ? '.dr-ctl [data-a="r1"]' : '.dr-ctl [data-a="pass"]').catch(() => {});
          await sleep(200); continue;
        }
        await sleep(250);
      }
      await sleep(600);
      return page.evaluate(() => { const v = document.querySelector('#frame .g-root')._dr.view; return { ph: v.ph, w: v.J && v.J.res && v.J.res.w, head: (document.querySelector('.dr-jd h3') || {}).innerText, why: (document.querySelector('.dr-why') || {}).innerText || '' }; });
    };
    const st0 = await stat();
    let win = null, loss = null, tries = 0;
    while ((!win || !loss) && tries < 5) {
      tries++;
      const r = await solo(win ? 'hardest' : 'easy', !win);
      if (r.ph === 'over' && r.w && r.w.length === 1 && r.w[0] === 0) win = win || r; else if (r.ph === 'over' && r.w && r.w.length === 1) loss = loss || r;
      await page.click('.dr-jd [data-a="quit"]').catch(() => {}); await sleep(400);
    }
    must(win && /You win/.test(win.head) && /hidden rating/.test(win.why) && /best pick/.test(win.why), 'a full solo draft won against Easy, with the rating explanation: ' + (win ? win.head + ' | ' + win.why.split('\n').slice(1, 3).join(' | ') : 'no win in ' + tries));
    must(loss && /wins!/.test(loss.head), 'a full solo draft lost against Hardest when passing on everything: ' + (loss ? loss.head + ' | ' + loss.why.split('\n')[1] : 'no loss'));
    const st1 = await stat();
    must(st1.games - (st0.games || 0) === tries && st1.wins - (st0.wins || 0) >= 1, 'the stats count every solo draft and the wins: ' + JSON.stringify([st0, st1]));
    const bad = [null, 'text', 12, [], { opt: null }, { opt: { cat: 'nope', tm: -5, lvl: 'ultra', n: 9, opp: 0, sealed: 'x' } }, { names: 'x' }, { names: [1, 2, {}, null, 'A'.repeat(400)] }, { custom: { list: 'x' } }, { custom: { title: '<img src=x onerror=alert(1)>', list: ['<b>x</b>', 'crap', 'a'.repeat(300), 5, null] } }, { opt: { cat: 'custom' }, custom: { list: ['One', 'Two'] } }, { stat: { games: -1, wins: 'x', draws: 1e99 } }, { stat: 'x', opt: { cat: 'zoo', mode: 'solo', opp: 3, lvl: 'hardest', tm: 15, sealed: 1, stick: 1 } }, '{bad json', { v: 999, opt: { __proto__: { cat: 'zoo' } } }];
    let ok = 0;
    for (let i = 0; i < bad.length; i++) {
      await page.evaluate(([id, v, raw]) => { localStorage.setItem('gameplay:save:' + id, raw ? v : JSON.stringify(v)); }, [ID, bad[i], typeof bad[i] === 'string' && bad[i][0] === '{']);
      g.errs.length = 0;
      await page.reload(); await sleep(2200);
      await g.start(); await sleep(500);
      const okMenu = await visible('.dr-pane [data-p="solo"]');
      await P('solo').catch(() => {}); await sleep(250);
      await P('go').catch(() => {}); await sleep(900);
      k = await K();
      const alerted = await page.evaluate(() => !!document.querySelector('#frame img[src="x"]'));
      if (okMenu && k.ph && !g.errs.length && !alerted) ok++; else must(false, 'corrupt save ' + i + ' ' + JSON.stringify(bad[i]).slice(0, 80) + ' -> ' + JSON.stringify(k).slice(0, 80) + ' ' + g.errs.join(' | '));
    }
    must(ok === bad.length, ok + ' of ' + bad.length + ' corrupt saves load cleanly and a draft starts');
    await page.keyboard.press('Escape'); await sleep(250);
    await P('quit'); await sleep(400);
    const prof = await page.evaluate(() => { const p = localStorage.getItem('gameplay:profile'); localStorage.removeItem('gameplay:profile'); localStorage.setItem('gameplay:netname', 'Netname Zed'); return p; });
    await P('solo'); await sleep(250); await P('go'); await sleep(900);
    k = await K();
    must(k.names && k.names[0] === 'You', 'without an account a solo draft calls you You and never reads the removed gameplay:netname key: ' + JSON.stringify(k.names));
    await page.evaluate(p => { localStorage.removeItem('gameplay:netname'); if (p) localStorage.setItem('gameplay:profile', p); }, prof);
    const hid = await page.evaluate(async () => { const k = document.querySelector('#frame .g-root')._dr; Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); const t0 = k.view.t, d0 = k.eng.st.dn; await new Promise(r => setTimeout(r, 1500)); delete document.visibilityState; return { paused: k.paused, menu: !!document.querySelector('#frame .dr-pane:not([hidden]) [data-p="resume"]'), same: k.eng.st.dn === d0 }; });
    must(hid.paused && hid.menu && hid.same, 'switching away from the tab pauses a solo draft and shows the pause menu: ' + JSON.stringify(hid));
    await P('resume'); await sleep(300);
    const snap = () => page.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr; return k.eng ? JSON.stringify({ mode: k.mode, dn: k.eng.st.dn, deck: k.eng.st.deck.map(x => x.k), P: k.eng.st.P, nm: k.eng.st.nm }) : 'menu'; });
    for (const mode of ['solo', 'local']) {
      if (mode === 'local') { await page.keyboard.press('Escape'); await sleep(250); await P('quit'); await sleep(300); await P('local'); await P('set:n:3'); await P('set:sealed:1'); await P('set:tm:6'); await P('go'); await sleep(400); }
      await page.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr; for (let i = 0; i < 400 && k.eng.st.dn < 4; i++) k.eng.step(4000); });
      await sleep(600);
      const a = await snap();
      await page.reload(); await sleep(2200); await g.start(); await sleep(600);
      const offered = await visible('.dr-pane [data-p="cur"]');
      await P('cur'); await sleep(900);
      const b = await snap();
      k = await K();
      must(offered && a === b && JSON.parse(b).dn >= 4 && k.ph, 'a refresh in the middle of a ' + mode + ' draft offers Resume the draft and brings back the same deck, money and rosters (reveal ' + JSON.parse(a).dn + ')');
    }
    await page.keyboard.press('Escape'); await sleep(250); await P('quit'); await sleep(300);
    must(!(await visible('.dr-pane [data-p="cur"]')) && !(await page.evaluate(id => (JSON.parse(localStorage.getItem('gameplay:save:' + id)) || {}).cur, ID)), 'quitting a draft from the menu forgets it');
    await P('solo'); await P('set:sealed:0'); await P('go'); await sleep(400);
    await page.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr; for (let i = 0; i < 400 && !(k.eng.st.dn >= 3 && k.eng.st.ph === 'bid'); i++) k.eng.step(4000); }); await sleep(100);
    await page.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr; for (let i = 0; i < 400 && k.eng.st.dn < 3; i++) k.eng.step(4000); });
    await sleep(500);
    const base = await page.evaluate(id => JSON.parse(localStorage.getItem('gameplay:save:' + id)).cur, ID);
    const badCur = [5, 'x', { mode: 'solo' }, { mode: 'nope', at: Date.now(), st: base.st }, Object.assign({}, base, { at: Date.now() - 3 * 864e5 }), Object.assign({}, base, { st: Object.assign({}, base.st, { lot: Object.assign({}, base.st.lot, { inn: 'x', turn: 9 }) }) }), Object.assign({}, base, { st: Object.assign({}, base.st, { P: base.st.P.map(p => Object.assign({}, p, { m: 99 })) }) }), Object.assign({}, base, { st: Object.assign({}, base.st, { nm: ['<img src=x onerror=alert(1)>', 'B'] }) }), Object.assign({}, base, { st: Object.assign({}, base.st, { deck: base.st.deck.map(d => ({ k: 999, r: 'x' })) }) })];
    let okCur = 0;
    for (let i = 0; i < badCur.length; i++) {
      await page.evaluate(([id, c]) => { const s = JSON.parse(localStorage.getItem('gameplay:save:' + id)) || {}; s.cur = c; localStorage.setItem('gameplay:save:' + id, JSON.stringify(s)); }, [ID, badCur[i]]);
      g.errs.length = 0;
      await page.reload(); await sleep(2000); await g.start(); await sleep(500);
      const off = await visible('.dr-pane [data-p="cur"]');
      if (off) { await P('cur'); await sleep(1200); }
      const menuOk = await visible('.dr-pane [data-p="solo"]') || (await K()).ph;
      if (!g.errs.length && menuOk && !(await page.evaluate(() => !!document.querySelector('#frame img[src="x"]')))) okCur++; else must(false, 'damaged saved draft ' + i + ' -> ' + g.errs.slice(0, 2).join(' | '));
    }
    must(okCur === badCur.length, okCur + ' of ' + badCur.length + ' damaged or old saved drafts are refused or resume cleanly, never an error');
    const goneCat = [];
    for (const cat of ['alliance', 'creators']) {
      await page.evaluate(([id, c, cur]) => { const s = JSON.parse(localStorage.getItem('gameplay:save:' + id)) || {}; s.opt = Object.assign({}, s.opt, { cat: c }); s.cur = Object.assign({}, cur, { at: Date.now(), st: Object.assign({}, cur.st, { o: Object.assign({}, cur.st.o, { cat: c }) }) }); localStorage.setItem('gameplay:save:' + id, JSON.stringify(s)); }, [ID, cat, base]);
      g.errs.length = 0;
      await page.reload(); await sleep(2000); await g.start(); await sleep(500);
      const off = await visible('.dr-pane [data-p="cur"]');
      await P('solo').catch(() => {}); await sleep(300);
      const sel = await page.evaluate(() => { const b = document.querySelector('#frame .dr-ct.on'); return b ? b.dataset.p : ''; });
      await P('go').catch(() => {}); await sleep(900);
      const run = await page.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr; return k && k.eng ? k.eng.st.o.cat : ''; });
      if (off || sel === 'cat:' + cat || !run || run === cat || g.errs.length) goneCat.push(cat + ' ' + JSON.stringify({ offered: off, selected: sel, started: run, errs: g.errs.slice(0, 2) }));
    }
    must(!goneCat.length, 'a save naming a removed category (Countries for an alliance, YouTubers and streamers) loads cleanly: its draft is not offered, setup falls back to a category that exists and a draft starts' + (goneCat.length ? ': ' + goneCat.join(' | ') : ''));
    await page.evaluate(id => { const s = JSON.parse(localStorage.getItem('gameplay:save:' + id)) || {}; delete s.cur; localStorage.setItem('gameplay:save:' + id, JSON.stringify(s)); }, ID);
    must(!g.errs.length, 'no page errors: ' + g.errs.slice(0, 3).join(' | '));
  } catch (e) { must(false, 'crash: ' + String(e && e.stack || e).slice(0, 400)); }
  await g.close();
  try {
    const rp = await lib.open(html, ID, { viewport: { width: 390, height: 844 }, mobile: true });
    await rp.start(); await sleep(700);
    const T = async s => { const e = await rp.page.$(`.dr-pane [data-p="${s}"]`); if (e) await e.tap(); await sleep(250); };
    await T('solo'); await T('set:opp:1'); await T('set:lvl:hardest'); await T('cat:zoo'); await T('go'); await sleep(1500);
    const cut = [], seen = [];
    for (const l2 of ['en', 'fr', 'es', 'de', 'it', 'pt']) {
      await rp.page.evaluate(l => gpI18n.set(l), l2); await sleep(400);
      const r = await rp.page.evaluate(() => [...document.querySelectorAll('#frame .dr-rn small')].filter(e => getComputedStyle(e).display !== 'none').map(e => [e.textContent, e.scrollWidth > e.clientWidth + 1]));
      r.forEach(([t, c]) => { seen.push(l2 + ': ' + t); if (c) cut.push(l2 + ': ' + t); });
    }
    must(seen.length === 12 && !cut.length, 'phone with one computer: both roster headers show their whole line (the computer level, You) in six languages, cut off: ' + JSON.stringify(cut));
    must(!rp.errs.length, 'no page errors in the phone roster check: ' + rp.errs.slice(0, 3).join(' | '));
    await rp.close();
  } catch (e) { must(false, 'phone roster headers crash: ' + String(e && e.stack || e).slice(0, 400)); }
  for (const [w, h, mob, lg] of [[390, 844, true, 'en'], [1366, 768, false, 'de']]) {
    try {
      const ph = await lib.open(html, ID, { viewport: { width: w, height: h }, mobile: mob });
      await ph.page.evaluate(l => gpI18n.set(l), lg); await sleep(300);
      await ph.start(); await sleep(700);
      const T = async s => { const e = await ph.page.$(`.dr-pane [data-p="${s}"]`); if (e) { if (mob) await e.tap(); else await e.click(); } await sleep(250); };
      await T('solo'); await T('set:opp:3'); await T('set:lvl:hardest'); await T('set:sealed:0'); await T('set:tm:15'); await T('cat:history');
      for (const l2 of mob ? ['de', 'fr', 'en'] : []) {
        await ph.page.evaluate(l => gpI18n.set(l), l2); await sleep(400);
        const su = await ph.page.evaluate(() => { const box = document.querySelector('#frame .dr-pane .dr-box').getBoundingClientRect(), go = document.querySelector('#frame .dr-pane [data-p="go"]').getBoundingClientRect(), hit = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)); const bad = []; document.querySelectorAll('#frame .dr-pane .dr-opt').forEach(o => { const sp = o.querySelector(':scope>span'); if (!sp) return; const r = document.createRange(); r.selectNodeContents(sp); const tr = r.getBoundingClientRect(); o.querySelectorAll('.dr-seg button').forEach(b => { if (hit(tr, b.getBoundingClientRect()) > 1) bad.push(sp.innerText.split('\n')[0] + ' / ' + b.innerText); }); }); return { bad, go: go.top >= box.top - 1 && go.bottom <= box.bottom + 1 }; });
        must(!su.bad.length && su.go, 'phone setup in ' + l2 + ': no option label runs into its buttons and Start the draft is on screen: ' + JSON.stringify(su));
        const h3 = await ph.page.evaluate(() => document.querySelector('#frame .dr-pane h3').innerText);
        must(h3 === { de: 'Draft einrichten', fr: 'Préparer le draft', en: 'Set up the draft' }[l2], 'switching the site language to ' + l2 + ' while the setup is open redraws it: ' + h3);
      }
      await T('go'); await sleep(1500);
      if (mob) {
        await ph.page.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr; for (let i = 0; i < 40 && !k.eng.st.lot; i++) k.eng.step(500); }); await sleep(900);
        await ph.page.evaluate(() => gpI18n.set('fr')); await sleep(500);
        const ct = await ph.page.evaluate(() => [(document.querySelector('#frame .dr-front .ct') || {}).textContent, (document.querySelector('#frame .dr-chip .tx') || {}).textContent]);
        must(ct[0] === 'Personnages historiques' && ct[1] === 'Personnages historiques', 'switching the language during a draft relabels the card and the category chip: ' + JSON.stringify(ct));
        await ph.page.evaluate(() => gpI18n.set('en')); await sleep(500);
      }
      await ph.page.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr; for (let i = 0; i < 3000 && !k.eng.over; i++) k.eng.step(16000); });
      await sleep(2500);
      const m = await ph.page.evaluate(() => { const S = document.querySelector('#frame .dr-in').getBoundingClientRect(), jd = document.querySelector('#frame .dr-jd').getBoundingClientRect(), b = document.querySelector('#frame .dr-jd [data-a="again"]').getBoundingClientRect(), q = document.querySelector('#frame .dr-jd [data-a="quit"]').getBoundingClientRect(), sl = [...document.querySelectorAll('#frame .dr-sl')].map(x => x.getBoundingClientRect().height); return { slots: sl.length, min: Math.round(Math.min(...sl)), again: b.top >= jd.top - 1 && b.bottom <= jd.bottom + 1 && b.bottom <= S.bottom + 1 && q.bottom <= jd.bottom + 1, ph: document.querySelector('#frame .g-root')._dr.view.ph }; });
      must(m.ph === 'over' && m.slots === 20 && m.min >= 14 && m.again, w + 'x' + h + ' ' + lg + ' results with four drafters: all 20 roster names keep readable rows (smallest ' + m.min + ' px) and Draft again and Main menu are on screen without scrolling ' + JSON.stringify(m));
      await ph.page.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr, st = k.eng.st; st.P.forEach((p, s) => p.ro.forEach((x, i) => { st.deck[x.c].k = s === 0 && i === 0 ? 0 : 1; })); st.ver++; k.jdKey = ''; });
      await sleep(800);
      const tx = await ph.page.evaluate(() => (document.querySelector('#frame .dr-why') || {}).innerText || '');
      must(/ 1 point\.| einem Punkt /.test(tx) && !/ 1 points| 1 Punkten/.test(tx), lg + ': a one-point margin reads in the singular: ' + (tx.split('\n').find(x => /point|Punkt/.test(x)) || tx.slice(0, 80)));
      must(!ph.errs.length, 'no page errors at ' + w + 'x' + h + ': ' + ph.errs.slice(0, 3).join(' | '));
      await ph.close();
    } catch (e) { must(false, w + 'x' + h + ' crash: ' + String(e && e.stack || e).slice(0, 400)); }
  }
  const TAP = pg => pg.evaluate(() => { const vis = e => { if (e.closest('[hidden]')) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }; const sc = document.querySelector('#frame .dr-hand:not([hidden])') || document.querySelector('#frame .dr-pane:not([hidden])') || document.querySelector('#frame .dr-in'); return [...sc.querySelectorAll('button,input,textarea')].filter(vis).map(e => { const r = e.getBoundingClientRect(); return [e.dataset.p || e.dataset.a || e.tagName.toLowerCase(), r.width, r.height]; }).filter(x => x[1] < 43.5 || x[2] < 43.5).map(x => x[0] + ' ' + Math.round(x[1]) + 'x' + Math.round(x[2])); });
  const toLot = (pg, me) => pg.evaluate(m => { const k = document.querySelector('#frame .g-root')._dr; for (let i = 0; i < 80 && !(k.eng.st.lot && k.eng.st.ph === 'bid' && (m < 0 || k.eng.st.lot.turn === m)); i++) k.eng.step(250); }, me);
  const toOver = pg => pg.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr; for (let i = 0; i < 3000 && !k.eng.over; i++) k.eng.step(16000); });
  const namesCut = pg => pg.evaluate(async () => { const k = document.querySelector('#frame .g-root')._dr, st = k.eng.st, n = st.P.length, cut = new Set(); let seen = 0; for (let b = 0; b < 48; b += 5 * n) { let j = b; st.P.forEach(p => p.ro.forEach(x => { st.deck[x.c].k = j++ % 48; })); st.ver = (st.ver | 0) + 1; k.jdKey = ''; k.roKey = ''; await new Promise(r => setTimeout(r, 160)); document.querySelectorAll('#frame .dr-sl .nm').forEach(e => { seen++; if (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 3) cut.add(e.textContent); }); } return { seen, cut: [...cut] }; });
  try {
    const ph = await lib.open(html, ID, { viewport: { width: 390, height: 844 }, mobile: true });
    const pg = ph.page;
    await ph.start(); await sleep(700);
    const T = async s => { const e = await pg.$(`#frame [data-p="${s}"]`); if (e) await e.tap(); await sleep(260); };
    const A = async s => { const e = await pg.$(`#frame [data-a="${s}"]`); if (e) await e.tap(); await sleep(300); };
    const small = {};
    const take = async lb => { const r = await TAP(pg); if (r.length) small[lb] = r; };
    await take('menu'); await T('how'); await take('how'); await T('back');
    await T('solo'); await take('setup');
    const su = await pg.evaluate(() => { const cg = document.querySelector('#frame .dr-pane .dr-cg'), S = document.querySelector('#frame .dr-in').getBoundingClientRect(), go = document.querySelector('#frame .dr-pane [data-p="go"]').getBoundingClientRect(); return { inner: cg.scrollHeight - cg.clientHeight, go: go.top >= S.top - 1 && go.bottom <= S.bottom + 1 }; });
    must(su.inner <= 1 && su.go, 'phone setup: the category list is part of the page (no scroll box inside the scrolling setup) and Start the draft stays on screen: ' + JSON.stringify(su));
    await T('back'); await T('local'); await T('set:n:4'); await take('setup pass and play'); await T('cat:custom'); await take('custom list'); await T('cancel');
    await T('set:sealed:1'); await T('set:tm:0'); await T('cat:heroes'); await T('go'); await sleep(600);
    await toLot(pg, -1); await sleep(900); await take('sealed hand-over');
    const okB = await pg.$('#frame .dr-hand [data-p="ok"]'); if (okB) { await okB.tap(); await sleep(400); }
    await take('sealed bid'); await A('menu'); await take('pause'); await T('quit'); await sleep(500);
    await T('solo'); await T('set:opp:3'); await T('set:sealed:0'); await T('set:tm:10'); await T('cat:history'); await T('go'); await sleep(900);
    await toLot(pg, 0); await sleep(900); await take('open bid');
    const chipBad = [], DRC = ['football', 'basketball', 'athletes', 'music', 'actors', 'anime', 'heroes', 'gamechars', 'cartoons', 'movies', 'history', 'zoo', 'dinner', 'inventions', 'trip', 'zombie'];
    for (const l2 of ['en', 'fr', 'es', 'de', 'it', 'pt']) {
      await pg.evaluate(l => gpI18n.set(l), l2); await sleep(300);
      for (const c of DRC) {
        await pg.evaluate(c => { const k = document.querySelector('#frame .g-root')._dr; k.eng.st.o.cat = c; k.eng.st.ver = (k.eng.st.ver | 0) + 1; }, c); await sleep(110);
        const r = await pg.evaluate(() => { const t = document.querySelector('#frame .dr-chip .tx'), ch = document.querySelector('#frame .dr-chip').getBoundingClientRect(), dk = document.querySelector('#frame .dr-deck').getBoundingClientRect(); return { tx: t.textContent, bad: t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1 || ch.right > dk.left + 1 }; });
        if (r.bad) chipBad.push(l2 + ': ' + r.tx);
      }
    }
    must(!chipBad.length, 'phone top bar: all ' + DRC.length + ' category names show whole (two lines or a smaller size) in six languages, cut: ' + JSON.stringify(chipBad));
    await pg.evaluate(() => { gpI18n.set('en'); const k = document.querySelector('#frame .g-root')._dr; k.eng.st.o.cat = 'history'; k.eng.st.ver++; }); await sleep(300);
    const resCut = {};
    for (const [opp, langs] of [[3, ['en', 'fr']], [2, ['en']], [1, ['en']]]) {
      if (opp !== 3) { await A('menu'); await T('quit'); await sleep(500); await T('solo'); await T('set:opp:' + opp); await T('cat:history'); await T('go'); await sleep(900); }
      await toOver(pg); await sleep(2500);
      if (opp === 3) await take('results with four drafters');
      for (const l2 of langs) {
        await pg.evaluate(l => gpI18n.set(l), l2); await sleep(300);
        for (const c of ['history', 'movies', 'zombie', 'trip', 'gamechars']) {
          await pg.evaluate(c => { const k = document.querySelector('#frame .g-root')._dr; k.eng.st.o.cat = c; }, c);
          const r = await namesCut(pg);
          if (r.cut.length || r.seen < 50) resCut[(opp + 1) + ' drafters ' + l2 + ' ' + c] = r.seen < 50 ? 'only ' + r.seen + ' names on screen' : r.cut.slice(0, 4);
        }
      }
      await pg.evaluate(() => gpI18n.set('en')); await sleep(200);
    }
    must(!Object.keys(resCut).length, 'phone results with 2, 3 and 4 drafters: every roster name of five categories shows whole (en, and fr with four), cut: ' + JSON.stringify(resCut));
    must(!Object.keys(small).length, 'phone 390x844 with touch: every button, choice and field is at least 44x44 px on the menu, How it works, setup (solo, pass and play with 4 names), custom list, sealed hand-over and bid, pause, open bid and results: ' + JSON.stringify(small));
    must(!ph.errs.length, 'no page errors in the phone touch checks: ' + ph.errs.slice(0, 3).join(' | '));
    await ph.close();
  } catch (e) { must(false, 'phone touch checks crash: ' + String(e && e.stack || e).slice(0, 400)); }
  try {
    const ls = await lib.open(html, ID, { viewport: { width: 844, height: 390 }, mobile: true });
    const pg = ls.page;
    await ls.start(); await sleep(700);
    await pg.evaluate(() => { const b = document.querySelector('[data-fs]'); if (b) b.click(); }); await sleep(1300);
    const T = async s => { const e = await pg.$(`#frame [data-p="${s}"]`); if (e) await e.tap(); await sleep(260); };
    const small = {};
    const take = async lb => { const r = await TAP(pg); if (r.length) small[lb] = r; };
    await take('menu'); await T('solo'); await take('setup'); await T('set:opp:3'); await T('set:sealed:0'); await T('cat:history'); await T('go'); await sleep(900);
    await toLot(pg, 0); await sleep(1300); await take('open bid');
    const fitOf = () => pg.evaluate(() => { const S = document.querySelector('#frame .dr-in').getBoundingClientRect(), c = document.querySelector('#frame .dr-ctl').getBoundingClientRect(), cw = document.querySelector('#frame .dr-cw').getBoundingClientRect(); return c.bottom <= S.bottom + 1 && c.top >= cw.bottom - 1; });
    const fitOpen = await fitOf();
    const mb = await pg.$('#frame [data-a="menu"]'); if (mb) { await mb.tap(); await sleep(300); }
    await T('quit'); await sleep(500); await T('solo'); await T('set:sealed:1'); await T('go'); await sleep(900);
    await toLot(pg, -1); await sleep(1300); await take('sealed bid');
    const fit = fitOpen && await fitOf();
    must(!Object.keys(small).length && fit, 'landscape phone 844x390 in fullscreen: menu, setup and the open and sealed bid buttons are at least 44x44 px and the controls fit under the card: ' + JSON.stringify(small) + ' fit ' + fit);
    must(!ls.errs.length, 'no page errors in landscape fullscreen: ' + ls.errs.slice(0, 3).join(' | '));
    await ls.close();
  } catch (e) { must(false, 'landscape fullscreen crash: ' + String(e && e.stack || e).slice(0, 400)); }
  const ctlOver = pg => pg.evaluate(() => { const bad = []; document.querySelectorAll('#frame .dr-ctl .dr-b').forEach(b => { const br = b.getBoundingClientRect(); if (!br.width) return; const r = document.createRange(), kb = b.querySelector('kbd'), parts = [...b.childNodes].filter(n => n !== kb); if (!parts.length) return; r.setStartBefore(parts[0]); r.setEndAfter(parts[parts.length - 1]); const tr = r.getBoundingClientRect(), k = kb && kb.getBoundingClientRect(); const out = tr.left < br.left - 1 || tr.right > br.right + 1 || tr.top < br.top - 1 || tr.bottom > br.bottom + 1; const hit = k && k.width && [...r.getClientRects()].some(q => q.width && Math.min(q.right, k.right) - Math.max(q.left, k.left) > 6 && Math.min(q.bottom, k.bottom) - Math.max(q.top, k.top) > 4); if (out || hit) bad.push(b.dataset.a + (out ? ' spills' : '') + (hit ? ' under its key' : '')); }); return bad; });
  for (const [w, h, mob] of [[1366, 768, false], [390, 844, true]]) {
    try {
      const cx = await lib.open(html, ID, { viewport: { width: w, height: h }, mobile: mob });
      const pg = cx.page;
      await cx.start(); await sleep(700);
      const T = async s => { const e = await pg.$(`#frame [data-p="${s}"]`); if (e) { if (mob) await e.tap(); else await e.click(); } await sleep(260); };
      const over = [];
      for (const sealed of [1, 0]) {
        await T('solo'); await T('set:opp:1'); await T('set:tm:10'); await T('set:sealed:' + sealed); await T('cat:zoo'); await T('go'); await sleep(900);
        await pg.evaluate(() => { const k = document.querySelector('#frame .g-root')._dr; for (let i = 0; i < 80 && !(k.eng.st.lot && k.eng.st.ph === 'bid' && (k.eng.st.o.sealed ? k.eng.st.lot.inn[0] : k.eng.st.lot.turn === 0)); i++) k.eng.step(250); }); await sleep(1200);
        for (const l2 of ['en', 'fr', 'es', 'de', 'it', 'pt']) {
          await pg.evaluate(l => gpI18n.set(l), l2); await sleep(350);
          (await ctlOver(pg)).forEach(x => over.push((sealed ? 'sealed ' : 'open ') + l2 + ': ' + x));
        }
        await pg.evaluate(() => gpI18n.set('en')); await sleep(300);
        const mb = await pg.$('#frame [data-a="menu"]'); if (mb) { if (mob) await mb.tap(); else await mb.click(); await sleep(300); }
        await T('quit'); await sleep(500);
      }
      must(!over.length, w + 'x' + h + ': every bid button label (open and sealed bidding, six languages) stays inside its button and clear of its key hint: ' + JSON.stringify(over));
      must(!cx.errs.length, 'no page errors in the bid label check at ' + w + 'x' + h + ': ' + cx.errs.slice(0, 3).join(' | '));
      await cx.close();
    } catch (e) { must(false, 'bid label check crash at ' + w + 'x' + h + ': ' + String(e && e.stack || e).slice(0, 400)); }
  }
  console.log(out.map(x => 'ok   ' + x).join('\n'));
  console.log(fail.length ? fail.length + ' FAILED' : 'ALL ' + out.length + ' PASSED');
  process.exit(fail.length ? 1 : 0);
})();
