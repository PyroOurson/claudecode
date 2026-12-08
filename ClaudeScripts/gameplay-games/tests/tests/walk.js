const lib = require('../lib.js');
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const OUT = process.env.WALK_OUT || path.join(process.env.STATE_DIR ? path.dirname(process.env.STATE_DIR) : os.tmpdir(), 'walk');
const DBC = process.env.STAGE_DB || 'supabase_db_staging';
const sql = q => execFileSync('docker', ['exec', '-i', DBC, 'psql', '-U', 'postgres', '-d', 'postgres', '-Atqc', q]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const list = (k, d) => (process.env[k] || d).split(',').map(s => s.trim()).filter(Boolean);
const SIZES = { 1920: [1920, 1080], 1366: [1366, 768], 1024: [1024, 768], phone: [390, 844, true], land: [844, 390, true] };
const WHO = { guest: null, player: 'ann', admin: 'dan', owner: 'owner' };
const GAME = process.env.WALK_GAME || 'snake';
const LONG = 'Annabelle-Marie de la Fontaine 🎮';

const S = [];
const screen = (id, roles, go, o = {}) => S.push(Object.assign({ id, roles: roles.split(' '), go }, o));
const P = 'player admin owner', ALL = 'guest player admin owner', STAFF = 'admin owner';
const menu = (btn, item) => async x => { await x.tap(btn); await sleep(250); if (item) { await x.tap(item); await sleep(500); } };
const pane = p => async x => { await x.tap('#sbtn'); await sleep(200); await x.tap('#smenu [data-pane="account"]'); await sleep(400); await x.tap('#snav [data-p="' + p + '"]'); await sleep(500); };
const admin = tab => async x => { await x.hash('#/admin'); await x.p.waitForSelector('#adt tbody tr[data-uid]', { timeout: 30000 }).catch(() => {}); await sleep(1500); if (tab) { await x.tap('[data-adtab="' + tab + '"]'); await sleep(1500); } };

screen('cookie-bar', 'guest', async x => { await sleep(800); }, { main: 1 });
screen('auth-signup', 'guest', async x => { await x.v.consent(); await sleep(600); }, { main: 1 });
screen('auth-signup-empty', 'guest', async x => { await x.v.consent(); await x.tap('#auupform button[type=submit]'); await sleep(600); });
screen('auth-login', 'guest', async x => { await x.v.consent(); await x.tap('[data-aumode="in"]'); await sleep(500); }, { main: 1 });
screen('auth-login-wrong', 'guest', async x => { await x.v.consent(); await x.tap('[data-aumode="in"]'); await x.p.fill('#auemail', 'ann@example.com'); await x.p.fill('#aupass', 'wrong-password-1'); await x.tap('#auform button[type=submit]'); await sleep(2500); });
screen('auth-reset', 'guest', async x => { await x.v.consent(); await x.tap('[data-aumode="in"]'); await x.tap('#auforgot'); await sleep(500); });
screen('auth-legal-sheet', 'guest', async x => { await x.v.consent(); await x.tap('[data-aulegal="terms"]'); await sleep(800); });
screen('cookie-settings', P, async x => { await x.tap('[data-cookieset]'); await sleep(600); });
screen('legal-privacy', ALL, async x => { await x.hash('#/privacy'); await sleep(1200); });
screen('home', P, async x => { await sleep(600); }, { main: 1 });
screen('home-full', P, async x => { await sleep(600); }, { full: 1 });
screen('search-hit', P, async x => { await x.p.fill('#q', 'car'); await sleep(700); });
screen('search-none', P, async x => { await x.p.fill('#q', 'zzqqxx'); await sleep(700); });
screen('filters', P, menu('#fbtn'));
screen('menu-profile', P, menu('#pbtn'), { main: 1 });
screen('menu-settings', P, menu('#sbtn'), { main: 1 });
screen('menu-notifs', P, menu('#nbtn'));
screen('whats-new', P, menu('#sbtn', '#clopen'));
screen('modal-profile', P, menu('#pbtn', '#pmenu [data-go="mprofile"]'), { main: 1 });
screen('modal-stats', P, menu('#pbtn', '#pmenu [data-go="mstats"]'));
screen('modal-support', P, menu('#pbtn', '#pmenu [data-go="msupport"]'));
screen('modal-keys', P, menu('#sbtn', '#smenu [data-go="mkeys"]'));
screen('modal-signout', P, menu('#pbtn', '#pmenu [data-go="msignout"]'));
screen('idea-box', P, menu('#ibtn'));
['account', 'appearance', 'notifications', 'privacy', 'data', 'controls', 'legal'].forEach(p => screen('settings-' + p, P, pane(p), { main: p === 'account' ? 1 : 0 }));
screen('chat-list', P, menu('#abtn'));
screen('chat-dm', P, async x => { await x.p.evaluate(id => Ameplay.chat && Ameplay.chat.open({ kind: 'dm', id }), x.ids.bob); await sleep(2000); });
screen('chat-group', 'player', async x => { if (x.ids.group) await x.p.evaluate(id => Ameplay.chat && Ameplay.chat.open({ kind: 'group', id }), x.ids.group); await sleep(2000); });
screen('game-start', P, async x => { await x.game(); }, { main: 1 });
screen('game-playing', P, async x => { await x.game(); await x.p.evaluate(() => { const s = document.querySelector('.g-overlay.show [data-a="1"]'); if (s) s.click(); }); await sleep(1500); });
screen('game-pause', P, async x => { await x.game(); await x.tap('#pPause'); await sleep(600); });
screen('game-theater-off', P, async x => { await x.game(); await x.tap('[data-theater]'); await sleep(800); });
screen('game-fullscreen', P, async x => { await x.game(); await x.tap('[data-fs]'); await sleep(1200); });
screen('game-more', P, async x => { await x.game(); await x.p.evaluate(() => { const m = document.querySelector('#more, #ginfo'); if (m) m.scrollIntoView(); }); await sleep(800); });
screen('admin-users', STAFF, admin(), { main: 1 });
screen('admin-card', STAFF, async x => { await admin()(x); await x.p.evaluate(() => { const r = [...document.querySelectorAll('#adt tbody tr[data-uid]')].find(r => /ann_player/.test(r.textContent)); if (r) r.click(); }); await sleep(2500); });
screen('admin-create', STAFF, async x => { await admin()(x); await x.tap('[data-adnew]'); await sleep(600); });
['tickets', 'stats', 'log', 'site', 'ideas'].forEach(t => screen('admin-' + t, STAFF, admin(t)));

function pageAudit(lang) {
  const W = innerWidth, out = [], seen = new Set();
  const add = (k, el, d) => { const id = k + '|' + where(el); if (seen.has(id) || out.length > 120) return; seen.add(id); out.push({ k, at: where(el), d: d == null ? '' : String(d).slice(0, 140) }); };
  const nm = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
  function where(e) { if (!e || !e.tagName) return '-'; const p = []; for (let x = e; x && x !== document.body && p.length < 4; x = x.parentElement) p.unshift(nm(x)); return p.join(' > '); }
  const shown = e => { const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; if (x.hidden || x.inert) return false; } return r.bottom > 0 && r.top < innerHeight * 3; };
  const skip = e => !!e.closest('.g-root, #frame canvas, svg, script, style, [aria-hidden="true"]');
  if (document.documentElement.scrollWidth > W + 1) add('hscroll', document.documentElement, document.documentElement.scrollWidth + ' > ' + W);
  const txt = e => [...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').replace(/\s+/g, ' ').trim();
  const rgb = c => { let m = String(c).match(/^color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)(?: \/ ([\d.]+))?\)/); if (m) return [m[1] * 255, m[2] * 255, m[3] * 255, m[4] == null ? 1 : +m[4]]; if (!/^rgba?\(/.test(c)) return null; m = c.match(/[\d.]+/g); return m ? [+m[0], +m[1], +m[2], m[3] == null ? 1 : +m[3]] : null; };
  const over = (f, b) => [0, 1, 2].map(i => f[i] * f[3] + b[i] * (1 - f[3])).concat(1);
  const lumOf = v => { const [r, g, b] = v.slice(0, 3).map(x => { x = x / 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const bgOf = e => { const st = []; for (let x = e; x; x = x.parentElement) { const c = getComputedStyle(x); if (c.backgroundImage && c.backgroundImage !== 'none') return null; const b = rgb(c.backgroundColor); if (b === null && c.backgroundColor !== 'transparent') return null; if (b && b[3] > 0) { st.push(b); if (b[3] > 0.99) break; } } let base = st.length && st[st.length - 1][3] > 0.99 ? st.pop() : [255, 255, 255, 1]; for (let i = st.length - 1; i >= 0; i--) base = over(st[i], base); return base; };
  const texts = [];
  for (const e of document.querySelectorAll('body *')) {
    if (skip(e)) continue;
    const t = txt(e);
    const ctl = /^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(e.tagName) || e.getAttribute('role') === 'button';
    if (!t && !ctl) continue;
    if (!shown(e)) continue;
    const c = getComputedStyle(e), r = e.getBoundingClientRect();
    if (t) {
      texts.push(t);
      if (/\bundefined\b|\bNaN\b|\bnull\b|\[object Object\]|\{[a-z]{1,8}\}/.test(t)) add('token', e, t);
      if (lang !== 'en' && window.gpI18n && !e.closest('[translate="no"]')) { const tr = gpI18n.t(t); if (typeof tr === 'string' && tr !== t) add('untranslated', e, t + ' -> ' + tr); }
      const ell = c.textOverflow === 'ellipsis';
      if (e.scrollWidth > e.clientWidth + 1 && /hidden|clip/.test(c.overflowX)) add(ell ? 'ellipsis' : 'clip-x', e, t);
      else if (e.scrollHeight > e.clientHeight + 2 && /hidden|clip/.test(c.overflowY) && c.webkitLineClamp === 'none' && e.clientHeight > 0) add('clip-y', e, t);
      else if (e.scrollWidth > e.clientWidth + 8 && c.display !== 'inline' && c.overflowX === 'visible' && e.clientWidth > 0) add('spill', e, t + ' (' + e.scrollWidth + '>' + e.clientWidth + ')');
      const fc = rgb(c.color), bg = bgOf(e), op = (() => { let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; return o; })();
      if (fc && bg && fc[3] > 0.3 && op > 0.95) { const fl = lumOf(over(fc, bg)), bl = lumOf(bg), ratio = (Math.max(fl, bl) + 0.05) / (Math.min(fl, bl) + 0.05), big = parseFloat(c.fontSize) >= 24 || (parseFloat(c.fontSize) >= 18.6 && +c.fontWeight >= 700); if (ratio < (big ? 3 : 4.5) && !e.closest('[disabled], .is-busy')) add('contrast', e, t.slice(0, 40) + ' ' + ratio.toFixed(2)); }
    }
    if ((r.right > W + 1 || r.left < -1) && !e.closest('.rail, .shelf-row, .adm-tw, [class*="scroll"], .jump, .tabs, #adtabs, .snav, .slist')) add('offscreen', e, Math.round(r.left) + '..' + Math.round(r.right));
    if (ctl && !(e.type === 'hidden')) {
      const lab = (e.getAttribute('aria-label') || '').trim() || (e.getAttribute('title') || '').trim() || (e.innerText || '').trim() || (e.id && document.querySelector('label[for="' + e.id + '"]') ? 'l' : '') || (e.closest('label') ? 'l' : '') || (e.getAttribute('aria-labelledby') ? 'l' : '') || (e.getAttribute('placeholder') || '').trim() || (e.value && e.tagName === 'INPUT' && /button|submit/.test(e.type) ? e.value : '');
      if (!lab) add('noname', e, e.outerHTML.slice(0, 120));
    }
  }
  for (const e of document.querySelectorAll('[aria-label], [title], input[placeholder]')) { if (skip(e) || lang === 'en' || !window.gpI18n || e.closest('[translate="no"]') || !shown(e)) continue; ['aria-label', 'title', 'placeholder'].forEach(a => { const v = e.getAttribute(a); if (v) { const tr = gpI18n.t(v); if (typeof tr === 'string' && tr !== v) add('untranslated-attr', e, a + ': ' + v + ' -> ' + tr); } }); }
  return { issues: out, texts: [...new Set(texts)].slice(0, 400) };
}

async function seed() {
  if (process.env.WALK_SEED === '0') return {};
  const id = u => sql("select id from public.profiles where username = '" + u + "'");
  const ids = { ann: id('ann_player'), bob: id('bob_player'), cat: id('cat_player') };
  const tok = async who => (await lib.api.login(lib.USERS[who][0], lib.USERS[who][1])).access_token;
  const ta = await tok('ann'), tb = await tok('bob');
  const done = sql("select count(*) from public.tickets where subject like 'Walk:%'") !== '0';
  if (!done) {
    const r = (f, b, t) => lib.api.rpc(f, b, t).catch(e => console.log('seed ' + f + ': ' + e.message));
    await r('chat_send', { p_kind: 'dm', p_id: ids.ann, p_type: 'text', p_body: 'Salut ! Tu joues à quoi ce soir ? 🎮 <b>pasted html</b> https://example.com/a-very-long-link-that-should-wrap-somewhere-in-the-bubble-and-not-overflow' }, tb);
    await r('chat_send', { p_kind: 'dm', p_id: ids.bob, p_type: 'text', p_body: 'Supercalifragilisticexpialidocious-without-any-spaces-at-all-to-test-wrapping-in-the-chat-bubble ' + LONG }, ta);
    await r('ticket_create', { p_subject: 'Walk: ' + LONG + ' cannot save progress in fullscreen', p_body: 'Long ticket text '.repeat(20) }, ta);
    await r('idea_create', { p_kind: 'idea', p_title: 'Walk: ' + LONG, p_body: 'Une idée très longue pour voir le retour à la ligne. '.repeat(8), p_files: [], p_game: null, p_ctx: null }, ta);
    await r('chat_group_create', { p_name: 'Les meilleurs joueurs du monde entier 🎮', p_members: [ids.bob, ids.cat] }, ta);
  }
  const dn = sql("select quote_nullable(display_name) from public.profiles where id = '" + ids.ann + "'");
  ids.dn = dn.indexOf('Annabelle') >= 0 ? 'null' : dn || 'null';
  sql("update public.profiles set display_name = '" + LONG.replace(/'/g, "''") + "' where id = '" + ids.ann + "'");
  ids.group = sql("select g.id from public.chat_groups g join public.chat_members m on m.group_id = g.id where m.user_id = '" + ids.ann + "' and g.deleted_at is null order by g.created_at desc limit 1") || null;
  return ids;
}

function plan() {
  if (process.env.WALK_ROLES || process.env.WALK_SIZES || process.env.WALK_THEMES || process.env.WALK_LANGS) {
    const P = [];
    for (const role of list('WALK_ROLES', 'guest,player,owner')) for (const size of list('WALK_SIZES', '1366')) for (const theme of list('WALK_THEMES', 'light')) for (const lang of list('WALK_LANGS', 'en')) P.push({ role, size, theme, lang, zoom: +(process.env.WALK_ZOOM || 1) });
    return P;
  }
  const P = [], R = ['guest', 'player', 'admin', 'owner'];
  R.forEach(role => ['1920', '1366', '1024', 'phone'].forEach(size => P.push({ role, size, theme: 'light', lang: 'en' })));
  R.forEach(role => ['1366', 'phone'].forEach(size => P.push({ role, size, theme: 'dark', lang: 'fr' })));
  ['guest', 'player', 'owner'].forEach(role => ['es', 'de', 'it', 'pt'].forEach(lang => P.push({ role, size: '1366', theme: 'light', lang })));
  ['player', 'owner'].forEach(role => [1.25, 1.5].forEach(zoom => P.push({ role, size: '1366', theme: 'light', lang: 'en', zoom, main: 1 })));
  return P;
}

async function combo(b, c, ids, report) {
  const [w, h, mobile] = SIZES[c.size], z = c.zoom || 1;
  const vp = { viewport: { width: Math.round(w / z), height: Math.round(h / z) }, dpr: z, mobile: !!mobile };
  const init = ([lang, theme]) => { try { localStorage.setItem('gameplay:lang', lang); const v = JSON.parse(localStorage.getItem('gameplay:v1') || '{}'); v.prefs = Object.assign(v.prefs || {}, { theme }); localStorage.setItem('gameplay:v1', JSON.stringify(v)); } catch (e) {} };
  const who = WHO[c.role];
  const v = who ? await lib.player(b, who, Object.assign({}, vp)) : await lib.visitor(b, vp);
  await v.ctx.addInitScript(init, [c.lang, c.theme]);
  const p = v.page, tag = [c.role, c.size + (z !== 1 ? '@' + z : ''), c.theme, c.lang].join('-'), dir = path.join(OUT, tag);
  const fresh = async () => { await p.goto(new URL('', lib.BASE).href); await v.ready(); await p.evaluate(([lang, theme]) => { if (window.gpI18n && gpI18n.lang !== lang) gpI18n.set(lang); const t = document.querySelector('#smenu .seg button[data-t="' + theme + '"]'); if (t && t.getAttribute('aria-pressed') !== 'true') t.click(); }, [c.lang, c.theme]); await sleep(900); };
  const x = { p, v, c, ids, fallback: [] };
  x.tap = async sel => { const el = p.locator(sel).first(); try { await el.click({ timeout: 2500 }); } catch (e) { const ok = await p.evaluate(s => { const e = document.querySelector(s); if (!e) return false; e.click(); return true; }, sel); x.fallback.push(sel + (ok ? ' (not clickable by a user)' : ' (missing)')); } };
  x.hash = async hsh => { await p.evaluate(hh => { location.hash = hh; }, hsh); await sleep(800); };
  x.game = async () => { await x.hash('#/' + GAME); await p.waitForSelector('#frame .g-root', { timeout: 30000 }).catch(() => {}); await sleep(1500); };
  await fresh();
  for (const s of S) {
    if (!s.roles.includes(c.role) || (c.main && !s.main) || (process.env.WALK_ONLY && !new RegExp(process.env.WALK_ONLY).test(s.id))) continue;
    const n0 = v.log.length;
    x.fallback = [];
    let err = null;
    try { await fresh(); await s.go(x); } catch (e) { err = String(e.message || e).split('\n')[0].slice(0, 200); }
    let a = { issues: [], texts: [] };
    try { a = await p.evaluate(pageAudit, c.lang); } catch (e) { err = err || 'audit: ' + e.message; }
    let shot = null;
    if (process.env.WALK_SHOTS !== '0') { try { shot = await v.shot(dir, s.id, !!s.full); } catch (e) {} }
    const log = v.log.slice(n0).filter(l => !/fonts\.g|peerjs|favicon|ERR_ABORTED|net::ERR_BLOCKED/.test(l) && !(s.id === 'auth-login-wrong' && /400/.test(l)));
    report.push({ combo: tag, screen: s.id, shot, err, click: x.fallback, issues: a.issues, log, texts: a.texts });
    process.stdout.write((err || a.issues.length || log.length ? '!' : '.'));
  }
  await v.close();
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const ids = await seed();
  const b = await lib.launch();
  const report = [];
  const P = plan();
  for (const c of P) { process.stdout.write('\n' + JSON.stringify(c) + ' '); try { await combo(b, c, ids, report); } catch (e) { report.push({ combo: JSON.stringify(c), screen: '-', err: String(e.message).slice(0, 300), issues: [], log: [], click: [] }); } write(report); }
  for (const w of ['ann', 'dan', 'owner']) { try { const c = await lib.player(b, w, { setup: v => v.ctx.addInitScript(() => { try { localStorage.setItem('gameplay:lang', 'en'); const x = JSON.parse(localStorage.getItem('gameplay:v1') || '{}'); x.prefs = Object.assign(x.prefs || {}, { theme: 'light' }); localStorage.setItem('gameplay:v1', JSON.stringify(x)); } catch (e) {} }) }); await c.page.evaluate(() => { try { const t = document.querySelector('#smenu .seg button[data-t="light"]'); if (t) t.click(); } catch (e) {} }); await c.page.waitForTimeout(800); await c.close(); } catch (e) {} }
  await b.close();
  if (ids.dn) sql('update public.profiles set display_name = ' + ids.dn + " where id = '" + ids.ann + "'");
  const bad = write(report);
  console.log('\nscreens: ' + report.length + ', with problems: ' + bad + '\nreport: ' + path.join(OUT, 'summary.txt'));
  process.exit(process.env.WALK_STRICT && bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

function write(report) {
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  const by = {};
  report.forEach(r => { (r.err ? [{ k: 'error', at: r.err, d: '' }] : []).concat(r.issues, r.log.map(l => ({ k: 'log', at: l.replace(/^[\d.]+ /, '').slice(0, 160), d: '' })), r.click.map(c => ({ k: 'click', at: c, d: '' }))).forEach(i => { const key = i.k + ' | ' + i.at; (by[key] = by[key] || { d: i.d, n: [] }).n.push(r.combo + '/' + r.screen); }); });
  const en = {};
  report.filter(r => /-en$/.test(r.combo)).forEach(r => (r.texts || []).forEach(t => { en[r.screen + '|' + t] = 1; }));
  const same = {};
  report.filter(r => !/-en$/.test(r.combo)).forEach(r => (r.texts || []).forEach(t => { if (en[r.screen + '|' + t] && /[a-z]{3,} [a-z]{3,}/i.test(t) && !/@|ann_player|bob_player|Walk:|Annabelle/.test(t)) (same[t] = same[t] || new Set()).add(r.combo.split('-').pop()); }));
  const lines = Object.keys(by).sort().map(k => k + '\n    ' + (by[k].d ? by[k].d + '\n    ' : '') + by[k].n.length + 'x: ' + by[k].n.slice(0, 6).join(', '));
  lines.push('', 'SAME TEXT AS ENGLISH (check):', ...Object.keys(same).sort().map(t => '  [' + [...same[t]].join(',') + '] ' + t.slice(0, 120)));
  fs.writeFileSync(path.join(OUT, 'summary.txt'), lines.join('\n'));
  return report.filter(r => r.err || r.log.length || r.issues.some(i => !/ellipsis|contrast/.test(i.k))).length;
}
