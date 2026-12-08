process.env.EXTRA_USERS = process.env.EXTRA_USERS || '16';
const lib = require('../lib.js');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atqc', q]).toString().trim();
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const on = k => !ONLY.length || ONLY.indexOf(k) >= 0;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const P = 'Passw0rd123';
const ACC = { ann: 'ann@example.com', bob: 'bob@example.com', cat: 'cat@example.com', dan: 'adm_dan@example.com' };
const NAME = { ann: 'ann_player', bob: 'bob_player', cat: 'cat_player', dan: 'adm_dan' };
for (let i = 1; i <= 12; i++) { ACC['s' + i] = 'load' + i + '@example.com'; NAME['s' + i] = 'load_player' + i; }
const out = [], fail = [], info = [];
const must = (ok, m) => { (ok ? out : fail).push(m); };
const id = {}, tok = {};
const q = s => "'" + String(s).replace(/'/g, "''") + "'";
const login = async who => tok[who] || (tok[who] = (await lib.api.login(ACC[who], P)).access_token);
const rpc = async (who, fn, body) => lib.api.rpc(fn, body || {}, who ? await login(who) : undefined);
const err = p => p.then(v => ({ ok: true, v }), e => ({ ok: false, status: e.status, code: e.body && e.body.code, msg: String(e.message || '') }));
const tryRpc = (who, fn, body) => err(rpc(who, fn, body));
const said = r => r.ok ? 'allowed: ' + JSON.stringify(r.v).slice(0, 90) : 'refused: ' + (r.code || r.status) + ' ' + r.msg.slice(0, 60);
const friends = (a, b) => sql("insert into public.friends (user_id, friend_id) values ('" + id[a] + "', '" + id[b] + "'), ('" + id[b] + "', '" + id[a] + "') on conflict do nothing");
const online = (...w) => w.forEach(x => sql("insert into private.presence_now (user_id, at) values ('" + id[x] + "', now()) on conflict (user_id) do update set at = now()"));
const store = async (who, p, method = 'GET', body, type) => {
  const c = lib.api.conf(), h = { apikey: c.key };
  if (who) h.Authorization = 'Bearer ' + await login(who);
  if (type) h['Content-Type'] = type;
  const r = await fetch(c.url + '/storage/v1/' + p, { method, headers: h, body });
  return r.status;
};
const logs = (who, act, extra) => +sql('select count(*) from public.admin_log where admin_id = ' + q(id[who]) + ' and action = ' + q(act) + (extra || ''));
const T0 = new Date().toISOString();

const SNAP = [['public.friends', 'user_id in (A) or friend_id in (A)'], ['public.user_blocks', 'blocker in (A) or blocked in (A)'], ['public.friend_requests', 'from_id in (A) or to_id in (A)'], ['private.chat_privacy', 'user_id in (A)'], ['private.friend_find', 'user_id in (A)'], ['private.call_prefs', 'user_id in (A)']];
const saved = {};
const allIds = () => Object.keys(NAME).map(k => q(id[k])).join(',');
function snap() { for (const [t, w] of SNAP) saved[t] = sql("select coalesce(json_agg(x), '[]') from " + t + ' x where ' + w.replace(/A/g, allIds())); }
function restore() {
  for (const [t, w] of SNAP) {
    if (saved[t] === undefined) continue;
    try {
      sql('delete from ' + t + ' where ' + w.replace(/A/g, allIds()));
      sql('insert into ' + t + ' overriding system value select * from json_populate_recordset(null::' + t + ', ' + q(saved[t]) + '::json) on conflict do nothing');
    } catch (e) { fail.push('restore ' + t + ': ' + String(e && e.message || e).replace(/\s+/g, ' ').slice(-160)); }
  }
}

function reset() {
  const all = Object.keys(NAME).map(k => q(id[k])).join(','), load = Object.keys(NAME).filter(k => /^s/.test(k)).map(k => q(id[k])).join(',');
  sql('delete from public.chat_groups where name like ' + q('v11%'));
  sql('delete from private.rate_hits where uid in (' + all + ')');
  sql('delete from public.user_blocks where blocker in (' + all + ') or blocked in (' + all + ')');
  sql('delete from private.chat_privacy where user_id in (' + all + ')');
  sql('delete from private.friend_find where user_id in (' + all + ')');
  sql('delete from public.friend_requests where from_id in (' + all + ') or to_id in (' + all + ')');
  sql('delete from public.friends where user_id in (' + load + ') or friend_id in (' + load + ')');
  sql("update private.calls set ended_at = now() where ended_at is null and started_by in (" + all + ")");
  for (const [a, b] of [['ann', 'bob'], ['ann', 'cat'], ['bob', 'cat']]) friends(a, b);
}

async function setup() {
  await lib.users();
  for (const k in NAME) id[k] = sql('select id from public.profiles where username = ' + q(NAME[k]));
  snap();
  reset();
}

async function receipts() {
  const m = await rpc('ann', 'chat_send', { p_kind: 'dm', p_id: id.bob, p_type: 'text', p_body: 'v11 receipt check' });
  await rpc('bob', 'chat_privacy_set', { p_receipts: false });
  await rpc('bob', 'chat_read', { p_kind: 'dm', p_id: id.ann });
  sql('update public.dms set read_at = coalesce(read_at, now()) where id = ' + (+m));
  const L = await rpc('ann', 'dm_thread', { p_with: id.bob });
  const row = (L || []).find(x => +x.id === +m);
  must(row && !row.read_at, 'the older dm_thread call does not show when bob read a message after bob turned read receipts off (' + (row ? 'read_at ' + row.read_at : 'message missing') + ')');
  const p = id.ann + '/' + id.bob + '/v11once' + Date.now() + '.png';
  const o = sql("insert into public.dms (from_id, to_id, kind, body, meta) values (" + q(id.ann) + ", " + q(id.bob) + ", 'image', null, " + q(JSON.stringify({ path: p, once: true, w: 1, h: 1 })) + "::jsonb) returning id");
  const t = JSON.stringify(await rpc('bob', 'dm_thread', { p_with: id.ann })), i = JSON.stringify(await rpc('bob', 'dm_inbox', {}));
  must(t.indexOf('v11once') < 0 && i.indexOf('v11once') < 0, 'the file path of a view-once picture reaches the receiver through neither dm_thread nor dm_inbox (' + (t.indexOf('v11once') >= 0 ? 'dm_thread ' : '') + (i.indexOf('v11once') >= 0 ? 'dm_inbox' : '') + ')');
  sql('delete from public.dms where id in (' + (+m) + ', ' + (+o) + ')');
}

const ST = {};
async function stories() {
  const p = id.ann + '/v11story' + Date.now() + '.png';
  const u = await store('ann', 'object/stories/' + p, 'POST', PNG, 'image/png');
  const s = await tryRpc('ann', 'story_post', { p_kind: 'image', p_path: p, p_w: 1, p_h: 1 });
  must(u === 200 && s.ok, 'setup: ann posts a picture story (' + u + ', ' + said(s) + ')');
  ST.id = s.ok ? (s.v && s.v.id || s.v) : null; ST.path = p;
  must(await store('bob', 'object/authenticated/stories/' + p) === 200, 'control: bob, a friend, can open the story picture');
  must(await store('s1', 'object/authenticated/stories/' + p) !== 200, 'control: a stranger cannot open the story picture');
  const c = lib.api.conf();
  const r = await fetch(c.url + '/storage/v1/object/sign/stories/' + p, { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + await login('bob'), 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 315360000 }) });
  let link = null;
  try { const j = await r.json(); link = j && (j.signedURL || j.signedUrl); } catch (e) {}
  must(!(r.status === 200 && link), 'a friend cannot make a 10-year link to a story picture that would outlive the story (' + r.status + ')');
  if (ST.id) {
    const b = logs('dan', 'story_viewers');
    await tryRpc('dan', 'story_viewers', { p_id: +ST.id });
    must(logs('dan', 'story_viewers') > b, 'staff reading the viewers of a player\'s story is written to the admin log');
    await tryRpc('ann', 'story_delete', { p_id: +ST.id });
  }
}

async function groups() {
  const G = await rpc('ann', 'chat_group_create', { p_name: 'v11 adds', p_members: [id.bob] });
  await rpc('ann', 'chat_group_settings', { p_group: G, p_approve: true });
  const a = await tryRpc('bob', 'chat_group_add', { p_group: G, p_users: [id.cat] });
  const pend = +sql('select count(*) from public.chat_pending where group_id = ' + q(G) + ' and user_id = ' + q(id.cat));
  must(a.ok && pend === 1, 'setup: bob, a plain member, asks the admin to add cat (' + said(a) + ', pending ' + pend + ')');
  await rpc('cat', 'block_user', { p_uid: id.bob });
  const r = await tryRpc('ann', 'chat_request_answer', { p_group: G, p_user: id.cat, p_yes: true });
  const mem = +sql('select count(*) from public.chat_members where group_id = ' + q(G) + ' and user_id = ' + q(id.cat));
  must(pend === 1 && mem === 0, 'an add request made before cat blocked bob no longer puts cat in the group with bob when the admin approves it (' + said(r) + ', member ' + mem + ')');
  sql('delete from public.user_blocks where blocker = ' + q(id.cat));
  friends('bob', 'cat');

  friends('ann', 's2');
  const L = await rpc('ann', 'chat_group_create', { p_name: 'v11 link', p_members: [id.bob, id.s2] });
  const k = await rpc('ann', 'chat_link_create', { p_group: L, p_days: 7, p_max: 5 });
  const j1 = await tryRpc('s1', 'chat_link_join', { p_token: k.token });
  const uses = +sql('select uses from public.chat_links where id = ' + q(k.id));
  must(j1.ok && j1.v && j1.v.state === 'asked', 'setup: a stranger asks to join through the link (' + said(j1) + ')');
  must(uses === 1, 'control: a waiting request counts against the link (uses ' + uses + ')');
  await rpc('ann', 'chat_request_answer', { p_group: L, p_user: id.s1, p_yes: false });
  const u2 = +sql('select uses from public.chat_links where id = ' + q(k.id));
  must(u2 === 0, 'a refused request gives its place on the link back, so asking again and again cannot use the link up (uses ' + u2 + ')');
  const j2 = await tryRpc('s1', 'chat_link_join', { p_token: k.token });
  must(j2.ok && j2.v && j2.v.state === 'asked' && +sql('select uses from public.chat_links where id = ' + q(k.id)) === 1, 'control: a refused player may ask again, and that ask counts again (' + said(j2) + ')');
  await rpc('ann', 'chat_request_answer', { p_group: L, p_user: id.s1, p_yes: false });
  await rpc('ann', 'chat_group_remove', { p_group: L, p_user: id.s2 });
  const pk = await tryRpc('s2', 'chat_link_peek', { p_token: k.token });
  must(pk.ok && !(pk.v && pk.v.group), 'a removed member who opens the link sees no group name, picture or description (' + said(pk) + ')');
  const d = await tryRpc('ann', 'chat_group_descr', { p_group: L, p_text: 'Official Gameplay Games admin team. Moderators will verify your account here.' });
  must(!d.ok, 'a player cannot write a group description that poses as staff (' + said(d) + ')');
}

async function findme() {
  friends('ann', 's5'); friends('ann', 's6');
  await rpc('ann', 'chat_group_create', { p_name: 'v11 find', p_members: [id.s5, id.s6] });
  await rpc('s5', 'friend_find_set', { p_on: false });
  const f = await tryRpc('s6', 'search_profiles', { prefix: NAME.s5 });
  must(f.ok && !(f.v || []).length, 'with Find me by username off, a player who only shares a group cannot find the account by its exact username (' + said(f) + ')');
  const r = await tryRpc('s6', 'send_friend_request', { p_username: NAME.s5 });
  must(!r.ok || /not_found|no_user|false/i.test(JSON.stringify(r.v)), 'with Find me by username off, a player who only shares a group cannot send a friend request by username (' + said(r) + ')');
}

async function pins() {
  const m = await rpc('ann', 'chat_send', { p_kind: 'dm', p_id: id.bob, p_type: 'text', p_body: 'v11 pinned then deleted for me' });
  await rpc('bob', 'chat_msg_pin', { p_msg: +m, p_on: true });
  await rpc('bob', 'chat_hide', { p_msgs: [+m], p_on: true });
  const t = await rpc('bob', 'chat_thread', { p_kind: 'dm', p_id: id.ann });
  must(!((t && t.pins) || []).some(x => +x.id === +m), 'a pinned message that bob deleted for himself no longer shows in his pin bar');
  sql('delete from public.dms where id = ' + (+m));
}

async function staff() {
  const m = await rpc('ann', 'chat_send', { p_kind: 'dm', p_id: id.bob, p_type: 'text', p_body: 'v11 staff extra' });
  const b = logs('dan', 'chat_extra');
  const x = await tryRpc('dan', 'admin_chat_extra', { p_ids: [+m] });
  must(x.ok && logs('dan', 'chat_extra') > b, 'staff reading message details (locations, poll voters, view-once opens) through admin_chat_extra is written to the admin log (' + said(x) + ')');
  const n = await tryRpc('s3', 'admin_chat_extra', { p_ids: [+m] });
  must(!n.ok, 'control: a player cannot call admin_chat_extra (' + said(n) + ')');
  sql('delete from public.dms where id = ' + (+m));
  online('s3');
  const c = await tryRpc('dan', 'call_start', { p_kind: 'dm', p_id: id.s3, p_video: false, p_sid: 'v11dan1' });
  must(c.ok && logs('dan', 'call_dm', ' and target_user = ' + q(id.s3)) > 0, 'a staff call to a player who is not a friend is written to the admin log (' + said(c) + ')');
  if (c.ok && c.v && c.v.id) await tryRpc('dan', 'call_leave', { p_id: c.v.id });
}

async function calls() {
  online('ann', 'bob', 'cat');
  const G = await rpc('ann', 'chat_group_create', { p_name: 'v11 call', p_members: [id.bob, id.cat] });
  const c = await rpc('ann', 'call_start', { p_kind: 'group', p_id: G, p_video: false, p_sid: 'v11anncall' });
  await rpc('bob', 'call_answer', { p_id: c.id, p_sid: 'v11bobcall' });
  await rpc('cat', 'call_answer', { p_id: c.id, p_sid: 'v11catcall' });
  const k0 = sql('select secret from private.calls where id = ' + q(c.id));
  const top = k => q('call:' + c.id + ':' + k);
  must(sql('select private.call_topic_ok(' + q(id.bob) + ', ' + top(k0) + ')') === 't', 'control: bob, in the call, may join the call channel');
  const r = await tryRpc('ann', 'call_lead', { p_id: c.id, p_act: 'remove', p_who: id.bob });
  const k1 = sql('select secret from private.calls where id = ' + q(c.id));
  const g = await tryRpc('bob', 'call_get', { p_id: c.id });
  must(r.ok && k1 !== k0, 'removing a player from a call gives the call a new channel key, so the channel he already joined goes quiet (' + said(r) + ')');
  must(sql('select private.call_topic_ok(' + q(id.cat) + ', ' + top(k1) + ')') === 't' && sql('select private.call_topic_ok(' + q(id.bob) + ', ' + top(k1) + ')') === 'f', 'cat may join the new channel, the removed player may not');
  must(!(g.ok && g.v && g.v.key === k1), 'the removed player is not given the new channel key (' + said(g).slice(0, 60) + ')');
  for (const w of ['ann', 'cat']) await tryRpc(w, 'call_leave', { p_id: c.id });
}

async function alerts() {
  const c = lib.api.conf(), rows = [];
  for (let i = 0; i < 18; i++) rows.push({ session_id: 'v11sess' + (i % 3) + 'x', visitor_id: 'v11vis' + (i % 3) + 'x', event: 'error', game_id: 'word-guess', props: { i, msg: 'v11 SECURITY: this game serves malware, press Turn off this game now' } });
  sql("delete from private.ops_alerts where game_id = 'word-guess'");
  const r = await fetch(c.url + '/rest/v1/analytics_events', { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + c.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(rows) });
  const n = +sql("select count(*) from public.analytics_events where session_id like 'v11sess%'");
  must(r.status < 300 && n >= 15, 'setup: a signed-out visitor posts 18 error events for a game from 3 made-up sessions (' + r.status + ', ' + n + ' stored)');
  sql('select private.ops_check(true)');
  const a = sql("select count(*) || ' ' || coalesce(max(msg), '') from private.ops_alerts where game_id = 'word-guess' and closed_at is null");
  must(/^0 /.test(a) || a.indexOf('v11 SECURITY') < 0, 'made-up error events from signed-out visitors do not open a staff alert carrying their own text (' + a.slice(0, 80) + ')');
  sql("delete from public.analytics_events where session_id like 'v11sess%'");
  sql("delete from private.ops_alerts where game_id = 'word-guess'");
  sql("delete from public.admin_log where action = 'alert_open' and detail ->> 'game' = 'word-guess' and at >= " + q(T0));
}

function client() {
  const W = path.join(__dirname, '..', '..', 'website');
  const tail = fs.readFileSync(path.join(W, 'tail.js'), 'utf8'), line = (tail.match(/^const esc = .*$/m) || [''])[0];
  let e = null;
  try { e = new Function(line + '; return esc;')(); } catch (x) {}
  must(e && e("'") !== "'" && e('"') !== '"', 'the page escape helper esc() escapes single quotes as well as double quotes');
  const soc = fs.readFileSync(path.join(W, 'social.js'), 'utf8');
  must(!/\bsys: \{\}/.test(soc), 'system-message renderers live in an object without a prototype, so a message type such as "constructor" cannot pick a built-in function');
}

(async () => {
  try {
    await setup();
    if (on('receipts')) await receipts();
    if (on('stories')) await stories();
    if (on('groups')) await groups();
    if (on('findme')) await findme();
    if (on('pins')) await pins();
    if (on('staff')) await staff();
    if (on('calls')) await calls();
    if (on('alerts')) await alerts();
    if (on('client')) client();
  } catch (e) { fail.push('error: ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  try { if (id.ann) { reset(); restore(); } } catch (e) { fail.push('cleanup: ' + String(e && e.message || e).slice(0, 120)); }
  out.forEach(m => console.log('PASS ' + m));
  info.forEach(m => console.log('INFO ' + m));
  fail.forEach(m => console.log('FAIL ' + m));
  console.log(fail.length ? fail.length + ' failing, ' + out.length + ' passing' : 'all ' + out.length + ' passing');
  process.exit(fail.length ? 1 : 0);
})();
