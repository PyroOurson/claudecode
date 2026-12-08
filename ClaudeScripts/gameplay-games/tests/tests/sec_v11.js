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
  const G = await rpc('ann', 'chat_group_create', { p_name: 'v11 added', p_members: [id.bob] });
  const a = await tryRpc('dan', 'chat_group_add', { p_group: G, p_users: [id.s3] });
  const inG = +sql('select count(*) from public.chat_members where group_id = ' + q(G) + ' and user_id = ' + q(id.s3));
  must(a.ok && inG === 1 && logs('dan', 'group_add', ' and target_user = ' + q(id.s3)) > 0, 'staff putting a player into a group they are not in, with someone who is not their friend, is written to the admin log (' + said(a) + ', member ' + inG + ')');
  const b2 = +sql("select count(*) from public.admin_log where action = 'group_add'");
  await rpc('ann', 'chat_group_add', { p_group: G, p_users: [id.cat] });
  must(+sql("select count(*) from public.admin_log where action = 'group_add'") === b2, 'control: a player adding a friend to a group writes nothing to the admin log');
}

async function reports() {
  sql('delete from private.rate_hits where uid in (' + allIds() + ')');
  const G = await rpc('ann', 'chat_group_create', { p_name: 'v11 reports', p_members: [id.bob, id.cat] });
  let r = null, n = 0;
  for (; n < 20; n++) { r = await tryRpc('cat', 'chat_group_report', { p_group: G, p_reason: 'inappropriate' }); if (!r.ok) break; }
  must(n >= 1 && n < 20, 'reporting the same group again and again runs into the rate limit (' + n + ' reports went through, then ' + said(r) + ')');
  const m = await rpc('bob', 'chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: 'v11 report me' });
  let x = null, k = 0;
  for (; k < 80; k++) { x = await tryRpc('cat', 'chat_report', { p_msg: +m, p_reason: 'spam' }); if (!x.ok) break; }
  must(k >= 1 && k < 80, 'reporting the same message again and again runs into the rate limit (' + k + ' reports went through, then ' + said(x) + ')');
  sql("update public.user_reports set status = 'closed' where reporter = " + q(id.cat) + ' and status = ' + q('open') + ' and created_at >= ' + q(T0));
  sql('delete from private.rate_hits where uid in (' + allIds() + ')');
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
  const H = await rpc('ann', 'chat_group_create', { p_name: 'v11 call leave', p_members: [id.bob, id.cat] });
  const d = await rpc('ann', 'call_start', { p_kind: 'group', p_id: H, p_video: false, p_sid: 'v11anncall2' });
  await rpc('bob', 'call_answer', { p_id: d.id, p_sid: 'v11bobcall2' });
  await rpc('cat', 'call_answer', { p_id: d.id, p_sid: 'v11catcall2' });
  const h0 = sql('select secret from private.calls where id = ' + q(d.id));
  await rpc('bob', 'chat_group_leave', { p_group: H });
  const h1 = sql('select secret from private.calls where id = ' + q(d.id)), live = sql('select ended_at is null from private.calls where id = ' + q(d.id));
  must(live === 't' && h1 !== h0, 'a player who leaves the group during a group call does not keep the call channel key (the call gets a new one)');
  await rpc('ann', 'chat_group_remove', { p_group: H, p_user: id.cat }).catch(() => {});
  const h2 = sql('select secret from private.calls where id = ' + q(d.id));
  must(h2 !== h1 || sql('select ended_at is not null from private.calls where id = ' + q(d.id)) === 't', 'a player removed from the group during a group call does not keep the call channel key');
  await tryRpc('ann', 'call_leave', { p_id: d.id });
}

async function rights() {
  const f0 = sql("select coalesce(features, '{}'::jsonb)::text from public.site_flags where id = 1");
  sql("update public.site_flags set features = coalesce(features, '{}'::jsonb) || '{\"findme\": {\"mode\": \"off\"}}'::jsonb where id = 1");
  const off = await tryRpc('s7', 'friend_find_set', { p_on: false });
  sql('update public.site_flags set features = ' + q(f0) + '::jsonb where id = 1');
  must(off.ok, 'a player can always turn Find me by username off, even while staff have the feature switched off (' + said(off) + ')');

  friends('ann', 's8');
  const G = await rpc('ann', 'chat_group_create', { p_name: 'v11 old invite', p_members: [id.bob] });
  const k = await rpc('ann', 'chat_link_create', { p_group: G, p_days: 7, p_max: 5 });
  sql("insert into public.chat_pending (group_id, user_id, by_id, kind, created_at) values (" + q(G) + ", " + q(id.s8) + ", " + q(id.ann) + ", 'invite', now() - interval '20 days')");
  const j = await tryRpc('s8', 'chat_link_join', { p_token: k.token });
  must(!(j.ok && j.v && j.v.state === 'joined'), 'an invitation older than 14 days does not let a player skip the approval of the admins on an invite link (' + said(j) + ')');

  const p = id.ann + '/v11exp' + Date.now() + '.png';
  const u = await store('ann', 'object/stories/' + p, 'POST', PNG, 'image/png');
  const st = await tryRpc('ann', 'story_post', { p_kind: 'text', p_body: 'v11 export story' });
  const sid = st.ok ? +(st.v && st.v.id || st.v) : 0;
  await tryRpc('cat', 'story_seen', { p_ids: [sid] });
  const seen = +sql('select count(*) from public.story_views where story_id = ' + sid + ' and user_id = ' + q(id.cat));
  await rpc('cat', 'block_user', { p_uid: id.ann });
  const exo = await rpc('ann', 'export_my_data', {}), ex = JSON.stringify(exo);
  const viewers = [].concat(...(((exo || {}).stories || {}).posted || []).map(x => (x.viewers || []).map(v => v.player)));
  must(u === 200 && seen === 1, 'setup: ann uploads a story file and cat views her text story (' + u + ', ' + seen + ')');
  must(ex.indexOf(p) >= 0, 'Download my data lists the own files of the player in the stories storage');
  must(viewers.indexOf(NAME.cat) < 0, 'Download my data does not name a story viewer on either side of a block (the app hides them too)');
  if (sid) await tryRpc('ann', 'story_delete', { p_id: sid });
  sql('delete from public.user_blocks where blocker = ' + q(id.cat));
  friends('ann', 'cat');
}

async function dmfiles() {
  const c = lib.api.conf(), n = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  sql('delete from private.rate_hits where uid in (' + allIds() + ')');
  const get = (who, p) => store(who, 'object/authenticated/dm/' + p);
  const put = (who, p) => store(who, 'object/dm/' + p, 'POST', PNG, 'image/png');
  const sign = async (who, p) => {
    const r = await fetch(c.url + '/storage/v1/object/sign/dm/' + p, { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + await login(who), 'Content-Type': 'application/json' }, body: JSON.stringify({ expiresIn: 315360000 }) });
    let l = null;
    try { const j = await r.json(); l = j && (j.signedURL || j.signedUrl); } catch (e) {}
    return r.status === 200 && l ? (/^https?:/.test(l) ? l : c.url + '/storage/v1' + l) : null;
  };
  const opens = async l => !!l && (await fetch(l)).status === 200;
  const send = async (who, kind, to, p) => { const u = await put(who, p), m = await tryRpc(who, 'chat_send', { p_kind: kind, p_id: to, p_type: 'image', p_meta: { path: p, w: 1, h: 1 } }); return u === 200 && m.ok ? +m.v : null; };

  const p1 = id.ann + '/' + id.bob + '/v11dm' + n() + '.png', m1 = await send('ann', 'dm', id.bob, p1);
  must(m1, 'setup: ann sends bob a picture');
  must(await get('bob', p1) === 200, 'control: bob downloads the picture in his chat with his own session');
  const l1 = await sign('bob', p1);
  must(!l1, 'bob cannot make a 10-year link to a chat picture');
  if (m1) await tryRpc('ann', 'chat_delete', { p_msg: m1 });
  must(await get('bob', p1) !== 200, 'control: once ann deletes the message, bob can no longer download the picture');
  must(!(await opens(l1)), 'a link bob made before ann deleted the message does not open the picture afterwards');

  const p2 = id.ann + '/' + id.bob + '/v11dm' + n() + '.png', m2 = await send('ann', 'dm', id.bob, p2);
  if (m2) sql("update public.dms set exp_at = now() + interval '1 hour' where id = " + m2);
  const l2 = await sign('bob', p2);
  if (m2) sql("update public.dms set exp_at = now() - interval '1 second' where id = " + m2);
  must(m2 && await get('bob', p2) !== 200, 'control: once a disappearing message is gone, bob can no longer download its picture');
  must(!(await opens(l2)), 'a link made while a disappearing message was there does not open its picture after it disappeared');

  const p3 = id.ann + '/' + id.bob + '/v11dm' + n() + '.png', m3 = await send('ann', 'dm', id.bob, p3);
  const l3 = await sign('bob', p3);
  await rpc('ann', 'block_user', { p_uid: id.bob });
  const g3 = await get('bob', p3);
  must(m3 && g3 !== 200, 'once ann blocks bob, bob can no longer download the pictures ann sent him (' + g3 + ')');
  must(!(await opens(l3)), 'a link bob made before ann blocked him does not open her picture afterwards');
  const p4 = id.bob + '/' + id.ann + '/v11dm' + n() + '.png';
  sql('delete from public.user_blocks where blocker = ' + q(id.ann));
  friends('ann', 'bob');
  const m4 = await send('bob', 'dm', id.ann, p4);
  await rpc('ann', 'block_user', { p_uid: id.bob });
  must(m4 && await get('ann', p4) === 200, 'control: ann, who blocked bob, can still open what bob sent her (to report it)');
  sql('delete from public.user_blocks where blocker = ' + q(id.ann));
  friends('ann', 'bob');

  const G = await rpc('ann', 'chat_group_create', { p_name: 'v11 files', p_members: [id.bob, id.cat] });
  const gp = id.cat + '/' + G + '/v11gr' + n() + '.png', gm = await send('cat', 'group', G, gp);
  must(gm && await get('bob', gp) === 200, 'control: bob, a member, downloads a picture cat sent to the group');
  const lg = await sign('bob', gp);
  must(!lg, 'a group member cannot make a 10-year link to a group picture');
  await rpc('ann', 'chat_group_remove', { p_group: G, p_user: id.bob });
  must(await get('bob', gp) !== 200, 'control: once bob is removed from the group, he can no longer download its pictures');
  must(!(await opens(lg)), 'a link bob made while in the group does not open its picture after he was removed');
  const pp = id.ann + '/' + G + '/v11pc' + n() + '.png';
  const pu = await put('ann', pp), ps = await tryRpc('ann', 'chat_group_pic', { p_group: G, p_path: pp });
  const k = await rpc('ann', 'chat_link_create', { p_group: G, p_days: 7, p_max: 5 });
  const j = await tryRpc('s1', 'chat_link_join', { p_token: k.token });
  must(pu === 200 && ps.ok && j.ok && j.v && j.v.state === 'asked' && await get('s1', pp) === 200, 'control: a player waiting to join through a link sees the group picture (' + pu + ', ' + said(ps) + ', ' + said(j) + ')');
  must(!(await sign('s1', pp)), 'a player waiting to join through a link cannot make a link to the group picture');
  const af = await tryRpc('dan', 'admin_chat_file', { p_msg: gm });
  must(af.ok && !!(await sign('dan', gp)), 'control: staff who open a chat file get a link for it (' + said(af) + ')');
  sql("delete from public.dms where group_id is null and meta ->> 'path' like '%/v11dm%'");
}

async function votes() {
  const c = lib.api.conf(), keys = "select 'v:' || md5('203.0.113.77') union all select 'v:' || md5('198.51.100.' || g) from generate_series(1, 70) g";
  const clean = () => { sql("delete from public.game_votes where game_id = 'v11vote'"); sql('delete from private.analytics_rate where k in (' + keys + ')'); };
  clean();
  let ok = 0;
  for (let i = 1; i <= 70; i++) {
    const r = await fetch(c.url + '/rest/v1/rpc/vote_game', { method: 'POST', headers: { apikey: c.key, 'Content-Type': 'application/json', 'cf-connecting-ip': '203.0.113.77', 'x-forwarded-for': '198.51.100.' + i }, body: JSON.stringify({ p_game: 'v11vote', p_vote: 1 }) });
    if (r.status < 300) ok++;
  }
  const n = +sql("select count(*) from public.game_votes where game_id = 'v11vote'");
  must(n <= 60 && ok <= 60, 'a signed-out visitor cannot get round the hourly vote limit by sending a made-up X-Forwarded-For address with each vote (' + n + ' of 70 votes stored)');
  clean();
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
  const js = ['social.js', 'chatmsg.js', 'chatgrp.js', 'ideas.js'].map(f => fs.readFileSync(path.join(W, f), 'utf8')).join('\n');
  const signs = js.split('\n').filter(l => /from\('dm'\)\.createSignedUrl/.test(l) && !/admin_chat_file|admin_report_pic/.test(l)).length;
  const fxd = (js.match(/async function fxDown\(b\) \{[\s\S]*?\n\}/) || [''])[0];
  must(!signs && /fxb === 'dm'\) \{\s*const u = URL\.createObjectURL\(await fxBlob\('dm'/.test(fxd), 'the chat opens pictures, voice messages and files with the player\'s own session and never asks for a shareable link (' + signs + ' dm signing calls outside staff tools)');
  must(/dmUrlsDrop\(\)/.test((soc.match(/function cvLeave\(\) \{[\s\S]*?\n\}/) || [''])[0]), 'leaving a chat frees the pictures it loaded');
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
    if (on('rights')) await rights();
    if (on('dmfiles')) await dmfiles();
    if (on('reports')) await reports();
    if (on('votes')) await votes();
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
