(() => {
const SDK = 'gameplay:sd';
const sdT = s => window.gpI18n && typeof gpI18n.t === 'function' ? gpI18n.t(s) : s;
const sdTf = (s, o) => Object.keys(o || {}).reduce((a, k) => a.split('{' + k + '}').join(o[k]), sdT(s));
const sdLang = () => window.gpI18n && gpI18n.lang || document.documentElement.lang || 'en';
const sdEsc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sdNum = (v, d) => { const x = +v; if (!isFinite(x)) return '–'; try { return x.toLocaleString(sdLang(), { maximumFractionDigits: d == null ? (Math.abs(x) < 10 && x % 1 ? 1 : 0) : d }); } catch (e) { return String(Math.round(x)); } };
const sdPct = (a, b) => b > 0 ? sdNum(100 * a / b, 1) + ' %' : '–';
const sdDur = v => { const s = +v; if (!isFinite(s)) return '–'; if (s < 60) return sdNum(s, 0) + ' ' + sdT('s'); if (s < 3600) return sdNum(s / 60, 1) + ' ' + sdT('min'); if (s < 86400 * 2) return sdNum(s / 3600, 1) + ' ' + sdT('h'); return sdNum(s / 86400, 1) + ' ' + sdT('days'); };
const sdMs = v => { const s = +v; if (!isFinite(s)) return '–'; return s < 1000 ? sdNum(s, 0) + ' ms' : sdNum(s / 1000, 2) + ' ' + sdT('s'); };
const sdMb = v => isFinite(+v) ? sdNum(+v, 0) + ' MB' : '–';
const sdAvg = (s, n) => n > 0 ? s / n : NaN;
const sdGames = () => { try { return (window.Ameplay && Ameplay.debug && Ameplay.debug.games) || []; } catch (e) { return []; } };
const sdGame = id => id === '-' ? sdT('Outside a game') : id === '' ? sdT('Whole site') : ((sdGames().find(g => g.id === id) || {}).title || id);
const sdCountry = cc => { if (!cc || cc === '??') return sdT('Unknown'); if (cc === 'T1') return 'Tor'; try { return new Intl.DisplayNames([sdLang()], { type: 'region' }).of(cc) || cc; } catch (e) { return cc; } };
const SD_UNITS = { sec: sdDur, ms: sdMs, mb: sdMb, num: v => sdNum(v), mbps: v => sdNum(v) + ' Mbit/s', ms0: v => sdNum(v) + ' ms', s1: v => sdNum(v) + ' ' + sdT('s'), px: v => sdNum(v) + ' px' };
const sdBk = (lab, u) => { const m = String(lab).match(/^(<|>=)(-?[0-9.]+)$/); if (!m) return lab === '?' ? sdT('Unknown') : lab; const f = SD_UNITS[u] || SD_UNITS.num; return (m[1] === '<' ? '< ' : '≥ ') + f(+m[2]); };
const sdBkOrd = lab => { const m = String(lab).match(/^(<|>=)(-?[0-9.]+)$/); return m ? +m[2] + (m[1] === '>=' ? .5 : 0) : 1e18; };
const SD_ACCT = [['players', 'Everyone except test accounts'], ['user', 'With an account'], ['anon', 'Without an account'], ['staff', 'Staff'], ['test', 'Test accounts'], ['all', 'Everyone']];
const SD_RANGES = [['1', 'Today'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['365', 'Last 12 months'], ['c', 'Custom']];
const SD_GROUPS = [['act', 'Activity and retention'], ['games', 'Games'], ['dev', 'Devices and performance'], ['multi', 'Multiplayer'], ['social', 'Social and support'], ['safe', 'Accounts and safety'], ['ads', 'Advertising (for later)']];
const SD = { el: null, st: null, d: null, busy: false, err: '', seq: 0, sort: {}, open: {}, dims: null, tries: 0, tm: 0 };
const sdLoad = () => { let o = null; try { o = JSON.parse(localStorage.getItem(SDK) || 'null'); } catch (e) {} o = o && typeof o === 'object' ? o : {}; return { range: SD_RANGES.some(r => r[0] === o.range) ? o.range : '30', from: /^\d{4}-\d{2}-\d{2}$/.test(o.from || '') ? o.from : '', to: /^\d{4}-\d{2}-\d{2}$/.test(o.to || '') ? o.to : '', game: typeof o.game === 'string' ? o.game : '', cc: typeof o.cc === 'string' ? o.cc : '', dev: ['phone', 'tablet', 'desktop'].includes(o.dev) ? o.dev : '', acct: SD_ACCT.some(a => a[0] === o.acct) ? o.acct : 'players' }; };
const sdSave = () => { try { localStorage.setItem(SDK, JSON.stringify(SD.st)); } catch (e) {} };
const sdDay = d => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); } catch (e) { const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return x.toISOString().slice(0, 10); } };
function sdSpan() {
  const st = SD.st, to = new Date();
  if (st.range === 'c' && st.from) return { from: st.from, to: st.to || sdDay(to) };
  const n = +st.range || 30, f = new Date(to.getTime() - (n - 1) * 864e5);
  return { from: sdDay(f), to: sdDay(to) };
}
async function sdRpc(f, b) {
  const S = window.Ameplay && Ameplay.statsData;
  if (S && typeof S.rpc === 'function') return S.rpc(f, b || {});
  if (typeof sbRest === 'function') return sbRest('rpc/' + f, { method: 'POST', body: b || {} });
  throw new Error('No connection to the database');
}
function sdIndex(d) {
  const R = new Map(), F = new Map();
  (d.rows || []).forEach(([k, g, n, s]) => {
    const x = { k, g, n: +n || 0, s: +s || 0 };
    const c = k.indexOf(':'), f = c < 0 ? k : k.slice(0, c);
    if (!F.has(f)) F.set(f, []);
    F.get(f).push(Object.assign(x, { v: c < 0 ? '' : k.slice(c + 1) }));
    const t = R.get(k) || { n: 0, s: 0 };
    t.n += x.n; t.s += x.s; R.set(k, t);
  });
  const days = [], D = new Map();
  const n0 = Math.round((Date.parse(d.to) - Date.parse(d.from)) / 864e5) + 1;
  for (let i = 0; i < n0; i++) days.push(sdDay(new Date(Date.parse(d.from + 'T12:00:00') + i * 864e5)));
  (d.daily || []).forEach(([i, f, n, s]) => { if (!D.has(f)) D.set(f, new Map()); D.get(f).set(i, { n: +n || 0, s: +s || 0 }); });
  return {
    d, days,
    tot: k => R.get(k) || { n: 0, s: 0 },
    fam: f => F.get(f) || [],
    val: (f, v) => (F.get(f) || []).filter(x => x.v === v).reduce((a, x) => ({ n: a.n + x.n, s: a.s + x.s }), { n: 0, s: 0 }),
    byV: f => { const m = new Map(); (F.get(f) || []).forEach(x => { const o = m.get(x.v) || { v: x.v, n: 0, s: 0 }; o.n += x.n; o.s += x.s; m.set(x.v, o); }); return [...m.values()]; },
    byG: f => { const m = new Map(); (F.get(f) || []).forEach(x => { const o = m.get(x.g) || { g: x.g, n: 0, s: 0 }; o.n += x.n; o.s += x.s; m.set(x.g, o); }); return m; },
    day: f => { const m = D.get(f) || new Map(); return days.map((x, i) => m.get(i) || { n: 0, s: 0 }); }
  };
}
const SD_COL = ['var(--sd-c0)', 'var(--sd-c1)', 'var(--sd-c2)', 'var(--sd-c3)', 'var(--sd-c4)', 'var(--sd-c5)'];
function sdLine(series, labels, o = {}) {
  const W = 640, H = o.h || 170, P = { l: 40, r: 10, t: 10, b: 22 }, n = labels.length;
  if (!n) return '';
  const max = Math.max(1, ...series.flatMap(s => s.v.map(v => +v || 0)));
  const x = i => P.l + (n === 1 ? (W - P.l - P.r) / 2 : i * (W - P.l - P.r) / (n - 1)), y = v => H - P.b - (v / max) * (H - P.t - P.b);
  const grid = [0, .5, 1].map(f => `<line x1="${P.l}" x2="${W - P.r}" y1="${y(max * f)}" y2="${y(max * f)}" class="sd-gl"/><text x="${P.l - 6}" y="${y(max * f) + 4}" class="sd-ax" text-anchor="end">${sdEsc(o.fmt ? o.fmt(max * f) : sdNum(max * f))}</text>`).join('');
  const tick = Math.max(1, Math.ceil(n / 6)), xl = labels.map((l, i) => i % tick === 0 || i === n - 1 ? `<text x="${x(i)}" y="${H - 6}" class="sd-ax" text-anchor="middle">${sdEsc(l)}</text>` : '').join('');
  const lines = series.map((s, j) => { const pts = s.v.map((v, i) => x(i).toFixed(1) + ',' + y(+v || 0).toFixed(1)).join(' '); return n === 1 ? `<circle cx="${x(0)}" cy="${y(+s.v[0] || 0)}" r="3.5" style="fill:${SD_COL[j % 6]}"/>` : `<polyline points="${pts}" fill="none" style="stroke:${SD_COL[j % 6]}" class="sd-ln"/>`; }).join('');
  const dots = n <= 62 ? series.map((s, j) => s.v.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(+v || 0).toFixed(1)}" r="7" class="sd-hit"><title>${sdEsc(labels[i] + ' · ' + s.t + ': ' + (o.fmt ? o.fmt(+v || 0) : sdNum(+v || 0)))}</title></circle>`).join('')).join('') : '';
  const leg = series.length > 1 ? `<div class="sd-leg">${series.map((s, j) => `<span><i style="background:${SD_COL[j % 6]}"></i>${sdEsc(s.t)}</span>`).join('')}</div>` : '';
  return `<figure class="sd-fig"><svg viewBox="0 0 ${W} ${H}" class="sd-svg" role="img" aria-label="${sdEsc(o.label || series.map(s => s.t).join(', '))}">${grid}${lines}${dots}${xl}</svg>${leg}</figure>`;
}
function sdBars(items, o = {}) {
  const L = items.filter(x => x.v > 0).slice(0, o.top || 12);
  if (!L.length) return '';
  const max = Math.max(...L.map(x => x.v)), tot = o.tot || items.reduce((a, x) => a + x.v, 0);
  return `<div class="sd-bars">${L.map((x, i) => `<div class="sd-bar" style="--w:${(100 * x.v / max).toFixed(1)}%;--i:${i}"><span class="sd-bl" title="${sdEsc(x.l)}">${sdEsc(x.l)}</span><b>${sdEsc(o.fmt ? o.fmt(x.v) : sdNum(x.v))}</b><em>${o.share === false ? '' : sdPct(x.v, tot)}</em></div>`).join('')}</div>`;
}
function sdCols(items, o = {}) {
  const L = items.slice(0, 30);
  if (!L.length || !L.some(x => x.v > 0)) return '';
  const W = o.w || 640, H = o.h || (o.w ? 130 : 150), n = L.length, bw = Math.min(64, (W - 16) / n), P = { l: (W - bw * n) / 2, r: 8, t: 14, b: 32 }, max = Math.max(1, ...L.map(x => x.v));
  const bars = L.map((x, i) => { const h = (x.v / max) * (H - P.t - P.b), X = P.l + i * bw + bw * .12; return `<rect x="${X.toFixed(1)}" y="${(H - P.b - h).toFixed(1)}" width="${(bw * .76).toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" rx="3" class="sd-col"><title>${sdEsc(x.l + ': ' + (o.fmt ? o.fmt(x.v) : sdNum(x.v)))}</title></rect>${x.v && n <= 16 ? `<text x="${(X + bw * .38).toFixed(1)}" y="${(H - P.b - h - 3).toFixed(1)}" class="sd-ax" text-anchor="middle">${sdEsc(sdNum(x.v))}</text>` : ''}`; }).join('');
  const tick = Math.max(1, Math.ceil(n / 12)), lab = L.map((x, i) => i % tick === 0 ? `<text x="${(P.l + i * bw + bw / 2).toFixed(1)}" y="${H - 12}" class="sd-ax" text-anchor="middle">${sdEsc(String(x.l).slice(0, 12))}</text>` : '').join('');
  return `<figure class="sd-fig"><svg viewBox="0 0 ${W} ${H}" class="sd-svg" role="img" aria-label="${sdEsc(o.label || '')}">${bars}${lab}</svg></figure>`;
}
function sdHeat(cells) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(sdT), max = Math.max(.01, ...cells.map(c => +c[2] || 0)), cw = 24, ch = 20, L = 40, T = 18, W = L + 24 * cw + 4, H = T + 7 * ch + 4;
  const r = cells.map(([d, h, v]) => `<rect x="${L + h * cw + 1}" y="${T + d * ch + 1}" width="${cw - 2}" height="${ch - 2}" rx="4" style="fill:var(--sd-c0);fill-opacity:${(0.06 + 0.94 * (+v || 0) / max).toFixed(3)}"><title>${sdEsc(days[d] + ' ' + String(h).padStart(2, '0') + ':00 · ' + sdNum(v, 2))}</title></rect>`).join('');
  const hl = [0, 3, 6, 9, 12, 15, 18, 21].map(h => `<text x="${L + h * cw + cw / 2}" y="12" class="sd-ax" text-anchor="middle">${String(h).padStart(2, '0')}</text>`).join('');
  const dl = days.map((d, i) => `<text x="${L - 6}" y="${T + i * ch + 14}" class="sd-ax" text-anchor="end">${sdEsc(d)}</text>`).join('');
  return `<figure class="sd-fig"><svg viewBox="0 0 ${W} ${H}" class="sd-svg sd-heat" role="img" aria-label="${sdEsc(sdT('Players by hour of day and day of week'))}">${hl}${dl}${r}</svg></figure>`;
}
function sdFunnel(steps) {
  const top = Math.max(1, ...steps.map(s => s.n));
  return `<div class="sd-fun">${steps.map((s, i) => `<div class="sd-fs" style="--w:${(100 * s.n / top).toFixed(1)}%"><span>${sdEsc(s.l)}</span><b>${sdNum(s.n)}</b><em>${i ? sdTf('{p} kept, {q} left', { p: sdPct(s.n, steps[i - 1].n), q: sdNum(Math.max(0, steps[i - 1].n - s.n)) }) : ''}</em></div>`).join('')}</div>`;
}
const sdKpis = list => `<div class="sd-kpis">${list.map(k => `<div class="sd-kpi"><span>${sdEsc(k[0])}</span><b>${sdEsc(k[1])}</b>${k[2] ? `<em>${sdEsc(k[2])}</em>` : ''}</div>`).join('')}</div>`;
function sdTableHtml(id, t) {
  const so = SD.sort[id] || { k: t.sort || (t.cols.find(c => c.num) || t.cols[0]).k, d: t.sort ? (t.dir || -1) : -1 };
  const sk = (t.cols.find(c => c.k === so.k) || {}).sk || so.k, nv = v => typeof v === 'number' ? v : typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim()) ? +v : null;
  const rows = t.rows.slice().sort((a, b) => { const x = a[sk], y = b[sk], u = nv(x), w = nv(y); const r = typeof x === 'number' || typeof y === 'number' || (u != null && w != null) ? (u || 0) - (w || 0) : String(x == null ? '' : x).localeCompare(String(y == null ? '' : y), sdLang(), { numeric: true }); return r * so.d; });
  const lim = SD.open[id] ? rows.length : Math.min(rows.length, t.lim || 15);
  const body = rows.slice(0, lim).map(r => `<tr>${t.cols.map(c => { const v = c.html ? '' : c.f ? c.f(r[c.k], r) : r[c.k] == null ? '–' : r[c.k]; return `<td class="${c.num ? 'sd-n' : /^\d{4}-\d\d-\d\d/.test(v) ? 'sd-d' : ''}">${c.html ? c.html(r) : sdEsc(typeof v === 'string' ? v.replace(/(\w)-(?=\w)/g, '$1‑') : v)}</td>`; }).join('')}</tr>`).join('');
  const more = rows.length > lim ? `<button type="button" class="sd-more" data-sdm="${sdEsc(id)}">${sdEsc(sdTf('Show all {n} rows', { n: sdNum(rows.length) }))}</button>` : '';
  return `<div class="sd-tw">${t.title ? `<h4 class="sd-tt">${sdEsc(t.title)}</h4>` : ''}<div class="sd-ts"><table class="sd-tab" data-sdt="${sdEsc(id)}"><thead><tr>${t.cols.map(c => `<th class="${c.num ? 'sd-n' : ''}" aria-sort="${c.k === so.k ? (so.d > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-sdk="${sdEsc(c.k)}">${sdEsc(c.t)}${c.k === so.k ? (so.d > 0 ? ' ▲' : ' ▼') : ''}</button></th>`).join('')}</tr></thead><tbody>${body || `<tr><td colspan="${t.cols.length}" class="sd-none">${sdEsc(sdT('No data for these filters yet.'))}</td></tr>`}</tbody></table></div>${more}</div>`;
}
const cG = { k: 'game', t: 'Game', f: v => sdGame(v) };
const cN = (k, t, f) => ({ k, t, num: true, f: f || (v => sdNum(v)) });
const cS = (k, t, f) => ({ k, t, f });
const gRows = (I, f, extra) => [...I.byG(f).values()].map(x => Object.assign({ game: x.g, n: x.n, s: x.s }, extra ? extra(x) : {}));
const vRows = (I, f, lab) => { const L = I.byV(f), tot = L.reduce((a, x) => a + x.n, 0); return L.map(x => ({ v: lab ? lab(x.v) : x.v, raw: x.v, n: x.n, s: x.s, sh: tot ? 100 * x.n / tot : 0 })); };
const shCol = { k: 'sh', t: 'Share', num: true, f: v => sdNum(v, 1) + ' %' };
const bkItems = (I, f, u) => I.byV(f).sort((a, b) => sdBkOrd(a.v) - sdBkOrd(b.v)).map(x => ({ l: sdBk(x.v, u), v: x.n, raw: x.v }));
const bkTable = (I, f, u, t) => ({ title: t, cols: [Object.assign(cS('l', 'Range'), { sk: 'o' }), cN('v', 'Count'), shCol], sort: 'o', dir: 1, rows: (() => { const L = bkItems(I, f, u), tot = L.reduce((a, x) => a + x.v, 0); return L.map((x, i) => ({ l: x.l, v: x.v, sh: tot ? 100 * x.v / tot : 0, o: i })); })() });
const bkPct = (I, f, p) => { const L = I.byV(f).sort((a, b) => sdBkOrd(a.v) - sdBkOrd(b.v)), tot = L.reduce((a, x) => a + x.n, 0); let c = 0; for (const x of L) { c += x.n; if (c >= p * tot) return x.v; } return null; };
const gameSum = (I, f) => { const m = new Map(); I.fam(f).forEach(x => { const o = m.get(x.g) || { n: 0, s: 0, c: {} }; o.n += x.n; o.s += x.s; o.c[x.v] = (o.c[x.v] || 0) + x.n; m.set(x.g, o); }); return m; };
const dayLab = I => I.days.map(d => d.slice(5));
const M = [];
const def = (n, g, t, d, nf, draw) => M.push({ n, g, t, d, nf, draw });

def(1, 'act', 'Daily, weekly and monthly active players', 'Distinct players active on each day, in the 7 days and in the 30 days up to that day.', [], I => {
  const by = new Map((I.d.act || []).map(a => [a.d, a])), A = I.days.map(d => by.get(d) || { d, dau: 0, wau: 0, mau: 0 }), last = A[A.length - 1] || {};
  const avg = A.reduce((a, x) => a + x.dau, 0) / Math.max(1, A.length);
  return { html: sdKpis([[sdT('Active today'), sdNum(last.dau || 0)], [sdT('Last 7 days'), sdNum(last.wau || 0)], [sdT('Last 30 days'), sdNum(last.mau || 0)], [sdT('Average per day'), sdNum(avg, 1)], [sdT('Stickiness'), sdPct(last.dau || 0, last.mau || 0), sdT('active today among the last 30 days')]]) + sdLine([{ t: sdT('Daily'), v: A.map(x => x.dau) }, { t: sdT('Weekly'), v: A.map(x => x.wau) }, { t: sdT('Monthly'), v: A.map(x => x.mau) }], dayLab(I)),
    tables: [{ cols: [cS('d', 'Day'), cN('dau', 'Daily'), cN('wau', 'Weekly'), cN('mau', 'Monthly')], sort: 'd', dir: -1, rows: A.filter(x => x.dau || x.wau || x.mau) }] };
});
def(2, 'act', 'Retention after 1, 7 and 30 days', 'For each week of sign-up (first visit for players without an account): the share who came back exactly 1, 7 and 30 days later.', ['game'], I => {
  const R = (I.d.ret || []).map(r => ({ wk: r.wk, n: r.n, d1: r.e1 ? 100 * r.r1 / r.e1 : null, d7: r.e7 ? 100 * r.r7 / r.e7 : null, d30: r.e30 ? 100 * r.r30 / r.e30 : null, r1: r.r1, r7: r.r7, r30: r.r30 }));
  const w = (k, e) => { const t = (I.d.ret || []).reduce((a, r) => [a[0] + (r['r' + k] || 0), a[1] + (r['e' + k] || 0)], [0, 0]); return sdPct(t[0], t[1]); };
  const pf = v => v == null ? sdT('not yet') : sdNum(v, 1) + ' %';
  return { html: sdKpis([[sdT('Day 1'), w(1)], [sdT('Day 7'), w(7)], [sdT('Day 30'), w(30)], [sdT('New players'), sdNum(R.reduce((a, r) => a + r.n, 0))]]),
    tables: [{ cols: [cS('wk', 'Week of sign-up'), cN('n', 'New players'), cN('d1', 'Day 1', pf), cN('d7', 'Day 7', pf), cN('d30', 'Day 30', pf)], sort: 'wk', dir: -1, rows: R }] };
});
def(3, 'act', 'Session start, end and length', 'A session ends after 30 minutes without activity. Its length runs from the first to the last event, or is the length the browser reported if that is longer.', ['game'], I => {
  const t = I.tot('m3.n'), hrs = [...Array(24).keys()].map(h => ({ l: String(h).padStart(2, '0'), v: I.val('m3.h0', String(h)).n, e: I.val('m3.h1', String(h)).n }));
  return { html: sdKpis([[sdT('Sessions'), sdNum(t.n)], [sdT('Average length'), sdDur(sdAvg(t.s, t.n))], [sdT('Half are shorter than'), sdBk(bkPct(I, 'm3.b', .5) || '?', 'sec')], [sdT('Total time on the site'), sdDur(t.s)]]) + sdLine([{ t: sdT('Sessions'), v: I.day('m3.n').map(x => x.n) }], dayLab(I)) + `<div class="sd-two"><div><h4 class="sd-tt">${sdEsc(sdT('Length'))}</h4>${sdCols(bkItems(I, 'm3.b', 'sec'), { w: 320 })}</div><div><h4 class="sd-tt">${sdEsc(sdT('Start hour'))}</h4>${sdCols(hrs, { label: sdT('Start hour'), w: 320 })}</div></div>`,
    tables: [bkTable(I, 'm3.b', 'sec', sdT('Length')), { title: sdT('Start and end hour'), cols: [cS('l', 'Hour'), cN('v', 'Sessions started'), cN('e', 'Sessions ended')], sort: 'l', dir: 1, rows: hrs.filter(x => x.v || x.e) }] };
});
def(4, 'act', 'Screens per session, entry and exit screen', 'Screens are the home page, a game, the legal pages and the dashboard.', ['game'], I => {
  const t = I.tot('m4.scr'), lab = v => ({ home: sdT('Home'), game: sdT('Game'), legal: sdT('Legal pages'), admin: sdT('Dashboard'), '?': sdT('Unknown') }[v] || v);
  return { html: sdKpis([[sdT('Screens per session'), sdNum(sdAvg(t.s, t.n), 2)], [sdT('Sessions'), sdNum(t.n)]]),
    tables: [{ title: sdT('Entry screen'), cols: [cS('v', 'Screen'), cN('n', 'Sessions'), shCol], rows: vRows(I, 'm4.ent', lab) }, { title: sdT('Exit screen'), cols: [cS('v', 'Screen'), cN('n', 'Sessions'), shCol], rows: vRows(I, 'm4.ext', lab) }] };
});
def(5, 'act', 'Activity by hour of day and day of week', 'Average number of distinct players active in each hour (Paris time).', [], I => {
  const H = I.d.heat || [], rows = H.map(([d, h, v]) => ({ d: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(sdT)[d], o: d * 24 + h, h: String(h).padStart(2, '0') + ':00', v: +v }));
  return { html: sdHeat(H), tables: [{ cols: [cS('d', 'Day'), cS('h', 'Hour'), cN('v', 'Average players', v => sdNum(v, 2))], sort: 'v', rows: rows.filter(r => r.v > 0) }] };
});
def(6, 'act', 'Peak concurrent players', 'Players online at the same time, counted by the server every second: now, the highest second and minute of the last 48 hours, each day and of all time, per game when a game is chosen.', ['cc', 'dev', 'acct'], I => {
  const m = I.d.m6 || {}, D = m.days || [], by = new Map(D.map(x => [x.d, x])), tm = t => t ? new Date(t).toLocaleString(sdLang()) : '';
  const h1 = (m.h1 || []).map(([t, n]) => ({ t: new Date(t * 1000).toLocaleTimeString(sdLang(), { hour: '2-digit', minute: '2-digit' }), n }));
  return { html: sdKpis([[sdT('Online now'), sdNum(m.now || 0)], [sdT('All-time peak'), m.best ? sdNum(m.best.n) : '–', m.best ? tm(m.best.at) : ''], [sdT('Highest second, 48 h'), m.sec ? sdNum(m.sec.n) : '–', m.sec ? tm(m.sec.at) : ''], [sdT('Highest minute, 48 h'), m.min ? sdNum(m.min.n) : '–', m.min ? tm(m.min.at) : ''], [sdT('Highest day in this period'), sdNum(Math.max(0, ...D.map(x => x.n)))]]) + sdLine([{ t: sdT('Daily peak'), v: I.days.map(d => (by.get(d) || {}).n || 0) }], dayLab(I)) + (h1.length ? `<h4 class="sd-tt">${sdEsc(sdT('Last hour, per minute'))}</h4>` + sdLine([{ t: sdT('Players'), v: h1.map(x => x.n) }], h1.map(x => x.t), { h: 130 }) : ''),
    tables: [{ title: sdT('Daily peak'), cols: [cS('d', 'Day'), cN('n', 'Players'), cS('t', 'Time')], sort: 'd', dir: -1, rows: D.map(x => ({ d: x.d, n: x.n, t: x.at ? new Date(x.at).toLocaleTimeString(sdLang(), { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '' })) }, { title: sdT('Online now per game'), cols: [cG, cN('n', 'Players')], rows: (m.games || []).map(x => ({ game: x.g, n: x.n })) }] };
});
def(7, 'act', 'Where visitors came from', 'The website that linked to the site, or direct when there was none.', ['game'], I => {
  const R = vRows(I, 'm7', v => v === 'direct' ? sdT('Direct') : v);
  return { html: sdBars(R.map(x => ({ l: x.v, v: x.n }))), tables: [{ cols: [cS('v', 'Source'), cN('n', 'Sessions'), shCol], rows: R }] };
});
def(8, 'act', 'Time from arriving to the first game', 'Time between the start of a session and the first game started in it.', ['game'], I => {
  const t = I.tot('m8.t'), no = I.tot('m8.none').n;
  return { html: sdKpis([[sdT('Average'), sdDur(sdAvg(t.s, t.n))], [sdT('Half start within'), sdBk(bkPct(I, 'm8.b', .5) || '?', 'sec')], [sdT('Sessions that started a game'), sdPct(t.n, t.n + no)]]) + sdCols(bkItems(I, 'm8.b', 'sec')), tables: [bkTable(I, 'm8.b', 'sec')] };
});
def(9, 'games', 'Game opened compared with game started', 'Opened: the game page was opened. Loaded: the game started. Played: the player pressed a key or touched it. Failed: the game could not load or start.', [], I => {
  const o = I.byG('m9.open'), l = I.byG('m9.launch'), p = I.byG('m9.play'), f = I.byG('m9.fail'), ids = new Set([...o.keys(), ...l.keys(), ...f.keys()]);
  const rows = [...ids].map(g => { const a = (o.get(g) || {}).n || 0, b = (l.get(g) || {}).n || 0, c = (p.get(g) || {}).n || 0, e = (f.get(g) || {}).n || 0; return { game: g, o: a, l: b, p: c, f: e, r: a ? 100 * e / a : 0 }; });
  const T = k => rows.reduce((a, r) => a + r[k], 0);
  return { html: sdKpis([[sdT('Opened'), sdNum(T('o'))], [sdT('Loaded'), sdNum(T('l'))], [sdT('Played'), sdNum(T('p'))], [sdT('Failed'), sdNum(T('f')), sdPct(T('f'), T('o'))]]) + sdLine([{ t: sdT('Opened'), v: I.day('m9.open').map(x => x.n) }, { t: sdT('Played'), v: I.day('m9.play').map(x => x.n) }, { t: sdT('Failed'), v: I.day('m9.fail').map(x => x.n) }], dayLab(I)),
    tables: [{ cols: [cG, cN('o', 'Opened'), cN('l', 'Loaded'), cN('p', 'Played'), cN('f', 'Failed'), cN('r', 'Failed share', v => sdNum(v, 1) + ' %')], rows }] };
});
def(10, 'games', 'Load time per game', 'Time from opening a game to the moment it started.', [], I => {
  const rows = [...gameSum(I, 'm10.b').entries()].map(([g, x]) => { const t = (I.byG('m10.t').get(g) || { n: 0, s: 0 }); const c = Object.entries(x.c).sort((a, b) => sdBkOrd(a[0]) - sdBkOrd(b[0])); let k = 0, med = null; for (const [v, n] of c) { k += n; if (med == null && k >= x.n / 2) med = v; } return { game: g, n: t.n, a: sdAvg(t.s, t.n), m: med, sl: c.filter(([v]) => sdBkOrd(v) > 4000).reduce((a, [, n]) => a + n, 0) }; });
  const t = I.tot('m10.t');
  return { html: sdKpis([[sdT('Average'), sdMs(sdAvg(t.s, t.n))], [sdT('Half load within'), sdBk(bkPct(I, 'm10.b', .5) || '?', 'ms')], [sdT('Loads'), sdNum(t.n)]]) + sdCols(bkItems(I, 'm10.b', 'ms')),
    tables: [{ cols: [cG, cN('n', 'Loads'), cN('a', 'Average', sdMs), cS('m', 'Half within', v => v ? sdBk(v, 'ms') : '–'), cN('sl', 'Over 4 s')], rows }] };
});
def(11, 'games', 'Playtime per game per session', 'Time spent in each game during one session, counting only time with the page visible and the player active.', [], I => {
  const rows = gRows(I, 'm11.t', x => ({ a: sdAvg(x.s, x.n) }));
  const t = I.tot('m11.t');
  return { html: sdKpis([[sdT('Total playtime'), sdDur(t.s)], [sdT('Average per game per session'), sdDur(sdAvg(t.s, t.n))]]) + sdBars(rows.sort((a, b) => b.s - a.s).map(r => ({ l: sdGame(r.game), v: r.s })), { fmt: sdDur }),
    tables: [{ cols: [cG, cN('n', 'Sessions'), cN('s', 'Total', sdDur), cN('a', 'Average per session', sdDur)], sort: 's', rows }, bkTable(I, 'm11.b', 'sec', sdT('Time per game per session'))] };
});
def(12, 'games', 'Rounds started, finished and abandoned', 'A round is finished when the game shows its result screen. Abandoned: the player left or restarted during a round.', [], I => {
  const s = I.byG('m12.start'), f = I.byG('m12.fin'), a = I.byG('m12.ab');
  const rows = [...s.keys()].map(g => { const x = (s.get(g) || {}).s || 0, y = (f.get(g) || {}).s || 0, z = (a.get(g) || {}).s || 0; return { game: g, st: x, fi: y, ab: z, r: x ? 100 * z / x : 0 }; });
  const T = k => rows.reduce((q, r) => q + r[k], 0);
  return { html: sdKpis([[sdT('Started'), sdNum(T('st'))], [sdT('Finished'), sdNum(T('fi'))], [sdT('Abandoned'), sdNum(T('ab')), sdPct(T('ab'), T('st'))]]),
    tables: [{ cols: [cG, cN('st', 'Started'), cN('fi', 'Finished'), cN('ab', 'Abandoned'), cN('r', 'Abandoned share', v => sdNum(v, 1) + ' %')], rows }] };
});
def(13, 'games', 'Where players quit', 'The level, wave or stage reached when the player left the game, and the score shown at that moment.', [], I => {
  const L = gameSum(I, 'm13.lv'), W = gameSum(I, 'm13.why'), last = I.byG('m13.last');
  const rows = [...L.entries()].map(([g, x]) => { const lv = Object.entries(x.c).filter(([v]) => v !== 'none'), n = lv.reduce((a, [, c]) => a + c, 0), top = lv.sort((a, b) => b[1] - a[1])[0], w = (W.get(g) || { c: {} }).c, ls = last.get(g); return { game: g, n: x.n, wl: n, top: top ? top[0] : null, tn: top ? top[1] : 0, ex: w.exit || 0, cl: w.close || 0, rs: w.restart || 0, sc: ls ? sdAvg(ls.s, ls.n) : null }; });
  const g = SD.st.game || (rows.sort((a, b) => b.wl - a.wl)[0] || {}).game, x = L.get(g);
  const dist = x ? Object.entries(x.c).filter(([v]) => v !== 'none').sort((a, b) => (parseFloat(a[0]) || 99) - (parseFloat(b[0]) || 99)).map(([v, n]) => ({ l: v, v: n })) : [];
  return { html: (dist.length ? `<h4 class="sd-tt">${sdEsc(sdTf('Level when leaving · {g}', { g: sdGame(g) }))}</h4>` + sdCols(dist) : ''),
    tables: [{ cols: [cG, cN('n', 'Quits'), cN('wl', 'With a level'), cS('top', 'Most common level'), cN('tn', 'Quits there'), cN('sc', 'Average score at quit'), cN('ex', 'Left the game'), cN('cl', 'Closed the page'), cN('rs', 'Restarted')], rows }] };
});
def(14, 'games', 'Difficulty chosen and win rate', 'The difficulty or computer level picked in the game menu, and the share of finished rounds won.', [], I => {
  const n = I.fam('m14.n'), l = I.fam('m14.l'), key = x => x.g + '|' + x.v, ls = new Map(l.map(x => [key(x), x]));
  const rows = n.map(x => { const y = ls.get(key(x)) || { s: 0 }, w = x.s, lo = y.s; return { game: x.g, dif: x.v === '-' ? sdT('No difficulty') : x.v.replace(/^[a-z]+=/, ''), n: x.n, w, l: lo, r: w + lo ? 100 * w / (w + lo) : null }; });
  return { html: '', tables: [{ cols: [cG, cS('dif', 'Difficulty'), cN('n', 'Game visits'), cN('w', 'Rounds won'), cN('l', 'Rounds lost'), cN('r', 'Win rate', v => v == null ? '–' : sdNum(v, 1) + ' %')], sort: 'n', rows }] };
});
def(15, 'games', 'Score distribution per game', 'Scores submitted at the end of rounds, grouped on a scale of powers of ten.', [], I => {
  const S = gameSum(I, 'm15.b'), sums = I.byG('m15.b');
  const fx = v => { const a = Math.pow(10, +v), b = Math.pow(10, +v + .25); return sdNum(a, a < 10 ? 1 : 0) + '–' + sdNum(b, b < 10 ? 1 : 0); };
  const rows = [...S.entries()].map(([g, x]) => { const c = Object.entries(x.c).sort((a, b) => +a[0] - +b[0]); let k = 0, med = null, p9 = null; for (const [v, n] of c) { k += n; if (med == null && k >= x.n / 2) med = v; if (p9 == null && k >= x.n * .9) p9 = v; } return { game: g, n: x.n, a: sdAvg((sums.get(g) || {}).s || 0, x.n), m: med, p: p9 }; });
  const g = SD.st.game || (rows.sort((a, b) => b.n - a.n)[0] || {}).game, x = S.get(g);
  const dist = x ? Object.entries(x.c).sort((a, b) => +a[0] - +b[0]).map(([v, n]) => ({ l: fx(v), v: n })) : [];
  return { html: dist.length ? `<h4 class="sd-tt">${sdEsc(sdGame(g))}</h4>` + sdCols(dist) : '', tables: [{ cols: [cG, cN('n', 'Scores'), cN('a', 'Average'), cS('m', 'Median range', v => v == null ? '–' : fx(v)), cS('p', 'Top 10 % from', v => v == null ? '–' : fx(v))], rows }] };
});
def(16, 'games', 'Played alone, against bots or online', 'Worked out from the mode picked in the game and from party events. Offline means a game that has other players was played without a party, without a clear computer or local mode.', [], I => {
  const lab = v => ({ solo: sdT('Alone'), bots: sdT('Against the computer'), local: sdT('Two players on one device'), online: sdT('Online'), offline: sdT('Offline, mode not known'), unknown: sdT('Not recorded') }[v] || v);
  const V = vRows(I, 'm16', lab), S = gameSum(I, 'm16');
  return { html: sdBars(V.map(x => ({ l: x.v, v: x.n }))), tables: [{ cols: [cG, cN('n', 'Game visits'), cN('solo', 'Alone'), cN('bots', 'Computer'), cN('local', 'Local'), cN('online', 'Online'), cN('offline', 'Offline')], rows: [...S.entries()].map(([g, x]) => ({ game: g, n: x.n, solo: x.c.solo || 0, bots: x.c.bots || 0, local: x.c.local || 0, online: x.c.online || 0, offline: x.c.offline || 0 })) }] };
});
def(17, 'games', 'Restarts within a session', 'How often players pressed Restart, per game.', [], I => {
  const rows = gRows(I, 'm17', x => ({ a: sdAvg(x.s, x.n) })), t = I.tot('m17');
  return { html: sdKpis([[sdT('Restarts'), sdNum(t.s)], [sdT('Sessions with a restart'), sdNum(t.n)], [sdT('Restarts per such session'), sdNum(sdAvg(t.s, t.n), 2)]]), tables: [{ cols: [cG, cN('n', 'Sessions with a restart'), cN('s', 'Restarts'), cN('a', 'Per session', v => sdNum(v, 2))], sort: 's', rows }] };
});
const SRC = v => ({ rail: sdT('Continue playing'), fav: sdT('Favourites'), shelf: sdT('Category rows'), grid: sdT('All games'), side: sdT('Side list'), gotd: sdT('Game of the day'), more: sdT('More like this'), search: sdT('Search'), random: sdT('Random game'), link: sdT('Link'), '?': sdT('Unknown') }[v] || v);
def(18, 'games', 'Cover shown compared with cover clicked', 'A cover counts as shown when at least half of it stays on screen for one second.', [], I => {
  const sh = gameSum(I, 'm18.show'), ck = gameSum(I, 'm18.click'), ids = new Set([...sh.keys(), ...ck.keys()]);
  const rows = [...ids].map(g => { const a = (sh.get(g) || {}).n || 0, b = (ck.get(g) || {}).n || 0; return { game: g, a, b, r: a ? 100 * b / a : null }; });
  const src = new Map(); I.fam('m18.show').forEach(x => { const o = src.get(x.v) || { a: 0, b: 0 }; o.a += x.n; src.set(x.v, o); }); I.fam('m18.click').forEach(x => { const o = src.get(x.v) || { a: 0, b: 0 }; o.b += x.n; src.set(x.v, o); });
  const T = rows.reduce((q, r) => [q[0] + r.a, q[1] + r.b], [0, 0]);
  return { html: sdKpis([[sdT('Shown'), sdNum(T[0])], [sdT('Clicked'), sdNum(T[1])], [sdT('Click rate'), sdPct(T[1], T[0])]]),
    tables: [{ cols: [cG, cN('a', 'Shown'), cN('b', 'Clicked'), cN('r', 'Click rate', v => v == null ? '–' : sdNum(v, 1) + ' %')], sort: 'a', rows }, { title: sdT('By place on the page'), cols: [cS('v', 'Place'), cN('a', 'Shown'), cN('b', 'Clicked'), cN('r', 'Click rate', v => v == null ? '–' : sdNum(v, 1) + ' %')], rows: [...src.entries()].map(([v, x]) => ({ v: SRC(v), a: x.a, b: x.b, r: x.a ? 100 * x.b / x.a : null })) }] };
});
def(19, 'games', 'Continue playing, favourites, search and categories', 'Clicks on game covers by place, favourites added and removed, searches and category filters.', [], I => {
  const ck = vRows(I, 'm18.click', SRC), fav = I.byV('m19.fav'), fo = (fav.find(x => x.v === 'on') || {}).n || 0, ff = (fav.find(x => x.v === 'off') || {}).n || 0;
  return { html: sdKpis([[sdT('From Continue playing'), sdNum(I.val('m18.click', 'rail').n)], [sdT('Favourites added'), sdNum(fo)], [sdT('Favourites removed'), sdNum(ff)], [sdT('Searches'), sdNum(I.tot('m19.search').n)], [sdT('Search then Enter'), sdNum(I.tot('m19.search_go').n)]]) + sdBars(ck.map(x => ({ l: x.v, v: x.n }))),
    tables: [{ title: sdT('Clicks by place'), cols: [cS('v', 'Place'), cN('n', 'Clicks'), shCol], rows: ck }, { title: sdT('Category and filter use'), cols: [cS('v', 'Filter'), cN('n', 'Uses'), shCol], rows: vRows(I, 'm19.cat') }, { title: sdT('Sort order'), cols: [cS('v', 'Sort'), cN('n', 'Uses'), shCol], rows: vRows(I, 'm19.sort') }] };
});
def(20, 'games', 'Search terms and searches with no result', 'What players typed in the game search box (the 300 most frequent).', ['game'], I => {
  const R = I.byV('m20').map(x => ({ v: x.v, n: x.n, z: x.s }));
  const T = R.reduce((a, r) => [a[0] + r.n, a[1] + r.z], [0, 0]);
  return { html: sdKpis([[sdT('Searches'), sdNum(T[0])], [sdT('With no result'), sdNum(T[1]), sdPct(T[1], T[0])]]), tables: [{ cols: [cS('v', 'Term'), cN('n', 'Searches'), cN('z', 'No result')], rows: R }, { title: sdT('Searches with no result'), cols: [cS('v', 'Term'), cN('z', 'Searches')], sort: 'z', rows: R.filter(r => r.z > 0) }] };
});
def(21, 'games', 'Fullscreen and theater use', 'Times fullscreen was entered per game, and theater mode switched on or off.', [], I => {
  const th = I.byV('m21.th');
  return { html: sdKpis([[sdT('Fullscreen entered'), sdNum(I.tot('m21.fs').n)], [sdT('Theater switched on'), sdNum((th.find(x => x.v === 'on') || {}).n || 0)], [sdT('Theater switched off'), sdNum((th.find(x => x.v === 'off') || {}).n || 0)]]), tables: [{ cols: [cG, cN('n', 'Fullscreen')], rows: gRows(I, 'm21.fs') }] };
});
def(22, 'games', 'Achievements and milestones', 'New personal bests, and achievements announced by games that have them.', [], I => {
  const b = I.byG('m22.best'), a = I.byG('m22.ach'), ids = new Set([...b.keys(), ...a.keys()]);
  return { html: sdKpis([[sdT('New personal bests'), sdNum(I.tot('m22.best').n)], [sdT('Achievements'), sdNum(I.tot('m22.ach').n)]]), tables: [{ cols: [cG, cN('b', 'New bests'), cN('a', 'Achievements')], sort: 'b', rows: [...ids].map(g => ({ game: g, b: (b.get(g) || {}).n || 0, a: (a.get(g) || {}).n || 0 })) }] };
});
const envM = (n, t, d, f, lab) => def(n, 'dev', t, d, ['game'], I => { const R = vRows(I, f, lab); return { html: sdBars(R.map(x => ({ l: x.v, v: x.n }))), tables: [{ cols: [cS('v', t), cN('n', 'Sessions'), shCol], rows: R }] }; });
envM(23, 'Browser and version', 'One count per session.', 'm23');
envM(24, 'Operating system', 'One count per session.', 'm24');
def(25, 'dev', 'Device type, screen size and pixel density', 'One count per session.', ['game'], I => {
  const t = vRows(I, 'm25.t', v => ({ phone: sdT('Phone'), tablet: sdT('Tablet'), desktop: sdT('Computer'), unknown: sdT('Unknown') }[v] || v));
  return { html: sdBars(t.map(x => ({ l: x.v, v: x.n }))), tables: [{ title: sdT('Device type'), cols: [cS('v', 'Type'), cN('n', 'Sessions'), shCol], rows: t }, { title: sdT('Screen size'), cols: [cS('v', 'Screen'), cN('n', 'Sessions'), shCol], rows: vRows(I, 'm25.res') }, { title: sdT('Pixel density'), cols: [cS('v', 'Pixels per point'), cN('n', 'Sessions'), shCol], rows: vRows(I, 'm25.dpr') }] };
});
def(26, 'dev', 'Graphics card family', 'Vendor and broad tier only, worked out on the server from the name the browser reports.', ['game'], I => {
  const tier = { discrete: sdT('Separate card'), integrated: sdT('Built in'), mobile: sdT('Phone or tablet chip'), software: sdT('No graphics card (software)'), unknown: sdT('Unknown') };
  const R = vRows(I, 'm26').map(x => { const [v, t] = String(x.raw).split('|'); return Object.assign(x, { ven: v, tier: tier[t] || t }); });
  return { html: sdBars(R.map(x => ({ l: x.ven + ' · ' + x.tier, v: x.n }))), tables: [{ cols: [cS('ven', 'Vendor'), cS('tier', 'Tier'), cN('n', 'Sessions'), shCol], rows: R }] };
});
def(27, 'dev', 'Processor cores and device memory', 'Cores in groups, and memory as the browser rounds it.', ['game'], I => {
  const cl = v => ({ '<3': '1–2', '<5': '3–4', '<9': '5–8', '<17': '9–16', '>=17': '17+', '?': sdT('Unknown') }[v] || v);
  return { html: '', tables: [{ title: sdT('Processor cores'), cols: [cS('v', 'Cores'), cN('n', 'Sessions'), shCol], rows: vRows(I, 'm27.c', cl) }, { title: sdT('Device memory'), cols: [cS('v', 'Memory'), cN('n', 'Sessions'), shCol], rows: vRows(I, 'm27.m', v => v === '?' ? sdT('Unknown') : v + ' GB') }] };
});
def(28, 'dev', 'Frame rate and slow frames per game', 'Average frames per second while playing, the share of frames slower than 34 ms and freezes longer than 100 ms.', [], I => {
  const fr = I.byG('m28.fr'), ft = I.byG('m28.ft'), sl = I.byG('m28.sl'), lf = I.byG('m28.lf');
  const rows = [...fr.keys()].map(g => { const a = (fr.get(g) || {}).s || 0, b = (ft.get(g) || {}).s || 0; return { game: g, n: (fr.get(g) || {}).n || 0, fps: b ? a / b : null, sl: a ? 100 * ((sl.get(g) || {}).s || 0) / a : null, lf: (lf.get(g) || {}).s || 0 }; });
  const A = I.tot('m28.fr').s, B = I.tot('m28.ft').s;
  return { html: sdKpis([[sdT('Average frame rate'), B ? sdNum(A / B, 1) + ' fps' : '–'], [sdT('Slow frames'), sdPct(I.tot('m28.sl').s, A)], [sdT('Freezes'), sdNum(I.tot('m28.lf').s)]]) + sdCols(bkItems(I, 'm28.b', 'num').map(x => Object.assign(x, { l: x.l + ' fps' }))),
    tables: [{ cols: [cG, cN('n', 'Samples'), cN('fps', 'Frames per second', v => v == null ? '–' : sdNum(v, 1)), cN('sl', 'Slow frames', v => v == null ? '–' : sdNum(v, 2) + ' %'), cN('lf', 'Freezes')], sort: 'n', rows }] };
});
def(29, 'dev', 'Memory use after ten minutes', 'Script memory used by the page after ten minutes, where the browser reports it (Chrome and Edge).', [], I => {
  const t = I.tot('m29.t');
  return { html: sdKpis([[sdT('Average'), sdMb(sdAvg(t.s, t.n))], [sdT('Samples'), sdNum(t.n)]]) + sdCols(bkItems(I, 'm29.b', 'mb')), tables: [{ cols: [cG, cN('n', 'Samples'), cN('a', 'Average', sdMb)], rows: gRows(I, 'm29.t', x => ({ a: sdAvg(x.s, x.n) })) }, bkTable(I, 'm29.b', 'mb')] };
});
def(30, 'dev', 'Page load timings', 'Time to first byte, first paint, first contentful paint and largest contentful paint of the site page.', ['game'], I => {
  const K = [['ttfb', 'Time to first byte'], ['fp', 'First paint'], ['fcp', 'First contentful paint'], ['lcp', 'Largest contentful paint']];
  const rows = K.map(([k, l]) => { const L = I.byV('m30.' + k), n = L.reduce((a, x) => a + x.n, 0), s = L.reduce((a, x) => a + x.s, 0); return { k: sdT(l), n, a: sdAvg(s, n), m: bkPct(I, 'm30.' + k, .5), p: bkPct(I, 'm30.' + k, .75) }; });
  return { html: `<h4 class="sd-tt">${sdEsc(sdT('Largest contentful paint'))}</h4>` + sdCols(bkItems(I, 'm30.lcp', 'ms')), tables: [{ cols: [cS('k', 'Measure'), cN('n', 'Pages'), cN('a', 'Average', sdMs), cS('m', 'Half within', v => v ? sdBk(v, 'ms') : '–'), cS('p', 'Three quarters within', v => v ? sdBk(v, 'ms') : '–')], sort: 'o', rows: rows.map((r, i) => Object.assign(r, { o: -i })) }] };
});
def(31, 'dev', 'Connection type and rough speed', 'As reported by the browser (Chrome, Edge and Android only).', ['game'], I => ({ html: '', tables: [
  { title: sdT('Effective type'), cols: [cS('v', 'Type'), cN('n', 'Sessions'), shCol], rows: vRows(I, 'm31.net', v => v === '?' ? sdT('Unknown') : v) },
  { title: sdT('Connection'), cols: [cS('v', 'Connection'), cN('n', 'Sessions'), shCol], rows: vRows(I, 'm31.ct', v => v === '?' || v === 'unknown' ? sdT('Unknown') : v) },
  bkTable(I, 'm31.dl', 'mbps', sdT('Download speed')), bkTable(I, 'm31.rtt', 'ms0', sdT('Round trip'))] }));
def(32, 'dev', 'Script errors per game', 'Errors grouped by message, with the newest stack trace and the browsers where they happened.', [], I => {
  const E = (I.d.errs || []), byK = new Map(E.map(e => [e.k + '|' + e.game, e]));
  const rows = I.fam('m32').map(x => { const e = byK.get('m32:' + x.v + '|' + x.g) || {}; return { v: x.v, game: x.g, n: x.n, at: e.at || '', stk: e.stk || '', src: e.src ? e.src + (e.line ? ':' + e.line : '') : '' }; });
  return { html: sdKpis([[sdT('Errors'), sdNum(rows.reduce((a, r) => a + r.n, 0))], [sdT('Different errors'), sdNum(rows.length)]]),
    tables: [{ cols: [{ k: 'v', t: 'Error', html: r => `<details class="sd-det"><summary>${sdEsc(r.v)}</summary>${r.src ? `<div class="sd-src">${sdEsc(r.src)}</div>` : ''}${r.stk ? `<pre class="sd-stk">${sdEsc(r.stk.split(' | ').join('\n'))}</pre>` : `<div class="sd-src">${sdEsc(sdT('No stack trace recorded'))}</div>`}</details>` }, cG, cN('n', 'Count'), cS('at', 'Newest', v => v ? new Date(v).toLocaleString(sdLang()) : '–')], rows },
      { title: sdT('Browsers with errors'), cols: [cS('v', 'Browser'), cN('n', 'Errors'), shCol], rows: vRows(I, 'm32.br') }] };
});
const RT = v => ({ peerjs: sdT('Direct (PeerJS)'), 'rt-p2p': sdT('Direct (site signalling)'), 'rt-relay': sdT('Relayed through the site'), site: sdT('Site channel'), both: sdT('Both'), '?': sdT('Unknown') }[String(v).replace(/\+turn$/, '')] || v) + (/\+turn$/.test(v) ? ' + TURN' : '');
def(33, 'multi', 'Parties created, joined and failed', 'Per connection route. Failures are joins or hosts that gave up, with the reason.', [], I => {
  const cr = I.fam('m33.create').reduce((a, x) => a + x.n, 0), jn = I.fam('m33.join').reduce((a, x) => a + x.n, 0), fl = I.fam('m33.fail').reduce((a, x) => a + x.n, 0);
  return { html: sdKpis([[sdT('Created'), sdNum(cr)], [sdT('Joined'), sdNum(jn)], [sdT('Failed'), sdNum(fl)], [sdT('Retries'), sdNum(I.tot('m33.retry').n)]]) + sdLine([{ t: sdT('Created'), v: I.day('m33.create').map(x => x.n) }, { t: sdT('Joined'), v: I.day('m33.join').map(x => x.n) }, { t: sdT('Failed'), v: I.day('m33.fail').map(x => x.n) }], dayLab(I)),
    tables: [{ title: sdT('Created by route'), cols: [cS('v', 'Route'), cN('n', 'Parties'), shCol], rows: vRows(I, 'm33.create', RT) }, { title: sdT('Joined by route'), cols: [cS('v', 'Route'), cN('n', 'Joins'), shCol], rows: vRows(I, 'm33.join', RT) }, { title: sdT('Failures by reason'), cols: [cS('v', 'Reason'), cN('n', 'Failures'), shCol], rows: vRows(I, 'm33.fail') }, { title: sdT('Per game'), cols: [cG, cN('c', 'Created'), cN('j', 'Joined'), cN('f', 'Failed')], rows: (() => { const A = gameSum(I, 'm33.create'), B = gameSum(I, 'm33.join'), F = gameSum(I, 'm33.fail'); return [...new Set([...A.keys(), ...B.keys(), ...F.keys()])].map(g => ({ game: g, c: (A.get(g) || {}).n || 0, j: (B.get(g) || {}).n || 0, f: (F.get(g) || {}).n || 0 })); })() }] };
});
def(34, 'multi', 'Time to join a party', 'From pressing Join to being connected to the host.', [], I => {
  const t = I.tot('m34.t');
  return { html: sdKpis([[sdT('Average'), sdMs(sdAvg(t.s, t.n))], [sdT('Half join within'), sdBk(bkPct(I, 'm34.b', .5) || '?', 's1')], [sdT('Joins'), sdNum(t.n)]]) + sdCols(bkItems(I, 'm34.b', 's1')), tables: [{ cols: [cG, cN('n', 'Joins'), cN('a', 'Average', sdMs)], rows: gRows(I, 'm34.t', x => ({ a: sdAvg(x.s, x.n) })) }] };
});
def(35, 'multi', 'Connection route used', 'Direct between players, relayed through the site, or through a TURN relay.', [], I => {
  const R = vRows(I, 'm35', RT);
  return { html: sdBars(R.map(x => ({ l: x.v, v: x.n }))) + `<p class="sd-note">${sdEsc(sdT('TURN is shown once the party code reports it.'))}</p>`, tables: [{ cols: [cS('v', 'Route'), cN('n', 'Joins'), shCol], rows: R }] };
});
def(36, 'multi', 'Disconnects and reconnects per match', 'A match runs from creating or joining a party until it closes.', [], I => {
  const d = I.byG('m36.drop'), b = I.byG('m36.back'), td = I.tot('m36.drop'), tb = I.tot('m36.back');
  return { html: sdKpis([[sdT('Matches'), sdNum(td.n)], [sdT('Disconnects per match'), sdNum(sdAvg(td.s, td.n), 2)], [sdT('Reconnects per match'), sdNum(sdAvg(tb.s, tb.n), 2)]]), tables: [{ cols: [cG, cN('n', 'Matches'), cN('d', 'Disconnects'), cN('b', 'Reconnects')], rows: [...d.keys()].map(g => ({ game: g, n: d.get(g).n, d: d.get(g).s, b: (b.get(g) || {}).s || 0 })) }] };
});
def(37, 'multi', 'Party size and duration', 'Players when the match started, and how long the party lasted.', [], I => {
  const t = I.tot('m37.dur'), sz = I.byV('m37.size').sort((a, b) => +a.v - +b.v);
  return { html: sdKpis([[sdT('Average duration'), sdDur(sdAvg(t.s, t.n))], [sdT('Parties'), sdNum(t.n)]]) + `<div class="sd-two"><div><h4 class="sd-tt">${sdEsc(sdT('Players'))}</h4>${sdCols(sz.map(x => ({ l: x.v, v: x.n })), { w: 320 })}</div><div><h4 class="sd-tt">${sdEsc(sdT('Duration'))}</h4>${sdCols(bkItems(I, 'm37.b', 'sec'), { w: 320 })}</div></div>`,
    tables: [{ title: sdT('Players'), cols: [cS('v', 'Players'), cN('n', 'Matches'), shCol], rows: vRows(I, 'm37.size') }, bkTable(I, 'm37.b', 'sec', sdT('Duration'))] };
});
def(38, 'multi', 'Public and private parties, invites by message', 'Invites sent are counted on the server from party invite messages; accepted means the player joined from the invite card.', [], I => {
  const pu = I.tot('m38.pub').n, pr = I.tot('m38.priv').n, iv = I.tot('m38.inv').n, ac = I.tot('m38.acc').n;
  return { html: sdKpis([[sdT('Public parties'), sdNum(pu), sdPct(pu, pu + pr)], [sdT('Private parties'), sdNum(pr)], [sdT('Invites sent'), sdNum(iv)], [sdT('Invites accepted'), sdNum(ac), sdPct(ac, iv)]]), tables: [{ cols: [cG, cN('pu', 'Public'), cN('pr', 'Private'), cN('ac', 'Joined from an invite')], rows: (() => { const A = I.byG('m38.pub'), B = I.byG('m38.priv'), C = I.byG('m38.acc'); return [...new Set([...A.keys(), ...B.keys(), ...C.keys()])].filter(g => g).map(g => ({ game: g, pu: (A.get(g) || {}).n || 0, pr: (B.get(g) || {}).n || 0, ac: (C.get(g) || {}).n || 0 })); })() }] };
});
def(39, 'social', 'Friend requests sent and accepted', 'Counted on the server. Answer time is from the request to its answer.', ['game', 'cc', 'dev'], I => {
  const s = I.tot('m39.sent').n, a = I.tot('m39.accepted'), d = I.tot('m39.declined');
  return { html: sdKpis([[sdT('Sent'), sdNum(s)], [sdT('Accepted'), sdNum(a.n), sdPct(a.n, s)], [sdT('Declined'), sdNum(d.n)], [sdT('Average time to accept'), sdDur(sdAvg(a.s, a.n))]]) + sdLine([{ t: sdT('Sent'), v: I.day('m39.sent').map(x => x.n) }, { t: sdT('Accepted'), v: I.day('m39.accepted').map(x => x.n) }], dayLab(I)), tables: [{ cols: [cS('v', 'Answer'), cN('n', 'Requests'), cN('a', 'Average time', sdDur)], rows: [['accepted', 'Accepted'], ['declined', 'Declined']].map(([k, l]) => { const x = I.tot('m39.' + k); return { v: sdT(l), n: x.n, a: sdAvg(x.s, x.n) }; }) }] };
});
def(40, 'social', 'Messages sent per day', 'Counts only. The content of messages is never read for statistics.', ['game', 'cc', 'dev'], I => {
  const lab = v => ({ text: sdT('Text'), image: sdT('Picture'), file: sdT('File'), invite: sdT('Party invite'), join: sdT('Join request') }[v] || v);
  const R = vRows(I, 'm40', lab), D = I.day('m40');
  return { html: sdKpis([[sdT('Messages'), sdNum(R.reduce((a, r) => a + r.n, 0))], [sdT('Average per day'), sdNum(D.reduce((a, x) => a + x.n, 0) / Math.max(1, D.length), 1)]]) + sdLine([{ t: sdT('Messages'), v: D.map(x => x.n) }], dayLab(I)), tables: [{ cols: [cS('v', 'Type'), cN('n', 'Messages'), shCol], rows: R }, { title: sdT('Per day'), cols: [cS('d', 'Day'), cN('n', 'Messages')], sort: 'd', dir: -1, rows: I.days.map((d, i) => ({ d, n: D[i].n })).filter(x => x.n) }] };
});
def(41, 'social', 'Blocks and reports', 'Players blocked, and reports with the reason chosen.', ['game', 'cc', 'dev'], I => {
  const R = vRows(I, 'm41.rep');
  return { html: sdKpis([[sdT('Blocks'), sdNum(I.tot('m41.block').n)], [sdT('Reports'), sdNum(R.reduce((a, r) => a + r.n, 0))]]), tables: [{ cols: [cS('v', 'Reason'), cN('n', 'Reports'), shCol], rows: R }] };
});
def(42, 'social', 'Support tickets', 'Opened, time to the first staff reply and time to resolution (until the ticket was closed).', ['game', 'cc', 'dev'], I => {
  const o = I.tot('m42.open').n, r = I.tot('m42.reply'), z = I.tot('m42.res');
  return { html: sdKpis([[sdT('Opened'), sdNum(o)], [sdT('First staff replies'), sdNum(r.n)], [sdT('Average time to first reply'), sdDur(sdAvg(r.s, r.n))], [sdT('Resolved'), sdNum(z.n)], [sdT('Average time to resolution'), sdDur(sdAvg(z.s, z.n))]]) + sdLine([{ t: sdT('Opened'), v: I.day('m42.open').map(x => x.n) }, { t: sdT('Resolved'), v: I.day('m42.res').map(x => x.n) }], dayLab(I)), tables: [{ cols: [cS('v', 'Measure'), cN('n', 'Tickets'), cN('a', 'Average time', sdDur)], sort: 'o', dir: 1, rows: [{ o: 0, v: sdT('Opened'), n: o, a: null }, { o: 1, v: sdT('First staff replies'), n: r.n, a: sdAvg(r.s, r.n) }, { o: 2, v: sdT('Resolved'), n: z.n, a: sdAvg(z.s, z.n) }] }] };
});
def(43, 'social', 'Ideas submitted and votes', 'Ideas sent to the idea box by type, and thumbs up or down given to games.', ['cc', 'dev'], I => {
  const up = I.byG('m43.vote').size ? I.fam('m43.vote') : [];
  const G = new Map(); up.forEach(x => { const o = G.get(x.g) || { u: 0, d: 0 }; o[x.v === 'up' ? 'u' : 'd'] += x.n; G.set(x.g, o); });
  return { html: sdKpis([[sdT('Ideas'), sdNum(I.fam('m43.idea').reduce((a, x) => a + x.n, 0))], [sdT('Votes up'), sdNum(I.val('m43.vote', 'up').n)], [sdT('Votes down'), sdNum(I.val('m43.vote', 'down').n)]]), tables: [{ title: sdT('Ideas by type'), cols: [cS('v', 'Type'), cN('n', 'Ideas'), shCol], rows: vRows(I, 'm43.idea') }, { title: sdT('Votes per game'), cols: [cG, cN('u', 'Up'), cN('d', 'Down'), cN('r', 'Liked', v => v == null ? '–' : sdNum(v, 1) + ' %')], rows: [...G.entries()].map(([g, x]) => ({ game: g, u: x.u, d: x.d, r: x.u + x.d ? 100 * x.u / (x.u + x.d) : null })) }] };
});
def(44, 'safe', 'Sign-up funnel', 'Steps reached in the sign-up form, per method. Accounts created are counted on the server for everyone.', ['game'], I => {
  const st = (m, s) => I.val('m44.' + m, s).n;
  const E = [['open', 'Sign-up form shown'], ['start', 'Started typing'], ['submit', 'Pressed Create account'], ['created', 'Account created'], ['verified', 'Email confirmed']].map(([s, l]) => ({ l: sdT(l), n: st('email', s) }));
  const Gg = [['open', 'Sign-up form shown'], ['click', 'Pressed Google'], ['back', 'Came back from Google'], ['name', 'Username screen'], ['saved', 'Username saved']].map(([s, l]) => ({ l: sdT(l), n: st('google', s) }));
  return { html: `<div class="sd-two"><div><h4 class="sd-tt">${sdEsc(sdT('Email and username'))}</h4>${sdFunnel(E)}</div><div><h4 class="sd-tt">Google</h4>${sdFunnel(Gg)}</div></div>`, tables: [{ title: sdT('Accounts created'), cols: [cS('v', 'Method'), cN('n', 'Accounts'), shCol], rows: vRows(I, 'm44.acct', v => v === 'email' ? sdT('Email and username') : v === 'google' ? 'Google' : v) }, { title: sdT('Sign-up and confirmation attempts'), cols: [cS('v', 'Attempt'), cN('n', 'Count')], rows: vRows(I, 'm44.srv', v => { const [m, r] = v.split(':'); return (m === 'signup' ? sdT('Sign-up') : m === 'verify' ? sdT('Email confirmation') : m) + ' · ' + (r === 'ok' ? sdT('Succeeded') : sdT('Failed')); }) }] };
});
def(45, 'safe', 'Log-in successes and failures', 'Security record, kept whatever the analytics choice. Per method, with the failure reason.', ['game', 'dev'], I => {
  const M2 = new Map(['email', 'username', 'google', 'google_relay'].map(m => [m, { ok: I.val('m45.' + m, 'ok').n, fail: I.val('m45.' + m, 'fail').n }]).filter(([, x]) => x.ok || x.fail));
  const lab = { email: sdT('Email'), username: sdT('Username'), google: 'Google', google_relay: sdT('Google through the relay') };
  const rows = [...M2.entries()].map(([m, x]) => ({ m: lab[m] || m, ok: x.ok, fail: x.fail, r: x.ok + x.fail ? 100 * x.fail / (x.ok + x.fail) : 0 }));
  return { html: sdKpis([[sdT('Successful log-ins'), sdNum(rows.reduce((a, r) => a + r.ok, 0))], [sdT('Failed log-ins'), sdNum(rows.reduce((a, r) => a + r.fail, 0))]]), tables: [{ cols: [cS('m', 'Method'), cN('ok', 'Succeeded'), cN('fail', 'Failed'), cN('r', 'Failed share', v => sdNum(v, 1) + ' %')], rows }, { title: sdT('Failure reasons'), cols: [cS('v', 'Reason'), cN('n', 'Failures'), shCol], rows: vRows(I, 'm45.code') }] };
});
def(46, 'safe', 'Account deletions', 'Deletions by the player or by staff, with the optional reason the player chose and the age of the account.', ['game', 'cc', 'dev'], I => {
  const why = { none: sdT('No reason given'), not_playing: sdT('I do not play any more'), new_account: sdT('I made another account'), privacy: sdT('Privacy reasons'), too_many_messages: sdT('Too many messages or notifications'), problems: sdT('Games or the site do not work well for me'), other: sdT('Another reason') };
  const who = { self: sdT('By the player'), staff: sdT('By staff'), request: sdT('Requested'), system: sdT('By the system') };
  const rows = Object.keys(who).flatMap(k => I.byV('m46.' + k).map(x => ({ k: who[k], v: why[x.v] || x.v, n: x.n, a: sdAvg(x.s, x.n) })));
  return { html: sdKpis([[sdT('Deletions'), sdNum(rows.reduce((a, r) => a + r.n, 0))]]), tables: [{ cols: [cS('k', 'Who'), cS('v', 'Reason'), cN('n', 'Accounts'), cN('a', 'Average account age', v => sdNum(v, 1) + ' ' + sdT('days'))], rows }] };
});
def(47, 'safe', 'Rate-limit hits per action', 'Actions counted by the rate limits, and how often a limit was reached.', ['game', 'cc', 'dev'], I => {
  const R = I.byV('m47').map(x => ({ v: x.v, n: x.n, s: x.s }));
  return { html: sdKpis([[sdT('Limits reached'), sdNum(R.reduce((a, r) => a + r.s, 0))], [sdT('Actions counted'), sdNum(R.reduce((a, r) => a + r.n, 0))]]), tables: [{ cols: [cS('v', 'Action'), cN('n', 'Actions counted'), cN('s', 'Limit reached')], sort: 's', rows: R }] };
});
def(48, 'safe', 'Country and region', 'From the network address on the server, never a precise location.', ['game'], I => {
  const R = vRows(I, 'm48', sdCountry);
  return { html: sdBars(R.map(x => ({ l: x.v, v: x.n }))), tables: [{ cols: [cS('v', 'Country'), cS('raw', 'Code'), cN('n', 'Sessions'), shCol], rows: R }, { title: sdT('Regions'), cols: [cS('v', 'Region'), cN('n', 'Sessions')], rows: I.byV('m48.r').map(x => ({ v: sdCountry(x.v.split('/')[0]) + ' · ' + x.v.split('/').slice(1).join('/'), n: x.n })) }] };
});
def(49, 'safe', 'Settings changed, language and theme', 'Which setting changed, from which value to which; and the language and theme in use per session.', ['game'], I => {
  const ch = I.byV('m49').map(x => { const [k, rest] = [x.v.split(':')[0], x.v.split(':').slice(1).join(':')]; const [o, n] = rest.split('>'); return { k, o: o === '?' ? '–' : o, nv: n, n: x.n }; });
  return { html: '', tables: [{ title: sdT('Changes'), cols: [cS('k', 'Setting'), cS('o', 'Old value'), cS('nv', 'New value'), cN('n', 'Times')], rows: ch }, { title: sdT('Language in use'), cols: [cS('v', 'Language'), cN('n', 'Sessions'), shCol], rows: vRows(I, 'm49.lang', v => { try { return new Intl.DisplayNames([sdLang()], { type: 'language' }).of(v) || v; } catch (e) { return v; } }) }, { title: sdT('Theme in use'), cols: [cS('v', 'Theme'), cN('n', 'Sessions'), shCol], rows: vRows(I, 'm49.theme', v => ({ light: sdT('Light'), dark: sdT('Dark'), system: sdT('Same as the device') }[v] || v)) }] };
});
def(50, 'safe', 'Bans by type and repeat offences', 'From the admin log. A repeat offence is a ban on an account or address that was banned before.', ['game', 'cc', 'dev'], I => {
  const lab = { account: sdT('Account'), device: sdT('Account and devices'), ip: sdT('Network address') };
  const rows = ['account', 'device', 'ip'].map(k => ({ k: lab[k], n: I.val('m50', k).n, r: I.val('m50.rep', k).n, u: I.val('m50', 'un:' + k).n }));
  return { html: sdKpis([[sdT('Bans'), sdNum(rows.reduce((a, r) => a + r.n, 0))], [sdT('Repeat offences'), sdNum(rows.reduce((a, r) => a + r.r, 0))]]), tables: [{ cols: [cS('k', 'Type'), cN('n', 'Bans'), cN('r', 'Repeat offences'), cN('u', 'Lifted')], rows }] };
});

const sdX = I => (I.d && I.d.x) || {};
const sdCat = id => { const g = sdGames().find(x => x.id === id); return g && g.category ? sdT(g.category) : sdT('Other'); };
const pctCol = (k, t) => ({ k, t, num: true, f: v => v == null ? '–' : sdNum(v, 1) + ' %' });
def(51, 'games', 'Quit in the first 30 seconds', 'Share of game visits that ended less than 30 seconds after the game started. A high share means the start screen or the controls lose players.', [], I => {
  const rows = gRows(I, 'm51', x => ({ r: x.n ? 100 * x.s / x.n : 0 })), t = I.tot('m51');
  return { html: sdKpis([[sdT('Game visits ended'), sdNum(t.n)], [sdT('Ended within 30 seconds'), sdPct(t.s, t.n)]]), tables: [{ cols: [cG, cN('n', 'Game visits ended'), cN('s', 'Ended within 30 seconds'), pctCol('r', 'Share')], sort: 's', rows }] };
});
def(52, 'games', 'Time to the first key or tap', 'Time from the game being ready to the first key press or touch. Long times point to unclear instructions.', [], I => {
  const t = I.tot('m52.t'), rows = gRows(I, 'm52.t', x => ({ a: sdAvg(x.s, x.n) }));
  return { html: sdKpis([[sdT('Average'), sdDur(sdAvg(t.s, t.n))], [sdT('Half start within'), sdBk(bkPct(I, 'm52.b', .5) || '?', 'sec')], [sdT('Game visits'), sdNum(t.n)]]) + sdCols(bkItems(I, 'm52.b', 'sec')), tables: [{ cols: [cG, cN('n', 'Game visits'), cN('a', 'Average', sdDur)], sort: 'n', rows }, bkTable(I, 'm52.b', 'sec')] };
});
def(53, 'games', 'Players who come back to a game', 'Players who played a game in the period, counted from their first day with it in the period (at least 7 days ago): the share who played it again within 7 days.', [], I => {
  const rows = (sdX(I).rg || []).map(([g, n, b]) => ({ game: g, n: +n, b: +b, r: n ? 100 * b / n : 0 })), n = rows.reduce((a, r) => a + r.n, 0), b = rows.reduce((a, r) => a + r.b, 0);
  return { html: sdKpis([[sdT('Players'), sdNum(n)], [sdT('Back within 7 days'), sdPct(b, n)]]), tables: [{ cols: [cG, cN('n', 'Players'), cN('b', 'Back within 7 days'), pctCol('r', 'Share')], sort: 'n', rows }] };
});
def(54, 'games', 'Playtime per category', 'Hours played, games started and time per start for each catalogue category. It shows which kinds of game to add next, and what a contextual advertiser would buy.', [], I => {
  const m = new Map(), add = (g, k, v) => { const c = sdCat(g), o = m.get(c) || { v: c, h: 0, l: 0, gs: 0 }; o[k] += v; m.set(c, o); };
  I.byG('m11.t').forEach((x, g) => { if (g !== '-') { add(g, 'h', x.s); add(g, 'gs', x.n); } });
  I.byG('m9.launch').forEach((x, g) => { if (g !== '-') add(g, 'l', x.n); });
  const tot = [...m.values()].reduce((a, x) => a + x.h, 0), rows = [...m.values()].map(x => ({ v: x.v, h: x.h / 3600, l: x.l, a: sdAvg(x.h, x.gs), sh: tot ? 100 * x.h / tot : 0 }));
  return { html: sdBars(rows.map(x => ({ l: x.v, v: x.h })), { fmt: v => sdNum(v, 1) + ' ' + sdT('h') }), tables: [{ cols: [cS('v', 'Category'), cN('h', 'Hours played', v => sdNum(v, 1)), cN('l', 'Games started'), cN('a', 'Average per session', sdDur), pctCol('sh', 'Share of playtime')], sort: 'h', rows }] };
});
def(55, 'games', 'Search and category results', 'A search works when a game starts within 60 seconds; a search changed again within 10 seconds counts as retyped. A category works when a game starts within 2 minutes of picking it.', ['game'], I => {
  const s = I.tot('m54'), re = I.tot('m54.re').n, rows = I.byV('m55').map(x => ({ v: x.v.split('=').slice(1).join('=') || x.v, n: x.n, s: x.s, r: x.n ? 100 * x.s / x.n : 0 }));
  return { html: sdKpis([[sdT('Searches'), sdNum(s.n)], [sdT('Followed by a game'), sdPct(s.s, s.n)], [sdT('Retyped'), sdNum(re)]]), tables: [{ title: sdT('Category and filter use'), cols: [cS('v', 'Category'), cN('n', 'Picked'), cN('s', 'Followed by a game'), pctCol('r', 'Share')], sort: 'n', rows }] };
});
def(56, 'games', 'Favourites kept per game', 'Accounts that have the game in their favourites now, whatever the period chosen.', ['cc', 'dev'], I => {
  const rows = (sdX(I).fav || []).map(([g, n]) => ({ game: g, n: +n }));
  return { html: sdKpis([[sdT('Favourites'), sdNum(rows.reduce((a, r) => a + r.n, 0))], [sdT('Games'), sdNum(rows.length)]]) + sdBars(rows.map(r => ({ l: sdGame(r.game), v: r.n }))), tables: [{ cols: [cG, cN('n', 'In favourites')], sort: 'n', rows }] };
});
def(57, 'games', 'Pauses per game', 'Times players paused a game with the pause button or the Escape key.', [], I => {
  const G = gameSum(I, 'm56'), rows = [...G.entries()].map(([g, x]) => ({ game: g, n: x.n, b: x.c.bar || 0, k: x.c.key || 0 }));
  return { html: sdKpis([[sdT('Pauses'), sdNum(I.fam('m56').reduce((a, x) => a + x.n, 0))], [sdT('With the button'), sdNum(I.val('m56', 'bar').n)], [sdT('With the key'), sdNum(I.val('m56', 'key').n)]]), tables: [{ cols: [cG, cN('n', 'Pauses'), cN('b', 'With the button'), cN('k', 'With the key')], sort: 'n', rows }] };
});
def(58, 'act', 'Daily playtime per player', 'Each player’s playtime on each day, in groups, and the share of all playtime that comes from each group.', ['game'], I => {
  const L = I.byV('m53.b').sort((a, b) => sdBkOrd(a.v) - sdBkOrd(b.v)), n = L.reduce((a, x) => a + x.n, 0), s = L.reduce((a, x) => a + x.s, 0), hv = L.filter(x => sdBkOrd(x.v) > 7200).reduce((a, x) => a + x.s, 0);
  return { html: sdKpis([[sdT('Player-days'), sdNum(n)], [sdT('Average per player per day'), sdDur(sdAvg(s, n))], [sdT('Playtime from players over 2 hours a day'), sdPct(hv, s)]]) + sdCols(L.map(x => ({ l: sdBk(x.v, 'sec'), v: x.n }))),
    tables: [{ cols: [Object.assign(cS('l', 'Range'), { sk: 'o' }), cN('n', 'Player-days'), pctCol('sh', 'Share'), pctCol('ts', 'Share of playtime')], sort: 'o', dir: 1, rows: L.map(x => ({ o: sdBkOrd(x.v), l: sdBk(x.v, 'sec'), n: x.n, sh: n ? 100 * x.n / n : 0, ts: s ? 100 * x.s / s : 0 })) }] };
});
def(59, 'act', 'Days active in the last 30 days', 'Players active in the 30 days up to the end of the period, by the number of days they came.', [], I => {
  const F = sdX(I).freq || {}, ord = ['1', '2-3', '4-7', '8-15', '16+'], n = ord.reduce((a, k) => a + (+F[k] || 0), 0), rows = ord.map((k, i) => ({ o: i, v: k, n: +F[k] || 0, sh: n ? 100 * (+F[k] || 0) / n : 0 }));
  return { html: sdKpis([[sdT('Players'), sdNum(n)], [sdT('Came on 8 days or more'), sdPct((+F['8-15'] || 0) + (+F['16+'] || 0), n)]]) + sdCols(rows.map(r => ({ l: r.v, v: r.n }))), tables: [{ cols: [Object.assign(cS('v', 'Days active'), { sk: 'o' }), cN('n', 'Players'), shCol], sort: 'o', dir: 1, rows }] };
});
def(60, 'act', 'Players lost and players back', 'Lost: active 31 to 60 days before the end of the period but not in its last 30 days. Back after a break: active again after more than 30 days away, per week.', [], I => {
  const C = sdX(I).churn || {}, B = (sdX(I).back || []).map(([wk, n, b]) => ({ wk, n: +n, b: +b })), prev = +C.prev || 0, kept = +C.kept || 0;
  return { html: sdKpis([[sdT('Active 31 to 60 days ago'), sdNum(prev)], [sdT('Not seen in the last 30 days'), sdPct(prev - kept, prev)], [sdT('Back after a break'), sdNum(B.reduce((a, x) => a + x.b, 0))]]) + (B.length > 1 ? sdLine([{ t: sdT('Back after a break'), v: B.map(x => x.b) }], B.map(x => String(x.wk).slice(5))) : ''),
    tables: [{ cols: [cS('wk', 'Week'), cN('n', 'Players'), cN('b', 'Back after a break')], sort: 'wk', dir: -1, rows: B }] };
});
def(61, 'act', 'Retention by first game played', 'New players grouped by the games they played on their first day: the share who came back exactly 1 and 7 days later.', [], I => {
  const rows = (sdX(I).fg || []).map(([g, n, e1, r1, e7, r7]) => ({ game: g, n: +n, d1: e1 ? 100 * r1 / e1 : null, d7: e7 ? 100 * r7 / e7 : null }));
  return { html: '', tables: [{ cols: [cG, cN('n', 'New players'), pctCol('d1', 'Day 1'), pctCol('d7', 'Day 7')], sort: 'n', rows }] };
});
def(62, 'social', 'Players with friends', 'Accounts active in the period, by their number of friends today, and how many hide their online status.', ['game'], I => {
  const F = sdX(I).fr || {}, n = +F.n || 0, rows = [['0', F.f0], ['1', F.f1], ['2-4', F.f2], ['5-9', F.f5], ['10+', F.f10]].map(([v, x], i) => ({ o: i, v, n: +x || 0, sh: n ? 100 * (+x || 0) / n : 0 }));
  return { html: sdKpis([[sdT('Active accounts'), sdNum(n)], [sdT('With at least one friend'), sdPct(n - (+F.f0 || 0), n)], [sdT('Hide their online status'), sdPct(+F.hid || 0, n)]]), tables: [{ cols: [Object.assign(cS('v', 'Friends'), { sk: 'o' }), cN('n', 'Accounts'), shCol], sort: 'o', dir: 1, rows }] };
});
def(63, 'social', 'Chat use', 'Accounts that sent messages, messages per sender, private compared with group messages, and group sizes. Counts only: the content is never read.', ['game', 'cc', 'dev'], I => {
  const S = I.tot('m61'), dm = I.tot('m62.dm').n, gr = I.tot('m62.grp').n, X = sdX(I), G = X.grp || {}, ord = ['2', '3-4', '5-9', '10-19', '20+'];
  return { html: sdKpis([[sdT('Senders per day'), sdNum(sdAvg(S.n, I.days.length), 1)], [sdT('Messages per sender'), sdNum(sdAvg(S.s, S.n), 1)], [sdT('Private messages'), sdNum(dm)], [sdT('Group messages'), sdNum(gr)], [sdT('Groups with messages'), sdNum(+X.gact || 0)]]) + sdLine([{ t: sdT('Private messages'), v: I.day('m62.dm').map(x => x.n) }, { t: sdT('Group messages'), v: I.day('m62.grp').map(x => x.n) }], dayLab(I)),
    tables: [{ title: sdT('Group sizes'), cols: [Object.assign(cS('v', 'Members'), { sk: 'o' }), cN('n', 'Groups')], sort: 'o', dir: 1, rows: ord.map((k, i) => ({ o: i, v: k, n: +G[k] || 0 })) }] };
});
def(64, 'social', 'Replies in private chats', 'A turn is one or more messages in a row from the same person. Answered: the other person wrote back within 2 hours.', ['game', 'cc', 'dev'], I => {
  const t = I.tot('m63'), a = I.tot('m63.t');
  return { html: sdKpis([[sdT('Turns'), sdNum(t.n)], [sdT('Answered'), sdPct(t.s, t.n)], [sdT('Average time to answer'), sdDur(sdAvg(a.s, a.n))], [sdT('Half within'), sdBk(bkPct(I, 'm63.b', .5) || '?', 'sec')]]) + sdCols(bkItems(I, 'm63.b', 'sec')), tables: [bkTable(I, 'm63.b', 'sec')] };
});
def(65, 'social', 'Reactions, edits and deletions', 'Per 100 messages sent in the period.', ['game', 'cc', 'dev'], I => {
  const m = I.fam('m40').reduce((a, x) => a + x.n, 0), rows = [['Reactions', 'm64.react'], ['Edits', 'm64.edit'], ['Deletions', 'm64.del']].map(([t, k], i) => ({ o: i, v: sdT(t), n: I.tot(k).n, p: m ? 100 * I.tot(k).n / m : null }));
  return { html: sdKpis(rows.map(r => [r.v, sdNum(r.n), sdTf('{n} per 100 messages', { n: r.p == null ? '–' : sdNum(r.p, 1) })])), tables: [{ cols: [cS('v', 'Type'), cN('n', 'Count'), cN('p', 'Per 100 messages', v => v == null ? '–' : sdNum(v, 1))], sort: 'o', dir: 1, rows }] };
});
def(66, 'social', 'Calls', 'Calls started, answered or not, minutes talked, people who joined, and how the people called answered.', ['game', 'cc', 'dev'], I => {
  const K = I.byV('m65.dm').concat(I.byV('m65.group')), n = I.fam('m65.dm').concat(I.fam('m65.group')).reduce((a, x) => a + x.n, 0), an = I.val('m65.dm', 'ans'), ag = I.val('m65.group', 'ans'), sec = an.s + ag.s;
  const ST = { declined: 'Declined', missed: 'Missed', busy: 'Busy', offline: 'Offline', left: 'Joined', in: 'Joined', ringing: 'Ringing', skip: 'Not rung' };
  const st = new Map(); I.byV('m65.st').forEach(x => { const k = sdT(ST[x.v] || x.v); st.set(k, (st.get(k) || 0) + x.n); });
  return { html: sdKpis([[sdT('Calls'), sdNum(n)], [sdT('Answered'), sdPct(an.n + ag.n, n)], [sdT('Minutes talked'), sdNum(sec / 60, 0)], [sdT('Average call'), sdDur(sdAvg(sec, an.n + ag.n))], [sdT('Video calls'), sdNum(I.tot('m65.vid').n)]]),
    tables: [{ cols: [cS('v', 'Type'), cN('n', 'Calls'), cN('a', 'Answered')], rows: [{ v: sdT('Private'), n: I.fam('m65.dm').reduce((a, x) => a + x.n, 0), a: an.n }, { v: sdT('Group'), n: I.fam('m65.group').reduce((a, x) => a + x.n, 0), a: ag.n }] },
      { title: sdT('People who joined'), cols: [Object.assign(cS('v', 'People'), { sk: 'o' }), cN('n', 'Calls')], sort: 'o', dir: 1, rows: I.byV('m65.ppl').map(x => ({ o: +x.v, v: +x.v >= 10 ? '10+' : x.v, n: x.n })) },
      { title: sdT('Answer of the people called'), cols: [cS('v', 'Answer'), cN('n', 'People')], sort: 'n', rows: [...st.entries()].map(([v, n]) => ({ v, n })) }] };
});
def(67, 'safe', 'Reports: rate and handling', 'Reports per 1,000 messages and per 1,000 player-days, time to close a report, reports open now by age, and players reported by 3 or more different players in the period.', ['game', 'cc', 'dev'], I => {
  const X = sdX(I), r = I.fam('m41.rep').reduce((a, x) => a + x.n, 0), m = I.fam('m40').reduce((a, x) => a + x.n, 0), pd = (I.d.act || []).reduce((a, x) => a + (+x.dau || 0), 0), c = I.tot('m66.t'), O = X.open || {}, ord = ['<1h', '<1d', '<3d', '<7d', '7d+'];
  return { html: sdKpis([[sdT('Reports per 1,000 messages'), m ? sdNum(1000 * r / m, 1) : '–'], [sdT('Reports per 1,000 player-days'), pd ? sdNum(1000 * r / pd, 1) : '–'], [sdT('Average time to close'), sdDur(sdAvg(c.s, c.n))], [sdT('Open now'), sdNum(ord.reduce((a, k) => a + (+O[k] || 0), 0))], [sdT('Reported by 3 or more players'), sdNum(+X.rep3 || 0)]]),
    tables: [bkTable(I, 'm66.b', 'sec', sdT('Time to close')), { title: sdT('Open now, by age'), cols: [Object.assign(cS('v', 'Age'), { sk: 'o' }), cN('n', 'Reports')], sort: 'o', dir: 1, rows: ord.map((k, i) => ({ o: i, v: k.replace('<', '< ').replace('7d+', '≥ 7d'), n: +O[k] || 0 })) }] };
});
def(68, 'safe', 'Staff actions', 'Actions written to the admin log in the period, per type.', ['game', 'cc', 'dev'], I => {
  const R = I.byV('m67').map(x => ({ v: x.v, n: x.n })), n = R.reduce((a, x) => a + x.n, 0);
  return { html: sdKpis([[sdT('Actions'), sdNum(n)], [sdT('Per day'), sdNum(sdAvg(n, I.days.length), 1)]]) + sdLine([{ t: sdT('Actions'), v: I.day('m67').map(x => x.n) }], dayLab(I)), tables: [{ cols: [cS('v', 'Action'), cN('n', 'Count')], sort: 'n', rows: R }] };
});
def(69, 'safe', 'Download my data', 'Data files players downloaded, and how many were stopped by the daily limit. Account deletions are in measure 46.', ['game'], I => {
  const t = I.tot('m60');
  return { html: sdKpis([[sdT('Downloads'), sdNum(t.n)], [sdT('Stopped by the limit'), sdNum(t.s)]]) + sdLine([{ t: sdT('Downloads'), v: I.day('m60').map(x => x.n) }], dayLab(I)), tables: [{ cols: [cS('v', 'Measure'), cN('n', 'Count')], sort: 'o', dir: 1, rows: [{ o: 0, v: sdT('Downloads'), n: t.n }, { o: 1, v: sdT('Stopped by the limit'), n: t.s }] }] };
});
def(70, 'social', 'Idea box progress', 'Ideas sent in the period by their state now, and the time to the first answer from staff.', ['game', 'cc', 'dev'], I => {
  const D = sdX(I).ideas || {}, St = D.st || {}, n = +D.n || 0, rows = Object.entries(St).map(([v, x]) => ({ v, n: +x, sh: n ? 100 * x / n : 0 }));
  return { html: sdKpis([[sdT('Ideas'), sdNum(n)], [sdT('Answered'), sdPct(+D.rn || 0, n)], [sdT('Average time to answer'), sdDur(sdAvg(+D.rs || 0, +D.rn || 0))]]), tables: [{ cols: [cS('v', 'State'), cN('n', 'Ideas'), shCol], sort: 'n', rows }] };
});
def(71, 'dev', 'Crash-free sessions', 'Sessions with no script error, for the whole site and for each game started.', [], I => {
  const s = I.tot('m57.s'), rows = gRows(I, 'm57.g', x => ({ e: x.s, r: x.n ? 100 * (x.n - x.s) / x.n : 0 }));
  return { html: sdKpis([[sdT('Sessions'), sdNum(s.n)], [sdT('Crash-free sessions'), sdPct(s.n - s.s, s.n)]]), tables: [{ cols: [cG, cN('n', 'Sessions'), cN('e', 'With an error'), pctCol('r', 'Crash-free sessions')], sort: 'e', rows }] };
});
def(72, 'dev', 'Responsiveness and layout shift', 'Interaction to next paint (the slowest reaction to a click or a key in the visit) and cumulative layout shift, as the browser reports them (Chrome and Edge).', ['game'], I => {
  const ip = I.fam('m58.inp').reduce((a, x) => a + x.n, 0), slow = I.fam('m58.inp').filter(x => sdBkOrd(x.v) > 200).reduce((a, x) => a + x.n, 0), cl = I.fam('m58.cls').reduce((a, x) => a + x.n, 0), good = I.fam('m58.cls').filter(x => sdBkOrd(x.v) <= 0.1).reduce((a, x) => a + x.n, 0);
  return { html: sdKpis([[sdT('Half within'), sdBk(bkPct(I, 'm58.inp', .5) || '?', 'ms0')], [sdT('Slower than 200 ms'), sdPct(slow, ip)], [sdT('Stable layout (under 0.1)'), sdPct(good, cl)]]), tables: [bkTable(I, 'm58.inp', 'ms0', sdT('Interaction to next paint')), bkTable(I, 'm58.cls', 'num', sdT('Cumulative layout shift'))] };
});
def(73, 'ads', 'Natural breaks per session', 'Moments where an ad would not interrupt play: rounds finished, games left and pauses.', ['game'], I => {
  const s = I.tot('m59.s'), w = I.fam('m59.b').filter(x => sdBkOrd(x.v) > 1).reduce((a, x) => a + x.n, 0), rows = [['Rounds finished', 'round'], ['Games left', 'quit'], ['Pauses', 'pause']].map(([t, k], i) => ({ o: i, v: sdT(t), s: I.val('m59.k', k).s, a: sdAvg(I.val('m59.k', k).s, s.n) }));
  return { html: sdKpis([[sdT('Breaks per session'), sdNum(sdAvg(s.s, s.n), 2)], [sdT('Sessions with a break'), sdPct(w, s.n)]]) + sdCols(bkItems(I, 'm59.b', 'num')), tables: [{ cols: [cS('v', 'Type'), cN('s', 'Count'), cN('a', 'Per session', v => sdNum(v, 2))], sort: 'o', dir: 1, rows }, bkTable(I, 'm59.b', 'num')] };
});
def(74, 'ads', 'Audience summary', 'The first numbers an advertiser asks for, for the period and filters chosen. Totals only: no profile of any player, many players are minors.', [], I => {
  const A = I.d.act || [], last = A[A.length - 1] || {}, s = I.tot('m3.n'), v = I.tot('m4.scr'), dv = vRows(I, 'm25.t'), cc = vRows(I, 'm48', sdCountry).sort((a, b) => b.n - a.n).slice(0, 5);
  const rows = [[sdT('Players in the last 30 days'), sdNum(last.mau || 0)], [sdT('Average players per day'), sdNum(sdAvg(A.reduce((a, x) => a + (+x.dau || 0), 0), A.length), 0)], [sdT('Sessions'), sdNum(s.n)], [sdT('Screens viewed'), sdNum(v.s)], [sdT('Average session'), sdDur(sdAvg(s.s, s.n))]]
    .concat(dv.map(x => [sdT({ desktop: 'Computer', phone: 'Phone', tablet: 'Tablet' }[x.v] || 'Unknown'), sdNum(x.sh, 1) + ' %'])).concat(cc.map(x => [x.v, sdNum(x.sh, 1) + ' %']));
  return { html: sdKpis(rows.slice(0, 5)), tables: [{ cols: [cS('k', 'Measure'), cS('v', 'Value')], sort: 'o', dir: 1, rows: rows.map((r, i) => ({ o: i, k: r[0], v: r[1] })) }] };
});
def(75, 'games', 'First week of new games', 'Games that appeared in the period: games started and players in their first 7 days, from the first day anyone opened them.', [], I => {
  const rows = (sdX(I).nw || []).map(([g, d0, l, p]) => ({ game: g, d: d0, l: +l, p: +p }));
  return { html: '', tables: [{ cols: [cG, cS('d', 'First day'), cN('l', 'Games started'), cN('p', 'Players')], sort: 'd', dir: -1, rows }] };
});

def(76, 'act', 'What’s new read', 'How often the What’s new window was opened, by itself after a release or from the menu, and openings per 100 sessions on each release.', ['game'], I => {
  const a = I.val('m68', 'auto'), m = I.val('m68', 'menu'), n = a.n + m.n, rel = new Map(I.byV('m69.r').map(x => [x.v, x.n]));
  const rows = I.byV('m68.v').map(x => ({ v: x.v, o: +x.v || 0, n: x.n, s: rel.get(x.v) || 0, r: rel.get(x.v) ? 100 * x.n / rel.get(x.v) : null }));
  return { html: sdKpis([[sdT('Openings'), sdNum(n)], [sdT('Opened by itself'), sdNum(a.n)], [sdT('Opened from the menu'), sdNum(m.n)], [sdT('Average time open'), sdDur(sdAvg(a.s + m.s, n))]]),
    tables: [{ cols: [Object.assign(cS('v', 'Release'), { sk: 'o' }), cN('n', 'Openings'), cN('s', 'Sessions on this release'), cN('r', 'Openings per 100 sessions', v => v == null ? '–' : sdNum(v, 1))], sort: 'o', dir: -1, rows }] };
});
def(77, 'act', 'Announcements', 'Information banners and alerts written by staff: how many times they were seen (once per session), how many were closed, and the sessions reached on the days one was shown.', ['game'], I => {
  const L = [['info', 'Information banner'], ['warning', 'Alert']].map(([k, t], i) => { const v = I.val('m70.v', k).n, c = I.val('m70.c', k).n; return { o: i, v: sdT(t), n: v, c, r: v ? 100 * c / v : null }; });
  const vs = I.day('m70.v'), ss = I.day('m3.n'), seen = vs.reduce((a, x) => a + x.n, 0), on = ss.reduce((a, x, i) => a + (vs[i] && vs[i].n > 0 ? x.n : 0), 0);
  return { html: sdKpis([[sdT('Seen'), sdNum(seen)], [sdT('Closed'), sdNum(L.reduce((a, x) => a + x.c, 0))], [sdT('Sessions reached on days with one'), sdPct(seen, on)]]) + (I.days.length > 1 && seen ? sdLine([{ t: sdT('Seen'), v: vs.map(x => x.n) }], dayLab(I)) : ''),
    tables: [{ cols: [cS('v', 'Type'), cN('n', 'Seen'), cN('c', 'Closed'), pctCol('r', 'Share closed')], sort: 'o', dir: 1, rows: L }] };
});
def(78, 'dev', 'Site versions in use', 'Sessions on each version of the site (the What’s new release and the size of the page), the newest release, and the number of days until 90% of sessions ran it. An old version stays in use while a browser keeps an old copy of the page.', ['game'], I => {
  const X = sdX(I), R = X.rel || {}, B = (X.bld || []).map(([b, d0, n, nl]) => { const p = String(b).split('.'); return { rel: p[0] === '0' ? '?' : p[0], sz: p[1] ? +p[1] : null, d: String(d0).slice(0, 10), n: +n, nl: +nl }; });
  const n = B.reduce((a, x) => a + x.n, 0), nl = B.reduce((a, x) => a + x.nl, 0), top = B.length ? B.reduce((a, x) => x.d > a.d ? x : a) : null;
  const days = R.d0 && R.d90 ? Math.round((Date.parse(String(R.d90).slice(0, 10)) - Date.parse(String(R.d0).slice(0, 10))) / 864e5) : null;
  return { html: sdKpis([[sdT('Newest release'), R.v ? String(R.v) : '–'], [sdT('Sessions on the newest version, last day'), top ? sdPct(top.nl, nl) : '–'], [sdT('Days until 90% ran the newest release'), days != null ? sdNum(days) : R.v ? sdT('Not yet') : '–']]),
    tables: [{ cols: [cS('rel', 'Release'), cN('sz', 'Page size (bytes)', v => v == null ? '–' : sdNum(v)), cS('d', 'First day seen'), cN('n', 'Sessions'), pctCol('sh', 'Share')], sort: 'd', dir: -1, rows: B.map(x => Object.assign({}, x, { sh: n ? 100 * x.n / n : 0 })) }] };
});
def(79, 'games', 'Cover pictures that failed to load', 'Cover pictures the browser could not load, per game: at most once per game and visit, and never while the device is offline.', [], I => {
  const rows = gRows(I, 'm71'), n = rows.reduce((a, r) => a + r.n, 0);
  return { html: sdKpis([[sdT('Failures'), sdNum(n)], [sdT('Games'), sdNum(rows.length)]]), tables: [{ cols: [cG, cN('n', 'Failures')], sort: 'n', rows }] };
});
def(80, 'ads', 'Room beside the game, fullscreen and theater', 'Game visits by the free width the window leaves beside the game (160 px and 300 px are the widths of standard side banners), and the share of time on screen in fullscreen or theater, where the game area takes the whole width of the window.', [], I => {
  const t = I.tot('m72.t'), L = I.byV('m72.side'), n = L.reduce((a, x) => a + x.n, 0), w = k => L.filter(x => sdBkOrd(x.v) > k).reduce((a, x) => a + x.n, 0), F = I.byG('m72.fs'), H = I.byG('m72.th');
  const rows = gRows(I, 'm72.t', x => ({ a: x.s, f: x.s ? 100 * (F.get(x.g) || { s: 0 }).s / x.s : 0, h: x.s ? 100 * (H.get(x.g) || { s: 0 }).s / x.s : 0 }));
  return { html: sdKpis([[sdT('At least 160 px free'), sdPct(w(160), n)], [sdT('At least 300 px free'), sdPct(w(300), n)], [sdT('Time in fullscreen'), sdPct(I.tot('m72.fs').s, t.s)], [sdT('Time in theater'), sdPct(I.tot('m72.th').s, t.s)]]) + sdCols(bkItems(I, 'm72.side', 'px')),
    tables: [bkTable(I, 'm72.side', 'px', sdT('Free width beside the game')), { cols: [cG, cN('n', 'Game visits'), cN('a', 'Time on screen', sdDur), pctCol('f', 'Fullscreen'), pctCol('h', 'Theater')], sort: 'n', rows }] };
});
def(81, 'ads', 'Time on screen of possible ad places', 'Seconds each place was on screen with the tab visible. Estimated impressions: one per 30 seconds on screen or one per natural break, at most 10 per place and session. No ad is shown today.', ['game'], I => {
  const P = [['top', 'Top of the home page'], ['rows', 'Catalogue rows'], ['side', 'Beside the game (160 px or more)'], ['pause', 'Pause screen'], ['over', 'End-of-round screen'], ['break', 'Natural breaks']];
  const s = I.tot('m3.n').n, rows = P.map(([k, t], i) => { const a = I.val('m73', k), b = I.val('m74', k); return { o: i, v: sdT(t), n: k === 'break' ? b.n : a.n, m: k === 'break' ? null : a.s / 60, e: b.s, p: s ? b.s / s : null }; }), e = rows.reduce((a, r) => a + r.e, 0);
  return { html: sdKpis([[sdT('Estimated impressions'), sdNum(e)], [sdT('Per session'), sdNum(sdAvg(e, s), 2)], [sdT('Per day'), sdNum(sdAvg(e, I.days.length), 0)]]) + sdLine([{ t: sdT('Estimated impressions'), v: I.day('m74').map(x => x.s) }], dayLab(I)),
    tables: [{ cols: [cS('v', 'Place'), cN('n', 'Sessions'), cN('m', 'Minutes on screen', v => v == null ? '–' : sdNum(v, 1)), cN('e', 'Estimated impressions'), cN('p', 'Per session', v => v == null ? '–' : sdNum(v, 2))], sort: 'o', dir: 1, rows }] };
});
def(82, 'act', 'Statistics choice', 'How many times the cookie bar was shown to a visitor who had not chosen yet, and what was chosen on it. A bare count on the server, with no account, device or address, so the filters do not apply. Every other measure counts only visitors who allow statistics.', ['game', 'cc', 'dev', 'acct'], I => {
  const C = (sdX(I).cons || []).map(([d, sh, al, se, es]) => ({ d: String(d).slice(0, 10), sh: +sh || 0, al: +al || 0, se: +se || 0, es: +es || 0 })), t = k => C.reduce((a, x) => a + x[k], 0);
  const sh = t('sh'), al = t('al'), se = t('se'), es = t('es'), ch = al + se + es, by = new Map(C.map(x => [x.d, x]));
  const rows = [['all', 'Accept all', al], ['session', 'Only for this session', se], ['essential', 'Only essentials', es]].map(([k, l, n], i) => ({ o: i, v: sdT(l), n, sh: ch ? 100 * n / ch : 0 }));
  return { html: sdKpis([[sdT('Bar shown'), sdNum(sh)], [sdT('Allowed statistics'), sdPct(al + se, ch)], [sdT('Only essentials'), sdPct(es, ch)], [sdT('Choices per bar shown'), sdPct(ch, sh)]]) + (I.days.length > 1 && sh ? sdLine([{ t: sdT('Bar shown'), v: I.days.map(d => (by.get(d) || { sh: 0 }).sh) }, { t: sdT('Choices'), v: I.days.map(d => { const x = by.get(d); return x ? x.al + x.se + x.es : 0; }) }], dayLab(I)) : ''),
    tables: [{ cols: [cS('v', 'Choice'), cN('n', 'Times'), shCol], sort: 'o', dir: 1, rows }, { title: sdT('Per day'), cols: [cS('d', 'Day'), cN('sh', 'Bar shown'), cN('al', 'Accept all'), cN('se', 'Only for this session'), cN('es', 'Only essentials')], sort: 'd', dir: -1, rows: C }] };
});
def(83, 'safe', 'Password resets', 'Security record, kept whatever the analytics choice: reset emails asked for, codes entered and new passwords saved, with the reason when a step failed. Password changes from the settings are shown apart.', ['game', 'dev'], I => {
  const v = k => I.tot('m76.' + k).n;
  const rows = [['req', 'Reset email asked for'], ['code', 'Code entered'], ['pw:recovery', 'New password after a reset'], ['pw:settings', 'Password changed in the settings']].map(([k, l], i) => { const ok = v(k + ':ok'), f = v(k + ':fail'); return { o: i, v: sdT(l), ok, f, r: ok + f ? 100 * f / (ok + f) : null }; });
  return { html: sdKpis([[sdT('Reset emails sent'), sdNum(v('req:ok'))], [sdT('New passwords saved'), sdNum(v('pw:recovery:ok'))], [sdT('Resets completed'), sdPct(v('pw:recovery:ok'), v('req:ok'))]]) + sdFunnel([['req:ok', 'Reset emails sent'], ['code:ok', 'Codes accepted'], ['pw:recovery:ok', 'New passwords saved']].map(([k, l]) => ({ l: sdT(l), n: v(k) }))),
    tables: [{ cols: [cS('v', 'Step'), cN('ok', 'Succeeded'), cN('f', 'Failed'), pctCol('r', 'Failed share')], sort: 'o', dir: 1, rows }, { title: sdT('Failure reasons'), cols: [cS('v', 'Reason'), cN('n', 'Failures'), shCol], rows: vRows(I, 'm76.err') }] };
});
def(84, 'safe', 'Usernames refused', 'Names tried when creating an account, choosing a name after Google or renaming, by the rule that refused them. Each rule is counted once per visit; the name itself is never kept.', ['game', 'dev'], I => {
  const L = { short: 'Too short', long: 'Too long', chars: 'Characters not allowed', dots: 'Dots in the wrong place', not_allowed: 'Word not allowed or reserved', taken: 'Already taken', same: 'Same as before', ok: 'Accepted' }, all = new Map();
  ['signup', 'choose', 'rename'].forEach(p => I.byV('m77.' + p).forEach(x => { const o = all.get(x.v) || { v: x.v, n: 0, signup: 0, choose: 0, rename: 0 }; o.n += x.n; o[p] += x.n; all.set(x.v, o); }));
  const rows = [...all.values()].map(x => Object.assign({}, x, { l: sdT(L[x.v] || x.v) })), bad = rows.filter(r => r.v !== 'ok'), top = bad.slice().sort((a, b) => b.n - a.n)[0];
  return { html: sdKpis([[sdT('Refusals'), sdNum(bad.reduce((a, r) => a + r.n, 0))], [sdT('Names accepted'), sdNum((all.get('ok') || { n: 0 }).n)], [sdT('Most common rule'), top ? top.l : '–']]) + sdBars(bad.map(r => ({ l: r.l, v: r.n }))),
    tables: [{ cols: [cS('l', 'Rule'), cN('n', 'Times'), cN('signup', 'Creating an account'), cN('choose', 'Choosing a name after Google'), cN('rename', 'Renaming')], sort: 'n', rows }] };
});
def(85, 'act', 'New accounts by source and first game', 'Accounts created in the period (the sign-up form, or the username after Google), by the website that brought the visitor on their first visit and by the first game they started before creating it. Accounts per 100 sessions compares each source with its sessions in the same period.', ['game'], I => {
  const ses = new Map(I.byV('m7').map(x => [x.v, x.n])), R = I.byV('m78'), n = R.reduce((a, x) => a + x.n, 0), G = gRows(I, 'm78.g'), ng = G.filter(r => r.game !== '-').reduce((a, r) => a + r.n, 0);
  const rows = R.map(x => ({ v: x.v === 'direct' ? sdT('Direct') : x.v, n: x.n, s: ses.get(x.v) || 0, r: ses.get(x.v) ? 100 * x.n / ses.get(x.v) : null, sh: n ? 100 * x.n / n : 0 }));
  return { html: sdKpis([[sdT('Accounts created'), sdNum(n)], [sdT('Sources'), sdNum(R.length)], [sdT('Played a game first'), sdPct(ng, n)]]) + sdBars(rows.slice().sort((a, b) => b.n - a.n).slice(0, 8).map(r => ({ l: r.v, v: r.n }))),
    tables: [{ title: sdT('Where they came from'), cols: [cS('v', 'Source'), cN('n', 'Accounts'), shCol, cN('s', 'Sessions'), cN('r', 'Accounts per 100 sessions', v => v == null ? '–' : sdNum(v, 2))], sort: 'n', rows },
      { title: sdT('First game'), cols: [Object.assign({}, cG, { f: v => v === '-' ? sdT('No game before the account') : sdGame(v) }), cN('n', 'Accounts'), shCol], sort: 'n', rows: G.map(r => Object.assign(r, { sh: n ? 100 * r.n / n : 0 })) }] };
});
def(86, 'act', 'Time from first visit to account', 'For accounts created in the period: the time between the first visit seen from the same browser and the account. Unknown when the browser kept no visitor id (statistics for this session only, or older visits already deleted).', ['game'], I => {
  const rows = [['visit', 'In the first visit'], ['day', 'Within a day'], ['week', 'Within a week'], ['later', 'Later'], ['?', 'Unknown']].map(([k, l], i) => { const x = I.val('m78.t', k); return { o: i, k, v: sdT(l), n: x.n, s: x.s }; });
  const n = rows.reduce((a, r) => a + r.n, 0), kn = rows.filter(r => r.k !== '?').reduce((a, r) => ({ n: a.n + r.n, s: a.s + r.s }), { n: 0, s: 0 }), wk = rows.filter(r => ['visit', 'day', 'week'].includes(r.k)).reduce((a, r) => a + r.n, 0);
  return { html: sdKpis([[sdT('Accounts created'), sdNum(n)], [sdT('In the first visit'), sdPct(rows[0].n, kn.n)], [sdT('Within a week'), sdPct(wk, kn.n)], [sdT('Average time'), kn.n ? sdDur(kn.s / kn.n) : '–']]) + sdCols(rows.map(r => ({ l: r.v, v: r.n }))),
    tables: [{ cols: [cS('v', 'Time'), cN('n', 'Accounts'), shCol, cN('a', 'Average time', v => v == null ? '–' : sdDur(v))], sort: 'o', dir: 1, rows: rows.map(r => Object.assign(r, { sh: n ? 100 * r.n / n : 0, a: r.n && r.k !== '?' ? r.s / r.n : null })) }] };
});
def(87, 'dev', 'Slowest site functions', 'Database functions the site calls, by total time spent in them since the database figures were last reset: calls, average and slowest call. Read live from the database, so the period and the filters do not apply.', ['game', 'cc', 'dev', 'acct'], I => {
  const P = sdX(I).pgs || {}, rows = (P.rows || []).map(([f, c, t, a, m]) => ({ f, c: +c, t: +t, a: +a, m: +m })), T = rows.reduce((x, r) => x + r.t, 0), slow = rows.slice().sort((a, b) => b.a - a.a)[0];
  rows.forEach(r => { r.sh = T ? 100 * r.t / T : 0; });
  let since = '–';
  try { if (P.since) since = new Date(P.since).toLocaleDateString(sdLang(), { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) {}
  return { html: (P.rows ? '' : `<p class="sd-note">${sdEsc(sdT('The database does not share these figures.'))}</p>`) + sdKpis([[sdT('Functions'), sdNum(rows.length)], [sdT('Most total time'), rows[0] ? rows[0].f : '–'], [sdT('Slowest on average'), slow ? slow.f + ' · ' + sdMs(slow.a) : '–'], [sdT('Counted since'), since]]),
    tables: [{ cols: [cS('f', 'Function'), cN('c', 'Calls'), cN('a', 'Average', sdMs), cN('m', 'Slowest', sdMs), cN('t', 'Total time', v => sdDur(v / 1000)), pctCol('sh', 'Share of time')], sort: 't', rows }] };
});
def(88, 'social', 'Call quality ratings', 'Answers to "How was the call?" after a call of more than 10 seconds: stars from 1 to 5, the problems ticked, and the average by connection route, device, kind of call and video. Ratings are kept 90 days.', ['game', 'cc', 'dev'], I => {
  const S = I.byV('m79'), n = S.reduce((a, x) => a + x.n, 0), st = S.reduce((a, x) => a + x.n * +x.v, 0), low = S.filter(x => +x.v <= 3).reduce((a, x) => a + x.n, 0);
  const L = { direct: 'Direct', relay: 'Through the relay', mixed: 'Mixed', none: 'Not connected', desktop: 'Computer', phone: 'Phone', dm: 'Private calls', group: 'Group calls', video: 'Video', voice: 'Voice only' };
  const W = { hear: 'Could not hear', echo: 'Echo', froze: 'Video froze', dropped: 'Call dropped', delay: 'Delay' };
  const by = (f, t) => I.byV(f).map(x => ({ t: sdT(t), v: sdT(L[x.v] || x.v), n: x.n, a: x.n ? x.s / x.n : null }));
  return { html: sdKpis([[sdT('Ratings'), sdNum(n)], [sdT('Average rating'), n ? sdNum(st / n, 2) + ' / 5' : '–'], [sdT('3 stars or fewer'), sdPct(low, n)], [sdT('Reconnections per call'), n ? sdNum(I.tot('m79.rc').s / n, 2) : '–']]) + sdBars([5, 4, 3, 2, 1].map(s => ({ l: '★'.repeat(s), v: (S.find(x => +x.v === s) || { n: 0 }).n }))),
    tables: [{ cols: [cS('t', 'Split'), cS('v', 'Value'), cN('n', 'Ratings'), cN('a', 'Average rating', v => v == null ? '–' : sdNum(v, 2))], sort: 'n', rows: by('m79.r', 'Connection route').concat(by('m79.d', 'Device'), by('m79.k', 'Kind of call'), by('m79.v', 'Video')) },
      { title: sdT('Problems ticked'), cols: [cS('v', 'Problem'), cN('n', 'Ratings'), pctCol('r', 'Share of ratings')], sort: 'n', rows: I.byV('m79.why').map(x => ({ v: sdT(W[x.v] || x.v), n: x.n, r: n ? 100 * x.n / n : 0 })) }] };
});
def(89, 'social', 'In-call features', 'Calls of players who allow statistics, and the share of them where the player used each feature at least once. Leader actions come from the call records of every group call and are not split by country or device.', ['game'], I => {
  const n = I.tot('m81').n, U = new Map(I.byV('m81.u').map(x => [x.v, x])), u = k => U.get(k) || { n: 0, s: 0 };
  const rows = [['hand', 'Raised a hand'], ['scr', 'Shared the screen'], ['tab', 'Shared this tab'], ['cam', 'Paused the camera'], ['chat', 'Opened the chat'], ['lead', 'Used a leader action']].map(([k, l]) => ({ v: sdT(l), n: u(k).n, r: n ? 100 * u(k).n / n : 0, s: u(k).s }));
  const A = { mute: 'Muted someone', muteall: 'Asked everyone to mute', stopscr: 'Stopped a screen share', remove: 'Removed someone' };
  return { html: sdKpis([[sdT('Calls'), sdNum(n)], [sdT('Group calls'), sdNum(I.val('m81.k', 'group').n)], [sdT('Raised a hand'), sdPct(u('hand').n, n)], [sdT('Shared the screen'), sdPct(u('scr').n, n)]]) + sdBars(rows.map(r => ({ l: r.v, v: r.n }))),
    tables: [{ cols: [cS('v', 'Feature'), cN('n', 'Calls'), pctCol('r', 'Share of calls'), cN('s', 'Times used')], sort: 'n', rows },
      { title: sdT('Leader actions in group calls'), cols: [cS('v', 'Action'), cN('n', 'Times')], sort: 'n', rows: I.byV('m80').map(x => ({ v: sdT(A[x.v] || x.v), n: x.n })) }] };
});
def(90, 'social', 'Call window', 'Calls of players who allow statistics, and the share of them where the player moved, resized or minimised the call window, used picture-in-picture or fullscreen, changed the layout or pinned someone, with the layout in use when the call ended.', ['game'], I => {
  const n = I.tot('m81').n, U = new Map(I.byV('m81.u').map(x => [x.v, x])), u = k => U.get(k) || { n: 0, s: 0 };
  const rows = [['mv', 'Moved the window'], ['rz', 'Resized the window'], ['min', 'Minimised to a bubble'], ['max', 'Maximised'], ['pip', 'Picture-in-picture'], ['fs', 'Fullscreen'], ['ly', 'Changed the layout'], ['pin', 'Pinned someone'], ['self', 'Hid or showed their own video']].map(([k, l]) => ({ v: sdT(l), n: u(k).n, r: n ? 100 * u(k).n / n : 0, s: u(k).s }));
  const LY = { auto: 'Automatic', grid: 'Grid', spk: 'Speaker', '?': 'Unknown' }, ly = I.byV('m81.lay');
  return { html: sdKpis([[sdT('Calls'), sdNum(n)], [sdT('Moved the window'), sdPct(u('mv').n, n)], [sdT('Minimised to a bubble'), sdPct(u('min').n, n)], [sdT('Picture-in-picture'), sdPct(u('pip').n, n)]]) + sdBars(rows.map(r => ({ l: r.v, v: r.n }))),
    tables: [{ cols: [cS('v', 'Action'), cN('n', 'Calls'), pctCol('r', 'Share of calls'), cN('s', 'Times used')], sort: 'n', rows },
      { title: sdT('Layout when the call ended'), cols: [cS('v', 'Layout'), cN('n', 'Calls'), shCol], sort: 'n', rows: ly.map(x => ({ v: sdT(LY[x.v] || x.v), n: x.n, sh: n ? 100 * x.n / n : 0 })) }] };
});
def(91, 'dev', 'Call connection', 'Calls of players who allow statistics. Failed: answered or joined but never connected to anyone (calls nobody answered and calls left within 10 seconds are not counted). Time to connect: from answering or joining to the first connection. Route: direct between the browsers or through the relay server. Reconnections: times a connection dropped and came back.', ['game'], I => {
  const ok = I.val('m82.con', 'ok').n, f = I.val('m82.con', 'fail').n, ct = I.tot('m82.ct'), R = { direct: 'Direct', relay: 'Through the relay', mixed: 'Mixed', none: 'Unknown' };
  return { html: sdKpis([[sdT('Connected'), sdPct(ok, ok + f)], [sdT('Failed to connect'), sdNum(f)], [sdT('Average time to connect'), sdDur(sdAvg(ct.s, ct.n))], [sdT('Calls with a reconnection'), sdPct(I.tot('m82.drop').n, ok)], [sdT('Reconnections per call'), ok ? sdNum(I.tot('m82.rc').s / ok, 2) : '–']]) + sdCols(bkItems(I, 'm82.ct', 'sec')),
    tables: [bkTable(I, 'm82.ct', 'sec', sdT('Time to connect')), { title: sdT('Connection route'), cols: [cS('v', 'Route'), cN('n', 'Calls'), shCol], sort: 'n', rows: I.byV('m82.rt').map(x => ({ v: sdT(R[x.v] || x.v), n: x.n, sh: ok ? 100 * x.n / ok : 0 })) }] };
});
def(92, 'social', 'Voice messages', 'Voice messages sent in private chats and groups, their average length, and how many were sent to be listened to once. Counts only: the recordings are never read.', ['game', 'cc', 'dev'], I => {
  const d = I.tot('m83.dm'), g = I.tot('m83.group'), n = d.n + g.n, o = I.val('m85.once', 'voice').n;
  return { html: sdKpis([[sdT('Voice messages'), sdNum(n)], [sdT('In private chats'), sdNum(d.n)], [sdT('In groups'), sdNum(g.n)], [sdT('Average length'), sdDur(sdAvg(d.s + g.s, n))], [sdT('Listen once'), sdPct(o, n)]]),
    tables: [{ cols: [cS('v', 'Where'), cN('n', 'Voice messages'), shCol, cN('a', 'Average length', sdDur)], sort: 'n', rows: [{ v: sdT('Private chats'), n: d.n, sh: n ? 100 * d.n / n : 0, a: sdAvg(d.s, d.n) }, { v: sdT('Groups'), n: g.n, sh: n ? 100 * g.n / n : 0, a: sdAvg(g.s, g.n) }] }] };
});
def(93, 'social', 'Polls', 'Polls created in groups, their number of options, polls that allow several answers, votes cast in the period, and the share of group members who voted in the polls created in the period.', ['game', 'cc', 'dev'], I => {
  const p = I.tot('m84'), m = I.tot('m84.multi').n, r = I.tot('m84.r'), v = I.tot('m84.v').n;
  return { html: sdKpis([[sdT('Polls'), sdNum(p.n)], [sdT('Votes'), sdNum(v)], [sdT('Options per poll'), p.n ? sdNum(p.s / p.n, 1) : '–'], [sdT('Several answers allowed'), sdPct(m, p.n)], [sdT('Members who voted'), sdPct(r.s, r.n)]]),
    tables: [{ cols: [cS('v', 'Figure'), cN('n', 'Count')], rows: [{ v: sdT('Polls'), n: p.n }, { v: sdT('Several answers allowed'), n: m }, { v: sdT('Votes'), n: v }, { v: sdT('Group members reached'), n: r.n }, { v: sdT('Members who voted'), n: r.s }] }] };
});
def(94, 'safe', 'View once, disappearing messages and location', 'Pictures and voice messages sent to be opened once, how many were opened (once each, even when several group members opened them) and how fast, the openings by each person, messages sent while a disappearing timer was on, changes of the timer, timers on now, and locations shared (approximate or exact). Counts only: never the content or the coordinates.', ['game', 'cc', 'dev'], I => {
  const sent = k => I.val('m85.once', k).n, op = k => I.val('m85.open', k), fo = k => I.val('m85.first', k), ns = sent('image') + sent('voice'), oi = op('image'), ov = op('voice'), on = oi.n + ov.n, fi = fo('image'), fv = fo('voice'), nf = fi.n + fv.n;
  const la = I.val('m85.loc', 'approx').n, le = I.val('m85.loc', 'exact').n, cg = sdX(I).cg || {}, TL = { '0': 'Off', '86400': '24 hours', '604800': '7 days', '7776000': '90 days' };
  const tm = I.byV('m85.tm').map(x => ({ v: sdT(TL[x.v] || x.v), n: x.n })), dmt = Object.entries(cg.dmt || {}).map(([k, n]) => ({ v: sdT(TL[k] || k), n: +n || 0 }));
  return { html: sdKpis([[sdT('Sent to open once'), sdNum(ns)], [sdT('Opened'), sdNum(nf)], [sdT('Average time to open'), sdDur(sdAvg(fi.s + fv.s, nf))], [sdT('Openings'), sdNum(on), sdT('One per person who opened it')], [sdT('Sent with a timer on'), sdNum(I.tot('m85.exp').n)], [sdT('Locations shared'), sdNum(la + le)], [sdT('Exact locations'), sdPct(le, la + le)]]),
    tables: [{ title: sdT('Open once'), cols: [cS('v', 'Kind'), cN('n', 'Sent'), cN('o', 'Opened'), cN('p', 'Openings'), cN('a', 'Average time to open', sdDur)], rows: [{ v: sdT('Pictures'), n: sent('image'), o: fi.n, p: oi.n, a: sdAvg(fi.s, fi.n) }, { v: sdT('Voice messages'), n: sent('voice'), o: fv.n, p: ov.n, a: sdAvg(fv.s, fv.n) }] },
      { title: sdT('Timer changes'), cols: [cS('v', 'Timer'), cN('n', 'Changes')], sort: 'n', rows: tm },
      { title: sdT('Timers on now'), cols: [cS('v', 'Timer'), cN('n', 'Chats')], sort: 'n', rows: dmt.concat([{ v: sdT('Groups with a timer'), n: +cg.gtm || 0 }]) }] };
});
def(95, 'social', 'Stories', 'Stories posted by kind and audience, views and the people who viewed them, quick reactions, private replies, stories removed and reported. Muted people and audience settings are as they are now.', ['game', 'cc', 'dev'], I => {
  const K = I.byV('m86'), n = K.reduce((a, x) => a + x.n, 0), v = I.tot('m86.view'), cg = sdX(I).cg || {};
  const KL = { text: 'Text', image: 'Picture', voice: 'Voice' }, AL = { all: 'Everyone', except: 'Everyone except some', only: 'Only some' };
  return { html: sdKpis([[sdT('Stories'), sdNum(n)], [sdT('Views'), sdNum(v.n)], [sdT('Views per story'), n ? sdNum(v.n / n, 1) : '–'], [sdT('Quick reactions'), sdNum(I.tot('m86.rx').n)], [sdT('Replies'), sdNum(I.tot('m86.re').n)], [sdT('Reported'), sdNum(I.tot('m86.rep').n)]]) + sdBars(K.map(x => ({ l: sdT(KL[x.v] || x.v), v: x.n }))),
    tables: [{ cols: [cS('v', 'Kind'), cN('n', 'Stories'), shCol], sort: 'n', rows: K.map(x => ({ v: sdT(KL[x.v] || x.v), n: x.n, sh: n ? 100 * x.n / n : 0 })) },
      { title: sdT('Audience'), cols: [cS('v', 'Audience'), cN('n', 'Stories'), cN('p', 'Players with this setting now')], sort: 'n', rows: ['all', 'except', 'only'].map(k => ({ v: sdT(AL[k]), n: I.val('m86.aud', k).n, p: +(cg.sau || {})[k] || 0 })) },
      { title: sdT('Other figures'), cols: [cS('v', 'Figure'), cN('n', 'Count')], rows: [{ v: sdT('Viewers (one per day)'), n: I.tot('m86.vu').n }, { v: sdT('Removed'), n: I.tot('m86.del').n }, { v: sdT('Muted people now'), n: +cg.smu || 0 }] }] };
});
def(96, 'social', 'Invite links', 'Group invite links created and turned off, and what happened when players opened one: joined at once, asked to join, refused, or only looked. Approved: requests from a link accepted by an admin.', ['game', 'cc', 'dev'], I => {
  const J = k => I.val('m87.j', k).n, op = I.byV('m87.j').reduce((a, x) => a + x.n, 0), SL = { seen: 'Only looked', asked: 'Asked to join', joined: 'Joined', refused: 'Refused' };
  return { html: sdKpis([[sdT('Links created'), sdNum(I.tot('m87.new').n)], [sdT('Turned off'), sdNum(I.tot('m87.off').n)], [sdT('Links opened'), sdNum(op)], [sdT('Joined'), sdPct(J('joined'), op)], [sdT('Approved'), sdNum(I.tot('m87.ok').n)]]) + sdFunnel([[op, 'Links opened'], [J('asked') + J('joined') + J('refused'), 'Asked or joined'], [J('joined'), 'Joined']].map(([v, l]) => ({ l: sdT(l), n: v }))),
    tables: [{ cols: [cS('v', 'Result'), cN('n', 'Players'), shCol], sort: 'n', rows: I.byV('m87.j').map(x => ({ v: sdT(SL[x.v] || x.v), n: x.n, sh: op ? 100 * x.n / op : 0 })) }] };
});
def(97, 'social', 'Group roles, archived and muted chats', 'As it is now, whatever the period: groups with more than one admin, group settings, chats archived, muted or cleared, and the chat privacy choices.', ['game', 'cc', 'dev', 'acct'], I => {
  const c = sdX(I).cg || {}, g = +c.g || 0, A = c.arch || {}, M = c.mute || {}, L = c.ls || {}, pc = v => g ? 100 * v / g : 0;
  const S = [['g2a', 'More than one admin'], ['gsend', 'Only admins can send'], ['gedit', 'Only admins can edit the group'], ['gadd', 'Only admins can add people'], ['gappr', 'Admins approve new members'], ['glink', 'Admins approve joins from links'], ['gdesc', 'With a description'], ['gtm', 'With a disappearing timer']];
  return { html: sdKpis([[sdT('Groups'), sdNum(g)], [sdT('More than one admin'), sdPct(+c.g2a || 0, g)], [sdT('Archived chats'), sdNum((+A.dm || 0) + (+A.group || 0))], [sdT('Muted chats'), sdNum((+M.dm || 0) + (+M.group || 0))], [sdT('Read receipts off'), sdNum(+c.rcpt || 0)]]),
    tables: [{ title: sdT('Group settings'), cols: [cS('v', 'Setting'), cN('n', 'Groups'), pctCol('r', 'Share of groups')], rows: S.map(([k, l]) => ({ v: sdT(l), n: +c[k] || 0, r: pc(+c[k] || 0) })) },
      { title: sdT('Chats'), cols: [cS('v', 'State'), cN('d', 'Private chats'), cN('g', 'Groups')], rows: [{ v: sdT('Archived'), d: +A.dm || 0, g: +A.group || 0 }, { v: sdT('Muted'), d: +M.dm || 0, g: +M.group || 0 }, { v: sdT('Cleared'), d: +c.clr || 0, g: 0 }] },
      { title: sdT('Chat privacy'), cols: [cS('v', 'Choice'), cN('n', 'Players')], rows: [{ v: sdT('Read receipts off'), n: +c.rcpt || 0 }, { v: sdT('Last seen: friends'), n: +L.friends || 0 }, { v: sdT('Last seen: nobody'), n: +L.nobody || 0 }, { v: sdT('Ask before being added to a group'), n: +c.gask || 0 }] }] };
});
def(98, 'act', 'Notifications', 'How often players who allow statistics opened the notification list, and which kinds of notification they clicked, in the list or on the pop-up. Clicks on the system notifications outside the page are not counted.', ['game'], I => {
  const KL = { dm: 'Message', image: 'Picture', file: 'File', invite: 'Game invitation', join: 'Joining a party', cgi: 'Group invitation', fr: 'Friends', online: 'Friend online', call: 'Missed call', game: 'New games, play requests, challenges', '?': 'Unknown' }, all = new Map();
  [['click', 'c'], ['toast', 't']].forEach(([f, k]) => I.byV('m88.' + f).forEach(x => { const o = all.get(x.v) || { v: sdT(KL[x.v] || x.v), c: 0, t: 0 }; o[k] += x.n; all.set(x.v, o); }));
  const rows = [...all.values()].map(r => Object.assign(r, { n: r.c + r.t })), c = rows.reduce((a, r) => a + r.c, 0), t = rows.reduce((a, r) => a + r.t, 0);
  return { html: sdKpis([[sdT('List opened'), sdNum(I.val('m88', 'open').n)], [sdT('Clicked in the list'), sdNum(c)], [sdT('Pop-ups clicked'), sdNum(t)]]) + sdBars(rows.slice().sort((a, b) => b.n - a.n).map(r => ({ l: r.v, v: r.n }))),
    tables: [{ cols: [cS('v', 'Kind'), cN('n', 'Clicks'), cN('c', 'In the list'), cN('t', 'On the pop-up')], sort: 'n', rows }] };
});
def(99, 'act', 'New features in use', 'Totals only, nothing per player. Friend codes, showcases and streaks are as they are now; the other figures are for the period. Friend requests by code, recaps opened and Today row openings come from players who allow statistics. A streak allows one missed day between two days played, as on the home page.', ['game'], I => {
  const f = sdX(I).nf || {}, v = k => +f[k] || 0, ST = ['1', '2-3', '4-7', '8-14', '15-30', '31+'], stk = f.stk || {}, sn = ST.reduce((a, k) => a + (+stk[k] || 0), 0), ML = { off: 'Off', staff: 'Staff only', share: 'Part of the players' };
  const rows = [['Friend codes now', v('fc')], ['Friend codes made or renewed', v('fcn')], ['Friend requests sent with a code', I.val('m89', 'fcode').n], ['Profiles with a showcase', v('sc')], ['Profiles with badges chosen', v('bd')], ['Recaps opened', I.val('m89', 'recap').n], ['Games opened from the Today row', I.val('m89', 'today').n],
    ['Votes: like', v('vl')], ['Votes: not for me', v('vn')], ['Play requests sent', v('pc')], ['Play requests answered', v('pca')], ['Challenges sent', v('ch')], ['Challenges played', v('chp')], ['Challenges ended', v('che')]].map(([l, n], i) => ({ o: i, v: sdT(l), n }));
  return { html: sdKpis([[sdT('Friend codes now'), sdNum(v('fc'))], [sdT('Profiles with a showcase'), sdNum(v('sc'))], [sdT('Recaps opened'), sdNum(I.val('m89', 'recap').n)], [sdT('Play requests answered'), sdPct(v('pca'), v('pc'))], [sdT('Streaks going on'), sdNum(sn)]]) + sdCols(ST.map(k => ({ l: k, v: +stk[k] || 0 }))),
    tables: [{ cols: [cS('v', 'Feature'), cN('n', 'Count')], sort: 'o', dir: 1, rows },
      { title: sdT('Streaks going on, in days'), cols: [Object.assign(cS('v', 'Days'), { sk: 'o' }), cN('n', 'Players'), shCol], sort: 'o', dir: 1, rows: ST.map((k, i) => ({ o: i, v: k, n: +stk[k] || 0, sh: sn ? 100 * (+stk[k] || 0) / sn : 0 })) },
      { title: sdT('Feature switches not fully on'), cols: [cS('v', 'Feature'), cS('m', 'State'), cN('s', 'Share of players', x => x == null ? '–' : sdNum(x) + ' %')], rows: (f.off || []).map(([k, m, s]) => ({ v: k, m: sdT(ML[m] || m), s: m === 'share' ? s : null })) }] };
});
def(100, 'social', 'Ticket topics and reopened tickets', 'Tickets opened in the period by the topic chosen in the form (reports of a player are counted as reports), and closed tickets opened again, by the player who sent a new message or by staff.', ['game', 'cc', 'dev'], I => {
  const TL = { account: 'Account and sign-in', game: 'A game', chat: 'Friends, chat and calls', idea: 'Idea or suggestion', other: 'Something else', report: 'Report a player', none: 'No topic given' };
  const O = I.byV('m90'), R = I.byV('m90.ro'), n = O.reduce((a, x) => a + x.n, 0), rn = R.reduce((a, x) => a + x.n, 0), cl = I.tot('m42.res').n, top = O.slice().sort((a, b) => b.n - a.n)[0], all = new Map();
  O.forEach(x => all.set(x.v, { v: sdT(TL[x.v] || x.v), n: x.n, r: 0 }));
  R.forEach(x => { const o = all.get(x.v) || { v: sdT(TL[x.v] || x.v), n: 0, r: 0 }; o.r += x.n; all.set(x.v, o); });
  const rows = [...all.values()].map(r => Object.assign(r, { sh: n ? 100 * r.n / n : 0 }));
  return { html: sdKpis([[sdT('Tickets'), sdNum(n)], [sdT('Reopened'), sdNum(rn)], [sdT('Reopened per 100 closed'), cl ? sdNum(100 * rn / cl, 1) : '–'], [sdT('Reopened by the player'), sdPct(I.val('m90.rb', 'player').n, rn)], [sdT('Most common topic'), top ? sdT(TL[top.v] || top.v) : '–']]) + sdBars(O.slice().sort((a, b) => b.n - a.n).map(x => ({ l: sdT(TL[x.v] || x.v), v: x.n }))),
    tables: [{ cols: [cS('v', 'Topic'), cN('n', 'Tickets'), shCol, cN('r', 'Reopened')], sort: 'n', rows }] };
});
def(101, 'ads', 'Ad blockers', 'Share of sessions where an ad blocker hid a test element, by device class. Checked once per session in the browser of players who allow statistics; only yes or no and the kind of device are sent, without the account, and added to day totals. Nothing per player.', ['game', 'cc'], I => {
  const A = sdX(I).adb || [], D = [['desktop', 'Computer'], ['tablet', 'Tablet'], ['phone', 'Phone'], ['other', 'Other']], g = (k, i) => A.filter(r => r[0] === k).reduce((a, r) => a + (+r[i] || 0), 0), on = k => g(k, 1), off = k => g(k, 2);
  const rows = D.map(([k, l]) => ({ v: sdT(l), n: on(k) + off(k), o: on(k), r: on(k) + off(k) ? 100 * on(k) / (on(k) + off(k)) : 0 })).filter((r, i) => r.n || i < 3), n = rows.reduce((a, r) => a + r.n, 0), o = rows.reduce((a, r) => a + r.o, 0);
  return { html: sdKpis([[sdT('Sessions checked'), sdNum(n)], [sdT('With an ad blocker'), sdPct(o, n)], [sdT('On computers'), sdPct(on('desktop'), on('desktop') + off('desktop'))], [sdT('On phones'), sdPct(on('phone'), on('phone') + off('phone'))]]),
    tables: [{ cols: [cS('v', 'Device'), cN('n', 'Sessions checked'), cN('o', 'With an ad blocker'), pctCol('r', 'Share')], rows }] };
});
def(102, 'safe', 'Word filter refusals', 'Usernames, display names, group names and descriptions, polls and stories refused because they contain a blocked word. Noted by the browser when the filter refuses, counted only for players who allow statistics; the text is never sent or kept. Private and group messages have no word filter.', ['game', 'dev'], I => {
  const WL = { username: 'Usernames', display: 'Display names', group: 'Group names', descr: 'Group descriptions', poll: 'Polls', story: 'Stories', other: 'Other' };
  const W = I.byV('m92'), n = W.reduce((a, x) => a + x.n, 0), v = k => I.val('m92', k).n;
  return { html: sdKpis([[sdT('Refusals'), sdNum(n)], [sdT('Per day'), sdNum(sdAvg(n, I.days.length), 1)], [sdT('Usernames'), sdNum(v('username'))], [sdT('Polls and stories'), sdNum(v('poll') + v('story'))]]) + sdLine([{ t: sdT('Refusals'), v: I.day('m92').map(x => x.n) }], dayLab(I)),
    tables: [{ cols: [cS('v', 'Where'), cN('n', 'Refusals'), shCol], sort: 'n', rows: W.map(x => ({ v: sdT(WL[x.v] || x.v), n: x.n, sh: n ? 100 * x.n / n : 0 })) }] };
});
def(103, 'act', 'School days, weekends and holidays', 'Average players in each hour (Paris time) on French school days, weekends, days when all zones are on school holidays or it is a public holiday, and days when only some zones are on holiday. The holiday calendar below can be changed by admins; days outside it are left out.', [], I => {
  const x = sdX(I), S = x.sch || {}, dn = S.days || {}, T = [['sch', 'School days'], ['we', 'Weekends'], ['hol', 'Holidays'], ['part', 'Some zones on holiday']], H = new Map();
  (S.h || []).forEach(([t, h, n]) => H.set(t + ':' + h, +n || 0));
  const av = (t, h) => dn[t] ? (H.get(t + ':' + h) || 0) / dn[t] : 0, avd = t => dn[t] ? [...Array(24).keys()].reduce((a, h) => a + av(t, h), 0) / 24 : null;
  const pk = [...Array(24).keys()].reduce((b, h) => av('sch', h) > av('sch', b) ? h : b, 0), hh = h => String(h).padStart(2, '0') + ':00';
  const KL = { year: 'School year', holiday: 'School holidays', public: 'Public holiday' }, ZL = { all: 'All zones', A: 'Zone A', B: 'Zone B', C: 'Zone C' }, cal = x.cal || [];
  const opt = (o, L) => Object.keys(L).map(k => `<option value="${k}">${sdEsc(sdT(L[k]))}</option>`).join('');
  const ed = `<details class="sd-cal"${SD.calOpen ? ' open' : ''}><summary>${sdEsc(sdT('Holiday calendar'))} (${sdNum(cal.length)})</summary><ul class="sd-cal-l">${cal.map(([id, k, z, d0, d1, l]) => `<li><span>${sdEsc(sdT(KL[k] || k))} · ${sdEsc(sdT(ZL[z] || z))} · ${sdEsc(d0)} → ${sdEsc(d1)}${l ? ' · ' + sdEsc(l) : ''}</span><button type="button" class="sd-btn" data-sdcal-del="${+id}">${sdEsc(sdT('Remove'))}</button></li>`).join('')}</ul>
<div class="sd-cal-f"><label class="sd-f"><span>${sdEsc(sdT('Kind'))}</span><select data-sdcal="kind">${opt(0, KL)}</select></label><label class="sd-f"><span>${sdEsc(sdT('Zone'))}</span><select data-sdcal="zone">${opt(0, ZL)}</select></label><label class="sd-f"><span>${sdEsc(sdT('First day'))}</span><input type="date" data-sdcal="d0"></label><label class="sd-f"><span>${sdEsc(sdT('Last day'))}</span><input type="date" data-sdcal="d1"></label><label class="sd-f"><span>${sdEsc(sdT('Name'))}</span><input type="text" maxlength="80" data-sdcal="label"></label><button type="button" class="sd-btn pri" data-sdcal-add="1">${sdEsc(sdT('Add'))}</button></div><p class="sd-cal-n" role="status"></p></details>`;
  return { html: sdKpis(T.map(([t, l]) => [sdT(l), avd(t) == null ? '–' : sdNum(avd(t), 1)]).concat([[sdT('Busiest hour on school days'), dn.sch ? hh(pk) : '–']])) + ed,
    tables: [{ title: sdT('Players per hour'), cols: [Object.assign(cS('v', 'Hour'), { sk: 'o' })].concat(T.map(([t, l]) => cN(t, l, v => sdNum(v, 1)))), sort: 'o', dir: 1, rows: [...Array(24).keys()].map(h => Object.assign({ o: h, v: hh(h) }, Object.fromEntries(T.map(([t]) => [t, av(t, h)])))) },
      { title: sdT('Days in the period'), cols: [cS('v', 'Kind of day'), cN('n', 'Days')], rows: T.concat([['none', 'Outside the calendar']]).map(([t, l]) => ({ v: sdT(l), n: +dn[t] || 0 })) },
      { title: sdT('Holiday calendar'), cols: [cS('k', 'Kind'), cS('z', 'Zone'), cS('a', 'First day'), cS('b', 'Last day'), cS('l', 'Name')], rows: cal.map(([id, k, z, d0, d1, l]) => ({ k: sdT(KL[k] || k), z: sdT(ZL[z] || z), a: d0, b: d1, l })) }] };
});
const NF = { game: 'Not split by game', cc: 'Not split by country', dev: 'Not split by device', acct: 'Not split by account type' };
function sdCard(m, I) {
  let r;
  try { r = m.draw(I); } catch (e) { r = { html: `<p class="sd-err">${sdEsc(sdT('This measure could not be drawn.'))} ${sdEsc(e && e.message || '')}</p>`, tables: [] }; }
  m.last = r;
  const st = SD.st, act = m.nf.filter(k => (k === 'game' && st.game) || (k === 'cc' && st.cc) || (k === 'dev' && st.dev) || (k === 'acct' && st.acct !== 'players'));
  const tabs = (r.tables || []).map((t, i) => sdTableHtml(m.n + ':' + i, Object.assign({}, t, { cols: t.cols.map(c => Object.assign({}, c, { t: sdT(c.t) })) }))).join('');
  return `<article class="sd-card" id="sd-m${m.n}" data-sdn="${m.n}"><header class="sd-ch"><span class="sd-no">${m.n}</span><div class="sd-cht"><h3>${sdEsc(sdT(m.t))}</h3><p>${sdEsc(sdT(m.d))}</p></div><button type="button" class="sd-csv" data-sdcsv="${m.n}" title="${sdEsc(sdT('Download this measure as CSV'))}">CSV</button></header>${act.length ? `<p class="sd-nf">${act.map(k => sdEsc(sdT(NF[k]))).join(' · ')}</p>` : ''}<div class="sd-cb">${r.html || ''}${tabs}</div></article>`;
}
const sdCell = v => { const s = v == null ? '' : String(v); return /[",;\n\r]/.test(s) || /^[=+\-@\t]/.test(s) ? '"' + (/^[=+\-@\t]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; };
function sdCsvOf(m) {
  const r = m.last || { tables: [] }, out = [];
  (r.tables || []).forEach(t => {
    out.push([m.n, sdT(m.t), t.title || ''].map(sdCell).join(','));
    out.push(t.cols.map(c => sdCell(sdT(c.t))).join(','));
    t.rows.forEach(row => out.push(t.cols.map(c => { const v = row[c.k]; return sdCell(c.k === 'game' ? sdGame(v) : typeof v === 'number' ? (isFinite(v) ? Math.round(v * 100) / 100 : '') : v); }).join(',')));
    out.push('');
  });
  return out.join('\r\n');
}
function sdDownload(name, csv) {
  try {
    const u = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })), a = document.createElement('a');
    a.href = u; a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  } catch (e) {}
  SD.lastCsv = csv;
}
const sdName = n => 'gameplay-data-' + (n ? 'measure-' + n + '-' : '') + (SD.d ? SD.d.from + '-to-' + SD.d.to : 'export') + '.csv';
function sdBar() {
  const st = SD.st, sp = sdSpan(), gl = sdGames().slice().sort((a, b) => String(a.title).localeCompare(String(b.title), sdLang()));
  const opt = (v, t, cur) => `<option value="${sdEsc(v)}"${v === cur ? ' selected' : ''}>${sdEsc(t)}</option>`;
  const cc = (SD.dims && SD.dims.cc) || [];
  return `<div class="sd-filt" role="search"><label class="sd-f"><span>${sdEsc(sdT('Period'))}</span><select data-sdf="range">${SD_RANGES.map(([v, t]) => opt(v, sdT(t), st.range)).join('')}</select></label>
<label class="sd-f sd-fd"${st.range === 'c' ? '' : ' hidden'}><span>${sdEsc(sdT('From'))}</span><input type="date" data-sdf="from" value="${sdEsc(st.from || sp.from)}"></label>
<label class="sd-f sd-fd"${st.range === 'c' ? '' : ' hidden'}><span>${sdEsc(sdT('To'))}</span><input type="date" data-sdf="to" value="${sdEsc(st.to || sp.to)}"></label>
<label class="sd-f"><span>${sdEsc(sdT('Game'))}</span><select data-sdf="game">${opt('', sdT('All games'), st.game)}${gl.map(g => opt(g.id, g.title, st.game)).join('')}</select></label>
<label class="sd-f"><span>${sdEsc(sdT('Country'))}</span><select data-sdf="cc">${opt('', sdT('All countries'), st.cc)}${cc.map(c => opt(c, sdCountry(c), st.cc)).join('')}${st.cc && !cc.includes(st.cc) ? opt(st.cc, sdCountry(st.cc), st.cc) : ''}</select></label>
<label class="sd-f"><span>${sdEsc(sdT('Device'))}</span><select data-sdf="dev">${opt('', sdT('All devices'), st.dev)}${opt('desktop', sdT('Computer'), st.dev)}${opt('tablet', sdT('Tablet'), st.dev)}${opt('phone', sdT('Phone'), st.dev)}</select></label>
<label class="sd-f"><span>${sdEsc(sdT('Account type'))}</span><select data-sdf="acct">${SD_ACCT.map(([v, t]) => opt(v, sdT(t), st.acct)).join('')}</select></label>
<div class="sd-act"><button type="button" class="sd-btn" data-sda="reload">${sdEsc(sdT('Refresh'))}</button><button type="button" class="sd-btn pri" data-sda="csv">${sdEsc(sdT('Export all to CSV'))}</button></div></div>
<nav class="sd-nav" aria-label="${sdEsc(sdT('Groups of measures'))}">${SD_GROUPS.map(([k, t]) => `<a href="#sd-g-${k}" data-sdg="${k}">${sdEsc(sdT(t))}</a>`).join('')}</nav><div class="sd-msg" role="status"></div>`;
}
function sdDraw() {
  const el = SD.el;
  if (!el) return;
  const box = el.querySelector('.sd-body');
  if (!SD.d) { box.innerHTML = `<p class="sd-wait">${sdEsc(SD.err || sdT('Loading the data…'))}</p>`; return; }
  const I = sdIndex(SD.d);
  box.innerHTML = SD_GROUPS.map(([k, t]) => `<section class="sd-grp" id="sd-g-${k}"><h2>${sdEsc(sdT(t))}</h2><div class="sd-grid">${M.filter(m => m.g === k).map(m => sdCard(m, I)).join('')}</div></section>`).join('');
  sdMsg();
}
function sdMsg() {
  const m = SD.el && SD.el.querySelector('.sd-msg');
  if (!m) return;
  const d = SD.d, t = [];
  if (SD.busy) t.push(sdT('Updating…'));
  if (SD.err) t.push(SD.err);
  if (d) t.push(sdTf('{a} to {b}', { a: new Date(d.from + 'T12:00:00').toLocaleDateString(sdLang()), b: new Date(d.to + 'T12:00:00').toLocaleDateString(sdLang()) }) + ' · ' + sdTf('updated {t}', { t: new Date(d.at).toLocaleTimeString(sdLang(), { hour: '2-digit', minute: '2-digit' }) }));
  if (d && d.pending > 0) t.push(sdTf('Still preparing {n} older days', { n: sdNum(d.pending) }));
  m.textContent = t.join(' · ');
  m.classList.toggle('bad', !!SD.err);
}
async function sdFetch(fresh) {
  const my = ++SD.seq, sp = sdSpan(), st = SD.st;
  SD.busy = true; SD.err = ''; sdMsg();
  try {
    if (!SD.dims) sdRpc('admin_measures_dims', {}).then(x => { if (x && my === SD.seq) { SD.dims = x; const b = SD.el && SD.el.querySelector('.sd-top'); if (b) { b.innerHTML = sdBar(); } } }).catch(() => {});
    const d = await sdRpc('admin_measures', { p_from: sp.from, p_to: sp.to, p_game: st.game || null, p_cc: st.cc || null, p_dev: st.dev || null, p_acct: st.acct, p_fresh: fresh === true });
    if (my !== SD.seq) return;
    SD.d = d; SD.busy = false;
    sdDraw();
    clearTimeout(SD.tm);
    if (d && d.pending > 0 && SD.tries++ < 20) SD.tm = setTimeout(sdFetch, 1200); else SD.tries = 0;
  } catch (e) {
    if (my !== SD.seq) return;
    SD.busy = false; SD.err = /admins only/i.test(String(e && e.message)) ? sdT('Only admins can see this data.') : sdT('Could not load the data. Check the connection and try again.');
    if (!SD.d) sdDraw(); else sdMsg();
  }
}
function sdWire(el) {
  el.addEventListener('change', e => {
    const f = e.target.closest && e.target.closest('[data-sdf]');
    if (!f) return;
    const k = f.dataset.sdf;
    SD.st[k] = f.value;
    if (k === 'range') { el.querySelectorAll('.sd-fd').forEach(x => { x.hidden = f.value !== 'c'; }); if (f.value === 'c') { const sp = sdSpan(); SD.st.from = SD.st.from || sp.from; SD.st.to = SD.st.to || sp.to; } }
    if (k === 'from' || k === 'to') SD.st.range = 'c';
    SD.sort = {}; SD.open = {};
    sdSave(); sdFetch();
  });
  el.addEventListener('click', e => {
    const t = e.target;
    if (!(t instanceof Element)) return;
    const a = t.closest('[data-sda]');
    if (a) { if (a.dataset.sda === 'reload') sdFetch(true); else if (SD.d) sdDownload(sdName(0), M.map(sdCsvOf).join('\r\n')); return; }
    const c = t.closest('[data-sdcsv]');
    if (c) { const m = M.find(x => x.n === +c.dataset.sdcsv); if (m) sdDownload(sdName(m.n), sdCsvOf(m)); return; }
    const g = t.closest('[data-sdg]');
    if (g) { e.preventDefault(); const s = el.querySelector('#sd-g-' + g.dataset.sdg); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
    const cd = t.closest('[data-sdcal-del]'), ca = t.closest('[data-sdcal-add]');
    if (cd || ca) { sdCal(t.closest('.sd-cal'), cd ? { p_id: +cd.dataset.sdcalDel, p_kind: null, p_zone: null, p_d0: null, p_d1: null, p_label: null } : null); return; }
    const mo = t.closest('[data-sdm]');
    const h = t.closest('[data-sdk]');
    if (!mo && !h) return;
    const card = t.closest('.sd-card'), m = card && M.find(x => x.n === +card.dataset.sdn);
    if (!m) return;
    if (mo) SD.open[mo.dataset.sdm] = true;
    else { const id = h.closest('[data-sdt]').dataset.sdt, k = h.dataset.sdk, cur = SD.sort[id]; SD.sort[id] = { k, d: cur && cur.k === k ? -cur.d : (m.last.tables[+id.split(':')[1]].cols.find(x => x.k === k) || {}).num ? -1 : 1 }; }
    card.outerHTML = sdCard(m, sdIndex(SD.d));
  });
}
async function sdCal(box, del) {
  if (!box) return;
  const q = k => box.querySelector(`[data-sdcal="${k}"]`), note = box.querySelector('.sd-cal-n');
  const b = del || { p_id: null, p_kind: q('kind').value, p_zone: q('zone').value, p_d0: q('d0').value || null, p_d1: q('d1').value || null, p_label: q('label').value };
  if (!del && (!b.p_d0 || !b.p_d1 || b.p_d1 < b.p_d0)) { note.textContent = sdT('Choose the first and last day.'); return; }
  note.textContent = sdT('Saving…');
  try { await sdRpc('admin_sd_cal_set', b); SD.calOpen = true; await sdFetch(true); }
  catch (e) { note.textContent = sdT('Could not save the calendar.'); }
}
function render(el) {
  if (!el) return;
  SD.el = el; SD.st = sdLoad();
  el.classList.add('sd');
  el.innerHTML = `<div class="sd-top">${sdBar()}</div><div class="sd-body"></div>`;
  if (!el.__sd) { el.__sd = 1; sdWire(el); }
  sdDraw();
  sdFetch();
}
window.Ameplay = window.Ameplay || {};
Ameplay.statsData = Object.assign(Ameplay.statsData || {}, { render, refresh: () => sdFetch(true), measures: () => M.map(m => ({ n: m.n, group: m.g, title: m.t })), csv: () => M.map(sdCsvOf).join('\r\n') });
Object.defineProperty(Ameplay.statsData, 'data', { configurable: true, get: () => SD.d });
})();
