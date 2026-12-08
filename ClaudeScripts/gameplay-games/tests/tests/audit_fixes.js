const lib = require('../lib.js');
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atqc', q]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const GAME = process.env.AUDIT_GAME || 'snake', OFF = process.env.AUDIT_OFF || 'stack';
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const out = [], fail = [];
const must = (ok, m) => { (ok ? out : fail).push(m); };
const tok = async who => (await lib.api.login(lib.USERS[who][0], lib.USERS[who][1])).access_token;
const lang = l => v => v.ctx.addInitScript(x => { try { localStorage.setItem('gameplay:lang', x); } catch (e) {} }, l);
const player0 = lib.player;
lib.player = (b, who, o = {}) => player0(b, who, Object.assign({}, o, { setup: async v => { await v.ctx.addInitScript(() => { try { localStorage.setItem('gameplay:seen', '999'); } catch (e) {} }); if (o.setup) await o.setup(v); } }));
const T = {
  async enter(b) {
    const v = await lib.player(b, 'ann');
    let g = null;
    for (const id of ['2048', 'stack', 'reaction', 'flap-bird', 'whack-a-mole', 'snake']) { await v.goto('#/' + id, 1500); if (await v.page.waitForSelector('#frame .g-overlay.show', { timeout: 6000 }).then(() => true, () => false)) { g = id; break; } }
    if (!g) { fail.push('enter: no game with a start overlay found'); await v.close(); return; }
    const other = await v.page.evaluate(() => { const a = document.querySelector('#more a[href]'); if (!a) return null; a.focus(); return a.getAttribute('href'); });
    await v.page.keyboard.press('Enter');
    await sleep(2000);
    const h = await v.page.evaluate(() => location.hash);
    must(!!other && h === other, 'Enter on a focused "More like this" game opens that game instead of pressing the game’s Play button (went to ' + h + ', expected ' + other + ')');
    await v.close();
  },
  async title(b) {
    const v = await lib.player(b, 'ann', { setup: lang('fr') });
    await v.goto('#/' + GAME, 2500);
    const t = await v.page.evaluate(() => document.title);
    must(!/free online/i.test(t) && /gratuitement/.test(t), 'the French tab title of a game is fully French (' + t + ')');
    await v.close();
  },
  async frozen(b) {
    const v = await lib.player(b, 'ann', { setup: lang('fr') });
    await v.goto('', 1500);
    await v.page.evaluate(() => gpI18n.set('en'));
    await sleep(600);
    await v.page.click('#sbtn'); await sleep(200); await v.page.click('#clopen'); await sleep(800);
    const h = await v.page.evaluate(() => { const e = document.querySelector('#clpt'); return e ? e.textContent : ''; });
    must(h === "What's new", 'after switching from French to English, the "What’s new" panel is in English (' + h + ')');
    await v.close();
    const w = await lib.player(b, 'ann', { setup: lang('en') });
    await w.goto('', 1500);
    const onl = await w.page.evaluate(() => { gpI18n.set('fr'); return new Promise(r => setTimeout(() => r((document.querySelector('#onl') || {}).textContent || ''), 800)); });
    must(/en ligne/.test(onl), 'the "online" counter in the top bar follows a language change (' + onl.trim() + ')');
    await w.page.evaluate(() => gpI18n.set('en'));
    await w.close();
  },
  async fullscreen(b) {
    const t = await tok('owner');
    const before = await lib.api.rpc('get_site_flags', {}, t);
    await lib.api.rpc('admin_set_site_flags', { p_flags: Object.assign({}, before, { disabled_games: [OFF] }) }, t);
    try {
      const v = await lib.player(b, 'ann');
      await v.goto('#/' + OFF, 2500);
      await v.page.waitForSelector('#frame .sf-off', { timeout: 20000 });
      await v.page.click('#gamebox [data-fs]').catch(() => v.page.evaluate(() => document.querySelector('[data-fs]').click()));
      await sleep(1200);
      const on = await v.page.evaluate(() => document.body.classList.contains('fs-on'));
      await v.page.evaluate(() => { location.hash = '#/'; });
      await sleep(1500);
      const st = await v.page.evaluate(() => ({ body: document.body.classList.contains('fs-on'), box: document.querySelector('#gamebox').classList.contains('fs'), fs: !!document.fullscreenElement }));
      must(on && !st.body && !st.box && !st.fs, 'leaving a switched-off game in fullscreen leaves fullscreen (entered: ' + on + ', after: ' + JSON.stringify(st) + ')');
      await v.close();
    } finally { await lib.api.rpc('admin_set_site_flags', { p_flags: before }, t); }
  },
  async signout(b) {
    const ta = await tok('ann');
    const ids = sql("select id from public.tickets where user_id = (select id from public.profiles where username = 'ann_player') order by id desc limit 2").split('\n').filter(Boolean);
    if (ids.length < 2) { await lib.api.rpc('ticket_create', { p_subject: 'Audit ticket one', p_body: 'first ticket for the audit test' }, ta); await lib.api.rpc('ticket_create', { p_subject: 'Audit ticket two', p_body: 'second ticket for the audit test' }, ta); }
    const v = await lib.player(b, 'ann', { fresh: true });
    await v.goto('', 1500);
    const name = await v.page.evaluate(() => (document.querySelector('[data-pname]') || {}).textContent || '');
    await v.page.click('#pbtn'); await sleep(200); await v.page.click('#pmenu [data-go="msupport"]');
    await v.page.waitForSelector('#tks .tk-item', { timeout: 20000 });
    await v.page.click('#tks .tk-item'); await sleep(1500);
    const subj = await v.page.evaluate(() => document.querySelector('#tks .tk-subj').textContent);
    await v.page.fill('#tks .tk-comp textarea', 'draft that must not leak');
    await v.page.keyboard.press('Escape'); await sleep(300);
    await v.page.click('#pbtn'); await sleep(200); await v.page.click('#pmenu [data-go="msignout"]'); await sleep(300);
    await v.page.click('#sgmodal #dosignout'); await sleep(2500);
    const after = await v.page.evaluate(() => ({ prof: localStorage.getItem('gameplay:profile') || '', pname: (document.querySelector('[data-pname]') || {}).textContent || '' }));
    must(!!name && after.prof.indexOf(name) < 0 && after.pname !== name, 'signing out forgets the previous player’s name on this browser (stored: ' + after.prof.slice(0, 60) + ', shown: ' + after.pname + ')');
    await v.login(lib.USERS.bob[0], lib.USERS.bob[1]);
    await v.page.click('#pbtn'); await sleep(200); await v.page.click('#pmenu [data-go="msupport"]'); await sleep(2500);
    const tk = await v.page.evaluate(() => { const m = document.querySelector('#tks .tk-main'), ta = document.querySelector('#tks .tk-comp textarea'); return { open: !!m && !m.hidden, subj: (document.querySelector('#tks .tk-subj') || {}).textContent || '', draft: ta ? ta.value : '', text: document.querySelector('#tks').innerText }; });
    must(!tk.open && !tk.draft && tk.text.indexOf(subj) < 0, 'the next account on the same browser does not see the previous player’s open ticket or draft (open: ' + tk.open + ', draft: "' + tk.draft + '")');
    await v.close();
  },
  async whatsnew(b) {
    const v = await lib.player(b, 'cat');
    await v.goto('', 1500);
    await v.page.click('#sbtn'); await sleep(250); await v.page.click('#clopen'); await sleep(900);
    let inside = true;
    for (let i = 0; i < 14; i++) { await v.page.keyboard.press(i % 5 === 4 ? 'Shift+Tab' : 'Tab'); inside = inside && await v.page.evaluate(() => !!document.activeElement.closest('#clp')); }
    await v.page.keyboard.press('Escape'); await sleep(600);
    const back = await v.page.evaluate(() => document.activeElement && document.activeElement.id);
    must(inside && back === 'sbtn', 'keyboard focus stays inside "What’s new" while it is open and goes back to the settings button when it closes (inside: ' + inside + ', after: ' + back + ')');
    await v.close();
  },
  async legal(b) {
    const v = await lib.visitor(b);
    await v.goto('', 1500);
    await v.consent(); await sleep(600);
    await v.page.locator('[data-aulegal="terms"]:visible').first().focus();
    await v.page.keyboard.press('Enter'); await sleep(1500);
    const open = await v.page.evaluate(() => !document.querySelector('#lgsheet').hidden);
    let inside = true;
    for (let i = 0; i < 9; i++) { await v.page.keyboard.press(i % 3 === 2 ? 'Shift+Tab' : 'Tab'); inside = inside && await v.page.evaluate(() => !!document.activeElement.closest('#lgsheet')); }
    await v.page.keyboard.press('Escape'); await sleep(600);
    const back = await v.page.evaluate(() => { const a = document.activeElement; return a ? a.getAttribute('data-aulegal') || a.id || a.tagName : ''; });
    must(open && inside && back === 'terms', 'keyboard focus stays inside the Terms sheet opened from sign-up and goes back to the Terms link when it closes (open: ' + open + ', inside: ' + inside + ', after: ' + back + ')');
    await v.close();
  },
  async offsignout(b) {
    const v = await lib.player(b, 'cat', { fresh: true });
    await v.goto('', 2000);
    const had = await v.page.evaluate(() => { const k = Object.keys(localStorage).find(k => /^sb-.*auth/.test(k)); if (!k) return false; const s = JSON.parse(localStorage.getItem(k)); s.expires_at = Math.floor(Date.now() / 1000) - 60; localStorage.setItem(k, JSON.stringify(s)); return true; });
    await v.page.route(/\/auth\/v1\//, r => r.abort());
    await v.page.click('#pbtn'); await sleep(200); await v.page.click('#pmenu [data-go="msignout"]'); await sleep(300);
    await v.page.click('#sgmodal #dosignout');
    const t0 = Date.now();
    let left = true;
    while (left && Date.now() - t0 < 15000) { await sleep(1000); left = await v.page.evaluate(() => Object.keys(localStorage).some(k => /^sb-.*auth/.test(k))); }
    must(had && !left, 'signing out with an expired session and no connection still forgets the account on this browser within 15 s (session kept: ' + left + ', ' + Math.round((Date.now() - t0) / 1000) + ' s)');
    await v.close();
  },
  async oldlink(b) {
    const v = await lib.player(b, 'cat');
    await v.goto('', 1500);
    await v.page.goto(new URL('?gpauth=email&error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired#/', lib.BASE).href);
    await sleep(6000);
    const st = await v.page.evaluate(() => { const vis = e => !!e && !!e.getClientRects().length && !e.closest('[hidden]'); const n = [...document.querySelectorAll('.note.bad, .au-err')].filter(vis).map(e => e.textContent.trim()).filter(Boolean); return { notes: n, url: location.search }; });
    must(st.notes.some(t => /link|expired/i.test(t)) && !/error/.test(st.url), 'a signed-in player who opens an expired email link still sees why it failed (' + JSON.stringify(st) + ')');
    await v.close();
  },
  async staffcap() {
    const t = await tok('owner'), ta = await tok('ann');
    const q = "select id from public.tickets where user_id = (select id from public.profiles where username = 'ann_player') order by id desc limit 1";
    if (!sql(q)) await lib.api.rpc('ticket_create', { p_subject: 'Audit ticket one', p_body: 'first ticket for the audit test' }, ta);
    const tid = +sql(q);
    let ok = 0, err = '';
    try {
      for (let i = 0; i < 45; i++) { try { await lib.api.rpc('ticket_send', { p_ticket: tid, p_body: 'staff reply ' + i, p_files: [] }, t); ok++; } catch (e) { err = String(e && e.message || e).slice(0, 80); break; } }
      must(ok === 45, 'staff can send 45 ticket replies in a row (' + ok + ' sent' + (err ? ', then: ' + err : '') + ')');
      let n = 0; err = '';
      for (let i = 0; i < 6; i++) { try { await lib.api.rpc('idea_create', { p_kind: 'improvement', p_title: 'Staff idea ' + Date.now() + ' ' + i, p_body: 'Audit check that staff are not limited ' + i, p_files: [] }, t); n++; } catch (e) { err = String(e && e.message || e).slice(0, 80); break; } }
      must(n === 6, 'staff can post 6 ideas in an hour (' + n + ' posted' + (err ? ', then: ' + err : '') + ')');
      let p = 0;
      for (let i = 0; i < 6; i++) { try { await lib.api.rpc('idea_create', { p_kind: 'improvement', p_title: 'Player idea ' + Date.now() + ' ' + i, p_body: 'Audit check that players are still limited ' + i, p_files: [] }, ta); p++; } catch (e) { break; } }
      must(p <= 5, 'a player is still held to 5 ideas an hour (' + p + ' posted)');
    } finally { sql("delete from public.ideas where title like 'Staff idea %' or title like 'Player idea %'"); }
  },
  async space(b) {
    const v = await lib.player(b, 'cat');
    await v.goto('#/' + GAME, 2500);
    await v.page.waitForSelector('#frame .g-root', { timeout: 30000 }).catch(() => {});
    await v.page.keyboard.press('Shift');
    await v.page.focus('#pCtl');
    const fv = await v.page.evaluate(() => document.activeElement.id + ':' + document.activeElement.matches(':focus-visible'));
    await v.page.keyboard.press('Space'); await sleep(900);
    const open = await v.page.evaluate(() => !document.querySelector('#ctlmodal').hidden);
    must(open, 'Space on a keyboard-focused play bar button presses it, here Controls (' + fv + ')');
    await v.close();
  },
  async ownso(b) {
    const v = await lib.player(b, 'owner', { fresh: true });
    await v.goto('#/admin', 500);
    await v.page.waitForSelector('#adt tbody tr[data-uid]', { timeout: 30000 });
    await v.page.evaluate(() => { const r = [...document.querySelectorAll('#adt tbody tr[data-uid]')].find(r => r.textContent.includes('@tester1') || r.textContent.includes('@owner')); if (r) r.click(); });
    await sleep(1500);
    const who = await v.page.evaluate(() => document.querySelector('#adpu').textContent);
    await v.page.route(/rpc\/admin_sign_out/, r => r.fulfill({ status: 503, contentType: 'application/json', body: '{"message":"Service unavailable"}' }));
    await v.page.click('#adso'); await sleep(300); await v.page.click('#adso'); await sleep(6000);
    const st = await v.page.evaluate(() => ({ kept: Object.keys(localStorage).some(k => /^sb-.*auth/.test(k)), note: (document.querySelector('#adson') || {}).textContent || '' }));
    must(st.kept, 'a failed "Sign out everywhere" on the admin’s own card does not sign the admin out (' + who.trim() + ', note: ' + st.note.trim() + ')');
    await v.close();
  },
  async update(b) {
    const v = await lib.player(b, 'cat');
    let n = 0;
    await v.page.route(u => u.href === new URL('', lib.BASE).href, r => { if (r.request().method() !== 'HEAD') return r.continue(); n++; return n === 1 ? r.fulfill({ status: 200, headers: { etag: '"same-version"' }, body: '' }) : r.fulfill({ status: 405, body: '' }); });
    await v.goto('', 6000);
    await v.page.evaluate(() => Ameplay.debug.site.check()); await sleep(2500);
    const st = await v.page.evaluate(() => !document.querySelector('#upbar').hidden);
    must(n >= 2 && !st, 'the "new version" bar does not appear when the server stops sending a version tag (' + n + ' checks, bar shown: ' + st + ')');
    await v.close();
  },
  async flagsorder(b) {
    const v = await lib.player(b, 'cat');
    let n = 0;
    await v.page.route(/rpc\/get_site_flags/, async r => { const k = ++n; if (k === 1) await sleep(3500); await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ maintenance: false, banner: k === 1 ? 'Older answer' : 'Newer answer', banner_level: 'info', disabled_games: [] }) }); });
    await v.goto('', 300);
    await v.page.waitForFunction(() => window.Ameplay && Ameplay.debug && Ameplay.debug.site, null, { timeout: 20000 });
    await sleep(300);
    await v.page.evaluate(() => Ameplay.debug.site.load());
    await sleep(5000);
    const f = await v.page.evaluate(() => (Ameplay.debug.site.flags() || {}).banner);
    must(n >= 2 && f === 'Newer answer', 'a slow older answer about site switches does not overwrite a newer one (' + n + ' requests, kept: ' + f + ')');
    await v.close();
  },
  async listback(b) {
    const v = await lib.player(b, 'owner');
    await v.page.setViewportSize({ width: 420, height: 820 });
    await v.goto('#/admin', 500);
    await v.page.waitForSelector('[data-adtab="tickets"]', { timeout: 30000 });
    await v.page.evaluate(() => document.querySelector('[data-adtab="tickets"]').click());
    await v.page.waitForSelector('#tka .tk-item', { timeout: 20000 });
    await v.page.click('#tka .tk-item'); await sleep(1500);
    await v.page.evaluate(() => { const b = [...document.querySelectorAll('#tka [data-tk="back"]')].find(x => x.getClientRects().length); if (b) b.focus(); });
    await v.page.keyboard.press('Enter'); await sleep(800);
    const a = await v.page.evaluate(() => { const e = document.activeElement; return e === document.body ? 'body' : e.tagName + '#' + e.id + '.' + e.className + '|' + (e.textContent || '').trim().slice(0, 30); });
    const sorts = await v.page.evaluate(() => { const t = document.querySelector('#adt thead th[aria-sort]'), bt = document.querySelector('#adt thead button[aria-sort]'); return { th: !!t, button: !!bt, item: !!document.querySelector('.tk-item[role="listitem"]') }; });
    must(/tk-item/.test(a), 'after "All tickets" with the keyboard, focus lands on the ticket list (' + a + ')');
    must(sorts.th && !sorts.button && !sorts.item, 'sort state is on the column headers and ticket rows stay buttons for screen readers (' + JSON.stringify(sorts) + ')');
    await v.close();
  },
  async authlabel(b) {
    const v = await lib.visitor(b);
    await v.goto('', 1500);
    await v.consent(); await sleep(600);
    const st = () => v.page.evaluate(() => { const m = document.querySelector('#aumodal'), l = document.getElementById(m.getAttribute('aria-labelledby')), h = [...m.querySelectorAll('h3')].find(x => x.getClientRects().length); return { label: l ? l.textContent.trim() : '', shown: h ? h.textContent.trim() : '' }; });
    const a = await st();
    await v.page.click('[data-aumode="in"]'); await sleep(700);
    const c = await st();
    await v.page.click('#auforgot'); await sleep(700);
    const d = await st();
    must([a, c, d].every(x => x.label && x.label === x.shown), 'the sign-in dialog is named after the heading on screen (' + JSON.stringify([a, c, d]) + ')');
    await v.close();
  },
  async initial(b) {
    const old = sql("select coalesce(quote_literal(display_name), 'null') from public.profiles where username = 'cat_player'") || 'null';
    sql("update public.profiles set display_name = '🎮 Cat' where username = 'cat_player'");
    try {
      const v = await lib.player(b, 'cat');
      await v.goto('', 3000);
      const pics = await v.page.evaluate(() => [...document.querySelectorAll('[data-pic]')].map(e => e.textContent).filter(Boolean));
      const bad = pics.filter(t => /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(t));
      must(pics.length && !bad.length && pics.every(t => t === '🎮'), 'a display name starting with an emoji shows that emoji as the avatar letter, not a broken character (' + JSON.stringify(pics.map(t => [...t].map(c => c.codePointAt(0).toString(16)).join(' '))) + ')');
      await v.close();
    } finally { sql("update public.profiles set display_name = " + old + " where username = 'cat_player'"); }
  },
  async bignum(b) {
    const v = await lib.player(b, 'eve', { setup: w => w.ctx.addInitScript(() => { try { localStorage.setItem('gameplay:lang', 'fr'); const x = JSON.parse(localStorage.getItem('gameplay:v1') || '{}'); x.best = Object.assign(x.best || {}, { '2048': 123456 }); localStorage.setItem('gameplay:v1', JSON.stringify(x)); } catch (e) {} }) });
    await v.goto('#/2048', 3000);
    const want = await v.page.evaluate(() => new Intl.NumberFormat('fr', { notation: 'compact', maximumFractionDigits: 1 }).format(123456));
    let best = await v.page.evaluate(() => (document.querySelector('#pBest') || {}).textContent || '');
    if (best.trim() === '—') { await v.page.reload(); await v.ready(); await sleep(3000); best = await v.page.evaluate(() => (document.querySelector('#pBest') || {}).textContent || ''); }
    must(best.trim() === want.trim(), 'a big best score is written the French way on a French page (' + best + ', expected ' + want + ')');
    await v.page.evaluate(() => { try { gpI18n.set('en'); } catch (e) {} });
    await v.close();
  },
  async favcount(b) {
    const ids = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'games', 'order.json'), 'utf8')).filter(x => x.listed !== false).slice(0, 45).map(x => typeof x === 'string' ? x : x.ids[0]);
    const uid = sql("select id from public.profiles where username = 'eve_player'") || sql("select id from public.profiles where id = (select id from auth.users where email = '" + lib.USERS.eve[0] + "')");
    sql("delete from public.favourites where user_id = '" + uid + "'; insert into public.favourites (user_id, game_id) select '" + uid + "', unnest(array[" + ids.map(i => "'" + i + "'").join(',') + "]) on conflict do nothing");
    try {
      const v = await lib.player(b, 'eve', { setup: lang('en') });
      await v.goto('', 4000);
      const st = await v.page.evaluate(() => ({ n: (document.querySelector('#favn') || {}).textContent, cards: document.querySelectorAll('#favrail .card, #favrail a').length }));
      must(st.n === String(ids.length) && st.cards === ids.length, 'the favourites row shows and counts every favourite, not at most 40 (' + JSON.stringify(st) + ', ' + ids.length + ' saved)');
      await v.close();
    } finally { sql("delete from public.favourites where user_id = '" + uid + "'"); }
  },
  async syncdate(b) {
    const v = await lib.player(b, 'cat', { setup: lang('en') });
    await v.goto('', 4000);
    const at = Date.UTC(2026, 0, 15, 12, 0);
    await v.ctx.addInitScript(at => { try { const s = JSON.parse(localStorage.getItem('gameplay:sync') || '{}'); s.at = at; localStorage.setItem('gameplay:sync', JSON.stringify(s)); } catch (e) {} }, at);
    await v.page.route(/rpc\/sync_game_stats/, () => {});
    await v.page.reload(); await v.ready(); await sleep(2500);
    await v.page.click('#sbtn'); await sleep(250); await v.page.click('#smenu [data-pane="account"]'); await sleep(800);
    const r = await v.page.evaluate(at => ({ note: document.querySelector('#ausync').textContent, mon: new Intl.DateTimeFormat('en', { month: 'short' }).format(at) }), at);
    must(r.note.includes(r.mon) && /15/.test(r.note), 'a sync from another day says the date, not only the time (' + r.note + ')');
    await v.close();
  },
  async gisblock(b) {
    const fs = require('fs'), f = process.env.STAGE_JSON, o = f && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
    const api = (process.env.STAGE_SB_URL || o.API_URL || 'http://127.0.0.1:54321').replace(/\/+$/, '');
    for (const mode of ['abort', 'hang']) {
      const v = await lib.visitor(b, { init: () => { try { localStorage.setItem('gameplay:lang', 'en'); } catch (e) {} Object.defineProperty(window, '__gpSbUrl', { get: () => 'https://relay.test', set: () => {}, configurable: false }); } });
      await v.page.route(/^https:\/\/relay\.test\//, async r => { try { const q = r.request(); const res = await r.fetch({ url: q.url().replace('https://relay.test', api) }); if (/\/auth\/v1\/settings/.test(q.url())) { const j = await res.json(); j.external = Object.assign({}, j.external, { google: true }); await r.fulfill({ response: res, body: JSON.stringify(j) }); } else await r.fulfill({ response: res }); } catch (e) { await r.abort().catch(() => {}); } });
      await v.page.route(/accounts\.google\.com\/gsi\/client/, r => mode === 'abort' ? r.abort() : null);
      await v.goto('', 1500);
      await v.consent();
      await v.page.waitForSelector('#aumodal:not([hidden])', { timeout: 60000 });
      const route = await v.page.evaluate(() => Ameplay.debug.site.route().api);
      await v.page.evaluate(() => { const g = [...document.querySelectorAll('[data-auth="google"]')].find(x => x.getClientRects().length); if (g) g.click(); });
      await sleep(mode === 'abort' ? 3000 : 10000);
      const st = await v.page.evaluate(() => ({ note: [...document.querySelectorAll('#aumodal .note')].map(n => n.textContent.trim()).filter(Boolean).join(' | '), toast: (document.querySelector('#toast') || {}).textContent || '' }));
      must(/blocked on this network/.test(st.note + st.toast), 'Google button with the relay and the Google script ' + (mode === 'abort' ? 'blocked' : 'never answering') + ' tells the player to use email (route ' + route + ', ' + JSON.stringify(st) + ')');
      await v.close();
    }
  },
  async savesleak(b) {
    const uid = sql("select id from public.profiles where username = 'cat_player'");
    sql("insert into public.game_saves (user_id, game_id, data, updated_at) values ('" + uid + "', '2048', '{\"audit\":\"cat save\"}', now() + interval '1 minute') on conflict (user_id, game_id) do update set data = excluded.data, updated_at = excluded.updated_at");
    let seen = 0;
    try {
      const v = await lib.player(b, 'cat', { fresh: true, setup: w => w.page.route(/game_saves\?select=game_id,data/, async r => { seen++; await sleep(7000); await r.continue().catch(() => {}); }) });
      for (let i = 0; i < 40 && !seen; i++) await sleep(250);
      await v.page.click('#pbtn'); await sleep(200); await v.page.click('#pmenu [data-go="msignout"]'); await sleep(300);
      await v.page.click('#sgmodal #dosignout'); await sleep(9000);
      const st = await v.page.evaluate(() => ({ save: localStorage.getItem('gameplay:save:2048'), signed: Ameplay.account.signedIn }));
      must(seen && !st.signed && !st.save, 'a cloud save that arrives after sign-out is not written into the browser (' + JSON.stringify(Object.assign({ seen }, st)) + ')');
      await v.close();
      const w = await lib.player(b, 'cat', { fresh: true });
      let got = null;
      for (let i = 0; i < 30 && !got; i++) { await sleep(500); got = await w.page.evaluate(() => localStorage.getItem('gameplay:save:2048')); }
      must(/cat save/.test(got || ''), 'the same cloud save still arrives when the player stays signed in (' + got + ')');
      await w.close();
    } finally { sql("delete from public.game_saves where user_id = '" + uid + "' and game_id = '2048'"); }
  },
  async switchacct(b) {
    const aid = sql("select id from public.profiles where username = 'ann_player'"), bob = await lib.api.login(lib.USERS.bob[0], lib.USERS.bob[1]);
    const v = await lib.player(b, 'ann');
    await v.goto('', 3000);
    const before = await v.page.evaluate(k => { localStorage.setItem(k, JSON.stringify({ x: 'ann draft that must not stay' })); return Ameplay.account.username === 'ann_player' && !!localStorage.getItem(k); }, 'gameplay:drafts:' + aid);
    const p2 = await v.ctx.newPage();
    await p2.goto(v.page.url()); await p2.waitForFunction(() => window.Ameplay && Ameplay.account && Ameplay.account.signedIn, null, { timeout: 60000 });
    await p2.evaluate(s => { const session = Object.assign({}, s, { expires_at: Math.floor(Date.now() / 1000) + (s.expires_in || 3600) }); localStorage.setItem('sb-gameplay-auth', JSON.stringify(session)); new BroadcastChannel('sb-gameplay-auth').postMessage({ event: 'SIGNED_IN', session }); }, bob);
    await v.page.waitForFunction(() => Ameplay.account.username === 'bob_player', null, { timeout: 30000 }).catch(() => {});
    await sleep(2500);
    const st = await v.page.evaluate(k => ({ who: Ameplay.account.username, draft: localStorage.getItem(k) }), 'gameplay:drafts:' + aid);
    must(before && st.who === 'bob_player' && !st.draft, 'when another tab switches the account without a sign-out, the first account\'s unsent chat drafts are cleared (' + JSON.stringify(st) + ')');
    await p2.close(); await v.close();
  },
  async itparty(b) {
    const v = await lib.player(b, 'owner', { setup: lang('it') });
    await v.goto('#/admin', 500);
    await v.page.waitForSelector('#adt tbody tr[data-uid]', { timeout: 30000 });
    await v.page.evaluate(() => { const r = [...document.querySelectorAll('#adt tbody tr[data-uid]')].find(r => r.textContent.includes('@ann_player')); if (r) r.click(); });
    await sleep(2500);
    const r = await v.page.evaluate(() => ({ btn: [...document.querySelectorAll('#adpanel button')].map(x => x.textContent.trim()).filter(t => /party/i.test(t)), again: ['Porta nel mio party', 'Amici e party', 'Chat del party'].map(s => gpI18n.t(s)), pat: gpI18n.t('UNO party') }));
    must(r.btn.length && r.btn.every(t => !/^Party /.test(t)) && r.again.every(t => !/^Party /.test(t)) && r.pat === 'Party UNO', 'Italian text that already ends in "party" is not turned around into "Party ..." (' + JSON.stringify(r) + ')');
    await v.page.evaluate(() => gpI18n.set('en'));
    await v.close();
  },
  async linkflash(b) {
    const res = {};
    for (const [k, q] of [['code', '?gpauth=magiclink&code=0123456789abcdef0123'], ['error', '?gpauth=recovery&error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired']]) {
      const v = await lib.visitor(b, { init: () => { try { localStorage.setItem('gameplay:lang', 'en'); } catch (e) {} window.__gpExp = 0; window.__gpSeen = 0; const t = setInterval(() => { const top = document.querySelector('#top'), am = document.querySelector('#aumodal'); if (!top || !document.querySelector('#grid .card, #grid [data-id], #grid > *')) return; window.__gpSeen++; const boot = document.documentElement.getAttribute('data-boot'), sk = document.querySelector('#bootsk'); const covered = (sk && getComputedStyle(sk).display !== 'none') || (am && !am.hidden && getComputedStyle(am).display !== 'none' && +getComputedStyle(am).opacity > 0.5); if (!covered) window.__gpExp++; }, 15); setTimeout(() => clearInterval(t), 6000); } });
      await v.page.route('**/auth/v1/token**', async r => { await sleep(1200); r.continue(); });
      await v.page.goto(new URL(q, lib.BASE).href).catch(() => {});
      await sleep(6500);
      res[k] = await v.page.evaluate(() => [window.__gpExp, window.__gpSeen, !!document.querySelector('#aumodal:not([hidden])')]);
      await v.close();
    }
    must(res.code[1] > 20 && res.error[1] > 20 && !res.code[0] && !res.error[0] && res.code[2] && res.error[2], 'a signed-out visitor coming back from a sign-in or email link never sees the site uncovered before the sign-in window ([uncovered checks, checks, sign-in window open]: ' + JSON.stringify(res) + ')');
  },
  async linkok(b) {
    const sess = await lib.api.login(lib.USERS.cat[0], lib.USERS.cat[1]);
    const v = await lib.visitor(b, { init: () => { try { localStorage.setItem('gameplay:lang', 'en'); if (!sessionStorage.getItem('gp-t')) { sessionStorage.setItem('gp-t', '1'); localStorage.setItem('sb-gameplay-auth-code-verifier', JSON.stringify('v'.repeat(56))); } } catch (e) {} } });
    let asked = 0;
    await v.page.route('**/auth/v1/token?grant_type=pkce**', async r => { asked++; await sleep(1200); r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(sess) }); });
    await v.page.goto(new URL('?gpauth=signup&code=0123456789abcdef0123', lib.BASE).href);
    await v.ready();
    const mid = await v.page.evaluate(() => document.documentElement.getAttribute('data-boot'));
    await v.page.waitForFunction(() => !document.documentElement.getAttribute('data-boot'), null, { timeout: 15000 }).catch(() => {});
    await sleep(2500);
    const r = await v.page.evaluate(() => ({ boot: document.documentElement.getAttribute('data-boot'), user: Ameplay.account.username, modal: !document.querySelector('#aumodal').hidden, url: location.search }));
    must(asked === 1 && mid === 'check' && !r.boot && r.user === 'cat_player' && !r.modal && !/code=/.test(r.url), 'coming back from a sign-in link keeps the loading screen until the sign-in is done, then shows the site signed in (' + JSON.stringify(Object.assign({ asked, mid }, r)) + ')');
    await v.close();
  },
  async supfocus(b) {
    const v = await lib.player(b, 'ann');
    await v.goto('', 2000);
    await v.page.focus('#pbtn'); await v.page.keyboard.press('Enter'); await sleep(300);
    await v.page.focus('#pmenu [data-go="msupport"]:not([hidden])'); await v.page.keyboard.press('Enter'); await sleep(900);
    const at = await v.page.evaluate(() => { const a = document.activeElement; return { inside: !!a && !!a.closest('#tkmodal'), el: a ? a.tagName + '.' + a.className : '' }; });
    await v.page.keyboard.press('Escape'); await sleep(500);
    const back = await v.page.evaluate(() => document.activeElement && document.activeElement.id);
    must(at.inside && back === 'pbtn', 'opening Support from the keyboard puts focus inside the Support window and Escape brings it back to the account button (' + JSON.stringify(at) + ', after: ' + back + ')');
    await v.close();
  },
  async menutab(b) {
    const uid = sql("select id from public.profiles where username = 'ann_player'");
    const v = await lib.player(b, 'ann', { setup: async w => { await w.ctx.addInitScript(key => { try { if (!JSON.parse(localStorage.getItem(key) || '[]').length) localStorage.setItem(key, JSON.stringify([{ k: 'online', t: 'bob_player', b: 'is online', id: 'mt1', at: Date.now() - 60000, r: true, key: 'online|x|' }])); } catch (e) {} }, 'gameplay:notifs:' + uid); } });
    await v.goto('', 2000);
    const r = {};
    for (const [btn, box] of [['#nbtn', '#nmenu'], ['#sbtn', '#smenu'], ['#pbtn', '#pmenu'], ['#fbtn', '#fpanel']]) {
      const ok = await v.page.evaluate(s => { const e = document.querySelector(s); if (!e || !e.getClientRects().length) return false; e.focus(); return true; }, btn);
      if (!ok) { r[btn] = 'missing'; continue; }
      await v.page.keyboard.press('Enter'); await sleep(350);
      await v.page.keyboard.press('Tab'); await sleep(100);
      const into = await v.page.evaluate(s => { const m = document.querySelector(s); return !!m && !m.hidden && m.contains(document.activeElement); }, box);
      await v.page.keyboard.press('Shift+Tab'); await sleep(100);
      const backBtn = await v.page.evaluate(s => document.activeElement === document.querySelector(s), btn);
      await v.page.keyboard.press('Escape'); await sleep(400);
      r[btn] = [into, backBtn];
    }
    must(Object.values(r).every(x => Array.isArray(x) && x[0] && x[1]), 'Tab on an open menu button goes into that menu and Shift+Tab comes back to the button ([into, back]: ' + JSON.stringify(r) + ')');
    await v.close();
  },
  async search(b) {
    const v = await lib.player(b, 'ann');
    await v.goto('', 2000);
    const r = {};
    for (const q of ['snake game', 'play chess', 'the snake', 'snake']) {
      await v.page.fill('#q', q); await sleep(700);
      r[q] = await v.page.evaluate(() => [...document.querySelectorAll('#grid [data-id]')].filter(e => e.getClientRects().length).map(e => e.dataset.id).slice(0, 4));
    }
    await v.page.fill('#q', ''); await sleep(300);
    must(r['snake game'][0] === 'snake' && r['the snake'][0] === 'snake' && r['play chess'][0] === 'chess' && r.snake[0] === 'snake', 'words like "game", "play" and "the" no longer hide the game being searched for (' + JSON.stringify(r) + ')');
    await v.close();
  },
  async supword(b) {
    const got = {};
    for (const l of ['fr', 'es', 'de', 'it', 'pt']) {
      const v = await lib.player(b, 'ann', { setup: lang(l) });
      await v.goto('', 1500);
      await v.page.evaluate(x => gpI18n.set(x), l); await sleep(300);
      got[l] = await v.page.evaluate(() => [document.querySelector('#pmenu [data-go="msupport"]').textContent.trim(), document.querySelector('#tkmodal h3').textContent.trim()]);
      await v.page.evaluate(() => gpI18n.set('en'));
      await v.close();
    }
    must(Object.values(got).every(x => x.every(t => t && !/^(L’|L'|El |Der |O )/.test(t))), 'the Support menu item and window title are a plain word in every language, without an article ("Der Support") (' + JSON.stringify(got) + ')');
  },
  async nmenu(b) {
    const r = {}, uid = sql("select id from public.profiles where username = 'cat_player'");
    for (const [k, vp, seed] of [['1366', { width: 1366, height: 768 }, 1], ['phone', { width: 390, height: 844 }, 0]]) {
      const v = await lib.player(b, 'cat', { viewport: vp, mobile: k === 'phone', setup: async w => { await w.ctx.addInitScript(([key, on]) => { try { if (on && !sessionStorage.getItem('nmseed')) { sessionStorage.setItem('nmseed', '1'); localStorage.setItem(key, JSON.stringify([{ k: 'online', t: 'bob_player', b: 'is online', id: 'nm1', at: Date.now(), r: false, key: 'online|x|' }])); } } catch (e) {} }, ['gameplay:notifs:' + uid, seed]); } });
      await v.goto('', 2000);
      await v.page.click('#nbtn'); await sleep(500);
      const look = () => v.page.evaluate(() => { const m = document.querySelector('#nmenu'), a = document.querySelector('#nall'), rc = m.getBoundingClientRect(); return { w: Math.round(rc.width), left: Math.round(rc.left), unread: document.querySelectorAll('#nlist .nrow.new').length, markAll: !!a && !a.hidden && a.getClientRects().length > 0, focus: document.activeElement && (document.activeElement.id || document.activeElement.className) }; });
      r[k] = await look();
      if (r[k].markAll) { await v.page.focus('#nall'); await v.page.keyboard.press('Enter'); await sleep(400); r[k + ' after'] = await look(); }
      await v.page.keyboard.press('Escape');
      await v.close();
    }
    const after = r['1366 after'] || {};
    must(r['1366'].w >= 370 && r.phone.w >= 340 && r.phone.left >= 0 && r['1366'].unread >= 1 && Object.values(r).every(x => x.markAll === x.unread > 0) && after.unread === 0 && /nrow/.test(after.focus || ''), 'the notifications menu has its own width (380 px, the phone width minus a margin), "Mark all as read" shows only when something is unread, and after using it the focus moves to the list (' + JSON.stringify(r) + ')');
  },
  async clgame(b) {
    const sv = sql("select coalesce(seen_version, 0) from public.profiles where username = 'cat_player'");
    sql("update public.profiles set seen_version = 9 where username = 'cat_player'");
    const v = await player0(b, 'cat', { setup: async w => { await w.ctx.addInitScript(() => { try { localStorage.removeItem('gameplay:seen'); } catch (e) {} }); } });
    const shown = () => v.page.evaluate(() => { const e = document.querySelector('#clp'); return !!e && !e.hidden && e.getClientRects().length > 0; });
    let home = false;
    try {
      await v.goto('', 1000);
      for (let i = 0; i < 25 && !(home = await shown()); i++) await sleep(1000);
      await v.page.evaluate(() => { location.hash = '#/last-card'; });
      await v.page.waitForSelector('#frame .g-root, #frame canvas, #frame .g-lobby', { timeout: 30000 }).catch(() => {});
      await sleep(1500);
      const r = await v.page.evaluate(() => { const e = document.querySelector('#clp'), f = document.querySelector('#frame'), rc = f.getBoundingClientRect(), t = document.elementFromPoint(rc.left + rc.width / 2, rc.top + rc.height / 2); return { clp: !!e && !e.hidden && e.getClientRects().length > 0, inGame: !!t && !!t.closest('#frame') }; });
      const seen = sql("select seen_version from public.profiles where username = 'cat_player'");
      must(home && !r.clp && r.inGame, '"What’s new" open on the home page closes when a game opens (pulled into a party, link, back button), so it does not cover the game (' + JSON.stringify({ home, after: r, seen }) + ')');
    } finally {
      await v.close();
      sql("update public.profiles set seen_version = " + (+sv || 0) + " where username = 'cat_player' and coalesce(seen_version, 0) < " + (+sv || 0));
    }
  },
  async lockclock(b) {
    const who = 'load_player13', uid = sql("select id from public.profiles where username = '" + who + "'");
    const reset = () => sql("update public.profiles set locked = false, locked_until = null, locked_reason = null where id = '" + uid + "'; update private.device_bans set lifted_at = now() where user_id = '" + uid + "' and lifted_at is null");
    reset();
    const v = await lib.player(b, 'owner', { setup: async w => { await w.ctx.addInitScript(() => { const D = Date, off = -5 * 3600e3; class F extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } } window.Date = F; }); } });
    const r = {};
    try {
      await v.goto('#/admin', 500);
      await v.page.waitForSelector('#adt tbody tr[data-uid]', { timeout: 30000 });
      r.clock = await v.page.evaluate(() => Math.round((Date.now() - performance.timeOrigin - performance.now()) / 3600e3));
      const open = () => v.page.evaluate(w => { const x = [...document.querySelectorAll('#adt tbody tr[data-uid]')].find(e => e.textContent.includes('@' + w)); if (x) x.click(); return !!x; }, who);
      for (const [act, hrs] of [['lock', 24], ['bandev', 168]]) {
        reset();
        await v.page.reload(); await v.page.waitForSelector('#adt tbody tr[data-uid]', { timeout: 30000 });
        if (!(await open())) { r[act] = 'no row'; continue; }
        await sleep(1500);
        await v.page.selectOption('#adld', String(hrs));
        await v.page.fill('#adlr', 'audit clock test');
        const btn = act === 'lock' ? '#adlock' : '#adbdev';
        await v.page.click(btn); await sleep(300); await v.page.click(btn); await sleep(2500);
        const off = sql("select coalesce(round(extract(epoch from (locked_until - (now() + interval '" + hrs + " hours'))) / 60), -99999) from public.profiles where id = '" + uid + "'");
        r[act] = { minutesOff: +off, note: await v.page.evaluate(s => (document.querySelector(s) || {}).textContent || '', act === 'lock' ? '#adln' : '#adbann') };
      }
    } finally { await v.close(); reset(); }
    must(r.clock === -5 && ['lock', 'bandev'].every(k => r[k] && Math.abs(r[k].minutesOff) <= 5), 'with the admin’s clock 5 hours behind, a 24-hour lock and a 7-day device ban end 24 hours and 7 days from the server’s time (' + JSON.stringify(r) + ')');
  },
  async padmap(b) {
    const PADI = () => {
      const pad = { id: 'Test pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
      Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, value: function () { return [pad, null, null, null]; } });
      window.__pad = { set(i, v) { pad.buttons[i] = { pressed: !!v, touched: !!v, value: v ? 1 : 0 }; pad.timestamp = performance.now(); }, ax(i, v) { pad.axes[i] = v; pad.timestamp = performance.now(); } };
      window.__syn = [];
      window.__hook = () => { if (window.__hooked) return; window.__hooked = 1; addEventListener('keydown', e => { if (e.gpSyn) window.__syn.push(e.code); }, true); };
    };
    const r = {};
    for (const id of ['hopfire', 'yolk-ops', 'low-lap', 'rocket-soccer', 'the-quiet-house']) {
      const v = await lib.player(b, 'cat', { gamepad: true, setup: async w => { await lang('en')(w); await w.ctx.addInitScript(PADI); } });
      const p = v.page, o = r[id] = {};
      try {
        await p.evaluate(i => Ameplay.debug.open(i), id);
        await p.waitForSelector('#frame .g-root', { timeout: 45000 }).catch(() => {});
        await sleep(3000);
        await p.evaluate(() => window.__hook());
        const txt = () => p.evaluate(() => (document.querySelector('#frame .g-root').innerText || '').replace(/\s+/g, ' '));
        const wep = () => p.evaluate(() => { const l = (document.querySelector('#frame .g-root').innerText || '').split('\n').map(x => x.trim()).filter(Boolean), i = l.findIndex(x => /^\d+ \/ (\d+|∞)$/.test(x)); return i >= 0 ? l[i + 1] : null; });
        const on = () => p.evaluate(() => { const e = [...document.querySelectorAll('#frame .rb.on')].find(x => x.getBoundingClientRect().width > 0); return e ? e.textContent.trim().split(/\s{2,}|\n/)[0].slice(0, 12) : null; });
        const click = q => p.evaluate(s => { const e = [...document.querySelectorAll('#frame ' + s)].find(x => x.getBoundingClientRect().width > 0); if (e) e.click(); return !!e; }, q);
        const press = async (i, ms = 250) => { await p.evaluate(k => __pad.set(k, 1), i); await sleep(ms); await p.evaluate(k => __pad.set(k, 0), i); await sleep(800); return p.evaluate(() => window.__syn.splice(0)); };
        if (id === 'hopfire' || id === 'yolk-ops') {
          await click('[data-a="play"]'); await sleep(4000);
          o.w0 = await wep(); o.k1 = await press(id === 'hopfire' ? 4 : 5); o.w1 = await wep();
          o.k2 = await press(9); o.paused = /paused/i.test(await txt());
          o.ok = !!o.w0 && o.w1 === o.w0 && o.paused;
        } else if (id === 'low-lap') {
          await click('[data-a="play"]'); await sleep(1500); await click('[data-a="race"]'); await sleep(6000);
          const cam = async () => ((/(Chase|Far|Hood) camera/.exec(await txt()) || [])[1] || null), NX = { Chase: 'Far', Far: 'Hood', Hood: 'Chase' };
          await press(4); o.c1 = await cam(); await press(4); o.c2 = await cam();
          await press(3); await sleep(300); o.restart = /00:00\.\d{3}/.test(await txt()); o.c3 = await cam();
          await sleep(5000); await p.evaluate(() => __pad.set(7, 1)); await sleep(2500); const t2 = await txt(); await p.evaluate(() => __pad.set(7, 0));
          o.kmh = +((/(\d+)\s*km\/h/.exec(t2) || [])[1] || 0);
          o.ok = !!o.c1 && o.c2 === NX[o.c1] && o.restart && o.c3 === o.c2 && o.kmh > 40;
        } else if (id === 'rocket-soccer') {
          await press(0); await sleep(1500); o.m0 = await on(); await press(13); o.m1 = await on(); await press(13); o.m2 = await on();
          o.ok = /^Play/.test(o.m0 || '') && /^Rocket Pass/.test(o.m1 || '') && /^Garage/.test(o.m2 || '');
        } else {
          await click('[data-a="new"]'); await sleep(1500); await click('[data-a="d0"]'); await sleep(12000);
          await p.evaluate(([k, x]) => __pad.ax(k, x), [2, 0.9]); await sleep(500); await p.evaluate(k => __pad.ax(k, 0), 2); await sleep(400);
          o.rs = await p.evaluate(() => window.__syn.splice(0)); o.k1 = await press(4); o.notes = /Notes Day/.test(await txt()); await press(4);
          o.k2 = await press(9); o.paused = /Paused/.test(await txt());
          o.ok = !o.rs.length && o.k1.join() === 'KeyQ' && o.notes && o.paused;
        }
      } catch (e) { o.err = String(e && e.message || e).slice(0, 120); }
      await v.close();
    }
    must(Object.values(r).every(o => o.ok), 'games that read the gamepad themselves get no second action from the site’s button-to-key mapping: Krunker LB and Shell Shockers RB no longer also swap the weapon on the first press, Start still pauses; Low Lap, Rocket League and Granny keep one action per press (' + JSON.stringify(r) + ')');
  },
  async fshint(b) {
    const r = {};
    const look = v => v.page.evaluate(() => { const h = document.querySelector('#fshint'), f = document.querySelector('#frame'), gb = f && f.closest('.am-gamebox'); if (!h) return { missing: true }; const a = h.getBoundingClientRect(), c = f.getBoundingClientRect(); const shown = !h.hidden && a.width > 0; return { shown, over: shown && !(a.right <= c.left || a.left >= c.right || a.bottom <= c.top || a.top >= c.bottom), text: shown ? h.innerText.trim() : '', fs: !!gb && gb.classList.contains('fs') }; });
    const open = async (vp, mobile, game, l) => { const v = await lib.player(b, 'cat', { viewport: vp, mobile, setup: lang(l || 'en') }); await v.goto('#/' + game, 2000); await v.page.waitForSelector('#frame .g-root', { timeout: 30000 }).catch(() => {}); await sleep(3500); return v; };
    let v = await open({ width: 844, height: 390 }, true, 'low-lap');
    r.land = await look(v);
    if (r.land.shown) { await v.page.tap('#fshgo'); await sleep(1500); r.tap = await look(v); await v.page.evaluate(() => { const b = document.querySelector('[data-fs]'); if (b) b.click(); }); await sleep(2000); r.after = await look(v); }
    await v.close();
    v = await open({ width: 844, height: 390 }, true, 'snake');
    r.snake = await look(v);
    if (r.snake.shown) { await v.page.tap('#fshx'); await sleep(500); r.closed = await look(v); await v.goto('#/low-lap', 2000); await sleep(3500); r.next = await look(v); await v.page.reload(); await v.page.waitForSelector('#frame .g-root', { timeout: 30000 }).catch(() => {}); await sleep(3500); r.reload = await look(v); }
    await v.close();
    v = await open({ width: 844, height: 390 }, true, 'low-lap', 'fr'); r.fr = (await look(v)).text; await v.close();
    v = await open({ width: 1366, height: 768 }, false, 'low-lap'); r.desk = await look(v); await v.close();
    v = await open({ width: 390, height: 844 }, true, 'low-lap'); r.port = await look(v); await v.close();
    const ok = r.land.shown && !r.land.over && /fullscreen/i.test(r.land.text) && /plein écran/.test(r.fr) && r.tap && r.tap.fs && !r.tap.shown && r.after && !r.after.fs && !r.after.shown && r.snake.shown && !r.snake.over && r.closed && !r.closed.shown && !r.next.shown && !r.reload.shown && !r.desk.shown && !r.port.shown;
    must(ok, 'on a landscape phone with the game scaled below 80 %, a "Play in fullscreen" hint shows beside the game (not over it), one tap goes fullscreen, and once used or closed it stays away for the visit; none on desktop or portrait (' + JSON.stringify(r) + ')');
  },
  async clv8(b) {
    const got = {};
    for (const l of ['en', 'fr', 'es', 'de', 'it', 'pt']) {
      const v = await lib.player(b, 'ann', { setup: w => w.ctx.addInitScript(x => { try { localStorage.setItem('gameplay:lang', x); localStorage.setItem('gameplay:seen', '999'); } catch (e) {} }, l) });
      await v.goto('', 1500);
      await v.page.evaluate(x => gpI18n.set(x), l); await sleep(300);
      await v.page.click('#sbtn'); await sleep(200); await v.page.click('#clopen'); await sleep(600);
      got[l] = await v.page.evaluate(() => [...document.querySelectorAll('#clpb li')].map(x => x.textContent.trim()));
      await v.close();
    }
    const en = new Set(got.en);
    for (const l of ['fr', 'es', 'de', 'it', 'pt']) {
      const left = got[l].filter(t => en.has(t));
      must(got[l].length === got.en.length && !left.length, "every What's new line is translated in " + l + ' (' + left.length + ' of ' + got[l].length + ' still in English' + (left.length ? ': ' + left[0].slice(0, 60) : '') + ')');
    }
  },
  async tkopen(b) {
    const ta = await tok('ann');
    if (!sql("select id from public.tickets where user_id = (select id from public.profiles where username = 'ann_player') and status = 'open' limit 1")) await lib.api.rpc('ticket_create', { p_subject: 'Audit open ticket', p_body: 'an open ticket for the audit test' }, ta);
    const got = {};
    for (const [l, want] of [['de', 'Offen'], ['fr', 'Ouvert'], ['en', 'Open']]) {
      const v = await lib.player(b, 'ann', { setup: lang(l) });
      await v.goto('', 1500);
      await v.page.evaluate(x => gpI18n.set(x), l); await sleep(300);
      await v.page.click('#pbtn'); await sleep(200); await v.page.click('#pmenu [data-go="msupport"]');
      await v.page.waitForSelector('#tks .tk-item', { timeout: 20000 }); await sleep(800);
      got[l] = await v.page.evaluate(() => [...document.querySelectorAll('#tks .tk-item .adm-pill.ok')].map(x => x.textContent.trim()));
      must(got[l].length && got[l].every(t => t === want), 'an open ticket is marked "' + want + '" in ' + l + ', the state, not the verb (' + got[l].join(', ') + ')');
      await v.page.evaluate(() => gpI18n.set('en'));
      await v.close();
    }
  },
  async emailchange(b) {
    const old = lib.USERS.cat[0], neu = 'cat.audit' + Date.now() + '@example.com', uid = sql("select id from public.profiles where username = 'cat_player'");
    try {
      const v = await lib.player(b, 'cat', { setup: lang('en') });
      await v.goto('', 1500);
      await v.page.click('#sbtn'); await sleep(250); await v.page.click('#smenu [data-pane="account"]'); await sleep(600);
      await v.page.fill('#aucur', lib.USERS.cat[1]); await v.page.fill('#auem2', neu); await v.page.click('#auemsave'); await sleep(3500);
      const note = (await v.page.textContent('#auemnote')).trim();
      must(/old address also gets an email/.test(note), 'changing the email says to open the link sent to the old address too (' + note + ')');
      await v.goto('?gpauth=email&message=' + encodeURIComponent('Confirmation link accepted. Please proceed to confirm link sent to the other email'), 2500);
      const st = await v.page.evaluate(() => ({ toast: (document.querySelector('#toast') || {}).textContent || '', url: location.search }));
      must(/other email address/.test(st.toast) && !/message=/.test(st.url), 'after the first of the two email change links the site says to open the other one (' + JSON.stringify(st) + ')');
      await v.close();
    } finally { sql("update auth.users set email = '" + old + "', email_change = '', email_change_token_new = '', email_change_token_current = '', email_change_confirm_status = 0 where id = '" + uid + "'"); }
  },
  async ckfocus(b) {
    const v = await lib.visitor(b, { viewport: { width: 390, height: 844 }, mobile: true, init: () => { try { localStorage.setItem('gameplay:lang', 'en'); } catch (e) {} } });
    await v.goto('', 2500);
    await v.page.waitForSelector('#ckbar:not([hidden])', { timeout: 30000 });
    await v.page.evaluate(() => { window.__mv = 0; new MutationObserver(r => r.forEach(m => [...m.addedNodes].forEach(n => { if (n.id === 'ckbar') window.__mv++; }))).observe(document.body, { childList: true, subtree: true }); document.querySelector('#ckterms').focus(); });
    for (const h of [700, 844, 640, 844]) { await v.page.setViewportSize({ width: 390, height: h }); await sleep(400); }
    const st = await v.page.evaluate(() => ({ focus: document.activeElement && document.activeElement.id, moved: window.__mv }));
    must(st.focus === 'ckterms' && !st.moved, 'on a phone the cookie bar stays put and keeps focus on the terms box when the window height changes (' + JSON.stringify(st) + ')');
    await v.close();
  },
  async ideastatus(b) {
    const tb = await tok('bob'), title = 'Audit idea status ' + Date.now();
    await lib.api.rpc('idea_create', { p_kind: 'improvement', p_title: title, p_body: 'Checking that a status change sticks', p_files: [] }, tb);
    const id = sql("select id from public.ideas where title = '" + title + "'");
    try {
      const v = await lib.player(b, 'owner', { setup: lang('en') });
      await v.goto('#/admin', 500);
      await v.page.waitForSelector('[data-adtab="ideas"]', { timeout: 30000 });
      await v.page.click('[data-adtab="ideas"]');
      await v.page.waitForSelector('.ida-item[data-id="' + id + '"]', { timeout: 30000 });
      await v.page.click('.ida-item[data-id="' + id + '"]'); await sleep(2500);
      let seen = 0;
      await v.page.route(/rpc\/admin_ideas$/, async r => { seen++; try { const res = await r.fetch(); await sleep(5000); await r.fulfill({ response: res }); } catch (e) {} });
      for (let i = 0; i < 120 && !seen; i++) await sleep(250);
      await v.page.click('.ida-st[data-st="planned"]');
      await sleep(8000);
      await v.page.unroute(/rpc\/admin_ideas$/);
      const st = await v.page.evaluate(i => ({ radio: (document.querySelector('.ida-st[aria-checked="true"]') || {}).dataset ? document.querySelector('.ida-st[aria-checked="true"]').dataset.st : null, row: ((document.querySelector('.ida-item[data-id="' + i + '"]') || {}).textContent || '').trim() }), id);
      const db = sql('select status from public.ideas where id = ' + id);
      must(seen && db === 'planned' && st.radio === 'planned' && /Planned/.test(st.row), 'a status saved while the ideas list reloads in the background stays on screen (' + JSON.stringify(Object.assign({ seen, db }, st)) + ')');
      await v.close();
    } finally { sql('delete from public.ideas where id = ' + (+id || 0)); }
  },
  async gateslow(b) {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: 60 * 1024, uploadThroughput: 60 * 1024 });
    await page.goto(lib.BASE, { waitUntil: 'commit' });
    let shown = 0, spin = 0;
    for (let i = 0; i < 24; i++) {
      await sleep(250);
      const st = await page.evaluate(() => { const f = document.getElementById('f'); const r = f && f.getBoundingClientRect(); return { form: !!(f && r.width && getComputedStyle(f).visibility === 'visible' && !window.__gpT), spin: !!(document.getElementById('sp') && !document.getElementById('sp').hidden) }; }).catch(() => ({}));
      if (st.form) shown++;
      if (st.spin) spin++;
    }
    must(!shown && spin, 'on a slow connection the password form is not shown while the page is still arriving, a loading screen is (' + shown + ' checks saw the form, ' + spin + ' saw the loader)');
    await ctx.close();
  },
  async gatebadkey(b) {
    const v = await lib.visitor(b, { init: () => { try { if (!sessionStorage.getItem('aud:bk')) { sessionStorage.setItem('aud:bk', '1'); localStorage.setItem('gameplay:gate', JSON.stringify({ f: 0, k: 'not*base64%%' })); } } catch (e) {} } });
    await v.page.goto(lib.BASE);
    const ok = await v.page.waitForFunction(() => window.Ameplay && document.querySelector('#top'), null, { timeout: 30000 }).then(() => true, () => false);
    const st = await v.page.evaluate(() => ({ site: !!(window.Ameplay && document.querySelector('#top')), loader: !!(document.getElementById('sp') && !document.getElementById('sp').hidden) })).catch(() => ({}));
    must(ok, 'a damaged saved gate key no longer leaves the loader spinning forever (' + JSON.stringify(st) + ')');
    await v.close();
  },
  async presence2(b) {
    const bid = sql("select id from public.profiles where username = 'bob_player'");
    const on = () => +sql("select count(*) from private.presence_now where user_id = '" + bid + "' and at > now() - interval '100 seconds'");
    const a = await lib.player(b, 'bob', { setup: lang('en') });
    const c = await lib.player(b, 'bob', { fresh: true, setup: lang('en') });
    await a.goto('', 3000); await c.goto('', 3000);
    const both = on();
    await a.page.close({ runBeforeUnload: true });
    let gaps = 0;
    for (let i = 0; i < 16; i++) { await sleep(150); if (!on()) gaps++; }
    must(both === 1 && !gaps, 'closing the site on one device keeps the player online while another device is still open (online before: ' + both + ', offline in ' + gaps + ' of 16 checks after closing one)');
    await c.page.close({ runBeforeUnload: true }); await sleep(2500);
    const afterBoth = on();
    must(afterBoth === 0, 'closing the last device still marks the player offline at once (' + afterBoth + ')');
    await a.ctx.close().catch(() => {}); await c.ctx.close().catch(() => {});
  },
  async controls(b) {
    const v = await lib.player(b, 'cat');
    await v.goto('#/' + GAME, 2500);
    await v.page.waitForSelector('#frame .g-root', { timeout: 30000 }).catch(() => {});
    await v.page.click('#pCtl'); await sleep(900);
    await v.page.evaluate(() => { window.__k = []; addEventListener('keydown', e => window.__k.push(e.key)); });
    await v.page.focus('#ctlbody [data-ct="pad"]');
    await v.page.keyboard.press('Enter'); await sleep(500);
    const f = await v.page.evaluate(() => { const a = document.activeElement; return a ? (a.getAttribute('data-ct') || a.tagName) : ''; });
    must(f === 'pad', 'after choosing a tab of the Controls dialog with the keyboard, focus stays on that tab (' + f + ')');
    await v.page.keyboard.press('x'); await v.page.keyboard.press('Space');
    const k = await v.page.evaluate(() => window.__k);
    must(!k.length, 'keys pressed inside the Controls dialog do not reach the game (' + k.join(',') + ')');
    await v.close();
  },
  async download(b) {
    const v = await lib.player(b, 'cat');
    await v.goto('', 1500);
    let n = 0;
    v.page.on('request', r => { if (/rpc\/export_my_data/.test(r.url())) n++; });
    await v.page.route(/rpc\/export_my_data/, async r => { await sleep(1500); await r.continue(); });
    await v.page.click('#sbtn'); await sleep(250); await v.page.click('#smenu [data-pane="account"]'); await sleep(500); await v.page.click('#snav [data-p="data"]'); await sleep(500);
    await v.page.dblclick('#dl'); await sleep(4000);
    must(n === 1, 'a double click on "Download my data" prepares one file, not two (' + n + ' requests)');
    await v.close();
  },
  async password(b) {
    const v = await lib.player(b, 'cat');
    await v.goto('', 1500);
    let n = 0, c = 0;
    v.page.on('request', r => { if (/grant_type=password/.test(r.url())) c++; if (/grant_type=password/.test(r.url()) || (/auth\/v1\/user/.test(r.url()) && r.method() === 'PUT')) n++; });
    await v.page.click('#sbtn'); await sleep(250); await v.page.click('#smenu [data-pane="account"]'); await sleep(600);
    await v.page.fill('#aupw2', 'abcdefghij'); await v.page.click('#aupwsave'); await sleep(800);
    const note = await v.page.textContent('#aupwnote');
    must(/1 number/.test(note) && n === 0, 'a new password without a number is refused with the sign-up rule before anything is sent (' + note.trim() + ', ' + n + ' requests)');
    await v.page.route(/grant_type=password/, async r => { await sleep(1500); await r.continue(); });
    await v.page.fill('#aucur', lib.USERS.cat[1]); await v.page.fill('#aupw2', lib.USERS.cat[1]);
    await v.page.focus('#aupw2'); await v.page.keyboard.press('Enter'); await v.page.keyboard.press('Enter'); await sleep(4500);
    must(c === 1, 'pressing Enter twice in "New password" checks the current password once (' + c + ' sign-in checks)');
    await v.close();
  },
  async banner(b) {
    const t = await tok('owner');
    const before = await lib.api.rpc('get_site_flags', {}, t);
    await lib.api.rpc('admin_set_site_flags', { p_flags: Object.assign({}, before, { banner: 'Old audit announcement', banner_until: new Date(Date.now() - 3600e3).toISOString() }) }, t);
    try {
      const v = await lib.player(b, 'owner');
      await v.goto('#/admin', 500);
      await v.page.waitForSelector('[data-adtab="site"]', { timeout: 30000 });
      await v.page.click('[data-adtab="site"]'); await sleep(2000);
      await v.page.click('#sfam'); await sleep(200);
      await v.page.click('#sfas'); await sleep(2500);
      const f = await lib.api.rpc('get_site_flags', {}, t);
      must(f.maintenance === !before.maintenance && !f.banner, 'after an announcement has ended, site settings still save and the old announcement does not come back (maintenance ' + f.maintenance + ', banner "' + (f.banner || '') + '", note: ' + (await v.page.textContent('#sfan')).trim() + ')');
      await v.close();
    } finally { await lib.api.rpc('admin_set_site_flags', { p_flags: before }, t); }
  },
  async admin(b) {
    const v = await lib.player(b, 'owner');
    await v.goto('#/admin', 500);
    await v.page.waitForSelector('#adt tbody tr[data-uid]', { timeout: 30000 });
    const row = who => v.page.evaluate(w => { const r = [...document.querySelectorAll('#adt tbody tr[data-uid]')].find(r => r.textContent.includes('@' + w)); if (r) r.click(); return !!r; }, who);
    await row('cat_player'); await sleep(1500);
    await v.page.click('[data-adnew]'); await sleep(500);
    await v.page.keyboard.press('Escape'); await sleep(500);
    const st = await v.page.evaluate(() => ({ dlg: document.querySelector('#adnew').open, card: !document.querySelector('#adpanel').hidden }));
    must(!st.dlg && st.card, 'Escape in "Create a user" closes that dialog and keeps the player card open (' + JSON.stringify(st) + ')');
    await v.page.route(/rpc\/admin_set_display_name/, async r => { await sleep(2500); await r.continue(); });
    await row('cat_player'); await sleep(1200);
    const dn0 = await v.page.inputValue('#addn');
    await v.page.fill('#addn', dn0 === 'Cat A' ? 'Cat B' : 'Cat A');
    await v.page.click('#addnb'); await sleep(200);
    await row('bob_player'); await sleep(4500);
    const card = await v.page.evaluate(() => ({ who: document.querySelector('#adpu').textContent, note: document.querySelector('#addnn').textContent.trim() }));
    must(/bob_player/.test(card.who) && !card.note, 'a slow change on one player does not bring the card back to that player after another player was opened (' + JSON.stringify(card) + ')');
    await v.page.unroute(/rpc\/admin_set_display_name/);
    const t = await tok('owner');
    await lib.api.rpc('admin_ip_ban', { p_net: '203.0.113.77', p_hours: 1, p_reason: 'audit test' }, t).catch(() => {});
    const bid = sql("select id from private.ip_bans where net::text like '203.0.113.77%' order by id desc limit 1");
    if (bid) await lib.api.rpc('admin_ip_unban', { p_id: +bid }, t).catch(() => {});
    await v.page.click('[data-adtab="log"]'); await sleep(3000);
    const log = await v.page.evaluate(() => document.querySelector('#adlog').innerText);
    must(/banned the address 203\.0\.113\.77/.test(log) && !/did something/.test(log), 'the admin log names IP bans instead of "did something (ip_ban)"');
    await v.page.click('[data-adtab="tickets"]');
    await v.page.waitForSelector('#tka .tk-item', { timeout: 20000 });
    const rows = await v.page.$$('#tka .tk-item');
    if (rows.length >= 2) {
      const id0 = await rows[0].getAttribute('data-id');
      await rows[0].click(); await sleep(1500);
      await v.page.fill('#tka .tk-comp textarea', 'reply meant for the first ticket');
      await v.page.evaluate(() => { const b = document.querySelector('#tka [data-tk="back"]'); if (b && b.getClientRects().length) b.click(); });
      await sleep(600);
      await v.page.click('#tka .tk-item:not([data-id="' + id0 + '"])'); await sleep(1500);
      const draft = await v.page.inputValue('#tka .tk-comp textarea');
      must(draft === '', 'a reply typed for one ticket is not carried into the next ticket opened ("' + draft + '")');
    } else fail.push('not enough tickets to check reply drafts');
    await v.close();
  }
};
const NAMED = { cat_player: 'cat' };
const namesReset = () => { try { sql("update public.profiles set display_name = null where username in ('" + Object.keys(NAMED).join("','") + "')"); } catch (e) {} };
const namesClean = async b => {
  namesReset();
  for (const w of Object.values(NAMED)) {
    try { const c = await lib.player(b, w, { setup: x => x.ctx.addInitScript(() => { try { if (!sessionStorage.getItem('af:pf')) { sessionStorage.setItem('af:pf', '1'); localStorage.removeItem('gameplay:profile'); } } catch (e) {} }) }); await sleep(1500); await c.close(); } catch (e) {}
  }
  namesReset();
};
(async () => {
  const b = await lib.launch();
  await namesClean(b);
  try {
    for (const k of Object.keys(T)) {
      if (ONLY.length && !ONLY.includes(k)) continue;
      try { await T[k](b); } catch (e) { fail.push(k + ': error ' + String(e && e.message || e).split('\n')[0].slice(0, 200)); }
    }
    for (const w of ['ann', 'bob', 'owner']) { try { const c = await lib.player(b, w, { setup: lang('en') }); await c.page.evaluate(() => { try { gpI18n.set('en'); } catch (e) {} }); await c.close(); } catch (e) {} }
  } finally { await sleep(3000); await namesClean(b); }
  await b.close();
  out.forEach(m => console.log('PASS ' + m));
  fail.forEach(m => console.log('FAIL ' + m));
  console.log(fail.length ? fail.length + ' failing' : 'all passing');
  process.exit(fail.length ? 1 : 0);
})();
