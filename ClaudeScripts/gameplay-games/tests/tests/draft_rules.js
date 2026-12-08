const fs = require('fs'), vm = require('vm'), path = require('path');
const FILE = path.join(__dirname, '..', '..', 'games', 'the-20-dollar-draft', 'the-20-dollar-draft.js');
const N = +(process.env.MATCHES || 3000), SERIES = +(process.env.SERIES || 600);
let G = null;
const ctx = { Ameplay: { register: g => { G = g; } }, console, Math, JSON, Date, Set, Map, Object, Array, Number, String, Error, Float64Array, Int32Array };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(FILE, 'utf8'), ctx, { filename: 'the-20-dollar-draft.js' });
const T = G._t, out = [], fail = [];
const must = (ok, m) => (ok ? out : fail).push(m);
const cats = T.CAT.map(c => c.id).concat(['custom']);
const pick = (r, a) => a[Math.floor(r() * a.length)];
const keysIn = v => { const k = []; v.P.forEach(p => p.ro.forEach(x => k.push(x[0]))); if (v.lot) k.push(v.lot.c); if (v.last) k.push(v.last.c); return k; };
let stuck = 0, neg = 0, badRoster = 0, leak = 0, dup = 0, illegalOk = 0, illegalTried = 0, resumed = 0, steps = 0, views = 0, timeouts = 0, sticks = 0, nobody = 0, broke = 0, left = 0, sealedN = 0, replaced = 0;
const judged = { score: 0, vote: 0, agree: 0, local: 0 }, results = {};
const tryBad = (e, who, a) => { illegalTried++; const before = JSON.stringify(e.st); if (e.act(who, a)) { illegalOk++; if (illegalOk < 4) fail.push('accepted an illegal action ' + JSON.stringify(a) + ' from ' + who); } else if (JSON.stringify(e.st) !== before) { illegalOk++; fail.push('a refused action changed the state'); } };
{
  let n = 0; const bad = [];
  for (const c of T.CAT) {
    const seen = new Set();
    if (c.items.length < 40) bad.push(c.id + ' has only ' + c.items.length + ' names');
    for (const it of c.items) {
      if (!(Number.isInteger(it.r) && it.r >= 1 && it.r <= 99)) bad.push(c.id + ': rating of ' + it.n);
      if (seen.has(it.n.toLowerCase())) bad.push(c.id + ': repeated ' + it.n);
      seen.add(it.n.toLowerCase());
      for (const s of [it.n].concat(it.tr ? Object.values(it.tr) : []).filter(Boolean)) { n++; if (T.drClean(s, 40) !== s || T.tame(s) !== s || s.length > 26) bad.push(c.id + ': ' + s); }
    }
  }
  must(T.CAT.length === 16 && !bad.length, T.CAT.length + ' built-in categories, each with 40 or more different names rated 1 to 99; all ' + n + ' names (with translations) pass the chat filter unchanged and fit 26 characters' + (bad.length ? ': ' + bad.slice(0, 5).join(' | ') : ''));
}
{
  const gone = ['Nelson Mandela', 'Martin Luther King Jr.', 'Mahatma Gandhi', 'Abraham Lincoln', 'Alexander the Great', 'Julius Caesar', 'George Washington', 'Aristotle', 'Cleopatra', 'Napoleon', 'Winston Churchill', 'Socrates', 'Joan of Arc', 'Rosa Parks', 'Confucius', 'Benjamin Franklin', 'Harriet Tubman', 'Simón Bolívar', 'Queen Elizabeth II', 'Charlemagne', 'Vasco da Gama', 'Tutankhamun', 'Louis XIV', 'MrBeast', 'Khaby Lame', 'Squeezie', 'TommyInnit', 'Charli D\'Amelio', 'Like Nastya', 'Ryan\'s World', 'Vlad and Niki', 'Me contro Te', 'Luccas Neto'];
  const all = new Set(); T.CAT.forEach(c => c.items.forEach(it => [it.n].concat(it.tr || []).forEach(s => { if (s) all.add(s.toLowerCase()); })));
  const hit = gone.filter(s => all.has(s.toLowerCase())), hist = T.CAT.find(c => c.id === 'history'), short = T.CAT.filter(c => c.items.length !== 48).map(c => c.id + ' ' + c.items.length);
  must(!T.CAT.some(c => c.id === 'creators') && !hit.length && hist && !short.length, 'real people are rated only on public professional work: no YouTubers and streamers category (personality fame, children on kid channels) and no political, religious or philosophical figure rated in Historical figures; every category still has 48 names' + (T.CAT.some(c => c.id === 'creators') ? ' | creators category present' : '') + (hit.length ? ' | still present: ' + hit.join(', ') : '') + (short.length ? ' | ' + short.join(', ') : ''));
}
{
  const rows = new Map(JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'website', 'i18n_draft.json'), 'utf8')).map(r => [r[0], r]));
  const lands = ['United States', 'China', 'Germany', 'France', 'United Kingdom', 'Japan', 'India', 'Brazil', 'Turkey', 'Mexico', 'Nigeria', 'Egypt', 'Morocco', 'Vatican City', 'San Marino', 'Liechtenstein', 'Monaco'];
  const all = new Set(); T.CAT.forEach(c => c.items.forEach(it => [it.n].concat(it.tr || []).forEach(s => { if (s) all.add(s.toLowerCase()); })));
  const hit = lands.filter(s => all.has(s.toLowerCase())), bad = [];
  if (T.CAT.some(c => c.id === 'alliance' || /countr|nation|language|religio|cultur|faith|people/i.test(c.n))) bad.push('a category ranks countries or peoples');
  if (hit.length) bad.push('countries still rated: ' + hit.slice(0, 6).join(', '));
  T.CAT.forEach(c => { const r = rows.get(c.n); if (!r || r.length !== 6 || r.some(x => typeof x !== 'string' || !x.trim())) bad.push(c.n + ' has no name in six languages'); });
  for (const id of ['inventions', 'trip']) {
    const c = T.CAT.find(x => x.id === id);
    if (!c) { bad.push('no ' + id + ' category'); continue; }
    const un = c.items.filter(it => !it.tr || it.tr.length !== 5 || it.tr.some(x => !x || !x.trim()));
    if (c.items.length !== 48 || un.length) bad.push(id + ': ' + c.items.length + ' names, untranslated ' + un.map(it => it.n).slice(0, 4).join(', '));
  }
  const st = T.drNew({ cat: 'zoo', n: 2, names: ['A', 'B'], bots: [null, 'easy'], keys: ['d0'], judge: 'score' }, T.drRand(7));
  for (const gone of ['alliance', 'creators']) { const s2 = JSON.parse(JSON.stringify(st)); s2.o.cat = gone; if (T.drOk(s2)) bad.push('a draft in the removed ' + gone + ' category is accepted'); }
  must(T.CAT.length === 16 && !bad.length, 'no category ranks countries, nationalities, languages, religions or cultures: Countries for an alliance is gone, Inventions and Vehicles for a long trip take the free places (48 names each, all translated), every category name exists in six languages, and a saved or received draft naming a removed category is refused' + (bad.length ? ': ' + bad.join(' | ') : ''));
}
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  const r = T.drRand(77 + i * 7919);
  const n = 2 + Math.floor(r() * 3), cat = pick(r, cats), sealed = r() < 0.25, stick = !sealed && r() < 0.4;
  const list = cat === 'custom' ? Array.from({ length: 5 * n + Math.floor(r() * 12) }, (_, j) => 'Name ' + j + ' ' + Math.floor(r() * 1e6)) : null;
  const bots = Array.from({ length: n }, () => r() < 0.5 ? pick(r, T.LEVELS) : null);
  const judge = pick(r, ['score', 'vote', 'agree', 'local']);
  const keys = judge === 'local' ? ['local'] : bots.map((b, s) => b ? null : 'd' + s).filter(Boolean).concat(Array.from({ length: Math.floor(r() * 3) }, (_, j) => 'v' + j));
  const tm = pick(r, [0, 6000, 10000, 15000]);
  let st = T.drNew({ n, cat, list, tm, stick, sealed, bots, names: bots.map((b, s) => 'P' + s), keys, judge, fast: r() < 0.5 }, r);
  const deck = st.deck.map(x => x.k);
  let e = T.drEngine(st, r), k = 0, didResume = false;
  const idle = r() < 0.15;
  while (!e.over && k++ < 20000) {
    steps++;
    const S = e.st, passive = idle && S.t >= 0;
    if (!didResume && S.dn >= 3 && r() < 0.05) {
      const copy = JSON.parse(JSON.stringify(S));
      if (!T.drOk(copy)) fail.push('a saved copy fails its own check, match ' + i);
      e = T.drEngine(copy, r); didResume = true; resumed++; continue;
    }
    if (S.ph === 'bid' && S.lot && !passive && r() < 0.6) {
      const L0 = S.lot;
      const s = sealed ? pick(r, L0.inn.map((x, q) => x && L0.sb[q] == null && !S.bots[q] ? q : -1).filter(q => q >= 0).concat([-1])) : L0.turn;
      if (s >= 0 && !S.bots[s]) {
        const m = S.P[s].m, x = r();
        tryBad(e, s, { k: 'bid', b: L0.h }); tryBad(e, s, { k: 'bid', b: m + 1 }); tryBad(e, s, { k: 'bid', b: 1.5 }); tryBad(e, s, { k: 'bid', b: 'x' }); tryBad(e, s, { k: 'bid', b: NaN });
        tryBad(e, s, { k: 'seal', b: -1 }); tryBad(e, s, { k: 'stick', to: s }); tryBad(e, s, { k: 'zzz' }); tryBad(e, s, null); tryBad(e, String(s), { k: 'pass' });
        if (!sealed) for (let q = 0; q < n; q++) if (q !== s) tryBad(e, q, { k: 'bid', b: Math.min(S.P[q].m, Math.max(1, L0.h + 1)) });
        if (!stick && !sealed && L0.op === s && !L0.acted) tryBad(e, s, { k: 'stick', to: (s + 1) % n });
        let a;
        if (sealed) a = x < 0.3 ? { k: 'pass' } : { k: 'seal', b: Math.floor(r() * (m + 1)) };
        else if (x < 0.35) a = { k: 'pass' };
        else if (x < 0.45 && stick) a = { k: 'stick', to: Math.floor(r() * n) };
        else a = { k: 'bid', b: Math.max(1, L0.h + 1) + Math.floor(r() * r() * 8) };
        e.act(s, a);
      }
    } else if (/^(pitch|vote|agree|decide)$/.test(S.ph) && !passive && r() < 0.5 && S.J) {
      const who = pick(r, S.J.keys.length ? S.J.keys : ['local']), w = Math.floor(r() * (n + 1)) - 1;
      if (S.ph === 'vote') { tryBad(e, 'nobody', { k: 'vote', w: 0 }); const d = S.J.keys.find(kk => /^d/.test(kk) && !(kk in S.J.bal)); if (d) tryBad(e, d, { k: 'vote', w: +d[1] }); }
      const a = S.ph === 'pitch' ? { k: 'pitch', tx: pick(r, ['', 'My team is better', 'Look at my bench!']), s: Math.floor(r() * n) } : S.ph === 'vote' ? { k: 'vote', w } : S.ph === 'agree' ? { k: 'agree', w: r() < 0.6 ? 0 : w } : { k: 'decide', w };
      e.act(who, a);
    } else if (S.ph === 'bid' && r() < 0.02) {
      const s = Math.floor(r() * n); if (!S.bots[s]) { e.setBot(s, pick(r, T.LEVELS)); replaced++; }
    }
    for (const who of [...Array(n).keys(), -1, 'all']) {
      const v = e.view(who, typeof who === 'number' ? 'd' + who : 'v0'); views++;
      const rev = new Set(deck.slice(0, e.st.dn));
      for (const c of keysIn(v)) if (!rev.has(c)) leak++;
      const js = JSON.stringify(v);
      if (js.indexOf('"deck"') >= 0 || js.indexOf('"list"') >= 0) leak++;
      if (v.lot && v.lot.mine != null && !(typeof who === 'number' && e.st.lot && e.st.lot.sb && e.st.lot.sb[who] === v.lot.mine)) leak++;
      if (v.J && e.st.ph !== 'count' && e.st.ph !== 'over' && v.J.sh) leak++;
    }
    for (const p of e.st.P) { if (p.m < 0 || !Number.isInteger(p.m)) neg++; if (p.ro.length > 5) badRoster++; }
    const ph0 = e.st.ph, t = e.st.t;
    e.step(passive || r() < 0.3 ? 2000 : 50 + Math.floor(r() * 400));
    if (ph0 === 'bid' && e.st.ph !== 'bid' && t > 0 && t <= 2000) timeouts++;
  }
  if (!e.over) { stuck++; if (stuck < 4) fail.push('match ' + i + ' did not finish: phase ' + e.st.ph + ', revealed ' + e.st.dn + ' of ' + e.st.D); continue; }
  const S = e.st, seen = new Map();
  S.P.forEach(p => { if (p.ro.length !== 5) badRoster++; p.ro.forEach(x => { seen.set(x.c, (seen.get(x.c) || 0) + 1); if (x.how === 'stick') sticks++; if (x.how === 'nobody') nobody++; if (x.how === 'broke') broke++; if (x.how === 'left') left++; }); });
  if (seen.size !== S.D || [...seen.values()].some(c => c !== 1)) dup++;
  if (sealed) sealedN++;
  judged[S.o.judge]++;
  const h = S.J && S.J.res ? S.J.res.how : 'none'; results[h] = (results[h] || 0) + 1;
}
must(!stuck, N + ' random matches (2 to 4 drafters, every category and a custom list, open and sealed bids, stick on and off, every timer, humans acting at random or only when no timer runs, computer drafters of every level) all finished: ' + steps + ' steps, ' + resumed + ' resumed from a saved copy mid-match, ' + replaced + ' drafters replaced by the computer mid-match');
must(!neg, 'money never went below $0 and stayed a whole number');
must(!badRoster, 'every roster ended with exactly 5 names and never held more');
must(!dup, 'every revealed name went to exactly one roster');
must(!leak, views + ' player views checked: none named a card before its reveal, carried the deck or the custom list, showed another player\'s sealed bid, or showed votes before the count');
must(!illegalOk, illegalTried + ' illegal actions (bid not above the high bid, over budget, fractions, text, NaN, negative sealed bid, out of turn, sticking on yourself, sticking with the switch off, unknown voter, voting for yourself) were all refused without changing anything');
must(sticks > 0 && nobody > 0 && broke > 0 && left > 0 && sealedN > 0 && timeouts > 0, 'edge cases happened: ' + sticks + ' stuck on an opponent, ' + nobody + ' nobody wanted, ' + broke + ' dealt to a broke drafter, ' + left + ' left for the last drafter with slots, ' + sealedN + ' sealed-bid matches, ' + timeouts + ' turns ended by the timer');
must(Object.values(judged).every(x => x > 0), 'every judging mode ran: ' + JSON.stringify(judged) + ', results ' + JSON.stringify(results));
const ser = (a, b, mode, cnt, nd) => {
  let w = 0, d = 0, l = 0, mg = 0;
  for (let i = 0; i < cnt; i++) {
    const r = T.drRand(424242 + i), n = nd || 2, me = i % 2 ? n - 1 : 0;
    const bots = Array.from({ length: n }, (_, s) => s === me ? a : b);
    const st = T.drNew({ n, cat: T.CAT[i % T.CAT.length].id, tm: 10000, bots, names: bots, keys: [], fast: true, stick: mode === 'stick', sealed: mode === 'sealed' }, r);
    const e = T.drEngine(st, r); let k = 0; while (!e.over && k++ < 1e5) e.step(50);
    const sc = T.drScore(st), oth = Math.max(...sc.rows.filter(x => x.s !== me).map(x => x.tot));
    mg += sc.rows[me].tot - oth;
    if (sc.w.length > 1 && sc.w.includes(me)) d++; else if (sc.w[0] === me) w++; else l++;
  }
  return { w, d, l, pct: Math.round(1000 * w / cnt) / 10, mg: Math.round(10 * mg / cnt) / 10 };
};
const t1 = Date.now();
for (const [a, b, mode, nd] of [['hardest', 'hard', 'open'], ['hardest', 'hard', 'sealed'], ['hardest', 'hard', 'stick'], ['hardest', 'hard', 'open', 3], ['hard', 'medium', 'open'], ['medium', 'easy', 'open'], ['medium', 'easy', 'open', 3], ['hard', 'easy', 'open']]) {
  const x = ser(a, b, mode, SERIES, nd);
  out.push('series ' + a + ' vs ' + (nd ? (nd - 1) + ' x ' : '') + b + ' (' + mode + ' bidding' + (mode === 'stick' ? ' with stick-it on' : '') + ', ' + SERIES + ' matches, seats and first opener alternating, judged by rating total): ' + x.w + ' wins, ' + x.d + ' shared, ' + x.l + ' losses = ' + x.pct + '% wins, average margin ' + (x.mg > 0 ? '+' : '') + x.mg + ' rating points');
  if (a === 'hardest' && mode === 'open' && !nd) must(x.pct >= 58, 'Hardest beats Hard in the standard rules: ' + x.pct + '% wins');
  if (a === 'hard' && b === 'medium') must(x.pct >= 60, 'Hard beats Medium: ' + x.pct + '% wins');
  if (a === 'medium' && mode === 'open' && !nd) must(x.pct >= 65, 'Medium clearly beats Easy: ' + x.pct + '% wins');
  if (a === 'medium' && nd === 3) must(x.pct >= 50, 'Medium wins most 3-player matches against two Easy drafters: ' + x.pct + '% wins');
}
out.forEach(m => console.log('PASS ' + m));
fail.forEach(m => console.log('FAIL ' + m));
console.log((fail.length ? fail.length + ' failing' : 'all passing') + ' (' + Math.round((t1 - t0) / 1000) + ' s rules, ' + Math.round((Date.now() - t1) / 1000) + ' s series)');
process.exit(fail.length ? 1 : 0);
