const lib = require('../lib.js');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-Atqc', q]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const R = Date.now().toString(36).slice(-5);
const P = 'Passw0rd123';
const out = [], fail = [];
const must = (ok, m, d) => { (ok ? out : fail).push(m + (ok || d === undefined ? '' : ' | ' + JSON.stringify(d).slice(0, 300))); return !!ok; };
const U = {};
const email = k => 'dqt_' + k + '_' + R + '@dqt.example.com';
async function mk(k, dn) {
  const c = lib.api.conf(), e = email(k), un = 'dqt_' + k + R;
  const r = await fetch(c.url + '/auth/v1/admin/users', { method: 'POST', headers: { apikey: c.service, Authorization: 'Bearer ' + c.service, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e, password: P, email_confirm: true, user_metadata: { username: un } }) });
  const j = await r.json();
  if (!r.ok) throw new Error('could not create ' + e + ' ' + JSON.stringify(j).slice(0, 200));
  sql("update public.profiles set username = '" + un + "', display_name = " + (dn ? "'" + dn + "'" : 'null') + ", last_lang = 'en' where id = '" + j.id + "'");
  U[k] = { id: j.id, e, un, dn };
  return U[k];
}
const toks = {};
const tok = async k => toks[k] || (toks[k] = (await lib.api.login(U[k].e, P)).access_token);
const rpc = async (k, f, b) => lib.api.rpc(f, b || {}, await tok(k));
const friends = (a, b) => sql("insert into public.friends (user_id, friend_id) values ('" + U[a].id + "', '" + U[b].id + "'), ('" + U[b].id + "', '" + U[a].id + "') on conflict do nothing");
const quiet = () => { try { localStorage.setItem('gameplay:seen', '999'); localStorage.setItem('gameplay:welcome', JSON.stringify({ s: 'skip', likes: [] })); } catch (e) {} };
async function signedIn(b, k, o = {}) {
  const v = await lib.visitor(b, Object.assign({ init: quiet, consent: 'all', lang: 'en' }, o));
  await v.goto('', 600);
  await v.login(U[k].e, P);
  await sleep(800);
  return v;
}
const txt = (v, sel) => v.page.evaluate(s => [...document.querySelectorAll(s)].map(e => e.innerText.replace(/\s+/g, ' ').trim()), sel);
const openList = async v => { await v.page.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); }); await v.page.waitForSelector('#chat .so-lv', { timeout: 20000 }); await sleep(1500); };
const dayKey = n => { const d = new Date(Date.now() - n * 864e5); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

const T = {
  async days(b) {
    sql("insert into public.play_days (user_id, day) select '" + U.a.id + "', d::date from unnest(array['" + [1, 2, 3, 4, 5].map(dayKey).join("','") + "']) d on conflict do nothing");
    sql("insert into public.game_stats (user_id, game_id, plays, seconds_played, last_played) values ('" + U.a.id + "', 'stack', 4, 600, now() - interval '1 day') on conflict do nothing");
    const v = await signedIn(b, 'a');
    await v.page.waitForFunction(() => Ameplay.home && Ameplay.home.streak() >= 5, null, { timeout: 30000 }).catch(() => {});
    const st = await v.page.evaluate(() => Ameplay.home.streak());
    await v.page.click('#pbtn'); await sleep(300); await v.page.click('#pmenu [data-go="mstats"]');
    await v.page.waitForSelector('#stbody .tiles .tile:nth-child(4) b', { timeout: 20000 });
    await sleep(1500);
    const tile = await v.page.evaluate(() => { const t = document.querySelector('#stbody .tiles .tile:nth-child(4)'); return { n: +t.querySelector('b').dataset.n, em: t.querySelector('em').textContent }; });
    must(st >= 5 && tile.n >= 5 && tile.n >= st, 'Stats: days played counts the play days saved on the account, never fewer than the current streak', { st, tile });
    await v.page.keyboard.press('Escape'); await sleep(600);
    const m = new Date().getMonth(), d = new Date().getDate();
    if (m === 11 || (m === 0 && d <= 15)) {
      await v.page.click('#pbtn'); await sleep(300);
      await v.page.click('#rcItem'); await v.page.waitForSelector('#rcov .rc-card', { timeout: 15000 }); await sleep(800);
      const rc = await v.page.evaluate(() => ({ c1: document.querySelector('#rcov .rc-c0').innerText.replace(/\s+/g, ' '), best: +((document.querySelector('#rcov .rc-c3 .rc-big b') || {}).textContent || 0) }));
      must(rc.best >= st && /over 5 different days/.test(rc.c1), 'Recap: the longest streak is at least the current streak and the days come from the account', { st, rc });
    }
    await v.close();
  },
  async opinion(b) {
    const g = 'stack';
    sql("insert into private.home_cache (k, at, data) values ('likes', now(), '[{\"g\": \"" + g + "\", \"pct\": 77, \"n\": 31, \"w\": 0.6, \"h\": false}]'::jsonb) on conflict (k) do update set at = excluded.at, data = excluded.data");
    try {
      const v = await signedIn(b, 'a');
      await v.page.waitForFunction(() => { try { const h = JSON.parse(localStorage.getItem('gameplay:home') || '{}'); return !!(h.likes && h.likes.list && h.likes.list.length); } catch (e) { return false; } }, null, { timeout: 30000 }).catch(() => {});
      await v.page.reload(); await v.ready(); await sleep(1200);
      await v.page.evaluate(id => { location.hash = '#/' + id; }, g);
      await v.page.waitForSelector('#ginfo .gi-facts', { timeout: 20000 });
      await sleep(1500);
      const t = await v.page.evaluate(() => { const e = document.querySelector('#ginfo .hm-like'); return e ? e.innerText.replace(/\s+/g, ' ') : null; });
      must(!!t && /77 % liked/.test(t) && /31 votes/.test(t), "Game page: players' opinion shows right after a reload (cached list)", t);
      await v.close();
    } finally { sql("delete from private.home_cache where k = 'likes'"); }
  },
  async callpv(b) {
    const g = await rpc('b', 'chat_group_create', { p_name: 'Dqt calls ' + R, p_members: [U.a.id] });
    U.g = g;
    for (const [kind, id] of [['group', g], ['dm', U.a.id]]) {
      const c = await rpc('b', 'call_start', { p_kind: kind, p_id: id, p_video: false, p_sid: null });
      await rpc('b', 'call_leave', { p_id: c.id || c.call });
    }
    const v = await signedIn(b, 'a');
    await openList(v);
    const rows = await txt(v, '#chat .so-fb');
    const gr = rows.find(r => r.includes('Dqt calls')) || '', dr = rows.find(r => r.includes(U.b.dn)) || '';
    must(/Missed group voice call/.test(gr) && !/Call back/.test(gr), 'Chat list: a missed group call preview has no button text in it', gr);
    must(/Missed voice call/.test(dr) && !/Call back/.test(dr), 'Chat list: a missed call preview has no button text in it', dr);
    await v.close();
  },
  async pins(b) {
    const g = 'stack';
    await rpc('b', 'chat_send', { p_kind: 'dm', p_id: U.a.id, p_type: 'game', p_meta: { g } });
    const ch = await rpc('b', 'chat_send', { p_kind: 'dm', p_id: U.a.id, p_type: 'game', p_meta: { g, s: 321 } });
    await rpc('a', 'chat_msg_pin', { p_msg: ch, p_on: true });
    const v = await signedIn(b, 'a');
    await v.page.evaluate(id => Ameplay.chat.open({ kind: 'dm', id }), U.b.id);
    await v.page.waitForSelector('#chat .cm-pb', { timeout: 20000 });
    const t = (await txt(v, '#chat .cm-pb'))[0] || '';
    must(/Challenge · Stack/.test(t), 'Pinned bar: a pinned challenge card names its game', t);
    await v.close();
  },
  async starfile(b) {
    const name = 'Exposé - version finale ' + R + '.pdf', p = U.b.id + '/' + U.a.id + '/' + crypto.randomBytes(8).toString('hex') + '.pdf';
    const c = lib.api.conf();
    const r = await fetch(c.url + '/storage/v1/object/dm/' + p, { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + await tok('b'), 'Content-Type': 'application/pdf' }, body: Buffer.from('%PDF-1.4\n') });
    must(r.status === 200, 'test file uploaded', r.status);
    const id = await rpc('b', 'chat_send', { p_kind: 'dm', p_id: U.a.id, p_type: 'file', p_meta: { path: p, name } });
    await rpc('a', 'chat_star', { p_msgs: [id] });
    const v = await signedIn(b, 'a');
    await openList(v);
    await v.page.click('#chat [data-ch="cmstars"]');
    await v.page.waitForSelector('#chat .cm-sr', { timeout: 20000 });
    const t = (await txt(v, '#chat .cm-sr .cm-srt'))[0] || '';
    must(t.includes(name) && !t.includes(U.b.dn), 'Starred messages: a starred file shows its file name, not the sender', t);
    await v.close();
  },
  async storycard(b) {
    const live = await rpc('a', 'story_post', { p_kind: 'text', p_body: 'Live story ' + R, p_bg: 1, p_font: 0 });
    const gone = await rpc('a', 'story_post', { p_kind: 'text', p_body: 'Old story ' + R, p_bg: 2, p_font: 0 });
    const sid = x => typeof x === 'object' && x ? x.id : x;
    await rpc('b', 'story_reply', { p_id: sid(gone), p_body: null, p_emoji: '😂' });
    sql("update public.stories set expires_at = now() - interval '1 minute' where id = " + sid(gone));
    await rpc('b', 'story_reply', { p_id: sid(live), p_body: null, p_emoji: '❤️' });
    const v = await signedIn(b, 'a');
    await v.page.evaluate(id => Ameplay.chat.open({ kind: 'dm', id }), U.b.id);
    await v.page.waitForSelector('#chat .sy-q', { timeout: 20000 });
    await sleep(4000);
    const cards = await txt(v, '#chat .sy-q');
    const l = cards.find(t => t.includes('Live story')) || '', o = cards.find(t => t.includes('Old story')) || '';
    must(l && !/no longer available/.test(l), 'Story reaction card: a live story is not called gone when the chat is opened first', cards);
    must(/no longer available/.test(o), 'Story reaction card: an expired story is still called gone', cards);
    await v.close();
  },
  async repmerge() {
    const id = await rpc('a', 'report_user', { p_uid: U.b.id, p_reason: 'harassment', p_details: 'First words ' + R, p_block: false });
    const m = await rpc('b', 'chat_send', { p_kind: 'dm', p_id: U.a.id, p_type: 'text', p_body: 'Reported line ' + R, p_meta: {}, p_reply: null });
    const mid = +(m && typeof m === 'object' ? m.id : m) || +sql("select max(id) from public.dms where from_id = '" + U.b.id + "'");
    const id2 = await rpc('a', 'chat_report', { p_msg: mid, p_reason: 'inappropriate', p_details: 'Second words ' + R });
    await rpc('a', 'chat_report', { p_msg: mid, p_reason: 'inappropriate', p_details: 'Second words ' + R });
    const tk = (await lib.api.login(lib.USERS.owner[0], lib.USERS.owner[1])).access_token;
    const L = await lib.api.rpc('admin_reports', { p_status: 'open', p_limit: 100 }, tk);
    const r = (Array.isArray(L) ? L : []).find(x => +x.id === +id) || {};
    const d = String(r.details || '');
    must(+id2 === +id && d.includes('First words ' + R) && d.includes('Second words ' + R) && d.split('Second words').length === 2 && (r.context && (r.context.reported || []).map(Number).includes(mid)), 'Reports: a second report on the same player keeps the new words for staff, once', { id, id2, d, reported: r.context && r.context.reported });
  }
};

async function cleanup() {
  const ids = Object.values(U).filter(x => x && x.id).map(x => "'" + x.id + "'");
  if (!ids.length) return;
  sql('delete from public.chat_groups where created_by in (' + ids.join(',') + ')');
  sql('delete from private.calls where started_by in (' + ids.join(',') + ')');
  sql('delete from public.user_reports where reporter in (' + ids.join(',') + ') or target in (' + ids.join(',') + ')');
  sql('delete from private.sd_ticket where ticket_id in (select id from public.tickets where user_id in (' + ids.join(',') + '))');
  sql('delete from auth.users where id in (' + ids.join(',') + ')');
}

(async () => {
  const b = await lib.launch();
  try {
    await mk('a', 'Dqt Alba');
    await mk('b', 'Dqt Bruno');
    friends('a', 'b');
    for (const k of Object.keys(T)) {
      if (ONLY.length && !ONLY.includes(k)) continue;
      const n0 = out.length + fail.length;
      try { await T[k](b); } catch (e) { fail.push(k + ': ' + String(e && e.stack || e).slice(0, 400)); }
      console.log('[' + k + '] ' + (out.length + fail.length - n0) + ' checks');
    }
  } finally { await b.close(); await cleanup().catch(e => fail.push('cleanup: ' + e.message)); }
  out.forEach(m => console.log('PASS ' + m));
  fail.forEach(m => console.log('FAIL ' + m));
  console.log(fail.length ? 'dataqa: ' + fail.length + ' FAILED, ' + out.length + ' passed' : 'PASS dataqa: ' + out.length + ' checks');
  process.exit(fail.length ? 1 : 0);
})();
