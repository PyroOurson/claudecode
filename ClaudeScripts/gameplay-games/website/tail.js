const INFO = new Map();
ROWS.forEach((r, i) => INFO.set(r[0], { id: r[0], name: r[1], genres: r[2].split(','), pl: r[3], mins: r[4], kw: r[5], remake: r[6].includes('r'), hot: r[6].includes('h'), fresh: r[6].includes('n'), rank: i }));
const NEWEST_RANK = new Map(NEWEST.map((id, i) => [id, i]));
const KEYS_RE = /[←↑→↓]|\bwasd\b|\bw a s d\b|\bspace\b|\bshift\b|\bkeys?\b|\barrows?\b|\bd f j k\b|\bq w e\b|\btype\b|\btyping\b|\bpress\b|\benter\b/i;
const gname = k => GENRE_NAME[k] || k;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const gpIni = s => ([...String(s == null ? '' : s).trim()][0] || '?').toUpperCase();
const bucket = m => m <= 3 ? 'q' : m <= 12 ? 'm' : 'l';
const onlineMax = pl => pl.includes('o') ? +((pl.match(/\d+/) || ['2'])[0]) : 0;
const playersText = pl => { const n = onlineMax(pl); return n ? (pl.includes('s') ? 'Solo · Online up to ' + n : 'Online up to ' + n) : 'Solo'; };
S.time = S.time && typeof S.time === 'object' ? S.time : {};
S.daily = S.daily && typeof S.daily === 'object' ? S.daily : {};
S.last = S.last && typeof S.last === 'object' ? S.last : {};
S.prefs = S.prefs && typeof S.prefs === 'object' ? S.prefs : {};
if (!S.since) { S.since = Date.now(); save(); }

const norm = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const toks = s => { const n = norm(s); return n ? n.split(' ') : []; };
function stem(w) {
  if (w.length <= 3 || /^\d/.test(w)) return w;
  let s = w;
  if (s.length > 4 && s.endsWith('ing')) s = s.slice(0, -3);
  else if (s.length > 4 && s.endsWith('ers')) s = s.slice(0, -3);
  else if (s.length > 4 && s.endsWith('ies')) s = s.slice(0, -3) + 'y';
  else if (s.length > 4 && s.endsWith('er')) s = s.slice(0, -2);
  else if (s.length > 4 && s.endsWith('ed')) s = s.slice(0, -2);
  else if (s.length > 4 && s.endsWith('es')) s = s.slice(0, -2);
  else if (s.length > 3 && s.endsWith('s') && !s.endsWith('ss')) s = s.slice(0, -1);
  if (s.length > 3 && s[s.length - 1] === s[s.length - 2] && !/(ss|ll|ff|zz)$/.test(s)) s = s.slice(0, -1);
  if (s.length > 3 && s.endsWith('e')) s = s.slice(0, -1);
  return s;
}
function dist(a, b) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 2) return 3;
  let p2 = null, p1 = Array.from({ length: lb + 1 }, (_, j) => j);
  for (let i = 1; i <= la; i++) {
    const cur = [i];
    for (let j = 1; j <= lb; j++) {
      let v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      cur[j] = v;
    }
    p2 = p1; p1 = cur;
  }
  return p1[lb];
}
function matchTok(q, t, exactOnly, allowPrefix) {
  if (t === q) return 1;
  if (exactOnly) return 0;
  if (q.length >= 2 && allowPrefix && t.startsWith(q)) return q.length >= 4 ? .85 : .6;
  if (q.length < 4) return 0;
  if (t.length >= 4 && t.includes(q)) return .6;
  const d = dist(q, t);
  if (d <= (q.length >= 7 ? 2 : 1)) return d === 1 ? .6 : .5;
  if (t.length > q.length && dist(q, t.slice(0, q.length)) <= 1) return .5;
  return 0;
}
const uniq = a => [...new Set(a)];
function buildIndex() {
  games.forEach(g => {
    const m = g.info;
    const forms = s => { const t = toks(s); return uniq(t.concat(t.map(stem))); };
    const players = [...m.pl].map(c => PL_KW[c] || '').join(' ') + (g.is3d ? ' 3d three dimensional' : ' 2d') + (m.remake ? ' remake clone version like famous' : '');
    const help = String(g.help || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
    g.fields = [
      { w: 10, t: forms(m.name + ' ' + g.oldTitle + ' ' + g.id.replace(/-/g, ' ')) },
      { w: 6, t: forms(m.kw) },
      { w: 5, t: forms(m.genres.map(k => gname(k) + ' ' + GENRE_KW[k]).join(' ')) },
      { w: 4, t: forms(players) },
      { w: 1.5, t: forms(g.blurb || '') },
      { w: 1, t: forms(help) }
    ];
    g.kb = KEYS_RE.test(help);
  });
}
function runSearch(qt, pool, allowPrefix) {
  const scores = new Map(), misses = new Map();
  pool.forEach(g => {
    let total = 0, hit = 0, miss = 0;
    qt.forEach(raw => {
      let best = 0;
      const st = stem(raw);
      g.fields.forEach(f => {
        for (const t of f.t) {
          let s = matchTok(raw, t, false, allowPrefix);
          if (st !== raw) s = Math.max(s, matchTok(st, t, true, false) * .95);
          if (s * f.w > best) best = s * f.w;
        }
      });
      if (best > 0) { total += best; hit++; } else miss++;
    });
    if (hit) { scores.set(g, total); misses.set(g, miss); }
  });
  return { scores, misses };
}
function search(q, pool) {
  const full = norm(q);
  if (!full) return { list: [], partial: false, scores: new Map() };
  const all = full.split(' ').filter(Boolean), key = all.filter(t => !STOP.has(t)), parts = key.length ? key : all;
  const alpha = l => l.slice().sort((x, y) => x.title.localeCompare(y.title, 'en', { sensitivity: 'base' }));
  const nm = g => norm(g.title) + ' | ' + norm(g.info.name);
  const pre = g => norm(g.title).startsWith(full) || norm(g.info.name).startsWith(full);
  const wordAt = g => (' ' + nm(g)).includes(' ' + full);
  const hit = pool.filter(g => parts.every(t => nm(g).includes(t)));
  const list = alpha(hit.filter(pre)).concat(alpha(hit.filter(g => !pre(g) && wordAt(g))), alpha(hit.filter(g => !pre(g) && !wordAt(g))));
  const scores = new Map();
  list.forEach((g, i) => scores.set(g, 1000 - i * .01));
  return { list, partial: false, scores };
}

const state = { q: '', f: new Set(), g: new Set(), p: new Set(), t: new Set(), v: new Set(), c: new Set(), sort: '' };
const FKEYS = ['f', 'g', 'p', 't', 'v', 'c'];
function resetState() { state.q = ''; FKEYS.forEach(k => state[k].clear()); state.sort = ''; }
const activeCount = () => FKEYS.reduce((n, k) => n + state[k].size, 0);
const qText = () => norm(state.q) ? state.q.trim() : '';
const defSort = () => qText() ? 'rel' : 'rec';
const nFilters = () => activeCount() + (state.sort && state.sort !== defSort() ? 1 : 0);
function passes(g) {
  const m = g.info;
  if (state.f.size && !fvHas(g.id)) return false;
  if (state.g.size && !m.genres.some(x => state.g.has(x))) return false;
  if (state.p.size && ![...state.p].some(c => m.pl.includes(c))) return false;
  if (state.t.size && !state.t.has(bucket(m.mins))) return false;
  if (state.v.size && !state.v.has(g.is3d ? '3d' : '2d')) return false;
  if (state.c.size && !state.c.has(g.kb ? 'kb' : 'tp') && !(state.c.has('kb') && g.kb)) return false;
  return true;
}
const POP_NOW = ['rocket-soccer', 'among-us', 'maze-tanks', 'block-roll', 'minesweeper', 'durak', 'last-card', 'bean-royale', 'paper-land', 'slither', 'hole-city', 'slope-3d', 'blockcraft-3d', 'risk'];
const CARD_RE = /\bcards?\b|solitaire|poker|deck|tarot|rummy|blackjack|belote|euchre|cribbage/;
function fam(g) {
  if (g.fam) return g.fam;
  const m = g.info, k = m.genres;
  let f = k[0];
  if (!m.pl.includes('s') && m.pl.includes('o')) f = 'Party';
  else if (k.includes('Board') && CARD_RE.test(m.kw + ' ' + norm(m.name)) && !/mahjong|domino|rummikub|bingo|yahtzee/.test(g.id)) f = 'Cards';
  else if (k[0] === 'Board') f = 'Board';
  return g.fam = f;
}
let MIX = null;
function mixRank(g) {
  if (!MIX) {
    MIX = new Map();
    const head = hmPopIds().map(id => byId.get(id)).filter(Boolean), fams = new Map(), keyed = [];
    games.filter(x => !head.includes(x)).sort((a, b) => a.info.rank - b.info.rank).forEach(x => { const f = fam(x); if (!fams.has(f)) fams.set(f, []); fams.get(f).push(x); });
    fams.forEach(L => L.forEach((x, i) => keyed.push([(i + .5) / L.length, x.info.rank, x])));
    keyed.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const q = head.concat(keyed.map(x => x[2])), out = [];
    while (q.length) {
      const a = out.length ? fam(out[out.length - 1]) : '', b = out.length > 1 ? fam(out[out.length - 2]) : '';
      let i = q.findIndex(x => fam(x) !== a && fam(x) !== b);
      if (i < 0) i = q.findIndex(x => fam(x) !== a);
      out.push(q.splice(Math.max(0, i), 1)[0]);
    }
    out.forEach((x, i) => MIX.set(x.id, i));
  }
  return MIX.has(g.id) ? MIX.get(g.id) : 900 + g.info.rank;
}
function compute() {
  const q = qText();
  let list = games.filter(passes), partial = false, scores = null;
  if (q) ({ list, partial, scores } = search(q, list));
  const sort = state.sort || defSort();
  const byRank = (a, b) => a.info.rank - b.info.rank;
  const cmp = {
    rel: (a, b) => ((scores && scores.get(b)) || 0) - ((scores && scores.get(a)) || 0) || byRank(a, b),
    rec: (a, b) => mixRank(a) - mixRank(b),
    top: (a, b) => hmRate(b) - hmRate(a) || mixRank(a) - mixRank(b),
    az: (a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }),
    new: (a, b) => (NEWEST_RANK.get(a.id) ?? 999) - (NEWEST_RANK.get(b.id) ?? 999) || byRank(a, b),
    played: (a, b) => (S.plays[b.id] || 0) - (S.plays[a.id] || 0) || byRank(a, b),
    short: (a, b) => a.info.mins - b.info.mins || byRank(a, b)
  }[sort] || byRank;
  list = list.slice().sort(cmp);
  return { list, partial, q, sort };
}

const LEGAL_KEYS = ['terms', 'privacy', 'cookies'];
const href = (id, code) => PATH_MODE ? '/' + id + (code ? '/' + code : '') : '#/' + id + (code ? '/' + code : '');
const legalHref = k => (PATH_MODE ? '/' : '#/') + k;
function stateQuery() {
  const p = new URLSearchParams();
  if (qText()) p.set('q', qText());
  FKEYS.forEach(k => { if (state[k].size) p.set(k, [...state[k]].join(',')); });
  if (state.sort) p.set('s', state.sort);
  const s = p.toString();
  return s ? '?' + s : '';
}
const homeHref = () => (PATH_MODE ? '/' : '#/') + stateQuery();
function parseLocation() {
  let path, query;
  if (PATH_MODE) {
    path = location.pathname.replace(/^\/+|\/+$/g, '');
    query = location.search;
    if (!path && /^#\/[\w-]/.test(location.hash)) { path = location.hash.slice(2); const i = path.indexOf('?'); if (i >= 0) { query = path.slice(i); path = path.slice(0, i); } }
    try { path = decodeURIComponent(path); } catch (e) {}
    path = path.replace(/^([^/]+)/, x => x.toLowerCase());
  } else {
    const h = location.hash.replace(/^#\/?/, '');
    const i = h.indexOf('?');
    path = (i < 0 ? h : h.slice(0, i)).replace(/\/+$/, '');
    if (!/\/[A-Za-z0-9]{4}$/.test(path)) path = path.toLowerCase();
    query = i < 0 ? '' : h.slice(i);
  }
  if (LEGAL_KEYS.includes(path)) return { legal: path };
  if (path === 'admin') return { admin: true };
  const m = /^([\w-]+)(?:\/([A-Za-z0-9]{4}))?$/.exec(path);
  if (m && m[1] !== 'all' && byId.get(m[1])) return { game: byId.get(m[1]), code: m[2] || null };
  const p = new URLSearchParams(query);
  const st = { q: p.get('q') || '', sort: p.get('s') || '' };
  FKEYS.forEach(k => { st[k] = (p.get(k) || '').split(',').filter(Boolean); });
  return { game: null, state: st, toAll: location.hash === '#all' || path === 'all', missing: m && m[1] !== 'all' ? m[1] : null };
}
function applyLocState(st) {
  state.q = st.q; state.sort = SORTS.some(x => x[0] === st.sort) ? st.sort : '';
  FKEYS.forEach(k => { const ok = (FGROUPS.find(x => x.key === k) || { opts: [] }).opts.map(o => o[0]); state[k] = new Set(st[k].filter(v => ok.includes(v))); });
  $('#q').value = state.q;
}
function syncUrl(replace = true) {
  const url = homeHref();
  const same = PATH_MODE ? location.pathname + location.search === url : location.hash === url;
  if (same) return;
  if (PATH_MODE || replace) history[replace ? 'replaceState' : 'pushState'](null, '', url);
  else location.hash = url;
}
function go(url, replace) {
  if (PATH_MODE) { history[replace ? 'replaceState' : 'pushState'](null, '', url); route(replace ? undefined : false); return; }
  if (replace) { history.replaceState(null, '', url); route(); return; }
  if (location.hash === url) route(); else { progNav = true; location.hash = url; }
}

const LZ = { key: null, kp: null, dir: '', root: '', raw: {}, code: {}, packs: [], packOf: {}, pk: {}, done: new Set(), io: null, alt: 0, fail: new Set() };
const BLANK = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 10"/>');
const lzB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const lzUrl = (f, ext) => LZ.root + LZ.dir + f + ext;
function lzGet(f, small) {
  const order = LZ.alt ? ['.json', '.bin'] : ['.bin', '.json'];
  const lim = small ? [12000, 15000, 25000, 40000] : [45000, 60000, 90000, 120000];
  const one = (ext, ms) => {
    const c = window.AbortController ? new AbortController() : null;
    const tm = c ? setTimeout(() => c.abort(), ms) : 0;
    return fetch(lzUrl(f, ext), c ? { signal: c.signal } : undefined).then(r => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return ext === '.json' ? r.json().then(t => { if (typeof t !== 'string') throw new Error('bad mirror'); return lzB64(t).buffer; }) : r.arrayBuffer();
    }).finally(() => clearTimeout(tm));
  };
  let n = 0;
  const step = () => one(order[n % 2], lim[n]).then(buf => { LZ.alt = order[n % 2] === '.json' ? 1 : 0; return buf; }, e => {
    n++;
    if (n >= lim.length) throw e;
    return new Promise(r => setTimeout(r, n < 2 ? 0 : 1200 * n)).then(step);
  });
  return step();
}
function lzFetch(f, small) {
  if (LZ.raw[f]) return LZ.raw[f];
  const get = () => lzGet(f, small);
  const pre = window.__gpPre && window.__gpPre[f];
  if (pre) delete window.__gpPre[f];
  return LZ.raw[f] = (pre ? pre.catch(get) : get()).catch(e => { delete LZ.raw[f]; throw e; });
}
async function lzPlain(buf) {
  if (!LZ.kp) LZ.kp = crypto.subtle.importKey('raw', lzB64(LZ.key), 'AES-GCM', false, ['decrypt']);
  const u = new Uint8Array(buf);
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.subarray(0, 12) }, await LZ.kp, u.subarray(12));
  return new Response(new Blob([pt]).stream().pipeThrough(new DecompressionStream('gzip')));
}
const lzOpen = buf => lzPlain(buf).then(r => r.text());
const lzOpenBuf = buf => lzPlain(buf).then(r => r.arrayBuffer());
function lzRun(f) {
  if (LZ.code[f]) return LZ.code[f];
  const p = LZ.key ? lzFetch(f).then(lzOpen).then(txt => { const s = document.createElement('script'); s.textContent = txt; document.head.append(s); s.remove(); }) : new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = lzUrl(f, '.js'); s.async = true;
    s.onload = () => { s.remove(); res(); };
    s.onerror = () => { s.remove(); rej(new Error('script failed')); };
    document.head.append(s);
  });
  return LZ.code[f] = p.catch(e => { delete LZ.code[f]; delete LZ.raw[f]; throw e; });
}
function need(g) {
  if (g.mount) return Promise.resolve(g);
  return lzRun(g.lazy).then(() => { const r = byId.get(g.id); if (!r || !r.mount) { delete LZ.code[g.lazy]; throw new Error('game did not register'); } return r; });
}
function lzPrefetch(g) {
  if (!g || g.mount || !g.lazy || LZ.code[g.lazy]) return;
  if (LZ.key) lzFetch(g.lazy).catch(() => {});
  else if (!LZ.raw[g.lazy]) LZ.raw[g.lazy] = fetch(lzUrl(g.lazy, '.js')).catch(() => { delete LZ.raw[g.lazy]; });
}
function lazyLanded(old, g) {
  if (old.fields) { g.fields = old.fields; g.kb = old.kb; }
  ['cv', 'cs', 'cvx', 'cvt', 'cc'].forEach(k => { if (old[k] && !g[k]) g[k] = old[k]; });
  const i = games.indexOf(old);
  if (i >= 0) games[i] = g; else games.push(g);
  byId.set(g.id, g);
  if (g.css && g.css.trim()) { const st = document.createElement('style'); st.textContent = g.css; document.head.append(st); }
}
function setImgs(id, u) {
  document.querySelectorAll('img[data-cv="' + id + '"]').forEach(im => { im.removeAttribute('data-cv'); im.src = u; });
}
function lzPack(i) {
  if (LZ.pk[i]) return LZ.pk[i];
  const pk = LZ.packs[i];
  const p = (LZ.key ? lzFetch(pk.f).then(lzOpen) : fetch(lzUrl(pk.f, '.json')).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })).then(t => {
    const d = JSON.parse(t);
    Object.keys(d.c || {}).forEach(id => { if (!Ameplay.covers[id]) Ameplay.covers[id] = d.c[id]; });
    Object.keys(d.s || {}).forEach(id => { if (!Ameplay.shots[id]) Ameplay.shots[id] = d.s[id]; });
    pk.ids.forEach(id => { LZ.done.add(id); const g = byId.get(id); if (g && !g.cv) { coverCache.delete(id); setImgs(id, coverUrl(g)); } });
    delete LZ.raw[pk.f];
  });
  return LZ.pk[i] = p.catch(e => { delete LZ.pk[i]; throw e; });
}
const CV = { url: {}, p: {}, bad: {}, q: [], n: 0 };
let cvVW = window.__gpVW || 0;
addEventListener('resize', () => { cvVW = 0; });
const cvBig = big => { if (big) return true; const w = cvVW || (cvVW = innerWidth), c = w <= 640 ? (w - 44) / 2 : w <= 900 ? (w - 70) / 3 : w <= 1180 ? (w - 250) / 4 : (w - 250) / 5; return c * (devicePixelRatio || 1) > 680; };
const cvFile = (g, big) => g.cs && !cvBig(big) ? g.cs : g.cv;
const cvSlot = im => !!im.closest('.gd-art');
function cvWant(id, hi, big) {
  const g = byId.get(id);
  if (!g || !g.cv || CV.bad[id]) return;
  const f = cvFile(g, big);
  if (CV.url[f] || CV.p[f]) return;
  const at = CV.q.findIndex(x => x[1] === f);
  if (at >= 0) { if (!hi) return; CV.q.splice(at, 1); }
  if (hi) CV.q.unshift([id, f]); else CV.q.push([id, f]);
  cvPump();
}
function cvPump() {
  while (CV.n < 6 && CV.q.length) {
    const [id, f] = CV.q.shift(), g = byId.get(id);
    if (!g || !g.cv || CV.url[f] || CV.p[f] || CV.bad[id]) continue;
    CV.n++;
    CV.p[f] = lzFetch(f, true).then(lzOpenBuf).then(buf => {
      delete LZ.raw[f];
      const u = URL.createObjectURL(new Blob([buf], { type: f === g.cv ? g.cvt || 'image/webp' : 'image/webp' }));
      CV.url[f] = u; coverCache.delete(id);
      document.querySelectorAll('img[data-cv="' + id + '"]').forEach(im => { if (f === g.cv || cvFile(g, cvSlot(im)) === f) { im.removeAttribute('data-cv'); im.src = u; } });
    }, e => {
      CV.bad[id] = 1; coverCache.delete(id); lzFailed(id);
    }).finally(() => { delete CV.p[f]; CV.n--; cvPump(); });
  }
}
function lzFailed(id) {
  const g = byId.get(id);
  if (!g) return;
  LZ.fail.add(id);
  document.querySelectorAll('img[data-cv="' + id + '"]').forEach(im => { im.removeAttribute('data-cv'); im.dataset.cvf = id; im.src = coverUrl(g); });
}
function lzRetry() {
  if (!LZ.fail.size) return;
  const ids = [...LZ.fail];
  LZ.fail.clear();
  ids.forEach(id => { delete CV.bad[id]; LZ.done.delete(id); coverCache.delete(id); document.querySelectorAll('img[data-cvf="' + id + '"]').forEach(im => { im.removeAttribute('data-cvf'); im.dataset.cv = id; im.classList.add('rq'); lzCover(id, false, cvSlot(im)); }); lzCover(id, false); });
}
window.addEventListener('online', () => setTimeout(lzRetry, 800));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && LZ.fail.size && navigator.onLine !== false) setTimeout(lzRetry, 400); });
const lzCover = (id, hi, big) => { const g = byId.get(id); if (g && g.cv) { cvWant(id, hi, big); return; } const i = LZ.packOf[id]; if (i != null && !LZ.done.has(id)) lzPack(i).catch(() => { LZ.packs[i].ids.forEach(x => { if (!Ameplay.covers[x] && !Ameplay.shots[x]) { LZ.done.add(x); coverCache.delete(x); lzFailed(x); } }); }); };
const lzHold = () => SB.on && !SB.user && !SB.guest && !SB.rt && !sbHasSession();
function lzScan(now) {
  const imgs = document.querySelectorAll('img[data-cv]');
  if (!imgs.length) return;
  if (lzHold()) { LZ.held = true; return; }
  const wait = now === true ? null : pend;
  if (wait) need(wait).then(() => lzScan(true), () => lzScan(true));
  if (!LZ.io && window.IntersectionObserver) LZ.io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { LZ.io.unobserve(e.target); if (e.target.dataset.cv) { e.target.classList.add('rq'); lzCover(e.target.dataset.cv, false, cvSlot(e.target)); } } }), { rootMargin: '500px 0px' });
  imgs.forEach(im => { if (im.closest('#pThumb, .g-wait')) { im.classList.add('rq'); lzCover(im.dataset.cv, true); } else if (wait) return; else if (!LZ.io || im.closest('.rail') || im.getAttribute('fetchpriority') === 'high') { im.classList.add('rq'); lzCover(im.dataset.cv, false, cvSlot(im)); } else LZ.io.observe(im); });
}
const lzResume = () => { if (LZ.held && !lzHold()) { LZ.held = false; lzScan(); } };
function lzIdle(now) {
  if (now !== true && pend) { need(pend).then(() => lzIdle(true), () => lzIdle(true)); return; }
  const later = fn => window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 3000 }) : setTimeout(fn, 800);
  const rest = LZ.packs.map((p, i) => i).filter(i => !LZ.pk[i]);
  if (rest.length && rest.length <= 6) later(function step() { const i = rest.shift(); if (i == null) return; (LZ.pk[i] || lzPack(i)).then(() => later(step), () => {}); });
  let budget = 600000;
  S.recent.slice(0, 2).map(id => byId.get(id)).forEach(g => { if (g && !g.mount && g.lazy && (g.size || 0) <= budget) { budget -= g.size || 0; later(() => lzPrefetch(g)); } });
}
Ameplay.legalSet = o => { if (o && typeof o === 'object') Object.assign(LEGAL, o); };
const LEGAL_T = { terms: 'Terms of Service', privacy: 'Privacy Policy', cookies: 'Cookie Policy' };
let legalN = 0;
function legalNeed(k) {
  if (LEGAL[k]) return Promise.resolve();
  if (!LZ.legal) return Promise.reject(new Error('legal text missing'));
  return lzRun(LZ.legal).then(() => { if (!LEGAL[k]) { delete LZ.code[LZ.legal]; throw new Error('legal text missing'); } });
}
Ameplay.lazy = d => {
  LZ.legal = typeof d.legal === 'string' ? d.legal : null;
  LZ.staff = typeof d.staff === 'string' ? d.staff : null;
  LZ.calls = typeof d.calls === 'string' ? d.calls : null;
  LZ.chat = typeof d.chat === 'string' ? d.chat : null;
  LZ.recap = typeof d.recap === 'string' ? d.recap : null;
  LZ.key = typeof d.k === 'string' && d.k.length > 20 ? d.k : null;
  LZ.dir = d.dir || '';
  LZ.root = PATH_MODE ? location.origin + '/' : new URL('.', location.href).href;
  (d.packs || []).forEach((p, i) => { LZ.packs.push(p); p.ids.forEach(id => { LZ.packOf[id] = i; }); });
  LZ.langs = d.langs && typeof d.langs === 'object' ? d.langs : {};
  (d.games || []).forEach(g => Ameplay.register(g));
};
Ameplay.i18nRows = l => {
  const f = LZ.langs && LZ.langs[l];
  if (typeof f !== 'string') return Promise.reject(new Error('no rows for ' + l));
  return (LZ.key ? lzFetch(f).then(lzOpen) : fetch(lzUrl(f, '.json')).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })).finally(() => { delete LZ.raw[f]; });
};

const coverCache = new Map();
function svgCover(g) {
  const c = /^#[0-9a-f]{6}$/i.test(g.cc || TINT[g.id] || '') ? g.cc || TINT[g.id] : '#6c5ce7', art = Ameplay.covers[g.id], name = esc(g.title || ''), fs = name.length > 15 ? 50 : 56;
  let tile;
  if (art) tile = art.replace('<svg', '<svg x="270" y="32" width="420" height="420" preserveAspectRatio="xMidYMid slice"');
  else if (g.icon) tile = `<rect x="270" y="32" width="420" height="420" fill="url(#gpt)"/><g style="color:#fff">${g.icon.replace('<svg', '<svg x="375" y="137" width="210" height="210"')}</g>`;
  else tile = `<rect x="270" y="32" width="420" height="420" fill="url(#gpt)"/><text x="480" y="318" text-anchor="middle" font-family="Montserrat,'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif" font-weight="800" font-size="220" fill="#fff">${esc((g.title || '?').trim()[0].toUpperCase())}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 600"><defs><radialGradient id="gpv" cx=".5" cy=".42" r=".75"><stop offset=".4" stop-opacity="0"/><stop offset="1" stop-opacity=".5"/></radialGradient><linearGradient id="gpt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient><clipPath id="gpk"><rect x="270" y="32" width="420" height="420" rx="96"/></clipPath></defs><rect width="960" height="600" fill="${c}"/><rect width="960" height="600" opacity=".42"/><rect width="960" height="600" fill="url(#gpv)"/><rect x="270" y="46" width="420" height="420" rx="96" opacity=".3"/><rect x="270" y="32" width="420" height="420" rx="96" fill="${c}"/><g clip-path="url(#gpk)">${tile}</g><rect x="270.5" y="32.5" width="419" height="419" rx="96" fill="none" stroke="#fff" stroke-opacity=".1"/><text x="480" y="${470 + fs * .92}" text-anchor="middle" font-family="Montserrat,'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif" font-weight="800" font-size="${fs}" letter-spacing=".5" fill="#fff" stroke="#000" stroke-opacity=".28" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${name}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
function coverUrl(g, big) {
  if (g.cv && !CV.bad[g.id]) {
    const f = cvFile(g, big);
    if (!LZ.key) return f === g.cv ? lzUrl(f, '.' + (g.cvx || 'webp')) : lzUrl(f, '.webp');
    return CV.url[f] || CV.url[g.cv] || BLANK;
  }
  if (coverCache.has(g.id)) return coverCache.get(g.id);
  let url;
  if (LZ.packOf[g.id] != null && !LZ.done.has(g.id) && !Ameplay.shots[g.id] && !Ameplay.covers[g.id]) return BLANK;
  const shot = Ameplay.shots[g.id];
  if (shot) {
    try {
      const bin = atob(shot.slice(shot.indexOf(',') + 1)), bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      url = URL.createObjectURL(new Blob([bytes], { type: shot.slice(5, shot.indexOf(';')) }));
    } catch (e) { url = shot; }
  } else url = svgCover(g);
  coverCache.set(g.id, url);
  return url;
}
const thumbsOn = () => S.prefs.thumbs !== false;
const tint = g => g.cc || TINT[g.id] || 'var(--ph1)';
const CVL = new Set();
const img = (g, pri, big) => { if (!thumbsOn()) return ''; const u = coverUrl(g, big), seen = u !== BLANK && CVL.has(u); return `<img src="${u}"${u === BLANK ? ` data-cv="${g.id}"` : seen ? ' class="ld"' : ''} alt="" width="16" height="10"${seen ? ' decoding="sync"' : (pri ? ' fetchpriority="high"' : ' loading="lazy"') + ' decoding="async"'} draggable="false">`; };
let sel = null;
const card = (g, src, i) => `<a class="card${sel === g.id && src === 'grid' ? ' sel' : ''}${sfOff(g.id) ? ' off' : ''}" href="${href(g.id)}" data-id="${g.id}" data-src="${src}" style="--c:${tint(g)};--i:${i || 0}"><div class="art">${img(g, i != null && i < 10)}${sfOff(g.id) ? '<span class="offb">Temporarily unavailable</span>' : ''}</div>${fvBtn(g.id)}<div class="name">${esc(g.title)}</div></a>`;
const srow = g => `<a class="srow${sel === g.id ? ' sel' : ''}" href="${href(g.id)}" data-id="${g.id}" data-src="side" ><span class="n">${esc(g.title)}</span></a>`;
function paintCards(box, list, src) {
  const pool = box._pool || (box._pool = new Map()), tmp = document.createElement('div'), th = thumbsOn();
  const fits = (el, g) => {
    if (el.classList.contains('off') !== sfOff(g.id) || el.getAttribute('href') !== href(g.id)) return false;
    const im = el.querySelector('.art img'), fb = el.querySelector('[data-fav]');
    if (!!im !== th) return false;
    return el.parentNode === box || (!(im && (im.dataset.cv || im.dataset.cvf)) && (!fb || fb.getAttribute('aria-pressed') === String(fvHas(g.id))));
  };
  const out = list.map((g, i) => {
    let el = pool.get(g.id);
    if (el && fits(el, g)) { el.style.setProperty('--i', i); el.classList.toggle('sel', src === 'grid' && sel === g.id); }
    else { tmp.innerHTML = card(g, src, i); el = tmp.firstChild; pool.set(g.id, el); }
    return el;
  });
  let ref = box.firstChild;
  out.forEach(el => { if (el === ref) ref = ref.nextSibling; else box.insertBefore(el, ref); });
  while (ref) { const n = ref.nextSibling; ref.remove(); ref = n; }
}
const filterHref = q => (PATH_MODE ? '/' : '#/') + '?' + q;
const SHELVES = [
  ['pop', 'Popular now', null, ''],
  ['online', 'Play online with friends', g => onlineMax(g.info.pl) > 0, 'p=o'],
  ['action', 'Action', g => g.info.genres.includes('Action'), 'g=Action'],
  ['cards', 'Card games', g => fam(g) === 'Cards', 'g=Board'],
  ['board', 'Board games', g => fam(g) === 'Board', 'g=Board'],
  ['puzzle', 'Puzzle', g => g.info.genres.includes('Puzzle'), 'g=Puzzle'],
  ['arcade', 'Arcade', g => g.info.genres.includes('Arcade'), 'g=Arcade'],
  ['racing', 'Racing', g => g.info.genres.includes('Racing'), 'g=Racing'],
  ['3d', '3D games', g => g.is3d, 'v=3d'],
  ['sports', 'Sports', g => g.info.genres.includes('Sports'), 'g=Sports']
];
const SH = { done: false };
const ARR = d => `<svg viewBox="0 0 24 24"><path d="${d ? 'M9 6l6 6-6 6' : 'M15 6l-6 6 6 6'}"/></svg>`;
function shelfList(k, seen) {
  const sh = SHELVES.find(x => x[0] === k), w = g => mixRank(g) + (seen && seen.get(g.id) || 0) * 40;
  if (!sh[2]) return hmPopIds().map(id => byId.get(id)).filter(Boolean).concat(games.slice().sort((a, b) => mixRank(a) - mixRank(b))).filter((g, i, a) => a.indexOf(g) === i).slice(0, 18);
  return games.filter(sh[2]).sort((a, b) => w(a) - w(b));
}
const HOME_X = false;
function renderShelves() {
  SH.done = true;
  const seen = new Map(), saw = (g, n) => seen.set(g.id, (seen.get(g.id) || 0) + n);
  recentList().forEach(g => saw(g, 1));
  FV.ids.forEach(id => { const g = byId.get(id); if (g) saw(g, 1); });
  const rows = SHELVES.map(([k, name, , q]) => {
    const all = shelfList(k, seen), L = all.slice(0, 18);
    L.slice(0, 6).forEach(g => saw(g, 1));
    if (L.length < 4) return '';
    const more = q ? `<a class="sh-all" href="${filterHref(q)}"${q.startsWith('g=') ? ` data-genre="${q.slice(2)}"` : ''} data-shall="${k}">See all <span>${all.length}</span></a>` : '';
    return `<section class="shelf" id="sh-${k}" data-shelf="${k}"><div class="row-head"><h2>${esc(name)}</h2>${more}<span class="sh-nav"><button class="icon" type="button" data-shnav="-1" aria-label="Scroll left">${ARR(0)}</button><button class="icon" type="button" data-shnav="1" aria-label="Scroll right">${ARR(1)}</button></span></div><div class="shelf-row">${L.map(g => card(g, 'shelf')).join('')}</div></section>`;
  }).join('');
  $('#shelves').innerHTML = rows;
  $('#jump').innerHTML = SHELVES.filter(([k]) => $('#sh-' + k)).map(([k, name]) => `<button class="chip" type="button" data-jump="sh-${k}">${esc(name)}</button>`).join('') + '<button class="chip" type="button" data-jump="all">All games</button>';
}
function gotdPick() {
  const pool = games.filter(g => (g.info.remake || g.info.hot) && !sfOff(g.id)).sort((a, b) => a.info.rank - b.info.rank);
  if (!pool.length) return null;
  const d = new Date(), n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  return pool[(n * 7919) % pool.length];
}
function renderGotd() {
  const g = gotdPick(), el = $('#gotd');
  if (!g) { el.innerHTML = ''; return; }
  const b = S.best[g.id], day = new Date().toLocaleDateString(window.gpI18n ? gpI18n.lang : 'en', { day: 'numeric', month: 'long' });
  el.innerHTML = `<a class="gd-card" href="${href(g.id)}" data-id="${g.id}" data-src="gotd" style="--c:${tint(g)}"><div class="gd-art card"><div class="art">${img(g, true, true)}</div></div><div class="gd-txt"><span class="gd-k"><span>Game of the day</span> · <span translate="no">${esc(day)}</span></span><h2 translate="no">${esc(g.title)}</h2><p translate="no">${esc(g.blurb || '')}</p><div class="gd-row"><span class="cta gd-go">Play now</span>${b != null ? `<span class="gd-best">Your best: <b translate="no">${esc(fmt(g, b))}</b></span>` : `<span class="gd-best">${esc(gname(g.info.genres[0]))} · ${esc(playersText(g.info.pl))}</span>`}</div></div></a>`;
}
const genreBadge = k => `<a class="badge" href="${filterHref('g=' + k)}" data-genre="${k}">${esc(gname(k))}</a>`;
function infoMe(g) {
  const L = [['Best', S.best[g.id] != null ? fmt(g, S.best[g.id]) : '—'], ['Played', String(S.plays[g.id] || 0)], ['Time played', S.time[g.id] >= 1 ? fmtDur(S.time[g.id]) : '—'], ['Last played', ago(S.last[g.id])]];
  return L.map(([k, v]) => `<div class="tile"><small>${k}</small><b>${esc(v)}</b></div>`).join('');
}
function renderInfo(g) {
  const m = g.info;
  const tags = m.genres.map(genreBadge).join('') + (g.is3d ? `<a class="badge" href="${filterHref('v=3d')}">3D</a>` : '');
  $('#ginfo').innerHTML = `<dl class="gi-facts"><div><dt>Genre</dt><dd class="badges">${tags}</dd></div><div><dt>Players</dt><dd>${esc(playersText(m.pl))}</dd></div><div><dt>Length</dt><dd>About ${m.mins} min</dd></div></dl><div class="gi-stats"><h4>Your stats</h4><div class="tiles gi-me" id="gime">${infoMe(g)}</div></div>`;
  hmInfo(g);
}
function infoSync() { const g = view === 'game' && ((cur && cur.g) || pend); const el = $('#gime'); if (g && el) { const h = infoMe(g); if (el.innerHTML !== h) el.innerHTML = h; } }
function related(g) {
  const mine = new Set(g.info.genres);
  const scored = games.filter(x => x.id !== g.id).map(x => {
    const shared = x.info.genres.filter(k => mine.has(k)).length;
    const uni = new Set([...mine, ...x.info.genres]).size;
    let s = shared / uni * 10;
    if (x.is3d === g.is3d) s += 1.2;
    if (x.info.pl === g.info.pl) s += 1.2;
    if (bucket(x.info.mins) === bucket(g.info.mins)) s += .8;
    if (x.info.remake && g.info.remake) s += .5;
    const kw = new Set(toks(g.info.kw)), ov = toks(x.info.kw).filter(w => kw.has(w) && w.length > 3).length;
    s += Math.min(ov, 4) * .5;
    return [s - x.info.rank / 400, x];
  });
  return scored.sort((a, b) => b[0] - a[0]).map(x => x[1]);
}

const SB = { on: !!(SUPABASE_URL && SUPABASE_ANON_KEY), c: null, p: null, lib: null, user: null, session: null, prof: null, syncing: false, again: false, fail: 0, t: 0, loud: false, mode: 'in', choosing: false, view: 'main' };
(() => { if (!SB.on) return; try { const s = JSON.parse(localStorage.getItem('sb-gameplay-auth') || 'null'); if (s && s.user && typeof s.user.id === 'string' && s.refresh_token && !/[?&]gpauth=/.test(location.search)) { SB.user = s.user; SB.session = s; SB.opt = true; } } catch (e) {} })();
const AN_KEY = 'gameplay:analytics', CK_KEY = 'gameplay:consent', AN_MAX = 2000;
const rid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
let consent = null;
try { consent = JSON.parse(localStorage.getItem(CK_KEY) || sessionStorage.getItem(CK_KEY)); } catch (e) {}
if (!consent || typeof consent !== 'object' || consent.v !== 2 || !(Date.now() - (+consent.at || 0) < 395 * 864e5)) consent = null;
const anOk = () => !!(consent && consent.analytics);
const ckStore = () => consent && consent.level === 'session' ? sessionStorage : localStorage;
let anQ = [];
try { anQ = JSON.parse(ckStore().getItem(AN_KEY)) || []; } catch (e) {}
if (!Array.isArray(anQ)) anQ = [];
if (!anOk()) anQ = [];
let anHold = [], anT = 0, anErr = 0, anBusy = false, anFly = null;
const SID = (() => { try { const o = JSON.parse(sessionStorage.getItem('gameplay:sid')); if (o && o.id && Date.now() - o.t < 30 * 60e3) return o.id; } catch (e) {} return rid(); })();
const T0 = Date.now();
function anSave() { try { if (anOk()) ckStore().setItem(AN_KEY, JSON.stringify(anQ)); } catch (e) { anQ.splice(0, Math.ceil(anQ.length / 4)); } }
function anClean(p) {
  const o = {};
  Object.keys(p).slice(0, 64).forEach(k => {
    const v = p[k];
    if (v == null) return;
    if (typeof v === 'number') o[k] = isFinite(v) ? Math.round(v * 100) / 100 : null;
    else if (typeof v === 'boolean') o[k] = v;
    else if (typeof v === 'string') o[k] = v.slice(0, 160);
    else if (Array.isArray(v)) o[k] = v.slice(0, 40).map(x => typeof x === 'number' ? (isFinite(x) ? Math.round(x * 100) / 100 : null) : typeof x === 'boolean' ? x : String(x).slice(0, 80));
  });
  return o;
}
function track(e, p) {
  if (typeof e !== 'string' || !e) return;
  DIAG.ev('track', { e, p });
  const ev = { e: e.slice(0, 40), t: Date.now(), s: SID };
  if (SB.user) { ev.u = SB.user.id; if (e === 'game_play' || e === 'game_time' || e === 'record') syNudge(); }
  if (p && typeof p === 'object') { ev.p = anClean(p); trTag(e, ev.p); }
  if (!consent) { if (anHold.length < 400) anHold.push(ev); return; }
  if (!anOk()) return;
  try { sessionStorage.setItem('gameplay:sid', JSON.stringify({ id: SID, t: Date.now() })); } catch (x) {}
  anQ.push(ev);
  if (anQ.length > AN_MAX) anQ.splice(0, anQ.length - AN_MAX);
  clearTimeout(anT); anT = setTimeout(anSave, 500);
}
function anLast() {
  const out = [];
  let n = 0;
  for (let i = anQ.length - 1; i >= 0 && out.length < 120; i--) {
    const x = anQ[i];
    if (anFly && anFly.has(x)) continue;
    n += JSON.stringify(x).length + 160;
    if (n > 24000) break;
    out.unshift(x);
  }
  return out;
}
async function anFlush(last) {
  const A = Ameplay.analytics;
  last = last === true;
  if (!anOk() || (anBusy && !last) || !anQ.length || typeof A.sink !== 'function') return false;
  const batch = last ? anLast() : anQ.slice(0, 250), set = new Set(batch), solo = !anBusy;
  if (!batch.length) return false;
  if (solo) { anBusy = true; anFly = set; }
  try { await A.sink(batch.map(x => Object.assign({}, x))); anQ = anQ.filter(x => !set.has(x)); anSave(); return true; }
  catch (e) { return false; }
  finally { if (solo) { anBusy = false; anFly = null; } }
}
function device() {
  const ua = navigator.userAgent || '', coarse = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  const w = screen.width || innerWidth, h = screen.height || innerHeight, small = Math.min(w, h);
  const type = /iPad|Tablet/i.test(ua) || (coarse && small >= 600) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'tablet' : coarse || /Mobi|Android|iPhone/i.test(ua) ? 'phone' : 'desktop';
  const os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iOS' : /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'other';
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /SamsungBrowser/.test(ua) ? 'Samsung' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'other';
  return { type, os, browser, touch: coarse, sw: w, sh: h, vw: innerWidth, vh: innerHeight, dpr: Math.round((devicePixelRatio || 1) * 100) / 100, lang: (navigator.language || '').slice(0, 12), standalone: !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches) };
}
function anReport() {
  const ev = anQ.slice(), by = {}, gm = {}, searches = {}, filters = {}, errors = [], parties = [], sessions = new Set(), dev = {};
  const G = id => gm[id] || (gm[id] = { game: id, clicks: 0, opens: 0, launches: 0, plays: 0, seconds: 0 });
  ev.forEach(x => {
    by[x.e] = (by[x.e] || 0) + 1; sessions.add(x.s);
    const p = x.p || {};
    if (x.e === 'tile_click' && p.game) G(p.game).clicks++;
    if (x.e === 'game_open' && p.game) G(p.game).opens++;
    if (x.e === 'game_launch' && p.game) G(p.game).launches++;
    if (x.e === 'game_play' && p.game) G(p.game).plays++;
    if (x.e === 'game_time' && p.game) G(p.game).seconds += p.sec || 0;
    if (x.e === 'search' && p.q) searches[p.q] = (searches[p.q] || 0) + 1;
    if (x.e === 'filter') { const k = p.k + ':' + p.v; filters[k] = (filters[k] || 0) + (p.on ? 1 : 0); }
    if (x.e === 'error') errors.push(p);
    if (x.e === 'online_party') parties.push(p);
    if (x.e === 'session' && p.type) dev[p.type] = (dev[p.type] || 0) + 1;
  });
  const out = { consent: consent ? (anOk() ? 'accepted' : 'rejected') : 'not chosen', queued: ev.length, held: anHold.length, sessions: sessions.size, events: by, games: Object.values(gm).sort((a, b) => b.seconds - a.seconds || b.opens - a.opens), searches, filters, devices: dev, parties, errors };
  try {
    console.group('gameplay analytics');
    console.log('consent:', out.consent, '| queued events:', out.queued, '| sessions:', out.sessions, '| sink:', typeof Ameplay.analytics.sink === 'function' ? 'set' : 'none');
    console.table(by);
    if (out.games.length) console.table(out.games);
    if (Object.keys(searches).length) console.table(searches);
    if (Object.keys(filters).length) console.table(filters);
    if (Object.keys(dev).length) console.table(dev);
    if (parties.length) console.table(parties);
    if (errors.length) console.table(errors);
    console.groupEnd();
  } catch (e) {}
  return out;
}
Ameplay.analytics = {
  sink: null,
  track,
  flush: () => anFlush(),
  report: anReport,
  events: () => anQ.map(x => Object.assign({}, x)),
  clear() { anQ = []; anHold = []; try { localStorage.removeItem(AN_KEY); } catch (e) {} },
  get consent() { return consent ? { analytics: anOk(), at: consent.at } : null; },
  get session() { return SID; }
};
function setConsent(an, lv) {
  consent = { v: 2, analytics: !!an, level: lv || (an ? 'all' : 'essential'), terms: true, at: Date.now() };
  try { [localStorage, sessionStorage].forEach(st => { st.removeItem(CK_KEY); st.removeItem(AN_KEY); }); if (lv === 'session') { localStorage.removeItem(VIDK); localStorage.removeItem('gameplay:gpu'); } ckStore().setItem(CK_KEY, JSON.stringify(consent)); } catch (e) {}
  if (an) { anQ = anQ.concat(anHold); anHold = []; track('consent', { analytics: true, level: consent.level }); anSave(); setTimeout(trEnv, 500); }
  else { anQ = []; anHold = []; try { if (SB.on) localStorage.removeItem(VIDK); localStorage.removeItem('gameplay:gpu'); ['gameplay:sid', 'gameplay:env', 'gameplay:geo', 'gameplay:hz'].forEach(k => sessionStorage.removeItem(k)); } catch (e) {} }
  $('#ckbar').hidden = true;
  document.documentElement.classList.remove('ck-open');
  syncSwitches();
  sfLock();
}
const TT = { g: null, since: 0, acc: 0 };
const ttRunning = () => !!(cur && !PAUSE.on && document.visibilityState !== 'hidden' && !(typeof trIdle === 'function' && trIdle()));
const dayKey = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
function ttAccrue() {
  const now = performance.now();
  if (TT.g && TT.since) TT.acc += Math.min(600, (now - TT.since) / 1000);
  TT.since = TT.g && ttRunning() ? now : 0;
}
function ttCommit(final) {
  ttAccrue();
  const id = TT.g, sec = TT.acc;
  if (!id) return;
  if (sec < .5) { if (final && TT.sec >= 1) { track('game_time', Object.assign({ game: id, sec: Math.round(TT.sec) }, trPerf(id))); TT.sec = 0; } return; }
  TT.acc = 0;
  S.time[id] = (S.time[id] || 0) + sec;
  const k = dayKey(), d = S.daily[k] || (S.daily[k] = { s: 0, p: 0 });
  d.s += sec;
  const keys = Object.keys(S.daily).sort();
  while (keys.length > 400) delete S.daily[keys.shift()];
  save();
  TT.sec = (TT.sec || 0) + sec;
  if (final && TT.sec >= 1) { track('game_time', Object.assign({ game: id, sec: Math.round(TT.sec) }, trPerf(id))); TT.sec = 0; }
}
function ttSync() {
  const id = cur ? cur.g.id : null;
  if (id !== TT.g) { ttCommit(true); TT.g = id; TT.acc = 0; TT.sec = 0; TT.since = 0; }
  ttAccrue();
}
let clickSrc = null, searchT = 0, errN = 0;

function start(g) {
  frame.textContent = '';
  const root = document.createElement('div');
  root.className = 'g-root gm-' + g.id;
  frame.append(root);
  $('#pScore').textContent = '—'; $('#pScoreK').textContent = g.info.stat || 'Score'; setBest(g);
  setPause(false);
  const ctl = makeApi(g, root);
  cur = { g, api: ctl.api, kill: ctl.kill, counted: cur ? cur.counted : false };
  DIAG.game(g.id);
  trStart(g, ctl);
  ttSync();
  const mark = e => {
    if (!cur || cur.g !== g || cur.counted) return;
    if (e && e.type === 'keydown' && (isField(e.target) || (e.target.closest && !e.target.closest('.g-root') && e.target.closest('.top, .side, .modal, .menu, .ckbar')))) return;
    markPlayed(g);
  };
  ctl.api.on(frame, 'pointerdown', mark, true);
  ctl.api.on(window, 'keydown', mark, true);
  const fail = e => { console.error('[gameplay]', g.id, e); track('error', { game: g.id, where: 'mount', msg: String(e && e.message || e) }); if (ctl.api.alive) root.innerHTML = '<p class="g-muted" data-i18n>This game hit an error and could not start.</p>'; };
  const hook = r => {
    if (!r || typeof r.destroy !== 'function') return;
    if (ctl.api.alive) ctl.add(() => r.destroy());
    else { try { r.destroy(); } catch (e) {} }
  };
  try {
    const inst = g.mount(root, ctl.api);
    if (inst && typeof inst.then === 'function') inst.then(hook, fail); else hook(inst);
  } catch (e) { fail(e); }
  frame.focus({ preventScroll: true });
  [60, 400, 1200, 2800].forEach(ms => setTimeout(queueFit, ms));
}
function markPlayed(g) {
  if (!cur || cur.g !== g || cur.counted) return;
  cur.counted = true;
  S.plays[g.id] = (S.plays[g.id] || 0) + 1;
  S.last[g.id] = Date.now();
  S.recent = [g.id, ...S.recent.filter(id => id !== g.id)].slice(0, 8);
  const k = dayKey(), d = S.daily[k] || (S.daily[k] = { s: 0, p: 0 });
  d.p++;
  save();
  infoSync();
  track('game_play', { game: g.id, n: S.plays[g.id] });
}
let pauseEl = null;
function setPause(on) {
  if (PAUSE.on === on && (on ? pauseEl : !pauseEl)) return;
  PAUSE.on = on;
  ttSync();
  if (pauseEl) { const p = pauseEl; pauseEl = null; p.classList.remove('show'); p.style.pointerEvents = 'none'; setTimeout(() => p.remove(), 300); }
  if (!on) { pauseBtn(); frame.focus({ preventScroll: true }); return; }
  dispatchEvent(new Event('blur'));
  const el = document.createElement('div');
  el.className = 'g-overlay g-pause';
  el.innerHTML = '<div class="g-ov-card"><h3 class="g-ov-title">Paused</h3><div class="g-ov-btns"><button class="g-btn" data-p="r">Resume</button><button class="g-btn ghost" data-p="s">Restart</button><button class="g-btn ghost" data-p="h">How to play</button><button class="g-btn ghost" data-p="x">All games</button></div></div>';
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    sfx('tap');
    if (b.dataset.p === 'r') setPause(false);
    else if (b.dataset.p === 's') { setPause(false); restartCurrent(); }
    else if (b.dataset.p === 'h') { e.stopPropagation(); setOpen('mkeys'); }
    else { setPause(false); const a = document.querySelector('.am-back'); if (a) a.click(); }
  });
  frame.append(el); void el.offsetWidth; el.classList.add('show');
  pauseEl = el;
  pauseBtn();
}
function pauseBtn() {
  const b = $('#pPause');
  if (!b) return;
  const on = PAUSE.on && !!pauseEl;
  b.setAttribute('aria-label', on ? 'Resume game' : 'Pause game'); b.title = on ? 'Resume' : 'Pause';
  b.innerHTML = on ? '<svg viewBox="0 0 24 24"><path d="M7 5v14l12-7z"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>';
}
const canPause = () => !!(cur && !cur.g.ownPause && !(cur.api && cur.api.online));
const escOwn = () => { const f = cur && cur.api && cur.api.escOwn; try { return !!(typeof f === 'function' ? f() : f); } catch (e) { return false; } };
function restartCurrent() {
  if (!cur) return;
  const g = cur.g;
  if (TR.g) TR.g.why = 'restart';
  cur.kill();
  frame.classList.remove('swap'); void frame.offsetWidth; frame.classList.add('swap');
  start(g);
}
const canon = $('#canon'), metaDesc = $('#metaDesc');
function setHead(title, desc, path) {
  document.title = title;
  if (metaDesc) metaDesc.setAttribute('content', desc);
  document.querySelectorAll('meta[property="og:title"],meta[name="twitter:title"]').forEach(m => m.setAttribute('content', title));
  document.querySelectorAll('meta[property="og:description"],meta[name="twitter:description"]').forEach(m => m.setAttribute('content', desc));
  if (canon && /^https?:/.test(location.protocol) && PATH_MODE) { canon.setAttribute('href', location.origin + path); document.querySelectorAll('meta[property="og:url"]').forEach(m => m.setAttribute('content', location.origin + path)); }
}
let pend = null;
function waitStart(g) {
  pend = g;
  frame.textContent = '';
  $('#pScore').textContent = '—'; setBest(g);
  const t0 = performance.now();
  const box = document.createElement('div');
  box.className = 'g-wait';
  box.style.setProperty('--gw', (g.width || 880) + 'px');
  box.setAttribute('role', 'status');
  box.innerHTML = `<div class="g-wait-in"><span class="g-wait-art" style="--c:${tint(g)}">${img(g, true)}</span><b translate="no">${esc(g.title)}</b><span class="g-wait-t">Loading…</span><i class="g-wait-bar"></i></div>`;
  frame.append(box);
  Promise.all([need(g), syPull(g.id)]).then(([r]) => {
    if (pend !== g) return;
    pend = null; start(r); markSide();
    track('game_launch', { game: g.id, ms: Math.round(performance.now() - t0), lazy: true });
  }, e => {
    if (pend !== g) return;
    console.warn('[gameplay]', g.id, e);
    track('error', { game: g.id, where: 'load', msg: String(e && e.message || e) });
    box.classList.add('g-wait-err');
    box.textContent = '';
    const el = document.createElement('div');
    el.className = 'g-overlay';
    el.innerHTML = '<div class="g-ov-card"><h3 class="g-ov-title">Couldn’t load the game</h3><p class="g-ov-text">Check your connection and try again.</p><div class="g-ov-btns"><button class="g-btn" data-a="1">Retry</button></div></div>';
    el.addEventListener('click', ev => { if (ev.target.closest('[data-a]') && pend === g) { sfx('tap'); waitStart(g); } });
    box.append(el); void el.offsetWidth; el.classList.add('show');
  });
}
let acT = 0;
function acWarm(soon) {
  if (ac || (acT && soon !== true) || S.muted || (cur && !ov) || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return;
  acT = 1;
  const f = () => { acT = 0; if (!ac && !S.muted && (!cur || ov)) try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} };
  if (soon === true) requestAnimationFrame(() => setTimeout(f, 0));
  else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 300 }); else setTimeout(f, 50);
}
function openGame(g) {
  if (gpBlocked()) return;
  if (cur && cur.g === g) return;
  if (pend && pend.id === g.id) return;
  if (cur) { cur.kill(); cur = null; ttSync(); }
  pend = null;
  acWarm(true);
  track('game_open', { game: g.id, src: clickSrc || 'link' });
  adSeen(g.id);
  rtTrack();
  clickSrc = null;
  setHead('Play ' + g.title + ' free online | gameplay', g.title + ' on gameplay: ' + (g.blurb || '') + ' Free to play in your browser, no download.', '/' + g.id);
  $('#pTitle').textContent = g.title;
  $('#pSub').textContent = gname(g.info.genres[0]) + ' · ' + playersText(g.info.pl);
  $('#pScoreK').textContent = g.info.stat || 'Score';
  $('#pThumb').innerHTML = img(g, true); $('#pThumb').style.setProperty('--c', tint(g));
  fvBar(g);
  gamebox.style.setProperty('--fw', (g.width || 880) + 'px');
  paintCards($('#more'), related(g).slice(0, 10), 'more');
  renderInfo(g);
  showView('game');
  if (!$('#slist').children.length) renderResults();
  scrollTo({ top: 0, behavior: 'instant' });
  gamebox.classList.remove('enter'); void gamebox.offsetWidth; gamebox.classList.add('enter');
  syncTheater();
  if (shortQuery.matches) requestAnimationFrame(toStage);
  SF.og = null;
  if (sfBlocked(g)) sfOffFrame(g); else if (g.mount && !syPullDue(g.id)) { start(g); track('game_launch', { game: g.id, ms: 0, lazy: false }); } else waitStart(g);
  markSide();
  lzScan();
}
function closeGame() {
  const was = !!(cur || pend || SF.og);
  pend = null; SF.og = null;
  if (!was) return;
  setPause(false);
  if (cur) { cur.kill(); cur = null; }
  DIAG.game(null);
  ttSync();
  if (gamebox.classList.contains('fs')) fsExit();
  frame.textContent = '';
  $('#stage').style.height = '';
  frame.style.transform = '';
  setHead(BASE_TITLE, BASE_DESC, '/');
  rtTrack();
}

let view = '', homeY = 0;
function showView(v) {
  closeAll();
  document.body.classList.toggle('in-game', v === 'game');
  if (view === v) return false;
  trView(view);
  if (view === 'home') homeY = scrollY;
  view = v;
  ['home', 'game', 'legal', 'admin'].forEach(k => { $('#v' + k[0].toUpperCase() + k.slice(1)).hidden = k !== v; });
  if (v !== 'home' && !$('#slist').children.length) { lastList = compute().list; renderSide(lastList); markSide(); }
  track('view', { v });
  return true;
}

function filterLabel(k, v) {
  const gr = FGROUPS.find(x => x.key === k), o = gr && gr.opts.find(x => x[0] === v);
  return o ? o[1] : v;
}
function renderPanel() {
  const sorts = SORTS.filter(s => s[0] !== 'rel' || state.q.trim());
  const cs = state.sort || defSort();
  $('#fgroups').innerHTML = FGROUPS.map(gr => `<div class="fg"><h4>${gr.name}</h4><div class="chips">${gr.opts.map(o => `<button class="chip" type="button" data-f="${gr.key}" data-v="${o[0]}" aria-pressed="${state[gr.key].has(o[0])}">${esc(o[1])}</button>`).join('')}</div></div>`).join('')
    + `<div class="fg"><h4>Sort by</h4><div class="chips">${sorts.map(s => `<button class="chip" type="button" data-sort="${s[0]}" aria-pressed="${s[0] === cs}">${s[1]}</button>`).join('')}</div></div>`;
}
function fbtnState() {
  const n = nFilters(), fc = $('#fcount');
  fc.hidden = !n; fc.textContent = n;
  $('#fbtn').classList.toggle('on', n > 0 && openK !== 'filters');
}
function recentList() { return S.recent.map(id => byId.get(id)).filter(Boolean).slice(0, 5); }
function renderSide(list) {
  const sl = $('#slist'), sy = sl.firstChild ? sl.scrollTop : 0;
  sl.innerHTML = list.map(srow).join('');
  if (sy) sl.scrollTop = sy;
  $('#scount').textContent = list.length;
  const g = sel && byId.get(sel), p = $('#play');
  p.disabled = !g; p.textContent = g ? 'Play ' + g.title : 'Select a game';
}
let lastList = [];
function renderResults() {
  const { list, partial, q, sort } = compute();
  lastList = list;
  const n = list.length, filt = activeCount() > 0, browse = !(filt || q);
  $('#title').classList.toggle('res', !browse);
  $('#count').textContent = n + (n === 1 ? ' game' : ' games') + (partial ? ', partial matches' : '');
  paintCards($('#grid'), list, 'grid');
  $('#grid').hidden = !n; $('#empty').hidden = n > 0;
  $('#continue').hidden = !browse || !recentList().length;
  $('#favs').hidden = !browse || !FV.ids.some(id => byId.has(id));
  hmToday(browse);
  if (HOME_X && browse && !SH.done) renderShelves();
  $('#shelves').hidden = !HOME_X || !browse; $('#jump').hidden = !HOME_X || !browse || !$('#jump').children.length;
  $('#gotd').hidden = !HOME_X || !browse || !$('#gotd').children.length;
  const chips = [];
  FKEYS.forEach(k => state[k].forEach(v => chips.push(`<button class="chip" type="button" data-x="${k}:${v}" aria-label="Remove ${esc(filterLabel(k, v))}">${esc(filterLabel(k, v))}<span aria-hidden="true">&times;</span></button>`)));
  if (state.sort && state.sort !== defSort()) { const s = SORTS.find(x => x[0] === state.sort); chips.push(`<button class="chip" type="button" data-x="s:" aria-label="Reset sort">${esc(s ? s[1] : state.sort)}<span aria-hidden="true">&times;</span></button>`); }
  $('#active').innerHTML = chips.join(''); $('#active').hidden = !chips.length;
  $('#apply').textContent = 'Show ' + n + (n === 1 ? ' game' : ' games');
  $('#apply').disabled = !n;
  renderPanel(); fbtnState();
  renderSide(list);
  markSide();
  lzScan();
}
function renderHome() {
  const rec = recentList();
  paintCards($('#rail'), rec, 'rail');
  if (HOME_X) renderGotd();
  SH.done = false;
  renderResults();
  fvRail();
}
function renderChrome() {
  $('#q').placeholder = `Search ${games.length} games`;
  document.querySelectorAll('[data-legal]').forEach(a => a.setAttribute('href', legalHref(a.dataset.legal)));
  $('#about').textContent = 'gameplay, ' + games.length + ' games';
}
function markSide() {
  const on = view === 'game' ? (cur ? cur.g.id : pend ? pend.id : null) : sel;
  document.querySelectorAll('#slist .srow').forEach(a => a.classList.toggle('sel', a.dataset.id === on));
  document.querySelectorAll('#grid .card').forEach(a => a.classList.toggle('sel', view === 'home' && a.dataset.id === sel));
}
function select(id, scroll) {
  sel = id;
  const g = byId.get(id), p = $('#play');
  p.disabled = !g; p.textContent = g ? 'Play ' + g.title : 'Select a game';
  markSide();
  if (scroll === 'grid') { const el = document.querySelector('#grid [data-id="' + id + '"]'); if (el) el.scrollIntoView({ block: 'center', behavior: S.prefs.motion ? 'instant' : 'smooth' }); }
}
function toAll(smooth) { requestAnimationFrame(() => $('#all').scrollIntoView({ behavior: smooth ? 'smooth' : 'instant' })); }
function changeState(mut, o = {}) {
  mut();
  if (view !== 'home') { go(homeHref(), false); return; }
  syncUrl(true);
  renderResults();
  if (o.scroll) toAll(true);
}
function toggleFilter(k, v) {
  if (!state[k] || typeof state[k].has !== 'function') return;
  let on = false;
  changeState(() => { if (state[k].has(v)) state[k].delete(v); else { state[k].add(v); on = true; } });
  track('filter', { k, v, on, n: lastList.length });
}

function openLegal(k) {
  closeGame();
  showView('legal');
  const my = ++legalN;
  if (!LEGAL[k]) {
    const t = LEGAL_T[k] || '';
    $('#doc').innerHTML = `<h1>${esc(t)}</h1><p class="upd">${esc(auT('Loading…'))}</p>` + '<i class="sk sk-blk"></i><i class="sk sk-blk2"></i><i class="sk sk-blk"></i>';
    document.querySelectorAll('.ltabs a').forEach(a => a.setAttribute('aria-current', a.dataset.legal === k ? 'page' : 'false'));
    setHead(t + ' | gameplay', t + ' for gameplay.', '/' + k);
    scrollTo({ top: 0, behavior: 'instant' });
    legalNeed(k).then(() => { if (my === legalN && view === 'legal') openLegal(k); }, () => {
      if (my !== legalN || view !== 'legal') return;
      $('#doc').innerHTML = `<h1>${esc(t)}</h1><p class="upd">${esc(auT('Could not load this page. Check your connection and try again.'))}</p><p><button class="btn2 pri" type="button" id="lgretry">${esc(auT('Try again'))}</button></p>`;
      $('#lgretry').addEventListener('click', () => openLegal(k));
    });
    return;
  }
  const d = LEGAL[k];
  $('#doc').innerHTML = `<h1>${d[0]}</h1><p class="upd">${esc(auT('Last updated {d}').replace('{d}', new Date(2026, 10, 12).toLocaleDateString(window.gpI18n ? gpI18n.lang : 'en', { day: 'numeric', month: 'long', year: 'numeric' })))}</p>${d[1]}`;
  document.querySelectorAll('.ltabs a').forEach(a => a.setAttribute('aria-current', a.dataset.legal === k ? 'page' : 'false'));
  setHead(d[0] + ' | gameplay', d[0] + ' for gameplay.', '/' + k);
  scrollTo({ top: 0, behavior: 'instant' });
}

const MENUS = { filters: ['#fpanel', '#fbtn'], friends: ['#fmodal', '#abtn'], profile: ['#pmenu', '#pbtn'], settings: ['#smenu', '#sbtn'], mprofile: ['#prmodal'], mstats: ['#stmodal'], msettings: ['#semodal'], msignout: ['#sgmodal'], cookies: ['#ckmodal'], mauth: ['#aumodal'], msupport: ['#tkmodal'], mkeys: ['#kbmodal'] };
let openK = null;
const FOC = { el: null };
const focusables = box => [...box.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')].filter(x => x.getClientRects().length && !x.closest('[hidden]') && !x.closest('[inert]'));
function focusTrap(e) {
  if (!$('#lgsheet').hidden) return;
  const mm = openK && MENUS[openK];
  if (mm && mm[1] && !/modal/.test(mm[0])) {
    const mb = $(mm[0]), bt = $(mm[1]), a = document.activeElement, L = mb && !mb.hidden ? focusables(mb) : [];
    if (!L.length) return;
    if (!e.shiftKey && a === bt) { e.preventDefault(); L[0].focus(); }
    else if (e.shiftKey && a === L[0]) { e.preventDefault(); bt.focus(); }
    return;
  }
  const box = openK && /modal/.test(MENUS[openK][0]) ? $(MENUS[openK][0]) : null;
  if (!box || box.hidden) return;
  const L = focusables(box);
  if (!L.length) return;
  const a = document.activeElement, i = L.indexOf(a);
  if (e.shiftKey && (i <= 0 || !box.contains(a))) { e.preventDefault(); L[L.length - 1].focus(); }
  else if (!e.shiftKey && (i === L.length - 1 || !box.contains(a))) { e.preventDefault(); L[0].focus(); }
}
const KB_ROWS = [['On the home page', [['/', 'Search games'], ['Enter', 'Open the first result'], ['Esc', 'Clear the search'], ['?', 'Help and shortcuts']]], ['While playing', [['Esc', 'Pause the game or open its menu'], ['Enter Space', 'Resume']]], ['Anywhere', [['Esc', 'Close a window or menu'], ['Tab', 'Move between buttons']]]];
function renderKeys() {
  const g = (cur && cur.g) || pend;
  const help = g ? String(g.help || '').split(/\s+·\s+/).filter(x => x.trim()) : [];
  $('#kbbody').innerHTML = (g ? `<div class="grp kb-game"><h4><span>How to play</span> · <span translate="no">${esc(g.title)}</span></h4><ul class="gi-help" translate="no">${help.map(h => `<li>${h}</li>`).join('')}</ul></div>` : '') + hcKb()
    + (auCoarse() ? [] : KB_ROWS).map(([h, L]) => `<div class="grp"><h4>${h}</h4>${L.map(([k, t]) => `<div class="srw"><div><b>${t}</b></div><span class="keys">${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}</span></div>`).join('')}</div>`).join('')
    + `<div class="grp"><h4>Tips</h4><ul class="kb-tips"><li>Tap the heart on a game to keep it in Favourites.</li><li>Surprise me opens a random game from the list you are looking at.</li><li>Sign in to keep your records and saves on every device.</li></ul></div>`
    + `<div class="addrow end"><button class="btn2" type="button" data-go="msettings" data-pane="controls">All settings</button>${SB.user ? '<button class="btn2 pri" type="button" data-go="msupport">Contact support</button>' : ''}</div>`;
}
const motionOK = () => !S.prefs.motion && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
function vis(el, on) {
  clearTimeout(el._vt);
  if (on) { el.classList.remove('out'); el.hidden = false; return; }
  if (el.hidden) return;
  if (!motionOK()) { el.classList.remove('out'); el.hidden = true; return; }
  el.classList.add('out');
  el._vt = setTimeout(() => { el.hidden = true; el.classList.remove('out'); }, 170);
}
function countUp(box) {
  const els = box ? [...box.querySelectorAll('[data-n]')] : [];
  if (!els.length || !motionOK()) return;
  const f = el => el.dataset.f === 'd' ? fmtDur : el.dataset.f === 'l' ? x => Math.round(x).toLocaleString(adLang()) : el.dataset.f === 'p' ? x => Math.round(x) + '%' : x => String(Math.round(x));
  const t0 = performance.now() + 80, D = 700;
  els.forEach(el => { el.textContent = f(el)(0); });
  const step = t => {
    let more = false;
    els.forEach((el, i) => {
      if (!el.isConnected) return;
      const k = Math.max(0, Math.min(1, (t - t0 - Math.min(i, 8) * 60) / D)), s = f(el)(+el.dataset.n * (1 - Math.pow(1 - k, 3)));
      if (el.textContent !== s) el.textContent = s;
      if (k < 1) more = true;
    });
    if (more) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function setOpen(k) {
  if (auLocked() && (openK === 'mauth' || k !== 'mauth')) { if (openK !== 'mauth') auGate(); return; }
  if (DD.box) ddClose();
  const prevK = openK;
  openK = openK === k ? null : k;
  if (openK && !prevK) FOC.el = document.activeElement;
  if (!openK && prevK) { const el = FOC.el, box = $(MENUS[prevK][0]), a = document.activeElement; FOC.el = null; if (el && el.isConnected && el !== document.body && (!a || a === document.body || (box && box.contains(a)))) el.focus({ preventScroll: true }); }
  Object.keys(MENUS).forEach(m => { const on = m === openK; const el = $(MENUS[m][0]); if (el) vis(el, on); if (MENUS[m][1]) $(MENUS[m][1]).setAttribute('aria-expanded', String(on)); });
  const modal = !!openK && /modal/.test(MENUS[openK][0]);
  const wasModal = document.body.classList.contains('modal-open'), sbw = window.innerWidth - document.documentElement.clientWidth;
  document.body.classList.toggle('modal-open', modal);
  if (modal !== wasModal) document.body.style.paddingRight = modal && sbw > 0 ? (parseFloat(getComputedStyle(document.body).paddingRight) + sbw) + 'px' : '';
  if (openK && (modal || openK === 'filters') && cur && !PAUSE.on && canPause()) setPause(true);
  if (openK) track('ui', { open: openK });
  if (openK === 'mprofile') fillProfile();
  if (openK === 'mstats') renderStats();
  if (openK === 'profile' || openK === 'msettings') renderProfileBits();
  if (openK === 'msettings') seOpen();
  if (openK === 'friends') renderFriends();
  if (openK === 'cookies') { const b = $('#ckan'); b.classList.toggle('on', consent ? anOk() : true); b.setAttribute('aria-checked', String(b.classList.contains('on'))); }
  if (openK === 'filters') renderPanel();
  if (openK === 'mauth') auShow();
  if (openK === 'msupport') adSupport();
  if (openK === 'mkeys') renderKeys();
  if (openK && modal && !/^(mauth|friends)$/.test(openK)) requestAnimationFrame(() => { const box = openK && MENUS[openK] ? $(MENUS[openK][0]) : null; if (!box || box.hidden || box.contains(document.activeElement)) return; const f = box.querySelector('.mh .x, .mh .back') || focusables(box)[0]; if (f) f.focus({ preventScroll: true }); });
  fbtnState();
}
function closeAll() { if (openK) setOpen(openK); }
const SE = { pane: 'account', t: 0 };
function showPane(p) {
  if (!document.querySelector('.pane[data-pane="' + p + '"]') || (p === 'controls' && auCoarse())) p = 'account';
  SE.pane = p;
  $('#seq').value = '';
  dzToggle('', false);
  seFilter();
  const nav = $('#snav');
  nav.querySelectorAll('button').forEach(b => {
    const on = b.dataset.p === p;
    b.setAttribute('aria-current', String(on));
    if (on && openK === 'msettings' && nav.clientWidth && nav.scrollWidth > nav.clientWidth + 2) nav.scrollLeft += b.getBoundingClientRect().left - nav.getBoundingClientRect().left - (nav.clientWidth - b.offsetWidth) / 2;
  });
  const mb = $('#semodal .mb'); if (mb && openK === 'msettings') mb.scrollTop = 0;
}
function seOpen() { ddSync(); requestAnimationFrame(() => { if (openK === 'msettings') showPane(SE.pane); }); }
function seFilter() {
  const toks = norm($('#seq').value).split(' ').filter(Boolean), q = toks.length > 0, hit = t => toks.every(k => t.includes(k));
  $('#setgrid').classList.toggle('finding', q);
  $('#seqx').hidden = !q;
  let n = 0;
  document.querySelectorAll('#semain .pane').forEach(p => {
    if (!q) { p.hidden = p.dataset.pane !== SE.pane; p.querySelectorAll('.se-no').forEach(x => x.classList.remove('se-no')); return; }
    const head = norm(p.querySelector('h2').textContent), off = p.classList.contains('kbonly') && auCoarse();
    let pn = 0;
    p.querySelectorAll('.scard').forEach(c => {
      const h4 = c.querySelector('h4'), ch = head + ' ' + norm(h4 ? h4.textContent : '');
      let cn = 0;
      c.querySelectorAll('.srw, .fld').forEach(r => { const ok = !off && !r.hidden && !c.hidden && hit(ch + ' ' + norm(r.textContent)); r.classList.toggle('se-no', !ok); if (ok) cn++; });
      c.classList.toggle('se-no', !cn);
      pn += cn;
    });
    p.hidden = !pn;
    n += pn;
  });
  $('#senone').hidden = !q || n > 0;
}
function seSaved() {
  const el = $('#sesaved');
  if (openK !== 'msettings') return;
  el.textContent = 'Saved'; el.classList.add('on');
  clearTimeout(SE.t); SE.t = setTimeout(() => el.classList.remove('on'), 1700);
}
function seKeys() {
  $('#sekeys').innerHTML = KB_ROWS.map(([h, L]) => `<div class="scard"><h4>${h}</h4>${L.map(([k, t]) => `<div class="srw"><div><b>${t}</b></div><span class="keys">${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}</span></div>`).join('')}</div>`).join('');
}
function dzToggle(id, on) {
  document.querySelectorAll('.dz-c').forEach(c => {
    const open = on && c.id === id, b = document.querySelector('[data-dz="' + c.id + '"]'), i = c.querySelector('input');
    c.hidden = !open;
    if (b) b.setAttribute('aria-expanded', String(open));
    if (i && i.value) { i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); }
  });
  if (!on || !id) return;
  ['rrnote', 'delnote', 'adelnote'].forEach(k => say(k, ''));
  const c = $('#' + id), f = c.querySelector('input') || c.querySelector('[data-dzx]');
  if (f) f.focus({ preventScroll: true });
  c.scrollIntoView({ block: 'nearest' });
}
const DD = { box: null, i: -1, ty: '', at: 0 };
const ddLabel = (s, o) => s.id === 'langsel' ? o.textContent : o.value;
function ddInit() {
  document.querySelectorAll('.dd').forEach((box, n) => {
    const s = box.querySelector('select'), id = 'ddl' + n, nt = s.id === 'langsel' ? ' translate="no"' : '', lab = box.closest('.srw').querySelector('b');
    lab.id = id + 'b';
    box.insertAdjacentHTML('beforeend', `<button class="dd-btn" type="button" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}" aria-labelledby="${id}b ${id}v"><span class="dd-val" id="${id}v"${nt}></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="dd-list" id="${id}" role="listbox" tabindex="-1" aria-labelledby="${id}b" hidden${nt}>${[...s.options].map((o, i) => `<div class="dd-opt" role="option" id="${id}o${i}" data-i="${i}" aria-selected="false"${o.lang ? ` lang="${o.lang}"` : ''}><span>${esc(ddLabel(s, o))}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></div>`).join('')}</div>`);
  });
  ddSync();
}
function ddSync() {
  document.querySelectorAll('.dd').forEach(box => {
    const s = box.querySelector('select'), v = box.querySelector('.dd-val'), o = s.options[s.selectedIndex], t = o ? ddLabel(s, o) : '';
    if (!v) return;
    if (v.dataset.v !== t) { v.dataset.v = t; v.textContent = t; }
    box.querySelectorAll('.dd-opt').forEach((x, i) => x.setAttribute('aria-selected', String(i === s.selectedIndex)));
  });
}
function ddMark() {
  const l = DD.box.querySelector('.dd-list'), a = l.children[DD.i];
  [...l.children].forEach((o, i) => o.classList.toggle('act', i === DD.i));
  if (a) { l.setAttribute('aria-activedescendant', a.id); a.scrollIntoView({ block: 'nearest' }); } else l.removeAttribute('aria-activedescendant');
}
function ddOpen(box) {
  if (DD.box) ddClose();
  const s = box.querySelector('select'), l = box.querySelector('.dd-list'), b = box.querySelector('.dd-btn'), sc = box.closest('.mb');
  DD.box = box; DD.i = Math.max(0, s.selectedIndex); DD.ty = '';
  l.hidden = false; b.setAttribute('aria-expanded', 'true');
  const r = b.getBoundingClientRect(), lim = sc ? sc.getBoundingClientRect().bottom : innerHeight;
  box.classList.toggle('up', r.bottom + l.offsetHeight + 10 > lim && r.top - l.offsetHeight > 80);
  ddSync(); ddMark();
  l.focus({ preventScroll: true });
}
function ddClose(focus) {
  const box = DD.box;
  if (!box) return;
  DD.box = null;
  box.querySelector('.dd-list').hidden = true;
  const b = box.querySelector('.dd-btn');
  b.setAttribute('aria-expanded', 'false');
  if (focus) b.focus({ preventScroll: true });
}
function ddPick(i) {
  const s = DD.box.querySelector('select');
  ddClose(true);
  if (i < 0 || i >= s.options.length || i === s.selectedIndex) return;
  s.selectedIndex = i;
  s.dispatchEvent(new Event('change', { bubbles: true }));
}
function ddKey(e) {
  const k = e.key, L = [...DD.box.querySelectorAll('.dd-opt')], n = L.length;
  if (k === 'Tab') { ddClose(true); return false; }
  if (k === 'Escape') ddClose(true);
  else if (k === 'ArrowDown') DD.i = Math.min(n - 1, DD.i + 1);
  else if (k === 'ArrowUp') DD.i = Math.max(0, DD.i - 1);
  else if (k === 'Home' || k === 'PageUp') DD.i = 0;
  else if (k === 'End' || k === 'PageDown') DD.i = n - 1;
  else if (k === 'Enter' || k === ' ') ddPick(DD.i);
  else if (k.length === 1 && /\S/.test(k) && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const now = performance.now();
    DD.ty = (now - DD.at < 700 ? DD.ty : '') + norm(k); DD.at = now;
    const j = L.findIndex(o => norm(o.textContent).startsWith(DD.ty));
    if (j >= 0) DD.i = j;
  } else return false;
  e.preventDefault(); e.stopImmediatePropagation();
  if (DD.box) ddMark();
  return true;
}

const PKEY = 'gameplay:profile';
function getProfile() { try { const o = JSON.parse(localStorage.getItem(PKEY)); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
function setProfile(patch) {
  const o = Object.assign(getProfile(), patch);
  try { localStorage.setItem(PKEY, JSON.stringify(o)); } catch (e) {}
  renderProfileBits();
  track('profile', { fields: Object.keys(patch).join(',') });
}
const USER_ICON = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
function renderProfileBits() {
  const p = getProfile(), un = String(p.username || '').trim(), dn = String(p.displayName || '').trim(), name = dn || un;
  document.querySelectorAll('[data-pic]').forEach(el => { if (name) el.textContent = gpIni(name); else el.innerHTML = USER_ICON; });
  document.querySelectorAll('[data-pname]').forEach(el => { el.textContent = name || 'Guest'; });
  document.querySelectorAll('[data-psub]').forEach(el => { el.textContent = un ? '@' + un : SB.user ? SB.user.email || 'Signed in' : 'Not signed in'; });
  document.querySelectorAll('[data-pun]').forEach(el => { el.textContent = un ? '@' + un : 'No username yet'; });
}
function fillProfile() {
  renderProfileBits();
  const p = Object.assign({}, getProfile());
  if (SB.user) p.username = SB.prof && SB.prof.username || '';
  $('#pcun').textContent = p.username ? '@' + p.username : 'No username yet';
  $('#pcsince').textContent = 'Player since ' + new Date(S.since).toLocaleDateString('en', { month: 'long', year: 'numeric' });
  $('#pcg').textContent = $('#pcg').dataset.n = Object.keys(S.plays).filter(id => byId.has(id) && S.plays[id] > 0).length;
  $('#pcr').textContent = $('#pcr').dataset.n = Object.keys(S.best).filter(id => byId.has(id)).length;
  countUp($('#prmodal'));
  $('#un').value = p.username || '';
  $('#dn').value = p.displayName || '';
  $('#unedit').textContent = p.username ? 'Change' : 'Choose';
  say('unnote', ''); say('dnnote', '');
  pfOwnDraw();
}
function say(id, m, ok) { const n = $('#' + id); n.textContent = m; n.className = 'note' + (ok ? ' ok' : ''); }
let unStep = 1, unPending = '';
function unClose() { if (SB.user && SB.prof && !SB.prof.username) return; const m = $('#unmodal'); m.hidden = true; m.classList.remove('un-must'); }
function renderFriends() { frOpen(); }
const fmtDur = s => { s = Math.round(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + 'h ' + m + 'm' : m ? m + 'm' : s + 's'; };
function ago(t) {
  if (!t) return '—';
  const d = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
  return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 7 ? d + ' days ago' : d < 14 ? 'Last week' : new Date(t).toLocaleDateString('en', { month: 'short', day: 'numeric' });
}
function renderStats() {
  if (SB.user && !SY.at && !SB.fail) { $('#stbody').innerHTML = '<div class="tiles" aria-hidden="true">' + '<div class="tile"><i class="sk sk-tile"></i><i class="sk sk-num"></i></div>'.repeat(4) + '</div><i class="sk sk-blk"></i><i class="sk sk-blk2"></i>'; return; }
  const ids = Object.keys(S.plays).filter(id => byId.has(id));
  const plays = ids.reduce((n, id) => n + S.plays[id], 0), time = Object.keys(S.time).filter(id => byId.has(id)).reduce((n, id) => n + S.time[id], 0);
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d); }
  const wk = days.map(d => S.daily[dayKey(d)] || { s: 0, p: 0 }), wkS = wk.reduce((n, x) => n + x.s, 0), wkP = wk.reduce((n, x) => n + x.p, 0);
  const played = Object.keys(S.daily).filter(k => S.daily[k].s > 0 || S.daily[k].p > 0);
  const streak = streakNow();
  const max = Math.max(1, ...wk.map(x => x.s));
  const top = Object.keys(S.time).filter(id => byId.has(id) && S.time[id] >= 1).sort((a, b) => S.time[b] - S.time[a]).slice(0, 5);
  const tmax = top.length ? S.time[top[0]] : 1;
  const recs = Object.keys(S.best).filter(id => byId.has(id)).sort((a, b) => (S.last[b] || 0) - (S.last[a] || 0));
  const DN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  $('#stbody').innerHTML = `<div class="tiles"><div class="tile" style="--i:0"><small>Games played</small><b data-n="${plays}">${plays}</b><em>+${wkP} this week</em></div><div class="tile" style="--i:1"><small>Time played</small><b data-n="${Math.round(time)}" data-f="d">${fmtDur(time)}</b><em>+${fmtDur(wkS)} this week</em></div><div class="tile" style="--i:2"><small>Records</small><b data-n="${recs.length}">${recs.length}</b><em>in ${ids.length} ${ids.length === 1 ? 'game' : 'games'} played</em></div><div class="tile" style="--i:3"><small>Days played</small><b data-n="${played.length}">${played.length}</b><em>Current streak: ${streak}</em></div></div>
<div class="two"><div class="grp"><h4>Playtime this week</h4><div class="wk">${wk.map((x, i) => `<div${i === 6 ? ' class="hi"' : ''} style="--i:${i}"><i style="height:${Math.round(x.s / max * 100)}%"></i>${DN[days[i].getDay()]}</div>`).join('')}</div></div>
<div class="grp"><h4>Most played</h4>${top.length ? `<div class="tg">${top.map((id, i) => `<div style="--i:${i}"><b>${esc(byId.get(id).title)}</b><i style="--w:${Math.max(4, Math.round(S.time[id] / tmax * 100))}%"></i><span>${fmtDur(S.time[id])}</span></div>`).join('')}</div>` : '<div class="nofr">No games played yet</div>'}</div></div>
<div class="grp"><h4>Personal records</h4>${recs.length ? `<div class="tw"><table class="rec"><thead><tr><th>Game</th><th>Best</th><th>Played</th><th>Last</th></tr></thead><tbody>${recs.map((id, i) => { const g = byId.get(id); return `<tr style="--i:${Math.min(i, 14)}"><td>${esc(g.title)}</td><td>${esc(fmt(g, S.best[id]))}</td><td>${S.plays[id] || 0}</td><td>${ago(S.last[id])}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="nofr">No records yet</div>'}</div>`;
  countUp($('#stbody'));
}

function applyTheme() {
  const t = S.prefs.theme || 'light', r = document.documentElement;
  if (t === 'system') r.removeAttribute('data-theme'); else r.setAttribute('data-theme', t);
  document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.t === t)));
  const dark = t === 'dark' || (t === 'system' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', dark ? '#12101f' : '#f6f4ff');
}
function swVal(k) {
  if (k === 'sound') return !S.muted;
  if (k === 'analytics') return anOk();
  if (k === 'thumbs') return thumbsOn();
  if (k === 'motion') return !!S.prefs.motion;
  if (k === 'p_game') return S.prefs.p_game !== false;
  if (k === 'n_inv' || k === 'n_req' || k === 'n_msg' || k === 'n_game' || k === 'n_snd' || k === 'n_prev' || k === 'n_ment') return S.prefs[k] !== false;
  return !!S.prefs[k];
}
function syncSwitches() {
  document.querySelectorAll('[data-sw]').forEach(b => { const on = swVal(b.dataset.sw); b.classList.toggle('on', on); if (b.getAttribute('role') === 'switch') b.setAttribute('aria-checked', String(on)); });
  document.querySelectorAll('[data-sel]').forEach(s => { if (S.prefs[s.dataset.sel]) s.value = S.prefs[s.dataset.sel]; });
  $('#snd').setAttribute('aria-checked', String(!S.muted));
  ddSync();
}
function setSwitch(k) {
  const v = !swVal(k);
  if (k === 'sound') { setMuted(!v); if (v) sfx('tap'); }
  else if (k === 'analytics') setConsent(v);
  else {
    S.prefs[k] = v; save(); if (k === 'p_game') rtTrack();
    if (k === 'motion') document.documentElement.classList.toggle('rm', v);
    if (k === 'thumbs') { document.documentElement.classList.toggle('nothumb', !v); coverCache.clear(); if (view === 'home') renderHome(); else if (cur || pend) { const g = (cur && cur.g) || pend; $('#pThumb').innerHTML = img(g, true); paintCards($('#more'), related(g).slice(0, 10), 'more'); lzScan(); } }
  }
  track('setting', { k, v });
  syncSwitches();
  seSaved();
}
function setMuted(m) {
  S.muted = m; save();
  document.querySelectorAll('[data-sound]').forEach(b => b.setAttribute('aria-pressed', String(!m)));
  syncSwitches();
}
function resetRecords() {
  S.best = {}; S.plays = {}; S.recent = []; S.time = {}; S.daily = {}; S.last = {}; save();
  if (SB.on) { SY.base = { p: {}, t: {}, b: {} }; SY.pend = null; SY.saves = {}; sySave(); }
  games.forEach(g => { try { localStorage.removeItem('gameplay:save:' + g.id); } catch (e) {} });
  if (view === 'home') renderHome(); else if (cur) setBest(cur.g);
}
function downloadData(extra) {
  const out = {};
  try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('gameplay:') && k !== 'gameplay:gate') { const v = localStorage.getItem(k); try { out[k] = JSON.parse(v); } catch (e) { out[k] = v; } } } } catch (e) {}
  if (extra) out.account = extra;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' }));
  a.download = 'gameplay-data-' + dayKey() + '.json';
  a.addEventListener('click', e => e.stopPropagation());
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
function deleteData() {
  try { const ks = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith('gameplay:') && k !== 'gameplay:gate') ks.push(k); } ks.forEach(k => localStorage.removeItem(k)); } catch (e) {}
  try { sessionStorage.removeItem('gameplay:sid'); } catch (e) {}
  if (SB.on) { try { [SB_STORE, SB_STORE + '-code-verifier', SB_STORE + '-user'].forEach(k => localStorage.removeItem(k)); } catch (e) {} }
  S.best = {}; S.plays = {}; S.time = {}; S.last = {}; S.daily = {}; S.recent = [];
  anQ = []; anHold = [];
  try { const si = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (typeof k === 'string' && k !== 'gameplay:gate' && (k.indexOf('gameplay:') === 0 || k.indexOf('sb-gameplay') === 0)) return; return si.call(this, k, v); }; } catch (e) {}
  setTimeout(() => location.reload(), 300);
}

let fromPop = false, progNav = false, navFromHome = false, rndLast = null, homeSeen = false, routed = false;
function route() {
  const pop = fromPop; fromPop = false;
  const loc = parseLocation();
  if (CL.open && (loc.game || loc.admin || loc.legal)) clClose();
  if (loc.legal) return openLegal(loc.legal);
  if (auLocked() && (loc.game || loc.admin)) { SB.blk = 1; closeGame(); showView('home'); renderHome(); auGate(); return; }
  if (gpBlocked() && (loc.game || (loc.admin && !adIsAdmin()))) { closeGame(); showView('home'); renderHome(); return; }
  if (loc.admin) return adRoute();
  if (loc.game) {
    const g = loc.game;
    if (view !== 'game') navFromHome = view === 'home' && !pop; else if (!(cur && cur.g === g) && !(pend && pend.id === g.id)) navFromHome = false;
    if (loc.code) { invite = { id: g.id, code: loc.code.toUpperCase() }; history.replaceState(null, '', href(g.id)); if (cur && cur.g === g) return restartCurrent(); }
    return openGame(g);
  }
  const wasGame = view === 'game';
  closeGame();
  const changed = showView('home');
  applyLocState(loc.state);
  if (loc.missing) { history.replaceState(null, '', homeHref()); toast('That game is not available any more'); track('error', { where: 'route', msg: 'missing game', game: loc.missing }); }
  renderHome();
  if (changed && !homeSeen && motionOK()) { const gr = $('#grid'); gr.classList.add('anim'); setTimeout(() => gr.classList.remove('anim'), 1400); }
  homeSeen = true;
  setHead(BASE_TITLE, BASE_DESC, '/');
  const first = !routed;
  routed = true;
  if (loc.toAll) toAll(!changed);
  else if (!first || (changed && wasGame && pop && homeY)) scrollTo({ top: changed && wasGame && pop ? homeY : 0, behavior: 'instant' });
}
const wideQuery = window.matchMedia ? window.matchMedia('(min-width: 900px)') : { matches: true };
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
function fsEnter() {
  track('fullscreen', { game: cur ? cur.g.id : pend ? pend.id : null });
  const rq = gamebox.requestFullscreen || gamebox.webkitRequestFullscreen;
  if (rq && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    try { const r = rq.call(gamebox, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => { gamebox.classList.add('pfs'); fsSync(); }); return; } catch (e) {}
  }
  gamebox.classList.add('pfs'); fsSync();
}
function fsExit() {
  if (gamebox.classList.contains('pfs')) { gamebox.classList.remove('pfs'); fsSync(); return; }
  const ex = document.exitFullscreen || document.webkitExitFullscreen;
  if (fsEl() && ex) { try { const r = ex.call(document); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
}
function fsSync() {
  const on = fsEl() === gamebox || gamebox.classList.contains('pfs');
  if (on === gamebox.classList.contains('fs')) return;
  gamebox.classList.toggle('fs', on); gamebox.classList.remove('fs-ui');
  document.body.classList.toggle('fs-on', on);
  soPlace();
  document.querySelectorAll('[data-fs]').forEach(b => { b.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Fullscreen'); b.title = on ? 'Exit fullscreen' : 'Fullscreen'; });
  clearInterval(fitTimer);
  frame.classList.add('no-anim');
  if (on) { frame.style.transform = ''; fsScale = 1; fsT = [0, 0]; requestAnimationFrame(() => requestAnimationFrame(() => { fitStage(); frame.classList.remove('no-anim'); })); fitTimer = setInterval(() => { if (!document.hidden) fitStage(); }, 1500); }
  else { $('#stage').style.height = ''; frame.style.transform = ''; fsScale = 1; fsT = [0, 0]; applyGlScale(1); requestAnimationFrame(() => { frame.classList.remove('no-anim'); startFitTimer(); queueFit(); }); }
  frame.focus({ preventScroll: true });
}
const toStage = () => { let y = 0; for (let el = gamebox; el; el = el.offsetParent) y += el.offsetTop; scrollTo({ top: Math.max(0, y), behavior: 'instant' }); };
function syncTheater() {
  const on = S.theater !== false;
  gamebox.classList.toggle('theater', (on && wideQuery.matches) || shortQuery.matches);
  document.querySelectorAll('[data-theater]').forEach(b => b.setAttribute('aria-pressed', String(on)));
  queueFit();
}

function boot() {
  if (document.documentElement.getAttribute('data-boot') === 'in') document.documentElement.removeAttribute('data-boot');
  const rank = g => g.info.rank;
  games.sort((a, b) => rank(a) - rank(b));
  MIX = null;
  const css = games.map(g => g.css || '').join('\n');
  if (css.trim()) { const st = document.createElement('style'); st.textContent = css; document.head.append(st); }
  buildIndex();
  renderChrome(); setMuted(S.muted); applyTheme(); renderProfileBits(); syncSwitches();
  document.documentElement.classList.toggle('rm', !!S.prefs.motion);
  document.documentElement.classList.toggle('nothumb', !thumbsOn());
  if (window.matchMedia) { const mq = matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', applyTheme); }
  history.scrollRestoration = 'manual';
  if (!consent) $('#ckbar').hidden = false;
  const dv = device();
  let ref = '';
  try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
  track('session', Object.assign(dv, { ref: ref === location.hostname ? '' : ref, returning: Date.now() - S.since > 864e5, gated: !!LZ.key, path: PATH_MODE, games: games.length }));
  addEventListener('error', e => { if (errN++ > 20) return; track('error', { where: 'window', msg: String(e.message || '').slice(0, 160), src: String(e.filename || '').split('/').pop().slice(0, 40), line: e.lineno || 0, game: cur ? cur.g.id : null }); });
  addEventListener('unhandledrejection', e => { if (errN++ > 20) return; const r = e.reason; track('error', { where: 'promise', msg: String(r && r.message || r).slice(0, 160), game: cur ? cur.g.id : null }); });
  document.addEventListener('visibilitychange', () => { ttSync(); if (document.visibilityState === 'hidden') { trHidden(); ttCommit(true); anSave(); anFlush(true); } });
  addEventListener('pagehide', () => { trEnd(); ttCommit(true); track('session_end', { sec: Math.round((Date.now() - T0) / 1000) }); anSave(); anFlush(true); });
  setInterval(() => { if (cur) { ttCommit(false); infoSync(); } }, 15000);
  setInterval(() => anFlush(), 30000);

  const q = $('#q');
  q.addEventListener('input', () => {
    changeState(() => { state.q = q.value; state.sort = state.sort === 'rel' && !norm(q.value) ? '' : state.sort; });
    const top = $('#all').getBoundingClientRect().top + scrollY - 70;
    if (scrollY > top) scrollTo({ top: Math.max(0, top), behavior: 'instant' });
    clearTimeout(searchT);
    const v = norm(q.value);
    if (v) searchT = setTimeout(() => track('search', { q: v.slice(0, 60), n: lastList.length }), 900);
  });
  q.addEventListener('focus', () => { if (openK === 'filters' || openK === 'profile' || openK === 'settings') closeAll(); });
  ['keydown', 'keyup'].forEach(t => q.addEventListener(t, e => e.stopPropagation()));
  q.addEventListener('keydown', e => {
    if (e.key === 'Enter') { const first = $('#grid .card'); if (first && qText()) { clickSrc = 'search'; track('search_go', { q: norm(state.q).slice(0, 60), game: first.dataset.id }); go(first.getAttribute('href'), false); q.blur(); } }
    if (e.key === 'Escape') { q.value = ''; changeState(() => { state.q = ''; }); q.blur(); }
  });
  document.querySelectorAll('.modal, .menu, .ckbar').forEach(el => ['keydown', 'keyup'].forEach(t => el.addEventListener(t, e => { if (e.key !== 'Escape') e.stopPropagation(); })));
  let warmT = 0;
  const warm = e => {
    const a = e.target.closest && e.target.closest('[data-id]'), h = a && byId.get(a.dataset.id);
    if (h && h.is3d) loadThree().catch(() => {});
    clearTimeout(warmT);
    if (h && !h.mount) { if (e.type === 'mouseover') warmT = setTimeout(() => lzPrefetch(h), 80); else lzPrefetch(h); }
  };
  document.addEventListener('mouseover', warm, { passive: true });
  document.addEventListener('touchstart', warm, { passive: true });
  document.addEventListener('focusin', warm, { passive: true });
  ['fbtn', 'abtn', 'sbtn', 'pbtn'].forEach((id, i) => $('#' + id).addEventListener('click', e => { e.stopPropagation(); setOpen(['filters', 'friends', 'settings', 'profile'][i]); }));
  document.addEventListener('load', e => { const m = e.target; if (m && m.tagName === 'IMG' && !m.dataset.cv && m.closest('.art, .pb-thumb, .g-wait-art')) CVL.add(m.getAttribute('src')); }, true);
  document.addEventListener('click', e => {
    const t = e.target;
    const ddb = t.closest('.dd-btn');
    if (ddb) { e.stopPropagation(); if (DD.box === ddb.parentNode) ddClose(true); else ddOpen(ddb.parentNode); return; }
    const ddo = t.closest('.dd-opt');
    if (ddo && DD.box) { e.stopPropagation(); ddPick(+ddo.dataset.i); return; }
    if (DD.box) ddClose();
    if (t.closest('.g-root')) { if (openK) closeAll(); return; }
    if (openK && !t.closest('.menu, .mc, [data-go], [data-cookieset], [data-legal], #unmodal')) { const was = openK; closeAll(); if (!/modal/.test(MENUS[was][0]) && t.closest('a[href], button')) { e.preventDefault(); return; } }
    if (t.closest('.am-back') && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); if (navFromHome) history.back(); else go(homeHref(), false); return; }
    const lg = t.closest('[data-legal]');
    if (lg && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey) { e.preventDefault(); if (openK) closeAll(); if (!$('#unmodal').hidden) unClose(); go(legalHref(lg.dataset.legal), false); return; }
    if (t.closest('[data-cookieset]')) { e.stopPropagation(); if (openK !== 'cookies') setOpen('cookies'); return; }
    const ck = t.closest('[data-ck]');
    if (ck) { if (!consent) { closeAll(); sfLock(); return; } const k = ck.dataset.ck; setConsent(k === 'accept' ? true : k === 'reject' ? false : $('#ckan').classList.contains('on')); if (openK === 'cookies') closeAll(); toast('Cookie choice saved'); return; }
    const gob = t.closest('[data-go]');
    if (gob) { e.stopPropagation(); const k = gob.dataset.go; if (openK !== k) setOpen(k); if (gob.dataset.pane) showPane(gob.dataset.pane); return; }
    if (t.closest('[data-close]')) { closeAll(); return; }
    const ckb = t.closest('#ckan');
    if (ckb) { e.stopPropagation(); ckb.classList.toggle('on'); ckb.setAttribute('aria-checked', String(ckb.classList.contains('on'))); return; }
    const sw = t.closest('[data-sw]');
    if (sw) { e.stopPropagation(); setSwitch(sw.dataset.sw); return; }
    if (t.closest('#snd')) { setSwitch('sound'); return; }
    const srw = t.closest('.pane .srw');
    if (srw && !t.closest('a, button, input, select, .dd')) { const x = srw.querySelector('[data-sw]'); if (x) { setSwitch(x.dataset.sw); return; } }
    const sg = t.closest('.seg button');
    if (sg) { e.stopPropagation(); if (S.prefs.theme !== sg.dataset.t) { S.prefs.theme = sg.dataset.t; save(); applyTheme(); track('setting', { k: 'theme', v: sg.dataset.t }); seSaved(); } return; }
    const dz = t.closest('[data-dz]');
    if (dz) { dzToggle(dz.dataset.dz, dz.getAttribute('aria-expanded') !== 'true'); return; }
    const dzx = t.closest('[data-dzx]');
    if (dzx) { const c = dzx.closest('.dz-c'), b = document.querySelector('[data-dz="' + c.id + '"]'); dzToggle(c.id, false); if (b) b.focus({ preventScroll: true }); return; }
    if (t.closest('[data-skip]')) { e.preventDefault(); const m = $('#main'); if (m) m.focus(); return; }
    if (t.closest('[data-clopen]')) { closeAll(); clOpen(); return; }
    const jb = t.closest('[data-jump]');
    if (jb) { const el = document.getElementById(jb.dataset.jump); if (el) el.scrollIntoView({ behavior: motionOK() ? 'smooth' : 'instant', block: 'start' }); track('ui', { jump: jb.dataset.jump }); return; }
    const sn = t.closest('[data-shnav]');
    if (sn) { const row = sn.closest('.shelf').querySelector('.shelf-row'); row.scrollBy({ left: +sn.dataset.shnav * row.clientWidth * .9, behavior: motionOK() ? 'smooth' : 'instant' }); return; }
    const soon = t.closest('[data-soon]');
    if (soon) { toast(soon.dataset.soon + ' is coming soon'); track('soon', { what: soon.dataset.soon }); return; }
    const a = t.closest('a[href]');
    const tile = t.closest('a[data-id]');
    if (tile && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      const src = tile.dataset.src || 'link', id = tile.dataset.id;
      const pos = [...tile.parentNode.children].indexOf(tile);
      if (src === 'side' && view === 'home') { e.preventDefault(); track('tile_click', { game: id, src, pos, select: true }); select(id, 'grid'); return; }
      track('tile_click', { game: id, src, pos });
      clickSrc = src;
    }
    if (a && PATH_MODE && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && a.target !== '_blank' && !a.hasAttribute('download')) {
      const u = a.getAttribute('href');
      if (u === '#' || a.hasAttribute('data-home')) { e.preventDefault(); resetState(); $('#q').value = ''; sel = null; go('/', false); return; }
      if (u.startsWith('/')) { e.preventDefault(); const gm = a.dataset.genre; if (gm) { resetState(); state.g.add(gm); go(homeHref(), false); toAll(false); } else go(u, false); return; }
    }
    if (a && !PATH_MODE && a.hasAttribute('data-home')) { e.preventDefault(); resetState(); $('#q').value = ''; sel = null; go('#/', false); return; }
    const fb = t.closest('[data-f]');
    if (fb) { e.stopPropagation(); toggleFilter(fb.dataset.f, fb.dataset.v); return; }
    const sb = t.closest('[data-sort]');
    if (sb) { e.stopPropagation(); const v = sb.dataset.sort; changeState(() => { state.sort = v === defSort() ? '' : v; }); track('sort', { v }); return; }
    const x = t.closest('[data-x]');
    if (x) { const [k, v] = x.dataset.x.split(':'); if (k === 's') changeState(() => { state.sort = ''; }); else toggleFilter(k, v); return; }
    if (a && !PATH_MODE && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey && a.target !== '_blank') { const u = a.getAttribute('href'); if (u && u[0] === '#' && u !== location.hash) progNav = true; }
  });
  $('#slist').addEventListener('dblclick', e => { const r = e.target.closest('.srow'); if (r && view === 'home') { clickSrc = 'side'; go(href(r.dataset.id), false); } });
  $('#play').addEventListener('click', () => { if (sel && byId.get(sel)) { clickSrc = 'side_play'; go(href(sel), false); } });
  $('#clear').addEventListener('click', e => { e.stopPropagation(); changeState(() => { FKEYS.forEach(k => state[k].clear()); state.sort = ''; }); track('filter_clear', {}); });
  $('#apply').addEventListener('click', e => { e.stopPropagation(); closeAll(); });
  $('#reset').addEventListener('click', () => { changeState(() => { resetState(); $('#q').value = ''; }); });
  $('#rnd').addEventListener('click', () => { const A = (lastList.length ? lastList : games).filter(g => !sfOff(g.id)), recentIds = new Set((S.recent || []).slice(0, 3)), L = A.length > 4 ? A.filter(g => !recentIds.has(g.id) && g.id !== rndLast) : A; if (!L.length) return; const g = L[Math.floor(Math.random() * L.length)]; rndLast = g.id; clickSrc = 'random'; go(href(g.id), false); });
  $('#snav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) showPane(b.dataset.p); });
  $('#seq').addEventListener('input', () => { dzToggle('', false); seFilter(); $('#semodal .mb').scrollTop = 0; });
  [$('#seqx'), $('#seclear')].forEach(b => b.addEventListener('click', () => { showPane(SE.pane); $('#seq').focus({ preventScroll: true }); }));
  ddInit(); seKeys();
  showPane('account');
  document.querySelectorAll('.sech').forEach(b => b.addEventListener('click', () => { const g = $('#' + b.dataset.sec), c = g.classList.toggle('collapsed'); b.setAttribute('aria-expanded', String(!c)); }));
  document.querySelectorAll('[data-sel]').forEach(s => s.addEventListener('change', () => { S.prefs[s.dataset.sel] = s.value; save(); track('setting', { k: s.dataset.sel, v: s.value }); rtTrack(); ddSync(); seSaved(); }));
  $('#langsel').addEventListener('change', () => { ddSync(); seSaved(); });
  addEventListener('storage', () => setTimeout(ddSync, 0));
  $('#dnsave').addEventListener('click', () => { const v = $('#dn').value.trim().replace(/\s+/g, ' '); if (!v) { say('dnnote', 'Enter a display name.'); return; } if (SB.user) { auDisplayName(v.slice(0, 24)); return; } setProfile({ displayName: v.slice(0, 24) }); say('dnnote', 'Display name saved.', 1); });
  $('#dn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#dnsave').click(); } });
  $('#unedit').addEventListener('click', () => { unStep = 1; $('#un1').hidden = false; $('#un2').hidden = true; $('#unt').textContent = $('#un').value ? 'Change username' : 'Choose a username'; $('#uncont').textContent = 'Continue'; $('#unew').value = $('#un').value; say('unerr', ''); $('#unmodal').hidden = false; $('#unew').focus(); $('#unew').select(); });
  $('#uncont').addEventListener('click', () => {
    if (SB.user) { auUsername(); return; }
    if (unStep === 1) {
      const v = $('#unew').value.trim().toLowerCase(), bad = unRule(v, false);
      if (bad) { say('unerr', unText(bad, v)); return; }
      if (v === $('#un').value) { say('unerr', 'That is already your username.'); return; }
      if (!$('#un').value) { setProfile({ username: v }); fillProfile(); say('unnote', 'Username saved.', 1); unClose(); return; }
      unPending = v; $('#uno').textContent = $('#un').value; $('#unn').textContent = v;
      $('#un1').hidden = true; $('#un2').hidden = false; $('#unt').textContent = 'Are you sure?'; $('#uncont').textContent = 'Yes, change it'; unStep = 2;
    } else { setProfile({ username: unPending }); fillProfile(); say('unnote', 'Username changed.', 1); unClose(); }
  });
  $('#uncancel').addEventListener('click', unClose);
  $('#unew').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#uncont').click(); } });
  $('#unmodal').addEventListener('click', e => { e.stopPropagation(); if (e.target === e.currentTarget || e.target.closest('[data-unclose]')) unClose(); });
  $('#dosignout').addEventListener('click', () => { closeAll(); if (SB.user) { auSignOut(); return; } toast('Accounts are coming soon.'); track('soon', { what: 'sign_out' }); });
  $('#delc').addEventListener('input', e => { $('#delbtn').disabled = e.target.value !== 'DELETE'; });
  [['delc', 'delbtn'], ['adelc', 'adelbtn']].forEach(([i, b]) => $('#' + i).addEventListener('keydown', e => { if (e.key === 'Enter' && !$('#' + b).disabled) { e.preventDefault(); $('#' + b).click(); } }));
  $('#delbtn').addEventListener('click', () => { say('delnote', 'Your data was deleted. Reloading…', 1); deleteData(); });
  $('#dl').addEventListener('click', async e => { const b = e.currentTarget; if (b.disabled) return; b.disabled = true; setTimeout(() => { b.disabled = false; }, 4000); let extra = null, lim = ''; if (SB.user) { say('datanote', 'Preparing your file…'); try { extra = await sbRest('rpc/export_my_data', { method: 'POST', body: {} }); } catch (e) { if (sbLimit(e)) lim = sbLimitText(e, 'too many exports'); else lim = 'The file has what is stored in this browser. Your account data could not be added. Try again later.'; extra = { error: 'Could not download your account data. Try again later.' }; } } downloadData(extra); if (lim) say('datanote', lim); else say('datanote', 'Your data file was downloaded.', 1); track('data_download', { limited: !!lim }); });
  $('#rrgo').addEventListener('click', () => {
    dzToggle('rrbox', false);
    $('#rr').focus({ preventScroll: true });
    if (SB.user) { say('rrnote', 'Resetting…'); auResetCloud().then(() => { resetRecords(); say('rrnote', 'Your records were reset on this device and in your account.', 1); }, () => say('rrnote', 'Could not reset your account records. Check your connection and try again.')); }
    else { resetRecords(); say('rrnote', 'Your records were reset.', 1); }
    track('records_reset', {});
  });
  document.querySelectorAll('[data-sound]').forEach(b => b.addEventListener('click', () => { setMuted(!S.muted); b.blur(); if (!S.muted) sfx('tap'); }));
  const th = $('[data-theater]');
  th.addEventListener('click', () => { th.blur(); S.theater = S.theater === false; save(); syncTheater(); track('setting', { k: 'theater', v: S.theater }); });
  if (wideQuery.addEventListener) { wideQuery.addEventListener('change', syncTheater); shortQuery.addEventListener('change', () => { syncTheater(); if (shortQuery.matches && view === 'game') toStage(); }); }
  document.querySelectorAll('[data-fs]').forEach(b => b.addEventListener('click', () => { b.blur(); if (gamebox.classList.contains('fs')) fsExit(); else fsEnter(); }));
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(t => document.addEventListener(t, () => { if (!fsEl() && gamebox.classList.contains('pfs')) return; fsSync(); }));
  let fsUiT = 0;
  gamebox.addEventListener('pointermove', e => { if (!gamebox.classList.contains('fs') || e.pointerType === 'touch') return; if (!gamebox.classList.contains('fs-ui')) gamebox.classList.add('fs-ui'); clearTimeout(fsUiT); fsUiT = setTimeout(() => gamebox.classList.remove('fs-ui'), 2200); }, { passive: true });
  addEventListener('resize', queueFit);
  if (window.ResizeObserver) new ResizeObserver(() => { if (stageMode() !== 'off') queueFit(); }).observe(frame);
  startFitTimer();
  $('#fshgo').addEventListener('click', e => { e.currentTarget.blur(); fsHintOff(); if (!gamebox.classList.contains('fs')) fsEnter(); });
  $('#fshx').addEventListener('click', () => { fsHintOff(); const f = document.getElementById('frame'); if (f) f.focus({ preventScroll: true }); });
  $('#pRestart').addEventListener('click', e => { e.currentTarget.blur(); restartCurrent(); track('restart', { game: cur ? cur.g.id : null }); });
  $('#pPause').addEventListener('click', e => { e.currentTarget.blur(); if (!cur) return; if (canPause()) { const on = !PAUSE.on; setPause(on); if (on) track('pause', { game: cur.g.id, src: 'bar' }); return; } inSend('keydown', 'Escape'); setTimeout(() => inSend('keyup', 'Escape'), 60); track('pause', { game: cur.g.id, src: 'bar', own: true }); });
  addEventListener('storage', e => { if (e.key === PKEY) renderProfileBits(); });
  addEventListener('keyup', e => { if (PAUSE.on && !isField(e.target) && !openK) e.stopImmediatePropagation(); }, true);
  const unmodal = $('#unmodal');
  addEventListener('keydown', e => {
    if (CL.open) return;
    if (DD.box && ddKey(e)) return;
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.closest && e.target.closest('.dd-btn')) { e.preventDefault(); ddOpen(e.target.closest('.dd')); return; }
    if (!unmodal.hidden) { if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); unClose(); } return; }
    if (openK === 'mctl' && IN.cap && e.key === 'Escape') { IN.cap = null; inDraw(); e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (e.key === 'Escape' && openK === 'msettings' && $('#seq').value) { e.preventDefault(); e.stopImmediatePropagation(); showPane(SE.pane); $('#seq').focus({ preventScroll: true }); return; }
    if (openK) { if (e.key === 'Escape' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); closeAll(); } else if (e.key === 'Tab') focusTrap(e); return; }
    if (e.key === 'Escape' && gamebox.classList.contains('pfs')) { e.preventDefault(); e.stopImmediatePropagation(); fsExit(); return; }
    if (e.key === '/' && !isField(e.target) && !cur && !pend && view === 'home') { e.preventDefault(); q.focus(); return; }
    if (e.key === '?' && !isField(e.target) && !cur && !pend && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); setOpen('mkeys'); return; }
    if (!cur && !pend) return;
    if (PAUSE.on) {
      if (isField(e.target)) return;
      if (e.target.closest && e.target.closest('.g-pause') && (e.key === 'Enter' || e.key === ' ' || e.key === 'Tab')) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) setPause(false); }
      return;
    }
    if (e.key === 'Escape' && !e.repeat && !isField(e.target) && canPause() && !escOwn()) { e.preventDefault(); e.stopImmediatePropagation(); setPause(true); track('pause', { game: cur.g.id }); return; }
    if (ov && (e.key === 'Enter' || e.key === ' ') && !isField(e.target) && !(e.target.closest && e.target.closest('.top, .side, .play-bar, .ckbar, button, a[href], summary, [role="button"], [role="link"], [role="dialog"], [role="alertdialog"]'))) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (!e.repeat && performance.now() - ov.at > 600) ov.fire();
      return;
    }
    if (e.key === ' ' && e.target.closest && e.target.matches(':focus-visible') && e.target.closest('.top, .side, .play-bar, .ckbar, [role="dialog"]') && e.target.closest('button, a[href], summary, [role="button"]') && !e.target.closest('#frame')) { e.stopImmediatePropagation(); return; }
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key) && !isField(e.target) && !(e.target.closest && e.target.closest('select, .g-lobby, [role="switch"], [role="slider"], [role="listbox"]'))) e.preventDefault();
  }, true);
  if (PATH_MODE) addEventListener('popstate', () => { fromPop = true; route(); });
  else addEventListener('hashchange', () => { fromPop = !progNav; progNav = false; route(); });
  if (PATH_MODE && !location.pathname.replace(/\//g, '') && /^#\/[\w-]/.test(location.hash)) history.replaceState(null, '', '/' + location.hash.slice(2));
  route();
  lzIdle();
  auBoot();
  adBoot();
  soBoot();
  inBoot();
  trBoot();
  siteBoot();
  ['pointerdown', 'keydown'].forEach(t => addEventListener(t, acWarm, { capture: true, passive: true }));
  if (S.recent.some(id => byId.get(id) && byId.get(id).is3d)) { const warmUp = () => loadThree().catch(() => {}); if (window.requestIdleCallback) requestIdleCallback(warmUp, { timeout: 4000 }); else setTimeout(warmUp, 1500); }
}

