const lib = require('../lib.js');
const { execSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execSync('docker exec -i ' + DBC + ' psql -U postgres -d postgres -At -c ' + JSON.stringify(q), { encoding: 'utf8' }).trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BUDGET = { pageKB: 507, pageJS: 1390, pageCSS: 360, poll20s: 12, leakNodes: 60, ringMs: 1000, leakListeners: 1, playerKB: 1660, playerReqs: 136, visitorKB: 690, visitorReqs: 22, visitorCovers: 0, againKB: 48, longest: 1310, blocking: 1490, frame: 34 };
const INIT = () => {
  try { localStorage.setItem('gameplay:seen', '999'); } catch (e) {}
  if (window.__pf) return;
  const P = window.__pf = { lt: [] };
  try { new PerformanceObserver(l => l.getEntries().forEach(e => P.lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true }); } catch (e) {}
};
async function cold(b, st, ready) {
  const v = await lib.visitor(b, Object.assign({ init: INIT }, st ? { storageState: st } : {}));
  const cdp = await v.page.context().newCDPSession(v.page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const R = new Map();
  let last = Date.now(), open = 0;
  cdp.on('Network.requestWillBeSent', e => { if (!R.has(e.requestId)) { R.set(e.requestId, { url: e.request.url, type: e.type, bytes: 0, got: 0, done: false }); open++; last = Date.now(); } });
  cdp.on('Network.dataReceived', e => { const r = R.get(e.requestId); if (r) r.got += e.encodedDataLength || 0; });
  const end = (e, ok) => { const r = R.get(e.requestId); if (r && !r.done) { r.done = true; r.bytes = ok ? e.encodedDataLength : r.got; open--; last = Date.now(); } };
  cdp.on('Network.loadingFinished', e => end(e, true));
  cdp.on('Network.loadingFailed', e => end(e, false));
  await v.page.goto(lib.BASE);
  await v.page.waitForFunction(ready, null, { timeout: 120000 });
  const t0 = Date.now();
  while (Date.now() - t0 < 60000 && !(open <= 0 && Date.now() - last > 3000)) await sleep(250);
  await sleep(500);
  const lt = await v.page.evaluate(() => window.__pf.lt);
  const all = [...R.values()].filter(r => !/^data:|^blob:/.test(r.url));
  const doc = all.find(r => r.type === 'Document');
  const out = { reqs: all.length, kb: Math.round(all.reduce((s, r) => s + r.bytes, 0) / 1024), pageKB: doc ? Math.round(doc.bytes / 1024) : 0, againKB: doc ? Math.round(all.filter(r => r !== doc && r.url.split('#')[0] === doc.url.split('#')[0]).reduce((s, r) => s + r.bytes, 0) / 1024) : 0, covers: all.filter(r => /\/gameplay\/[0-9a-f]{20}\.bin$/.test(r.url)).length, longest: lt.reduce((m, x) => Math.max(m, x[1]), 0), blocking: lt.reduce((s, x) => s + Math.max(0, x[1] - 50), 0) };
  await v.close();
  return out;
}
const ACN = () => { const A = window.AudioContext; if (!A || window.__acn) return; window.__acn = { n: 0 }; const W = function (...a) { window.__acn.n++; return new A(...a); }; W.prototype = A.prototype; window.AudioContext = W; window.webkitAudioContext = W; };
async function frames(b, idb) {
  const v = await lib.player(b, 'ann', { init: ACN });
  try {
    const ida = sql("select id from public.profiles where username = 'ann_player'");
    await v.page.evaluate(() => { if (window.Ameplay && Ameplay.debug) Ameplay.debug.close(); });
    await sleep(1500);
    await v.page.evaluate(() => { const q = document.querySelector('#q'); q.value = 'slither'; q.dispatchEvent(new Event('input', { bubbles: true })); });
    await sleep(800);
    await v.page.click('#grid a.card[data-id="slither"]');
    await v.page.waitForSelector('#frame .g-root', { timeout: 60000 });
    await sleep(2500);
    await v.startGame();
    await sleep(2500);
    await v.page.evaluate(() => { const P = window.__pfr = { fr: [], lt: [], on: true }; let l = performance.now(); const f = t => { P.fr.push([t, t - l]); l = t; if (P.on) requestAnimationFrame(f); }; requestAnimationFrame(f); try { new PerformanceObserver(x => x.getEntries().forEach(e => P.lt.push([e.startTime, e.duration]))).observe({ type: 'longtask' }); } catch (e) {} });
    await sleep(5000);
    const s = await v.page.evaluate(() => { window.__pfr.ac = window.__acn ? window.__acn.n : 0; return performance.now(); });
    await lib.api.rpc('chat_send', { p_kind: 'dm', p_id: ida, p_type: 'text', p_body: 'perf check ' + Date.now().toString(36) }, idb);
    await sleep(5000);
    return await v.page.evaluate(s => { const P = window.__pfr; P.on = false; const a = P.fr.filter(x => x[0] >= s).map(x => x[1]), c = P.fr.filter(x => x[0] < s && x[0] >= s - 5000).map(x => x[1]).slice(3); return { n: a.length, max: Math.round(Math.max(0, ...a)), slow: a.filter(x => x > 34).length, slowBefore: c.filter(x => x > 34).length, maxBefore: Math.round(Math.max(0, ...c)), task: Math.round(P.lt.filter(x => x[0] >= s).reduce((m, x) => Math.max(m, x[1]), 0)), audio: (window.__acn ? window.__acn.n : 0) - P.ac, game: !!document.querySelector('#frame .gm-slither') }; }, s);
  } finally { await v.close(); }
}
const pageCode = p => p.evaluate(() => ({ js: Math.round([...document.scripts].reduce((s, x) => s + (x.src ? 0 : x.text.length), 0) / 1024), css: Math.round([...document.querySelectorAll('style')].reduce((s, x) => s + x.textContent.length, 0) / 1024), staff: !!document.getElementById('adcss') }));
async function dash(v) {
  await v.page.goto(new URL('#/admin', lib.BASE).href);
  await v.page.waitForSelector('#adt tbody tr[data-uid]', { timeout: 60000 });
  const o = await pageCode(v.page);
  o.diag = await v.page.evaluate(() => !!document.querySelector('#adtabs [data-adtab="diag"]'));
  await v.page.click('#adtabs [data-adtab="stats"]');
  o.stats = await v.page.waitForFunction(() => { const s = document.querySelector('#stov'); return !!s && s.children.length > 0; }, null, { timeout: 60000, polling: 250 }).then(() => true, () => false);
  await v.page.click('#adstats [data-stsub="data"]').catch(() => {});
  o.data = await v.page.waitForFunction(() => !!document.querySelector('#sdv .sd-card'), null, { timeout: 90000, polling: 250 }).then(() => true, () => false);
  return o;
}
async function staff(b) {
  const r = {};
  const pv = await lib.player(b, 'ann');
  try { await sleep(5000); r.player = await pageCode(pv.page); } finally { await pv.close(); }
  const ov = await lib.player(b, 'owner');
  try { r.owner = await dash(ov); } finally { await ov.close(); }
  const cv = await lib.player(b, 'cat');
  try {
    await sleep(3000);
    r.before = await pageCode(cv.page);
    sql("update public.profiles set role = 'admin' where username = 'cat_player'");
    await cv.page.evaluate(() => { Ameplay.debug.open('snake'); });
    await cv.page.waitForFunction(() => !!document.querySelector('[data-adgo]:not([hidden])'), null, { timeout: 30000, polling: 250 });
    await cv.page.evaluate(() => { Ameplay.debug.close(); });
    await sleep(1000);
    r.promoted = await dash(cv);
  } finally { sql("update public.profiles set role = 'user' where username = 'cat_player'"); await cv.close(); }
  return r;
}
async function polling(b) {
  const v = await lib.player(b, 'owner');
  try {
    const calls = [];
    v.page.on('request', r => { const m = /\/rpc\/(admin_live|admin_online)\b/.exec(r.url()); if (m && r.method() === 'POST') calls.push([Date.now(), m[1]]); });
    await v.page.goto(new URL('#/admin', lib.BASE).href);
    await v.page.waitForSelector('#adt tbody tr[data-uid]', { timeout: 60000 });
    await sleep(3000);
    let t = Date.now();
    await sleep(20000);
    const open = calls.filter(c => c[0] >= t).length;
    await v.page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(1500);
    t = Date.now();
    await sleep(12000);
    const hidden = calls.filter(c => c[0] >= t).length;
    t = Date.now();
    await v.page.evaluate(() => { delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(1500);
    return { open, hidden, back: calls.filter(c => c[0] >= t).map(c => c[1]) };
  } finally { await v.close(); }
}
async function onDemand(b) {
  sql("delete from private.rate_hits where action in ('call', 'call_to')");
  const v = await lib.player(b, 'bob');
  try {
    const p = v.page, B = sql("select id from public.profiles where username = 'bob_player'");
    await sleep(5000);
    const idle = await p.evaluate(() => ({ calls: !!document.getElementById('clcss'), chat: !!document.getElementById('cxcss') }));
    const s = await lib.api.login(lib.USERS.ann[0], lib.USERS.ann[1]);
    const t0 = Date.now();
    const live = await lib.api.rpc('call_start', { p_kind: 'dm', p_id: B, p_video: false, p_sid: 'abc123def' }, s.access_token);
    const rang = await p.waitForFunction(() => { const e = document.querySelector('#clin'); return !!e && !e.hidden && /\S/.test(e.innerText); }, null, { timeout: 20000, polling: 20 }).then(() => true, () => false);
    const ringMs = Date.now() - t0;
    const callCode = await p.waitForFunction(() => !!document.getElementById('clcss'), null, { timeout: 10000 }).then(() => true, () => false);
    await lib.api.rpc('call_leave', { p_id: live.id }, s.access_token).catch(() => {});
    await p.waitForFunction(() => { const e = document.querySelector('#clin'); return !e || e.hidden; }, null, { timeout: 15000 }).catch(() => {});
    await p.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); });
    const chatCode = await p.waitForFunction(() => !!document.getElementById('cxcss'), null, { timeout: 10000 }).then(() => true, () => false);
    return { idle, rang, ringMs, callCode, chatCode };
  } finally { await v.close(); }
}
async function leak(b) {
  const v = await lib.player(b, 'ann');
  try {
    const p = v.page, cdp = await p.context().newCDPSession(p);
    const cycle = async n => { for (let k = 0; k < n; k++) for (const id of ['chimp-test', '2048']) { await p.evaluate(x => Ameplay.debug.open(x), id); await sleep(3000); await p.evaluate(() => Ameplay.debug.close()); await sleep(1000); } };
    const snap = async () => { await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); await sleep(500); await cdp.send('HeapProfiler.collectGarbage'); const d = await cdp.send('Memory.getDOMCounters'); return { nodes: d.nodes, listeners: d.jsEventListeners }; };
    await sleep(2000);
    await cycle(2);
    const a = await snap();
    await cycle(6);
    const c = await snap();
    return { nodes: c.nodes - a.nodes, listeners: c.listeners - a.listeners, before: a, after: c };
  } finally { await v.close(); }
}
(async () => {
  const b = await lib.launch();
  let fails = 0;
  const check = (name, bad, info) => { console.log((bad ? 'FAIL ' : 'PASS ') + name + (bad ? ': ' + bad : '') + '\n     ' + JSON.stringify(info)); if (bad) fails++; };
  const ONLY = (process.env.ONLY || '').split(',').filter(Boolean), run = k => !ONLY.length || ONLY.includes(k);
  try {
    if (run('staff')) {
    const sf = await staff(b);
    const dbad = (who, d) => !d.staff ? 'the staff code did not load for ' + who : !d.diag ? 'the Diagnostics tab is missing for ' + who : !d.stats ? 'the stats tab did not draw for ' + who : !d.data ? 'the Data view did not draw for ' + who : null;
    check('admin and statistics code: only for staff, loaded for the owner and for a player promoted during the session', sf.player.js > BUDGET.pageJS ? 'player page script ' + sf.player.js + ' KB > ' + BUDGET.pageJS : sf.player.css > BUDGET.pageCSS ? 'player page styles ' + sf.player.css + ' KB > ' + BUDGET.pageCSS : sf.player.staff || sf.before.staff ? 'the staff code loaded for a player' : dbad('the owner', sf.owner) || dbad('the promoted player', sf.promoted), sf);
    }
    if (run('poll')) {
    const pl = await polling(b);
    check('admin dashboard polls about every 5 s, pauses while the tab is hidden and refreshes at once when it comes back', pl.open > BUDGET.poll20s ? pl.open + ' live calls in 20 s > ' + BUDGET.poll20s : pl.hidden > 0 ? pl.hidden + ' live calls while the tab was hidden' : !pl.back.includes('admin_live') ? 'no refresh when the tab came back' : null, pl);
    }
    if (run('demand')) {
    const od = await onDemand(b), pc = await (async () => { const v = await lib.player(b, 'ann'); try { await sleep(3000); return await pageCode(v.page); } finally { await v.close(); } })();
    check('call and rarely used chat code load on demand: not in the page at start, the incoming ring still instant', pc.js > BUDGET.pageJS ? 'player page script ' + pc.js + ' KB > ' + BUDGET.pageJS : pc.css > BUDGET.pageCSS ? 'player page styles ' + pc.css + ' KB > ' + BUDGET.pageCSS : od.idle.calls || od.idle.chat ? 'call or chat code loaded before it was needed' : !od.rang ? 'the incoming call did not ring' : od.ringMs > BUDGET.ringMs ? 'the ring took ' + od.ringMs + ' ms > ' + BUDGET.ringMs : !od.callCode ? 'the call code did not load after the ring' : !od.chatCode ? 'the chat code did not load when the chat opened' : null, Object.assign({ page: pc }, od));
    }
    if (run('leak')) {
    const lbad = x => x.listeners > BUDGET.leakListeners ? x.listeners + ' event listeners left behind after 12 game opens' : x.nodes > BUDGET.leakNodes ? x.nodes + ' page nodes left behind after 12 game opens' : null;
    let lk = await leak(b);
    if (lbad(lk)) { console.log('     retry: ' + JSON.stringify(lk)); lk = await leak(b); }
    check('opening and closing games leaves no page elements or listeners behind', lbad(lk), lk);
    }
    if (run('load')) {
    const pv = await lib.player(b, 'ann'), st = await pv.ctx.storageState();
    await pv.close();
    const p = await cold(b, st, () => { const ims = [...document.querySelectorAll('#grid .card .art img')].slice(0, 8); return !!(window.Ameplay && Ameplay.account && Ameplay.account.signedIn) && ims.length === 8 && ims.every(i => i.complete && i.naturalWidth > 0 && !i.dataset.cv); });
    check('signed-in player, first visit at CPU 4x: page size, bytes and requests, the page downloaded once', p.againKB > BUDGET.againKB ? 'the page was downloaded again (' + p.againKB + ' KB more)' : p.pageKB > BUDGET.pageKB ? 'page ' + p.pageKB + ' KB > ' + BUDGET.pageKB : p.kb > BUDGET.playerKB ? p.kb + ' KB > ' + BUDGET.playerKB : p.reqs > BUDGET.playerReqs ? p.reqs + ' requests > ' + BUDGET.playerReqs : null, p);
    check('signed-in player, first visit at CPU 4x: start-up long tasks', p.longest > BUDGET.longest ? 'longest task ' + p.longest + ' ms > ' + BUDGET.longest : p.blocking > BUDGET.blocking ? 'blocking ' + p.blocking + ' ms > ' + BUDGET.blocking : null, { longest: p.longest, blocking: p.blocking });
    const vz = await cold(b, null, () => { const f = document.querySelector('#auupform'); return !!f && f.getBoundingClientRect().width > 0; });
    check('new visitor, sign-up screen: bytes, requests, no covers behind the form, the page downloaded once', vz.againKB > BUDGET.againKB ? 'the page was downloaded again (' + vz.againKB + ' KB more)' : vz.covers > BUDGET.visitorCovers ? vz.covers + ' cover files downloaded behind the sign-up form' : vz.kb > BUDGET.visitorKB ? vz.kb + ' KB > ' + BUDGET.visitorKB : vz.reqs > BUDGET.visitorReqs ? vz.reqs + ' requests > ' + BUDGET.visitorReqs : null, vz);
    const tok = (await lib.api.login(lib.USERS.bob[0], lib.USERS.bob[1])).access_token;
    let f = await frames(b, tok);
    const fbad = x => !x.game ? 'slither did not run' : x.n < 30 ? 'too few frames recorded (' + x.n + ')' : x.audio > 0 ? 'a sound context was created while the game was running' : x.task >= 50 ? 'a ' + x.task + ' ms task ran after the message' : x.slow > x.slowBefore * 1.5 + 2 ? x.slow + ' frame(s) over ' + BUDGET.frame + ' ms after the message (' + x.slowBefore + ' in the same time before), longest ' + x.max + ' ms' : null;
    if (fbad(f)) { console.log('     retry: ' + JSON.stringify(f)); f = await frames(b, tok); }
    check('running game keeps its frames while a chat message arrives', fbad(f), f);
    }
  } catch (e) { console.log('FAIL ' + (e && e.stack || e)); fails++; }
  finally { await b.close(); }
  console.log(fails ? fails + ' failing' : 'all passing');
  process.exit(fails ? 1 : 0);
})();
