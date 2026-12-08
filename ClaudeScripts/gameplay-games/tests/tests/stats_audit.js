const lib = require('../lib.js');
const fs = require('fs'), path = require('path');
const { api, USERS } = lib;
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const SHOTS = process.env.SHOT_DIR || path.join(require('os').tmpdir(), 'gp-stats-audit');
const P = 'zzaudit';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-At', '-F', '|'], { input: q, encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
const num = q => +(sql(q).split('\n').pop() || 0);
const results = [];
const near = (a, b) => Math.abs((+a || 0) - (+b || 0)) < 0.011 * Math.max(1, Math.abs(+b || 0));
const check = (n, what, got, want) => { const ok = Number.isInteger(+want) && Number.isInteger(+got) && !/\./.test(String(want)) ? +got === +want : near(got, want); results.push([n, what, got, want, ok]); return ok; };
const must = (n, c, m) => { results.push([n, m, c ? 'yes' : 'no', 'yes', !!c]); return !!c; };
const report = () => {
  const bad = results.filter(r => !r[4]);
  for (const r of results) console.log((r[4] ? 'PASS ' : 'FAIL ') + String(r[0]).padEnd(5) + ' ' + r[1] + ': got ' + r[2] + ', expected ' + r[3]);
  console.log((bad.length ? 'FAIL' : 'PASS') + ' stats_audit: ' + (results.length - bad.length) + ' of ' + results.length + ' checks');
  process.exit(bad.length ? 1 : 0);
};
const acct = async who => { const s = await api.login(USERS[who][0], USERS[who][1]); return { uid: s.user.id, token: s.access_token }; };

const WHO = { ann: 'ann_player', bob: 'bob_player', dan: 'adm_dan', own: 'tester1', test: 'gp_tester' };
const DEV = { desktop: { os: 'Windows', browser: 'Chrome', osv: 'Windows 10', brv: 'Chrome 131' }, phone: { os: 'Android', browser: 'Chrome', osv: 'Android 14', brv: 'Chrome 131' } };
const S = [
  { w: 'ann', k: 1, at: '17:00', dur: 900, dev: 'desktop', g: '2048', act: 600, search: 'tetris', fav: 1 },
  { w: 'ann', k: 2, at: '18:10', dur: 400, dev: 'desktop', g: '2048', act: 300 },
  { w: 'ann', k: 8, at: '20:00', dur: 1500, dev: 'desktop', g: 'chess', act: 1200, err: 1 },
  { w: 'ann', k: 15, at: '16:30', dur: 200, dev: 'desktop' },
  { w: 'bob', k: 1, at: '21:00', dur: 1500, dev: 'phone', g: 'chess', act: 1200 },
  { w: 'bob', k: 3, at: '09:00', dur: 40, dev: 'phone', g: '2048', act: 4, bounce: 1, search: 'zzauditnothing', none: 1 },
  { w: 'dan', k: 5, at: '10:00', dur: 2000, dev: 'desktop', g: 'chess', act: 1800, err: 1 },
  { w: 'dan', k: 1, at: '11:00', dur: 500, dev: 'desktop', g: '2048', act: 300 },
  { w: 'own', k: 6, at: '22:00', dur: 1000, dev: 'desktop', g: 'minesweeper', act: 900 },
  { w: 'test', k: 5, at: '12:00', dur: 3700, dev: 'desktop', g: 'chess', act: 3600, err: 1 },
  { w: 'test', k: 1, at: '13:00', dur: 600, dev: 'phone', g: '2048', act: 500 },
  { w: 'v1', k: 1, at: '08:00', dur: 30, dev: 'phone' },
  { w: 'v1', k: 2, at: '08:05', dur: 60, dev: 'phone' },
  { w: 'v2', k: 12, at: '14:00', dur: 300, dev: 'desktop', g: 'minesweeper', act: 120 },
  { w: 'v3', k: 9, at: '23:50', dur: 1200, dev: 'desktop', g: 'chess', act: 900 },
  { w: 'v4', k: 4, at: '10:00', dur: 300, dev: 'desktop', idle: 7200 }
];
const GAMES = ['2048', 'chess', 'minesweeper'];
const ERRMSG = 'stats audit failure 7';

function seedSql(ids) {
  const out = ['begin;', `delete from public.analytics_events where session_id like '${P}%';`, `delete from private.an_link where k like 's:${P}%' or k like 'v:${P}%';`];
  const rows = [];
  S.forEach((s, i) => {
    const sid = P + 's' + i, uid = ids[s.w] || null, vid = P + 'v' + s.w, d = DEV[s.dev];
    const t = sec => `((((now() at time zone 'Europe/Paris')::date - ${s.k})::timestamp + time '${s.at}' + make_interval(secs => ${sec})) at time zone 'Europe/Paris')`;
    const ev = (sec, e, g, p) => rows.push(`(${t(sec)}, ${t(sec)}, '${sid}', '${vid}', ${uid ? `'${uid}'` : 'null'}, '${e}', ${g ? `'${g}'` : 'null'}, '${JSON.stringify(p || {}).replace(/'/g, "''")}'::jsonb, '${s.dev}')`);
    ev(0, 'session', null, { os: d.os, browser: d.browser, ref: 'direct' });
    ev(0, 'env_dev', null, { osv: d.osv, brv: d.brv, gpu: 'test renderer', cores: 8, mem: 8 });
    ev(1, 'view', null, { v: 'home' });
    if (s.search) ev(3, 'search', null, { q: s.search, n: s.none ? 0 : 3 });
    if (s.g) {
      const v = P + 'g' + i;
      ev(5, 'tile_click', s.g, { src: 'grid', pos: 1 });
      ev(5, 'game_open', s.g, { v });
      ev(8, 'game_launch', s.g, { v, ms: 420, lt: 420 });
      if (!s.bounce) ev(10, 'game_play', s.g, { v });
      for (let c = 60; c < s.act; c += 60) ev(8 + c, 'game_active', s.g, { v, sec: c });
      ev(9 + s.act, 'game_active', s.g, { v, sec: s.act });
      if (s.fav) ev(9 + s.act, 'favourite', s.g, { on: true });
      if (s.err) ev(10 + Math.floor(s.act / 2), 'error', s.g, { where: 'window', msg: ERRMSG });
      ev(10 + s.act, 'game_time', s.g, { sec: s.act, fps: 60, fr: s.act * 60, sl: 0, lf: 0 });
      ev(10 + s.act, 'game_quit', s.g, { v, sec: s.act + 2, act: s.act, why: 'exit', rounds: 1, rs: 1, ab: 0 });
    }
    ev(s.dur, 'sess_sum', null, { final: !s.idle, dur: s.dur, vis: s.dur, route: 'direct', rq: 10, rqf: 0, rq5: 0, rq4: 0, rql: 0, rqt: 1000 });
    if (s.idle) { ev(s.dur + s.idle, 'view', null, { v: 'home' }); ev(s.dur + s.idle + 60, 'sess_sum', null, { final: true, dur: s.dur + s.idle + 60, vis: s.dur + 60, route: 'direct' }); }
  });
  out.push(`insert into public.analytics_events (created_at, client_at, session_id, visitor_id, user_id, event, game_id, props, device) values\n${rows.join(',\n')};`);
  out.push(`update public.analytics_events set created_at = client_at where session_id like '${P}%';`, `select (now() at time zone 'Europe/Paris')::date;`, 'commit;');
  return out.join('\n');
}

function model(today) {
  const day = k => { const d = new Date(Date.parse(today + 'T12:00:00Z') - k * 864e5); return d.toISOString().slice(0, 10); };
  const lvl = w => w === 'test' ? 2 : w === 'dan' || w === 'own' ? 1 : 0;
  const X = S.filter(s => lvl(s.w) < 2);
  const secOf = (s, t) => { const [h, m] = s.at.split(':').map(Number); const z = h * 3600 + m * 60 + t; return { k: s.k - Math.floor(z / 86400) }; };
  const days = {};
  const D = k => days[day(k)] || (days[day(k)] = { who: new Set(), user: new Set(), ses: new Set(), lch: 0, sec: 0, err: 0, start: 0 });
  X.forEach((s, i) => {
    const sid = i, a = D(s.k);
    a.start += s.idle ? 2 : 1;
    [0, s.dur].forEach(t => { const k = secOf(s, t).k, b = D(k); b.who.add(s.w); if (!/^v/.test(s.w)) b.user.add(s.w); b.ses.add(s.w + s.k + s.at); });
    if (s.idle) D(secOf(s, s.dur + s.idle).k).ses.add(s.w + s.k + s.at + 'b');
    if (s.g) {
      D(secOf(s, 8).k).lch++;
      let prev = 0;
      for (let c = 60; c < s.act; c += 60) { D(secOf(s, 8 + c).k).sec += c - prev; prev = c; }
      D(secOf(s, 9 + s.act).k).sec += s.act - prev;
      if (s.err) D(secOf(s, 10 + Math.floor(s.act / 2)).k).err++;
    }
  });
  const games = {};
  GAMES.forEach(g => { const L = X.filter(s => s.g === g); games[g] = { launches: L.length, plays: L.filter(s => !s.bounce).length, players: new Set(L.map(s => s.w)).size, sec: L.reduce((a, s) => a + s.act, 0), errors: L.filter(s => s.err).length, bounced: L.filter(s => s.bounce).length }; });
  return { day, days, games, X, visits: X.reduce((t, s) => t + (s.idle ? 2 : 1), 0) };
}

module.exports = { S, P, seedSql, model, GAMES, ERRMSG, WHO };

async function ids() {
  const o = {};
  for (const [k, u] of Object.entries(WHO)) o[k] = sql(`select id from public.profiles where username = '${u}'`);
  return o;
}


const PD = `(now() at time zone 'Europe/Paris')::date`;
const DROP = `delete from public.analytics_events where session_id like '${P}%';`;
let DAN = '';
const adm = (q, pre) => JSON.parse(sql(`begin;\n${pre || ''}\nselect set_config('request.jwt.claims', '{"sub":"${DAN}","role":"authenticated"}', true);\nset local role authenticated;\nselect (${q})::text;\nrollback;`).split('\n').filter(l => /^[[{]/.test(l)).pop());
const HW = `case when e.user_id is not null then e.user_id::text when e.pre then null else coalesce(e.visitor_id, e.session_id) end`;
const PDAY = `(e.created_at at time zone 'Europe/Paris')::date`;
const hand = c => num(`select count(distinct ${HW}) from public.analytics_events e where e.skip <= 1 and ${c}`);
const handU = c => num(`select count(distinct e.user_id) from public.analytics_events e where e.skip <= 1 and ${c}`);
const both = q => [adm(q, DROP), adm(q)];

async function ui(b) {
  const o = await lib.player(b, 'owner');
  const p = o.page;
  await p.goto(new URL('#/admin', lib.BASE).href);
  await p.waitForFunction(() => document.querySelector('[data-adtab="stats"]') && !document.querySelector('[data-adtab="stats"]').hidden, null, { timeout: 90000 });
  await p.evaluate(() => document.querySelector('[data-adtab="stats"]').click());
  await sleep(2500);
  const kv = (sel, label) => p.evaluate(([s, l]) => { const t = [...document.querySelectorAll(s)].find(x => { const m = x.querySelector('small'); return m && m.textContent.trim() === l; }); const v = t && t.querySelector('b'); return v ? (v.dataset.n != null ? v.dataset.n : v.textContent.trim()) : null; }, [sel, label]);
  for (const k of ['ov', 'act', 'use', 'perf', 'err', 'par', 'hl', 'ins', 'data']) {
    await p.evaluate(x => { const e = document.querySelector(`[data-stsub="${x}"]`); if (e) e.click(); }, k);
    await p.waitForFunction(() => { const r = document.querySelector('#adstats'); return r && !r.querySelector('.sk, .sd-sk') && r.innerText.length > 200; }, null, { timeout: 60000 }).catch(() => {});
    await sleep(k === 'data' ? 4000 : 1800);
    await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise(r => setTimeout(r, 60)); } scrollTo(0, 0); });
    await sleep(900);
    const t = await p.evaluate(() => (document.querySelector('#adstats') || document.body).innerText);
    must('ui', !/count staff activity/i.test(t) && !(await p.$('#ststaff')), `${k}: no "Count staff activity" control`);
    must('ui', !/\bNaN\b|undefined|\bnull\b|Infinity/.test(t), `${k}: no NaN, undefined, null or Infinity on screen`);
    const pl = t.match(/(?<![\d.,  ])1 (players|sessions|hosts|launches|plays|failed tries)\b/);
    must('ui', !pl, `${k}: no plural after 1 (${pl ? pl[0] : 'none'})`);
    if (k === 'ov') {
      const O = adm(`public.admin_data('stats', 30)`).overview;
      check('ui', 'Overview tile "Active 7 days" equals the server figure', await kv('.st-tiles .tile', 'Active 7 days'), O.active_7d);
      check('ui', 'Overview tile "Active 30 days" equals the server figure', await kv('.st-tiles .tile', 'Active 30 days'), O.active_30d);
      must('ui', !/Avg minutes per visit/.test(t) && /Average per launch/.test(t), 'Overview says "Average per launch", not "Avg minutes per visit"');
    }
    if (k === 'act') check('ui', 'Players tab "Sessions" equals the server figure', await kv('#adstats .ins-k', 'Sessions'), adm(`public.admin_data('activity', 30)`).sess.n);
    if (k === 'hl') must('ui', /Events from staff, counted/.test(t), 'Site health says staff events are counted');
  }
  must('ui', !(await p.evaluate(() => localStorage.getItem('gameplay:adstaff'))), 'the old staff switch setting is removed from the browser');
  await o.close();
}

async function uiFr(b) {
  const v = await lib.visitor(b, { init: () => { try { localStorage.setItem('gameplay:consent', JSON.stringify({ v: 2, analytics: true, level: 'all', terms: true, at: Date.now() })); } catch (e) {} } });
  await v.goto('', 0);
  await v.page.waitForTimeout(4000);
  await v.page.close({ runBeforeUnload: true });
  await v.ctx.close();
  await sleep(5000);
  const td = sql(`select (now() at time zone 'Europe/Paris')::date`), ti = (adm(`public.admin_data('stats', 30)`).retention || []).findIndex(x => String(x.cohort_day).slice(0, 10) === td);
  const o = await lib.player(b, 'owner', { viewport: { width: 1366, height: 768 } });
  const p = o.page;
  await p.goto(new URL('#/admin', lib.BASE).href);
  await p.waitForFunction(() => document.querySelector('[data-adtab="stats"]') && !document.querySelector('[data-adtab="stats"]').hidden, null, { timeout: 90000, polling: 250 });
  await p.evaluate(() => { gpI18n.set('fr'); document.querySelector('[data-adtab="stats"]').click(); });
  await sleep(2500);
  for (const k of ['act', 'ov']) { await p.evaluate(x => document.querySelector(`[data-stsub="${x}"]`).click(), k); await sleep(2000); }
  await p.waitForFunction(() => document.querySelector('.sx-dc b') && document.querySelector('.st-re tbody tr') && /\d/.test((document.querySelector('#adtiles [data-adtile="today"] b') || {}).textContent || ''), null, { timeout: 60000, polling: 250 });
  await sleep(2500);
  const hv = await p.evaluate(() => { const t = document.querySelector('#adtiles [data-adtile="today"]'); return { v: t.querySelector('b').textContent.replace(/\D/g, ''), title: t.title }; });
  const dv = ((adm(`public.admin_measures(${PD}, ${PD}, null, null, null, 'players', false)`).act || []).find(x => x.d === td) || {}).dau;
  check('tile', 'header "Active today" equals the Data view daily active players for today (accounts, signed-out devices and staff)', +hv.v, dv);
  must('tile', /Personnes qui ont ouvert le site aujourd/.test(hv.title) && /équipe comprise/.test(hv.title) && /Clique /.test(hv.title), `its tooltip says what it counts, in French with "tu" (${hv.title.slice(0, 50)}…)`);
  const TR = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'website', 'i18n_stats.json'), 'utf8')).find(x => /^People who opened the site today/.test(x[0])) || [];
  must('tile', TR.length === 6 && TR.every(Boolean) && /Clica /.test(TR[5]), 'the tooltip has six languages, Portuguese in Portugal forms ("Clica")');
  const r = await p.evaluate(ti => { const B = [...document.querySelectorAll('#adstats .ins-sub button')], d = document.querySelector('.sx-dc b'), ring = document.querySelector('.sx-ring'), tr = document.querySelectorAll('.st-re tbody tr')[ti]; return { cut: B.filter(x => x.scrollWidth > x.clientWidth + 1).map(x => x.textContent), n: B.length, dw: d ? d.getBoundingClientRect().width : 0, rw: ring ? ring.getBoundingClientRect().width : 0, today: tr ? [...tr.cells].slice(2).map(c => c.textContent.trim()) : [], pc: [...document.querySelectorAll('.st-re .st-hc')].map(x => x.textContent), rows: new Set([...document.querySelectorAll('#adstats .st-tiles .tile')].map(t => Math.round(t.getBoundingClientRect().top))).size }; }, ti);
  must('fr', ti >= 0, 'today is a row of Players coming back');
  must('fr', r.n === 10 && !r.cut.length, `French, 1366 px: every Stats section name is shown in full (cut: ${r.cut.join(', ') || 'none'})`);
  must('fr', r.rows === 1, `the Overview tiles sit on one row next to "Live now" (${r.rows} rows)`);
  must('fr', r.dw > 0 && r.dw <= r.rw * 0.6, `the total in the middle of the playtime ring fits inside the ring (${Math.round(r.dw)} px of ${Math.round(r.rw)} px)`);
  must('fr', r.today.length === 2 && r.today.every(x => x === '—'), `Players coming back: today's new players show "—" in both columns (${r.today.join(' | ')})`);
  must('fr', r.pc.length > 0 && r.pc.every(x => /[  ]%/.test(x)), `percentages use French spacing (${r.pc.slice(0, 3).join(', ')})`);
  await o.close();
}

async function live(b) {
  await sleep(6000);
  const before = adm(`public.admin_data('activity', 1)`).sess.n;
  const v = await lib.visitor(b, { init: () => { try { localStorage.setItem('gameplay:consent', JSON.stringify({ v: 2, analytics: true, level: 'all', terms: true, at: Date.now() })); } catch (e) {} } });
  await v.goto('', 0);
  const t0 = Date.now();
  await v.page.waitForTimeout(9000);
  const sid = await v.page.evaluate(() => { try { return JSON.parse(sessionStorage.getItem('gameplay:sid')).id; } catch (e) { return null; } });
  await v.page.close({ runBeforeUnload: true });
  const held = (Date.now() - t0) / 1000;
  await v.ctx.close();
  await sleep(5000);
  must('live', !!sid, 'a real browser visit got a session id');
  const r = sid ? sql(`select count(*), coalesce(max(dur), 0) from private.an_visits(now() - interval '1 hour') where session_id = '${sid}'`).split('|') : ['0', '0'];
  check('live', 'a real browser visit is one session', +r[0], 1);
  must('live', +r[1] >= 4 && +r[1] <= held + 3, `its length is the time spent (${r[1]} s for about ${Math.round(held)} s open)`);
  check('live', 'Players tab sessions today grew by one', adm(`public.admin_data('activity', 1)`).sess.n - before, 1);
}

function recount() {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'gameplay.sql'), 'utf8').replace(/\r\n/g, '\n');
  const h = src.indexOf('-- 2026-12-07 One-time: Data view days recounted'), d0 = h < 0 ? -1 : src.indexOf('do $$', h), d1 = d0 < 0 ? -1 : src.indexOf('\n$$;', d0);
  if (!must('once', d1 > 0, 'gameplay.sql has the one-time recount of the Data view')) return;
  const block = src.slice(d0, d1 + 4);
  const D = k => `(${PD} - ${k})`, T = (k, hm) => `((${D(k)}::timestamp + time '${hm}') at time zone 'Europe/Paris')`;
  const ev = (sid, k, hm, e) => `(${T(k, hm)}, ${T(k, hm)}, '${sid}', '${sid}v', null, '${e}', null, '{}'::jsonb, 'desktop')`;
  const days = `(${D(60)}, ${D(61)}, ${D(62)})`;
  const clean = `delete from public.analytics_events where session_id like 'zzrc%'; delete from private.sd_roll where day in ${days}; delete from private.sd_act where day in ${days}; delete from private.sd_mark where day in ${days}; delete from private.sd_recount where day in ${days};`;
  const row = (k, key, n) => `insert into private.sd_roll (day, k, game, cc, dev, acct, n, s) values (${D(k)}, '${key}', '', '', 'desktop', 'anon', ${n}, 0);`;
  const mark = k => `insert into private.sd_mark (day, at, ms, final) values (${D(k)}, '2026-01-02 03:04:05+00', 7, true) on conflict (day) do update set at = excluded.at, ms = excluded.ms, final = true;`;
  const act = k => `insert into private.sd_act (day, who, game, acct, cc, dev, born, hrs) values (${D(k)}, 'zzrc-marker', '', 'anon', '', 'desktop', ${D(k)}, 1);`;
  sql(`${clean}
set session_replication_role = replica;
insert into public.analytics_events (created_at, client_at, session_id, visitor_id, user_id, event, game_id, props, device) values
${[ev('zzrca', 60, '10:00', 'session'), ev('zzrca', 60, '10:01', 'view'), ev('zzrca', 60, '12:30', 'view'), ev('zzrca', 60, '12:32', 'view'), ev('zzrcb', 60, '15:00', 'session'), ev('zzrcb', 60, '15:05', 'view'), ev('zzrcc', 62, '09:00', 'session')].join(',\n')};
set session_replication_role = origin;
select private.sd_roll_day(${D(60)});
delete from private.sd_roll where day = ${D(60)} and k like 'm3.%';
delete from private.sd_act where day = ${D(60)};
${row(60, 'm3.n', 2)} ${row(60, 'm3.b:<1h', 2)} ${row(60, 'm99:marker', 5)} ${mark(60)} ${act(60)}
${row(61, 'm3.n', 4)} ${row(61, 'm99:marker', 3)} ${mark(61)} ${act(61)}
${row(62, 'm3.n', 5)} ${mark(62)} ${act(62)}
delete from private.once_done where id = '2026-12-07 data view session recount';`);
  const snap = k => sql(`select coalesce(string_agg(k || '=' || n, ',' order by k), '') from private.sd_roll where day = ${D(k)}`);
  const n3 = k => num(`select coalesce(sum(n), 0) from private.sd_roll where day = ${D(k)} and k = 'm3.n'`);
  const b3 = k => num(`select coalesce(sum(n), 0) from private.sd_roll where day = ${D(k)} and k like 'm3.b:%'`);
  const s61 = snap(61), s62 = snap(62);
  const ONCE = `select count(*) from private.once_done where id = '2026-12-07 data view session recount'`;
  const hold = require('child_process').spawn('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-q'], { stdio: ['pipe', 'ignore', 'ignore'] });
  hold.stdin.end(`begin;\nselect pg_advisory_xact_lock(hashtextextended('gameplay:sd_roll', 0));\nselect pg_sleep(60), 'zzrc-hold';\ncommit;\n`);
  const held = () => num(`select count(*) from pg_stat_activity where query like '%zzrc-hold%' and pid <> pg_backend_pid()`);
  for (let i = 0; i < 80 && !held(); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
  const tb = Date.now();
  sql(block);
  const bs = (Date.now() - tb) / 1000;
  must('once', held() === 1 && bs < 5 && n3(60) === 2 && !num(ONCE), `while a dashboard roll-up holds the lock, a load does not wait (${bs.toFixed(1)} s), changes nothing and leaves the step for the next load`);
  sql(`select pg_terminate_backend(pid) from pg_stat_activity where query like '%zzrc-hold%' and pid <> pg_backend_pid()`);
  hold.kill();
  const t0 = Date.now();
  const out = sql(`begin;\n${block}\nselect 'locks:' || coalesce(string_agg(distinct l.mode, ','), '') from pg_locks l where l.relation = 'public.analytics_events'::regclass and l.pid = pg_backend_pid();\ncommit;`);
  const secs = (Date.now() - t0) / 1000;
  const lk = (out.split('\n').find(x => x.startsWith('locks:')) || '').slice(6);
  must('once', lk === 'AccessShareLock', `it only reads the events table (${lk || 'no lock'}), so new visits are recorded while it runs`);
  check('once', 'day with raw events: sessions recounted with the 30-minute rule (2 visits, one idle for 2.5 hours)', n3(60), 3);
  check('once', 'day with raw events: its length rows add up to the new count', b3(60), 3);
  check('once', 'day with raw events: other rows untouched', num(`select coalesce(sum(n), 0) from private.sd_roll where day = ${D(60)} and k = 'm99:marker'`), 5);
  check('once', 'day with raw events: daily players untouched', num(`select count(*) from private.sd_act where day = ${D(60)}`), 1);
  must('once', sql(`select at = '2026-01-02 03:04:05+00' and final from private.sd_mark where day = ${D(60)}`) === 't', 'day with raw events: its roll-up mark unchanged');
  check('once', 'day whose raw events are gone: rows identical', snap(61) === s61 ? 1 : 0, 1);
  check('once', 'day whose raw events are gone: daily players kept', num(`select count(*) from private.sd_act where day = ${D(61)}`), 1);
  check('once', 'day with incomplete raw events: never lowered', snap(62) === s62 ? 1 : 0, 1);
  check('once', 'recount log: recounted / kept', sql(`select string_agg(old_n || '>' || new_n || ':' || kept, ' ' order by day desc) from private.sd_recount where day in ${days}`) === '2>3:false 4>4:true 5>1:true' ? 1 : 0, 1);
  must('once', num(ONCE) === 1, 'the step is recorded in private.once_done');
  must('once', secs < 25, `it stays within its time budget (${secs.toFixed(1)} s)`);
  sql(`update private.sd_roll set n = 9 where day = ${D(60)} and k = 'm3.n'; ${block}`);
  check('once', 'a second load does not run it again', n3(60), 9);
  sql(clean);
}

function backfill() {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'gameplay.sql'), 'utf8').replace(/\r\n/g, '\n');
  const h = src.indexOf('-- 2026-12-07 stats: one-time backfill of the Data view measures'), d0 = h < 0 ? -1 : src.indexOf('do $$', h), d1 = d0 < 0 ? -1 : src.indexOf('\n$$;', d0);
  must('fill', d1 > 0, 'gameplay.sql has the one-time backfill of the new Data view measures');
  const block = d1 > 0 ? src.slice(d0, d1 + 4) : 'select 1;';
  const tq = q => { try { return sql(q); } catch (e) { return 'ERR ' + String(e && e.stderr || e).split('\n').find(x => /ERROR/.test(x)); } };
  const D = k => `(${PD} - ${k})`, T = (k, hm) => `((${D(k)}::timestamp + time '${hm}') at time zone 'Europe/Paris')`;
  const ev = (sid, k, hm, e, g, p) => `(${T(k, hm)}, ${T(k, hm)}, '${sid}', '${sid}v', null, '${e}', ${g ? `'${g}'` : 'null'}, '${JSON.stringify(p || {})}'::jsonb, 'desktop')`;
  const days = `(${D(33)}, ${D(34)}, ${D(35)})`;
  const clean = `delete from public.analytics_events where session_id like 'zzbf%'; delete from private.sd_roll where day in ${days}; delete from private.sd_act where day in ${days}; delete from private.sd_mark where day in ${days};
do $$ begin if to_regclass('private.sd_backfill') is not null then delete from private.sd_backfill where day in ${days}; end if; end $$;`;
  const mark = k => `insert into private.sd_mark (day, at, ms, final) values (${D(k)}, '2026-01-02 03:04:05+00', 7, true) on conflict (day) do update set at = excluded.at, ms = excluded.ms, final = true;`;
  const act = k => `delete from private.sd_act where day = ${D(k)}; insert into private.sd_act (day, who, game, acct, cc, dev, born, hrs) values (${D(k)}, 'zzbf-marker', '', 'anon', '', 'desktop', ${D(k)}, 1);`;
  const fam = (k, f) => `delete from private.sd_roll where day = ${D(k)} and k ~ '^m${f}([.:]|$)';`;
  const ONCE = `select count(*) from private.once_done where id = '2026-12-07 data view new measures backfill'`;
  sql(`${clean}
set session_replication_role = replica;
insert into public.analytics_events (created_at, client_at, session_id, visitor_id, user_id, event, game_id, props, device) values
${[ev('zzbfa', 33, '10:00:00', 'session'), ev('zzbfa', 33, '10:00:02', 'whatsnew', null, { v: 10, how: 'auto', sec: 12 }), ev('zzbfa', 33, '10:00:05', 'img_fail', '2048', { game: '2048', src: 'grid' }),
  ev('zzbfa', 33, '10:02:00', 'sess_sum', null, { dur: 120, bld: '10.12345', rel: 10 }),
  ev('zzbfb', 34, '10:00:00', 'session'), ev('zzbfb', 34, '10:02:00', 'sess_sum', null, { dur: 120, bld: '10.12345', rel: 10 })].join(',\n')};
set session_replication_role = origin;
select private.sd_roll_day(${D(33)}); select private.sd_roll_day(${D(34)});
${fam(33, 69)} ${fam(33, 71)} ${fam(34, 69)}
update private.sd_roll set n = 5 where day = ${D(33)} and k = 'm68:auto';
update private.sd_roll set n = n + 3 where day = ${D(34)} and k = 'm3.n';
insert into private.sd_roll (day, k, game, cc, dev, acct, n, s) values (${D(33)}, 'm99:marker', '', '', 'desktop', 'anon', 5, 0);
${mark(33)} ${mark(34)} ${mark(35)} ${act(33)} ${act(34)}
delete from private.once_done where id = '2026-12-07 data view new measures backfill';`);
  const snap = k => sql(`select coalesce(string_agg(k || '=' || n, ',' order by k, game, cc, dev, acct), '') from private.sd_roll where day = ${D(k)}`);
  const fn = (k, f) => num(`select count(*) from private.sd_roll where day = ${D(k)} and k ~ '^m${f}([.:]|$)'`);
  const kv = (k, key, g) => num(`select coalesce(sum(n), 0) from private.sd_roll where day = ${D(k)} and k = '${key}'${g ? ` and game = '${g}'` : ''}`);
  const old33 = snap(33), old34 = snap(34), m3a = kv(33, 'm3.n');
  const hold = require('child_process').spawn('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-q'], { stdio: ['pipe', 'ignore', 'ignore'] });
  hold.stdin.end(`begin;\nselect pg_advisory_xact_lock(hashtextextended('gameplay:sd_roll', 0));\nselect pg_sleep(60), 'zzbf-hold';\ncommit;\n`);
  const held = () => num(`select count(*) from pg_stat_activity where query like '%zzbf-hold%' and pid <> pg_backend_pid()`);
  for (let i = 0; i < 80 && !held(); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
  const tb = Date.now();
  const busy = tq(`select private.sd_backfill_run(interval '20 seconds', ${D(33)});`);
  tq(block);
  const bs = (Date.now() - tb) / 1000;
  must('fill', held() === 1 && busy === '-1' && bs < 5 && snap(33) === old33 && !num(ONCE), `while a dashboard roll-up holds the lock, it does not wait (${bs.toFixed(1)} s, answer ${busy}), changes nothing and leaves the step for the next load`);
  sql(`select pg_terminate_backend(pid) from pg_stat_activity where query like '%zzbf-hold%' and pid <> pg_backend_pid()`);
  hold.kill();
  const t0 = Date.now();
  const out = tq(`begin;\n${block}\nselect 'locks:' || coalesce(string_agg(distinct l.mode, ','), '') from pg_locks l where l.relation = 'public.analytics_events'::regclass and l.pid = pg_backend_pid();\ncommit;`);
  const secs = (Date.now() - t0) / 1000;
  const lk = (out.split('\n').find(x => x.startsWith('locks:')) || '').slice(6);
  must('fill', lk === 'AccessShareLock', `it only reads the events table (${lk || out.slice(0, 160)}), so new visits are recorded while it runs`);
  check('fill', 'past day with raw events: build numbers (78) added', kv(33, 'm69:10.12345'), 1);
  check('fill', 'past day with raw events: cover failures (79) added', kv(33, 'm71', '2048'), 1);
  check('fill', 'past day with raw events: a measure already stored keeps its value (What\'s new opened by itself)', kv(33, 'm68:auto'), 5);
  check('fill', 'past day with raw events: other keys untouched', kv(33, 'm99:marker'), 5);
  check('fill', 'past day with raw events: sessions untouched', kv(33, 'm3.n'), m3a);
  const left = sql(`select coalesce(string_agg(k || '=' || n, ',' order by k, game, cc, dev, acct), '') from private.sd_roll where day = ${D(33)} and k !~ '^m(69|71)([.:]|$)'`);
  must('fill', left === old33, 'past day with raw events: every row it had before is still there, unchanged');
  const who = sql(`select string_agg(who, ',') from private.sd_act where day = ${D(33)}`);
  must('fill', who === 'zzbf-marker', `past day with raw events: daily players untouched (${who})`);
  must('fill', sql(`select at = '2026-01-02 03:04:05+00' and final from private.sd_mark where day = ${D(33)}`) === 't', 'past day with raw events: its roll-up mark unchanged');
  check('fill', 'past day with fewer sessions in its raw events than stored: nothing added', snap(34) === old34 ? 1 : 0, 1);
  const lg = tq(`select string_agg(added || ':' || kept, ' ' order by day desc) from private.sd_backfill where day in ${days}`), lw = `${fn(33, 69) + fn(33, 71)}:false 0:true 0:false`;
  must('fill', lg === lw, `backfill log, rows added and day kept as it was: ${lg} (expected ${lw})`);
  must('fill', num(ONCE) === 1, 'the step is recorded in private.once_done');
  must('fill', secs < 25, `it stays within its time budget (${secs.toFixed(1)} s)`);
  sql(`update private.sd_roll set n = 9 where day = ${D(33)} and k = 'm69:10.12345';`);
  tq(block);
  check('fill', 'a second load does not run it again', kv(33, 'm69:10.12345'), 9);
  const again = tq(`select private.sd_backfill_run(interval '20 seconds', ${D(33)});`);
  must('fill', again === '0', `a day already done is not done twice (${again})`);
  sql(clean);
}

async function newm(I) {
  let nu = sql(`select id from public.profiles where username = 'zznmuser'`);
  if (!nu) { const r = await api.signup('zznmuser@example.com', 'Passw0rd-zznm1', { username: 'zznmuser' }); nu = (r && r.user ? r.user.id : r && r.id) || sql(`select id from public.profiles where username = 'zznmuser'`); }
  if (!must('new', !!nu, 'a fresh account for the new measures exists')) return;
  const D = k => `(${PD} - ${20 - k})`, T = (k, hm) => `((${D(k)}::timestamp + time '${hm}') at time zone 'Europe/Paris')`;
  const ev = (sid, k, hm, e, g, p, uid) => `(${T(k, hm)}, ${T(k, hm)}, 'zznm${sid}', 'zznmv${sid}', ${uid ? `'${uid}'` : 'null'}, '${e}', ${g ? `'${g}'` : 'null'}, '${JSON.stringify(p || {})}'::jsonb, 'desktop')`;
  const E = [
    ev('a', 0, '10:00:00', 'session'), ev('a', 0, '10:00:05', 'search', null, { q: 'zzx', n: 0 }), ev('a', 0, '10:00:08', 'search', null, { q: 'zzxy', n: 1 }),
    ev('a', 0, '10:00:20', 'game_launch', '2048', { lt: 500 }), ev('a', 0, '10:00:26', 'game_play', '2048'), ev('a', 0, '10:00:40', 'pause', null, { game: '2048', src: 'bar' }),
    ev('a', 0, '10:00:50', 'game_quit', '2048', { sec: 25, rounds: 2 }), ev('a', 0, '10:01:00', 'game_time', '2048', { sec: 1000 }), ev('a', 0, '10:01:10', 'filter', null, { k: 'c', v: 'Puzzle', on: true }),
    ev('a', 0, '10:01:30', 'game_launch', 'chess', { lt: 700 }), ev('a', 0, '10:02:00', 'error', 'chess', { where: 'run', msg: 'zznm boom' }), ev('a', 0, '10:05:00', 'game_quit', 'chess', { sec: 200, rounds: 1 }),
    ev('a', 0, '10:05:01', 'game_time', 'chess', { sec: 200 }), ev('a', 0, '10:05:02', 'vitals', null, { inp: 150, cls: 0.2 }), ev('a', 0, '10:05:03', 'data_download', null, { limited: true }),
    ev('b', 0, '11:00:00', 'session'), ev('b', 0, '11:00:05', 'search', null, { q: 'zzq', n: 3 }), ev('b', 0, '11:00:30', 'game_launch', '2048', { lt: 400 }), ev('b', 0, '11:00:31', 'game_play', '2048'),
    ev('b', 0, '11:10:00', 'game_quit', '2048', { sec: 570, rounds: 0 }), ev('b', 0, '11:10:01', 'game_time', '2048', { sec: 600 }), ev('b', 0, '11:10:02', 'pause', null, { game: '2048', src: 'key' }), ev('b', 0, '11:10:03', 'vitals', null, { inp: 80, cls: 0.01 }),
    ev('c0', -40, '12:00:00', 'session'), ev('c0', -40, '12:00:01', 'view', null, { v: 'home' }), ev('c', 0, '12:00:00', 'session').replace("'zznmvc'", "'zznmvc0'"), ev('c', 0, '12:00:01', 'view', null, { v: 'home' }).replace("'zznmvc'", "'zznmvc0'"),
    ev('e', 0, '13:00:00', 'session', null, {}, nu), ev('e', 0, '13:00:01', 'view', null, { v: 'home' }, nu),
    ev('f', 0, '18:00:00', 'session'), ev('f', 0, '18:00:02', 'game_launch', 'zznm-game', { lt: 300 }),
    ev('a7', 7, '10:00:00', 'session').replace("'zznmva7'", "'zznmva'"), ev('a7', 7, '10:00:02', 'game_launch', '2048', { lt: 300 }).replace("'zznmva7'", "'zznmva'")
  ];
  const ann = I.ann, bob = I.bob, own = I.own, dan = I.dan;
  const dm = (n, from, to, hm, extra) => `insert into public.dms (from_id, to_id, kind, body, created_at${extra ? ', ' + extra[0] : ''}) values ('${from}', ${to ? `'${to}'` : 'null'}, 'text', 'zznm-${n}', ${T(0, hm)}${extra ? ', ' + extra[1] : ''});`;
  const DROPNM = `delete from public.analytics_events where session_id like 'zznm%'; delete from public.dm_reactions where msg_id in (select id from public.dms where body like 'zznm-%'); delete from public.dm_edits where msg_id in (select id from public.dms where body like 'zznm-%'); delete from public.dms where body like 'zznm-%';
delete from public.chat_members where group_id in (select id from public.chat_groups where name = 'zznm group'); delete from public.chat_groups where name = 'zznm group'; delete from private.call_people where call_id in (select id from private.calls where secret like 'zznm%'); delete from private.calls where secret like 'zznm%';
delete from public.user_reports where details = 'zznm'; delete from public.admin_log where action = 'zznm_test'; delete from public.ideas where title = 'zznm idea'; delete from public.favourites where user_id = '${nu}'; delete from public.friends where user_id = '${nu}' or friend_id = '${nu}'; delete from private.presence_pref where user_id = '${nu}';`;
  sql(`${DROPNM}
set session_replication_role = replica;
insert into public.analytics_events (created_at, client_at, session_id, visitor_id, user_id, event, game_id, props, device) values
${E.join(',\n')};
${dm(1, ann, bob, '09:00:00')} ${dm(2, ann, bob, '09:00:30')} ${dm(3, bob, ann, '09:10:30')} ${dm(4, bob, ann, '09:11:00', ['deleted_at, deleted_by', `${T(0, '09:30:00')}, '${bob}'`])} ${dm(5, ann, bob, '15:00:00')}
insert into public.chat_groups (name, created_by, created_at) values ('zznm group', '${ann}', ${T(0, '11:59:00')});
insert into public.chat_members (group_id, user_id, role) select g.id, u.u, case when u.u = '${ann}' then 'admin' else 'member' end from public.chat_groups g, (values ('${ann}'::uuid), ('${bob}'::uuid), ('${dan}'::uuid)) u(u) where g.name = 'zznm group';
insert into public.dms (from_id, to_id, group_id, kind, body, created_at) select '${ann}', null, g.id, 'text', 'zznm-6', ${T(0, '12:00:00')} from public.chat_groups g where g.name = 'zznm group';
insert into public.dms (from_id, to_id, group_id, kind, body, created_at) select '${bob}', null, g.id, 'text', 'zznm-7', ${T(0, '12:01:00')} from public.chat_groups g where g.name = 'zznm group';
insert into public.dm_reactions (msg_id, user_id, emoji, created_at) select id, '${bob}', '👍', ${T(0, '09:05:00')} from public.dms where body = 'zznm-1';
insert into public.dm_edits (msg_id, body, written_at, replaced_at) select id, 'zznm-old', ${T(0, '09:00:30')}, ${T(0, '09:20:00')} from public.dms where body = 'zznm-2';
insert into private.calls (kind, started_by, secret, created_at, answered_at, ended_at) values ('dm', '${ann}', 'zznm1', ${T(0, '13:00:00')}, ${T(0, '13:00:10')}, ${T(0, '13:05:10')}), ('dm', '${bob}', 'zznm2', ${T(0, '14:00:00')}, null, ${T(0, '14:00:30')});
insert into private.call_people (call_id, user_id, state, joined_at) select id, '${ann}', 'left', ${T(0, '13:00:00')} from private.calls where secret = 'zznm1';
insert into private.call_people (call_id, user_id, state, joined_at) select id, '${bob}', 'left', ${T(0, '13:00:10')} from private.calls where secret = 'zznm1';
insert into private.call_people (call_id, user_id, state, joined_at) select id, '${bob}', 'left', ${T(0, '14:00:00')} from private.calls where secret = 'zznm2';
insert into private.call_people (call_id, user_id, state) select id, '${ann}', 'missed' from private.calls where secret = 'zznm2';
insert into public.user_reports (reporter, target, reason, details, status, created_at, closed_at) values ('${ann}', '${bob}', 'spam', 'zznm', 'closed', ${T(0, '08:00:00')}, ${T(0, '10:00:00')}), ('${own}', '${bob}', 'spam', 'zznm', 'closed', ${T(0, '08:30:00')}, ${T(0, '10:30:00')}), ('${dan}', '${bob}', 'other', 'zznm', 'closed', ${T(0, '09:00:00')}, ${T(0, '09:30:00')}), ('${ann}', '${own}', 'other', 'zznm', 'open', ${T(0, '07:00:00')}, null);
insert into public.admin_log (at, admin_id, action, detail) values (${T(0, '16:00:00')}, '${dan}', 'zznm_test', '{}'::jsonb);
insert into public.ideas (user_id, kind, title, body, status, reply, reply_at, created_at) values ('${ann}', 'game', 'zznm idea', 'a test idea for the new measures', 'done', 'thanks', ${T(0, '12:00:00')}, ${T(0, '10:00:00')});
insert into public.favourites (user_id, game_id) values ('${nu}', '2048');
insert into public.friends (user_id, friend_id) values ('${nu}', '${ann}'), ('${ann}', '${nu}');
insert into private.presence_pref (user_id, hidden) values ('${nu}', true) on conflict (user_id) do update set hidden = true;
set session_replication_role = origin;`);
  const pre = `select private.sd_roll_day(${D(-40)}); select private.sd_roll_day(${D(0)}); select private.sd_roll_day(${D(7)});`;
  const q = `public.admin_measures(${D(0)}, ${D(0)}, null, null, null, 'players', false)`;
  let m0, m1;
  try { m0 = adm(q, DROPNM + pre); m1 = adm(q, pre); } finally { sql(DROPNM); }
  const K = (M, k, f) => (M.rows || []).filter(r => f ? String(r[0]).startsWith(k) : r[0] === k).reduce((a, r) => ({ n: a.n + +r[2], s: a.s + +r[3] }), { n: 0, s: 0 });
  const dk = (k, f, w) => { const a = K(m0, k, f), b = K(m1, k, f); return w === 's' ? +(b.s - a.s).toFixed(3) : b.n - a.n; };
  const KG = (M, k, g) => (M.rows || []).filter(r => r[0] === k && r[1] === g).reduce((a, r) => ({ n: a.n + +r[2], s: a.s + +r[3] }), { n: 0, s: 0 });
  check('new', '51 game visits ended added', dk('m51'), 3);
  check('new', '51 ended within 30 seconds', dk('m51', 0, 's'), 1);
  check('new', '51 for 2048: ended within 30 seconds', KG(m1, 'm51', '2048').s - KG(m0, 'm51', '2048').s, 1);
  check('new', '52 game visits with a first key or tap', dk('m52.t'), 2);
  check('new', '52 seconds to the first key or tap', dk('m52.t', 0, 's'), 7);
  check('new', '58 player-days with playtime', dk('m53.b:', 1), 2);
  check('new', '58 playtime seconds of those players', dk('m53.b:', 1, 's'), 1800);
  check('new', '55 searches that were not retyped', dk('m54'), 2);
  check('new', '55 searches followed by a game within 60 s', dk('m54', 0, 's'), 2);
  check('new', '55 searches retyped within 10 s', dk('m54.re'), 1);
  check('new', '55 category picked then a game within 2 minutes', dk('m55:c=Puzzle', 0, 's'), 1);
  check('new', '57 pauses with the button', dk('m56:bar'), 1);
  check('new', '57 pauses with the key', dk('m56:key'), 1);
  check('new', '71 sessions', dk('m57.s'), 5);
  check('new', '71 sessions with a script error', dk('m57.s', 0, 's'), 1);
  check('new', '71 game sessions', dk('m57.g'), 4);
  check('new', '71 chess sessions with an error', KG(m1, 'm57.g', 'chess').s - KG(m0, 'm57.g', 'chess').s, 1);
  check('new', '72 interaction samples', dk('m58.inp:', 1), 2);
  check('new', '72 interaction milliseconds', dk('m58.inp:', 1, 's'), 230);
  check('new', '72 layout shift total', dk('m58.cls:', 1, 's'), 0.21);
  check('new', '73 natural breaks', dk('m59.s', 0, 's'), 8);
  check('new', '73 rounds finished', dk('m59.k:round', 0, 's'), 3);
  check('new', '73 games left', dk('m59.k:quit', 0, 's'), 3);
  check('new', '73 pauses', dk('m59.k:pause', 0, 's'), 2);
  check('new', '69 data downloads', dk('m60'), 1);
  check('new', '69 stopped by the limit', dk('m60', 0, 's'), 1);
  check('new', '63 senders', dk('m61'), 2);
  check('new', '63 messages of those senders', dk('m61', 0, 's'), 7);
  check('new', '63 private messages', dk('m62.dm'), 5);
  check('new', '63 group messages', dk('m62.grp'), 2);
  check('new', '63 groups with messages', dk('m62.g'), 1);
  check('new', '64 turns', dk('m63'), 3);
  check('new', '64 turns answered within 2 hours', dk('m63', 0, 's'), 1);
  check('new', '64 seconds to the answer', dk('m63.t', 0, 's'), 600);
  check('new', '65 reactions', dk('m64.react'), 1);
  check('new', '65 edits', dk('m64.edit'), 1);
  check('new', '65 deletions', dk('m64.del'), 1);
  check('new', '66 private calls answered', dk('m65.dm:ans'), 1);
  check('new', '66 seconds talked', dk('m65.dm:ans', 0, 's'), 300);
  check('new', '66 private calls not answered', dk('m65.dm:no'), 1);
  check('new', '66 calls with two people', dk('m65.ppl:2'), 1);
  check('new', '66 people called who missed it', dk('m65.st:missed'), 1);
  check('new', '67 reports closed', dk('m66.t'), 3);
  check('new', '67 seconds to close them', dk('m66.t', 0, 's'), 16200);
  check('new', '68 staff actions of the seeded type', dk('m67:zznm_test'), 1);
  const X0 = m0.x || {}, X1 = m1.x || {}, row = (L, g) => (L || []).find(r => r[0] === g) || [];
  check('new', '53 2048 players counted', (+row(X1.rg, '2048')[1] || 0) - (+row(X0.rg, '2048')[1] || 0), 2);
  check('new', '53 2048 players back within 7 days', (+row(X1.rg, '2048')[2] || 0) - (+row(X0.rg, '2048')[2] || 0), 1);
  check('new', '61 new players whose first day had chess', (+row(X1.fg, 'chess')[1] || 0) - (+row(X0.fg, 'chess')[1] || 0), 1);
  check('new', '61 of them back exactly 7 days later', (+row(X1.fg, 'chess')[5] || 0) - (+row(X0.fg, 'chess')[5] || 0), 1);
  check('new', '59 players active on 1 day of 30', (+(X1.freq || {})['1'] || 0) - (+(X0.freq || {})['1'] || 0), 5);
  check('new', '60 active 31 to 60 days before', (X1.churn || {}).prev - (X0.churn || {}).prev, 1);
  check('new', '60 of them still active', (X1.churn || {}).kept - (X0.churn || {}).kept, 1);
  const bk = X => (X.back || []).reduce((a, r) => a + +r[2], 0);
  check('new', '60 back after a break of more than 30 days', bk(X1) - bk(X0), 1);
  check('new', '62 active accounts', (X1.fr || {}).n - (X0.fr || {}).n, 1);
  check('new', '62 active accounts with one friend', (X1.fr || {}).f1 - (X0.fr || {}).f1, 1);
  check('new', '62 active accounts hiding their status', (X1.fr || {}).hid - (X0.fr || {}).hid, 1);
  check('new', '56 2048 in favourites', (+row(X1.fav, '2048')[1] || 0) - (+row(X0.fav, '2048')[1] || 0), 1);
  check('new', '63 groups with messages in the period', X1.gact - X0.gact, 1);
  check('new', '63 groups of 3 or 4 members', (+(X1.grp || {})['3-4'] || 0) - (+(X0.grp || {})['3-4'] || 0), 1);
  check('new', '67 players reported by 3 or more players', X1.rep3 - X0.rep3, 1);
  check('new', '67 reports open for over 7 days', (+(X1.open || {})['7d+'] || 0) - (+(X0.open || {})['7d+'] || 0), 1);
  check('new', '70 ideas sent', (X1.ideas || {}).n - (X0.ideas || {}).n, 1);
  check('new', '70 ideas answered', (X1.ideas || {}).rn - (X0.ideas || {}).rn, 1);
  check('new', '70 seconds to the answer', (X1.ideas || {}).rs - (X0.ideas || {}).rs, 7200);
  const nw = row(X1.nw, 'zznm-game');
  must('new', nw.length && String(nw[1]).slice(0, 10) === sql(`select ${D(0)}`) && +nw[2] === 1 && +nw[3] === 1, `75 a game first opened in the period shows its first week (${JSON.stringify(nw)})`);
  must('new', !row(X0.nw, 'zznm-game').length, '75 and is absent without the seed');
}

async function newm2() {
  const D = k => `(${PD} - ${25 - k})`, T = (k, hm) => `((${D(k)}::timestamp + time '${hm}') at time zone 'Europe/Paris')`;
  const ev = (sid, k, hm, e, g, p) => `(${T(k, hm)}, ${T(k, hm)}, 'zzn2${sid}', 'zzn2v${sid}', null, '${e}', ${g ? `'${g}'` : 'null'}, '${JSON.stringify(p || {})}'::jsonb, 'desktop')`;
  const E = [
    ev('a', 0, '10:00:00', 'session'), ev('a', 0, '10:00:02', 'whatsnew', null, { v: 10, how: 'auto', sec: 12 }), ev('a', 0, '10:00:03', 'banner', null, { act: 'view', lv: 'info', h: 'zz.5' }),
    ev('a', 0, '10:00:04', 'banner', null, { act: 'close', lv: 'info', h: 'zz.5' }), ev('a', 0, '10:00:05', 'img_fail', '2048', { game: '2048', src: 'grid' }),
    ev('a', 0, '10:00:10', 'game_launch', '2048'), ev('a', 0, '10:00:40', 'pause', null, { game: '2048', src: 'bar' }),
    ev('a', 0, '10:01:50', 'game_quit', '2048', { sec: 100, rounds: 1, vsec: 90, side: 200, fss: 30, ths: 20, vsd: 40, vpz: 10, vov: 65 }),
    ev('a', 0, '10:02:00', 'sess_sum', null, { dur: 120, bld: '10.12345', rel: 10, vtop: 40, vrow: 70 }),
    ev('b', 0, '11:00:00', 'session'), ev('b', 0, '11:00:02', 'whatsnew', null, { v: 10, how: 'menu', sec: 30 }), ev('b', 0, '11:00:03', 'banner', null, { act: 'view', lv: 'warning', h: 'zw.1' }),
    ev('b', 0, '11:00:10', 'game_launch', 'chess'), ev('b', 0, '11:01:00', 'game_quit', 'chess', { sec: 50, rounds: 0, vsec: 50, side: 100, fss: 0, ths: 0, vsd: 0, vpz: 0, vov: 0 }),
    ev('b', 0, '11:01:10', 'sess_sum', null, { dur: 70, bld: '9.12000', rel: 9, vtop: 5, vrow: 0 }),
    ev('c', 1, '10:00:00', 'sess_sum', null, { dur: 10, bld: '10.12345', rel: 10 }), ev('d', 1, '10:00:00', 'sess_sum', null, { dur: 10, bld: '10.12345', rel: 10 })
  ];
  const DROP2 = `delete from public.analytics_events where session_id like 'zzn2%';`;
  sql(`${DROP2}
set session_replication_role = replica;
insert into public.analytics_events (created_at, client_at, session_id, visitor_id, user_id, event, game_id, props, device) values
${E.join(',\n')};
set session_replication_role = origin;`);
  const pre = `select private.sd_roll_day(${D(0)}); select private.sd_roll_day(${D(1)});`;
  const q = `public.admin_measures(${D(0)}, ${D(1)}, null, null, null, 'players', false)`;
  let m0, m1;
  try { m0 = adm(q, DROP2 + pre); m1 = adm(q, pre); } finally { sql(DROP2); }
  const K = (M, k, g) => (M.rows || []).filter(r => r[0] === k && (g == null || r[1] === g)).reduce((a, r) => ({ n: a.n + +r[2], s: a.s + +r[3] }), { n: 0, s: 0 });
  const dk = (k, w, g) => { const a = K(m0, k, g), b = K(m1, k, g); return w === 's' ? +(b.s - a.s).toFixed(3) : b.n - a.n; };
  check('new2', '76 What\'s new opened by itself', dk('m68:auto'), 1);
  check('new2', '76 seconds it stayed open', dk('m68:auto', 's'), 12);
  check('new2', '76 What\'s new opened from the menu', dk('m68:menu'), 1);
  check('new2', '76 openings of release 10', dk('m68.v:10'), 2);
  check('new2', '77 information announcements seen', dk('m70.v:info'), 1);
  check('new2', '77 information announcements closed', dk('m70.c:info'), 1);
  check('new2', '77 alerts seen', dk('m70.v:warning'), 1);
  check('new2', '78 sessions on build 10.12345', dk('m69:10.12345'), 3);
  check('new2', '78 sessions on build 9.12000', dk('m69:9.12000'), 1);
  check('new2', '78 sessions on release 10', dk('m69.r:10'), 3);
  check('new2', '79 cover failures for 2048', dk('m71', 'n', '2048'), 1);
  check('new2', '80 game visits with 160 to 300 px beside the game', dk('m72.side:<300'), 1);
  check('new2', '80 game visits with less than 160 px', dk('m72.side:<160'), 1);
  check('new2', '80 seconds on screen during game visits', dk('m72.t', 's'), 140);
  check('new2', '80 seconds in fullscreen', dk('m72.fs', 's'), 30);
  check('new2', '80 seconds in theater', dk('m72.th', 's'), 20);
  check('new2', '81 seconds with room beside the game', dk('m73:side', 's'), 40);
  check('new2', '81 seconds on the pause screen', dk('m73:pause', 's'), 10);
  check('new2', '81 seconds on the end-of-round screen', dk('m73:over', 's'), 65);
  check('new2', '81 sessions with the top of the home page on screen', dk('m73:top'), 2);
  check('new2', '81 seconds with the top of the home page on screen', dk('m73:top', 's'), 45);
  check('new2', '81 seconds in the catalogue rows', dk('m73:rows', 's'), 70);
  check('new2', '81 estimated impressions at the end-of-round screen', dk('m74:over', 's'), 2);
  check('new2', '81 estimated impressions beside the game', dk('m74:side', 's'), 1);
  check('new2', '81 estimated impressions at the top of the home page', dk('m74:top', 's'), 1);
  check('new2', '81 estimated impressions in the catalogue rows', dk('m74:rows', 's'), 2);
  check('new2', '81 estimated impressions at natural breaks', dk('m74:break', 's'), 4);
  check('new2', '81 no impression from 10 s on the pause screen', dk('m74:pause'), 0);
  const X0 = m0.x || {}, X1 = m1.x || {}, b = (X1.bld || []).find(r => r[0] === '10.12345') || [], d0 = sql(`select ${D(0)}`), d1 = sql(`select ${D(1)}`);
  must('new2', String(b[1]).slice(0, 10) === d0 && +b[2] === 3 && +b[3] === 2, `78 build 10.12345: first day, sessions, sessions on the last day (${JSON.stringify(b)})`);
  must('new2', !(X0.bld || []).some(r => r[0] === '10.12345'), '78 and no such build without the seed');
  const R = X1.rel || {};
  must('new2', +R.v === 10 && String(R.d0).slice(0, 10) === d0 && String(R.d90).slice(0, 10) === d1, `78 newest release 10, first day and the day 90% of sessions ran it (${JSON.stringify(R)})`);
  const ok = sql(`select count(*) from private.an_events where event in ('whatsnew', 'banner', 'img_fail')`);
  check('new2', 'the database accepts the three new events', +ok, 3);
}

async function newm3() {
  const D = k => `(${PD} - ${27 + k})`, T = (k, hm) => `((${D(k)}::timestamp + time '${hm}') at time zone 'Europe/Paris')`;
  const ev = (sid, vid, k, hm, e, g, p) => `(${T(k, hm)}, ${T(k, hm)}, 'zzn3${sid}', ${vid ? `'zzn3v${vid}'` : 'null'}, null, '${e}', ${g ? `'${g}'` : 'null'}, '${JSON.stringify(p || {})}'::jsonb, 'desktop')`;
  const E = [
    ev('a', 1, 2, '10:00:00', 'session', null, { ref: 'news.example' }), ev('a', 1, 2, '10:00:30', 'game_launch', 'snake'),
    ev('b', 1, 0, '10:00:00', 'session', null, { ref: '' }), ev('b', 1, 0, '10:05:00', 'su_step', null, { m: 'email', s: 'created' }),
    ev('c', null, 0, '09:00:00', 'session', null, { ref: 'video.example' }), ev('c', null, 0, '09:01:00', 'game_launch', 'pong'), ev('c', null, 0, '09:10:00', 'su_step', null, { m: 'google', s: 'saved' }),
    ev('d', 3, 0, '12:00:00', 'session', null, { ref: '' }), ev('d', 3, 0, '12:03:00', 'su_step', null, { m: 'email', s: 'created' }),
    ev('e', 4, 0, '08:00:00', 'session', null, { ref: 'search.example' }), ev('e', 4, 0, '08:02:00', 'game_launch', 'chess'),
    ev('f', 4, 0, '20:00:00', 'session', null, { ref: '' }), ev('f', 4, 0, '20:00:30', 'game_launch', 'snake'), ev('f', 4, 0, '20:10:00', 'su_step', null, { m: 'email', s: 'created' }),
    ev('g', 5, 0, '13:00:00', 'session', null, { ref: 'news.example' }), ev('g', 5, 0, '13:01:00', 'su_step', null, { m: 'email', s: 'submit' })
  ];
  const sec = (hm, kind, method, ok, code, uid) => `(${T(0, hm)}, '${kind}', '${method}', ${ok}, '${code || ''}', ${uid ? `'${uid}'` : 'null'}, null, 'FR')`;
  const S = [
    sec('10:00:00', 'recover', 'email', true), sec('10:01:00', 'recover', 'email', true), sec('10:02:00', 'recover', 'email', false, 'over_email_send_rate_limit'),
    sec('10:03:00', 'verify', 'recovery', true), sec('10:04:00', 'verify', 'recovery', false, 'otp_expired'),
    sec('10:05:00', 'password', 'recovery', true), sec('10:06:00', 'password', 'settings', true),
    sec('10:07:00', 'verify', 'email', true), sec('10:08:00', 'verify', '', true),
    sec('11:00:00', 'name', 'signup', false, 'taken'), sec('11:01:00', 'name', 'signup', false, 'taken'), sec('11:02:00', 'name', 'signup', true),
    sec('11:03:00', 'name', 'choose', false, 'not_allowed'), sec('11:04:00', 'name', 'rename', false, 'short')
  ];
  const seed = `set local session_replication_role = replica;
insert into public.analytics_events (created_at, client_at, session_id, visitor_id, user_id, event, game_id, props, device) values
${E.join(',\n')};
set local session_replication_role = origin;
insert into private.sd_sec (at, kind, method, ok, code, uid, ip_h, cc) values
${S.join(',\n')};
insert into private.sd_consent (day, k, n) values (${D(0)}, 'shown', 10), (${D(0)}, 'all', 4), (${D(0)}, 'session', 1), (${D(0)}, 'essential', 3);`;
  const pre = `select private.sd_roll_day(${D(0)});`;
  const q = `public.admin_measures(${D(0)}, ${D(0)}, null, null, null, 'players', false)`;
  let m0, m1, er = '';
  try { m0 = adm(q, pre); m1 = adm(q, seed + '\n' + pre); } catch (e) { er = String(e && e.message || e).slice(0, 300); m0 = m0 || {}; m1 = m1 || {}; }
  must('new3', !er, 'the seeded day rolls up: ' + er);
  const K = (M, k, g) => (M.rows || []).filter(r => r[0] === k && (g == null || r[1] === g)).reduce((a, r) => ({ n: a.n + +r[2], s: a.s + +r[3] }), { n: 0, s: 0 });
  const dk = (k, w, g) => { const a = K(m0, k, g), b = K(m1, k, g); return w === 's' ? +(b.s - a.s).toFixed(3) : b.n - a.n; };
  check('new3', '83 reset emails asked for and sent', dk('m76.req:ok'), 2);
  check('new3', '83 reset emails refused', dk('m76.req:fail'), 1);
  check('new3', '83 reset codes accepted', dk('m76.code:ok'), 1);
  check('new3', '83 reset codes refused', dk('m76.code:fail'), 1);
  check('new3', '83 new passwords saved after a reset', dk('m76.pw:recovery:ok'), 1);
  check('new3', '83 passwords changed in the settings', dk('m76.pw:settings:ok'), 1);
  check('new3', '83 reason: code expired', dk('m76.err:otp_expired'), 1);
  check('new3', '83 reason: too many emails', dk('m76.err:over_email_send_rate_limit'), 1);
  check('new3', '44 only sign-up codes count as email confirmed (not reset or email change codes)', dk('m44.srv:verify:ok'), 1);
  check('new3', '84 names refused at sign-up because taken', dk('m77.signup:taken'), 2);
  check('new3', '84 names accepted at sign-up', dk('m77.signup:ok'), 1);
  check('new3', '84 names refused by the word list after Google', dk('m77.choose:not_allowed'), 1);
  check('new3', '84 names too short when renaming', dk('m77.rename:short'), 1);
  check('new3', '85 accounts from news.example (first visit, not the sign-up visit)', dk('m78:news.example'), 1);
  check('new3', '85 accounts from video.example', dk('m78:video.example'), 1);
  check('new3', '85 accounts from search.example', dk('m78:search.example'), 1);
  check('new3', '85 accounts with no referrer', dk('m78:direct'), 1);
  check('new3', '85 a submitted form without an account is not counted', dk('m78:news.example') + dk('m78:video.example') + dk('m78:search.example') + dk('m78:direct'), 4);
  check('new3', '85 first game snake (played on an earlier day)', dk('m78.g', 'n', 'snake'), 1);
  check('new3', '85 first game pong', dk('m78.g', 'n', 'pong'), 1);
  check('new3', '85 first game chess (not snake, played later that day)', dk('m78.g', 'n', 'chess'), 1);
  check('new3', '85 no game before the account', dk('m78.g', 'n', '-'), 1);
  check('new3', '86 account in the same visit', dk('m78.t:visit'), 1);
  check('new3', '86 account within a day', dk('m78.t:day'), 1);
  check('new3', '86 account within a week', dk('m78.t:week'), 1);
  check('new3', '86 earlier visits unknown', dk('m78.t:?'), 1);
  check('new3', '86 seconds from first visit to account', dk('m78.t:week', 's') + dk('m78.t:day', 's') + dk('m78.t:visit', 's'), num(`select extract(epoch from (${T(0, '10:05:00')} - ${T(2, '10:00:00')}) + (${T(0, '20:10:00')} - ${T(0, '08:00:00')}) + (${T(0, '12:03:00')} - ${T(0, '12:00:00')}))`));
  const d0 = sql(`select ${D(0)}`), C1 = ((m1.x || {}).cons || []).find(r => String(r[0]).slice(0, 10) === d0) || [];
  must('new3', +C1[1] === 10 && +C1[2] === 4 && +C1[3] === 1 && +C1[4] === 3, `82 statistics choice per day: bar shown, all, this visit, essentials (${JSON.stringify(C1)})`);
  must('new3', !((m0.x || {}).cons || []).some(r => String(r[0]).slice(0, 10) === d0 && +r[1] === 10), '82 and nothing without the seed');
  const cols = sql(`select string_agg(column_name, ',' order by ordinal_position) from information_schema.columns where table_schema = 'private' and table_name = 'sd_consent'`);
  must('new3', cols === 'day,k,n', '82 the counter keeps only a day, a choice and a number: ' + cols);
  const sw = sql(`begin; insert into private.sd_consent (day, k, n) values (${PD} - 1100, 'shown', 1), (${PD} - 1000, 'shown', 1) on conflict do nothing; select private.sd_sweep(); select count(*) filter (where day = ${PD} - 1100) || ',' || count(*) filter (where day = ${PD} - 1000) from private.sd_consent; rollback;`).split('\n').filter(x => /^\d+,\d+$/.test(x)).pop();
  must('new3', sw === '0,1', '82 counts older than 3 years are deleted by the daily sweep, newer ones kept: ' + sw);
  const P = (m1.x || {}).pgs || {}, PR = P.rows || [];
  const fns = new Set(sql(`select string_agg(p.proname, ',') from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public'`).split(','));
  must('new3', PR.length > 0 && PR.every(r => /^[a-z0-9_]+$/.test(r[0]) && fns.has(r[0]) && +r[1] >= 1 && +r[3] <= +r[4] + 0.06), `87 slowest site functions: names of public functions only, calls, average not above the slowest (${PR.length} rows, first ${JSON.stringify(PR[0])})`);
  must('new3', !PR.some(r => r[0] === 'analytics_events' || r[0] === 'profiles'), '87 table names are not listed as functions');
  sql(`delete from private.analytics_rate where k like 'cn:%'`);
  const today = sql(`select (now() at time zone 'Europe/Paris')::date`), cn = k => num(`select coalesce(sum(n), 0) from private.sd_consent where day = '${today}' and k = '${k}'`);
  const c0 = cn('shown'), e0 = cn('essential');
  let r1 = null, r2 = null, r3 = null;
  try { r1 = await api.rpc('consent_note', { p_k: 'shown' }); r2 = await api.rpc('consent_note', { p_k: 'essential' }); r3 = await api.rpc('consent_note', { p_k: 'zz' }); } catch (e) { r3 = 'error ' + String(e && e.message || e).slice(0, 120); }
  must('new3', r1 === true && r2 === true && r3 === false && cn('shown') - c0 === 1 && cn('essential') - e0 === 1, `82 a visitor without an account adds one to the counter, an unknown choice is refused (${r1}, ${r2}, ${r3})`);
  sql(`delete from private.analytics_rate where k like 'sec:%'`);
  const n0 = num(`select count(*) from private.sd_sec where kind = 'name'`);
  let s1 = null, s2 = null, s3 = null;
  try { s1 = await api.rpc('sec_note', { p_kind: 'name', p_method: 'signup', p_ok: false, p_code: 'taken' }); s2 = await api.rpc('sec_note', { p_kind: 'name', p_method: 'zz', p_ok: false, p_code: 'taken' }); s3 = await api.rpc('sec_note', { p_kind: 'recover', p_method: 'email', p_ok: true }); } catch (e) { s3 = 'error ' + String(e && e.message || e).slice(0, 120); }
  const last = sql(`select kind || '|' || method || '|' || code || '|' || coalesce(uid::text, '-') || '|' || coalesce(ip_h, '-') || '|' || coalesce(acct, '-') from private.sd_sec where kind = 'name' order by id desc limit 1`);
  must('new3', s1 === true && s2 === false && s3 === true && num(`select count(*) from private.sd_sec where kind = 'name'`) - n0 === 1 && last === 'name|signup|taken|-|-|anon', `84 a refused name is noted with its rule and account type only, no account and no address (${s1}, ${s2}, ${s3}, ${last})`);
  sql(`delete from private.sd_sec where at > now() - interval '5 minutes' and uid is null and ((kind = 'name' and method = 'signup' and code = 'taken') or (kind = 'recover' and method = 'email' and ok))`);
}

async function newm5(I) {
  const D = `(${PD} - 31)`, T = hm => `((${D}::timestamp + time '${hm}') at time zone 'Europe/Paris')`;
  const ev = (sid, hm, p) => `(${T(hm)}, ${T(hm)}, 'zzn5${sid}', 'zzn5v${sid}', null, 'call_sum', null, '${JSON.stringify(p)}'::jsonb, 'desktop')`;
  const E = [
    ev('a', '10:10:00', { k: 'group', v: 0, out: 0, sec: 300, con: 1, ct: 1500, rt: 'direct', rc: 0, lay: 'grid', mv: 2, rz: 1, hand: 1, scr: 1, lead: 2, pin: 1 }),
    ev('b', '11:10:00', { k: 'dm', v: 1, out: 1, sec: 120, con: 1, rt: 'relay', rc: 2, lay: 'spk', min: 1, pip: 1, cam: 1 }),
    ev('c', '12:10:00', { k: 'dm', v: 0, out: 0, sec: 0, con: 0, rt: 'none', rc: 0, lay: 'auto' }),
    ev('d', '13:10:00', { k: 'dm', v: 0, out: 1, sec: 0, con: null, rt: 'none', rc: 0, lay: null })
  ];
  const A = I.ann, B = I.bob, C1 = 'a0000000-0000-4000-8000-00000000zz51'.replace('zz', '00'), C2 = C1.replace(/51$/, '52');
  const seed = `set local session_replication_role = replica;
insert into public.analytics_events (created_at, client_at, session_id, visitor_id, user_id, event, game_id, props, device) values
${E.join(',\n')};
insert into private.calls (id, kind, group_id, started_by, video, created_at, answered_at, ended_at, mute_at, mute_by) values
('${C1}', 'group', gen_random_uuid(), '${A}', false, ${T('10:00:00')}, ${T('10:00:05')}, ${T('10:20:00')}, ${T('10:05:00')}, '${A}'),
('${C2}', 'dm', null, '${B}', false, ${T('11:00:00')}, ${T('11:00:05')}, ${T('11:10:00')}, null, null);
insert into private.call_people (call_id, user_id, state, joined_at, left_at, muted_at, muted_by, stop_at, stop_by, out_at, out_by) values
('${C1}', '${A}', 'left', ${T('10:00:05')}, ${T('10:20:00')}, null, null, null, null, null, null),
('${C1}', '${B}', 'removed', ${T('10:00:05')}, ${T('10:15:00')}, ${T('10:06:00')}, '${A}', ${T('10:07:00')}, '${A}', ${T('10:15:00')}, '${A}'),
('${C2}', '${A}', 'left', ${T('11:00:05')}, ${T('11:10:00')}, null, null, null, null, null, null),
('${C2}', '${B}', 'left', ${T('11:00:05')}, ${T('11:10:00')}, null, null, null, null, null, null);
insert into private.call_ratings (call_id, user_id, stars, reasons, kind, video, secs, people, route, reconnects, device, created_at) values
('${C1}', '${A}', 5, '{}', 'group', false, 1200, 2, 'direct', 0, 'desktop', ${T('10:21:00')}),
('${C1}', '${B}', 2, '{hear,echo}', 'group', false, 900, 2, 'relay', 3, 'phone', ${T('10:22:00')}),
('${C2}', '${A}', 3, '{delay}', 'dm', false, 600, 2, 'direct', 0, 'desktop', ${T('11:11:00')});
set local session_replication_role = origin;`;
  const pre = `select private.sd_roll_day(${D});`;
  const q = `public.admin_measures(${D}, ${D}, null, null, null, 'players', false)`;
  let m0, m1, er = '';
  try { m0 = adm(q, pre); m1 = adm(q, seed + '\n' + pre); } catch (e) { er = String(e && e.message || e).slice(0, 300); m0 = m0 || {}; m1 = m1 || {}; }
  must('new5', !er, 'the seeded day with calls rolls up: ' + er);
  const K = (M, k, g) => (M.rows || []).filter(r => r[0] === k && (g == null || r[1] === g)).reduce((a, r) => ({ n: a.n + +r[2], s: a.s + +r[3] }), { n: 0, s: 0 });
  const dk = (k, w) => { const a = K(m0, k), b = K(m1, k); return w === 's' ? +(b.s - a.s).toFixed(3) : b.n - a.n; };
  check('new5', '88 ratings with 5 stars', dk('m79:5'), 1);
  check('new5', '88 ratings with 2 stars', dk('m79:2'), 1);
  check('new5', '88 ratings with 3 stars', dk('m79:3'), 1);
  check('new5', '88 ratings through the relay', dk('m79.r:relay'), 1);
  check('new5', '88 stars given through the relay', dk('m79.r:relay', 's'), 2);
  check('new5', '88 stars given on direct connections', dk('m79.r:direct', 's'), 8);
  check('new5', '88 ratings from phones', dk('m79.d:phone'), 1);
  check('new5', '88 ratings of group calls', dk('m79.k:group'), 2);
  check('new5', '88 ratings of voice calls', dk('m79.v:voice'), 3);
  check('new5', '88 problem "could not hear"', dk('m79.why:hear'), 1);
  check('new5', '88 problem "delay"', dk('m79.why:delay'), 1);
  check('new5', '88 reconnections told with the ratings', dk('m79.rc', 's'), 3);
  check('new5', '89 leader muted someone', dk('m80:mute'), 1);
  check('new5', '89 leader stopped a screen share', dk('m80:stopscr'), 1);
  check('new5', '89 leader removed someone', dk('m80:remove'), 1);
  check('new5', '89 leader asked everyone to mute', dk('m80:muteall'), 1);
  check('new5', '89 calls with a summary', dk('m81'), 4);
  check('new5', '89 seconds of those calls', dk('m81', 's'), 420);
  check('new5', '89 group calls with a summary', dk('m81.k:group'), 1);
  check('new5', '89 calls where a hand was raised', dk('m81.u:hand'), 1);
  check('new5', '89 calls with a screen share', dk('m81.u:scr'), 1);
  check('new5', '89 calls with the camera paused', dk('m81.u:cam'), 1);
  check('new5', '89 leader actions clicked', dk('m81.u:lead', 's'), 2);
  check('new5', '90 calls where the window was moved', dk('m81.u:mv'), 1);
  check('new5', '90 times the window was moved', dk('m81.u:mv', 's'), 2);
  check('new5', '90 calls minimised to a bubble', dk('m81.u:min'), 1);
  check('new5', '90 calls in picture-in-picture', dk('m81.u:pip'), 1);
  check('new5', '90 calls with someone pinned', dk('m81.u:pin'), 1);
  check('new5', '90 calls ended in the grid layout', dk('m81.lay:grid'), 1);
  check('new5', '90 calls ended in the speaker layout', dk('m81.lay:spk'), 1);
  check('new5', '90 layout unknown', dk('m81.lay:?'), 1);
  check('new5', '91 calls connected', dk('m82.con:ok'), 2);
  check('new5', '91 calls that failed to connect', dk('m82.con:fail'), 1);
  check('new5', '91 calls with a time to connect', dk('m82.ct'), 1);
  check('new5', '91 seconds to connect', dk('m82.ct', 's'), 1.5);
  check('new5', '91 connected in less than 2 seconds', dk('m82.ct:<2'), 1);
  check('new5', '91 connected directly', dk('m82.rt:direct'), 1);
  check('new5', '91 connected through the relay', dk('m82.rt:relay'), 1);
  check('new5', '91 reconnections in connected calls', dk('m82.rc', 's'), 2);
  check('new5', '91 connected calls with a reconnection', dk('m82.drop'), 1);
  check('new5', 'the database accepts the call summary event', num(`select count(*) from private.an_events where event = 'call_sum'`), 1);
}

async function newm6(I) {
  const D = `(${PD} - 33)`, T = hm => `((${D}::timestamp + time '${hm}') at time zone 'Europe/Paris')`;
  const A = I.ann, B = I.bob, U = n => `a0000000-0000-4000-8000-0000000006${String(n).padStart(2, '0')}`, G = U(90), L1 = U(91), L2 = U(92), P1 = U(93), P2 = U(94), C1 = U(95), C2 = U(96);
  const ev = (hm, e, p, g) => `(${T(hm)}, ${T(hm)}, 'zzn6a', 'zzn6va', null, '${e}', ${g ? `'${g}'` : 'null'}, '${JSON.stringify(p)}'::jsonb, 'desktop')`;
  const E = [ev('10:00:00', 'notif', { a: 'open' }), ev('10:00:10', 'notif', { a: 'open' }), ev('10:00:20', 'notif', { a: 'click', k: 'dm' }), ev('10:00:30', 'notif', { a: 'toast', k: 'fr' }), ev('10:00:40', 'notif', { a: 'click', k: 'Bad key 1' }),
    ev('10:01:00', 'friend', { act: 'request', via: 'code' }), ev('10:01:10', 'friend', { act: 'request', via: 'search' }), ev('10:01:20', 'friend', { act: 'code_reset' }), ev('10:01:30', 'recap', { act: 'open' }),
    ev('10:01:40', 'tile_click', { src: 'today', pos: 1 }, '2048'), ev('10:01:50', 'tile_click', { src: 'grid', pos: 2 }, '2048')];
  const m = (f, t, g, k, meta, hm, exp) => `('${f}', ${t ? `'${t}'` : 'null'}, ${g ? `'${G}'` : 'null'}, '${k}', ${k === 'text' ? `'zz'` : 'null'}, '${JSON.stringify(meta)}'::jsonb, ${T(hm)}, ${exp ? `${T(hm)} + interval '1 day'` : 'null'})`;
  const MID = (f, hm) => `(select id from public.dms where from_id = '${f}' and created_at = ${T(hm)})`, SID = (u, hm) => `(select id from public.stories where user_id = '${u}' and created_at = ${T(hm)})`;
  const seed = `set local session_replication_role = replica;
insert into public.analytics_events (created_at, client_at, session_id, visitor_id, user_id, event, game_id, props, device) values
${E.join(',\n')};
insert into public.chat_groups (id, name, created_by, timer, descr, send_who, edit_who, add_who, approve, link_approve) values ('${G}', 'zz6', '${A}', 86400, 'zz', 'admins', 'admins', 'admins', true, true);
insert into public.chat_members (group_id, user_id, role) values ('${G}', '${A}', 'admin'), ('${G}', '${B}', 'admin'), ('${G}', '${U(1)}', 'member'), ('${G}', '${U(2)}', 'member');
insert into public.dms (from_id, to_id, group_id, kind, body, meta, created_at, exp_at) values
${[m(A, B, 0, 'text', {}, '10:00:00'), m(A, B, 0, 'voice', { secs: 12, once: true }, '10:01:00'), m(A, null, 1, 'voice', { secs: 30 }, '10:02:00'), m(B, null, 1, 'voice', { secs: 900 }, '10:03:00'),
  m(A, null, 1, 'poll', { opts: ['a', 'b', 'c'], multi: true }, '10:04:00'), m(B, null, 1, 'poll', { opts: ['a', 'b'] }, '10:05:00'), m(A, B, 0, 'image', { once: true }, '10:06:00'), m(B, A, 0, 'image', {}, '10:07:00'),
  m(A, B, 0, 'loc', { approx: false }, '10:08:00'), m(B, A, 0, 'loc', { approx: true }, '10:09:00'), m(A, B, 0, 'text', {}, '10:10:00', 1), m(B, A, 0, 'text', { story: { id: 1, rx: 'fire' } }, '10:11:00'), m(A, B, 0, 'text', { story: { id: 1 } }, '10:12:00'),
  m(A, null, 1, 'system', { type: 'timer', secs: 86400 }, '10:13:00'), m(A, B, 0, 'system', { type: 'timer', secs: 0 }, '10:14:00'), m(B, null, 1, 'system', { type: 'joined', via: 'link' }, '10:15:00'), m(B, null, 1, 'system', { type: 'joined' }, '10:16:00'),
  m(B, null, 1, 'image', { once: true }, '10:18:00'), m(A, B, 0, 'text', {}, '10:20:00')].join(',\n')};
insert into public.chat_poll_votes (msg_id, user_id, opt, at) values (${MID(A, '10:04:00')}, '${A}', 0, ${T('10:30:00')}), (${MID(A, '10:04:00')}, '${B}', 1, ${T('10:31:00')}), (${MID(A, '10:04:00')}, '${B}', 2, ${T('10:31:00')}),
  (${MID(B, '10:05:00')}, '${A}', 0, ${T('10:32:00')}), (${MID(B, '10:05:00')}, '${B}', 1, ${T('10:32:00')} + interval '1 day');
insert into public.chat_once (msg_id, user_id, at) values (${MID(A, '10:01:00')}, '${B}', ${T('10:31:00')}), (${MID(A, '10:06:00')}, '${B}', ${T('10:16:00')}), (${MID(B, '10:18:00')}, '${A}', ${T('10:28:00')}), (${MID(B, '10:18:00')}, '${U(1)}', ${T('10:48:00')});
insert into public.stories (user_id, kind, body, path, secs, aud, created_at, expires_at, deleted_at) values ('${A}', 'text', 'zz', null, null, 'all', ${T('09:00:00')}, ${T('09:00:00')} + interval '1 day', null),
  ('${B}', 'voice', null, '${U(97)}/zzstoryvoice.ogg', 8, 'only', ${T('09:10:00')}, ${T('09:10:00')} + interval '1 day', null), ('${A}', 'image', null, '${U(97)}/zzstoryimage.png', null, 'except', ${T('09:20:00')}, ${T('09:20:00')} + interval '1 day', ${T('11:00:00')});
insert into public.story_views (story_id, user_id, at, rx) values (${SID(A, '09:00:00')}, '${B}', ${T('09:30:00')}, null), (${SID(B, '09:10:00')}, '${A}', ${T('09:40:00')}, 'fire'), (${SID(A, '09:20:00')}, '${B}', ${T('09:50:00')}, null);
insert into public.user_reports (reporter, target, reason, details, created_at) values ('${B}', '${A}', 'other', 'Reported story #' || ${SID(A, '09:20:00')}, ${T('10:40:00')}), ('${B}', '${A}', 'other', 'zz', ${T('10:41:00')});
insert into public.chat_links (id, group_id, token, created_by, created_at, expires_at, max_uses, revoked_at, revoked_by) values ('${L1}', '${G}', 'zz6linkzz6linkzz6linkAAA', '${A}', ${T('08:00:00')}, ${T('08:00:00')} + interval '7 days', 5, ${T('12:00:00')}, '${A}'),
  ('${L2}', '${G}', 'zz6linkzz6linkzz6linkBBB', '${A}', ${T('08:00:00')} - interval '1 day', ${T('08:00:00')} + interval '6 days', 5, null, null);
insert into public.chat_link_joins (link_id, user_id, state, at) values ('${L1}', '${A}', 'seen', ${T('08:30:00')}), ('${L1}', '${B}', 'joined', ${T('08:40:00')}), ('${L2}', '${A}', 'asked', ${T('08:50:00')}), ('${L2}', '${B}', 'refused', ${T('09:00:00')});
insert into public.chat_prefs (user_id, kind, conv, muted_until, archived_at, cleared_upto) values ('${U(1)}', 'dm', '${U(11)}', null, now(), 0), ('${U(1)}', 'group', '${G}', now() + interval '1 day', null, 0), ('${U(2)}', 'dm', '${U(12)}', null, null, 5), ('${U(2)}', 'group', '${G}', now() - interval '1 day', null, 0);
insert into private.chat_privacy (user_id, last_seen, receipts, group_add) values ('${U(1)}', 'nobody', false, 'ask'), ('${U(2)}', 'friends', true, 'friends');
insert into public.chat_dm_timers (a, b, secs) values ('${U(1)}', '${U(2)}', 604800), ('${U(1)}', '${U(3)}', 0);
insert into public.story_mutes (user_id, muted) values ('${U(1)}', '${U(2)}');
insert into public.story_prefs (user_id, aud) values ('${U(1)}', 'only');
insert into private.friend_find (user_id, code, code_at) values ('${U(1)}', 'ZZ6CXDEA', ${T('10:00:00')}), ('${U(2)}', 'ZZ6CXDEB', ${T('10:00:00')} - interval '5 days');
insert into private.profile_showcase (user_id, pins, badges, genre) values ('${U(1)}', '{2048}', '{}', null), ('${U(2)}', '{}', '{zzb}', null), ('${U(3)}', '{}', '{}', 'Puzzle');
insert into public.game_votes (created_at, game_id, vote, user_id) values (${T('10:00:00')}, '2048', 1, '${U(1)}'), (${T('10:01:00')}, 'chess', -1, '${U(2)}'), (${T('10:02:00')}, 'chess', 1, '${U(4)}'), (${T('10:00:00')} - interval '3 days', '2048', 1, '${U(3)}');
insert into private.play_calls (id, user_id, game_id, created_at, ends_at) values ('${P1}', '${U(1)}', '2048', ${T('10:00:00')}, ${T('10:10:00')}), ('${P2}', '${U(2)}', 'chess', ${T('11:00:00')}, ${T('11:10:00')});
insert into private.play_call_joins (call_id, user_id, at) values ('${P1}', '${U(2)}', ${T('10:01:00')});
insert into private.challenges (id, from_id, kind, conv, game_id, score, created_at, ends_at) values ('${C1}', '${U(1)}', 'dm', '${U(11)}', '2048', 10, ${T('10:00:00')}, ${T('10:00:00')} + interval '1 day'), ('${C2}', '${U(2)}', 'group', '${G}', 'chess', 5, ${T('11:00:00')}, now() + interval '1 day');
insert into private.challenge_results (challenge_id, user_id, tries) values ('${C1}', '${U(2)}', 2), ('${C2}', '${U(1)}', 0);
insert into public.play_days (user_id, day) select '${U(3)}'::uuid, ${PD} - k from generate_series(0, 2) k
  union all select '${U(4)}'::uuid, ${PD} - k from generate_series(3, 12) k union all select '${U(4)}'::uuid, ${PD} - 1
  union all select '${U(5)}'::uuid, ${PD} - 10 union all select '${U(5)}'::uuid, ${PD} - 3 union all select '${U(6)}'::uuid, ${PD}
  union all select '${U(7)}'::uuid, ${PD} - k from generate_series(0, 40) k union all select '${U(8)}'::uuid, ${PD} - k from generate_series(4, 6) k union all select '${U(8)}'::uuid, ${PD};
update public.site_flags set features = features || '{"zz6share": {"mode": "share", "share": 25}, "zz6off": {"mode": "off"}, "zz6on": {"mode": "on"}}'::jsonb where id = 1;
set local session_replication_role = origin;`;
  const pre = `select private.sd_roll_day(${D});`;
  const q = `public.admin_measures(${D}, ${D}, null, null, null, 'players', false)`;
  let m0, m1, er = '';
  try { m0 = adm(q, pre); m1 = adm(q, seed + '\n' + pre); } catch (e) { er = String(e && e.message || e).split('\n').filter(l => /ERROR|DETAIL/.test(l)).join(' ').slice(0, 400); m0 = m0 || {}; m1 = m1 || {}; }
  must('new6', !er, 'the seeded day with chat, stories and links rolls up: ' + er);
  const K = (M, k) => (M.rows || []).filter(r => r[0] === k).reduce((a, r) => ({ n: a.n + +r[2], s: a.s + +r[3] }), { n: 0, s: 0 });
  const dk = (k, w) => { const a = K(m0, k), b = K(m1, k); return w === 's' ? +(b.s - a.s).toFixed(3) : b.n - a.n; };
  const xg = (M, p) => p.split('.').reduce((o, k) => o == null ? undefined : o[k], M.x), dx = p => (+xg(m1, p) || 0) - (+xg(m0, p) || 0);
  check('new6', '92 voice messages in private chats', dk('m83.dm'), 1);
  check('new6', '92 seconds of voice in private chats', dk('m83.dm', 's'), 12);
  check('new6', '92 voice messages in groups', dk('m83.group'), 2);
  check('new6', '92 seconds of voice in groups (one capped at 10 minutes)', dk('m83.group', 's'), 630);
  check('new6', '92 voice messages to listen once', dk('m85.once:voice'), 1);
  check('new6', '93 polls', dk('m84'), 2);
  check('new6', '93 options in those polls', dk('m84', 's'), 5);
  check('new6', '93 polls with several answers', dk('m84.multi'), 1);
  check('new6', '93 votes on the day', dk('m84.v'), 4);
  check('new6', '93 group members reached by the polls', dk('m84.r'), 8);
  check('new6', '93 members who voted (also later)', dk('m84.r', 's'), 4);
  check('new6', '94 pictures to open once (one in a group)', dk('m85.once:image'), 2);
  check('new6', '94 voice messages opened', dk('m85.open:voice'), 1);
  check('new6', '94 seconds before the voice message was opened', dk('m85.open:voice', 's'), 1800);
  check('new6', '94 picture openings, one per person who opened', dk('m85.open:image'), 3);
  check('new6', '94 seconds before each picture opening', dk('m85.open:image', 's'), 3000);
  check('new6', '94 pictures opened, the group picture opened by two members counted once', dk('m85.first:image'), 2);
  check('new6', '94 seconds before each picture was first opened', dk('m85.first:image', 's'), 1200);
  check('new6', '94 voice messages opened at least once', dk('m85.first:voice'), 1);
  check('new6', '94 seconds before the voice message was first opened', dk('m85.first:voice', 's'), 1800);
  check('new6', '94 messages sent with a timer on', dk('m85.exp'), 1);
  check('new6', '94 exact locations', dk('m85.loc:exact'), 1);
  check('new6', '94 approximate locations', dk('m85.loc:approx'), 1);
  check('new6', '94 timer set to 24 hours', dk('m85.tm:86400'), 1);
  check('new6', '94 timer turned off', dk('m85.tm:0'), 1);
  check('new6', '95 text stories', dk('m86:text'), 1);
  check('new6', '95 voice stories and their seconds', dk('m86:voice', 's'), 8);
  check('new6', '95 picture stories', dk('m86:image'), 1);
  check('new6', '95 stories for only some people', dk('m86.aud:only'), 1);
  check('new6', '95 stories for everyone except some', dk('m86.aud:except'), 1);
  check('new6', '95 story views', dk('m86.view'), 3);
  check('new6', '95 views with a quick reaction', dk('m86.view', 's'), 1);
  check('new6', '95 people who viewed stories', dk('m86.vu'), 2);
  check('new6', '95 quick reactions sent to the chat', dk('m86.rx'), 1);
  check('new6', '95 replies to stories', dk('m86.re'), 1);
  check('new6', '95 stories removed', dk('m86.del'), 1);
  check('new6', '95 stories reported (other reports left out)', dk('m86.rep'), 1);
  check('new6', '96 invite links created', dk('m87.new'), 1);
  check('new6', '96 invite links turned off', dk('m87.off'), 1);
  for (const s of ['seen', 'joined', 'asked', 'refused']) check('new6', `96 link opened, result "${s}"`, dk('m87.j:' + s), 1);
  check('new6', '96 joins from a link approved by an admin', dk('m87.ok'), 1);
  check('new6', '98 notification list opened', dk('m88:open'), 2);
  check('new6', '98 message notification clicked in the list', dk('m88.click:dm'), 1);
  check('new6', '98 friend pop-up clicked', dk('m88.toast:fr'), 1);
  check('new6', '98 an unknown kind is kept as unknown', dk('m88.click:?'), 1);
  check('new6', '99 friend requests sent with a code', dk('m89:fcode'), 1);
  check('new6', '99 friend codes renewed', dk('m89:fcreset'), 1);
  check('new6', '99 recaps opened', dk('m89:recap'), 1);
  check('new6', '99 games opened from the Today row', dk('m89:today'), 1);
  for (const k of ['g', 'g2a', 'gsend', 'gedit', 'gadd', 'gappr', 'glink', 'gdesc', 'gtm']) check('new6', `97 groups now: ${k}`, dx('cg.' + k), 1);
  check('new6', '97 archived private chats', dx('cg.arch.dm'), 1);
  check('new6', '97 muted group chats (an ended mute left out)', dx('cg.mute.group'), 1);
  check('new6', '97 cleared chats', dx('cg.clr'), 1);
  check('new6', '97 read receipts off', dx('cg.rcpt'), 1);
  check('new6', '97 last seen: nobody', dx('cg.ls.nobody'), 1);
  check('new6', '97 last seen: friends', dx('cg.ls.friends'), 1);
  check('new6', '97 ask before being added', dx('cg.gask'), 1);
  check('new6', '94 private chats with a 7-day timer now (a timer off left out)', dx('cg.dmt.604800'), 1);
  check('new6', '95 muted people now', dx('cg.smu'), 1);
  check('new6', '95 players whose stories go to only some people', dx('cg.sau.only'), 1);
  check('new6', '99 friend codes now', dx('nf.fc'), 2);
  check('new6', '99 friend codes made in the period', dx('nf.fcn'), 1);
  check('new6', '99 profiles with a showcase', dx('nf.sc'), 2);
  check('new6', '99 profiles with badges chosen', dx('nf.bd'), 1);
  check('new6', '99 likes in the period', dx('nf.vl'), 2);
  check('new6', '99 "not for me" in the period', dx('nf.vn'), 1);
  check('new6', '99 play requests sent', dx('nf.pc'), 2);
  check('new6', '99 play requests answered', dx('nf.pca'), 1);
  check('new6', '99 challenges sent', dx('nf.ch'), 2);
  check('new6', '99 challenges played', dx('nf.chp'), 1);
  check('new6', '99 challenges ended', dx('nf.che'), 1);
  check('new6', '99 streaks of 1 day (a 3-day gap breaks a streak)', dx('nf.stk.1'), 2);
  check('new6', '99 streaks of 2 to 3 days', dx('nf.stk.2-3'), 1);
  check('new6', '99 streaks of 8 to 14 days (one missed day kept)', dx('nf.stk.8-14'), 1);
  check('new6', '99 streaks of 31 days or more', dx('nf.stk.31+'), 1);
  const off = xg(m1, 'nf.off') || [];
  must('new6', off.some(r => r[0] === 'zz6off' && r[1] === 'off') && off.some(r => r[0] === 'zz6share' && r[1] === 'share' && +r[2] === 25) && !off.some(r => r[0] === 'zz6on'), '99 feature switches not fully on are listed: ' + JSON.stringify(off).slice(0, 200));
  check('new6', 'the database accepts the notification and recap events', num(`select count(*) from private.an_events where event in ('notif', 'recap')`), 2);
}

async function newm7(I) {
  const D = `(${PD} - 35)`, T = hm => `((${D}::timestamp + time '${hm}') at time zone 'Europe/Paris')`, A = I.ann, B = I.bob;
  const tk = (id, topic) => `(${9700000 + id}, ${T('09:0' + id + ':00')}, 'user', ${topic ? `'${topic}'` : 'null'})`;
  const seed = `set local session_replication_role = replica;
insert into private.sd_adb as a (day, dev, k, n) values (${D}, 'desktop', 'on', 2), (${D}, 'desktop', 'off', 5), (${D}, 'phone', 'on', 1), (${D} - 1, 'phone', 'off', 7), (${D} + 1, 'phone', 'off', 7)
  on conflict (day, dev, k) do update set n = a.n + excluded.n;
insert into private.sd_ticket (ticket_id, opened_at, acct, topic) values ${[tk(1, 'account'), tk(2, 'account'), tk(3, 'report'), tk(4, null)].join(', ')};
insert into private.sd_ticket_ev (ticket_id, at, by_staff) values (9700001, ${T('11:00:00')}, false), (9700003, ${T('11:05:00')}, true);
insert into private.sd_sec (at, kind, method, ok, code, cc, acct) values (${T('12:00:00')}, 'word', 'poll', false, 'bad', 'FR', 'user'), (${T('12:01:00')}, 'word', 'poll', false, 'bad', 'FR', 'anon'),
  (${T('12:02:00')}, 'word', 'username', false, 'bad', 'BE', 'user'), (${T('12:03:00')}, 'name', 'signup', false, 'not_allowed', 'FR', 'user');
set local session_replication_role = origin;`;
  const pre = `select private.sd_roll_day(${D});`;
  const q = `public.admin_measures(${D}, ${D}, null, null, null, 'players', false)`;
  let m0, m1, er = '';
  try { m0 = adm(q, pre); m1 = adm(q, seed + '\n' + pre); } catch (e) { er = String(e && e.message || e).split('\n').filter(l => /ERROR|DETAIL/.test(l)).join(' ').slice(0, 400); m0 = m0 || {}; m1 = m1 || {}; }
  must('new7', !er, 'the seeded day with tickets, ad-blocker checks and word filter refusals rolls up: ' + er);
  const K = (M, k) => (M.rows || []).filter(r => r[0] === k).reduce((a, r) => ({ n: a.n + +r[2], s: a.s + +r[3] }), { n: 0, s: 0 });
  const dk = k => K(m1, k).n - K(m0, k).n;
  check('new7', '100 tickets about the account', dk('m90:account'), 2);
  check('new7', '100 reports of a player', dk('m90:report'), 1);
  check('new7', '100 tickets with no topic', dk('m90:none'), 1);
  check('new7', '100 reopened tickets about the account', dk('m90.ro:account'), 1);
  check('new7', '100 reopened reports', dk('m90.ro:report'), 1);
  check('new7', '100 reopened by the player', dk('m90.rb:player'), 1);
  check('new7', '100 reopened by staff', dk('m90.rb:staff'), 1);
  const ab = (M, d, i) => +(((M.x || {}).adb || []).find(r => r[0] === d) || [])[i] || 0, da = (d, i) => ab(m1, d, i) - ab(m0, d, i);
  check('new7', '101 computer sessions with an ad blocker', da('desktop', 1), 2);
  check('new7', '101 computer sessions without one', da('desktop', 2), 5);
  check('new7', '101 phone sessions with an ad blocker', da('phone', 1), 1);
  check('new7', '101 only the days of the period are counted', da('phone', 2), 0);
  check('new7', '102 poll refusals (signed in and not)', dk('m92:poll'), 2);
  check('new7', '102 username refusals', dk('m92:username'), 1);
  check('new7', '102 username rule notes are not word refusals', dk('m92:signup'), 0);

  const W = `date_trunc('week', ${PD} - 42)::date`;
  const cal = `delete from private.sd_cal;
insert into private.sd_mark (day, at, ms, final) select g.d::date, now(), 0, true from generate_series(${W} - 30, ${W} + 6, interval '1 day') g(d) on conflict (day) do update set at = excluded.at, final = true;
insert into private.sd_cal (kind, zone, d0, d1, label) values ('year', 'all', ${W} - 30, ${W} + 30, 'zz7'), ('holiday', 'A', ${W} + 1, ${W} + 1, 'zz7'), ('holiday', 'all', ${W} + 2, ${W} + 2, 'zz7'),
  ('public', 'all', ${W} + 3, ${W} + 3, 'zz7'), ('holiday', 'A', ${W} + 4, ${W} + 4, 'zz7'), ('holiday', 'B', ${W} + 4, ${W} + 4, 'zz7'), ('holiday', 'C', ${W} + 4, ${W} + 4, 'zz7');`;
  const act = (d, who, g, acct, dev, hrs) => `(${W} + ${d}, 'zz7${who}', '${g}', '${acct}', 'FR', '${dev}', null, ${hrs.reduce((a, h) => a | (1 << h), 0)})`;
  const sact = `insert into private.sd_act (day, who, game, acct, cc, dev, born, hrs) values ${[act(0, 'a', '', 'user', 'desktop', [10, 11]), act(0, 'b', '', 'anon', 'phone', [10]), act(5, 'a', '', 'user', 'desktop', [15]),
    act(1, 'c', '', 'staff', 'desktop', [20]), act(0, 'd', '', 'test', 'desktop', [10]), act(0, 'a', '2048', 'user', 'desktop', [10])].join(', ')};`;
  const qw = `public.admin_measures(${W}, ${W} + 6, null, null, null, 'players', false)`;
  const qp = `public.admin_measures(${W}, ${W} + 6, null, null, 'phone', 'players', false)`;
  let w0 = {}, w1 = {}, p0 = {}, p1 = {}, we = '';
  try { w0 = adm(qw, cal); w1 = adm(qw, cal + '\n' + sact); p0 = adm(qp, cal); p1 = adm(qp, cal + '\n' + sact); } catch (e) { we = String(e && e.message || e).split('\n').filter(l => /ERROR|DETAIL/.test(l)).join(' ').slice(0, 400); }
  must('new7', !we, 'a week with an edited holiday calendar reads back: ' + we);
  const sch = M => (M.x && M.x.sch) || {}, H = (M, t, h) => +((sch(M).h || []).find(r => r[0] === t && +r[1] === h) || [0, 0, 0])[2], dh = (t, h) => H(w1, t, h) - H(w0, t, h);
  const days = sch(w1).days || {};
  check('new7', '103 school days in the week', +days.sch || 0, 1);
  check('new7', '103 days with only zone A on holiday', +days.part || 0, 1);
  check('new7', '103 holidays (all zones, public holiday, three zones)', +days.hol || 0, 3);
  check('new7', '103 weekend days', +days.we || 0, 2);
  check('new7', '103 players at 10:00 on a school day (test account and game rows left out)', dh('sch', 10), 2);
  check('new7', '103 players at 11:00 on a school day', dh('sch', 11), 1);
  check('new7', '103 players at 15:00 on a weekend', dh('we', 15), 1);
  check('new7', '103 staff at 20:00 on a part holiday', dh('part', 20), 1);
  check('new7', '103 the device filter applies: phones at 10:00 on a school day', H(p1, 'sch', 10) - H(p0, 'sch', 10), 1);
  check('new7', '103 the device filter applies: no phone at 11:00', H(p1, 'sch', 11) - H(p0, 'sch', 11), 0);
  check('new7', '103 the calendar is sent with the figures', ((w1.x || {}).cal || []).filter(r => r[5] === 'zz7').length, 7);

  const tx = (body, who) => sql(`begin;\nselect set_config('request.jwt.claims', '{"sub":"${who}","role":"authenticated"}', true);\ncreate temp table zz7 (k text, v text) on commit drop;\n${body}\nselect k || '=' || coalesce(v, '') from zz7;\nrollback;`)
    .split('\n').filter(l => /^[a-z0-9]+=/.test(l)).reduce((o, l) => { const i = l.indexOf('='); o[l.slice(0, i)] = l.slice(i + 1); return o; }, {});
  let t = {};
  try {
    t = tx(`do $$
declare v_id bigint; v_r bigint;
begin
  v_id := public.ticket_create('zz7 subject', 'zz7 body');
  insert into zz7 values ('t1', public.ticket_topic(v_id, 'game')::text), ('t2', public.ticket_topic(v_id, 'chat')::text);
  begin perform public.ticket_topic(v_id, 'report'); insert into zz7 values ('t3', 'allowed'); exception when others then insert into zz7 values ('t3', 'refused'); end;
  insert into zz7 values ('top', (select topic from public.tickets where id = v_id)), ('sdtop', (select topic from private.sd_ticket where ticket_id = v_id));
  update public.tickets set status = 'closed' where id = v_id;
  update public.tickets set status = 'open' where id = v_id;
  perform set_config('request.jwt.claims', '{"sub":"${B}","role":"authenticated"}', true);
  insert into zz7 values ('t4', public.ticket_topic(v_id, 'idea')::text);
  perform set_config('request.jwt.claims', '{"sub":"${DAN}","role":"authenticated"}', true);
  update public.tickets set status = 'closed' where id = v_id;
  update public.tickets set status = 'open' where id = v_id;
  insert into zz7 values ('evp', (select count(*) from private.sd_ticket_ev where ticket_id = v_id and not by_staff)::text), ('evs', (select count(*) from private.sd_ticket_ev where ticket_id = v_id and by_staff)::text);
  perform set_config('request.jwt.claims', '{"sub":"${A}","role":"authenticated"}', true);
  v_id := public.ticket_create('Report: zz7', 'zz7 body');
  insert into zz7 values ('rep', (select topic from private.sd_ticket where ticket_id = v_id));
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  insert into zz7 values ('a0', (select coalesce(sum(n), 0) from private.sd_adb where day = (now() at time zone 'Europe/Paris')::date and dev = 'phone' and k = 'on')::text);
  insert into zz7 values ('a1', public.adb_note('phone', true)::text), ('a2', public.adb_note('fridge', false)::text), ('a3', public.adb_note('phone', null)::text);
  insert into zz7 values ('a4', (select coalesce(sum(n), 0) from private.sd_adb where day = (now() at time zone 'Europe/Paris')::date and dev = 'phone' and k = 'on')::text),
    ('a5', (select coalesce(sum(n), 0) from private.sd_adb where day = (now() at time zone 'Europe/Paris')::date and dev = 'other' and k = 'off')::text),
    ('a6', (select string_agg(column_name::text, ',' order by ordinal_position) from information_schema.columns where table_schema = 'private' and table_name = 'sd_adb'));
  insert into zz7 values ('w1', public.sec_note('word', 'poll', false, 'bad')::text), ('w2', public.sec_note('word', 'chat', false, 'bad')::text);
  perform set_config('request.jwt.claims', '{"sub":"${A}","role":"authenticated"}', true);
  insert into zz7 values ('w3', public.sec_note('word', 'story', false, 'bad')::text);
  insert into zz7 values ('wn', (select count(*) from private.sd_sec where kind = 'word' and at > now() - interval '1 minute' and method in ('poll', 'story'))::text),
    ('wid', (select count(*) from private.sd_sec where kind = 'word' and at > now() - interval '1 minute' and (uid is not null or ip_h is not null))::text),
    ('wac', (select string_agg(acct, ',' order by method) from private.sd_sec where kind = 'word' and at > now() - interval '1 minute'));
  begin perform public.admin_sd_cal_set(null, 'holiday', 'A', '2030-01-02', '2030-01-03', 'zz7'); insert into zz7 values ('c0', 'allowed'); exception when others then insert into zz7 values ('c0', 'refused'); end;
  perform set_config('request.jwt.claims', '{"sub":"${DAN}","role":"authenticated"}', true);
  v_r := public.admin_sd_cal_set(null, 'holiday', 'A', '2030-01-02', '2030-01-03', E'zz7\\tname');
  insert into zz7 values ('c1', (select kind || '/' || zone || '/' || d0 || '/' || d1 || '/' || label from private.sd_cal where id = v_r));
  insert into zz7 values ('c2', private.sd_daytype('2030-01-02'));
  perform public.admin_sd_cal_set(v_r, 'holiday', 'all', '2030-01-02', '2030-01-03', 'zz7');
  insert into zz7 values ('c3', private.sd_daytype('2030-01-02'));
  begin perform public.admin_sd_cal_set(null, 'holiday', 'A', '2030-01-03', '2030-01-02', 'zz7'); insert into zz7 values ('c4', 'allowed'); exception when others then insert into zz7 values ('c4', sqlerrm); end;
  perform public.admin_sd_cal_set(v_r, null, null, null, null, null);
  insert into zz7 values ('c5', (select count(*) from private.sd_cal where id = v_r)::text), ('c6', private.sd_daytype('2030-01-02'));
  insert into zz7 values ('c7', (select count(*) from public.admin_log where action = 'sd_cal' and detail->>'id' = v_r::text)::text);
end $$;
insert into zz7 values ('g1', has_function_privilege('anon', 'public.ticket_topic(bigint, text)', 'execute')::text), ('g2', has_function_privilege('anon', 'public.admin_sd_cal_set(bigint, text, text, date, date, text)', 'execute')::text),
  ('g3', has_table_privilege('authenticated', 'private.sd_cal', 'select')::text), ('g4', has_table_privilege('anon', 'private.sd_adb', 'select')::text), ('g5', has_function_privilege('anon', 'public.adb_note(text, boolean)', 'execute')::text);
insert into zz7 select 'd' || to_char(d, 'MMDD'), private.sd_daytype(d) from unnest(array['2026-08-20', '2026-09-15', '2026-09-19', '2026-11-11', '2026-12-21', '2027-02-15', '2027-03-29', '2027-05-07', '2027-07-05']::date[]) d;`, A);
  } catch (e) { t = { err: String(e && e.message || e).split('\n').filter(l => /ERROR|DETAIL|CONTEXT/.test(l)).join(' ').slice(0, 400) }; }
  must('new7', !t.err, 'the ticket, word filter and calendar functions run: ' + (t.err || ''));
  check('new7', '100 the player can give a topic to a new ticket', t.t1 === 'true' ? 1 : 0, 1);
  check('new7', '100 the topic cannot be changed once given', t.t2 === 'false' ? 1 : 0, 1);
  check('new7', '100 "report" cannot be chosen by hand', t.t3 === 'refused' ? 1 : 0, 1);
  check('new7', '100 another player cannot set the topic', t.t4 === 'false' ? 1 : 0, 1);
  check('new7', '100 the topic is kept for the statistics', t.top === 'game' && t.sdtop === 'game' ? 1 : 0, 1);
  check('new7', '100 reopened by the player when they write again', +t.evp, 1);
  check('new7', '100 reopened by staff', +t.evs, 1);
  check('new7', '100 a ticket made by Report gets the topic "report"', t.rep === 'report' ? 1 : 0, 1);
  check('new7', '101 a visitor\'s browser adds one to the day total', +t.a4 - +t.a0, 1);
  check('new7', '101 an unknown device is counted as other, an empty answer is refused', t.a1 === 'true' && t.a2 === 'true' && t.a3 === 'false' && +t.a5 >= 1 ? 1 : 0, 1);
  check('new7', '101 the ad-blocker table keeps only the day, the device, yes or no and a total', t.a6 === 'day,dev,k,n' ? 1 : 0, 1);
  check('new7', '102 a word refusal is noted for a visitor and a player', t.w1 === 'true' && t.w3 === 'true' ? 1 : 0, 1);
  check('new7', '102 an unknown place is refused', t.w2 === 'false' ? 1 : 0, 1);
  check('new7', '102 word refusals noted', +t.wn, 2);
  check('new7', '102 no player id and no network kept with them', +t.wid, 0);
  check('new7', '102 only the kind of account is kept', t.wac === 'anon,user' ? 1 : 0, 1);
  check('new7', '103 a player cannot change the calendar', t.c0 === 'refused' ? 1 : 0, 1);
  check('new7', '103 an admin adds a period (control characters taken out of the name)', t.c1 === 'holiday/A/2030-01-02/2030-01-03/zz7name' ? 1 : 0, 1);
  check('new7', '103 one zone on holiday is a part holiday', t.c2 === 'part' ? 1 : 0, 1);
  check('new7', '103 an admin changes it to all zones', t.c3 === 'hol' ? 1 : 0, 1);
  check('new7', '103 a period that ends before it starts is refused', /bad_period/.test(t.c4 || '') ? 1 : 0, 1);
  check('new7', '103 an admin removes it', +t.c5 === 0 && t.c6 === 'none' ? 1 : 0, 1);
  check('new7', '103 the three changes are in the admin log', +t.c7, 3);
  check('new7', '103 visitors cannot call the new functions or read the calendar', t.g1 === 'false' && t.g2 === 'false' && t.g3 === 'false' && t.g4 === 'false' ? 1 : 0, 1);
  check('new7', '101 visitors can send the ad-blocker answer', t.g5 === 'true' ? 1 : 0, 1);
  const want = { d0820: 'none', d0915: 'sch', d0919: 'we', d1111: 'hol', d1221: 'hol', d0215: 'part', d0329: 'hol', d0507: 'hol', d0705: 'hol' };
  for (const [k, v] of Object.entries(want)) check('new7', `103 seeded 2026-2027 calendar: ${k.slice(1, 3)}/${k.slice(3)} is "${v}"`, t[k] === v ? 1 : 0, 1);
}

async function intake() {
  const cf = api.conf(), sp = P + 'lk' + Date.now().toString(36), ua = await acct('ann');
  const post = (rows, tok) => { const h = { apikey: cf.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, a = tok || (/^eyJ/.test(cf.key) ? cf.key : ''); if (a) h.Authorization = 'Bearer ' + a; return fetch(cf.url + '/rest/v1/analytics_events', { method: 'POST', headers: h, body: JSON.stringify(rows) }).then(async r => r.ok ? '' : r.status + ' ' + (await r.text()).slice(0, 160), e => 'network ' + e.message); };
  let n = 0;
  const rows = (s, k, uid) => Array.from({ length: k }, () => ({ client_at: new Date(Date.now() - 600000 + n).toISOString(), session_id: s, visitor_id: sp + 'v', user_id: uid || null, event: 'banner', props: { act: 'view', i: n++ }, device: 'desktop' }));
  const got = s => num(`select count(*) from public.analytics_events where session_id = '${s}'`);
  const rk = k => num(`select coalesce(max(n), 0) from private.analytics_rate where k = '${k}' and w = date_trunc('hour', now())`);
  const setk = (k, v) => sql(`insert into private.analytics_rate (k, w, n) values ('${k}', date_trunc('hour', now()), ${v}) on conflict (k, w) do update set n = excluded.n;`);
  if (new Date().getUTCMinutes() >= 58) await sleep((61 - new Date().getUTCMinutes()) * 60000 - new Date().getUTCSeconds() * 1000);
  const isnap = () => Object.fromEntries(sql(`select k || '=' || n from private.analytics_rate where k like 'i:%' and w = date_trunc('hour', now())`).split('\n').filter(Boolean).map(x => x.split('=')));
  const ib = isnap(), errs = [];
  let sent = 0;
  for (let k = 0; k < 24; k++) {
    const tok = k % 2 ? ua.token : null, uid = k % 2 ? ua.uid : null, a = sp + 'a' + k, b = sp + 'b' + k;
    const A = rows(a, 12, uid).concat(rows(b, 12, uid)), B = rows(b, 12, uid).concat(rows(a, 12, uid));
    (await Promise.all([post(A, tok), post(B, tok)])).forEach(x => x && errs.push(x));
    sent += A.length + B.length;
  }
  const kept = num(`select count(*) from public.analytics_events where session_id like '${sp}a%' or session_id like '${sp}b%'`);
  must('lock', !errs.length, `24 pairs of batches (48) sent at the same time, each with rows of two sessions in opposite orders (signed in and not), none fails with a deadlock or a 500 (${errs.length} failed${errs.length ? ': ' + errs[0] : ''})`);
  check('lock', 'every row of those batches is kept', kept, sent);
  const ia = isnap(), ik = Object.keys(ia).sort((x, y) => (ia[y] - (ib[y] || 0)) - (ia[x] - (ib[x] || 0)))[0] || '', uk = 'u:' + ua.uid;
  const i0 = rk(ik), u0 = rk(uk), all0 = rk('all');
  try {
    if (!must('lock', /^i:[0-9a-f]{32}$/.test(ik) && i0 - (+ib[ik] || 0) === kept, `the address counter of the test requests counts every kept row (${ik ? i0 - (+ib[ik] || 0) : 'none'} of ${kept})`)) return;
    const s1 = sp + 'ls';
    setk('s:' + s1, 2998);
    await post(rows(s1, 4));
    check('lock', 'session limit: with 2998 rows this hour, 2 of 4 more rows are kept', got(s1), 2);
    check('lock', 'session limit: the session counter counts all 4', rk('s:' + s1), 3002);
    check('lock', 'session limit: the address counter counts the 2 kept rows only', rk(ik) - i0, 2);
    const s2 = sp + 'lu', i1 = rk(ik);
    setk(uk, 3998);
    await post(rows(s2, 4, ua.uid), ua.token);
    check('lock', 'account limit: with 3998 rows this hour, 2 of 4 more signed-in rows are kept', got(s2), 2);
    check('lock', 'account limit: the session counter counts all 4', rk('s:' + s2), 4);
    check('lock', 'account limit: the account counter counts all 4', rk(uk), 4002);
    check('lock', 'account limit: the address counter counts the 2 kept rows only', rk(ik) - i1, 2);
    const s3 = sp + 'li';
    setk(ik, 19998);
    await post(rows(s3, 4));
    check('lock', 'address limit: with 19998 rows this hour, 2 of 4 more rows are kept', got(s3), 2);
    check('lock', 'address limit: the session counter counts all 4', rk('s:' + s3), 4);
    check('lock', 'address limit: the address counter counts all 4', rk(ik), 20002);
    setk(ik, i0);
    const s4 = sp + 'lt', s5 = sp + 'lw';
    setk('all', 499998);
    await post(rows(s4, 3));
    check('lock', 'total limit: a batch of 3 that goes over 500000 rows this hour is not kept', got(s4), 0);
    check('lock', 'total limit: the total counter counts the batch', rk('all'), 500001);
    setk('all', 499998);
    await post(rows(s5, 2));
    check('lock', 'total limit: a batch of 2 that reaches 500000 is kept', got(s5), 2);
  } finally {
    if (ik) setk(ik, i0);
    setk(uk, u0); setk('all', all0 + 13);
    sql(`delete from private.analytics_rate where k like 's:${sp}%'; delete from private.an_link where k like 's:${sp}%' or k like 'v:${sp}%'; delete from public.analytics_events where session_id like '${sp}%';`);
  }
}

if (require.main === module) (async () => {
  const I = await ids();
  DAN = I.dan;
  if (process.env.LOCK_ONLY) { await intake(); return report(); }
  const today = sql(seedSql(I)).split('\n').filter(x => /^\d{4}-/.test(x)).pop();
  if (process.env.SEED_ONLY) { console.log('seeded', num(`select count(*) from public.analytics_events where session_id like '${P}%'`), 'events; today', today); return; }
  const M = model(today), day = M.day;
  try {
    const [s0, s1] = both(`public.admin_data('stats', 30)`);
    const ser = (D, d) => (D.series || []).find(r => r.day === d) || {};
    for (const d of Object.keys(M.days).sort()) {
      const a = M.days[d], b = ser(s0, d), c = ser(s1, d);
      if (!c.day) continue;
      check('ov', `sessions started on ${d}`, c.sessions - b.sessions, a.start);
      check('ov', `game launches on ${d}`, c.launches - b.launches, a.lch);
      check('ov', `hours played on ${d}`, +(c.hours - b.hours).toFixed(2), +(a.sec / 3600).toFixed(2));
      check('ov', `active players on ${d} (hand SQL)`, c.active, hand(`${PDAY} = '${d}'`));
      check('ov', `signed-in players on ${d} (hand SQL)`, c.signed_in, handU(`${PDAY} = '${d}'`));
    }
    const d5 = day(5);
    check('staff', `${d5}: only staff and a test account played; active players added`, ser(s1, d5).active - ser(s0, d5).active, 1);
    check('staff', `${d5}: hours added are the staff member's only`, +(ser(s1, d5).hours - ser(s0, d5).hours).toFixed(2), 0.5);
    const O = s1.overview;
    check('ov', 'Active today (hand SQL, Paris day)', O.active_today, hand(`${PDAY} = ${PD}`));
    check('ov', 'Active 7 days (hand SQL, Paris calendar days)', O.active_7d, hand(`${PDAY} > ${PD} - 7`));
    check('ov', 'Active 30 days (hand SQL)', O.active_30d, hand(`${PDAY} > ${PD} - 30`));
    check('ov', 'Signed in 7 days (hand SQL)', O.signed_in_7d, handU(`${PDAY} > ${PD} - 7`));
    check('ov', 'Active in the 7 days before (hand SQL)', O.active_p7, hand(`${PDAY} between ${PD} - 13 and ${PD} - 7`));
    check('ov', 'Average per launch base: launches in the period', s1.play.visits - s0.play.visits, M.X.filter(s => s.g).length);
    check('ov', 'hours played in the period', +(s1.play.hours - s0.play.hours).toFixed(2), +(M.X.reduce((t, s) => t + (s.act || 0), 0) / 3600).toFixed(2));

    const [a0, a1] = both(`public.admin_data('activity', 30)`);
    check('act', 'sessions added by the seed (a session ends after 30 idle minutes)', a1.sess.n - a0.sess.n, M.visits);
    check('act', 'sessions with a game added', a1.sess.played - a0.sess.played, M.X.filter(s => s.g).length);
    check('act', 'Players "Today" equals Overview "Active today"', a1.now.today.players, O.active_today);
    check('act', 'Players "Last 7 days" equals Overview "Active 7 days"', a1.now.d7.players, O.active_7d);
    check('act', 'Players "Last 30 days" equals Overview "Active 30 days"', a1.now.d30.players, O.active_30d);
    check('act', 'Players "Sessions" equals the total of Overview "Sessions per day"', a1.sess.n, s1.series.reduce((t, r) => t + (+r.sessions || 0), 0));
    const iv = P + 's' + S.findIndex(s => s.idle);
    const vv = sql(`select count(*), max(dur) from private.an_visits(now() - interval '20 days') where session_id = '${iv}'`).split('|');
    check('act', 'a tab left idle for 2 hours makes two sessions', +vv[0], 2);
    check('act', 'and the longest of them lasts 5 minutes, not 2 hours', +vv[1], 300);

    const [u0, u1] = both(`public.admin_data('usage', 30)`);
    const ug = (U, g) => (U.games || []).find(x => x.id === g) || {};
    const og = (D, g) => (D.games || []).find(x => x.game_id === g) || {};
    for (const g of GAMES) {
      const m = M.games[g], b = ug(u0, g), c = ug(u1, g);
      check('use', `${g}: launches added`, (+c.launches || 0) - (+b.launches || 0), m.launches);
      check('use', `${g}: real plays added`, (+c.plays || 0) - (+b.plays || 0), m.plays);
      check('use', `${g}: active seconds added`, (+c.sec || 0) - (+b.sec || 0), m.sec);
      check('use', `${g}: bounces added`, (+c.bounced || 0) - (+b.bounced || 0), m.bounced);
      check('ov', `${g}: Overview errors added`, (+og(s1, g).errors || 0) - (+og(s0, g).errors || 0), m.errors);
      check('ov', `${g}: Overview launches equal the Games tab`, +og(s1, g).launches || 0, +c.launches || 0);
      check('ov', `${g}: Overview real plays equal the Games tab`, +og(s1, g).plays || 0, +c.plays || 0);
      check('ov', `${g}: Overview play time equals the Games tab`, +og(s1, g).sec || 0, +c.sec || 0);
    }

    const [e0, e1] = both(`public.admin_data('errors', 30)`);
    const ne = M.X.filter(s => s.err).length;
    check('err', 'errors added (test account left out)', e1.n - e0.n, ne);
    check('err', 'sessions with an error added', e1.sessions - e0.sessions, ne);
    check('err', 'all sessions on the Errors tab equal the Players tab', e1.sess_all, a1.sess.n);
    const grp = (e1.groups || []).find(g => g.msg === ERRMSG) || {};
    check('err', 'the seeded error group counts staff and players', grp.n, ne);
    const me = adm(`public.admin_data('error', 30, null, '${String(grp.sig || '').replace(/'/g, "''")}')`);
    check('err', 'the error detail uses the same period', me.n, grp.n);
    const im = adm(`public.admin_data('insights', 30)`).m.sessions;
    check('ins', 'Player data "Sessions" equals the Players tab (a session ends after 30 idle minutes)', im.n, a1.sess.n);
    for (const x of a1.sess.b || []) check('ins', `Player data session length "${x.k}" equals the Players tab`, ((im.b || []).find(y => y.k === x.k) || {}).n, x.n);
    for (const n of [1, 7]) check('ins', `Player data, ${n} day(s): sessions counted from Paris midnight`, adm(`public.admin_insights(${n})`).coverage.sessions, num(`select count(distinct e.session_id) from public.analytics_events e where e.skip <= 1 and ${PDAY} > ${PD} - ${n}`));

    sql(`delete from private.sd_mark where day between ${PD} - 16 and ${PD} - 1;`);
    const DM = `public.admin_measures(${PD} - 15, ${PD} - 1, null, null, null, 'players', true)`;
    const [m0, m1] = both(DM);
    const dsum = (D, i, k) => (D.daily || []).filter(r => r[0] === i && r[1] === k).reduce((t, r) => t + (+r[2] || 0), 0);
    const dau = (D, d) => +(((D.act || []).find(x => x.d === d) || {}).dau) || 0;
    for (let k = 1; k <= 15; k++) {
      const d = day(k), a = M.days[d];
      check('data', `Data view sessions on ${d}`, dsum(m1, 15 - k, 'm3.n') - dsum(m0, 15 - k, 'm3.n'), a ? a.ses.size : 0);
      check('data', `Data view length rows add up to the sessions on ${d}`, dsum(m1, 15 - k, 'm3.b') - dsum(m0, 15 - k, 'm3.b'), a ? a.ses.size : 0);
      if (k > 1) check('data', `Data view daily players on ${d}`, dau(m1, d) - dau(m0, d), a ? a.who.size : 0);
    }
    check('data', `Data view, default account filter, ${d5}: the staff session is counted`, dsum(m1, 10, 'm3.n') - dsum(m0, 10, 'm3.n'), 1);

    recount();
    backfill();
    await newm(I);
    await newm2();
    await newm3();
    await newm5(I);
    await newm6(I);
    await newm7(I);
    await intake();
    const b = await lib.launch();
    try { await ui(b); await uiFr(b); await live(b); } finally { await b.close(); }
  } finally {
    if (!process.env.KEEP) sql(`${DROP} delete from private.an_link where k like 's:${P}%' or k like 'v:${P}%'; delete from private.sd_mark where day between ${PD} - 16 and ${PD} - 1;`);
  }
  report();
})().catch(e => { console.error(e); process.exit(1); });
