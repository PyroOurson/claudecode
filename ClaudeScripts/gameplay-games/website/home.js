const HM_KEY = 'gameplay:home', HM_WKEY = 'gameplay:welcome';
const DAILY_GAMES = ['word-guess', 'connections', 'crossword', 'spelling-bee', 'word-search', 'wavelength', 'trivia-crack', 'globe-guess', 'wiki-race', 'brick-bros'];
const HM_LIKES = [
  ['puzzle', 'Puzzle', g => g.info.genres.some(k => k === 'Puzzle' || k === 'Brain')],
  ['action', 'Action', g => g.info.genres.some(k => k === 'Action' || k === 'Arcade' || k === 'Skill')],
  ['racing', 'Racing', g => g.info.genres.some(k => k === 'Racing' || k === 'Runner')],
  ['sports', 'Sports', g => g.info.genres.includes('Sports')],
  ['friends', 'With friends', g => onlineMax(g.info.pl) > 0]
];
const HM_ICO = {
  check: '<svg class="hm-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.2 4.2L19 7"/></svg>',
  flame: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4.1 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.3 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>'
};
const HM = { d: {}, busy: false, dbusy: false, ds: 0, lk: null, boot: false, art: false, html: '', whtml: '', w: null, wv: false, wt: 0, br: true };
try { const o = JSON.parse(localStorage.getItem(HM_KEY) || 'null'); if (o && typeof o === 'object' && !Array.isArray(o)) HM.d = o; } catch (e) {}
const hmSave = () => { try { localStorage.setItem(HM_KEY, JSON.stringify(HM.d)); } catch (e) {} };
const hmOn = (k, early) => early || typeof gpOn !== 'function' || !!gpOn(k);
const hmWall = () => typeof lzHold === 'function' && lzHold();
const hmDay = t => dayKey(new Date(+t));
const hmPlayedToday = id => !!S.last[id] && hmDay(S.last[id]) === dayKey();
function hmWel() {
  if (HM.w) return HM.w;
  let o = null;
  try { o = JSON.parse(localStorage.getItem(HM_WKEY) || 'null'); } catch (e) {}
  HM.w = o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  if (!Array.isArray(HM.w.likes)) HM.w.likes = [];
  return HM.w;
}
const hmWSave = () => { try { localStorage.setItem(HM_WKEY, JSON.stringify(HM.w)); } catch (e) {} };

function hmPopIds() {
  const p = HM.d.pop, live = hmOn('popular') && p && Array.isArray(p.ids) ? p.ids.filter(id => typeof id === 'string' && byId.has(id)) : [];
  let head = live.length ? uniq(live.concat(POP_NOW)) : POP_NOW.slice();
  const L = hmOn('welcome') ? hmWel().likes : [], fs = HM_LIKES.filter(x => L.includes(x[0])).map(x => x[2]);
  if (fs.length) {
    const hit = g => fs.some(f => f(g)), pop = head.map(id => byId.get(id)).filter(Boolean);
    const pick = pop.filter(hit).concat(games.filter(g => hit(g) && !pop.includes(g)).sort((a, b) => a.info.rank - b.info.rank)).slice(0, 10);
    head = uniq(pick.map(g => g.id).concat(head));
  }
  return head;
}

function hmLikeMap() {
  const uid = SB.user ? SB.user.id : '', key = uid + ':' + byId.size;
  if (HM.lk && HM.lku === key) return HM.lk;
  HM.lk = new Map(); HM.lku = key;
  const L = HM.d.likes;
  if (L && Array.isArray(L.list) && (!L.u || (SB.user && SB.user.id === L.u))) L.list.forEach(x => { if (x && typeof x.g === 'string' && byId.has(x.g) && x.n >= 20) HM.lk.set(x.g, x); });
  return HM.lk;
}
const hmLike = (id, early) => hmOn('likes', early) ? hmLikeMap().get(id) || null : null;
const hmRate = g => { const x = hmLike(g.id); return x && !x.h ? +x.w || 0 : -1; };
function hmSorts(early) {
  const i = SORTS.findIndex(s => s[0] === 'top'), want = hmOn('likes', early) && [...hmLikeMap().values()].some(x => !x.h);
  if (want && i < 0) SORTS.splice(SORTS.findIndex(s => s[0] === 'rec') + 1, 0, ['top', 'Top rated']);
  else if (!want && i >= 0) { SORTS.splice(i, 1); if (state.sort === 'top') state.sort = ''; }
}
hmSorts(true);

function hmInfo(g) {
  const box = document.querySelector('#ginfo .gi-facts');
  if (!box || !g) return;
  let el = box.querySelector('.hm-like');
  const x = hmLike(g.id), staff = typeof adIsAdmin === 'function' && adIsAdmin();
  if (!x || (x.h && !staff)) { if (el) el.remove(); return; }
  const txt = auT('{p} % liked').replace('{p}', x.pct) + ' · ' + auT(x.n === 1 ? '{n} vote' : '{n} votes').replace('{n}', x.n.toLocaleString(window.gpI18n ? gpI18n.lang : 'en'));
  const h = `<dt>Players' opinion</dt><dd><span>${esc(txt)}</span>${staff ? `<button class="link hm-hide" type="button" data-hmhide="${x.h ? 0 : 1}">${x.h ? 'Hidden from players · Show' : 'Hide from players'}</button>` : ''}</dd>`;
  if (!el) { el = document.createElement('div'); el.className = 'hm-like'; box.append(el); }
  if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; }
}
async function hmHide(btn) {
  const g = view === 'game' && ((cur && cur.g) || pend);
  if (!g || btn.disabled) return;
  btn.disabled = true;
  try {
    const r = await sbRest('rpc/likes_hide', { method: 'POST', body: { p_game: g.id, p_hide: btn.dataset.hmhide === '1' } });
    if (Array.isArray(r)) { HM.d.likes = { at: Date.now(), u: SB.user ? SB.user.id : '', list: hmLikeRows(r) }; HM.lk = null; hmSave(); hmSorts(); }
    toast(btn.dataset.hmhide === '1' ? 'Hidden from players' : 'Shown to players');
  } catch (e) { toast('Could not save. Try again.'); }
  btn.disabled = false;
  hmInfo(g);
}
const hmLikeRows = r => r.filter(x => x && typeof x.g === 'string').slice(0, 400).map(x => ({ g: x.g, pct: Math.max(0, Math.min(100, Math.round(+x.pct || 0))), n: Math.max(0, Math.round(+x.n || 0)), w: +x.w || 0, h: !!x.h }));

function hmFetch() {
  if (!SB.on || HM.busy || navigator.onLine === false || hmWall()) return Promise.resolve();
  const uid = SB.user ? SB.user.id : '', now = Date.now(), old = k => !HM.d[k] || !(now - (+HM.d[k].at || 0) < 36e5) || (HM.d[k].u || '') !== uid;
  const jobs = [];
  if (old('pop')) jobs.push(sbRest('rpc/popular_games', { method: 'POST', body: {}, auth: !!SB.user }).then(r => { HM.d.pop = { at: now, u: uid, ids: Array.isArray(r) ? r.filter(x => typeof x === 'string' && GID_RE.test(x)).slice(0, 18) : [] }; MIX = null; }, () => {}));
  if (old('likes')) jobs.push(sbRest('rpc/game_likes', { method: 'POST', body: {}, auth: !!SB.user }).then(r => { HM.d.likes = { at: now, u: uid, list: Array.isArray(r) ? hmLikeRows(r) : [] }; HM.lk = null; hmSorts(); }, () => {}));
  if (!jobs.length) return Promise.resolve();
  HM.busy = true;
  return Promise.all(jobs).then(() => { hmSave(); const g = view === 'game' && ((cur && cur.g) || pend); if (g) hmInfo(g); if (openK === 'filters') renderPanel(); }).finally(() => { HM.busy = false; });
}

const hmDaysLocal = () => Object.keys(S.daily).filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k) && S.daily[k] && (S.daily[k].s > 0 || S.daily[k].p > 0));
const hmDaysSrv = () => { const D = HM.d.days; return SB.user && D && D.u === SB.user.id && Array.isArray(D.list) ? D.list : []; };
function hmStreakOf(has, gentle) {
  let n = 0, rest = -99, pend = 0, miss = false;
  const d = new Date();
  for (let i = 0; i < 800; i++, d.setDate(d.getDate() - 1)) {
    if (has(dayKey(d))) { n += 1 + pend; pend = 0; miss = false; continue; }
    if (i === 0) continue;
    if (!gentle || miss || i - rest < 7) break;
    rest = i; miss = true; pend = n > 0 ? 1 : 0;
  }
  return n;
}
const hmDaysAll = () => { const s = new Set(hmDaysLocal()); if (hmOn('streak')) hmDaysSrv().forEach(k => s.add(k)); return [...s].sort(); };
function streakNow() {
  const s = new Set(hmDaysAll());
  return hmStreakOf(k => s.has(k), hmOn('streak'));
}
async function hmDaysSync(force) {
  if (!SB.on || !SB.user || !hmOn('streak') || HM.dbusy) return;
  const uid = SB.user.id, D = HM.d.days && HM.d.days.u === uid ? HM.d.days : null, known = new Set(D ? D.list : []), from = dayKey(new Date(Date.now() - 399 * 864e5));
  const send = hmDaysLocal().filter(k => !known.has(k) && k >= from).sort().slice(-400);
  if (!send.length && D && Date.now() - (+D.at || 0) < 6 * 36e5 && !force) return;
  if (!force && Date.now() - HM.ds < 60000) return;
  HM.dbusy = true; HM.ds = Date.now();
  try {
    const r = await sbRest('rpc/play_days_sync', { method: 'POST', body: { p_days: send.length ? send : null } });
    if (!SB.user || SB.user.id !== uid || !Array.isArray(r)) return;
    HM.d.days = { u: uid, at: Date.now(), list: r.filter(k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k)) };
    hmSave();
    hmPaint();
  } catch (e) {} finally { HM.dbusy = false; }
}

function hmImg(g) {
  if (!thumbsOn()) return '';
  const u = coverUrl(g);
  return `<img src="${u}"${u === BLANK ? ` data-hcv="${g.id}"` : ''} alt="" width="16" height="10" decoding="async" draggable="false">`;
}
function hmArts(root) {
  if (!root || !HM.art) return;
  const ims = root.querySelectorAll('img[data-hcv]');
  if (!ims.length) return;
  ims.forEach(im => { const id = im.dataset.hcv, g = byId.get(id); im.removeAttribute('data-hcv'); if (!g) return; const u = coverUrl(g); if (u !== BLANK) im.src = u; else im.dataset.cv = id; });
  lzScan();
}
function hmDailyList() {
  const L = hmOn('welcome') ? hmWel().likes : [], fs = HM_LIKES.filter(x => L.includes(x[0])).map(x => x[2]);
  const list = DAILY_GAMES.map(id => byId.get(id)).filter(g => g && !sfOff(g.id));
  return fs.length ? list.filter(g => fs.some(f => f(g))).concat(list.filter(g => !fs.some(f => f(g)))) : list;
}
const hmNavH = () => '<span class="sh-nav hm-nav"><button class="icon" type="button" data-hmnav="-1" aria-label="Scroll left">' + ARR(0) + '</button><button class="icon" type="button" data-hmnav="1" aria-label="Scroll right">' + ARR(1) + '</button></span>';
function hmNavFit(sec) {
  const row = sec && sec.querySelector('.hm-row'), nav = sec && sec.querySelector('.hm-nav');
  if (!row || !nav) return;
  const over = row.scrollWidth > row.clientWidth + 2;
  if (nav.hidden === over) nav.hidden = !over;
}
function hmSec(id, before) {
  let sec = document.getElementById(id);
  if (!sec) {
    sec = document.createElement('section');
    sec.id = id; sec.hidden = true;
    sec.setAttribute('aria-labelledby', id + 'h');
    const c = $('#continue');
    if (before) c.before(sec); else c.after(sec);
    sec.addEventListener('click', hmClick);
  }
  return sec;
}
function hmToday(browse) {
  hmBoot();
  HM.br = browse;
  HM.wl = hmWall();
  const sec = document.getElementById('today'), list = browse && hmOn('today') && !HM.wl ? hmDailyList() : [];
  if (HM.ready && !hmWall()) hmFetch();
  hmWelcome(browse);
  if (!list.length) { if (sec) sec.hidden = true; return; }
  const s = hmSec('today', false), done = list.filter(g => hmPlayedToday(g.id)).length, st = hmOn('streak') ? streakNow() : 0;
  const stH = st > 0 ? `<button class="hm-st" type="button" data-hmst="${st}" aria-label="${esc(auT(st === 1 ? '{n} day in a row' : '{n} days in a row').replace('{n}', st))}" title="${esc(auT(st === 1 ? '{n} day in a row' : '{n} days in a row').replace('{n}', st))}">${HM_ICO.flame}<b>${st}</b></button>` : '';
  const chips = list.map(g => { const d = hmPlayedToday(g.id); return `<a class="chip hm-c${d ? ' hm-done' : ''}" href="${href(g.id)}" data-id="${g.id}" data-src="today" style="--c:${tint(g)}"${d ? ` aria-label="${esc(auT('{g}, played today').replace('{g}', g.title))}"` : ''}><i class="hm-art">${hmImg(g)}</i><span translate="no">${esc(g.title)}</span>${d ? HM_ICO.check : ''}</a>`; }).join('');
  const h = `<div class="row-head"><h2 id="todayh">Today</h2>${stH}<span class="count hm-n">${esc(auT('{n} of {m} played today').replace('{n}', done).replace('{m}', list.length))}</span>${hmNavH()}</div><div class="hm-row" role="list">${chips}</div>`;
  if (h !== HM.html) {
    s.innerHTML = h; HM.html = h;
    s.querySelectorAll('.hm-c').forEach(a => a.setAttribute('role', 'listitem'));
    const row = s.querySelector('.hm-row'), x = HM.sx;
    row.addEventListener('scroll', () => { HM.sx = row.scrollLeft; }, { passive: true });
    if (x) requestAnimationFrame(() => { row.scrollLeft = x; });
    if (window.ResizeObserver) { if (!HM.ro) HM.ro = new ResizeObserver(() => hmNavFit(document.getElementById('today'))); HM.ro.disconnect(); HM.ro.observe(row); }
    hmArts(s);
  }
  s.hidden = false;
  if (SB.user && hmPlayedTodayAny()) hmDaysSync();
}
const hmPlayedTodayAny = () => { const k = dayKey(), x = S.daily[k]; return !!x && (x.s > 0 || x.p > 0) && !hmDaysSrv().includes(k); };

const HM_GOALS = [
  ['play3', 'Play 3 games', () => Object.keys(S.plays).filter(id => byId.has(id) && S.plays[id] > 0).length >= 3],
  ['daily', 'Play a daily puzzle', () => DAILY_GAMES.some(id => S.plays[id] > 0)],
  ['friend', 'Add a friend', () => !!(FR.list && FR.list.length)]
];
function hmWelDecide() {
  const W = hmWel();
  if (W.s) return W.s;
  if (SB.on && SB.user && !(SY.at > 0)) return '';
  if (SB.on && !SB.user) return '';
  W.s = Object.keys(S.plays).some(id => byId.has(id) && S.plays[id] > 0) ? 'no' : 'new';
  W.at = Date.now(); W.n = 0;
  hmWSave();
  return W.s;
}
function hmWelcome(browse) {
  const sec = document.getElementById('hmwel'), W = hmWel(), st = hmOn('welcome') ? hmWelDecide() : '';
  if (!st && hmOn('welcome') && !W.s && !HM.wt) HM.wt = setTimeout(function wait() { HM.wt = 0; if (hmWelDecide()) { if (view === 'home') hmWelcome(HM.br); } else if (Date.now() - T0 < 120000) HM.wt = setTimeout(wait, 1500); }, 1500);
  if (st !== 'new' || !browse) { if (sec) sec.hidden = true; return; }
  if (!HM.wv) { HM.wv = true; W.n = (+W.n || 0) + 1; hmWSave(); }
  const ok = HM_GOALS.map(g => g[2]()), n = ok.filter(Boolean).length;
  if (n === HM_GOALS.length) { W.s = 'done'; hmWSave(); if (sec) sec.hidden = true; toast('Getting started: all done!'); return; }
  const first = W.n <= 1, s = hmSec('hmwel', true);
  const goals = HM_GOALS.map((g, i) => `<button class="chip hm-c hm-g${ok[i] ? ' hm-done' : ''}" type="button" data-hmw="${g[0]}" aria-pressed="false"${ok[i] ? ` aria-label="${esc(auT('{g}: done').replace('{g}', auT(g[1])))}"` : ''}>${ok[i] ? HM_ICO.check : '<i class="hm-dot" aria-hidden="true"></i>'}<span>${g[1]}</span></button>`).join('');
  const likes = first ? `<div class="scard hm-wc"><h4>What do you like?</h4><div class="chips">${HM_LIKES.map(x => `<button class="chip" type="button" data-hmlike="${x[0]}" aria-pressed="${W.likes.includes(x[0])}">${x[1]}</button>`).join('')}</div><h4>Tips</h4><ul class="hm-tips"><li class="hm-kb"><span>Press / to search any game</span></li><li><span>Tap the heart on a game to keep it in Favourites</span></li><li><span>Add friends with the button at the top to play together</span></li></ul></div>` : '';
  const h = `<div class="row-head"><h2 id="hmwelh">${first ? 'Welcome to gameplay' : 'Getting started'}</h2><span class="count hm-n">${esc(auT('{n} of {m} done').replace('{n}', n).replace('{m}', HM_GOALS.length))}</span><button class="sh-all hm-skip" type="button" data-hmw="skip">Skip</button></div>${likes}<div class="hm-row hm-goals">${goals}</div>`;
  if (h !== HM.whtml) { s.innerHTML = h; HM.whtml = h; }
  s.hidden = false;
}
function hmClick(e) {
  const t = e.target;
  const nb = t.closest('[data-hmnav]');
  if (nb) { const row = nb.closest('section').querySelector('.hm-row'); row.scrollBy({ left: +nb.dataset.hmnav * row.clientWidth * .8, behavior: motionOK() ? 'smooth' : 'instant' }); return; }
  const sb = t.closest('[data-hmst]');
  if (sb) { const n = +sb.dataset.hmst; toast(auT(n === 1 ? '{n} day in a row. One rest day a week keeps your streak going.' : '{n} days in a row. One rest day a week keeps your streak going.').replace('{n}', n)); track('ui', { streak: n }); return; }
  const lb = t.closest('[data-hmlike]');
  if (lb) {
    const W = hmWel(), k = lb.dataset.hmlike, on = !W.likes.includes(k);
    W.likes = on ? W.likes.concat(k) : W.likes.filter(x => x !== k);
    hmWSave(); lb.setAttribute('aria-pressed', String(on)); HM.whtml = '';
    MIX = null; HM.html = '';
    track('ui', { like: k, on });
    if (view === 'home') { renderResults(); }
    return;
  }
  const wb = t.closest('[data-hmw]');
  if (!wb) return;
  const k = wb.dataset.hmw, W = hmWel();
  if (k === 'skip') { W.s = 'skip'; hmWSave(); const s = document.getElementById('hmwel'); if (s) s.hidden = true; track('ui', { welcome: 'skip' }); const m = $('#main'); if (m) m.focus({ preventScroll: true }); return; }
  if (k === 'play3') { toAll(true); return; }
  if (k === 'daily') { const a = document.querySelector('#today .hm-c'); if (a) { a.scrollIntoView({ block: 'nearest', behavior: motionOK() ? 'smooth' : 'instant' }); a.focus({ preventScroll: true }); } return; }
  if (k === 'friend') { e.stopPropagation(); const b = $('#abtn'); if (b) b.click(); }
}
function hmProfile() {
  const m = $('#prmodal');
  if (!m || m.hidden) return;
  const box = m.querySelector('.pcard');
  if (!box) return;
  let el = box.querySelector('.hm-pst');
  const st = hmOn('streak') ? streakNow() : 0;
  if (!st) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('span'); el.className = 'hm-pst'; const t = box.querySelector('.tiles'); if (t) t.before(el); else box.append(el); }
  const txt = auT(st === 1 ? '{n} day in a row' : '{n} days in a row').replace('{n}', st);
  const h = HM_ICO.flame + `<span>${esc(txt)}</span>`;
  if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; el.setAttribute('translate', 'no'); el.title = auT('One rest day a week keeps your streak going.'); }
}
function hmAuth() { hmSorts(); if (SB.user && HM.ready) { hmDaysSync(); hmFetch(); } if (HM.wl && !hmWall()) { HM.wl = false; hmPaint(); } }
function hmPaint() {
  if (view === 'home' && !cur && !pend) hmToday(HM.br);
  hmProfile();
}
function hmBoot() {
  if (HM.boot) return;
  HM.boot = true;
  hmSorts();
  const later = (fn, ms) => window.requestIdleCallback ? requestIdleCallback(fn, { timeout: ms }) : setTimeout(fn, Math.min(ms, 1500));
  later(() => { HM.art = true; hmArts(document.getElementById('today')); }, 3500);
  later(() => { HM.ready = true; hmFetch(); hmDaysSync(); }, 6000);
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-hmhide]'); if (b) { e.stopPropagation(); hmHide(b); } }, true);
  addEventListener('gp-features', () => { MIX = null; HM.lk = null; hmSorts(); hmPaint(); const g = view === 'game' && ((cur && cur.g) || pend); if (g) hmInfo(g); });
  addEventListener('storage', e => { if (e.key === HM_WKEY) { HM.w = null; HM.whtml = ''; hmPaint(); } });
  const pm = $('#prmodal');
  if (pm && window.MutationObserver) new MutationObserver(hmProfile).observe(pm, { attributes: true, attributeFilter: ['hidden'] });
  if (window.MutationObserver) { const f = $('#pcf'); if (f) new MutationObserver(() => { if (view === 'home' && hmWel().s === 'new') { HM.whtml = ''; hmWelcome(HM.br); } }).observe(f, { childList: true, characterData: true, subtree: true }); }
}
Ameplay.home = { fetch: () => { ['pop', 'likes'].forEach(k => { if (HM.d[k]) HM.d[k].at = 0; }); return hmFetch(); }, days: () => hmDaysSync(true), streak: () => streakNow(), streakOf: (days, gentle) => { const s = new Set(days); return hmStreakOf(k => s.has(k), gentle !== false); }, pop: () => hmPopIds(), likes: () => [...hmLikeMap().values()], daily: DAILY_GAMES.slice() };
