const cgPriv = { ok: false, last_seen: 'friends', receipts: true, group_add: 'friends', calls_seen: null };
const CG = { tab: 'all', arch: false, calls: null, cBusy: false, missed: 0, found: null, fq: '', ft: 0, inv: [], invOk: false, rb: [], pf: [], ii: [], tObs: null, ac: null, dEd: null, mc: {}, mq: {}, open: 0, nSnd: 0, lastSnd: '', nN: 0, desk: 0, gs: {}, mI: [], hooked: false, jt: '' };
const CG_ICO = {
  arch: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="4.5" rx="1.2"/><path d="M5 8.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5M10 12.5h4"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9.5 2.5h5"/></svg>',
  cin: '<svg viewBox="0 0 24 24"><path d="M17 7 7 17M7 9.5V17h7.5"/></svg>',
  cout: '<svg viewBox="0 0 24 24"><path d="M7 17 17 7M9.5 7H17v7.5"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M5.5 18.5l2.1-2.1M16.4 7.6l2.1-2.1"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg>',
  file: '<svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/></svg>',
  clear: '<svg viewBox="0 0 24 24"><path d="M4 20h16M7.5 16.5l9-9 3 3-9 9h-3z"/></svg>',
  text: '<svg viewBox="0 0 24 24"><path d="M5 6h14M5 11h14M5 16h9"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  hour: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>'
};
const CG_PV = { last_seen: { everyone: 'Everyone', friends: 'Friends', nobody: 'Nobody' }, group_add: { friends: 'Friends', ask: 'Ask me first' } };
const cgDnd = () => !!(window.Ameplay && Ameplay.calls && typeof Ameplay.calls.dnd === 'function' && (Ameplay.calls.dnd() || {}).on);
const cgRR = () => cgPriv.receipts !== false;
const cgDur = s => { s = Math.max(0, Math.round(+s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const cgLoc = () => window.gpI18n && gpI18n.lang ? gpI18n.lang : [];
const cgHm = d => d.toLocaleTimeString(cgLoc(), { hour: '2-digit', minute: '2-digit' });
const cgDate = t => { const d = new Date(t); return isNaN(d) ? '' : d.toLocaleDateString(cgLoc(), { day: 'numeric', month: 'long', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }); };
const cgLinkUrl = t => PATH_MODE ? location.origin + '/?join=' + t : location.origin + location.pathname + '#/?join=' + t;
function cgSeen(t) {
  const d = new Date(t), n = new Date();
  if (!t || isNaN(d)) return '';
  if (n - d < 120000) return auT('Last seen just now');
  if (d.toDateString() === n.toDateString()) return auT('Last seen today at {t}').replace('{t}', cgHm(d));
  if (d.toDateString() === new Date(n - 864e5).toDateString()) return auT('Last seen yesterday at {t}').replace('{t}', cgHm(d));
  if (n - d < 6 * 864e5) return auT('Last seen {d} at {t}').replace('{d}', d.toLocaleDateString(cgLoc(), { weekday: 'long' })).replace('{t}', cgHm(d));
  return auT('Last seen {d}').replace('{d}', cgDate(t));
}
function cgStatus(id) {
  if (soOn(id)) return soStatus(id);
  const c = cvRow('dm', id);
  return c && c.seen ? cgSeen(c.seen) : soStatus(id);
}
function cgErr(e, fb) {
  const m = String(e && e.message || ''), T = [['admins_only', 'Only group admins can do that.'], ['creator_only', 'Only the person who made the group can turn this off.'], ['too_many_links', 'A group can have up to 5 invite links at a time. Turn one off first.']];
  const x = T.find(t => m.indexOf(t[0]) >= 0);
  return x ? auT(x[1]) : soErr2(e, fb);
}
function cgSound(k) {
  if (S.muted || S.prefs.n_snd === false || cgDnd()) return;
  CG.nSnd++; CG.lastSnd = k;
  try {
    const A = ac || (cur && !ov ? null : (ac = new (window.AudioContext || window.webkitAudioContext)()));
    if (!A) return;
    if (A.state === 'suspended') A.resume();
    const t = A.currentTime + .01, N = k === 'ment' ? [[784, 0], [988, .09], [1319, .18]] : [[660, 0], [880, .08]];
    N.forEach(([f, d]) => { const o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t + d); g.gain.setValueAtTime(.0001, t + d); g.gain.exponentialRampToValueAtTime(.07, t + d + .015); g.gain.exponentialRampToValueAtTime(.0001, t + d + .2); o.connect(g).connect(A.destination); o.start(t + d); o.stop(t + d + .22); });
  } catch (e) {}
}
function cgMent(c) {
  const m = c && c.last_meta, me = SB.user && SB.user.id;
  return !!(S.prefs.n_ment !== false && me && m && Array.isArray(m.mn) && m.mn.indexOf(me) >= 0);
}
function cgPv(c) {
  const m = c.last_meta || {}, k = c.last_kind;
  if (c.last_del) return '';
  if (m.once === true) return k === 'voice' ? auT('View once voice message') : auT('View once photo');
  if (k === 'voice') return auT('Voice message') + (+m.secs ? ' (' + cgDur(m.secs) + ')' : '');
  if (k === 'loc') return auT('Location');
  if (k === 'poll') return auT('Poll: {q}').replace('{q}', String(c.last_body || '').split('\n')[0]);
  if (k === 'image' && c.last_body) return auT('Picture') + ' · ' + String(c.last_body).split('\n')[0];
  return '';
}
function cgBody(c) { return S.prefs.n_prev === false ? auT('New message') : cgPv(c); }
function cgNotify(c, t, b, ment) {
  if (!c || cgDnd() || (c.last_from && blHas(c.last_from))) return false;
  if (cvMuted(c) && !(ment && S.prefs.n_ment !== false)) return false;
  NT.snd = Date.now();
  cgSound(ment ? 'ment' : 'msg');
  CG.nN++;
  if (S.prefs.n_desk === true && document.visibilityState === 'hidden' && window.Notification && Notification.permission === 'granted') {
    const pv = S.prefs.n_prev !== false;
    try {
      const n = new Notification(pv ? t : 'gameplay', { body: pv ? b : auT(ment ? 'You were mentioned in a chat' : 'New message'), tag: 'gp:' + c.k + ':' + c.id, silent: true });
      n.onclick = () => { try { window.focus(); } catch (e) {} n.close(); cvOpen({ k: c.k, id: c.id }); };
      CG.desk++;
    } catch (e) {}
  }
  return true;
}
function cgAskOff() { try { return Date.now() - (+localStorage.getItem('gameplay:cgask') || 0) < 30 * 864e5; } catch (e) { return true; } }
async function cgDeskOn() {
  if (!window.Notification) { toast(auT('This browser cannot show desktop notifications.')); return; }
  let p = Notification.permission;
  if (p !== 'granted') { try { p = await Promise.resolve(Notification.requestPermission()); } catch (e) { p = 'denied'; } }
  if (p === 'granted') { S.prefs.n_desk = true; save(); toast(auT('Desktop notifications are on.')); }
  else { try { localStorage.setItem('gameplay:cgask', String(Date.now())); } catch (e) {} toast(auT('Your browser blocked notifications. You can allow them in the site settings of your browser.')); }
  if (typeof syncSwitches === 'function') syncSwitches();
  soList();
}
function cgTitle() {
  const t = document.querySelector('title');
  if (!t) return;
  if (!CG.tObs && window.MutationObserver) { CG.tObs = new MutationObserver(cgTitle); CG.tObs.observe(t, { childList: true, characterData: true, subtree: true }); }
  const n = SB.user && !AD.locked && !cgDnd() ? DM.unread : 0, base = document.title.replace(/^\(\d+\+?\) /, ''), want = n ? '(' + (n > 99 ? '99+' : n) + ') ' + base : base;
  if (document.title !== want) document.title = want;
}
function cgBadge() {
  const em = $('#chat .cg-tab[data-t="calls"] em');
  if (em) { em.textContent = CG.missed > 9 ? '9+' : CG.missed; em.hidden = !CG.missed; }
  const db = $('#sodl em'), u = DM.unread + (SB.user ? CG.missed : 0);
  if (db) { db.textContent = u > 9 ? '9+' : u; db.hidden = !u; }
  cgTitle();
}
function cgRedraw() { soList(); if (DM.cv) dmHead(); }
function cgEl(el) {
  const nb = el.querySelector('.so-lh [data-ch="gnew"]');
  if (nb) nb.insertAdjacentHTML('beforebegin', '<span class="cg-lslot"></span>');
  const T = [['all', 'All'], ['unread', 'Unread'], ['groups', 'Groups'], ['calls', 'Calls']];
  el.querySelector('.so-lv .so-sr').insertAdjacentHTML('afterend', `<div class="cg-sslot"></div><div class="cg-tabs" role="tablist" aria-label="${esc(auT('Show'))}">${T.map(([k, t]) => `<button class="cg-tab" type="button" role="tab" data-ch="cgtab" data-t="${k}" aria-selected="${k === CG.tab}" tabindex="${k === CG.tab ? 0 : -1}"><span>${esc(auT(t))}</span>${k === 'calls' ? '<em hidden></em>' : ''}</button>`).join('')}</div>`);
  const tabs = el.querySelector('.cg-tabs'), sr = el.querySelector('.so-lv .so-sr input');
  tabs.addEventListener('keydown', e => {
    const L = [...tabs.querySelectorAll('.cg-tab')], i = L.indexOf(document.activeElement);
    if (i < 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); const f = el.querySelector('.so-fl .so-fb'); if (f) f.focus(); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); sr.focus(); return; }
    const n = e.key === 'ArrowRight' ? (i + 1) % L.length : e.key === 'ArrowLeft' ? (i - 1 + L.length) % L.length : e.key === 'Home' ? 0 : e.key === 'End' ? L.length - 1 : -1;
    if (n < 0) return;
    e.preventDefault(); cgTabSet(L[n].dataset.t);
    const b = tabs.querySelector('.cg-tab[data-t="' + L[n].dataset.t + '"]'); if (b) b.focus();
  });
  sr.addEventListener('input', cgFindLater);
  cgTabsDraw(el);
}
function cgTabsDraw(el) {
  el = el || $('#chat');
  if (!el) return;
  el.querySelectorAll('.cg-tab').forEach(b => { const on = b.dataset.t === CG.tab; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; b.classList.toggle('on', on); });
  cgBadge();
}
function cgTabSet(t) {
  CG.tab = ['all', 'unread', 'groups', 'calls'].indexOf(t) >= 0 ? t : 'all'; CG.arch = false;
  cgTabsDraw();
  if (CG.tab === 'calls') cgCalls(true);
  soList();
  const b = $('#chat .so-fl'); if (b) b.scrollTop = 0;
}
function cgKeep(c) {
  if (SO.q) return true;
  if (CG.arch) return !!c.archived_at;
  if (c.archived_at) return false;
  if (CG.tab === 'unread') return cvUn(c) > 0;
  if (CG.tab === 'groups') return c.k === 'group';
  return true;
}
const cgShowF = () => !!SO.q || (CG.tab === 'all' && !CG.arch);
function cgRowIc(c) {
  if (c.none) return '';
  return (+c.timer > 0 ? `<span class="so-ic cg-tm" title="${esc(auT('Disappearing messages are on'))}">${CG_ICO.clock}</span>` : '') + (+c.mentions > 0 && cvUn(c) ? `<span class="cg-at" title="${esc(auT('You were mentioned'))}" aria-hidden="true">@</span>` : '');
}
function cgLab(c) { return c.none ? '' : (+c.mentions > 0 && cvUn(c) ? ', ' + auT('You were mentioned') : '') + (c.archived_at ? ', ' + auT('Archived') : ''); }
function cgRowB(c) {
  return CG.rb.map(fn => { try { const s = fn({ kind: c.k, id: c.id }); return typeof s === 'string' && s ? `<span class="cg-rb" translate="no">${esc(Array.from(s).slice(0, 4).join(''))}</span>` : ''; } catch (e) { return ''; } }).join('');
}
function cgInvRow() {
  const n = CG.inv.length;
  return n ? `<button class="so-req cg-ivr" type="button" data-ch="cginv">${SO_ICO.grp}<span>${esc(auT(n === 1 ? '1 group invitation' : '{n} group invitations').replace('{n}', n))}</span></button>` : '';
}
function cgAskHtml() {
  if (!CG.open || auCoarse() || !window.Notification || Notification.permission !== 'default' || S.prefs.n_desk === true || cgAskOff()) return '';
  return `<div class="cg-nask" role="group" aria-label="${esc(auT('Desktop notifications'))}"><span class="cg-nai">${SO_ICO.bell}</span><p>${esc(auT('Get a notification on your computer when a message arrives while gameplay is in the background.'))}</p><div class="cg-naa"><button class="btn2" type="button" data-ch="cgnno">${esc(auT('Not now'))}</button><button class="btn2 pri" type="button" data-ch="cgnok">${esc(auT('Turn on'))}</button></div></div>`;
}
function cgWrap(h, C, F, q) {
  const el = $('#chat'), ss = el && el.querySelector('.cg-sslot'), tb = el && el.querySelector('.cg-tabs');
  if (ss) ss.hidden = !!q || CG.arch || CG.tab === 'calls';
  if (tb) tb.hidden = !!q || CG.arch;
  cgTabsDraw(el);
  if (q) {
    const M = cgFoundHtml();
    if (M && CG.found && CG.found.length && !C.length && !F.length) h = h.replace(/<div class="so-empty"><span>[^<]*<\/span><\/div>$/, '');
    return h + M;
  }
  if (CG.arch) return `<div class="cg-ah"><button class="x" type="button" data-ch="cgarchx" aria-label="${esc(auT('Back to chats'))}" title="${esc(auT('Back to chats'))}">${SO_ICO.back}</button><b>${esc(auT('Archived'))}</b></div><p class="so-ovp cg-an">${esc(auT('Archived chats stay here when new messages arrive. Unarchive a chat from its menu.'))}</p>` + (C.length ? C.map(soRowHtml).join('') : `<div class="so-empty">${CG_ICO.arch}<b>${esc(auT('No archived chats'))}</b><span>${esc(auT('Archive a chat from its menu to move it here.'))}</span></div>`);
  if (CG.tab === 'calls') return cgCallsHtml();
  const inv = cgInvRow();
  if (CG.tab === 'unread') {
    const tot = C.reduce((n, c) => n + cvUn(c), 0), ra = tot ? `<div class="so-ra"><span>${esc(auT('{n} unread').replace('{n}', tot > 99 ? '99+' : tot))}</span><button class="au-link" type="button" data-ch="readall">${SO_ICO.read}<span>${esc(auT('Mark all as read'))}</span></button></div>` : '';
    return inv + ra + (C.length ? C.map(soRowHtml).join('') : `<div class="so-empty">${SO_ICO.read}<b>${esc(auT('No unread chats'))}</b><span>${esc(auT('You are all caught up.'))}</span></div>`);
  }
  if (CG.tab === 'groups') return inv + (C.length ? C.map(soRowHtml).join('') : `<div class="so-empty">${SO_ICO.grp}<b>${esc(auT('No group chats yet'))}</b><span>${esc(auT('Make a group to chat with several friends at once.'))}</span><button class="btn2 pri" type="button" data-ch="gnew">${esc(auT('New group'))}</button></div>`);
  const A = DM.inbox.filter(c => c.archived_at && (c.k === 'group' || soFriend(c.id))), an = A.reduce((n, c) => n + (cvMuted(c) ? 0 : cvUn(c)), 0);
  const ar = A.length ? `<div class="so-fr cg-ar"><button class="so-fb" type="button" data-ch="cgarch" data-id="arch" aria-label="${esc(auT('Archived') + ', ' + auT(A.length === 1 ? '1 chat' : '{n} chats').replace('{n}', A.length) + (an ? ', ' + auT('{n} unread').replace('{n}', an) : ''))}"><span class="pic cg-pi">${CG_ICO.arch}</span><span class="so-ft"><span class="so-fn"><b>${esc(auT('Archived'))}</b></span><span class="so-fn2"><span class="so-pv">${esc(auT(A.length === 1 ? '1 chat' : '{n} chats').replace('{n}', A.length))}</span>${an ? `<em>${an > 9 ? '9+' : an}</em>` : ''}</span></span></button></div>` : '';
  const i = h.indexOf('<div class="so-sh">');
  return inv + cgAskHtml() + (i >= 0 ? h.slice(0, i) + ar + h.slice(i) : h + ar);
}
function cgFindLater() {
  clearTimeout(CG.ft);
  const v = () => (($('#chat .so-lv .so-sr input') || {}).value || '').trim(), t = v();
  if (t.length < 2 || DM.miss) { CG.found = null; CG.fq = ''; return; }
  CG.ft = setTimeout(async () => {
    let r = null;
    try { r = await adRpc('chat_search_all', { p_q: t }); } catch (e) { r = []; }
    if (v() !== t) return;
    CG.found = Array.isArray(r) ? r : []; CG.fq = t;
    soList();
  }, 350);
}
function cgHit(s, q) {
  s = String(s || '').replace(/\s+/g, ' ');
  const lo = soFold(s), ql = soFold(q), j = lo.indexOf(ql);
  if (j < 0 || !q) return esc(s.slice(0, 120));
  const a = Math.max(0, j - 24);
  return (a ? '…' : '') + esc(s.slice(a, j)) + '<mark>' + esc(s.slice(j, j + q.length)) + '</mark>' + esc(s.slice(j + q.length, j + q.length + 90));
}
function cgFoundHtml() {
  const t = (($('#chat .so-lv .so-sr input') || {}).value || '').trim();
  if (t.length < 2 || DM.miss) return '';
  if (CG.fq !== t || !CG.found) return `<div class="so-sh">${esc(auT('Messages'))}</div><i class="sk sk-row"></i>`;
  const L = CG.found.filter(x => x.k === 'group' ? !!cvRow('group', x.c) : !!soFriend(x.c) || !!cvRow('dm', x.c));
  if (!L.length) return `<div class="so-sh">${esc(auT('Messages'))}</div><p class="so-ovp cg-nm">${esc(auT('No messages match.'))}</p>`;
  const me = SB.user ? SB.user.id : '';
  return `<div class="so-sh">${esc(auT('Messages'))} — ${L.length}</div>` + L.map(x => {
    const cv = { k: x.k, id: x.c }, nm = cvTitle(cv), who = x.f === me ? auT('You') : x.k === 'group' ? soUName(x.f, x.c, x.fn) : '';
    return `<div class="so-fr cg-mr"><button class="so-fb" type="button" data-ch="cgmsg" data-id="m${+x.mid}" data-k="${esc(x.k)}" data-c="${esc(x.c)}" data-m="${+x.mid}" aria-label="${esc(nm + ', ' + (who ? who + ': ' : '') + String(x.b || '').slice(0, 120))}">${cvAv(cv)}<span class="so-ft"><span class="so-fn"><b translate="no">${esc(nm)}</b><time>${esc(soWhen(x.at))}</time></span><span class="so-fn2"><span class="so-pv" translate="no">${who ? esc(who) + ': ' : ''}${cgHit(x.b, t)}</span></span></span></button></div>`;
  }).join('');
}
async function cgCalls(seen) {
  if (!SB.user || DM.miss) { if (!CG.calls) CG.calls = []; return; }
  if (CG.cBusy) { if (seen) CG.cSeen = true; return; }
  CG.cBusy = true;
  try { const r = await adRpc('call_history', { p_before: null, p_limit: 60 }); CG.calls = r && Array.isArray(r.items) ? r.items : []; CG.missed = +(r && r.missed) || 0; }
  catch (e) { if (!CG.calls) CG.calls = []; }
  CG.cBusy = false;
  const el = $('#chat');
  if (seen || CG.cSeen || (CG.tab === 'calls' && el && !el.hidden && SO.v === 'list')) { CG.cSeen = false; cgCallsSeen(); }
  ntBadge(); soList();
}
async function cgCallsSeen() {
  if (!CG.missed) return;
  CG.missed = 0; ntBadge();
  try { await adRpc('call_history_seen'); } catch (e) {}
}
function cgCallsHtml() {
  if (!CG.calls) { cgCalls(); return '<i class="sk sk-row"></i>'.repeat(3); }
  if (!CG.calls.length) return `<div class="so-empty">${SO_ICO.phone}<b>${esc(auT('No calls yet'))}</b><span>${esc(auT('Voice and video calls with your friends and groups show up here.'))}</span></div>`;
  const ok = soCalls();
  return `<div class="so-sh">${esc(auT('Recent calls'))}</div>` + CG.calls.map((x, i) => {
    const g = x.kind === 'group', nm = x.name || (g ? auT('Group chat') : auT('A friend')), st = x.live ? auT('Ongoing') : x.missed ? '' : x.declined ? auT('Declined') : x.out ? auT('Outgoing') : auT('Incoming');
    const ty = x.video ? auT('Video call') : auT('Voice call'), du = x.secs ? cgDur(x.secs) : '', wh = soWhen(x.at), sub = (st ? st + ' · ' + ty : auT(x.video ? 'Missed video call' : 'Missed voice call')) + (du ? ' · ' + du : '') + (g && x.n > 1 ? ' · ' + auT('{n} people').replace('{n}', x.n) : '');
    const av = g ? `<span class="pic so-gav" style="--h:${+x.hue || 265}">${x.pic ? `<img data-path="${esc(x.pic)}" alt="">` : SO_ICO.grp}</span>` : `<span class="pic" style="--h:${soHue(x.conv)}">${soInit(nm)}</span>`;
    const can = ok && !x.live && (g ? !!cvRow('group', x.conv) : !!soFriend(x.conv)) && !blHas(x.conv);
    return `<div class="so-fr cg-cr${x.missed ? ' cg-miss' : ''}"><button class="so-fb" type="button" data-ch="cgcv" data-id="c${esc(x.id)}" data-i="${i}" aria-label="${esc([nm, sub, wh].join(', '))}">${av}<span class="so-ft"><span class="so-fn"><b translate="no">${esc(nm)}</b><time>${esc(wh)}</time></span><span class="so-fn2"><span class="so-pv cg-cs">${x.out ? CG_ICO.cout : CG_ICO.cin}<span>${esc(sub)}</span></span></span></span></button>${can ? `<button class="cg-cb" type="button" data-ch="cgcb" data-i="${i}" aria-label="${esc(auT('Call {u} again').replace('{u}', nm))}" title="${esc(auT('Call again'))}">${x.video ? SO_ICO.video : SO_ICO.phone}</button>` : ''}</div>`;
  }).join('');
}
async function cgArch(k, id, on) {
  const c = cvRow(k, id);
  try {
    await adRpc('chat_archive', { p_kind: k, p_id: id, p_on: !!on });
    if (c) { c.archived_at = on ? new Date().toISOString() : null; if (on) c.pinned_at = null; }
    if (on && cvIs(k, id)) dmBack();
    toast(auT(on ? 'Chat archived' : 'Chat unarchived'));
    DM.unread = cvSum(); ntBadge(); soList();
  } catch (e) { toast(cgErr(e)); }
}
async function cgClearAsk(k, id) {
  if (!await soAsk({ t: auT('Clear this chat?'), b: auT('The messages are removed for you only. The other people in the chat still have them.'), ok: auT('Clear chat'), danger: true })) return;
  try {
    await adRpc('chat_clear', { p_kind: k, p_id: id });
    if (cvIs(k, id)) { DM.msgs = []; DM.prev = null; DM.more = false; DM.nw = 0; DM.nwId = 0; await dmThread(true); }
    toast(auT('Chat cleared')); dmPoll();
  } catch (e) { toast(cgErr(e)); }
}
function cgMenuItems(k, id, c) {
  return [{ t: auT(c.archived_at ? 'Unarchive' : 'Archive'), i: CG_ICO.arch, fn: () => cgArch(k, id, !c.archived_at) }, { t: auT('Media, links and files'), i: SO_ICO.img, fn: () => cgMedia(k, id) }];
}
function cgMenuEnd(k, id, c) {
  const I = [];
  if (c) I.push({ t: auT('Clear chat'), i: CG_ICO.clear, danger: true, fn: () => cgClearAsk(k, id) });
  if (k === 'group') I.push({ t: auT('Report group'), i: SO_ICO.flag, danger: true, sub: SO_REP.map(([r, t]) => ({ t: auT(t), fn: () => cgRepGroup(id, r) })) });
  return I;
}
async function cgRepGroup(gid, r) {
  try { await adRpc('chat_group_report', { p_group: gid, p_reason: r, p_details: null }); toast(auT('Thanks. An admin will look at your report.')); track('friend', { act: 'report_group', r }); }
  catch (e) { toast(sbLimit(e) ? sbLimitText(e, 'too many reports') : cgErr(e, 'Could not send. Check your connection and try again.')); }
}
function cgHead(el, cv) {
  el = el || $('#chat'); cv = cv || DM.cv;
  if (!el || !cv) return;
  const s = el.querySelector('.so-hd .ch-s'), nb = el.querySelector('.so-hd .ch-n b'), c = cvRow(cv.k, cv.id), now = Date.now(), tm = !!(c && +c.timer > 0);
  if (!s) return;
  if (nb) { const x = nb.querySelector('.cg-tm'); if (tm && !x) nb.insertAdjacentHTML('beforeend', `<i class="so-ic cg-tm" title="${esc(auT('Disappearing messages are on'))}">${CG_ICO.clock}</i>`); if (!tm && x) x.remove(); }
  const f = el.querySelector('.ch-f');
  let ro = false;
  if (cv.k === 'dm') {
    const on = soOn(cv.id), fr = soFriend(cv.id);
    s.innerHTML = SO.ty[cv.id] > now ? `<span class="so-st on cg-ty">${esc(auT('typing…'))}</span>` : `<span class="so-st${on ? on.a ? ' aw' : ' on' : ''}">${esc(cgStatus(cv.id))}</span><span class="so-un">@${esc(fr ? fr.username || '' : c && c.username || '')}</span>`;
  } else {
    const G = DM.grp[cv.id], M = G ? G.members || [] : [], T = SO.gty[cv.id] || {}, L = Object.keys(T).filter(u => T[u] > now && !blHas(u)).map(u => soUName(u, cv.id)), me = SB.user && SB.user.id, P = G && G.presence || {};
    const o = M.filter(m => m.id !== me && (soOn(m.id) || (P[m.id] && P[m.id].o))).length, n = G ? M.length : c ? c.members : 0;
    s.innerHTML = L.length ? `<span class="so-un cg-ty">${esc(soTyText(L))}</span>` : `<span class="so-un">${esc(auT('{n} members').replace('{n}', n || 0))}${o ? ' · ' + esc(auT('{n} online').replace('{n}', o)) : ''}</span>`;
    ro = !!(G && G.role && G.can && G.can.send === false);
  }
  if (f) f.classList.toggle('cg-off', ro);
  const r = el.querySelector('.cg-ro');
  if (ro && !r && f) f.insertAdjacentHTML('afterend', `<div class="cg-ro" role="note">${CG_ICO.lock}<span>${esc(auT('Only admins can send messages to this group.'))}</span></div>`);
  if (!ro && r) r.remove();
}
function cgGsetSeen(gid, id) {
  if (!gid || !id || (CG.gs[gid] || 0) >= id) return;
  const first = CG.gs[gid] === undefined;
  CG.gs[gid] = id;
  if (!first) rtLater('cgg:' + gid, () => grpLoad(gid), 600);
}
Object.assign(DM.sys, {
  joined: (d, m) => d.via === 'link' ? soSysT(m, 'You joined with an invite link', '{u} joined with an invite link') : d.bn ? soSysT(m, 'You accepted the invitation from {b}', '{u} accepted the invitation from {b}', { b: d.bn }) : soSysT(m, 'You joined', '{u} joined'),
  gset: (d, m) => {
    if (m.conv && m.conv.kind === 'group') cgGsetSeen(m.conv.id, m.id);
    const P = [];
    if (d.send) P.push(auT(d.send === 'admins' ? 'only admins can send messages' : 'all members can send messages'));
    if (d.edit) P.push(auT(d.edit === 'admins' ? 'only admins can edit the group info' : 'all members can edit the group info'));
    if (d.add) P.push(auT(d.add === 'admins' ? 'only admins can add members' : 'all members can add members'));
    if (d.approve != null) P.push(auT(d.approve ? 'admins approve new members' : 'new members join without approval'));
    if (d.lapp != null) P.push(auT(d.lapp ? 'admins approve invite link requests' : 'invite links let people join straight away'));
    return soSysT(m, 'You changed the group settings: {s}', '{u} changed the group settings: {s}', { s: P.join('; ') });
  },
  descr: (d, m) => soSysT(m, d.on ? 'You changed the group description' : 'You removed the group description', d.on ? '{u} changed the group description' : '{u} removed the group description'),
  link_new: (d, m) => soSysT(m, 'You made an invite link', '{u} made an invite link'),
  link_off: (d, m) => d.staff ? auT('A moderator turned off an invite link') : soSysT(m, 'You turned off an invite link', '{u} turned off an invite link')
});
async function cgInvLoad() {
  if (!SB.user || DM.miss) return;
  let r;
  try { r = await adRpc('chat_invites'); } catch (e) { return; }
  const old = new Set(CG.inv.map(x => x.group + ':' + x.kind)), L = Array.isArray(r) ? r : [], had = CG.invOk;
  CG.inv = L; CG.invOk = true;
  if (had && S.prefs.n_msg !== false && !cgDnd()) L.filter(x => x.kind === 'invite' && !old.has(x.group + ':invite') && !(x.by && blHas(x.by))).forEach(x => ntPush({ k: 'cgi', from: 'g:' + x.group, t: auT('{u} invited you to a group').replace('{u}', x.bn || auT('Someone')), b: x.name || '', a: { type: 'cginv' } }));
  soList(); cgInvDraw();
}
function cgInv() { soOv(auT('Group invitations'), '<i class="sk sk-row"></i>', { cls: 'cg-ovv' }); cgInvDraw(); cgInvLoad(); }
function cgGav(x) { return `<span class="pic so-gav" style="--h:${+x.hue || 265}">${x.pic ? `<img data-path="${esc(x.pic)}" alt="">` : SO_ICO.grp}</span>`; }
function cgInvDraw() {
  const ov = $('#chat .cg-ovv');
  if (!ov) return;
  const b = ov.querySelector('.so-ovb'), ae = document.activeElement, fk = ae && ov.contains(ae) && ae.dataset.ch ? ae.dataset.ch + '|' + (ae.dataset.g || '') : '';
  b.innerHTML = `<p class="so-ovp">${esc(auT('Only join groups of people you know. You can leave a group at any time.'))}</p>` + (CG.inv.length ? CG.inv.map(x => {
    const nm = x.name || auT('Group chat'), g = esc(x.group);
    const sub = x.kind === 'invite' ? auT('{u} invited you · {n} members').replace('{u}', x.bn || auT('Someone')).replace('{n}', x.members || 0) : auT('You asked to join · waiting for an admin');
    const act = x.kind === 'invite' ? `<button class="btn2 pri" type="button" data-ch="cgiy" data-g="${g}">${esc(auT('Join'))}</button><button class="btn2" type="button" data-ch="cgin" data-g="${g}">${esc(auT('Decline'))}</button><button class="btn2" type="button" data-ch="cginb" data-g="${g}">${esc(auT('Decline and do not ask again'))}</button>` : `<button class="btn2" type="button" data-ch="cgin" data-g="${g}">${esc(auT('Cancel request'))}</button>`;
    return `<div class="cg-iv"><div class="cg-ivh">${cgGav(x)}<span class="so-ft"><b translate="no">${esc(nm)}</b><small>${esc(sub)}</small></span></div><div class="cg-iva">${act}</div></div>`;
  }).join('') : `<div class="so-empty">${SO_ICO.grp}<b>${esc(auT('No invitations'))}</b><span>${esc(auT('When someone asks you to join a group, it shows up here.'))}</span></div>`);
  b.querySelectorAll('img[data-path]:not([src])').forEach(dmImg);
  if (fk) { const [k, g] = fk.split('|'), x = b.querySelector(`[data-ch="${CSS.escape(k)}"][data-g="${CSS.escape(g)}"]`) || b.querySelector('[data-ch]'); if (x) x.focus({ preventScroll: true }); else ov.querySelector('[data-ch="ovx"]').focus({ preventScroll: true }); }
}
async function cgInvAns(gid, yes, blk, b) {
  if (b) b.disabled = true;
  let r;
  try { r = await adRpc('chat_invite_answer', { p_group: gid, p_yes: !!yes, p_block: !!blk }); }
  catch (e) { if (b) b.disabled = false; toast(cgErr(e)); return; }
  CG.inv = CG.inv.filter(x => x.group !== gid);
  toast(auT(r === 'joined' ? 'You joined the group.' : r === 'waiting' ? 'An admin will check your request.' : r === 'cancelled' ? 'Request cancelled.' : r === 'declined' ? 'Invitation declined.' : 'This invitation is no longer valid.'));
  cgInvDraw(); soList();
  await dmPoll(); cgInvLoad();
  if (r === 'joined') { soOvX(true); cvOpen({ k: 'group', id: gid }); }
  const j = $('#chat .cg-ovj'); if (j && j.dataset.t) cgJoin(j.dataset.t, true);
}
async function cgCgi(p) {
  cgInvLoad();
  const g = p && p.k === 'group' && typeof p.i === 'string' ? p.i : null;
  if (g && (cvIs('group', g) || $('#chat .so-ov[data-gi="' + g + '"]'))) grpLoad(g);
}
function cgInfo(ov, G, gid) {
  const b = ov.querySelector('.so-ovb'), me = SB.user ? SB.user.id : '', can = G.can || { edit: true, add: 'add', send: true }, inG = !!G.role, staff = adIsAdmin(), adm = !!can.admin;
  const gh = b.querySelector('.so-gh'), gia = b.querySelector('.so-gia'), sh = b.querySelector('.so-gh ~ .so-sh'), ml = b.querySelector('.so-ml'), gd = b.querySelector('.so-gid');
  if (!can.edit) {
    b.querySelectorAll('[data-ch="gren"],[data-ch="gipicx"]').forEach(x => x.remove());
    const p = b.querySelector('[data-ch="gpic"]'); if (p) { p.disabled = true; const i = p.querySelector('.so-gic'); if (i) i.remove(); }
  }
  if (can.add === 'no') { const a = b.querySelector('[data-ch="giadd"]'); if (a) a.remove(); }
  const sm = gh && gh.querySelector(':scope > small');
  if (sm && G.created_at) sm.insertAdjacentHTML('afterend', `<small class="cg-crd">${esc((G.created_by === me ? auT('Created by you on {d}') : auT('Created by {u} on {d}').replace('{u}', G.creator || auT('a player'))).replace('{d}', cgDate(G.created_at)))}</small>`);
  const ed = inG && can.edit, ds = CG.dEd === gid && ed ? `<div class="cg-de"><textarea class="cg-dta" maxlength="500" rows="4" aria-label="${esc(auT('Group description'))}" placeholder="${esc(auT('What is this group about?'))}">${esc(G.descr || '')}</textarea><div class="cg-dea"><small class="cg-dn" aria-live="polite">${(G.descr || '').length}/500</small><button class="btn2" type="button" data-ch="cgdx" data-g="${esc(gid)}">${esc(auT('Cancel'))}</button><button class="btn2 pri" type="button" data-ch="cgds" data-g="${esc(gid)}">${esc(auT('Save'))}</button></div></div>`
    : G.descr ? `<div class="cg-d"><p translate="no">${esc(G.descr)}</p><div class="cg-dm">${G.descr_name ? `<small>${esc(auT('Written by {u}').replace('{u}', G.descr_by === me ? auT('You') : G.descr_name))}${G.descr_at ? ' · ' + esc(soWhen(G.descr_at)) : ''}</small>` : ''}${ed ? `<button class="au-link" type="button" data-ch="cgde" data-g="${esc(gid)}">${esc(auT('Edit description'))}</button>` : ''}</div></div>`
    : ed ? `<button class="cg-row cg-dadd" type="button" data-ch="cgde" data-g="${esc(gid)}">${CG_ICO.text}<span>${esc(auT('Add a group description'))}</span></button>` : '';
  (gia || gh).insertAdjacentHTML('afterend', ds);
  const row = (k, i, t, n, x) => `<button class="cg-row" type="button" data-ch="${k}"${x || ''}>${i}<span>${esc(t)}</span>${n != null && n !== '' ? `<em>${esc(String(n))}</em>` : ''}${SO_ICO.chev}</button>`;
  const mc = CG.mc[gid];
  let R = inG || staff ? row('cgmedia', SO_ICO.img, auT('Media, links and files'), mc ? mc.n : '', ` data-k="group" data-i="${esc(gid)}"`) : '';
  CG.ii.forEach((fn, j) => { try { const x = fn({ kind: 'group', id: gid }); if (x && x.t) R += row('cgii', x.i || SO_ICO.info, String(x.t), x.n, ` data-n="${j}" data-k="group" data-i="${esc(gid)}"`); } catch (e) {} });
  if (adm) R += row('cgset', CG_ICO.gear, auT('Group settings'), '', ` data-g="${esc(gid)}"`) + row('cglinks', SO_ICO.link, auT('Invite links'), G.links || '', ` data-g="${esc(gid)}" data-gpf="invitelinks"`);
  if (R) (sh || ml).insertAdjacentHTML('beforebegin', `<div class="cg-rows">${R}</div>`);
  const P = Array.isArray(G.pending) ? G.pending : [];
  if (P.length) {
    const pr = x => {
      const sub = x.kind === 'request' ? (x.by ? auT('Added by {u}, needs an admin').replace('{u}', x.by === me ? auT('You') : x.bn || '?') : auT('Asked to join with an invite link')) : auT('Invited by {u}, has not answered yet').replace('{u}', x.by === me ? auT('You') : x.bn || '?');
      const a = x.kind === 'request' ? (adm ? `<button class="btn2 pri" type="button" data-ch="cgra" data-g="${esc(gid)}" data-u="${esc(x.id)}">${esc(auT('Let in'))}</button><button class="btn2" type="button" data-ch="cgrr" data-g="${esc(gid)}" data-u="${esc(x.id)}">${esc(auT('Refuse'))}</button>` : '') : adm || x.by === me ? `<button class="btn2" type="button" data-ch="cgrc" data-g="${esc(gid)}" data-u="${esc(x.id)}">${esc(auT('Cancel invitation'))}</button>` : '';
      return `<div class="cg-pr"><span class="pic" style="--h:${soHue(x.id)}">${soInit(x.n)}</span><span class="so-ft"><b translate="no">${esc(x.n || '?')}</b><small translate="no">${x.u ? '@' + esc(x.u) + ' · ' : ''}${esc(sub)}</small></span><span class="cg-pra">${a}</span></div>`;
    };
    (sh || ml).insertAdjacentHTML('beforebegin', `<div class="so-sh">${esc(auT('Waiting to join'))} — ${P.length}</div><div class="cg-pl">${P.map(pr).join('')}</div>`);
  }
  const Pz = G.presence || {};
  b.querySelectorAll('.so-mr[data-u]').forEach(r => {
    const u = r.dataset.u, p = Pz[u], pic = r.querySelector('.pic'), sm2 = r.querySelector('small');
    if (pic && !pic.querySelector('.fr-dot') && p && p.o) pic.insertAdjacentHTML('beforeend', '<i class="fr-dot on"></i>');
    if (sm2 && u !== me && !soOn(u) && !(p && p.o) && p && p.s) sm2.insertAdjacentHTML('beforeend', ' · ' + esc(cgSeen(p.s)));
  });
  if ((G.members || []).length > 6 && ml) {
    ml.insertAdjacentHTML('beforebegin', `<label class="so-sr cg-msr">${SO_ICO.find}<input type="search" class="cg-mq" placeholder="${esc(auT('Search members'))}" aria-label="${esc(auT('Search members'))}" autocomplete="off" maxlength="40"></label>`);
    const q = b.querySelector('.cg-mq'), run = () => { const v = soFold(q.value.trim().replace(/^@/, '')); CG.mq[gid] = q.value; ml.querySelectorAll('.so-mr').forEach(r => { r.hidden = !!v && !soFold(r.textContent).includes(v); }); };
    q.value = CG.mq[gid] || ''; q.addEventListener('input', run); run();
  }
  if (gd) {
    const ab = (k, i, t, x) => `<button class="so-gib" type="button" data-ch="${k}"${x || ''}>${i}<span>${esc(t)}</span></button>`;
    const lv = gd.querySelector('[data-ch="gileave"]'), h = (inG ? ab('cgclr', CG_ICO.clear, auT('Clear chat'), ` data-dng="1" data-k="group" data-i="${esc(gid)}"`) : '') + (inG ? ab('cgrep', SO_ICO.flag, auT('Report group'), ` data-dng="1" data-g="${esc(gid)}" aria-haspopup="menu"`) : '');
    if (lv) lv.insertAdjacentHTML('beforebegin', h); else gd.insertAdjacentHTML('beforeend', h);
  }
  const ta = b.querySelector('.cg-dta');
  if (ta) {
    const n = b.querySelector('.cg-dn');
    ta.addEventListener('input', () => { n.textContent = ta.value.length + '/500'; });
    ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); cgDescSave(gid); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); CG.dEd = null; grpInfoDraw(gid); } });
    setTimeout(() => { if (ta.isConnected) { ta.focus({ preventScroll: true }); ta.setSelectionRange(ta.value.length, ta.value.length); } }, 0);
  }
  if ((inG || staff) && (!mc || Date.now() - mc.at > 60000)) cgMediaCount('group', gid);
}
async function cgMediaCount(k, id) {
  CG.mc[id] = Object.assign(CG.mc[id] || { n: '' }, { at: Date.now() });
  try {
    const r = await adRpc('chat_media', { p_kind: k, p_id: id, p_type: 'pic', p_before: null }), c = r && r.counts || {};
    CG.mc[id] = { n: (+c.pic || 0) + (+c.file || 0) + (+c.link || 0) + (+c.voice || 0), at: Date.now() };
    const e = $('#chat .so-ov [data-ch="cgmedia"][data-i="' + id + '"]');
    if (e) { let em = e.querySelector('em'); if (!em) { e.querySelector('span').insertAdjacentHTML('afterend', '<em></em>'); em = e.querySelector('em'); } em.textContent = String(CG.mc[id].n); }
  } catch (e) {}
}
async function cgDescSave(gid) {
  const ta = $('#chat .cg-dta'), b = $('#chat [data-ch="cgds"]');
  if (!ta) return;
  const v = ta.value.replace(/\s+$/, '');
  if (b) b.disabled = true;
  try { await adRpc('chat_group_descr', { p_group: gid, p_text: v.trim() ? v : null }); CG.dEd = null; await grpLoad(gid); if (cvIs('group', gid)) dmThread(); }
  catch (e) { if (b) b.disabled = false; const n = $('#chat .so-ginote'); if (n) n.textContent = cgErr(e); else toast(cgErr(e)); }
}
function cgBackTo(ov, gid) { const x = ov.querySelector('[data-ch="ovx"]'); if (x) { x.dataset.ch = 'cgback'; x.dataset.g = gid; } }
function cgSet(gid) {
  const G = DM.grp[gid];
  if (!G) return;
  const s = G.settings || {}, can = G.can || {}, g = esc(gid);
  const sel = (k, v, t, d) => `<div class="cg-sr"><div><b>${esc(auT(t))}</b><small>${esc(auT(d))}</small></div><select class="cg-sel" data-cgg="${k}" aria-label="${esc(auT(t))}"><option value="all"${v !== 'admins' ? ' selected' : ''}>${esc(auT('All members'))}</option><option value="admins"${v === 'admins' ? ' selected' : ''}>${esc(auT('Only admins'))}</option></select></div>`;
  const sw = (k, v, t, d, dis) => `<div class="cg-sr"><div><b>${esc(auT(t))}</b><small>${esc(auT(d))}</small></div><button class="sw${v ? ' on' : ''}${dis ? ' dis' : ''}" type="button" role="switch" aria-checked="${!!v}" data-ch="cgsw" data-k="${k}" data-g="${g}" aria-label="${esc(auT(t))}"${dis ? ` aria-disabled="true" title="${esc(auT('Only the person who made the group can turn this off.'))}"` : ''}></button></div>`;
  const ov = soOv(auT('Group settings'), `<p class="so-ovp">${esc(auT('Only group admins can change these settings.'))}</p>` + sel('send', s.send, 'Send messages', 'Who can write in this group.') + sel('edit', s.edit, 'Edit group info', 'Who can change the name, the picture and the description.') + sel('add', s.add, 'Add members', 'Who can add friends to this group.') + sw('approve', s.approve, 'Approve new members', 'When a member adds someone, an admin has to let them in first.') + sw('lapp', s.lapp !== false, 'Approve invite link requests', 'People who open an invite link wait until an admin lets them in. Only the person who made the group can turn this off.', s.lapp !== false && !can.lapp) + '<span class="note cg-sn" role="status"></span>', { cls: 'cg-ovs' });
  ov.dataset.cg = gid;
  cgBackTo(ov, gid);
  ov.querySelectorAll('select[data-cgg]').forEach(x => x.addEventListener('change', () => cgSetSave(gid, { ['p_' + x.dataset.cgg]: x.value })));
}
async function cgSetSave(gid, a) {
  const n = $('#chat .cg-sn');
  if (n) n.textContent = '';
  try {
    const r = await adRpc('chat_group_settings', Object.assign({ p_group: gid }, a));
    if (DM.grp[gid] && r) DM.grp[gid].settings = r;
    if (n) { n.textContent = auT('Saved'); n.className = 'note cg-sn ok'; }
    await grpLoad(gid);
  } catch (e) { if (n) { n.textContent = cgErr(e); n.className = 'note cg-sn bad'; } }
  const ov = $('#chat .cg-ovs');
  if (ov && ov.dataset.cg === gid) { const G = DM.grp[gid], s = G && G.settings || {}; ov.querySelectorAll('select[data-cgg]').forEach(x => { x.value = s[x.dataset.cgg] === 'admins' ? 'admins' : 'all'; }); ov.querySelectorAll('.sw[data-k]').forEach(x => { const on = x.dataset.k === 'lapp' ? s.lapp !== false : !!s[x.dataset.k]; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); const dis = x.dataset.k === 'lapp' && on && !(G.can && G.can.lapp); x.classList.toggle('dis', dis); if (dis) x.setAttribute('aria-disabled', 'true'); else x.removeAttribute('aria-disabled'); }); }
}
async function cgLinks(gid) {
  const ov = soOv(auT('Invite links'), '<i class="sk sk-row"></i><i class="sk sk-row"></i>', { cls: 'cg-ovl' });
  ov.dataset.cg = gid;
  cgBackTo(ov, gid);
  let L;
  try { L = await adRpc('chat_links', { p_group: gid }); }
  catch (e) { if (ov.isConnected) ov.querySelector('.so-ovb').innerHTML = `<div class="so-empty"><span>${esc(cgErr(e))}</span></div>`; return; }
  if (ov.isConnected) cgLinksDraw(ov, gid, Array.isArray(L) ? L : []);
}
function cgLinksDraw(ov, gid, L) {
  const G = DM.grp[gid] || {}, s = G.settings || {}, g = esc(gid), now = Date.now(), ae = document.activeElement, fk = ae && ov.contains(ae) && ae.dataset.ch ? ae.dataset.ch + '|' + (ae.dataset.l || '') : '';
  const opt = (v, t, on) => `<option value="${v}"${on ? ' selected' : ''}>${esc(auT(t))}</option>`;
  const mk = `<p class="so-ovp">${esc(auT('Anyone signed in who has a link can open it. Only send it to people you know.'))} ${esc(auT(s.lapp !== false ? 'An admin has to let each person in.' : 'People join straight away, without an admin.'))}</p><div class="cg-lkf"><label><small>${esc(auT('Expires after'))}</small><select class="cg-sel cg-ld" aria-label="${esc(auT('Expires after'))}">${opt(1, '1 day')}${opt(7, '7 days', true)}${opt(30, '30 days')}</select></label><label><small>${esc(auT('Can be used'))}</small><select class="cg-sel cg-lm" aria-label="${esc(auT('Can be used'))}">${opt(1, 'Once')}${opt(5, '5 times')}${opt(10, '10 times', true)}${opt(30, '30 times')}</select></label><button class="btn2 pri" type="button" data-ch="cglnew" data-g="${g}">${SO_ICO.link}<span>${esc(auT('Create link'))}</span></button></div><span class="note cg-ln" role="status"></span>`;
  const row = l => {
    const exp = Date.parse(l.expires_at) <= now, st = l.revoked_at ? auT('Turned off by {u}').replace('{u}', l.rn || '?') : exp ? auT('Expired') : !l.live ? auT('Used up') : auT('Expires on {d}').replace('{d}', cgDate(l.expires_at));
    const J = (l.joins || []).map(j => `<li><b translate="no">${esc(j.n || '?')}</b> <small>${esc(auT(j.state === 'joined' ? 'joined' : j.state === 'asked' ? 'asked to join' : 'was refused'))} · ${esc(soWhen(j.at))}</small></li>`).join('');
    return `<div class="cg-lr${l.live ? '' : ' off'}">${l.token ? `<div class="cg-lu"><input type="text" readonly value="${esc(cgLinkUrl(l.token))}" aria-label="${esc(auT('Invite link'))}" translate="no"><button class="btn2" type="button" data-ch="cglcp" data-t="${esc(l.token)}" data-l="${esc(l.id)}">${SO_ICO.copy}<span>${esc(auT('Copy'))}</span></button></div>` : ''}<small>${esc(auT('Made by {u}').replace('{u}', l.bn || '?'))} · ${esc(st)} · ${esc(auT('Used {n} of {m} times').replace('{n}', l.uses || 0).replace('{m}', l.max || 0))}</small>${J ? `<ul class="cg-lj" aria-label="${esc(auT('People who used this link'))}">${J}</ul>` : ''}${!l.revoked_at && !exp ? `<button class="btn2 cg-lrv" type="button" data-ch="cglrv" data-l="${esc(l.id)}" data-g="${g}">${esc(auT('Turn off link'))}</button>` : ''}</div>`;
  };
  ov.querySelector('.so-ovb').innerHTML = mk + (L.length ? `<div class="so-sh">${esc(auT('Links'))} — ${L.length}</div>` + L.map(row).join('') : `<div class="so-empty">${SO_ICO.link}<span>${esc(auT('No invite links yet.'))}</span></div>`);
  if (fk) { const [k, l] = fk.split('|'), x = ov.querySelector(`[data-ch="${CSS.escape(k)}"]${l ? `[data-l="${CSS.escape(l)}"]` : ''}`) || ov.querySelector('[data-ch="cglnew"]'); if (x) x.focus({ preventScroll: true }); }
}
async function cgLinkNew(gid, b) {
  const ov = $('#chat .cg-ovl'), n = ov && ov.querySelector('.cg-ln');
  if (!ov) return;
  b.disabled = true;
  try {
    const r = await adRpc('chat_link_create', { p_group: gid, p_days: +ov.querySelector('.cg-ld').value, p_max: +ov.querySelector('.cg-lm').value });
    track('dm', { act: 'link' });
    const L = await adRpc('chat_links', { p_group: gid });
    grpLoad(gid);
    if (!ov.isConnected) return;
    cgLinksDraw(ov, gid, Array.isArray(L) ? L : []);
    const n2 = ov.querySelector('.cg-ln'); if (n2) { n2.textContent = auT('Link ready. Copy it and send it to people you know.'); n2.className = 'note cg-ln ok'; }
    const c = r && r.id && ov.querySelector(`[data-ch="cglcp"][data-l="${CSS.escape(r.id)}"]`); if (c) c.focus({ preventScroll: true });
  } catch (e) { b.disabled = false; if (n) { n.textContent = cgErr(e); n.className = 'note cg-ln bad'; } }
}
async function cgLinkOff(id, gid, b) {
  if (!await soAsk({ t: auT('Turn off this invite link?'), b: auT('Nobody will be able to join with it any more. People who already joined stay in the group.'), ok: auT('Turn off link'), danger: true })) return;
  if (b) b.disabled = true;
  try { await adRpc('chat_link_revoke', { p_link: id }); toast(auT('The invite link is off.')); grpLoad(gid); if (cvIs('group', gid)) dmThread(); if ($('#chat .cg-ovl')) cgLinks(gid); }
  catch (e) { if (b) b.disabled = false; toast(cgErr(e)); }
}
async function cgReq(gid, uid, yes, b) {
  if (b) b.disabled = true;
  let r;
  try { r = await adRpc('chat_request_answer', { p_group: gid, p_user: uid, p_yes: !!yes }); }
  catch (e) { if (b) b.disabled = false; toast(cgErr(e)); return; }
  toast(auT(r === 'joined' ? 'They are in the group now.' : r === 'invited' ? 'They got an invitation. They join when they accept it.' : r === 'refused' ? 'Request refused.' : r === 'cancelled' ? 'Invitation cancelled.' : 'This request is no longer there.'));
  await grpLoad(gid);
  if (cvIs('group', gid)) dmThread();
}
function cgGrpAdded(gid, ids, n) {
  const G = DM.grp[gid], can = G && G.can && G.can.add;
  if (can === 'request') { toast(auT('Your request was sent to the group admins.')); return; }
  const w = ids.length - (+n || 0);
  if (w > 0) toast(auT(w === 1 ? '1 person gets an invitation first, because they only accept groups they agree to.' : '{n} people get an invitation first, because they only accept groups they agree to.').replace('{n}', w));
}
async function cgMedia(k, id, ty) {
  const ov = soOv(auT('Media, links and files'), `<div class="cg-tabs cg-mt" role="tablist" aria-label="${esc(auT('Media, links and files'))}"></div><div class="cg-mb"><i class="sk sk-row"></i><i class="sk sk-row"></i></div>`, { cls: 'cg-ovm' });
  ov.dataset.k = k === 'group' ? 'group' : 'dm'; ov.dataset.i = id; ov.dataset.t = ty || 'pic';
  CG.mI = []; CG.mC = {};
  cgMediaTabs(ov);
  const t = ov.querySelector('.cg-mt');
  t.addEventListener('keydown', e => {
    const L = [...t.querySelectorAll('.cg-tab')], i = L.indexOf(document.activeElement);
    const n = e.key === 'ArrowRight' ? (i + 1) % L.length : e.key === 'ArrowLeft' ? (i - 1 + L.length) % L.length : -1;
    if (i < 0 || n < 0) return;
    e.preventDefault(); cgMediaTab(ov, L[n].dataset.t); const b = t.querySelector('[data-t="' + L[n].dataset.t + '"]'); if (b) b.focus();
  });
  await cgMediaLoad(ov, false);
}
function cgMediaTabs(ov) {
  const T = [['pic', 'Pictures'], ['file', 'Files'], ['link', 'Links'], ['voice', 'Voice']], C = CG.mC || {}, cur = ov.dataset.t;
  ov.querySelector('.cg-mt').innerHTML = T.map(([k, t]) => `<button class="cg-tab${k === cur ? ' on' : ''}" type="button" role="tab" data-ch="cgmt" data-t="${k}" aria-selected="${k === cur}" tabindex="${k === cur ? 0 : -1}"><span>${esc(auT(t))}</span>${C[k] != null ? `<small>${+C[k] || 0}</small>` : ''}</button>`).join('');
}
function cgMediaTab(ov, t) {
  if (ov.dataset.t === t) return;
  ov.dataset.t = t; CG.mI = [];
  cgMediaTabs(ov);
  ov.querySelector('.cg-mb').innerHTML = '<i class="sk sk-row"></i><i class="sk sk-row"></i>';
  cgMediaLoad(ov, false);
}
async function cgMediaLoad(ov, more) {
  const k = ov.dataset.k, id = ov.dataset.i, ty = ov.dataset.t, I = more ? CG.mI : [];
  let r;
  try { r = await adRpc('chat_media', { p_kind: k, p_id: id, p_type: ty, p_before: more && I.length ? I[I.length - 1].id : null }); }
  catch (e) { if (ov.isConnected && ov.dataset.t === ty) ov.querySelector('.cg-mb').innerHTML = `<div class="so-empty"><span>${esc(cgErr(e, 'Could not load. Check your connection and try again.'))}</span></div>`; return; }
  if (!ov.isConnected || ov.dataset.t !== ty) return;
  const got = r && Array.isArray(r.items) ? r.items : [], L = I.concat(got);
  CG.mI = L; CG.mC = r && r.counts || {};
  cgMediaTabs(ov);
  const box = ov.querySelector('.cg-mb'), me = SB.user ? SB.user.id : '', who = x => x.from === me ? auT('You') : x.n || '?', when = x => soWhen(x.at);
  const E = { pic: 'No pictures yet.', file: 'No files yet.', link: 'No links yet.', voice: 'No voice messages yet.' };
  let h;
  if (!L.length) h = `<div class="so-empty">${ty === 'pic' ? SO_ICO.img : ty === 'file' ? CG_ICO.file : ty === 'link' ? SO_ICO.link : CG_ICO.mic}<span>${esc(auT(E[ty]))}</span></div>`;
  else if (ty === 'pic') h = `<div class="cg-mg">${L.map(x => `<button class="cg-mp" type="button" data-ch="cgmj" data-m="${+x.id}" aria-label="${esc(auT('Picture from {u}, {d}').replace('{u}', who(x)).replace('{d}', when(x)))}"><img data-path="${esc(x.meta && x.meta.path || '')}" alt="" loading="lazy"></button>`).join('')}</div>`;
  else h = L.map(x => {
    const m = x.meta || {};
    let ic, t, s;
    if (ty === 'file') { ic = CG_ICO.file; t = m.name || x.body || auT('File'); s = (m.size ? fxSize(m.size) + ' · ' : '') + who(x) + ' · ' + when(x); }
    else if (ty === 'link') { const u = (String(x.body || '').match(/\bhttps?:\/\/[^\s<>"'`]+/i) || [''])[0]; let host = ''; try { host = new URL(u).hostname; } catch (e) {} ic = SO_ICO.link; t = host || u; s = who(x) + ' · ' + when(x) + ' · ' + String(x.body || '').replace(/\s+/g, ' ').slice(0, 90); }
    else { ic = CG_ICO.mic; t = auT('Voice message') + (+m.secs ? ' · ' + cgDur(m.secs) : ''); s = who(x) + ' · ' + when(x); }
    return `<button class="cg-mf" type="button" data-ch="cgmj" data-m="${+x.id}">${ic}<span class="so-ft"><b translate="no">${esc(t)}</b><small translate="no">${esc(s)}</small></span></button>`;
  }).join('');
  box.innerHTML = h + (got.length >= 60 ? `<button class="btn2 cg-mm" type="button" data-ch="cgmm">${esc(auT('Show more'))}</button>` : '');
  box.querySelectorAll('img[data-path]:not([src])').forEach(dmImg);
}
async function cgMediaJump(ov, mid) {
  const k = ov.dataset.k, id = ov.dataset.i;
  soOvX(true);
  if (!cvIs(k, id)) await cvOpen({ k, id });
  if (cvIs(k, id)) dmJump(mid);
}
async function cgProfile(uid, ov) {
  const pf = ov && ov.querySelector('.so-pf');
  if (!pf) return;
  const me = SB.user ? SB.user.id : '', pic = pf.querySelector(':scope > .pic'), a = pf.querySelector('.so-pfa');
  if (pic) pic.classList.add('cg-pav');
  const st = pf.querySelector(':scope > em') || pf.querySelector(':scope > span') || pf.querySelector(':scope > b');
  if (st) st.insertAdjacentHTML('afterend', '<small class="cg-pls" hidden></small><div class="cg-pslot"></div>');
  if (a) a.insertAdjacentHTML('afterend', '<div class="cg-pshow"></div><div class="cg-pmore"></div>');
  const fire = () => CG.pf.slice().forEach(fn => { try { fn(uid, pf); } catch (e) {} });
  fire();
  if (uid === me || DM.miss) return;
  let r;
  try { r = await adRpc('chat_profile', { p_uid: uid }); } catch (e) { return; }
  if (!pf.isConnected || !r) return;
  const ls = pf.querySelector('.cg-pls');
  if (ls) { const t = soOn(uid) ? '' : r.online ? auT('Online') : r.seen ? cgSeen(r.seen) : ''; ls.textContent = t; ls.hidden = !t || (!!soFriend(uid) && !!r.online); }
  const nm = soUName(uid, null, r.name), more = pf.querySelector('.cg-pmore'), row = (k, i, t, n, x) => `<button class="cg-row" type="button" data-ch="${k}"${x || ''}>${i}<span>${esc(t)}</span>${n != null && n !== '' ? `<em>${esc(String(n))}</em>` : ''}${SO_ICO.chev}</button>`;
  let h = '';
  if (r.media > 0 || cvRow('dm', uid)) h += row('cgmedia', SO_ICO.img, auT('Media, links and files'), r.media || 0, ` data-k="dm" data-i="${esc(uid)}"`);
  CG.ii.forEach((fn, j) => { try { const x = fn({ kind: 'dm', id: uid }); if (x && x.t) h += row('cgii', x.i || SO_ICO.info, String(x.t), x.n, ` data-n="${j}" data-k="dm" data-i="${esc(uid)}"`); } catch (e) {} });
  const G = Array.isArray(r.groups) ? r.groups : [];
  if (G.length) h += `<div class="so-sh">${esc(auT('Groups in common'))} — ${G.length}</div>` + G.map(g => `<button class="so-gr cg-pg" type="button" data-ch="cgog" data-g="${esc(g.id)}">${cgGav(g)}<span class="so-ft"><b translate="no">${esc(g.name || auT('Group chat'))}</b><small>${esc(auT('{n} members').replace('{n}', g.members || 0))}</small></span></button>`).join('');
  const c = cvRow('dm', uid), mu = !!(r.muted_until || cvMuted(c)), ab = (k, i, t, x) => `<button class="btn2" type="button" data-ch="${k}" data-u="${esc(uid)}"${x || ''}>${i}<span>${esc(t)}</span></button>`;
  h += `<div class="so-pfa cg-pfa">${c ? ab('cgpm', mu ? SO_ICO.bell : SO_ICO.mute, auT(mu ? 'Unmute' : 'Mute'), mu ? '' : ' aria-haspopup="menu"') : ''}${r.blocked ? ab('cgpub', SO_ICO.ban, auT('Unblock')) : ab('cgpb', SO_ICO.ban, auT('Block'), ' data-dng="1"')}${ab('cgpr', SO_ICO.flag, auT('Report'), ' data-dng="1" aria-haspopup="menu"')}</div>`;
  more.innerHTML = h;
  more.querySelectorAll('img[data-path]:not([src])').forEach(dmImg);
  more.dataset.n = nm;
  fire();
}
function cgPrivSync() {
  const card = $('#cgPriv');
  if (!card) return;
  card.hidden = !SB.user;
  card.querySelectorAll('select[data-cgp]').forEach(s => { const M = CG_PV[s.dataset.cgp] || {}; s.value = M[cgPriv[s.dataset.cgp]] || s.options[0].value; s.disabled = !cgPriv.ok; });
  if (typeof ddSync === 'function') ddSync();
  card.querySelectorAll('button.sw[data-cgp]').forEach(b => { const on = cgPriv[b.dataset.cgp] !== false; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); b.classList.toggle('dis', !cgPriv.ok); });
  const n = card.querySelector('.cg-bln'); if (n) n.textContent = BL.list ? auT('Blocked now: {n}').replace('{n}', BL.list.length) : '';
  const l = card.querySelector('.cg-bll'); if (l && !l.hidden) cgBlockedDraw();
}
async function cgPrivLoad() {
  if (!SB.user || DM.miss) return;
  try { const r = await adRpc('chat_privacy_get'); if (r) Object.assign(cgPriv, r, { ok: true }); } catch (e) {}
  cgPrivSync();
}
async function cgPrivSet(a) {
  if (!SB.user || !cgPriv.ok) return;
  try { const r = await adRpc('chat_privacy_set', a); if (r) Object.assign(cgPriv, r); if (typeof seSaved === 'function') seSaved(); track('setting', { k: Object.keys(a)[0], v: String(Object.values(a)[0]) }); }
  catch (e) { toast(cgErr(e)); }
  cgPrivSync();
}
function cgBlockedDraw() {
  const l = $('#cgPriv .cg-bll');
  if (!l) return;
  const L = BL.list || [];
  l.innerHTML = L.length ? L.map(x => `<div class="cg-blr"><span class="pic" style="--h:${soHue(x.blocked)}">${soInit(x.display_name || x.username)}</span><span class="so-ft"><b translate="no">${esc(x.display_name || x.username || '?')}</b><small translate="no">${x.username ? '@' + esc(x.username) : ''}</small></span><button class="btn2" type="button" data-cgub="${esc(x.blocked)}">${esc(auT('Unblock'))}</button></div>`).join('') : `<p class="cg-ble">${esc(auT('You have not blocked anyone.'))}</p>`;
}
async function cgBlocked(b) {
  const l = $('#cgPriv .cg-bll');
  if (!l) return;
  const open = l.hidden;
  l.hidden = !open; b.setAttribute('aria-expanded', String(open));
  b.querySelector('span').textContent = auT(open ? 'Hide' : 'Show');
  if (open) { if (!BL.list) l.innerHTML = '<i class="sk sk-row"></i>'; await blSync(); cgBlockedDraw(); cgPrivSync(); }
}
function cgJoinTok() {
  let t = '';
  try {
    if (PATH_MODE) t = new URLSearchParams(location.search).get('join') || '';
    const h = location.hash, i = h.indexOf('?');
    if (!t && i >= 0) t = new URLSearchParams(h.slice(i + 1)).get('join') || '';
  } catch (e) {}
  if (!/^[A-Za-z0-9_-]{24}$/.test(t)) return '';
  try { localStorage.setItem('gameplay:join', JSON.stringify({ t, at: Date.now() })); } catch (e) {}
  try {
    const u = new URL(location.href);
    if (u.searchParams.has('join')) u.searchParams.delete('join');
    let h = u.hash;
    const i = h.indexOf('?');
    if (i >= 0) { const p = new URLSearchParams(h.slice(i + 1)); p.delete('join'); const q = p.toString(); h = h.slice(0, i) + (q ? '?' + q : ''); }
    history.replaceState(history.state, '', u.pathname + u.search + h);
  } catch (e) {}
  return t;
}
function cgJoinGet() {
  try { const o = JSON.parse(localStorage.getItem('gameplay:join') || 'null'); if (o && /^[A-Za-z0-9_-]{24}$/.test(o.t) && Date.now() - o.at < 3600000) return o.t; localStorage.removeItem('gameplay:join'); } catch (e) {}
  return '';
}
function cgJoinGo() {
  const t = cgJoinGet();
  if (!t) return;
  if (SB.user) { if (!DM.miss) cgJoin(t); return; }
  if (!sbHasSession()) auOpen('main', auT('Log in or create an account to open this group invite.'));
}
async function cgJoin(t, keep) {
  try { localStorage.removeItem('gameplay:join'); } catch (e) {}
  let ov = $('#chat .cg-ovj');
  if (!keep || !ov) { if (openK) closeAll(); ov = soOv(auT('Join a group'), '<i class="sk sk-row"></i><i class="sk sk-row"></i>', { cls: 'cg-ovj' }); }
  ov.dataset.t = t;
  let r;
  try { r = await adRpc('chat_link_peek', { p_token: t }); } catch (e) { r = { ok: false, why: sbLimit(e) ? 'slow' : /feature_off/.test(String(e && e.message || e)) ? 'off' : 'error' }; }
  if (ov.isConnected) cgJoinDraw(ov, t, r || {});
}
const CG_WHY = { off: 'Invite links are turned off for now.', invalid: 'This invite link does not work. Check that you copied all of it.', gone: 'This group does not exist any more.', revoked: 'An admin turned off this invite link.', expired: 'This invite link has expired. Ask for a new one.', used: 'This invite link has been used too many times. Ask for a new one.', slow: 'Too many tries. Wait a little and try again.', error: 'Could not open the invite. Check your connection and try again.', removed: 'An admin removed you from this group, so this link does not work for you.', blocked: 'You cannot join this group.', group_blocked: 'You chose not to be added to this group again.', full: 'This group is full. Groups can have up to 30 people.', too_many_groups: 'You are in too many groups. Leave one first.', member: 'You are already in this group.' };
function cgJoinDraw(ov, t, r) {
  const b = ov.querySelector('.so-ovb'), g = r.group;
  if (!r.ok || !g) { b.innerHTML = `<div class="so-empty">${SO_ICO.link}<b>${esc(auT('Invite link'))}</b><span>${esc(auT(CG_WHY[r.why] || CG_WHY.invalid))}</span><button class="btn2" type="button" data-ch="ovx">${esc(auT('Close'))}</button></div>`; return; }
  const why = r.why ? CG_WHY[r.why] || CG_WHY.blocked : '', gid = esc(g.id);
  const act = r.why === 'member' ? `<button class="btn2 pri" type="button" data-ch="cgjopen" data-g="${gid}">${SO_ICO.chat}<span>${esc(auT('Open the chat'))}</span></button>` : why ? `<button class="btn2" type="button" data-ch="ovx"><span>${esc(auT('Close'))}</span></button>` : r.asked ? `<button class="btn2" type="button" data-ch="cgin" data-g="${gid}"><span>${esc(auT('Cancel request'))}</span></button>` : `<button class="btn2 pri" type="button" data-ch="cgjgo" data-t="${esc(t)}">${SO_ICO.join}<span>${esc(auT(r.approve ? 'Ask to join' : 'Join group'))}</span></button>`;
  const note = why ? why : r.asked ? 'Your request is waiting for an admin of the group.' : r.approve ? 'An admin checks each request before you can read and send messages.' : '';
  b.innerHTML = `<div class="so-pf cg-jn">${cgGav(g)}<b translate="no">${esc(g.name || auT('Group chat'))}</b><span>${esc(auT('Group chat · {n} members').replace('{n}', g.members || 0))}</span>${g.descr ? `<p class="cg-jd" translate="no">${esc(g.descr)}</p>` : ''}${note ? `<p class="cg-jw">${esc(auT(note))}</p>` : ''}<small class="so-why">${esc(auT('Only join groups of people you know. You can leave at any time.'))}</small><div class="so-pfa">${act}</div><span class="note cg-jnote" role="status"></span></div>`;
  b.querySelectorAll('img[data-path]:not([src])').forEach(dmImg);
  const f = b.querySelector('.so-pfa .btn2'); if (f && !auCoarse()) f.focus({ preventScroll: true });
}
async function cgJoinDo(t, b) {
  b.disabled = true;
  let r;
  try { r = await adRpc('chat_link_join', { p_token: t }); } catch (e) { r = { ok: false, why: sbLimit(e) ? 'slow' : /feature_off/.test(String(e && e.message || e)) ? 'off' : 'error' }; }
  r = r || {};
  if (r.ok && (r.state === 'joined' || r.state === 'member')) { track('dm', { act: 'link_join' }); soOvX(true); await dmPoll(); toast(auT(r.state === 'joined' ? 'You joined the group.' : 'You are already in this group.')); cvOpen({ k: 'group', id: r.group }); return; }
  if (r.ok && r.state === 'asked') { toast(auT('Request sent. An admin of the group will let you in.')); cgInvLoad(); cgJoin(t, true); return; }
  const ov = $('#chat .cg-ovj');
  if (ov) { const n = ov.querySelector('.cg-jnote'); if (n) { n.textContent = auT(CG_WHY[r.why] || CG_WHY.error); n.className = 'note cg-jnote bad'; } }
  b.disabled = false;
}
function cgStaffGroup(g, gid) {
  const s = g.settings || {}, L = Array.isArray(g.links) ? g.links : [], P = Array.isArray(g.pending) ? g.pending : [], on = v => auT(v === 'admins' ? 'Only admins' : 'All members'), now = Date.now();
  setTimeout(() => document.querySelectorAll('#adcl img.cg-sgp[data-path]:not([src])').forEach(dmImg), 0);
  return `<div class="cg-sg">${g.pic ? `<img class="cg-sgp" data-path="${esc(g.pic)}" alt="${esc(auT('Group picture'))}" width="64" height="64">` : ''}<p><b>${esc(auT('Description'))}:</b> ${g.descr ? `<span translate="no">${esc(g.descr)}</span>${g.descr_name ? ' <small>(' + esc(auT('Written by {u}').replace('{u}', g.descr_name)) + ')</small>' : ''}` : esc(auT('None'))}</p><p><b>${esc(auT('Group settings'))}:</b> ${esc(auT('Send messages'))}: ${esc(on(s.send))} · ${esc(auT('Edit group info'))}: ${esc(on(s.edit))} · ${esc(auT('Add members'))}: ${esc(on(s.add))} · ${esc(auT('Approve new members'))}: ${esc(auT(s.approve ? 'On' : 'Off'))} · ${esc(auT('Approve invite link requests'))}: ${esc(auT(s.lapp === false ? 'Off' : 'On'))}</p>` +
    (P.length ? `<p><b>${esc(auT('Waiting to join'))}:</b> <span translate="no">${P.map(x => esc(x.name || '?') + ' (' + esc(auT(x.kind === 'invite' ? 'invited' : 'asked to join')) + ')').join(', ')}</span></p>` : '') +
    (L.length ? `<p><b>${esc(auT('Invite links'))}</b></p><ul class="cg-sgl">${L.map(l => { const exp = Date.parse(l.expires_at) <= now, J = (l.joins || []).map(j => esc(j.name || '?') + ' (' + esc(auT(j.state === 'joined' ? 'joined' : j.state === 'asked' ? 'asked to join' : 'was refused')) + ')').join(', '); return `<li><span>${esc(auT('Made by {u}').replace('{u}', l.by_name || '?'))} · ${esc(adDate(l.at, 1))} · ${esc(auT('Used {n} of {m} times').replace('{n}', l.uses || 0).replace('{m}', l.max || 0))} · ${esc(l.revoked_at ? auT('Turned off by {u}').replace('{u}', l.revoked_name || '?') : exp ? auT('Expired') : auT('Expires on {d}').replace('{d}', adDate(l.expires_at, 1)))}</span>${J ? `<small translate="no">${J}</small>` : ''}${!l.revoked_at && !exp ? `<button class="btn2" type="button" data-cglrv="${esc(l.id)}" data-g="${esc(gid)}">${esc(auT('Turn off link'))}</button>` : ''}</li>`; }).join('')}</ul>` : '') + '</div>';
}
const CG_ACT = {
  cgtab: b => cgTabSet(b.dataset.t),
  cgarch: () => { CG.arch = true; soList(); const x = $('#chat .cg-ah .x'); if (x) x.focus({ preventScroll: true }); },
  cgarchx: () => { CG.arch = false; soList(); const x = $('#chat [data-ch="cgarch"]'); if (x) x.focus({ preventScroll: true }); },
  cginv: () => cgInv(),
  cgmsg: async b => { const k = b.dataset.k === 'group' ? 'group' : 'dm', id = b.dataset.c, m = +b.dataset.m; await cvOpen({ k, id }); if (cvIs(k, id)) dmJump(m); },
  cgcv: b => { const x = CG.calls && CG.calls[+b.dataset.i]; if (!x) return; if (x.kind === 'group' ? cvRow('group', x.conv) : soFriend(x.conv)) cvOpen({ k: x.kind === 'group' ? 'group' : 'dm', id: x.conv }); else toast(auT(x.kind === 'group' ? 'You are not in this group.' : 'You can only chat with friends')); },
  cgcb: b => { const x = CG.calls && CG.calls[+b.dataset.i]; if (x && soCalls()) soCall(x.kind === 'group' ? 'group' : 'dm', x.conv, !!x.video); },
  cgnok: () => cgDeskOn(),
  cgnno: () => { try { localStorage.setItem('gameplay:cgask', String(Date.now())); } catch (e) {} soList(); const i = $('#chat .so-lv .so-sr input'); if (i) i.focus({ preventScroll: true }); },
  cgiy: b => cgInvAns(b.dataset.g, true, false, b),
  cgin: b => cgInvAns(b.dataset.g, false, false, b),
  cginb: b => cgInvAns(b.dataset.g, false, true, b),
  cgde: b => { CG.dEd = b.dataset.g; grpInfoDraw(b.dataset.g); },
  cgdx: b => { CG.dEd = null; grpInfoDraw(b.dataset.g); const x = $('#chat [data-ch="cgde"]'); if (x) x.focus({ preventScroll: true }); },
  cgds: b => cgDescSave(b.dataset.g),
  cgmedia: b => cgMedia(b.dataset.k, b.dataset.i),
  cgii: b => { const fn = CG.ii[+b.dataset.n]; if (!fn) return; try { const x = fn({ kind: b.dataset.k === 'group' ? 'group' : 'dm', id: b.dataset.i }); if (x && typeof x.run === 'function') x.run(); } catch (e) {} },
  cgset: b => cgSet(b.dataset.g),
  cgsw: b => { if (b.getAttribute('aria-disabled') === 'true') { const n = $('#chat .cg-sn'); if (n) { n.textContent = b.title; n.className = 'note cg-sn bad'; } return; } const on = !b.classList.contains('on'), k = b.dataset.k; cgSetSave(b.dataset.g, k === 'lapp' ? { p_link_approve: on } : { p_approve: on }); },
  cglinks: b => cgLinks(b.dataset.g),
  cglnew: b => cgLinkNew(b.dataset.g, b),
  cglcp: b => soCopy(cgLinkUrl(b.dataset.t)),
  cglrv: b => cgLinkOff(b.dataset.l, b.dataset.g, b),
  cgra: b => cgReq(b.dataset.g, b.dataset.u, true, b),
  cgrr: b => cgReq(b.dataset.g, b.dataset.u, false, b),
  cgrc: b => cgReq(b.dataset.g, b.dataset.u, false, b),
  cgclr: b => cgClearAsk(b.dataset.k === 'group' ? 'group' : 'dm', b.dataset.i),
  cgrep: b => soMenu(SO_REP.map(([r, t]) => ({ t: auT(t), fn: () => cgRepGroup(b.dataset.g, r) })), { el: b, kb: true }),
  cgback: b => grpInfo(b.dataset.g),
  cgjgo: b => cgJoinDo(b.dataset.t, b),
  cgjopen: b => { soOvX(true); cvOpen({ k: 'group', id: b.dataset.g }); },
  cgmt: b => { const ov = b.closest('.cg-ovm'); if (ov) cgMediaTab(ov, b.dataset.t); },
  cgmj: b => { const ov = b.closest('.cg-ovm'); if (ov) cgMediaJump(ov, +b.dataset.m); },
  cgmm: b => { const ov = b.closest('.cg-ovm'); if (ov) { b.disabled = true; cgMediaLoad(ov, true); } },
  cgog: b => { soOvX(true); cvOpen({ k: 'group', id: b.dataset.g }); },
  cgpm: b => { const u = b.dataset.u, c = cvRow('dm', u); if (cvMuted(c)) cvMute('dm', u, 0).then(() => soProfile(u)); else soMenu(SO_MUTE.map(([n, t]) => ({ t: auT(t), fn: () => cvMute('dm', u, n).then(() => soProfile(u)) })), { el: b, kb: true }); },
  cgpb: b => { const u = b.dataset.u; soBlockAsk(u, soUName(u, null, b.closest('.cg-pmore') && b.closest('.cg-pmore').dataset.n)).then(() => { if (blHas(u) && $('#chat .so-ovp2')) soProfile(u); }); },
  cgpub: b => { const u = b.dataset.u; soUnblock(u).then(() => { toast(auT('Player unblocked')); soProfile(u); }, () => toast(auT('Could not update. Check your connection and try again.'))); },
  cgpr: b => { const u = b.dataset.u; soMenu(SO_REP.map(([r, t]) => ({ t: auT(t), fn: () => soReportDo(u, r) })), { el: b, kb: true }); }
};
function cgAct(k, b) {
  const f = CG_ACT[k];
  if (!f) return false;
  try { Promise.resolve(f(b)).catch(() => {}); } catch (e) {}
  return true;
}
function cgStart() {
  CG.tab = 'all'; CG.arch = false; CG.calls = null; CG.missed = 0; CG.inv = []; CG.invOk = false; CG.found = null; CG.fq = ''; CG.mc = {}; CG.mq = {}; CG.gs = {}; CG.dEd = null; CG.open = 0;
  Object.assign(cgPriv, { ok: false, last_seen: 'friends', receipts: true, group_add: 'friends', calls_seen: null });
  if (!CG.hooked) {
    CG.hooked = true;
    if (typeof gpFeatAdd === 'function') gpFeatAdd('invitelinks', 'Group invite links', 'Chat');
    Ameplay.chat.onNudge('cgi', p => rtLater('cgi', () => cgCgi(p), 600));
    Ameplay.chat.onNudge('dnd', () => rtLater('cgd', () => { if (typeof clxDndSync === 'function') Promise.resolve(clxDndSync()).then(cgBadge, cgBadge); }, 300));
    document.addEventListener('change', e => { if (e.target.closest && e.target.closest('[data-sel="p_dnd"]')) setTimeout(cgBadge, 1500); });
    Ameplay.chat.onOpen(c => { if (c) CG.open++; });
    if (Ameplay.calls && typeof Ameplay.calls.onChange === 'function') Ameplay.calls.onChange(() => rtLater('cgc', () => cgCalls(), 2500));
  }
  cgPrivLoad(); cgInvLoad(); cgCalls();
  cgJoinGo();
}
function cgStop() {
  CG.tab = 'all'; CG.arch = false; CG.calls = null; CG.missed = 0; CG.inv = []; CG.invOk = false; CG.found = null; CG.fq = ''; CG.mc = {}; CG.gs = {}; CG.dEd = null; CG.open = 0;
  Object.assign(cgPriv, { ok: false, last_seen: 'friends', receipts: true, group_add: 'friends', calls_seen: null });
  cgPrivSync(); cgTitle();
}
function cgRepHtml(r) {
  const L = r && r.context && Array.isArray(r.context.groups) ? r.context.groups : [];
  return L.map(g => `<div class="adm-mut cg-arep"><b>${esc(auT('Reported group'))}</b> · ${esc(g.name || '')}${g.descr ? ' · ' + esc(g.descr) : ''}${g.pic ? ` <button class="btn2" type="button" data-cgrp="${+r.id}" data-pic="${esc(g.pic)}">${esc(auT('Show picture'))}</button>` : ''}</div>`).join('');
}
async function cgRepPic(b) {
  if (b.disabled) return;
  b.disabled = true;
  try {
    const r = await adRpc('admin_report_pic', { p_report: +b.dataset.cgrp, p_pic: b.dataset.pic }), c = await sbClient(), { data, error } = await c.storage.from('dm').createSignedUrl(r.path, 120);
    if (error || !data) throw error || new Error('no url');
    let u = data.signedUrl;
    try { const x = new URL(u); u = SBN.url(x.pathname + x.search); } catch (e) {}
    b.insertAdjacentHTML('afterend', `<img class="cm-apic" src="${esc(u)}" alt="${esc(auT('Group picture'))}">`);
    b.remove();
  } catch (e) {
    if (!/no_file/.test(String(e && e.message || ''))) { b.disabled = false; toast(auT('Could not open the file. Try again.')); return; }
    b.insertAdjacentHTML('afterend', `<span class="adm-mut">${esc(auT('The file was removed.'))}</span>`); b.remove();
  }
}
if (typeof AL_T === 'object') Object.assign(AL_T, { chat_link_revoke: '{a} turned off an invite link made by {t} for the group “{g}”', report_group_pic: '{a} looked at the picture of the reported group “{g}”' });
Object.assign(Ameplay.chat, {
  listSlot: () => soChatEl().querySelector('.cg-lslot'),
  storySlot: () => soChatEl().querySelector('.cg-sslot'),
  onProfile: fn => { if (typeof fn !== 'function') return () => {}; CG.pf.push(fn); return () => { CG.pf = CG.pf.filter(f => f !== fn); }; },
  addInfoItem: fn => { if (typeof fn !== 'function') return () => {}; CG.ii.push(fn); return () => { CG.ii = CG.ii.filter(f => f !== fn); }; },
  addRowBadge: fn => { if (typeof fn !== 'function') return () => {}; CG.rb.push(fn); soList(); return () => { CG.rb = CG.rb.filter(f => f !== fn); soList(); }; },
  redraw: cgRedraw
});
document.addEventListener('click', e => {
  const t = e.target;
  if (!t || !t.closest) return;
  const r = t.closest('[data-sw="n_desk"]') || (t.closest('.pane .srw') && !t.closest('a, button, input, select, .dd') ? t.closest('.pane .srw').querySelector('[data-sw="n_desk"]') : null);
  if (!r || S.prefs.n_desk === true || (window.Notification && Notification.permission === 'granted')) return;
  e.stopImmediatePropagation(); e.preventDefault();
  cgDeskOn();
}, true);
document.addEventListener('click', e => {
  const t = e.target;
  if (!t || !t.closest) return;
  const ub = t.closest('[data-cgub]');
  if (ub) { e.stopPropagation(); ub.disabled = true; soUnblock(ub.dataset.cgub).then(() => { toast(auT('Player unblocked')); cgPrivSync(); }, () => { ub.disabled = false; toast(auT('Could not update. Check your connection and try again.')); }); return; }
  const bl = t.closest('#cgPriv [data-cgp="blocked"]');
  if (bl) { e.stopPropagation(); cgBlocked(bl); return; }
  const sw = t.closest('#cgPriv button.sw[data-cgp]') || (t.closest('#cgPriv .srw') && !t.closest('a, button, input, select, .dd') ? t.closest('#cgPriv .srw').querySelector('button.sw[data-cgp]') : null);
  if (sw) { e.stopPropagation(); cgPrivSet({ ['p_' + sw.dataset.cgp]: cgPriv[sw.dataset.cgp] === false }); return; }
  const rp = t.closest('#adab [data-cgrp]');
  if (rp && adIsAdmin()) { e.stopPropagation(); cgRepPic(rp); return; }
  const lr = t.closest('#adpanel [data-cglrv]');
  if (lr) { e.stopPropagation(); cgLinkOff(lr.dataset.cglrv, lr.dataset.g, lr).then(() => { if (ACH.room === 'g:' + lr.dataset.g) achGroup(lr.dataset.g); }); }
});
document.addEventListener('change', e => { const s = e.target && e.target.closest && e.target.closest('#cgPriv select[data-cgp]'), M = s && CG_PV[s.dataset.cgp]; if (M) { const v = Object.keys(M).find(k => M[k] === s.value); if (v) cgPrivSet({ ['p_' + s.dataset.cgp]: v }); } });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && SB.user && CG.calls) rtLater('cgc', () => cgCalls(), 3000); });
document.addEventListener('DOMContentLoaded', () => setTimeout(() => { cgPrivSync(); if (!SB.user && cgJoinGet()) cgJoinGo(); }, 1500));
window.addEventListener('hashchange', () => { if (cgJoinTok()) cgJoinGo(); });
CG.jt = cgJoinTok();
