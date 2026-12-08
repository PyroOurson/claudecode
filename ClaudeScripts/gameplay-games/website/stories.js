const STO = { me: [], people: [], rx: ['👍', '❤️', '😂', '😮', '😢', '🔥'], at: 0, busy: null, uid: null, urls: new Map(), sq: new Set(), sqT: 0, v: null, mx: false, prefs: null, miss: false, vis: false, lp: null, skew: 0, hk: 0 };
const STO_ICO = {
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 5v14l12-7z"/></svg>',
  font: '<svg viewBox="0 0 24 24"><path d="M3 19 8.5 5h1L15 19M5.5 14h7M16.5 19v-6a2.5 2.5 0 0 1 5 0v6M16.5 15.5h5"/></svg>',
  text: '<svg viewBox="0 0 24 24"><path d="M5 7V5h14v2M12 5v14M9 19h6"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  prev: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  stop: '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="2"/></svg>',
  again: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.3-5.7M4 4v4h4"/></svg>'
};
const STO_MIME = { webm: 'audio/webm', ogg: 'audio/ogg', m4a: 'audio/mp4' };
const STO_AUD = { all: 'All my friends', except: 'All my friends except…', only: 'Only share with…' };
const stoMe = () => SB.user ? SB.user.id : '';
const stoNow = () => Date.now() + (STO.skew || 0);
const stoLive = s => !!s && Date.parse(s.exp) > stoNow();
const stoMyName = () => (SB.prof && (SB.prof.display_name || SB.prof.username)) || auT('You');
const stoPName = p => p ? (p.me ? stoMyName() : p.name || p.username || '?') : '?';
const stoP = uid => uid && uid === stoMe() ? { id: uid, me: true, name: stoMyName(), stories: STO.me } : STO.people.find(p => p.id === uid) || null;
const stoUn = p => !!p && !p.me && p.stories.some(s => !s.seen);
const stoAge = t => { const s = Math.max(0, (stoNow() - Date.parse(t)) / 1000); return s < 60 ? auT('Just now') : s < 3600 ? auT('{n} min ago').replace('{n}', Math.floor(s / 60)) : auT('{n} h ago').replace('{n}', Math.floor(s / 3600)); };
const stoDur = s => s.kind === 'image' ? 6000 : s.kind === 'voice' ? Math.max(3000, Math.min(60, +s.secs || 5) * 1000 + 400) : Math.min(10000, 5000 + String(s.body || '').length * 40);
const stoSecs = v => { const t = Math.max(0, Math.round(+v || 0)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
const stoBars = (w, n) => { w = String(w || ''); n = n || 40; let h = ''; for (let i = 0; i < n; i++) { const c = w.length ? w.charCodeAt(Math.floor(i * w.length / n)) - 97 : 4; h += `<i style="--v:${((Math.max(0, Math.min(15, c)) + 2) / 17).toFixed(2)}"></i>`; } return h; };
const stoCanRec = () => !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
const stoVoice = s => `<div class="sy-card sy-bg${+s.bg || 0} sy-vc" role="img" aria-label="${esc(auT('Voice recording, {t}').replace('{t}', stoSecs(s.secs)) + (s.body ? ': ' + s.body : ''))}"><span class="sy-vi">${STO_ICO.mic}</span><div class="sy-vwv" aria-hidden="true">${stoBars(s.wave)}</div><small class="sy-vt">${esc(stoSecs(s.secs))}</small>${s.body ? `<p class="sy-vcap" translate="no">${esc(s.body)}</p>` : ''}<audio preload="auto"></audio></div>`;
const stoFs = t => { const n = String(t || '').length; return n <= 40 ? 30 : n <= 120 ? 24 : n <= 300 ? 19 : 16; };
const stoCard = (s, cls) => `<div class="sy-card sy-bg${+s.bg || 0} sy-f${+s.font || 0}${cls ? ' ' + cls : ''}" style="--fs:${stoFs(s.body)}px"><p translate="no">${esc(s.body || '')}</p></div>`;
function stoErr(e, fb) {
  const m = String(e && e.message || '');
  if (/feature_off/.test(m)) { setTimeout(stoFtOff, 0); return auT('Stories are not available right now.'); }
  if (sbLimit(e)) return /^story/.test(e.details || '') && e.details !== 'story_reply' ? auT('You can share up to 5 stories a minute and 20 a day. Try again in {t}.').replace('{t}', soSecs(sbWait(e) || 60)) : sbLimitText(e, 'too many messages');
  if (/not_allowed/.test(m) || (e && e.hint === 'not_allowed')) return auT('Your story has words that are not allowed here. Change them and try again.');
  if (/locked/i.test(m)) return auT('Your account is locked.');
  if (/Write something/.test(m)) return auT('Write something first.');
  if (/Too many lines/.test(m)) return auT('Too many lines. Make it shorter.');
  if (/Too long/.test(m)) return auT('Your story is too long. Make it shorter.');
  if (/not_found/.test(m)) return auT('This story is no longer available.');
  if (/pick_friends/.test(m)) return auT('Pick at least one friend.');
  if (/not friends|not_friends/i.test(m)) return auT('You are no longer friends.');
  if (/Bad voice/.test(m)) return auT('Could not share this recording. Record it again.');
  if (/Bad image|Attachment/.test(m)) return auT('Could not share this picture. Try another one.');
  return auT(fb || 'Could not share your story. Check your connection and try again.');
}
async function stoUrl(path) {
  const k = STO.urls.get(path);
  if (k) return k.p;
  const p = (async () => {
    const c = await sbClient(), s = await c.auth.getSession(), t = s && s.data && s.data.session ? s.data.session.access_token : null;
    if (!t) throw new Error('Not signed in');
    const r = await fetch(SBN.url('/storage/v1/object/authenticated/stories/' + path), { headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + t }, cache: 'no-store', credentials: 'omit' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return URL.createObjectURL(await r.blob());
  })();
  const e = { p, u: '', at: Date.now() };
  STO.urls.set(path, e);
  p.then(u => { e.u = u; }, () => { if (STO.urls.get(path) === e) STO.urls.delete(path); });
  return p;
}
function stoImg(img) {
  const p = img.dataset.stp;
  if (!p || img.dataset.stl) return;
  img.dataset.stl = '1';
  stoUrl(p).then(u => { img.src = u; }, () => { img.classList.add('bad'); img.alt = auT('Picture not available'); img.dispatchEvent(new Event('error')); });
}
async function stoLoad(force) {
  if (!SB.user || STO.off) return;
  if (STO.uid !== SB.user.id) { STO.uid = SB.user.id; STO.me = []; STO.people = []; STO.at = 0; STO.urls.forEach(x => { if (x.u) URL.revokeObjectURL(x.u); }); STO.urls.clear(); STO.prefs = null; STO.miss = false; }
  if (STO.busy) return STO.busy;
  if (!force && Date.now() - STO.at < 30000) return;
  const me = SB.user.id;
  STO.busy = (async () => {
    try {
      const r = await adRpc('story_feed');
      if (!SB.user || SB.user.id !== me || !r) return;
      STO.me = Array.isArray(r.me) ? r.me : [];
      STO.people = (Array.isArray(r.people) ? r.people : []).filter(p => p && p.id && Array.isArray(p.stories) && p.stories.length);
      if (Array.isArray(r.rx) && r.rx.length) STO.rx = r.rx;
      STO.skew = r.now ? Date.parse(r.now) - Date.now() : 0;
      STO.at = Date.now(); STO.miss = false;
    } catch (e) { if (sbMissing(e)) STO.miss = true; if (/feature_off/.test(String(e && e.message || ''))) stoFtOff(); }
    finally { STO.busy = null; }
    stoDraw(); stoProf(); stoQuoteSync();
  })();
  return STO.busy;
}
function stoTrim() {
  let ch = false;
  const keep = L => { const K = L.filter(stoLive); if (K.length !== L.length) ch = true; return K; };
  STO.me = keep(STO.me);
  STO.people.forEach(p => { if (!STO.v || STO.v.uid !== p.id) p.stories = keep(p.stories); });
  STO.people = STO.people.filter(p => p.stories.length || (STO.v && STO.v.uid === p.id));
  return ch;
}
function stoOrder() {
  const t = p => Date.parse(p.stories[p.stories.length - 1].at) || 0, L = STO.people.filter(p => !p.muted && !blHas(p.id) && p.stories.length), M = STO.people.filter(p => p.muted && !blHas(p.id) && p.stories.length);
  L.sort((a, b) => stoUn(b) - stoUn(a) || t(b) - t(a)); M.sort((a, b) => t(b) - t(a));
  return { L, M };
}
function stoSlot() { const c = window.Ameplay && Ameplay.chat; return c && typeof c.storySlot === 'function' ? c.storySlot() : null; }
function stoRing(p, mu) {
  const un = stoUn(p), n = p.stories.filter(s => !s.seen).length, nm = stoPName(p);
  return `<button class="sy-ring${un ? ' un' : ''}${mu ? ' mu' : ''}" type="button" data-st="open" data-u="${esc(p.id)}" aria-label="${esc((un ? auT('Story by {u}, {n} new') : auT('Story by {u}, seen')).replace('{u}', nm).replace('{n}', n))}"><span class="sy-av"><span class="pic" style="--h:${soHue(p.id)}">${soInit(nm)}</span></span><b translate="no">${esc(nm)}</b></button>`;
}
function stoDraw() {
  const el = stoSlot();
  if (!el) return;
  stoWire(el);
  if (!SB.user || STO.miss || STO.off) { el.innerHTML = ''; return; }
  stoTrim();
  const { L, M } = stoOrder(), me = stoMe(), n = STO.me.length, nm = stoMyName();
  const my = `<div class="sy-my"><button class="sy-ring${n ? ' own' : ' none'}" type="button" data-st="${n ? 'mine' : 'new'}" data-u="${esc(me)}" aria-label="${esc(n ? auT(n === 1 ? 'My story, 1 post' : 'My story, {n} posts').replace('{n}', n) : auT('Add to my story'))}"><span class="sy-av"><span class="pic" style="--h:${soHue(me)}">${soInit(nm)}</span></span><b>${esc(auT('My story'))}</b></button><button class="sy-add" type="button" data-st="new" aria-label="${esc(auT('Add to my story'))}" title="${esc(auT('Add to my story'))}">${STO_ICO.plus}</button></div>`;
  const mt = M.length ? `<button class="sy-mt" type="button" data-st="mx" aria-expanded="${STO.mx}" aria-controls="stmrow" title="${esc(auT('Muted stories'))}">${SO_ICO.mute}<span>${esc(auT('Muted'))}</span><em>${M.length}</em></button>` : '';
  const f = document.activeElement && el.contains(document.activeElement) ? [document.activeElement.dataset.st, document.activeElement.dataset.u] : null;
  el.innerHTML = `<div class="sy-bar" role="region" aria-label="${esc(auT('Stories'))}"><div class="sy-row" role="list">${my}${L.map(p => stoRing(p)).join('')}${mt}</div>${M.length && STO.mx ? `<div class="sy-row sy-row2" id="stmrow" role="list" aria-label="${esc(auT('Muted stories'))}">${M.map(p => stoRing(p, true)).join('')}</div>` : ''}</div>`;
  if (f) { const b = el.querySelector(`[data-st="${CSS.escape(f[0] || '')}"]${f[1] ? `[data-u="${CSS.escape(f[1])}"]` : ''}`); if (b) b.focus({ preventScroll: true }); }
}
function stoWire(el) {
  if (el._st) return;
  el._st = true;
  el.addEventListener('click', e => {
    if (STO.lpAt && Date.now() - STO.lpAt < 650) { e.preventDefault(); e.stopPropagation(); return; }
    const b = e.target.closest('[data-st]');
    if (!b) return;
    e.stopPropagation();
    const k = b.dataset.st;
    if (k === 'new') stoCompose();
    else if (k === 'mine') stoOpen(stoMe(), b);
    else if (k === 'open') stoOpen(b.dataset.u, b);
    else if (k === 'mx') { STO.mx = !STO.mx; stoDraw(); }
  });
  el.addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
    const L = [...el.querySelectorAll('.sy-ring,.sy-add,.sy-mt')], i = L.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault(); e.stopPropagation();
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? L.length - 1 : Math.max(0, Math.min(L.length - 1, i + (e.key === 'ArrowRight' ? 1 : -1)));
    L[n].focus(); L[n].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  });
  el.addEventListener('contextmenu', e => { const b = e.target.closest('.sy-ring[data-u]'); if (!b) return; e.preventDefault(); e.stopPropagation(); stoRingMenu(b, !e.clientX && !e.clientY ? { el: b, kb: true } : { x: e.clientX, y: e.clientY, el: b }); });
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    const b = e.target.closest('.sy-ring[data-u]');
    if (!b) return;
    const s = { x: e.clientX, y: e.clientY, id: e.pointerId };
    STO.lp = s;
    s.tm = setTimeout(() => { if (STO.lp !== s) return; STO.lp = null; STO.lpAt = Date.now(); MN.lpAt = Date.now(); try { if (navigator.vibrate) navigator.vibrate(10); } catch (x) {} stoRingMenu(b, { x: s.x, y: s.y, el: b, touch: true }); }, 480);
  }, { passive: true });
  el.addEventListener('pointermove', e => { const s = STO.lp; if (s && e.pointerId === s.id && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) { clearTimeout(s.tm); STO.lp = null; } }, { passive: true });
  ['pointerup', 'pointercancel'].forEach(k => el.addEventListener(k, () => { const s = STO.lp; if (s) { clearTimeout(s.tm); STO.lp = null; } }, { passive: true }));
}
function stoRingMenu(b, at) {
  const uid = b.dataset.u;
  if (uid === stoMe()) { soMenu([{ head: auT('My story') }, { t: auT('Add to my story'), i: STO_ICO.plus, fn: stoCompose }, STO.me.length ? { t: auT('View my story'), i: STO_ICO.eye, fn: () => stoOpen(uid, b) } : null, { t: auT('Story privacy'), i: STO_ICO.lock, fn: stoPriv }], at); return; }
  const p = stoP(uid);
  if (!p) return;
  soMenu([{ head: stoPName(p), sub2: p.username ? '@' + p.username : '' }, { t: auT('View story'), i: STO_ICO.eye, fn: () => stoOpen(uid, b) }, p.muted ? { t: auT('Unmute stories'), i: SO_ICO.bell, fn: () => stoMute(uid, false) } : { t: auT('Mute stories'), i: SO_ICO.mute, fn: () => stoMute(uid, true) }, { t: auT('View profile'), i: SO_ICO.user, fn: () => soProfile(uid) }], at);
}
async function stoMute(uid, on) {
  const p = stoP(uid);
  try {
    await adRpc('story_mute', { p_uid: uid, p_on: !!on });
    if (p && !p.me) p.muted = !!on;
    if (STO.prefs) STO.prefs.muted = on ? (STO.prefs.muted || []).concat([{ id: uid, name: stoPName(p) }]) : (STO.prefs.muted || []).filter(x => x.id !== uid);
    toast((on ? auT('Stories from {u} are muted. Their ring moved to the muted row.') : auT('Stories from {u} are no longer muted.')).replace('{u}', stoPName(p)));
    stoDraw(); stoProf();
  } catch (e) { toast(sbLimit(e) ? sbLimitText(e, 'too many changes') : soErr2(e)); }
}
function stoSeen(id) {
  STO.sq.add(id);
  clearTimeout(STO.sqT);
  STO.sqT = setTimeout(stoFlush, 700);
}
function stoFlush() {
  const L = [...STO.sq].slice(0, 50);
  L.forEach(x => STO.sq.delete(x));
  if (!L.length) return;
  adRpc('story_seen', { p_ids: L }).catch(() => {});
  if (STO.sq.size) stoSeen([...STO.sq][0]);
}
function stoOpen(uid, from, si) {
  if (!SB.user || STO.off) return;
  const ch = soChatEl();
  if (ch.hidden) { closeAll(); soView(DM.cv ? 'conv' : 'list'); soShow(true); soList(); }
  stoTrim();
  const p = stoP(uid);
  if (!p || !p.stories.length) { toast(auT('This story is no longer available.')); stoDraw(); return; }
  const o = stoOrder(), list = p.me ? [uid] : p.muted ? o.M.map(x => x.id) : o.L.map(x => x.id);
  if (list.indexOf(uid) < 0) list.unshift(uid);
  stoClose(true);
  soMenuX(true);
  const el = document.createElement('div');
  el.className = 'sy-v';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.tabIndex = -1;
  ch.append(el);
  STO.v = { el, list, uid, si: 0, t: 0, last: performance.now(), dur: 5000, why: new Set(), loading: false, from: from || document.activeElement, raf: 0, key: '' };
  stoWireV(el);
  stoGo(uid, si != null ? si : p.me ? 0 : Math.max(0, p.stories.findIndex(s => !s.seen)));
  el.focus({ preventScroll: true });
  STO.v.raf = requestAnimationFrame(stoLoop);
}
function stoAuStop(V) {
  if (!V || !V.au) return;
  const a = V.au;
  V.au = null;
  try { a.pause(); a.removeAttribute('src'); a.load(); } catch (e) {}
}
function stoClose(quiet) {
  const V = STO.v;
  if (!V) return;
  cancelAnimationFrame(V.raf);
  stoAuStop(V);
  STO.v = null;
  V.el.remove();
  stoFlush();
  stoDraw(); stoProf();
  if (!quiet && V.from && V.from.isConnected) try { V.from.focus({ preventScroll: true }); } catch (e) {}
}
function stoGo(uid, si) {
  const V = STO.v, p = stoP(uid);
  if (!V || !p || !p.stories.length) { stoClose(); return; }
  V.uid = uid; V.si = Math.max(0, Math.min(si, p.stories.length - 1)); V.t = 0; V.last = performance.now();
  V.why.delete('sheet'); V.why.delete('typing');
  stoShow();
}
function stoShow() {
  const V = STO.v, p = stoP(V.uid), s = p && p.stories[V.si];
  if (!s) { stoClose(); return; }
  const el = V.el, mine = !!p.me, nm = stoPName(p), paused = V.why.has('user');
  stoAuStop(V);
  V.key = s.id; V.dur = stoDur(s); V.loading = s.kind === 'image' || s.kind === 'voice'; V.auP = false;
  el.setAttribute('aria-label', auT('Story by {u}').replace('{u}', nm));
  const bars = p.stories.map((x, i) => `<i class="${i < V.si ? 'done' : ''}"><b></b></i>`).join('');
  const media = s.kind === 'image' ? `<div class="sy-pic"><img data-stp="${esc(s.path || '')}" alt="${esc(s.body ? auT('Picture: {t}').replace('{t}', s.body) : auT('Picture'))}"><i class="sk"></i>${s.body ? `<p class="sy-cap" translate="no">${esc(s.body)}</p>` : ''}</div>` : s.kind === 'voice' ? stoVoice(s) : stoCard(s);
  const ft = mine ? `<div class="sy-ft sy-mine"><button class="sy-eye" type="button" data-st="viewers">${STO_ICO.eye}<span>${esc(auT(+s.views === 1 ? 'Seen by 1' : 'Seen by {n}').replace('{n}', +s.views || 0))}</span></button><span class="sy-aud">${STO_ICO.lock}<span>${esc(auT(STO_AUD[s.aud] || STO_AUD.all))}</span></span><button class="x" type="button" data-st="del" aria-label="${esc(auT('Delete this story'))}" title="${esc(auT('Delete this story'))}">${SO_ICO.trash}</button></div>`
    : `<div class="sy-ft"><div class="sy-rxs" role="group" aria-label="${esc(auT('React'))}">${STO.rx.map(e => `<button type="button" data-st="rx" data-e="${esc(e)}" class="${s.rx === e ? 'on' : ''}" aria-pressed="${s.rx === e}" aria-label="${esc(auT('React with {e}').replace('{e}', e))}">${esc(e)}</button>`).join('')}</div><form class="sy-rf" novalidate><input type="text" maxlength="2000" autocomplete="off" enterkeyhint="send" placeholder="${esc(auT('Reply to {u}…').replace('{u}', nm))}" aria-label="${esc(auT('Reply to {u}…').replace('{u}', nm))}"><button class="sy-sb" type="submit" aria-label="${esc(auT('Send'))}">${SO_ICO.send}</button></form></div>`;
  el.innerHTML = `<div class="sy-top"><div class="sy-bars" aria-hidden="true">${bars}</div><div class="sy-hd"><span class="pic" style="--h:${soHue(p.id)}">${soInit(nm)}</span><div class="sy-hn"><b translate="no">${esc(mine ? auT('My story') : nm)}</b><small>${esc(stoAge(s.at))}</small></div><button class="x" type="button" data-st="pp" aria-label="${esc(auT(paused ? 'Play the story' : 'Pause the story'))}" title="${esc(auT(paused ? 'Play the story' : 'Pause the story'))}">${paused ? STO_ICO.play : STO_ICO.pause}</button><button class="x" type="button" data-st="more" aria-haspopup="menu" aria-label="${esc(auT('Story options'))}" title="${esc(auT('Story options'))}">${SO_ICO.vdots}</button><button class="x" type="button" data-st="x" aria-label="${esc(auT('Close'))}" title="${esc(auT('Close'))}">${SO_ICO.x}</button></div></div><div class="sy-stage"><div class="sy-body" aria-live="polite">${media}</div><button class="sy-nav sy-np" type="button" data-st="prev" aria-label="${esc(auT('Previous story'))}">${STO_ICO.prev}</button><button class="sy-nav sy-nx" type="button" data-st="next" aria-label="${esc(auT('Next story'))}">${SO_ICO.chev}</button></div>${ft}`;
  const img = el.querySelector('.sy-pic img');
  if (img) {
    const done = () => { if (STO.v === V && V.key === s.id) { V.loading = false; V.last = performance.now(); } const sk = el.querySelector('.sy-pic .sk'); if (sk) sk.remove(); };
    img.addEventListener('load', done, { once: true });
    img.addEventListener('error', () => { done(); img.classList.add('bad'); const pc = img.parentNode; if (pc && !pc.querySelector('.sy-miss')) pc.insertAdjacentHTML('afterbegin', `<p class="sy-miss">${esc(auT('Picture not available'))}</p>`); }, { once: true });
    stoImg(img);
  }
  const au = el.querySelector('.sy-vc audio');
  if (au) {
    V.au = au;
    const ok = () => { if (STO.v === V && V.key === s.id && V.loading) { V.loading = false; V.last = performance.now(); } };
    const bad = () => { ok(); const c = el.querySelector('.sy-vc'); if (c && !c.querySelector('.sy-miss')) c.insertAdjacentHTML('afterbegin', `<p class="sy-miss">${esc(auT('Recording not available'))}</p>`); if (STO.v === V && V.au === au) V.au = null; };
    au.addEventListener('canplay', ok, { once: true });
    au.addEventListener('error', bad, { once: true });
    au.addEventListener('ended', () => { if (STO.v === V && V.key === s.id) V.t = V.dur; });
    setTimeout(() => { if (STO.v === V && V.key === s.id && V.loading) bad(); }, 9000);
    stoUrl(s.path).then(u => { if (V.au === au) au.src = u; }, bad);
  }
  stoBar();
  if (!mine && !s.seen) { s.seen = true; stoSeen(s.id); }
  const nx = p.stories[V.si + 1] || (stoP(V.list[V.list.indexOf(V.uid) + 1]) || { stories: [] }).stories[0];
  if (nx && nx.kind === 'image' && nx.path) stoUrl(nx.path).then(u => { const i = new Image(); i.src = u; }, () => {});
}
function stoBar() {
  const V = STO.v;
  if (!V) return;
  const b = V.el.querySelectorAll('.sy-bars i')[V.si], f = Math.min(1, V.t / V.dur);
  if (b) b.style.setProperty('--p', f);
  const w = V.au && V.el.querySelector('.sy-vc .sy-vwv');
  if (w) { const B = w.children, n = Math.round(f * B.length); if (w._n !== n) { w._n = n; for (let i = 0; i < B.length; i++) B[i].classList.toggle('on', i < n); } }
}
function stoLoop() {
  const V = STO.v;
  if (!V) return;
  const now = performance.now(), ch = V.el.parentNode, hold = V.why.size || V.loading || !!MN.el || !!(ch && ch.querySelector('.so-ask')) || !!(ch && ch.querySelector('.sy-v ~ .so-ov, .sy-v ~ .sy-c')) || document.visibilityState === 'hidden' || !V.el.isConnected;
  if (!hold) V.t += Math.min(250, now - V.last);
  V.last = now;
  const a = V.au;
  if (a) {
    if (hold || V.loading) { if (!a.paused) a.pause(); }
    else if (a.paused && !a.ended && !V.auP) { V.auP = true; a.play().then(() => { V.auP = false; }, () => { if (STO.v === V) { V.auP = false; if (V.au === a) stoPause('user', true); } }); }
    else if (!a.paused) V.t = Math.max(V.t, Math.min(V.dur - 50, a.currentTime * 1000));
  }
  stoBar();
  if (V.t >= V.dur) { stoStep(1); if (STO.v !== V) return; }
  V.raf = requestAnimationFrame(stoLoop);
}
function stoStep(d) {
  const V = STO.v, p = V && stoP(V.uid);
  if (!p) { stoClose(); return; }
  if (d > 0 && V.si + 1 < p.stories.length) { stoGo(V.uid, V.si + 1); return; }
  if (d < 0 && V.si > 0) { stoGo(V.uid, V.si - 1); return; }
  if (d < 0) { const q = stoP(V.list[V.list.indexOf(V.uid) - 1]); if (q) stoGo(q.id, q.stories.length - 1); else { V.t = 0; stoBar(); } return; }
  stoPerson(1);
}
function stoPerson(d) {
  const V = STO.v;
  if (!V) return;
  const q = stoP(V.list[V.list.indexOf(V.uid) + d]);
  if (!q || !q.stories.length) { if (d > 0) stoClose(); else { V.t = 0; stoBar(); } return; }
  stoGo(q.id, d > 0 && !q.me ? Math.max(0, q.stories.findIndex(s => !s.seen)) : 0);
}
function stoPause(k, on) {
  const V = STO.v;
  if (!V) return;
  if (on) V.why.add(k); else V.why.delete(k);
  V.last = performance.now();
  const b = V.el.querySelector('[data-st="pp"]');
  if (b && k === 'user') { b.innerHTML = on ? STO_ICO.play : STO_ICO.pause; b.setAttribute('aria-label', auT(on ? 'Play the story' : 'Pause the story')); b.title = auT(on ? 'Play the story' : 'Pause the story'); }
}
function stoWireV(el) {
  let ps = null;
  el.addEventListener('click', e => {
    e.stopPropagation();
    if (Date.now() - MN.lpAt < 450) return;
    const b = e.target.closest('[data-st]');
    if (!b) return;
    const k = b.dataset.st, V = STO.v, p = V && stoP(V.uid), s = p && p.stories[V.si];
    if (k === 'x') stoClose();
    else if (k === 'pp') { const on = !V.why.has('user'); stoPause('user', on); if (!on && V.au && !V.loading && V.au.paused) { V.auP = true; V.au.play().then(() => { V.auP = false; }, () => { V.auP = false; }); } }
    else if (k === 'prev') stoStep(-1);
    else if (k === 'next') stoStep(1);
    else if (k === 'more') stoVMenu(b);
    else if (k === 'rx' && s) stoReply(s, null, b.dataset.e);
    else if (k === 'viewers' && s) stoViewers(s);
    else if (k === 'del' && s) stoDel(s);
    else if (k === 'shx') { const sh = el.querySelector('.sy-sh'); if (sh) sh.remove(); stoPause('sheet', false); const f = el.querySelector('[data-st="viewers"]'); if (f) f.focus({ preventScroll: true }); }
  });
  el.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const V = STO.v, p = V && stoP(V.uid), s = p && p.stories[V.si], i = el.querySelector('.sy-rf input'); if (s && i && i.value.trim()) stoReply(s, i.value.trim()); });
  el.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('.sy-rf input')) stoPause('typing', true); });
  el.addEventListener('focusout', e => { if (e.target.matches && e.target.matches('.sy-rf input') && !e.target.value.trim()) stoPause('typing', false); });
  el.addEventListener('input', e => { if (e.target.matches && e.target.matches('.sy-rf input')) stoPause('typing', true); });
  el.addEventListener('keydown', e => {
    const t = e.target, typing = t && t.matches && t.matches('input,textarea');
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const sh = el.querySelector('.sy-sh'); if (sh) { sh.remove(); stoPause('sheet', false); el.focus({ preventScroll: true }); return; } if (typing && t.value) { t.value = ''; stoPause('typing', false); el.focus({ preventScroll: true }); return; } stoClose(); return; }
    if (typing) { e.stopPropagation(); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); if (e.shiftKey) stoPerson(e.key === 'ArrowRight' ? 1 : -1); else stoStep(e.key === 'ArrowRight' ? 1 : -1); return; }
    if (e.key === ' ' && !(t && t.closest && t.closest('button'))) { e.preventDefault(); e.stopPropagation(); stoPause('user', !STO.v.why.has('user')); return; }
    if (e.key === 'Tab') { const F = [...el.querySelectorAll('button,input')].filter(x => x.offsetParent), i = F.indexOf(document.activeElement); if (F.length) { e.preventDefault(); F[(i + (e.shiftKey ? -1 : 1) + F.length) % F.length].focus(); } }
    e.stopPropagation();
  });
  el.addEventListener('keyup', e => e.stopPropagation());
  el.addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); e.stopPropagation(); });
  el.addEventListener('pointerdown', e => {
    const st = e.target.closest('.sy-stage');
    if (!st || e.target.closest('button,input,a') || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
    ps = { x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId, held: false, w: st.getBoundingClientRect() };
    ps.tm = setTimeout(() => { if (ps) { ps.held = true; stoPause('hold', true); } }, 200);
  });
  el.addEventListener('pointerup', e => {
    const s = ps;
    ps = null;
    if (!s || e.pointerId !== s.id) return;
    clearTimeout(s.tm);
    const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (s.held) stoPause('hold', false);
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.3) { stoPerson(dx < 0 ? 1 : -1); return; }
    if (dy > 90 && dy > Math.abs(dx) * 1.3) { stoClose(); return; }
    if (s.held || Math.hypot(dx, dy) > 12) return;
    stoStep(e.clientX - s.w.left < s.w.width * .3 ? -1 : 1);
  });
  el.addEventListener('pointercancel', () => { if (ps) { clearTimeout(ps.tm); if (ps.held) stoPause('hold', false); ps = null; } });
}
function stoVMenu(b) {
  const V = STO.v, p = V && stoP(V.uid), s = p && p.stories[V.si];
  if (!s) return;
  if (p.me) { soMenu([{ t: auT('Viewers'), i: STO_ICO.eye, fn: () => stoViewers(s) }, { t: auT('Add to my story'), i: STO_ICO.plus, fn: () => { stoClose(true); stoCompose(); } }, { t: auT('Story privacy'), i: STO_ICO.lock, fn: () => { stoClose(true); stoPriv(); } }, '-', { t: auT('Delete this story'), i: SO_ICO.trash, danger: true, fn: () => stoDel(s) }], { el: b, kb: true }); return; }
  soMenu([{ head: stoPName(p), sub2: p.username ? '@' + p.username : '' }, p.muted ? { t: auT('Unmute stories'), i: SO_ICO.bell, fn: () => stoMute(p.id, false) } : { t: auT('Mute stories'), i: SO_ICO.mute, fn: () => stoMute(p.id, true) }, { t: auT('View profile'), i: SO_ICO.user, fn: () => { const u = p.id; stoClose(true); soProfile(u); } }, '-', { t: auT('Report story'), i: SO_ICO.flag, danger: true, sub: SO_REP.map(([r, t]) => ({ t: auT(t), fn: () => stoReport(s, r) })) }], { el: b, kb: true });
}
async function stoReply(s, text, emoji) {
  const V = STO.v, p = V && stoP(V.uid), i = V && V.el.querySelector('.sy-rf input');
  if (!p || p.me) return;
  const nm = stoPName(p);
  if (i && !emoji) { i.value = ''; }
  try {
    await adRpc('story_reply', { p_id: s.id, p_body: emoji ? null : text, p_emoji: emoji || null });
    if (emoji) { s.rx = emoji; if (STO.v === V && V.key === s.id) V.el.querySelectorAll('.sy-rxs button').forEach(x => { const on = x.dataset.e === emoji; x.classList.toggle('on', on); x.setAttribute('aria-pressed', String(on)); }); }
    toast(emoji ? auT('Reaction sent to {u}').replace('{u}', nm) : auT('Reply sent to {u}').replace('{u}', nm));
    track('story', { act: emoji ? 'react' : 'reply' });
    if (typeof dmPoll === 'function') rtLater('dm', dmPoll, 600);
  } catch (e) {
    if (i && !emoji && text) i.value = text;
    toast(/not_found/.test(e && e.message || '') ? auT('This story is no longer available.') : soErr(e));
  }
  if (!emoji && STO.v === V) { if (i && !i.value) { stoPause('typing', false); V.el.focus({ preventScroll: true }); } }
}
async function stoReport(s, r) {
  try { await adRpc('story_report', { p_id: s.id, p_reason: r }); toast(auT('Thanks. An admin will look at your report.')); track('story', { act: 'report', r }); }
  catch (e) { toast(sbLimit(e) ? sbLimitText(e, 'too many reports') : stoErr(e, 'Could not send. Check your connection and try again.')); }
}
async function stoDel(s) {
  stoPause('ask', true);
  const ok = await soAsk({ t: auT('Delete this story?'), b: auT('Your friends will not see it any more.'), ok: auT('Delete'), danger: true });
  stoPause('ask', false);
  if (!ok) return;
  try {
    await adRpc('story_delete', { p_id: s.id });
    STO.me = STO.me.filter(x => x.id !== s.id);
    toast(auT('Story deleted'));
    const V = STO.v;
    if (V && V.uid === stoMe()) { if (!STO.me.length) stoClose(); else stoGo(V.uid, Math.min(V.si, STO.me.length - 1)); }
    stoDraw();
  } catch (e) { toast(soErr2(e, 'Could not delete. Try again.')); }
}
async function stoViewers(s) {
  const V = STO.v;
  if (!V) return;
  stoPause('sheet', true);
  const old = V.el.querySelector('.sy-sh'); if (old) old.remove();
  const sh = document.createElement('div');
  sh.className = 'sy-sh'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-label', auT('Viewers'));
  sh.innerHTML = `<div class="ch-h"><div class="ch-n"><b>${esc(auT('Viewers'))}</b><span class="ch-s">${esc(stoAge(s.at))}</span></div><button class="x" type="button" data-st="shx" aria-label="${esc(auT('Close'))}">${SO_ICO.x}</button></div><div class="sy-shb"><i class="sk sk-row"></i><i class="sk sk-row"></i></div>`;
  V.el.append(sh);
  sh.querySelector('[data-st="shx"]').focus({ preventScroll: true });
  let L;
  try { L = await adRpc('story_viewers', { p_id: s.id }); } catch (e) { if (sh.isConnected) sh.querySelector('.sy-shb').innerHTML = `<div class="so-empty"><span>${esc(auT('Could not load. Check your connection and try again.'))}</span></div>`; return; }
  if (!sh.isConnected) return;
  L = Array.isArray(L) ? L : [];
  s.views = L.length;
  const c = V.el.querySelector('.sy-eye span'); if (c && STO.v === V && V.key === s.id) c.textContent = auT(L.length === 1 ? 'Seen by 1' : 'Seen by {n}').replace('{n}', L.length);
  const tm = t => { const d = new Date(t); return d.toDateString() === new Date().toDateString() ? auT('Today, {t}').replace('{t}', d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })) : auT('Yesterday, {t}').replace('{t}', d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })); };
  sh.querySelector('.sy-shb').innerHTML = L.length ? `<p class="so-ovp">${esc(auT(L.length === 1 ? 'Seen by 1' : 'Seen by {n}').replace('{n}', L.length))}</p>` + L.map(v => `<div class="sy-vw"><span class="pic" style="--h:${soHue(v.id)}">${soInit(v.name || v.username)}</span><span class="so-ft"><b translate="no">${esc(v.name || v.username || '?')}</b><small>${esc(tm(v.at))}</small></span>${v.rx ? `<span class="sy-vrx" title="${esc(auT('Their reaction'))}">${esc(v.rx)}</span>` : ''}</div>`).join('') : `<div class="so-empty">${STO_ICO.eye}<span>${esc(auT('Nobody has seen this story yet.'))}</span></div>`;
}
function stoQuote(q, m) {
  if (!q || !q.id) return '';
  const me = stoMe(), mine = !!m && !!m.mine, ow = mine ? (DM.cv && DM.cv.id) || '' : me, live = !STO.at || (mine ? STO.people.some(p => p.stories.some(s => s.id === q.id)) : STO.me.some(s => s.id === q.id));
  if (!STO.at && SB.user && !STO.off) setTimeout(() => stoLoad(), 0);
  const lab = q.rx ? (mine ? auT('You reacted {e} to their story') : auT('Reacted {e} to your story')).replace('{e}', q.rx) : mine ? auT('You replied to their story') : auT('Replied to your story');
  const th = q.k === 'image' ? `<span class="sy-qt">${q.p ? `<img data-stp="${esc(q.p)}" alt="">` : ''}${SO_ICO.img}</span>` : q.k === 'voice' ? `<span class="sy-qt sy-qv sy-bg${+q.bg || 0}">${STO_ICO.mic}</span>` : `<span class="sy-qt sy-bg${+q.bg || 0} sy-f${+q.f || 0}"><i translate="no">${esc(String(q.t || '').slice(0, 24))}</i></span>`;
  return `<button class="ch-q sy-q" type="button" data-st="q" data-sid="${+q.id}" style="--h:${soHue(ow)}" aria-label="${esc(lab + (q.t ? ': ' + q.t : ''))}">${th}<span class="sy-qx"><b>${esc(lab)}</b><span>${esc(q.t || (q.k === 'image' ? auT('Picture') : q.k === 'voice' ? auT('Voice story') : ''))}</span>${live ? '' : `<small>${esc(auT('Story no longer available'))}</small>`}</span></button>`;
}
function stoQuoteSync() {
  document.querySelectorAll('#chat .sy-q[data-sid]').forEach(b => {
    const id = +b.dataset.sid, live = STO.me.some(s => s.id === id) || STO.people.some(p => p.stories.some(s => s.id === id)), sm = b.querySelector('.sy-qx small'), x = b.querySelector('.sy-qx');
    if (live && sm) sm.remove();
    else if (!live && !sm && x) x.insertAdjacentHTML('beforeend', `<small>${esc(auT('Story no longer available'))}</small>`);
  });
}
function stoQuoteOpen(b) {
  const id = +b.dataset.sid, own = STO.me.find(s => s.id === id);
  if (own) { stoOpen(stoMe(), b, STO.me.indexOf(own)); return; }
  const p = STO.people.find(x => x.stories.some(s => s.id === id));
  if (p) { stoOpen(p.id, b, p.stories.findIndex(s => s.id === id)); return; }
  toast(auT('This story is no longer available.'));
}
function stoProf() {
  const c = document.querySelector('#chat .cg-pav[data-stu]');
  if (c) stoProfDraw(c.dataset.stu, c.closest('.so-ov') || $('#chat'));
}
function stoProfDraw(uid, card) {
  if (!card || !uid) return;
  const av = card.querySelector('.cg-pav'), slot = card.querySelector('.cg-pslot');
  if (!av) return;
  av.dataset.stu = uid;
  const p = STO.off ? null : uid === stoMe() ? (STO.me.length ? stoP(uid) : null) : STO.people.find(x => x.id === uid && x.stories.length && !blHas(uid));
  av.classList.toggle('sy-has', !!p); av.classList.toggle('sy-un', stoUn(p));
  if (!av.dataset.stw) { av.dataset.stw = '1'; av.addEventListener('click', e => { if (!av.classList.contains('sy-has')) return; e.stopPropagation(); stoOpen(av.dataset.stu, av); }); av.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && av.classList.contains('sy-has')) { e.preventDefault(); e.stopPropagation(); stoOpen(av.dataset.stu, av); } }); }
  if (p) { av.setAttribute('role', 'button'); av.tabIndex = 0; av.setAttribute('aria-label', auT('View story')); } else { av.removeAttribute('aria-label'); av.removeAttribute('role'); av.removeAttribute('tabindex'); }
  if (!slot) return;
  slot.querySelectorAll('.sy-pb').forEach(x => x.remove());
  if (!p) return;
  const b = document.createElement('div');
  b.className = 'sy-pb';
  b.innerHTML = `<button class="btn2" type="button" data-st="pview">${STO_ICO.eye}<span>${esc(auT('View story'))}</span></button>${p.me ? '' : `<button class="btn2" type="button" data-st="pmute">${p.muted ? SO_ICO.bell : SO_ICO.mute}<span>${esc(auT(p.muted ? 'Unmute stories' : 'Mute stories'))}</span></button>`}`;
  b.addEventListener('click', e => { const x = e.target.closest('[data-st]'); if (!x) return; e.stopPropagation(); if (x.dataset.st === 'pview') stoOpen(uid, x); else stoMute(uid, !p.muted); });
  slot.append(b);
}
function stoCompose() {
  if (!SB.user || STO.off) return;
  if (AD.locked) { toast(auT('Your account is locked.')); return; }
  const ch = soChatEl();
  if (ch.hidden) { closeAll(); soView(DM.cv ? 'conv' : 'list'); soShow(true); soList(); }
  stoClose(true); soMenuX(true);
  const old = ch.querySelector('.sy-c'); if (old) old.remove();
  const C = { mode: 'text', bg: 0, font: 0, file: null, url: '', busy: false, from: document.activeElement, rec: null, voice: null, au: null };
  const el = document.createElement('div');
  el.className = 'sy-c'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', auT('New story')); el._c = C;
  const cols = [0, 1, 2, 3, 4, 5].map(i => `<button type="button" role="radio" class="sy-dot sy-bg${i}" data-st="bg" data-i="${i}" aria-checked="${i === 0}" aria-label="${esc(auT('Background {n}').replace('{n}', i + 1))}"></button>`).join('');
  el.innerHTML = `<div class="ch-h"><button class="x" type="button" data-st="cx" aria-label="${esc(auT('Close'))}" title="${esc(auT('Close'))}">${SO_ICO.x}</button><div class="ch-n"><b>${esc(auT('New story'))}</b><span class="ch-s">${esc(auT('Your friends can see it for 24 hours.'))}</span></div></div><div class="sy-tabs" role="tablist"><button type="button" role="tab" data-st="tm" data-m="text" aria-selected="true">${STO_ICO.text}<span>${esc(auT('Text'))}</span></button><button type="button" role="tab" data-st="tm" data-m="image" aria-selected="false">${SO_ICO.img}<span>${esc(auT('Picture'))}</span></button>${stoCanRec() ? `<button type="button" role="tab" data-st="tm" data-m="voice" aria-selected="false">${STO_ICO.mic}<span>${esc(auT('Audio'))}</span></button>` : ''}</div><div class="sy-cb"><div class="sy-ct"><div class="sy-card sy-bg0 sy-f0 sy-ed" style="--fs:30px"><textarea maxlength="700" rows="3" placeholder="${esc(auT('Type a story'))}" aria-label="${esc(auT('Story text'))}" spellcheck="true"></textarea></div><div class="sy-tools"><div class="sy-cols" role="radiogroup" aria-label="${esc(auT('Background'))}">${cols}</div><button class="btn2 sy-fb" type="button" data-st="font" aria-label="${esc(auT('Change the font'))}" title="${esc(auT('Change the font'))}">${STO_ICO.font}</button><small class="sy-cnt" aria-live="polite">0 / 700</small></div></div><div class="sy-ci" hidden><div class="sy-pk"><button class="btn2 pri" type="button" data-st="pick">${SO_ICO.img}<span>${esc(auT('Choose a picture'))}</span></button><small>${esc(auT('PNG, JPEG, WebP or GIF. Pictures are made smaller before they are shared.'))}</small></div><div class="sy-pv" hidden><img alt="${esc(auT('Picture preview'))}"><button class="btn2" type="button" data-st="pick">${esc(auT('Change picture'))}</button></div><input class="sy-capi" type="text" maxlength="200" placeholder="${esc(auT('Add a caption…'))}" aria-label="${esc(auT('Caption'))}" autocomplete="off"><input type="file" accept="image/*" hidden></div>${stoCanRec() ? `<div class="sy-cv" hidden><div class="sy-card sy-bg0 sy-vc sy-vr"><button class="sy-rb" type="button" data-st="rec" aria-label="${esc(auT('Start recording'))}" title="${esc(auT('Start recording'))}">${STO_ICO.mic}</button><div class="sy-vwv" aria-hidden="true">${stoBars('', 40)}</div><span class="sy-vt">0:00</span><small class="sy-vh">${esc(auT('Tap to record. Up to 1 minute.'))}</small></div><div class="sy-tools"><div class="sy-cols" role="radiogroup" aria-label="${esc(auT('Background'))}">${cols}</div><button class="btn2 sy-again" type="button" data-st="again" hidden>${STO_ICO.again}<span>${esc(auT('Record again'))}</span></button></div><input class="sy-capv" type="text" maxlength="200" placeholder="${esc(auT('Add a caption…'))}" aria-label="${esc(auT('Caption'))}" autocomplete="off"></div>` : ''}</div><div class="sy-audr">${STO_ICO.lock}<span>${esc(auT('Who can see it:'))} <b class="sy-audn">${esc(auT(STO_AUD[STO.prefs ? STO.prefs.aud : 'all']))}</b></span><button class="au-link" type="button" data-st="priv">${esc(auT('Change'))}</button></div><div class="note sy-note" role="status"></div><div class="sy-cf"><button class="btn2" type="button" data-st="cx">${esc(auT('Cancel'))}</button><button class="btn2 pri" type="button" data-st="post">${esc(auT('Share story'))}</button></div>`;
  ch.append(el);
  const ta = el.querySelector('textarea'), card = el.querySelector('.sy-ed'), cnt = el.querySelector('.sy-cnt'), fi = el.querySelector('input[type=file]'), note = el.querySelector('.sy-note');
  const say = (m, k) => { note.textContent = m || ''; note.className = 'note sy-note' + (k ? ' ' + k : ''); };
  const vc = el.querySelector('.sy-vr');
  const grow = !(window.CSS && CSS.supports && CSS.supports('field-sizing', 'content'));
  const look = () => { card.className = `sy-card sy-bg${C.bg} sy-f${C.font} sy-ed`; card.style.setProperty('--fs', stoFs(ta.value) + 'px'); if (grow && ta.offsetParent) { ta.style.height = '0'; ta.style.height = ta.scrollHeight + 'px'; } cnt.textContent = ta.value.length + ' / 700'; el.querySelectorAll('[data-st="bg"]').forEach(b => b.setAttribute('aria-checked', String(+b.dataset.i === C.bg))); if (vc) vc.className = `sy-card sy-bg${C.bg} sy-vc sy-vr${C.rec ? ' on' : ''}${C.voice ? ' done' : ''}`; };
  C.look = look; C.say = say;
  const mode = m => { if (m !== 'voice' && C.rec) stoRecStop(el); if (m !== 'voice' && C.au) C.au.pause(); C.mode = m; el.querySelectorAll('[data-st="tm"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.m === m))); el.querySelector('.sy-ct').hidden = m !== 'text'; el.querySelector('.sy-ci').hidden = m !== 'image'; const cv = el.querySelector('.sy-cv'); if (cv) cv.hidden = m !== 'voice'; say(''); if (m === 'text' && !auCoarse()) ta.focus({ preventScroll: true }); };
  const pic = f => {
    if (!f || !/^image\//.test(f.type) || /svg/.test(f.type)) { say(auT('Pick a PNG, JPEG, WebP or GIF picture.'), 'bad'); return; }
    if (f.size > 25e6) { say(auT('That picture is too big. Pick one under 25 MB.'), 'bad'); return; }
    if (C.url) URL.revokeObjectURL(C.url);
    C.file = f; C.url = URL.createObjectURL(f);
    const pv = el.querySelector('.sy-pv'); pv.querySelector('img').src = C.url; pv.hidden = false; el.querySelector('.sy-pk').hidden = true; say('');
    mode('image');
  };
  C.pic = pic;
  el.addEventListener('click', e => {
    e.stopPropagation();
    const b = e.target.closest('[data-st]');
    if (!b || C.busy && b.dataset.st !== 'cx') return;
    const k = b.dataset.st;
    if (k === 'cx') stoComposeX();
    else if (k === 'tm') mode(b.dataset.m);
    else if (k === 'bg') { C.bg = +b.dataset.i; look(); }
    else if (k === 'font') { C.font = (C.font + 1) % 3; look(); }
    else if (k === 'pick') fi.click();
    else if (k === 'rec') stoRecBtn(el);
    else if (k === 'again') stoRecAgain(el);
    else if (k === 'priv') stoPriv();
    else if (k === 'post') stoPost(el);
  });
  el.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); stoComposeX(); return; }
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.matches('[data-st="bg"]')) { e.preventDefault(); C.bg = (C.bg + (e.key === 'ArrowRight' ? 1 : 5)) % 6; look(); e.target.closest('.sy-cols').querySelector(`[data-st="bg"][data-i="${C.bg}"]`).focus(); return; }
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && e.target.matches('[role=tab]')) { e.preventDefault(); const M = [...el.querySelectorAll('[data-st="tm"]')].map(b => b.dataset.m), m = M[(M.indexOf(C.mode) + (e.key === 'ArrowRight' ? 1 : M.length - 1)) % M.length]; mode(m); el.querySelector(`[data-st="tm"][data-m="${m}"]`).focus(); return; }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); stoPost(el); return; }
    if (e.key === 'Tab') { const F = [...el.querySelectorAll('button,textarea,input:not([type=file])')].filter(x => x.offsetParent && !x.disabled), i = F.indexOf(document.activeElement); if (F.length) { e.preventDefault(); F[(i + (e.shiftKey ? -1 : 1) + F.length) % F.length].focus(); } }
  });
  el.addEventListener('keyup', e => e.stopPropagation());
  ta.addEventListener('input', look);
  fi.addEventListener('change', () => { const f = fi.files && fi.files[0]; fi.value = ''; if (f) pic(f); });
  el.addEventListener('paste', e => { const f = [...(e.clipboardData && e.clipboardData.files || [])][0]; if (f && /^image\//.test(f.type)) { e.preventDefault(); pic(f); } });
  el.addEventListener('dragover', e => { if (e.dataTransfer && [...(e.dataTransfer.types || [])].includes('Files')) { e.preventDefault(); e.stopPropagation(); } });
  el.addEventListener('drop', e => { e.preventDefault(); e.stopPropagation(); const f = [...(e.dataTransfer && e.dataTransfer.files || [])][0]; if (f) pic(f); });
  look();
  if (!auCoarse()) ta.focus({ preventScroll: true }); else el.querySelector('[data-st="cx"]').focus({ preventScroll: true });
  if (!STO.prefs) stoPrefs().then(() => stoAudLabel());
}
function stoRecFree(C) {
  if (!C) return;
  if (C.rec) { const R = C.rec; C.rec = null; clearInterval(R.iv); try { if (R.mr.state !== 'inactive') R.mr.stop(); } catch (e) {} try { R.s.getTracks().forEach(t => t.stop()); } catch (e) {} try { if (R.ac) R.ac.close(); } catch (e) {} }
  if (C.au) { try { C.au.pause(); } catch (e) {} C.au = null; }
  if (C.voice && C.voice.url) URL.revokeObjectURL(C.voice.url);
  C.voice = null;
}
function stoRecDraw(el) {
  const C = el._c, c = el.querySelector('.sy-vr');
  if (!C || !c) return;
  const b = c.querySelector('.sy-rb'), t = c.querySelector('.sy-vt'), h = c.querySelector('.sy-vh'), ag = el.querySelector('[data-st="again"]'), playing = !!(C.au && !C.au.paused);
  const lab = C.rec ? 'Stop recording' : C.voice ? (playing ? 'Pause the recording' : 'Play recording') : 'Start recording';
  b.innerHTML = C.rec ? STO_ICO.stop : C.voice ? (playing ? STO_ICO.pause : STO_ICO.play) : STO_ICO.mic;
  b.setAttribute('aria-label', auT(lab)); b.title = auT(lab);
  if (C.rec) { const R = C.rec, sec = (performance.now() - R.t0) / 1000; t.textContent = stoSecs(sec); h.textContent = auT('Recording…'); }
  else if (C.voice) { t.textContent = stoSecs(C.voice.secs); h.textContent = ''; c.querySelector('.sy-vwv').innerHTML = stoBars(C.voice.wave, 40); }
  else { t.textContent = '0:00'; h.textContent = auT('Tap to record. Up to 1 minute.'); c.querySelector('.sy-vwv').innerHTML = stoBars('', 40); }
  if (ag) ag.hidden = !C.voice || !!C.rec;
  C.look();
}
async function stoRecBtn(el) {
  const C = el._c;
  if (!C || C.recBusy) return;
  if (C.rec) { stoRecStop(el); return; }
  if (C.voice) {
    if (!C.au) { C.au = new Audio(C.voice.url); C.au.addEventListener('ended', () => stoRecDraw(el)); C.au.addEventListener('pause', () => stoRecDraw(el)); C.au.addEventListener('play', () => stoRecDraw(el)); }
    if (C.au.paused) C.au.play().catch(() => {}); else C.au.pause();
    return;
  }
  C.recBusy = true;
  try {
    let st = 'prompt', seen = false;
    try { st = (await navigator.permissions.query({ name: 'microphone' })).state; } catch (e) {}
    try { seen = localStorage.getItem('gameplay:sy:mic') === '1'; } catch (e) {}
    if (st === 'denied') { await soAsk({ t: auT('Your microphone is blocked'), b: auT('To record a voice story, allow the microphone for this site in your browser settings (the lock or settings icon next to the address), then try again.'), ok: auT('Continue') }); return; }
    if (st !== 'granted' && !seen && !await soAsk({ t: auT('Record a voice story?'), b: auT('Your browser will now ask to use your microphone. It only records until you stop it, up to 1 minute. Your friends can listen to it for 24 hours.'), ok: auT('Continue') })) return;
    if (!el.isConnected) return;
    let ms;
    try { ms = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch (e) { await soAsk({ t: auT('Your microphone is blocked'), b: auT('To record a voice story, allow the microphone for this site in your browser settings (the lock or settings icon next to the address), then try again.'), ok: auT('Continue') }); return; }
    try { localStorage.setItem('gameplay:sy:mic', '1'); } catch (e) {}
    if (!el.isConnected || C.mode !== 'voice') { ms.getTracks().forEach(t => t.stop()); return; }
    const T = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
    let mr;
    try { mr = new MediaRecorder(ms, T ? { mimeType: T, audioBitsPerSecond: 32000 } : { audioBitsPerSecond: 32000 }); } catch (e) { mr = new MediaRecorder(ms); }
    const R = C.rec = { s: ms, mr, ch: [], lv: [], t0: performance.now(), type: mr.mimeType || T };
    try { const AC = window.AudioContext || window.webkitAudioContext, ac = new AC(), an = ac.createAnalyser(); an.fftSize = 512; ac.createMediaStreamSource(ms).connect(an); R.ac = ac; R.an = an; R.buf = new Uint8Array(an.fftSize); } catch (e) {}
    mr.ondataavailable = e => { if (e.data && e.data.size) R.ch.push(e.data); };
    mr.start(250);
    R.iv = setInterval(() => {
      if (C.rec !== R) return;
      if (R.an) { R.an.getByteTimeDomainData(R.buf); let q = 0; for (let i = 0; i < R.buf.length; i++) { const v = (R.buf[i] - 128) / 128; q += v * v; } R.lv.push(Math.sqrt(q / R.buf.length)); } else R.lv.push(0.1);
      const c = el.querySelector('.sy-vr'), w = c && c.querySelector('.sy-vwv'), t = c && c.querySelector('.sy-vt'), sec = (performance.now() - R.t0) / 1000;
      if (t) t.textContent = stoSecs(sec);
      if (w) { const L = R.lv.slice(-40), mx = Math.max(0.05, ...R.lv); w.innerHTML = L.map(v => `<i class="on" style="--v:${Math.max(0.12, Math.min(1, v / mx)).toFixed(2)}"></i>`).join(''); }
      if (sec >= 60) { stoRecStop(el); C.say(auT('Recordings stop after 1 minute.')); }
    }, 100);
    C.say('');
    stoRecDraw(el);
  } finally { C.recBusy = false; }
}
function stoWave(L) {
  if (!L.length) return '';
  const n = 64, mx = Math.max(0.05, ...L);
  let o = '';
  for (let i = 0; i < n; i++) { const a = Math.floor(i * L.length / n), b = Math.max(a + 1, Math.floor((i + 1) * L.length / n)); let q = 0; for (let j = a; j < b && j < L.length; j++) q = Math.max(q, L[j]); o += String.fromCharCode(97 + Math.round(Math.min(1, q / mx) * 15)); }
  return o;
}
function stoRecStop(el) {
  const C = el._c, R = C && C.rec;
  if (!R) return;
  C.rec = null;
  clearInterval(R.iv);
  const secs = Math.min(60, (performance.now() - R.t0) / 1000), wave = stoWave(R.lv);
  const fin = () => {
    try { R.s.getTracks().forEach(t => t.stop()); } catch (e) {}
    try { if (R.ac) R.ac.close(); } catch (e) {}
    const blob = new Blob(R.ch, { type: (R.type || 'audio/webm').split(';')[0] });
    if (!el.isConnected) return;
    if (secs < 0.8 || !blob.size) { C.say(auT('That was too short. Record again.'), 'bad'); stoRecDraw(el); return; }
    if (blob.size > 3e6) { C.say(auT('That recording is too big. Record a shorter one.'), 'bad'); stoRecDraw(el); return; }
    const ext = /mp4|m4a|aac/.test(blob.type) ? 'm4a' : /ogg/.test(blob.type) ? 'ogg' : 'webm';
    C.voice = { blob, secs: Math.round(secs * 10) / 10, wave, ext, url: URL.createObjectURL(blob) };
    stoRecDraw(el);
  };
  stoRecDraw(el);
  if (R.mr.state === 'inactive') { fin(); return; }
  R.mr.addEventListener('stop', fin, { once: true });
  try { R.mr.stop(); } catch (e) { fin(); }
}
function stoRecAgain(el) {
  const C = el._c;
  if (!C || C.rec) return;
  if (C.au) { try { C.au.pause(); } catch (e) {} C.au = null; }
  if (C.voice && C.voice.url) URL.revokeObjectURL(C.voice.url);
  C.voice = null;
  C.say('');
  stoRecDraw(el);
  stoRecBtn(el);
}
function stoComposeX() {
  const el = $('#chat .sy-c');
  if (!el) return;
  const C = el._c;
  stoRecFree(C);
  if (C && C.url) URL.revokeObjectURL(C.url);
  el.remove();
  if (C && C.from && C.from.isConnected) try { C.from.focus({ preventScroll: true }); } catch (e) {}
}
function stoAudLabel() { const b = $('#chat .sy-c .sy-audn'); if (b) b.textContent = auT(STO_AUD[STO.prefs ? STO.prefs.aud : 'all']); stoPrivRow(); }
async function stoPrefs() {
  try { const r = await adRpc('story_prefs_get'); STO.prefs = r && r.aud ? r : { aud: 'all', ids: [], muted: [] }; }
  catch (e) { if (!STO.prefs) STO.prefs = null; }
  return STO.prefs;
}
async function stoShrink(file) {
  let blob = file, ext = 'gif', w = 0, h = 0;
  const bm = await createImageBitmap(file);
  w = bm.width; h = bm.height;
  if (file.type !== 'image/gif' || file.size > FX.IMG) {
    const k = Math.min(1, 1600 / Math.max(w, h)), cw = Math.max(1, Math.round(w * k)), chh = Math.max(1, Math.round(h * k));
    const c2 = document.createElement('canvas'); c2.width = cw; c2.height = chh;
    c2.getContext('2d').drawImage(bm, 0, 0, cw, chh);
    blob = await new Promise(r => c2.toBlob(r, 'image/webp', .85));
    if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => c2.toBlob(r, 'image/jpeg', .85));
    ext = { 'image/webp': 'webp', 'image/png': 'png' }[blob.type] || 'jpg'; w = cw; h = chh;
  }
  bm.close && bm.close();
  return { blob, ext, w, h };
}
async function stoPost(el) {
  const C = el._c, note = el.querySelector('.sy-note'), say = (m, k) => { note.textContent = m || ''; note.className = 'note sy-note' + (k ? ' ' + k : ''); };
  if (!C || C.busy || !SB.user) return;
  const cv = el.querySelector('.sy-capv'), text = el.querySelector('textarea').value.trim(), cap = (C.mode === 'voice' && cv ? cv : el.querySelector('.sy-capi')).value.trim(), body = C.mode === 'text' ? text : cap;
  if (C.mode === 'text' && !text) { say(auT('Write something first.'), 'bad'); el.querySelector('textarea').focus(); return; }
  if (C.mode === 'image' && !C.file) { say(auT('Choose a picture first.'), 'bad'); return; }
  if (C.mode === 'voice' && C.rec) stoRecStop(el);
  if (C.mode === 'voice' && !C.voice) { if (!C.rec) say(auT('Record something first.'), 'bad'); return; }
  if (body && typeof Ameplay.nameCheck === 'function') { const r = Ameplay.nameCheck(body); if (r && r.ready && !r.ok) { say(auT('Your story has words that are not allowed here. Change them and try again.'), 'bad'); return; } }
  C.busy = true;
  const btn = el.querySelector('[data-st="post"]'); btn.disabled = true;
  say(auT(C.mode === 'image' ? 'Sharing your picture…' : C.mode === 'voice' ? 'Sharing your recording…' : 'Sharing…'));
  try {
    let args = { p_kind: C.mode, p_body: body || null, p_bg: C.bg, p_font: C.font };
    if (C.mode === 'image') {
      const r = await stoShrink(C.file), path = SB.user.id + '/' + fxId() + '.' + r.ext, c = await sbClient();
      const { error } = await c.storage.from('stories').upload(path, r.blob, { contentType: r.blob.type || 'image/' + r.ext, upsert: false });
      if (error) throw error;
      args = { p_kind: 'image', p_body: cap || null, p_path: path, p_w: r.w, p_h: r.h };
    }
    if (C.mode === 'voice') {
      const v = C.voice, path = SB.user.id + '/' + fxId() + '.' + v.ext, c = await sbClient();
      const { error } = await c.storage.from('stories').upload(path, new Blob([v.blob], { type: STO_MIME[v.ext] }), { contentType: STO_MIME[v.ext], upsert: false });
      if (error) throw error;
      args = { p_kind: 'voice', p_body: cap || null, p_bg: C.bg, p_path: path, p_secs: v.secs, p_wave: v.wave || null };
    }
    await adRpc('story_post', args);
    track('story', { act: 'post', kind: C.mode });
    if (C.url) URL.revokeObjectURL(C.url);
    C.url = '';
    stoRecFree(C);
    el.remove();
    toast(auT('Added to your story. Your friends can see it for 24 hours.'));
    await stoLoad(true);
  } catch (e) {
    C.busy = false; btn.disabled = false;
    say(e && e.statusCode && !e.code ? auT(C.mode === 'voice' ? 'Could not upload the recording. Try again in a moment.' : 'Could not upload the picture. Try again in a moment.') : stoErr(e), 'bad');
  }
}
async function stoPriv() {
  const ov = soOv(auT('Story privacy'), '<i class="sk sk-row"></i><i class="sk sk-row"></i>', { cls: 'sy-po' });
  const P = await stoPrefs();
  if (!ov.isConnected) return;
  if (!P) { ov.querySelector('.so-ovb').innerHTML = `<div class="so-empty"><span>${esc(auT('Could not load. Check your connection and try again.'))}</span></div>`; return; }
  const sel = new Set((P.ids || []).map(x => x.id)), F = (FR.list || []).slice().sort((a, b) => (a.display_name || a.username || '').localeCompare(b.display_name || b.username || ''));
  const opt = (v, t, d) => `<label class="sy-opt"><input type="radio" name="staud" value="${v}"${P.aud === v ? ' checked' : ''}><span><b>${esc(auT(t))}</b><small>${esc(auT(d))}</small></span></label>`;
  const mu = (P.muted || []).length ? `<div class="so-sh">${esc(auT('Muted stories'))}</div>` + P.muted.map(m => `<div class="sy-vw"><span class="pic" style="--h:${soHue(m.id)}">${soInit(m.name || m.username)}</span><span class="so-ft"><b translate="no">${esc(m.name || m.username || '?')}</b></span><button class="btn2" type="button" data-stmu="${esc(m.id)}">${esc(auT('Unmute stories'))}</button></div>`).join('') : '';
  const b = ov.querySelector('.so-ovb');
  b.innerHTML = `<p class="so-ovp">${esc(auT('Stories are only for friends, never public. Blocked players never see your stories, and you never see theirs. A change applies to stories you share from now on.'))}</p><div class="sy-opts" role="radiogroup" aria-label="${esc(auT('Who can see my stories'))}">${opt('all', STO_AUD.all, 'Every friend can see your stories.')}${opt('except', STO_AUD.except, 'Pick friends who will not see them.')}${opt('only', STO_AUD.only, 'Only the friends you pick can see them.')}</div><div class="sy-pick"${P.aud === 'all' ? ' hidden' : ''}><label class="so-sr">${SO_ICO.find}<input type="search" placeholder="${esc(auT('Search friends'))}" aria-label="${esc(auT('Search friends'))}" autocomplete="off" maxlength="40"></label><div class="sy-fl" role="group">${F.length ? F.map(f => `<label class="sy-fr" data-q="${esc(soFold((f.display_name || '') + ' ' + (f.username || '')))}"><input type="checkbox" value="${esc(f.friend_id)}"${sel.has(f.friend_id) ? ' checked' : ''}><span class="pic" style="--h:${soHue(f.friend_id)}">${soInit(f.display_name || f.username)}</span><span class="so-ft"><b translate="no">${esc(f.display_name || f.username || '?')}</b><small translate="no">@${esc(f.username || '')}</small></span></label>`).join('') : `<div class="so-empty"><span>${esc(auT('No friends yet'))}</span></div>`}</div></div>${mu}<div class="note sy-pn" role="status"></div><button class="btn2 pri sy-ps" type="button" data-stsave>${esc(auT('Save'))}</button>`;
  const pick = b.querySelector('.sy-pick'), q = pick.querySelector('input[type=search]');
  b.addEventListener('change', e => { if (e.target.name === 'staud') pick.hidden = e.target.value === 'all'; });
  q.addEventListener('input', () => { const v = soFold(q.value.trim()); pick.querySelectorAll('.sy-fr').forEach(x => { x.hidden = !!v && !x.dataset.q.includes(v); }); });
  b.addEventListener('click', async e => {
    const u = e.target.closest('[data-stmu]');
    if (u) { e.stopPropagation(); await stoMute(u.dataset.stmu, false); const r = u.closest('.sy-vw'); if (r) r.remove(); return; }
    if (!e.target.closest('[data-stsave]')) return;
    e.stopPropagation();
    const aud = (b.querySelector('input[name=staud]:checked') || {}).value || 'all', ids = [...pick.querySelectorAll('input[type=checkbox]:checked')].map(x => x.value), n = b.querySelector('.sy-pn');
    if (aud === 'only' && !ids.length) { n.textContent = auT('Pick at least one friend.'); n.className = 'note sy-pn bad'; return; }
    try { STO.prefs = await adRpc('story_prefs_set', { p_aud: aud, p_ids: aud === 'all' ? [] : ids }); toast(auT('Story privacy saved')); stoAudLabel(); soOvX(); }
    catch (er) { n.textContent = sbLimit(er) ? sbLimitText(er, 'too many changes') : stoErr(er, 'Could not update. Check your connection and try again.'); n.className = 'note sy-pn bad'; }
  });
}
function stoPrivRow() {
  const el = document.getElementById('stPrivSlot');
  if (!el) return;
  if (!SB.user || STO.off) { el.innerHTML = ''; return; }
  if (!el._st) { el._st = true; el.addEventListener('click', e => { if (e.target.closest('[data-st="priv"]')) { e.stopPropagation(); stoPriv(); } }); }
  el.innerHTML = `<div class="srw"><div><b>${esc(auT('Stories'))}</b><small>${esc(auT('Who can see my stories: {a}').replace('{a}', auT(STO_AUD[STO.prefs ? STO.prefs.aud : 'all'])))}</small></div><button class="btn2" type="button" data-st="priv">${esc(auT('Change'))}</button></div>`;
}
function stoFt(on) {
  STO.off = !on;
  if (on) STO.offAt = 0;
  if (!on) { stoClose(true); stoComposeX(); }
  const ps = document.getElementById('stPrivSlot');
  if (ps) ps.innerHTML = '';
  stoDraw(); stoProf();
  if (on && STO.at) stoLoad(true);
}
function stoFtOff() { STO.offAt = Date.now(); if (!STO.off) stoFt(false); }
function stoTick() {
  stoHook();
  if (!STO.ft && typeof gpFeat === 'function') { STO.ft = 1; gpFeatAdd('stories', 'Stories', 'Chat'); gpFeat('stories', stoFt); }
  if (STO.off && STO.offAt && SB.user && Date.now() - STO.offAt > 30000 && (typeof gpOn !== 'function' || gpOn('stories'))) { STO.offAt = Date.now(); adRpc('story_feed').then(() => { STO.offAt = 0; if (STO.off) stoFt(true); }, () => {}); }
  if (STO.off) return;
  if (!SB.user) { if (STO.uid) { stoClose(true); STO.uid = null; STO.me = []; STO.people = []; STO.prefs = null; } return; }
  const ch = $('#chat'), on = !!(ch && !ch.hidden && SO.v === 'list');
  const sl = stoSlot();
  if (sl && !sl.querySelector('.sy-bar') && !STO.miss) stoDraw();
  if (on && !STO.vis) stoLoad(Date.now() - STO.at > 30000);
  STO.vis = on;
  if (stoTrim()) { stoDraw(); stoQuoteSync(); }
  document.querySelectorAll('#chat .sy-qt img[data-stp]:not([data-stl])').forEach(stoImg);
  const ps = document.getElementById('stPrivSlot');
  if (ps && !ps.firstChild) { stoPrivRow(); if (!STO.prefs) stoPrefs().then(stoPrivRow); }
}
const STO_ADM = { uid: null, rows: [] };
function stoGate(u) {
  const chat = $('#adpanel .apc-chat');
  if (!chat || !u) return;
  let c = $('#adstc');
  if (!c) { c = document.createElement('div'); c.className = 'apc-card'; c.id = 'adstc'; chat.after(c); }
  STO_ADM.uid = u.id; STO_ADM.rows = [];
  c.innerHTML = `<h4>${esc(auT('Stories'))}</h4><div class="apc-chatl sy-al" id="adstl" translate="no"><div class="adm-empty"><button class="btn2" type="button" data-adst="show">${esc(auT('Show stories'))}</button></div></div>`;
}
async function stoAdmLoad(u) {
  const box = $('#adstl');
  if (!box || !u) return;
  box.innerHTML = '<i class="sk sk-msg" aria-hidden="true"></i>'.repeat(2);
  try {
    const r = await adRpc('admin_user_stories', { p_uid: u.id });
    if (STO_ADM.uid !== u.id) return;
    STO_ADM.rows = Array.isArray(r) ? r : [];
    stoAdmDraw();
  } catch (e) { box.innerHTML = `<div class="adm-empty">${esc(auT('Could not load. Check your connection and try again.'))}</div>`; }
}
function stoAdmDraw() {
  const box = $('#adstl');
  if (!box) return;
  const L = STO_ADM.rows, now = Date.now();
  if (!L.length) { box.innerHTML = `<div class="adm-empty">${esc(auT('No stories in the last 30 days.'))}</div>`; return; }
  box.innerHTML = `<p class="adm-mut">${esc(auT('Stories stay here for 30 days after they end, and longer while a report about them is open.'))}</p>` + L.map(s => {
    const st = s.deleted_at ? adPill(s.by_staff ? auT('Removed by staff') : auT('Deleted by the player'), 'bad') : Date.parse(s.exp) > now ? adPill(auT('Visible now'), 'good') : adPill(auT('Ended'), '');
    const aud = s.aud === 'all' ? auT('All friends') : (s.aud === 'except' ? auT('All friends except: {n}') : auT('Only: {n}')).replace('{n}', (s.aud_names || []).map(x => '@' + x).join(', ') || '-');
    const V = s.viewers || [];
    const what = s.kind === 'image' ? `<button class="btn2" type="button" data-stpic="${esc(s.path || '')}">${esc(auT('Show picture'))}</button>${s.body ? `<p>${esc(s.body)}</p>` : ''}` : s.kind === 'voice' ? `<button class="btn2" type="button" data-stau="${esc(s.path || '')}">${esc(auT('Play recording'))} · ${esc(stoSecs(s.secs))}</button>${s.body ? `<p>${esc(s.body)}</p>` : ''}` : `<p class="sy-ab sy-bg${+s.bg || 0}">${esc(s.body || '')}</p>`;
    return `<div class="ach-m sy-am"><div class="ach-h"><span><b>${esc(s.kind === 'image' ? auT('Picture story') : s.kind === 'voice' ? auT('Voice story') : auT('Text story'))}</b> ${st}${s.reported ? ' ' + adPill(auT('Reported'), 'warn') : ''}</span><time title="${esc(adDate(s.at, 1))}">${esc(adDate(s.at, 1))}</time></div>${what}<small class="adm-mut">${esc(aud)}</small><details class="ab-msgs"><summary>${esc(auT(V.length === 1 ? 'Seen by 1' : 'Seen by {n}').replace('{n}', V.length))}</summary>${V.map(v => `<div class="adm-mut">@${esc(v.username || '?')} · ${esc(adDate(v.at, 1))}${v.rx ? ' · ' + esc(v.rx) : ''}</div>`).join('')}</details>${!s.deleted_at && Date.parse(s.exp) > now ? `<button class="btn2" type="button" data-adst="del" data-id="${+s.id}">${esc(auT('Remove story'))}</button>` : ''}</div>`;
  }).join('');
}
function stoRepHtml(cx) {
  const L = cx && Array.isArray(cx.stories) ? cx.stories : cx && cx.story ? [cx.story] : [];
  if (!L.length) return '';
  return `<details class="ab-msgs" open><summary>${esc(auT(L.length === 1 ? 'Reported story' : '{n} reported stories').replace('{n}', L.length))}</summary>${L.map(s => `<div class="adm-mut sy-rp"><b>${esc(s.kind === 'image' ? auT('Picture story') : s.kind === 'voice' ? auT('Voice story') : auT('Text story'))}</b> · ${esc(adDate(s.posted_at, 1))}${s.text ? ' · ' + esc(s.text) : ''}${s.kind === 'image' && s.path ? ` <button class="btn2" type="button" data-stpic="${esc(s.path)}">${esc(auT('Show picture'))}</button>` : ''}${s.kind === 'voice' && s.path ? ` <button class="btn2" type="button" data-stau="${esc(s.path)}">${esc(auT('Play recording'))}</button>` : ''}</div>`).join('')}</details>`;
}
document.addEventListener('click', async e => {
  const t = e.target.closest && e.target.closest('[data-adst], [data-stpic], [data-stau], #chat [data-st="q"]');
  if (!t) return;
  if (t.dataset.st === 'q') { e.stopPropagation(); stoQuoteOpen(t); return; }
  if (t.dataset.stpic != null) {
    e.stopPropagation();
    const p = t.dataset.stpic;
    try { const u = await stoUrl(p), im = document.createElement('img'); im.className = 'sy-aimg'; im.alt = auT('Picture'); im.src = u; t.replaceWith(im); }
    catch (er) { t.textContent = auT('Picture not available'); t.disabled = true; }
    return;
  }
  if (t.dataset.stau != null) {
    e.stopPropagation();
    try { const u = await stoUrl(t.dataset.stau), au = document.createElement('audio'); au.className = 'sy-aau'; au.controls = true; au.preload = 'auto'; au.src = u; t.replaceWith(au); au.play().catch(() => {}); }
    catch (er) { t.textContent = auT('Recording not available'); t.disabled = true; }
    return;
  }
  const u = typeof adCur === 'function' ? adCur() : null;
  if (!u || !adIsAdmin()) return;
  if (t.dataset.adst === 'show') stoAdmLoad(u);
  else if (t.dataset.adst === 'del') {
    if (!confirm(auT('Remove this story? The player and their friends will not see it any more. Staff keep it for 30 days.'))) return;
    try { await adRpc('story_delete', { p_id: +t.dataset.id }); stoAdmLoad(u); } catch (er) { toast(soErr2(er, 'Could not delete. Try again.')); }
  }
});
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && SB.user && STO.vis) stoLoad(); });
if (typeof AL_T === 'object') Object.assign(AL_T, { view_stories: '{a} looked at the stories of {t}', story_delete: '{a} removed a story of {t}' });
if (typeof AB_T === 'object') Object.assign(AB_T, { story_upload: 'Story uploads per minute', story_upload_d: 'Story uploads per day', story_seen: 'Stories viewed per minute', story_reply: 'Story replies per minute', story_mute: 'Story mutes per minute', story_prefs: 'Story privacy changes per minute' });
if (window.Ameplay && Ameplay.chat && typeof Ameplay.chat.onNudge === 'function') Ameplay.chat.onNudge('st', p => { if (p && p.u && p.u !== stoMe() && blHas(p.u)) return; rtLater('st:feed', () => stoLoad(true), 1200); });
function stoHook() { if (STO.hk || !window.Ameplay || !Ameplay.chat || typeof Ameplay.chat.onProfile !== 'function') return; STO.hk = 1; Ameplay.chat.onProfile((uid, card) => { stoProfDraw(uid, card); if (Date.now() - STO.at > 30000) stoLoad(); }); }
stoHook();
setInterval(stoTick, 1500);
