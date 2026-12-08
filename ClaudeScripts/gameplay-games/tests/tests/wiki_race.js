const lib = require('../lib.js');
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const cpB = require('child_process'), fsB = require('fs'), pathB = require('path'), osB = require('os');
let html = process.argv[2];
if (!html) {
  const root = pathB.join(__dirname, '..', '..');
  html = pathB.join(fsB.mkdtempSync(pathB.join(osB.tmpdir(), 'gp-wiki-race-')), 'mini.html');
  const py = process.platform === 'win32' ? 'python' : 'python3';
  cpB.execFileSync(py, [pathB.join(root, 'tools', 'assemble.py')], { cwd: root, stdio: 'ignore' });
  cpB.execFileSync(py, [pathB.join(root, 'tools', 'minibuild.py'), html, 'wiki-race'], { cwd: root, stdio: 'ignore' });
}
const FIX = process.env.WR_FIX || path.join(os.tmpdir(), 'wiki-race-fixtures');
const LIVE = process.env.WR_LIVE === '1', OFFLINE = process.env.WR_OFFLINE === '1', SHOTS = process.env.WR_SHOTS || '';
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean), want = k => !ONLY.length || ONLY.includes(k);
fs.mkdirSync(FIX, { recursive: true });
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
const key = u => { const x = new URL(u); const p = [...x.searchParams].filter(([k]) => !['origin', 'format', 'formatversion'].includes(k)).sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).map(([k, v]) => k + '=' + v).join('&'); return x.hostname.split('.')[0] + '-' + crypto.createHash('sha1').update(p).digest('hex').slice(0, 20) + '.json'; };
const API = /^https:\/\/[a-z]{2}\.wikipedia\.org\/w\/api\.php/;
const net = { mode: 'ok', hits: 0, miss: [], live: 0 };
async function setup(ctx) {
  await ctx.route(/^https:\/\/(upload|thumb)\.wikimedia\.org\/|^https:\/\/wikimedia\.org\/api\//, r => LIVE ? r.continue() : r.fulfill({ status: 200, contentType: 'image/png', body: PNG }));
  if (LIVE) ctx.on('response', async res => { if (API.test(res.url()) && res.status() === 200) { try { fs.writeFileSync(path.join(FIX, key(res.url())), await res.body()); net.live++; } catch (e) {} } });
  await ctx.route(API, async r => {
    net.hits++;
    const H = { 'access-control-allow-origin': '*' };
    if (net.mode === 'down') return r.abort('internetdisconnected');
    if (net.mode === 'blocked') return r.fulfill({ status: 200, contentType: 'text/html', headers: H, body: '<html><body><h1>This website is blocked by your school network</h1></body></html>' });
    if (net.mode === 'busy') { net.mode = 'ok'; return r.fulfill({ status: 429, contentType: 'application/json', headers: Object.assign({ 'retry-after': '1' }, H), body: '{}' }); }
    if (net.mode === 'hang') return;
    if (LIVE) return r.continue();
    const f = path.join(FIX, key(r.request().url()));
    if (fs.existsSync(f)) return r.fulfill({ status: 200, contentType: 'application/json', headers: H, body: fs.readFileSync(f) });
    if (OFFLINE) { net.miss.push(r.request().url()); return r.abort('internetdisconnected'); }
    try { const res = await r.fetch(); const body = await res.body(); if (res.status() === 200) fs.writeFileSync(f, body); return r.fulfill({ response: res, body }); } catch (e) { return r.abort('failed').catch(() => {}); }
  });
}
const W = 'document.querySelector("#frame .g-root")._wr';
const out = [], fail = [];
const must = (ok, m) => { (ok ? out : fail).push(m); console.log((ok ? 'ok   ' : 'FAIL ') + m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ui(g) {
  const p = g.page;
  const ev = (fn, a) => p.evaluate(fn, a);
  const st = () => ev(w => { const W = document.querySelector('#frame .g-root')._wr, R = W.R; return { view: W.view, phase: R && R.phase, loading: R && R.loading, clicks: R && R.clicks, cur: R && R.cur && R.cur.title, path: R ? R.path.map(s => (s.b ? '<' : '') + s.t) : [], res: R && R.result, pane: (document.querySelector('#frame .wr-pane:not([hidden])') || {}).innerText || '', lay: (document.querySelector('#frame .wr-lay:not([hidden])') || {}).innerText || '' }; });
  const wait = (fn, a, ms) => p.waitForFunction(fn, a, { timeout: ms || 20000, polling: 100 });
  const until = async (pred, ms = 20000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await st(); if (pred(s)) return s; await sleep(120); } return s; };
  const linkIdx = t => ev(t => { const W = document.querySelector('#frame .g-root')._wr; const L = W.R.cur.links; for (let i = 0; i < L.length; i++) { if (L[i] !== t) continue; const a = document.querySelector('#frame a.wr-a[data-i="' + i + '"]'); if (a && !a.closest('details:not([open])') && a.getClientRects().length) return i; } return -1; }, t);
  const click = async t => { const i = await linkIdx(t); if (i < 0) throw new Error('no visible link to ' + t); const a = p.locator('#frame a.wr-a[data-i="' + i + '"]'); await a.scrollIntoViewIfNeeded(); await a.click(); };
  const btn = async (a, nth) => { const l = p.locator('#frame [data-a="' + a + '"]:visible'); if (!(await l.count())) throw new Error('no visible button ' + a); await l.nth(nth || 0).click(); await sleep(150); };
  const shot = async n => { if (SHOTS) await g.shot(SHOTS, n); };
  return { p, ev, st, wait, until, click, btn, shot, linkIdx };
}
async function openGame(o = {}) { return lib.open(html, 'wiki-race', Object.assign({ setup, wait: 2500 }, o)); }
async function custom(u, a, b) {
  await u.btn('menu').catch(() => {});
  await u.wait(() => !!document.querySelector('#frame .wr-pane [data-c="s"]'));
  await u.p.fill('#frame [data-c="s"]', a);
  await u.p.fill('#frame [data-c="t"]', b);
  await sleep(700);
  await u.p.keyboard.press('Escape');
  await u.btn('custom');
  await u.until(s => s.phase === 'intro', 30000);
  await u.btn('go');
  return u.until(s => s.phase === 'race', 15000);
}
(async () => {
  let g = await openGame();
  let u = await ui(g);
  let plan = null;
  try {
    await u.wait(() => { const r = document.querySelector('#frame .g-root'); return r && r._wr && r._wr.view === 'menu'; });
    if (want('titles')) {
      const r = await u.ev(() => { const W = document.querySelector('#frame .g-root')._wr, n = W.normT, h = W.hrefTitle; return [
        [n('banana_split'), 'Banana split'], [n('  banana   split  '), 'Banana split'], [n('banana split#History'), 'Banana split'], [n('élan'), 'Élan'], [n('ß'), 'ß'], [n('iPhone'), 'IPhone'],
        [h('/wiki/Banana_split'), 'Banana split'], [h('/wiki/Banana%20split#Origins'), 'Banana split'], [h('/wiki/Caf%C3%A9'), 'Café'], [h('/wiki/Special:Random'), ''], [h('/wiki/Category:Fruits'), ''], [h('/wiki/File:Banana.jpg'), ''], [h('/wiki/Cat%C3%A9gorie:Fruit'), ''],
        [h('/wiki/Kategorie:Obst'), ''], [h('/wiki/Help:Contents'), ''], [h('/wiki/Template:Fruit'), ''], [h('/wiki/Talk:Banana'), ''], [h('/w/index.php?title=Banana&action=edit'), ''], [h('https://evil.example/wiki/Banana'), ''], [h('//en.wikipedia.org/wiki/Banana'), ''], [h('javascript:alert(1)'), ''], [h('/wiki/%E0%A4%A'), ''], [h('/wiki/Banana?action=raw'), '']
      ].map(x => [x[0], x[1], x[0] === x[1]]); });
      const bad = r.filter(x => !x[2]);
      must(!bad.length, 'title matching: ' + (r.length - bad.length) + '/' + r.length + ' cases (underscores, spaces, anchors, case, namespaces, foreign hosts)' + (bad.length ? ' failed: ' + JSON.stringify(bad) : ''));
    }
    if (want('data')) {
      const r = await u.ev(() => {
        const W = document.querySelector('#frame .g-root')._wr, D = W.data, L = ['en', 'fr', 'es', 'de', 'it', 'pt'], cq = new Set(D.cq), bad = [];
        for (let d = 0; d < 400; d++) { const ps = L.map(l => W.dailyPair(l, d)); if (ps.some(p => !p || !p.start || !p.target || p.start === p.target)) bad.push('day ' + d); if (new Set(ps.map(p => p && p.sq + p.tq)).size !== 1) bad.push('day ' + d + ' differs across languages'); }
        const a = JSON.stringify(W.dailyPair('fr', 37)), b = JSON.stringify(W.dailyPair('fr', 37));
        let rnd = 0;
        for (const l of L) for (const df of ['e', 'm', 'h']) for (let s = 1; s <= 60; s++) { const p = W.pickPair(l, df, 'any', s); const it = D.items.find(x => x[0] === p.tq), st = D.items.find(x => x[0] === p.sq); rnd++; if (!p.start || !p.target || p.sq === p.tq || it[2] !== df || st[1] === it[1]) bad.push(l + df + s); }
        const per = L.map(l => D.items.filter(x => x[3 + L.indexOf(l)]).length), all6 = D.items.filter(x => L.every((l, i) => x[3 + i])).length;
        return { bad: bad.slice(0, 10), nbad: bad.length, same: a === b, rnd, per, all6, countriesInList: D.items.filter(x => cq.has(x[0])).length, nc: D.cq.length };
      });
      must(!r.nbad && r.same, 'daily pairs: same pair for a day, same articles in all six languages, start differs from target, for 400 days; random pairs follow difficulty and differ in theme (' + r.rnd + ' checked)' + (r.nbad ? ' bad: ' + r.bad.join(',') : ''));
      must(r.per.every(n => n >= 400) && r.all6 >= 300 && r.countriesInList === 0 && r.nc > 190, 'curated lists: per language ' + r.per.join('/') + ', in all six ' + r.all6 + ', countries in the start/target list ' + r.countriesInList + ', banned country items ' + r.nc);
    }
    if (want('sanitize')) {
      const H = [
        '<p>a</p><script>window.__xss=1</script>', '<img src=x onerror="window.__xss=2">', '<a href="javascript:window.__xss=3">j</a>', '<a href="/wiki/Banana" onclick="window.__xss=4">Banana</a>',
        '<svg><script>window.__xss=5</script><a xlink:href="javascript:window.__xss=5">s</a></svg>', '<math><mtext><table><mglyph><style><img src=x onerror="window.__xss=6">', '<iframe src="javascript:window.__xss=7"></iframe><object data="x"></object><embed src="x">',
        '<form action="https://evil.example"><input name=q><button>Go</button></form>', '<div style="background:url(javascript:window.__xss=8)">styled</div>', '<img src="https://evil.example/x.png"><img src="http://upload.wikimedia.org/x.png"><img src="https://upload.wikimedia.org.evil.example/x.png">',
        '<img src="https://upload.wikimedia.org/a.png" srcset="https://evil.example/b.png 2x, https://upload.wikimedia.org/c.png 1.5x" onload="window.__xss=9">', '<a href="/wiki/Banana"><a href="/wiki/Fruit">nested</a></a>', '<noscript><p title="</noscript><img src=x onerror=window.__xss=10>"></noscript>',
        '<template><img src=x onerror="window.__xss=11"></template>', '<base href="https://evil.example/"><meta http-equiv="refresh" content="0;url=https://evil.example"><link rel="stylesheet" href="https://evil.example/x.css"><style>body{display:none}</style>',
        '<details open ontoggle="window.__xss=12"><summary>x</summary>y</details>', '<video><source onerror="window.__xss=13"></video><audio src=x onerror="window.__xss=14"></audio>', '<table><tr><td colspan="9999" onmouseover="window.__xss=15">cell</td></tr></table>',
        '<custom-el onclick="window.__xss=16">custom</custom-el><p is="x" onpointerenter="window.__xss=17">p</p>', '<img src="https://upload.wikimedia.org/m.svg" class="mwe-math-fallback-image-inline" style="width:expression(window.__xss=18);height:2ex">',
        '<a href="https://evil.example/">ext</a><a href="//evil.example/wiki/Banana">proto</a><a href="/wiki/Banana" target="_top" rel="opener">Banana</a><a href="/wiki/Special:Search">s</a>', '<p id="toc">toc</p><span class="mw-editsection"><a href="/w/index.php?title=Banana&action=edit">edit</a></span><sup class="reference"><a href="#cite_note-1">[1]</a></sup>',
        '<div>'.repeat(3000) + 'deep' + '</div>'.repeat(3000), '<p>' + '<b>x</b>'.repeat(70000) + '</p>', '<h2 onclick="window.__xss=19">References</h2><p>gone</p><h2>Taste</h2><p>kept <a href="/wiki/Fruit">fruit</a></p>', '<img src=x:y onerror=window.__xss=20//', '<a href="/wiki/Banana" style="position:fixed;inset:0">overlay</a>'
      ];
      const r = await u.ev(async H => {
        const W = document.querySelector('#frame .g-root')._wr, links = ['Banana', 'Fruit'];
        const TAGS = new Set(['P', 'UL', 'OL', 'LI', 'DL', 'DT', 'DD', 'BLOCKQUOTE', 'PRE', 'B', 'I', 'U', 'S', 'SUB', 'SUP', 'SMALL', 'ABBR', 'CITE', 'Q', 'CODE', 'MARK', 'BR', 'HR', 'CAPTION', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD', 'FIGURE', 'FIGCAPTION', 'DIV', 'RUBY', 'RT', 'RP', 'H2', 'H3', 'H4', 'A', 'IMG', 'TABLE', 'DETAILS', 'SUMMARY']);
        const ATTR = new Set(['class', 'role', 'tabindex', 'data-i', 'colspan', 'rowspan', 'start', 'title', 'src', 'srcset', 'alt', 'width', 'height', 'loading', 'decoding', 'referrerpolicy', 'draggable', 'style', 'aria-disabled']);
        const okUrl = s => /^https:\/\/(upload\.wikimedia\.org|thumb\.wikimedia\.org)\//.test(s) || /^https:\/\/wikimedia\.org\/api\/rest_v1\/media\/math\/render\//.test(s);
        const bad = [];
        const check = (h, i) => {
          const t0 = performance.now(), s = W.sanitize(h, links), ms = performance.now() - t0, d = new DOMParser().parseFromString('<body>' + s.html, 'text/html').body;
          d.querySelectorAll('*').forEach(e => {
            if (!TAGS.has(e.tagName)) bad.push(i + ': tag ' + e.tagName);
            for (const a of e.attributes) { if (!ATTR.has(a.name)) bad.push(i + ': attr ' + a.name); if (/javascript:|expression|url\(/i.test(a.value)) bad.push(i + ': value ' + a.value.slice(0, 40)); }
            if (e.tagName === 'A' && (e.hasAttribute('href') || e.getAttribute('class') !== 'wr-a')) bad.push(i + ': link ' + e.outerHTML.slice(0, 60));
            if (e.tagName === 'A' && e.querySelector('a')) bad.push(i + ': nested link');
            if (e.tagName === 'IMG' && (!okUrl(e.getAttribute('src')) || (e.getAttribute('srcset') || '').split(',').some(x => x.trim() && !okUrl(x.trim())))) bad.push(i + ': img ' + e.getAttribute('src'));
            if (e.hasAttribute('style') && !(e.tagName === 'IMG' && /^(?:(?:width|height|vertical-align):-?[\d.]+ex;?)+$/.test(e.getAttribute('style')))) bad.push(i + ': style ' + e.getAttribute('style'));
          });
          s.links.forEach(t => { if (!links.includes(t)) bad.push(i + ': link title ' + t); });
          if (ms > 1500) bad.push(i + ': slow ' + Math.round(ms));
          return s;
        };
        const res = H.map((h, i) => check(h, i));
        window.__xss = 0;
        for (const h of H) await W.mountSanitized(h, links);
        const refs = res[24].html;
        return { bad, xss: window.__xss, keptLinks: res[3].links.length + res[20].links.length, refsDropped: !/gone/.test(refs) && /kept/.test(refs) && res[24].links.length === 1, srcset: res[10].html.includes('c.png 1.5x') && !res[10].html.includes('evil') };
      }, H);
      must(!r.bad.length && r.xss === 0, 'sanitiser against ' + H.length + ' hostile samples: only allowed tags and attributes, no event handlers, no javascript: or foreign URLs, nothing ran when mounted (' + (r.bad.length ? r.bad.slice(0, 8).join(' | ') : 'clean') + ', __xss=' + r.xss + ')');
      must(r.keptLinks >= 2 && r.refsDropped && r.srcset, 'sanitiser keeps real internal links, drops the References section and filters srcset to Wikimedia (' + JSON.stringify([r.keptLinks, r.refsDropped, r.srcset]) + ')');
    }
    if (want('race') || want('net') || want('rules') || want('i18n') || want('online') || want('player')) {
      plan = await u.ev(async () => {
        const W = document.querySelector('#frame .g-root')._wr;
        const a = await W.load('en', 'Banana'), A = new Set(a.links);
        const mid = ['Fruit', 'Berry (botany)', 'Plant', 'Flowering plant'].find(t => A.has(t));
        const m = await W.load('en', mid);
        const pref = ['Seed', 'Ovary (botany)', 'Pollination', 'Angiosperm', 'Botany', 'Tomato', 'Apple', 'Nut (fruit)'];
        const target = pref.find(t => m.links.includes(t) && !A.has(t)) || m.links.filter(t => !A.has(t) && t !== a.title).sort()[0];
        const other = a.links.filter(t => t !== mid && t !== target && !/^\d/.test(t)).sort()[3];
        return { start: a.title, mid, target, other };
      });
      must(plan && plan.mid && plan.target, 'race plan from saved pages: ' + JSON.stringify(plan));
    }
    if (want('race')) {
      await u.shot('01-menu');
      const s0 = await custom(u, plan.start.toLowerCase(), plan.target.replace(/ /g, '_'));
      must(s0.phase === 'race' && s0.path.join() === plan.start && s0.clicks === 0, 'custom race typed by hand (lower case and underscores) starts on ' + s0.path.join());
      const hd = await u.ev(() => { const q = s => document.querySelector('#frame ' + s); return { tgt: q('.wr-tn').textContent, clk: q('.wr-clk').textContent, back: q('[data-a="back"]').disabled, credit: q('.wr-ft').innerText, href: q('.wr-fa').href, lic: q('.wr-ft a[href*="creativecommons.org/licenses/by-sa/4.0"]') !== null, ext: document.querySelectorAll('#frame .wr-art a[href]').length, art: q('.wr-art').innerText.length }; });
      must(hd.tgt === plan.target && hd.clk === '0' && hd.back, 'header shows target ' + hd.tgt + ', 0 clicks, Back disabled at the start');
      must(/Text from Wikipedia/.test(hd.credit) && hd.lic && /en\.wikipedia\.org\/wiki\/Banana/.test(hd.href) && hd.ext === 0 && hd.art > 3000, 'credit line "Text from Wikipedia, CC BY-SA 4.0" links the article and the licence; the article has no href links (' + hd.art + ' chars)');
      const t1 = await u.ev(() => document.querySelector('#frame .wr-time').textContent);
      await sleep(1300);
      const t2 = await u.ev(() => document.querySelector('#frame .wr-time').textContent);
      must(t1 !== t2, 'timer runs: ' + t1 + ' then ' + t2);
      await u.shot('02-race-start');
      await u.click(plan.mid);
      let s = await u.until(x => x.cur === plan.mid && !x.loading);
      must(s.clicks === 1 && s.path.join('>') === plan.start + '>' + plan.mid, 'clicking a link opens ' + plan.mid + ' (1 click)');
      await u.shot('03-race-mid');
      await u.p.locator('#frame .wr-read').focus();
      await u.p.keyboard.press('Backspace');
      s = await u.until(x => x.cur === plan.start && !x.loading);
      must(s.clicks === 2 && s.path[2] === '<' + plan.start, 'Backspace goes back and counts as a click: ' + s.path.join(' > '));
      await u.p.locator('#frame .wr-step[data-k="1"]').click();
      await sleep(300);
      const pk = await u.ev(() => ({ peek: document.querySelector('#frame .g-root')._wr.R.peek, bar: (document.querySelector('#frame .wr-pkb') || {}).innerText || '', h1: document.querySelector('#frame .wr-art h1').textContent }));
      must(pk.peek === 1 && pk.h1 === plan.mid && /Step 2/.test(pk.bar), 'clicking a path step shows that article read-only (' + pk.bar.replace(/\s+/g, ' ') + ')');
      await u.shot('04-peek');
      await u.btn('endpeek');
      const h1 = await u.ev(() => document.querySelector('#frame .wr-art h1').textContent);
      must(h1 === plan.start, 'leaving the step view returns to the current article');
      await u.click(plan.mid);
      await u.until(x => x.cur === plan.mid && !x.loading);
      await u.click(plan.target);
      s = await u.until(x => x.phase === 'done');
      must(s.res && s.res.won && s.clicks === 4, 'reaching ' + plan.target + ' wins the race in ' + s.clicks + ' clicks');
      s = await u.until(x => /You reached the target/.test(x.pane), 5000);
      const end = await u.ev(() => { const p = document.querySelector('#frame .wr-pane'); return { txt: p.innerText.replace(/\s+/g, ' '), chain: [...p.querySelectorAll('.wr-blk')[0].querySelectorAll('.s')].map(x => x.textContent), short: [...p.querySelectorAll('.wr-blk')].find(b => /Shortest known path/i.test(b.innerText)) ? [...[...p.querySelectorAll('.wr-blk')].find(b => /Shortest known path/i.test(b.innerText)).querySelectorAll('.s')].map(x => x.textContent) : null }; });
      must(/Time/i.test(end.txt) && /Clicks 4/i.test(end.txt) && end.chain.length === 5 && end.chain[4] === plan.target, 'win screen shows time, clicks and the whole path: ' + end.chain.join(' > '));
      must(end.short && end.short.length <= 3 && end.short[end.short.length - 1] === plan.target, 'win screen shows the shortest known path: ' + (end.short || []).join(' > '));
      await u.shot('05-win');
      const sv = await u.ev(() => JSON.parse(localStorage.getItem('gameplay:save:wiki-race') || 'null'));
      must(sv && sv.rec.won === 1 && Object.keys(sv.best).length === 1, 'the win is saved with a best time for this pair');
      await u.btn('replay');
      await u.until(x => x.phase === 'intro');
      await u.shot('06-intro');
      await u.btn('go');
      await u.until(x => x.phase === 'race');
      await u.btn('give');
      await u.shot('07-giveup-ask');
      await u.btn('giveyes');
      s = await u.until(x => /You gave up/.test(x.pane), 6000);
      must(/You gave up/.test(s.pane) && /Best for this race/.test(s.pane), 'giving up ends the race and shows the best time for the pair');
      await u.shot('08-gaveup');
      await u.btn('replay');
      await u.until(x => x.phase === 'intro');
      await u.btn('go');
      await u.until(x => x.phase === 'race');
      await u.ev(() => { document.querySelector('#frame .g-root')._wr.R.rules.tl = 2; });
      s = await u.until(x => /Time is up/.test(x.pane), 8000);
      must(/Time is up/.test(s.pane), 'a time limit ends the race as a loss');
      await u.btn('replay');
      await u.until(x => x.phase === 'intro');
      await u.btn('go');
      await u.until(x => x.phase === 'race');
      const tA = await u.ev(() => document.querySelector('#frame .g-root')._wr.clock());
      await u.ev(() => { const R = document.querySelector('#frame .g-root')._wr.R; R.tgt.red.add('Totally Different Redirect'); });
      const im = await u.ev(() => { const W = document.querySelector('#frame .g-root')._wr, t = W.R.tgt.title; return [W.isTarget(t.toLowerCase()), W.isTarget(t.replace(/ /g, '_') + '#Section'), W.isTarget('totally_Different Redirect#x'), W.isTarget('Banana split')]; });
      must(im.join() === 'true,true,true,false', 'target identity: lower case, underscores, anchors and redirects match; another title does not (' + im.join() + ')');
      await u.ev(() => document.querySelector('#frame .g-root')._wr.nav('Totally Different Redirect'));
      s = await u.until(x => x.phase === 'done', 5000);
      must(s.res && s.res.won && s.path[s.path.length - 1] === plan.target && s.clicks === 1, 'following a redirect to the target wins at once: ' + s.path.join(' > '));
      await u.until(x => /You reached/.test(x.pane), 5000);
      await u.btn('view');
      const vb = await u.ev(() => ({ bar: !!document.querySelector('#frame .wr-pkb [data-a="results"]'), h1: document.querySelector('#frame .wr-art h1').textContent }));
      must(vb.bar && vb.h1 === plan.target, 'after a race the target article can be read, with a way back to the results');
      await u.btn('results');
    }
    if (want('rules')) {
      await u.btn('menu').catch(() => {});
      await u.ev(() => { document.querySelector('#frame .wr-sec').open = true; });
      await u.p.selectOption('#frame select[data-r="back"]', '0');
      await u.p.selectOption('#frame select[data-r="find"]', '0');
      await u.p.selectOption('#frame select[data-r="ctry"]', '0');
      await u.p.selectOption('#frame select[data-r="cl"]', '5');
      await u.shot('09-rules');
      let s = await custom(u, plan.start, plan.target);
      const r1 = await u.ev(() => ({ back: document.querySelector('#frame [data-a="back"]').hidden, ban: document.querySelectorAll('#frame a.wr-a.ban').length, clk: document.querySelector('#frame .wr-clk').textContent }));
      must(r1.back && r1.clk === '0 / 5', 'no-Back rule hides Back; click limit shows ' + r1.clk);
      must(r1.ban > 0, 'countries-banned rule greys out ' + r1.ban + ' country links');
      const bi = await u.ev(() => { const a = document.querySelector('#frame a.wr-a.ban'); return a ? a.getAttribute('data-i') : null; });
      await u.p.locator('#frame a.wr-a[data-i="' + bi + '"]').scrollIntoViewIfNeeded();
      await u.p.locator('#frame a.wr-a[data-i="' + bi + '"]').click({ force: true });
      await sleep(400);
      s = await u.st();
      must(s.clicks === 0 && s.cur === plan.start, 'clicking a banned country does nothing and costs no click');
      await u.shot('10-banned');
      await u.p.locator('#frame .wr-read').focus();
      await u.p.keyboard.press('Control+f');
      await sleep(300);
      must(!(await u.p.$('#frame .wr-find')), 'Ctrl+F is blocked when find in page is off');
      await u.click(plan.mid);
      await u.until(x => x.cur === plan.mid && !x.loading);
      await u.p.keyboard.press('Backspace');
      await sleep(500);
      s = await u.st();
      must(s.cur === plan.mid && s.clicks === 1, 'Backspace does nothing when Back is banned');
      await u.ev(() => { document.querySelector('#frame .g-root')._wr.R.rules.cl = 2; });
      await u.click(plan.target);
      s = await u.until(x => x.phase === 'done', 8000);
      must(s.res && s.res.won, 'the second click still reaches the target with a 2-click limit');
      await u.until(x => /You reached/.test(x.pane), 6000);
      await u.btn('replay');
      await u.until(x => x.phase === 'intro', 8000);
      await u.btn('go');
      await u.until(x => x.phase === 'race');
      await u.ev(() => { document.querySelector('#frame .g-root')._wr.R.rules.cl = 1; });
      await u.click(plan.mid);
      s = await u.until(x => /Out of clicks/.test(x.pane), 8000);
      must(/Out of clicks/.test(s.pane), 'running out of clicks ends the race as a loss');
      await u.btn('menu');
      await u.ev(() => { document.querySelector('#frame .wr-sec').open = true; });
      await u.p.selectOption('#frame select[data-r="back"]', '1');
      await u.p.selectOption('#frame select[data-r="find"]', '1');
      await u.p.selectOption('#frame select[data-r="ctry"]', '1');
      await u.p.selectOption('#frame select[data-r="cl"]', '0');
      await custom(u, plan.start, plan.target);
      await u.p.locator('#frame .wr-read').focus();
      await u.p.keyboard.press('Control+f');
      await sleep(300);
      await u.p.keyboard.type(plan.mid.slice(0, 4).toLowerCase());
      await sleep(300);
      const f = await u.ev(() => ({ c: (document.querySelector('#frame .wr-fc') || {}).textContent, hits: document.querySelectorAll('#frame a.wr-a.hit').length }));
      must(f.hits > 0 && /^1 \/ \d+$/.test(f.c), 'Ctrl+F opens the in-game link finder: ' + f.c);
      await u.shot('11-find');
      await u.p.keyboard.press('Enter');
      await u.p.keyboard.press('Escape');
      await sleep(200);
      must(!(await u.p.$('#frame .wr-find')), 'Esc closes the finder');
      const y0 = await u.ev(() => document.querySelector('#frame .wr-read').scrollTop);
      await u.p.keyboard.press('PageDown');
      await u.p.keyboard.press('ArrowDown');
      const y1 = await u.ev(() => document.querySelector('#frame .wr-read').scrollTop);
      must(y1 > y0 + 200, 'PageDown and arrows scroll the article (' + y0 + ' -> ' + y1 + ')');
      await u.btn('give'); await u.btn('giveyes');
      await u.until(x => /You gave up/.test(x.pane), 6000);
    }
    if (want('net')) {
      await u.btn('menu').catch(() => {});
      net.mode = 'down';
      await u.ev(p => document.querySelector('#frame .g-root')._wr.startSolo('custom', { pair: { start: p.start, target: p.target } }), plan);
      let s = await u.until(x => /cannot be reached/.test(x.pane), 20000);
      must(/Wikipedia cannot be reached on this network/.test(s.pane) && /Try again/.test(s.pane), 'no network: a clear "Wikipedia cannot be reached on this network" screen with Try again');
      await u.shot('12-offline');
      net.mode = 'ok';
      await u.btn('retry');
      s = await u.until(x => x.phase === 'intro', 20000);
      must(s.phase === 'intro', 'Try again recovers once the network is back');
      await u.btn('go');
      await u.until(x => x.phase === 'race');
      await u.ev(() => { const W = document.querySelector('#frame .g-root')._wr; W.PC.clear(); W.PA.clear(); });
      net.mode = 'down';
      const c0 = await u.ev(() => document.querySelector('#frame .g-root')._wr.clock());
      await u.click(plan.mid);
      s = await u.until(x => /cannot be reached/.test(x.lay), 15000);
      await sleep(1200);
      const c1 = await u.ev(() => document.querySelector('#frame .g-root')._wr.clock());
      must(/cannot be reached/.test(s.lay) && s.clicks === 0 && c1 - c0 < 900, 'link click with no network: message over the article, no click counted, timer paused (' + Math.round(c1 - c0) + ' ms)');
      await u.shot('13-offline-race');
      await u.btn('navstay');
      s = await u.st();
      must(!s.lay && s.cur === plan.start && !s.loading, 'Stay on this article closes the message');
      net.mode = 'busy';
      await u.click(plan.mid);
      s = await u.until(x => /busy/.test(x.lay), 8000);
      must(/Wikipedia is busy/.test(s.lay), 'HTTP 429 shows "Wikipedia is busy"');
      s = await u.until(x => x.cur === plan.mid && !x.loading, 15000);
      must(s.cur === plan.mid && s.clicks === 1, 'after a 429 the game retries by itself and loads the article');
      await u.ev(() => { const W = document.querySelector('#frame .g-root')._wr; W.PC.clear(); W.PA.clear(); });
      net.mode = 'blocked';
      await u.click(plan.start);
      s = await u.until(x => /cannot be reached/.test(x.lay), 15000);
      must(/cannot be reached/.test(s.lay), 'a filter page instead of JSON (school block) shows the cannot-be-reached message');
      net.mode = 'ok';
      await u.btn('navretry');
      s = await u.until(x => x.cur === plan.start && !x.loading, 15000);
      must(s.cur === plan.start && s.clicks === 2, 'Try again loads the article and counts the click once');
      await u.ev(() => { const W = document.querySelector('#frame .g-root')._wr; W.PC.clear(); W.PA.clear(); });
      net.mode = 'hang';
      await u.click(plan.mid);
      s = await u.until(x => /too long/.test(x.lay), 25000);
      must(/taking too long/.test(s.lay), 'a request that never answers times out with "Wikipedia is taking too long"');
      net.mode = 'ok';
      await u.btn('navstay');
      await u.btn('give'); await u.btn('giveyes');
      await u.until(x => /You gave up/.test(x.pane), 6000);
      await u.btn('menu');
      net.mode = 'down';
      await u.p.fill('#frame [data-c="s"]', plan.start);
      await u.p.fill('#frame [data-c="t"]', plan.target);
      await u.p.keyboard.press('Escape');
      await u.btn('custom');
      await sleep(1500);
      const ce = await u.ev(() => document.querySelector('#frame .wr-err').textContent);
      must(/cannot be reached/.test(ce), 'custom race form explains when Wikipedia cannot be reached: ' + ce);
      net.mode = 'ok';
    }
    if (want('player')) {
      await u.btn('menu').catch(() => {});
      const ready = () => u.wait(() => { const r = document.querySelector('#frame .g-root'); return r && r._wr && r._wr.view === 'menu' && !!document.querySelector('#frame .wr-pane [data-a="daily"]'); }, null, 20000);
      let okR = 0;
      for (let i = 0; i < 5; i++) {
        if (i % 2) { await u.ev(p => document.querySelector('#frame .g-root')._wr.startSolo('custom', { lang: 'en', pair: { start: p.start, target: p.target } }), plan); await u.until(x => x.phase === 'intro', 15000); if (i === 3) { await u.btn('go'); await u.until(x => x.phase === 'race'); } }
        await u.p.locator('#pRestart').click();
        await sleep(900);
        await ready().then(() => okR++, () => {});
      }
      const lp = await u.ev(() => document.querySelectorAll('#frame .g-root').length);
      must(okR === 5 && lp === 1, 'restart five times (from the menu, the intro and mid-race): back on the menu each time, one game root');
      await u.p.locator('#frame [data-d="h"]').click();
      const rec0 = await u.ev(() => { const v = JSON.parse(localStorage.getItem('gameplay:save:wiki-race')); return v.diff + v.rec.won; });
      await u.p.evaluate(() => { location.hash = '#/'; });
      await sleep(1500);
      await u.p.evaluate(() => { location.hash = '#/wiki-race'; });
      await sleep(2500);
      await ready();
      const rec1 = await u.ev(() => { const S = document.querySelector('#frame .g-root')._wr.S; return S.diff + S.rec.won; });
      const seg = await u.ev(() => document.querySelector('#frame [data-d="h"]').getAttribute('aria-checked'));
      must(rec1 === rec0 && /^h/.test(rec1) && seg === 'true', 'close and reopen keeps the settings and records (' + rec1 + ')');
      const bad = ['null', '{', '[]', '42', '"text"', '{"rules":"x","lang":5}', '{"daily":{"en:1":{"t":-5,"c":2},"xx:1":{"t":1,"c":1}}}', '{"best":{"a":{"t":"NaN","c":1},"b":{"t":1e99,"c":-1}}}', '{"rec":{"won":-1,"streak":1e99,"sd":"x"}}', '{"lang":"xx","diff":"z","theme":"<img src=x onerror=alert(1)>"}', '{"daily":[1,2],"best":[3]}', '{"best":null,"rec":[],"rules":null}', JSON.stringify({ best: Object.fromEntries(Array.from({ length: 1500 }, (_, i) => ['k' + i, { t: 1, c: 1, p: Array(80).fill('x') }])) }), '{"__proto__":{"polluted":1},"rules":{"cl":7,"tl":-1,"back":"no"}}', '{"daily":{"en:5":{"t":100,"c":2,"p":[1,{"a":2},"' + 'x'.repeat(400) + '"]}},"img":"0"}'];
      let okS = 0;
      for (const v of bad) {
        await u.p.evaluate(v => { localStorage.setItem('gameplay:save:wiki-race', v); }, v);
        await u.p.locator('#pRestart').click();
        await sleep(700);
        const ok = await ready().then(() => u.ev(() => { const S = document.querySelector('#frame .g-root')._wr.S; return ['en', 'fr', 'es', 'de', 'it', 'pt', null].includes(S.lang) && ['e', 'm', 'h'].includes(S.diff) && [0, 5, 8, 12, 20].includes(S.rules.cl) && Object.keys(S.best).length <= 200 && Object.values(S.daily).every(d => d.t >= 0) && S.rec.won >= 0 && !({}).polluted; }), () => false);
        if (ok) okS++;
      }
      must(okS === bad.length && !g.errs.length, bad.length + ' corrupt saves: the game opens on the menu with clean settings every time (' + okS + '/' + bad.length + ')');
      await u.p.evaluate(() => localStorage.removeItem('gameplay:save:wiki-race'));
      await u.p.locator('#pRestart').click();
      await ready();
    }
    if (want('i18n')) {
      await u.btn('menu').catch(() => {});
      await u.wait(() => !!document.querySelector('#frame .wr-pane [data-a="daily"]'));
      await u.ev(() => { document.querySelector('#frame [data-c="s"]').value = 'Tour Eiffel'; });
      await u.ev(() => window.gpI18n.set('fr'));
      const lc = await u.wait(() => { const W = document.querySelector('#frame .g-root')._wr, h = document.querySelector('#frame .wr-card.hero'); if (!h) return null; const day = Math.floor((Date.now() - Date.UTC(2026, 11, 7)) / 864e5), dp = W.dailyPair('fr', day), t = h.textContent; return /Course du jour n° \d+/.test(t) && /Prochaine course du jour dans/.test(t) && t.includes(dp.start) && t.includes(dp.target) && document.querySelector('#frame [data-c="s"]').value === 'Tour Eiffel' ? dp.start + ' -> ' + dp.target : null; }, null, 4000).then(h => h.jsonValue(), () => null);
      must(!!lc, 'changing the site language on the menu redraws it: French daily card with French titles (' + lc + '), typed text kept');
      await u.ev(() => window.gpI18n.set('en'));
      await u.ev(() => { document.querySelector('#frame [data-c="s"]').value = ''; });
      const miss = new Set(), scan = async n => { await sleep(500); (await u.ev(() => { const r = document.querySelector('#frame .g-root'), all = [r, ...r.querySelectorAll('*')], txt = new Set(), w = document.createTreeWalker(r, 4); let n; while ((n = w.nextNode())) txt.add(n.nodeValue.replace(/\s+/g, ' ').trim()); return window.gpI18n.scan().filter(x => { const m = /^@(\S+) (.*)$/.exec(x); return m ? all.some(e => (e.getAttribute(m[1]) || '').replace(/\s+/g, ' ').trim() === m[2]) : txt.has(x); }); })).forEach(x => miss.add(n + ': ' + x)); };
      for (const l of ['fr', 'de']) {
        await u.ev(l => window.gpI18n.set(l), l);
        await sleep(600);
        await u.ev(() => document.querySelector('#frame .g-root')._wr.showMenu());
        await u.ev(() => { document.querySelector('#frame .wr-sec').open = true; });
        await scan(l + ' menu');
        if (l === 'fr') await u.shot('20-menu-fr');
        await u.p.fill('#frame [data-c="s"]', 'zzzzqqq');
        await sleep(1500);
        await scan(l + ' autocomplete');
        await u.ev(p => document.querySelector('#frame .g-root')._wr.startSolo('custom', { lang: 'en', pair: { start: p.start, target: p.target } }), plan);
        await u.until(x => x.phase === 'intro', 20000);
        await scan(l + ' intro');
        await u.btn('go');
        await sleep(1000);
        await scan(l + ' countdown');
        await u.until(x => x.phase === 'race');
        await scan(l + ' race');
        if (l === 'fr') await u.shot('21-race-fr');
        await u.btn('tcard'); await scan(l + ' target card'); await u.p.keyboard.press('Escape');
        await u.p.locator('#frame .wr-read').focus(); await u.p.keyboard.press('Control+f'); await u.p.keyboard.type('fru'); await scan(l + ' find'); await u.p.keyboard.press('Escape');
        await u.click(plan.mid); await u.until(x => x.cur === plan.mid && !x.loading);
        await u.p.locator('#frame .wr-step[data-k="0"]').click(); await scan(l + ' peek'); await u.btn('endpeek');
        await u.btn('give'); await scan(l + ' give up'); await u.btn('giveyes');
        await u.until(x => x.phase === 'done' && x.pane, 6000); await scan(l + ' end');
        if (l === 'fr') await u.shot('22-end-fr');
        net.mode = 'down';
        await u.ev(p => document.querySelector('#frame .g-root')._wr.startSolo('custom', { lang: 'en', pair: { start: p.start, target: p.target } }), plan);
        await u.until(x => /retry/.test(x.pane) || x.pane.length > 20 && !/…/.test(x.pane), 15000);
        await scan(l + ' offline');
        net.mode = 'ok';
        await u.btn('menu');
      }
      const txt = await u.ev(() => document.querySelector('#frame .wr-pane').innerText.slice(0, 300));
      await u.ev(() => window.gpI18n.set('en'));
      must(!miss.size && /Rennen/.test(txt), 'French and German: no untranslated text on menu, rules, autocomplete, intro, countdown, race, target card, finder, step view, give-up dialog, end screen and offline screen' + (miss.size ? ': ' + [...miss].slice(0, 12).join(' | ') : ''));
    }
    must(!g.errs.length, 'no page errors: ' + JSON.stringify(g.errs.slice(0, 4)));
    if (OFFLINE) must(!net.miss.length, 'offline run used only saved pages (' + net.miss.length + ' missing: ' + net.miss.slice(0, 2).map(x => decodeURIComponent(x).slice(30, 160)).join(' ; ') + ')');
  } catch (e) { must(false, 'crashed: ' + String(e && e.stack || e).slice(0, 700)); }
  finally { await g.close(); }
  if (want('daily')) {
    const T0 = Date.UTC(2026, 11, 7, 12);
    g = await openGame({ setup: async ctx => { await setup(ctx); await ctx.addInitScript(t => { const n = Date.now.bind(Date), off = t - n(); Date.now = () => n() + off + (window.__wrDay || 0) * 864e5; }, T0); } });
    u = await ui(g);
    try {
      const ready = () => u.wait(() => { const r = document.querySelector('#frame .g-root'); return r && r._wr && r._wr.view === 'menu' && !!document.querySelector('#frame .wr-pane [data-a="daily"]'); }, null, 20000);
      const card = () => u.ev(() => [...document.querySelector('#frame .wr-card.hero').querySelectorAll('p,span,button')].map(e => e.textContent).join(' ').replace(/\s+/g, ' '));
      const play = async () => { await u.btn('daily'); await u.until(x => x.phase === 'intro', 30000); await u.btn('go'); return u.until(x => x.phase === 'race', 30000); };
      const giveUp = async () => { await u.btn('give'); await u.btn('giveyes'); await u.wait(() => !!document.querySelector('#frame .wr-end [data-a="menu"]'), null, 8000); };
      const sv = () => u.ev(() => { const S = document.querySelector('#frame .g-root')._wr.S; return { daily: S.daily, streak: S.rec.streak, played: S.rec.played, won: S.rec.won }; });
      await ready();
      const d0 = await u.ev(() => document.querySelector('#frame .g-root')._wr.dailyPair('en', 0));
      const c0 = await card();
      const s0 = await play();
      const r0 = await u.ev(() => { const R = document.querySelector('#frame .g-root')._wr.R; return { mode: R.mode, day: R.day, start: R.path[0].t, tgt: R.tgt.title, rules: R.rules }; });
      must(c0.includes('Daily race #1') && c0.includes(d0.start) && c0.includes(d0.target) && /Play the daily race/.test(c0) && s0.phase === 'race' && r0.mode === 'daily' && r0.day === 0 && r0.start === d0.start && r0.rules.back === 1 && r0.rules.cl === 0, 'daily race #1 shows today\'s pair and starts on it with the standard rules: ' + d0.start + ' -> ' + d0.target);
      await giveUp();
      const v0 = await sv();
      must(v0.daily['en:0'] && v0.daily['en:0'].w === 0 && v0.streak === 0, 'the first try is the official result: gave up is saved for today (' + JSON.stringify(v0.daily['en:0']) + ')');
      await u.ev(() => { Object.defineProperty(navigator, 'share', { configurable: true, value: d => { window.__wrShared = d.text; return Promise.resolve(); } }); });
      await u.btn('share');
      const sh = await u.ev(() => window.__wrShared || '');
      must(/^Wiki Race · Daily race #1 \(EN\) · gave up · https:\/\/\S+#\/wiki-race$/.test(sh) && !(await u.ev(() => !!document.querySelector('#frame .wr-end [data-a="replay"]'))), 'the daily end screen offers Share result instead of Race again: ' + sh);
      await u.btn('menu');
      await ready();
      await play();
      await u.ev(() => document.querySelector('#frame .g-root')._wr.finish(true));
      await u.wait(() => !!document.querySelector('#frame .wr-end [data-a="menu"]'), null, 8000);
      const e1 = await u.ev(() => document.querySelector('#frame .wr-end').textContent.replace(/\s+/g, ' '));
      const v1 = await sv();
      must(/Official result today: gave up/.test(e1) && v1.daily['en:0'].w === 0 && v1.streak === 0 && v1.played === 2, 'a later win the same day is practice: the official result stays "gave up" and the end screen says so');
      await u.btn('menu');
      await ready();
      const c1 = await card();
      must(/Gave up/.test(c1) && /Practice the daily race/.test(c1), 'the daily card shows today\'s official result and offers practice: ' + c1.slice(0, 160));
      await u.ev(() => { window.__wrDay = 1; });
      await u.p.locator('#pRestart').click();
      await sleep(900);
      await ready();
      const d1 = await u.ev(() => document.querySelector('#frame .g-root')._wr.dailyPair('en', 1));
      const c2 = await card();
      await play();
      await u.ev(() => document.querySelector('#frame .g-root')._wr.finish(true));
      await u.wait(() => !!document.querySelector('#frame .wr-end [data-a="menu"]'), null, 8000);
      const e2 = await u.ev(() => document.querySelector('#frame .wr-end').textContent.replace(/\s+/g, ' '));
      const v2 = await sv();
      must(c2.includes('Daily race #2') && c2.includes(d1.start) && (d1.start !== d0.start || d1.target !== d0.target) && /Daily streak: 1/.test(e2) && v2.daily['en:1'].w === 1 && v2.streak === 1, 'the next day has a new pair (' + d1.start + ' -> ' + d1.target + '); a first-try win starts a daily streak');
      await u.ev(() => { window.__wrDay = 2; });
      await u.p.locator('#pRestart').click();
      await sleep(900);
      await ready();
      await play();
      await u.ev(() => document.querySelector('#frame .g-root')._wr.finish(true));
      await u.wait(() => !!document.querySelector('#frame .wr-end [data-a="menu"]'), null, 8000);
      const v3 = await sv(), e3 = await u.ev(() => document.querySelector('#frame .wr-end').textContent.replace(/\s+/g, ' '));
      const saved = await u.ev(() => JSON.parse(localStorage.getItem('gameplay:save:wiki-race')).rec.streak);
      must(v3.streak === 2 && saved === 2 && /Daily streak: 2/.test(e3), 'winning the next day raises the streak to 2 and it is saved');
      must(!g.errs.length, 'no page errors in the daily race: ' + JSON.stringify(g.errs.slice(0, 3)));
      if (OFFLINE) must(!net.miss.length, 'daily run used only saved pages (' + net.miss.length + ' missing)');
    } catch (e) { must(false, 'daily crashed: ' + String(e && e.stack || e).slice(0, 600)); }
    finally { await g.close(); }
  }
  if (want('qa')) {
    const T0 = Date.UTC(2026, 11, 7, 12);
    const dayInit = async ctx => { await setup(ctx); await ctx.addInitScript(t => { const n = Date.now.bind(Date), off = t - n(); Date.now = () => n() + off + (+(localStorage.getItem('qa:day') || 0)) * 864e5; }, T0); };
    g = await openGame({ setup: dayInit });
    u = await ui(g);
    const menuOn = pg => pg.waitForFunction(() => { const r = document.querySelector('#frame .g-root'); return r && r._wr && r._wr.view === 'menu' && !!document.querySelector('#frame .wr-pane [data-a="daily"]'); }, null, { timeout: 20000, polling: 100 });
    const card = pg => pg.evaluate(() => [...document.querySelector('#frame .wr-card.hero').querySelectorAll('p,span,button')].map(e => e.textContent).join(' ').replace(/\s+/g, ' '));
    const reload = async pg => { await pg.reload(); await sleep(2500); await menuOn(pg); };
    const toMenu = async () => { net.mode = 'ok'; await u.ev(() => { const o = document.querySelector('.g-overlay.show [data-a="1"]'); if (o) o.click(); document.querySelector('#frame .g-root')._wr.showMenu(); }).catch(() => {}); await menuOn(u.p); };
    const blk = async (name, fn) => { try { await fn(); } catch (e) { must(false, name + ' crashed: ' + String(e && e.stack || e).slice(0, 400)); } await toMenu().catch(() => {}); };
    try { await menuOn(u.p); } catch (e) { must(false, 'qa menu did not open'); }
    await blk('double-click on a link', async () => {
      await custom(u, 'Banana', 'Seed');
      await u.click('Fruit'); await u.until(x => x.cur === 'Fruit' && !x.loading);
      const bi = await u.linkIdx('Banana'), ba = u.p.locator('#frame a.wr-a[data-i="' + bi + '"]');
      await ba.scrollIntoViewIfNeeded();
      const bb = await ba.boundingBox();
      await u.p.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2);
      const pos = await u.ev(() => new Promise(res => { const t0 = performance.now(), f = () => { const W = document.querySelector('#frame .g-root')._wr, r = document.querySelector('#frame .wr-read').getBoundingClientRect(); if (W.R.cur.title === 'Banana' && !W.R.loading) { for (const a of document.querySelectorAll('#frame .wr-art a.wr-a')) { const b = a.getBoundingClientRect(); if (b.top > r.top + 10 && b.bottom < r.bottom - 10 && b.width > 8 && !a.classList.contains('ban')) { a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window, detail: 2, clientX: b.left + 2, clientY: b.top + 2 })); return res([Math.round(performance.now() - t0), a.textContent]); } } } if (performance.now() - t0 < 400) requestAnimationFrame(f); else res(null); }; f(); }));
      await sleep(900);
      const d1 = await u.st();
      must(pos && d1.clicks === 2 && d1.cur === 'Banana' && !d1.loading, 'the second click of a double-click lands on the new article and is ignored: no extra click, no skipped article (' + d1.path + ', ' + d1.clicks + ' clicks, link under the pointer ' + (pos && pos[0]) + ' ms after the first click: ' + (pos && pos[1]) + ')');
    });
    await blk('suggestions after leaving the field', async () => {
      await u.p.fill('#frame [data-c="s"]', 'Banana');
      await u.p.fill('#frame [data-c="t"]', 'Seed');
      await sleep(1600);
      const vis = await u.ev(() => [...document.querySelectorAll('#frame .wr-ac')].map(b => !b.querySelector('.wr-sug').hidden));
      must(!vis[0] && vis[1], 'typing the start and moving straight to the target: the start suggestions do not open late over the target field (open lists: ' + JSON.stringify(vis) + ')');
      await u.p.keyboard.press('Escape');
    });
    await blk('menu redrawn while typing', async () => {
      await u.p.locator('#frame [data-c="t"]').click();
      await u.p.keyboard.type('Sea');
      await u.ev(() => window.gpI18n.set('fr'));
      await sleep(700);
      const f = await u.ev(() => { const a = document.activeElement; return [a && a.dataset && a.dataset.c, a && a.value, /Course du jour/i.test(document.querySelector('#frame .wr-card.hero').textContent)]; });
      await u.ev(() => window.gpI18n.set('en'));
      await sleep(700);
      must(f[0] === 't' && f[1] === 'Sea' && f[2], 'a menu redrawn while typing (language change, midnight) keeps the text and the cursor in the field: ' + JSON.stringify(f));
    });
    await blk('double-click on Give up', async () => {
      await custom(u, 'Banana', 'Seed');
      await u.p.locator('#frame [data-a="give"]:visible').dblclick();
      await sleep(250);
      must(await u.ev(() => !!document.querySelector('#frame .wr-pop [data-a="giveyes"]')), 'a double-click on Give up keeps the confirm dialog open instead of closing it with the second click');
    });
    await blk('connection back', async () => {
      await custom(u, 'Banana', 'Seed');
      net.mode = 'down';
      await u.click('Abacá').catch(() => {});
      await u.wait(() => !!document.querySelector('#frame .wr-lay .wr-neterr'), null, 10000);
      const c0 = (await u.st()).clicks;
      net.mode = 'ok';
      await u.ev(() => window.dispatchEvent(new Event('online')));
      const o1 = await u.until(x => x.cur === 'Abacá' && !x.loading, 8000);
      must(o1.cur === 'Abacá' && o1.clicks === c0 + 1 && await u.ev(() => !document.querySelector('#frame .wr-lay .wr-neterr')), 'when the connection comes back the article loads by itself, counted once (' + o1.path + ')');
    });
    await blk('final score and damaged paused races', async () => {
      await custom(u, 'Banana', 'Seed');
      await u.click('Fruit'); await u.until(x => x.cur === 'Fruit' && !x.loading);
      await u.click('Seed'); await u.until(x => x.phase === 'done');
      const sc = await u.ev(() => document.querySelector('#pScore').textContent.trim());
      must(/^\d+:\d\d\.\d$/.test(sc), 'after a win the score in the site bar shows the time with tenths, like the end screen: ' + sc);
      const bad = [{ k: 'en:0' }, { k: 'xx:0', g: 'A', p: [{ t: 'A' }], st: ['A'], c: 0, ck: 0 }, { k: 'en:0', g: 'A', p: 'x', st: ['A'], c: 0, ck: 0 }, { k: 'en:0', g: 'A', p: [{ t: 'A' }], st: [], c: 0, ck: 0 }, { k: 'en:0', g: 'A', p: [{ t: 'A' }], st: ['A'], c: -1, ck: 0 }, { k: 'en:0', g: 'A', p: [{ t: 'A' }], st: ['A'], c: 0, ck: 1e12 }, { k: 'en:0', g: 7, p: [{ t: 'A' }], st: ['A'], c: 0, ck: 0 }, { k: 'en:-3', g: 'A', p: [{ t: 'A' }], st: ['A'], c: 0, ck: 0 }, 'live', 7, null, []];
      const r = await u.ev(B => { const W = document.querySelector('#frame .g-root')._wr; return B.map(b => W.cleanSave({ live: b }).live).concat([W.cleanSave({ live: { k: 'en:0', g: 'Seed', p: [{ t: 'Banana', b: 3 }, 5], st: ['Banana', 9], c: 2, ck: 1500.4 } }).live]); }, bad);
      const last = r.pop();
      must(r.every(x => x === null) && last && last.p.length === 1 && last.p[0].b === 1 && last.st.length === 1 && last.ck === 1500, 'damaged paused daily races in the save are dropped and a good one is cleaned (' + r.filter(x => x !== null).length + ' kept of ' + r.length + ' damaged)');
    });
    await blk('two tabs', async () => {
      const p2 = await g.ctx.newPage();
      await p2.goto(g.base + '#/wiki-race'); await sleep(2500); await menuOn(p2);
      const pl0 = await u.ev(() => document.querySelector('#frame .g-root')._wr.S.rec.played);
      await u.btn('daily'); await u.until(x => x.phase === 'intro', 30000); await u.btn('go'); await u.until(x => x.phase === 'race', 30000);
      await u.btn('give'); await u.btn('giveyes');
      await u.wait(() => !!document.querySelector('#frame .wr-end [data-a="menu"]'), null, 8000);
      await p2.locator('#frame [data-d="h"]').click();
      await sleep(300);
      await reload(u.p);
      const t1 = await card(u.p), s1 = await u.ev(() => { const S = document.querySelector('#frame .g-root')._wr.S; return { d: !!S.daily['en:0'], diff: S.diff, played: S.rec.played }; });
      must(/Gave up/.test(t1) && s1.d && s1.diff === 'h' && s1.played === pl0 + 1, 'two tabs: a setting changed in a second tab keeps the daily result and records saved by the first (' + JSON.stringify(s1) + ', card: ' + t1.slice(0, 90) + ')');
      await p2.close();
    });
    await blk('missed streak', async () => {
      await u.ev(() => { const k = 'gameplay:save:wiki-race', v = JSON.parse(localStorage.getItem(k) || '{}'); v.daily = {}; v.rec = Object.assign({}, v.rec, { streak: 3, sd: 2 }); localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem('qa:day', '5'); });
      await reload(u.p);
      const rc = await u.ev(() => document.querySelector('#frame .wr-recs').innerText.replace(/\s+/g, ' '));
      must(/Daily streak 0/i.test(rc), 'a streak is shown as 0 once a daily race was missed (last streak day 2, today 5): ' + rc);
    });
    await blk('refresh in the daily race', async () => {
      await u.ev(() => { const k = 'gameplay:save:wiki-race', v = JSON.parse(localStorage.getItem(k) || '{}'); v.daily = {}; localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem('qa:day', '5'); });
      await reload(u.p);
      await u.btn('daily'); await u.until(x => x.phase === 'intro', 30000); await u.btn('go'); await u.until(x => x.phase === 'race', 30000);
      await sleep(2300);
      const r0 = await u.st();
      await reload(u.p);
      const t2 = await card(u.p);
      await u.btn('daily');
      const r1 = await u.until(x => x.phase === 'race', 30000);
      const ck1 = await u.ev(() => document.querySelector('#frame .g-root')._wr.clock());
      must(/Continue the daily race/.test(t2) && r1.phase === 'race' && String(r1.path) === String(r0.path) && ck1 >= 2000, 'a refresh in the middle of the daily race keeps it: Continue the daily race, same path, clock kept (' + Math.round(ck1) + ' ms, ' + r1.path + ') (' + t2.slice(0, 220) + ')');
      if (r1.phase === 'race') { await u.btn('give'); await u.btn('giveyes'); await u.wait(() => !!document.querySelector('#frame .wr-end [data-a="menu"]'), null, 8000); }
      const dl = await u.ev(() => document.querySelector('#frame .g-root')._wr.S.daily['en:5']);
      await reload(u.p);
      const t3 = await card(u.p);
      must(dl && dl.w === 0 && dl.t >= 2000 && /Gave up/.test(t3) && /Practice/.test(t3), 'the continued race is the official result, and the daily card then offers practice: ' + JSON.stringify(dl && { w: dl.w, t: dl.t }));
    });
    await blk('refresh in a random or custom race', async () => {
      const cont = pg => pg.evaluate(() => { const c = document.querySelector('#frame .wr-cont'); return c ? c.innerText.replace(/\s+/g, ' ') : ''; });
      await u.ev(() => { const k = 'gameplay:save:wiki-race', v = JSON.parse(localStorage.getItem(k) || '{}'); v.daily = {}; v.live = null; v.run = null; localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem('qa:day', '5'); });
      await reload(u.p);
      await u.btn('daily'); await u.until(x => x.phase === 'intro', 30000); await u.btn('go'); await u.until(x => x.phase === 'race', 30000);
      await sleep(1200);
      await reload(u.p);
      await custom(u, 'Banana', 'Seed');
      await u.click('Fruit'); await u.until(x => x.cur === 'Fruit' && !x.loading);
      await sleep(1800);
      const r0 = await u.st();
      await reload(u.p);
      const c1 = await cont(u.p), d1 = await card(u.p);
      must(/Custom race/i.test(c1) && /Banana/.test(c1) && /Seed/.test(c1) && /1 click/.test(c1) && /Continue the race/.test(c1) && /Continue the daily race/.test(d1), 'after a refresh in a custom race the menu offers Continue the race (pair, clicks) and the paused daily race is still there: ' + JSON.stringify([c1.slice(0, 160), d1.slice(0, 120)]));
      if (!c1) return;
      await u.btn('resume');
      const r1 = await u.until(x => x.phase === 'race', 30000);
      const w1 = await u.ev(() => { const W = document.querySelector('#frame .g-root')._wr; return { m: W.R.mode, ck: W.clock(), c: W.R.clicks }; });
      must(r1.phase === 'race' && w1.m === 'custom' && String(r1.path) === String(r0.path) && w1.c === 1 && w1.ck >= 1500, 'Continue the race resumes the custom race with its path, clicks and clock (' + JSON.stringify({ m: w1.m, ck: Math.round(w1.ck), c: w1.c, path: r1.path }) + ')');
      await u.btn('give'); await u.btn('giveyes'); await u.wait(() => !!document.querySelector('#frame .wr-end [data-a="menu"]'), null, 8000);
      const s2 = await u.ev(() => { const W = document.querySelector('#frame .g-root')._wr; return { run: W.S.run, live: W.S.live && W.S.live.k, d: W.S.daily['en:5'] || null }; });
      await reload(u.p);
      const c2 = await cont(u.p), d2 = await card(u.p);
      must(!s2.run && !c2 && s2.live === 'en:5' && !s2.d && /Continue the daily race/.test(d2), 'a finished custom race is forgotten and never touches the daily race (still paused, no official result): ' + JSON.stringify(s2));
      await u.ev(() => { const k = 'gameplay:save:wiki-race', v = JSON.parse(localStorage.getItem(k) || '{}'); v.run = { m: 'random', l: 'en', id: 'qarandom1', d: 'h', th: 'any', r: { back: 1, find: 1, ctry: 1, cl: 0, tl: 0 }, s: 'Banana', g: 'Seed', sq: '', tq: '', p: [{ t: 'Banana', b: 0 }, { t: 'Fruit', b: 0 }], st: ['Banana', 'Fruit'], c: 1, ck: 4200 }; localStorage.setItem(k, JSON.stringify(v)); });
      await reload(u.p);
      const c3 = await cont(u.p);
      await u.btn('resume');
      const r3 = await u.until(x => x.phase === 'race', 30000);
      const w3 = await u.ev(() => { const W = document.querySelector('#frame .g-root')._wr; return { m: W.R.mode, d: W.R.diff, ck: W.clock(), id: W.R.id }; });
      must(/Random race · Hard/i.test(c3) && /0:04/.test(c3) && r3.cur === 'Fruit' && w3.m === 'random' && w3.d === 'h' && w3.ck >= 4200 && w3.id === 'qarandom1', 'a paused random race shows Random race · Hard with its time and continues where it was: ' + JSON.stringify([c3.slice(0, 120), r3.cur, w3]));
      await u.click('Seed'); await u.until(x => x.phase === 'done');
      const s4 = await u.ev(() => { const W = document.querySelector('#frame .g-root')._wr; return { run: W.S.run, live: W.S.live && W.S.live.k, d: W.S.daily['en:5'] || null, won: W.S.rec.won }; });
      must(!s4.run && s4.live === 'en:5' && !s4.d, 'winning the continued random race clears it and leaves the paused daily race alone: ' + JSON.stringify(s4));
      const bad = [{ m: 'daily', l: 'en', id: 'a', s: 'A', g: 'B', p: [{ t: 'A' }], st: ['A'], c: 0, ck: 0 }, { m: 'random', l: 'xx', id: 'a', s: 'A', g: 'B', p: [{ t: 'A' }], st: ['A'], c: 0, ck: 0 }, { m: 'random', l: 'en', id: '<b>', s: 'A', g: 'B', p: [{ t: 'A' }], st: ['A'], c: 0, ck: 0 }, { m: 'random', l: 'en', id: 'a', s: 'A', g: 5, p: [{ t: 'A' }], st: ['A'], c: 0, ck: 0 }, { m: 'custom', l: 'en', id: 'a', s: 'A', g: 'B', p: [], st: ['A'], c: 0, ck: 0 }, { m: 'custom', l: 'en', id: 'a', s: 'A', g: 'B', p: [{ t: 'A' }], st: ['A'], c: 1.5, ck: 0 }, { m: 'custom', l: 'en', id: 'a', s: 'A', g: 'B', p: [{ t: 'A' }], st: ['A'], c: 0, ck: 1e12 }, { m: 'custom', l: 'en', id: 'a', s: 'A', g: 'B', p: [{ t: 'A' }], st: ['A'], c: 5, ck: 0, r: { cl: 5 } }, { m: 'custom', l: 'en', id: 'a', s: 'A', g: 'B', p: [{ t: 'A' }], st: ['A'], c: 0, ck: 61000, r: { tl: 60 } }, 'run', 7, []];
      const rr = await u.ev(B => { const W = document.querySelector('#frame .g-root')._wr; return B.map(b => W.cleanSave({ run: b }).run).concat([W.cleanSave({ run: { m: 'random', l: 'fr', id: 'x1', d: 'q', th: '<i>', r: { cl: 7, tl: 60, back: 0 }, s: 'A', g: 'B', p: [{ t: 'A', b: 2 }, 3], st: ['A', 4], c: 2, ck: 900.6 } }).run]); }, bad);
      const lr = rr.pop();
      must(rr.every(x => x === null) && lr && lr.d === '' && lr.th === 'any' && lr.r.cl === 0 && lr.r.tl === 60 && lr.r.back === 0 && lr.p.length === 1 && lr.st.length === 1 && lr.ck === 901, 'damaged paused random or custom races in the save are dropped and a good one is cleaned (' + rr.filter(x => x !== null).length + ' kept of ' + rr.length + ' damaged)');
    });
    must(!g.errs.length, 'no page errors in the QA checks: ' + JSON.stringify(g.errs.slice(0, 3)));
    await g.close();
    g = await openGame({ viewport: { width: 390, height: 844 }, mobile: true });
    u = await ui(g);
    try {
      await u.wait(() => !!document.querySelector('#frame .wr-pane [data-a="daily"]'));
      const bad = [];
      for (const l of ['en', 'fr', 'es', 'de', 'it', 'pt']) {
        await u.ev(l => window.gpI18n.set(l), l); await sleep(500);
        await u.ev(() => { const W = document.querySelector('#frame .g-root')._wr; W.showMenu(); document.querySelector('#frame .wr-sec').open = true; });
        await sleep(200);
        bad.push(...await u.ev(l => { const out = []; document.querySelectorAll('#frame .wr-rules .wr-sel').forEach(s => { const c = s.closest('.wr-sec').getBoundingClientRect(), b = s.getBoundingClientRect(), se = s.querySelector('select').getBoundingClientRect(); if (b.right > c.right + 1 || se.right > c.right + 1) out.push(l + ':' + s.firstChild.textContent.trim()); }); const sels = [...document.querySelectorAll('#frame .wr-rules select')].map(s => s.getBoundingClientRect()); for (let i = 0; i + 1 < sels.length; i += 2) if (Math.abs(sels[i].top - sels[i + 1].top) > 2) out.push(l + ': selects of row ' + (i / 2 + 1) + ' not aligned'); const recs = [...document.querySelectorAll('#frame .wr-rec')].map(r => [r.getBoundingClientRect().top, r.querySelector('b').getBoundingClientRect().top]); recs.forEach(a => recs.forEach(b => { if (Math.abs(a[0] - b[0]) < 2 && Math.abs(a[1] - b[1]) > 2) out.push(l + ': record numbers of a row not aligned'); })); return [...new Set(out)]; }, l));
      }
      await u.ev(() => window.gpI18n.set('en'));
      await sleep(600);
      must(!bad.length, 'phone 390x844: the race rules fit the card and line up, and the record numbers line up, in all six languages' + (bad.length ? ': ' + bad.slice(0, 6).join(', ') : ''));
      const small = [];
      const tgt = async n => small.push(...await u.ev(n => { const out = []; document.querySelectorAll('#frame .wr-btn, #frame select, #frame .wr-ac input, #frame .wr-seg button, #frame .wr-tgt').forEach(e => { const b = e.getBoundingClientRect(); if (e.offsetParent && b.width && (b.height < 44 || b.width < 44)) out.push(n + ' ' + (e.textContent.trim() || e.getAttribute('aria-label') || e.tagName).slice(0, 18) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height)); }); document.querySelectorAll('#frame .wr-step').forEach(e => { const b = e.getBoundingClientRect(); if (b.width && b.height < 44) out.push(n + ' path step ' + Math.round(b.height)); }); return out; }, n));
      await u.ev(() => { document.querySelector('#frame .wr-sec').open = true; });
      await tgt('menu');
      await custom(u, 'Banana', 'Seed');
      await tgt('race');
      await u.click('Fruit'); await u.until(x => x.cur === 'Fruit' && !x.loading);
      await tgt('race');
      await u.btn('give'); await sleep(450); await tgt('give up');
      await u.btn('giveyes'); await u.wait(() => !!document.querySelector('#frame .wr-end [data-a="menu"]'), null, 8000);
      await tgt('end');
      must(!small.length, 'phone 390x844 with touch: buttons, fields, choices and path steps give a 44 px target' + (small.length ? ': ' + [...new Set(small)].slice(0, 8).join(', ') : ''));
    } catch (e) { must(false, 'qa phone crashed: ' + String(e && e.stack || e).slice(0, 1400)); }
    finally { await g.close(); }
  }
  if (want('qa2')) {
    const sizes = (pg, sel) => pg.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => e.offsetParent).map(e => ({ n: (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 22), w: e.offsetWidth, h: e.offsetHeight })).filter(x => x.w < 44 || x.h < 44).map(x => x.n + ' ' + x.w + 'x' + x.h), sel);
    for (const vp of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
      const nm = vp.width + 'x' + vp.height + ' fullscreen';
      g = await openGame({ viewport: vp, mobile: true });
      u = await ui(g);
      try {
        await u.wait(() => !!document.querySelector('#frame .wr-pane [data-a="daily"]'));
        await u.p.locator('[data-fs]').first().click(); await sleep(900);
        await u.ev(() => window.gpI18n.set('de')); await sleep(500);
        await u.p.selectOption('#frame select[data-n="lang"]', 'en'); await sleep(300);
        await u.ev(() => { document.querySelector('#frame .wr-sec').open = false; });
        const sm = await sizes(u.p, '#frame .wr-sec>summary');
        await custom(u, 'Banana', 'Seed');
        await u.click('Fruit'); await u.until(x => x.cur === 'Fruit' && !x.loading);
        await u.ev(() => document.querySelector('#frame .wr-read').focus());
        await u.p.keyboard.press('Control+f'); await sleep(300); await u.p.keyboard.type('seed'); await sleep(300);
        const fd = await sizes(u.p, '#frame .wr-find input, #frame .wr-find .wr-btn');
        await u.p.keyboard.press('Escape'); await sleep(200);
        await u.p.locator('#frame .wr-step[data-k="0"]').first().click(); await sleep(500);
        const pk = await sizes(u.p, '#frame .wr-pkb .wr-btn');
        const cut = await u.ev(() => { const bar = document.querySelector('#frame .wr-pkb'); if (!bar) return ['no peek bar']; const b = bar.getBoundingClientRect(), r = Math.min(parseFloat(getComputedStyle(bar).borderTopLeftRadius) || 0, b.width / 2, b.height / 2), out = []; [...bar.children].forEach(c => { const k = c.getBoundingClientRect(); [[k.left, k.top], [k.right, k.top], [k.left, k.bottom], [k.right, k.bottom]].forEach(([x, y]) => { const cx = x < b.left + r ? b.left + r : x > b.right - r ? b.right - r : x, cy = y < b.top + r ? b.top + r : y > b.bottom - r ? b.bottom - r : y; if (Math.hypot(x - cx, y - cy) > r + 1) out.push((c.textContent || '').trim().slice(0, 18)); }); }); return [...new Set(out)]; });
        await u.btn('endpeek'); await sleep(300);
        net.mode = 'down';
        await u.ev(() => document.querySelector('#frame .g-root')._wr.nav('Botany')); await sleep(1500);
        const off = await u.ev(() => { const L = document.querySelector('#frame .wr-lay'), rt = document.querySelector('#frame .g-root').getBoundingClientRect(), lb = L.getBoundingClientRect(); return [...L.querySelectorAll('.wr-btn')].map(e => { const b = e.getBoundingClientRect(); return { n: e.textContent.trim(), ok: b.top >= lb.top - 1 && b.bottom <= Math.min(lb.bottom, rt.bottom) + 1 && b.height > 0, top: Math.round(b.top), bottom: Math.round(b.bottom), lay: Math.round(lb.bottom) }; }); });
        net.mode = 'ok';
        must(!sm.length && !fd.length && !pk.length, nm + ' with touch: the Race rules heading, the find bar and the step preview bar give 44 px targets' + (sm.length + fd.length + pk.length ? ': ' + sm.concat(fd, pk).join(', ') : ''));
        must(!cut.length, nm + ': nothing in the step preview bar is cut by its rounded corners' + (cut.length ? ': ' + cut.join(', ') : ''));
        must(off.length === 2 && off.every(x => x.ok), nm + ': the offline card in a race shows Try again and Stay on this article without scrolling: ' + JSON.stringify(off));
        await u.btn('navstay').catch(() => {});
        await u.ev(() => window.gpI18n.set('en'));
      } catch (e) { must(false, 'qa2 ' + nm + ' crashed: ' + String(e && e.stack || e).slice(0, 800)); }
      finally { await g.close(); }
    }
  }
  if (want('real')) {
    const files = fs.readdirSync(FIX).filter(f => f.endsWith('.json'));
    const samples = files.map(f => { try { const j = JSON.parse(fs.readFileSync(path.join(FIX, f), 'utf8')); return j && j.parse && j.parse.text ? { t: j.parse.title, dis: !!(j.parse.properties && 'disambiguation' in j.parse.properties), html: j.parse.text, links: (j.parse.links || []).filter(l => l.ns === 0 && l.exists !== false).map(l => l.title) } : null; } catch (e) { return null; } }).filter(Boolean);
    g = await openGame();
    u = await ui(g);
    try {
      const r = await u.ev(S => {
        const W = document.querySelector('#frame .g-root')._wr, bad = [], sum = [];
        for (const s of S) {
          const t0 = performance.now(), o = W.sanitize(s.html, s.links), ms = performance.now() - t0, d = new DOMParser().parseFromString('<body>' + o.html, 'text/html').body;
          const n = d.querySelectorAll('script,style,iframe,form,input,svg,math,link,meta,[href],[onclick],[onerror],[onload]').length, imgs = [...d.querySelectorAll('img')].filter(i => !/^https:\/\/(upload|thumb)\.wikimedia\.org\/|^https:\/\/wikimedia\.org\/api\/rest_v1\/media\/math\//.test(i.getAttribute('src'))).length;
          const ok = new Set(s.links.map(W.normT)), foreign = o.links.filter(t => !ok.has(t)).length, txt = d.textContent.length;
          if (n || imgs || foreign || o.links.length < (s.dis ? 5 : 20) || txt < (s.dis ? 300 : 2000)) bad.push(s.t + ': n=' + n + ' imgs=' + imgs + ' foreign=' + foreign + ' links=' + o.links.length + ' txt=' + txt);
          sum.push(s.t + (s.dis ? ' (disambiguation)' : '') + ' ' + o.links.length + ' links ' + Math.round(ms) + 'ms');
        }
        return { bad, sum };
      }, samples);
      must(samples.length >= 3 && !r.bad.length, 'sanitiser on ' + samples.length + ' saved real articles keeps text and links and drops everything else: ' + r.sum.slice(0, 6).join('; ') + (r.bad.length ? ' BAD ' + r.bad.join(' | ') : ''));
    } catch (e) { must(false, 'real samples crashed: ' + e.message); }
    finally { await g.close(); }
  }
  if (want('online')) {
    const P = [];
    try {
      for (const n of ['Ann', 'Bob', 'Cat']) P.push(await openGame({ peer: true, name: n, viewport: { width: 1280, height: 760 } }));
      const U = await Promise.all(P.map(ui));
      const toLobby = async u => {
        await u.wait(() => { const r = document.querySelector('#frame .g-root'); return r && r._wr && r._wr.view === 'menu'; });
        await u.btn('online');
        await u.p.waitForFunction(() => document.querySelector('.g-lobby .gl-card') || [...document.querySelectorAll('#frame button')].some(b => /Create or join a party/.test(b.textContent)), null, { timeout: 60000 });
        const cj = u.p.locator('#frame button', { hasText: 'Create or join a party' });
        if (await cj.count()) await cj.first().click();
        await u.p.waitForSelector('.g-lobby .gl-card', { timeout: 60000 });
      };
      const ln = (u, n) => u.p.locator('.g-lobby [data-n="' + n + '"]').first().click();
      const lobbyN = u => u.p.evaluate(() => document.querySelectorAll('.g-lobby .gl-players .gl-pl:not(.gl-seat)').length);
      await toLobby(U[0]);
      await ln(U[0], 'gohost'); await sleep(400); await ln(U[0], 'mkpriv');
      await U[0].p.waitForFunction(() => { const c = document.querySelector('.g-lobby .gl-codetxt'); return c && !c.classList.contains('gl-pend') && /[A-Z0-9]{4}/.test(c.textContent); }, null, { timeout: 90000 });
      const code = (await U[0].p.evaluate(() => document.querySelector('.g-lobby .gl-codetxt').textContent)).match(/[A-Z0-9]{4}/)[0];
      must(!!code, 'host Ann opens a private party ' + code);
      let retries = 0;
      const join = async u => {
        for (let k = 0; k < 3; k++) {
          if (!k) { await toLobby(u); await ln(u, 'gojoin'); await sleep(300); await u.p.fill('.g-lobby .gl-code-in', code); await u.p.locator('.g-lobby .gl-jbtn').first().click(); }
          else { const tr = u.p.locator('.g-lobby button', { hasText: 'Try again' }); if (!(await tr.count())) return false; retries++; await tr.first().click(); }
          const r = await u.p.waitForFunction(() => { const l = document.querySelector('.g-lobby'); if (!l) return 0; if (/Could not join this party/.test(l.innerText)) return 2; return l.querySelectorAll('.gl-players .gl-pl:not(.gl-seat)').length >= 2 ? 1 : 0; }, null, { timeout: 60000, polling: 250 }).then(h => h.jsonValue(), () => 0);
          if (r === 1) return true;
        }
        return false;
      };
      for (const u of U.slice(1)) await join(u);
      await U[0].p.waitForFunction(() => document.querySelectorAll('.g-lobby .gl-players .gl-pl:not(.gl-seat)').length >= 3, null, { timeout: 120000 });
      must((await lobbyN(U[0])) === 3, 'three players in the lobby' + (retries ? ' (' + retries + ' join retried with Try again after a peer connection failure)' : ''));
      await sleep(1200);
      await ln(U[0], 'play');
      await U[0].wait(() => !!document.querySelector('#frame .wr-osetup'), null, 60000);
      await Promise.all(U.slice(1).map(u => u.wait(() => /Waiting for/.test((document.querySelector('#frame .wr-pane') || {}).innerText || ''), null, 60000)));
      must(true, 'host gets the race setup; guests wait for the host');
      if (SHOTS) { await P[0].shot(SHOTS, '30-online-setup'); await P[1].shot(SHOTS, '31-online-wait'); }
      await U[0].btn('o:kind', 2);
      await U[0].p.fill('#frame [data-c="s"]', plan.start);
      await U[0].p.fill('#frame [data-c="t"]', plan.target);
      await U[0].p.keyboard.press('Escape');
      await U[0].btn('o:start');
      const tGo = await Promise.all(U.map(u => u.p.waitForFunction(() => { const R = document.querySelector('#frame .g-root')._wr.R; return R && R.phase === 'race' ? Date.now() : 0; }, null, { timeout: 60000, polling: 20 }).then(h => h.jsonValue())));
      const ids = await Promise.all(U.map(u => u.ev(() => { const R = document.querySelector('#frame .g-root')._wr.R; return R.id + '|' + R.path[0].t + '|' + R.tgt.title; })));
      must(new Set(ids).size === 1 && Math.max(...tGo) - Math.min(...tGo) < 1500, 'everyone starts on the same article at the same moment after the countdown (spread ' + (Math.max(...tGo) - Math.min(...tGo)) + ' ms): ' + ids[0].split('|').slice(1).join(' -> '));
      const NM = await Promise.all(U.map(u => u.ev(() => { const O = document.querySelector('#frame .g-root')._wr.ON; return (O.roster.find(p => String(p.id) === String(O.me)) || {}).n; })));
      await U[0].ev(() => { window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
      const hT0 = await U[0].ev(() => document.querySelector('#frame .wr-time').textContent);
      await U[1].click(plan.mid);
      await U[2].click(plan.mid);
      await U[1].until(x => x.cur === plan.mid && !x.loading);
      await sleep(1500);
      const opp = await U[0].ev(() => [...document.querySelectorAll('#frame .wr-op')].map(e => e.innerText.replace(/\s+/g, ' ')));
      must(opp.length === 2 && opp.some(t => t.includes(NM[1]) && /1 click/.test(t) && t.includes(plan.mid)), 'host sees live progress of the others (clicks and current article): ' + opp.join(' | '));
      if (SHOTS) await P[0].shot(SHOTS, '32-online-race');
      await U[1].click(plan.target);
      await U[0].p.waitForFunction(() => /Race ends in/.test((document.querySelector('#frame .wr-grace') || {}).textContent || ''), null, { timeout: 15000, polling: 200 });
      must(true, 'when the first player reaches the target the others see a finish countdown');
      const gS = await U[2].wait(n => /Race ends in/.test((document.querySelector('#frame .wr-grace') || {}).textContent || '') && [...document.querySelectorAll('#frame .wr-op')].some(e => e.textContent.includes(n) && /\d:\d\d\.\d/.test(e.textContent)), NM[1], 15000).then(() => true, () => false);
      const hT1 = await U[0].ev(() => document.querySelector('#frame .wr-time').textContent);
      must(gS && hT1 !== hT0, 'with the host tab hidden (no animation frames), the host still relays progress and the finish countdown to the guests and its clock runs (' + hT0 + ' -> ' + hT1 + ')');
      await U[0].ev(() => { window.requestAnimationFrame = window.__raf; delete document.hidden; delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
      await U[2].btn('give'); await U[2].btn('giveyes');
      await U[0].click(plan.mid);
      await U[0].until(x => x.cur === plan.mid && !x.loading);
      await U[0].click(plan.target);
      await Promise.all(U.map(u => u.wait(() => !!document.querySelector('#frame .wr-ores'), null, 30000)));
      const res = await Promise.all(U.map(u => u.ev(() => [...document.querySelectorAll('#frame .wr-ores .wr-tbl tbody tr')].map(tr => tr.innerText.replace(/\s+/g, ' ').trim()))));
      const head = await U[2].ev(() => document.querySelector('#frame .wr-ores h2').textContent);
      must(res.every(r => r.length === 3 && r[0].startsWith('1 ' + NM[1]) && r[1].startsWith('2 ' + NM[0]) && r[2].includes(NM[2]) && /gave up/.test(r[2])) && head.includes(NM[1] + ' won'), 'end table on all three: ' + res[2].join(' | ') + ' / ' + head);
      const paths = await U[1].ev(() => [...document.querySelectorAll('#frame .wr-ores .wr-tbl .wr-chain')].map(c => c.innerText.replace(/\s+/g, ' ')));
      must(paths.length === 3 && paths[0].includes('Fruit'), 'end table lists every path: ' + paths.join(' / '));
      if (SHOTS) { await P[0].shot(SHOTS, '33-online-end-host'); await P[2].shot(SHOTS, '34-online-end-guest'); }
      const g4 = await openGame({ peer: true, name: 'Dan', viewport: { width: 1280, height: 760 } });
      P.push(g4);
      const u4 = await ui(g4);
      await join(u4);
      await U[0].p.waitForFunction(() => /waiting in the party lobby/.test((document.querySelector('#frame .wr-pane') || {}).innerText || ''), null, { timeout: 90000 }).then(() => must(true, 'a late joiner waits in the lobby and the host is told'), () => must(false, 'host is told about the late joiner'));
      await U[0].btn('o:rematch');
      await U[0].p.waitForSelector('.g-lobby .gl-card', { timeout: 60000 });
      await U[0].p.waitForFunction(() => document.querySelectorAll('.g-lobby .gl-players .gl-pl:not(.gl-seat)').length >= 4, null, { timeout: 60000 });
      await sleep(800);
      await ln(U[0], 'play');
      await U[0].wait(() => !!document.querySelector('#frame .wr-osetup'), null, 60000);
      await U[0].p.selectOption('#frame .wr-osetup select[data-o="hide"]', '1');
      if (LIVE) await U[0].btn('o:kind', 0);
      else { await U[0].p.fill('#frame [data-c="s"]', plan.mid); await U[0].p.fill('#frame [data-c="t"]', plan.start); await U[0].p.keyboard.press('Escape'); }
      await U[0].btn('o:start');
      const all = U.concat([u4]);
      await Promise.all(all.map(u => u.wait(() => { const R = document.querySelector('#frame .g-root')._wr.R; return R && R.phase === 'race'; }, null, 60000)));
      const ids2 = await Promise.all(all.map(u => u.ev(() => { const R = document.querySelector('#frame .g-root')._wr.R; return R.id + '|' + R.path[0].t + '|' + R.tgt.title + '|' + R.hide; })));
      must(new Set(ids2).size === 1 && ids2[0] !== ids[0] && /\|true$/.test(ids2[0]), 'rematch with a new pair for four players, the late joiner included: ' + ids2[0].split('|').slice(1).join(' -> '));
      const first = await all[1].ev(() => document.querySelector('#frame .g-root')._wr.R.cur.links.find(t => t && !/^\d/.test(t)));
      await all[1].click(first);
      await U[0].wait(() => [...document.querySelectorAll('#frame .wr-op em')].some(e => /^1 click/.test(e.textContent)), null, 20000).catch(() => {});
      const hid = await U[0].ev(() => ({ op: [...document.querySelectorAll('#frame .wr-op em')].map(e => e.textContent), rows: [...document.querySelector('#frame .g-root')._wr.ON.rows.values()].map(r => r.a) }));
      must(hid.rows.every(a => a === '') && hid.op.every(t => /^\d+ clicks?$/.test(t)) && hid.op.includes('1 click'), 'hidden titles: only click counts travel and show (' + hid.op.join(', ') + ')');
      for (const g of P) must(!g.errs.length, 'no page errors in an online player: ' + JSON.stringify(g.errs.slice(0, 3)));
      if (OFFLINE) must(!net.miss.length, 'online run used only saved pages (' + net.miss.length + ' missing)');
    } catch (e) { const dump = await Promise.all(P.map(g => g.page.evaluate(() => ((document.querySelector('.g-lobby') || document.querySelector('#frame') || {}).innerText || '').replace(/\s+/g, ' ').slice(0, 220)).catch(() => '?'))); must(false, 'online crashed: ' + String(e && e.stack || e).slice(0, 500) + ' | screens: ' + dump.join(' || ')); }
    finally { for (const g of P) await g.close().catch(() => {}); }
  }
  console.log('\n' + out.length + ' passed, ' + fail.length + ' failed' + (LIVE ?' (live API, ' + net.live + ' responses saved)' : '') + ', ' + net.hits + ' Wikipedia requests');
  process.exit(fail.length ? 1 : 0);
})();
