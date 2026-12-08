const lib = require('../lib.js');
const fs = require('fs'), path = require('path');
const { api, USERS } = lib;
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const W = path.join(__dirname, '..', '..', 'website');
const SHOTS = process.env.SHOT_DIR || path.join(require('os').tmpdir(), 'gp-stats-data');
const R = Math.random().toString(36).slice(2, 8);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const NOPAD = () => { try { Object.defineProperty(navigator, 'getGamepads', { value: () => [], configurable: true }); } catch (e) {} };
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-At', '-F', '|', '-c', q], { encoding: 'utf8' }).trim();
const num = q => +(sql(q).split('\n').pop() || 0);
const results = [];
const check = (n, what, got, want) => { const ok = Math.abs((+got || 0) - (+want || 0)) < 0.011 * Math.max(1, Math.abs(+want || 0)) || ((+got || 0) === (+want || 0)); results.push([n, what, got, want, ok]); return ok; };
const must = (c, m) => { results.push(['·', m, c ? 'yes' : 'no', 'yes', !!c]); return !!c; };
const rpcR = async (f, b, t) => { for (let i = 0; ; i++) { try { return await api.rpc(f, b, t); } catch (e) { if (i >= 3 || !/fetch failed|ECONN|socket/i.test(String(e && e.message) + String(e && e.cause && e.cause.code))) throw e; await sleep(1500); } } };
const acct = async who => { const s = await api.login(USERS[who][0], USERS[who][1]); return { uid: s.user.id, token: s.access_token }; };
const T0 = "((now() at time zone 'Europe/Paris')::date::timestamp at time zone 'Europe/Paris')";
const EV = `with e as (select a.*, coalesce(a.client_at, a.created_at) as at from public.analytics_events a where a.created_at >= ${T0})`;
const SS = `${EV}, s as (select e.session_id, max(coalesce(e.user_id, l.user_id)::text) as uid, max(e.visitor_id) as vid, min(e.at) as t0, max(e.at) as t1,
  greatest(extract(epoch from max(e.at) - min(e.at)), coalesce(max(case when e.event = 'sess_sum' and jsonb_typeof(e.props -> 'dur') = 'number' then (e.props ->> 'dur')::numeric end), 0)) as dur
  from e left join private.an_link l on e.user_id is null and l.k = 's:' || e.session_id group by e.session_id)`;
const jn = k => `case when jsonb_typeof(e.props -> '${k}') = 'number' then (e.props ->> '${k}')::numeric end`;

async function inject(p, tok) {
  const c = api.conf();
  await p.evaluate(([u, k, tk]) => { window.Ameplay.statsData = { rpc: async (f, b) => { const r = await fetch(u + '/rest/v1/rpc/' + f, { method: 'POST', headers: { apikey: k, Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json' }, body: JSON.stringify(b) }); const t = await r.text(); if (!r.ok) throw new Error(t); return JSON.parse(t); } }; }, [c.url, c.key, tok]);
  await p.addStyleTag({ content: fs.readFileSync(path.join(W, 'stats_data.css'), 'utf8') });
  await p.addScriptTag({ content: fs.readFileSync(path.join(W, 'stats_data.js'), 'utf8') });
}
const flush = async p => { for (let i = 0; i < 6; i++) { const n = await p.evaluate(() => Ameplay.analytics.events().length); if (!n) return; await p.evaluate(() => Ameplay.analytics.flush()); await sleep(700); } };
const hide = p => p.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.visibilityState; });

(async () => {
  const b = await lib.launch();
  const log = [];
  try {
    const A = await lib.visitor(b, { init: NOPAD });
    const p = A.page;
    await A.goto('', 800);
    await A.consent();
    await p.waitForSelector('#aumodal:not([hidden])', { timeout: 60000 });
    if (!(await p.locator('#auform').isVisible().catch(() => false))) await p.locator('[data-aumode="in"]').first().click();
    await p.fill('#auemail', USERS.test[0]);
    await p.fill('#aupass', 'Wrong-password-9');
    await p.locator('#auform button[type=submit]').click();
    await p.waitForFunction(() => /\S/.test(document.querySelector('#aunote').textContent), null, { timeout: 30000 });
    await p.fill('#aupass', USERS.test[1]);
    await p.locator('#auform button[type=submit]').click();
    await p.waitForFunction(() => Ameplay.account && Ameplay.account.signedIn, null, { timeout: 120000 });
    await sleep(1500);
    await p.fill('#q', 'zzq' + R);
    await sleep(1400);
    await p.fill('#q', 'snake');
    await sleep(1400);
    await p.fill('#q', '');
    await sleep(500);
    await p.evaluate(() => { const f = document.querySelector('[data-fav="snake"]'); if (f) f.click(); });
    await sleep(300);
    await p.evaluate(() => { const a = document.querySelector('a.card[data-id="snake"]'); if (a) { a.scrollIntoView(); a.click(); } else Ameplay.debug.open('snake'); });
    await p.waitForSelector('#frame .g-root', { timeout: 8000 }).catch(() => p.evaluate(() => Ameplay.debug.open('snake')));
    await p.waitForSelector('#frame .g-root', { timeout: 60000 });
    await sleep(2000);
    await A.startGame();
    for (let i = 0; i < 8; i++) { await p.keyboard.press(['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'][i % 4]); await sleep(350); }
    await p.evaluate(() => Ameplay.diag.ev('toast', 'Achievement unlocked: test'));
    await p.evaluate(() => document.querySelector('#pRestart').click());
    await sleep(1500);
    for (let i = 0; i < 6; i++) { await p.keyboard.press(['ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight'][i % 4]); await sleep(350); }
    await p.evaluate(r => setTimeout(() => { throw new Error('sdtest boom ' + r); }, 0), R);
    await sleep(400);
    await p.evaluate(() => { const t = Ameplay.analytics.track; t('party_create', { game: 'snake', size: 2, pub: 1, peer: 1, rt: 1 }); Ameplay.diag.ev('net', { a: 'guest-lost', via: 'rt-relay' }); Ameplay.diag.ev('net', { a: 'rt-door-rejoin' }); t('party_play', { game: 'snake', players: 2, size: 2, bots: 0 }); });
    await sleep(1200);
    await p.evaluate(() => Ameplay.diag.ev('net', { a: 'shut', mode: 'room', role: 'host', keep: false }));
    await p.evaluate(() => { const x = document.createElement('button'); x.dataset.ch = 'go'; x.hidden = true; document.body.append(x); x.click(); x.remove(); Ameplay.analytics.track('party_join', { game: 'snake', via: 'rt-relay', ms: 2300 }); Ameplay.analytics.track('party_fail', { game: 'snake', why: 'host-left' }); Ameplay.analytics.track('mem10', { mb: 123, lim: 4096, game: 'snake' }); });
    await p.evaluate(() => Ameplay.diag.ev('net', { a: 'shut', mode: 'room', role: 'guest', keep: false }));
    await p.evaluate(() => Ameplay.debug.close());
    await sleep(1200);
    await p.evaluate(() => { document.querySelector('[data-theater]').click(); const d = document.querySelector('.seg button[data-t="dark"]'); if (d) d.click(); });
    await sleep(600);
    const q = await p.evaluate(() => Ameplay.analytics.events().filter(e => ['game_quit', 'game_launch', 'setting', 'error', 'party_end', 'party_join', 'milestone', 'su_step'].includes(e.e)).map(e => [e.e, e.p]));
    const gq = q.filter(x => x[0] === 'game_quit');
    must(gq.length >= 2 && gq.every(x => x[1].rs >= 0 && x[1].ab != null) && gq[0][1].mo === 'solo' && gq[gq.length - 1][1].mo === 'online', 'game_quit carries rounds started, abandoned and the mode (alone, then online once a party started): ' + JSON.stringify(gq.map(x => [x[1].why, x[1].rs, x[1].ab, x[1].mo])));
    must(gq.some(x => x[1].why === 'restart'), 'restart recorded as the reason for leaving a round');
    must(gq.every(x => !x[1].ip || x[1].ip === 0), 'no controller input leaks into the measures: ' + JSON.stringify(gq.map(x => x[1].ip)));
    must(q.some(x => x[0] === 'game_launch' && x[1].lt >= 0 && x[1].ttf > 0), 'game_launch has load time and time from arrival');
    const st = q.filter(x => x[0] === 'setting').map(x => x[1]);
    must(st.some(x => x.k === 'theater' && x.old === 'true' && x.v === false), 'theater change has its old value: ' + JSON.stringify(st));
    must(q.some(x => x[0] === 'error' && /sdtest boom/.test(x[1].msg) && /\S/.test(x[1].stk || '')), 'script error carries a stack');
    const pe = q.filter(x => x[0] === 'party_end').map(x => x[1]);
    must(pe.some(x => x.drops === 1 && x.backs === 1 && x.players === 2 && x.pub === 1), 'party_end counts one drop, one reconnect and two players: ' + JSON.stringify(pe));
    must(q.some(x => x[0] === 'party_join' && x[1].inv === 1), 'joining after an invite card is marked as an accepted invite');
    must(q.some(x => x[0] === 'milestone' && x[1].k === 'ach'), 'an achievement toast becomes a milestone');
    await hide(p);
    await sleep(800);
    await flush(p);
    log.push('A: test account session played');

    const B = await lib.visitor(b, { init: NOPAD });
    const pb = B.page;
    await B.goto('', 800);
    await B.consent();
    await pb.waitForSelector('#aumodal:not([hidden])', { timeout: 60000 });
    if (!(await pb.locator('#auupform').isVisible().catch(() => false))) await pb.locator('[data-aumode="up"]').first().click();
    const em = 'sdtest_' + R + '@example.com', un = 'sdtest_' + R;
    await pb.click('#auupemail');
    await pb.fill('#auupemail', em);
    await pb.fill('#auupemail2', em);
    await pb.fill('#auuser', un);
    await pb.fill('#auuppass', 'Passw0rd123');
    await sleep(900);
    await pb.click('#auupgo');
    await pb.waitForFunction(() => Ameplay.account && Ameplay.account.signedIn, null, { timeout: 120000 });
    await sleep(1500);
    const su = await pb.evaluate(() => Ameplay.analytics.events().filter(e => e.e === 'su_step').map(e => e.p.m + ':' + e.p.s));
    must(['email:open', 'email:start', 'email:submit', 'email:created'].every(k => su.includes(k)), 'sign-up funnel steps recorded: ' + su.join(','));
    await flush(pb);
    const nu = await acct('test');
    await api.call('/rest/v1/analytics_events', { method: 'POST', token: nu.token, body: [{ session_id: 'sdcc' + R, visitor_id: null, user_id: nu.uid, event: 'view', props: { v: 'home' }, device: 'phone' }] }).catch(e => log.push('cc insert ' + e.message));
    await fetch(api.conf().url + '/rest/v1/analytics_events', { method: 'POST', headers: { apikey: api.conf().key, Authorization: 'Bearer ' + nu.token, 'Content-Type': 'application/json', 'cf-ipcountry': 'FR', Prefer: 'return=minimal' }, body: JSON.stringify([{ session_id: 'sdfr' + R, user_id: nu.uid, event: 'view', props: { v: 'home' }, device: 'phone' }]) });
    await pb.evaluate(() => { document.querySelector('[data-dz="adelbox"]').click(); const s = document.querySelector('#adelwhy'); s.value = 'privacy'; s.dispatchEvent(new Event('change', { bubbles: true })); const i = document.querySelector('#adelc'); i.value = 'DELETE'; i.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#adelbtn').click(); });
    await pb.waitForFunction(() => !(Ameplay.account && Ameplay.account.signedIn), null, { timeout: 60000 });
    must(num(`select count(*) from private.sd_gone where reason = 'privacy' and kind = 'self' and at > now() - interval '5 minutes'`) >= 1, 'deletion with the reason chosen in the settings is recorded');
    log.push('B: sign-up and deletion with a reason');

    const t1 = await acct('test'), t2 = await acct('test2'), dan = await acct('dan');
    const un2 = sql(`select username from public.profiles where id = '${t2.uid}'`);
    sql(`delete from private.rate_hits where uid in ('${t1.uid}', '${t2.uid}', '${dan.uid}')`);
    sql(`delete from public.friends where (user_id = '${t1.uid}' and friend_id = '${t2.uid}') or (user_id = '${t2.uid}' and friend_id = '${t1.uid}'); delete from public.friend_requests where (from_id = '${t1.uid}' and to_id = '${t2.uid}') or (from_id = '${t2.uid}' and to_id = '${t1.uid}'); delete from public.user_blocks where blocker in ('${t1.uid}', '${t2.uid}') and blocked in ('${t1.uid}', '${t2.uid}');`);
    await api.rpc('send_friend_request', { p_username: un2 }, t1.token);
    const fr = num(`select id from public.friend_requests where from_id = '${t1.uid}' and to_id = '${t2.uid}' and status = 'pending' order by id desc limit 1`);
    await api.rpc('respond_friend_request', { p_id: fr, p_accept: true }, t2.token);
    await api.rpc('dm_send', { p_to: t2.uid, p_kind: 'text', p_body: 'hello' }, t1.token);
    await api.rpc('dm_send', { p_to: t2.uid, p_kind: 'invite', p_body: null, p_meta: { game: 'snake', code: 'ABCD' } }, t1.token).catch(e => log.push('invite dm ' + e.message));
    await api.rpc('report_user', { p_uid: t2.uid, p_reason: 'spam', p_details: 'sd test', p_block: false }, t1.token).catch(e => log.push('report ' + e.message));
    await api.rpc('block_user', { p_uid: t2.uid }, t1.token).catch(e => log.push('block ' + e.message));
    const tk = await api.rpc('ticket_create', { p_subject: 'sd test ' + R, p_body: 'help' }, t1.token).catch(e => { log.push('ticket ' + e.message); return null; });
    const tid = typeof tk === 'number' ? tk : num(`select id from public.tickets where user_id = '${t1.uid}' order by id desc limit 1`);
    await sleep(1100);
    await api.rpc('ticket_send', { p_ticket: tid, p_body: 'staff reply' }, dan.token).catch(e => log.push('reply ' + e.message));
    await sleep(1100);
    await api.rpc('ticket_set_status', { p_ticket: tid, p_status: 'closed' }, dan.token).catch(e => log.push('close ' + e.message));
    await api.rpc('idea_create', { p_kind: 'game', p_title: 'sd idea ' + R, p_body: 'a game idea for the test' }, t1.token).catch(e => log.push('idea ' + e.message));
    await api.rpc('vote_game', { p_game: 'snake', p_vote: 1 }, t1.token).catch(e => log.push('vote ' + e.message));
    for (let i = 0; i < 6; i++) await api.rpc('export_my_data', {}, t2.token).catch(() => {});
    const victim = await api.signup('sdban_' + R + '@example.com', 'Passw0rd123', { username: 'sdban_' + R }).catch(e => { log.push('victim ' + e.message); return null; });
    const vid = victim && (victim.user ? victim.user.id : victim.id);
    if (vid) {
      await api.rpc('admin_lock', { p_uid: vid, p_locked: true, p_reason: 'sd test' }, dan.token);
      await api.rpc('admin_lock', { p_uid: vid, p_locked: false }, dan.token);
      await sleep(50);
      await api.rpc('admin_lock', { p_uid: vid, p_locked: true, p_reason: 'sd test again' }, dan.token);
      await api.rpc('admin_ban_devices', { p_uid: vid, p_hours: 1, p_reason: 'sd test' }, dan.token).catch(e => log.push('device ban ' + e.message));
    }
    const ib = await api.rpc('admin_ip_ban', { p_net: '203.0.113.0/24', p_hours: 1, p_reason: 'sd test' }, dan.token).catch(e => { log.push('ip ban ' + e.message); return null; });
    const ibid = ib && typeof ib === 'object' ? ib.id : ib;
    if (ibid) await api.rpc('admin_ip_unban', { p_id: ibid }, dan.token).catch(e => log.push('ip unban ' + e.message));
    log.push('C: social, support, limits and bans through the API');
    await A.close().catch(() => {});
    await B.close().catch(() => {});
    await sleep(4000);

    const day = sql(`select (now() at time zone 'Europe/Paris')::date`);
    const D = await rpcR('admin_measures', { p_from: day, p_to: day, p_acct: 'all', p_fresh: true }, dan.token);
    const rows = D.rows.map(([k, g, n, s]) => ({ k, g, n: +n, s: +s }));
    const K = (k, f) => rows.filter(r => (f ? r.k.startsWith(k) : r.k === k)).reduce((a, r) => ({ n: a.n + r.n, s: a.s + r.s }), { n: 0, s: 0 });
    const today = D.to;
    must(D.from === today, 'the range is today only');

    const act = (D.act || []).find(x => x.d === today) || {};
    const who = `${SS} select count(distinct coalesce(s.uid, 'v:' || s.vid, 's:' || s.session_id)) from s`;
    check(1, 'daily active players today', act.dau, num(who));
    check(1, 'monthly active players today', act.mau, num(who.replace(T0, `(${T0} - interval '29 days')`)));
    check(2, 'new players in this week\'s cohort', (D.ret || []).reduce((a, r) => a + r.n, 0), num(`${SS}, w as (select distinct coalesce(s.uid, 'v:' || s.vid, 's:' || s.session_id) as w, s.uid from s) select count(*) from w left join public.profiles p on p.id::text = w.uid where coalesce((p.created_at at time zone 'Europe/Paris')::date, (now() at time zone 'Europe/Paris')::date) = (now() at time zone 'Europe/Paris')::date`));
    check(3, 'sessions', K('m3.n').n, num(`${SS} select count(*) from s`));
    check(3, 'total session seconds', K('m3.n').s, num(`${SS} select round(sum(dur), 2) from s`));
    check(3, 'sessions by start hour', K('m3.h0:', 1).n, num(`${SS} select count(*) from s`));
    check(4, 'screens visited', K('m4.scr').s, num(`${EV} select count(*) from e where event = 'view'`));
    check(4, 'sessions entering on the home page', K('m4.ent:home').n, num(`${EV}, f as (select distinct on (session_id) session_id, props ->> 'v' as v from e where event = 'view' order by session_id, at, id) select count(*) from f where v = 'home'`));
    const dow = Number(sql(`select extract(isodow from (now() at time zone 'Europe/Paris'))::int - 1`));
    check(5, 'player-hours today', (D.heat || []).filter(c => c[0] === dow).reduce((a, c) => a + +c[2], 0), num(`${SS}, h as (select distinct coalesce(s.uid, 'v:' || s.vid, 's:' || s.session_id) as w, extract(hour from e.created_at at time zone 'Europe/Paris') as h from e join s using (session_id)) select count(*) from h`));
    check(6, 'all-time peak', (D.m6.best || {}).n || 0, num(`select coalesce((select n from private.online_peak where scope = 'site'), 0)`));
    check(6, 'peak of the day', ((D.m6.days || []).find(x => x.d === today) || {}).n || 0, num(`select coalesce((select n from private.online_day where day = (now() at time zone 'Europe/Paris')::date), 0)`));
    check(7, 'sessions from a direct visit', K('m7:direct').n, num(`${EV}, f as (select session_id, coalesce((array_agg(props ->> 'ref' order by at, id) filter (where event = 'env_caps'))[1], (array_agg(coalesce(nullif(props ->> 'ref', ''), 'direct') order by at, id) filter (where event = 'session'))[1]) as r from e group by 1) select count(*) from f where r = 'direct'`));
    check(8, 'sessions that started a game', K('m8.t').n, num(`${EV} select count(distinct session_id) from e where event = 'game_launch'`));
    check(8, 'seconds to the first game', K('m8.t').s, num(`${EV}, f as (select session_id, min(at) as a0, min(at) filter (where event = 'game_launch') as a1 from e group by 1) select round(coalesce(sum(extract(epoch from a1 - a0)), 0), 2) from f where a1 is not null`));
    check(9, 'games opened', K('m9.open').n, num(`${EV} select count(*) from e where event = 'game_open'`));
    check(9, 'games loaded', K('m9.launch').n, num(`${EV} select count(*) from e where event = 'game_launch'`));
    check(9, 'games played', K('m9.play').n, num(`${EV} select count(*) from e where event = 'game_play'`));
    check(9, 'games that failed to load', K('m9.fail').n, num(`${EV} select count(*) from e where event = 'error' and props ->> 'where' in ('load', 'mount')`));
    check(10, 'load time total', K('m10.t').s, num(`${EV} select round(coalesce(sum(coalesce(${jn('lt')}, ${jn('ms')})), 0), 2) from e where event = 'game_launch' and coalesce(${jn('lt')}, ${jn('ms')}) between 0 and 600000`));
    check(11, 'game sessions with playtime', K('m11.t').n, num(`${EV} select count(*) from (select distinct session_id, coalesce(game_id, '-') from e where event = 'game_time') x`));
    check(11, 'playtime seconds', K('m11.t').s, num(`${EV} select coalesce(sum(${jn('sec')}), 0) from e where event = 'game_time'`));
    check(12, 'rounds started', K('m12.start').s, num(`${EV} select coalesce(sum(coalesce(${jn('rs')}, ${jn('rounds')}, 0)), 0) from e where event = 'game_quit'`));
    check(12, 'rounds finished', K('m12.fin').s, num(`${EV} select coalesce(sum(coalesce(${jn('rounds')}, 0)), 0) from e where event = 'game_quit'`));
    check(12, 'rounds abandoned', K('m12.ab').s, num(`${EV} select coalesce(sum(coalesce(${jn('ab')}, 0)), 0) from e where event = 'game_quit'`));
    check(13, 'quits', K('m13.lv:', 1).n, num(`${EV} select count(*) from e where event = 'game_quit'`));
    check(13, 'quits by reason restart', K('m13.why:restart', 1).n, num(`${EV} select count(*) from e where event = 'game_quit' and props ->> 'why' = 'restart'`));
    check(14, 'rounds won', K('m14.n:', 1).s, num(`${EV} select coalesce(sum(coalesce(${jn('w')}, 0)), 0) from e where event = 'game_quit' and (coalesce(props ->> 'dif', '') <> '' or coalesce(${jn('w')}, 0) + coalesce(${jn('l')}, 0) > 0)`));
    check(14, 'rounds lost', K('m14.l:', 1).s, num(`${EV} select coalesce(sum(coalesce(${jn('l')}, 0)), 0) from e where event = 'game_quit' and (coalesce(props ->> 'dif', '') <> '' or coalesce(${jn('w')}, 0) + coalesce(${jn('l')}, 0) > 0)`));
    check(15, 'scores counted', K('m15.b:', 1).n, num(`${EV} select count(*) from e, jsonb_array_elements_text(case when jsonb_typeof(props -> 'sc') = 'array' and jsonb_array_length(props -> 'sc') > 0 then props -> 'sc' when jsonb_typeof(props -> 'last') = 'number' then jsonb_build_array(props -> 'last') else '[]'::jsonb end) v where event = 'game_quit' and v.value ~ '^[0-9.eE+-]+$' and v.value::float8 > 0 and v.value::float8 < 1e15`));
    check(16, 'game visits played alone', K('m16:solo').n, num(`${EV} select count(*) from e where event = 'game_quit' and props ->> 'mo' = 'solo'`));
    check(17, 'restarts', K('m17').s, num(`${EV} select count(*) from e where event = 'restart'`));
    check(17, 'sessions with a restart', K('m17').n, num(`${EV} select count(*) from (select distinct session_id, coalesce(game_id, '-') from e where event = 'restart') x`));
    check(18, 'covers shown', K('m18.show:', 1).n, num(`${EV} select count(*) from e, jsonb_array_elements_text(props -> 'l') v where event = 'impr' and jsonb_typeof(props -> 'l') = 'array' and split_part(v.value, '|', 1) ~ '^[a-z0-9][a-z0-9-]{0,39}$'`));
    check(18, 'covers clicked', K('m18.click:', 1).n, num(`${EV} select count(*) from e where event = 'tile_click'`));
    check(19, 'favourites added', K('m19.fav:on').n, num(`${EV} select count(*) from e where event = 'favourite' and props ->> 'on' = 'true'`));
    check(19, 'searches', K('m19.search').n, num(`${EV} select count(*) from e where event = 'search'`));
    check(20, 'searches of the unique term with no result', K('m20:zzq' + R).s, num(`${EV} select count(*) from e where event = 'search' and lower(props ->> 'q') = 'zzq${R}' and props ->> 'n' = '0'`));
    must(K('m20:zzq' + R).s >= 1, 'the unique search term with no result is listed');
    check(21, 'fullscreen entered', K('m21.fs').n, num(`${EV} select count(*) from e where event = 'fullscreen'`));
    check(21, 'theater switched off', K('m21.th:off').n, num(`${EV} select count(*) from e where event = 'setting' and props ->> 'k' = 'theater' and props ->> 'v' = 'false'`));
    check(22, 'new personal bests', K('m22.best').n, num(`${EV} select count(*) from e where event = 'record'`));
    check(22, 'achievements', K('m22.ach').n, num(`${EV} select count(*) from e where event = 'milestone'`));
    check(23, 'sessions with a browser', K('m23:', 1).n, num(`${EV} select count(distinct session_id) from e where event = 'env_dev'`));
    check(24, 'sessions with a system', K('m24:', 1).n, num(`${EV} select count(distinct session_id) from e where event = 'env_dev'`));
    check(25, 'sessions by device type', K('m25.t:', 1).n, num(`${SS} select count(*) from s`));
    check(25, 'sessions with a screen size', K('m25.res:', 1).n, num(`${EV}, f as (select distinct on (session_id) session_id, props from e where event = 'env_scr' order by session_id, at, id) select count(*) from f where props ->> 'res' ~ '^[0-9]{2,5}x[0-9]{2,5}$'`));
    check(26, 'sessions with a graphics family', K('m26:', 1).n, num(`${EV} select count(distinct session_id) from e where event = 'env_dev'`));
    check(26, 'test renderer counted as other', K('m26:Other|unknown').n, num(`${EV}, f as (select distinct on (session_id) session_id, props ->> 'gpu' as g from e where event = 'env_dev' order by session_id, at, id) select count(*) from f where g = 'test renderer'`));
    check(27, 'sessions with core counts', K('m27.c:', 1).n, num(`${EV} select count(distinct session_id) from e where event = 'env_dev'`));
    check(28, 'frames counted', K('m28.fr').s, num(`${EV} select coalesce(sum(${jn('fr')}), 0) from e where event = 'game_time' and ${jn('fr')} >= 60 and ${jn('fps')} > 0`));
    check(28, 'slow frames', K('m28.sl').s, num(`${EV} select coalesce(sum(coalesce(${jn('sl')}, 0)), 0) from e where event = 'game_time' and ${jn('fr')} >= 60 and ${jn('fps')} > 0`));
    check(29, 'memory samples', K('m29.t').n, num(`${EV} select count(*) from e where event = 'mem10' and ${jn('mb')} > 0`));
    check(29, 'memory total', K('m29.t').s, num(`${EV} select coalesce(sum(${jn('mb')}), 0) from e where event = 'mem10' and ${jn('mb')} > 0`));
    for (const m of ['ttfb', 'fcp', 'lcp']) check(30, m + ' samples', K('m30.' + m + ':', 1).n, num(`${EV} select count(*) from e where event = 'vitals' and ${jn(m)} between 0 and 600000`));
    check(31, 'sessions with a connection type', K('m31.net:', 1).n, num(`${EV} select count(distinct session_id) from e where event = 'env_geo'`));
    check(32, 'script errors', K('m32:', 1).n, num(`${EV} select count(*) from e where event = 'error'`));
    must((D.errs || []).some(x => /sdtest boom/.test(x.msg || '') && /\S/.test(x.stk || '')), 'the error list shows the test error with its stack');
    check(33, 'parties created', K('m33.create:', 1).n, num(`${EV} select count(*) from e where event = 'party_create'`));
    check(33, 'parties joined', K('m33.join:', 1).n, num(`${EV} select count(*) from e where event = 'party_join'`));
    check(33, 'party failures', K('m33.fail:', 1).n, num(`${EV} select count(*) from e where event = 'party_fail'`));
    check(34, 'join time total', K('m34.t').s, num(`${EV} select coalesce(sum(${jn('ms')}), 0) from e where event = 'party_join' and ${jn('ms')} between 0 and 600000`));
    check(35, 'joins relayed through the site', K('m35:rt-relay').n, num(`${EV} select count(*) from e where event = 'party_join' and props ->> 'via' = 'rt-relay' and coalesce(props ->> 'turn', '') not in ('1', 'true')`));
    check(36, 'matches', K('m36.drop').n, num(`${EV} select count(*) from e where event = 'party_end'`));
    check(36, 'disconnects', K('m36.drop').s, num(`${EV} select coalesce(sum(${jn('drops')}), 0) from e where event = 'party_end'`));
    check(36, 'reconnects', K('m36.back').s, num(`${EV} select coalesce(sum(${jn('backs')}), 0) from e where event = 'party_end'`));
    check(37, 'two-player matches', K('m37.size:2').n, num(`${EV} select count(*) from e where event = 'party_play' and ${jn('players')} = 2`));
    check(37, 'party seconds', K('m37.dur').s, num(`${EV} select coalesce(sum(${jn('sec')}), 0) from e where event = 'party_end' and ${jn('sec')} >= 0`));
    check(38, 'public parties', K('m38.pub').n, num(`${EV} select count(*) from e where event = 'party_create' and ${jn('pub')} = 1`));
    check(38, 'invites sent by message', K('m38.inv').n, num(`select count(*) from public.dms where kind = 'invite' and created_at >= ${T0}`));
    check(38, 'invites accepted', K('m38.acc').n, num(`${EV} select count(*) from e where event = 'party_join' and ${jn('inv')} = 1`));
    check(39, 'friend requests sent', K('m39.sent').n, num(`select count(*) from public.friend_requests where created_at >= ${T0}`));
    check(39, 'friend requests accepted', K('m39.accepted').n, num(`select count(*) from public.friend_requests where status = 'accepted' and updated_at >= ${T0}`));
    check(40, 'text messages', K('m40:text').n, num(`select count(*) from public.dms where kind = 'text' and created_at >= ${T0}`));
    check(40, 'all messages', K('m40:', 1).n, num(`select count(*) from public.dms where created_at >= ${T0}`));
    check(41, 'blocks', K('m41.block').n, num(`select count(*) from public.user_blocks where created_at >= ${T0}`));
    check(41, 'reports for spam', K('m41.rep:spam').n, num(`select count(*) from public.user_reports where reason = 'spam' and created_at >= ${T0}`));
    check(42, 'tickets opened', K('m42.open').n, num(`select count(*) from public.tickets where created_at >= ${T0}`));
    check(42, 'first staff replies', K('m42.reply').n, num(`select count(*) from (select k.id, min(m.created_at) as f from public.tickets k join public.ticket_messages m on m.ticket_id = k.id and m.is_admin and m.author_id <> k.user_id group by k.id) x where x.f >= ${T0}`));
    check(42, 'seconds to the first reply', K('m42.reply').s, num(`select round(coalesce(sum(extract(epoch from x.f - x.c)), 0), 2) from (select k.id, k.created_at as c, min(m.created_at) as f from public.tickets k join public.ticket_messages m on m.ticket_id = k.id and m.is_admin and m.author_id <> k.user_id group by k.id) x where x.f >= ${T0}`));
    check(42, 'tickets resolved', K('m42.res').n, num(`select count(*) from public.tickets where status = 'closed' and updated_at >= ${T0}`));
    check(43, 'ideas', K('m43.idea:', 1).n, num(`select count(*) from public.ideas where created_at >= ${T0}`));
    check(43, 'votes up', K('m43.vote:up').n, num(`select count(*) from public.game_votes where vote > 0 and created_at >= ${T0}`));
    check(44, 'sign-up forms submitted', K('m44.email:submit').n, num(`${EV} select count(distinct session_id) from e where event = 'su_step' and props ->> 'm' = 'email' and props ->> 's' = 'submit'`));
    check(44, 'accounts created through sign-up', K('m44.email:created').n, num(`${EV} select count(distinct session_id) from e where event = 'su_step' and props ->> 'm' = 'email' and props ->> 's' = 'created'`));
    check(44, 'accounts created on the server', K('m44.acct:', 1).n, num(`select count(*) from auth.users where created_at >= ${T0}`));
    check(45, 'failed email log-ins', K('m45.email:fail').n, num(`select count(*) from private.sd_sec where kind = 'login' and method = 'email' and not ok and at >= ${T0}`));
    check(45, 'successful email log-ins', K('m45.email:ok').n, num(`select count(*) from private.sd_sec where kind = 'login' and method = 'email' and ok and at >= ${T0}`));
    must(K('m45.email:fail').n >= 1 && K('m45.code:invalid_credentials').n >= 1, 'the wrong password was recorded as a failed log-in with its reason');
    check(46, 'deletions for privacy', K('m46.self:privacy').n, num(`select count(*) from private.sd_gone where kind = 'self' and reason = 'privacy' and at >= ${T0}`));
    check(47, 'rate-limited actions counted', K('m47:', 1).n, num(`select count(*) from private.rate_hits where at >= ${T0}`));
    check(47, 'limits reached', K('m47:', 1).s, num(`select count(*) from private.rate_hits where full_hit and at >= ${T0}`));
    must(K('m47:export').s >= 1, 'the export limit was reached and counted');
    check(48, 'sessions from France', K('m48:FR').n, num(`${EV}, x as (select e.session_id, coalesce(nullif(max(s.cc), ''), max(upper(coalesce(nullif(e.props ->> 'scc', ''), e.props ->> 'cc'))) filter (where e.event = 'env_geo' and coalesce(nullif(e.props ->> 'scc', ''), e.props ->> 'cc', '') ~ '^[A-Za-z][A-Za-z0-9]$'), '') as cc from e left join private.sd_sess s on s.session_id = e.session_id group by 1) select count(*) from x where cc = 'FR'`));
    must(K('m48:FR').n >= 1, 'the country comes from the address header on the server');
    check(49, 'theater switched off from on', K('m49:theater:true>false').n, num(`${EV} select count(*) from e where event = 'setting' and props ->> 'k' = 'theater' and props ->> 'old' = 'true' and props ->> 'v' = 'false'`));
    check(49, 'settings changes', K('m49:', 1).n, num(`${EV} select count(*) from e where event = 'setting'`));
    check(50, 'account bans', K('m50:account').n, num(`select count(*) from public.admin_log where action = 'lock' and at >= ${T0}`));
    check(50, 'account bans lifted', K('m50:un:account').n, num(`select count(*) from public.admin_log where action = 'unlock' and at >= ${T0}`));
    check(50, 'repeat account bans', K('m50.rep:account').n, num(`select count(*) from public.admin_log l where l.action = 'lock' and l.at >= ${T0} and exists (select 1 from public.admin_log o where o.target_user = l.target_user and o.at < l.at and o.action in ('lock', 'device_ban', 'ip_ban'))`));
    check(50, 'device bans', K('m50:device').n, num(`select count(*) from public.admin_log where action = 'device_ban' and at >= ${T0}`));
    check(50, 'address bans', K('m50:ip').n, num(`select count(*) from public.admin_log where action = 'ip_ban' and at >= ${T0}`));

    const T = await rpcR('admin_measures', { p_from: today, p_to: today, p_acct: 'test' }, dan.token);
    const tk3 = T.rows.filter(r => r[0] === 'm3.n').reduce((a, r) => a + +r[2], 0);
    check(3, 'sessions of test accounts only', tk3, num(`${EV}, s as (select session_id, max(skip) as k from e group by 1) select count(*) from s where k = 2`));
    const F = await rpcR('admin_measures', { p_from: today, p_to: today, p_acct: 'all', p_cc: 'FR' }, dan.token);
    check(48, 'country filter keeps only French sessions', F.rows.filter(r => r[0] === 'm3.n').reduce((a, r) => a + +r[2], 0), num(`${EV}, x as (select e.session_id, coalesce(nullif(max(s.cc), ''), max(upper(coalesce(nullif(e.props ->> 'scc', ''), e.props ->> 'cc'))) filter (where e.event = 'env_geo' and coalesce(nullif(e.props ->> 'scc', ''), e.props ->> 'cc', '') ~ '^[A-Za-z][A-Za-z0-9]$'), '') as cc from e left join private.sd_sess s on s.session_id = e.session_id group by 1) select count(*) from x where cc = 'FR'`));
    let denied = false;
    try { await api.rpc('admin_measures', {}, t1.token); } catch (e) { denied = /admins only/i.test(e.message); }
    must(denied, 'a player who is not staff cannot read the measures');

    const V = await lib.player(b, 'dan', { viewport: { width: 1366, height: 900 }, init: NOPAD });
    await inject(V.page, dan.token);
    await V.page.evaluate(t => localStorage.setItem('gameplay:sd', JSON.stringify({ range: '1', acct: 'all' })), today);
    await V.page.evaluate(() => { const m = document.querySelector('main'); [...m.children].forEach(x => { x.hidden = true; }); const d = document.createElement('div'); d.id = 'sdx'; d.style.cssText = 'max-width:1240px;margin:0 auto;padding:16px'; m.append(d); Ameplay.statsData.render(d); });
    await V.page.waitForFunction(() => Ameplay.statsData.data || /Could not|Only admins/.test((document.querySelector('.sd-msg') || {}).textContent || ''), null, { timeout: 120000 });
    must(await V.page.evaluate(() => !!Ameplay.statsData.data), 'the Data view loaded: ' + await V.page.evaluate(() => (document.querySelector('.sd-msg') || {}).textContent));
    await sleep(800);
    const view = await V.page.evaluate(() => ({ cards: document.querySelectorAll('.sd-card').length, errs: [...document.querySelectorAll('.sd-err')].map(e => e.textContent), csv: Ameplay.statsData.csv(), groups: document.querySelectorAll('.sd-grp').length, ads: document.querySelectorAll('#sd-g-ads .sd-card').length }));
    must(view.cards === 103 && !view.errs.length, 'the Data view draws 103 measures without errors: ' + view.cards + ' ' + view.errs.join(' | '));
    must([...Array(103).keys()].every(i => new RegExp('(^|\\n)' + (i + 1) + ',').test(view.csv)), 'the CSV export has every measure');
    must(view.groups === 7 && view.ads === 5, 'the group "Advertising (for later)" holds its measures: ' + view.groups + ' groups, ' + view.ads + ' measures');
    await V.page.evaluate(() => { const s = document.querySelector('[data-sdf="game"]'); s.value = 'snake'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    await V.page.waitForFunction(() => Ameplay.statsData.data && Ameplay.statsData.data.filters.game === 'snake', null, { timeout: 60000 });
    await V.page.evaluate(() => { const h = document.querySelector('#sd-m9 th button[data-sdk="o"]'); if (h) h.click(); });
    await V.shot(SHOTS, 'stats_data_desktop', true);
    await V.page.setViewportSize({ width: 390, height: 844 });
    await V.page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await sleep(500);
    const over = await V.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    must(over <= 1, 'no sideways scrolling at phone width: ' + over);
    await V.shot(SHOTS, 'stats_data_phone_dark', false);
    const SYN = { zzsyn: 1, from: '2026-12-01', to: '2026-12-01', pending: 0, daily: [[0, 'm70.v', 5, 0], [0, 'm3.n', 8, 800], [0, 'm74', 24, 24], [0, 'm92', 5, 0]], ret: [], heat: [], errs: [], act: [{ d: '2026-12-01', dau: 40, wau: 45, mau: 50 }],
      rows: [['m51', 'snake', 4, 1], ['m52.t', 'snake', 2, 6], ['m52.b:<5', 'snake', 2, 0], ['m54', '', 10, 4], ['m54.re', '', 3, 0], ['m55:cat=arcade', '', 4, 2], ['m56:bar', 'snake', 2, 0], ['m56:key', 'snake', 3, 0],
        ['m53.b:<7200', '', 1, 5000], ['m53.b:>=7200', '', 1, 10000], ['m61', '', 6, 30], ['m62.dm', '', 20, 0], ['m62.grp', '', 10, 0], ['m63', '', 10, 7], ['m63.t', '', 7, 700],
        ['m40:text', '', 200, 0], ['m64.react', '', 10, 0], ['m64.edit', '', 4, 0], ['m64.del', '', 2, 0], ['m65.dm:ans', '', 3, 600], ['m65.dm:no', '', 1, 0], ['m65.group:ans', '', 1, 300], ['m65.vid', '', 2, 0],
        ['m41.rep:spam', '', 4, 0], ['m66.t', '', 2, 7200], ['m67:lock', '', 3, 0], ['m67:note', '', 1, 0], ['m60', '', 5, 1], ['m57.s', '', 10, 1], ['m57.g', 'snake', 5, 1],
        ['m58.inp:<200', '', 1, 150], ['m58.inp:<500', '', 1, 300], ['m58.cls:<0.1', '', 3, 0.2], ['m58.cls:<0.25', '', 1, 0.2], ['m59.s', '', 4, 2], ['m59.b:<1', '', 3, 0], ['m59.b:<4', '', 1, 0], ['m59.k:quit', '', 4, 2],
        ['m3.n', '', 8, 800], ['m4.scr', '', 8, 40], ['m11.t', 'snake', 2, 7200], ['m9.launch', 'snake', 3, 0],
        ['m68:auto', '', 3, 30], ['m68:menu', '', 1, 10], ['m68.v:10', '', 3, 0], ['m68.v:9', '', 1, 0], ['m69.r:10', '', 6, 0], ['m69.r:9', '', 2, 0], ['m70.v:info', '', 4, 0], ['m70.c:info', '', 1, 0], ['m70.v:warning', '', 1, 0], ['m70.c:warning', '', 1, 0],
        ['m71', 'snake', 2, 0], ['m71', 'pong', 1, 0], ['m72.side:<160', 'snake', 1, 0], ['m72.side:<300', 'snake', 2, 0], ['m72.side:>=300', 'snake', 1, 0], ['m72.t', 'snake', 4, 1000], ['m72.fs', 'snake', 4, 250], ['m72.th', 'snake', 4, 100],
        ['m73:top', '', 4, 600], ['m73:side', '', 2, 120], ['m74:top', '', 4, 8], ['m74:side', '', 2, 4], ['m74:break', '', 5, 12],
        ['m7:news.example', '', 300, 0], ['m7:direct', '', 100, 0], ['m78:news.example', '', 2, 0], ['m78:direct', '', 1, 0], ['m78:video.example', '', 1, 0], ['m78.g', 'snake', 2, 0], ['m78.g', 'pong', 1, 0], ['m78.g', '-', 1, 0],
        ['m78.t:visit', '', 2, 600], ['m78.t:day', '', 1, 7200], ['m78.t:?', '', 1, 0], ['m76.req:ok', '', 8, 0], ['m76.req:fail', '', 2, 0], ['m76.code:ok', '', 6, 0], ['m76.code:fail', '', 1, 0], ['m76.pw:recovery:ok', '', 4, 0], ['m76.pw:settings:ok', '', 3, 0],
        ['m76.err:otp_expired', '', 1, 0], ['m76.err:over_email_send_rate_limit', '', 2, 0], ['m77.signup:taken', '', 5, 0], ['m77.signup:ok', '', 10, 0], ['m77.choose:not_allowed', '', 2, 0], ['m77.rename:short', '', 1, 0], ['m77.rename:taken', '', 1, 0],
        ['m79:5', '', 6, 0], ['m79:4', '', 2, 0], ['m79:2', '', 2, 0], ['m79.r:direct', '', 8, 36], ['m79.r:relay', '', 2, 6], ['m79.d:desktop', '', 10, 42], ['m79.k:group', '', 4, 14], ['m79.k:dm', '', 6, 28],
        ['m79.v:voice', '', 10, 42], ['m79.why:hear', '', 2, 0], ['m79.why:echo', '', 1, 0], ['m79.rc', '', 10, 6], ['m80:mute', '', 3, 0], ['m80:remove', '', 1, 0],
        ['m81', '', 20, 6000], ['m81.k:group', '', 8, 0], ['m81.k:dm', '', 12, 0], ['m81.u:hand', '', 4, 6], ['m81.u:scr', '', 5, 5], ['m81.u:lead', '', 2, 3], ['m81.u:mv', '', 10, 25], ['m81.u:min', '', 6, 8], ['m81.u:pip', '', 2, 2],
        ['m81.lay:grid', '', 8, 0], ['m81.lay:spk', '', 4, 0], ['m81.lay:auto', '', 8, 0], ['m82.con:ok', '', 18, 0], ['m82.con:fail', '', 2, 0], ['m82.ct', '', 10, 30], ['m82.ct:<2', '', 4, 0], ['m82.ct:<5', '', 6, 0],
        ['m82.rt:direct', '', 15, 0], ['m82.rt:relay', '', 3, 0], ['m82.rc', '', 18, 9], ['m82.drop', '', 6, 0],
        ['m83.dm', '', 6, 60], ['m83.group', '', 4, 80], ['m84', '', 4, 12], ['m84.multi', '', 1, 0], ['m84.v', '', 9, 0], ['m84.r', '', 20, 5], ['m85.once:image', '', 3, 0], ['m85.once:voice', '', 2, 0],
        ['m85.open:image', '', 2, 120], ['m85.open:voice', '', 2, 60], ['m85.first:image', '', 2, 100], ['m85.first:voice', '', 1, 30], ['m85.exp', '', 7, 0], ['m85.loc:approx', '', 3, 0], ['m85.loc:exact', '', 1, 0], ['m85.tm:86400', '', 2, 0], ['m85.tm:0', '', 1, 0],
        ['m86:text', '', 3, 0], ['m86:image', '', 2, 0], ['m86:voice', '', 1, 20], ['m86.view', '', 12, 3], ['m86.rx', '', 3, 0], ['m86.re', '', 2, 0], ['m86.rep', '', 1, 0], ['m86.aud:all', '', 4, 0], ['m86.aud:only', '', 2, 0], ['m86.vu', '', 5, 0], ['m86.del', '', 1, 0],
        ['m87.new', '', 3, 0], ['m87.off', '', 1, 0], ['m87.j:seen', '', 4, 0], ['m87.j:asked', '', 2, 0], ['m87.j:joined', '', 3, 0], ['m87.j:refused', '', 1, 0], ['m87.ok', '', 2, 0],
        ['m88:open', '', 7, 0], ['m88.click:dm', '', 4, 0], ['m88.click:invite', '', 1, 0], ['m88.toast:dm', '', 2, 0], ['m88.toast:friend', '', 1, 0], ['m89:fcode', '', 2, 0], ['m89:recap', '', 5, 0], ['m89:today', '', 8, 0],
        ['m90:account', '', 3, 0], ['m90:game', '', 1, 0], ['m90:report', '', 2, 0], ['m90:none', '', 4, 0], ['m90.ro:account', '', 1, 0], ['m90.ro:report', '', 1, 0], ['m90.rb:player', '', 1, 0], ['m90.rb:staff', '', 1, 0], ['m42.res', '', 8, 0],
        ['m92:poll', '', 2, 0], ['m92:username', '', 1, 0], ['m92:story', '', 1, 0], ['m92:group', '', 1, 0]],
      x: { rg: [['snake', 4, 1]], fav: [['snake', 3], ['pong', 2]], freq: { '1': 6, '2-3': 2, '8-15': 1, '16+': 1 }, churn: { prev: 10, cur: 8, kept: 6 }, back: [['2026-11-30', 8, 2], ['2026-12-07', 9, 1]], fg: [['snake', 4, 4, 2, 2, 1]],
        fr: { n: 10, f0: 4, f1: 3, f2: 2, f5: 1, f10: 0, hid: 2 }, gact: 2, grp: { '2': 1, '3-4': 1 }, rep3: 1, open: { '<1h': 1, '7d+': 2 }, ideas: { n: 4, st: { new: 2, done: 2 }, rn: 2, rs: 7200 }, nw: [['snake', '2026-12-01', 12, 5]],
        bld: [['10.12345', '2026-11-20', 6, 3], ['9.12000', '2026-11-01', 2, 1]], rel: { v: 10, d0: '2026-11-20', d90: '2026-11-23' },
        cons: [['2026-12-01', 50, 20, 5, 15]], pgs: { since: '2026-11-30T10:00:00Z', rows: [['admin_data', 69, 8955.4, 129.79, 1531.7], ['username_check', 1000, 500, 0.5, 20]] },
        cg: { g: 10, g2a: 4, gsend: 2, gedit: 3, gadd: 1, gappr: 1, glink: 1, gdesc: 5, gtm: 2, arch: { dm: 3, group: 1 }, mute: { dm: 2, group: 2 }, clr: 1, rcpt: 6, ls: { everyone: 20, friends: 3, nobody: 2 }, gask: 4, dmt: { '604800': 3 }, smu: 4, sau: { all: 10, only: 2 } },
        nf: { fc: 12, fcn: 3, sc: 7, bd: 2, vl: 9, vn: 3, pc: 4, pca: 3, ch: 5, chp: 4, che: 2, stk: { '1': 3, '2-3': 2, '8-14': 1, '31+': 1 }, off: [['zzfeat', 'share', 25], ['zzoff', 'off', null]] },
        adb: [['desktop', 2, 6], ['phone', 2, 2]], sch: { days: { sch: 2, we: 1, hol: 0, part: 1 }, h: [['sch', 9, 12], ['sch', 17, 36], ['we', 15, 12], ['part', 9, 36]] },
        cal: [[1, 'holiday', 'A', '2027-02-13', '2027-02-28', 'Hiver'], [2, 'public', 'all', '2026-11-11', '2026-11-11', 'Armistice']] } };
    const WANT = { 51: { 'Game visits ended': '4', 'Ended within 30 seconds': '25 %' }, 52: { 'Average': '3 s', 'Game visits': '2' }, 53: { 'Players': '4', 'Back within 7 days': '25 %' },
      55: { 'Searches': '10', 'Followed by a game': '40 %', 'Retyped': '3' }, 56: { 'Favourites': '5', 'Games': '2' }, 57: { 'Pauses': '5', 'With the button': '2', 'With the key': '3' },
      58: { 'Player-days': '2', 'Average per player per day': '2.1 h', 'Playtime from players over 2 hours a day': '66.7 %' }, 59: { 'Players': '10', 'Came on 8 days or more': '20 %' },
      60: { 'Active 31 to 60 days ago': '10', 'Not seen in the last 30 days': '40 %', 'Back after a break': '3' }, 62: { 'Active accounts': '10', 'With at least one friend': '60 %', 'Hide their online status': '20 %' },
      63: { 'Senders per day': '6', 'Messages per sender': '5', 'Private messages': '20', 'Group messages': '10', 'Groups with messages': '2' }, 64: { 'Turns': '10', 'Answered': '70 %', 'Average time to answer': '1.7 min' },
      65: { 'Reactions': '10', 'Edits': '4', 'Deletions': '2' }, 66: { 'Calls': '5', 'Answered': '80 %', 'Minutes talked': '15', 'Video calls': '2' },
      67: { 'Reports per 1,000 messages': '20', 'Reports per 1,000 player-days': '100', 'Average time to close': '1 h', 'Open now': '3', 'Reported by 3 or more players': '1' },
      68: { 'Actions': '4', 'Per day': '4' }, 69: { 'Downloads': '5', 'Stopped by the limit': '1' }, 70: { 'Ideas': '4', 'Answered': '50 %', 'Average time to answer': '1 h' }, 71: { 'Sessions': '10', 'Crash-free sessions': '90 %' },
      72: { 'Slower than 200 ms': '50 %', 'Stable layout (under 0.1)': '75 %' }, 73: { 'Breaks per session': '0.5', 'Sessions with a break': '25 %' },
      74: { 'Players in the last 30 days': '50', 'Average players per day': '40', 'Sessions': '8', 'Screens viewed': '40', 'Average session': '1.7 min' },
      76: { 'Openings': '4', 'Opened by itself': '3', 'Opened from the menu': '1', 'Average time open': '10 s' }, 77: { 'Seen': '5', 'Closed': '2', 'Sessions reached on days with one': '62.5 %' },
      78: { 'Newest release': '10', 'Sessions on the newest version, last day': '75 %', 'Days until 90% ran the newest release': '3' }, 79: { 'Failures': '3', 'Games': '2' },
      80: { 'At least 160 px free': '75 %', 'At least 300 px free': '25 %', 'Time in fullscreen': '25 %', 'Time in theater': '10 %' }, 81: { 'Estimated impressions': '24', 'Per session': '3', 'Per day': '24' },
      82: { 'Bar shown': '50', 'Allowed statistics': '62.5 %', 'Only essentials': '37.5 %', 'Choices per bar shown': '80 %' }, 83: { 'Reset emails sent': '8', 'New passwords saved': '4', 'Resets completed': '50 %' },
      84: { 'Refusals': '9', 'Names accepted': '10', 'Most common rule': 'Already taken' }, 85: { 'Accounts created': '4', 'Sources': '3', 'Played a game first': '75 %' },
      86: { 'Accounts created': '4', 'In the first visit': '66.7 %', 'Within a week': '100 %', 'Average time': '43.3 min' }, 87: { 'Functions': '2', 'Most total time': 'admin_data', 'Slowest on average': 'admin_data · 130 ms' },
      88: { 'Ratings': '10', 'Average rating': '4.2 / 5', '3 stars or fewer': '20 %', 'Reconnections per call': '0.6' }, 89: { 'Calls': '20', 'Group calls': '8', 'Raised a hand': '20 %', 'Shared the screen': '25 %' },
      90: { 'Calls': '20', 'Moved the window': '50 %', 'Minimised to a bubble': '30 %', 'Picture-in-picture': '10 %' },
      91: { 'Connected': '90 %', 'Failed to connect': '2', 'Average time to connect': '3 s', 'Calls with a reconnection': '33.3 %', 'Reconnections per call': '0.5' },
      92: { 'Voice messages': '10', 'In private chats': '6', 'In groups': '4', 'Average length': '14 s', 'Listen once': '20 %' },
      93: { 'Polls': '4', 'Votes': '9', 'Options per poll': '3', 'Several answers allowed': '25 %', 'Members who voted': '25 %' },
      94: { 'Sent to open once': '5', 'Opened': '3', 'Average time to open': '43 s', 'Openings': '4', 'Sent with a timer on': '7', 'Locations shared': '4', 'Exact locations': '25 %' },
      95: { 'Stories': '6', 'Views': '12', 'Views per story': '2', 'Quick reactions': '3', 'Replies': '2', 'Reported': '1' },
      96: { 'Links created': '3', 'Turned off': '1', 'Links opened': '10', 'Joined': '30 %', 'Approved': '2' },
      97: { 'Groups': '10', 'More than one admin': '40 %', 'Archived chats': '4', 'Muted chats': '4', 'Read receipts off': '6' },
      98: { 'List opened': '7', 'Clicked in the list': '5', 'Pop-ups clicked': '3' },
      99: { 'Friend codes now': '12', 'Profiles with a showcase': '7', 'Recaps opened': '5', 'Play requests answered': '75 %', 'Streaks going on': '7' },
      100: { 'Tickets': '10', 'Reopened': '2', 'Reopened per 100 closed': '25', 'Reopened by the player': '50 %', 'Most common topic': 'No topic given' },
      101: { 'Sessions checked': '12', 'With an ad blocker': '33.3 %', 'On computers': '25 %', 'On phones': '50 %' },
      102: { 'Refusals': '5', 'Per day': '5', 'Usernames': '1', 'Polls and stories': '3' },
      103: { 'School days': '1', 'Weekends': '0.5', 'Holidays': '–', 'Some zones on holiday': '1.5', 'Busiest hour on school days': '17:00' } };
    const TXT = { 54: '2 h', 61: '50 %', 75: '12', 76: '50', 78: '12,345', 83: 'otp_expired', 85: '0.67', 87: '1.53 s', 88: 'Could not hear', 89: 'Muted someone', 90: 'Speaker', 91: 'Through the relay', 94: '24 hours', 95: 'Everyone except some', 96: 'Only looked', 97: 'Admins approve joins from links', 98: 'Game invitation', 99: 'Part of the players', 100: 'Report a player', 101: 'Tablet', 102: 'Group names', 103: 'Public holiday · All zones' };
    await V.page.evaluate(() => window.gpI18n && gpI18n.set && gpI18n.set('en'));
    await V.page.evaluate(p => { const o = Ameplay.statsData.rpc; window.__sdRpc = o; Ameplay.statsData.rpc = async (f, b) => f === 'admin_measures' ? JSON.parse(JSON.stringify(p)) : o(f, b); Ameplay.statsData.refresh(); }, SYN);
    await V.page.waitForFunction(() => Ameplay.statsData.data && Ameplay.statsData.data.zzsyn, null, { timeout: 30000 });
    await sleep(500);
    const got = await V.page.evaluate(() => { const o = {}; document.querySelectorAll('.sd-card').forEach(c => { const n = +c.dataset.sdn; if (n < 51) return; o[n] = { k: {}, t: c.textContent.replace(/\s+/g, ' ') }; c.querySelectorAll('.sd-kpi').forEach(k => { o[n].k[k.querySelector('span').textContent] = k.querySelector('b').textContent.replace(/\s+/g, ' '); }); }); return o; });
    for (const [n, w] of Object.entries(WANT)) for (const [l, v] of Object.entries(w)) must(got[n] && got[n].k[l] === v, `${n} ${l} drawn from its keys: ${got[n] && got[n].k[l]} (want ${v})`);
    for (const [n, v] of Object.entries(TXT)) must(got[n] && got[n].t.includes(v), `${n} shows ${v}`);
    must(got[102] && got[102].t.includes('counted only for players who allow statistics'), '102 says the refusals are counted only for players who allow statistics');
    await V.page.evaluate(() => { Ameplay.statsData.rpc = window.__sdRpc; });
    log.push('D: Data view drawn, filtered, sorted, exported; screenshots in ' + SHOTS);
    log.push('E: measures 51 to 103 drawn from a known set of keys');

    const C = await lib.player(b, 'ann', { viewport: { width: 1366, height: 900 }, init: NOPAD });
    const pc = C.page;
    const fl0 = sql(`select coalesce(banner, '') || '|' || coalesce(banner_level, '') || '|' || coalesce(banner_until::text, '') from public.site_flags where id = 1`);
    const sv0 = sql(`select coalesce(seen_version::text, 'null') from public.profiles where username = 'ann_player'`) || 'null';
    try {
      sql(`update public.profiles set seen_version = 1 where username = 'ann_player'`);
      await pc.evaluate(() => localStorage.setItem('gameplay:seen', '1'));
      await pc.reload();
      await C.ready();
      await pc.waitForFunction(() => typeof Ameplay.analytics.sink === 'function', null, { timeout: 20000 }).catch(() => {});
      await pc.evaluate(() => { const A = Ameplay.analytics, s0 = A.sink; window.zzCe = []; A.sink = x => { window.zzCe.push(...x.map(e => Object.assign({}, e))); return s0(x); }; });
      await pc.waitForSelector('#clp:not([hidden])', { timeout: 20000 }).catch(() => {});
      await sleep(1200);
      await pc.evaluate(() => { const x = document.querySelector('#clp [data-clx]'); if (x) x.click(); });
      await sleep(600);
      await pc.evaluate(() => document.getElementById('clopen').click());
      await sleep(1300);
      await pc.evaluate(() => { const x = document.querySelector('#clp [data-clx]'); if (x) x.click(); });
      await sleep(600);
      sql(`update public.site_flags set banner = 'zz stats banner ${R}', banner_level = 'info', banner_until = null where id = 1`);
      await pc.evaluate(() => Ameplay.debug.site.load());
      await pc.waitForSelector('#sfbar:not([hidden]) .sfb-info', { timeout: 15000 }).catch(() => {});
      await sleep(1600);
      await pc.evaluate(() => { const x = document.querySelector('#sfbar [data-sfhide]'); if (x) x.click(); });
      await sleep(300);
    } finally {
      const [bn0, lv0, un0] = fl0.split('|');
      sql(`update public.site_flags set banner = ${bn0 ? `'${bn0.replace(/'/g, "''")}'` : 'null'}, banner_level = ${lv0 ? `'${lv0}'` : 'null'}, banner_until = ${un0 ? `'${un0}'` : 'null'} where id = 1`);
    }
    await pc.evaluate(() => { const a = document.querySelector('a[data-id]'); if (a) { const i = document.createElement('img'); i.src = '/zz-missing-cover.png'; i.alt = ''; a.append(i); } });
    await pc.evaluate(() => scrollTo(0, 0));
    await sleep(2500);
    await C.openGame('snake', 1500);
    await C.startGame();
    await sleep(4500);
    await pc.evaluate(() => Ameplay.debug.close());
    await sleep(800);
    await hide(pc);
    await sleep(500);
    const ce = await pc.evaluate(() => (window.zzCe || []).concat(Ameplay.analytics.events()).filter(e => ['whatsnew', 'banner', 'img_fail', 'game_quit', 'sess_sum'].includes(e.e)).map(e => [e.e, e.p, e.s]));
    const CE = k => ce.filter(x => x[0] === k).map(x => x[1]);
    const wn = CE('whatsnew'), rel = (wn[0] || {}).v;
    must(Number.isInteger(rel) && rel > 0 && wn.some(x => x.how === 'auto' && x.v === rel) && wn.some(x => x.how === 'menu' && x.v === rel && x.sec >= 1), 'What\'s new openings are recorded with the release and how it was opened: ' + JSON.stringify(wn));
    const bn = CE('banner');
    must(bn.some(x => x.act === 'view' && x.lv === 'info' && x.h) && bn.some(x => x.act === 'close' && x.lv === 'info'), 'an announcement seen and closed is recorded: ' + JSON.stringify(bn));
    must(CE('img_fail').some(x => /^[a-z0-9-]+$/.test(x.game)), 'a cover picture that fails to load is recorded with its game: ' + JSON.stringify(CE('img_fail')));
    const gq2 = CE('game_quit').filter(x => x.game === 'snake').pop() || {};
    must(gq2.vsec >= 3 && gq2.side >= 160 && gq2.fss === 0 && gq2.ths >= 0 && gq2.vsd >= 1 && gq2.vpz === 0 && gq2.vov === 0, 'game_quit carries time on screen, room beside the game, fullscreen and theater seconds: ' + JSON.stringify(gq2));
    const ss2 = CE('sess_sum').pop() || {};
    must(ss2.rel === rel && /^\d{1,4}\.\d{1,9}$/.test(ss2.bld || '') && ss2.vtop >= 1, 'the session summary carries the site version and seconds at the top of the home page: ' + JSON.stringify({ rel: ss2.rel, bld: ss2.bld, vtop: ss2.vtop, vrow: ss2.vrow }));
    const sid = (ce.find(x => x[0] === 'whatsnew') || [])[2] || 'none';
    await flush(pc);
    await sleep(1500);
    const kept = sql(`select string_agg(distinct event, ',' order by event) from public.analytics_events where session_id = '${String(sid).replace(/[^a-z0-9]/g, '')}' and event in ('whatsnew', 'banner', 'img_fail')`);
    must(kept === 'banner,img_fail,whatsnew', 'the database keeps the three new events: ' + kept);
    const D2 = await lib.visitor(b, { init: NOPAD });
    await D2.goto('', 800);
    await D2.page.evaluate(() => { const t = document.getElementById('ckterms'); if (t && !t.checked) t.click(); const x = document.querySelector('[data-ckc="essential"]'); if (x) x.click(); });
    await sleep(600);
    await D2.page.evaluate(() => document.getElementById('clopen').click());
    await sleep(1200);
    await D2.page.evaluate(() => { const x = document.querySelector('#clp [data-clx]'); if (x) x.click(); });
    await sleep(300);
    await hide(D2.page);
    await sleep(300);
    const none = await D2.page.evaluate(() => Ameplay.analytics.events().length);
    must(none === 0, 'with "Only essentials" nothing is queued: ' + none);
    await D2.close();
    await C.close();
    sql(`update public.profiles set seen_version = ${/^\d+$/.test(sv0) ? sv0 : 'null'} where username = 'ann_player'`);
    log.push('F: client events for What\'s new, announcements, cover failures, time on screen of places and the site version; nothing with "Only essentials"');

    sql(`delete from private.analytics_rate where k like 'cn:%' or k like 'sec:%'`);
    const dG = sql(`select (now() at time zone 'Europe/Paris')::date`), cnt = k => num(`select coalesce(sum(n), 0) from private.sd_consent where day = '${dG}' and k = '${k}'`);
    const sec0 = num(`select coalesce(max(id), 0) from private.sd_sec`), sh0 = cnt('shown'), es0 = cnt('essential');
    const secRows = () => sql(`select kind || '|' || method || '|' || ok || '|' || code || '|' || coalesce(uid::text, '-') || '|' || coalesce(ip_h, '-') || '|' || coalesce(acct, '-') from private.sd_sec where id > ${sec0} order by id`).split('\n').filter(Boolean);
    const jwtSub = a => { const t = String(a || '').replace(/^Bearer\s+/i, '').split('.'); if (t.length !== 3) return null; try { return JSON.parse(Buffer.from(t[1], 'base64').toString('utf8')).sub || null; } catch (e) { return null; } };
    const G = await lib.visitor(b, { init: NOPAD });
    const pg = G.page, ckq = [];
    pg.on('request', q => { if (/\/rpc\/consent_note/.test(q.url())) ckq.push([q.postData() || '', q.headers()['authorization'] || '']); });
    await G.goto('', 800);
    await sleep(2500);
    await pg.evaluate(() => { const t = document.getElementById('ckterms'); if (t && !t.checked) t.click(); const x = document.querySelector('[data-ckc="essential"]'); if (x) x.click(); });
    await sleep(1500);
    must(cnt('shown') - sh0 >= 1 && cnt('essential') - es0 === 1, `the statistics choice counter grows when the bar is shown and when "Only essentials" is chosen (${cnt('shown') - sh0}, ${cnt('essential') - es0})`);
    must(ckq.length >= 2 && ckq.every(([x, a]) => /^\{"p_k":"(shown|essential)"\}$/.test(x) && !jwtSub(a)), 'the counter request carries the choice only, with no account token: ' + JSON.stringify(ckq.map(x => x[0])));
    await pg.waitForSelector('#aumodal:not([hidden])', { timeout: 30000 }).catch(() => {});
    must(num(`select count(*) from public.profiles where username = 'ann_player'`) === 1, 'the name used for the taken check exists');
    await pg.evaluate(() => { const m = document.querySelector('[data-aumode="up"]'); if (m) m.click(); });
    await sleep(500);
    await pg.fill('#auupemail', `zz-su-${R}@example.com`);
    await pg.fill('#auupemail2', `zz-su-${R}@example.com`);
    await pg.fill('#auuppass', 'Passw0rd-zz9q');
    await pg.fill('#auuser', 'ab');
    await pg.evaluate(() => document.getElementById('auupform').requestSubmit());
    await sleep(800);
    await pg.fill('#auuser', 'ann_player');
    await pg.evaluate(() => document.getElementById('auupform').requestSubmit());
    await sleep(3000);
    await pg.evaluate(() => { const m = document.querySelector('[data-aumode="in"]'); if (m) m.click(); });
    await sleep(400);
    await pg.evaluate(() => document.getElementById('auforgot').click());
    await sleep(500);
    await pg.fill('#aremail', `zz-reset-${R}@example.com`);
    await pg.evaluate(() => document.getElementById('aurform').requestSubmit());
    await sleep(3500);
    await pg.evaluate(() => { const c = document.getElementById('accode'); if (c) { c.value = '000000'; c.dispatchEvent(new Event('input', { bubbles: true })); } });
    await sleep(3500);
    const cf = api.conf();
    await pg.evaluate(async ([u, k]) => { try { await fetch(u + '/auth/v1/user', { method: 'PUT', headers: { apikey: k, 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'Passw0rd-zz9q' }) }); } catch (e) {} }, [cf.url, cf.key]);
    await sleep(2000);
    await G.close();
    const P2 = await lib.player(b, 'ann', { init: NOPAD });
    await P2.page.evaluate(() => document.getElementById('unedit').click());
    await sleep(500);
    await P2.page.fill('#unew', 'ab');
    await sleep(3500);
    await P2.page.fill('#unew', 'bob_player');
    await sleep(4500);
    await P2.close();
    const SR = secRows(), has = re => SR.some(x => re.test(x));
    must(has(/^name\|signup\|false\|short\|-\|-\|anon$/) && has(/^name\|signup\|false\|taken\|-\|-\|anon$/), 'a name refused at sign-up is noted with its rule, locally (too short) and by the server (taken), with no account and no address: ' + SR.filter(x => x.startsWith('name')).join(' '));
    must(has(/^name\|rename\|false\|short\|-\|-\|user$/) && has(/^name\|rename\|false\|taken\|-\|-\|user$/), 'a name shown as refused when renaming (typing stopped) is noted with its rule and the account type only, locally (too short) and from the server answer (taken): ' + SR.filter(x => x.startsWith('name|rename')).join(' '));
    must(SR.filter(x => /^name\|signup\|false\|short/.test(x)).length === 1, 'the same rule is noted once per visit');
    must(has(/^recover\|email\|(true|false)\|/), 'a reset email asked for is noted: ' + SR.filter(x => x.startsWith('recover')).join(' '));
    must(has(/^verify\|recovery\|false\|[a-z0-9_]+\|/), 'a wrong reset code is noted as a reset step, not as a sign-up confirmation: ' + SR.filter(x => x.startsWith('verify')).join(' '));
    must(has(/^password\|settings\|false\|[a-z0-9_]+\|/), 'a refused password change is noted: ' + SR.filter(x => x.startsWith('password')).join(' '));
    must(!SR.some(x => /zz-|@|ann_player|\bab\b/.test(x)), 'no email address or name is kept in the notes');
    must(num(`select count(*) from public.profiles where username = 'ann_player'`) === 1 && num(`select count(*) from auth.users where email like 'zz-su-${R}%'`) === 0, 'no account was created by the refused sign-ups');
    sql(`delete from private.sd_sec where id > ${sec0} and kind in ('name', 'recover', 'verify', 'password') and uid is null`);
    log.push('G: statistics choice counter, password reset steps and refused usernames noted with no address, name or text');
    const bH = await lib.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
    try {
      const until = async (fn, ms) => { const t0 = Date.now(); for (;;) { const r = await fn().catch(() => null); if (r) return r; if (Date.now() - t0 > ms) return null; await sleep(250); } };
      sql(`delete from private.rate_hits where action in ('call', 'call_to', 'call_h')`);
      sql(`update private.call_people set state = case when state = 'ringing' then 'missed' else 'left' end, left_at = now() where state in ('ringing', 'in')`);
      sql(`update private.calls set ended_at = now() where ended_at is null`);
      const UB = sql(`select id from public.profiles where username = 'bob_player'`), H0 = sql(`select now()`);
      const ca = await lib.player(bH, 'ann', { init: NOPAD }), cb = await lib.player(bH, 'bob', { init: NOPAD });
      for (const v of [ca, cb]) {
        await v.page.waitForFunction(() => typeof Ameplay.analytics.sink === 'function' && Ameplay.calls && Ameplay.calls.start, null, { timeout: 30000 }).catch(() => {});
        await v.page.evaluate(() => { localStorage.removeItem('gameplay:callwin'); const A = Ameplay.analytics, s0 = A.sink; window.zzCe = []; A.sink = x => { window.zzCe.push(...x.map(e => Object.assign({}, e))); return s0(x); }; });
      }
      await until(async () => num(`select count(*) from private.presence_now where user_id in (select id from public.profiles where username in ('ann_player', 'bob_player')) and at > '${H0}'`) === 2, 30000);
      await sleep(2000);
      await ca.page.evaluate(u => Ameplay.calls.start({ kind: 'dm', id: u }, { video: true }), UB);
      await until(() => cb.page.evaluate(() => { const e = document.querySelector('#clin [data-cl="acc"]'); return !!e && !!e.offsetWidth; }), 25000);
      await cb.page.click('#clin [data-cl="acc"]');
      const up = v => until(async () => { const s = await v.page.evaluate(() => Ameplay.calls.stats()); return s && s.state === 'live' && s.peers.some(p => p.up) ? s : null; }, 40000);
      const live = !!(await up(ca)) && !!(await up(cb));
      must(live, 'H: a real call between two players connects');
      await sleep(1500);
      const hd = await ca.page.evaluate(() => { const e = document.querySelector('#clw .cl-hd'); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
      if (hd) { await ca.page.mouse.move(hd.x, hd.y); await ca.page.mouse.down(); for (let i = 1; i <= 16; i++) await ca.page.mouse.move(hd.x - 120 * i / 16, hd.y + 60 * i / 16); await ca.page.mouse.up(); await sleep(400); }
      await ca.page.click('#clw [data-cl="cam"]').catch(() => {});
      await sleep(800);
      await ca.page.click('#clw [data-cl="min"]').catch(() => {});
      await sleep(800);
      await ca.page.evaluate(() => Ameplay.calls.hangup()).catch(() => {});
      await until(async () => !(await ca.page.evaluate(() => Ameplay.calls.active())) && !(await cb.page.evaluate(() => Ameplay.calls.active())), 15000);
      await sleep(3500);
      const sums = v => v.page.evaluate(() => (window.zzCe || []).concat(Ameplay.analytics.events()).filter(e => e.e === 'call_sum').map(e => e.p));
      const SA = await sums(ca), SB2 = await sums(cb), pa = SA[0] || {}, pb = SB2[0] || {};
      must(SA.length === 1 && SB2.length === 1, `H: each player's browser sends one call summary when the call ends (${SA.length}, ${SB2.length})`);
      must(pa.out === 1 && pa.k === 'dm' && pa.v === 1 && pa.con === 1 && /^(direct|relay|mixed)$/.test(pa.rt) && pa.sec >= 1 && pa.ct == null, `H: the caller's summary: outgoing private video call, connected, route, length, no time to connect (${JSON.stringify(pa)})`);
      must(pa.mv >= 1 && pa.cam === 1 && pa.min === 1, `H: the caller moved the window, paused the camera and minimised it (${pa.mv}, ${pa.cam}, ${pa.min})`);
      must(pb.out === 0 && pb.con === 1 && pb.ct >= 0 && pb.ct < 60000 && !pb.mv && !pb.min, `H: the person who answered: connected, time from answering to the connection, no window action (${JSON.stringify(pb)})`);
      const raw = JSON.stringify(SA.concat(SB2));
      must(!/[0-9a-f]{8}-[0-9a-f]{4}-|ann_player|bob_player|"id"|"conv"|"u"/.test(raw), 'H: the summaries carry counts and short codes only, no call, conversation or player id and no name');
      await ca.close(); await cb.close();
    } finally { await bH.close().catch(() => {}); }
    log.push('H: a real call sends one summary per player when it ends: window moved and minimised, camera paused, connection and time to connect, no id or name');

    const NI = await lib.player(b, 'ann', { viewport: { width: 1366, height: 900 }, init: NOPAD });
    try {
      const np = NI.page;
      await np.waitForFunction(() => typeof Ameplay.analytics.sink === 'function' && !!document.querySelector('#nbtn'), null, { timeout: 30000 }).catch(() => {});
      await np.evaluate(() => { const A = Ameplay.analytics, s0 = A.sink; window.zzNe = []; A.sink = x => { window.zzNe.push(...x.map(e => Object.assign({}, e))); return s0(x); }; });
      const ua = await acct('ann'), ub = await acct('bob');
      await sleep(1500);
      await api.rpc('dm_send', { p_to: ua.uid, p_kind: 'text', p_body: 'zz notification test' }, ub.token);
      await np.waitForSelector('#ntst .nt[data-i="0"]', { timeout: 60000 });
      await np.click('#ntst .nt[data-i="0"] .nt-t');
      await sleep(600);
      await np.keyboard.press('Escape');
      await sleep(300);
      await np.click('#nbtn');
      await np.waitForSelector('#nlist .nrow', { timeout: 10000 });
      await np.click('#nlist .nrow');
      await sleep(600);
      const ne = await np.evaluate(() => (window.zzNe || []).concat(Ameplay.analytics.events()).filter(e => e.e === 'notif').map(e => e.p));
      must(ne.filter(p => p.a === 'toast' && p.k === 'dm').length === 1, 'I: a click on a pop-up notification is counted with its kind: ' + JSON.stringify(ne));
      must(ne.filter(p => p.a === 'open').length === 1, 'I: opening the notification list is counted once');
      must(ne.filter(p => p.a === 'click' && p.k === 'dm').length === 1, 'I: a click in the list is counted with its kind');
      must(ne.length && ne.every(p => Object.keys(p).every(k => k === 'a' || k === 'k')), 'I: the notification events carry the action and the kind only, never the text or who sent it');
    } finally { await NI.close().catch(() => {}); try { sql(`delete from public.dms where body = 'zz notification test' and group_id is null`); } catch (e) {} }
    log.push('I: opening the notification list and clicking a notification (list or pop-up) send the kind only');

    const until2 = async (fn, ms) => { const t0 = Date.now(); for (;;) { const r = await fn().catch(() => null); if (r) return r; if (Date.now() - t0 > ms) return null; await sleep(250); } };
    const ADB = () => { try { Object.defineProperty(navigator, 'getGamepads', { value: () => [], configurable: true }); } catch (e) {} const t0 = Date.now(), iv = setInterval(() => { if (Date.now() - t0 > 60000) clearInterval(iv); if (document.head && !document.getElementById('zzadb')) { const st = document.createElement('style'); st.id = 'zzadb'; st.textContent = '.adsbox{display:none!important}'; document.head.append(st); } }, 30); };
    const dJ = sql(`select (now() at time zone 'Europe/Paris')::date`), adbN = k => num(`select coalesce(sum(n), 0) from private.sd_adb where day = '${dJ}' and dev = 'desktop' and k = '${k}'`);
    sql(`delete from private.analytics_rate where k like 'ab:%'`);
    const on0 = adbN('on'), off0 = adbN('off'), abq = [], sids = [];
    for (const init of [ADB, NOPAD]) {
      const Q = await lib.player(b, 'ann', { viewport: { width: 1366, height: 900 }, init, setup: v => v.page.on('request', q => { if (/\/rpc\/adb_note/.test(q.url())) abq.push([q.postData() || '', q.headers()['authorization'] || '']); }) });
      await until2(async () => abq.length >= (init === ADB ? 1 : 2), 25000);
      sids.push(await Q.page.evaluate(() => Ameplay.analytics.session));
      await flush(Q.page).catch(() => {});
      await Q.close();
    }
    must(adbN('on') - on0 === 1 && adbN('off') - off0 === 1, `J: the ad-blocker check adds one session with a blocker (test element hidden) and one without to the day totals (${adbN('on') - on0}, ${adbN('off') - off0})`);
    must(abq.length === 2 && abq.every(([x, a]) => /^\{"p_dev":"desktop","p_on":(true|false)\}$/.test(x) && !jwtSub(a)), 'J: the check sends the device class and yes or no only, without the account token: ' + JSON.stringify(abq.map(x => x[0])));
    must(!num(`select count(*) from public.analytics_events where session_id in ('${sids.join("','")}') and props ? 'adb'`), 'J: the answer is not kept with the session events');
    log.push('J: ad-blocker check once per session, counted in day totals with no account');

    const bw = sql(`select word from private.name_words where kind = 'bad' and mode = 'any' and length(word) between 4 and 10 order by word limit 1`);
    must(!!bw, 'J: a blocked word exists for the test');
    const sec7 = num(`select coalesce(max(id), 0) from private.sd_sec`);
    sql(`delete from private.analytics_rate where k like 'sec:%'`);
    const GJ = sql(`select gen_random_uuid()`), cfJ = api.conf(), uaJ = await acct('ann');
    sql(`insert into public.chat_groups (id, name, created_by) values ('${GJ}', 'zz poll ${R}', '${uaJ.uid}'); insert into public.chat_members (group_id, user_id, role) values ('${GJ}', '${uaJ.uid}', 'admin');`);
    const WR = () => sql(`select method || '|' || ok || '|' || code || '|' || coalesce(uid::text, '-') || '|' || coalesce(ip_h, '-') || '|' || coalesce(acct, '-') from private.sd_sec where id > ${sec7} and kind = 'word' order by id`).split('\n').filter(Boolean);
    const refuse = async pg => {
      await pg.waitForFunction(w => { const r = Ameplay.nameCheck('zz ' + w + ' zz'); return !!(r && r.ready); }, bw, { polling: 250, timeout: 30000 });
      await pg.evaluate(w => Ameplay.nameCheck('zz ' + w + ' zz'), bw);
      const st = await pg.evaluate(async ([u, k, t, to, w]) => { const r = await fetch(u + '/rest/v1/rpc/chat_send', { method: 'POST', headers: { apikey: k, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_kind: 'group', p_id: to, p_type: 'poll', p_body: null, p_meta: { q: 'zz ' + w, opts: ['zz a', 'zz b'] } }) }); return r.status + ' ' + (await r.text()).slice(0, 120); }, [cfJ.url, cfJ.key, uaJ.token, GJ, bw]);
      await pg.evaluate(() => document.getElementById('unedit').click());
      await sleep(500);
      await pg.fill('#unew', ('zz' + bw).slice(0, 16));
      await sleep(4500);
      await pg.keyboard.press('Escape');
      await sleep(300);
      return st;
    };
    const wq = [], EJ = await lib.player(b, 'ann', { viewport: { width: 1366, height: 900 }, init: NOPAD, consent: 'essential', setup: v => v.page.on('request', q => { if (/\/rpc\/sec_note/.test(q.url()) && /"p_kind":"word"/.test(q.postData() || '')) wq.push(1); }) });
    let est = '', eok = false;
    try { eok = await EJ.page.evaluate(() => !!Ameplay.analytics.consent && !Ameplay.analytics.consent.analytics); est = await refuse(EJ.page); await sleep(2000); } finally { await EJ.close().catch(() => {}); }
    const wr0 = WR();
    must(eok && /^400 /.test(est) && /bad_words/.test(est) && !wq.length && !wr0.length, `J: with statistics refused ("Only essentials"), the same refusals (story, poll, username) send nothing and nothing is counted (${eok ? 'essentials' : 'consent not set'}, ${wq.length} requests, ${wr0.length} notes)`);
    const WJ = await lib.player(b, 'ann', { viewport: { width: 1366, height: 900 }, init: NOPAD });
    try {
      const wp = WJ.page;
      const pst = await refuse(wp);
      const wr = await until2(async () => { const r = WR(); return r.length >= 3 ? r : null; }, 15000) || WR();
      must(/^400 /.test(pst) && /bad_words/.test(pst), 'J: the server refuses a poll with a blocked word: ' + pst.replace(bw, '*'));
      must(['story', 'poll', 'username'].every(m => wr.filter(x => x === m + '|false|bad|-|-|user').length === 1), 'J: for a player who allows statistics, a refusal of the word filter is counted once each for a story (checked in the browser), a poll (refused by the server) and a username, with the account type only: ' + wr.join(' '));
      must(wr.length === 3, 'J: the same refused text is noted once per visit: ' + wr.length);
      must(!sql(`select string_agg(code || method, '') from private.sd_sec where id > ${sec7}`).includes(bw), 'J: the refused text is never kept');

      await wp.evaluate(() => document.querySelector('#pmenu [data-go="msupport"]').click());
      await wp.waitForFunction(() => { const f = document.querySelector('#tks .tk-new'), o = document.querySelector('#tks .tk-open'); return !!f && (!f.hidden || (!!o && !o.hidden)); }, null, { polling: 250, timeout: 30000 });
      await wp.evaluate(() => { const f = document.querySelector('#tks .tk-new'); if (f.hidden) document.querySelector('#tks .tk-open').click(); });
      const opts = await wp.evaluate(() => [...document.querySelectorAll('#tks .tk-topic-in option')].map(o => o.value).join(','));
      must(opts === ',account,game,chat,idea,other', 'J: the ticket form offers an optional topic: ' + opts);
      await wp.fill('#tks .tk-subj-in', 'zz topic ' + R);
      await wp.selectOption('#tks .tk-topic-in', 'game');
      await wp.fill('#tks .tk-body-in', 'zz topic test');
      await wp.evaluate(() => document.querySelector('#tks .tk-new').requestSubmit());
      const tt = await until2(async () => sql(`select t.topic || '|' || coalesce(s.topic, '-') from public.tickets t left join private.sd_ticket s on s.ticket_id = t.id where t.subject = 'zz topic ${R}'`) || null, 20000);
      must(tt === 'game|game', 'J: the topic chosen in the form is kept with the ticket and in the statistics: ' + tt);
      must(await wp.evaluate(() => (document.querySelector('#tks .tk-topic-in') || {}).value === ''), 'J: the topic is cleared after sending');
    } finally { await WJ.close().catch(() => {}); try { sql(`delete from private.sd_sec where id > ${sec7} and kind in ('word', 'name') and uid is null`); } catch (e) {} try { sql(`delete from private.sd_ticket_ev where ticket_id in (select id from public.tickets where subject = 'zz topic ${R}'); delete from private.sd_ticket where ticket_id in (select id from public.tickets where subject = 'zz topic ${R}'); delete from public.tickets where subject = 'zz topic ${R}'`); } catch (e) {} try { sql(`delete from public.chat_groups where id = '${GJ}'`); } catch (e) {} }
    log.push('J: word filter refusals noted without the text, ticket topic from the form');

    const lb = 'zz cal ' + R, sel = '#sd-m103 .sd-cal';
    await V.page.setViewportSize({ width: 1366, height: 900 });
    await V.page.evaluate(() => Ameplay.statsData.refresh());
    await V.page.waitForFunction(q => !!document.querySelector(q), sel, { polling: 250, timeout: 60000 });
    await V.page.evaluate(q => { const c = document.querySelector(q); c.open = true; c.querySelector('[data-sdcal-add]').click(); }, sel);
    must(/first and last day/.test(await V.page.evaluate(q => document.querySelector(q + ' .sd-cal-n').textContent, sel)), 'J: the calendar form asks for both days');
    await V.page.evaluate(([q, l]) => { const c = document.querySelector(q), f = k => c.querySelector(`[data-sdcal="${k}"]`); f('kind').value = 'holiday'; f('zone').value = 'B'; f('d0').value = '2031-01-06'; f('d1').value = '2031-01-07'; f('label').value = l; c.querySelector('[data-sdcal-add]').click(); }, [sel, lb]);
    const cr = await until2(async () => sql(`select kind || '|' || zone || '|' || d0 || '|' || d1 from private.sd_cal where label = '${lb}'`) || null, 20000);
    must(cr === 'holiday|B|2031-01-06|2031-01-07', 'J: an admin adds a holiday period from the Data view: ' + cr);
    const shown = await V.page.waitForFunction(([q, l]) => { const c = document.querySelector(q); return !!c && c.open && [...c.querySelectorAll('.sd-cal-l li')].some(li => li.textContent.includes(l)); }, [sel, lb], { polling: 250, timeout: 30000 }).then(() => true, () => false);
    must(shown, 'J: the new period is listed and the calendar stays open');
    await V.page.evaluate(([q, l]) => { const li = [...document.querySelectorAll(q + ' .sd-cal-l li')].find(x => x.textContent.includes(l)); li.querySelector('[data-sdcal-del]').click(); }, [sel, lb]);
    const gone = await until2(async () => num(`select count(*) from private.sd_cal where label = '${lb}'`) === 0, 20000);
    must(gone, 'J: the admin removes it again');
    must(num(`select count(*) from public.admin_log where action = 'sd_cal' and detail ->> 'act' in ('add', 'delete') and at > now() - interval '5 minutes'`) >= 2, 'J: both changes are in the admin log');
    log.push('J: holiday calendar edited from the Data view');
  } catch (e) {
    results.push(['-', 'run', String(e && e.message || e).slice(0, 400), '', false]);
  }
  await b.close().catch(() => {});
  const bad = results.filter(r => !r[4]);
  const measures = new Set(results.filter(r => typeof r[0] === 'number').map(r => r[0]));
  for (const r of results) console.log((r[4] ? 'PASS ' : 'FAIL ') + String(r[0]).padStart(2) + ' ' + r[1] + ': got ' + r[2] + ', SQL says ' + r[3]);
  log.forEach(l => console.log('     ' + l));
  console.log((bad.length ? 'FAIL' : 'PASS') + ' stats_data: ' + (results.length - bad.length) + ' of ' + results.length + ' checks, measures covered ' + measures.size + ' of 50');
  process.exit(bad.length || measures.size < 50 ? 1 : 0);
})();
