process.env.EXTRA_USERS = process.env.EXTRA_USERS || '60';
const lib = require('../lib.js');
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atqc', q]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const on = k => !ONLY.length || ONLY.indexOf(k) >= 0;
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const P = 'Passw0rd123';
const ACC = { ann: 'ann@example.com', bob: 'bob@example.com', cat: 'cat@example.com', own: 'tester1@example.com', dan: 'adm_dan@example.com' };
for (let i = 1; i <= 50; i++) ACC['s' + i] = 'load' + i + '@example.com';
const NAME = { ann: 'ann_player', bob: 'bob_player', cat: 'cat_player', own: 'tester1', dan: 'adm_dan' };
for (let i = 1; i <= 50; i++) NAME['s' + i] = 'load_player' + i;
const out = [], fail = [], info = [];
const must = (ok, m) => { (ok ? out : fail).push(m); };
const id = {}, tok = {};
const q = s => "'" + String(s).replace(/'/g, "''") + "'";
const login = async who => tok[who] || (tok[who] = (await lib.api.login(ACC[who], P)).access_token);
const rpc = async (who, fn, body) => lib.api.rpc(fn, body || {}, who ? await login(who) : undefined);
const err = p => p.then(v => ({ ok: true, v }), e => ({ ok: false, status: e.status, code: e.body && e.body.code, msg: String(e.message || '') }));
const tryRpc = (who, fn, body) => err(rpc(who, fn, body));
const said = r => r.ok ? 'allowed: ' + JSON.stringify(r.v).slice(0, 80) : 'refused: ' + (r.code || r.status) + ' ' + r.msg.slice(0, 60);
const no = (r, re) => !r.ok && (!re || re.test(r.msg + ' ' + (r.code || '')));
const friends = (a, b) => sql("insert into public.friends (user_id, friend_id) values ('" + id[a] + "', '" + id[b] + "'), ('" + id[b] + "', '" + id[a] + "') on conflict do nothing");
const unfriend = (a, b) => sql("delete from public.friends where (user_id = '" + id[a] + "' and friend_id = '" + id[b] + "') or (user_id = '" + id[b] + "' and friend_id = '" + id[a] + "')");
const online = (...w) => w.forEach(x => sql("insert into private.presence_now (user_id, at) values ('" + id[x] + "', now()) on conflict (user_id) do update set at = now()"));
const store = async (who, path, method = 'GET', body) => {
  const c = lib.api.conf(), h = { apikey: c.key };
  if (who) h.Authorization = 'Bearer ' + await login(who); else if (/^eyJ/.test(c.key)) h.Authorization = 'Bearer ' + c.key;
  if (body) h['Content-Type'] = 'image/png';
  const r = await fetch(c.url + '/storage/v1/' + path, { method, headers: h, body });
  return r.status;
};
const up = (who, path) => store(who, 'object/dm/' + path, 'POST', PNG);
const get = (who, path) => store(who, 'object/authenticated/dm/' + path);

async function setup() {
  await lib.users();
  for (const k in NAME) id[k] = sql('select id from public.profiles where username = ' + q(NAME[k]));
  reset();
  dm0 = +sql('select coalesce(max(id), 0) from public.dms') || 0;
}

let dm0 = null;
function reset() {
  const all = Object.keys(NAME).map(k => "'" + id[k] + "'").join(','), load = Object.keys(NAME).filter(k => /^s/.test(k)).map(k => "'" + id[k] + "'").join(',');
  if (dm0 !== null) sql('delete from public.dms where id > ' + dm0 + ' and group_id is null and (from_id in (' + all + ') or to_id in (' + all + '))');
  sql('update public.dms set read_at = now() where read_at is null and group_id is null and from_id in (' + load + ')');
  sql('delete from public.chat_groups where name like ' + q('sec%'));
  sql('delete from private.rate_hits where uid in (' + all + ')');
  sql("delete from private.analytics_rate where k ~ '(" + Object.keys(NAME).map(k => id[k]).join('|') + ")'");
  sql('update public.profiles set locked = false where id in (' + all + ')');
  sql('delete from public.user_blocks where blocker in (' + all + ') or blocked in (' + all + ')');
  sql('delete from private.call_prefs where user_id in (' + all + ')');
  try { sql('delete from private.presence_pref where user_id in (' + all + ')'); } catch (e) {}
  sql('delete from public.chat_group_blocks where user_id in (' + all + ')');
  sql("update private.calls set ended_at = now() where ended_at is null and started_by in (" + all + ")");
  sql("delete from public.friends where user_id in (" + Object.keys(NAME).filter(k => /^s/.test(k)).map(k => "'" + id[k] + "'").join(',') + ") or friend_id in (" + Object.keys(NAME).filter(k => /^s/.test(k)).map(k => "'" + id[k] + "'").join(',') + ")");
  sql("update public.profiles set display_name = null where id in (" + all + ")");
  for (const [a, b] of [['ann', 'bob'], ['ann', 'cat'], ['bob', 'cat']]) friends(a, b);
}

async function groups() {
  friends('ann', 's2'); friends('ann', 's4'); friends('ann', 's5');
  const G = await rpc('ann', 'chat_group_create', { p_name: 'sec-g1', p_members: [id.bob, id.cat] });
  const m1 = await rpc('ann', 'chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: 'sec-early secret words' });
  await rpc('ann', 'chat_edit', { p_msg: m1, p_body: 'sec-early secret words, edited' });
  const pic = id.ann + '/' + G + '/secpic' + Date.now() + '.png', img = id.ann + '/' + G + '/secimg' + Date.now() + '.png';
  const u1 = await up('ann', pic), u2 = await up('ann', img);
  must(u1 === 200 && u2 === 200, 'setup: ann uploads a group picture and a group image (' + u1 + ', ' + u2 + ')');
  await rpc('ann', 'chat_group_pic', { p_group: G, p_path: pic });
  const mImg = await rpc('ann', 'chat_send', { p_kind: 'group', p_id: G, p_type: 'image', p_meta: { path: img, w: 1, h: 1 } });
  must(await get('bob', pic) === 200 && await get('bob', img) === 200, 'control: bob, a member, can open the group picture and image');
  await rpc('cat', 'chat_group_leave', { p_group: G });
  for (const [who, as] of [['s1', 'a stranger'], ['cat', 'a former member']]) {
    const tries = {
      'read the messages (chat_thread)': ['chat_thread', { p_kind: 'group', p_id: G }],
      'read the members and details (chat_group_info)': ['chat_group_info', { p_group: G }],
      'search the messages (chat_search)': ['chat_search', { p_kind: 'group', p_id: G, p_q: 'sec-early' }],
      'send a message': ['chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: 'hi' }],
      'reply to a message': ['chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: 'hi', p_reply: m1 }],
      'react to a message': ['chat_react', { p_msg: m1, p_emoji: '👍' }],
      'read the edit history': ['chat_versions', { p_msg: m1 }],
      'report a message (which copies context)': ['chat_report', { p_msg: m1, p_reason: 'spam' }],
      'move the read mark': ['chat_read', { p_kind: 'group', p_id: G }],
      'mark the group read': ['chat_mark', { p_kind: 'group', p_id: G, p_read: true }],
      'send typing': ['chat_typing', { p_kind: 'group', p_id: G }],
      'mute the group': ['chat_mute', { p_kind: 'group', p_id: G, p_minutes: 60 }],
      'pin the group': ['chat_pin', { p_kind: 'group', p_id: G, p_on: true }],
      'rename the group': ['chat_group_rename', { p_group: G, p_name: 'pwned' }],
      'remove the group picture': ['chat_group_pic', { p_group: G, p_path: null }],
      'add a person': ['chat_group_add', { p_group: G, p_users: [id.s3] }],
      'remove a member': ['chat_group_remove', { p_group: G, p_user: id.bob }],
      'make themself admin': ['chat_group_admin', { p_group: G, p_user: id[who], p_on: true }],
      'delete the group': ['chat_group_delete', { p_group: G }],
      'list the call targets': ['chat_call_targets', { p_kind: 'group', p_id: G }],
      'start a group call': ['call_start', { p_kind: 'group', p_id: G, p_video: false, p_sid: 'secx' + who }],
      'see the running call': ['call_active', { p_kind: 'group', p_id: G }]
    };
    for (const k in tries) { const r = await tryRpc(who, tries[k][0], tries[k][1]); must(no(r) && !(r.ok && r.v === null), as + ' cannot ' + k + ' (' + said(r) + ')'); }
    const sp = await get(who, pic), si = await get(who, img);
    must(sp >= 400 && si >= 400, as + ' cannot open the group picture or a group image by its path (' + sp + ', ' + si + ')');
    const ss = await store(who, 'object/sign/dm/' + img, 'POST', undefined);
    must(ss >= 400, as + ' cannot get a signed link to a group image (' + ss + ')');
    const su = await up(who, id[who] + '/' + G + '/secup' + Date.now() + '.png');
    must(su >= 400, as + ' cannot upload a file into the group folder (' + su + ')');
  }
  for (const fn of ['chat_thread', 'chat_group_info', 'chat_send', 'chat_versions', 'chat_inbox', 'call_start', 'export_my_data']) {
    const r = await err(lib.api.rpc(fn, fn === 'chat_thread' ? { p_kind: 'group', p_id: G } : fn === 'chat_group_info' ? { p_group: G } : fn === 'chat_versions' ? { p_msg: m1 } : {}));
    must(!r.ok, 'with no session (public key only), ' + fn + ' is refused (' + said(r) + ')');
  }
  must(await get(null, pic) >= 400 && await get(null, img) >= 400, 'with no session, group files cannot be opened by path');
  await rpc('ann', 'chat_group_add', { p_group: G, p_users: [id.s2] });
  const t2 = await rpc('s2', 'chat_thread', { p_kind: 'group', p_id: G });
  const old = (t2.msgs || []).filter(m => m.id <= mImg);
  must(old.length === 0, 'a member added later gets no message from before they joined from chat_thread (' + old.length + ' old)');
  const t2b = await rpc('s2', 'chat_thread', { p_kind: 'group', p_id: G, p_before: mImg + 1 });
  must(!(t2b.msgs || []).some(m => m.id <= mImg), 'nor when paging back with p_before');
  const t2c = await rpc('s2', 'chat_thread', { p_kind: 'group', p_id: G, p_after: 1, p_since: '2000-01-01T00:00:00Z' });
  must(!(t2c.msgs || []).some(m => m.id <= mImg), 'nor through the "changed since" list');
  const s2s = await rpc('s2', 'chat_search', { p_kind: 'group', p_id: G, p_q: 'sec-early' });
  must(Array.isArray(s2s) && s2s.length === 0, 'search does not reach messages from before they joined (' + s2s.length + ')');
  for (const [k, fn, b] of [['read its edit history', 'chat_versions', { p_msg: m1 }], ['react to it', 'chat_react', { p_msg: m1, p_emoji: '👍' }], ['report it', 'chat_report', { p_msg: m1, p_reason: 'spam' }]]) {
    const r = await tryRpc('s2', fn, b); must(no(r), 'a member added later cannot ' + k + ' (an old message) (' + said(r) + ')');
  }
  must(await get('s2', img) >= 400, 'a member added later cannot open an image sent before they joined');
  must(await get('s2', pic) === 200, 'control: a member added later sees the current group picture');
  const rep = await rpc('bob', 'chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: 'sec answer', p_reply: m1 });
  const t2d = await rpc('s2', 'chat_thread', { p_kind: 'group', p_id: G });
  const rq = ((t2d.msgs || []).find(m => m.id === rep) || {}).reply;
  must(!rq || !rq.body, 'a reply to an old message does not show the old text to a member added later (quote: ' + JSON.stringify(rq && rq.body) + ')');
  const notF = await tryRpc('ann', 'chat_group_add', { p_group: G, p_users: [id.s3] });
  must(no(notF, /not_friends/), 'adding someone who is not your friend is refused (' + said(notF) + ')');
  const notF2 = await tryRpc('ann', 'chat_group_create', { p_name: 'sec-nf', p_members: [id.s3] });
  must(no(notF2, /not_friends/), 'creating a group with someone who is not your friend is refused (' + said(notF2) + ')');
  await rpc('ann', 'chat_group_add', { p_group: G, p_users: [id.s4] });
  await rpc('s4', 'chat_group_leave', { p_group: G, p_block: true });
  const blk = await tryRpc('ann', 'chat_group_add', { p_group: G, p_users: [id.s4] });
  must(no(blk, /group_blocked/), 'adding back someone who left and chose "do not add me back" is refused (' + said(blk) + ')');
  await rpc('s5', 'block_user', { p_uid: id.ann });
  friends('ann', 's5');
  const bb = await tryRpc('ann', 'chat_group_add', { p_group: G, p_users: [id.s5] });
  must(no(bb, /not_friends/), 'adding someone who blocked you is refused even if a friend row exists (' + said(bb) + ')');
  for (const [k, fn, b] of [['remove a member', 'chat_group_remove', { p_group: G, p_user: id.s2 }], ['make themself admin', 'chat_group_admin', { p_group: G, p_user: id.bob, p_on: true }], ['delete the group', 'chat_group_delete', { p_group: G }], ['delete someone else’s message', 'chat_delete', { p_msg: m1 }], ['edit someone else’s message', 'chat_edit', { p_msg: m1, p_body: 'x' }]]) {
    const r = await tryRpc('bob', fn, b); must(no(r), 'a member without the admin role cannot ' + k + ' (' + said(r) + ')');
  }
  await rpc('ann', 'chat_group_admin', { p_group: G, p_user: id.s2, p_on: true });
  for (const [k, fn, b] of [['remove the creator', 'chat_group_remove', { p_group: G, p_user: id.ann }], ['take the creator’s admin role', 'chat_group_admin', { p_group: G, p_user: id.ann, p_on: false }], ['delete the group', 'chat_group_delete', { p_group: G }]]) {
    const r = await tryRpc('s2', fn, b); must(no(r), 'a group admin who is not the creator cannot ' + k + ' (' + said(r) + ')');
  }
  sql("update public.profiles set locked = true where id = '" + id.bob + "'");
  for (const [k, fn, b] of [['send', 'chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: 'locked' }], ['create a group', 'chat_group_create', { p_name: 'sec-locked', p_members: [id.ann] }], ['add people', 'chat_group_add', { p_group: G, p_users: [id.cat] }], ['react', 'chat_react', { p_msg: m1, p_emoji: '👍' }], ['rename', 'chat_group_rename', { p_group: G, p_name: 'locked' }], ['start a call', 'call_start', { p_kind: 'group', p_id: G, p_video: false, p_sid: 'seclocked' }]]) {
    const r = await tryRpc('bob', fn, b); must(no(r, /locked/i), 'a locked account cannot ' + k + ' (' + said(r) + ')');
  }
  const lu = await up('bob', id.bob + '/' + G + '/seclock' + Date.now() + '.png');
  must(lu >= 400, 'a locked account cannot upload into a group (' + lu + ')');
  sql("update public.profiles set locked = false where id = '" + id.bob + "'");
  return { G, m1 };
}

async function limits() {
  const big = ['s10', 's11', 's12', 's13', 's14', 's15', 's16', 's17', 's18', 's19', 's20', 's21', 's22', 's23', 's24', 's25', 's26', 's27', 's28', 's29', 's30', 's31', 's32', 's33', 's34', 's35', 's36', 's37'];
  const G = sql("insert into public.chat_groups (name, created_by) values ('sec-full', '" + id.ann + "') returning id").split('\n')[0];
  sql("insert into public.chat_members (group_id, user_id, role) values ('" + G + "', '" + id.ann + "', 'admin')" + big.map(k => ", ('" + G + "', '" + id[k] + "', 'member')").join(''));
  const add = [['s10', 's38'], ['s11', 's39'], ['s12', 's40'], ['s13', 's1'], ['s14', 's3'], ['s15', 's6']];
  add.forEach(([m, k]) => friends(m, k));
  const before = +sql("select count(*) from public.chat_members where group_id = '" + G + "'");
  const rs = await Promise.all(add.map(([m, k]) => tryRpc(m, 'chat_group_add', { p_group: G, p_users: [id[k]] })));
  const after = +sql("select count(*) from public.chat_members where group_id = '" + G + "'");
  must(after <= 30, 'the 30-member limit holds when 6 members each add a friend in parallel (' + before + ' members before, ' + after + ' after, ' + rs.filter(r => r.ok).length + ' adds accepted)');
  add.forEach(([m, k]) => unfriend(m, k));
  const T = 's9', makers = ['s10', 's11', 's12', 's13', 's14', 's15'];
  const inT = () => +sql("select count(*) from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.user_id = '" + id[T] + "'");
  const had = inT();
  if (had < 49) sql("with g as (insert into public.chat_groups (name, created_by) select 'sec-many-' || i, '" + id.s20 + "' from generate_series(1, " + (49 - had) + ") i returning id) insert into public.chat_members (group_id, user_id, role) select id, '" + id[T] + "', 'member' from g");
  const many = inT();
  const race = makers.map(k => { friends(k, T); const g = sql("insert into public.chat_groups (name, created_by) values ('sec-race-" + k + "', '" + id[k] + "') returning id").split('\n')[0]; sql("insert into public.chat_members (group_id, user_id, role) values ('" + g + "', '" + id[k] + "', 'admin')"); return [k, g]; });
  const rr = await Promise.all(race.map(([k, g]) => tryRpc(k, 'chat_group_add', { p_group: g, p_users: [id[T]] })));
  const n = +sql("select count(*) from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.user_id = '" + id[T] + "'");
  must(n <= 50, 'the 50-groups-per-player limit holds when 6 groups add the same player in parallel (' + many + ' groups before, ' + n + ' after, ' + rr.filter(r => r.ok).length + ' adds accepted)');
  makers.forEach(k => unfriend(k, T));
  sql("delete from public.chat_groups where name like 'sec-many-%' or name like 'sec-race-%'");
  const C = 's8', mates = ['s17', 's18', 's19', 's21', 's22', 's23'];
  mates.forEach(k => friends(C, k));
  const have = +sql("select count(*) from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.user_id = '" + id[C] + "'");
  sql("with g as (insert into public.chat_groups (name, created_by) select 'sec-mine-' || i, '" + id[C] + "' from generate_series(1, " + (49 - have) + ") i returning id) insert into public.chat_members (group_id, user_id, role) select id, '" + id[C] + "', 'admin' from g");
  const cr = await Promise.all(mates.map(k => tryRpc(C, 'chat_group_create', { p_name: 'sec-new-' + k, p_members: [id[k]] })));
  const nc = +sql("select count(*) from public.chat_members m join public.chat_groups g on g.id = m.group_id and g.deleted_at is null where m.user_id = '" + id[C] + "'");
  must(nc <= 50, 'a player at 49 groups cannot pass 50 by creating groups in parallel (' + nc + ' groups after, ' + cr.filter(r => r.ok).length + ' created)');
  mates.forEach(k => unfriend(C, k));
  sql("delete from public.chat_groups where name like 'sec-mine-%' or name like 'sec-new-%'");
}

async function messages(G) {
  const d1 = await rpc('ann', 'chat_send', { p_kind: 'dm', p_id: id.bob, p_type: 'text', p_body: 'sec-dm hello bob' });
  for (const [who, as, k, fn, b, re] of [
    ['bob', 'bob (the recipient)', 'edit ann’s direct message', 'chat_edit', { p_msg: d1, p_body: 'changed' }, /not_yours/],
    ['bob', 'bob (the recipient)', 'delete ann’s direct message', 'chat_delete', { p_msg: d1 }, /not_allowed/],
    ['cat', 'cat (not in the conversation)', 'react to a message between ann and bob', 'chat_react', { p_msg: d1, p_emoji: '👍' }, /not_member/],
    ['cat', 'cat (not in the conversation)', 'read the edit history of a message between ann and bob', 'chat_versions', { p_msg: d1 }, /not_member/],
    ['cat', 'cat (not in the conversation)', 'report a message between ann and bob', 'chat_report', { p_msg: d1, p_reason: 'spam' }, /Bad target/],
    ['cat', 'cat (not in the conversation)', 'delete a message between ann and bob', 'chat_delete', { p_msg: d1 }, /not_allowed/]]) {
    const r = await tryRpc(who, fn, b); must(no(r, re), as + ' cannot ' + k + ' (' + said(r) + ')');
  }
  const cs = await rpc('cat', 'chat_search', { p_kind: 'dm', p_id: id.ann, p_q: 'sec-dm' });
  must(Array.isArray(cs) && cs.length === 0, 'cat’s search of her chat with ann does not reach ann’s messages to bob (' + cs.length + ')');
  await err(rpc('cat', 'dm_read', { p_with: id.ann, p_ids: [d1] }));
  must(sql('select read_at is null from public.dms where id = ' + d1) === 't', 'cat cannot mark a message between ann and bob as read');
  const g1 = await rpc('ann', 'chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: 'sec-old group text' });
  sql("update public.dms set created_at = now() - interval '25 hours' where id = " + g1);
  const late = await tryRpc('ann', 'chat_edit', { p_msg: g1, p_body: 'too late' });
  must(no(late, /edit_window/), 'editing after the 24-hour window is refused (' + said(late) + ')');
  const d2 = await rpc('ann', 'chat_send', { p_kind: 'dm', p_id: id.bob, p_type: 'text', p_body: 'sec-gone first words' });
  await rpc('ann', 'chat_edit', { p_msg: d2, p_body: 'sec-gone second words' });
  const reply = await rpc('bob', 'chat_send', { p_kind: 'dm', p_id: id.ann, p_type: 'text', p_body: 'sec answer to it', p_reply: d2 });
  const g2 = await rpc('ann', 'chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: 'sec-gone group words' });
  await rpc('ann', 'chat_edit', { p_msg: g2, p_body: 'sec-gone group words two' });
  await rpc('ann', 'chat_delete', { p_msg: d2 });
  await rpc('ann', 'chat_delete', { p_msg: g2 });
  const seen = [];
  const grab = (k, v) => { const s = JSON.stringify(v || null); if (/sec-gone/.test(s)) seen.push(k); };
  grab('chat_thread dm', await rpc('bob', 'chat_thread', { p_kind: 'dm', p_id: id.ann }));
  grab('chat_thread group', await rpc('bob', 'chat_thread', { p_kind: 'group', p_id: G }));
  grab('chat_thread changed', await rpc('bob', 'chat_thread', { p_kind: 'dm', p_id: id.ann, p_after: 1, p_since: '2000-01-01T00:00:00Z' }));
  grab('chat_versions dm', (await tryRpc('bob', 'chat_versions', { p_msg: d2 })).v);
  grab('chat_versions group', (await tryRpc('bob', 'chat_versions', { p_msg: g2 })).v);
  grab('chat_search dm', await rpc('bob', 'chat_search', { p_kind: 'dm', p_id: id.ann, p_q: 'sec-gone' }));
  grab('chat_search group', await rpc('bob', 'chat_search', { p_kind: 'group', p_id: G, p_q: 'sec-gone' }));
  grab('chat_inbox', await rpc('bob', 'chat_inbox', {}));
  grab('dm_inbox', (await tryRpc('bob', 'dm_inbox', {})).v);
  grab('dm_thread', (await tryRpc('bob', 'dm_thread', { p_with: id.ann })).v);
  grab('export_my_data', await rpc('bob', 'export_my_data', {}));
  must(seen.length === 0, 'the text of a deleted message and its earlier versions reach no player through chat_thread, chat_versions, chat_search, chat_inbox, dm_inbox, dm_thread or export_my_data (leaked by: ' + (seen.join(', ') || 'none') + ')');
  const tr = await rpc('bob', 'chat_thread', { p_kind: 'dm', p_id: id.ann });
  const rq = ((tr.msgs || []).find(m => m.id === reply) || {}).reply;
  must(rq && rq.deleted && !rq.body, 'a reply to a deleted message shows only that it was deleted');
  const st = await tryRpc('dan', 'chat_versions', { p_msg: d2 });
  must(st.ok && /sec-gone/.test(JSON.stringify(st.v)), 'control: staff can still read the deleted text and history');
  for (const t of ['dms', 'dm_edits', 'dm_reactions', 'chat_groups', 'chat_members', 'chat_prefs', 'chat_group_blocks']) {
    const r = await err(lib.api.rest(t + '?select=*&limit=1', { method: 'GET', token: await login('bob') }));
    must(!r.ok || (Array.isArray(r.v) && r.v.length === 0), 'a player cannot read the ' + t + ' table directly (' + (r.ok ? r.v.length + ' rows' : r.status) + ')');
  }
  for (const t of ['calls', 'call_people', 'call_prefs', 'party_pulls', 'party_seen', 'parties']) {
    const r = await err(lib.api.call('/rest/v1/' + t + '?select=*&limit=1', { method: 'GET', token: await login('bob'), key: undefined }));
    must(!r.ok || (Array.isArray(r.v) && r.v.length === 0), 'the private ' + t + ' table is not reachable through the API (' + (r.ok ? r.v.length + ' rows' : r.status) + ')');
  }
}

async function calls(G) {
  friends('ann', 's6'); friends('ann', 's7');
  const nf = await tryRpc('ann', 'call_start', { p_kind: 'dm', p_id: id.s3, p_video: false, p_sid: 'secann1' });
  must(no(nf, /not_friends/), 'ringing someone who is not a friend is refused (' + said(nf) + ')');
  await rpc('s6', 'block_user', { p_uid: id.ann });
  friends('ann', 's6');
  online('s6', 's7', 'bob', 'ann', 's2');
  const bl = await tryRpc('ann', 'call_start', { p_kind: 'dm', p_id: id.s6, p_video: false, p_sid: 'secann2' });
  must(no(bl, /not_friends/), 'ringing someone who blocked you is refused (' + said(bl) + ')');
  await rpc('s7', 'call_pref_set', { p_who: 'nobody' });
  const nb = await tryRpc('ann', 'call_start', { p_kind: 'dm', p_id: id.s7, p_video: false, p_sid: 'secann3' });
  must(no(nb, /calls_off/), 'ringing someone who chose "Calls from: Nobody" is refused (' + said(nb) + ')');
  const ns = await tryRpc('dan', 'call_start', { p_kind: 'dm', p_id: id.s7, p_video: false, p_sid: 'secdan1' });
  must(no(ns, /calls_off/), 'staff cannot ring someone who chose "Nobody" either (' + said(ns) + ')');
  const c = await rpc('ann', 'call_start', { p_kind: 'dm', p_id: id.bob, p_video: true, p_sid: 'secann4' });
  must(c && c.state === 'ringing', 'control: ann rings bob (' + (c && c.state) + ')');
  for (const [k, fn, b, bad] of [['see the call (call_get)', 'call_get', { p_id: c.id }], ['answer it', 'call_answer', { p_id: c.id, p_sid: 'secs1x' }], ['decline it for bob', 'call_decline', { p_id: c.id }, v => v === true], ['send its heartbeat', 'call_beat', { p_id: c.id }, v => v && !v.ended], ['find it with call_active', 'call_active', { p_kind: 'dm', p_id: id.ann }, v => v !== null]]) {
    const r = await tryRpc('s1', fn, b);
    must(bad ? !(r.ok && bad(r.v)) : no(r), 'a stranger cannot ' + k + ' (' + said(r) + ')');
  }
  const bg = await rpc('bob', 'call_get', { p_id: c.id });
  must(bg && bg.me === 'ringing' && !bg.key, 'the person being rung does not get the call secret before answering');
  must(sql("select state from private.call_people where call_id = '" + c.id + "' and user_id = '" + id.bob + "'") === 'ringing', 'the stranger’s attempts left bob’s ring untouched');
  const sec = sql("select secret from private.calls where id = '" + c.id + "'");
  const dg = await tryRpc('dan', 'call_get', { p_id: c.id });
  must(no(dg), 'staff who are not in a call cannot read it either (' + said(dg) + ')');
  await rpc('ann', 'call_leave', { p_id: c.id });
  await rpc('ann', 'chat_group_add', { p_group: G, p_users: [id.s7] }).catch(() => {});
  const gc = await rpc('ann', 'call_start', { p_kind: 'group', p_id: G, p_video: false, p_sid: 'secann5' });
  must(gc && gc.id, 'control: ann starts a call in the group (' + (gc && gc.state) + ')');
  const s7st = sql("select state from private.call_people where call_id = '" + gc.id + "' and user_id = '" + id.s7 + "'");
  must(s7st === 'skip', 'a member who chose "Nobody" is not rung by a group call (' + s7st + ')');
  for (const [who, as] of [['s1', 'a stranger'], ['cat', 'a former member']]) {
    const r = await tryRpc(who, 'call_answer', { p_id: gc.id, p_sid: 'secjoin' + who });
    must(no(r), as + ' cannot join the group call (' + said(r) + ')');
  }
  const ba = await rpc('bob', 'call_answer', { p_id: gc.id, p_sid: 'secbob1' });
  must(ba && ba.me === 'in' && ba.key, 'control: bob joins the group call and gets its secret');
  await rpc('ann', 'chat_group_remove', { p_group: G, p_user: id.bob });
  const after = await tryRpc('bob', 'call_beat', { p_id: gc.id });
  const bst = sql("select state from private.call_people where call_id = '" + gc.id + "' and user_id = '" + id.bob + "'");
  must(bst !== 'in', 'a member removed from the group is dropped from the group call they were in (state ' + bst + ', beat ' + said(after) + ')');
  const rj = await tryRpc('bob', 'call_answer', { p_id: gc.id, p_sid: 'secbob2' });
  must(no(rj), 'and cannot join it again (' + said(rj) + ')');
  const glog = call => sql("select count(*) || ' ' || coalesce(max(target_user::text), '-') || ' ' || coalesce(max(detail ->> 'group'), '-') from public.admin_log where admin_id = '" + id.dan + "' and action = 'join_group_call' and detail ->> 'call' = '" + call + "'");
  const gown = sql("select created_by from public.chat_groups where id = '" + G + "'");
  must(sql("select count(*) from public.chat_members where group_id = '" + G + "' and user_id = '" + id.dan + "'") === '0', 'control: staff dan is not a member of the group');
  const dj = await tryRpc('dan', 'call_answer', { p_id: gc.id, p_sid: 'secdan2' });
  must(dj.ok && dj.v.me === 'in', 'control: staff can join a group call they are not a member of (' + said(dj) + ')');
  await tryRpc('dan', 'call_answer', { p_id: gc.id, p_sid: 'secdan3' });
  const jl = glog(gc.id);
  must(jl === '1 ' + gown + ' ' + G, 'staff joining a group call they are not a member of is written once to the admin log, against the group’s creator (' + jl + ')');
  await rpc('ann', 'chat_group_add', { p_group: G, p_users: [id.bob] }).catch(() => {});
  await rpc('ann', 'call_leave', { p_id: gc.id }).catch(() => {});
  await err(rpc('bob', 'call_leave', { p_id: gc.id }));
  await err(rpc('dan', 'call_leave', { p_id: gc.id }));
  online('ann', 'bob');
  const ds = await tryRpc('dan', 'call_start', { p_kind: 'group', p_id: G, p_video: false, p_sid: 'secdan4' });
  const sl = ds.ok && ds.v.id ? glog(ds.v.id) : 'no call';
  must(ds.ok && ds.v.id && sl === '1 ' + gown + ' ' + G, 'staff starting a call in a group they are not a member of is written to the admin log (' + said(ds) + '; ' + sl + ')');
  if (ds.ok && ds.v.id) await err(rpc('dan', 'call_leave', { p_id: ds.v.id }));
  const mc = await tryRpc('ann', 'call_start', { p_kind: 'group', p_id: G, p_video: false, p_sid: 'secann6' });
  if (mc.ok && mc.v.id) {
    must(sql("select count(*) from public.admin_log where action = 'join_group_call' and detail ->> 'call' = '" + mc.v.id + "'") === '0', 'control: a member starting a group call writes nothing to the admin log');
    await err(rpc('ann', 'call_leave', { p_id: mc.v.id }));
  }
  return { call: c.id, secret: sec };
}

async function parties() {
  for (const [fn, b] of [['admin_party_pull', { p_user: id.bob }], ['admin_party_close', { p_game: 'last-card', p_code: 'ABCD' }], ['admin_party_people', {}], ['admin_party_mine', {}], ['party_pull_state', { p_id: 1 }]]) {
    const r = await tryRpc('s1', fn, b); must(no(r, /Admins only/), 'a player cannot call ' + fn + ' (' + said(r) + ')');
  }
  const pn = await rpc('s1', 'party_pull_next', {});
  must(pn === null, 'a player with no pull waiting gets nothing from party_pull_next');
  await rpc('ann', 'party_open', { p_game: 'last-card', p_code: 'SECA1', p_pub: false, p_size: 4 });
  for (const [k, fn, b] of [['close another player’s party', 'party_close', { p_game: 'last-card', p_code: 'SECA1' }], ['update another player’s party', 'party_beat', { p_game: 'last-card', p_code: 'SECA1', p_players: 9, p_pub: true }], ['take over a live party code', 'party_open', { p_game: 'last-card', p_code: 'SECA1', p_pub: true }]]) {
    const r = await tryRpc('s1', fn, b); must(!(r.ok && r.v === true), 'a player cannot ' + k + ' (' + said(r) + ')');
  }
  must(sql("select host = '" + id.ann + "' and not pub and closed_at is null from private.parties where game = 'last-card' and code = 'SECA1'") === 't', 'the party row is unchanged after those attempts');
  const tk = await rpc('s1', 'party_ticket', { p_game: 'last-card', p_code: 'SECA1' });
  const [b64, sig] = tk.split('.');
  const body = JSON.parse(Buffer.from(b64, 'base64').toString());
  const forged = Buffer.from(JSON.stringify(Object.assign({}, body, { u: id.dan }))).toString('base64') + '.' + sig;
  const f1 = await rpc('s1', 'party_ticket_check', { p_game: 'last-card', p_code: 'SECA1', p_ticket: forged });
  must(f1 === null, 'a ticket edited to claim to be an admin is rejected');
  const f2 = await rpc('s1', 'party_ticket_check', { p_game: 'last-card', p_code: 'SECB2', p_ticket: tk });
  must(f2 === null, 'a ticket for one party is rejected in another party');
  const f3 = await rpc('ann', 'party_ticket_check', { p_game: 'last-card', p_code: 'SECA1', p_ticket: tk });
  must(f3 && f3.s === false && f3.p === false && f3.u === id.s1, 'a real player ticket says not staff and not brought by staff');
  const pc = await tryRpc('dan', 'admin_party_close', { p_game: 'last-card', p_code: 'SECA1' });
  must(pc.ok && pc.v === true, 'control: staff close ann’s party (' + said(pc) + ')');
  const ro = await tryRpc('ann', 'party_open', { p_game: 'last-card', p_code: 'SECA1', p_pub: true, p_size: 4 });
  await tryRpc('ann', 'party_beat', { p_game: 'last-card', p_code: 'SECA1', p_players: 1 });
  const prow = sql("select (closed_at is not null)::text || ' ' || coalesce(closed_by::text, '-') from private.parties where game = 'last-card' and code = 'SECA1'");
  const pst = await rpc('s1', 'party_check', { p_game: 'last-card', p_code: 'SECA1' });
  must(ro.ok && ro.v === false && prow === 'true ' + id.dan && pst && pst.state === 'ended', 'the host cannot open the same code again right after staff closed it (' + said(ro) + ', row ' + prow + ', check ' + JSON.stringify(pst) + ')');
  const nw = await tryRpc('ann', 'party_open', { p_game: 'last-card', p_code: 'SECA3', p_pub: false, p_size: 4 });
  must(nw.ok && nw.v === true, 'control: the host can still open a party with another code (' + said(nw) + ')');
  sql("update private.parties set closed_at = now() - interval '11 minutes' where game = 'last-card' and code = 'SECA1'");
  const ra = await tryRpc('ann', 'party_open', { p_game: 'last-card', p_code: 'SECA1', p_pub: false, p_size: 4 });
  must(ra.ok && ra.v === true, 'control: after 10 minutes the code can be opened again (' + said(ra) + ')');
  sql("delete from private.parties where code like 'SEC%'");
}

async function names() {
  const me = 's8', bad = { 'admin_s8': 'a reserved word', 'аdmin_s8': 'a Cyrillic look-alike of admin', 'ad min': 'a space', 'ad​min_s8': 'a zero-width character', 'Admin_s8': 'capitals', 'moderator8': 'a reserved word', 'gameplay_s8': 'the site name', 'fuck_s8': 'a bad word', 'f_u_c_k_s8': 'a split bad word', 'sh1t_s8': 'leet spelling', 'ab': 'too short', 'a.b..c': 'two dots' };
  for (const n in bad) {
    const r = await err(lib.api.call('/rest/v1/profiles?id=eq.' + id[me], { method: 'PATCH', token: await login(me), body: { username: n } }));
    const now = sql('select username from public.profiles where id = ' + q(id[me]));
    must(!r.ok && now === NAME[me], 'a direct table update to the username "' + n + '" (' + bad[n] + ') is refused (' + said(r) + ')');
    const c = await rpc(me, 'username_check', { p_name: n });
    must(c && c.state !== 'ok', 'username_check does not accept "' + n + '" (' + (c && c.state) + ')');
  }
  const em = 'secnew' + Date.now() + '@example.com';
  const su = await err(lib.api.signup(em, P, { username: 'moderator_x' }));
  const got = sql("select coalesce(p.username, '-') from auth.users u left join public.profiles p on p.id = u.id where u.email = " + q(em));
  must(got !== 'moderator_x', 'sign-up with the reserved username "moderator_x" in its data does not create that name (' + (got || 'no account') + ', ' + (su.ok ? 'sign-up ok' : su.msg.slice(0, 40)) + ')');
  sql('delete from auth.users where email = ' + q(em));
  const dn = { 'Admin': 'the staff word Admin', 'Gameplay Support': 'the site name with Support', 'Моderator': 'a Cyrillic look-alike of Moderator', 'Ad​min': 'a zero-width character inside Admin', 'fuck you': 'a bad word' };
  for (const n in dn) {
    sql('update public.profiles set display_name = null where id = ' + q(id[me]));
    const r = await err(lib.api.call('/rest/v1/profiles?id=eq.' + id[me], { method: 'PATCH', token: await login(me), body: { display_name: n } }));
    const now = sql("select coalesce(display_name, '') from public.profiles where id = " + q(id[me]));
    must(now === '', 'a display name "' + n + '" (' + dn[n] + ') is refused, since group chats, calls and the chat list show it instead of the username (stored: "' + now + '", ' + said(r) + ')');
  }
  sql('update public.profiles set display_name = null where id = ' + q(id[me]));
  const okr = await err(lib.api.call('/rest/v1/profiles?id=eq.' + id[me], { method: 'PATCH', token: await login(me), body: { display_name: 'Sam the Great' } }));
  must(okr.ok && sql('select display_name from public.profiles where id = ' + q(id[me])) === 'Sam the Great', 'control: an ordinary display name is accepted (' + said(okr) + ')');
  sql('update public.profiles set display_name = null where id = ' + q(id[me]));
}

async function hidden() {
  const pairs = { on: ['s41', 's42'], off: ['s48', 's43'], busy: ['s49', 's44'], vis: ['s50', 's46'] };
  const mate = 's45';
  for (const k in pairs) friends(pairs[k][0], pairs[k][1]);
  friends(mate, pairs.busy[1]);
  const callees = Object.values(pairs).map(p => p[1]);
  sql("update private.calls set ended_at = now() where ended_at is null and id in (select call_id from private.call_people where user_id in (" + callees.concat(Object.values(pairs).map(p => p[0]), [mate]).map(k => q(id[k])).join(',') + "))");
  for (const k of ['on', 'off', 'busy']) await rpc(pairs[k][1], 'presence_beat', { p_hidden: true });
  await rpc(pairs.vis[1], 'presence_beat', { p_hidden: false });
  sql('delete from private.presence_now where user_id in (' + q(id[pairs.off[1]]) + ', ' + q(id[pairs.vis[1]]) + ')');
  online(mate);
  const bc = await rpc(mate, 'call_start', { p_kind: 'dm', p_id: id[pairs.busy[1]], p_video: false, p_sid: 'sechidb1' });
  const ba = await tryRpc(pairs.busy[1], 'call_answer', { p_id: bc.id, p_sid: 'sechidb2' });
  must(ba.ok && ba.v.me === 'in', 'control: the hidden busy player is in another call (' + said(ba) + ')');
  const canon = (v, m) => JSON.stringify(v, (k, x) => {
    if (k === 'username' || k === 'name') return 'N';
    if (k === 'sid') return x ? 'S' : x;
    if (typeof x === 'string') { if (m[x]) return m[x]; if (/^\d{4}-\d\d-\d\d[T ]/.test(x)) return 'T'; if (/^[0-9a-f]{32}$/.test(x)) return 'K'; }
    return x;
  });
  const t0 = Date.now(), at = ms => sleep(Math.max(0, t0 + ms - Date.now()));
  const C = {}, seen = {};
  await Promise.all(Object.keys(pairs).map(async k => {
    const [a, b] = pairs[k];
    const r = await tryRpc(a, 'call_start', { p_kind: 'dm', p_id: id[b], p_video: false, p_sid: 'sechid' + k + '1' });
    C[k] = { a, b, id: r.ok && r.v && r.v.id, m: {}, snap: [] };
    C[k].m[id[a]] = 'A'; C[k].m[id[b]] = 'B'; if (C[k].id) C[k].m[C[k].id] = 'C';
    C[k].snap.push('start ' + canon(r.ok ? r.v : said(r), C[k].m));
  }));
  await at(1500);
  for (const k of ['on', 'busy']) if (C[k].id) { const g = await tryRpc(C[k].b, 'call_get', { p_id: C[k].id }); seen[k] = g.ok && g.v.me; }
  const snap = async label => { for (const k in C) { const g = C[k].id ? await tryRpc(C[k].a, 'call_get', { p_id: C[k].id }) : { ok: false, msg: 'no call' }; C[k].snap.push(label + ' ' + canon(g.ok ? g.v : said(g), C[k].m)); } };
  await at(3000); await snap('3s');
  await at(10500); await snap('10s');
  await at(20000); await snap('20s');
  await at(30000);
  for (const k of ['on', 'busy']) if (C[k].id) await err(rpc(C[k].b, 'call_decline', { p_id: C[k].id, p_timeout: true }));
  await at(31000); await snap('31s');
  await at(32000);
  for (const k in C) if (C[k].id) { const l = await tryRpc(C[k].a, 'call_leave', { p_id: C[k].id }); C[k].snap.push('leave ' + canon(l.ok ? l.v : said(l), C[k].m)); }
  await sleep(800);
  await snap('end');
  for (const k in C) {
    if (!C[k].id) continue;
    const top = sql("select 'call:' || id || ':' || secret from private.calls where id = " + q(C[k].id));
    C[k].snap.push('pings ' + sql("select count(*) from realtime.messages where topic = " + q(top)));
    C[k].snap.push('nudges ' + sql("select count(*) from realtime.messages where topic = " + q('u:' + id[C[k].a]) + " and payload ->> 'c' = " + q(C[k].id)));
    C[k].snap.push('line ' + canon(JSON.parse(sql("select coalesce(jsonb_agg(meta order by id), '[]') from public.dms where kind = 'system' and meta::text like " + q('%' + C[k].id + '%')) || '[]'), C[k].m));
    C[k].rang = sql("select count(*) from realtime.messages where topic = " + q('u:' + id[C[k].b]) + " and payload ->> 'e' = 'ring' and payload ->> 'c' = " + q(C[k].id));
  }
  must(seen.on === 'ringing' && seen.busy === 'ringing', 'the hidden callee’s device gets the ring, online and on another call (' + JSON.stringify(seen) + ')');
  must(C.on.rang === '1' && C.busy.rang === '1' && C.off.rang === '1', 'the ring is sent to every hidden callee (online ' + C.on.rang + ', busy ' + C.busy.rang + ', offline ' + C.off.rang + ')');
  const names = { on: 'hidden and online', off: 'hidden and offline', busy: 'hidden and on another call' };
  for (let i = 0; i < C.on.snap.length; i++) {
    const s = { on: C.on.snap[i], off: C.off.snap[i], busy: C.busy.snap[i] };
    const same = s.on === s.off && s.on === s.busy;
    must(same, 'the caller gets the same for a callee ' + Object.values(names).join(', ') + ': ' + String(s.on).split(' ')[0] + (same ? '' : ' (' + Object.keys(s).map(k => k + ': ' + String(s[k]).slice(0, 260)).join(' | ') + ')'));
  }
  must(C.vis.snap.join('\n') !== C.off.snap.join('\n'), 'control: for a callee who does not hide their status the caller still sees the difference (offline)');
  const ln = C.busy.snap.find(x => /^line /.test(x)) || '';
  must(/"event":"missed"/.test(ln), 'the call line for a hidden callee says No answer whatever their state (' + ln.slice(0, 140) + ')');
  online(pairs.busy[0]);
  const again = await tryRpc(pairs.busy[0], 'call_start', { p_kind: 'dm', p_id: id[pairs.busy[1]], p_video: false, p_sid: 'sechidb3' });
  const ans = again.ok && again.v.id ? await tryRpc(pairs.busy[1], 'call_answer', { p_id: again.v.id, p_sid: 'sechidb4' }) : again;
  must(ans.ok && ans.v.me === 'in', 'a hidden callee on another call can still answer the new call (' + said(ans) + ')');
  if (again.ok && again.v.id) { await err(rpc(pairs.busy[0], 'call_leave', { p_id: again.v.id })); await err(rpc(pairs.busy[1], 'call_leave', { p_id: again.v.id })); }
  await err(rpc(mate, 'call_leave', { p_id: bc.id }));
  for (const k in pairs) unfriend(pairs[k][0], pairs[k][1]);
  unfriend(mate, pairs.busy[1]);
  sql('delete from private.presence_now where user_id in (' + callees.map(k => q(id[k])).join(',') + ')');
  try { sql('delete from private.presence_pref where user_id in (' + callees.map(k => q(id[k])).join(',') + ')'); } catch (e) {}
}

async function admin() {
  const fns = sql("select p.proname || '|' || p.pronargs from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and has_function_privilege('authenticated', p.oid, 'execute') and p.proname ~ '^(admin|owner|staff)' order by 1").split('\n').filter(Boolean);
  const bad = [];
  for (const l of fns) {
    const [fn] = l.split('|');
    const args = sql("select coalesce(string_agg(x, ','), '') from (select unnest((p.proargnames)[1:p.pronargs]) x from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname = '" + fn + "') t").split(',').filter(Boolean);
    const b = {}; args.forEach(a => { b[a] = null; });
    const r = await tryRpc('s1', fn, b);
    if (r.ok || !/42501|Admins|owner|staff|not allowed/i.test((r.code || '') + ' ' + r.msg)) bad.push(fn + ' ' + said(r));
  }
  must(fns.length > 40 && bad.length === 0, 'every admin/owner function (' + fns.length + ') refuses a player (' + (bad.join('; ') || 'none answered') + ')');
}

async function account() {
  const c0 = lib.api.conf(), em = 'secdel' + Date.now() + '@example.com', un = 'secdel' + String(Date.now()).slice(-8);
  const cr = await (await fetch(c0.url + '/auth/v1/admin/users', { method: 'POST', headers: { apikey: c0.service, Authorization: 'Bearer ' + c0.service, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em, password: P, email_confirm: true, user_metadata: { username: un } }) })).json();
  ACC.x = em; id.x = cr.id;
  sql('update public.profiles set username = ' + q(un) + ' where id = ' + q(cr.id));
  const A = 'x', B = 's31', Cc = 's32';
  friends(A, B); friends(A, Cc); friends(B, Cc);
  sql("delete from public.chat_members where user_id in ('" + id[A] + "', '" + id[B] + "', '" + id[Cc] + "')");
  const G = await rpc(A, 'chat_group_create', { p_name: 'sec-del', p_members: [id[B], id[Cc]] });
  const m = await rpc(A, 'chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: 'sec-export group text' });
  await rpc(A, 'chat_edit', { p_msg: m, p_body: 'sec-export group text two' });
  await rpc(A, 'chat_send', { p_kind: 'dm', p_id: id[B], p_type: 'text', p_body: 'sec-export dm text' });
  const mb = await rpc(B, 'chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: 'sec-export from b' });
  await rpc(A, 'chat_react', { p_msg: mb, p_emoji: '🔥' });
  await rpc(A, 'chat_mute', { p_kind: 'group', p_id: G, p_minutes: 30 });
  await rpc(A, 'chat_pin', { p_kind: 'dm', p_id: id[B], p_on: true });
  await rpc(A, 'call_pref_set', { p_who: 'nobody' });
  online(B);
  const c = await rpc(A, 'call_start', { p_kind: 'dm', p_id: id[B], p_video: false, p_sid: 'secexp1' });
  await rpc(A, 'call_leave', { p_id: c.id });
  sql("insert into private.party_pulls (staff, target, game, code) values ('" + id.dan + "', '" + id[A] + "', 'last-card', 'SECX1')");
  const x = await rpc(A, 'export_my_data', {});
  const s = JSON.stringify(x);
  const has = {
    'their group messages': /sec-export group text two/.test(s),
    'earlier versions of their edited messages': /"sec-export group text"/.test(s),
    'their direct messages': /sec-export dm text/.test(s),
    'their groups': s.indexOf(G) >= 0 && /sec-del/.test(s),
    'their reactions': s.indexOf('🔥') >= 0,
    'their mutes and pins': /muted_until/.test(s) && /pinned_at/.test(s),
    'their call records': s.indexOf(c.id) >= 0,
    'their "Calls from" setting': /"calls_from":\s*"nobody"/.test(s) || /"who":\s*"nobody"/.test(s),
    'the record of an admin bringing them into a Party': /SECX1/.test(s)
  };
  for (const k in has) must(has[k], 'Download my data includes ' + k);
  must(!/sec-export from b/.test(s), 'Download my data does not include other people’s messages');
  await rpc(A, 'delete_my_account', {});
  const gone = sql("select count(*) from auth.users where id = '" + id[A] + "'");
  must(gone === '0', 'control: the creator’s account is deleted');
  const left = sql("select coalesce(string_agg(p.username || ':' || m.role, ','), '') from public.chat_members m join public.profiles p on p.id = m.user_id where m.group_id = '" + G + "'");
  must(/:admin/.test(left), 'after the creator deletes their account, the group still has an admin (' + left + ')');
  const t = await rpc(B, 'chat_thread', { p_kind: 'group', p_id: G });
  must(!/sec-export group text/.test(JSON.stringify(t)), 'the deleted account’s group messages are gone for the others');
  const rest = sql("select (select count(*) from private.call_people where user_id = '" + id[A] + "') + (select count(*) from private.party_pulls where target = '" + id[A] + "') + (select count(*) from public.dm_reactions where user_id = '" + id[A] + "') + (select count(*) from public.chat_prefs where user_id = '" + id[A] + "')");
  must(rest === '0', 'no call, Party pull, reaction or chat setting row is left for the deleted account (' + rest + ')');
  const adm = /load_player31:admin/.test(left) ? B : Cc, other = adm === B ? Cc : B;
  const cb = sql("select coalesce(created_by::text, '-') from public.chat_groups where id = '" + G + "'");
  must(cb === id[adm], 'the new admin is also the group’s creator now, so the group can still be deleted by someone (' + cb + ')');
  const ok = await tryRpc(adm, 'chat_group_remove', { p_group: G, p_user: id[other] });
  must(ok.ok, 'the new admin can manage the group (' + said(ok) + ')');
}

async function wipe() {
  const c0 = lib.api.conf(), F = 's34';
  const leftover = uid => sql("select coalesce(string_agg(t || '=' || n, ', ' order by t), '') from (select c.conrelid::regclass::text || '.' || a.attname as t, (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from %s where %I = %L', c.conrelid::regclass, a.attname, " + q(uid) + "), false, true, '')))[1]::text::int as n from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = any(c.conkey) where c.contype = 'f' and c.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass) and c.conrelid::regclass::text not like 'auth.%') x where n > 0");
  for (const path of ['deleted', 'requested']) {
    const stamp = Date.now() + path.slice(0, 1), em = 'secwipe' + stamp + '@example.com', un = 'secwipe' + String(stamp).slice(-9);
    const cr = await (await fetch(c0.url + '/auth/v1/admin/users', { method: 'POST', headers: { apikey: c0.service, Authorization: 'Bearer ' + c0.service, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: em, password: P, email_confirm: true, user_metadata: { username: un } }) })).json();
    const K = 'w' + path;
    ACC[K] = em; id[K] = cr.id;
    sql('update public.profiles set username = ' + q(un) + ' where id = ' + q(cr.id));
    friends(K, F);
    const made = [];
    made.push(await tryRpc(K, 'level_share', { p_game: 'wobble-ride', p_body: 'WR0secwipelevel' + path }));
    made.push(await tryRpc(K, 'level_share', { p_game: 'low-lap', p_body: 'LLsecwipetrack' + path }));
    made.push(await tryRpc(K, 'call_pref_set', { p_who: 'friends' }));
    online(F);
    const cs = await tryRpc(K, 'call_start', { p_kind: 'dm', p_id: id[F], p_video: false, p_sid: 'secwipe' + path.slice(0, 3) });
    made.push(cs);
    if (cs.ok) await err(rpc(K, 'call_leave', { p_id: cs.v.id }));
    made.push(await tryRpc(K, 'party_open', { p_game: 'last-card', p_code: path === 'deleted' ? 'SECWD' : 'SECWR', p_pub: false, p_size: 4 }));
    made.push(await tryRpc(K, 'party_ticket', { p_game: 'last-card', p_code: 'SECWX' }));
    made.push(await tryRpc(K, 'presence_beat', { p_hidden: true }));
    sql("insert into private.party_pulls (staff, target, game, code) values (" + q(id.dan) + ", " + q(id[K]) + ", 'last-card', 'SECWX')");
    const before = leftover(id[K]);
    must(made.every(r => r.ok) && ['level_codes.owner', 'parties.host', 'party_seen.uid', 'party_pulls.target', 'calls.started_by', 'call_people.user_id', 'call_prefs.user_id', 'presence_now.user_id', 'presence_pref.user_id'].every(t => before.indexOf(t) >= 0), 'control (' + path + '): the test account owns a shared level and track, a call record, a "Calls from" setting, a hosted Party, a Party join record, a staff pull and presence rows (' + before + (made.every(r => r.ok) ? '' : '; ' + made.filter(r => !r.ok).map(said).join(' | ')) + ')');
    if (path === 'requested') {
      sql("create or replace function private.sec_test_keep() returns trigger language plpgsql as $f$ begin if old.email like 'secwipe%r@example.com' then raise exception 'kept for the test' using errcode = '42501'; end if; return old; end; $f$");
      sql('drop trigger if exists sec_test_keep on auth.users; create trigger sec_test_keep before delete on auth.users for each row execute function private.sec_test_keep()');
    }
    let out;
    try { out = await tryRpc(K, 'delete_my_account_why', { p_reason: 'privacy' }); }
    finally { if (path === 'requested') sql('drop trigger if exists sec_test_keep on auth.users; drop function if exists private.sec_test_keep()'); }
    must(out.ok && out.v === path, 'control: account deletion took the ' + path + ' path (' + said(out) + ')');
    const after = leftover(id[K]);
    const allowed = path === 'requested' ? ['account_deletion_requests.user_id=1', 'profiles.id=1'] : [];
    const extra = after ? after.split(', ').filter(x => allowed.indexOf(x) < 0) : [];
    must(!extra.length, 'the ' + (path === 'requested' ? 'fallback ("requested")' : 'normal') + ' deletion path leaves no row behind for the account (' + (after || 'nothing left') + ')');
    if (path === 'requested') {
      const shell = sql('select coalesce(username, \'-\') || \' \' || coalesce(display_name, \'-\') from public.profiles where id = ' + q(id[K]));
      must(shell === '- -', 'control: only the empty account shell and the deletion request stay on the fallback path (' + shell + ')');
      sql('delete from auth.users where id = ' + q(id[K]));
    }
    unfriend(K, F);
  }
  sql("delete from private.parties where code like 'SECW%'");
}

async function rates(G) {
  friends('s24', 's25');
  sql("delete from private.rate_hits where uid = '" + id.s24 + "'");
  const made = [];
  for (let i = 0; i < 31; i++) made.push(await tryRpc('s24', 'chat_group_create', { p_name: 'sec-rate-' + i, p_members: [id.s25] }));
  must(made.slice(0, 30).every(r => r.ok) && no(made[30], /rate_limited/), 'group creation stops at 30 an hour, the written 10 times the 3x scale of private.rate_scale (' + said(made[30]) + ')');
  const g = made[0].v;
  const m = await rpc('s25', 'chat_send', { p_kind: 'group', p_id: g, p_type: 'text', p_body: 'sec react target' });
  let r = null, n = 0;
  for (let i = 0; i < 200 && (!r || r.ok); i++) { r = await tryRpc('s24', 'chat_react', { p_msg: m, p_emoji: i % 2 ? '👍' : '❤️' }); if (r.ok) n++; }
  must(n === 180 && no(r, /rate_limited/), 'reactions stop at 180 a minute (written 60, scaled 3x) (' + n + ' accepted, then ' + said(r) + ')');
  const T = ['s25', 's26', 's27', 's28'];
  T.forEach(t => { friends('s24', t); friends('dan', t); });
  let sn = 0;
  const clear = who => sql("delete from private.rate_hits where uid = " + q(id[who]) + " and action like 'call%'");
  const ring = async (who, kind, to) => {
    if (kind === 'dm') online(to);
    const c = await tryRpc(who, 'call_start', { p_kind: kind, p_id: kind === 'dm' ? id[to] : to, p_video: false, p_sid: 'secring' + (sn++) });
    if (c.ok && c.v && c.v.id) { await err(rpc(who, 'call_leave', { p_id: c.v.id })); sql("update private.calls set ended_at = now() where id = " + q(c.v.id) + " and ended_at is null"); }
    return c;
  };
  const rings = async (who, kind, list) => { const r = []; for (const to of list) r.push(await ring(who, kind, to)); return r; };
  const okAll = r => r.every(x => x.ok && x.v && x.v.state !== 'join');
  clear('s24');
  let w = await rings('s24', 'dm', ['s25', 's25', 's25', 's25']);
  must(okAll(w.slice(0, 3)) && no(w[3], /rate_limited/), 'a player can ring the same friend 3 times a minute, the 4th ring is refused (' + w.map(said).join(' | ') + ')');
  const b = await lib.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  try {
    lib.USERS.s24 = [ACC.s24, P];
    const v = await lib.player(b, 's24');
    const before = sql("select count(*) from private.calls where started_by = " + q(id.s24));
    await v.page.evaluate(u => Ameplay.chat.open({ kind: 'dm', id: u }), id.s25);
    let tapped = false;
    for (let i = 0; i < 40 && !tapped; i++) { tapped = await v.page.evaluate(() => { const x = document.querySelector('#chat .ch-calls [data-clh="voice"]'); if (!x) return false; x.click(); return true; }); if (!tapped) await sleep(250); }
    let msg = '';
    for (let i = 0; i < 120 && !/Slow down/.test(msg); i++) { await sleep(250); msg = await v.page.evaluate(() => [...document.querySelectorAll('#clw .cl-st, .toast, #toast')].map(e => e.textContent).join(' ')); }
    const after = sql("select count(*) from private.calls where started_by = " + q(id.s24));
    must(tapped && /Slow down a little: too many calls\. Try again in \d+ s\./.test(msg) && before === after, 'a refused ring shows the usual "Slow down a little" message in the call window and starts no call (tapped: ' + tapped + ', shown: "' + msg.replace(/\s+/g, ' ').slice(0, 90) + '", calls ' + before + ' -> ' + after + ')');
    await v.close();
  } finally { await b.close(); }
  clear('s24');
  w = await rings('s24', 'dm', ['s25', 's25', 's26', 's26', 's27', 's27', 's28']);
  must(okAll(w.slice(0, 6)) && no(w[6], /rate_limited/), 'a player can ring 6 times a minute in all, the 7th ring is refused even to someone new, whatever the 3x scale does to other limits (' + w.map(said).join(' | ') + ')');
  clear('s24');
  w = await rings('s24', 'group', [g, g, g, g]);
  must(okAll(w.slice(0, 3)) && no(w[3], /rate_limited/), 'a player can ring the same group 3 times a minute, the 4th ring is refused (' + w.map(said).join(' | ') + ')');
  clear('dan');
  w = await rings('dan', 'dm', ['s25', 's25', 's25', 's25', 's26', 's26', 's26', 's27']);
  must(okAll(w.slice(0, 3)) && no(w[3], /rate_limited/) && okAll(w.slice(4, 7)) && no(w[7], /rate_limited/), 'staff are held to the same ring limits: 3 a minute to one person, 6 a minute in all (' + w.map(said).join(' | ') + ')');
  clear('s24'); clear('dan');
  sql("delete from public.chat_groups where name like 'sec-rate-%'");
  T.forEach(t => { unfriend('s24', t); unfriend('dan', t); });
}

async function browser() {
  const X = '<img src=x onerror=__x=1>', XM = '<img src=x onerror=__x=2> <b>bold</b> <script>__x=3</script>';
  const W = 's33';
  friends('ann', W); friends('bob', W);
  sql('update public.profiles set display_name = ' + q(X) + ' where id = ' + q(id[W]));
  const G = await rpc('ann', 'chat_group_create', { p_name: 'sec-xss', p_members: [id.bob, id[W]] });
  await rpc(W, 'chat_group_rename', { p_group: G, p_name: X });
  const m = await rpc(W, 'chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: XM });
  await rpc('bob', 'chat_send', { p_kind: 'group', p_id: G, p_type: 'text', p_body: 'sec reply', p_reply: m });
  await rpc('bob', 'chat_react', { p_msg: m, p_emoji: '😂' });
  const fp = id[W] + '/' + G + '/secfile' + Date.now() + '.txt';
  const c0 = lib.api.conf();
  const fu = await fetch(c0.url + '/storage/v1/object/dm/' + fp, { method: 'POST', headers: { apikey: c0.key, Authorization: 'Bearer ' + await login(W), 'Content-Type': 'text/plain' }, body: 'hello' });
  if (fu.status === 200) await err(rpc(W, 'chat_send', { p_kind: 'group', p_id: G, p_type: 'file', p_meta: { path: fp, name: '<img src=x onerror=__x=4>.txt' } }));
  await rpc(W, 'chat_send', { p_kind: 'dm', p_id: id.ann, p_type: 'text', p_body: XM });
  const b = await lib.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  try {
    const a = await lib.player(b, 'ann');
    const hits = async (v, where) => {
      const r = await v.page.evaluate(() => ({ x: window.__x || 0, img: [...document.querySelectorAll('img')].filter(i => i.getAttribute('src') === 'x').length, bold: [...document.querySelectorAll('#chat b, #adcl b, #clin b')].some(e => e.textContent === 'bold') }));
      must(!r.x && !r.img && !r.bold, 'markup in a display name, group name, message and file name stays text in ' + where + ' (script ran: ' + r.x + ', img tags: ' + r.img + ', bold tag: ' + r.bold + ')');
    };
    await a.page.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); });
    await a.page.waitForSelector('#chat .so-fr[data-id="' + G + '"]', { timeout: 30000 });
    await sleep(800);
    const listTxt = await a.page.evaluate(g => (document.querySelector('#chat .so-fr[data-id="' + g + '"]') || {}).innerText || '', G);
    must(listTxt.indexOf('<img') >= 0, 'control: the group row shows the markup as plain text (' + listTxt.replace(/\s+/g, ' ').slice(0, 60) + ')');
    await hits(a, 'the chat list');
    await a.page.click('#chat .so-fr[data-id="' + G + '"] .so-fb');
    await a.page.waitForSelector('#chat textarea', { timeout: 20000 });
    await sleep(1500);
    await hits(a, 'the group conversation (names, system lines, reply quote, reactions, file)');
    await a.page.click('#chat [data-ch="info"]');
    await sleep(1200);
    await hits(a, 'the group info panel');
    const mr = await a.page.$('#chat .so-ov[data-gi] .so-mr[data-u="' + id[W] + '"] .so-mrb');
    if (mr) { await mr.click(); await sleep(800); await hits(a, 'the member menu'); await a.page.keyboard.press('Escape'); }
    await a.page.keyboard.press('Escape');
    await sleep(500);
    online('ann');
    const call = await tryRpc(W, 'call_start', { p_kind: 'dm', p_id: id.ann, p_video: false, p_sid: 'secxss1' });
    const rang = await a.page.waitForSelector('#clin:not([hidden])', { timeout: 20000 }).then(() => true, () => false);
    must(rang, 'control: ann’s ring screen opens for the call (' + said(call) + ')');
    await hits(a, 'the incoming call screen');
    if (call.ok) await err(rpc(W, 'call_leave', { p_id: call.v.id }));
    const r = await a.page.evaluate(async ([url, key, topicOk, topicLeft]) => {
      const raw = JSON.parse(localStorage.getItem('sb-gameplay-auth') || 'null');
      const cl = window.supabase.createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
      await cl.auth.setSession({ access_token: raw.access_token, refresh_token: raw.refresh_token });
      cl.realtime.setAuth(raw.access_token);
      const join = topic => new Promise(res => { const ch = cl.channel(topic, { config: { private: true } }); const t = setTimeout(() => { res('timeout'); cl.removeChannel(ch); }, 8000); ch.subscribe(s => { if (s === 'SUBSCRIBED' || s === 'CHANNEL_ERROR') { clearTimeout(t); res(s); cl.removeChannel(ch); } }); });
      return { other: await join(topicOk), left: await join(topicLeft) };
    }, [c0.url, c0.key, 'call:' + RTC.other, 'call:' + RTC.left]);
    must(r.other === 'CHANNEL_ERROR', 'a player who is not in a call cannot join its private channel even with the secret (' + r.other + ')');
    must(r.left === 'CHANNEL_ERROR', 'a player who left a call cannot join its channel again with the secret (' + r.left + ')');
    const bs = await lib.api.login(ACC.bob, P);
    const forge = (payload, ev) => a.page.evaluate(async ([url, key, s, topic, pl, evn]) => {
      const cl = window.supabase.createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'sec-forge' } });
      await cl.auth.setSession({ access_token: s.access_token, refresh_token: s.refresh_token });
      cl.realtime.setAuth(s.access_token);
      const ch = cl.channel(topic, { config: { private: true } });
      const res = await Promise.resolve().then(() => ch.httpSend(evn, pl)).then(x => x && x.success === false ? 'refused ' + JSON.stringify(x).slice(0, 80) : 'ok', e => 'refused ' + String(e && e.message || e).slice(0, 80));
      await new Promise(done => setTimeout(done, 400));
      cl.removeAllChannels();
      return res;
    }, [c0.url, c0.key, bs, 'u:' + id.ann, payload, ev || 'n']);
    const shown = () => a.page.evaluate(() => { const e = document.querySelector('#clin'); return !!e && !e.hidden; });
    const live = () => a.page.evaluate(() => Ameplay.calls.active());
    const hid = () => a.page.waitForFunction(() => { const e = document.querySelector('#clin'); return !e || e.hidden; }, null, { timeout: 15000 }).then(() => true, () => false);
    const sent = await forge({ t: 'call', e: 'ring', c: require('crypto').randomUUID() });
    must(sent === 'ok', 'control: a friend can send on the player’s own channel (' + sent + ')');
    await sleep(2500);
    must(!(await shown()), 'a forged ring for a call that does not exist shows no ring screen');
    online('ann');
    sql("delete from private.rate_hits where uid = " + q(id[W]) + " and action like 'call%'");
    const c2 = await tryRpc(W, 'call_start', { p_kind: 'dm', p_id: id.ann, p_video: false, p_sid: 'secforge1' });
    const rang2 = await a.page.waitForSelector('#clin:not([hidden])', { timeout: 20000 }).then(() => true, () => false);
    must(rang2, 'control: ann’s ring screen opens for a second call (' + said(c2) + ')');
    if (c2.ok && rang2) {
      await a.page.click('#clin [data-cl="acc"]');
      const up = await a.page.waitForFunction(id => { const x = Ameplay.calls.active(); return !!x && x.id === id; }, c2.v.id, { timeout: 20000 }).then(() => true, () => false);
      must(up, 'control: ann is in the call after answering');
      if (up) {
        await sleep(1500);
        await forge({ t: 'call', e: 'here', c: c2.v.id, sid: 'forged1' });
        await sleep(3500);
        const st = await live();
        must(!!st && st.id === c2.v.id, 'a forged "answered on another device" from a friend does not end the player’s call (' + JSON.stringify(st && { id: st.id === c2.v.id, state: st.state }) + ')');
        const h0 = await a.page.evaluate(() => location.href);
        await forge({ t: 'pp' }, 'pp');
        await sleep(3000);
        const h1 = await a.page.evaluate(() => location.href);
        must(h0 === h1, 'a forged Party pull nudge moves the player nowhere (' + h1.slice(-40) + ')');
      }
      await err(rpc(W, 'call_leave', { p_id: c2.v.id }));
      await a.page.waitForFunction(() => !Ameplay.calls.active(), null, { timeout: 20000 }).catch(() => {});
      await sleep(1500);
    }
    online('ann');
    sql("delete from private.rate_hits where uid = " + q(id[W]) + " and action like 'call%'");
    const c3 = await tryRpc(W, 'call_start', { p_kind: 'dm', p_id: id.ann, p_video: false, p_sid: 'secforge2' });
    const rang3 = await a.page.waitForSelector('#clin:not([hidden])', { timeout: 20000 }).then(() => true, () => false);
    must(rang3, 'control: ann’s ring screen opens for a third call (' + said(c3) + ')');
    if (c3.ok && rang3) {
      await forge({ t: 'call', e: 'stop', c: c3.v.id });
      await forge({ t: 'call', e: 'end', c: c3.v.id });
      await sleep(2500);
      must(await shown(), 'a forged "stop" or "end" from a friend does not hide a real incoming call');
      await err(rpc(W, 'call_leave', { p_id: c3.v.id }));
      must(await hid(), 'control: the ring screen closes when the caller really hangs up');
    }
    online('ann');
    sql("delete from private.rate_hits where uid = " + q(id[W]) + " and action like 'call%'");
    const c4 = await tryRpc(W, 'call_start', { p_kind: 'dm', p_id: id.ann, p_video: false, p_sid: 'secforge3' });
    const rang4 = await a.page.waitForSelector('#clin:not([hidden])', { timeout: 20000 }).then(() => true, () => false);
    if (c4.ok && rang4) {
      const dec = await tryRpc('ann', 'call_decline', { p_id: c4.v.id });
      must(await hid(), 'control: the ring screen closes when the player really declines on another device (' + said(dec) + ')');
      await err(rpc(W, 'call_leave', { p_id: c4.v.id }));
    } else must(false, 'control: ring for the decline check (' + said(c4) + ')');
    await sleep(1500);
    online('ann');
    sql("delete from private.rate_hits where uid = " + q(id[W]) + " and action like 'call%'");
    const c5 = await tryRpc(W, 'call_start', { p_kind: 'dm', p_id: id.ann, p_video: false, p_sid: 'secforge4' });
    const rang5 = await a.page.waitForSelector('#clin:not([hidden])', { timeout: 20000 }).then(() => true, () => false);
    if (c5.ok && rang5) {
      await a.page.click('#clin [data-cl="acc"]');
      const up5 = await a.page.waitForFunction(id => { const x = Ameplay.calls.active(); return !!x && x.id === id; }, c5.v.id, { timeout: 20000 }).then(() => true, () => false);
      if (up5) {
        await sleep(1500);
        const ans = await tryRpc('ann', 'call_answer', { p_id: c5.v.id, p_sid: 'secotherdev1' });
        const moved = await a.page.waitForFunction(() => !Ameplay.calls.active(), null, { timeout: 15000 }).then(() => true, () => false);
        must(moved, 'control: a call really answered on another device ends on this one (' + said(ans) + ')');
      } else must(false, 'control: ann in the call for the other-device check');
      await err(rpc(W, 'call_leave', { p_id: c5.v.id }));
    } else must(false, 'control: ring for the other-device check (' + said(c5) + ')');
    await a.close();
    const own = await lib.player(b, 'owner');
    await own.page.goto(new URL('#/admin', lib.BASE).href);
    await own.page.waitForSelector('#adt tbody tr[data-uid]', { timeout: 60000 });
    await own.page.fill('#adq', NAME[W]);
    await own.page.waitForSelector('#adt tr[data-uid="' + id[W] + '"]', { timeout: 20000 });
    await own.page.click('#adt tr[data-uid="' + id[W] + '"]');
    await own.page.waitForSelector('#adpanel:not([hidden])', { timeout: 20000 });
    await own.page.waitForSelector('#adcshow', { timeout: 20000 }).then(() => own.page.click('#adcshow'), () => {});
    const gb = await own.page.waitForSelector('#adcl [data-adgrp="' + G + '"]', { timeout: 30000 }).then(() => true, () => false);
    await hits(own, 'the admin player card and message history');
    if (gb) { await own.page.click('#adcl [data-adgrp="' + G + '"]'); await own.page.waitForSelector('#adcl .ach-rh b', { timeout: 20000 }).catch(() => {}); await sleep(1000); await hits(own, 'the admin whole-group view'); }
    must(gb, 'control: the admin history shows the group for the player');
    await own.close();
  } finally { await b.close(); }
  sql('update public.profiles set display_name = null where id = ' + q(id[W]));
}
const RTC = {};
async function rtSetup() {
  online('bob', 'cat');
  const c = await rpc('cat', 'call_start', { p_kind: 'dm', p_id: id.bob, p_video: false, p_sid: 'secrtc1' });
  await rpc('bob', 'call_answer', { p_id: c.id, p_sid: 'secrtb1' });
  RTC.other = c.id + ':' + sql("select secret from private.calls where id = '" + c.id + "'");
  online('ann');
  const d = await rpc('own', 'call_start', { p_kind: 'dm', p_id: id.ann, p_video: false, p_sid: 'secrto1' });
  await rpc('ann', 'call_answer', { p_id: d.id, p_sid: 'secrta2' });
  RTC.left = d.id + ':' + sql("select secret from private.calls where id = '" + d.id + "'");
  await rpc('ann', 'call_leave', { p_id: d.id });
  sql("update private.calls set ended_at = null, line_at = null where id = '" + d.id + "'");
  sql("update private.call_people set state = 'in', seen_at = now() where call_id = '" + d.id + "' and user_id = '" + id.own + "'");
}

(async () => {
  try {
    await setup();
    let g = null;
    if (on('groups') || on('messages') || on('calls')) g = await groups();
    if (on('limits')) await limits();
    if (on('messages')) await messages(g.G);
    if (on('calls')) await calls(g.G);
    if (on('parties')) await parties();
    if (on('names')) await names();
    if (on('admin')) await admin();
    if (on('account')) await account();
    if (on('wipe')) await wipe();
    if (on('rates')) await rates();
    if (on('hidden')) await hidden();
    if (on('browser')) { await rtSetup(); await browser(); }
  } catch (e) { fail.push('error: ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  try { if (id.ann) reset(); } catch (e) { fail.push('cleanup: ' + String(e && e.message || e).slice(0, 120)); }
  out.forEach(m => console.log('PASS ' + m));
  info.forEach(m => console.log('INFO ' + m));
  fail.forEach(m => console.log('FAIL ' + m));
  console.log(fail.length ? fail.length + ' failing, ' + out.length + ' passing' : 'all ' + out.length + ' passing');
  process.exit(fail.length ? 1 : 0);
})();
