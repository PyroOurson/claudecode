const lib = require('../lib.js');
const fs = require('fs'), path = require('path');
const { execSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execSync('docker exec -i ' + DBC + ' psql -U postgres -d postgres -At -F "|" -c ' + JSON.stringify(q), { encoding: 'utf8' }).trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms, step = 250) => { const t0 = Date.now(); for (;;) { const r = await fn().catch(() => null); if (r) return r; if (Date.now() - t0 > ms) return null; await sleep(step); } };
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';
const FAKE = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--auto-select-desktop-capture-source=Entire screen', '--autoplay-policy=no-user-gesture-required'];
const res = [];
let fails = 0;
const ok = (name, c, why) => { res.push((c ? 'PASS ' : 'FAIL ') + name + (c ? '' : ': ' + why)); if (!c) fails++; console.log(res[res.length - 1]); return !!c; };
const want = k => !ONLY.length || ONLY.includes(k);
const step = async (name, fn) => { const n = res.length; try { await fn(); } catch (e) { if (res.length === n) ok(name, false, 'stopped: ' + String(e && e.message || e).split(String.fromCharCode(10))[0].slice(0, 160)); } };
const id = u => sql("select id from public.profiles where username = '" + u + "'");
const unlimit = () => sql("delete from private.rate_hits where action in ('call', 'call_to', 'call_h')");
const quiet = () => { sql("update private.call_people set state = case when state = 'ringing' then 'missed' else 'left' end, left_at = now() where state in ('ringing', 'in')"); sql("update private.calls set ended_at = now() where ended_at is null"); };
const stats = v => v.page.evaluate(() => Ameplay.calls.stats());
const active = v => v.page.evaluate(() => Ameplay.calls.active());
const live = (v, n) => until(async () => { const s = await stats(v); return s && s.state === 'live' && s.peers.filter(p => p.up).length >= (n || 1) ? s : null; }, 40000);
const ended = v => until(async () => !(await active(v)), 15000);
const ringing = v => v.page.evaluate(() => { const e = document.querySelector('#clin'); return !!e && !e.hidden; });
const accept = async v => { await until(() => ringing(v), 25000); return v.page.evaluate(() => { const b = document.querySelector('#clin [data-cl="acc"]'); if (!b) return false; b.click(); return true; }); };
const call = async (from, to, uid, video) => { unlimit(); await from.page.evaluate(([u, vd]) => Ameplay.calls.start({ kind: 'dm', id: u }, { video: vd }), [uid, video !== false]); await accept(to); return !!(await live(from)) && !!(await live(to)); };
const hang = async v => { await v.page.evaluate(() => Ameplay.calls.hangup()).catch(() => {}); await ended(v); await sleep(2200); };
const fresh = v => v.page.evaluate(() => { localStorage.removeItem('gameplay:callwin'); localStorage.removeItem('gameplay:callbar'); });
const win = v => v.page.evaluate(() => { const w = document.querySelector('#clw'); if (!w || w.hidden) return null; const r = w.getBoundingClientRect(), d = document.documentElement; return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), vw: d.clientWidth, vh: d.clientHeight }; });
const bub = v => v.page.evaluate(() => { const w = document.querySelector('#clbar'); if (!w || w.hidden) return null; const r = w.getBoundingClientRect(), d = document.documentElement; return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), vw: d.clientWidth, vh: d.clientHeight }; });
const moving = (v, s) => v.page.evaluate(s => { const e = document.querySelector(s); return !!e && e.getAnimations().some(a => (a.pending || a.playState === 'running') && !(a.effect && a.effect.getComputedTiming().iterations === Infinity)); }, s);
const steady = async (v, s, fn, ms) => { let a = null; const t0 = Date.now(); for (;;) { const r = await fn(), b = JSON.stringify(r); if (a === b && !(await moving(v, s))) return r; if (Date.now() - t0 > (ms || 4000)) return r; a = b; await sleep(100); } };
const winS = v => steady(v, '#clw', () => win(v)), bubS = v => steady(v, '#clbar', () => bub(v));
const mid = (v, sel) => v.page.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
const near = (a, b, t) => Math.abs(a - b) <= (t || 1);
const dflt = r => !r || r.w === Math.min(980, r.vw - 32) && r.h === Math.min(680, r.vh - 100) && r.x === Math.round(8 + (r.vw - 16 - r.w) / 2) && r.y === Math.round(8 + (r.vh - 16 - r.h) / 2);
const inside = r => !!r && r.x >= 0 && r.y >= 0 && r.x + r.w <= r.vw && r.y + r.h <= r.vh;
const lay = v => v.page.evaluate(() => { const s = document.querySelector('#clw .cl-stage'); return s ? s.dataset.lay : ''; });
const click = (v, sel) => v.page.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.click(); return true; }, sel);
const shot = async (v, name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await v.page.screenshot({ path: path.join(SHOTS, name + '.png') }).catch(() => {}); };
const redraw = v => v.page.evaluate(() => { const b = document.querySelector('#clw [data-cl="mic"]'); if (b) { b.click(); b.click(); } });
async function drag(v, from, dx, dy, steps) {
  if (!from) return false;
  const p = v.page, n = steps || 16;
  await p.mouse.move(from.x, from.y); await p.mouse.down();
  const vs = p.viewportSize() || { width: 1366, height: 768 }, cx = x => Math.max(1, Math.min(vs.width - 2, x)), cy = y => Math.max(1, Math.min(vs.height - 2, y));
  for (let i = 1; i <= n; i++) await p.mouse.move(cx(from.x + dx * i / n), cy(from.y + dy * i / n));
  await p.mouse.up(); await sleep(250);
  return true;
}
const cutFree = v => v.page.evaluate(() => {
  const w = document.querySelector('#clw'), W = w.getBoundingClientRect(), out = [];
  [...w.querySelectorAll('.cl-hd button, .cl-ctl > button')].filter(b => !b.hidden && b.offsetWidth).forEach(b => { const r = b.getBoundingClientRect(); if (r.left < W.left - 0.5 || r.right > W.right + 0.5 || r.top < W.top - 0.5 || r.bottom > W.bottom + 0.5) out.push(b.dataset.cl || b.dataset.cw); });
  const bs = [...w.querySelectorAll('.cl-ctl > button')].filter(b => !b.hidden && b.offsetWidth).map(b => b.getBoundingClientRect());
  for (let i = 1; i < bs.length; i++) if (bs[i].left < bs[i - 1].right - 0.5) out.push('overlap' + i);
  const t = w.querySelector('.cl-ht').getBoundingClientRect();
  if (t.width < 60) out.push('title ' + Math.round(t.width));
  return out;
});
const touch = async (v, pts) => { const c = v.cdp || (v.cdp = await v.ctx.newCDPSession(v.page)); await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: pts[0][0], y: pts[0][1] }] }); for (const q of pts.slice(1)) { await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: q[0], y: q[1] }] }); await sleep(16); } await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(500); };
const speakAs = (v, name) => v.page.evaluate(n => {
  if (!window.__cwLvl) { const R = RTCRtpReceiver.prototype, g = R.getSynchronizationSources; R.getSynchronizationSources = function () { const t = this.track; return t && window.__cwSpk && t.id === window.__cwSpk ? [{ timestamp: Date.now(), audioLevel: 0.4, source: 1 }] : g.call(this); }; window.__cwLvl = 1; }
  window.__cwSpk = '';
  if (!n) return true;
  const t = [...document.querySelectorAll('#clw .cl-t[data-sid]')].find(x => (x.querySelector('.cl-tn b') || {}).textContent === n);
  const a = t && document.getElementById('cla-' + t.dataset.sid + '-0'), tr = a && a.srcObject && a.srcObject.getAudioTracks()[0];
  window.__cwSpk = tr ? tr.id : '';
  return !!tr;
}, name);

(async () => {
  const b = await lib.launch({ args: FAKE });
  let fatal = null;
  try {
    const A = id('ann_player'), B = id('bob_player'), Cc = id('cat_player');
    quiet(); unlimit();
    sql("update public.chat_groups set deleted_at = now() where deleted_at is null and created_by = '" + A + "' and name ~ '^Win [0-9a-z]+$'");
    sql("delete from private.call_prefs where user_id in ('" + A + "','" + B + "','" + Cc + "')");
    const t0 = sql("select now()");
    const ann = await lib.player(b, 'ann'), bob = await lib.player(b, 'bob');
    const errs = [];
    const watch = v => v.page.on('pageerror', e => errs.push(v.who + ': ' + String(e && e.message || e).slice(0, 200)));
    [ann, bob].forEach(watch);
    await fresh(ann); await fresh(bob);
    await until(async () => sql("select count(*) from private.presence_now where user_id in ('" + A + "','" + B + "') and at > '" + t0 + "'") === '2', 30000, 1000);
    await sleep(3000);

    if (want('A')) {
      let r0, r1, r2, r3, r4, r5, cut1, ov, cut2, mn, r6, tiles, wide, tall, r7, before, mx, d1, hp, r8, inHd, k0, k1, k2, names, tabs, b0, b1, s0, s1, s2, cdp, m0, g0, hm, N, tStart, dur, m1, T, dt, p50, p95, g1, lay1, ld, sd, tf, ch, top, fsr, hasDoc, vp, last;
      await step('A0 video call up between two players', async () => {
        ok('A0 video call up between two players', await call(ann, bob, B), 'no call');
      });
      await step('A1 dragging the header moves the window with the pointer', async () => {
        await sleep(800);
        r0 = await winS(ann);
        await drag(ann, await mid(ann, '#clw .cl-ht'), -120, -20);
        r1 = await win(ann);
        ok('A1 dragging the header moves the window with the pointer', r0 && r1 && near(r1.x, r0.x - 120) && near(r1.y, r0.y - 20) && r1.w === r0.w, JSON.stringify({ r0, r1 }));
      });
      await step('A2 the window never leaves the page (stops 8 px from the edges)', async () => {
        await drag(ann, await mid(ann, '#clw .cl-ht'), -3000, -3000);
        r2 = await win(ann);
        ok('A2 the window never leaves the page (stops 8 px from the edges)', r2 && r2.x === 8 && r2.y === 8 && inside(r2), JSON.stringify(r2));
      });
      await step('A3 dropped 10 px short of the bottom-right corner it snaps flush into the corner', async () => {
        await drag(ann, await mid(ann, '#clw .cl-ht'), r2.vw - 8 - r2.w - 8 - 11, r2.vh - 8 - r2.h - 8 - 10);
        r3 = await win(ann);
        ok('A3 dropped 10 px short of the bottom-right corner it snaps flush into the corner', r3 && r3.x + r3.w === r3.vw - 8 && r3.y + r3.h === r3.vh - 8, JSON.stringify(r3));
      });
      await step('A4 dragging the left edge resizes the window and keeps the right edge', async () => {
        await drag(ann, await mid(ann, '#clw .cw-rz[data-rz="w"]'), -60, 0);
        r4 = await win(ann);
        ok('A4 dragging the left edge resizes the window and keeps the right edge', r4 && near(r4.w, r3.w + 60) && r4.x + r4.w === r3.x + r3.w, JSON.stringify({ r3, r4 }));
      });
      await step('A5 resizing stops at the minimum size (360 x 300) and keeps the window in the page', async () => {
        await drag(ann, await mid(ann, '#clw .cw-rz[data-rz="nw"]'), 3000, 3000);
        r5 = await win(ann);
        ok('A5 resizing stops at the minimum size (360 x 300) and keeps the window in the page', r5 && r5.w === 360 && r5.h === 300 && inside(r5) && r5.x + r5.w === r5.vw - 8, JSON.stringify(r5));
      });
      await step('A6 at the minimum size no control is cut, overlapped or pushed out, and the name still shows', async () => {
        cut1 = await cutFree(ann);
        ok('A6 at the minimum size no control is cut, overlapped or pushed out, and the name still shows', r5 && r5.w === 360 && r5.h === 300 && !cut1.length, cut1.join(','));
      });
      await step('A7 toolbar buttons added later go into the More menu when they do not fit (mic, camera, hang up stay)', async () => {
        await shot(ann, 'A-min');
        await ann.page.evaluate(() => { const e = document.querySelector('#clw .cl-ctl [data-cl="end"]'); ['zq1', 'zq2', 'zq3'].forEach((k, i) => e.insertAdjacentHTML('beforebegin', `<button class="cl-b" type="button" data-cl="${k}" aria-label="Extra button ${i + 1}"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/></svg></button>`)); });
        await redraw(ann); await sleep(300);
        ov = await ann.page.evaluate(() => ({ bar: [...document.querySelectorAll('#clw .cl-ctl > .cl-b')].filter(b => !b.hidden).map(b => b.dataset.cl || b.dataset.cw), menu: [...document.querySelectorAll('#clw .cl-ctl .cw-mn .cl-b')].map(b => b.dataset.cl || b.dataset.cw) }));
        cut2 = await cutFree(ann);
        ok('A7 toolbar buttons added later go into the More menu when they do not fit (mic, camera, hang up stay)', ov.menu.includes('zq3') && ov.bar.includes('mic') && ov.bar.includes('cam') && ov.bar.includes('end') && ov.bar.includes('more') && !cut2.length, JSON.stringify(ov) + ' ' + cut2.join(','));
      });
      await step('A8 the More menu opens inside the window, focused, each item with its name', async () => {
        await click(ann, '#clw [data-cw="more"]'); await sleep(300);
        mn = await ann.page.evaluate(() => { const m = document.querySelector('#clw .cw-mn'), w = document.querySelector('#clw').getBoundingClientRect(), r = m.getBoundingClientRect(); return { open: !m.hidden, inside: r.top >= w.top && r.bottom <= w.bottom && r.left >= w.left && r.right <= w.right, labels: [...m.querySelectorAll('.cl-b')].filter(b => !b.hidden).map(b => getComputedStyle(b, '::after').content), focus: m.contains(document.activeElement) }; });
        ok('A8 the More menu opens inside the window, focused, each item with its name', mn.open && mn.inside && mn.focus && mn.labels.length >= 4 && mn.labels.every(l => l && l.length > 3 && l !== 'none'), JSON.stringify(mn));
      });
      await step('A9 Escape closes the menu and leaves the call window open', async () => {
        await shot(ann, 'A-menu');
        await ann.page.keyboard.press('Escape'); await sleep(250);
        ok('A9 Escape closes the menu and leaves the call window open', await ann.page.evaluate(() => document.querySelector('#clw .cw-mn').hidden && !document.querySelector('#clw').hidden) && (await active(ann)).state === 'live', 'menu or window state wrong');
      });
      await step('A10 resizing grows up to the page and no further', async () => {
        await ann.page.evaluate(() => document.querySelectorAll('#clw [data-cl^="zq"]').forEach(b => b.remove()));
        await redraw(ann);
        await drag(ann, await mid(ann, '#clw .cw-rz[data-rz="nw"]'), -3000, -3000);
        r6 = await win(ann);
        ok('A10 resizing grows up to the page and no further', r6 && r6.x === 8 && r6.y === 8 && r6.w === r6.vw - 16 && r6.h === r6.vh - 16, JSON.stringify(r6));
      });
      await step('A11 grid view: in a wide window the two people sit side by side in 16:9 tiles', async () => {
        await click(ann, '#clw [data-cw="lay"]'); await sleep(400);
        tiles = () => ann.page.evaluate(() => [...document.querySelectorAll('#clw .cl-grid .cl-t')].filter(t => t.offsetWidth).map(t => { const r = t.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }));
        wide = await tiles();
        ok('A11 grid view: in a wide window the two people sit side by side in 16:9 tiles', await lay(ann) === 'grid' && wide.length === 2 && near(wide[0].y, wide[1].y) && wide.every(t => near(t.w / t.h, 16 / 9, 0.03)), JSON.stringify(wide));
      });
      await step('A12 in a narrow tall window the grid re-flows to one column, tiles still 16:9', async () => {
        await drag(ann, await mid(ann, '#clw .cw-rz[data-rz="e"]'), -3000, 0);
        tall = await tiles(), r7 = await win(ann);
        ok('A12 in a narrow tall window the grid re-flows to one column, tiles still 16:9', tall.length === 2 && tall[1].y >= tall[0].y + tall[0].h - 1 && tall.every(t => near(t.w / t.h, 16 / 9, 0.03) && t.w <= r7.w), JSON.stringify(tall));
      });
      await step('A13 Maximise fills the page', async () => {
        await shot(ann, 'A-tall');
        await drag(ann, await mid(ann, '#clw .cw-rz[data-rz="e"]'), 500, 0);
        await drag(ann, await mid(ann, '#clw .cw-rz[data-rz="s"]'), 0, -250);
        before = await winS(ann);
        await click(ann, '#clw [data-cw="max"]');
        mx = await winS(ann);
        ok('A13 Maximise fills the page', mx && mx.x === 0 && mx.y === 0 && mx.w === mx.vw && mx.h === mx.vh && await ann.page.evaluate(() => document.querySelector('#clw [data-cw="max"]').getAttribute('aria-label') === 'Restore the call size'), JSON.stringify(mx));
      });
      await step('A14 Restore brings back the same size and place', async () => {
        await click(ann, '#clw [data-cw="max"]');
        const rs = await winS(ann);
        ok('A14 Restore brings back the same size and place', !!mx && mx.w === mx.vw && mx.h === mx.vh && JSON.stringify(rs) === JSON.stringify(before), JSON.stringify([before, rs]));
      });
      await step('A15 double-clicking the header maximises and restores', async () => {
        await ann.page.dblclick('#clw .cl-ht');
        d1 = await winS(ann);
        await ann.page.dblclick('#clw .cl-ht');
        const rs = await winS(ann);
        ok('A15 double-clicking the header maximises and restores', d1 && d1.w === d1.vw && d1.h === d1.vh && JSON.stringify(rs) === JSON.stringify(before), JSON.stringify([d1, rs]));
      });
      await step('A16 dragging a maximised window restores its size under the pointer', async () => {
        await click(ann, '#clw [data-cw="max"]'); await winS(ann);
        hp = await mid(ann, '#clw .cl-ht');
        await drag(ann, hp, 200, 160);
        r8 = await win(ann), inHd = await ann.page.evaluate(([x, y]) => { const h = document.querySelector('#clw .cl-hd').getBoundingClientRect(); return x >= h.left && x <= h.right && y >= h.top && y <= h.bottom; }, [hp.x + 200, hp.y + 160]);
        ok('A16 dragging a maximised window restores its size under the pointer', r8 && r8.w === before.w && r8.h === before.h && inHd, JSON.stringify({ r8, before, inHd }));
      });
      await step('A17 arrow keys on the focused header move the window (10 px, Shift 50 px)', async () => {
        await ann.page.focus('#clw .cl-ht');
        k0 = await win(ann);
        for (let i = 0; i < 3; i++) await ann.page.keyboard.press('ArrowLeft');
        await ann.page.keyboard.press('Shift+ArrowUp');
        await sleep(200);
        k1 = await win(ann);
        ok('A17 arrow keys on the focused header move the window (10 px, Shift 50 px)', k0 && k1 && k1.x === k0.x - 30 && k1.y === k0.y - 50 && (await active(ann)).state === 'live', JSON.stringify({ k0, k1 }));
      });
      await step('A18 arrow keys on the focused resize handle resize the window', async () => {
        await ann.page.focus('#clw .cw-rz[data-rz="se"]');
        await ann.page.keyboard.press('ArrowLeft'); await ann.page.keyboard.press('ArrowLeft'); await ann.page.keyboard.press('ArrowUp');
        await sleep(200);
        k2 = await win(ann);
        ok('A18 arrow keys on the focused resize handle resize the window', k2 && k2.w === k1.w - 20 && k2.h === k1.h - 10 && k2.x === k1.x && k2.y === k1.y, JSON.stringify({ k1, k2 }));
      });
      await step('A19 every control is labelled and Tab reaches the header, the layout, maximise, pin, More and the resize handle', async () => {
        names = await ann.page.evaluate(() => [...document.querySelectorAll('#clw button, #clbar button, #clw [tabindex="0"]')].filter(b => !(b.getAttribute('aria-label') || b.textContent || '').trim()).map(b => b.outerHTML.slice(0, 80)));
        tabs = [];
        await ann.page.focus('#clw .cl-ht');
        for (let i = 0; i < 30; i++) { tabs.push(await ann.page.evaluate(() => { const a = document.activeElement; return a ? (a.dataset.cl || a.dataset.cw || a.dataset.rz || a.className) : ''; })); await ann.page.keyboard.press('Tab'); }
        ok('A19 every control is labelled and Tab reaches the header, the layout, maximise, pin, More and the resize handle', !names.length && ['cl-ht', 'lay', 'max', 'min', 'pin', 'more', 'end', 'se'].every(k => tabs.includes(k)), JSON.stringify({ names, tabs }));
      });
      await step('A20 Escape never hangs up (window goes to the bubble, call stays live)', async () => {
        await ann.page.focus('#clw .cl-ht');
        for (let i = 0; i < 4; i++) { await ann.page.keyboard.press('Escape'); await sleep(250); }
        ok('A20 Escape never hangs up (window goes to the bubble, call stays live)', (await active(ann)).state === 'live' && !!(await bub(ann)), JSON.stringify(await active(ann)));
      });
      await step('A21 the bubble drags and snaps to the top-right corner', async () => {
        b0 = await bubS(ann);
        await drag(ann, await mid(ann, '#clbar .cl-bt'), b0.vw - 8 - b0.w - b0.x - 12, -(b0.y - 8) + 10, 14);
        b1 = await bubS(ann);
        ok('A21 the bubble drags and snaps to the top-right corner', b1 && b1.x + b1.w === b1.vw - 8 && b1.y === 8 && !!(await bub(ann)), JSON.stringify({ b0, b1 }));
      });
      await step('A22 a drag of the bubble does not open the call, a click does', async () => {
        const shut = !(await win(ann)) && !!b0 && !!b1 && (b1.x !== b0.x || b1.y !== b0.y);
        await click(ann, '#clbar [data-cl="max"]'); await sleep(500);
        ok('A22 a drag of the bubble does not open the call, a click does', shut && !!(await win(ann)), JSON.stringify({ shut, b0, b1 }));
      });
      await step('A23 the bubble comes back where it was left', async () => {
        await click(ann, '#clw [data-cl="min"]');
        const bs = await bubS(ann);
        ok('A23 the bubble comes back where it was left', JSON.stringify(bs) === JSON.stringify(b1), JSON.stringify([b1, bs]));
      });
      await step('A24 after the browser shrinks the window is rescued: fully visible, still in its corner', async () => {
        await click(ann, '#clbar [data-cl="max"]'); await winS(ann);
        await drag(ann, await mid(ann, '#clw .cl-ht'), 3000, 3000);
        s0 = await win(ann);
        await ann.page.setViewportSize({ width: 1024, height: 600 }); await sleep(700);
        s1 = await win(ann);
        ok('A24 after the browser shrinks the window is rescued: fully visible, still in its corner', s1 && inside(s1) && s1.x + s1.w === s1.vw - 8 && s1.y + s1.h === s1.vh - 8, JSON.stringify({ s0, s1 }));
      });
      await step('A25 when the browser grows again the remembered size comes back in the same corner', async () => {
        await ann.page.setViewportSize({ width: 1366, height: 768 }); await sleep(700);
        s2 = await win(ann);
        ok('A25 when the browser grows again the remembered size comes back in the same corner', s0 && s0.x + s0.w === s0.vw - 8 && s0.y + s0.h === s0.vh - 8 && s2 && s2.w === s0.w && s2.h === s0.h && s2.x === s0.x && s2.y === s0.y, JSON.stringify({ s0, s2 }));
      });
      await step('A26 smooth drag with video playing: the window follows by transform, no layout per frame, under 2 ms of script a frame, frames on time', async () => {
        await drag(ann, await mid(ann, '#clw .cl-ht'), -300, -200);
        cdp = await ann.ctx.newCDPSession(ann.page);
        await cdp.send('Performance.enable');
        m0 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
        await ann.page.evaluate(() => { window.__cwT = []; const f = t => { window.__cwT.push(t); if (window.__cwT.length < 2000 && !window.__cwStop) requestAnimationFrame(f); }; window.__cwStop = false; requestAnimationFrame(f); });
        g0 = await win(ann), hm = await mid(ann, '#clw .cl-ht');
        await ann.page.mouse.move(hm.x, hm.y); await ann.page.mouse.down();
        N = 120, tStart = Date.now();
        for (let i = 1; i <= N; i++) { await ann.page.mouse.move(hm.x + 260 * Math.sin(i / N * Math.PI), hm.y + 120 * i / N); }
        await ann.page.mouse.up();
        dur = Date.now() - tStart;
        await ann.page.evaluate(() => { window.__cwStop = true; });
        m1 = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
        T = await ann.page.evaluate(() => window.__cwT), dt = T.slice(1).map((t, i) => t - T[i]).sort((a, b) => a - b);
        p50 = dt[Math.floor(dt.length * 0.5)] || 0, p95 = dt[Math.floor(dt.length * 0.95)] || 0, g1 = await win(ann);
        lay1 = m1.LayoutCount - m0.LayoutCount, ld = Math.round((m1.LayoutDuration - m0.LayoutDuration) * 1000), sd = Math.round((m1.ScriptDuration - m0.ScriptDuration) * 1000);
        tf = await ann.page.evaluate(() => document.querySelector('#clw').style.transform);
        console.log('INFO drag frames: ' + T.length + ' frames in ' + dur + ' ms, frame p50 ' + p50.toFixed(1) + ' ms, p95 ' + p95.toFixed(1) + ' ms, max ' + (dt[dt.length - 1] || 0).toFixed(1) + ' ms, layouts ' + lay1 + ' (' + ld + ' ms), script ' + sd + ' ms, transform ' + tf);
        ok('A26 smooth drag with video playing: the window follows by transform, no layout per frame, under 2 ms of script a frame, frames on time', g1 && near(g1.y, g0.y + 120) && /translate/.test(tf) && lay1 <= 12 && p50 <= 20 && sd / T.length < 2 && T.length >= 20, JSON.stringify({ g0, g1, lay1, p50, p95, sd, n: T.length }));
      });
      await step('A27 the chat button opens the chat beside the call window instead of hiding the call', async () => {
        await cdp.detach().catch(() => {});
        await click(ann, '#clw [data-cl="chat"]'); await sleep(900);
        ch = await ann.page.evaluate(() => { const c = document.querySelector('#chat'), w = document.querySelector('#clw'); if (!c || c.hidden || !w || w.hidden) return { c: !!c && !c.hidden, w: !!w && !w.hidden }; const a = c.getBoundingClientRect(), b = w.getBoundingClientRect(); return { c: true, w: true, overlap: !(b.right <= a.left || b.left >= a.right || b.bottom <= a.top || b.top >= a.bottom) }; });
        ok('A27 the chat button opens the chat beside the call window instead of hiding the call', ch.c && ch.w && ch.overlap === false, JSON.stringify(ch));
      });
      await step('A28 a dialog that needs an answer stays on top of the call window', async () => {
        await shot(ann, 'A-chat');
        if (!(await win(ann))) { await click(ann, '#clbar [data-cl="max"]'); await sleep(500); }
        await click(ann, '#clw [data-cw="max"]'); await sleep(300);
        await ann.page.evaluate(() => { document.querySelector('#sgmodal').hidden = false; });
        await sleep(400);
        top = await ann.page.evaluate(() => { const m = document.querySelector('#sgmodal .mc').getBoundingClientRect(), x = m.left + m.width / 2, y = m.top + m.height / 2, w = document.querySelector('#clw'), r = w.getBoundingClientRect(), e = document.elementFromPoint(x, y); return { under: !w.hidden && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom, modal: !!e && !!e.closest('#sgmodal'), call: !!e && !!e.closest('#clw') }; });
        await shot(ann, 'A-dialog');
        await ann.page.evaluate(() => { document.querySelector('#sgmodal').hidden = true; });
        ok('A28 a dialog that needs an answer stays on top of the call window', top.under && top.modal && !top.call, JSON.stringify(top));
      });
      await step('A29 Full screen puts the call window in real full screen', async () => {
        await click(ann, '#clw [data-cw="max"]'); await sleep(300);
        await click(ann, '#clw [data-cw="more"]'); await sleep(200);
        await ann.page.bringToFront(); await sleep(300);
        await ann.page.click('#clw [data-cw="fs"]'); await sleep(1200);
        fsr = await ann.page.evaluate(() => { const f = document.fullscreenElement, w = document.querySelector('#clw'), r = w.getBoundingClientRect(); return { f: f && f.id, inside: !!f && f.contains(w), w: Math.round(r.width), h: Math.round(r.height), sw: innerWidth, sh: innerHeight }; });
        ok('A29 Full screen puts the call window in real full screen', fsr.f === 'cwfs' && fsr.inside && fsr.w === fsr.sw && fsr.h === fsr.sh && (await active(ann)).state === 'live', JSON.stringify(fsr));
      });
      await step('A30 leaving full screen returns the window and the chat to the page', async () => {
        await click(ann, '#clw [data-cw="max"]'); await sleep(1200);
        ok('A30 leaving full screen returns the window and the chat to the page', !!fsr && fsr.f === 'cwfs' && await ann.page.evaluate(() => !document.fullscreenElement && document.querySelector('#clw').parentNode === document.body && !document.querySelector('#cwfs') && (!document.querySelector('#chat') || document.querySelector('#chat').parentNode === document.body)), 'still in the full-screen box');
      });
      await step('A31 Picture-in-picture opens a call window that stays on top, with live video and mute, camera, back and hang up', async () => {
        hasDoc = await ann.page.evaluate(() => !!window.documentPictureInPicture);
        if (hasDoc) {
          await click(ann, '#clw [data-cw="more"]'); await sleep(200);
          await ann.page.click('#clw [data-cw="pip"]'); await sleep(1500);
          const pip = await ann.page.evaluate(() => { const w = documentPictureInPicture.window; if (!w) return null; const d = w.document; return { tiles: d.querySelectorAll('.cw-pt').length, vids: [...d.querySelectorAll('.cw-pt video')].filter(v => v.videoWidth > 0).length, btns: [...d.querySelectorAll('.cw-pc button')].map(b => b.getAttribute('aria-label')), bub: !!document.querySelector('#clbar') && !document.querySelector('#clbar').hidden }; });
          ok('A31 Picture-in-picture opens a call window that stays on top, with live video and mute, camera, back and hang up', pip && pip.tiles === 2 && pip.vids === 2 && pip.btns.length === 4 && pip.btns.every(Boolean) && pip.bub, JSON.stringify(pip));
          const pp = ann.ctx.pages().find(x => x !== ann.page);
          if (pp && SHOTS) await pp.screenshot({ path: path.join(SHOTS, 'A-pip.png') }).catch(() => {});
          await ann.page.evaluate(() => documentPictureInPicture.window.document.querySelector('[data-cw="pmic"]').click()); await sleep(600);
          const mu = (await stats(ann)).on.m;
          await ann.page.evaluate(() => documentPictureInPicture.window.document.querySelector('[data-cw="pmic"]').click()); await sleep(400);
          ok('A32 mute works from the picture-in-picture window', mu === false && (await stats(ann)).on.m === true, String(mu));
          await ann.page.evaluate(() => documentPictureInPicture.window.document.querySelector('[data-cw="pback"]').click()); await sleep(800);
          ok('A33 "Back to the call" closes picture-in-picture and opens the call window', !!(await win(ann)) && await ann.page.evaluate(() => !documentPictureInPicture.window), 'still in picture-in-picture');
        } else ok('A31 Document Picture-in-Picture available in the test browser', false, 'documentPictureInPicture missing');
      });
      await step('A34 without Document Picture-in-Picture the video picture-in-picture is used, else the bubble', async () => {
        await ann.page.evaluate(() => { Object.defineProperty(window, 'documentPictureInPicture', { value: undefined, configurable: true }); });
        await click(ann, '#clw [data-cw="more"]'); await sleep(200);
        await ann.page.click('#clw [data-cw="pip"]'); await sleep(1500);
        vp = await ann.page.evaluate(() => ({ el: document.pictureInPictureElement ? document.pictureInPictureElement.className : '', w: Ameplay.calls.win() }));
        ok('A34 without Document Picture-in-Picture the video picture-in-picture is used, else the bubble', vp.el === 'cw-pv' && vp.w.pip === 'video' || vp.w.mode === 'mini', JSON.stringify(vp));
      });
      await step('A35 a new call opens the window where it was left', async () => {
        console.log('INFO video picture-in-picture in the test browser: ' + (vp.el ? 'opened' : 'not available, bubble used'));
        await ann.page.evaluate(() => document.pictureInPictureElement && document.exitPictureInPicture()).catch(() => {});
        await sleep(500);
        await click(ann, '#clbar [data-cl="max"]');
        last = await winS(ann);
        await hang(ann); await ended(bob);
        const up = !dflt(last) && await call(ann, bob, B), rs = up ? await winS(ann) : null;
        ok('A35 a new call opens the window where it was left', up && JSON.stringify(rs) === JSON.stringify(last), JSON.stringify([last, rs]));
      });
      await step('A36 after a reload the window still opens where it was left', async () => {
        await hang(ann); await ended(bob);
        await ann.page.reload(); await ann.ready(); await sleep(4000);
        const up = !dflt(last) && await call(ann, bob, B), rs = up ? await winS(ann) : null;
        ok('A36 after a reload the window still opens where it was left', up && JSON.stringify(rs) === JSON.stringify(last), JSON.stringify([last, rs]));
      });
      await hang(ann); await ended(bob);
    }

    if (want('B')) {
      let sa, gid, t1, cat, T, g3, gr, s3, main, strip, pn, sc, nm, gt, sh, sb, who;
      await step('B0 three-person group video call up', async () => {
        await fresh(ann); await fresh(bob);
        sa = await lib.api.login(lib.USERS.ann[0], lib.USERS.ann[1]);
        gid = await lib.api.rpc('chat_group_create', { p_name: 'Win ' + Date.now().toString(36), p_members: [B, Cc] }, sa.access_token);
        t1 = sql("select now()");
        cat = await lib.player(b, 'cat'); watch(cat); await fresh(cat);
        await until(async () => sql("select count(*) from private.presence_now where user_id = '" + Cc + "' and at > '" + t1 + "'") === '1', 30000, 1000);
        await sleep(3000); unlimit();
        await ann.page.evaluate(g => Ameplay.calls.start({ kind: 'group', id: g }, { video: true }), gid);
        await accept(bob); await accept(cat);
        ok('B0 three-person group video call up', !!(await live(ann, 2)) && !!(await live(bob, 2)) && !!(await live(cat, 2)), 'not all connected');
      });
      await step('B1 three people re-flow to the best grid (2 + 1, last row centred, 16:9)', async () => {
        await sleep(1500);
        T = () => ann.page.evaluate(() => [...document.querySelectorAll('#clw .cl-grid .cl-t')].filter(t => t.offsetWidth).map(t => { const r = t.getBoundingClientRect(); return { n: (t.querySelector('.cl-tn b') || {}).textContent, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), main: t.classList.contains('cw-main') }; }));
        g3 = await T(), gr = await ann.page.evaluate(() => { const r = document.querySelector('#clw .cl-grid').getBoundingClientRect(); return { x: r.left, w: r.width }; });
        ok('B1 three people re-flow to the best grid (2 + 1, last row centred, 16:9)', await lay(ann) === 'grid' && g3.length === 3 && near(g3[0].y, g3[1].y) && g3[2].y > g3[0].y && near(g3[2].x + g3[2].w / 2, gr.x + gr.w / 2, 2) && g3.every(t => near(t.w / t.h, 16 / 9, 0.03)), JSON.stringify(g3));
      });
      await step('B2 one click switches to speaker view: the person speaking is large, the others in a strip below', async () => {
        await shot(ann, 'B-grid');
        await speakAs(ann, 'cat_player'); await sleep(1500);
        await click(ann, '#clw [data-cw="lay"]'); await sleep(800);
        s3 = await T(), main = s3.find(t => t.main), strip = s3.filter(t => !t.main);
        ok('B2 one click switches to speaker view: the person speaking is large, the others in a strip below', await lay(ann) === 'spk' && main && main.n === 'cat_player' && strip.length === 2 && strip.every(t => t.y > main.y + main.h - 1 && t.w < main.w / 2 && near(t.w / t.h, 16 / 9, 0.03)), JSON.stringify(s3));
      });
      await step('B3 when someone else talks, speaker view follows them', async () => {
        await shot(ann, 'B-speaker');
        await speakAs(ann, 'bob_player'); await sleep(2600);
        ok('B3 when someone else talks, speaker view follows them', (await T()).find(t => t.main).n === 'bob_player', JSON.stringify(await T()));
      });
      await step('B4 the pin button pins a person to the big area', async () => {
        await speakAs(ann, ''); await sleep(400);
        await ann.page.evaluate(() => { const t = [...document.querySelectorAll('#clw .cl-t')].find(x => x.classList.contains('me')); t.querySelector('[data-cw="pin"]').click(); });
        await sleep(500);
        pn = await ann.page.evaluate(() => { const t = document.querySelector('#clw .cl-t.me'); return { main: t.classList.contains('cw-main'), pressed: t.querySelector('[data-cw="pin"]').getAttribute('aria-pressed'), label: t.querySelector('[data-cw="pin"]').getAttribute('aria-label') }; });
        ok('B4 the pin button pins a person to the big area', pn.main && pn.pressed === 'true' && /^Unpin/.test(pn.label), JSON.stringify(pn));
      });
      await step('B5 a pinned person stays large while someone else talks', async () => {
        await speakAs(ann, 'cat_player'); await sleep(2600);
        ok('B5 a pinned person stays large while someone else talks', (await T()).find(t => t.main).n === 'You', JSON.stringify(await T()));
      });
      await step('B6 clicking a person in the strip makes them the large one', async () => {
        await speakAs(ann, '');
        sc = await mid(ann, '#clw .cl-t:not(.cw-main):not(.me)');
        await ann.page.mouse.click(sc.x, sc.y); await sleep(500);
        nm = (await T()).find(t => t.main);
        ok('B6 clicking a person in the strip makes them the large one', nm && nm.n !== 'You', JSON.stringify(await T()));
      });
      await step('B7 double-clicking the large tile goes back to the grid', async () => {
        await ann.page.dblclick('#clw .cl-t.cw-main .cl-tn'); await sleep(500);
        ok('B7 double-clicking the large tile goes back to the grid', await lay(ann) === 'grid' && !(await T()).some(t => t.main), await lay(ann));
      });
      await step('B8 double-clicking a tile in the grid enlarges it without selecting text', async () => {
        gt = await mid(ann, '#clw .cl-t:not(.me)');
        await ann.page.mouse.dblclick(gt.x, gt.y); await sleep(500);
        const sel = await ann.page.evaluate(() => String(getSelection()));
        ok('B8 double-clicking a tile in the grid enlarges it without selecting text', await lay(ann) === 'spk' && !!(await T()).find(t => t.main && t.n !== 'You') && !sel, await lay(ann) + ' ' + JSON.stringify(sel));
      });
      await step('B9 a shared screen always takes the big area with people in a strip, even with someone pinned', async () => {
        const pinned = await ann.page.evaluate(() => !!Ameplay.calls.win().pin && !!document.querySelector('#clw .cl-t.cw-pinned'));
        await click(bob, '#clw [data-cl="scr"]');
        sh = await until(async () => await lay(ann) === 'share' && await ann.page.evaluate(() => { const v = document.querySelector('#clw .cl-big video'); return !!v && v.videoWidth > 0; }), 15000);
        sb = await ann.page.evaluate(() => { const g = document.querySelector('#clw .cl-big').getBoundingClientRect(), t = [...document.querySelectorAll('#clw .cl-grid .cl-t')].filter(x => x.offsetWidth).map(x => x.getBoundingClientRect()); return { big: g.width * g.height, tiles: t.length, below: t.every(r => r.top >= g.bottom - 1), small: t.every(r => r.width * r.height < g.width * g.height / 4) }; });
        ok('B9 a shared screen always takes the big area with people in a strip, even with someone pinned', pinned && sh && sb.tiles === 3 && sb.below && sb.small, JSON.stringify(sb));
      });
      await step('B10 Hide self view removes your own tile and the rest re-flows', async () => {
        await shot(ann, 'B-share');
        await click(bob, '#clw [data-cl="scr"]');
        await until(async () => await lay(ann) !== 'share', 10000);
        await click(ann, '#clw [data-cw="more"]'); await sleep(200);
        await click(ann, '#clw [data-cw="self"]'); await sleep(500);
        ok('B10 Hide self view removes your own tile and the rest re-flows', !(await T()).some(t => t.n === 'You') && (await T()).length === 2, JSON.stringify(await T()));
      });
      await step('B11 at the smallest size the raise-hand and people buttons sit in More and the people panel opens inside the window', async () => {
        await click(ann, '#clw [data-cw="more"]'); await sleep(200);
        await click(ann, '#clw [data-cw="self"]'); await sleep(300);
        await drag(ann, await mid(ann, '#clw .cw-rz[data-rz="se"]'), -3000, -3000); await sleep(300);
        const m = await ann.page.evaluate(() => [...document.querySelectorAll('#clw .cw-mn .cl-b')].map(b => b.dataset.cl || b.dataset.cw));
        await click(ann, '#clw [data-cw="more"]'); await sleep(200);
        await shot(ann, 'B-menu-small');
        await click(ann, '#clw .cw-mn [data-cl="xpp"]'); await sleep(600);
        const pp = await ann.page.evaluate(() => { const p = document.querySelector('#clw .cl-pp'), w = document.querySelector('#clw').getBoundingClientRect(); if (!p || p.hidden) return null; const r = p.getBoundingClientRect(); return { rows: p.querySelectorAll('.cl-pr').length, inside: r.left >= w.left - 0.5 && r.right <= w.right + 0.5 && r.top >= w.top - 0.5 && r.bottom <= w.bottom + 0.5, h: Math.round(r.height), menu: !document.querySelector('#clw .cw-mn').hidden }; });
        await shot(ann, 'B-people-small');
        await ann.page.keyboard.press('Escape'); await sleep(300);
        const closed = await ann.page.evaluate(() => { const p = document.querySelector('#clw .cl-pp'); return (!p || p.hidden) && !document.querySelector('#clw').hidden; });
        ok('B11 at the smallest size the raise-hand and people buttons sit in More and the people panel opens inside the window', m.includes('xhand') && m.includes('xpp') && pp && pp.rows === 3 && pp.inside && pp.h >= 120 && !pp.menu && closed && (await active(ann)).state === 'live', JSON.stringify({ m, pp, closed }));
      });
      await step('B12 the minimised bubble shows who is speaking, with mute and hang up', async () => {
        await click(ann, '#clw [data-cl="min"]'); await sleep(400);
        await speakAs(ann, 'bob_player');
        who = await until(() => ann.page.evaluate(() => { const b = document.querySelector('#clbar'); return b && b.classList.contains('cw-talk') && getComputedStyle(b.querySelector('.cw-who')).display !== 'none' ? b.querySelector('.cw-who span').textContent : ''; }), 6000);
        ok('B12 the minimised bubble shows who is speaking, with mute and hang up', who === 'bob_player' && await ann.page.evaluate(() => !!document.querySelector('#clbar [data-cl="mic"]').offsetWidth && !!document.querySelector('#clbar [data-cl="end"]').offsetWidth), String(who));
      });
      await shot(ann, 'B-bubble');
      await speakAs(ann, '');
      await hang(ann); await hang(bob); await hang(cat);
      await cat.close();
    }

    if (want('C')) {
      let g1, opened, f1, f2, rg;
      await step('C0 voice call up', async () => {
        await fresh(ann); unlimit();
        ok('C0 voice call up', await call(bob, ann, A, false), 'no call');
      });
      await step('C1 opening a game collapses the call to the bubble, away from the game controls', async () => {
        await sleep(800);
        await ann.page.evaluate(() => Ameplay.debug.open('2048')); await ann.page.waitForSelector('#frame .g-root', { timeout: 60000 }).catch(() => {}); await sleep(2000);
        g1 = await ann.page.evaluate(() => { const b = document.querySelector('#clbar'), w = document.querySelector('#clw'); if (!b || b.hidden) return { bub: false, win: !!w && !w.hidden }; const r = b.getBoundingClientRect(), hit = [...document.querySelectorAll('#gamebox button, #gamebox a, #gamebox [role="button"]')].filter(x => x.offsetWidth && x.getClientRects().length).filter(x => { const q = x.getBoundingClientRect(); return !(q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom); }).map(x => x.textContent.trim().slice(0, 20) || x.getAttribute('aria-label')); return { bub: true, win: !!w && !w.hidden, hit }; });
        ok('C1 opening a game collapses the call to the bubble, away from the game controls', g1.bub && !g1.win && !g1.hit.length && (await active(ann)).state === 'live', JSON.stringify(g1));
      });
      await step('C2 leaving the game brings the call window back', async () => {
        await shot(ann, 'C-game');
        await ann.page.evaluate(() => Ameplay.debug.close()); await sleep(1500);
        ok('C2 leaving the game brings the call window back', !!g1 && g1.bub && !g1.win && !!(await win(ann)), 'window not back');
      });
      await step('C3 in game full screen the call is a bubble inside the full-screen game, not over the exit button', async () => {
        await ann.page.evaluate(() => Ameplay.debug.open('2048')); await sleep(2500);
        await click(ann, '#clbar [data-cl="max"]'); await sleep(500);
        opened = !!(await win(ann));
        await ann.page.click('#gamebox [data-fs]').catch(() => ann.page.evaluate(() => document.querySelector('#gamebox [data-fs]').click()));
        await until(() => ann.page.evaluate(() => !!document.fullscreenElement || document.body.classList.contains('fs-on')), 8000); await sleep(1200);
        f1 = await ann.page.evaluate(() => { const h = document.fullscreenElement || document.querySelector('#gamebox.pfs'), b = document.querySelector('#clbar'), w = document.querySelector('#clw'), x = document.querySelector('#gamebox .fs-x'); if (!h || !b || b.hidden) return { h: !!h, bub: false, win: !!w && !w.hidden }; const r = b.getBoundingClientRect(), q = x.getBoundingClientRect(); return { h: true, bub: h.contains(b), win: !w.hidden, fsx: !(q.right <= r.left || q.left >= r.right || q.bottom <= r.top || q.top >= r.bottom), in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
        ok('C3 in game full screen the call is a bubble inside the full-screen game, not over the exit button', opened && f1.h && f1.bub && !f1.win && !f1.fsx && f1.in, JSON.stringify(f1));
      });
      await step('C4 the call window can be opened inside the full-screen game and stays on screen', async () => {
        await shot(ann, 'C-fullscreen');
        await click(ann, '#clbar [data-cl="max"]'); await sleep(500);
        f2 = await ann.page.evaluate(() => { const h = document.fullscreenElement || document.querySelector('#gamebox.pfs'), w = document.querySelector('#clw'); const r = w.getBoundingClientRect(); return { inFs: !!h && h.contains(w), vis: !w.hidden, in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
        ok('C4 the call window can be opened inside the full-screen game and stays on screen', !!f1 && f1.bub && !f1.win && f2.inFs && f2.vis && f2.in, JSON.stringify(f2));
      });
      await step('C5 an incoming call card in full screen is fully on screen', async () => {
        await hang(ann); await ended(bob);
        unlimit();
        await bob.page.evaluate(u => Ameplay.calls.start({ kind: 'dm', id: u }, { video: true }), A);
        rg = await until(() => ann.page.evaluate(() => { const e = document.querySelector('#clin'); if (!e || e.hidden || e.getAnimations().some(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity)) return null; const r = e.getBoundingClientRect(), h = document.fullscreenElement; return { in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, fs: !!h && h.contains(e) }; }), 20000);
        ok('C5 an incoming call card in full screen is fully on screen', rg && rg.in && rg.fs, JSON.stringify(rg));
      });
      await ann.page.evaluate(() => { const b = document.querySelector('#clin [data-cl="dec"]'); if (b) b.click(); });
      await ended(bob);
      await ann.page.evaluate(() => document.fullscreenElement && document.exitFullscreen()).catch(() => {});
      await sleep(600);
      await ann.page.evaluate(() => Ameplay.debug.close()).catch(() => {});
      await sleep(1000);
    }

    if (want('D')) {
      let ph, cat, rc, sh0, small, sm, hd, pts, pb, bm, q, pb2, sm2, ls, lc, rl;
      await step('D0 phone: the ring card is on screen and the call connects', async () => {
        await ann.close();
        ph = await lib.player(b, 'ann', { viewport: { width: 390, height: 844 }, mobile: true }); watch(ph); await fresh(ph);
        cat = await lib.player(b, 'cat'); watch(cat);
        await sleep(4000); unlimit();
        await cat.page.evaluate(u => Ameplay.calls.start({ kind: 'dm', id: u }, { video: true }), A);
        rc = await until(() => ph.page.evaluate(() => { const e = document.querySelector('#clin'); if (!e || e.hidden || e.getAnimations().some(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity)) return null; const r = e.getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }), 25000);
        await accept(ph);
        ok('D0 phone: the ring card is on screen and the call connects', rc && !!(await live(ph)) && !!(await live(cat)), String(rc));
      });
      await step('D1 phone: the call is a full-screen sheet', async () => {
        await sleep(1000);
        sh0 = await winS(ph);
        ok('D1 phone: the call is a full-screen sheet', sh0 && sh0.x === 0 && sh0.y === 0 && sh0.w === sh0.vw && sh0.h === sh0.vh && (await ph.page.evaluate(() => Ameplay.calls.win().mode)) === 'sheet', JSON.stringify(sh0));
      });
      await step('D2 phone: every control is at least 44 px', async () => {
        small = () => ph.page.evaluate(() => [...document.querySelectorAll('#clw button, #clbar button')].filter(b => b.offsetWidth && !b.closest('.cw-mn')).filter(b => { const r = b.getBoundingClientRect(); return r.width < 44 || r.height < 44; }).map(b => (b.dataset.cl || b.dataset.cw) + ' ' + Math.round(b.getBoundingClientRect().width)));
        sm = await small();
        ok('D2 phone: every control is at least 44 px', !sm.length, sm.join(','));
      });
      await step('D3 phone: swiping the sheet down turns the call into a bubble, call still live', async () => {
        await shot(ph, 'D-sheet');
        hd = await mid(ph, '#clw .cl-ht'), pts = [];
        for (let i = 0; i <= 18; i++) pts.push([hd.x, hd.y + i * 22]);
        await touch(ph, pts); await sleep(600);
        pb = await bubS(ph);
        ok('D3 phone: swiping the sheet down turns the call into a bubble, call still live', pb && inside(pb) && (await active(ph)).state === 'live' && !(await win(ph)), JSON.stringify(pb));
      });
      await step('D4 phone: the bubble drags with a finger and settles against the nearest side', async () => {
        bm = await mid(ph, '#clbar .cl-bt'), q = [];
        for (let i = 0; i <= 14; i++) q.push([bm.x - i * 4, bm.y + i * 26]);
        await touch(ph, q); await sleep(500);
        pb2 = await bubS(ph);
        ok('D4 phone: the bubble drags with a finger and settles against the nearest side', pb2 && pb2.y > pb.y + 200 && (pb2.x === 8 || pb2.x + pb2.w === pb2.vw - 8) && (await active(ph)).state === 'live', JSON.stringify({ pb, pb2 }));
      });
      await step('D5 phone: bubble controls are at least 44 px', async () => {
        await shot(ph, 'D-bubble');
        sm2 = await small();
        ok('D5 phone: bubble controls are at least 44 px', !sm2.length, sm2.join(','));
      });
      await step('D6 phone landscape: full-screen sheet with the controls in a side rail, all on screen, 44 px, none overlapping', async () => {
        await ph.page.evaluate(() => document.querySelector('#clbar [data-cl="max"]').click()); await sleep(600);
        await ph.page.setViewportSize({ width: 844, height: 390 }); await sleep(900);
        ls = await winS(ph), lc = await ph.page.evaluate(() => { const bs = [...document.querySelectorAll('#clw .cl-hd button, #clw .cl-ctl > button')].filter(b => b.offsetWidth).map(b => { const r = b.getBoundingClientRect(); return { k: b.dataset.cl || b.dataset.cw, l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }); const bad = bs.filter(r => r.l < 0 || r.t < 0 || r.r > innerWidth || r.b > innerHeight || r.w < 44 || r.h < 44).map(r => r.k); for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) { const a = bs[i], c = bs[j]; if (!(a.r <= c.l || c.r <= a.l || a.b <= c.t || c.b <= a.t)) bad.push(a.k + '/' + c.k); } const st = document.querySelector('#clw .cl-stage').getBoundingClientRect(); return { bad, land: document.querySelector('#clw').classList.contains('cw-land'), stage: Math.round(st.height) }; });
        ok('D6 phone landscape: full-screen sheet with the controls in a side rail, all on screen, 44 px, none overlapping', ls && ls.w === ls.vw && ls.h === ls.vh && lc.land && !lc.bad.length && lc.stage > 250, JSON.stringify({ ls, lc }));
      });
      await step('D7 phone landscape: the incoming call card fits on screen', async () => {
        await shot(ph, 'D-landscape');
        await hang(ph); await ended(cat);
        unlimit();
        await cat.page.evaluate(u => Ameplay.calls.start({ kind: 'dm', id: u }, { video: true }), A);
        rl = await until(() => ph.page.evaluate(() => { const e = document.querySelector('#clin'); if (!e || e.hidden || e.getAnimations().some(a => a.playState === 'running' && a.effect.getTiming().iterations !== Infinity)) return null; const r = e.getBoundingClientRect(); return { in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, b: Math.round(r.bottom), h: innerHeight }; }), 25000);
        ok('D7 phone landscape: the incoming call card fits on screen', rl && rl.in, JSON.stringify(rl));
      });
      await shot(ph, 'D-ring-landscape');
      await ph.page.evaluate(() => { const b = document.querySelector('#clin [data-cl="dec"]'); if (b) b.click(); });
      await ended(cat);
      await ph.close(); await cat.close();
    }

    if (want('L')) {
      const a4 = await lib.player(b, 'ann'), b4 = await lib.player(b, 'bob');
      watch(a4); watch(b4); await fresh(a4);
      await sleep(3000);
      await step('L1 the call microphone button has its own translation, separate from muting a chat', async () => {
        ok('L0 call up for the language check', await call(a4, b4, B), 'no call');
        const lab = async l => { await a4.page.evaluate(x => gpI18n.set(x), l); await sleep(1500); await redraw(a4); await sleep(400); return a4.page.evaluate(() => { const m = document.querySelector('#clw [data-cl="mic"]'); return { mic: m && m.getAttribute('aria-label'), chat: gpI18n.t('Mute') }; }); };
        const en = await lab('en'), fr = await lab('fr'), de = await lab('de');
        await a4.page.evaluate(() => gpI18n.set('en')); await sleep(800);
        ok('L1 the call microphone button has its own translation, separate from muting a chat', en.mic === 'Mute' && fr.mic === 'Couper le micro' && fr.chat === 'Mettre en sourdine' && de.mic === 'Mikrofon ausschalten' && de.chat === 'Stummschalten', JSON.stringify({ en, fr, de }));
        await hang(a4); await ended(b4);
      });
      await a4.close(); await b4.close();
    }

    if (want('S') && SHOTS) {
      const a2 = await lib.player(b, 'ann'), c2 = await lib.player(b, 'cat');
      watch(a2); watch(c2); await fresh(a2);
      await sleep(3000);
      for (const [th, lg] of [['light', 'de'], ['dark', 'de'], ['light', 'fr'], ['dark', 'fr']]) {
        await a2.page.evaluate(([t, l]) => { document.documentElement.setAttribute('data-theme', t); gpI18n.set(l); }, [th, lg]);
        await sleep(500);
        ok('S ' + th + ' ' + lg + ' call up', await call(a2, c2, Cc), 'no call');
        await sleep(1000);
        await shot(a2, 'S-' + th + '-' + lg + '-float');
        await click(a2, '#clw [data-cw="more"]'); await sleep(300);
        await shot(a2, 'S-' + th + '-' + lg + '-menu');
        await a2.page.keyboard.press('Escape');
        await click(a2, '#clw [data-cw="lay"]'); await sleep(400);
        await drag(a2, await mid(a2, '#clw .cw-rz[data-rz="se"]'), -3000, -3000);
        await shot(a2, 'S-' + th + '-' + lg + '-min');
        await click(a2, '#clw [data-cl="min"]'); await sleep(500);
        await shot(a2, 'S-' + th + '-' + lg + '-bubble');
        await hang(a2); await ended(c2);
        await fresh(a2);
      }
      await a2.page.evaluate(() => { document.documentElement.removeAttribute('data-theme'); gpI18n.set('en'); });
      ok('S sizes call up', await call(a2, c2, Cc), 'no call');
      for (const [w, h] of [[1920, 1080], [1024, 768], [1366, 768]]) {
        await a2.page.setViewportSize({ width: w, height: h }); await sleep(900);
        const r = await winS(a2), cut = await cutFree(a2);
        ok('S ' + w + 'x' + h + ' window on screen, nothing cut', inside(r) && !cut.length, JSON.stringify(r) + ' ' + cut.join(','));
        await shot(a2, 'S-size-' + w + 'x' + h);
      }
      await hang(a2); await ended(c2);
      await a2.close(); await c2.close();
    }

    if (errs.length) ok('Z no page errors', false, errs.slice(0, 3).join(' | ')); else ok('Z no page errors', true);
  } catch (e) { fatal = e; console.log('FAIL callwin: ' + String(e && e.stack || e).split('\n').slice(0, 4).join(' ')); }
  await b.close().catch(() => {});
  console.log(fails || fatal ? 'FAIL callwin: ' + fails + ' failed' : 'PASS callwin: all ' + res.length + ' checks');
  process.exit(fails || fatal ? 1 : 0);
})();
