const { launch, visitor, BASE } = require('../lib.js');
const { execFileSync } = require('child_process');
const DB = process.env.STAGE_DB_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres';
const SB = require('../lib.js').api.conf().url;
const PASS = process.env.STAGE_SITE_PASS || 'stagepass1';
const PSQL = (() => { try { execFileSync('psql', ['--version']); return ['psql', [DB]]; } catch (e) { return ['docker', ['exec', '-i', process.env.STAGE_DB || 'supabase_db_staging', 'psql', '-U', 'postgres', '-d', 'postgres']]; } })();
const sql = q => execFileSync(PSQL[0], PSQL[1].concat(['-Atqc', q])).toString().trim();
const state = () => { const v = s => { const e = document.querySelector(s); if (!e) return false; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && c.visibility !== 'hidden' && c.display !== 'none'; }; return v('#f') ? 'password' : v('#sp') || v('#sps') ? 'skeleton' : document.querySelector('#top') ? 'site' : 'blank'; };
(async () => {
  const key = sql('select open_key from public.site_gate where id = 1');
  sql('update public.site_gate set open_key = null where id = 1');
  let fails = 0;
  const b = await launch();
  try {
    const v = await visitor(b);
    await v.ctx.route(u => u.href.indexOf(SB) === 0, async r => { await new Promise(x => setTimeout(x, 2000)); try { await r.continue(); } catch (e) {} });
    const seen = [];
    const nav = v.page.goto(BASE, { waitUntil: 'commit' }).catch(() => {});
    const t0 = Date.now();
    while (Date.now() - t0 < 4500) { let s = 'nav'; try { s = await v.page.evaluate(state); } catch (e) {} if (seen[seen.length - 1] !== s) seen.push(s); await new Promise(r => setTimeout(r, 30)); }
    await nav;
    const ok1 = seen.join('>').replace(/^((nav|blank)>)+|blank>/g, '') === 'skeleton>password';
    console.log((ok1 ? 'PASS' : 'FAIL') + ' locked gate, slow backend: skeleton then the password form once: ' + seen.join(' > '));
    fails += ok1 ? 0 : 1;
    await v.page.fill('#p', 'wrong-password');
    await v.page.click('#b');
    await v.page.waitForFunction(() => /Wrong password/.test(document.querySelector('#m').textContent), null, { timeout: 15000 });
    console.log('PASS wrong password is refused: ' + await v.page.textContent('#m'));
    await v.page.fill('#p', PASS);
    await v.page.click('#b');
    await v.page.waitForFunction(() => window.Ameplay && document.querySelector('#top'), null, { timeout: 20000 });
    console.log('PASS right password opens the site');
    await v.page.reload();
    const seen2 = [];
    const t1 = Date.now();
    while (Date.now() - t1 < 3500) { let s = 'nav'; try { s = await v.page.evaluate(state); } catch (e) {} if (seen2[seen2.length - 1] !== s) seen2.push(s); await new Promise(r => setTimeout(r, 30)); }
    const ok2 = seen2.indexOf('password') < 0 && seen2.indexOf('site') >= 0;
    console.log((ok2 ? 'PASS' : 'FAIL') + ' unlocked browser reloads without the password form: ' + seen2.join(' > '));
    fails += ok2 ? 0 : 1;
    await v.close();
    for (const [name, init, want] of [['saved language fr', () => { try { localStorage.setItem('gameplay:lang', 'fr'); } catch (e) {} }, ['fr', 'Saisis le mot de passe', 'Ce site est privé.', 'Mot de passe', 'Déverrouiller']], ['browser language de-DE, nothing saved', () => { Object.defineProperty(navigator, 'languages', { get: () => ['de-DE', 'de'] }); Object.defineProperty(navigator, 'language', { get: () => 'de-DE' }); }, ['de', 'Gib das Passwort ein', 'Diese Seite ist privat.', 'Passwort', 'Entsperren']], ['browser language pt-PT, saved en', () => { Object.defineProperty(navigator, 'languages', { get: () => ['pt-PT', 'pt'] }); try { localStorage.setItem('gameplay:lang', 'en'); } catch (e) {} }, ['en', 'Enter the password', 'This site is private.', 'Password', 'Unlock']]]) {
      const w = await visitor(b, { init });
      await w.page.goto(BASE, { waitUntil: 'commit' }).catch(() => {});
      await w.page.waitForFunction(() => { const f = document.querySelector('#f'); return f && getComputedStyle(f).visibility !== 'hidden'; }, null, { timeout: 20000 });
      const got = await w.page.evaluate(() => [document.documentElement.lang, document.querySelector('#h').textContent, document.querySelector('#t').textContent, document.querySelector('#p').placeholder, document.querySelector('#b').textContent]);
      const ok3 = JSON.stringify(got) === JSON.stringify(want);
      console.log((ok3 ? 'PASS' : 'FAIL') + ' password form in the player language (' + name + '): ' + got.join(' | '));
      fails += ok3 ? 0 : 1;
      await w.close();
    }
    const gate = (l, g) => `try { localStorage.setItem('gameplay:lang', ${JSON.stringify(l)}); const g = ${JSON.stringify(g || null)}; if (g) localStorage.setItem('gameplay:gate', JSON.stringify(Object.assign({}, g, g.u ? { u: Date.now() + g.u } : {}))); } catch (e) {}`;
    for (const [name, init, wrong, ok] of [['fr, one wrong password', gate('fr'), true, r => r.m === 'Mot de passe incorrect · Il te reste 4 tentatives'], ['de, four wrong passwords before', gate('de', { f: 4 }), false, r => r.m === 'Noch 1 Versuch'], ['pt, locked for 90 s', gate('pt', { f: 5, u: 90000 }), false, r => r.h === 'Demasiadas tentativas' && /^Demasiadas palavras-passe erradas neste computador\. Tenta de novo daqui a 1:[0-3]\d\.$/.test(r.m)]]) {
      const w = await visitor(b, { init });
      await w.page.goto(BASE, { waitUntil: 'commit' }).catch(() => {});
      await w.page.waitForFunction(() => { const f = document.querySelector('#f'); return f && getComputedStyle(f).visibility !== 'hidden'; }, null, { timeout: 20000 });
      if (wrong) { await w.page.fill('#p', 'wrong-password'); await w.page.click('#b'); await w.page.waitForFunction(() => / · /.test(document.querySelector('#m').textContent), null, { timeout: 15000 }).catch(() => {}); }
      await new Promise(r => setTimeout(r, 400));
      const got = await w.page.evaluate(() => ({ h: document.querySelector('#h').textContent, m: document.querySelector('#m').textContent }));
      const ok4 = ok(got);
      console.log((ok4 ? 'PASS' : 'FAIL') + ' password page messages in the player language (' + name + '): ' + got.h + ' | ' + got.m);
      fails += ok4 ? 0 : 1;
      await w.close();
    }
  } finally {
    if (key) sql("update public.site_gate set open_key = '" + key.replace(/'/g, '') + "' where id = 1");
    await b.close();
  }
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
