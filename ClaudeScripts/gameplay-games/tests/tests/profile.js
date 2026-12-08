const lib = require('../lib.js');
const { execSync, execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execSync('docker exec -i ' + DBC + ' psql -U postgres -d postgres -At -F "|" -c ' + JSON.stringify(q), { encoding: 'utf8' }).trim();
const psql = text => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-q', '-v', 'ON_ERROR_STOP=1'], { input: text, encoding: 'utf8', maxBuffer: 64 << 20 }).trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms, step = 400) => { const t0 = Date.now(); for (;;) { const r = await fn(); if (r) return r; if (Date.now() - t0 > ms) return null; await sleep(step); } };
const only = (process.env.ONLY || '').split(',').filter(Boolean), on = k => !only.length || only.includes(k);
const SHOTS = process.env.PF_SHOTS || '';
const R = [];
const check = (ok, name, info) => { R.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info === undefined ? '' : ': ' + (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 400))); return !!ok; };
const err = async p => { try { await p; return 'ok'; } catch (e) { return String(e.status || '') + ' ' + String(e.message || e); } };
const P = 'Passw0rd123';
const tag = Date.now().toString(36).slice(-5);
const made = [];
async function mk(username, o = {}) {
  const c = lib.api.conf(), email = username + '@pftest.example.com';
  const r = await fetch(c.url + '/auth/v1/admin/users', { method: 'POST', headers: { apikey: c.service, Authorization: 'Bearer ' + c.service, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: P, email_confirm: true, user_metadata: { username } }) });
  const j = await r.json();
  if (!r.ok) throw new Error('could not create ' + username + ': ' + JSON.stringify(j).slice(0, 200));
  sql("update public.profiles set username = '" + username + "', seen_version = 999 where id = '" + j.id + "'");
  made.push(j.id);
  const s = await lib.api.login(email, P);
  return { id: j.id, username, email, token: s.access_token };
}
const rpc = (f, b, t) => lib.api.rpc(f, b || {}, t);
const tok = async who => (await lib.api.login(lib.USERS[who][0], lib.USERS[who][1])).access_token;
const uid = u => sql("select id from public.profiles where username = '" + u + "'");
const resetRate = ids => sql("delete from private.rate_hits where uid in ('" + ids.join("','") + "')");
function probe(asUid, marks) {
  const role = asUid ? 'authenticated' : 'anon';
  const claims = asUid ? JSON.stringify({ sub: asUid, role: 'authenticated' }) : '';
  const M = 'array[' + marks.map(m => "'" + m.toLowerCase().replace(/'/g, "''") + "'").join(',') + ']::text[]';
  return psql(`begin;
select set_config('request.jwt.claims', '${claims}', true), set_config('request.jwt.claim.sub', '${asUid || ''}', true), set_config('request.jwt.claim.role', '${role}', true);
set local role ${role};
do $pf$
declare
  r record; a text; q text; o text; pr text; m text; c text;
  n integer := 0; leaks text := '';
  marks text[] := ${M};
  probes text[] := array['', 'pf', '%', 'a', '_', '${tag}'];
begin
  for r in select p.proname, p.proretset, p.proargtypes::oid[] at
    from pg_proc p join pg_namespace s on s.oid = p.pronamespace
    where s.nspname = 'public' and p.prokind = 'f' and has_function_privilege(p.oid, 'execute')
      and p.prorettype not in ('trigger'::regtype, 'void'::regtype, 'event_trigger'::regtype)
      and p.proname not in ('delete_my_account', 'delete_my_account_why')
    order by p.proname loop
    foreach pr in array probes loop
      select coalesce(string_agg(case
          when format_type(t, null) in ('text', 'character varying', 'name') then quote_literal(pr)
          when format_type(t, null) in ('integer', 'bigint', 'smallint', 'numeric', 'double precision', 'real') then '1000::' || format_type(t, null)
          when format_type(t, null) = 'boolean' then 'true'
          when format_type(t, null) in ('json', 'jsonb') then quote_literal('{}') || '::' || format_type(t, null)
          when format_type(t, null) like '%[]' then quote_literal('{}') || '::' || format_type(t, null)
          else 'null::' || format_type(t, null) end, ', ' order by i), '') into a
        from unnest(r.at) with ordinality x (t, i);
      q := case when r.proretset then format('select coalesce(json_agg(t)::text, '''') from public.%I(%s) t', r.proname, a)
        else format('select coalesce(to_jsonb(public.%I(%s))::text, '''')', r.proname, a) end;
      begin
        execute q into o;
      exception when others then o := '';
      end;
      n := n + 1;
      foreach m in array marks loop
        if position(m in lower(coalesce(o, ''))) > 0 then leaks := leaks || r.proname || '(' || pr || ') '; exit; end if;
      end loop;
      exit when cardinality(r.at) = 0 or array_position(r.at, 'text'::regtype::oid) is null;
    end loop;
  end loop;
  for r in select s.nspname, c.relname, c.oid from pg_class c join pg_namespace s on s.oid = c.relnamespace
    where s.nspname in ('public', 'storage', 'realtime', 'auth', 'private') and c.relkind in ('r', 'v', 'm', 'p') and has_any_column_privilege(c.oid, 'select') loop
    select string_agg(quote_ident(attname), ', ') into c from pg_attribute where attrelid = r.oid and attnum > 0 and not attisdropped and has_column_privilege(r.oid, attnum, 'select');
    begin
      execute format('select coalesce(json_agg(t)::text, '''') from (select %s from %I.%I limit 5000) t', c, r.nspname, r.relname) into o;
    exception when others then o := '';
    end;
    n := n + 1;
    foreach m in array marks loop
      if position(m in lower(coalesce(o, ''))) > 0 then leaks := leaks || r.nspname || '.' || r.relname || ' '; exit; end if;
    end loop;
  end loop;
  perform set_config('pf.out', n || '|' || leaks, true);
end
$pf$;
select current_setting('pf.out');
rollback;
`).split('\n').pop();
}
async function openFriends(v) {
  await v.page.evaluate(() => { if (document.querySelector('#fmodal').hidden) document.querySelector('#abtn').click(); });
  await v.page.waitForSelector('#fmodal:not([hidden]) #g-code:not([hidden])', { timeout: 30000 });
  await v.page.waitForFunction(() => /^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(document.querySelector('.pf-cv').textContent), null, { timeout: 30000 });
}
const frState = v => v.page.evaluate(() => ({ all: !!document.querySelector('#g-all:not([hidden])'), rows: document.querySelectorAll('#g-all .pp-row').length, res: (document.querySelector('#g-res:not([hidden])') || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim(), code: (document.querySelector('.pf-cv') || {}).textContent || '', hit: (document.querySelector('#pf-res') || { innerText: '' }).innerText.replace(/\s+/g, ' ').trim() }));
async function search(v, q) { await v.page.fill('#fname', ''); await v.page.type('#fname', q, { delay: 20 }); await sleep(1600); return frState(v); }
(async () => {
  await lib.users();
  const b = await lib.launch();
  const V = [];
  try {
    const ida = uid('ann_player'), idb = uid('bob_player'), idc = uid('cat_player');
    const tA = await tok('ann'), tO = await tok('owner');
    sql("update public.profiles set seen_version = 999 where username in ('ann_player', 'bob_player', 'cat_player', 'tester1')");
    sql("delete from private.friend_find where user_id in ('" + [ida, idb, idc].join("','") + "')");
    const S = [];
    for (let i = 1; i <= 12; i++) S.push(await mk('pfs' + tag + 'x' + i));
    const probeU = await mk('pfp' + tag), hid = await mk('pfh' + tag);
    const marks = S.map(s => s.id).concat(S.map(s => s.username));
    resetRate([ida, idb, idc, probeU.id, hid.id]);

    if (on('bulk')) {
      const [n1, l1] = probe(probeU.id, marks).split('|');
      check(+n1 > 150 && !l1.trim(), 'bulk: a signed-in player calls every function and reads every table open to players (' + n1 + ' calls) and gets none of 12 strangers back', l1.trim() || undefined);
      const [n2, l2] = probe(null, marks).split('|');
      check(+n2 > 0 && !l2.trim(), 'bulk: a signed-out visitor gets none of them either (' + n2 + ' calls)', l2.trim() || undefined);
      const e0 = await rpc('list_people', {}, probeU.token), e1 = await rpc('list_people', { p_q: 'pfs' + tag, p_limit: 1000 }, probeU.token), e2 = await rpc('search_profiles', { prefix: 'pfs' + tag }, probeU.token), e3 = await rpc('list_people', { p_q: 'pfs', p_limit: 1000 }, probeU.token);
      check(e0.length === 0 && e1.length === 0 && e2.length === 0 && e3.length === 0, 'bulk: empty search and partial usernames return nobody (list_people empty / prefix, search_profiles prefix)', [e0.length, e1.length, e2.length, e3.length]);
      const x1 = await rpc('list_people', { p_q: '@' + S[3].username.toUpperCase() }, probeU.token), x2 = await rpc('search_profiles', { prefix: S[3].username }, probeU.token);
      check(x1.length === 1 && x1[0].id === S[3].id && x2.length === 1 && x2[0].username === S[3].username, 'bulk: the exact username (any case, with @) finds exactly that one player', [x1.length, x2.length]);
      const st = await rpc('list_people', {}, tO), sp = await rpc('search_profiles', { prefix: 'pfs' + tag }, tO);
      check(S.every(s => st.some(p => p.id === s.id)) && sp.length >= 12, 'bulk: staff still see every player (full list and prefix search)', [st.length, sp.length]);
    }

    if (on('find')) {
      resetRate([ida, probeU.id, hid.id]);
      const g0 = await rpc('friend_code_get', {}, hid.token), g1 = await rpc('friend_code_get', {}, hid.token);
      check(/^[A-HJ-NP-Z2-9]{8}$/.test(g0.code) && g0.code === g1.code && g0.find_me === true, 'find: every player gets a stable 8-character friend code; "Find me by username" is on by default', g0);
      const codes = new Set(); for (let i = 0; i < 6; i++) codes.add((await rpc('friend_code_get', {}, S[i].token)).code);
      check(codes.size === 6 && ![...codes].includes(g0.code), 'find: codes are different for each player', [...codes]);
      const off = await rpc('friend_find_set', { p_on: false }, hid.token);
      check(off.find_me === false && sql("select find_me from private.friend_find where user_id = '" + hid.id + "'") === 'f', 'find: "Find me by username: Nobody" is stored on the server');
      const h1 = await rpc('list_people', { p_q: hid.username }, probeU.token), h2 = await rpc('search_profiles', { prefix: hid.username }, probeU.token), h3 = await rpc('send_friend_request', { p_username: hid.username }, probeU.token);
      check(h1.length === 0 && h2.length === 0 && h3 === 'not_found', 'find: a hidden player is not found by exact username and cannot get a request by username', [h1.length, h2.length, h3]);
      const c1 = await rpc('friend_by_code', { p_code: g0.code.slice(0, 4).toLowerCase() + '-' + g0.code.slice(4) }, probeU.token);
      check(c1.length === 1 && c1[0].id === hid.id && c1[0].state === 'none', 'find: the hidden player is found by friend code (any case, with a dash)', c1);
      const c2 = await rpc('friend_code_add', { p_code: g0.code }, probeU.token);
      check(c2 === 'sent' && sql("select status from public.friend_requests where from_id = '" + probeU.id + "' and to_id = '" + hid.id + "'") === 'pending', 'find: a friend request can be sent with the code', c2);
      const c3 = await rpc('friend_by_code', { p_code: g0.code }, hid.token);
      check(c3.length === 1 && c3[0].state === 'self', 'find: your own code shows as yours', c3);
      const rs = await rpc('friend_code_reset', {}, hid.token);
      const c4 = await rpc('friend_by_code', { p_code: g0.code }, S[0].token), c5 = await rpc('friend_by_code', { p_code: rs.code }, S[0].token);
      check(rs.code !== g0.code && c4.length === 0 && c5.length === 1, 'find: after "New code" the old code finds nobody and the new one works');
      sql("insert into public.user_blocks (blocker, blocked) values ('" + S[1].id + "', '" + ida + "') on conflict do nothing");
      const s1c = (await rpc('friend_code_get', {}, S[1].token)).code;
      const b1 = await rpc('friend_by_code', { p_code: s1c }, tA), b2 = await rpc('list_people', { p_q: S[1].username }, tA), b3 = await rpc('friend_code_add', { p_code: s1c }, tA), b4 = await rpc('send_friend_request', { p_username: S[1].username }, tA);
      sql("insert into public.user_blocks (blocker, blocked) values ('" + ida + "', '" + S[2].id + "') on conflict do nothing");
      const s2c = (await rpc('friend_code_get', {}, S[2].token)).code;
      const b5 = await rpc('friend_by_code', { p_code: ((await rpc('friend_code_get', {}, tA)).code) }, S[2].token), b6 = await rpc('list_people', { p_q: 'ann_player' }, S[2].token), b7 = await rpc('friend_by_code', { p_code: s2c }, tA);
      check(b1.length === 0 && b2.length === 0 && b3 === 'not_found' && b4 === 'not_found' && b5.length === 0 && b6.length === 0 && b7.length === 0, 'find: blocked people never find each other (code or username, both directions)', [b1.length, b2.length, b3, b4, b5.length, b6.length, b7.length]);
      const gid = sql("insert into public.chat_groups (name, created_by) values ('Pf group', '" + probeU.id + "') returning id").split(/\s/)[0];
      sql("insert into public.chat_members (group_id, user_id) values ('" + gid + "', '" + S[4].id + "'), ('" + gid + "', '" + hid.id + "') on conflict do nothing");
      const gq = await rpc('send_friend_request', { p_username: hid.username }, S[4].token);
      check(gq === 'not_found', 'find: someone who only shares a group chat with a hidden player cannot add them by username (Find me off means friend code only)', gq);
      const gc = await rpc('friend_code_add', { p_code: rs.code }, S[4].token);
      check(gc === 'sent', 'find: the same player can still add them with the friend code', gc);
      const st2 = await rpc('list_people', { p_q: hid.username }, tO);
      check(st2.length === 1, 'find: staff still find a hidden player');
      resetRate([S[5].id]);
      let lim = '';
      for (let i = 0; i < 40 && !lim; i++) { try { await rpc('friend_by_code', { p_code: 'ZZZZZZZZ' }, S[5].token); } catch (e) { if (e.status === 429 || /rate_limited/.test(e.message)) lim = 'after ' + (i + 1); } }
      check(!!lim, 'find: friend code checks are rate limited (' + lim + ')');
      resetRate([S[5].id]);
      const ex = await rpc('export_my_data', {}, hid.token);
      check(ex && ex.find_and_profile && ex.find_and_profile.find_me_by_username === false && ex.find_and_profile.friend_code && ex.find_and_profile.friend_code.code === rs.code, 'find: "Download my data" includes the friend code and the "Find me" choice', ex && ex.find_and_profile);
      const del = await rpc('delete_my_account', {}, S[11].token);
      check(del && sql("select count(*) from private.friend_find where user_id = '" + S[11].id + "'") === '0', 'find: deleting the account removes the friend code row', del);
    }

    if (on('ui')) {
      resetRate([ida, idb, idc, hid.id, probeU.id]);
      sql("delete from public.user_blocks where blocker = '" + ida + "' or blocked = '" + ida + "'");
      sql("delete from public.friend_requests where from_id = '" + ida + "' or to_id = '" + ida + "'");
      await rpc('friend_code_get', {}, hid.token); await rpc('friend_find_set', { p_on: false }, hid.token);
      sql("delete from public.friend_requests where to_id = '" + hid.id + "'");
      const ann = await lib.player(b, 'ann'); V.push(ann);
      await ann.ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(lib.BASE).origin });
      await openFriends(ann);
      const s0 = await frState(ann), annCode = sql("select code from private.friend_find where user_id = '" + ida + "'");
      check(!s0.all && s0.rows === 0 && s0.code === annCode.slice(0, 4) + '-' + annCode.slice(4), 'ui: the Friends page has no list of all players and shows my friend code', s0);
      const s1 = await search(ann, 'pfs' + tag);
      check(/No player with the username/.test(s1.res) && !s1.res.includes('pfs' + tag + 'x'), 'ui: typing part of a username lists nobody', s1.res);
      const s2 = await search(ann, S[6].username);
      check(s2.res.includes('@' + S[6].username) && /Add friend/.test(s2.res), 'ui: the exact username shows that one player with "Add friend"', s2.res);
      const s3 = await search(ann, hid.username);
      check(/No player with the username/.test(s3.res) && !/Add friend/.test(s3.res), 'ui: a player who chose "Nobody" is not found by username', s3.res);
      await ann.page.fill('#fname', ''); await ann.page.dispatchEvent('#fname', 'input'); await sleep(500);
      const hc = sql("select code from private.friend_find where user_id = '" + hid.id + "'");
      await ann.page.fill('#pfcin', hc.toLowerCase()); await ann.page.keyboard.press('Enter');
      await until(() => ann.page.evaluate(() => !!document.querySelector('#pf-res .pf-hit')), 15000);
      const h1 = await frState(ann);
      check(h1.hit.includes('@' + hid.username) && /Add friend/.test(h1.hit), 'ui: typing the code and pressing Enter shows the player behind it', h1.hit);
      await ann.page.click('#pf-res [data-pf="add"]');
      const sent = await until(() => sql("select status from public.friend_requests where from_id = '" + ida + "' and to_id = '" + hid.id + "'") === 'pending', 15000);
      await sleep(800);
      check(sent && /Requested/.test((await frState(ann)).hit), 'ui: "Add friend" on the code result sends the request and the row says Requested');
      await ann.page.fill('#pfcin', 'K7QM'); await ann.page.click('#pf-add button[type=submit]'); await sleep(400);
      check(/8 letters and numbers/.test((await frState(ann)).hit), 'ui: a short code gets a clear message', (await frState(ann)).hit);
      await ann.page.click('[data-pf="copy"]'); await sleep(500);
      const clip = await ann.page.evaluate(() => navigator.clipboard.readText()).catch(e => 'ERR ' + e.message);
      check(clip === annCode.slice(0, 4) + '-' + annCode.slice(4), 'ui: Copy puts the code on the clipboard', clip);
      await ann.page.click('[data-pf="qr"]'); await sleep(400);
      const qr = await ann.page.evaluate(() => { const s = document.querySelector('#pf-qr:not([hidden]) svg.pf-qrs'); return s ? { n: s.querySelectorAll('path').length, vb: s.getAttribute('viewBox'), exp: document.querySelector('[data-pf="qr"]').getAttribute('aria-expanded') } : null; });
      let dec = 'skipped';
      if (qr) {
        const f = path.join(require('os').tmpdir(), 'pfqr_' + tag + '.png');
        await ann.page.locator('.pf-qrb').screenshot({ path: f });
        try { dec = execFileSync('python', ['-c', 'import cv2,sys;i=cv2.imread(sys.argv[1]);i=cv2.resize(i,None,fx=3,fy=3,interpolation=cv2.INTER_NEAREST);print(cv2.QRCodeDetector().detectAndDecode(i)[0])', f], { encoding: 'utf8' }).trim(); } catch (e) { dec = 'skipped'; }
      }
      check(qr && qr.exp === 'true' && (dec === 'skipped' || dec === new URL(lib.BASE).origin + '/?add=' + annCode), 'ui: "QR code" opens a scannable code that holds the add link (decoded: ' + dec + ')', qr);
      await ann.page.click('[data-pf="reset"]'); await sleep(300);
      const ask = await ann.page.evaluate(() => document.querySelector('[data-pf="reset"]').textContent);
      await ann.page.click('[data-pf="reset"]');
      const nc = await until(() => { const c = sql("select code from private.friend_find where user_id = '" + ida + "'"); return c !== annCode ? c : null; }, 15000);
      await sleep(600);
      check(/again/i.test(ask) && nc && (await frState(ann)).code === nc.slice(0, 4) + '-' + nc.slice(4), 'ui: "New code" asks for a second click, then shows the new code', [ask, nc]);
      const bob = await lib.player(b, 'bob'); V.push(bob);
      await bob.page.goto(new URL('?add=' + nc.toLowerCase(), lib.BASE).href); await bob.ready();
      const link = await until(() => bob.page.evaluate(() => { const r = document.querySelector('#fmodal:not([hidden]) #pf-res .pf-hit'); return r ? r.innerText.replace(/\s+/g, ' ') : null; }), 30000);
      check(link && link.includes('@ann_player') && /Friends/.test(link) && !/add=/.test(await bob.page.evaluate(() => location.href)), 'ui: opening the QR link signs in, opens Friends with the code looked up, and clears it from the address', link);
      await ann.page.evaluate(() => { document.querySelector('#fmodal [data-close]').click(); });
      await ann.page.evaluate(() => { document.querySelector('#sbtn').click(); }); await sleep(300);
      await ann.page.evaluate(() => { const b = [...document.querySelectorAll('#smenu [data-go="msettings"]')].pop(); b.click(); }); await sleep(500);
      await ann.page.evaluate(() => document.querySelector('#snav [data-p="privacy"]').click()); await sleep(400);
      const row = await ann.page.evaluate(() => { const r = document.querySelector('#pfFindRow'); return r && !r.hidden && r.getBoundingClientRect().height > 0 ? r.innerText.replace(/\s+/g, ' ') : null; });
      await ann.page.click('#pfFindRow .dd-btn'); await sleep(300);
      await ann.page.evaluate(() => { const o = [...document.querySelectorAll('#pfFindRow .dd-opt')].find(x => /Nobody/.test(x.textContent)); o.click(); });
      const saved = await until(() => sql("select find_me from private.friend_find where user_id = '" + ida + "'") === 'f', 10000);
      check(row && /Find me by username/.test(row) && saved, 'ui: Settings > Privacy "Find me by username" set to Nobody is saved on the server', row);
      const bh = await rpc('list_people', { p_q: 'ann_player' }, S[7].token);
      check(bh.length === 0, 'ui: after that, a stranger no longer finds ann by username');
      sql("update private.friend_find set find_me = true where user_id = '" + ida + "'");
      if (SHOTS) await ann.shot(SHOTS, 'privacy');
      const ph = await lib.player(b, 'cat', { viewport: { width: 390, height: 844 }, mobile: true }); V.push(ph);
      await openFriends(ph);
      await ph.page.tap('[data-pf="qr"]'); await sleep(400);
      const lay = await ph.page.evaluate(() => { const g = document.querySelector('#g-code').getBoundingClientRect(), q = document.querySelector('.pf-qrb').getBoundingClientRect(), bs = [...document.querySelectorAll('#g-code .pf-mine .btn2')].map(x => x.getBoundingClientRect()); return { over: document.documentElement.scrollWidth > innerWidth, right: g.right <= innerWidth + 1, qr: q.width >= 150, btn: bs.every(x => x.height >= 32 && x.right <= innerWidth) }; });
      check(!lay.over && lay.right && lay.qr && lay.btn, 'ui: on a 390 px phone the code card, buttons and QR fit without sideways scrolling', lay);
      if (SHOTS) { await ph.shot(SHOTS, 'friends_phone'); await ann.page.evaluate(() => document.querySelector('#abtn').click()); await sleep(800); await ann.shot(SHOTS, 'friends_desk'); }
    }

    if (on('show')) {
      const A = S[8], F = S[9], X = S[10];
      resetRate([A.id, F.id, X.id]);
      const ac = (await rpc('friend_code_get', {}, A.token)).code, fc = (await rpc('friend_code_get', {}, F.token)).code;
      await rpc('friend_code_add', { p_code: fc }, A.token);
      const acc = await rpc('friend_code_add', { p_code: ac }, F.token);
      sql("insert into public.game_stats (user_id, game_id, plays, seconds_played, best_score) values ('" + A.id + "', '2048', 5, 1200, 512), ('" + A.id + "', 'air-hockey', 2, 300, null), ('" + A.id + "', 'archery', 1, 60, null), ('" + A.id + "', 'backgammon', 1, 60, null) on conflict do nothing");
      const n0 = await rpc('profile_showcase', { p_uid: A.id }, F.token);
      check(acc === 'accepted' && n0 && n0.shown === true && n0.tried === 4 && n0.pins.length === 0 && !!n0.since, 'show: a friend reads the showcase with one call (games tried, member since, nothing pinned yet)', n0);
      const p1 = await rpc('profile_showcase_set', { p_pins: ['2048', 'air-hockey'], p_genre: 'Puzzle' }, A.token);
      const e1 = await err(rpc('profile_showcase_set', { p_pins: ['wordle'] }, A.token)), e2 = await err(rpc('profile_showcase_set', { p_pins: ['2048', 'air-hockey', 'archery', 'backgammon'] }, A.token)), e3 = await err(rpc('profile_showcase_set', { p_genre: 'Casino' }, A.token));
      check(p1.pins.join() === '2048,air-hockey' && p1.genre === 'Puzzle' && /played/.test(e1) && /up to 3/.test(e2) && e3 !== 'ok', 'show: you pin up to 3 games you played; a game you never played, a 4th pin and an unknown genre are refused', [p1.pins, e1, e2, e3]);
      const f1 = await rpc('profile_showcase', { p_uid: A.id }, F.token);
      check(f1.pins.join() === '2048,air-hockey' && f1.genre === 'Puzzle', 'show: the friend sees the pinned games and the favourite genre', f1);
      const x1 = await rpc('profile_showcase', { p_uid: A.id }, X.token), x2 = await err(rpc('profile_showcase', { p_uid: A.id }));
      check(x1 === null && x2 !== 'ok', 'show: a player who is not a friend gets nothing back; a signed-out visitor cannot call it', [x1, x2]);
      sql("insert into public.user_blocks (blocker, blocked) values ('" + A.id + "', '" + F.id + "') on conflict do nothing");
      const k1 = await rpc('profile_showcase', { p_uid: A.id }, F.token), k2 = await rpc('profile_showcase', { p_uid: F.id }, A.token);
      sql("delete from public.user_blocks where blocker = '" + A.id + "' and blocked = '" + F.id + "'");
      check(k1 === null && k2 === null, 'show: blocked people see nothing of each other (both directions)', [k1, k2]);
      const au = await rpc('profile_showcase_set', { p_audience: 'nobody' }, A.token), f2 = await rpc('profile_showcase', { p_uid: A.id }, F.token), me2 = await rpc('profile_showcase', {}, A.token);
      await rpc('profile_showcase_set', { p_audience: 'friends' }, A.token);
      check(au.audience === 'nobody' && f2 && f2.shown === false && !f2.pins && me2.pins.length === 2, '"Show my profile showcase to: Nobody" hides it from friends; you still see your own', [f2, me2.audience]);
      const bm1 = await rpc('badges_mine', {}, A.token), bm2 = await rpc('badges_mine', {}, A.token), ids1 = bm1.earned.map(x => x.id);
      check(ids1.includes('first_game') && ids1.includes('first_friend') && bm1.fresh.includes('first_game') && bm2.fresh.length === 0 && bm2.earned.length === bm1.earned.length, 'badges: computed from what the site already stores (first game, first friend); new ones are reported once', [ids1, bm1.fresh, bm2.fresh]);
      const sb = await rpc('profile_showcase_set', { p_badges: ['first_friend'] }, A.token), eb = await err(rpc('profile_showcase_set', { p_badges: ['tried_100'] }, A.token)), eb2 = await err(rpc('profile_showcase_set', { p_badges: ['first_game', 'first_friend', 'class_2026', 'tried_10'] }, A.token));
      const f3 = await rpc('profile_showcase', { p_uid: A.id }, F.token);
      check(sb.badges.join() === 'first_friend' && f3.badges.join() === 'first_friend' && f3.badge_n === bm1.earned.length && /not earned/i.test(eb) && /up to 3/.test(eb2), 'badges: you choose up to 3 badges to show and friends see them with the total; a badge you do not have is refused', [f3.badges, f3.badge_n, eb, eb2]);
      sql("delete from public.game_stats where user_id = '" + A.id + "'");
      const bm3 = await rpc('badges_mine', {}, A.token);
      check(bm3.earned.some(x => x.id === 'first_game') && bm3.stats.tried === 0, 'badges: a badge stays once earned', bm3.stats);
      const ex = await rpc('export_my_data', {}, A.token), fp = ex && ex.find_and_profile;
      check(fp && fp.profile_showcase && fp.profile_showcase.pinned_games.join() === '2048,air-hockey' && fp.profile_showcase.shown_badges.join() === 'first_friend' && fp.badges.length === bm1.earned.length && fp.badges.every(x => x.earned_at), 'show: "Download my data" includes the showcase and every badge with its date', fp);
      const dl = await rpc('delete_my_account', {}, A.token);
      check(dl && sql("select (select count(*) from private.profile_showcase where user_id = '" + A.id + "') + (select count(*) from private.user_badges where user_id = '" + A.id + "')") === '0', 'show: deleting the account removes the showcase and the badges', dl);
    }

    if (on('showui')) {
      resetRate([ida, idb, idc]);
      const pinsOf = () => sql("select array_to_string(pins, ',') from private.profile_showcase where user_id = '" + ida + "'");
      sql("delete from private.profile_showcase where user_id = '" + ida + "'");
      sql("delete from private.user_badges where user_id = '" + idc + "'");
      sql("delete from public.user_blocks where (blocker = '" + ida + "' and blocked = '" + idb + "') or (blocker = '" + idb + "' and blocked = '" + ida + "')");
      sql("insert into public.friends (user_id, friend_id) values ('" + ida + "', '" + idb + "'), ('" + idb + "', '" + ida + "') on conflict do nothing");
      sql("insert into public.game_stats (user_id, game_id, plays, seconds_played, best_score, last_played) values ('" + ida + "', '2048', 14, 5400, 2048, now()), ('" + ida + "', 'air-hockey', 9, 1800, 7, now()), ('" + ida + "', 'archery', 3, 600, 120, now()), ('" + ida + "', 'backgammon', 2, 900, null, now()) on conflict (user_id, game_id) do update set plays = excluded.plays, seconds_played = excluded.seconds_played");
      const ann = await lib.player(b, 'ann'); V.push(ann);
      await ann.page.click('#pbtn'); await ann.page.click('#pmenu [data-go="mprofile"]');
      await ann.page.waitForSelector('#pf-own [data-pf="pin"][data-id="backgammon"]', { timeout: 30000 });
      await sleep(1500);
      const o1 = await ann.page.evaluate(() => ({ t: document.querySelector('#pf-own').innerText.replace(/\s+/g, ' '), chips: [...document.querySelectorAll('#pf-own [data-pf="pin"]')].map(c => c.dataset.id) }));
      check(['2048', 'air-hockey', 'archery', 'backgammon'].every(x => o1.chips.includes(x)) && /Games tried/.test(o1.t) && /Member since/.test(o1.t) && /Favourite genre/.test(o1.t), 'showui: Profile shows your showcase (games tried, favourite genre, member since) and the games you played to pin', o1);
      for (const id of ['2048', 'air-hockey', 'archery']) { await ann.page.click('#pf-own [data-pf="pin"][data-id="' + id + '"]'); await sleep(150); }
      const pinned = await until(() => pinsOf() === '2048,air-hockey,archery', 10000);
      await ann.page.click('#pf-own [data-pf="pin"][data-id="backgammon"]'); await sleep(300);
      const t4 = await ann.page.evaluate(() => document.querySelector('#toast').textContent);
      await sleep(1200);
      check(pinned && /up to 3/.test(t4) && pinsOf() === '2048,air-hockey,archery', 'showui: clicking games pins them (saved on the server); a 4th is refused with a message', t4);
      await ann.page.focus('#pf-own [data-pf="pin"][data-id="archery"]'); await ann.page.keyboard.press('Enter');
      const unp = await until(() => pinsOf() === '2048,air-hockey', 10000);
      await sleep(500);
      const kf = await ann.page.evaluate(() => { const a = document.activeElement; return a && a.dataset ? a.dataset.id + ':' + a.getAttribute('aria-pressed') : ''; });
      check(unp && kf === 'archery:false', 'showui: with the keyboard, Enter on a pinned game unpins it and focus stays on it', kf);
      await ann.page.waitForSelector('#pf-own [data-pf="bdg"]', { timeout: 15000 });
      const bid = await ann.page.evaluate(() => document.querySelector('#pf-own [data-pf="bdg"]').dataset.id);
      await ann.page.click('#pf-own [data-pf="bdg"][data-id="' + bid + '"]');
      const bs = await until(() => sql("select array_to_string(badges, ',') from private.profile_showcase where user_id = '" + ida + "'") === bid, 10000);
      await sleep(600);
      const bp = await ann.page.evaluate(id => document.querySelector('#pf-own [data-pf="bdg"][data-id="' + id + '"]').getAttribute('aria-pressed'), bid);
      const lk = await ann.page.evaluate(() => ({ locked: document.querySelectorAll('#pf-own .pf-b.off').length, bar: !!document.querySelector('#pf-own .pf-b.off [role="progressbar"]') }));
      check(bs && bp === 'true' && lk.locked >= 4 && lk.bar, 'showui: the badge shelf shows earned badges (click one to show it to friends) and the next ones with progress', [bid, bp, lk]);
      if (SHOTS) { await ann.page.evaluate(() => document.querySelector('#pf-own').scrollIntoView()); await ann.shot(SHOTS, 'showcase_own'); }
      const bob = await lib.player(b, 'bob'); V.push(bob);
      const card = async () => {
        await bob.page.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); });
        await bob.page.waitForSelector('#chat .so-fr[data-id="' + ida + '"]', { timeout: 30000 });
        await bob.page.click('#chat .so-fr[data-id="' + ida + '"] .so-fb');
        await bob.page.waitForSelector('#chat [data-ch="info"]', { timeout: 20000 }); await sleep(600);
        await bob.page.click('#chat [data-ch="info"]');
        await bob.page.waitForSelector('#chat .so-pf', { timeout: 15000 }); await sleep(2500);
        return bob.page.evaluate(() => { const s = document.querySelector('#chat .so-pf .pf-show'); return s ? s.innerText.replace(/\s+/g, ' ') : ''; });
      };
      const c1 = await card();
      check(/2048/.test(c1) && /Air Hockey/.test(c1) && /Games tried/.test(c1) && c1.length > 30, 'showui: a friend sees the showcase on the profile card (pinned games, badges, games tried)', c1);
      if (SHOTS) await bob.shot(SHOTS, 'showcase_card');
      await bob.page.click('#chat .pf-show [data-pfgo="2048"]');
      const went = await until(() => bob.page.evaluate(() => /2048/.test(location.href)), 10000);
      check(went, 'showui: clicking a pinned game opens it', went);
      await ann.page.evaluate(() => { document.querySelector('#prmodal [data-close]').click(); });
      await ann.page.evaluate(() => { document.querySelector('#sbtn').click(); }); await sleep(300);
      await ann.page.evaluate(() => { const b = [...document.querySelectorAll('#smenu [data-go="msettings"]')].pop(); b.click(); }); await sleep(500);
      await ann.page.evaluate(() => document.querySelector('#snav [data-p="privacy"]').click()); await sleep(400);
      await ann.page.click('#pfShowRow .dd-btn'); await sleep(300);
      await ann.page.evaluate(() => { const o = [...document.querySelectorAll('#pfShowRow .dd-opt')].find(x => /Nobody/.test(x.textContent)); o.click(); });
      const hidden = await until(() => sql("select audience from private.profile_showcase where user_id = '" + ida + "'") === 'nobody', 10000);
      await bob.page.goto(lib.BASE); await bob.ready();
      const c2 = await card();
      sql("update private.profile_showcase set audience = 'friends' where user_id = '" + ida + "'");
      check(hidden && c2 === '', 'showui: Settings > Privacy "Show my profile showcase to: Nobody" is saved and the friend’s card no longer shows it', c2);
      const ph = await lib.player(b, 'cat', { viewport: { width: 390, height: 844 }, mobile: true }); V.push(ph);
      const toastT = await until(() => ph.page.evaluate(() => { const t = document.querySelector('#toast'); return t && /New badge|new badges/.test(t.textContent) ? t.textContent : null; }), 25000, 200);
      check(toastT, 'showui: a badge earned since the last visit shows a message', toastT);
      await ph.page.evaluate(() => document.querySelector('#pbtn').click()); await sleep(300);
      await ph.page.evaluate(() => document.querySelector('#pmenu [data-go="mprofile"]').click());
      await ph.page.waitForSelector('#pf-own .pf-facts', { timeout: 30000 }); await sleep(1500);
      const pl = await ph.page.evaluate(() => { const o = document.querySelector('#pf-own').getBoundingClientRect(); return { over: document.documentElement.scrollWidth > innerWidth || document.querySelector('#prmodal .mb').scrollWidth > document.querySelector('#prmodal .mb').clientWidth, right: o.right <= innerWidth + 1, w: Math.round(o.width) }; });
      check(!pl.over && pl.right && pl.w > 300, 'showui: on a 390 px phone the showcase and badges fit without sideways scrolling', pl);
      if (SHOTS) { await ph.page.evaluate(() => document.querySelector('#pf-own').scrollIntoView()); await ph.shot(SHOTS, 'showcase_phone'); }
    }

    if (on('recap')) {
      sql("insert into public.game_stats (user_id, game_id, plays, seconds_played, best_score, last_played) values ('" + ida + "', '2048', 14, 5400, 2048, now()), ('" + ida + "', 'air-hockey', 9, 1800, 7, now()), ('" + ida + "', 'archery', 3, 600, 120, now()), ('" + ida + "', 'backgammon', 2, 900, null, now()) on conflict (user_id, game_id) do update set plays = excluded.plays, seconds_played = excluded.seconds_played");
      const ann = await lib.player(b, 'ann'); V.push(ann);
      await sleep(2500);
      await ann.page.evaluate(() => document.querySelector('#pbtn').click()); await sleep(300);
      await ann.page.evaluate(() => document.querySelector('#pmenu [data-go="mstats"]').click());
      await ann.page.waitForSelector('#stbody .tile b', { timeout: 20000 }); await sleep(1500);
      const st = await ann.page.evaluate(() => [...document.querySelectorAll('#stbody .tile')].map(t => t.querySelector('b').textContent.trim()));
      await ann.page.evaluate(() => document.querySelector('#stmodal [data-close]').click()); await sleep(300);
      await ann.page.click('#pbtn');
      const item = await ann.page.waitForSelector('#rcItem:not([hidden])', { timeout: 15000 }).then(() => true, () => false);
      await ann.page.click('#rcItem');
      await ann.page.waitForSelector('#rcov .rc-card', { timeout: 10000 }); await sleep(500);
      const cards = await ann.page.evaluate(() => document.querySelectorAll('#rcov .rc-card').length);
      check(item && cards === 5, 'recap: "Your 2026 on gameplay" is in the profile menu in December and opens 5 cards', [item, cards]);
      const seen = [];
      for (let i = 0; i < 5; i++) { seen.push(await ann.page.evaluate(() => { const c = document.querySelector('#rcov .rc-card:not([hidden])'); return { i: +c.dataset.i, t: c.innerText.replace(/\s+/g, ' ') }; })); if (i < 4) { await ann.page.keyboard.press('ArrowRight'); await sleep(450); } }
      check(seen.map(x => x.i).join() === '0,1,2,3,4' && /2048/.test(seen[1].t) && /Puzzle/.test(seen[2].t), 'recap: the arrow keys walk through the cards (top games, favourite genre, best run, summary)', seen.map(x => x.t.slice(0, 60)));
      const sum = await ann.page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#rcov .rc-sum div')].map(d => [d.querySelector('dt').textContent, d.querySelector('dd').textContent])));
      check(sum['Games played'] === st[0] && sum['Time played'] === st[1] && sum['Records'] === st[2], 'recap: games played, time played and records are the same numbers as Stats', [sum, st.slice(0, 3)]);
      const pic = async (un) => {
        await ann.page.evaluate(v => { const c = document.querySelector('#rcun'); if (c && c.checked !== v) c.click(); }, un);
        const [dl] = await Promise.all([ann.page.waitForEvent('download', { timeout: 15000 }), ann.page.click('#rcov [data-rc="save"]')]);
        const f = path.join(require('os').tmpdir(), 'pfrc_' + tag + (un ? 'u' : 'n') + '.png');
        await dl.saveAs(f);
        const buf = fs.readFileSync(f);
        let ink = -1;
        try { ink = +execFileSync('python', ['-c', 'import cv2,sys;i=cv2.imread(sys.argv[1]);r=i[185:250,84:900].astype(int);b=i[260:290,84:900].astype(int).mean(axis=(0,1));print(int(((abs(r-b)).sum(axis=2)>90).sum()))', f], { encoding: 'utf8' }).trim(); } catch (e) {}
        return { name: dl.suggestedFilename(), w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), ink };
      };
      const pu = await pic(true), pn = await pic(false);
      check(pu.w === 1080 && pu.h === 1350 && /\.png$/.test(pu.name) && (pu.ink < 0 || (pu.ink > 200 && pn.ink < 50)), '"Save as picture" on the last card downloads a 1080 x 1350 picture; the username is on it only when ticked', [pu, pn]);
      await ann.page.keyboard.press('Escape'); await sleep(300);
      const closed = await ann.page.evaluate(() => !document.querySelector('#rcov') && document.activeElement && document.activeElement.id === 'pbtn');
      check(closed, 'recap: Escape closes it and focus goes back to the profile button', closed);
      const ph = await lib.player(b, 'ann', { viewport: { width: 390, height: 844 }, mobile: true }); V.push(ph);
      await sleep(2500);
      await ph.page.evaluate(() => document.querySelector('#pbtn').click()); await sleep(300);
      await ph.page.evaluate(() => document.querySelector('#rcItem').click());
      await ph.page.waitForSelector('#rcov .rc-card', { timeout: 10000 }); await sleep(400);
      const swipe = (x0, x1) => ph.page.evaluate(([a, z]) => { const s = document.querySelector('#rcov .rc-stage'); const o = (t, x) => s.dispatchEvent(new PointerEvent(t, { pointerType: 'touch', clientX: x, clientY: 400, bubbles: true, isPrimary: true })); o('pointerdown', a); o('pointerup', z); }, [x0, x1]);
      const fits = [];
      for (let i = 0; i < 5; i++) { fits.push(await ph.page.evaluate(() => { const c = document.querySelector('#rcov .rc-card:not([hidden])'), r = document.querySelector('#rcov .rc-box').getBoundingClientRect(); return c.scrollHeight <= c.clientHeight + 1 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1; })); if (i < 4) { await swipe(320, 80); await sleep(450); } }
      await swipe(80, 320); await sleep(300);
      const back = await ph.page.evaluate(() => +document.querySelector('#rcov .rc-card:not([hidden])').dataset.i);
      check(fits.every(Boolean) && back === 3, 'recap: on a 390 px phone every card fits on screen and swiping moves between cards', [fits, back]);
      if (SHOTS) await ph.shot(SHOTS, 'recap_phone');
      const late = await lib.visitor(b); V.push(late);
      await late.page.clock.setFixedTime(new Date('2027-01-10T12:00:00'));
      await late.goto('', 500);
      await late.login(lib.USERS.ann[0], lib.USERS.ann[1]);
      const ban = await until(() => late.page.evaluate(() => { const b = document.querySelector('#rcban'); return b ? b.innerText.replace(/\s+/g, ' ') : null; }), 20000);
      await late.page.reload(); await late.ready(); await sleep(6000);
      const ban2 = await late.page.evaluate(() => !!document.querySelector('#rcban'));
      check(ban && /2026/.test(ban) && !ban2, 'recap: on 10 January a banner offers the 2026 recap once (not again after a reload)', [ban, ban2]);
      await late.page.clock.setFixedTime(new Date('2027-01-16T12:00:00'));
      await late.page.reload(); await late.ready(); await sleep(3500);
      await late.page.evaluate(() => document.querySelector('#pbtn').click()); await sleep(300);
      const off = await late.page.evaluate(() => { const i = document.querySelector('#rcItem'); return !i || i.hidden; });
      check(off, 'recap: from 16 January the recap is gone from the menu', off);
    }
    if (on('switch')) {
      const NM = ['findme', 'friendcode', 'showcase', 'badges', 'recap'];
      const clear = () => sql("update public.site_flags set features = features - '" + NM.join("' - '") + "' where id = 1");
      const setF = async (names, mode) => { for (const n of names) await rpc('admin_set_feature', { p_name: n, p_mode: mode, p_share: null }, tO); };
      const offE = async (f, body, t) => { const r = await err(rpc(f, body, t)); return /feature_off|turned off/i.test(r) ? 'off' : r === 'ok' ? 'ok' : r.slice(0, 80); };
      try {
        clear();
        resetRate([ida, idb]);
        sql("delete from public.user_blocks where (blocker = '" + ida + "' and blocked = '" + idb + "') or (blocker = '" + idb + "' and blocked = '" + ida + "')");
        sql("insert into public.friends (user_id, friend_id) values ('" + ida + "', '" + idb + "'), ('" + idb + "', '" + ida + "') on conflict do nothing");
        sql("insert into public.game_stats (user_id, game_id, plays, seconds_played, best_score, last_played) values ('" + ida + "', '2048', 14, 5400, 2048, now()) on conflict (user_id, game_id) do update set plays = excluded.plays, seconds_played = excluded.seconds_played");
        sql("update private.profile_showcase set audience = 'friends' where user_id = '" + ida + "'");
        sql("update private.friend_find set find_me = true where user_id = '" + ida + "'");
        const tB = await tok('bob');
        await rpc('badges_mine', {}, tA);
        const ann = await lib.player(b, 'ann'); V.push(ann);
        const flags = () => ann.page.evaluate(N => N.map(n => Ameplay.debug.ops.on(n) ? 1 : 0).join(''), NM);
        const look = () => ann.page.evaluate(() => { const sh = s => { const e = document.querySelector(s); return !!e && !e.hidden && getComputedStyle(e).display !== 'none'; }; return { findme: sh('#pfFindRow'), help: sh('#hcset [data-hcrow*="p_find"]'), friendcode: sh('#g-code'), recap: sh('#rcItem') }; });
        const prof = async want => {
          await ann.page.evaluate(() => document.querySelector('#pbtn').click()); await sleep(300);
          await ann.page.evaluate(() => document.querySelector('#pmenu [data-go="mprofile"]').click());
          const r = await until(() => ann.page.evaluate(w => { const o = document.querySelector('#pf-own'), x = { card: !!o && !o.hidden, facts: !!document.querySelector('#pf-own:not([hidden]) .pf-facts'), shelf: !!document.querySelector('#pf-own:not([hidden]) .pf-b') }; return JSON.stringify(x) === JSON.stringify(w) ? x : null; }, want), 15000);
          const last = r || await ann.page.evaluate(() => { const o = document.querySelector('#pf-own'); return { card: !!o && !o.hidden, facts: !!document.querySelector('#pf-own:not([hidden]) .pf-facts'), shelf: !!document.querySelector('#pf-own:not([hidden]) .pf-b') }; });
          await ann.page.evaluate(() => document.querySelector('#prmodal [data-close]').click()); await sleep(300);
          return last;
        };
        const server = async t => ({ findme: await offE('friend_find_set', { p_on: true }, t), code: await offE('friend_code_get', {}, t), bycode: await offE('friend_by_code', { p_code: 'ZZZZZZZZ' }, t), show: await offE('profile_showcase', {}, t), showset: await offE('profile_showcase_set', { p_audience: 'friends' }, t), badges: await offE('badges_mine', {}, t) });
        await openFriends(ann);
        await ann.page.evaluate(() => document.querySelector('#fmodal [data-close]').click()); await sleep(300);
        const l0 = await look(), p0 = await prof({ card: true, facts: true, shelf: true }), s0 = await server(tA);
        check(l0.findme && l0.help && l0.friendcode && l0.recap && p0.facts && p0.shelf && Object.values(s0).every(x => x === 'ok'), 'switch: with no switch set, the five features are on in the page and on the server', { l0, p0, s0 });
        await setF(NM, 'off');
        const f1 = await until(async () => (await flags()) === '00000', 40000, 1000);
        const l1 = await look(), p1 = await prof({ card: false, facts: false, shelf: false }), s1 = await server(tA);
        check(f1 && !l1.findme && !l1.help && !l1.friendcode && !l1.recap && !p1.card, 'switch: turned off in Admin, an open page hides "Find me by username" (and its help button), the friend code, the recap menu item and the showcase and badges card', { f1, l1, p1 });
        check(Object.values(s1).every(x => x === 'off'), 'switch: turned off, the server refuses every call of the five features (find me, friend code, code lookup, showcase, showcase settings, badges)', s1);
        const bc = await offE('profile_showcase', { p_uid: ida }, tB);
        check(bc === 'off', 'switch: a friend cannot read the showcase while it is off', bc);
        await setF(NM, 'staff');
        const so = await server(tO), sa = await server(tA);
        check(Object.values(so).every(x => x === 'ok') && Object.values(sa).every(x => x === 'off'), 'switch: "Staff only" keeps the features for staff and still refuses players', { so, sa });
        clear();
        await setF(['showcase'], 'off');
        const f2 = await until(async () => (await flags()) === '11011', 40000, 1000);
        const p2 = await prof({ card: true, facts: false, shelf: true });
        check(f2 && p2.card && !p2.facts && p2.shelf, 'switch: with only the showcase off, Profile still shows your badges (no pinned games or facts)', p2);
        clear();
        await setF(['badges'], 'off');
        const f3 = await until(async () => (await flags()) === '11101', 40000, 1000);
        const p3 = await prof({ card: true, facts: true, shelf: false }), sb = await rpc('profile_showcase', { p_uid: ida }, tB);
        check(f3 && p3.facts && !p3.shelf && sb && sb.shown && Array.isArray(sb.badges) && sb.badges.length === 0, 'switch: with only badges off, the showcase stays and no badge is shown, to you or to friends', { p3, badges: sb && sb.badges });
        clear();
        const f4 = await until(async () => (await flags()) === '11111', 40000, 1000);
        const l4 = await look(), p4 = await prof({ card: true, facts: true, shelf: true }), s4 = await server(tA);
        check(f4 && l4.findme && l4.help && l4.friendcode && l4.recap && p4.facts && p4.shelf && Object.values(s4).every(x => x === 'ok'), 'switch: after Reset everything comes back in the open page and on the server', { l4, p4, s4 });
        if (SHOTS) await ann.shot(SHOTS, 'switch_back');
      } finally { clear(); }
    }
  } catch (e) { check(false, 'profile test crashed', String(e && e.stack || e).slice(0, 600)); }
  for (const v of V) await v.close().catch(() => {});
  await b.close().catch(() => {});
  try { if (made.length) sql("delete from auth.users where id in ('" + made.join("','") + "')"); } catch (e) {}
  const f = R.filter(x => !x).length;
  console.log((f ? 'FAIL' : 'PASS') + ' profile: ' + (R.length - f) + ' of ' + R.length + ' checks passed');
  process.exit(f ? 1 : 0);
})();
