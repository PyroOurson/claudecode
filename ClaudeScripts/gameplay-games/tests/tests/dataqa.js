const lib = require('../lib.js');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-Atqc', q]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const R = Array.from(crypto.randomBytes(5), x => 'bdghjmnprtvwz'[x % 13]).join('');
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
  U[k] = { id: j.id, e, un, dn };
  sql("update public.profiles set username = '" + un + "', display_name = " + (dn ? "'" + dn + "'" : 'null') + ", last_lang = 'en' where id = '" + j.id + "'");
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
    const id2 = await rpc('b', 'chat_send', { p_kind: 'dm', p_id: U.a.id, p_type: 'text', p_body: 'Theirs ' + R });
    const id3 = await rpc('a', 'chat_send', { p_kind: 'dm', p_id: U.b.id, p_type: 'text', p_body: 'Mine ' + R });
    await rpc('a', 'chat_star', { p_msgs: [id, id2, id3] });
    const v = await signedIn(b, 'a');
    await openList(v);
    await v.page.click('#chat [data-ch="cmstars"]');
    await v.page.waitForSelector('#chat .cm-sr', { timeout: 20000 });
    await sleep(800);
    const rows = await v.page.evaluate(() => [...document.querySelectorAll('#chat .cm-sr')].map(r => ({ h: [...r.querySelectorAll('.cm-srh > b, .cm-srh > span')].map(e => e.textContent.trim()), t: (r.querySelector('.cm-srt') || {}).textContent || '' })));
    const f = rows.find(r => r.t.includes(name)) || { t: '' }, th = rows.find(r => r.t.includes('Theirs ' + R)), mi = rows.find(r => r.t.includes('Mine ' + R));
    must(f.t.includes(name) && !f.t.includes(U.b.dn), 'Starred messages: a starred file shows its file name, not the sender', f.t);
    must(th && th.h.filter(x => x === U.b.dn).length === 1 && mi && mi.h.includes('You') && mi.h.includes(U.b.dn), 'Starred messages: a private chat names the friend once (their message: their name; mine: You and the chat)', rows.map(r => r.h));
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
  async board(b) {
    const g = 'stack', n = 24;
    for (let i = 0; i < n; i++) { await mk('f' + i, i === n - 1 ? 'Maximiliana-Alexandra von Hohenz' : 'Dqt Friend ' + i); friends('a', 'f' + i); }
    const vals = Array.from({ length: n }, (_, i) => "('" + U['f' + i].id + "', '" + g + "', 3, 120, now(), " + (100 * (i + 1)) + ", now() - interval '" + (i + 1) + " hours')").concat("('" + U.a.id + "', '" + g + "', 3, 120, now(), 1250, now())");
    sql("insert into public.game_stats (user_id, game_id, plays, seconds_played, last_played, best_score, best_at) values " + vals.join(',') + " on conflict (user_id, game_id) do update set best_score = excluded.best_score, best_at = excluded.best_at");
    const sizes = [['1366x768', { viewport: { width: 1366, height: 768 } }], ['phone 390x844', { viewport: { width: 390, height: 844 }, mobile: true, dpr: 2, lang: 'de' }], ['phone 360x740', { viewport: { width: 360, height: 740 }, mobile: true, dpr: 2 }]];
    for (const [nm, o] of sizes) {
      const v = await signedIn(b, 'a', o);
      await v.page.evaluate(id => { location.hash = '#/' + id; }, g);
      await v.page.waitForSelector('#ginfo .tg-act [data-tg="send"]', { timeout: 20000 });
      await v.page.waitForFunction(() => document.querySelectorAll('#ginfo .tg-rec tbody tr').length > 3, null, { timeout: 20000 }).catch(() => {});
      await sleep(1500);
      const meas = () => v.page.evaluate(() => { document.querySelector('#ginfo').scrollIntoView({ block: 'start', behavior: 'instant' }); const B = [...document.querySelectorAll('#ginfo .tg-act .btn2')].map(e => Math.round(e.getBoundingClientRect().bottom)); return { B, h: innerHeight, rows: document.querySelectorAll('#ginfo .tg-rec tbody tr:not(.tg-mo)').length, me: !!document.querySelector('#ginfo .tg-rec tr.tg-me'), more: (document.querySelector('#ginfo [data-tg="all"]') || {}).textContent || null, fit: (() => { const t = document.querySelector('#ginfo .tg-rec'), w = t && t.closest('.tw'); if (!w) return null; const r = w.getBoundingClientRect(); return w.scrollWidth <= w.clientWidth + 1 && [...t.querySelectorAll('tbody tr:not(.tg-mo) td:nth-child(3)')].every(c => c.getBoundingClientRect().right <= r.right + 1); })() }; });
      const m = await meas();
      must(m.B.length >= 2 && Math.max(...m.B) <= m.h && m.me && m.more, 'Friends board (' + nm + '): with many friends, the Send and Challenge buttons show on screen with the game details, my row still shows and a Show all row is there', m);
      must(m.fit, 'Friends board (' + nm + '): a long friend name is cut short so every best score shows inside the card without scrolling sideways', m);
      if (nm === '1366x768' && m.more) {
        await v.page.click('#ginfo [data-tg="all"]'); await sleep(600);
        const a = await meas();
        await v.page.click('#ginfo [data-tg="all"]'); await sleep(600);
        const c = await meas();
        must(a.rows === n + 1 && a.B.length === m.B.length && c.rows === m.rows && /less/i.test(a.more) && c.more === m.more, 'Friends board: Show all lists every friend and Show less folds it back', { m, a, c });
      }
      await v.close();
    }
  },
  async openonce() {
    await mk('c', 'Dqt Chiara');
    friends('a', 'c');
    const g = await rpc('a', 'chat_group_create', { p_name: 'Dqt once ' + R, p_members: [U.b.id, U.c.id] });
    const p = U.a.id + '/' + g + '/' + crypto.randomBytes(8).toString('hex') + '.png', c = lib.api.conf();
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
    const r = await fetch(c.url + '/storage/v1/object/dm/' + p, { method: 'POST', headers: { apikey: c.key, Authorization: 'Bearer ' + await tok('a'), 'Content-Type': 'image/png' }, body: png });
    const day = sql("select (now() at time zone 'Europe/Paris')::date");
    const roll = () => { sql("select private.sd_roll_day('" + day + "')"); const o = {}; sql("select k, sum(n), sum(s) from private.sd_roll where day = '" + day + "' and k like 'm85.%:image' group by k").split('\n').filter(Boolean).forEach(l => { const [k, n, s] = l.split('|'); o[k] = { n: +n, s: +s }; }); return o; };
    const m0 = roll();
    const id = await rpc('a', 'chat_send', { p_kind: 'group', p_id: g, p_type: 'image', p_meta: { path: p, w: 1, h: 1, once: true } });
    await rpc('b', 'chat_once_open', { p_msg: id });
    await rpc('c', 'chat_once_open', { p_msg: id });
    const m1 = roll(), d = k => ((m1[k] || {}).n || 0) - ((m0[k] || {}).n || 0);
    const got = { sent: d('m85.once:image'), opened: d('m85.first:image'), openings: d('m85.open:image'), upload: r.status };
    must(got.sent === 1 && got.opened === 1 && got.openings === 2, 'Data view 94: a group picture to open once, opened by two members, counts 1 sent, 1 opened and 2 openings', got);
  },
  async stattable(b) {
    await mk('s', 'Dqt Records');
    const G = [['chimp-test', 1216, 0], ['connections', 7721, 1], ['typing', 624, 3], ['target-range-3d', 4557, 8], ['whack', 5246, 20], ['checkers', 8408, 2], ['connect-four', 2875, 5], ['tanks-3d', 5091, 30], ['poker', 9100, 4], ['true-false', 4437, 6]];
    sql("insert into public.game_stats (user_id, game_id, plays, seconds_played, last_played, best_score, best_at) values " + G.map(([g, best, d], i) => "('" + U.s.id + "', '" + g + "', " + (1000 + i * 537) + ", 600, now() - interval '" + d + " days', " + best + ", now() - interval '" + d + " days')").join(',') + " on conflict (user_id, game_id) do nothing");
    for (const [nm, lang, o] of [['360', 'en', { viewport: { width: 360, height: 740 }, mobile: true, dpr: 2 }], ['375', 'pt', { viewport: { width: 375, height: 667 }, mobile: true, dpr: 2 }], ['390', 'fr', { viewport: { width: 390, height: 844 }, mobile: true, dpr: 2 }]]) {
      const v = await signedIn(b, 's', Object.assign({ lang }, o));
      await v.page.waitForFunction(() => window.Ameplay && document.querySelector('#pbtn'), null, { timeout: 20000 });
      await v.page.click('#pbtn'); await sleep(300); await v.page.click('#pmenu [data-go="mstats"]');
      await v.page.waitForSelector('#stbody table.rec tbody tr', { timeout: 20000 });
      await sleep(1500);
      const m = await v.page.evaluate(() => { const t = document.querySelector('#stbody table.rec'), w = t.closest('.tw'); return { rows: t.tBodies[0].rows.length, sw: w.scrollWidth, cw: w.clientWidth, last: [...t.tBodies[0].rows].map(r => r.cells[3].textContent), chimp: ([...t.tBodies[0].rows].find(r => /^Chimp Test/.test(r.cells[0].textContent)) || { cells: [0, {}] }).cells[1].textContent, n: new Intl.NumberFormat(gpI18n.lang).format(1216) }; });
      must(m.rows === G.length && m.sw <= m.cw + 1, 'Stats records (' + nm + ' ' + lang + '): the table fits the card, so the last column is not cut and nothing scrolls sideways', m);
      must(m.chimp === m.n + ' ' + { en: 'numbers', pt: 'números', fr: 'nombres' }[lang], 'Stats records (' + lang + '): a score unit a game writes in English (1216 numbers) is translated and its digits grouped for the page language', { chimp: m.chimp, n: m.n });
      await v.close();
    }
  },
  async numbers(b) {
    sql("insert into public.game_stats (user_id, game_id, plays, seconds_played, last_played, best_score, best_at) values ('" + U.a.id + "', 'stack', 6381, 90000, now(), 12345, now()), ('" + U.a.id + "', 'checkers', 0, 600, now(), 8408, now()), ('" + U.a.id + "', 'connect-four', 0, 600, now(), 1000, now()) on conflict (user_id, game_id) do update set plays = excluded.plays, seconds_played = excluded.seconds_played, best_score = excluded.best_score, best_at = excluded.best_at, last_played = excluded.last_played");
    const recap = (() => { const m = new Date().getMonth(), d = new Date().getDate(); return m === 11 || (m === 0 && d <= 15); })();
    for (const lang of ['en', 'fr', 'de']) {
      const v = await signedIn(b, 'a', { lang });
      await v.page.waitForFunction(() => window.Ameplay && document.querySelector('#pbtn'), null, { timeout: 20000 });
      const want = await v.page.evaluate(() => [6381, 12345, 8408, 1000].map(x => new Intl.NumberFormat(gpI18n.lang).format(x)));
      const wins = { en: ['wins', 'wins'], fr: ['victoires', 'victoires'], de: ['Siege', 'Siege'] }[lang];
      await v.page.click('#pbtn'); await sleep(300); await v.page.click('#pmenu [data-go="mstats"]');
      await v.page.waitForSelector('#stbody .tiles .tile b', { timeout: 20000 });
      await v.page.waitForFunction(() => { const t = document.querySelector('#stbody .tiles .tile b'); return t && +t.dataset.n >= 6381; }, null, { timeout: 30000 }).catch(() => {});
      await sleep(1800);
      const st = await v.page.evaluate(() => ({ tile: document.querySelector('#stbody .tiles .tile b').textContent, rec: [...document.querySelectorAll('#stbody table.rec tbody tr')].map(r => [...r.cells].map(c => c.textContent)).find(r => /Stack/.test(r[0])) || [], wins: [/^Checkers/, /^Connect Four/].map(re => ([...document.querySelectorAll('#stbody table.rec tbody tr')].map(r => [...r.cells].map(c => c.textContent)).find(r => re.test(r[0])) || [])[1]) }));
      await v.page.keyboard.press('Escape'); await sleep(600);
      let rc = null;
      if (recap) {
        await v.page.evaluate(() => { const T = []; window.__rcT = T; const f = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s, ...a) { T.push(String(s)); return f.call(this, s, ...a); }; });
        await v.page.click('#pbtn'); await sleep(300);
        await v.page.click('#rcItem'); await v.page.waitForSelector('#rcov .rc-card', { timeout: 15000 }); await sleep(800);
        rc = await v.page.evaluate(() => ({ big: (document.querySelector('#rcov .rc-c0 .rc-big b') || {}).textContent, sum: [...document.querySelectorAll('#rcov .rc-c4 .rc-sum dd')].map(e => e.textContent)[0] }));
        await v.page.evaluate(() => { const s = document.querySelector('#rcov [data-rc="save"]'); if (s) s.click(); });
        await sleep(1500);
        rc.pic = await v.page.evaluate(() => (window.__rcT || []).filter(s => /^[\d\s.,\u202f\u00a0]+$/.test(s)));
      }
      await v.page.evaluate(id => { document.querySelectorAll('.ovl:not([hidden]) [data-close], #rcov [data-rc="close"]').forEach(x => x.click()); location.hash = '#/' + id; }, 'stack');
      await v.page.waitForSelector('#ginfo .gi-facts', { timeout: 20000 }).catch(() => {});
      await sleep(1200);
      const gi = await v.page.evaluate(() => [...document.querySelectorAll('#ginfo .tile b')].map(e => e.textContent));
      const ok = st.tile === want[0] && st.rec[1] === want[1] && st.rec[2] === want[0] && gi.includes(want[0]) && gi.includes(want[1]) && (!rc || (rc.big === want[0] && rc.sum === want[0] && rc.pic.includes(want[0])));
      must(st.wins[0] === want[2] + ' ' + wins[0] && st.wins[1] === want[3] + ' ' + wins[1], 'Numbers (' + lang + '): a best score the game writes with a word (8408 wins, 1000 wins) groups its digits like the other numbers and keeps the plural', { want, wins: st.wins });
      must(ok && (lang !== 'fr' || want[0] === '6\u202f381') && (lang !== 'en' || want[0] === '6,381') && (lang !== 'de' || want[0] === '6.381'), 'Numbers (' + lang + '): Stats, records, game details and the recap (cards and picture) write 6381 and 12345 the same way for the page language', { want, st, rc, gi });
      await v.close();
    }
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
