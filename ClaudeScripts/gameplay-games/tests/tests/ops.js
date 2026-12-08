const lib = require('../lib.js');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atqc', q]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const SHOTS = process.env.SHOTS || '';
const res = [];
const ok = (name, cond, note) => { res.push([name, !!cond, note || '']); console.log((cond ? 'PASS ' : 'FAIL ') + name + (note ? ': ' + note : '')); };
const bucket = (n, dk) => { const s = n + ':' + dk; let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h % 100; };
const dkWith = (n, want) => { for (let i = 0; ; i++) { const k = 'opsTestDevice' + String(i).padStart(6, '0'); if (want(bucket(n, k))) return k; } };
const setDk = k => `try { localStorage.setItem('gameplay:reset', '4'); localStorage.setItem('gameplay:dk', '${k}'); } catch (e) {}`;
async function rpcAs(who, name, body) {
  const t = await lib.api.login(lib.USERS[who][0], lib.USERS[who][1]);
  try { return { ok: true, v: await lib.api.rpc(name, body, t.access_token) }; } catch (e) { return { ok: false, e: e.message }; }
}
async function adminSite(o) {
  await o.page.goto(new URL('#/admin', lib.BASE).href);
  await o.page.waitForSelector('[data-adtab="site"]', { timeout: 60000 });
  await o.page.click('[data-adtab="site"]');
  await o.page.waitForSelector('#ftc [data-k="ft:help"]', { timeout: 30000 });
  await o.page.waitForFunction(() => !document.querySelector('#ftc .ft-r.is-busy'), null, { timeout: 30000 });
}
const probe = p => p.evaluate(() => { let el = document.getElementById('opsprobe'); if (!el) { el = document.createElement('div'); el.id = 'opsprobe'; el.dataset.gpf = 'help'; el.textContent = 'probe'; document.body.append(el); } return getComputedStyle(el).display !== 'none'; });
const featState = p => p.evaluate(async () => ({ on: Ameplay.debug.ops.on('help'), shown: getComputedStyle(document.getElementById('opsprobe')).display !== 'none', calls: (window.__opsCalls || []).slice(), server: await Ameplay.debug.ops.check('help').catch(e => 'err ' + e.message) }));

async function features(b) {
  sql("update public.site_flags set features = features - 'help' where id = 1");
  const owner = await lib.player(b, 'owner');
  const ann = await lib.player(b, 'ann');
  const vis = await lib.visitor(b); await vis.goto('', 800); await vis.consent();
  for (const v of [ann, vis, owner]) { await probe(v.page); await v.page.evaluate(() => { window.__opsCalls = []; Ameplay.debug.ops.feat('help', on => window.__opsCalls.push(on)); }); }
  const s0 = await featState(ann.page);
  ok('F1 a switch nobody set is on for players, in the page and on the server', s0.on === true && s0.shown && s0.server === true, JSON.stringify(s0));
  await adminSite(owner);
  const card = await owner.page.evaluate(() => { const c = document.querySelector('#ftc'); return { text: c.innerText.replace(/\s+/g, ' '), rows: c.querySelectorAll('.ft-r').length, pressed: [...c.querySelectorAll('[data-k="ft:help"] [aria-pressed="true"]')].map(x => x.dataset.ftm) }; });
  ok('F2 Admin > Site lists the feature switches with their state', /Feature switches/.test(card.text) && card.rows >= 15 && card.pressed.join() === 'on' && /Not set yet: on for everyone/.test(card.text), card.rows + ' rows, help pressed ' + card.pressed);
  const t0 = Date.now();
  await owner.page.click('#ftc [data-k="ft:help"] [data-ftm="staff"]');
  await owner.page.waitForFunction(() => { const b = document.querySelector('#ftc [data-k="ft:help"] [data-ftm="staff"]'); return b && b.getAttribute('aria-pressed') === 'true' && !document.querySelector('#ftc .ft-r.is-busy'); }, null, { timeout: 20000 });
  let t1 = 0;
  try { await ann.page.waitForFunction(() => getComputedStyle(document.getElementById('opsprobe')).display === 'none', null, { timeout: 25000 }); t1 = Date.now() - t0; } catch (e) { t1 = -1; }
  const sa = await featState(ann.page), so = await featState(owner.page);
  ok('F3 "Staff only" reaches an open player tab within 20 s and hides the feature there', t1 > 0 && t1 <= 20000 && sa.on === false && !sa.shown && sa.calls.join() === 'true,false', 'after ' + (t1 / 1000).toFixed(1) + ' s, ' + JSON.stringify(sa));
  ok('F4 staff still see a staff-only feature', so.on === true && so.shown && so.server === true, JSON.stringify(so));
  ok('F5 the server refuses a staff-only feature to a player', sa.server === false && (await rpcAs('bob', 'feature_check', { p_name: 'help' })).v === false);
  try { await vis.page.waitForFunction(() => getComputedStyle(document.getElementById('opsprobe')).display === 'none', null, { timeout: 40000 }); } catch (e) {}
  const sv = await featState(vis.page);
  ok('F6 a signed-out visitor follows the switch too', sv.on === false && !sv.shown && sv.server === false, JSON.stringify(sv));
  const lg = sql("select action || '|' || (detail ->> 'name') || '|' || (detail ->> 'from') || '|' || (detail ->> 'to') from public.admin_log where action like 'feature%' order by id desc limit 1");
  ok('F7 each change writes an admin log line', lg === 'feature_staff|help|unset|staff', lg);
  await owner.page.click('[data-adtab="log"]');
  await owner.page.waitForFunction(() => /turned the feature .help. on for staff only/.test((document.querySelector('#alc') || {}).innerText || ''), null, { timeout: 30000 }).then(() => ok('F8 the admin log shows the change in words', true), () => ok('F8 the admin log shows the change in words', false));
  await owner.page.click('[data-adtab="site"]');
  await owner.page.waitForSelector('#ftc [data-k="ft:help"] [data-ftm="share"]', { timeout: 20000 });
  await owner.page.focus('#ftc [data-k="ft:help"] [data-ftm="share"]');
  await owner.page.keyboard.press('Enter');
  await owner.page.waitForSelector('#ftc [data-fts="help"]', { timeout: 20000 });
  await owner.page.waitForFunction(() => !document.querySelector('#ftc .ft-r.is-busy'), null, { timeout: 20000 });
  await owner.page.fill('#ftc [data-fts="help"]', '30');
  await owner.page.keyboard.press('Enter');
  await owner.page.waitForFunction(() => !document.querySelector('#ftc .ft-r.is-busy') && document.querySelector('#ftc [data-fts="help"]').value === '30', null, { timeout: 20000 });
  const sh = sql("select features -> 'help' ->> 'mode', features -> 'help' ->> 'share' from public.site_flags where id = 1");
  ok('F9 "Some players" with a share is set from the keyboard', sh === 'share|30', sh);
  const kin = dkWith('help', x => x < 30), kout = dkWith('help', x => x >= 30);
  const seen = [];
  for (const k of [kin, kout]) {
    const v = await lib.visitor(b, { init: setDk(k) }); await v.goto('', 800); await v.consent(); await probe(v.page);
    const st = await featState(v.page); st.dk = await v.page.evaluate(() => localStorage.getItem('gameplay:dk')) === k; seen.push(st); await v.close();
  }
  ok('F10 a share splits devices the same way in the page and on the server', seen[0].on === true && seen[0].shown && seen[0].server === true && seen[1].on === false && !seen[1].shown && seen[1].server === false && seen[0].dk && seen[1].dk, JSON.stringify(seen));
  const keys = Array.from({ length: 300 }, (_, i) => 'k' + i.toString(36).padStart(4, '0') + 'abcdefghijklmnopq');
  const srv = sql("select string_agg(private.feature_bucket('help', k)::text, ',' order by o) from unnest(array['" + keys.join("','") + "']) with ordinality u(k, o)").split(',').map(Number);
  const js = keys.map(k => bucket('help', k)), inside = js.filter(x => x < 30).length;
  ok('F11 the share hash matches between browser and database for 300 devices, about 30 % inside', srv.every((x, i) => x === js[i]) && inside > 60 && inside < 120, inside + ' of 300 inside');
  await owner.page.click('#ftc [data-k="ft:help"] [data-ftm="off"]');
  await owner.page.waitForFunction(() => !document.querySelector('#ftc .ft-r.is-busy') && document.querySelector('#ftc [data-k="ft:help"] [data-ftm="off"]').getAttribute('aria-pressed') === 'true', null, { timeout: 20000 });
  await sleep(500);
  const off = await featState(owner.page);
  ok('F12 "Off" turns a feature off for staff too', off.on === false && !off.shown && off.server === false, JSON.stringify(off));
  const bad = await rpcAs('ann', 'admin_set_feature', { p_name: 'help', p_mode: 'on', p_share: null });
  const bad2 = await rpcAs('dan', 'admin_set_feature', { p_name: 'Help!', p_mode: 'on', p_share: null });
  const bad3 = await rpcAs('dan', 'admin_set_feature', { p_name: 'help', p_mode: 'maybe', p_share: null });
  const bad4 = await rpcAs('ann', 'admin_features', {});
  ok('F13 only staff can change or read switches, and bad names or modes are refused', !bad.ok && /admins only/i.test(bad.e) && !bad2.ok && /bad switch name/i.test(bad2.e) && !bad3.ok && /bad switch mode/i.test(bad3.e) && !bad4.ok, [bad.e, bad2.e, bad3.e, bad4.e].join(' / '));
  const x = await owner.page.$('#ftc [data-ftx="help"]');
  await x.click(); await x.click();
  await owner.page.waitForFunction(() => !document.querySelector('#ftc [data-ftx="help"]') && !document.querySelector('#ftc .ft-r.is-busy'), null, { timeout: 20000 });
  const gone = sql("select coalesce(features -> 'help' ->> 'mode', 'unset') from public.site_flags where id = 1"), lg2 = sql("select action from public.admin_log where action like 'feature%' order by id desc limit 1");
  try { await ann.page.waitForFunction(() => getComputedStyle(document.getElementById('opsprobe')).display !== 'none', null, { timeout: 40000 }); } catch (e) {}
  const back = await featState(ann.page);
  ok('F14 "Reset" (two clicks) removes the switch: on for everyone again, logged', gone === 'unset' && lg2 === 'feature_drop' && back.on && back.shown, gone + ' ' + lg2 + ' ' + JSON.stringify(back));
  const bad5 = sql("select count(*) from public.admin_log where action like 'feature%' and admin_id is null");
  ok('F15 every log line names the staff member', bad5 === '0', bad5);
  for (const v of [owner, ann, vis]) { const pe = v.log.filter(l => /pageerror/.test(l)); if (pe.length) ok('F16 no page errors (' + (v.who || 'visitor') + ')', false, pe.join(' | ').slice(0, 400)); }
  await owner.close(); await ann.close(); await vis.close();
}

async function featuresLook(b) {
  sql("update public.site_flags set features = features || '{\"help\": {\"mode\": \"share\", \"share\": 25, \"added\": \"2026-12-07\"}, \"today\": {\"mode\": \"staff\", \"share\": 50, \"added\": \"2026-12-07\"}}'::jsonb where id = 1");
  const sizes = [['desk', { width: 1366, height: 768 }, false], ['wide', { width: 1920, height: 1080 }, false], ['phone', { width: 390, height: 844 }, true]];
  for (const [n, vp, mob] of sizes) {
    for (const th of ['light', 'dark']) {
      const o = await lib.player(b, 'owner', { viewport: vp, mobile: mob, init: theme(th) });
      await adminSite(o);
      await o.page.waitForFunction(() => document.documentElement.scrollWidth <= innerWidth + 1, null, { timeout: 3000 }).catch(() => {});
      const m = await o.page.evaluate(() => { const c = document.querySelector('#ftc'); c.scrollIntoView({ block: 'start' }); const bt = [...c.querySelectorAll('.ft-m button')].map(x => x.getBoundingClientRect()); return { over: c.scrollWidth > c.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth + 1, minH: Math.min(...bt.map(r => r.height)), minW: Math.min(...bt.map(r => r.width)), clip: [...c.querySelectorAll('.ft-m button')].some(x => x.scrollWidth > x.clientWidth + 1) }; });
      ok('L1 feature switches fit at ' + n + ' ' + th, !m.over && !m.clip && m.minH >= (mob ? 40 : 30), JSON.stringify(m));
      if (mob && th === 'light') {
        await o.page.tap('#ftc [data-k="ft:today"] [data-ftm="on"]');
        await o.page.waitForFunction(() => document.querySelector('#ftc [data-k="ft:today"] [data-ftm="on"]').getAttribute('aria-pressed') === 'true' && !document.querySelector('#ftc .ft-r.is-busy'), null, { timeout: 20000 }).then(() => ok('L2 a switch changes with a tap on a phone', true), () => ok('L2 a switch changes with a tap on a phone', false));
      }
      if (SHOTS) { await sleep(400); await o.shot(SHOTS, 'ft_' + n + '_' + th); }
      await o.close();
    }
  }
  sql("update public.site_flags set features = features - 'help' - 'today' where id = 1");
}

async function featuresLang(b) {
  const bad = [], seen = [];
  for (const w of [360, 390]) for (const lang of ['fr', 'es', 'de', 'it', 'pt']) {
    const o = await lib.player(b, 'owner', { viewport: { width: w, height: 800 }, mobile: true, lang });
    await adminSite(o);
    await sleep(500);
    const m = await o.page.evaluate(() => { const bt = [...document.querySelectorAll('#ftc [data-k="ft:help"] .ft-m button')].map(x => { const rg = document.createRange(); rg.selectNodeContents(x); const rs = [...rg.getClientRects()], br = x.getBoundingClientRect(); return { t: x.textContent, out: rs.some(q => q.top < br.top - 1 || q.bottom > br.bottom + 1 || q.left < br.left - 1 || q.right > br.right + 1) }; }); const v = document.querySelector('#ftc [data-k="ft:voice"] small'); return { out: bt.filter(x => x.out).map(x => x.t), n: bt.length, area: v ? v.textContent.split(' · ')[1] : null }; });
    const want = { fr: 'Discussions', es: 'Chat', de: 'Chat', it: 'Chat', pt: 'Conversas' }[lang];
    seen.push(w + lang + ':' + m.area);
    if (m.n !== 4 || m.out.length || m.area !== want) bad.push(Object.assign({ w, lang }, m));
    await o.close();
  }
  ok('L7 feature switches in fr, es, de, it, pt at 360 and 390 px: every mode label stays inside its button and the area of the chat switches is the noun (Discussions, Chat, Conversas), not the verb', !bad.length, JSON.stringify(bad.length ? bad : seen));
}

const theme = t => `try { const s = JSON.parse(localStorage.getItem('gameplay:v1') || '{}'); s.prefs = Object.assign(s.prefs || {}, { theme: '${t}' }); localStorage.setItem('gameplay:v1', JSON.stringify(s)); } catch (e) {}`;
const inject = (game, n, sessions, old, anon) => { const pre = 'opstest' + (old ? 'b' : '') + (anon ? 'a' : '') + game.replace(/-/g, ''); sql(`insert into public.analytics_events (session_id, event, game_id, user_id, props) select '${pre}' || (g % ${sessions}), 'error', '${game}', ${anon ? 'null' : `case when g % ${sessions} = 0 then (select id from public.profiles where username = 'ann_player') end`}, jsonb_build_object('where', 'window', 'msg', 'TypeError: cannot read properties of undefined (reading ''x'') ' || g, 'src', 'portal.js', 'line', 42) from generate_series(1, ${n}) g`); if (old) sql(`update public.analytics_events set created_at = now() - interval '61 minutes' - interval '6 days 22 hours' * random() where session_id like '${pre}%'`); };
const cronOff = () => sql("select cron.unschedule(j.jobid) from cron.job j where j.jobname = 'gameplay-ops-alerts'");
const cronOn = () => sql("select cron.schedule('gameplay-ops-alerts', '*/5 * * * *', 'select private.ops_check(false)')");
const alertsClean = () => sql("delete from public.analytics_events where session_id like 'opstest%'; delete from private.ops_alerts; delete from private.ops_state; delete from public.admin_log where action like 'alert%'; update public.site_flags set disabled_games = array(select g from unnest(disabled_games) g where g not in ('minesweeper', '2048', 'pong', 'stack')) where id = 1");

async function alerts(b) {
  alertsClean(); cronOff();
  try {
    inject('minesweeper', 50, 5);
    inject('2048', 20, 1);
    inject('pong', 4000, 6, true);
    inject('pong', 40, 6);
    inject('snake', 60, 6, false, true);
    const ann = await lib.player(b, 'ann');
    await ann.openGame('minesweeper', 1500);
    const owner = await lib.player(b, 'owner');
    const t0 = Date.now();
    await owner.page.goto(new URL('#/admin', lib.BASE).href);
    let shown = true;
    try { await owner.page.waitForSelector('#oal:not([hidden]) .oa-c', { timeout: 30000 }); } catch (e) { shown = false; }
    const card = shown ? await owner.page.evaluate(() => [...document.querySelectorAll('#oal .oa-c')].map(c => c.innerText.replace(/\s+/g, ' '))) : [];
    ok('A1 with the scheduled job off, opening the dashboard runs the check and shows a red alert for the game whose errors jumped', shown && card.length === 1 && /Errors jumped in Minesweeper/.test(card[0]) && /50 errors in the last hour from 5 sessions/.test(card[0]), ((Date.now() - t0) / 1000).toFixed(1) + ' s · ' + JSON.stringify(card));
    ok('A2 no alert for one noisy session (2048), for a game that always has that many errors (Pong), or for a jump made only of signed-out reports (Snake)', card.length === 1 && sql("select count(*) from private.ops_alerts where game_id in ('2048', 'pong', 'snake')") === '0');
    const lg = sql("select coalesce(admin_id::text, 'system') || '|' || (detail ->> 'game') || '|' || (detail ->> 'n') from public.admin_log where action = 'alert_open' order by id desc limit 1");
    ok('A3 the alert writes a log line', lg === 'system|minesweeper|50', lg);
    const badge = await owner.page.evaluate(() => { const m = document.querySelector('#adtabs [data-adtab="stats"] .oa-n'); return m && !m.hidden ? m.textContent : ''; });
    ok('A4 the Stats tab shows the number of alerts', badge === '1', badge);
    await owner.page.click('[data-adtab="stats"]');
    await owner.page.waitForSelector('[data-stsub="gh"]', { timeout: 30000 });
    await owner.page.click('[data-stsub="gh"]');
    await owner.page.waitForSelector('#stmx [data-k="gh:minesweeper"]', { timeout: 60000 });
    const gh = await owner.page.evaluate(() => { const rows = [...document.querySelectorAll('#stmx tbody tr[data-k^="gh:"]')]; return { first: rows[0] && rows[0].dataset.k, n: rows.length, text: rows[0] ? rows[0].innerText.replace(/\s+/g, ' ') : '', pong: (document.querySelector('#stmx [data-k="gh:pong"]') || {}).innerText || '', cron: !!document.querySelector('#stmx .oh-cron'), head: [...document.querySelectorAll('#stmx thead th')].map(t => t.innerText.trim()).join('|') }; });
    ok('A5 Stats > Game health lists the alerted game first, with errors and status', gh.first === 'gh:minesweeper' && /Error alert/.test(gh.text) && /50 errors/.test(gh.text) && /Sessions with errors/i.test(gh.head) && /Likes/i.test(gh.head), JSON.stringify(gh).slice(0, 400));
    ok('A6 the owner is told when the scheduled check is off', gh.cron);
    await owner.page.click('[data-adtab="users"]');
    const t1 = Date.now();
    await owner.page.click('#oal [data-oaoff]');
    await owner.page.waitForFunction(() => !document.querySelector('#oal .oa-c'), null, { timeout: 20000 }).catch(() => {});
    let off = true;
    try { await ann.page.waitForSelector('#frame .sf-off', { timeout: 30000 }); } catch (e) { off = false; }
    const st = sql("select (select 'minesweeper' = any (disabled_games) from public.site_flags where id = 1)::text || '|' || (select close_why from private.ops_alerts where game_id = 'minesweeper') || '|' || (select a.action || ':' || p.username from public.admin_log a join public.profiles p on p.id = a.admin_id where a.action = 'alert_off' order by a.id desc limit 1)");
    ok('A7 one click on "Turn off this game" turns it off for a player who has it open, closes the alert and logs who did it', off && st === 'true|off|alert_off:tester1', ((Date.now() - t1) / 1000).toFixed(1) + ' s · ' + st);
    inject('stack', 30, 4);
    sql("update private.ops_state set checked_at = now() - interval '2 minutes'");
    await owner.page.evaluate(() => { document.querySelector('#adref').click(); });
    const sid = sql("select id from private.ops_alerts where game_id = 'stack' and closed_at is null") || await sleep(3000).then(() => sql("select id from private.ops_alerts where game_id = 'stack' and closed_at is null"));
    const nOpen = sql("select count(*) from private.ops_alerts where closed_at is null");
    await owner.page.waitForSelector('#oal [data-k="oa:' + sid + '"] [data-oax]', { timeout: 30000 });
    await owner.page.focus('#oal [data-k="oa:' + sid + '"] [data-oax]');
    await owner.page.keyboard.press('Enter');
    await owner.page.waitForFunction(() => !document.querySelector('#oal .oa-c'), null, { timeout: 20000 }).catch(() => {});
    const ds = sql("select close_why from private.ops_alerts where game_id = 'stack'") + '|' + sql("select count(*) from public.admin_log where action = 'alert_dismiss'") + '|' + sql("select ('stack' = any (disabled_games))::text from public.site_flags where id = 1");
    ok('A8 a game turned off from an alert does not alert again for the same errors; "Dismiss" (keyboard) closes an alert without turning the game off, and is logged', nOpen === '1' && ds === 'dismissed|1|false', nOpen + ' open · ' + ds);
    const pl = await rpcAs('ann', 'admin_alerts', {}), pl2 = await rpcAs('ann', 'admin_alert_act', { p_id: 1, p_act: 'dismiss' }), pl3 = await rpcAs('ann', 'admin_data', { p_what: 'game_health', p_days: 7 });
    ok('A9 players cannot read or act on alerts or the health table', !pl.ok && !pl2.ok && !pl3.ok && /admins only/i.test(pl.e + pl2.e + pl3.e), [pl.e, pl2.e, pl3.e].join(' / '));
    cronOn();
    const cr = await rpcAs('dan', 'admin_alerts', {});
    ok('A10 with the scheduled job on, the dashboard says so', cr.ok && cr.v.cron === true, JSON.stringify(cr).slice(0, 200));
    await owner.page.evaluate(() => { document.querySelector('#adref').click(); });
    await owner.page.click('[data-adtab="log"]');
    const lt = await owner.page.waitForFunction(() => { const t = (document.querySelector('#alc') || {}).innerText || ''; return /Error alert: errors jumped in a game/.test(t) && /turned off a game after an error alert/.test(t) && /dismissed an error alert/.test(t) ? t : false; }, null, { timeout: 30000 }).then(() => true, () => false);
    ok('A11 the admin log shows the alert lines in words', lt);
    for (const v of [owner, ann]) { const pe = v.log.filter(l => /pageerror/.test(l)); if (pe.length) ok('A12 no page errors (' + v.who + ')', false, pe.join(' | ').slice(0, 400)); }
    await owner.close(); await ann.close();
  } finally { alertsClean(); try { cronOff(); } catch (e) {} cronOn(); }
}

async function alertsLook(b) {
  alertsClean(); cronOff();
  try {
    inject('minesweeper', 60, 6);
    sql("update public.site_flags set disabled_games = array_append(disabled_games, 'pong') where id = 1");
    inject('pong', 5, 2);
    sql("select private.ops_check(true)");
    const sizes = [['desk', { width: 1366, height: 768 }, false], ['wide', { width: 1920, height: 1080 }, false], ['phone', { width: 390, height: 844 }, true]];
    for (const [n, vp, mob] of sizes) {
      for (const th of ['light', 'dark']) {
        const o = await lib.player(b, 'owner', { viewport: vp, mobile: mob, init: theme(th) });
        await o.page.goto(new URL('#/admin', lib.BASE).href);
        await o.page.waitForSelector('#oal:not([hidden]) .oa-c', { timeout: 30000 });
        const m = await o.page.evaluate(() => { const c = document.querySelector('#oal .oa-c'), bt = [...c.querySelectorAll('button')].map(x => x.getBoundingClientRect()); return { over: document.documentElement.scrollWidth > innerWidth + 1 || c.scrollWidth > c.clientWidth + 1, minH: Math.min(...bt.map(r => r.height)), clip: [...c.querySelectorAll('button')].some(x => x.scrollWidth > x.clientWidth + 1) }; });
        ok('L3 alert card fits at ' + n + ' ' + th, !m.over && !m.clip && m.minH >= 39.5, JSON.stringify(m));
        if (SHOTS) await o.shot(SHOTS, 'oa_' + n + '_' + th);
        await o.page.click('[data-adtab="stats"]');
        await o.page.click('[data-stsub="gh"]');
        await o.page.waitForSelector('#stmx [data-k="gh:minesweeper"]', { timeout: 60000 });
        const h = await o.page.evaluate(() => ({ over: document.documentElement.scrollWidth > innerWidth + 1 }));
        ok('L4 game health fits at ' + n + ' ' + th, !h.over, JSON.stringify(h));
        if (SHOTS) { await o.page.evaluate(() => document.querySelector('#stmx').scrollIntoView()); await sleep(600); await o.shot(SHOTS, 'gh_' + n + '_' + th); }
        await o.close();
      }
    }
  } finally { alertsClean(); try { cronOff(); } catch (e) {} cronOn(); }
}

const LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt'];
const WEB = path.join(__dirname, '..', '..', 'website');
const I18N = new Map();
for (const f of fs.readdirSync(WEB).filter(f => /^i18n_.*\.json$/.test(f))) for (const r of JSON.parse(fs.readFileSync(path.join(WEB, f), 'utf8'))) if (!I18N.has(r[0])) I18N.set(r[0], r);
for (const m of fs.readFileSync(path.join(WEB, 'i18n.js'), 'utf8').matchAll(/^\s*(\["(?:[^"\\]|\\.)*"(?:\s*,\s*"(?:[^"\\]|\\.)*"){5}\])/gm)) { try { const r = JSON.parse(m[1]); I18N.set(r[0], r); } catch (e) {} }
const openSet = p => p.evaluate(() => document.querySelector('#smenu [data-go="msettings"][data-pane="legal"]').click());
const openKb = p => p.evaluate(() => document.querySelector('#smenu [data-go="mkeys"]').click());
const nodes = (p, sel) => p.evaluate(s => { const out = [], w = document.createTreeWalker(document.querySelector(s), NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const t = n.nodeValue.replace(/\s+/g, ' ').trim(); if (/\p{L}/u.test(t)) out.push(t); } return out; }, sel);
async function hcLink(p, id, i) {
  await openSet(p);
  await p.waitForSelector(`#hcset [data-hc="${id}"]`, { state: 'visible', timeout: 15000 });
  const L = await p.evaluate(([x, k]) => { document.querySelectorAll('#hcnow').forEach(e => e.removeAttribute('id')); const d = document.querySelector('#hcset [data-hc="' + x + '"]'); d.open = true; const a = [...d.querySelectorAll('.hc-go > *')].filter(e => !e.hidden)[k]; if (!a) return null; a.id = 'hcnow'; return { legal: a.dataset.legal || '', sec: a.dataset.hcsec || '', go: a.dataset.go || '', pane: a.dataset.pane || '', row: a.dataset.hcrow || '', url: a.hasAttribute('data-hcurl') ? a.getAttribute('href') + '|' + a.target + '|' + a.rel : '' }; }, [id, i]);
  if (!L) return null;
  const tag = id + '#' + i;
  if (L.url) return [tag + ' url', /check(\.html)?\|_blank\|noopener/.test(L.url)];
  await p.click('#hcnow');
  let good = false;
  if (L.legal) good = await p.waitForFunction(([doc, n]) => { const t = document.querySelector('.ltabs a[aria-current="page"]'), a = document.activeElement; if (!t || t.dataset.legal !== doc || !a || a.tagName !== 'H2' || !new RegExp('^\\s*' + n + '\\.\\s').test(a.textContent)) return false; const r = a.getBoundingClientRect(); return r.top >= -2 && r.top < 240; }, [L.legal, L.sec], { timeout: 15000 }).then(() => true, () => false);
  else if (L.row) good = await p.waitForFunction(([pn, s]) => { const pa = document.querySelector('#semain .pane[data-pane="' + pn + '"]'), el = document.querySelector('#semain ' + s), row = el && (el.closest('.srw, .fld') || el), a = document.activeElement; if (!pa || pa.hidden || !row || !row.contains(a) || !row.classList.contains('hc-hl')) return false; const r = row.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, [L.pane, L.row], { timeout: 10000 }).then(() => true, () => false);
  else good = await p.waitForFunction(g => { const el = document.querySelector({ friends: '#fmodal', msupport: '#tkmodal', mprofile: '#prmodal' }[g]); return !!el && !el.hidden; }, L.go, { timeout: 10000 }).then(() => true, () => false);
  return [tag + ' ' + (L.legal ? L.legal + ' ' + L.sec : L.row ? L.pane + ' ' + L.row : L.go), good];
}
const HC_IDS = 'block,report,contact,staff,photos,delete,school,progress,password,username,parents';

async function help(b) {
  sql("update public.site_flags set features = features - 'help' where id = 1");
  const ann = await lib.player(b, 'ann');
  const p = ann.page;
  try {
    await openSet(p);
    await p.waitForSelector('#hcset .hc-i', { state: 'visible', timeout: 20000 });
    const s0 = await p.evaluate(() => { const D = [...document.querySelectorAll('#hcset .hc-i')]; return { ids: D.map(d => d.dataset.hc).join(), open: D.filter(d => d.open).length, first: document.querySelector('#semain [data-pane="legal"] .scard').id, links: D.map(d => [...d.querySelectorAll('.hc-go > *')].filter(e => e.dataset.legal).length), sos: !!document.querySelector('#hcset .hc-sos') }; });
    ok('H1 Settings > Help and legal starts with Help and safety: 10 answers, For parents, an emergency line, all closed', s0.ids === HC_IDS && s0.open === 0 && s0.first === 'hcset' && s0.links.every(n => n >= 1) && s0.sos, JSON.stringify(s0));
    await p.focus('#hcset [data-hc="photos"] > summary');
    await p.keyboard.press('Enter');
    const k1 = await p.evaluate(() => document.querySelector('#hcset [data-hc="photos"]').open);
    await p.keyboard.press('Tab');
    const k2 = await p.evaluate(() => { const a = document.activeElement, d = a.closest('[data-hc]'); return d ? d.dataset.hc + ':' + a.textContent : a.outerHTML.slice(0, 60); });
    await p.keyboard.press('Shift+Tab');
    const k3 = await p.evaluate(() => document.activeElement.matches('#hcset [data-hc="photos"] > summary'));
    await p.keyboard.press('Enter');
    const k4 = await p.evaluate(() => document.querySelector('#hcset [data-hc="photos"]').open);
    ok('H2 an answer opens and closes from the keyboard, Tab reaches its links and Shift+Tab comes back', k1 && k2 === 'photos:Open Friends' && k3 && !k4, JSON.stringify({ k1, k2, k3, k4 }));
    await p.fill('#seq', 'password');
    const q1 = await p.evaluate(() => ({ pw: document.querySelector('#hcset [data-hc="password"]').open, pwShown: !document.querySelector('#hcset [data-hc="password"]').closest('.srw').classList.contains('se-no'), block: document.querySelector('#hcset [data-hc="block"]').closest('.srw').classList.contains('se-no') }));
    await p.fill('#seq', '');
    const q2 = await p.evaluate(() => document.querySelector('#hcset [data-hc="password"]').open);
    ok('H3 the settings search finds and opens the matching answers, and closes them again', q1.pw && q1.pwShown && q1.block && !q2, JSON.stringify({ q1, q2 }));
    const E = await nodes(p, '#hcset');
    const all = [], miss = [];
    for (const lg of LANGS) {
      await p.evaluate(l => gpI18n.set(l), lg);
      await sleep(150);
      const li = LANGS.indexOf(lg), N = await nodes(p, '#hcset');
      const bad = N.length !== E.length ? ['count ' + N.length + ' vs ' + E.length] : E.map((e, i) => { const r = I18N.get(e); return !r ? 'no row: ' + e : N[i] !== r[li].replace(/\s+/g, ' ').trim() ? lg + ': ' + N[i].slice(0, 50) : null; }).filter(Boolean);
      miss.push(...bad.slice(0, 3));
      const ids = HC_IDS.split(',');
      for (const id of ids) {
        const n = await p.evaluate(x => [...document.querySelectorAll('#hcset [data-hc="' + x + '"] .hc-go > *')].filter(e => !e.hidden).length, id);
        for (let i = 0; i < (lg === 'en' || lg === 'fr' ? n : Math.min(n, 1)); i++) { const t0 = Date.now(), r = await hcLink(p, id, i); if (r) { all.push([lg + ' ' + r[0], r[1]]); if (!r[1] || process.env.HCLOG) console.log('  ' + lg + ' ' + r[0] + ' ' + r[1] + ' ' + (Date.now() - t0) + ' ms'); } }
      }
    }
    await p.evaluate(() => gpI18n.set('en'));
    ok('H4 every help text is translated in the six languages', !miss.length, miss.length ? miss.join(' | ') : E.length + ' texts x 6 languages');
    const badL = all.filter(r => !r[1]).map(r => r[0]);
    ok('H5 every link of every answer opens the right setting, panel or legal section (all links in English and French, the first link of each answer in the four other languages)', all.length >= 2 * 24 + 4 * 11 && !badL.length, all.length + ' links, ' + (badL.slice(0, 6).join(' | ') || 'all good'));
    await p.goto(new URL('#/', lib.BASE).href);
    await p.waitForSelector('#smenu [data-go="mkeys"]', { state: 'attached', timeout: 20000 });
    await p.evaluate(() => document.activeElement && document.activeElement.blur());
    await p.keyboard.press('?');
    await p.waitForSelector('#kbmodal:not([hidden]) .hc-kb .hc-i', { timeout: 15000 });
    const kb = await p.evaluate(() => { const g = document.querySelector('#kbbody .hc-kb'); return { ids: [...g.querySelectorAll('.hc-i')].map(d => d.dataset.hc).join(), first: document.querySelector('#kbbody > .grp') === g, title: g.querySelector('h4').textContent }; });
    await p.focus('#kbbody .hc-kb [data-hc="block"] > summary');
    await p.keyboard.press('Shift+Tab');
    const back = await p.evaluate(() => document.activeElement.matches('#kbmodal .mh .x'));
    await p.evaluate(() => { document.querySelector('#kbbody .hc-kb [data-hc="block"]').open = true; });
    await p.click('#kbbody .hc-kb [data-hc="block"] [data-go="friends"]');
    const fr = await p.waitForFunction(() => !document.querySelector('#fmodal').hidden && document.querySelector('#kbmodal').hidden, null, { timeout: 10000 }).then(() => true, () => false);
    ok('H6 the Help modal (?) starts with the same Help and safety answers, keyboard order intact, links work', kb.ids === HC_IDS && kb.first && kb.title === 'Help and safety' && back && fr, JSON.stringify({ kb, back, fr }));
    sql("update public.site_flags set features = features || '{\"help\": {\"mode\": \"off\", \"share\": 0, \"added\": \"2026-12-07\"}}'::jsonb where id = 1");
    await p.goto(new URL('#/', lib.BASE).href);
    await p.reload();
    await p.waitForFunction(() => window.Ameplay && Ameplay.debug && Ameplay.debug.ops && Ameplay.debug.ops.on('help') === false, null, { timeout: 30000 }).catch(() => {});
    await openSet(p);
    await sleep(400);
    const off1 = await p.evaluate(() => { const s = document.querySelector('#hcset'); return !s || s.hidden || getComputedStyle(s).display === 'none'; });
    await openKb(p);
    await p.waitForSelector('#kbmodal:not([hidden])', { timeout: 10000 });
    const off2 = await p.evaluate(() => { const g = document.querySelector('#kbbody .hc-kb'); return !g || g.hidden || getComputedStyle(g).display === 'none'; });
    ok('H7 the help switch turned off hides the help centre in Settings and in the Help modal', off1 && off2, JSON.stringify({ off1, off2 }));
  } finally { sql("update public.site_flags set features = features - 'help' where id = 1"); await p.evaluate(() => gpI18n.set('en')).catch(() => {}); await ann.close(); }
}

async function helpLook(b) {
  const sizes = [['desk', { width: 1366, height: 768 }, false], ['wide', { width: 1920, height: 1080 }, false], ['phone', { width: 390, height: 844 }, true]];
  for (const [n, vp, mob] of sizes) {
    for (const th of ['light', 'dark']) {
      const o = await lib.player(b, 'ann', { viewport: vp, mobile: mob, init: theme(th) });
      const p = o.page;
      await openSet(p);
      await p.waitForSelector('#hcset [data-hc="photos"]', { state: 'visible', timeout: 20000 });
      if (mob) await p.tap('#hcset [data-hc="photos"] > summary'); else await p.click('#hcset [data-hc="photos"] > summary');
      await sleep(300);
      const fit = sel => p.evaluate(s => { const c = document.querySelector(s), bt = [...c.querySelectorAll('.hc-go .btn2')].filter(x => x.getClientRects().length), sm = [...c.querySelectorAll('.hc-i > summary')]; return { open: c.querySelector('[data-hc="photos"]').open, over: document.documentElement.scrollWidth > innerWidth + 1 || c.scrollWidth > c.clientWidth + 1, clip: bt.some(x => x.scrollWidth > x.clientWidth + 1 || x.getBoundingClientRect().right > c.getBoundingClientRect().right + 1), minBtn: Math.round(Math.min(...bt.map(x => x.getBoundingClientRect().height))), minSum: Math.round(Math.min(...sm.map(x => x.getBoundingClientRect().height))) }; }, sel);
      const m1 = await fit('#hcset');
      ok('L5 Settings help fits at ' + n + ' ' + th + (mob ? ' (opened with a tap)' : ''), m1.open && !m1.over && !m1.clip && m1.minBtn >= (mob ? 43.5 : 37.5) && m1.minSum >= 44, JSON.stringify(m1));
      if (SHOTS) { await p.evaluate(() => document.querySelector('#hcset [data-hc="photos"]').scrollIntoView({ block: 'start' })); await sleep(400); await o.shot(SHOTS, 'hc_set_' + n + '_' + th); }
      await openKb(p);
      await p.waitForSelector('#kbmodal:not([hidden]) .hc-kb [data-hc="photos"]', { timeout: 10000 });
      if (mob) await p.tap('#kbbody .hc-kb [data-hc="photos"] > summary'); else await p.click('#kbbody .hc-kb [data-hc="photos"] > summary');
      await sleep(300);
      const m2 = await fit('#kbbody .hc-kb');
      ok('L6 Help modal fits at ' + n + ' ' + th, m2.open && !m2.over && !m2.clip && m2.minBtn >= (mob ? 43.5 : 37.5) && m2.minSum >= 44, JSON.stringify(m2));
      if (SHOTS) { await sleep(300); await o.shot(SHOTS, 'hc_kb_' + n + '_' + th); }
      if (SHOTS && th === 'light') {
        await p.click('#kbbody .hc-kb [data-hc="photos"] [data-legal]');
        await p.waitForFunction(() => document.activeElement && document.activeElement.tagName === 'H2', null, { timeout: 15000 }).catch(() => {});
        await sleep(300);
        await o.shot(SHOTS, 'hc_law_' + n);
      }
      await o.close();
    }
  }
}

(async () => {
  const b = await lib.launch();
  const T = { features, featuresLook, featuresLang, alerts, alertsLook, help, helpLook };
  try {
    for (const [k, f] of Object.entries(T)) {
      if (ONLY.length && !ONLY.includes(k)) continue;
      try { await f(b); } catch (e) { ok(k + ' ran to the end', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
    }
  } finally { await b.close(); }
  const bad = res.filter(r => !r[1]);
  console.log(bad.length ? 'FAIL ops: ' + bad.length + ' of ' + res.length + ' checks failed' : 'PASS ops: ' + res.length + ' checks');
  process.exit(bad.length ? 1 : 0);
})();
