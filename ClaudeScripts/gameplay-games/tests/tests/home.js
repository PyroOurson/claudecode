const lib = require('../lib.js');
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-Atqc', q]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const R = Date.now().toString(36).slice(-5);
const P = 'Passw0rd123';
const out = [], fail = [];
const must = (ok, m) => { (ok ? out : fail).push(m); return !!ok; };
const tok = async who => (await lib.api.login(lib.USERS[who][0], lib.USERS[who][1])).access_token;
const uidOf = email => sql("select id from auth.users where email = '" + email + "'");
async function mkUser(email, username) {
  let id = uidOf(email);
  if (!id) {
    const c = lib.api.conf();
    const r = await fetch(c.url + '/auth/v1/admin/users', { method: 'POST', headers: { apikey: c.service, Authorization: 'Bearer ' + c.service, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: P, email_confirm: true, user_metadata: { username } }) });
    const j = await r.json();
    if (!r.ok) throw new Error('could not create ' + email + ' ' + JSON.stringify(j).slice(0, 200));
    id = j.id;
  }
  sql("update public.profiles set username = '" + username + "' where id = '" + id + "'");
  return id;
}
const quiet = () => { try { localStorage.setItem('gameplay:seen', '999'); } catch (e) {} };
const noWelcome = () => { try { if (!localStorage.getItem('gameplay:welcome')) localStorage.setItem('gameplay:welcome', JSON.stringify({ s: 'skip', likes: [] })); } catch (e) {} };
async function signedIn(b, email, o = {}) {
  const v = await lib.visitor(b, Object.assign({ init: quiet }, o));
  if (o.pre) await v.ctx.addInitScript(o.pre);
  await v.goto('', 600);
  await v.login(email, P);
  await sleep(800);
  return v;
}
const home = async v => { await v.page.evaluate(() => Ameplay.debug.close()); await sleep(900); };
const ids = (v, sel) => v.page.evaluate(s => [...document.querySelectorAll(s)].map(a => a.dataset.id), sel);

const T = {
  async pop(b) {
    const G = 'long-shot', STAFFG = 'one-life';
    const pl = ['ann', 'bob', 'cat'].map(w => uidOf(lib.USERS[w][0]));
    const st = [uidOf(lib.USERS.dan[0]), uidOf(lib.USERS.test[0]), pl[0], pl[1]];
    sql(`delete from public.game_stats where game_id in ('${G}', '${STAFFG}')`);
    pl.forEach(u => sql(`insert into public.game_stats (user_id, game_id, plays, seconds_played, last_played) values ('${u}', '${G}', 3, 120, now())`));
    st.forEach(u => sql(`insert into public.game_stats (user_id, game_id, plays, seconds_played, last_played) values ('${u}', '${STAFFG}', 3, 120, now()) on conflict (user_id, game_id) do update set plays = 3, last_played = now()`));
    sql(`select private.home_refresh('popular', true)`);
    const r = await lib.api.rpc('popular_games', {});
    must(Array.isArray(r) && r.includes(G) && r.length <= 18, 'popular_games() lists a game that 3 players played this week (got ' + JSON.stringify(r) + ')');
    must(Array.isArray(r) && !r.includes(STAFFG), 'popular_games() leaves out plays by staff and test accounts (a game with 2 players + 1 staff + 1 test account is not listed)');
    const v = await lib.player(b, 'ann', { setup: async x => { await x.ctx.addInitScript(quiet); await x.ctx.addInitScript(noWelcome); } });
    await v.page.evaluate(() => { localStorage.removeItem('gameplay:home'); });
    await v.page.reload(); await v.ready(); await sleep(1500);
    await v.page.evaluate(() => Ameplay.home && Ameplay.home.fetch()).catch(() => {});
    await sleep(1500);
    await v.page.reload(); await v.ready(); await sleep(2500);
    const top = await ids(v, '#grid .card');
    must(top.slice(0, 18).includes(G), 'after the hourly refresh the Popular order of All games shows that game in the first 18 cards (position ' + top.indexOf(G) + ')');
    await v.close();
    const w = await lib.player(b, 'ann', { setup: async x => { await x.ctx.addInitScript(quiet); await x.ctx.addInitScript(noWelcome); await x.ctx.addInitScript(() => { try { localStorage.removeItem('gameplay:home'); } catch (e) {} }); await x.ctx.route(/rpc\/popular_games/, rt => rt.abort()); } });
    await sleep(1500);
    await w.page.evaluate(() => Ameplay.home && Ameplay.home.fetch()).catch(() => {});
    await sleep(800);
    await home(w);
    const fb = await ids(w, '#grid .card');
    must(fb[0] === 'rocket-soccer' && !fb.slice(0, 14).includes(G), 'when the call fails, All games keeps the fixed Popular list (first card ' + fb[0] + ')');
    await w.close();
  },
  async likes(b) {
    const A = 'stack', B = 'sudoku', C = 'pong', NOPLAY = 'reaction';
    const vids = [];
    for (let i = 1; i <= 62; i++) vids.push(await mkUser('hm_v' + i + '@example.com', 'hm_voter' + i));
    const games = `'${A}', '${B}', '${C}', '${NOPLAY}'`;
    sql(`delete from public.game_votes where game_id in (${games})`);
    sql(`delete from public.game_stats where game_id in (${games}) and user_id in (${vids.map(u => `'${u}'`).join(',')})`);
    sql(`delete from private.home_likes_hidden where game_id in (${games})`);
    const vote = (u, g, v, play) => { if (play) sql(`insert into public.game_stats (user_id, game_id, plays, seconds_played, last_played) values ('${u}', '${g}', 2, 90, now()) on conflict (user_id, game_id) do update set plays = 2, seconds_played = 90`); sql(`insert into public.game_votes (game_id, vote, user_id) values ('${g}', ${v}, '${u}')`); };
    for (let i = 0; i < 19; i++) vote(vids[i], A, i === 0 ? -1 : 1, true);
    for (let i = 19; i < 30; i++) vote(vids[i], A, 1, false);
    for (let i = 0; i < 20; i++) vote(vids[i], B, 1, true);
    for (let i = 0; i < 60; i++) vote(vids[i], C, i < 2 ? -1 : 1, true);
    for (let i = 0; i < 25; i++) vote(vids[i], NOPLAY, 1, false);
    const staff = [lib.USERS.dan, lib.USERS.test, lib.USERS.owner].map(x => uidOf(x[0]));
    staff.forEach(u => vote(u, A, 1, true));
    sql(`select private.home_refresh('likes', true)`);
    let L = await lib.api.rpc('game_likes', {});
    const get = (L, g) => (L || []).find(x => x.g === g);
    must(Array.isArray(L) && !get(L, A), 'a game with 19 counted votes shows no rating (11 votes without play time and 3 staff/test votes do not count)');
    must(Array.isArray(L) && !get(L, NOPLAY), 'votes from players who never played the game do not count (25 votes, 0 with play time: no rating)');
    vote(vids[19 + 11], A, 1, true);
    sql(`select private.home_refresh('likes', true)`);
    L = await lib.api.rpc('game_likes', {});
    const a = get(L, A), bb = get(L, B), c = get(L, C);
    must(a && a.n === 20 && a.pct === 95, 'the 20th counted vote shows the rating: 95 % of 20 (got ' + JSON.stringify(a) + ')');
    must(a && bb && c && c.w > bb.w && bb.w > a.w, 'Top rated uses a lower bound: 58 of 60 (97 %) ranks above 20 of 20 (100 %), which ranks above 19 of 20 (' + [c && c.w, bb && bb.w, a && a.w].join(' > ') + ')');
    must(L.every(x => !('h' in x)), 'players do not get the staff-only hidden flag');
    const v = await lib.player(b, 'bob', { setup: async x => { await x.ctx.addInitScript(quiet); await x.ctx.addInitScript(noWelcome); await x.ctx.addInitScript(() => { try { localStorage.removeItem('gameplay:home'); } catch (e) {} }); } });
    await sleep(1500);
    await v.page.evaluate(() => Ameplay.home && Ameplay.home.fetch()).catch(() => {});
    await sleep(1500);
    await v.goto('#/' + A, 2500);
    const t = await v.page.evaluate(() => { const e = document.querySelector('#ginfo .hm-like'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    must(/95 % liked · 20 votes/.test(t), 'the game page shows "95 % liked · 20 votes" in the facts (got "' + t + '")');
    await v.goto('#/' + NOPLAY, 2000);
    must(!(await v.page.$('#ginfo .hm-like')), 'a game without enough counted votes shows no rating on its page');
    await home(v);
    await v.page.click('#fbtn'); await sleep(400);
    const chip = await v.page.$('[data-sort="top"]');
    must(!!chip, 'the Filters panel has a "Top rated" sort');
    if (chip) { await chip.click(); await sleep(900); }
    const order = (await ids(v, '#grid .card')).slice(0, 3);
    must(order.join(',') === [C, B, A].join(','), 'Top rated orders the grid by the lower bound (' + order.join(', ') + ')');
    await v.close();
    const ot = await tok('owner'), bt = await tok('bob');
    let refused = false;
    try { await lib.api.rpc('likes_hide', { p_game: B, p_hide: true }, bt); } catch (e) { refused = /Staff only/.test(e.message); }
    must(refused, 'a player cannot hide a game’s rating');
    const so = await lib.api.rpc('likes_hide', { p_game: B, p_hide: true }, ot);
    must(get(so, B) && get(so, B).h === true, 'staff still see a hidden rating, marked hidden');
    const pl = await lib.api.rpc('game_likes', {}, bt);
    must(!get(pl, B), 'after staff hide it, players no longer get that game’s rating');
    must(+sql(`select count(*) from public.admin_log where action = 'likes_hide' and detail ->> 'game' = '${B}' and at > now() - interval '5 minutes'`) >= 1, 'hiding a rating writes a line in the admin log');
    const sv = await lib.player(b, 'owner', { setup: async x => { await x.ctx.addInitScript(quiet); await x.ctx.addInitScript(noWelcome); await x.ctx.addInitScript(() => { try { localStorage.removeItem('gameplay:home'); } catch (e) {} }); } });
    await sleep(1500);
    await sv.page.evaluate(() => Ameplay.home && Ameplay.home.fetch()).catch(() => {});
    await sleep(1200);
    await sv.goto('#/' + B, 2500);
    const btn = await sv.page.$('#ginfo [data-hmhide="0"]');
    must(!!btn, 'on the game page staff see "Hidden from players · Show"');
    if (btn) { await btn.click(); await sleep(1500); }
    must(!!(await sv.page.$('#ginfo [data-hmhide="1"]')), 'one click shows the rating to players again');
    await sv.close();
    must(!!get(await lib.api.rpc('game_likes', {}, bt), B), 'players get the rating back after staff show it');
  },
  async today(b) {
    const email = 'hm_t' + R + '@example.com';
    await mkUser(email, 'hm_today' + R);
    const v = await signedIn(b, email, { pre: noWelcome });
    await sleep(1500);
    let s = await v.page.evaluate(() => { const t = document.querySelector('#today'); return t && !t.hidden ? { n: t.querySelectorAll('.hm-c').length, c: t.querySelector('.hm-n').textContent, done: t.querySelectorAll('.hm-done').length, below: !!document.querySelector('#continue + #today, #continue ~ #today') } : null; });
    must(s && s.n === 10 && s.done === 0 && /0 of 10/.test(s.c) && s.below, 'the Today row under Continue playing lists the 10 daily games, none played yet (' + JSON.stringify(s) + ')');
    await v.page.click('#today .hm-c[data-id="word-guess"]');
    await v.page.waitForSelector('#frame .g-root', { timeout: 60000 });
    await sleep(2500);
    const f = await v.frame();
    await v.page.mouse.click(f.x + f.w / 2, f.y + f.h / 2);
    await v.page.keyboard.press('KeyA');
    await sleep(800);
    await home(v);
    s = await v.page.evaluate(() => { const t = document.querySelector('#today'); const a = t && t.querySelector('.hm-c[data-id="word-guess"]'); return t ? { c: t.querySelector('.hm-n').textContent, tick: !!(a && a.classList.contains('hm-done') && a.querySelector('.hm-ok')), label: a && a.getAttribute('aria-label') } : null; });
    must(s && s.tick && /1 of 10/.test(s.c), 'playing Wordle from the Today row ticks it and the counter says 1 of 10 (' + JSON.stringify(s) + ')');
    must(s && /played today/.test(s.label || ''), 'a ticked chip tells screen readers it was played today');
    await v.page.evaluate(() => { const r = document.querySelector('#today .hm-row'); r.scrollLeft = 0; });
    const nav = await v.page.$('#today [data-hmnav="1"]:not([hidden])');
    const vis = nav && await nav.isVisible();
    if (vis) { await nav.click(); await sleep(700); }
    const sl = await v.page.evaluate(() => document.querySelector('#today .hm-row').scrollLeft);
    must(vis && sl > 0, 'on a 1366 px screen the arrow scrolls the Today row (scrollLeft ' + sl + ')');
    await v.page.evaluate(() => document.querySelector('#today .hm-c[data-id="connections"]').focus());
    await v.page.keyboard.press('Enter');
    await sleep(2500);
    must(/connections/.test(await v.page.evaluate(() => location.hash + location.pathname)), 'a Today chip opens its game with the keyboard (Enter)');
    const st = await v.ctx.storageState();
    await v.close();
    const shift = () => { const D = Date, off = 864e5; class FD extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } } window.Date = FD; };
    const w = await lib.visitor(b, { storageState: st, init: quiet });
    await w.ctx.addInitScript(shift);
    await w.goto('', 3000);
    s = await w.page.evaluate(() => { const t = document.querySelector('#today'); return t && !t.hidden ? { c: t.querySelector('.hm-n').textContent, done: t.querySelectorAll('.hm-done').length } : null; });
    must(s && s.done === 0 && /0 of 10/.test(s.c), 'the next day (clock moved one day) Wordle is no longer ticked (' + JSON.stringify(s) + ')');
    await w.close();
    const m = await lib.visitor(b, { storageState: st, init: quiet, viewport: { width: 390, height: 844 }, mobile: true });
    await m.goto('', 3000);
    s = await m.page.evaluate(() => { const r = document.querySelector('#today .hm-row'); if (!r) return null; const cs = [...r.children], tops = new Set(cs.map(c => c.offsetTop)); const nav = document.querySelector('#today .hm-nav'); return { one: tops.size === 1, h: r.getBoundingClientRect().height, scroll: r.scrollWidth > r.clientWidth, nav: nav ? getComputedStyle(nav).display : 'none', head: document.querySelector('#today .row-head').getBoundingClientRect().height, over: document.documentElement.scrollWidth <= innerWidth }; });
    must(s && s.one && s.h < 48 && s.scroll && s.nav === 'none' && s.head < 40 && s.over, 'on a 390 px phone the Today row is one line that scrolls sideways, no page overflow (' + JSON.stringify(s) + ')');
    const r0 = await m.page.evaluate(() => document.querySelector('#today .hm-row').scrollLeft);
    const bx = await (await m.page.$('#today .hm-row')).boundingBox();
    await m.page.mouse.move(bx.x + bx.width - 20, bx.y + bx.height / 2);
    await m.page.evaluate(() => document.querySelector('#today .hm-row').scrollBy({ left: 200 }));
    await sleep(500);
    must(await m.page.evaluate(() => document.querySelector('#today .hm-row').scrollLeft) > r0, 'the phone row scrolls');
    await m.close();
  },
  async streak(b) {
    const v0 = await lib.player(b, 'ann', { setup: async x => { await x.ctx.addInitScript(quiet); await x.ctx.addInitScript(noWelcome); } });
    const k = await v0.page.evaluate(() => { const H = Ameplay.home; if (!H) return null; const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }; return { a: H.streakOf([0, 2, 3, 4].map(d)), b: H.streakOf([0, 3, 4, 5].map(d)), c: H.streakOf([0, 2, 3, 4, 6, 7].map(d)), d: H.streakOf([1, 2, 4, 5].map(d)), e: H.streakOf([2, 3].map(d)) }; });
    must(k && k.a === 5, '3 days played, 1 missed, 1 played = streak 5 with the rest day (got ' + (k && k.a) + ')');
    must(k && k.b === 1, 'two days missed in a row resets the streak (got ' + (k && k.b) + ')');
    must(k && k.c === 5, 'only one rest day a week: a second missed day within 7 days ends the streak at 5, not 8 (got ' + (k && k.c) + ')');
    must(k && k.d === 5, 'not having played yet today does not break the streak (got ' + (k && k.d) + ')');
    must(k && k.e === 2, 'a missed yesterday keeps the streak alive without counting it yet (got ' + (k && k.e) + ')');
    await v0.close();
    const email = 'hm_s' + R + '@example.com', uid = await mkUser(email, 'hm_streak' + R);
    sql(`update auth.users set created_at = now() - interval '30 days' where id = '${uid}'`);
    const seed = () => { const d = n => { const x = new Date(); x.setDate(x.getDate() - n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); }; const s = JSON.parse(localStorage.getItem('gameplay:v1') || '{}'); if (s.hmSeeded) return; s.daily = {}; [0, 1, 2, 4, 5].forEach(n => { s.daily[d(n)] = { s: 120, p: 1 }; }); s.hmSeeded = 1; localStorage.setItem('gameplay:v1', JSON.stringify(s)); };
    const A = await signedIn(b, email, { pre: noWelcome });
    await A.page.evaluate(seed);
    await A.page.reload(); await A.ready(); await sleep(1500);
    await A.page.evaluate(() => Ameplay.home.days());
    await sleep(800);
    const na = await A.page.evaluate(() => { const e = document.querySelector('#today .hm-st b'); return e ? +e.textContent : 0; });
    must(na === 6, 'device 1: 5 days played with one rest day shows a streak of 6 on the Today row (got ' + na + ')');
    await A.close();
    const Bd = await signedIn(b, email, { pre: noWelcome });
    await Bd.page.evaluate(() => Ameplay.home.days());
    await sleep(800);
    await Bd.page.evaluate(() => Ameplay.debug.close());
    await sleep(800);
    const nb = await Bd.page.evaluate(() => { const e = document.querySelector('#today .hm-st b'); return e ? +e.textContent : 0; });
    must(nb === na, 'device 2 (same account, no local history) shows the same streak, ' + nb);
    const btn = await Bd.page.$('#today .hm-st');
    if (btn) { await btn.focus(); await Bd.page.keyboard.press('Enter'); await sleep(400); }
    const toast = await Bd.page.evaluate(() => { const t = document.querySelector('#toast'); return t ? t.textContent : ''; });
    must(/days in a row\. One rest day a week/.test(toast), 'the flame explains itself with the keyboard (toast "' + toast + '")');
    await Bd.page.click('#pbtn'); await sleep(300);
    await Bd.page.click('#pmenu [data-go="mprofile"]'); await sleep(900);
    const pf = await Bd.page.evaluate(() => { const e = document.querySelector('#prmodal .hm-pst'); return e ? e.textContent : ''; });
    must(new RegExp('^' + na + ' days in a row$').test(pf), 'the profile shows the same streak ("' + pf + '")');
    await Bd.close();
    const t = (await lib.api.login(email, P)).access_token;
    const today = sql(`select to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD')`);
    const r = await lib.api.rpc('play_days_sync', { p_days: ['2020-01-01', '2099-01-01', '2026-02-31', 'nope', today] }, t);
    must(Array.isArray(r) && !r.includes('2020-01-01') && !r.includes('2099-01-01') && r.includes(today), 'play_days_sync keeps only real days between account creation and tomorrow');
    let big = false;
    try { await lib.api.rpc('play_days_sync', { p_days: Array.from({ length: 401 }, () => today) }, t); } catch (e) { big = /Bad days/.test(e.message); }
    must(big, 'more than 400 days in one call is refused');
    let lim = false;
    let calls = 0;
    for (let i = 0; i < 120 && !lim; i++) { calls++; try { await lib.api.rpc('play_days_sync', { p_days: [today] }, t); } catch (e) { lim = /rate_limited/.test(e.message); } }
    must(lim, 'writing play days is rate limited (refused after ' + calls + ' calls in an hour)');
    let read = false;
    try { read = Array.isArray(await lib.api.rpc('play_days_sync', {}, t)); } catch (e) {}
    must(read, 'reading play days still works when writing is rate limited');
    let anon = false;
    try { await lib.api.rpc('play_days_sync', { p_days: [today] }); } catch (e) { anon = true; }
    must(anon, 'play days need a signed-in account');
    let direct = false;
    try { const x = await lib.api.rest('play_days?select=*', { method: 'GET', token: t }); direct = Array.isArray(x) && x.length === 0; } catch (e) { direct = true; }
    must(direct, 'the play_days table cannot be read directly');
  },
  async data(b) {
    const email = 'hm_d' + R + '@example.com', uid = await mkUser(email, 'hm_data' + R);
    const t = (await lib.api.login(email, P)).access_token;
    const today = sql(`select to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD')`);
    await lib.api.rpc('play_days_sync', { p_days: [today] }, t);
    await lib.api.rpc('vote_game', { p_game: 'stack', p_vote: 1 }, t);
    const ex = await lib.api.rpc('export_my_data', {}, t);
    must(ex && Array.isArray(ex.play_days) && ex.play_days.includes(today) && Array.isArray(ex.game_votes) && ex.game_votes.some(x => x.game === 'stack'), '"Download my data" includes play days and game votes');
    await lib.api.rpc('delete_my_account', {}, t);
    must(+sql(`select count(*) from public.play_days where user_id = '${uid}'`) === 0, 'deleting the account removes its play days');
  },
  async switches(b) {
    const old = sql(`select features::text from public.site_flags where id = 1`);
    const OFF = ['today', 'popular', 'streak', 'welcome', 'likes'];
    try {
      sql('update public.site_flags set features = features || $j$' + JSON.stringify(Object.fromEntries(OFF.map(k => [k, { mode: 'off' }]))) + '$j$::jsonb where id = 1');
      must(await lib.api.rpc('popular_games', {}) === null, 'switch "popular" off: popular_games() gives nothing (the page keeps the fixed list)');
      const lk = await lib.api.rpc('game_likes', {});
      must(Array.isArray(lk) && lk.length === 0, 'switch "likes" off: game_likes() is empty');
      must(await lib.api.rpc('play_days_sync', { p_days: ['2026-01-01'] }, await tok('bob')) === null, 'switch "streak" off: play_days_sync stores nothing');
      const v = await lib.player(b, 'ann', { setup: async x => { await x.ctx.addInitScript(quiet); await x.ctx.addInitScript(() => { try { localStorage.removeItem('gameplay:welcome'); } catch (e) {} }); } });
      await sleep(4000);
      await home(v);
      const st = await v.page.evaluate(() => ({ today: !!document.querySelector('#today:not([hidden])'), wel: !!document.querySelector('#hmwel:not([hidden])'), streak: Ameplay.home.streak(), on: Ameplay.debug.ops ? Ameplay.debug.ops.on('today') : null }));
      must(st.on === false && !st.today, 'switch "today" off: no Today row on the home page (' + JSON.stringify(st) + ')');
      await v.page.click('#fbtn'); await sleep(400);
      must(!(await v.page.$('[data-sort="top"]')), 'switch "likes" off: no "Top rated" sort');
      await v.page.keyboard.press('Escape');
      await v.goto('#/stack', 2000);
      must(!(await v.page.$('#ginfo .hm-like')), 'switch "likes" off: no players’ opinion on the game page');
      await v.close();
    } finally {
      sql('update public.site_flags set features = $j$' + old + '$j$::jsonb where id = 1');
    }
    must(Array.isArray(await lib.api.rpc('popular_games', {})), 'switches back on: popular_games() answers again');
  },
  async welcome(b) {
    const email = 'hm_w' + R + '@example.com';
    await mkUser(email, 'hm_new' + R);
    const v = await signedIn(b, email);
    await v.page.waitForSelector('#hmwel:not([hidden])', { timeout: 30000 }).catch(() => {});
    let s = await v.page.evaluate(() => { const w = document.querySelector('#hmwel'); return w && !w.hidden ? { h: w.querySelector('h2').textContent, likes: w.querySelectorAll('[data-hmlike]').length, goals: w.querySelectorAll('.hm-g').length, done: w.querySelectorAll('.hm-g.hm-done').length, first: w === document.querySelector('#vHome > section:not([hidden])') } : null; });
    must(s && s.h === 'Welcome to gameplay' && s.likes === 5 && s.goals === 3 && s.done === 0 && s.first, 'a new player sees the welcome at the top of the home page with 5 likes and 3 goals (' + JSON.stringify(s) + ')');
    const racing = () => v.page.evaluate(() => [...document.querySelectorAll('#grid .card')].slice(0, 10).filter(a => { const g = Ameplay.debug.games.find(x => x.id === a.dataset.id); return g && g.info.genres.some(k => k === 'Racing' || k === 'Runner'); }).length);
    const r0 = await racing();
    await v.page.click('[data-hmlike="racing"]');
    await sleep(800);
    const r1 = await racing();
    must(r1 >= 5 && r1 >= r0 + 3, 'choosing "Racing" brings racing games to the top of All games (' + r0 + ' then ' + r1 + ' of the first 10)');
    must(await v.page.evaluate(() => document.querySelector('[data-hmlike="racing"]').getAttribute('aria-pressed')) === 'true', 'the chosen like shows as pressed');
    for (const id of ['word-guess', 'stack', '2048']) {
      await v.page.evaluate(i => Ameplay.debug.open(i), id);
      await v.page.waitForSelector('#frame .g-root', { timeout: 60000 });
      await sleep(2000);
      const f = await v.frame();
      await v.page.mouse.click(f.x + f.w / 2, f.y + f.h / 2);
      await v.page.keyboard.press('KeyA');
      await sleep(600);
      await home(v);
    }
    s = await v.page.evaluate(() => { const w = document.querySelector('#hmwel'); return w && !w.hidden ? { h: w.querySelector('h2').textContent, done: [...w.querySelectorAll('.hm-g.hm-done')].map(x => x.dataset.hmw), c: w.querySelector('.hm-n').textContent } : null; });
    must(s && s.done.includes('play3') && s.done.includes('daily') && !s.done.includes('friend') && /2 of 3/.test(s.c), 'the goals tick as the player plays: 3 games and a daily puzzle done, friend not yet (' + JSON.stringify(s) + ')');
    await v.page.reload(); await v.ready(); await sleep(2500);
    s = await v.page.evaluate(() => { const w = document.querySelector('#hmwel'); return w && !w.hidden ? { h: w.querySelector('h2').textContent, likes: w.querySelectorAll('[data-hmlike]').length } : null; });
    must(s && s.h === 'Getting started' && s.likes === 0, 'on the next visit only the goals remain, as "Getting started" (' + JSON.stringify(s) + ')');
    const me = uidOf(email), ann = uidOf(lib.USERS.ann[0]);
    sql(`insert into public.friends (user_id, friend_id) values ('${me}', '${ann}'), ('${ann}', '${me}') on conflict do nothing`);
    await v.page.reload(); await v.ready();
    await v.page.waitForFunction(() => { const w = document.querySelector('#hmwel'); return !w || w.hidden; }, null, { timeout: 30000 }).catch(() => {});
    s = await v.page.evaluate(() => ({ hidden: !document.querySelector('#hmwel') || document.querySelector('#hmwel').hidden, st: JSON.parse(localStorage.getItem('gameplay:welcome') || '{}').s }));
    must(s.hidden && s.st === 'done', 'with a friend added all goals are done and the welcome goes away for good (' + JSON.stringify(s) + ')');
    await v.close();
    const e2 = 'hm_k' + R + '@example.com';
    await mkUser(e2, 'hm_skip' + R);
    const w = await signedIn(b, e2);
    await w.page.waitForSelector('#hmwel:not([hidden])', { timeout: 30000 }).catch(() => {});
    const sk = await w.page.$('#hmwel [data-hmw="skip"]');
    if (sk) { await sk.focus(); await w.page.keyboard.press('Enter'); }
    await sleep(500);
    await w.page.reload(); await w.ready(); await sleep(3000);
    must(!!sk && await w.page.evaluate(() => !document.querySelector('#hmwel') || document.querySelector('#hmwel').hidden), 'Skip (with the keyboard) hides the welcome for good');
    await w.close();
    const r = await lib.player(b, 'ann', { setup: async x => { await x.ctx.addInitScript(quiet); await x.ctx.addInitScript(() => { try { localStorage.removeItem('gameplay:welcome'); } catch (e) {} }); } });
    await sleep(4000);
    must(await r.page.evaluate(() => !document.querySelector('#hmwel') || document.querySelector('#hmwel').hidden), 'a returning player with games played never sees the welcome');
    await r.close();
  }
};

(async () => {
  const b = await lib.launch();
  try {
    for (const k of Object.keys(T)) {
      if (ONLY.length && !ONLY.includes(k)) continue;
      const n0 = out.length + fail.length;
      try { await T[k](b); } catch (e) { fail.push(k + ': ' + String(e && e.stack || e).slice(0, 400)); }
      console.log('[' + k + '] ' + (out.length + fail.length - n0) + ' checks');
    }
  } finally { await b.close(); }
  out.forEach(m => console.log('PASS ' + m));
  fail.forEach(m => console.log('FAIL ' + m));
  console.log(fail.length ? 'home: ' + fail.length + ' FAILED, ' + out.length + ' passed' : 'PASS home: ' + out.length + ' checks');
  process.exit(fail.length ? 1 : 0);
})();
