const lib = require('../lib.js');
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const ROOT = path.join(__dirname, '..', '..');
let html = process.argv[2];
if (!html) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gp-globe-guess-'));
  html = path.join(dir, 'globe-guess.html');
  const py = process.platform === 'win32' ? 'python' : 'python3';
  cp.execFileSync(py, [path.join(ROOT, 'tools', 'assemble.py')], { cwd: ROOT, stdio: 'ignore' });
  cp.execFileSync(py, [path.join(ROOT, 'tools', 'minibuild.py'), html, 'globe-guess'], { cwd: ROOT, stdio: 'ignore' });
}
const BORDERS = ('FR-ES FR-AD FR-MC FR-IT FR-CH FR-DE FR-LU FR-BE FR-BR FR-SR ES-PT ES-AD ES-MA DE-DK DE-PL DE-CZ DE-AT DE-CH DE-LU DE-BE DE-NL BE-NL BE-LU ' +
  'IT-SM IT-VA IT-CH IT-AT IT-SI CH-LI AT-LI AT-CZ AT-SK AT-HU AT-SI PL-CZ PL-SK PL-UA PL-BY PL-LT PL-RU CZ-SK SK-HU SK-UA HU-UA HU-RO HU-RS HU-HR HU-SI ' +
  'HR-SI HR-BA HR-RS HR-ME BA-RS BA-ME RS-ME RS-XK RS-MK RS-BG RS-RO ME-AL ME-XK AL-XK AL-MK AL-GR MK-GR MK-BG MK-XK BG-GR BG-TR BG-RO GR-TR RO-MD RO-UA MD-UA ' +
  'UA-BY UA-RU BY-RU BY-LT BY-LV LT-LV LV-EE EE-RU LV-RU LT-RU FI-RU FI-SE FI-NO NO-SE NO-RU GB-IE PT-ES RU-GE RU-AZ RU-KZ RU-CN RU-MN RU-KP ' +
  'GE-AM GE-AZ GE-TR AM-AZ AM-TR AM-IR AZ-IR AZ-TR TR-SY TR-IQ TR-IR SY-IQ SY-JO SY-LB SY-IL IL-LB IL-JO IL-EG IL-PS PS-JO PS-EG JO-IQ JO-SA IQ-SA IQ-KW IQ-IR ' +
  'SA-KW SA-QA SA-AE SA-OM SA-YE OM-AE OM-YE IR-AF IR-PK IR-TM AF-PK AF-TM AF-UZ AF-TJ AF-CN TM-UZ TM-KZ UZ-KZ UZ-KG UZ-TJ KG-KZ KG-TJ KG-CN TJ-CN KZ-CN MN-CN ' +
  'CN-KP CN-VN CN-LA CN-MM CN-BT CN-NP CN-IN CN-PK IN-PK IN-NP IN-BT IN-BD IN-MM BD-MM MM-TH MM-LA LA-TH LA-VN LA-KH KH-TH KH-VN TH-MY MY-BN MY-ID ID-TL ID-PG KR-KP ' +
  'US-CA US-MX MX-GT MX-BZ GT-BZ GT-SV GT-HN HN-SV HN-NI NI-CR CR-PA PA-CO HT-DO CO-VE CO-BR CO-PE CO-EC EC-PE VE-GY VE-BR GY-SR GY-BR SR-BR PE-BR PE-BO PE-CL ' +
  'BO-BR BO-PY BO-AR BO-CL CL-AR AR-PY AR-BR AR-UY UY-BR PY-BR MA-DZ DZ-TN DZ-LY DZ-NE DZ-ML DZ-MR TN-LY LY-EG LY-SD LY-TD LY-NE EG-SD SD-SS SD-TD SD-CF SD-ER SD-ET ' +
  'ER-ET ER-DJ DJ-ET DJ-SO ET-SO ET-KE ET-SS KE-SO KE-SS KE-UG KE-TZ UG-SS UG-CD UG-RW UG-TZ RW-BI RW-CD RW-TZ BI-CD BI-TZ TZ-MZ TZ-MW TZ-ZM TZ-CD SS-CF SS-CD ' +
  'CF-TD CF-CM CF-CG CF-CD TD-NE TD-NG TD-CM NE-NG NE-ML NE-BF NE-BJ NG-BJ NG-CM CM-GQ CM-GA CM-CG GA-GQ GA-CG CG-CD CG-AO CD-AO CD-ZM AO-ZM AO-NA ZM-ZW ZM-MW ZM-MZ ' +
  'ZM-NA ZM-BW BW-NA BW-ZA BW-ZW ZW-ZA ZW-MZ MZ-MW MZ-ZA MZ-SZ SZ-ZA LS-ZA NA-ZA ML-MR ML-SN ML-GN ML-CI ML-BF MR-SN SN-GM SN-GN SN-GW GW-GN GN-SL GN-LR GN-CI ' +
  'SL-LR LR-CI CI-BF CI-GH GH-BF GH-TG TG-BF TG-BJ BJ-BF').split(' ').map(x => x.split('-'));
const NEAR = [['FR', 'GB', 33.3], ['JP', 'KR', 49.5], ['US', 'CU', 145], ['CU', 'JM', 145], ['CU', 'HT', 80], ['MG', 'MZ', 415], ['CV', 'SN', 570], ['IS', 'GL', 290], ['DK', 'SE', 4.5], ['US', 'RU', 3.8], ['MY', 'SG', 1.5], ['AU', 'PG', 4], ['TN', 'IT', 70], ['IT', 'MT', 81], ['US', 'BS', 81], ['BH', 'SA', 25], ['GB', 'NO', 300]];
const ALIASES = [['USA', 'US'], ['America', 'US'], ['UK', 'GB'], ['Great Britain', 'GB'], ['England', 'GB'], ['Ivory Coast', 'CI'], ["Cote d'Ivoire", 'CI'], ['Czech Republic', 'CZ'], ['Czechia', 'CZ'], ['Burma', 'MM'], ['Holland', 'NL'], ['Swaziland', 'SZ'], ['East Timor', 'TL'], ['DRC', 'CD'], ['DR Congo', 'CD'], ['Congo', 'CG'], ['Vatican', 'VA'], ['Holy See', 'VA'], ['Turkiye', 'TR'], ['Macedonia', 'MK'], ['Cape Verde', 'CV'], ['UAE', 'AE'], ['St Lucia', 'LC'], ['Saint Kitts and Nevis', 'KN'], ['Trinidad & Tobago', 'TT'], ['the Gambia', 'GM'], ['Bosnia', 'BA'], ['South Korea', 'KR'], ['Korea', 'KR'], ['North Korea', 'KP'], ['Allemagne', 'DE'], ['Deutschland', 'DE'], ['Estados Unidos', 'US'], ['Vereinigte Staaten', 'US'], ['Stati Uniti', 'US'], ['Royaume-Uni', 'GB'], ['Côte d’Ivoire', 'CI'], ['Elfenbeinküste', 'CI'], ['Costa do Marfim', 'CI'], ['Países Bajos', 'NL'], ['Paesi Bassi', 'NL'], ['Suisse', 'CH'], ['Svizzera', 'CH'], ['Schweiz', 'CH'], ['Espagne', 'ES'], ['España', 'ES'], ['Japon', 'JP'], ['Giappone', 'JP'], ['Japão', 'JP'], ['Brésil', 'BR'], ['Brasilien', 'BR'], ['Brasil', 'BR'], ['ÉTATS-UNIS', 'US'], ['  france  ', 'FR'], ['république tchèque', 'CZ']];

(async () => {
  const g = await lib.open(html, 'globe-guess', { viewport: { width: 1366, height: 768 } });
  const out = [], fail = [];
  const must = (ok, m) => { (ok ? out : fail).push(m); };
  try {
    await g.page.waitForFunction(() => { const r = document.querySelector('.gm-globe-guess'); return r && r._gb && r._gb.stats().tris > 0; }, null, { timeout: 60000, polling: 250 });
    const geo = await g.page.evaluate(([B, N, A]) => {
      const x = document.querySelector('.gm-globe-guess')._gb, D = x.D, U = D.units;
      const game = U.filter(u => u.type < 2);
      const nameMiss = [];
      game.forEach(u => u.names.forEach((n, li) => { if (x.find(n) !== u.i) nameMiss.push(u.code + '/' + li + ':' + n + '->' + x.code(x.find(n))); }));
      const aliasMiss = A.filter(([t, c]) => x.find(t) !== x.idx(c)).map(([t, c]) => t + '->' + x.code(x.find(t)) + ' want ' + c);
      const bad = B.filter(([a, b]) => x.idx(a) < 0 || x.idx(b) < 0 || x.dist(x.idx(a), x.idx(b)) !== 0).map(([a, b]) => a + '-' + b + '=' + (x.idx(a) < 0 || x.idx(b) < 0 ? 'missing' : x.dist(x.idx(a), x.idx(b))));
      const near = N.map(([a, b, km]) => { const d = x.dist(x.idx(a), x.idx(b)); return [a + '-' + b, d, km, Math.abs(d - km) / km]; });
      let asym = 0, self = 0;
      for (let i = 0; i < game.length; i++) { if (x.dist(i, i) !== 0) self++; for (let j = 0; j < game.length; j += 7) if (x.dist(i, j) !== x.dist(j, i)) asym++; }
      const sug = x.suggest('ger').slice(0, 3).map(s => x.code(s.u));
      return { units: game.length, sov: game.filter(u => u.type === 0).length, terr: game.filter(u => u.type === 1).length, nameMiss, aliasMiss, bad, near, asym, self, sug, langs: game.every(u => u.names.length === 6 && u.names.every(n => typeof n === 'string' && n.length > 1)) };
    }, [BORDERS, NEAR, ALIASES]);
    must(geo.sov >= 195 && geo.sov <= 197, 'sovereign countries in the list: ' + geo.sov);
    must(geo.terr >= 30, 'territories available as an option: ' + geo.terr);
    must(geo.langs, 'every country has a name in all six languages');
    must(!geo.nameMiss.length, 'every country can be guessed by its name in each language (' + (geo.units * 6) + ' names)' + (geo.nameMiss.length ? ': ' + geo.nameMiss.slice(0, 12).join(', ') : ''));
    must(!geo.aliasMiss.length, ALIASES.length + ' alternative names and spellings are accepted' + (geo.aliasMiss.length ? ': ' + geo.aliasMiss.join(', ') : ''));
    must(!geo.bad.length, BORDERS.length + ' known land borders all have distance 0' + (geo.bad.length ? ': ' + geo.bad.join(', ') : ''));
    const off = geo.near.filter(n => Math.abs(n[1] - n[2]) > Math.max(2, n[2] * 0.08));
    must(!off.length, 'known sea gaps are within 8% or 2 km (' + geo.near.map(n => n[0] + ' ' + n[1] + '/' + n[2] + ' km').join(', ') + ')' + (off.length ? ' OFF: ' + off.map(n => n[0]).join(', ') : ''));
    must(!geo.asym && !geo.self, 'distances are symmetric and 0 to itself');
    must(geo.sug[0] === 'DE', 'typing "ger" suggests Germany first (' + geo.sug.join(',') + ')');

    await g.page.evaluate(() => { const b = document.querySelector('.gm-globe-guess .gb-modal [data-c="x"]'); if (b) b.click(); });
    await g.page.waitForTimeout(400);
    const daily = await g.page.evaluate(() => { const x = document.querySelector('.gm-globe-guess')._gb; return { ans: x.G.ans, want: x.dailyAns(x.dayNo()), mode: x.G.mode, tomorrow: x.dailyAns(x.dayNo() + 1) }; });
    must(daily.mode === 'daily' && daily.ans === daily.want && daily.tomorrow !== daily.ans, 'daily mode starts with the country of the day, a different one tomorrow');
    const play = await g.page.evaluate(async () => {
      const x = document.querySelector('.gm-globe-guess')._gb, U = x.D.units, a = x.G.ans;
      const far = U.filter(u => u.type === 0 && u.i !== a).sort((p, q) => x.dist(q.i, a) - x.dist(p.i, a));
      const pick = [far[0].i, far[40].i, far[120].i];
      const inp = document.querySelector('.gm-globe-guess .gb-form input');
      for (const u of pick) { inp.value = U[u].names[0]; inp.dispatchEvent(new Event('input')); inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await new Promise(r => setTimeout(r, 120)); }
      inp.value = U[pick[0]].names[0]; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      const dup = x.G.g.length;
      const rows = [...document.querySelectorAll('.gm-globe-guess .gb-list li[data-u]')].map(li => +li.querySelector('.k').textContent.replace(/[^0-9]/g, ''));
      inp.value = U[a].names[1]; inp.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await new Promise(r => setTimeout(r, 100));
      return { n: x.G.g.length, dup, rows, won: x.G.won, over: x.G.over, st: JSON.parse(localStorage.getItem('gameplay:save:globe-guess')), disabled: inp.disabled };
    });
    must(play.dup === 3, 'a repeated guess is refused');
    must(play.rows.length === 3 && play.rows[0] <= play.rows[1] && play.rows[1] <= play.rows[2], 'the guess list is sorted by closeness: ' + play.rows.join(', '));
    must(play.won && play.over && play.n === 4 && play.disabled, 'guessing the answer (typed in French) wins the daily game in 4 and locks the input');
    must(play.st && play.st.stats.played === 1 && play.st.stats.wins === 1 && play.st.stats.cur === 1 && play.st.stats.dist[1] === 1 && play.st.daily.done, 'the daily result and statistics are saved');
    await g.page.waitForTimeout(1800);
    const card = await g.page.evaluate(() => { const m = document.querySelector('.gm-globe-guess .gb-modal.show'); return m ? { t: m.innerText, share: (m.querySelector('.gb-share') || {}).textContent || '' } : null; });
    const ansName = await g.page.evaluate(() => { const x = document.querySelector('.gm-globe-guess')._gb; return x.D.units[x.G.ans].names[0]; });
    must(card && /4 guesses/.test(card.t) && card.t.includes(ansName), 'the win card shows the country and the number of guesses');
    must(card && !card.share.includes(ansName) && /\u{1F7E9}/u.test(card.share) && / = 4 guesses/.test(card.share), 'the share text has no spoiler: ' + (card ? card.share.split('\n').slice(0, 2).join(' / ') : ''));

    const mid = await g.page.evaluate(async () => {
      const x = document.querySelector('.gm-globe-guess')._gb, d0 = x.G.day;
      x.G.day = d0 - 1;
      const want = new Date((d0 - 1) * 864e5).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
      const share = x.shareText().split('\n')[0];
      x.showResults(); await new Promise(r => setTimeout(r, 300));
      const m = document.querySelector('.gm-globe-guess .gb-modal.show'), txt = m.querySelector('.g-ov-text').textContent, btn = m.querySelector('[data-r="today"]');
      if (btn) btn.click(); else x.G.day = d0;
      await new Promise(r => setTimeout(r, 300));
      return { share, want, txt, btn: !!btn, day: x.G.day, today: x.dayNo() };
    });
    must(mid.share.includes(mid.want) && /ready/.test(mid.txt) && mid.btn && mid.day === mid.today, 'a daily finished after midnight keeps its own date and its card offers today’s country (' + mid.share + ' / ' + mid.txt + ')');
    await g.page.evaluate(() => document.querySelector('.gm-globe-guess')._gb.setMode('prac'));
    await g.page.waitForTimeout(300);
    const prac = await g.page.evaluate(async () => {
      const x = document.querySelector('.gm-globe-guess')._gb;
      const a1 = x.G.ans; x.guess(x.D.units.find(u => u.type === 0 && u.i !== a1).i); x.giveUp();
      await new Promise(r => setTimeout(r, 50));
      const gave = x.G.over && x.G.gave && !x.G.won;
      x.startPrac(true);
      return { gave, fresh: !x.G.over && x.G.g.length === 0, prac: JSON.parse(localStorage.getItem('gameplay:save:globe-guess')).prac };
    });
    must(prac.gave && prac.fresh && prac.prac.played === 1 && prac.prac.wins === 0, 'practice: give up shows the answer, then a new country starts');

    const terr = await g.page.evaluate(() => { const x = document.querySelector('.gm-globe-guess')._gb; const gl = x.idx('GL'); const off = x.suggest('greenl').some(s => s.u === gl); x.S.opts.terr = true; const on = x.suggest('greenl').some(s => s.u === gl); x.S.opts.terr = false; return { off, on }; });
    must(!terr.off && terr.on, 'territories can only be guessed when the option is on');
    const W8 = ms => new Promise(r => setTimeout(r, ms));
    await g.page.evaluate(() => { const b = document.querySelector('.gm-globe-guess .gb-modal.show [data-c="x"]'); if (b) b.click(); });
    await W8(350);
    const nc = await g.page.evaluate(async () => {
      const x = document.querySelector('.gm-globe-guess')._gb, q = s => document.querySelector('.gm-globe-guess ' + s), w = ms => new Promise(r => setTimeout(r, ms));
      x.setMode('daily'); await w(50);
      const hiddenDaily = !q('.gb-new') || q('.gb-new').hidden;
      x.setMode('prac'); await w(50);
      if (x.G.over || x.G.g.length) x.startPrac(true);
      const b = q('.gb-new');
      if (!b) return { hiddenDaily };
      const shown = !b.hidden && b.getBoundingClientRect().width > 0;
      const p0 = x.S.prac.played, a0 = x.G.ans;
      b.click(); await w(60);
      const free = !document.querySelector('.gm-globe-guess .gb-modal.show') && x.S.prac.played === p0 && x.G.ans !== a0 && !x.G.over;
      const a1 = x.G.ans;
      x.guess(x.D.units.find(u => u.type === 0 && u.i !== a1).i);
      b.click(); await w(80);
      const yes = document.querySelector('.gm-globe-guess .gb-modal.show [data-g="skip"]');
      const ask = !!yes && x.G.ans === a1;
      if (yes) yes.click();
      await w(80);
      const sv = JSON.parse(localStorage.getItem('gameplay:save:globe-guess')).prac;
      return { hiddenDaily, shown, free, ask, counted: sv.played === p0 + 1 && sv.wins === x.S.prac.wins, fresh: x.G.ans !== a1 && x.G.g.length === 0 && !x.G.over && !!sv.cur && sv.cur.a === x.D.units[x.G.ans].code, msg: q('.gb-msg').textContent.includes(x.D.units[a1].names[0]) };
    });
    const sh0 = await g.page.evaluate(() => { const x = document.querySelector('.gm-globe-guess')._gb; x.giveUp(true); const t = x.shareText().split('\n')[1]; x.startPrac(true); return t; });
    must(!/^\s*=/.test(sh0), 'a game given up before any guess shares a clean line: ' + sh0);
    must(nc.hiddenDaily && nc.shown, 'practice shows a New country button during the game, daily does not');
    must(nc.free, 'New country before any guess deals another country at once and counts nothing');
    must(nc.ask && nc.counted && nc.fresh && nc.msg, 'New country after a guess asks first, counts the game as given up, names the old country and deals a new one');

    const sk = await g.page.evaluate(() => {
      const x = document.querySelector('.gm-globe-guess')._gb, r = () => document.querySelector('.gm-globe-guess .gb-subr').textContent;
      const keep = JSON.stringify(x.S.stats);
      x.S.stats.cur = 5; x.S.stats.max = 5; x.S.stats.last = x.dayNo() - 3; x.setMode('prac'); x.setMode('daily');
      const stale = r();
      x.S.stats.last = x.dayNo() - 1; x.setMode('prac'); x.setMode('daily');
      const live = r();
      Object.assign(x.S.stats, JSON.parse(keep)); x.setMode('prac');
      return { stale, live };
    });
    must(!/5/.test(sk.stale) && /5/.test(sk.live), 'a win streak broken by a missed day is not shown as still running (' + JSON.stringify(sk) + ')');

    const de = await g.page.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms));
      gpI18n.set('de'); await w(150);
      const x = document.querySelector('.gm-globe-guess')._gb;
      x.startPrac(true);
      const a = x.G.ans, o = x.D.units.filter(u => u.type === 0 && u.i !== a).slice(0, 2);
      o.forEach(u => x.guess(u.i)); x.guess(a);
      const msg = document.querySelector('.gm-globe-guess .gb-msg').textContent;
      await w(1800);
      const t = document.querySelector('.gm-globe-guess .gb-modal.show .g-ov-title'), card = t ? t.textContent : '';
      const c = document.querySelector('.gm-globe-guess .gb-modal.show [data-c="x"]'); if (c) c.click();
      gpI18n.set('en'); await w(150);
      x.startPrac(true);
      return { msg, card };
    });
    must(/In 3 Versuchen gefunden/.test(de.msg) && /in 3 Versuchen/.test(de.card), 'German win texts use the right case: ' + de.msg + ' / ' + de.card);

    await W8(350);
    const tp = await g.page.evaluate(async () => {
      const x = document.querySelector('.gm-globe-guess')._gb, U = x.D.units, fr = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const a = x.G.ans; x.guess(U.find(u => u.type === 0 && u.i !== a && Math.abs(u.lat) < 40).i);
      const li = document.querySelector('.gm-globe-guess .gb-list li[data-u]'), u = +li.dataset.u;
      li.click(); await fr();
      x.view.anim = null; x.view.z = 1.6; x.view.lat = U[u].lat; x.view.vlon = x.view.vlat = 0;
      let lo = 0, hi = 85;
      for (let k = 0; k < 14; k++) { const d = (lo + hi) / 2; x.view.lon = U[u].lon + d; x.view.dirty = true; await fr(); const s = x.toScreen(U[u].lon, U[u].lat); if (s.vis && s.x > 8) lo = d; else hi = d; }
      x.view.lon = U[u].lon + lo; x.view.dirty = true; await fr(); await fr();
      const s = x.toScreen(U[u].lon, U[u].lat), tip = document.querySelector('.gm-globe-guess .gb-tip'), t = tip.getBoundingClientRect(), st = document.querySelector('.gm-globe-guess .gb-stage').getBoundingClientRect();
      return { x: Math.round(s.x), on: tip.classList.contains('on'), l: Math.round(t.left - st.left), r: Math.round(st.right - t.right), t: Math.round(t.top - st.top) };
    });
    must(tp.on && tp.x < 30 && tp.l >= 0 && tp.r >= 0 && tp.t >= 0, 'the country label stays inside the globe frame when the country is at its edge (' + JSON.stringify(tp) + ')');

    const z0 = await g.page.evaluate(async () => { const x = document.querySelector('.gm-globe-guess')._gb; x.startPrac(true); await new Promise(r => setTimeout(r, 1200)); return x.view.z; });
    must(Math.abs(z0 - 3.85) < 0.05, 'a new country starts zoomed out on the whole globe (zoom ' + z0.toFixed(2) + ')');

    const p2 = await g.ctx.newPage();
    await p2.goto(g.base + '#/globe-guess');
    await p2.waitForFunction(() => { const r = document.querySelector('.gm-globe-guess'); return r && r._gb && r._gb.stats().tris > 0; }, null, { timeout: 60000, polling: 250 });
    await W8(500);
    const w1 = await g.page.evaluate(async () => { const x = document.querySelector('.gm-globe-guess')._gb; x.guess(x.G.ans); await new Promise(r => setTimeout(r, 100)); return JSON.parse(localStorage.getItem('gameplay:save:globe-guess')).prac.wins; });
    await W8(400);
    await p2.evaluate(() => { const x = document.querySelector('.gm-globe-guess')._gb; const c = document.querySelector('.gm-globe-guess .gb-modal.show [data-c="x"]'); if (c) c.click(); if (x.G.mode !== 'prac') x.setMode('prac'); x.guess(x.D.units.find(u => u.type === 0 && u.i !== x.G.ans).i); });
    await W8(300);
    const w2 = await g.page.evaluate(() => JSON.parse(localStorage.getItem('gameplay:save:globe-guess')).prac.wins);
    must(w2 === w1, 'a second tab of the game does not wipe a result saved by the first (practice wins ' + w1 + ' then ' + w2 + ')');
    await p2.close();
    await g.page.evaluate(() => { const b = document.querySelector('.gm-globe-guess .gb-modal.show [data-c="x"]'); if (b) b.click(); });

    const ph = await lib.open(html, 'globe-guess', { viewport: { width: 390, height: 844 }, mobile: true });
    try {
      await ph.page.waitForFunction(() => { const r = document.querySelector('.gm-globe-guess'); return r && r._gb && r._gb.stats().tris > 0; }, null, { timeout: 60000, polling: 250 });
      await W8(900);
      await ph.page.evaluate(() => { const b = document.querySelector('.gm-globe-guess .gb-modal.show [data-c="x"]'); if (b) b.click(); });
      await W8(400);
      const down = sel => ph.page.evaluate(sel => { const r = document.querySelector(sel).getBoundingClientRect(); scrollBy(0, r.top - 110); }, sel);
      await down('.gm-globe-guess .gb-tools'); await W8(200);
      await ph.page.evaluate(() => document.querySelector('.gm-globe-guess [data-t="stats"]').click());
      await W8(500);
      const mc = await ph.page.evaluate(() => { const c = document.querySelector('.gm-globe-guess .gb-modal.show .gb-card').getBoundingClientRect(); return { top: Math.round(c.top), bottom: Math.round(c.bottom), vh: innerHeight }; });
      must(mc.top >= 64 && mc.bottom <= mc.vh, 'phone: a card opened lower down the page shows whole, below the site bar (' + JSON.stringify(mc) + ')');
      await ph.page.evaluate(() => { const b = document.querySelector('.gm-globe-guess .gb-modal.show [data-c="x"]'); if (b) b.click(); });
      await W8(400); await down('.gm-globe-guess .gb-tabs'); await W8(200);
      await ph.page.evaluate(() => document.querySelector('.gm-globe-guess [data-m="race"]').click());
      await W8(900);
      const rt = await ph.page.evaluate(() => Math.round(document.querySelector('.gm-globe-guess').getBoundingClientRect().top));
      must(rt >= 63, 'phone: Race online brings the party panel into view (game top at ' + rt + ' px)');
      await down('.gm-globe-guess .gb-tools'); await W8(200);
      const rc = await ph.page.evaluate(async () => {
        const x = document.querySelector('.gm-globe-guess')._gb;
        x.G.mode = 'race'; x.R.on = true; x.G.over = true; x.G.ans = x.idx('NI');
        x.R.s = ['Ana', 'Bo', 'Cy', 'Di', 'Ed', 'Flo'].map((n, i) => ['p' + i, n, i + 2, i ? i * 400 : 0, i ? 0 : 1]); x.R.w = 'p0';
        x.showRaceResults(); await new Promise(r => setTimeout(r, 400));
        const m = document.querySelector('.gm-globe-guess .gb-modal.show'), c = m.querySelector('.gb-card').getBoundingClientRect(), rr = document.querySelector('.gm-globe-guess').getBoundingClientRect();
        return { top: Math.round(c.top), bottom: Math.round(c.bottom), rootBottom: Math.round(rr.bottom), vh: innerHeight, rows: m.querySelectorAll('.gb-race div').length };
      });
      must(rc.rows === 6 && rc.top >= 64 && rc.bottom <= Math.min(rc.vh, rc.rootBottom), 'phone: the race results card with every player is shown whole (' + JSON.stringify(rc) + ')');
      must(!ph.errs.length, 'phone: no page errors' + (ph.errs.length ? ': ' + ph.errs.slice(0, 2).join(' | ') : ''));
    } finally { await ph.close(); }

    const LONGC = ['VC', 'BA', 'CF', 'CD', 'ST', 'KN', 'TT', 'AE', 'PG', 'AG', 'GQ', 'MH', 'SB', 'DO', 'CG', 'GW', 'TL', 'MK', 'KP', 'KR', 'ZA', 'SS', 'LC', 'FM', 'BF', 'CI', 'SA', 'NZ', 'GB', 'US', 'LI', 'VA', 'SM', 'MC'];
    const ctxOf = (o, lang) => lib.open(html, 'globe-guess', Object.assign({}, o, { setup: async c => { if (lang) await c.addInitScript(l => { try { localStorage.setItem('gameplay:lang', l); } catch (e) {} }, lang); } }));
    const up = async q => { await q.page.waitForFunction(() => { const r = document.querySelector('.gm-globe-guess'); return r && r._gb && r._gb.stats().tris > 0; }, null, { timeout: 60000, polling: 250 }); await W8(900); await q.page.evaluate(() => { const b = document.querySelector('.gm-globe-guess .gb-modal.show [data-c="x"]'); if (b) b.click(); const x = document.querySelector('.gm-globe-guess')._gb; if (x.G.mode !== 'prac') x.setMode('prac'); }); await W8(400); };
    const many = q => q.page.evaluate(L => { const x = document.querySelector('.gm-globe-guess')._gb; for (const c of L) { const i = x.idx(c); if (i >= 0 && i !== x.G.ans) x.guess(i); } return x.G.g.length; }, LONGC);
    const race = q => q.page.evaluate(async () => { const x = document.querySelector('.gm-globe-guess')._gb; x.G.mode = 'race'; x.R.on = true; x.G.over = true; x.G.ans = x.idx('VC'); x.R.s = ['Annabelle_Rosenthal', 'Bo', 'Maximilian_Kowalski', 'Di', 'Ed', 'Florentina_88'].map((n, i) => ['p' + i, n, i + 22, i ? i * 1400 : 0, i ? (i === 3 ? 2 : 0) : 1]); x.R.w = 'p0'; x.showRaceResults(); await new Promise(r => setTimeout(r, 500)); });
    const names = q => q.page.evaluate(() => [...document.querySelectorAll('.gm-globe-guess .gb-race span')].filter(e => e.offsetWidth).map(e => [e.textContent, Math.round(e.getBoundingClientRect().width), e.scrollWidth > e.clientWidth + 1]).filter(v => v[1] < 64 || v[2]).map(v => v[0] + ' ' + v[1] + ' px' + (v[2] ? ' cut' : '')));
    const hitBox = (q, sel) => q.page.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => { if (!e.offsetWidth) return false; const r = e.getBoundingClientRect(), sc = e.closest('.gb-sug'); if (r.top < 0 || r.bottom > innerHeight) return false; if (sc) { const b = sc.getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= b.bottom + 1; } return true; }).map(e => { const r = e.getBoundingClientRect(), cx = (r.left + r.right) / 2, cy = (r.top + r.bottom) / 2, hit = (x, y) => { const h = document.elementFromPoint(x, y); return !!h && (h === e || e.contains(h)); }; let u = 0, d = 0, l = 0, rr = 0; while (u < 30 && hit(cx, cy - u - 1)) u++; while (d < 30 && hit(cx, cy + d + 1)) d++; while (l < 30 && hit(cx - l - 1, cy)) l++; while (rr < 30 && hit(cx + rr + 1, cy)) rr++; return [Math.min(l + rr + 1, Math.round(r.width) + 30), u + d + 1]; }), sel);
    const fsOn = async q => { await q.page.evaluate(() => document.querySelector('[data-fs]').click()); await W8(900); };
    const fsScale = q => q.page.evaluate(() => { const f = document.getElementById('frame'), r = f.getBoundingClientRect(), z = document.querySelector('.gm-globe-guess [data-z="in"]').getBoundingClientRect(), sd = document.querySelector('.gm-globe-guess .gb-side'), gr = document.querySelector('.gm-globe-guess').getBoundingClientRect(); return { fs: !!document.fullscreenElement, s: Math.round(r.width / Math.max(1, f.offsetWidth) * 100) / 100, zoom: Math.round(z.width), sideScrolls: sd.scrollHeight > sd.clientHeight + 4, inScreen: gr.top >= -1 && gr.bottom <= innerHeight + 1 && gr.left >= -1 && gr.right <= innerWidth + 1, underExit: (() => { const x = [...document.querySelectorAll('#gamebox button')].find(b => b.offsetWidth && !b.closest('.g-root') && b.getBoundingClientRect().top < 80); if (!x) return 0; const e = x.getBoundingClientRect(); return [...document.querySelectorAll('.gm-globe-guess button, .gm-globe-guess input')].filter(b => { const r = b.getBoundingClientRect(); return b.offsetWidth && r.left < e.right && r.right > e.left && r.top < e.bottom && r.bottom > e.top; }).length; })() }; });
    const pf = await ctxOf({ viewport: { width: 390, height: 844 }, mobile: true });
    try {
      await up(pf); await fsOn(pf); await many(pf); await W8(1800);
      const a = await fsScale(pf);
      must(a.fs && a.s >= 0.9 && a.zoom >= 43 && a.sideScrolls && a.inScreen && !a.underExit, 'phone fullscreen with 34 guesses: the game stays full size and the guess list scrolls in its panel (' + JSON.stringify(a) + ')');
      await race(pf);
      const rn = await names(pf);
      must(!rn.length, 'phone fullscreen: race results show every player name whole' + (rn.length ? ': ' + rn.join(', ') : ''));
      const kx = await pf.page.evaluate(() => { const c = document.querySelector('.gm-globe-guess .gb-modal.show .gb-card'), k = c.querySelector('.g-ov-kicker').getBoundingClientRect(), x = c.querySelector('.gb-close').getBoundingClientRect(); return { kicker: [k.left, k.right, k.top, k.bottom].map(Math.round), close: [x.left, x.right, x.top, x.bottom].map(Math.round), hit: k.right > x.left && k.left < x.right && k.bottom > x.top && k.top < x.bottom }; });
      must(!kx.hit, 'phone: a long race winner line stays clear of the card close button (' + JSON.stringify(kx) + ')');
    } finally { await pf.close(); }
    const lf = await ctxOf({ viewport: { width: 844, height: 390 }, mobile: true }, 'fr');
    try {
      await up(lf); await fsOn(lf); await many(lf); await W8(1800);
      const a = await fsScale(lf);
      const cut = await lf.page.evaluate(() => [...document.querySelectorAll('.gm-globe-guess .gb-tools .g-btn span, .gm-globe-guess .gb-tabs button')].filter(e => e.offsetWidth && e.scrollWidth > e.clientWidth + 1).map(e => e.textContent));
      must(a.fs && a.s >= 0.9 && a.zoom >= 43 && a.inScreen && !a.underExit && !cut.length, 'landscape phone fullscreen (French): globe and panel at full size with 44 px controls, nothing under the site exit button and no cut labels (' + JSON.stringify(a) + (cut.length ? ' cut: ' + cut.join(', ') : '') + ')');
      await lf.page.fill('.gm-globe-guess .gb-form input', 'Sa'); await W8(400);
      const sg = await lf.page.evaluate(() => { const s = document.querySelector('.gm-globe-guess .gb-sug').getBoundingClientRect(), d = document.querySelector('.gm-globe-guess .gb-side').getBoundingClientRect(); return { on: document.querySelector('.gm-globe-guess .gb-sug').classList.contains('on'), bottom: Math.round(s.bottom), limit: Math.round(Math.min(d.bottom, innerHeight)) }; });
      must(sg.on && sg.bottom <= sg.limit, 'landscape phone fullscreen: the suggestion list fits in its panel (' + JSON.stringify(sg) + ')');
      await lf.page.fill('.gm-globe-guess .gb-form input', ''); await lf.page.keyboard.press('Escape'); await W8(300);
      const hm = [];
      for (const pos of ['top', 'bottom']) {
        await lf.page.evaluate(pos => { const sd = document.querySelector('.gm-globe-guess .gb-side'), b = document.querySelector('.gm-globe-guess [data-t="hint"]'); sd.scrollTop = 0; const d = b.getBoundingClientRect().top - sd.getBoundingClientRect().top; sd.scrollTop = pos === 'top' ? d - 4 : d - sd.clientHeight + b.offsetHeight + 4; b.click(); }, pos);
        await W8(300);
        hm.push(await lf.page.evaluate(pos => { const m = document.querySelector('.gm-globe-guess .gb-menu.on'), b = document.querySelector('.gm-globe-guess [data-t="hint"]').getBoundingClientRect(), d = document.querySelector('.gm-globe-guess .gb-side').getBoundingClientRect(); if (!m) return pos + ' closed'; const r = m.getBoundingClientRect(); const next = Math.abs(r.top - b.bottom) <= 10 || Math.abs(r.bottom - b.top) <= 10; m.classList.remove('on'); return next && r.top >= d.top - 1 && r.bottom <= d.bottom + 1 ? '' : pos + ' menu ' + Math.round(r.top) + '-' + Math.round(r.bottom) + ' button ' + Math.round(b.top) + '-' + Math.round(b.bottom) + ' panel ' + Math.round(d.top) + '-' + Math.round(d.bottom); }, pos));
      }
      must(!hm.join(''), 'landscape phone fullscreen: the hint menu opens next to the Hint button and inside the panel when the panel is scrolled' + (hm.join('') ? ' (' + hm.filter(Boolean).join('; ') + ')' : ''));
    } finally { await lf.close(); }
    const dk = await ctxOf({ viewport: { width: 1366, height: 768 } }, 'de');
    try {
      await up(dk); await many(dk); await W8(600);
      const ln = await dk.page.evaluate(() => [...document.querySelectorAll('.gm-globe-guess .gb-list .n')].filter(e => e.scrollWidth > e.clientWidth + 1 || getComputedStyle(e).textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth).map(e => e.textContent));
      must(!ln.length, 'German: long country names in the guess list are shown whole' + (ln.length ? ' (cut: ' + ln.join(', ') + ')' : ''));
      await race(dk);
      const rn = await names(dk);
      must(!rn.length, 'race: player names in the race panel and results are shown whole' + (rn.length ? ': ' + rn.join(', ') : ''));
    } finally { await dk.close(); }
    const rs = await ctxOf({ viewport: { width: 1366, height: 768 } });
    try {
      await up(rs);
      const st = () => rs.page.evaluate(() => { const x = document.querySelector('.gm-globe-guess')._gb; return { mode: x.G.mode, ans: x.code(x.G.ans), name: x.D.units[x.G.ans].names[0], n: x.G.g.length, played: x.S.prac.played, msg: document.querySelector('.gm-globe-guess .gb-msg').textContent }; });
      const restart = async () => { await rs.page.evaluate(() => { document.querySelector('.gm-globe-guess')._gb.old = 1; document.querySelector('#pRestart').click(); }); await rs.page.waitForFunction(() => { const r = document.querySelector('.gm-globe-guess'); return r && r._gb && !r._gb.old && r._gb.stats().tris > 0; }, null, { timeout: 30000, polling: 100 }); await W8(500); };
      const one = () => rs.page.evaluate(() => { const x = document.querySelector('.gm-globe-guess')._gb; x.guess(x.D.units.find(u => u.type === 0 && u.i !== x.G.ans && !x.G.g.some(g => g.u === u.i)).i); });
      const a0 = await st(); await restart(); const a1 = await st();
      must(a1.mode === 'prac' && a1.ans !== a0.ans && a1.n === 0 && a1.played === a0.played, 'site Restart in practice before any guess deals a new country and counts nothing (' + a0.ans + ' -> ' + a1.ans + ', played ' + a0.played + ' -> ' + a1.played + ')');
      await one(); await W8(300); const b0 = await st(); await restart(); const b1 = await st();
      must(b1.mode === 'prac' && b1.ans !== b0.ans && b1.n === 0 && b1.played === b0.played + 1 && b1.msg.includes(b0.name), 'site Restart in practice after a guess deals a new country, counts a give-up and names the old one (' + b0.ans + ' -> ' + b1.ans + ', played ' + b0.played + ' -> ' + b1.played + ', "' + b1.msg + '")');
      await rs.page.evaluate(() => { document.querySelector('.gm-globe-guess [data-t="hint"]').click(); }); await W8(200);
      await rs.page.evaluate(() => { document.querySelector('.gm-globe-guess .gb-menu [data-h="cont"]').click(); }); await W8(300);
      const h0 = await st(); await restart(); const h1 = await st();
      must(h1.ans !== h0.ans && h1.played === h0.played + 1, 'site Restart in practice after a hint only counts a give-up too (played ' + h0.played + ' -> ' + h1.played + ')');
      await rs.page.evaluate(() => document.querySelector('.gm-globe-guess')._gb.setMode('daily')); await W8(300);
      await one(); await W8(300); const d0 = await st(); await restart(); const d1 = await st();
      must(d1.mode === 'daily' && d1.ans === d0.ans && d1.n === d0.n && d0.n > 0, 'site Restart in the daily keeps the country of the day and its guesses (' + d0.ans + ' ' + d0.n + ' -> ' + d1.ans + ' ' + d1.n + ')');
      await rs.page.evaluate(() => document.querySelector('.gm-globe-guess')._gb.setMode('prac')); await W8(300);
      await one(); await W8(300); const l0 = await st();
      await rs.page.evaluate(() => Ameplay.debug.close()); await W8(1800);
      await rs.page.evaluate(() => Ameplay.debug.open('globe-guess'));
      await rs.page.waitForFunction(() => { const r = document.querySelector('.gm-globe-guess'); return r && r._gb && r._gb.stats().tris > 0; }, null, { timeout: 30000, polling: 100 }); await W8(500);
      const l1 = await st();
      must(l1.mode === 'prac' && l1.ans === l0.ans && l1.n === l0.n && l1.played === l0.played, 'leaving practice and coming back still resumes the same country (' + l0.ans + ' ' + l0.n + ' -> ' + l1.ans + ' ' + l1.n + ')');
      must(!rs.errs.length, 'restart checks: no page errors' + (rs.errs.length ? ': ' + rs.errs.slice(0, 2).join(' | ') : ''));
    } finally { await rs.close(); }
    const pn = await ctxOf({ viewport: { width: 390, height: 844 }, mobile: true });
    try {
      await up(pn); await many(pn); await W8(500);
      await pn.page.evaluate(() => { const f = document.querySelector('.gm-globe-guess .gb-form').getBoundingClientRect(); scrollBy(0, f.top - (innerHeight - 160)); });
      await W8(200);
      await pn.page.fill('.gm-globe-guess .gb-form input', 'Sa'); await W8(400);
      const sg = await pn.page.evaluate(() => { const s = document.querySelector('.gm-globe-guess .gb-sug'); const r = s.getBoundingClientRect(); return { on: s.classList.contains('on'), bottom: Math.round(r.bottom), vh: innerHeight, rows: Math.round(r.height / 44) }; });
      must(sg.on && sg.bottom <= sg.vh && sg.rows >= 2, 'phone: the suggestion list opened low on the screen stays on screen (' + JSON.stringify(sg) + ')');
      const sgRows = await hitBox(pn, '.gm-globe-guess .gb-sug button');
      await pn.page.fill('.gm-globe-guess .gb-form input', ''); await pn.page.keyboard.press('Escape'); await W8(300);
      await pn.page.evaluate(() => document.querySelector('.gm-globe-guess .gb-list li').scrollIntoView({ block: 'center' })); await W8(200);
      const liRows = await hitBox(pn, '.gm-globe-guess .gb-list li');
      await pn.page.evaluate(() => { const b = document.querySelector('.gm-globe-guess [data-t="opts"]'); b.scrollIntoView({ block: 'center' }); b.click(); }); await W8(500);
      const optBox = await hitBox(pn, '.gm-globe-guess .gb-modal.show .gb-seg button, .gm-globe-guess .gb-modal.show .gb-sw');
      await pn.page.evaluate(() => document.querySelector('.gm-globe-guess .gb-modal.show [data-c="x"]').click()); await W8(400);
      await pn.page.evaluate(() => document.querySelector('.gm-globe-guess')._gb.giveUp(true)); await W8(1500);
      await pn.page.evaluate(() => { const b = document.querySelector('.gm-globe-guess .gb-modal.show [data-c="x"]'); if (b) b.click(); document.querySelector('.gm-globe-guess .gb-end').scrollIntoView({ block: 'center' }); }); await W8(400);
      const endBox = await hitBox(pn, '.gm-globe-guess .gb-end .g-btn');
      const small = [['suggestion', sgRows], ['guess row', liRows.slice(0, 8)], ['km/miles or switch', optBox], ['end button', endBox]].map(([k, v]) => [k, v.filter(b => b[0] < 43 || b[1] < 43)]).filter(v => v[1].length).map(v => v[0] + ' ' + v[1].map(b => b.join('x')).join(' '));
      must(sgRows.length && liRows.length && optBox.length === 4 && endBox.length && !small.length, 'phone: suggestions, guess rows, km/miles, switches and end buttons are 44 px touch targets' + (small.length ? ' (small: ' + small.join('; ') + ')' : ''));
      await race(pn);
      const rn = await names(pn);
      must(!rn.length, 'phone: race results show every player name whole' + (rn.length ? ': ' + rn.join(', ') : ''));
      must(!pn.errs.length && !dk.errs.length && !lf.errs.length && !pf.errs.length, 'round 2 layouts: no page errors' + [pn, dk, lf, pf].map(q => q.errs.slice(0, 1).join('')).join(' '));
    } finally { await pn.close(); }


    const bad = ['null', '[]', '"x"', '{"daily":5}', '{"stats":{"played":-5,"dist":[1,2]}}', '{"daily":{"day":"x","g":7}}', '{"daily":{"day":1,"g":["ZZ",4,null]}}', '{"prac":{"cur":{"a":"QQ"}}}', '{"opts":{"mi":"yes","sort":5}}', '{"stats":{"played":1e99,"wins":5e99}}', '{"prac":{"recent":"FR"}}', '{"mode":{"x":1}}', '{"daily":{"day":1e300,"g":[]}}', '{"prac":{"cur":{"a":"FR","g":[1,2,"DE","DE"]}}}', '{{{'];
    let okSaves = 0;
    for (const s of bad) {
      await g.page.evaluate(v => { localStorage.setItem('gameplay:save:globe-guess', v); Ameplay.debug.close(); }, s);
      await g.page.waitForTimeout(150);
      await g.page.evaluate(() => Ameplay.debug.open('globe-guess'));
      const ok = await g.page.waitForFunction(() => { const r = document.querySelector('.gm-globe-guess'); return r && r._gb && r._gb.stats().tris > 0 && !/could not start/.test(r.textContent); }, null, { timeout: 20000, polling: 250 }).then(() => true, () => false);
      if (ok) okSaves++;
    }
    must(okSaves === bad.length, okSaves + ' of ' + bad.length + ' corrupt saves start cleanly');
    must(!g.errs.length, 'no page errors' + (g.errs.length ? ': ' + g.errs.slice(0, 3).join(' | ') : ''));
  } catch (e) { fail.push('crashed: ' + String(e && e.stack || e).slice(0, 400)); }
  await g.close();
  out.forEach(m => console.log('ok   ' + m));
  fail.forEach(m => console.log('FAIL ' + m));
  console.log(fail.length ? 'FAIL globe-guess (' + fail.length + ')' : 'PASS globe-guess (' + out.length + ' checks)');
  process.exit(fail.length ? 1 : 0);
})();
