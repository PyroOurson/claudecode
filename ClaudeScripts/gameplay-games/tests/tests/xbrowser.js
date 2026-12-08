const lib = require('../lib.js');
const { spawnSync, execFileSync } = require('child_process');
const sql = q => execFileSync('docker', ['exec', '-i', process.env.STAGE_DB || 'supabase_db_staging', 'psql', '-U', 'postgres', '-d', 'postgres', '-Atqc', q]).toString().trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const PROFILES = { source: {}, firefox: { GP_ENGINE: 'firefox' }, webkit: { GP_ENGINE: 'webkit' }, iphone: { GP_ENGINE: 'webkit', GP_DEVICE: 'iphone' }, ipad: { GP_ENGINE: 'webkit', GP_DEVICE: 'ipad' }, cross: {} };
const out = [], fail = [], skips = [];
const must = (ok, m) => { (ok ? out : fail).push(m); return !!ok; };

const T = {
  vitals: {
    on: ['firefox', 'webkit'],
    async run(b, pf) {
      const v = await lib.visitor(b, { consent: 'all' });
      const sent = [];
      await v.ctx.route(/\/rest\/v1\/analytics_events/, async r => { try { const j = r.request().postDataJSON(); if (Array.isArray(j)) sent.push(...j); } catch (e) {} await r.continue().catch(() => {}); });
      await v.goto('', 2500);
      const kinds = await v.page.evaluate(() => (window.PerformanceObserver && PerformanceObserver.supportedEntryTypes || []).join(','));
      await v.page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); document.dispatchEvent(new Event('visibilitychange')); });
      for (let i = 0; i < 20 && !sent.some(x => x.event === 'vitals'); i++) await sleep(250);
      const vit = sent.find(x => x.event === 'vitals');
      const cls = vit && vit.props ? vit.props.cls : undefined;
      must(vit && (/layout-shift/.test(kinds) ? typeof cls === 'number' : cls == null), pf + ': the page-speed event leaves layout stability empty when the browser cannot measure it (supports layout-shift: ' + /layout-shift/.test(kinds) + ', cls sent: ' + JSON.stringify(cls) + ')');
      must(!v.log.some(l => /unsupported entryTypes/i.test(l)), pf + ': no console warning about unsupported performance entries (' + (v.log.find(l => /entryTypes/i.test(l)) || 'none') + ')');
      await v.close();
    }
  },
  zoom: {
    on: ['iphone', 'ipad'],
    async run(b, pf) {
      const v = await lib.player(b, 'ann');
      const p = v.page, bob = sql("select id from public.profiles where username = 'bob_player'");
      const fz = async (sel, open) => { try { await open(); await p.waitForSelector(sel, { state: 'attached', timeout: 20000 }); } catch (e) { return 'missing: ' + String(e.message).split('\n')[0].slice(0, 80); } return p.evaluate(s => parseFloat(getComputedStyle(document.querySelector(s)).fontSize), sel); };
      const tap = s => p.evaluate(q => document.querySelector(q).click(), s);
      const seen = {};
      seen['message box'] = await fz('#chat .ch-f textarea', async () => { await p.evaluate(id => Ameplay.chat.open({ kind: 'dm', id }), bob); });
      seen['chat search'] = await fz('#chat .so-sr input', async () => { await p.evaluate(() => { const x = [...document.querySelectorAll('#chat [data-ch="back"]')].find(e => e.getBoundingClientRect().width > 0); if (x) x.click(); }); await sleep(800); });
      seen['group name'] = await fz('#chat .so-gname', async () => { await tap('#chat [data-ch="gnew"]'); });
      await p.keyboard.press('Escape'); await sleep(400);
      seen['idea text'] = await fz('#idbo', async () => { await p.evaluate(() => { const c = document.querySelector('#chat'); if (c && !c.hidden) { const x = [...document.querySelectorAll('#chat [data-ch="min"], #chat [data-ch="close"], #chat .so-x')].find(e => e.getBoundingClientRect().width > 0); if (x) x.click(); } }); await tap('#ibtn'); });
      await p.keyboard.press('Escape'); await sleep(400);
      seen['language list'] = await fz('#langsel', async () => { await tap('#sbtn'); await sleep(300); await tap('#smenu [data-pane="account"]'); await sleep(500); await tap('#snav [data-p="appearance"]'); });
      const small = Object.keys(seen).filter(k => !(typeof seen[k] === 'number' && seen[k] >= 16));
      must(!small.length, pf + ': text fields use at least 16 px on touch screens, so iOS does not zoom the page when they are tapped (' + JSON.stringify(seen) + ')');
      await v.close();
    }
  },
  story: {
    on: ['firefox', 'webkit'],
    async run(b, pf) {
      const v = await lib.player(b, 'test');
      const p = v.page;
      await p.evaluate(() => { const c = document.querySelector('#chat'); if (!c || c.hidden) document.querySelector('#sodl').click(); });
      await sleep(1500);
      await p.evaluate(() => { const x = [...document.querySelectorAll('#chat [data-ch="back"]')].find(e => e.getBoundingClientRect().width > 0); if (x) x.click(); });
      await sleep(800);
      await p.evaluate(() => document.querySelector('#chat .sy-ring[data-st="new"]').click());
      await p.waitForSelector('.sy-ed textarea', { timeout: 20000 });
      await sleep(600);
      const box = () => p.evaluate(() => { const t = document.querySelector('.sy-ed textarea'), c = document.querySelector('.sy-ed').getBoundingClientRect(), r = t.getBoundingClientRect(), lh = parseFloat(getComputedStyle(t).lineHeight) || parseFloat(getComputedStyle(t).fontSize) * 1.28; return { h: Math.round(r.height), sh: t.scrollHeight, ch: t.clientHeight, lh: Math.round(lh), inside: r.top >= c.top - 1 && r.bottom <= c.bottom + 1 }; });
      await p.focus('.sy-ed textarea');
      await p.keyboard.type('Hi');
      await sleep(300);
      const s1 = await box();
      must(s1.h <= s1.lh * 1.6, pf + ': a one-word story is one line high in the story editor, not a fixed three-line box (' + JSON.stringify(s1) + ')');
      await p.keyboard.type(' and now a much longer story text that goes over several lines so the box must grow with the words instead of scrolling inside a small window');
      await sleep(400);
      const s2 = await box();
      must(s2.sh <= s2.ch + 1 && s2.h > s1.h * 2 && s2.inside, pf + ': a long story grows the text box so every line shows, and it stays inside the card (' + JSON.stringify(s2) + ')');
      await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace'); await p.keyboard.type('Ok');
      await sleep(300);
      const s3 = await box();
      must(s3.h <= s3.lh * 1.6, pf + ': the box shrinks back when the text is shortened (' + JSON.stringify(s3) + ')');
      await p.keyboard.press('Control+A'); await p.keyboard.press('Backspace');
      await p.evaluate(() => { const x = document.querySelector('.sy-c [data-st="cx"]'); if (x) x.click(); });
      await sleep(400);
      await v.close();
    }
  },
  picture: {
    on: ['firefox', 'webkit'],
    async run(b, pf) {
      const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
      const ida = sql("select id from public.profiles where username = 'ann_player'"), idb = sql("select id from public.profiles where username = 'bob_player'");
      const PNGONLY = () => { const t = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (cb) { return t.call(this, cb, 'image/png'); }; };
      for (const [how, init] of [['as the browser encodes it', undefined], ['when the browser can only make PNG', PNGONLY]]) {
        const v = await lib.player(b, 'ann', init ? { init } : {});
        const m0 = +sql('select coalesce(max(id), 0) from public.dms');
        await v.page.evaluate(id => Ameplay.chat.open({ kind: 'dm', id }), idb);
        await v.page.waitForSelector('#chat .ch-f textarea', { timeout: 20000 }); await sleep(1200);
        await v.page.setInputFiles('#chat .ch-f input[type=file]:not(.ch-fi)', { name: 'dot.png', mimeType: 'image/png', buffer: PNG });
        let row = '';
        for (let i = 0; i < 40 && !row; i++) { await sleep(500); row = sql("select d.meta ->> 'path' || '|' || coalesce(o.metadata ->> 'mimetype', '') from public.dms d left join storage.objects o on o.bucket_id = 'dm' and o.name = d.meta ->> 'path' where d.from_id = '" + ida + "' and d.kind = 'image' and d.id > " + m0 + ' order by d.id limit 1'); }
        const [path, mime] = row.split('|'), ext = (/\.([a-z]+)$/.exec(path || '') || [])[1];
        must(row && { webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' }[ext] === mime, pf + ': a picture sent in a chat arrives, ' + how + ', and its name matches its format (' + (row ? ext + ' stored as ' + mime : 'nothing sent: ' + (v.log.filter(l => /chat_send|40\d/.test(l)).slice(-1)[0] || 'no error')) + ')');
        await v.close();
        await sleep(4500);
      }
    }
  },
  cross: {
    on: ['cross'],
    async run(b0, pf) {
      for (const [hn, gn] of [['chromium', 'webkit'], ['firefox', 'chromium']]) {
        const miss = [hn, gn].filter(n => !lib.hasEngine(n));
        if (miss.length) { skips.push(pf + ' ' + hn + ' host + ' + gn + ' guest: ' + miss.join(', ') + ' is not installed here'); continue; }
        const up = n => n === 'chromium' ? lib.launch() : lib.launchEngine(n);
        const hb = await up(hn), gb = await up(gn);
        try {
          const h = await lib.player(hb, 'test'), g = await lib.player(gb, 'test2');
          await h.toParty('last-card'); await h.click('gohost'); await h.click('mkpriv'); await h.waitLobby(1);
          const code = (await h.lobby()).code;
          await g.toParty('last-card'); await g.click('gojoin'); await g.page.fill('.g-lobby .gl-code-in', code); await g.tap('.g-lobby .gl-jbtn');
          await g.waitLobby(2); await h.waitLobby(2);
          await g.page.fill('.g-lobby .gl-chat-in', 'hello from ' + gn); await g.tap('.g-lobby .gl-go');
          await h.page.waitForFunction(t => document.querySelector('.g-lobby .gl-msgs').innerText.includes(t), 'hello from ' + gn, { timeout: 30000 });
          await h.page.fill('.g-lobby .gl-chat-in', 'hello from ' + hn); await h.tap('.g-lobby .gl-go');
          await g.page.waitForFunction(t => document.querySelector('.g-lobby .gl-msgs').innerText.includes(t), 'hello from ' + hn, { timeout: 30000 });
          await h.click('play');
          for (const x of [h, g]) await x.page.waitForFunction(() => !document.querySelector('.g-lobby.gl-on'), null, { timeout: 30000 });
          await sleep(4000);
          const seen = async x => x.page.evaluate(() => { const f = document.querySelector('#frame'); return { cards: f ? f.querySelectorAll('canvas, button, [class*="card"]').length : 0, text: f ? f.innerText.replace(/\s+/g, ' ').slice(0, 80) : '' }; });
          const hs = await seen(h), gs = await seen(g);
          const ev = (await g.net()).filter(e => e.a === 'join-ok').pop();
          must(hs.cards > 0 && gs.cards > 0, pf + ': ' + hn + ' host + ' + gn + ' guest: private party joined by code, chat both ways, Play starts the game on both screens (route ' + (ev ? ev.via : '?') + ', host ' + JSON.stringify(hs) + ', guest ' + JSON.stringify(gs) + ')');
          const errs = [...h.log, ...g.log].filter(l => /pageerror|TypeError|ReferenceError/.test(l));
          must(!errs.length, pf + ': ' + hn + ' host + ' + gn + ' guest: no script errors (' + (errs.slice(0, 2).join(' | ') || 'none') + ')');
        } catch (e) { fail.push(pf + ' ' + hn + ' host + ' + gn + ' guest: ' + String(e && e.message || e).split('\n')[0].slice(0, 200)); }
        await hb.close().catch(() => {}); await gb.close().catch(() => {});
      }
    }
  },
  prefix: {
    on: ['source'],
    async run() {
      const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', '..', 'website'), bad = [];
      for (const f of fs.readdirSync(dir).filter(x => /\.(css|js)$/.test(x))) {
        const s = fs.readFileSync(path.join(dir, f), 'utf8');
        for (const m of s.matchAll(/[^{}]*\{([^{}]*)\}/g)) for (const k of ['backdrop-filter', 'user-select']) if (new RegExp('(^|[;{\\s])' + k + '\\s*:').test(m[1]) && !new RegExp('-webkit-' + k + '\\s*:').test(m[1])) bad.push(f + ' ' + k + ': ' + m[0].trim().slice(0, 50));
      }
      must(!bad.length, 'source: every backdrop-filter and user-select also has its -webkit- form, which Safari needs (' + (bad.join(' | ') || 'none missing') + ')');
    }
  }
};

async function child(pf) {
  const eng = PROFILES[pf].GP_ENGINE;
  if (eng && !lib.hasEngine(eng)) { console.log('SKIP ' + pf + ': ' + eng + ' is not installed here (install it with: cd C:/tmp/pw && npx playwright install firefox webkit)'); return 0; }
  const names = Object.keys(T).filter(k => T[k].on.includes(pf) && (!ONLY.length || ONLY.includes(k)));
  const b = eng ? await lib.launch() : null;
  for (const k of names) {
    try { await T[k].run(b, pf); } catch (e) { fail.push(pf + ' ' + k + ': ' + String(e && e.message || e).split('\n')[0]); }
  }
  if (b) await b.close();
  skips.forEach(m => console.log('SKIP ' + m));
  out.forEach(m => console.log('PASS ' + m));
  fail.forEach(m => console.log('FAIL ' + m));
  return fail.length;
}

(async () => {
  if (process.env.XB_PROFILE) process.exit(await child(process.env.XB_PROFILE) ? 1 : 0);
  const want = (process.env.PROFILES || Object.keys(PROFILES).join(',')).split(',').filter(p => PROFILES[p]);
  let bad = 0, skipped = 0;
  for (const pf of want) {
    if (!Object.keys(T).some(k => T[k].on.includes(pf) && (!ONLY.length || ONLY.includes(k)))) continue;
    const r = spawnSync(process.execPath, [__filename], { env: Object.assign({}, process.env, PROFILES[pf], { XB_PROFILE: pf }), encoding: 'utf8', timeout: 1800000 });
    const text = (r.stdout || '') + (r.stderr || '');
    process.stdout.write(text);
    if (/^SKIP /m.test(text)) skipped++;
    if (r.status !== 0) bad++;
  }
  console.log(bad ? bad + ' engine profile(s) failing' : 'all passing' + (skipped ? ' (' + skipped + ' profile(s) skipped)' : ''));
  process.exit(bad ? 1 : 0);
})();
