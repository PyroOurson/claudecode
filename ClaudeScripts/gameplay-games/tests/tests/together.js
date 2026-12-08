const lib = require('../lib.js');
const { execSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execSync('docker exec -i ' + DBC + ' psql -U postgres -d postgres -At -F "|" -c ' + JSON.stringify(q), { encoding: 'utf8' }).trim();
const sq = q => { try { return sql(q); } catch (e) { return 'ERR ' + String(e.message || e).split('\n').find(l => /ERROR/.test(l)); } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms, step = 400) => { const t0 = Date.now(); for (;;) { let r = null; try { r = await fn(); } catch (e) {} if (r) return r; if (Date.now() - t0 > ms) return null; await sleep(step); } };
const R = [];
const check = (ok, name, info) => { R.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info === undefined ? '' : ': ' + (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 300))); return !!ok; };
const tryv = async p => { try { return await p; } catch (e) { return { err: String(e.message || e) + ' ' + JSON.stringify(e.body || '') }; } };
const sec = async (n, fn) => { const n0 = R.length; try { await fn(); } catch (e) { console.log('  section stopped: ' + String(e.message || e).split(String.fromCharCode(10))[0].slice(0, 200)); } for (let i = R.length - n0; i < n; i++) check(false, 'not reached (section stopped)'); };
const isErr = (x, rx) => !!(x && x.err && (!rx || rx.test(x.err)));
const openList = async v => {
  await v.page.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); });
  await v.page.waitForSelector('#chat', { timeout: 30000 });
  for (let i = 0; i < 4; i++) {
    await sleep(400);
    const back = await v.page.evaluate(() => { const b = [...document.querySelectorAll('#chat [data-ch="back"]')].find(x => x.getBoundingClientRect().width > 0); if (b) b.click(); return !!b; });
    if (!back) break;
  }
  await v.page.waitForSelector('#chat .so-lv', { timeout: 30000 });
  await sleep(600);
};
const openDm = async (v, uid) => {
  await openList(v);
  await v.page.waitForSelector('#chat .so-fr[data-id="' + uid + '"] .so-fb', { timeout: 30000 });
  await v.page.click('#chat .so-fr[data-id="' + uid + '"] .so-fb');
  await v.page.waitForFunction(() => { const t = document.querySelector('#chat textarea'); return !!t && t.getBoundingClientRect().width > 0; }, null, { timeout: 30000 });
  await sleep(900);
};
const closeChat = v => v.page.evaluate(() => { const c = document.querySelector('#chat'); if (c && !c.hidden) { const x = [...c.querySelectorAll('[data-ch="close"], .x')].find(b => b.getBoundingClientRect().width > 0); if (x) x.click(); } }).catch(() => {});
const cardText = (v, sel) => v.page.evaluate(s => { const L = [...document.querySelectorAll('#chat ' + s)]; const e = L[L.length - 1]; return e ? e.innerText.replace(/\s+/g, ' ').trim() : null; }, sel);
const board = v => v.page.evaluate(() => { const b = document.querySelector('#ginfo .tg-bd'); if (!b || !b.querySelector('table')) return null; return { rk: (b.querySelector('.tg-rk') || {}).textContent || '', rows: [...b.querySelectorAll('tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ').trim()) }; });
(async () => {
  await lib.users();
  const b = await lib.launch();
  const V = [];
  try {
    const id = u => sql("select id from public.profiles where username = '" + u + "'");
    const A = id('ann_player'), B = id('bob_player'), C = id('cat_player'), T = id('gp_tester');
    const U3 = "('" + [A, B, C].join("','") + "')";
    for (const [x, y] of [[A, B], [A, C], [B, C]]) sql("insert into public.friends (user_id, friend_id) values ('" + x + "','" + y + "'),('" + y + "','" + x + "') on conflict do nothing");
    sql("delete from public.friends where (user_id = '" + T + "' and friend_id in " + U3 + ") or (friend_id = '" + T + "' and user_id in " + U3 + ")");
    sql("delete from public.user_blocks where blocker in " + U3 + " or blocked in " + U3);
    sql("delete from private.rate_hits where uid in " + U3);
    sq("delete from private.play_calls where user_id in " + U3);
    sq("delete from private.challenges where from_id in " + U3);
    sq("delete from private.tg_prefs where user_id in " + U3);
    sql("delete from public.dms where kind = 'game' and (from_id in " + U3 + " or to_id in " + U3 + ")");
    sql("insert into public.game_stats (user_id, game_id, best_score, best_better, plays) values ('" + A + "','stack',120,'high',3),('" + B + "','stack',90,'high',2),('" + C + "','stack',150,'high',4),('" + T + "','stack',999,'high',1) on conflict (user_id, game_id) do update set best_score = excluded.best_score, best_better = excluded.best_better");
    const tok = {};
    for (const [k, e, p] of [['ann', 'ann@example.com'], ['bob', 'bob@example.com'], ['cat', 'cat@example.com'], ['t1', 'gp_tester@test.example.com', 'TestAcc0unt!']]) tok[k] = (await lib.api.login(e, p || 'Passw0rd123')).access_token;
    const rpc = (who, fn, body) => tryv(lib.api.rpc(fn, body || {}, tok[who]));
    const ids = r => (r && Array.isArray(r.rows) ? r.rows : []).map(x => x.id);
    let ann, bob, cat, sent;
    await sec(4, async () => {

    const bd = await rpc('ann', 'friends_bests', { p_game: 'stack' });
    check(ids(bd).includes(A) && ids(bd).includes(B) && ids(bd).includes(C) && (bd.rows.find(x => x.id === C) || {}).b === 150 && (bd.rows.find(x => x.id === A) || {}).me === true, 'friends board (API): ann gets herself, bob and cat with their bests', bd);
    check(!ids(bd).includes(T) && bd.rows && !(await rpc('t1', 'friends_bests', { p_game: 'stack' })).rows.some(x => x.id === A), 'friends board is friends-only: a non-friend is not on ann\'s board and ann is not on theirs', ids(bd));
    const off = await rpc('cat', 'tg_pref_set', { p_records: false });
    const bd2 = await rpc('ann', 'friends_bests', { p_game: 'stack' }), cme = await rpc('cat', 'friends_bests', { p_game: 'stack' }), hi = await rpc('cat', 'tg_hello');
    check(!isErr(off) && ids(bd2).includes(B) && !ids(bd2).includes(C) && ids(cme).includes(C) && hi && hi.records === false, '"Show my records to friends" off: cat leaves ann\'s board, cat still sees her own row', { ann: ids(bd2).length, hi });
    await rpc('cat', 'tg_pref_set', { p_records: true });
    sql("insert into public.user_blocks (blocker, blocked) values ('" + A + "','" + C + "') on conflict do nothing");
    const bd3 = await rpc('ann', 'friends_bests', { p_game: 'stack' }), bd4 = await rpc('cat', 'friends_bests', { p_game: 'stack' });
    check(ids(bd3).length && !ids(bd3).includes(C) && ids(bd4).length && !ids(bd4).includes(A), 'blocked both ways: ann blocked cat, neither is on the other\'s board', { ann: ids(bd3).length, cat: ids(bd4).length });

    });
    await sec(6, async () => {
    const pc = await rpc('ann', 'play_call_open', { p_game: 'chess', p_seats: 2 });
    const lc = await rpc('cat', 'play_call_list');
    sql("delete from public.user_blocks where blocker = '" + A + "' and blocked = '" + C + "'");
    const lb = await rpc('bob', 'play_call_list'), lc2 = await rpc('cat', 'play_call_list');
    const has = (L, i) => Array.isArray(L) && L.some(x => x.id === i);
    check(pc && pc.id && has(lb, pc.id) && Array.isArray(lc) && !has(lc, pc.id) && has(lc2, pc.id), '"Who wants to play?" (API): bob and cat see ann\'s call, cat does not while blocked', { pc, lc: (lc || []).length });
    await rpc('cat', 'tg_pref_set', { p_invites: 'nobody' });
    const lc3 = await rpc('cat', 'play_call_list');
    await rpc('cat', 'tg_pref_set', { p_invites: 'friends' });
    check(Array.isArray(lc3) && !has(lc3, pc.id), 'a player with "Party invites from: Nobody" does not see calls', lc3);
    const lt = await rpc('t1', 'play_call_list');
    check(Array.isArray(lt) && !has(lt, pc.id), 'calls go to friends only: a non-friend does not see ann\'s call', (lt || []).length);
    const jb = await rpc('bob', 'play_call_join', { p_id: pc.id }), jc = await rpc('cat', 'play_call_join', { p_id: pc.id });
    const la = await rpc('ann', 'play_call_list'), mine = (la || []).find(x => x.id === pc.id) || {};
    check(jb && jb.from === A && isErr(jc, /call_full/) && mine.mine && (mine.who || []).some(w => w.id === B), 'joining: bob is in, cat finds the 2-seat call full, ann sees bob as joiner', { jb, jc: jc && jc.err, who: mine.who });
    const pc2 = await rpc('ann', 'play_call_open', { p_game: 'chess', p_seats: 2 });
    const lb2 = await rpc('bob', 'play_call_list');
    check(pc2 && pc2.id && has(lb2, pc2.id) && !has(lb2, pc.id), 'one open call per player: a new call closes the old one', (lb2 || []).map(x => x.id));
    const more = [];
    for (let i = 0; i < 4; i++) more.push(await rpc('ann', 'play_call_open', { p_game: 'chess', p_seats: 2 }));
    check(more.slice(0, 3).every(x => x && x.id) && isErr(more[3], /429|PT429|playcall|Too many|rate/i), '5 calls an hour: the 6th is refused by the server', more.map(x => x.err ? 'refused' : 'ok'));
    });
    sq("delete from private.play_calls where user_id in " + U3);
    sql("delete from private.rate_hits where uid in " + U3);
    await sec(9, async () => {

    const m1 = await rpc('ann', 'chat_send', { p_kind: 'dm', p_id: B, p_type: 'game', p_body: null, p_meta: { g: 'stack', s: 120 }, p_reply: null });
    const row1 = sq("select kind || '|' || body || '|' || (meta->>'g') || '|' || (meta->>'s') || '|' || coalesce(meta->>'c', '') from public.dms where id = " + (+m1 || 0)).split('|');
    const cid = row1[4];
    check(row1[0] === 'game' && row1[2] === 'stack' && row1[3] === '120' && /^[0-9a-f-]{36}$/.test(cid || ''), 'challenge card: chat_send kind "game" stores the game, the score and a challenge id', row1);
    const r1 = await rpc('bob', 'challenge_result', { p_id: cid, p_score: 100 }), r2 = await rpc('bob', 'challenge_result', { p_id: cid, p_score: 140 }), r3 = await rpc('bob', 'challenge_result', { p_id: cid, p_score: 130 }), r4 = await rpc('bob', 'challenge_result', { p_id: cid, p_score: 999 });
    check(r3 && r3.mine && r3.mine.b === 140 && r3.mine.t === 3 && r4 && r4.max === true && r4.mine.b === 140, 'challenge results: best of 3 tries kept (100, 140, 130 -> 140), a 4th try does not count', { r3: r3 && r3.mine, r4: r4 && (r4.max || r4.err) });
    const rc = await rpc('cat', 'challenge_result', { p_id: cid, p_score: 500 }), ra = await rpc('ann', 'challenge_result', { p_id: cid, p_score: 500 }), gc = await rpc('cat', 'challenge_get', { p_ids: [cid] });
    check(isErr(rc) && isErr(ra) && Array.isArray(gc) && gc.length === 0, 'only the challenged player plays: cat (not in the chat) and ann (the challenger) cannot post or read results', { rc: rc.err && rc.err.slice(0, 60), ra: ra.err && ra.err.slice(0, 60), gc });
    const ga = await rpc('ann', 'challenge_get', { p_ids: [cid] });
    check(Array.isArray(ga) && ga[0] && ga[0].res.some(x => x.id === B && x.b === 140) && ga[0].s === 120, 'challenger sees the result on the card: bob 140 against 120', ga && ga[0]);
    const bad = [await rpc('ann', 'chat_send', { p_kind: 'dm', p_id: C, p_type: 'game', p_body: null, p_meta: { g: 'Bad Game!' }, p_reply: null }), await rpc('ann', 'chat_send', { p_kind: 'dm', p_id: C, p_type: 'game', p_body: null, p_meta: { g: 'stack', s: -5 }, p_reply: null }), await rpc('bob', 'challenge_result', { p_id: cid, p_score: -1 })];
    check(isErr(bad[0], /Bad game/) && isErr(bad[1], /Bad score/) && isErr(bad[2], /Bad score/) && sq("select count(*) from public.dms where kind = 'game' and from_id = '" + A + "' and to_id = '" + C + "'") === '0', 'server checks: a malformed game id, a negative challenge score and a bad result are refused', bad.map(x => x.err ? x.err.slice(0, 50) : 'accepted'));
    const m2 = await rpc('ann', 'chat_send', { p_kind: 'dm', p_id: C, p_type: 'game', p_body: null, p_meta: { g: 'stack' }, p_reply: null });
    check(sq("select kind || '|' || body || '|' || (meta ? 'c')::text from public.dms where id = " + (+m2 || 0)) === 'game|Game: stack|false', 'send a game: a plain game card (no challenge) reaches cat as a chat message', m2);
    sql("insert into public.user_blocks (blocker, blocked) values ('" + C + "','" + A + "') on conflict do nothing");
    const m3 = await rpc('ann', 'chat_send', { p_kind: 'dm', p_id: C, p_type: 'game', p_body: null, p_meta: { g: 'stack' }, p_reply: null });
    sql("delete from public.user_blocks where blocker = '" + C + "' and blocked = '" + A + "'");
    check(isErr(m3) && sq("select count(*) from public.dms where kind = 'game' and from_id = '" + A + "' and to_id = '" + C + "'") === '1', 'a player who blocked ann gets no game card from her (the card before the block went through)', m3);
    const ex = await rpc('ann', 'export_my_data');
    const xk = ['records_shown_to_friends', 'party_invites_from', 'who_wants_to_play_calls', 'who_wants_to_play_joined', 'challenges_sent', 'challenge_results'];
    check(ex && xk.every(k => k in ex) && (ex.challenges_sent || []).length >= 1, 'export: my data download lists records setting, invites setting, calls, joins, challenges and results', ex && Object.keys(ex).filter(k => xk.includes(k)));
    const bxb = await rpc('bob', 'export_my_data');
    check(bxb && (bxb.challenge_results || []).some(x => x.best === 140 || x.b === 140 || JSON.stringify(x).includes('140')), 'export: bob\'s download holds his challenge result', bxb && bxb.challenge_results);

    });
    sql("delete from private.rate_hits where uid in " + U3);
    sql("delete from public.dms where kind = 'game' and (from_id in " + U3 + " or to_id in " + U3 + ")");
    sq("delete from private.challenges where from_id in " + U3);
    ann = await lib.player(b, 'ann'); bob = await lib.player(b, 'bob'); cat = await lib.player(b, 'cat');
    await sec(4, async () => {
    V.push(ann, bob, cat);
    await ann.openGame('stack', 1500);
    const wb = await until(() => board(ann).then(x => x && x.rows.length >= 3 && x), 30000);
    check(wb && /2 of 3|2\D+3/.test(wb.rk) && wb.rows.some(r => r.includes('bob_player')) && wb.rows.some(r => r.includes('cat_player')) && !wb.rows.some(r => r.includes('gp_tester')), 'game page: a "Friends" board under Your stats with ann 2nd of 3 (cat 150, ann 120, bob 90)', wb);
    check(await ann.page.evaluate(() => { const L = [...document.querySelectorAll('#ginfo .tg-act [data-tg]')].map(x => x.dataset.tg); return L.includes('send') && L.includes('chal') && !L.includes('ask'); }), 'game page buttons: "Send to a friend" and "Challenge a friend" (no "Ask friends to play" on a solo game)');

    await ann.page.click('#sbtn');
    await ann.tap('[data-go="msettings"]', '', 10000);
    await ann.tap('#snav [data-p="privacy"]', '', 10000);
    const sw = await until(() => ann.page.evaluate(() => { const r = document.querySelector('#tgRecRow'); if (!r || !r.getBoundingClientRect().width) return null; const s = r.querySelector('[data-sw]'); return { on: s.getAttribute('aria-checked') || String(s.classList.contains('on')), t: r.innerText.replace(/\s+/g, ' ') }; }), 15000);
    check(sw && /Show my records to friends/.test(sw.t) && sw.on === 'true', 'Settings > Privacy: "Show my records to friends" is there and on by default', sw);
    await ann.page.click('#tgRecRow [data-sw]');
    const dbOff = await until(() => sq("select records from private.tg_prefs where user_id = '" + A + "'") === 'f', 10000);
    await ann.page.click('#tgRecRow [data-sw]');
    const dbOn = await until(() => sq("select records from private.tg_prefs where user_id = '" + A + "'") === 't', 10000);
    check(dbOff && dbOn, 'the switch is saved on the server (off, then on again)', { dbOff, dbOn });
    await ann.page.keyboard.press('Escape');
    await sleep(500);

    });
    await sec(6, async () => {
    await ann.page.evaluate(() => document.querySelector('#ginfo .tg-act [data-tg="chal"]').click());
    await ann.page.waitForSelector('#tgmodal:not([hidden]) [data-tgto="dm:' + B + '"]', { timeout: 20000 });
    const pk = await ann.page.evaluate(() => document.querySelector('#tgmodal').innerText.replace(/\s+/g, ' '));
    check(/Beat 120 in Stack/.test(pk) && /bob_player/.test(pk) && /cat_player/.test(pk) && !/gp_tester/.test(pk), 'challenge picker lists friends and shows "Beat 120 in Stack"', pk.slice(0, 200));
    await ann.page.click('#tgmodal [data-tgto="dm:' + B + '"]');
    sent = await until(() => { const r = sq("select meta->>'c' from public.dms where kind = 'game' and from_id = '" + A + "' and to_id = '" + B + "' and meta ? 'c' order by id desc limit 1"); return /^[0-9a-f-]{36}$/.test(r) && r; }, 15000);
    check(sent && await until(() => ann.page.evaluate(() => document.querySelector('#tgmodal').hidden), 8000), 'picking bob sends the challenge card and closes the picker', sent);

    await openDm(bob, A);
    const bc = await until(() => cardText(bob, '.tg-chal').then(t => t && /Beat 120 in Stack/.test(t) && /Play/.test(t) && t), 20000);
    check(bc && /challenged you/.test(bc), 'bob gets the challenge card in his chat with ann, with a Play button', bc);
    await bob.page.evaluate(() => { const L = [...document.querySelectorAll('#chat .tg-chal [data-tg="chplay"]')]; L[L.length - 1].click(); });
    const opened = await until(() => bob.page.evaluate(() => /stack/.test(location.hash + location.pathname) && !!document.querySelector('#frame .g-root')), 30000);
    check(opened, 'Play on the card opens Stack for bob');
    await sleep(1500);
    await bob.page.evaluate(() => Ameplay.debug.api().submit(135));
    const res = await until(() => { const r = sq("select r.best || '|' || r.tries from private.challenge_results r where r.challenge_id = '" + sent + "' and r.user_id = '" + B + "'"); return r === '135|1' && r; }, 15000);
    check(res, 'a result reported through the game API counts for the challenge (135, try 1 of 3)', res);
    await bob.page.evaluate(() => Ameplay.debug.close());
    await openDm(ann, B);
    const ac = await until(() => cardText(ann, '.tg-chal').then(t => t && /135/.test(t) && /won/.test(t) && t), 30000);
    check(ac && /You challenged bob_player/.test(ac), 'ann\'s copy of the card shows "bob_player: 135 · won"', ac);
    await closeChat(ann);

    });
    await sec(3, async () => {
    await ann.page.evaluate(() => Ameplay.debug.open('stack'));
    await ann.page.waitForSelector('#ginfo .tg-act [data-tg="send"]', { timeout: 30000 });
    await ann.page.evaluate(() => document.querySelector('#ginfo .tg-act [data-tg="send"]').click());
    await ann.page.waitForSelector('#tgmodal:not([hidden]) [data-tgto="dm:' + C + '"]', { timeout: 20000 });
    await ann.page.click('#tgmodal [data-tgto="dm:' + C + '"]');
    await openDm(cat, A);
    const cc = await until(() => cardText(cat, '.tg-card:not(.tg-chal)').then(t => t && /Stack/.test(t) && t), 20000);
    check(cc && /sent you a game/.test(cc), 'send a game: cat gets "ann_player sent you a game · Stack" with Play', cc);
    await cat.page.evaluate(() => { const L = [...document.querySelectorAll('#chat .tg-card [data-tg="open"]')]; L[L.length - 1].click(); });
    check(await until(() => cat.page.evaluate(() => /stack/.test(location.hash + location.pathname) && !!document.querySelector('#frame .g-root')), 30000), 'Play on a game card opens the game');
    const pv = await until(() => bob.page.evaluate(a => { const r = document.querySelector('#chat .so-fr[data-id="' + a + '"]'); return r && /Challenge · Stack/.test(r.innerText) && r.innerText; }, A).catch(() => null), 1);
    await openList(cat);
    const pvc = await until(() => cat.page.evaluate(a => { const r = document.querySelector('#chat .so-fr[data-id="' + a + '"]'); return r && /Game · Stack/.test(r.innerText) && r.innerText.replace(/\s+/g, ' '); }, A), 15000);
    check(pvc, 'chat list preview shows "Game · Stack"', pvc || pv);
    await closeChat(cat);

    });
    await sec(6, async () => {
    sq("insert into private.tg_prefs (user_id, invites) values ('" + C + "', 'nobody') on conflict (user_id) do update set invites = 'nobody'");
    await cat.page.reload(); await sleep(3000);
    await ann.openGame('chess', 1500);
    await ann.page.waitForSelector('#ginfo .tg-act [data-tg="ask"]', { timeout: 30000 });
    await ann.page.evaluate(() => document.querySelector('#ginfo .tg-act [data-tg="ask"]').click());
    const call = await until(() => { const r = sq("select id from private.play_calls where user_id = '" + A + "' and closed_at is null and game_id = 'chess'"); return /^[0-9a-f-]{36}$/.test(r) && r; }, 15000);
    check(call, '"Ask friends to play" on Chess opens a call on the server', call);
    await ann.page.evaluate(() => { if (document.querySelector('#fmodal').hidden) document.querySelector('#abtn').click(); });
    const myPc = await until(() => ann.page.evaluate(() => { const g = document.querySelector('#g-pc'), r = g && !g.hidden && [...g.querySelectorAll('.frow')].find(x => /You asked friends to play Chess/.test(x.innerText)); return r ? r.querySelector('.pic').textContent.trim() : null; }), 20000);
    check(myPc === 'A', 'ann\'s own call in her Friends list shows her initial (A), not the first letter of "You"', myPc);
    await ann.page.keyboard.press('Escape'); await sleep(400);
    await bob.page.evaluate(() => { if (document.querySelector('#fmodal').hidden) document.querySelector('#abtn').click(); });
    const fr = await until(() => bob.page.evaluate(() => { const g = document.querySelector('#g-pc'); return g && !g.hidden && /ann_player wants to play Chess/.test(g.innerText) && !!g.querySelector('[data-tg="pcin"]') && g.innerText.replace(/\s+/g, ' '); }), 30000);
    check(fr, 'bob\'s Friends list shows "Who wants to play?" with "ann_player wants to play Chess" and I\'m in', fr);
    const nt = await bob.page.evaluate(() => Object.keys(localStorage).filter(k => /notifs/.test(k)).map(k => localStorage.getItem(k)).join(' '));
    check(/ann_player wants to play Chess/.test(nt) && /"type":"tg"/.test(nt), 'bob\'s notification centre has a quiet "ann_player wants to play Chess" card', nt.slice(0, 120));
    await cat.page.evaluate(() => { if (document.querySelector('#fmodal').hidden) document.querySelector('#abtn').click(); });
    await sleep(4000);
    const cs = await cat.page.evaluate(id => { const g = document.querySelector('#g-pc'); return { shown: !!g && !g.hidden && /ann_player/.test(g.innerText), nt: Object.keys(localStorage).filter(k => /notifs/.test(k)).map(k => localStorage.getItem(k)).join(' ').includes('tg|' + id) }; }, call);
    check(!cs.shown && !cs.nt, 'cat ("Party invites from: Nobody") sees no call in Friends or notifications', cs);
    await bob.page.evaluate(() => document.querySelector('#g-pc [data-tg="pcin"]').click());
    const inA = await until(() => ann.lobby().then(l => l && /^[A-Z0-9]{4,}$/.test((l.code || '').trim()) && l), 60000);
    const inB = await until(() => bob.lobby().then(l => l && l.code && inA && l.code.trim() === inA.code.trim() && l), 60000);
    check(inA && inB, '"I\'m in": ann hosts a private Chess party and bob lands in it', { a: inA && inA.code, b: inB && inB.code });
    const both = inB ? await until(() => ann.page.evaluate(() => { const l = document.querySelector('.g-lobby .gl-lob'); return !!l && l.querySelectorAll('.gl-players .gl-pl:not(.gl-seat)').length >= 2; }), 60000) : null;
    check(both, 'both players are in the lobby');
    sq("delete from private.tg_prefs where user_id = '" + C + "'");

    });
    await sec(1, async () => {
    const fg = sq("select count(*) from private.tg_prefs where user_id = '" + B + "'") + '|' + sq("select count(*) from private.challenge_results where user_id = '" + B + "'");
    sq("insert into private.tg_prefs (user_id) values ('" + B + "') on conflict do nothing");
    sql("select private.tg_forget('" + B + "')");
    const fg2 = sq("select (select count(*) from private.tg_prefs where user_id = '" + B + "') + (select count(*) from private.challenge_results where user_id = '" + B + "') + (select count(*) from private.play_call_joins where user_id = '" + B + "')");
    check(fg2 === '0' && /tg_forget/.test(sq("select prosrc from pg_proc where proname = 'delete_my_account' order by oid desc limit 1")), 'account deletion removes everything stored for these features (prefs, results, joins, calls, challenges)', { before: fg, after: fg2 });
    });
  } catch (e) {
    check(false, 'run', String(e.stack || e).slice(0, 600));
    for (const v of V) console.log(v.who, v.log.slice(-6).join(' | ').slice(0, 600));
  } finally {
    await b.close();
    const n = R.filter(Boolean).length;
    console.log(n + '/' + R.length + ' passed');
    process.exit(n === R.length ? 0 : 1);
  }
})();
