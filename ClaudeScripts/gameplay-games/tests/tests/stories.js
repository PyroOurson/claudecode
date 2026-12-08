process.env.EXTRA_USERS = process.env.EXTRA_USERS || '2';
const lib = require('../lib.js');
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), zlib = require('zlib');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-At', '-F', '|', '-c', q], { encoding: 'utf8' }).trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (fn, ms, step = 400) => { const t0 = Date.now(); for (;;) { let r = null; try { r = await fn(); } catch (e) { r = null; } if (r) return r; if (Date.now() - t0 > ms) return null; await sleep(step); } };
const only = (process.env.ONLY || '').split(',').filter(Boolean);
const R = [];
const check = (ok, name, info) => { R.push(!!ok); console.log((ok ? 'PASS ' : 'FAIL ') + name + (info === undefined ? '' : ': ' + (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 400))); return !!ok; };
const fails = async p => { try { await p; return null; } catch (e) { return Object.assign({ msg: String(e.message || e) }, e.body && typeof e.body === 'object' ? { code: e.body.code, details: e.body.details, hint: e.body.hint } : {}); } };
for (let i = 1; i <= 2; i++) lib.USERS['l' + i] = ['load' + i + '@example.com', 'Passw0rd123'];
const id = u => sql("select id from public.profiles where username = '" + u + "'");
const tok = {};
const login = async k => tok[k] || (tok[k] = (await lib.api.login(lib.USERS[k][0], lib.USERS[k][1])).access_token);
const rpc = async (who, fn, body) => lib.api.rpc(fn, body || {}, await login(who));
const conf = lib.api.conf();
const store = async (who, method, p, body, type) => { const h = { apikey: conf.key, Authorization: 'Bearer ' + await login(who) }; if (type) h['Content-Type'] = type; const r = await fetch(conf.url + '/storage/v1/object/' + p, { method, headers: h, body }); return r.status; };
const up = (who, name, buf) => store(who, 'POST', 'stories/' + name, buf, 'image/png');
const sign = (who, name) => store(who, 'GET', 'authenticated/stories/' + name);
const png = (w, h, k) => {
  const row = Buffer.alloc(1 + w * 3), rows = [];
  for (let y = 0; y < h; y++) { row[0] = 0; for (let x = 0; x < w; x++) { row[1 + x * 3] = (x * 255 / w) | 0; row[2 + x * 3] = (y * 255 / h) | 0; row[3 + x * 3] = k & 255; } rows.push(Buffer.from(row)); }
  const crcT = []; for (let n = 0; n < 256; n++) { let c = n; for (let j = 0; j < 8; j++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crcT[n] = c >>> 0; }
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const ch = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch('IHDR', ih), ch('IDAT', zlib.deflateSync(Buffer.concat(rows))), ch('IEND', Buffer.alloc(0))]);
};
const rnd = () => Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
const feed = async who => rpc(who, 'story_feed');
const feedIds = async (who, owner) => { const f = await feed(who); const p = (f.people || []).find(x => x.id === owner); return p ? p.stories.map(s => +s.id) : []; };
const post = (who, body, o) => rpc(who, 'story_post', Object.assign({ p_kind: 'text', p_body: body, p_bg: 0, p_font: 0 }, o || {}));
const openList = async v => {
  await v.page.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); });
  await v.page.waitForSelector('#chat', { timeout: 30000 });
  for (let i = 0; i < 4; i++) { await sleep(300); const back = await v.page.evaluate(() => { const b = [...document.querySelectorAll('#chat [data-ch="back"], #chat [data-ch="ovx"]')].find(x => x.getBoundingClientRect().width > 0); if (b) b.click(); return !!b; }); if (!back) break; }
  await v.page.waitForSelector('#chat .so-lv', { timeout: 30000 });
  await sleep(600);
};
const ringCls = (v, u) => v.page.evaluate(x => { const r = document.querySelector('#chat .sy-ring[data-u="' + x + '"]'); return r ? r.className + (r.closest('.sy-row2') ? ' in-muted-row' : '') : null; }, u);
const menuPick = async (v, text) => { await v.page.waitForSelector('.so-menu .so-mi', { timeout: 8000 }); const ok = await v.page.evaluate(t => { const b = [...document.querySelectorAll('.so-menu .so-mi')].find(x => x.innerText.trim() === t); if (!b) return [...document.querySelectorAll('.so-menu .so-mi')].map(x => x.innerText.trim()); b.click(); return true; }, text); if (ok !== true) throw new Error('menu item not found: ' + text + ' in ' + JSON.stringify(ok)); await sleep(300); };
let reset = null;
const section = async (name, fn) => {
  if (only.length && !only.some(k => name.indexOf(k) === 0)) return;
  console.log('--- ' + name);
  if (reset) reset();
  try { await fn(); } catch (e) { check(false, name + ' crashed', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
};
(async () => {
  await lib.users();
  const I = {}; for (const u of ['ann_player', 'bob_player', 'cat_player', 'adm_dan']) I[u.split('_')[0] === 'adm' ? 'dan' : u.split('_')[0]] = id(u);
  for (let i = 1; i <= 2; i++) I['l' + i] = id('load_player' + i);
  const P = [I.ann, I.bob, I.cat, I.l1, I.l2, I.dan], IN = "('" + P.join("','") + "')", F = [I.ann, I.bob, I.cat];
  const befriend = () => { for (const x of F) for (const y of F) if (x !== y) sql("insert into public.friends (user_id, friend_id) values ('" + x + "', '" + y + "') on conflict do nothing"); };
  const has = t => sql("select to_regclass('" + t + "') is not null") === 't';
  reset = () => {
    sql("delete from public.user_blocks where blocker in " + IN + " or blocked in " + IN);
    sql("update public.profiles set locked = false, locked_until = null where id in " + IN);
    sql("delete from public.friends where (user_id = '" + I.l2 + "' or friend_id = '" + I.l2 + "')");
    befriend();
    sql("delete from private.rate_hits where uid in " + IN);
    if (has('public.stories')) {
      sql("delete from private.story_holds where story_id in (select id from public.stories where user_id in " + IN + ")");
      sql("delete from public.stories where user_id in " + IN);
      sql("delete from public.story_mutes where user_id in " + IN);
      sql("delete from public.story_prefs where user_id in " + IN);
    }
    sql("delete from public.user_reports where details like 'Reported story #%'");
  };
  reset();
  const tmp = path.join(os.tmpdir(), 'gp-stories-test'); fs.mkdirSync(tmp, { recursive: true });
  const picFile = path.join(tmp, 'pic.png'); fs.writeFileSync(picFile, png(900, 600, 90));
  const b = await lib.launch();
  let bob = null;
  const tag = Date.now().toString(36).slice(-4);
  try {
    await section('post', async () => {
      const ann = await lib.player(b, 'ann');
      await openList(ann);
      const mine = await until(() => ann.page.evaluate(() => { const r = document.querySelector('#chat .cg-sslot .sy-bar .sy-ring[data-st="new"]'); return r ? r.getAttribute('aria-label') : null; }), 15000);
      check(mine, 'the chat list has a ring row at the top with "My story" (nothing posted yet)', mine);
      await ann.page.click('#chat .sy-add').catch(() => {});
      await ann.page.waitForSelector('#chat .sy-c textarea', { timeout: 8000 }).catch(() => {});
      await ann.page.keyboard.type('Text story ' + tag, { delay: 5 }).catch(() => {});
      await ann.page.click('#chat .sy-c [data-st="bg"][data-i="2"]').catch(() => {});
      await ann.page.click('#chat .sy-c [data-st="font"]').catch(() => {});
      await ann.page.click('#chat .sy-c [data-st="post"]').catch(() => {});
      const t1 = await until(() => { const r = sql("select kind, bg, font, body from public.stories where user_id = '" + I.ann + "' and body = 'Text story " + tag + "'"); return r || null; }, 15000);
      check(t1 === 'text|2|1|Text story ' + tag, 'ann posts a text card from the composer (background 3, second font)', t1);
      await ann.page.click('#chat .sy-add').catch(() => {});
      await ann.page.click('#chat .sy-c [data-st="tm"][data-m="image"]').catch(() => {});
      await ann.page.setInputFiles('#chat .sy-c input[type=file]', picFile).catch(() => {});
      await ann.page.fill('#chat .sy-c .sy-capi', 'Caption ' + tag).catch(() => {});
      await ann.page.click('#chat .sy-c [data-st="post"]').catch(() => {});
      const p1 = await until(() => { const r = sql("select s.kind, s.body, s.path, s.w, s.h, o.metadata->>'mimetype', (o.metadata->>'size')::int from public.stories s join storage.objects o on o.bucket_id = 'stories' and o.name = s.path where s.user_id = '" + I.ann + "' and s.kind = 'image'"); return r || null; }, 20000);
      const pp = (p1 || '').split('|');
      check(p1 && pp[1] === 'Caption ' + tag && pp[2].indexOf(I.ann + '/') === 0 && +pp[3] === 900 && +pp[4] === 600 && /image\/(webp|jpeg|png)/.test(pp[5]) && +pp[6] < 5242880, 'ann posts a picture with a caption: made smaller in the browser, stored in her own folder of the private stories bucket', p1);
      const own = await until(() => ann.page.evaluate(() => { const r = document.querySelector('#chat .sy-ring.own'); return r ? r.getAttribute('aria-label') : null; }), 10000);
      check(own && own.indexOf('2') >= 0, 'her own ring now shows her 2 posts', own);
      const ids = await feedIds('bob', I.ann);
      const want = sql("select string_agg(id::text, ',' order by id) from public.stories where user_id = '" + I.ann + "'");
      check(ids.join(',') === want && ids.length === 2, 'bob (friend) gets both stories, oldest first, so they play in order', { ids, want });
      const path0 = pp[2] || '';
      const own2 = I.ann + '/' + rnd() + '.png';
      await up('ann', own2, png(64, 64, 1));
      const bad = {
        word: await fails(post('ann', 'this is shit')),
        long: await fails(post('ann', 'x'.repeat(701))),
        lines: await fails(post('ann', Array(23).join('a\n'))),
        voice: await fails(post('ann', 'x', { p_kind: 'voice' })),
        empty: await fails(post('ann', '   ')),
        notMine: await fails(rpc('bob', 'story_post', { p_kind: 'image', p_path: path0, p_w: 10, p_h: 10 })),
        twice: await fails(rpc('ann', 'story_post', { p_kind: 'image', p_path: path0, p_w: 10, p_h: 10 })),
        noFile: await fails(rpc('ann', 'story_post', { p_kind: 'image', p_path: I.ann + '/' + rnd() + '.png', p_w: 10, p_h: 10 })),
        bobUpAsAnn: await up('bob', I.ann + '/' + rnd() + '.png', png(8, 8, 2)),
        anon: await fails(lib.api.rpc('story_post', { p_kind: 'text', p_body: 'hi' }))
      };
      const okOwn = await fails(rpc('ann', 'story_post', { p_kind: 'image', p_path: own2, p_w: 64, p_h: 64 }));
      check(bad.word && /not_allowed/.test(bad.word.msg + bad.word.hint) && bad.long && bad.lines && bad.voice && bad.empty && bad.notMine && bad.twice && bad.noFile && bad.bobUpAsAnn >= 400 && bad.anon && !okOwn, 'the server refuses a bad word, more than 700 characters, too many lines, an unknown kind, an empty card, a picture of someone else, the same picture twice, a missing file, an upload into another player\'s folder and a signed-out call', Object.assign({ okOwn }, Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, v && v.msg ? v.msg.slice(0, 40) : v]))));
      await ann.close();
    });

    await section('audience', async () => {
      await rpc('ann', 'story_prefs_set', { p_aud: 'except', p_ids: [I.cat] });
      const s1 = +(await post('ann', 'Except cat ' + tag));
      const seen1 = { bob: (await feedIds('bob', I.ann)).includes(s1), cat: (await feedIds('cat', I.ann)).includes(s1) };
      check(seen1.bob && !seen1.cat, '"All my friends except cat": bob sees the story, cat does not', seen1);
      await rpc('cat', 'story_seen', { p_ids: [s1] }).catch(() => {});
      const catTries = { view: sql("select count(*) from public.story_views where story_id = " + s1 + " and user_id = '" + I.cat + "'"), reply: await fails(rpc('cat', 'story_reply', { p_id: s1, p_body: 'hi', p_emoji: null })), viewers: await fails(rpc('cat', 'story_viewers', { p_id: s1 })), report: await fails(rpc('cat', 'story_report', { p_id: s1, p_reason: 'spam' })) };
      check(catTries.view === '0' && /not_found/.test((catTries.reply || {}).msg) && /not_yours/.test((catTries.viewers || {}).msg) && /not_found/.test((catTries.report || {}).msg), 'cat cannot mark it seen, reply to it, list its viewers or report it by id', catTries);
      await rpc('ann', 'story_prefs_set', { p_aud: 'only', p_ids: [I.cat, I.l2] });
      const pr = await rpc('ann', 'story_prefs_get');
      check(pr && pr.aud === 'only' && pr.ids.length === 1 && pr.ids[0].id === I.cat, 'a player who is not a friend is dropped from the list when it is saved', pr);
      const s2 = +(await post('ann', 'Only cat ' + tag));
      const seen2 = { bob: (await feedIds('bob', I.ann)).includes(s2), cat: (await feedIds('cat', I.ann)).includes(s2), oldStillHidden: !(await feedIds('cat', I.ann)).includes(s1) };
      check(!seen2.bob && seen2.cat && seen2.oldStillHidden, '"Only share with cat": cat sees it, bob does not; earlier stories keep the audience they were posted with', seen2);
      const empty = await fails(rpc('ann', 'story_prefs_set', { p_aud: 'only', p_ids: [] }));
      check(empty && /pick_friends/.test(empty.msg), '"Only share with" and nobody picked is refused', empty);
      sql("delete from public.friends where (user_id = '" + I.ann + "' and friend_id = '" + I.cat + "') or (user_id = '" + I.cat + "' and friend_id = '" + I.ann + "')");
      const gone = !(await feedIds('cat', I.ann)).includes(s2);
      befriend();
      check(gone, 'when ann and cat stop being friends, cat no longer sees her stories (friends only, checked at every load)', gone);
      const l2 = await feed('l2');
      check(!(l2.people || []).some(p => p.id === I.ann), 'a player who is not a friend never gets the stories', (l2.people || []).map(p => p.id));
      const pth = I.bob + '/' + rnd() + '.png';
      await up('bob', pth, png(120, 80, 3));
      await rpc('bob', 'story_prefs_set', { p_aud: 'except', p_ids: [I.cat] });
      await rpc('bob', 'story_post', { p_kind: 'image', p_path: pth, p_w: 120, p_h: 80 });
      const sg = { owner: await sign('bob', pth), ann: await sign('ann', pth), cat: await sign('cat', pth), l2: await sign('l2', pth) };
      check(sg.owner === 200 && sg.ann === 200 && sg.cat >= 400 && sg.l2 >= 400, 'the picture file itself can only be opened by people in the audience (refused for cat and for a stranger)', sg);
    });

    await section('block', async () => {
      const s1 = +(await post('ann', 'Before block ' + tag)), c1 = +(await post('cat', 'Cat story ' + tag));
      await rpc('cat', 'story_seen', { p_ids: [s1] });
      const v0 = (await rpc('ann', 'story_viewers', { p_id: s1 })).map(v => v.id);
      await rpc('cat', 'block_user', { p_uid: I.ann });
      const after = { catSeesAnn: (await feedIds('cat', I.ann)).includes(s1), annSeesCat: (await feedIds('ann', I.cat)).includes(c1), viewers: (await rpc('ann', 'story_viewers', { p_id: s1 })).map(v => v.id), reply: await fails(rpc('cat', 'story_reply', { p_id: s1, p_body: 'hey', p_emoji: null })) };
      check(v0.includes(I.cat) && !after.catSeesAnn && !after.annSeesCat && !after.viewers.includes(I.cat) && after.reply, 'after cat blocks ann, neither sees the other\'s stories, cat leaves ann\'s viewers list and cat cannot reply', { v0, after });
      sql("insert into public.friends (user_id, friend_id) values ('" + I.cat + "', '" + I.ann + "'), ('" + I.ann + "', '" + I.cat + "') on conflict do nothing");
      const stillBlocked = (await feedIds('cat', I.ann)).includes(s1);
      sql("delete from public.user_blocks where blocker = '" + I.cat + "'");
      const back = (await feedIds('cat', I.ann)).includes(s1);
      check(!stillBlocked && back, 'the block alone hides the stories even if a friendship row is still there; after the unblock the story is back', { stillBlocked, back });
    });

    await section('seen', async () => {
      const s1 = +(await post('ann', 'Seen one ' + tag)), s2 = +(await post('ann', 'Seen two ' + tag, { p_bg: 4 }));
      bob = await lib.player(b, 'bob');
      await openList(bob);
      const c0 = await until(() => ringCls(bob, I.ann), 15000);
      check(c0 && / un/.test(c0), 'bob sees ann\'s ring as unseen', c0);
      await bob.page.click('#chat .sy-ring[data-u="' + I.ann + '"]').catch(() => {});
      const v1 = await until(() => bob.page.evaluate(() => { const v = document.querySelector('#chat .sy-v'); return v ? { bars: v.querySelectorAll('.sy-bars i').length, text: ((v.querySelector('.sy-card') || {}).innerText || '').trim() } : null; }), 8000);
      check(v1 && v1.bars === 2 && v1.text === 'Seen one ' + tag, 'the viewer opens on the first unseen story with one progress bar per story', v1);
      await bob.page.mouse.move(0, 0).catch(() => {});
      const st = await bob.page.$('#chat .sy-stage');
      const bx = st && await st.boundingBox();
      let held = null;
      if (bx) {
        await bob.page.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2);
        await bob.page.mouse.down();
        await sleep(400);
        const a = await bob.page.evaluate(() => getComputedStyle(document.querySelector('#chat .sy-bars i b')).transform);
        await sleep(900);
        const c = await bob.page.evaluate(() => getComputedStyle(document.querySelector('#chat .sy-bars i b')).transform);
        await bob.page.mouse.up();
        await sleep(700);
        const d = await bob.page.evaluate(() => getComputedStyle(document.querySelector('#chat .sy-bars i b')).transform);
        held = { a, c, d };
      }
      check(held && held.a === held.c && held.d !== held.c, 'holding the story pauses the progress bar; letting go resumes it', held);
      await bob.page.keyboard.press('ArrowRight');
      await sleep(500);
      const t2 = await bob.page.evaluate(() => ((document.querySelector('#chat .sy-v .sy-card') || {}).innerText || '').trim()).catch(() => null);
      await bob.page.keyboard.press('ArrowLeft');
      await sleep(400);
      const t1 = await bob.page.evaluate(() => ((document.querySelector('#chat .sy-v .sy-card') || {}).innerText || '').trim()).catch(() => null);
      await bob.page.keyboard.press('ArrowRight');
      await sleep(400);
      await bob.page.keyboard.press('Escape');
      await sleep(600);
      const closed = await bob.page.evaluate(() => !document.querySelector('#chat .sy-v') && !document.querySelector('#chat').hidden);
      check(t2 === 'Seen two ' + tag && t1 === 'Seen one ' + tag && closed, 'arrow keys move between stories and Escape closes the viewer, leaving the chat open', { t2, t1, closed });
      const rows = await until(() => { const n = sql("select count(*) from public.story_views where user_id = '" + I.bob + "' and story_id in (" + s1 + "," + s2 + ")"); return n === '2' ? n : null; }, 8000);
      const c1 = await until(async () => { const c = await ringCls(bob, I.ann); return c && !/ un/.test(c) ? c : null; }, 8000);
      check(rows && c1, 'both stories are marked seen on the server and ann\'s ring turns to seen', { rows, c1 });
      const vw = await rpc('ann', 'story_viewers', { p_id: s1 });
      check(vw.length === 1 && vw[0].id === I.bob && vw[0].at, 'ann\'s viewers list shows bob and when he looked', vw);
      const f = await feed('ann');
      const m = (f.me || []).find(x => +x.id === s1);
      check(m && +m.views === 1, 'her own feed counts 1 view on that story', m);
    });

    await section('reply', async () => {
      const s1 = +(await post('ann', 'Reply here ' + tag, { p_bg: 1 }));
      if (!bob) bob = await lib.player(b, 'bob');
      await bob.page.evaluate(() => { const c = document.querySelector('#chat'); if (c && !c.hidden) return; document.querySelector('#sodl').click(); }).catch(() => {});
      await openList(bob);
      await until(() => bob.page.evaluate(u => !!document.querySelector('#chat .sy-ring.un[data-u="' + u + '"]'), I.ann), 15000);
      await bob.page.click('#chat .sy-ring[data-u="' + I.ann + '"]').catch(() => {});
      await bob.page.waitForSelector('#chat .sy-v .sy-rxs', { timeout: 8000 }).catch(() => {});
      await bob.page.click('#chat .sy-v [data-st="rx"][data-e="😂"]').catch(() => {});
      await sleep(800);
      await bob.page.click('#chat .sy-v .sy-rf input').catch(() => {});
      await bob.page.keyboard.type('Nice one ' + tag, { delay: 5 }).catch(() => {});
      await bob.page.keyboard.press('Enter').catch(() => {});
      const rows = await until(() => { const r = sql("select string_agg(kind || '~' || body || '~' || coalesce(meta->'story'->>'id', '') || '~' || coalesce(meta->'story'->>'rx', '') || '~' || coalesce(meta->'story'->>'t', ''), '#' order by id) from public.dms where from_id = '" + I.bob + "' and to_id = '" + I.ann + "' and meta ? 'story'"); return r && r.split('#').length >= 2 ? r : null; }, 10000);
      const L = (rows || '').split('#');
      check(L.some(x => x === 'text~😂~' + s1 + '~😂~Reply here ' + tag) && L.some(x => x === 'text~Nice one ' + tag + '~' + s1 + '~~Reply here ' + tag), 'the quick reaction and the reply arrive as private chat messages quoting the story', L);
      const rx = sql("select rx from public.story_views where story_id = " + s1 + " and user_id = '" + I.bob + "'");
      check(rx === '😂', 'the reaction is also shown to ann in her viewers list', rx);
      const ann = await lib.player(b, 'ann');
      await ann.page.evaluate(u => { if (document.querySelector('#chat') && !document.querySelector('#chat').hidden) return; document.querySelector('#sodl').click(); }).catch(() => {});
      await sleep(800);
      await ann.page.evaluate(u => Ameplay.chat.open({ kind: 'dm', id: u }), I.bob);
      const q = await until(() => ann.page.evaluate(() => { const L = [...document.querySelectorAll('#chat .ch-m .sy-q')].map(x => x.innerText.replace(/\s+/g, ' ').trim()); return L.length >= 2 ? L : null; }), 15000);
      check(q && q.some(x => x.indexOf('Replied to your story') >= 0 && x.indexOf('Reply here ' + tag) >= 0) && q.some(x => x.indexOf('Reacted 😂 to your story') >= 0), 'in ann\'s chat with bob both messages show a quote of her story', q);
      await ann.page.click('#chat .ch-m .sy-q[data-sid="' + s1 + '"]').catch(() => {});
      const op = await until(() => ann.page.evaluate(() => { const v = document.querySelector('#chat .sy-v'); return v ? ((v.querySelector('.sy-card') || {}).innerText || '').trim() : null; }), 6000);
      check(op === 'Reply here ' + tag, 'tapping the quote opens the story while it is still up', op);
      await ann.close();
      await bob.page.keyboard.press('Escape').catch(() => {});
      await bob.page.evaluate(u => Ameplay.chat.open({ kind: 'dm', id: u }), I.ann).catch(() => {});
      await sleep(800);
      await bob.page.click('#chat .so-hd').catch(() => {});
      const pc = await until(() => bob.page.evaluate(() => { const a = document.querySelector('#chat .so-pf .cg-pav.sy-has'), p = document.querySelector('#chat .so-pf .cg-pslot .sy-pb'); return a && p ? p.innerText.replace(/\s+/g, ' ').trim() : null; }), 8000);
      await bob.page.click('#chat .so-pf .cg-pav').catch(() => {});
      const pv = await until(() => bob.page.evaluate(() => { const v = document.querySelector('#chat .sy-v'); return v ? ((v.querySelector('.sy-card') || {}).innerText || '').trim() : null; }), 6000);
      check(pc && pc.indexOf('View story') >= 0 && pv === 'Reply here ' + tag, 'ann\'s profile card shows her story ring and story buttons; tapping her picture opens her story', { pc, pv });
      await bob.page.keyboard.press('Escape').catch(() => {});
    });

    await section('mute', async () => {
      await post('ann', 'Mute me ' + tag);
      if (!bob) bob = await lib.player(b, 'bob');
      await bob.page.keyboard.press('Escape').catch(() => {});
      await openList(bob);
      await until(() => ringCls(bob, I.ann), 15000);
      await bob.page.evaluate(u => { const r = document.querySelector('#chat .sy-ring[data-u="' + u + '"]'); const q = r.getBoundingClientRect(); r.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, clientX: q.left + 20, clientY: q.top + 20 })); }, I.ann).catch(() => {});
      await menuPick(bob, 'Mute stories').catch(() => {});
      const row = await until(() => sql("select count(*) from public.story_mutes where user_id = '" + I.bob + "' and muted = '" + I.ann + "'") === '1', 8000);
      const hidden = await until(async () => (await ringCls(bob, I.ann)) === null && await bob.page.evaluate(() => !!document.querySelector('#chat .sy-mt')), 8000);
      await bob.page.click('#chat .sy-mt').catch(() => {});
      const inMuted = await until(async () => { const c = await ringCls(bob, I.ann); return c && /in-muted-row/.test(c) ? c : null; }, 5000);
      check(row && hidden && inMuted, 'muting ann (long press or right click on her ring) moves her ring into the muted row', { row, hidden, inMuted });
      const f = await feed('bob');
      check(((f.people || []).find(p => p.id === I.ann) || {}).muted === true, 'the server remembers the mute', true);
      await rpc('bob', 'story_mute', { p_uid: I.ann, p_on: false });
      check(sql("select count(*) from public.story_mutes where user_id = '" + I.bob + "'") === '0', 'unmute removes it', true);
      const nf = await fails(rpc('bob', 'story_mute', { p_uid: I.l2, p_on: true }));
      check(nf && /not_friends/.test(nf.msg), 'muting someone who is not a friend is refused', nf);
    });

    await section('expiry', async () => {
      const pth = I.ann + '/' + rnd() + '.png';
      await up('ann', pth, png(100, 100, 5));
      const s1 = +(await rpc('ann', 'story_post', { p_kind: 'image', p_path: pth, p_w: 100, p_h: 100 }));
      const s2 = +(await post('ann', 'Old one ' + tag));
      const before = { bob: (await feedIds('bob', I.ann)).join(','), sign: await sign('bob', pth) };
      sql("update public.stories set created_at = now() - interval '25 hours', expires_at = now() - interval '1 hour' where id in (" + s1 + "," + s2 + ")");
      const after = { bob: (await feedIds('bob', I.ann)).join(','), mine: ((await feed('ann')).me || []).length, sign: await sign('bob', pth), reply: await fails(rpc('bob', 'story_reply', { p_id: s2, p_body: 'late', p_emoji: null })) };
      check(before.bob === s1 + ',' + s2 && before.sign === 200 && after.bob === '' && after.mine === 0 && after.sign >= 400 && after.reply, 'after 24 hours (clock moved in SQL) the stories leave every feed, the picture can no longer be opened and replies are refused', { before, after });
      const adm = (await rpc('dan', 'admin_user_stories', { p_uid: I.ann })).map(x => +x.id);
      check(adm.includes(s1) && adm.includes(s2), 'staff still see the ended stories', adm);
      sql("update public.stories set created_at = now() - interval '32 days', expires_at = now() - interval '31 days' where id in (" + s1 + "," + s2 + ")");
      sql("update storage.objects set created_at = now() - interval '2 hours' where bucket_id = 'stories' and name = '" + pth + "'");
      sql("select private.story_purge()");
      const left = { rows: sql("select count(*) from public.stories where id in (" + s1 + "," + s2 + ")"), file: sql("select count(*) from storage.objects where bucket_id = 'stories' and name = '" + pth + "'") };
      check(left.rows === '0' && left.file === '0', '30 days after they end the daily clean-up removes the stories and their picture file', left);
      const s3 = +(await post('ann', 'Deleted ' + tag));
      await rpc('ann', 'story_delete', { p_id: s3 });
      const del = { bob: (await feedIds('bob', I.ann)).includes(s3), staff: (await rpc('dan', 'admin_user_stories', { p_uid: I.ann })).some(x => +x.id === s3 && x.deleted_at), other: await fails(rpc('bob', 'story_delete', { p_id: s3 })) };
      check(!del.bob && del.staff && del.other, 'ann deletes a story at any time: friends lose it at once, staff keep it; bob cannot delete it', del);
      const ret = sql("select count(*) from pg_proc where proname = 'retention_sweep' and prosrc like '%story_purge%'");
      check(+ret >= 1, 'the daily retention sweep calls the stories clean-up', ret);
    });

    await section('staff', async () => {
      const s1 = +(await post('ann', 'Staff look ' + tag));
      const no = await fails(rpc('bob', 'admin_user_stories', { p_uid: I.ann }));
      check(no && /Admins only/.test(no.msg), 'a player cannot use the staff stories list', no);
      const n0 = +sql("select count(*) from public.admin_log where action = 'view_stories' and target_user = '" + I.ann + "'");
      const dan = await lib.player(b, 'dan', { viewport: { width: 1920, height: 1080 } });
      await dan.page.goto(new URL('#/admin', lib.BASE).href);
      await dan.page.waitForSelector('#adt tbody tr[data-uid]', { timeout: 60000 });
      await dan.page.fill('#adq', 'ann_player');
      await sleep(600);
      await dan.page.click('#adt tr[data-uid="' + I.ann + '"]');
      await dan.page.waitForSelector('#adpanel:not([hidden])', { timeout: 20000 });
      const btn = await until(() => dan.page.evaluate(() => !!document.querySelector('#adstc [data-adst="show"]')), 8000);
      await sleep(800);
      const n1 = +sql("select count(*) from public.admin_log where action = 'view_stories' and target_user = '" + I.ann + "'");
      check(btn && n1 === n0, 'the admin player card has a Stories card that stays closed (no log line) until staff click', { btn, n0, n1 });
      await dan.page.click('#adstc [data-adst="show"]').catch(() => {});
      const txt = await until(() => dan.page.evaluate(t => { const e = document.querySelector('#adstl'); return e && e.innerText.indexOf(t) >= 0 ? e.innerText.replace(/\s+/g, ' ').slice(0, 200) : null; }, 'Staff look ' + tag), 10000);
      const n2 = +sql("select count(*) from public.admin_log where action = 'view_stories' and target_user = '" + I.ann + "' and admin_id = '" + I.dan + "'");
      check(txt && n2 === n0 + 1, 'after "Show stories" the card lists her stories and a log line records who looked', { txt, n0, n2 });
      await rpc('dan', 'story_delete', { p_id: s1 });
      const lg = sql("select count(*) from public.admin_log where action = 'story_delete' and target_user = '" + I.ann + "' and admin_id = '" + I.dan + "'");
      check(+lg >= 1 && !(await feedIds('bob', I.ann)).includes(s1), 'staff can remove a story; it is logged and friends lose it', lg);
      const many = []; for (let i = 0; i < 6; i++) many.push(await fails(post('dan', 'Staff post ' + i)));
      check(many.every(x => !x), 'staff are not held by the player posting limit (6 in a minute)', many);
      await dan.close();
    });

    await section('report', async () => {
      const s1 = +(await post('ann', 'Report me ' + tag, { p_bg: 3 }));
      await rpc('cat', 'story_seen', { p_ids: [s1] });
      const rid = +(await rpc('cat', 'story_report', { p_id: s1, p_reason: 'harassment' }));
      const row = sql("select reporter, target, reason, status, context->'story'->>'text', context->'story'->>'id' from public.user_reports where id = " + rid);
      const hold = sql("select count(*) from private.story_holds where report_id = " + rid + " and story_id = " + s1);
      check(row === I.cat + '|' + I.ann + '|harassment|open|Report me ' + tag + '|' + s1 && hold === '1', 'cat reports the story through the normal report flow; the report carries the story text and a hold keeps it', { row, hold });
      const stranger = await fails(rpc('l2', 'story_report', { p_id: s1, p_reason: 'spam' }));
      check(stranger && /not_found/.test(stranger.msg), 'someone who cannot see the story cannot report it', stranger);
      await rpc('ann', 'story_delete', { p_id: s1 });
      sql("update public.stories set deleted_at = now() - interval '40 days', created_at = now() - interval '41 days', expires_at = now() - interval '40 days' where id = " + s1);
      sql("select private.story_purge()");
      const kept = sql("select count(*) from public.stories where id = " + s1);
      const ad = (await rpc('dan', 'admin_user_stories', { p_uid: I.ann })).find(x => +x.id === s1);
      check(kept === '1' && ad && ad.reported, 'while the report is open the story is kept past 30 days, and staff see it marked as reported', { kept, reported: ad && ad.reported });
      const dan = await lib.player(b, 'dan', { viewport: { width: 1920, height: 1080 } });
      await dan.page.goto(new URL('#/admin', lib.BASE).href);
      await dan.page.waitForSelector('#adt tbody tr[data-uid]', { timeout: 60000 });
      await dan.page.click('[data-adtab="log"]');
      const rr = await until(() => dan.page.evaluate(t => { const r = [...document.querySelectorAll('#adab tr[data-k^="ab:"]')].find(x => x.innerText.indexOf(t) >= 0); return r ? r.innerText.replace(/\s+/g, ' ').slice(0, 240) : null; }, 'Report me ' + tag), 20000);
      check(rr && rr.indexOf('Reported story') >= 0, 'the report row in the admin log shows the reported story', rr);
      await dan.close();
      await rpc('dan', 'admin_report_set', { p_id: rid, p_status: 'closed' });
      sql("select private.story_purge()");
      const gone = { story: sql("select count(*) from public.stories where id = " + s1), hold: sql("select count(*) from private.story_holds where report_id = " + rid) };
      check(gone.story === '0' && gone.hold === '0', 'once the report is closed the next clean-up removes it', gone);
    });

    await section('export', async () => {
      const a1 = +(await post('ann', 'Export ' + tag));
      const b1 = +(await post('bob', 'Bob export ' + tag));
      await rpc('ann', 'story_seen', { p_ids: [b1] });
      await rpc('ann', 'story_mute', { p_uid: I.cat, p_on: true });
      await rpc('ann', 'story_prefs_set', { p_aud: 'except', p_ids: [I.bob] });
      const ex = await rpc('ann', 'export_my_data');
      const s = ex && ex.stories;
      check(s && s.posted.some(x => +x.id === a1 && x.text === 'Export ' + tag) && s.viewed.some(x => +x.story === b1) && s.muted.some(x => x.player === 'cat_player') && s.settings && s.settings.who_can_see === 'except', '"Download my data" includes my stories, the stories I viewed, my mutes and my story settings', s && { posted: s.posted.length, viewed: s.viewed.length, muted: s.muted, settings: s.settings });
      for (const x of [I.ann, I.l1]) for (const y of [I.ann, I.l1]) if (x !== y) sql("insert into public.friends (user_id, friend_id) values ('" + x + "', '" + y + "') on conflict do nothing");
      const pth = I.l1 + '/' + rnd() + '.png';
      await up('l1', pth, png(50, 50, 7));
      await rpc('l1', 'story_post', { p_kind: 'image', p_path: pth, p_w: 50, p_h: 50 });
      await rpc('l1', 'story_seen', { p_ids: [a1] });
      await rpc('l1', 'story_prefs_set', { p_aud: 'only', p_ids: [I.ann] });
      await rpc('ann', 'story_mute', { p_uid: I.l1, p_on: true });
      await rpc('ann', 'story_prefs_set', { p_aud: 'only', p_ids: [I.l1, I.bob] });
      const pre = sql("select (select count(*) from public.stories where user_id = '" + I.l1 + "') || ',' || (select count(*) from public.story_views where user_id = '" + I.l1 + "') || ',' || (select count(*) from public.story_prefs where user_id = '" + I.l1 + "') || ',' || (select count(*) from public.story_mutes where muted = '" + I.l1 + "') || ',' || (select count(*) from storage.objects where bucket_id = 'stories' and name like '" + I.l1 + "/%')");
      await rpc('l1', 'delete_my_account');
      delete tok.l1;
      const post_ = sql("select (select count(*) from public.stories where user_id = '" + I.l1 + "') || ',' || (select count(*) from public.story_views where user_id = '" + I.l1 + "') || ',' || (select count(*) from public.story_prefs where user_id = '" + I.l1 + "') || ',' || (select count(*) from public.story_mutes where muted = '" + I.l1 + "') || ',' || (select count(*) from storage.objects where bucket_id = 'stories' and name like '" + I.l1 + "/%') || ',' || (select count(*) from public.story_prefs where '" + I.l1 + "' = any (ids))");
      check(pre === '1,1,1,1,1' && post_ === '0,0,0,0,0,0', 'deleting an account removes its stories, picture files, views, settings, mutes of it and its place in other players\' lists', { pre, post: post_ });
      await lib.users();
      I.l1 = id('load_player1');
    });

    await section('limits', async () => {
      const r = []; for (let i = 0; i < 6; i++) r.push(await fails(post('ann', 'Burst ' + i + ' ' + tag)));
      const six = r[5];
      check(r.slice(0, 5).every(x => !x) && six && six.code === 'PT429' && six.details === 'story' && /retry_after=/.test(six.hint || ''), '5 stories a minute: the 6th is refused by the server with a wait time', r.map(x => x && x.details));
      sql("update public.stories set created_at = now() - interval '2 hours' where user_id = '" + I.ann + "'");
      sql("insert into public.stories (user_id, kind, body, created_at, expires_at) select '" + I.ann + "', 'text', 'old ' || g, now() - interval '3 hours', now() + interval '21 hours' from generate_series(1, 15) g");
      const day = await fails(post('ann', 'Twenty first ' + tag));
      check(day && day.code === 'PT429' && day.details === 'story_d', '20 stories a day: the 21st is refused', day);
      sql("update public.profiles set locked = true where id = '" + I.bob + "'");
      const lk = { post: await fails(post('bob', 'Locked ' + tag)), up: await up('bob', I.bob + '/' + rnd() + '.png', png(8, 8, 9)) };
      sql("update public.profiles set locked = false where id = '" + I.bob + "'");
      check(lk.post && /locked/i.test(lk.post.msg) && lk.up >= 400, 'a locked account can neither post a story nor upload a story picture', { post: lk.post && lk.post.msg, up: lk.up });
      const rep = []; for (let i = 0; i < 3; i++) rep.push(await fails(rpc('bob', 'story_reply', { p_id: 0, p_body: 'x', p_emoji: null })));
      check(rep.every(x => x && /not_found|no longer/i.test(x.msg)), 'a reply to a story that does not exist is refused', rep.map(x => x && x.msg));
    });

    await section('voice', async () => {
      const fake = Buffer.alloc(4096, 7), vp = I.ann + '/' + rnd() + '.webm';
      const upc = await store('ann', 'POST', 'stories/' + vp, fake, 'audio/webm');
      const v1 = +(await rpc('ann', 'story_post', { p_kind: 'voice', p_body: 'Voice cap ' + tag, p_bg: 3, p_path: vp, p_secs: 3.24, p_wave: 'abcdefghijklmnop' }));
      const row = sql("select kind, body, bg, path, secs, wave from public.stories where id = " + v1);
      check(upc < 300 && row === 'voice|Voice cap ' + tag + '|3|' + vp + '|3.2|abcdefghijklmnop', 'ann shares a voice recording with a caption (stored in her own folder, length kept to tenths of a second)', { upc, row });
      const fb = await feed('bob'), bp = (fb.people || []).find(p => p.id === I.ann), bs = bp && bp.stories.find(s => +s.id === v1);
      const sg = await sign('bob', vp), sx = await sign('l2', vp);
      check(bs && bs.kind === 'voice' && +bs.secs === 3.2 && bs.wave === 'abcdefghijklmnop' && sg === 200 && sx >= 400, 'bob gets the voice story with its length and wave and can open the recording; a player who is not her friend cannot', { kind: bs && bs.kind, secs: bs && bs.secs, sg, sx });
      const bad = {}, vp2 = I.ann + '/' + rnd() + '.webm';
      await store('ann', 'POST', 'stories/' + vp2, fake, 'audio/webm');
      bad.short = await fails(rpc('ann', 'story_post', { p_kind: 'voice', p_path: vp2, p_secs: 0.2 }));
      bad.long = await fails(rpc('ann', 'story_post', { p_kind: 'voice', p_path: vp2, p_secs: 61 }));
      bad.nosecs = await fails(rpc('ann', 'story_post', { p_kind: 'voice', p_path: vp2 }));
      bad.other = await fails(rpc('bob', 'story_post', { p_kind: 'voice', p_path: vp2, p_secs: 2 }));
      const pp = I.ann + '/' + rnd() + '.png';
      await up('ann', pp, png(20, 20, 3));
      bad.picAsVoice = await fails(rpc('ann', 'story_post', { p_kind: 'voice', p_path: pp, p_secs: 2 }));
      bad.voiceAsPic = await fails(rpc('ann', 'story_post', { p_kind: 'image', p_path: vp2, p_w: 10, p_h: 10 }));
      const vp3 = I.ann + '/' + rnd() + '.webm';
      bad.bigUp = await store('ann', 'POST', 'stories/' + vp3, Buffer.alloc(3200000, 1), 'audio/webm');
      bad.big = await fails(rpc('ann', 'story_post', { p_kind: 'voice', p_path: vp3, p_secs: 20 }));
      bad.reuse = await fails(rpc('ann', 'story_post', { p_kind: 'voice', p_path: vp, p_secs: 2 }));
      bad.mime = await store('ann', 'POST', 'stories/' + I.ann + '/' + rnd() + '.webm', fake, 'text/plain');
      const shown = Object.fromEntries(Object.entries(bad).map(([k, v]) => [k, v && v.msg || v]));
      check(['short', 'long', 'nosecs', 'other', 'picAsVoice', 'reuse', 'big'].every(k => bad[k] && /Bad voice/.test(bad[k].msg)) && bad.voiceAsPic && /Bad image/.test(bad.voiceAsPic.msg) && bad.bigUp < 300 && bad.mime >= 400, 'the server refuses a recording under half a second or over a minute, without a length, from another player\'s folder, a picture sent as a recording, a recording over 3 MB or used twice; a recording is not taken as a picture and a wrong file type is not stored', shown);
      const ex = await rpc('ann', 'export_my_data'), ev = ex && ex.stories && (ex.stories.posted || []).find(x => +x.id === v1);
      const ad = (await rpc('dan', 'admin_user_stories', { p_uid: I.ann })).find(x => +x.id === v1);
      check(ev && ev.recording === vp && +ev.seconds === 3.2 && ev.picture == null && ad && ad.kind === 'voice' && +ad.secs === 3.2 && ad.path === vp, '"Download my data" and the staff view list the voice story with its recording and length', { ev: ev && { recording: ev.recording, seconds: ev.seconds }, ad: ad && { kind: ad.kind, secs: ad.secs } });
      await rpc('bob', 'story_seen', { p_ids: [v1] });
      const fm = await lib.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
      try {
        const a2 = await lib.player(fm, 'ann');
        await a2.ctx.grantPermissions(['microphone'], { origin: new URL(lib.BASE).origin }).catch(() => {});
        await openList(a2);
        await a2.page.click('#chat .sy-add').catch(() => {});
        await a2.page.click('#chat .sy-c [data-st="tm"][data-m="voice"]').catch(() => {});
        await a2.page.click('#chat .sy-c .sy-cv [data-st="bg"][data-i="4"]').catch(() => {});
        await a2.page.click('#chat .sy-c [data-st="rec"]').catch(() => {});
        await sleep(600);
        await a2.page.evaluate(() => { const b = document.querySelector('.so-ask [data-ak="1"]'); if (b) b.click(); }).catch(() => {});
        const recOn = await until(() => a2.page.evaluate(() => !!document.querySelector('#chat .sy-vr.on')), 8000);
        await sleep(2300);
        await a2.page.click('#chat .sy-c [data-st="rec"]').catch(() => {});
        const done = await until(() => a2.page.evaluate(() => { const c = document.querySelector('#chat .sy-vr.done'); return c ? c.querySelector('.sy-vt').textContent : null; }), 8000);
        await a2.page.fill('#chat .sy-c .sy-capv', 'Mic test ' + tag).catch(() => {});
        await a2.page.click('#chat .sy-c [data-st="post"]').catch(() => {});
        const vr = await until(() => sql("select s.kind, s.bg, s.secs, o.metadata->>'mimetype', (o.metadata->>'size')::int, length(coalesce(s.wave, '')) from public.stories s join storage.objects o on o.bucket_id = 'stories' and o.name = s.path where s.user_id = '" + I.ann + "' and s.body = 'Mic test " + tag + "'") || null, 15000);
        const q = (vr || '').split('|');
        check(recOn && done && q[0] === 'voice' && q[1] === '4' && +q[2] >= 1.5 && +q[2] <= 4 && /^audio\/(webm|ogg|mp4)$/.test(q[3]) && +q[4] > 0 && +q[5] === 64, 'ann records about two seconds with the microphone in the composer, picks a colour, adds a caption and shares it as a voice story', { recOn, done, vr, log: a2.log.slice(-3) });
        const b2 = await lib.player(fm, 'bob');
        await openList(b2);
        await until(() => ringCls(b2, I.ann), 15000);
        await b2.page.click('#chat .sy-ring[data-u="' + I.ann + '"]').catch(() => {});
        const play = await until(() => b2.page.evaluate(() => { const a = document.querySelector('#chat .sy-v .sy-vc audio'); return a && a.currentTime > 0.3 && !a.paused ? Math.round(a.currentTime * 10) / 10 : null; }), 10000);
        const cap = await b2.page.evaluate(() => (document.querySelector('#chat .sy-v .sy-vcap') || {}).innerText || null);
        await b2.page.click('#chat .sy-v [data-st="pp"]').catch(() => {});
        await sleep(400);
        const paused = await b2.page.evaluate(() => { const a = document.querySelector('#chat .sy-v .sy-vc audio'); return !!a && a.paused; });
        await b2.page.keyboard.press('Escape');
        await sleep(500);
        const gone = await b2.page.evaluate(() => !document.querySelector('#chat .sy-v'));
        check(play && cap === 'Mic test ' + tag && paused && gone, 'bob opens it: the recording plays with the caption shown, the pause button stops the sound, Escape closes the story', { play, cap, paused, gone });
        await a2.close();
        await b2.close();
      } finally { await fm.close().catch(() => {}); }
    });
    await section('switch', async () => {
      const sw = mode => mode ? rpc('dan', 'admin_set_feature', { p_name: 'stories', p_mode: mode, p_share: null }) : rpc('dan', 'admin_drop_feature', { p_name: 'stories' });
      const barShown = v => v.page.evaluate(() => { const b = document.querySelector('#chat .sy-bar'); return !!b && b.getBoundingClientRect().width > 0; });
      const privShown = v => v.page.evaluate(() => [...document.querySelectorAll('#stPrivSlot > *')].some(x => getComputedStyle(x).display !== 'none'));
      const keep = +(await post('ann', 'Switch keep ' + tag));
      if (!bob) bob = await lib.player(b, 'bob');
      await openList(bob);
      check(await until(() => barShown(bob), 15000), 'with the stories switch at its default (never set) bob has the rings row');
      try {
        await sw('off');
        const ePost = await fails(post('ann', 'Switch off ' + tag)), eFeed = await fails(feed('bob')), eSeen = await fails(rpc('bob', 'story_seen', { p_ids: [keep] })), eStaff = await fails(feed('dan'));
        check([ePost, eFeed, eSeen, eStaff].every(e => e && /feature_off/.test(e.msg + ' ' + (e.code || ''))), 'switch off: the server refuses posting, the feed and seen marks, for staff too (mode off)', { ePost, eFeed, eSeen, eStaff });
        const eDel = await fails(rpc('ann', 'story_delete', { p_id: keep })), adm = await fails(rpc('dan', 'admin_user_stories', { p_uid: I.ann }));
        check(!eDel && !adm, 'switch off: a player can still delete her own story and staff can still open a player\'s stories', { eDel, adm });
        const gone = await until(async () => !(await barShown(bob)) && !(await privShown(bob)), 45000, 500);
        check(gone, 'switch off: bob\'s open tab hides the rings row and the story privacy row without a reload', { bar: await barShown(bob), priv: await privShown(bob) });
        await sw('staff');
        const eBob = await fails(feed('bob')), staffOk = await fails(feed('dan'));
        check(eBob && /feature_off/.test(eBob.msg + ' ' + (eBob.code || '')) && !staffOk, 'switch "staff only": staff get the feed, players do not', { eBob, staffOk });
      } finally {
        await sw(null).catch(() => {});
      }
      const back = await until(() => barShown(bob), 45000, 500), okFeed = await fails(feed('bob'));
      check(back && !okFeed, 'switch back to default: the rings row comes back in the open tab and the feed works', { back, okFeed });
    });
  } finally {
    if (bob) await bob.close().catch(() => {});
    await b.close().catch(() => {});
    reset();
  }
  const n = R.filter(Boolean).length;
  console.log('stories: ' + n + ' of ' + R.length + ' passed');
  process.exit(n === R.length ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
