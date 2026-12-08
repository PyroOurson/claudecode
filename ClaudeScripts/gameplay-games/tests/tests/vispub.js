const lib = require('../lib.js');
const { execFileSync } = require('child_process');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atqc', q]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const out = [], fail = [];
const must = (ok, m) => { (ok ? out : fail).push(m); };
const LANGS = ['en', 'fr', 'es', 'de', 'it', 'pt'];
const VP = { 1366: { viewport: { width: 1366, height: 768 } }, 1024: { viewport: { width: 1024, height: 768 } }, 1920: { viewport: { width: 1920, height: 1080 } }, phone: { viewport: { width: 390, height: 844 }, mobile: true }, 360: { viewport: { width: 360, height: 740 }, mobile: true }, 320: { viewport: { width: 320, height: 640 }, mobile: true }, 344: { viewport: { width: 344, height: 740 }, mobile: true }, 375: { viewport: { width: 375, height: 667 }, mobile: true } };
const prep = (lang, theme) => v => v.ctx.addInitScript(([l, t]) => { try { localStorage.setItem('gameplay:lang', l); localStorage.setItem('gameplay:seen', '999'); const x = JSON.parse(localStorage.getItem('gameplay:v1') || '{}'); x.prefs = Object.assign(x.prefs || {}, { theme: t || 'light' }); localStorage.setItem('gameplay:v1', JSON.stringify(x)); Object.keys(localStorage).filter(k => /^gameplay:dock:/.test(k)).forEach(k => localStorage.removeItem(k)); } catch (e) {} }, [lang || 'en', theme || 'light']);
const as = (b, who, size, lang, theme, o = {}) => lib.player(b, who, Object.assign({}, VP[size || 1366], o, { setup: async v => { await prep(lang, theme)(v); if (o.setup) await o.setup(v); } }));
const guest = async (b, size, lang, theme, o = {}) => { const v = await lib.visitor(b, Object.assign({}, VP[size || 1366], o)); await prep(lang, theme)(v); if (o.setup) await o.setup(v); await v.goto('', 800); return v; };
const setLang = (v, l) => v.page.evaluate(x => new Promise(r => { gpI18n.set(x); setTimeout(r, 350); }), l);
const google = v => v.ctx.route(/auth\/v1\/settings/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ external: { email: true, google: true } }) }));
const recapSeed = () => { const a = sql("select id from public.profiles where username = 'ann_player'"), w = "user_id = '" + a + "' and game_id = '2048'", had = sql("select coalesce(plays, 0) || ',' || coalesce(seconds_played, 0) from public.game_stats where " + w); sql("insert into public.game_stats (user_id, game_id, plays, seconds_played, best_score, last_played) values ('" + a + "', '2048', 3, 600, null, now()) on conflict (user_id, game_id) do update set plays = 3, seconds_played = 600"); return () => sql(had ? 'update public.game_stats set plays = ' + had.split(',')[0] + ', seconds_played = ' + had.split(',')[1] + ' where ' + w : 'delete from public.game_stats where ' + w); };
const recapOpen = async v => { await v.page.evaluate(() => document.querySelector('#pbtn').click()); await v.page.waitForSelector('#rcItem:not([hidden])', { timeout: 15000 }).catch(() => {}); await v.page.evaluate(() => { const i = document.querySelector('#rcItem'); if (i && !i.hidden) i.click(); }); await sleep(1500); };
const menu = async (v, btn, item) => { await v.page.click(btn); await sleep(300); if (item) { await v.page.click(item); await sleep(900); } };

const T = {
  async gbtn(b) {
    for (const size of ['phone', 360]) {
      const v = await guest(b, size, 'en', 'light', { setup: google });
      await v.consent();
      await sleep(500);
      const bad = [];
      for (const l of LANGS) {
        await setLang(v, l);
        const r = await v.page.evaluate(() => { const b = [...document.querySelectorAll('.au-gw .au-g')].find(x => x.getBoundingClientRect().width); if (!b) return null; const br = b.getBoundingClientRect(), s = b.querySelector('span').getBoundingClientRect(), i = b.querySelector('.au-rec').getBoundingClientRect(); const shown = i.bottom <= br.bottom && i.top >= br.top; return { lines: Math.round(s.height / 16), shown, inside: !shown || (i.right <= br.right - 4 && i.left >= s.right + 4), mid: Math.abs((s.top + s.bottom) / 2 - (br.top + br.bottom) / 2) }; });
        if (!r) { bad.push(l + ': no button'); continue; }
        if (r.lines !== 1 || !r.inside || r.mid > 2 || (size === 'phone' && !r.shown)) bad.push(l + ' ' + JSON.stringify(r));
      }
      must(!bad.length, 'Google button at ' + (size === 'phone' ? 390 : size) + ' px: "Continue with Google" stays on one line, centred, and the "Fastest" badge sits inside the button (shown in every language at 390 px) ' + (bad.join('; ') || 'ok'));
      await v.close();
    }
  },
  async mhcenter(b) {
    for (const l of ['en', 'de']) {
      const v = await as(b, 'ann', 1366, l);
      const bad = [];
      for (const [btn, item, id] of [['#abtn', null, '#fmodal'], ['#pbtn', '#pmenu [data-go="mprofile"]', '#prmodal'], ['#pbtn', '#pmenu [data-go="msupport"]', '#tkmodal'], ['#sbtn', '#smenu [data-go="msettings"]', '#semodal']]) {
        await menu(v, btn, item);
        await sleep(800);
        const d = await v.page.evaluate(s => { const m = document.querySelector(s + ' .mh'), h = m.querySelector('h3'); const a = m.getBoundingClientRect(), t = h.getBoundingClientRect(); return Math.round(((t.left + t.right) / 2 - (a.left + a.right) / 2) * 10) / 10; }, id);
        if (Math.abs(d) > 2) bad.push(id + ' ' + d + ' px');
        await v.page.keyboard.press('Escape'); await sleep(500);
      }
      must(!bad.length, 'full-page windows (Friends, Profile, Support, Settings, ' + l + '): the title is centred over the page, not pushed right by the Back button (' + (bad.join(', ') || 'ok') + ')');
      await v.close();
    }
  },
  async chatph(b) {
    const ann = sql("select id from public.profiles where username = 'ann_player'"), bob = sql("select id from public.profiles where username = 'bob_player'"), cat = sql("select id from public.profiles where username = 'cat_player'");
    let gid = sql("select g.id from public.chat_groups g join public.chat_members m on m.group_id = g.id where m.user_id = '" + ann + "' and g.deleted_at is null and length(g.name) > 30 limit 1");
    if (!gid) { const t = (await lib.api.login(lib.USERS.ann[0], lib.USERS.ann[1])).access_token; await lib.api.rpc('chat_group_create', { p_name: 'Les meilleurs joueurs du monde entier', p_members: [bob, cat] }, t); gid = sql("select g.id from public.chat_groups g join public.chat_members m on m.group_id = g.id where m.user_id = '" + ann + "' and g.deleted_at is null and length(g.name) > 30 limit 1"); }
    const v = await as(b, 'ann', 1366, 'en');
    await v.page.evaluate(id => Ameplay.chat.open({ kind: 'group', id }), gid);
    await sleep(1500);
    const r = await v.page.evaluate(() => { const t = [...document.querySelectorAll('#chat .ch-f textarea')].find(e => e.getBoundingClientRect().width); if (!t) return null; const c = getComputedStyle(t), x = document.createElement('canvas').getContext('2d'); x.font = c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily; const w = x.measureText(t.placeholder).width, box = t.clientWidth - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight); return { w: Math.round(w), box: Math.round(box), ws: getComputedStyle(t, '::placeholder').whiteSpace, rows: Math.round((t.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom)) / parseFloat(c.lineHeight)) }; });
    must(r && r.w > r.box && r.ws === 'nowrap' && r.rows === 1, 'group chat with a long name: the one-line message box keeps "Message <group name>" on one line instead of wrapping a cut second line ' + JSON.stringify(r));
    await v.close();
  },
  async toast(b) {
    for (const size of ['phone', 1366]) {
      const v = await guest(b, size, 'en');
      await v.consent();
      await sleep(250);
      const r = await v.page.evaluate(() => { const t = document.querySelector('.am-toast'); if (!t) return null; const q = t.getBoundingClientRect(); return { h: Math.round(q.height), w: Math.round(q.width), text: t.textContent, lh: parseFloat(getComputedStyle(t).lineHeight) }; });
      must(r && r.text && r.h < r.lh * 1.6 + 20, 'toast at ' + (size === 'phone' ? 390 : size) + ' px: a short message ("' + (r && r.text) + '") is one line, not squeezed into half the screen width ' + JSON.stringify(r));
      await v.close();
    }
  },
  async avatar(b) {
    const v = await as(b, 'ann', 1366, 'en');
    const look = () => v.page.evaluate(() => [...document.querySelectorAll('.pic')].filter(p => p.getBoundingClientRect().width > 20 && /^\S{1,2}$/.test(p.textContent.trim()) && !p.querySelector('img')).map(p => { const c = getComputedStyle(p), r = p.getBoundingClientRect(); return { at: p.parentElement.className, color: c.color, fs: parseFloat(c.fontSize), w: Math.round(r.width) }; }));
    await menu(v, '#pbtn'); await sleep(900);
    const a = await look();
    await v.page.keyboard.press('Escape'); await sleep(300);
    await menu(v, '#pbtn', '#pmenu [data-go="mprofile"]'); await sleep(1200);
    const c = await look();
    const bad = a.concat(c).filter(x => x.color !== 'rgb(255, 255, 255)' || x.fs < x.w * 0.36);
    must(a.length >= 2 && c.length >= 2 && !bad.length, 'avatar letters (top bar, account menu, profile card) are white and in proportion to the circle, not grey 13 px text ' + JSON.stringify(bad));
    await v.close();
  },
  async titlejump(b) {
    for (const l of ['en', 'fr', 'de']) {
      const v = await as(b, 'ann', 1366, l);
      await v.goto('', 1200);
      const at = () => v.page.evaluate(() => { const q = document.querySelector('#all .row-head .search').getBoundingClientRect(), f = document.querySelector('#fbtn').getBoundingClientRect(); return [Math.round(q.left * 10) / 10, Math.round(f.left * 10) / 10]; });
      const a = await at();
      await v.page.click('#q'); await v.page.keyboard.type('car'); await sleep(800);
      const c = await at();
      await v.page.fill('#q', ''); await sleep(300);
      must(Math.abs(a[0] - c[0]) < 1 && Math.abs(a[1] - c[1]) < 1, 'search box (' + l + ', 1366): it does not jump sideways when typing switches the heading from "All games" to "Results" (search left ' + a[0] + ' -> ' + c[0] + ', Filters ' + a[1] + ' -> ' + c[1] + ')');
      await v.close();
    }
  },
  async swtap(b) {
    const v = await as(b, 'ann', 'phone', 'en');
    await v.page.evaluate(() => { const e = document.querySelector('[data-cookieset]'); if (e) e.click(); });
    await sleep(900);
    const sw = await v.page.evaluate(() => { const e = document.querySelector('#ckan'); const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2; return [-16, 16].map(d => { const h = document.elementFromPoint(x, (r.top + r.bottom) / 2 + d); return !!h && (h === e || e.contains(h)); }); });
    await v.page.keyboard.press('Escape'); await sleep(400);
    await v.page.click('#fbtn'); await sleep(500);
    const cl = await v.page.evaluate(() => { const e = document.querySelector('#clear'); const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2; return [-15, 15].map(d => { const h = document.elementFromPoint(x, (r.top + r.bottom) / 2 + d); return !!h && (h === e || e.contains(h)); }); });
    must(sw.every(Boolean) && cl.every(Boolean), 'phone: on/off switches outside the settings rows (Cookie settings) and "Clear all" in the filter panel answer a tap 15 px above or below them (no visual change) ' + JSON.stringify({ sw, cl }));
    await v.close();
  },
  async footdock(b) {
    for (const size of [1366, 'phone']) {
      const v = await as(b, 'ann', size, 'en');
      for (const h of ['', '#/snake']) {
        await v.goto(h, 2500);
        await v.page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await sleep(900);
        const r = await v.page.evaluate(() => { const d = document.querySelector('#sodl'); if (!d || d.hidden) return null; const a = d.getBoundingClientRect(); const hit = [...document.querySelectorAll('.sitefoot a, .sitefoot button, .sitefoot .gp-by')].filter(e => { const q = e.getBoundingClientRect(); return q.width && q.right > a.left && q.left < a.right && q.bottom > a.top && q.top < a.bottom; }).map(e => e.textContent.trim()); return hit; });
        must(r && !r.length, 'footer at the end of the page (' + (h || 'home') + ', ' + size + '): no footer link or "Made by" text sits under the floating Chat button (' + JSON.stringify(r) + ')');
      }
      await v.close();
    }
  },
  async lobbyfit(b) {
    for (const size of [1366, 1024, 1920]) {
      const v = await as(b, 'ann', size, 'en');
      await v.toParty('last-card'); await sleep(800);
      await v.click('gohost'); await sleep(600);
      await v.click('mkpriv'); await v.waitLobby(1); await sleep(2500);
      const r = await v.page.evaluate(() => { const el = document.querySelector('.g-lobby'), c = el && el.querySelector('.gl-card'), h = c && c.querySelector('.gl-hint'); if (!c) return null; const a = el.getBoundingClientRect(), q = c.getBoundingClientRect(); return { box: [Math.round(a.top), Math.round(a.bottom)], card: [Math.round(q.top), Math.round(q.bottom)], hint: h ? h.textContent.trim() : '' }; });
      must(r && r.card[0] >= r.box[0] && r.card[1] <= r.box[1], 'party lobby (' + size + '): the whole card fits inside the game frame once the "waiting" line appears, bottom corners not cut ' + JSON.stringify(r));
      await v.close();
    }
  },
  async tkwidth(b) {
    for (const [who, size] of [['owner', 1920], ['ann', 1366], ['ann', 1024], ['owner', 1536]]) {
      const v = await as(b, who, size, 'fr', 'dark', size === 1536 ? { viewport: { width: 1536, height: 864 } } : {});
      await v.goto('', 2000);
      await menu(v, '#pbtn', '#pmenu [data-go="msupport"]'); await sleep(600);
      const r = await v.page.evaluate(() => { const t = document.querySelector('#tks'), q = t.getBoundingClientRect(); return { w: Math.round(q.width), mid: Math.round((q.left + q.right) / 2 - innerWidth / 2) }; });
      must(r.w >= 600 && Math.abs(r.mid) <= 2, 'Support page (' + who + ', ' + size + '): the ticket column keeps its width (was squeezed by the full-page padding: 0 px at 1920, 502 px at 1366) and is centred ' + JSON.stringify(r));
      await v.close();
    }
  },
  async badgeink(b) {
    for (const theme of ['dark', 'light']) {
      const v = await as(b, 'ann', 1366, 'en', theme);
      await v.goto('', 2000);
      const r = await v.page.evaluate(() => {
        const lum = c => { const m = c.match(/[\d.]+/g).map(Number); return m.slice(0, 3).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }).reduce((s, x, i) => s + x * [0.2126, 0.7152, 0.0722][i], 0); };
        const ratio = e => { const c = getComputedStyle(e), a = lum(c.color), b = lum(c.backgroundColor); return +((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toFixed(2); };
        const out = {};
        for (const id of ['nbtn', 'abtn', 'ibtn']) { const h = document.getElementById(id); if (!h) continue; const e = document.createElement('em'); e.textContent = '7'; h.append(e); out[id] = ratio(e); e.remove(); }
        const bt = document.createElement('button'); bt.className = 'btn2 dangerfill'; bt.textContent = 'Delete'; document.body.append(bt); out.dangerfill = ratio(bt); bt.remove();
        return out;
      });
      must(Object.keys(r).length >= 3 && Object.values(r).every(x => x >= 4.5), 'unread badges and red confirm buttons (' + theme + '): white text on the red fill reaches 4.5:1 ' + JSON.stringify(r));
      await v.close();
    }
  },
  async mhnarrow(b) {
    for (const size of [320, 360]) {
      const v = await as(b, 'ann', size, 'de');
      await v.goto('', 2000);
      for (const go of ['msettings', 'msupport', 'mprofile']) {
        await v.page.evaluate(g => { const m = g === 'msettings' ? 's' : 'p'; document.querySelector('#' + m + 'btn').click(); document.querySelector('#' + m + 'menu [data-go="' + g + '"]').click(); }, go); await sleep(900);
        const r = await v.page.evaluate(() => { const m = [...document.querySelectorAll('.modal.full')].find(e => !e.hidden && e.getBoundingClientRect().width), h = m.querySelector('.mh h3').getBoundingClientRect(); return { right: Math.round(h.right), W: innerWidth }; });
        must(r.right <= r.W - 8, 'full-page header (' + go + ', ' + size + ', de): the title stays on screen with its margin (the centring grid pushed it off the right edge below 375 px) ' + JSON.stringify(r));
        await v.page.keyboard.press('Escape'); await sleep(500);
      }
      await v.close();
    }
  },
  async pstat(b) {
    for (const size of [320, 344, 360, 375]) {
      const v = await as(b, 'ann', size, 'en');
      await v.goto('#/snake', 3000);
      const bad = [];
      for (const l of LANGS) {
        await setLang(v, l);
        bad.push(...await v.page.evaluate(l => [...document.querySelectorAll('.play-side .am-pstat')].filter(e => e.getBoundingClientRect().width).map(e => { const r = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e.querySelector('span')); const t = g.getBoundingClientRect(); return t.left < r.left - 0.5 || t.right > r.right + 0.5 ? l + ':' + e.querySelector('span').textContent + ' ' + Math.round(t.width) + '>' + Math.round(r.width) : ''; }).filter(Boolean), l));
      }
      must(!bad.length, 'game bar on a ' + size + ' px phone, six languages: the Score / Best labels stay inside their pills ' + JSON.stringify(bad));
      await v.close();
    }
  },
  async profrow(b) {
    for (const size of [320, 360]) {
      const v = await as(b, 'ann', size, 'de');
      await v.goto('', 2000);
      await v.page.evaluate(() => { document.querySelector('#sbtn').click(); document.querySelector('#smenu [data-go="msettings"]').click(); }); await sleep(900);
      await v.page.evaluate(() => { const t = document.querySelector('#snav [data-p="account"]'); if (t) t.click(); }); await sleep(700);
      const w = await v.page.evaluate(() => Math.round(document.querySelector('.se-prof .srw>div').getBoundingClientRect().width));
      must(w >= 150, 'Settings > Account on a ' + size + ' px phone (de): the name column is not crushed by "Profil bearbeiten" (the button wraps under it) ' + w + ' px');
      await v.close();
    }
  },
  async callnote(b) {
    const v = await as(b, 'ann', 1366, 'en');
    await v.goto('', 2000);
    const r = await v.page.evaluate(() => { const st = document.createElement('div'); st.className = 'cl-stage'; st.style.cssText = 'width:480px;height:300px;position:fixed;left:0;top:0'; const n = document.createElement('div'); n.className = 'note cl-note'; n.textContent = 'bob_player turned off the camera and the microphone'; st.append(n); document.body.append(st); const q = n.getBoundingClientRect(), lh = parseFloat(getComputedStyle(n).lineHeight) || 18; st.remove(); return { w: Math.round(q.width), h: Math.round(q.height), lines: Math.round((q.height - 16) / lh) }; });
    must(r.w > 240 && r.lines === 1, 'call window notice: a one-line notice is not squeezed to half the call window (left:50% shrink-to-fit) ' + JSON.stringify(r));
    await v.close();
  },
  async cardfocus(b) {
    const v = await as(b, 'ann', 1366, 'en', 'dark');
    await v.goto('', 2000);
    await v.page.focus('#q');
    for (let i = 0; i < 3; i++) { await v.page.keyboard.press('Tab'); await sleep(150); }
    const r = await v.page.evaluate(() => { const e = document.activeElement, c = getComputedStyle(e), n = e.querySelector('.name'), g = document.createRange(); g.selectNodeContents(n); const t = g.getBoundingClientRect(), q = e.getBoundingClientRect(), off = parseFloat(c.outlineOffset); return { el: e.className, gapLeft: Math.round(t.left - (q.left - off)), gapBottom: Math.round((q.bottom + off) - t.bottom) }; });
    must(r.el === 'card' && r.gapLeft >= 4 && r.gapBottom >= 4, 'keyboard focus on a game card: the focus ring keeps clear of the game name under the picture ' + JSON.stringify(r));
    await v.close();
  },
  async themecolor(b) {
    for (const theme of ['light', 'dark', 'system']) {
      const v = await as(b, 'ann', 'phone', 'en', theme);
      await v.page.emulateMedia({ colorScheme: 'dark' });
      await v.goto('', 2000);
      const r = await v.page.evaluate(() => { const hex = c => '#' + c.match(/\d+/g).slice(0, 3).map(x => (+x).toString(16).padStart(2, '0')).join(''); return { meta: document.querySelector('meta[name="theme-color"]').getAttribute('content'), page: hex(getComputedStyle(document.body).backgroundColor) }; });
      must(r.meta === r.page, 'phone browser bar colour (theme ' + theme + ') matches the page background instead of the old beige/brown ' + JSON.stringify(r));
      await v.close();
    }
  },
  async phclip(b) {
    for (const size of ['phone', 360]) {
      const v = await as(b, 'ann', size, 'en');
      await v.goto('', 2000);
      await v.page.evaluate(() => document.querySelector('#abtn').click()); await sleep(1200);
      const bad = [];
      for (const l of LANGS) {
        await setLang(v, l);
        bad.push(...await v.page.evaluate(l => { const cv = document.createElement('canvas').getContext('2d'); return [...document.querySelectorAll('input[placeholder]')].filter(e => e.getBoundingClientRect().width > 2 && !e.value).map(e => { const c = getComputedStyle(e, '::placeholder'), ci = getComputedStyle(e); cv.font = c.fontWeight + ' ' + c.fontSize + ' ' + c.fontFamily; const tw = cv.measureText(e.placeholder).width, cw = e.clientWidth - parseFloat(ci.paddingLeft) - parseFloat(ci.paddingRight); return tw > cw + 1 && ci.textOverflow !== 'ellipsis' ? l + ':' + e.placeholder : ''; }).filter(Boolean); }, l));
      }
      must(!bad.length, 'Friends search on a ' + (size === 'phone' ? 390 : size) + ' px phone, six languages: a placeholder longer than the box ends with "…" instead of being cut mid-letter ' + JSON.stringify(bad));
      await v.close();
    }
  },
  async profbtn(b) {
    for (const size of [1366, 360]) {
      const v = await as(b, 'ann', size, 'en');
      await v.goto('', 2000);
      await v.page.evaluate(() => { document.querySelector('#pbtn').click(); document.querySelector('#pmenu [data-go="mprofile"]').click(); }); await sleep(1200);
      const bad = [];
      for (const l of LANGS) {
        await setLang(v, l);
        const r = await v.page.evaluate(() => ['#un', '#dn'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().right)).concat(['#unedit', '#dnsave'].map(s => Math.round(document.querySelector(s).getBoundingClientRect().left))));
        if (Math.abs(r[0] - r[1]) > 1 || Math.abs(r[2] - r[3]) > 1) bad.push(l + ':' + r.join(','));
      }
      must(!bad.length, 'Profile page (' + size + '), six languages: the Username and Display name boxes end at the same x and their buttons line up ' + JSON.stringify(bad));
      await v.close();
    }
  },
  async sbjump() {
    const b2 = await lib.chromium.launch(Object.assign(process.platform === 'win32' && !process.env.PW_BUNDLED ? { channel: 'chrome' } : {}, { headless: true, ignoreDefaultArgs: ['--hide-scrollbars'] }));
    const v = await as(b2, 'ann', 1366, 'en');
    await v.goto('', 2000);
    const pos = () => v.page.evaluate(() => ({ sb: innerWidth - document.documentElement.clientWidth, avatar: Math.round(document.querySelector('#pbtn').getBoundingClientRect().right), search: Math.round(document.querySelector('#q').getBoundingClientRect().right) }));
    const a = await pos();
    const moved = [];
    for (const [btn, go] of [['#ibtn', null], ['#pbtn', 'mstats'], ['#sbtn', 'mkeys']]) {
      await v.page.evaluate(([x, g]) => { document.querySelector(x).click(); if (g) document.querySelector('[data-go="' + g + '"]').click(); }, [btn, go]); await sleep(900);
      const c = await pos();
      if (Math.abs(c.avatar - a.avatar) > 1 || Math.abs(c.search - a.search) > 1) moved.push((go || btn) + ':' + JSON.stringify(c));
      await v.page.keyboard.press('Escape'); await sleep(600);
    }
    const z = await pos();
    must(a.sb > 0 && !moved.length && z.avatar === a.avatar, 'desktop with a classic scrollbar (' + a.sb + ' px): opening the Idea box, Stats or Help does not shift the page behind it sideways ' + JSON.stringify({ before: a, moved, after: z }));
    await v.close(); await b2.close();
  },
  async fabfocus(b) {
    for (const size of [1366, 'phone']) {
      const v = await as(b, 'ann', size, 'en');
      await v.goto('', 2000);
      await v.page.focus('#q');
      const hits = [];
      for (let i = 0; i < 44; i++) {
        await v.page.keyboard.press('Tab'); await sleep(110);
        const r = await v.page.evaluate(() => { const e = document.activeElement, f = document.querySelector('#sodl'); if (!e || !f || f.hidden || !e.closest('.card, .fav')) return null; const a = e.getBoundingClientRect(), q = f.getBoundingClientRect(); const ix = Math.max(0, Math.min(a.right, q.right) - Math.max(a.left, q.left)), iy = Math.max(0, Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top)); return ix * iy > 0 ? (e.closest('.card') || e).textContent.trim().slice(0, 20) + ' ' + Math.round(ix) + 'x' + Math.round(iy) : null; });
        if (r) hits.push(r);
      }
      must(!hits.length, 'keyboard through the catalogue (' + size + '): the card scrolled into view is never under the floating Chat button ' + JSON.stringify(hits));
      await v.close();
    }
  },
  async arrows(b) {
    const v = await as(b, 'ann', 1366, 'en');
    await v.goto('#/snake', 3000);
    await v.page.evaluate(() => document.querySelector('#pCtl').click()); await sleep(1200);
    const s = await v.page.context().newCDPSession(v.page);
    await s.send('DOM.enable'); await s.send('CSS.enable');
    const { root } = await s.send('DOM.getDocument', { depth: -1 });
    const { nodeIds } = await s.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '.ctl-l kbd' });
    const r = {};
    for (const id of nodeIds) { const t = (await s.send('DOM.getOuterHTML', { nodeId: id })).outerHTML.replace(/<[^>]+>/g, '').trim(); if (!/^[←↑→↓]$/.test(t)) continue; r[t] = (await s.send('CSS.getPlatformFontsForNode', { nodeId: id })).fonts.map(f => f.familyName).join('|'); }
    const fam = new Set(Object.values(r));
    must(Object.keys(r).length === 4 && fam.size === 1, 'game controls (Snake): the four arrow key caps ← ↑ → ↓ are drawn from one font (before: ← → fell back to a thin system font, ↑ ↓ came from the web font) ' + JSON.stringify(r));
    await v.close();
  },
  async chatland(b) {
    const hits = [];
    for (const [w, h] of [[844, 390], [740, 360], [667, 375], [568, 320]]) {
      const v = await as(b, 'ann', 1366, 'en', 'light', { viewport: { width: w, height: h }, mobile: true });
      for (const g of ['snake', 'terraria']) {
        await v.goto('#/' + g, 3000);
        const r = await v.page.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; const d = document.querySelector('#sodl'), s = document.querySelector('.am-gamebox'); if (!d || d.hidden || !d.offsetWidth || !s) return { missing: true }; const a = R(d), q = R(s), ov = Math.max(0, Math.min(a[2], q[2]) - Math.max(a[0], q[0])) * Math.max(0, Math.min(a[3], q[3]) - Math.max(a[1], q[1])); return { a, q, ov, tap: a[2] - a[0] >= 44 && a[3] - a[1] >= 44, inside: a[0] >= 0 && a[1] >= 0 && a[2] <= innerWidth && a[3] <= innerHeight }; });
        if (r.missing || r.ov || !r.tap || !r.inside) hits.push(w + 'x' + h + ' ' + g + ' ' + JSON.stringify(r));
      }
      await v.close();
    }
    must(!hits.length, 'landscape phones (844x390, 740x360, 667x375, 568x320) on a game: the Chat button sits beside the stage, never over it, 44 px or more and fully on screen ' + JSON.stringify(hits));
  },
  async bubdodge() {
    const b2 = await lib.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
    const hits = [];
    for (const size of [1366, 'phone']) {
      const a = await as(b2, 'bob', size, 'en'), c = await as(b2, 'cat', size, 'en');
      await a.goto('', 1500); await c.goto('', 1500);
      sql("delete from private.rate_hits where action in ('call', 'call_to')");
      const cat = sql("select id from public.profiles where username = 'cat_player'");
      await a.page.evaluate(id => Ameplay.chat.open({ kind: 'dm', id }), cat); await sleep(1500);
      await a.page.evaluate(() => { const x = document.querySelector('#chat .ch-calls [data-clh="voice"]'); if (x) x.click(); });
      for (let i = 0; i < 40 && !(await c.page.evaluate(() => { const e = document.querySelector('#clin'); return !!e && !e.hidden; })); i++) await sleep(500);
      await c.page.evaluate(() => { const x = document.querySelector('#clin [data-cl="acc"]'); if (x) x.click(); }); await sleep(2500);
      await a.page.evaluate(() => { const x = document.querySelector('#clw [data-cl="min"]'); if (x) x.click(); }); await sleep(1200);
      await a.page.evaluate(() => { if (document.body.classList.contains('chat-open')) document.querySelector('#sodl').click(); }); await sleep(800);
      const at = await a.page.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return { x: (r.left + r.right) / 2, y: (r.top + r.bottom) / 2 }; }; const bb = document.querySelector('#clbar .cl-bx'), d = document.querySelector('#sodl'); return bb && d && d.offsetWidth ? { f: R(bb), t: R(d) } : null; });
      if (!at) { hits.push(size + ': no bubble or no Chat button'); } else {
        await a.page.mouse.move(at.f.x, at.f.y); await a.page.mouse.down();
        for (let i = 1; i <= 12; i++) { await a.page.mouse.move(at.f.x + (at.t.x - at.f.x) * i / 12, at.f.y + (at.t.y - at.f.y) * i / 12); await sleep(30); }
        await a.page.mouse.up(); await sleep(800);
        const r = await a.page.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; const p = R(document.querySelector('#clbar')), q = R(document.querySelector('#sodl')); return { bubble: p, chat: q, ov: Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1])), onscreen: p[1] >= 0 && p[3] <= innerHeight }; });
        const vs = a.page.viewportSize(); await a.page.setViewportSize({ width: vs.width - 1, height: vs.height }); await sleep(400); await a.page.setViewportSize(vs); await sleep(800);
        const r2 = await a.page.evaluate(() => { const bb = document.querySelector('#clbar'), d = document.querySelector('#sodl'); if (!bb || bb.hidden || !d || !d.offsetWidth) return null; const p = bb.getBoundingClientRect(), q = d.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(p.right, q.right) - Math.max(p.left, q.left)) * Math.max(0, Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top))); });
        if (r.ov || !r.onscreen || r2) hits.push(size + ' ' + JSON.stringify(r) + ' after resize ' + r2);
      }
      await a.page.evaluate(() => Ameplay.calls.hangup()).catch(() => {}); await sleep(1000);
      await a.close(); await c.close();
    }
    must(!hits.length, 'call bubble dragged onto the Chat button (1366 and phone): it settles just above it, never on top, and stays clear after a resize ' + JSON.stringify(hits));
    await b2.close();
  },
  async skiplink(b) {
    const want = { en: 'Skip to games', fr: 'Aller aux jeux', es: 'Ir a los juegos', de: 'Zu den Spielen springen', it: 'Vai ai giochi', pt: 'Ir para os jogos' };
    const bad = [];
    for (const [lang, size, theme] of [['en', 1366, 'light'], ['fr', 'phone', 'dark'], ['es', 1024, 'light'], ['de', 1366, 'dark'], ['it', 'phone', 'light'], ['pt', 1920, 'light']]) {
      const v = await as(b, 'ann', size, lang, theme);
      await v.goto('', 1800);
      const before = await v.page.evaluate(() => { const s = document.querySelector('.skip'); if (!s) return null; const r = s.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; });
      await v.page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); window.scrollTo(0, 0); });
      await v.page.keyboard.press('Tab'); await sleep(250);
      const on = await v.page.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, top = document.elementFromPoint(x, y); return { first: e.className, text: e.textContent.trim(), r: [r.left, r.top, r.right, r.bottom].map(Math.round), onTop: !!top && (top === e || e.contains(top)), fits: e.scrollWidth <= e.clientWidth + 1 }; });
      await v.page.keyboard.press('Enter'); await sleep(400);
      await v.page.keyboard.press('Tab'); await sleep(250);
      const next = await v.page.evaluate(() => { const e = document.activeElement; return { inMain: !!e.closest('#main'), inSide: !!e.closest('aside'), tag: e.tagName + '.' + e.className }; });
      const ok = before && before.w <= 1 && on.first === 'skip' && on.text === want[lang] && on.r[0] >= 0 && on.r[1] >= 0 && on.r[3] - on.r[1] >= 44 && on.onTop && on.fits && next.inMain && !next.inSide;
      if (!ok) bad.push(lang + ' ' + size + ' ' + theme + ' ' + JSON.stringify({ before, on, next }));
      await v.close();
    }
    must(!bad.length, 'skip link: hidden until the first Tab, then "Skip to games" (in each of the six languages) shows top-left above everything, 44 px tall; Enter moves the next Tab into the games, past the header and the 195 sidebar links ' + JSON.stringify(bad));
  },
  async narrow320(b) {
    const bad = [];
    for (const [size, lang] of [[320, 'de'], [320, 'fr'], [360, 'de'], [344, 'pt']]) {
      const v = await as(b, 'ann', size, lang);
      await v.goto('', 1500);
      await v.page.evaluate(() => document.querySelector('#pbtn').click()); await sleep(300);
      await v.page.evaluate(() => document.querySelector('[data-go="msettings"]').click()); await sleep(1000);
      const r = { head: null, rows: [] };
      for (const pane of ['account', 'data', 'legal']) {
        await v.page.evaluate(p => document.querySelector('#snav [data-p="' + p + '"]').click(), pane); await sleep(700);
        const m = await v.page.evaluate(() => {
          const mh = [...document.querySelectorAll('.full .mh')].find(e => e.offsetWidth), bk = mh && mh.querySelector('.back'), lh = bk ? parseFloat(getComputedStyle(bk).lineHeight) : 0;
          const head = bk ? { lines: Math.round((bk.getBoundingClientRect().height - parseFloat(getComputedStyle(bk).paddingTop) - parseFloat(getComputedStyle(bk).paddingBottom)) / lh), over: bk.scrollWidth > bk.clientWidth + 1 || mh.scrollWidth > mh.clientWidth + 1 } : null;
          const rows = [...document.querySelectorAll('.pane .srw')].filter(x => x.offsetWidth && x.querySelector(':scope>.btn2')).map(x => { const d = x.querySelector(':scope>div'), t = d && d.querySelector('b'), btn = x.querySelector(':scope>.btn2'); if (!t) return null; const tr = t.getBoundingClientRect(), br = btn.getBoundingClientRect(), dr = d.getBoundingClientRect(); const ov = Math.max(0, Math.min(dr.right, br.right) - Math.max(dr.left, br.left)) * Math.max(0, Math.min(dr.bottom, br.bottom) - Math.max(dr.top, br.top)); return { t: t.textContent.trim().slice(0, 24), lines: Math.round(tr.height / parseFloat(getComputedStyle(t).lineHeight)), col: Math.round(dr.width), over: t.scrollWidth > d.clientWidth + 1 || ov > 0 }; }).filter(Boolean);
          return { head, rows };
        });
        r.head = r.head || m.head; r.rows.push(...m.rows);
      }
      const badRows = r.rows.filter(x => x.over || (x.lines > 1 && x.col < 160) || (/@/.test(x.t) && x.lines > 1));
      if (!r.head || r.head.lines !== 1 || r.head.over || badRows.length) bad.push(size + ' ' + lang + ' ' + JSON.stringify({ head: r.head, badRows }));
      await v.close();
    }
    must(!bad.length, 'settings on narrow phones (320 de/fr, 344 pt, 360 de): "Back to games" stays on one line, no row text is squeezed under 160 px into extra lines or under its button, the e-mail never breaks ' + JSON.stringify(bad));
  },
  async tinyscroll(b) {
    const small = () => [...document.querySelectorAll('.mb, .mc')].filter(e => e.getClientRects().length && e.clientHeight && /auto|scroll/.test(getComputedStyle(e).overflowY)).map(e => ({ el: (e.closest('[id]') || {}).id + ' .' + e.className, d: e.scrollHeight - e.clientHeight })).filter(x => x.d > 0 && x.d <= 8);
    const res = {};
    const g = await lib.visitor(b, { viewport: { width: 1242, height: 698 }, dpr: 1.1 });
    await prep('en', 'light')(g); await g.goto('', 1200); await g.consent();
    await g.page.click('[data-aumode="in"]'); await sleep(900);
    res.signin = await g.page.evaluate(small);
    await g.close();
    const v = await as(b, 'ann', 1366, 'en', 'light', { viewport: { width: 1242, height: 698 }, dpr: 1.1 });
    await v.goto('', 1500);
    await v.page.evaluate(() => document.querySelector('#pbtn').click()); await sleep(300);
    await v.page.evaluate(() => document.querySelector('[data-go="msettings"]').click()); await sleep(900);
    await v.page.evaluate(() => document.querySelector('#snav [data-p="legal"]').click()); await sleep(900);
    res.legal = await v.page.evaluate(small);
    await v.close();
    const w = await as(b, 'ann', 1366, 'en', 'light', { viewport: { width: 1280, height: 720 } });
    await w.goto('', 1500);
    await w.page.evaluate(() => document.querySelector('#ibtn').click()); await sleep(1300);
    res.ideas = await w.page.evaluate(small);
    await w.close();
    must(!res.signin.length && !res.legal.length && !res.ideas.length, 'no 3-5 px scroll of blank space: Log in card and Settings > Help and legal at 110 % of 1366x768 (1242x698), Idea box at 1280x720 ' + JSON.stringify(res));
  },
  async callfit() {
    const b2 = await lib.launch({ args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
    const bad = [], seen = [];
    for (const size of [1024, 1366, 'phone']) {
      const a = await as(b2, 'bob', size, 'en'), c = await as(b2, 'cat', size, 'en');
      await a.page.addInitScript(() => { try { localStorage.removeItem('gameplay:callwin'); } catch (e) {} });
      await a.goto('', 1500); await c.goto('', 1500);
      sql("delete from private.rate_hits where action in ('call', 'call_to')");
      const cat = sql("select id from public.profiles where username = 'cat_player'");
      await a.page.evaluate(id => Ameplay.chat.open({ kind: 'dm', id }), cat); await sleep(1500);
      await a.page.evaluate(() => { const x = document.querySelector('#chat .ch-calls [data-clh="voice"]'); if (x) x.click(); });
      for (let i = 0; i < 40 && !(await c.page.evaluate(() => { const e = document.querySelector('#clin'); return !!e && !e.hidden; })); i++) await sleep(500);
      await c.page.evaluate(() => { const x = document.querySelector('#clin [data-cl="acc"]'); if (x) x.click(); }); await sleep(3000);
      const pics = async v => v.page.evaluate(() => [...document.querySelectorAll('#clw .cl-t .pic')].filter(p => p.offsetWidth).map(p => +(parseFloat(getComputedStyle(p).fontSize) / p.getBoundingClientRect().width).toFixed(2)));
      const ra = await pics(a), rc = await pics(c);
      if (!ra.length || [...ra, ...rc].some(x => x < 0.3 || x > 0.45)) bad.push(size + ' letter/circle ' + JSON.stringify([ra, rc]));
      if (size !== 'phone') {
        const o = await a.page.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; const w = document.querySelector('#clw'), ch = document.querySelector('#chat'); if (!w || w.hidden || !ch || ch.hidden) return { missing: true }; const p = R(w), q = R(ch); return { win: p, chat: q, ov: Math.max(0, Math.min(p[2], q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[3], q[3]) - Math.max(p[1], q[1])), ww: p[2] - p[0] }; });
        if (o.missing || o.ov || o.ww < 360) bad.push(size + ' window over chat ' + JSON.stringify(o));
        seen.push(size + ':' + JSON.stringify(o));
      }
      await a.page.evaluate(() => Ameplay.calls.hangup()).catch(() => {}); await sleep(1000);
      await a.close(); await c.close();
    }
    must(!bad.length, 'call window: the avatar letter fills its circle the same way on phones as on desktop (letter 30-45 % of the circle), and a call started from an open chat at 1024 and 1366 leaves the chat panel visible beside it ' + JSON.stringify(bad.length ? bad : seen));
    await b2.close();
  },
  async authlink(b) {
    const v = await guest(b, 'phone', 'en');
    await v.consent();
    const sw = await v.page.evaluate(() => { const e = [...document.querySelectorAll('.au-sw .au-link')].find(x => x.getBoundingClientRect().width); const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2; return [-10, 10].map(d => { const h = document.elementFromPoint(x, (r.top + r.bottom) / 2 + d); return !!h && (h === e || e.contains(h)); }); });
    await v.page.click('[data-aumode="in"]'); await sleep(600);
    const fg = await v.page.evaluate(() => { const e = document.querySelector('#auforgot'); const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2; return [-10, 10].map(d => { const h = document.elementFromPoint(x, (r.top + r.bottom) / 2 + d); return !!h && (h === e || e.contains(h)); }); });
    must(sw.every(Boolean) && fg.every(Boolean), 'phone sign-in card: the "Log in" / "Sign up" and "Forgot password?" text links answer a tap 10 px above or below the text (touch target, no visual change) ' + JSON.stringify({ sw, fg }));
    await v.close();
  },
  async kbdnames(b) {
    const want = { fr: ['Espace', 'Entrée', 'Maj gauche'], de: ['Leertaste', 'Eingabe', 'Umschalt links'], en: ['Space', 'Enter', 'Left Shift'] };
    for (const l of Object.keys(want)) {
      const v = await as(b, 'ann', 1366, l);
      await v.goto('#/snake', 3000);
      await v.page.evaluate(() => document.querySelector('#pCtl').click()); await sleep(1200);
      const k = await v.page.evaluate(() => [...document.querySelectorAll('.ctl-l kbd')].map(e => e.textContent.trim()));
      const miss = want[l].filter(x => !k.includes(x)), eng = l === 'en' ? [] : k.filter(x => want.en.includes(x));
      must(!miss.length && !eng.length && k.includes('X') && k.includes('↑'), 'game controls (Snake, ' + l + '): key names on the key caps are translated (Space, Enter, Left Shift), letters and arrows stay as they are ' + JSON.stringify(k));
      await v.close();
    }
  },
  async favchip(b) {
    const want = { fr: 'Mes favoris', de: 'Meine Favoriten', pt: 'Os meus favoritos', en: 'My favourites' };
    for (const l of Object.keys(want)) {
      const v = await as(b, 'ann', 1366, l);
      await sleep(1500);
      await v.page.evaluate(() => document.querySelector('#fgroups [data-f="f"][data-v="fav"]').click()); await sleep(1200);
      const c = await v.page.evaluate(() => { const e = document.querySelector('#active .chip[data-x="f:fav"]'); return e && { t: e.textContent.trim(), x: !!e.querySelector('[aria-hidden="true"]') }; });
      must(c && c.t === want[l] + '×' && c.x, 'favourites filter chip (' + l + '): the chip label is translated and the × sign stays beside it ' + JSON.stringify(c));
      await v.close();
    }
  },
  async frnbsp(b) {
    const v = await guest(b, 360, 'fr');
    await v.consent();
    const r = await v.page.evaluate(async () => { const a = JSON.parse(await Ameplay.i18nRows('fr')), bad = []; let nb = 0; for (let i = 1; i < a.length; i += 2) { const s = String(a[i]).replace(/<[^>]*>/g, ''); if (/\S [?!:;]/.test(s)) bad.push(s.slice(0, 50)); if (/\S\u202f[?!:;]/.test(s)) nb++; } return { rows: a.length / 2, bad: bad.length, ex: bad.slice(0, 4), nb }; });
    await v.page.click('[data-aumode="in"]'); await sleep(600);
    r.forgot = await v.page.evaluate(() => { const e = document.querySelector('#auforgot'); return e ? e.textContent : null; });
    must(r.rows > 1000 && !r.bad && r.nb > 500 && /oublié\u202f\?$/.test(r.forgot || ''), 'French: "?", "!", ":" and ";" are joined to the word before them by a narrow no-break space in every French row, so they never wrap alone onto the next line (e.g. "Mot de passe oublié ?" on the sign-in card at 360 px) ' + JSON.stringify(r));
    await v.close();
  },
  async chatcall(b) {
    const tok = (await lib.api.login('ann@example.com', 'Passw0rd123')).access_token;
    const bob = sql("select id from public.profiles where username = 'bob_player'");
    sql("update public.chat_groups set deleted_at = now() where deleted_at is null and name = 'Vp call'");
    const gid = await lib.api.rpc('chat_group_create', { p_name: 'Vp call', p_members: [bob] }, tok);
    const want = { fr: 'Appeler', de: 'Anrufen', es: 'Llamar', en: 'Call' }, seen = {};
    for (const l of Object.keys(want)) {
      const v = await as(b, 'ann', 1366, l);
      await v.goto('', 1200);
      await v.page.evaluate(g => Ameplay.chat.open({ kind: 'group', id: g }), gid); await sleep(2200);
      await v.page.evaluate(() => { const h = [...document.querySelectorAll('#chat .so-hd')].find(e => e.getBoundingClientRect().width); if (h) h.click(); }); await sleep(1500);
      seen[l] = await v.page.evaluate(() => { const e = [...document.querySelectorAll('[data-ch="gicall"] span')].find(x => x.getBoundingClientRect().width); return e ? e.textContent.trim() : null; });
      await v.close();
    }
    sql("update public.chat_groups set deleted_at = now() where id = '" + gid + "'");
    must(Object.keys(want).every(l => seen[l] === want[l]), 'group info: the "Call" button is the phone call ("Appeler", "Anrufen", "Llamar"), not the poker word or English ' + JSON.stringify(seen));
  },
  async ntlang(b) {
    const uid = sql("select id from public.profiles where username = 'ann_player'");
    const v = await as(b, 'ann', 1366, 'fr');
    await v.page.evaluate(k => localStorage.setItem(k, JSON.stringify([{ k: 'online', from: 'vp', t: 'bob_player is online', tk: '{u} is online', tv: { u: 'bob_player' }, b: 'Playing Snake', bk: 'Playing {g}', bv: { g: 'Snake' }, id: 'vpn1', at: Date.now() - 60000, r: true, key: 'online|vp|' }])), 'gameplay:notifs:' + uid);
    await v.goto('', 1500);
    await v.page.evaluate(() => document.querySelector('#nbtn').click()); await sleep(800);
    const t = await v.page.evaluate(() => [...document.querySelectorAll('#nlist .nrow .nt-t')].map(e => e.innerText.replace(/\s+/g, ' ').trim()));
    await v.page.evaluate(k => localStorage.removeItem(k), 'gameplay:notifs:' + uid);
    await v.close();
    must(t.length === 1 && /^bob_player est en ligne Joue à Snake/.test(t[0]), 'notifications list: "{u} is online" / "Playing {g}" pushed while the site was in English show in the language chosen later (French here) ' + JSON.stringify(t));
  },
  async darkline(b) {
    const tok = () => { const L = s => { const m = s.trim().match(/^#(..)(..)(..)$/); if (!m) return -1; const [r, g, bl] = m.slice(1).map(x => parseInt(x, 16) / 255).map(x => x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); return +(0.2126 * r + 0.7152 * g + 0.0722 * bl).toFixed(3); }; const st = document.createElement('div'); st.className = 'play-stage'; st.style.display = 'none'; document.body.appendChild(st); const r = { root: getComputedStyle(document.documentElement).getPropertyValue('--line-2').trim(), stage: getComputedStyle(st).getPropertyValue('--line-2').trim() }; st.remove(); r.lum = L(r.root); const av = [...document.querySelectorAll('#chat .sy-ring:not(.un):not(.own):not(.none) .sy-av')].find(e => e.getBoundingClientRect().width); r.ring = av ? getComputedStyle(av).backgroundColor : null; return r; };
    const res = {};
    for (const theme of ['dark', 'light']) {
      const v = await as(b, 'ann', 1366, 'en', theme);
      await v.goto('', 1200);
      await v.page.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); }); await sleep(1500);
      res[theme] = await v.page.evaluate(tok);
      await v.close();
    }
    const ringOk = !res.dark.ring || !/212, 210, 226/.test(res.dark.ring);
    must(res.dark.lum >= 0 && res.dark.lum < 0.08 && res.light.root === '#d4d2e2' && res.dark.stage === '#d4d2e2' && ringOk, 'dark theme: the --line-2 token (story rings, poll and quote lines, hover borders) is dark, light theme and game stage keep #d4d2e2 ' + JSON.stringify(res));
  },
  async locwrap(b) {
    const bad = [];
    for (const [size, lang] of [['phone', 'de'], [320, 'fr'], [1366, 'de']]) {
      const v = await as(b, 'ann', size, lang);
      await v.goto('', 1200);
      const bob = sql("select id from public.profiles where username = 'bob_player'");
      await v.page.evaluate(id => Ameplay.chat.open({ kind: 'dm', id }), bob); await sleep(2000);
      await v.page.evaluate(() => { const f = [...document.querySelectorAll('#chat [data-ch="file"]')].find(e => e.getBoundingClientRect().width); if (f) f.click(); }); await sleep(500);
      await v.page.evaluate(() => { const f = [...document.querySelectorAll('#chat .ch-fh [data-ch="cmloc"]')].find(e => e.getBoundingClientRect().width); if (f) f.click(); }); await sleep(900);
      const r = await v.page.evaluate(() => [...document.querySelectorAll('#chat .cm-locb .so-gr small')].filter(e => e.getBoundingClientRect().width).map(e => ({ t: e.textContent.slice(0, 30), sw: e.scrollWidth, cw: e.clientWidth })));
      if (!r.length || r.some(x => x.sw > x.cw + 1)) bad.push({ size, lang, r });
      await v.close();
    }
    must(!bad.length, 'chat "Send your location": the Approximate / Exact explanations wrap instead of being cut with "…" (390 de, 320 fr, 1366 de) ' + JSON.stringify(bad));
  },
  async chathead(b) {
    const bad = [], seen = [];
    const bob = sql("select id from public.profiles where username = 'bob_player'");
    for (const [size, lang, narrow] of [[320, 'en', true], [360, 'de', true], ['phone', 'fr', false]]) {
      const v = await as(b, 'ann', size, lang);
      await v.goto('', 1200);
      await v.page.evaluate(id => Ameplay.chat.open({ kind: 'dm', id }), bob); await sleep(2200);
      const r = await v.page.evaluate(() => { const h = [...document.querySelectorAll('#chat .ch-h')].find(e => e.getBoundingClientRect().width); if (!h) return null; const n = h.querySelector('.ch-n b'), c = h.querySelector('.ch-calls'); return { name: Math.round(h.querySelector('.ch-n').getBoundingClientRect().width), cut: n.scrollWidth > n.clientWidth + 1, calls: !!c && c.getBoundingClientRect().width > 0 }; });
      await v.page.evaluate(() => { const m = [...document.querySelectorAll('#chat [data-ch="hmenu"]')].find(e => e.getBoundingClientRect().width); if (m) m.click(); }); await sleep(600);
      r.menu = await v.page.evaluate(() => [...document.querySelectorAll('.so-menu .so-mi')].length);
      seen.push(Object.assign({ size, lang }, r));
      if (!r || r.cut || (narrow && (r.name < 100 || r.calls)) || (!narrow && !r.calls) || r.menu < 3) bad.push(size + ' ' + lang);
      await v.close();
    }
    must(!bad.length, 'phone chat header at 320 and 360 px: the name is readable (column >= 100 px, "bob_player" not cut) because the voice / video buttons move to the ⋮ menu (still listed there); at 390 they stay in the header ' + JSON.stringify(seen));
  },
  async recapbar(b) {
    const seen = [], undo = recapSeed();
    try {
      for (const lang of ['de', 'fr', 'pt']) {
        const v = await as(b, 'ann', 320, lang);
        await v.goto('', 1200);
        await recapOpen(v);
        seen.push(await v.page.evaluate(() => { const p = document.querySelector('.rc-pos'); if (!p || !p.getBoundingClientRect().width) return null; const rg = document.createRange(); rg.selectNodeContents(p); const tops = new Set([...rg.getClientRects()].map(r => Math.round(r.top))); const bar = p.parentElement.getBoundingClientRect(); return { t: p.textContent, lines: tops.size, inside: [...p.parentElement.children].every(c => { const r = c.getBoundingClientRect(); return r.left >= bar.left - 1 && r.right <= bar.right + 1; }) }; }));
        await v.close();
      }
    } finally { undo(); }
    must(seen.every(s => s && s.lines === 1 && s.inside), 'recap at 320 px: "Card 1 of 5" stays on one line between Back and Next (de, fr, pt) ' + JSON.stringify(seen));
  },
  async newnarrow(b) {
    const res = {};
    const v = await as(b, 'ann', 320, 'de');
    await v.goto('', 1200);
    await v.page.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); }); await sleep(1800);
    res.tabs = await v.page.evaluate(() => { const t = [...document.querySelectorAll('#chat .cg-tabs')].find(e => e.getBoundingClientRect().width); return t ? t.scrollWidth - t.clientWidth : null; });
    await v.close();
    const w = await as(b, 'ann', 'phone', 'pt');
    await w.goto('', 1200);
    await w.page.evaluate(() => document.querySelector('#pbtn').click()); await sleep(400);
    await w.page.evaluate(() => document.querySelector('#pmenu [data-go="mprofile"]').click()); await sleep(1800);
    res.facts = await w.page.evaluate(() => [...document.querySelectorAll('.pf-facts small')].filter(e => e.getBoundingClientRect().width).map(e => ({ t: e.textContent, over: e.scrollWidth - e.clientWidth })));
    await w.close();
    must(res.tabs !== null && (res.tabs <= 0 || res.tabs > 8) && res.facts.length && res.facts.every(f => f.over <= 1), 'new screens at phone width: the chat list tabs at 320 px German do not scroll by 1-8 px, and the profile showcase labels stay inside their tiles in Portuguese ("Jogos experimentados") ' + JSON.stringify(res));
  },
  async pfdate(b) {
    const bad = [], seen = [];
    for (const [size, lang] of [['phone', 'de'], ['phone', 'fr'], ['phone', 'pt'], [768, 'de']]) {
      const v = await as(b, 'test', size, lang, 'light', size === 768 ? { viewport: { width: 768, height: 1024 }, mobile: true } : {});
      await v.goto('', 1200);
      await v.page.evaluate(() => document.querySelector('#pbtn').click()); await sleep(400);
      await v.page.evaluate(() => document.querySelector('#pmenu [data-go="mprofile"]').click()); await sleep(1800);
      const r = await v.page.evaluate(() => [...document.querySelectorAll('#pf-own .pf-facts b, #pf-own .pf-facts small')].filter(e => e.getBoundingClientRect().width).map(e => ({ t: e.textContent, over: e.scrollWidth - e.clientWidth })));
      seen.push({ size, lang, r });
      if (!r.length || r.some(x => x.over > 1)) bad.push(size + ' ' + lang);
      await v.close();
    }
    must(!bad.length, 'profile showcase: "Member since" (Dez. 2026, déc. 2026, dez. de 2026) and the labels are shown whole on phones and at 768 px, not cut with "…" ' + JSON.stringify(seen));
  },
  async pfletter(b) {
    const seen = [];
    const bob = sql("select id from public.profiles where username = 'bob_player'");
    for (const [size, theme] of [['phone', 'dark'], [1366, 'light']]) {
      const v = await as(b, 'ann', size, 'en', theme);
      await v.goto('', 1200);
      await v.page.evaluate(id => Ameplay.chat.open({ kind: 'dm', id }), bob); await sleep(2000);
      await v.page.evaluate(() => { const h = [...document.querySelectorAll('#chat .so-hd')].find(e => e.getBoundingClientRect().width); if (h) h.click(); }); await sleep(1500);
      seen.push(await v.page.evaluate(() => { const p = [...document.querySelectorAll('#chat .so-pf .pic')].find(e => e.getBoundingClientRect().width); return p ? getComputedStyle(p).color : null; }));
      await v.close();
    }
    must(seen.every(c => c === 'rgb(255, 255, 255)'), 'chat profile card: the big avatar letter is white like every other avatar (it was the grey label colour) ' + JSON.stringify(seen));
  },
  async ddrow(b) {
    const bad = [], seen = [];
    for (const [size, lang] of [['phone', 'fr'], [320, 'de'], ['phone', 'pt']]) {
      const v = await as(b, 'test', size, lang);
      await v.goto('', 1200);
      await v.page.evaluate(() => document.querySelector('#pbtn').click()); await sleep(300);
      await v.page.evaluate(() => document.querySelector('[data-go="msettings"]').click()); await sleep(900);
      for (const p of ['privacy', 'notifications', 'appearance']) {
        await v.page.evaluate(x => { const n = document.querySelector('#snav [data-p="' + x + '"]'); if (n) n.click(); }, p); await sleep(700);
        const r = await v.page.evaluate(() => [...document.querySelectorAll('.pane .srw')].filter(e => e.getBoundingClientRect().width && e.querySelector(':scope>.dd')).map(e => { const t = e.querySelector(':scope>div:not(.dd)'), d = e.querySelector(':scope>.dd'); const tr = t.getBoundingClientRect(), dr = d.getBoundingClientRect(); return { t: (t.querySelector('b') || t).textContent.slice(0, 24), w: Math.round(tr.width), below: dr.top >= tr.bottom - 1, over: !(dr.left >= tr.right - 1 || dr.top >= tr.bottom - 1) }; }));
        r.forEach(x => { if ((x.w < 150 && !x.below) || x.over) bad.push(Object.assign({ size, lang, p }, x)); });
        seen.push(size + lang + p + ':' + r.length);
      }
      await v.close();
    }
    must(!bad.length, 'Settings rows with a drop-down (e.g. Privacy > Do not disturb with its long choices): the text keeps at least 150 px or the drop-down moves under it (390 fr, 320 de, 390 pt) ' + JSON.stringify({ bad: bad.slice(0, 6), seen }));
  },
  async listhead(b) {
    const seen = [];
    for (const [size, lang] of [[320, 'en'], [320, 'de'], [320, 'fr']]) {
      const v = await as(b, 'ann', size, lang);
      await v.goto('', 1200);
      await v.page.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); }); await sleep(1800);
      seen.push(await v.page.evaluate(() => { const e = [...document.querySelectorAll('#chat .so-lc')].find(x => x.getBoundingClientRect().width); if (!e) return null; const c = getComputedStyle(e); return { t: e.textContent, cut: e.scrollWidth > e.clientWidth + 1, ell: c.textOverflow === 'ellipsis' && c.display === 'block' }; }));
      await v.close();
    }
    must(seen.every(s => s && (!s.cut || s.ell)), 'phone chat list header at 320 px: "0 online · 10 friends" ends in "…" when it does not fit instead of being cut mid-letter (en, de, fr) ' + JSON.stringify(seen));
  },
  async touch44(b) {
    const hit = ([sel, dx, dy]) => document.querySelectorAll(sel).length ? [...document.querySelectorAll(sel)].filter(e => e.getBoundingClientRect().width).map(e => { const r = e.getBoundingClientRect(), x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2; return [[-dx, 0], [dx, 0], [0, -dy], [0, dy]].map(([a, c]) => { const h = document.elementFromPoint(x + a, y + c); return !!h && (h === e || e.contains(h)); }).every(Boolean); }) : ['none'];
    const undo = recapSeed();
    let v;
    const res = {};
    try {
      v = await as(b, 'ann', 'phone', 'en');
      await v.goto('', 1200);
      await v.page.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); }); await sleep(1500);
      res.add = await v.page.evaluate(hit, ['#chat .sy-add', 20, 20]);
      await v.page.evaluate(() => document.querySelector('#chat .sy-add').click()); await sleep(1200);
      res.dots = await v.page.evaluate(hit, ['#chat .sy-c .sy-dot', 0, 20]);
      await v.page.evaluate(() => { const x = [...document.querySelectorAll('#chat [data-st="x"], #chat [data-ch="close"]')].find(e => e.getBoundingClientRect().width); if (x) x.click(); }); await sleep(500);
      await v.goto('', 1200);
      await recapOpen(v);
      res.recap = await v.page.evaluate(hit, ['.rc-dot', 0, 20]);
      await v.close();
    } finally { undo(); }
    const all = [].concat(res.add, res.dots, res.recap);
    must(all.length >= 8 && all.every(x => x === true), 'phone (touch): the story "+" button, the story colour dots and the recap card dots answer a tap 20 px from their centre (44 px touch targets, no visual change) ' + JSON.stringify(res));
  }
};

(async () => {
  const b = await lib.launch();
  for (const k of Object.keys(T)) {
    if (ONLY.length && !ONLY.includes(k)) continue;
    try { await T[k](b); } catch (e) { fail.push(k + ': error ' + String(e && e.message || e).split('\n')[0].slice(0, 200)); }
  }
  for (const who of ['ann', 'test']) { try { const v = await as(b, who, 1366, 'en'); await v.close(); } catch (e) {} }
  await b.close();
  out.forEach(m => console.log('PASS ' + m));
  fail.forEach(m => console.log('FAIL ' + m));
  console.log(fail.length ? fail.length + ' failing' : 'all passing');
  process.exit(fail.length ? 1 : 0);
})();
